import { Test, type TestingModule } from '@nestjs/testing';
import { CatNotFoundException } from './exceptions/cat-not-found.exception';
import { CatsService } from './cats.service';

/**
 * ── Providers（テスト）─────────────────────────────────────────────────
 *
 * `Test.createTestingModule()` は本番と同じ DI コンテナをテスト用に組み立てる。
 * `@Module()` と同じメタデータを渡し、`compile()` で解決してから `get()` で取り出す。
 *
 * 依存を差し替えたい場合は `.overrideProvider(X).useValue(fake)` を使う。
 * CatsService は外部依存を持たないので、そのまま実物を使っている。
 */
describe('CatsService', () => {
  let service: CatsService;

  beforeEach(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [CatsService],
    }).compile();

    service = moduleRef.get(CatsService);
  });

  it('limit で件数を絞る', () => {
    expect(service.findAll({ limit: 1 })).toHaveLength(1);
  });

  it('breed で絞り込む', () => {
    const cats = service.findAll({ limit: 10, breed: 'Bombay' });

    expect(cats).toHaveLength(1);
    expect(cats[0].name).toBe('Kuro');
  });

  it('作成した猫を取得できる', () => {
    const created = service.create({ name: 'Shiro', age: 1, breed: 'Persian' });

    expect(service.findOne(created.id)).toEqual(created);
  });

  it('存在しない id は CatNotFoundException', () => {
    expect(() => service.findOne(999)).toThrow(CatNotFoundException);
  });

  it('削除すると取得できなくなる', () => {
    service.remove(1);

    expect(() => service.findOne(1)).toThrow(CatNotFoundException);
  });
});
