import { type INestApplication } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from './../src/app.module';
import type { Cat } from './../src/cats/interfaces/cat.interface';

/** TransformInterceptor が包んだ後の形。supertest の res.body は any なのでここで型を当てる */
type Envelope<T> = { data: T };
/** HttpExceptionFilter が組み立てるエラーレスポンスの形 */
type ErrorBody = { statusCode: number; timestamp: string; path: string };

/**
 * ── e2e テスト ─────────────────────────────────────────────────────────
 *
 * AppModule ごと立ち上げるので、Middleware / Guard / Interceptor / Pipe /
 * Exception filter が本番と同じ順序で全部動く。各レイヤの効き目を
 * レスポンスから確認するのが一番手っ取り早い。
 *
 * 注意: `main.ts` の `app.use(requestId)` はここでは走らない。
 * bootstrap() を経由しないので、グローバル束縛はテスト側で再現する必要がある。
 * （これも「モジュール内で APP_* を使うほうがテストしやすい」理由のひとつ）
 */
describe('Cats (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET /cats — TransformInterceptor が { data } で包む', () => {
    return request(app.getHttpServer())
      .get('/cats')
      .expect(200)
      .expect('Cache-Control', 'no-store')
      .expect((res) => {
        const { data } = res.body as Envelope<{
          requestedBy: string;
          cats: Cat[];
        }>;
        expect(data.requestedBy).toBe('anonymous');
        expect(data.cats).toHaveLength(2);
      });
  });

  it('GET /cats — attachUser + @User() でユーザーが取れる', () => {
    return request(app.getHttpServer())
      .get('/cats')
      .set('x-user-roles', 'admin')
      .expect(200)
      .expect((res) =>
        expect(
          (res.body as Envelope<{ requestedBy: string }>).data.requestedBy,
        ).toBe('Alan'),
      );
  });

  it('GET /cats?limit=1 — ZodValidationPipe が string を number に変換', () => {
    return request(app.getHttpServer())
      .get('/cats?limit=1')
      .expect(200)
      .expect((res) =>
        expect((res.body as Envelope<{ cats: Cat[] }>).data.cats).toHaveLength(
          1,
        ),
      );
  });

  it('GET /cats?limit=abc — 検証失敗で 400', () => {
    return request(app.getHttpServer()).get('/cats?limit=abc').expect(400);
  });

  it('GET /cats/999 — CatNotFoundException が HttpExceptionFilter を通って 404', () => {
    return request(app.getHttpServer())
      .get('/cats/999')
      .expect(404)
      .expect((res) => {
        const body = res.body as ErrorBody;
        expect(body.path).toBe('/cats/999');
        expect(body.timestamp).toBeDefined();
      });
  });

  it('GET /cats/abc — ParseIntPipe が 400 を投げハンドラは実行されない', () => {
    return request(app.getHttpServer()).get('/cats/abc').expect(400);
  });

  it('GET /cats/stats — @Res({ passthrough: true }) でヘッダを付けつつ戻り値も使える', () => {
    return request(app.getHttpServer())
      .get('/cats/stats')
      .expect(200)
      .expect('x-total-count', '2')
      .expect((res) =>
        expect((res.body as Envelope<{ total: number }>).data.total).toBe(2),
      );
  });

  it('GET /cats/docs — @Redirect が 301 を返す', () => {
    return request(app.getHttpServer())
      .get('/cats/docs')
      .expect(301)
      .expect('Location', 'https://docs.nestjs.com');
  });

  it('POST /cats — ロール無しは RolesGuard が 401', () => {
    return request(app.getHttpServer())
      .post('/cats')
      .send({ name: 'Shiro', age: 1, breed: 'Persian' })
      .expect(401);
  });

  it('POST /cats — ロール不足は RolesGuard が 403', () => {
    return request(app.getHttpServer())
      .post('/cats')
      .set('x-user-roles', 'user')
      .send({ name: 'Shiro', age: 1, breed: 'Persian' })
      .expect(403);
  });

  it('POST /cats — admin なら 201', () => {
    return request(app.getHttpServer())
      .post('/cats')
      .set('x-user-roles', 'admin')
      .send({ name: 'Shiro', age: 1, breed: 'Persian' })
      .expect(201)
      .expect((res) => expect((res.body as Envelope<Cat>).data.id).toBe(3));
  });

  it('POST /cats — Guard は Pipe より先に走るので、不正ボディでも未認証なら 401', () => {
    return request(app.getHttpServer()).post('/cats').send({}).expect(401);
  });

  it('DELETE /cats/1 — @HttpCode(204)', () => {
    return request(app.getHttpServer())
      .delete('/cats/1')
      .set('x-user-roles', 'admin')
      .expect(204);
  });
});
