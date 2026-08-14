import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  Redirect,
  Res,
  UseFilters,
  UseInterceptors,
} from '@nestjs/common';
import type { Response } from 'express';
import { Auth } from '../common/decorators/auth.decorator';
import { User } from '../common/decorators/user.decorator';
import { HttpExceptionFilter } from '../common/filters/http-exception.filter';
import { TransformInterceptor } from '../common/interceptors/transform.interceptor';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { CatsService } from './cats.service';
import { type CreateCatDto, createCatSchema } from './dto/create-cat.dto';
import { type ListCatsQuery, listCatsQuerySchema } from './dto/list-cats.query';
import { type UpdateCatDto, updateCatSchema } from './dto/update-cat.dto';
import type { Cat } from './interfaces/cat.interface';

/**
 * ── Controllers ───────────────────────────────────────────────────────
 *
 * Controller はリクエストを受けてレスポンスを返す層。どの Controller が
 * どのリクエストを処理するかはデコレータのメタデータから Nest が
 * ルーティングマップを組み立てて決める（ルータに手で登録しない点が
 * Express / Hono との一番の違い。Rails の routes.rb すら要らず、
 * クラスとメソッドの宣言そのものが経路定義になる）。
 *
 * `@Controller('cats')` の 'cats' はパスプレフィックス。
 * 最終的な経路は「プレフィックス + メソッドデコレータのパス」。
 *   @Get()        → GET  /cats
 *   @Get(':id')   → GET  /cats/:id
 * メソッド名（findAll など）はルーティングに一切影響しない。ただの識別子。
 *
 * サブドメインルーティングもできる: `@Controller({ host: ':account.example.com' })`
 * とすると `@HostParam('account')` でホスト名の一部を受け取れる。
 *
 * ── レスポンスの扱い方は2通り ──
 *   1. 標準（推奨）: 戻り値を return するだけ。オブジェクト/配列は自動で JSON 化、
 *      プリミティブはそのまま送出。ステータスは既定で 200（POST だけ 201）。
 *   2. ライブラリ固有: `@Res()` で Express の res を受け取り自分で書く。
 *      → stats() で passthrough 付きの折衷版を試している。
 */
@Controller('cats')
// ── Interceptors（コントローラスコープでバインド）──
// このコントローラの全ハンドラの戻り値が { data: ... } に包まれる
@UseInterceptors(TransformInterceptor)
// ── Exception filters（コントローラスコープでバインド）──
// クラスを渡している（インスタンスではなく）ので DI が効き、Nest がインスタンスを再利用する
@UseFilters(HttpExceptionFilter)
export class CatsController {
  /**
   * ── Providers（コンストラクタ注入）──
   * 型を書くだけで Nest が CatsService のインスタンスを解決して渡してくれる。
   * `private readonly` 修飾子により宣言と代入を同時に済ませる TypeScript の短縮記法。
   */
  constructor(private readonly catsService: CatsService) {}

  /**
   * GET /cats?limit=5&breed=Bombay
   *
   * - `@Header()`: レスポンスヘッダを宣言的に付与
   * - `@Query(pipe)`: クエリ全体を zod スキーマで検証＋number へ変換。
   *   `new ZodValidationPipe(schema)` とインスタンスを都度渡しているのは、
   *   Zod スキーマがクラスではなく値なので metatype 経由で自動検出できず、
   *   代わりにコンストラクタで明示的に渡す設計にしているため
   *   （詳細な背景は zod-validation.pipe.ts のクラスコメント参照）。
   * - `@User('firstName')`: 自作パラメータデコレータ。中身は req.user.firstName
   *   （素で書くなら 毎回`@Req() req: Request` を受けて `req.user` を掘ることになる）
   *
   * 戻り値は同期でも `Promise` でも RxJS の `Observable` でもよい。
   * Nest が解決して最終値をレスポンスにする。
   */
  @Get()
  @Header('Cache-Control', 'no-store')
  findAll(
    @Query(new ZodValidationPipe(listCatsQuerySchema)) query: ListCatsQuery,
    @User('firstName') firstName: string | undefined,
  ): { requestedBy: string; cats: Cat[] } {
    return {
      requestedBy: firstName ?? 'anonymous',
      cats: this.catsService.findAll(query),
    };
  }

