import type { NextFunction, Request, Response } from 'express';
import type { RequestWithUser } from '../interfaces/auth-user.interface';

/**
 * ── Middleware（認証の担当レイヤ）───────────────────────────────────────
 *
 * 公式ドキュメント（Guards の章）曰く:
 *   「トークン検証や request へのプロパティ付与は特定のルートコンテキストと
 *     強く結びつかないので、middleware は *認証(authentication)* に向いている」
 *   「一方 middleware は次にどのハンドラが動くかを知らないので *認可(authorization)*
 *     には向かない。そちらは Guard の仕事」
 *
 * つまり責務分担は:
 *   Middleware → 「誰なのか」を確定させて request に載せる（このファイル）
 *   Guard      → 「その人がこのハンドラを叩いてよいか」を判定する（roles.guard.ts）
 *
 * 学習用のフェイク実装。`x-user-roles: admin,user` のようなヘッダを
 * そのまま信用してユーザーを組み立てているだけで、検証は一切していない。
 */
export function attachUser(req: Request, _res: Response, next: NextFunction) {
  const rawRoles = req.header('x-user-roles');

  if (rawRoles) {
    (req as RequestWithUser).user = {
      id: 101,
      firstName: 'Alan',
      roles: rawRoles.split(',').map((role) => role.trim()),
    };
  }

  next();
}
