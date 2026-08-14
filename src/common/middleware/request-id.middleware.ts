import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

/**
 * ── Middleware（関数型 / functional middleware）──────────────────────────
 *
 * Middleware は「ルートハンドラの *前* に呼ばれる関数」。実体は Express の
 * middleware そのものなので、Hono の `app.use(async (c, next) => ...)` や
 * Go の `func(http.Handler) http.Handler` と同じレイヤだと思ってよい。
 *
 * できること:
 *   - 任意のコードを実行する
 *   - request / response オブジェクトを書き換える
 *   - リクエスト・レスポンスサイクルをここで終わらせる
 *   - `next()` で次の middleware に処理を渡す
 *   ※ サイクルを終わらせないなら必ず `next()` を呼ぶこと。呼ばないと request が
 *      ハングする（Hono と違って「呼ばなければ勝手に次へ進む」ことはない）。
 *
 * 依存注入(DI)が不要なら、クラスではなくただの関数で書くのが公式推奨。
 * → 比較用にクラス版を logger.middleware.ts に置いてある。
 *
 * この関数は main.ts で `app.use()` に渡してグローバル適用している。
 * 注意: `app.use()` で登録した middleware からは DI コンテナに触れない。
 *       DI が要るならクラス middleware + `configure()` を使う（app.module.ts 参照）。
 */
export function requestId(req: Request, res: Response, next: NextFunction) {
  const id = req.header('x-request-id') ?? randomUUID();

  // 後続の middleware / filter から参照できるようヘッダに載せ替えておく
  req.headers['x-request-id'] = id;
  res.setHeader('x-request-id', id);

  next();
}
