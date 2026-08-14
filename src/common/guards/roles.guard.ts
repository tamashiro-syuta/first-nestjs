import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { RequestWithUser } from '../interfaces/auth-user.interface';
import { Roles } from '../decorators/roles.decorator';

/**
 * ── Guards ────────────────────────────────────────────────────────────
 *
 * Guard = 「このリクエストをルートハンドラに通してよいか」だけを判定するクラス。
 * 責務は単一。主用途は *認可(authorization)*。
 *
 * 実行順（重要）:
 *   Middleware → **Guard** → Interceptor(前半) → Pipe → ハンドラ
 *              → Interceptor(後半) → Exception filter
 *
 * Middleware との決定的な違いは `ExecutionContext` を受け取ること。
 * これにより「次にどのクラスのどのメソッドが実行されるか」を知れるので、
 * ハンドラに貼られたメタデータ（@Roles）を読んで判定できる。
 * → Rails の `before_action :require_admin, only: [:create]` に近い立ち位置。
 *
 * 戻り値:
 *   true            → 通す
 *   false           → Nest が自動で ForbiddenException を投げる
 *   Promise/Observable も返せる（非同期判定OK）
 *   別のステータスにしたければ自分で例外を throw する（下の UnauthorizedException）
 */
@Injectable()
export class RolesGuard implements CanActivate {
  // Guard も Provider なのでコンストラクタ注入が使える。
  // Reflector はフレームワークが最初から提供している（@nestjs/core）。
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // ハンドラに貼られた @Roles([...]) を読む。
    // クラスとメソッド両方を見たい場合は reflector.getAllAndOverride() を使う。
    const requiredRoles = this.reflector.get(Roles, context.getHandler());

    // メタデータが無い＝ロール制限なしのルート
    if (!requiredRoles) {
      return true;
    }

    // ExecutionContext は ArgumentsHost を継承しており、
    // switchToHttp() で HTTP 固有の req/res を取り出せる
    // （WebSocket / gRPC でも同じ Guard を使い回せるようにするための抽象化）。
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const user = request.user;

    if (!user) {
      // false を返すと 403 になるが、未認証は 401 が適切なので自分で投げる。
      // Guard が投げた例外も exception filter が処理する。
      throw new UnauthorizedException(
        '認証されていません（x-user-roles ヘッダを付けてください）',
      );
    }

    return requiredRoles.some((role) => user.roles.includes(role));
  }
}
