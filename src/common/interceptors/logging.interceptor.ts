import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  Logger,
  type NestInterceptor,
} from '@nestjs/common';
import type { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

/**
 * ── Interceptors（ハンドラ前後への割り込み）─────────────────────────────
 *
 * Interceptor は AOP 的な仕組み。できることは:
 *   - ハンドラ実行の前後に処理を挟む（このファイル）
 *   - 戻り値を変換する（transform.interceptor.ts）
 *   - 投げられた例外を変換する（catchError）
 *   - ハンドラを呼ばずに別の値を返す（キャッシュなど）
 *
 * `intercept(context, next)`:
 *   context → Guard と同じ ExecutionContext
 *   next    → `next.handle()` を呼ぶとハンドラが実行され Observable が返る
 *
 * **`next.handle()` を呼ばなければハンドラは実行されない**。
 *
 * プリ/ポスト専用の別メソッドは存在しない。境界は `next.handle()` を呼ぶ行そのもの。
 * それより前に書いたコードが「プリ」、`next.handle()` が返す Observable に
 * `.pipe(tap/map/...)` で繋いだ処理が「ポスト」になる（下の startedAt と tap() の
 * 位置を参照。同じ intercept() 1メソッドの中で、コードの配置だけで決まる）。
 *
 * つまり Interceptor は Hono / Express の middleware に一番近い「包む」構造で、
 * `await next()` の前後に処理を書くのと同じことを RxJS の Observable でやる。
 *
 * Middleware との違い: Interceptor は ExecutionContext を持ち、ハンドラの
 * 戻り値ストリームにも触れる。Middleware は素の req/res しか触れない。
 *
 * これは app.module.ts で APP_INTERCEPTOR トークン経由でグローバル登録している。
 */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(LoggingInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    // ── ハンドラ実行「前」 ──
    // context.getClass() / getHandler() でこれから動くクラス・メソッドが分かる
    const label = `${context.getClass().name}#${context.getHandler().name}`;
    const startedAt = Date.now();

    return next.handle().pipe(
      // ── ハンドラ実行「後」 ──
      // tap はストリームに副作用だけ挿し込み、値は素通しする演算子。
      // 正常終了・異常終了どちらでも呼ばれる。
      tap(() => this.logger.log(`${label} took ${Date.now() - startedAt}ms`)),
    );
  }
}
