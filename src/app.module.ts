import {
  type MiddlewareConsumer,
  Module,
  type NestModule,
} from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { CatsController } from './cats/cats.controller';
import { CatsModule } from './cats/cats.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { attachUser } from './common/middleware/attach-user.middleware';
import { LoggerMiddleware } from './common/middleware/logger.middleware';

/**
 * ── Modules（ルートモジュール）─────────────────────────────────────────
 *
 * すべての Nest アプリはルートモジュールを1つ持ち、Nest はここを起点に
 * **アプリケーショングラフ**（モジュールと Provider の依存関係の内部表現）を組み立てる。
 *
 * このファイルは3つの章の交差点になっている:
 *   1. Modules          … imports でフィーチャーモジュールを取り込む
 *   2. Middleware       … configure() で経路にひも付ける
 *   3. Filters/Interceptors/Guards/Pipes … APP_* トークンでグローバル登録する
 */
@Module({
  imports: [CatsModule],
  providers: [
    /**
     * ── グローバル束縛（DI 可能版）──
     *
     * `app.useGlobalFilters(new AllExceptionsFilter())` でも登録できるが、
     * それはモジュールの外側での生成なので **DI が効かない**。
     * APP_FILTER / APP_GUARD / APP_INTERCEPTOR / APP_PIPE トークンを使って
     * providers に登録すると、どのモジュールに書いてもグローバルに効きつつ
     * コンストラクタ注入が使える。
     *
     * この書き方自体が「カスタムプロバイダ」の例にもなっている
     * （クラスをそのまま並べるのではなく { provide, useClass } で登録する形）。
     */
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
  ],
})
export class AppModule implements NestModule {
  /**
   * ── Middleware（バインド）──
   *
   * middleware だけは `@Module()` のプロパティで指定できず、
   * `NestModule` を実装して `configure()` の中で `MiddlewareConsumer` に登録する。
   *
   * `forRoutes()` に渡せるもの:
   *   - 文字列パス            → 'cats'
   *   - { path, method }      → { path: 'cats', method: RequestMethod.GET }
   *   - コントローラクラス    → CatsController（実務ではこれが一番多い）
   *
   * `.exclude()` で特定経路だけ除外、`.apply(a, b, c)` で複数を順に適用できる。
   * `configure()` は async にしてもよい。
   */
  configure(consumer: MiddlewareConsumer) {
    consumer
      // クラス middleware（DI あり）と関数 middleware を混在させられる。
      // 並べた順に実行される: LoggerMiddleware → attachUser → (Guard → Pipe → handler)
      .apply(LoggerMiddleware, attachUser)
      // 経路を絞りたい場合はこう書ける:
      //   .exclude({ path: 'cats/docs', method: RequestMethod.GET })
      //   .forRoutes({ path: 'cats/{*splat}', method: RequestMethod.GET })
      // ワイルドカードは Express v5 に合わせて名前付き（{*splat}）を使う。
      .forRoutes(CatsController);
  }
}
