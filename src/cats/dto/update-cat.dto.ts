import { z } from 'zod';
import { createCatSchema } from './create-cat.dto';

/**
 * 更新は部分更新にしたいので `.partial()` で全フィールドを optional にする。
 * （NestJS 実務では @nestjs/mapped-types の `PartialType()` を使うことが多いが、
 *   zod 方式なら標準の合成メソッドでそのまま書ける）
 */
export const updateCatSchema = createCatSchema.partial();

export type UpdateCatDto = z.infer<typeof updateCatSchema>;
