import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
} from '@nestjs/common';
import type { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface ResponseEnvelope<T> {
  data: T;
}

/**
 * ── Interceptors（レスポンス整形）───────────────────────────────────────
 *
 * `next.handle()` が返す Observable にはハンドラの戻り値が流れてくるので、
 * RxJS の `map()` で加工すればレスポンス全体の形を一箇所で統一できる。
 * ここでは `{ data: <ハンドラの戻り値> }` で包んでいる。
 *
 * `NestInterceptor<T, R>` の T は入力（ハンドラの戻り値）、R は出力の型。
 *
 * 注意: `@Res()` でレスポンスオブジェクトを直接触る「ライブラリ固有モード」の
 *       ハンドラには効かない。Nest が戻り値を握っていないため。
 *
 * cats.controller.ts で `@UseInterceptors()` によりコントローラスコープで適用。
 */
@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<
  T,
  ResponseEnvelope<T>
> {
  intercept(
    _context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<ResponseEnvelope<T>> {
    return next.handle().pipe(map((data) => ({ data })));
  }
}
