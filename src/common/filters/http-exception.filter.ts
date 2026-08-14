import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
} from '@nestjs/common';
import type { Request, Response } from 'express';

/**
 * ── Exception filters（型を絞った filter）───────────────────────────────
 *
 * Nest には最初からグローバルな例外フィルタがあり、HttpException を
 * `{ statusCode, message }` の JSON にして返してくれる。
 * 自作 filter を書くのは、その形やログ出力を自分で制御したいとき。
 *
 * `@Catch(HttpException)` で「この filter は HttpException だけ拾う」と宣言する。
 * カンマ区切りで複数型を指定可。引数なし `@Catch()` なら全部拾う
 * （→ all-exceptions.filter.ts）。
 *
 * `catch(exception, host)`:
 *   host は ArgumentsHost。HTTP / WebSocket / gRPC どの文脈でも動く filter を
 *   書けるようにするための抽象化で、`switchToHttp()` で req/res を取り出す。
 *
 * cats.controller.ts でコントローラスコープにバインドしている。
 * スコープは メソッド / コントローラ / グローバル の3種類。
 */
@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter<HttpException> {
  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const status = exception.getStatus();

    // getResponse() は HttpException に渡されたボディ（string か object）
    const body = exception.getResponse();

    // ここで response を自分で書くので、Interceptor による整形は通らない。
    response.status(status).json({
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      error: typeof body === 'string' ? { message: body } : body,
    });
  }
}
