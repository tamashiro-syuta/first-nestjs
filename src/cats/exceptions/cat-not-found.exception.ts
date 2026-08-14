import { HttpStatus, NotFoundException } from '@nestjs/common';

/**
 * ── Exception filters（独自例外）────────────────────────────────────────
 *
 * 組み込みの `HttpException` とそのサブクラス
 * （NotFoundException / BadRequestException / ForbiddenException ...）は
 * Nest の例外レイヤが自動的に適切な HTTP レスポンスへ変換してくれる。
 *
 * 独自例外を作るときは必ず HttpException 系を継承すること。
 * 継承していれば追加の配線なしにステータスコードが正しく付く。
 *
 * 補足: HttpException 系は `IntrinsicException` を継承しており、
 *       「アプリの正常系の一部」とみなされてデフォルトではログに出ない。
 *       ログしたければ自作 filter で拾う（common/filters/all-exceptions.filter.ts）。
 *
 * 配置について: Cat 固有のメッセージ（id）を組み立てる例外なので、
 * 横断的な common/ ではなく cats/ にコロケーションしている。
 * 複数の無関係な feature から使う汎用例外になって初めて common/ に上げる。
 */
export class CatNotFoundException extends NotFoundException {
  constructor(id: number) {
    // 第1引数: レスポンスボディ（string ならメッセージのみ上書き）
    // 第2引数: options（description / cause）
    super(`Cat #${id} は存在しません`, {
      description: `HTTP ${HttpStatus.NOT_FOUND}`,
    });
  }
}
