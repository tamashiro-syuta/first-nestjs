import { z } from 'zod';

/**
 * ── Controllers（DTO）+ Pipes（スキーマ）───────────────────────────────
 *
 * DTO = Data Transfer Object。ネットワーク越しにどんな形でデータを送るかの定義。
 *
 * 公式ドキュメントは DTO を **class** で書くことを推奨している。理由は
 * 「interface はトランスパイルで消えるが class は実行時に残るので、Pipe が
 *  `metadata.metatype` から型を取れる」から。これは class-validator +
 * 組み込み ValidationPipe を使う場合に効いてくる話。
 *
 * ここでは zod 方式を採ったので事情が違う:
 *   - 検証の実体は「スキーマの値」であって型ではない
 *   - TypeScript の型は `z.infer` でスキーマから導出する（型定義を二重に書かない）
 *   - よって実行時に型情報は不要 → type エイリアスで十分
 *
 * Hono + zValidator や Go の struct タグ付きバリデーションに近い感覚。
 */
export const createCatSchema = z.object({
  name: z.string().min(1),
  age: z.number().int().nonnegative(),
  breed: z.string().min(1),
});

export type CreateCatDto = z.infer<typeof createCatSchema>;
