/**
 * categories シートの参照。有効カテゴリを sort_order 昇順で取得する。
 *
 * 依存方向: services / api から呼ばれる下層。ビジネスロジックは持たない。
 * 並び替え・抽出の中核は純粋関数 filterActiveSorted_ に切り出してテスト可能にする。
 */
const CategoryRepository = {
  /**
   * 有効カテゴリを sort_order 昇順で返す。
   * @returns {Array<Object>} { category_id, name, sort_order, active }
   */
  listActive: function () {
    const rows = SheetRepository.findAll(SHEETS.CATEGORIES);
    return filterActiveSorted_(rows);
  },
};

/**
 * スプレッドシートの真偽値を正規化する（boolean true / 'TRUE'（大小無視）/ 1 を真とみなす）。
 * @param {*} v
 * @returns {boolean}
 */
function normalizeBool_(v) {
  if (v === true) return true;
  if (typeof v === 'number') return v === 1;
  return String(v == null ? '' : v).trim().toUpperCase() === 'TRUE';
}

/**
 * カテゴリ行から active のみを抽出し sort_order 昇順で返す純粋関数。
 * sort_order は数値化して比較する（未設定は末尾）。
 * @param {Array<Object>} rows
 * @returns {Array<Object>}
 */
function filterActiveSorted_(rows) {
  return (rows || [])
    .filter(function (r) { return normalizeBool_(r.active); })
    .sort(function (a, b) {
      const sa = Number(a.sort_order);
      const sb = Number(b.sort_order);
      const na = isNaN(sa) ? Number.MAX_SAFE_INTEGER : sa;
      const nb = isNaN(sb) ? Number.MAX_SAFE_INTEGER : sb;
      return na - nb;
    });
}
