import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';

/**
 * ── Exception filters（全部拾う filter）─────────────────────────────────
 *
 * `@Catch()` を引数なしにすると、型を問わず全ての未処理例外を拾う。
 * HttpException を継承していない素の Error（DB エラーなど）がここに来る。
 *
 * ポイント: Express の Response を直接使わず `HttpAdapterHost` 経由で返している。
 * こうするとプラットフォーム非依存になり、Fastify に差し替えても動く。
 *
 * app.module.ts の APP_FILTER トークンで **グローバル登録** している。
 * `app.useGlobalFilters(new AllExceptionsFilter())` でも登録できるが、
 * その書き方はモジュールの外側なので DI が効かない
 * （このクラスは HttpAdapterHost を注入したいので APP_FILTER 一択）。
 *
 * 適用順の注意: 同一スコープに「全部拾う filter」と「型指定 filter」を並べる場合、
 * 全部拾うほうを先に宣言する。ここでは
 *   グローバル(このクラス) < コントローラ(HttpExceptionFilter)
 * となり、狭いスコープが優先されるので HttpException は向こうが処理する。
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  constructor(private readonly httpAdapterHost: HttpAdapterHost) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    // コンストラクタ時点では httpAdapter が未確定なことがあるのでここで解決する
    const { httpAdapter } = this.httpAdapterHost;
    const ctx = host.switchToHttp();

    const httpStatus =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    // 想定外の例外はデフォルトだとログに残らないので、ここで自分で出す
    this.logger.error(exception);

    httpAdapter.reply(
      ctx.getResponse(),
      {
        statusCode: httpStatus,
        timestamp: new Date().toISOString(),
        path: httpAdapter.getRequestUrl(ctx.getRequest()) as string,
      },
      httpStatus,
    );
  }
}
