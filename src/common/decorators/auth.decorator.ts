import { UseGuards, applyDecorators } from '@nestjs/common';
import { RolesGuard } from '../guards/roles.guard';
import { Roles } from './roles.decorator';

/**
 * ── Custom decorators（デコレータ合成）──────────────────────────────────
 *
 * `applyDecorators()` は複数のデコレータを 1 個にまとめるヘルパー。
 * 認可まわりは「メタデータ付与」と「Guard のバインド」がいつもセットになるので、
 * まとめて `@Auth('admin')` と書けるようにしておくと呼び出し側が読みやすい。
 *
 * これが無いと毎回こう書くことになる:
 *   @Roles(['admin'])
 *   @UseGuards(RolesGuard)
 *
 * 実務では `@ApiBearerAuth()`（Swagger）などもここに畳み込むことが多い。
 */
export function Auth(...roles: string[]) {
  return applyDecorators(Roles(roles), UseGuards(RolesGuard));
}
