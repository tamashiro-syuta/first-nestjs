import type { Request } from 'express';

/**
 * ここでの interface / type は DDD や Clean Architecture でいう「差し替え可能な
 * 実装を持つ抽象化（依存性逆転）」ではない。メソッドを持たない純粋なデータ形状の
 * 型注釈で、実行時には消える。複数ファイルが同じ形を共有する必要があるため
 * 1箇所にまとめているだけ（DRY）。実際に参照しているのは以下の3箇所:
 *   - attach-user.middleware.ts（req.user に書き込む）
 *   - user.decorator.ts（req.user から読み出す）
 *   - roles.guard.ts（req.user から読み出す）
 */

/**
 * 学習用の擬似的な認証済みユーザー。
 * 実運用では Passport / JWT などが検証したうえで request に載せる。
 * ここでは attach-user.middleware.ts がヘッダから組み立てるだけのフェイク。
 */
export interface AuthUser {
  id: number;
  firstName: string;
  roles: string[];
}

/**
 * Node.js 界隈では「認証済みユーザーを request オブジェクトに生やす」のが慣習。
 * (Rails の `current_user`、Go の `context.WithValue(ctx, userKey, u)` に相当)
 * Express の型には `user` が無いので、こちらで交差型を定義して型安全に扱う。
 */
export type RequestWithUser = Request & { user?: AuthUser };