  /**
   * GET /cats/stats
   *
   * ── Controllers（ライブラリ固有アプローチ / passthrough）──
   *
   * `@Res()` を素で使うと Nest は「レスポンス管理はお前がやる」と判断し、
   * 戻り値を無視する（＝ Interceptor も @HttpCode も効かなくなる）。
   * `{ passthrough: true }` を付けると res を触りつつ最終的な送出はフレームワークに任せられる。
   * ヘッダや Cookie だけ条件付きでいじりたいときの折衷案。
   * passthroughなしで引数に入れた時点で、Nestは「このルートのレスポンス管理は全部お前（開発者）に任せる」と判断し、標準のレスポンス送出処理を丸ごと無効化
   *   → return した値が無視される。自分で`res.status(200).json({ total });`のようにする必要がある。
   *   → `@UseInterceptors(TransformInterceptor)`も効かなくなる: このinterceptorはNestの標準レスポンス送出のパイプラインに乗って初めて意味を持つため。
   *     実際に送られるのは自分で res.json() した生の値だけになるので、他のエンドポイントと違い { data: ... } で包まれなくなる。
   *   → @HttpCode() @Header() も効かなくなる: 同じくNest標準送出時にステータス/ヘッダを付与する仕組みのため。
   *
   * 逆に passthrough を付けない方がいい場面もある: `res.render()` でのテンプレート
   * 描画や、外部ストリームを `stream.pipe(res)` で直接流すケースなど、Nest に
   * 返せる意味のある値がそもそも存在しない場合。また `res` に直接書き込みつつ
   * 誤って return もしてしまうと "Cannot set headers after they are sent" の
   * 二重送出エラーになるので、完全に自前管理すると決めたルートでは、あえて
   * passthrough なしにして「return は無意味」を構造で示す、という使い方もできる。
   *
   * 注意: このルートは `@Get(':id')` より **前** に宣言する必要がある。
   * 静的パスを後に書くと `:id` に食われる。
   */
  @Get('stats')
  stats(@Res({ passthrough: true }) res: Response): { total: number } {
    const total = this.catsService.findAll({
      limit: Number.MAX_SAFE_INTEGER,
    }).length;
    res.setHeader('x-total-count', String(total));
    return { total };
  }

  /**
   * GET /cats/docs → 公式ドキュメントへリダイレクト
   *
   * ── Controllers（リダイレクト）──
   * `@Redirect(url, statusCode)`。statusCode の既定は 302。
   * ハンドラが `{ url, statusCode }` を返せばデコレータの引数を動的に上書きできる。
   */
  @Get('docs')
  @Redirect('https://docs.nestjs.com', 301)
  docs(): void {}

  /**
   * GET /cats/1
   *
   * ── Pipes（組み込みの変換パイプ）──
   * `@Param('id', ParseIntPipe)` により、ハンドラに届く前に string → number へ変換される。
   * 変換できなければ ParseIntPipe が 400 を投げ、このメソッドは実行されない。
   * クラスを渡すとフレームワークがインスタンス化する（DI が効く）。
   * オプションを渡したい時だけ `new ParseIntPipe({ ... })` とインスタンスを渡す。
   */
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Cat {
    return this.catsService.findOne(id);
  }

  /**
   * POST /cats
   *
   * ── Guards ＋ Custom decorators ──
   * `@Auth('admin')` は applyDecorators で
   *   @Roles(['admin']) + @UseGuards(RolesGuard)
   * を合成したもの。試すときは `-H 'x-user-roles: admin'` を付ける。
   *
   * ── Pipes ──
   * `@Body(new ZodValidationPipe(createCatSchema))` でボディを検証。
   * パラメータスコープなので「この引数だけ」に効く。
   *
   * ステータスは POST なので既定で 201。変えたければ `@HttpCode(...)`。
   */
  @Post()
  @Auth('admin')
  create(
    @Body(new ZodValidationPipe(createCatSchema)) createCatDto: CreateCatDto,
  ): Cat {
    return this.catsService.create(createCatDto);
  }

  /** PUT /cats/1 — パラメータごとに別々の Pipe を組み合わせられる */
  @Put(':id')
  @Auth('admin')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(updateCatSchema)) updateCatDto: UpdateCatDto,
  ): Cat {
    return this.catsService.update(id, updateCatDto);
  }

  /**
   * DELETE /cats/1
   *
   * ── Controllers（ステータスコード）──
   * `@HttpCode()` で既定値を上書きする。動的に決めたい場合は `@Res()` を使うか、
   * 例外を投げてステータスを表現する。
   */
  @Delete(':id')
  @Auth('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseIntPipe) id: number): void {
    this.catsService.remove(id);
  }
}
