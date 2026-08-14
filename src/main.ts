import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { requestId } from './common/middleware/request-id.middleware';

/**
 * ── First steps（エントリポイント）─────────────────────────────────────
 *
 * `NestFactory.create()` にルートモジュールを渡すとアプリケーションインスタンスが
 * 返る。ここで初めて Nest がモジュールグラフを走査し、全 Provider を生成して
 * 依存を解決する（＝起動時に配線が確定する。Go で main に配線を書くのと同じ位置づけ）。
 *
 * ジェネリクスで `NestExpressApplication` を指定しているのは、Express 固有の API
 * （`app.set()` など）を型付きで呼びたいから。Nest はプラットフォーム非依存で、
 * express / fastify のどちらでも同じアプリコードが動く。素の
 * `NestFactory.create(AppModule)` でも構わない。
 *
 * 起動時エラーは既定で exit code 1。例外として投げさせたいなら
 * `NestFactory.create(AppModule, { abortOnError: false })`。
 */
async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  /**
   * ── Middleware（グローバル適用）──
   *
   * `app.use()` は全経路に効くが、Nest の DI コンテナの外側で動くため
   * Provider を注入できない。関数 middleware 専用と考えてよい。
   * DI が必要なら app.module.ts の `configure()` でクラス middleware を登録する。
   */
  app.use(requestId);

  /**
   * ── 参考: グローバル束縛のもう一方の書き方 ──
   *
   *   app.useGlobalFilters(new AllExceptionsFilter(httpAdapter));
   *   app.useGlobalGuards(new RolesGuard());
   *   app.useGlobalInterceptors(new LoggingInterceptor());
   *   app.useGlobalPipes(new ValidationPipe());
   *
   * どれもモジュール外での生成なので DI が効かない。
   * このプロジェクトでは DI が効く APP_* トークン方式を採用している
   * （app.module.ts の providers 参照）。
   *
   * ── 参考: ネストしたクエリ（?filter[where][name]=John）を扱う場合 ──
   *   app.set('query parser', 'extended');
   */

  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
