import { z } from 'zod';

/**
 * ── Controllers（クエリパラメータ）+ Pipes（変換）──────────────────────
 *
 * クエリ文字列の値は **必ず string** で届く（`?limit=10` → `'10'`）。
 * そこで `z.coerce` を使い、検証と同時に number へ変換している。
 * これが Pipe の transformation ユースケースそのもの。
 * 組み込みだと `@Query('limit', new DefaultValuePipe(10), ParseIntPipe)` に相当。
 *
 * ネストしたクエリ（`?filter[where][name]=John`）を扱いたい場合は
 * Express 側のパーサ設定が要る → main.ts のコメント参照。
 */
export const listCatsQuerySchema = z.object({
  limit: z.coerce.number().int().positive().default(10),
  breed: z.string().min(1).optional(),
});

export type ListCatsQuery = z.infer<typeof listCatsQuerySchema>;
