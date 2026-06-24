/**
 * カテゴリ関連の公開関数（google.script.run から呼ばれる）。
 */

/**
 * 有効な固定カテゴリを sort_order 昇順で返す（U3 の作成フォーム等で使用）。
 * @returns {Array<{category_id: string, name: string, sort_order: number}>|{ok: false, error: string}}
 */
function apiListCategories() {
  try {
    return CategoryRepository.listActive().map(function (c) {
      return { category_id: c.category_id, name: c.name, sort_order: c.sort_order };
    });
  } catch (e) {
    console.error('apiListCategories failed', e);
    return { ok: false, error: 'カテゴリを取得できませんでした' };
  }
}
