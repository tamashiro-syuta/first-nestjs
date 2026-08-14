import {
  type ArgumentMetadata,
  BadRequestException,
  type PipeTransform,
} from '@nestjs/common';
import { z, type ZodType } from 'zod';

/**
 * ── Pipes（自作バリデーションパイプ）────────────────────────────────────
 *
 * Pipe: https://docs.nestjs.com/pipes
 * Pipe は `PipeTransform` を実装したクラス。用途は2つ:
 *   - transformation: 入力を望む形に変換する（例: 文字列 → 数値）
 *   - validation:     妥当なら素通し、駄目なら例外を投げる（このファイル）
 *
 * Nest はハンドラ(Controller)呼び出しの *直前* に Pipe を挟み、引数を通してから
 * （必要なら変換された値で）ハンドラ(Controller)を呼ぶ。
 *
 * Pipe は「例外ゾーン」の内側で動くので、ここで throw すると
 * exception filter が処理し、ハンドラ(Controller)は一切実行されない。
 * → 外部入力の検証を境界で終わらせる定石。Hono の `zValidator()` と同じ発想。
 *
 * `transform(value, metadata)`:
 *   value    → 処理中の引数（@Body() なら req.body そのもの）
 *   metadata → { type: 'body'|'query'|'param'|'custom', metatype, data }
 *
 * 組み込みの Parse* 系（ParseIntPipe 等）や ValidationPipe も同じ形。
 * わざわざ自作しているのは仕組みを見るため。
 *
 * ── なぜ `metadata.metatype` を使わず、スキーマをコンストラクタで受け取るのか ──
 *
 * 組み込みの ValidationPipe（class-validator 版、pipes.md 参照）は
 * `metadata.metatype`（ハンドラー引数の**クラス**。例: CreateCatDto）を読み取り、
 * `plainToInstance(metatype, value)` で値をそのクラスのインスタンスへ変換してから
 * validate() を呼ぶ。metatype は Nest が `reflect-metadata` 経由でハンドラーの
 * シグネチャから自動抽出するので、開発者は「どのクラスで検証するか」を
 * 一切書かずに済む。だからこそ ValidationPipe は
 * `app.useGlobalPipes(new ValidationPipe())` の1回登録だけで全DTOに効く。
 *
 * class-validator が Nest に「相性がいい」とされる理由はまさにこれで、
 * デコレータでクラスに検証ルールを埋め込むという class-validator の設計が、
 * Nest 自身の reflect-metadata ベースの拡張ポイント（metatype）にそのまま乗る。
 *
 * ── これは providers配列によるDIとは別の仕組み ──
 *
 * 紛らわしいので明確にしておく。コンストラクタ注入（例:
 * `constructor(private catsService: CatsService)`）は providers に登録された
 * **実インスタンス**を DI コンテナが解決して注入する仕組み。一方 metatype は
 * メソッド引数に**書かれている型注釈**を読み取るだけで、何かをインジェクション
 * しているわけではない。実際 CreateCatDto は providers にも @Injectable() にも
 * 登録されておらず、DI の対象ですらない。両者とも reflect-metadata という
 * 同じ基盤技術の上に立っているが、動くタイミング（起動時 vs リクエストごと）も
 * 目的（インスタンス解決 vs 型情報の伝達）も別物という点に注意。
 *
 * Zod のスキーマはクラスではなく**値**なので、metatype の対象になり得ない
 * （metatype はあくまで「引数の型注釈として書かれたクラス」を指すもの）。
 * そのためこのパイプは metatype に頼らず、代わりに使う側が
 * コンストラクタでスキーマを明示的に渡す設計にしている
 * （呼び出し例: `@Body(new ZodValidationPipe(createCatSchema))`）。
 * 代償として、このパイプは「1回のグローバル登録」では動かず、
 * 呼び出し箇所ごとに `new ZodValidationPipe(schema)` と書く必要がある
 * （cats.controller.ts の各ハンドラー参照）。
 *
 * 参考: このギャップを埋めるコミュニティパッケージが `nestjs-zod`。
 * `createZodDto(schema)` でスキーマを「静的プロパティ付きのクラス」に包み、
 * metatype 経由で読み取れるようにすることでグローバル登録を実現している。
 */
export class ZodValidationPipe<T extends ZodType> implements PipeTransform {
  // スキーマをコンストラクタで受けることで、1つのパイプを文脈ごとに使い回せる。
  // 使う側は `@Body(new ZodValidationPipe(createCatSchema))` のようにインスタンスを渡す。
  constructor(private readonly schema: T) {}

  transform(value: unknown, metadata: ArgumentMetadata): z.infer<T> {
    // metadata.metatype はあえて使わない（理由は上のクラスコメント参照）。
    // 検証対象はコンストラクタで受け取った schema の側で決まっている。
    const result = this.schema.safeParse(value);

    if (!result.success) {
      // BadRequestException は HttpException のサブクラス。
      // つまり throw した時点であとは exception filter が面倒を見る。
      throw new BadRequestException({
        message: `Validation failed (${metadata.type})`,
        issues: z.treeifyError(result.error),
      });
    }

    // 戻り値がハンドラ(Controller)の引数を **上書きする**。
    // zod の coerce / default を効かせた後の値がハンドラ(Controller)に届く。
    return result.data;
  }
}
