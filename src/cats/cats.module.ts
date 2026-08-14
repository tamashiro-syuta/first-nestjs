import { Module } from '@nestjs/common';
import { CatsController } from './cats.controller';
import { CatsService } from './cats.service';

/**
 * ── Modules（フィーチャーモジュール）───────────────────────────────────
 *
 * 関連する Controller / Provider を1つの機能単位にまとめたもの。
 * Rails の engine や Go のパッケージ分割に近いが、Nest の場合は
 * **DI のスコープ境界** も兼ねている点が重要。
 *
 * `@Module()` のプロパティ:
 *   providers   … このモジュールが生成する Provider
 *   controllers … このモジュールが持つ Controller
 *   imports     … 使いたい Provider を export している他モジュール
 *   exports     … 他モジュールに公開する Provider（＝このモジュールの公開API）
 *
 * デフォルトでモジュールは Provider を **カプセル化** する。
 * 自モジュール内の Provider か、import したモジュールが export した Provider しか
 * 注入できない。逆に言えば exports に書かない限り外から見えない。
 *
 * ここでは CatsService を exports していない＝ cats の中で閉じている。
 * 他モジュールから使いたくなったら `exports: [CatsService]` を足す。
 * その場合もインスタンスは1つ（モジュールはシングルトン）なので、
 * 各モジュールで個別に providers 登録するのとは意味が違う。
 *
 * 補足: providers配列によるDIは「コンストラクタの引数を実インスタンスで解決する」
 * 仕組みで、Pipeが使う metatype（メソッド引数の型注釈を読むだけ）とは別物。
 * 詳細は common/pipes/zod-validation.pipe.ts のクラスコメント参照。
 *
 * ── `export class CatsModule {}` の中身が空である理由 ──
 *
 * `@Module()` はクラスにメタデータを貼るだけのデコレータで、Nest はそのメタデータを
 * 読んでDIグラフを組み立てる。クラス自体のメソッドを呼ぶ必要が基本的にないので、
 * ほとんどのモジュールはこのように空のままで成立する。中に何か書くのは主に3パターン:
 *
 *   1. `configure()` — middleware をバインドするとき（NestModule実装。app.module.ts 参照）
 *   2. コンストラクタ注入 — モジュール自体が初期化時に何か処理したいとき（稀）
 *   3. `static forRoot(options): DynamicModule` — 実行時オプションを受け取って
 *      構成を組み立てたいとき（Dynamic Modules）。実務でのDB接続設定は大抵これ。
 *      例: `TypeOrmModule.forRoot({ type: 'postgres', ... })` を AppModule.imports に
 *      1回だけ書き、DB接続プールを全フィーチャーモジュールで共有する。
 *
 * このプロジェクトの CatsModule はどれにも該当しない静的な構成なので空のままでよい。
 */
@Module({
  controllers: [CatsController],
  providers: [CatsService],
})
export class CatsModule {}
