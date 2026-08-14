import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

/**
 * ── Middleware（クラス版）─────────────────────────────────────────────
 *
 * `NestMiddleware` を実装し `@Injectable()` を付けると、Provider と同じように
 * DI が効く middleware になる（ここでは Nest 組み込みの `Logger` を使っている）。
 *
 * 関数型 middleware との使い分け:
 *   - 依存が無い    → 関数型（request-id.middleware.ts）
 *   - 依存が要る    → クラス版（このファイル）
 *
 * バインドは `@Module()` のプロパティではなく、モジュールクラスの `configure()`
 * メソッドで行う（app.module.ts を参照）。ここが Nest 独特で、
 * Rails の `before_action` がコントローラ側に書かれるのと対照的に、
 * Nest の middleware は「モジュール側」で経路にひも付ける。
 */
@Injectable()
export class LoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger(LoggerMiddleware.name);

  use(req: Request, res: Response, next: NextFunction) {
    // ここはまだ「どのハンドラが実行されるか」を知らない点に注意。
    // ハンドラのメタデータ（@Roles など）を見たい場合は Guard / Interceptor を使う。
    this.logger.log(`--> ${req.method} ${req.originalUrl}`);

    // レスポンス完了は Express のイベントで拾う。
    // （レスポンス後処理を宣言的に書きたいなら Interceptor のほうが素直）
    res.on('finish', () => {
      this.logger.log(`<-- ${req.method} ${req.originalUrl} ${res.statusCode}`);
    });

    next();
  }
}
