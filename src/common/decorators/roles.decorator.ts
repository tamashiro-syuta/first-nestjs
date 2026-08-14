import { Reflector } from '@nestjs/core';

/**
 * ── Custom decorators（メタデータ付与）──────────────────────────────────
 *
 * `Reflector.createDecorator<T>()` は「ハンドラ/クラスに型付きメタデータを
 * 貼り付けるデコレータ」を生成する。貼った値は Guard や Interceptor から
 * `reflector.get(Roles, context.getHandler())` で読み出せる。
 *
 * 旧来の `@SetMetadata('roles', [...])` と等価だが、キー文字列を共有せずに済み
 * 型も付くのでこちらが推奨。
 *
 * 使い方: `@Roles(['admin'])`（引数は string[] 1個。可変長引数ではない）
 * 直接使わず、auth.decorator.ts の `@Auth('admin')` 経由で使っている。
 */
export const Roles = Reflector.createDecorator<string[]>();
