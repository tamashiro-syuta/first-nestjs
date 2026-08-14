import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type {
  AuthUser,
  RequestWithUser,
} from '../interfaces/auth-user.interface';

/**
 * ── Custom decorators（パラメータデコレータ）────────────────────────────
 *
 * `@Body()` `@Param()` `@Query()` と同じ仕組みの自作版を `createParamDecorator`
 * で作れる。ハンドラの中で毎回 `const user = req.user` と書く代わりに
 * `findAll(@User() user: AuthUser)` と宣言的に受け取れる。
 *
 * Rails の Concern（モジュールを include してメソッドを追加する仕組み）とは別物。
 * Concern は呼び出し側が `current_user` のように自分で明示的に呼ぶ必要があるが、
 * こちらはハンドラーの引数として宣言するだけで Nest が自動的にこのファクトリ関数を
 * 呼び出し値を注入してくれる（宣言的）。感覚的には ApplicationController の
 * `current_user` ヘルパーメソッドに近いが、呼び出し自体を自動化した版という位置づけ。
 *
 * ファクトリ関数の引数:
 *   data → デコレータに渡した値。`@User('firstName')` なら 'firstName'
 *   ctx  → ExecutionContext（Guard / Interceptor と同じもの）
 *
 * Pipe も効く。`@User(new ValidationPipe({ validateCustomDecorators: true }))`
 * のように書けば自作デコレータの戻り値も検証できる
 * （ValidationPipe はデフォルトではカスタムデコレータを検証しない）。
 */
export const User = createParamDecorator(
  (data: keyof AuthUser | undefined, ctx: ExecutionContext) => {
    // switchToHttp().getRequest() は query/body いずれか片方ではなく、
    // Express の req をまるごと返す（query, body, params, headers, user...全部入り）。
    // switchToHttp() を挟むのは、ExecutionContext が HTTP/WebSocket/gRPC 共通の
    // 抽象なので「ここでは HTTP として扱う」と明示する必要があるため。
    // @Body() や @Query() も内部では同じ req から該当プロパティを抜き出しているだけ。
    const request = ctx.switchToHttp().getRequest<RequestWithUser>();
    const user = request.user; // attach-user.middleware.ts:29 がミドルウェアの段階で手動でセットしたカスタムプロパティ

    // data 指定ありなら該当プロパティだけ、なければユーザーオブジェクト全体を返す
    return data ? user?.[data] : user;
  },
);
