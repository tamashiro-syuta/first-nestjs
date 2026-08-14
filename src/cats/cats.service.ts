import { Injectable } from '@nestjs/common';
import { CatNotFoundException } from './exceptions/cat-not-found.exception';
import type { CreateCatDto } from './dto/create-cat.dto';
import type { ListCatsQuery } from './dto/list-cats.query';
import type { UpdateCatDto } from './dto/update-cat.dto';
import type { Cat } from './interfaces/cat.interface';

/**
 * ── Providers ─────────────────────────────────────────────────────────
 *
 * Provider = DI コンテナに管理させるクラスの総称（service / repository /
 * factory / helper など）。Controller は HTTP の入出力だけを担当し、
 * 込み入った処理は Provider に委譲するのが基本設計。
 *
 * `@Injectable()` はこのクラスを Nest の IoC コンテナが管理してよいと示すマーカー。
 * これを付けたうえでモジュールの `providers` に登録すると、
 * 他クラスがコンストラクタで型を書くだけで注入を受けられる。
 *   → Go で `NewCatsHandler(svc *CatsService)` と手で配線していた部分を
 *     コンテナが肩代わりする、と考えると分かりやすい。
 *
 * スコープ:
 *   デフォルトは **シングルトン**。アプリ起動時に1個だけ生成され、
 *   全リクエストで共有される（Node.js はリクエストごとにスレッドを立てないので
 *   これで安全）。リクエスト単位のライフタイムが要る場合のみ request-scoped にする。
 *
 * 状態はプロセス内メモリに持つ。学習用なので DB は使わない。
 */
@Injectable()
export class CatsService {
  private readonly cats: Cat[] = [
    { id: 1, name: 'Mikan', age: 3, breed: 'Munchkin' },
    { id: 2, name: 'Kuro', age: 5, breed: 'Bombay' },
  ];
  private nextId = 3;

  findAll(query: ListCatsQuery): Cat[] {
    const filtered = query.breed
      ? this.cats.filter((cat) => cat.breed === query.breed)
      : this.cats;

    return filtered.slice(0, query.limit);
  }

  findOne(id: number): Cat {
    const cat = this.cats.find((c) => c.id === id);

    // 見つからないという事実をここで例外にする。
    // Controller で if 分岐して 404 を組み立てるのではなく、ドメイン層で投げて
    // exception filter に翻訳させるのが Nest の流儀。
    if (!cat) {
      throw new CatNotFoundException(id);
    }

    return cat;
  }

  create(dto: CreateCatDto): Cat {
    const cat: Cat = { id: this.nextId++, ...dto };
    this.cats.push(cat);
    return cat;
  }

  update(id: number, dto: UpdateCatDto): Cat {
    const cat = this.findOne(id);
    Object.assign(cat, dto);
    return cat;
  }

  remove(id: number): void {
    const cat = this.findOne(id);
    this.cats.splice(this.cats.indexOf(cat), 1);
  }
}
