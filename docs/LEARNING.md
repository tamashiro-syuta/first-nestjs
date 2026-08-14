# NestJS Overview 学習メモ

[docs.nestjs.com](https://docs.nestjs.com) の **OVERVIEW** 全10章を、`cats` リソース1本で
最小実装したサンプル。各ファイルの冒頭コメントに、対応する章の要点と
Rails / Next.js / Hono / Go との対比を書いてある。

## 章 ↔ ファイル対応表

| 章 | 主なファイル | 実装したもの |
| --- | --- | --- |
| First steps | `src/main.ts` | `NestFactory.create<NestExpressApplication>()`、グローバル middleware、`app.set('query parser')` の言及 |
| Controllers | `src/cats/cats.controller.ts` | ルーティング、`@Get/@Post/@Put/@Delete`、`@Param/@Query/@Body`、`@HttpCode`、`@Header`、`@Redirect`、`@Res({ passthrough })`、DTO |
| Providers | `src/cats/cats.service.ts` | `@Injectable()`、コンストラクタ注入、シングルトンスコープ、インメモリ状態 |
| Modules | `src/cats/cats.module.ts` / `src/app.module.ts` | フィーチャーモジュール、ルートモジュール、`imports`/`providers`/`controllers`、カプセル化 |
| Middleware | `src/common/middleware/*.ts` | クラス版（DI あり）、関数版、`configure()` によるバインド、`app.use()` によるグローバル適用 |
| Exception filters | `src/common/filters/*.ts`, `src/cats/exceptions/*.ts` | `@Catch(HttpException)`、`@Catch()` + `HttpAdapterHost`、独自例外階層、`APP_FILTER` |
| Pipes | `src/common/pipes/zod-validation.pipe.ts`, `src/cats/dto/*.ts` | 自作 `PipeTransform`、組み込み `ParseIntPipe`、変換（string → number）と検証 |
| Guards | `src/common/guards/roles.guard.ts` | `CanActivate`、`ExecutionContext`、`Reflector` でのメタデータ読み出し |
| Interceptors | `src/common/interceptors/*.ts` | `tap` による前後処理、`map` によるレスポンス整形、`APP_INTERCEPTOR` |
| Custom decorators | `src/common/decorators/*.ts` | `Reflector.createDecorator`、`createParamDecorator`、`applyDecorators` |

## リクエストが通る順番

```
リクエスト
  │
  ├─ Middleware            requestId → LoggerMiddleware → attachUser
  │                        （まだどのハンドラが動くか分からない層）
  ├─ Guard                 RolesGuard（ExecutionContext を持つ＝ハンドラを知っている）
  ├─ Interceptor（前半）   LoggingInterceptor の next.handle() より前
  ├─ Pipe                  ZodValidationPipe / ParseIntPipe（引数を検証・変換）
  ├─ ハンドラ              CatsController のメソッド → CatsService
  ├─ Interceptor（後半）   TransformInterceptor の map → { data: ... }
  └─ Exception filter      例外が出た場合のみ。HttpExceptionFilter → AllExceptionsFilter
```

Guard が Pipe より **先** に走るのが直感に反しやすい。
不正なボディを未認証で POST すると 400 ではなく 401 が返る（e2e テストで固定している）。

## バインドのスコープと DI

| 方法 | スコープ | DI |
| --- | --- | --- |
| `@UseGuards(X)` などをメソッドに | メソッド | 可（クラスを渡した場合） |
| 同上をクラスに | コントローラ | 可 |
| `app.useGlobalX(new X())` | グローバル | **不可**（モジュール外での生成のため） |
| `{ provide: APP_X, useClass: X }` | グローバル | 可 |

このプロジェクトではグローバル束縛を全て `APP_*` トークン方式にしてある
（`src/app.module.ts`）。e2e テストでも同じ構成が再現されるという副次的な利点がある。

## 動かし方

```bash
pnpm start:dev

# 一覧（Interceptor が { data } で包む / Cache-Control ヘッダ）
curl -i localhost:3000/cats

# クエリ検証＋変換。limit=abc なら 400
curl 'localhost:3000/cats?limit=1&breed=Bombay'

# 自作 @User() デコレータ。requestedBy が Alan になる
curl -H 'x-user-roles: admin' localhost:3000/cats

# 404（CatNotFoundException → HttpExceptionFilter）
curl localhost:3000/cats/999

# 400（ParseIntPipe がハンドラ実行前に弾く）
curl localhost:3000/cats/abc

# 401（Guard: 未認証）
curl -X POST localhost:3000/cats -H 'content-type: application/json' -d '{"name":"Shiro","age":1,"breed":"Persian"}'

# 403（Guard: ロール不足）
curl -X POST localhost:3000/cats -H 'x-user-roles: user' -H 'content-type: application/json' -d '{"name":"Shiro","age":1,"breed":"Persian"}'

# 201
curl -X POST localhost:3000/cats -H 'x-user-roles: admin' -H 'content-type: application/json' -d '{"name":"Shiro","age":1,"breed":"Persian"}'

# 400（zod の issues が返る）
curl -X POST localhost:3000/cats -H 'x-user-roles: admin' -H 'content-type: application/json' -d '{"name":"","age":-1}'

# @Res({ passthrough: true }) で付けたヘッダ
curl -i localhost:3000/cats/stats

# 301 リダイレクト
curl -i localhost:3000/cats/docs

# 204
curl -i -X DELETE -H 'x-user-roles: admin' localhost:3000/cats/1
```

```bash
pnpm test      # CatsService の単体テスト（Test.createTestingModule）
pnpm test:e2e  # 各レイヤの効き目をレスポンスから確認する e2e
```

## 意図的に採らなかった選択

- **バリデーションは zod**。公式 Pipes 章が最初に示す方式で、依存が zod のみ。
  実務で多い class-validator + 組み込み `ValidationPipe` を使う場合は、DTO を
  class にしてデコレータを付ける必要がある（`metatype` を実行時に読むため）。
- **認証はフェイク**。`x-user-roles` ヘッダをそのまま信用しているだけで検証は無い。
  本物は `security/authentication` 章（Passport / JWT）の担当。
- **永続化なし**。`CatsService` はプロセス内配列。再起動で消える。
