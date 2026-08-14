/**
 * ドメインモデル。Service が扱う内部表現で、DTO（外部との受け渡し用の形）とは
 * 意図的に分けている。
 *
 * interface はトランスパイル時に消えるので、実行時に型情報が要る場面
 * （Pipe の `metadata.metatype` など）では使えない。
 * → 詳しくは dto/create-cat.dto.ts のコメント参照。
 */
export interface Cat {
  id: number;
  name: string;
  age: number;
  breed: string;
}
