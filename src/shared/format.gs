/**
 * 整形・変換ユーティリティ（純粋・低依存）。
 *
 * - escapeHtml: HtmlService は自動エスケープしないため、ユーザー入力の出力時に必ず通す。
 * - rowsToObjects: スプレッドシートの一括 getValues() 結果をオブジェクト配列へ変換。
 * - formatDateTime: 一覧・詳細の日時表示（M/D(曜) HH:mm）。
 */

/**
 * HTML 特殊文字をエスケープする。null/undefined は空文字相当に安全化。
 * @param {*} str
 * @returns {string}
 */
function escapeHtml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * getDataRange().getValues() の二次元配列を、ヘッダ行をキーにしたオブジェクト配列へ変換する。
 * 1 行目をヘッダとして扱う。ヘッダのみ／空の場合は空配列を返す。
 * @param {Array<Array<*>>} values
 * @returns {Array<Object>}
 */
function rowsToObjects(values) {
  if (!values || values.length < 2) return [];
  const header = values[0];
  const rows = values.slice(1);
  return rows.map(function (row) {
    const obj = {};
    for (let i = 0; i < header.length; i++) {
      obj[header[i]] = row[i];
    }
    return obj;
  });
}

/**
 * オブジェクトを、指定した列順の配列（1 行分）に変換する。未定義の列は空文字。
 * append/updateRow でヘッダ順の行を作るのに使う。
 * @param {Object} record
 * @param {Array<string>} columns
 * @returns {Array<*>}
 */
function objectToRow(record, columns) {
  return columns.map(function (col) {
    const v = record[col];
    return v === undefined || v === null ? '' : v;
  });
}

const WEEKDAY_JA = ['日', '月', '火', '水', '木', '金', '土'];

/**
 * 日時を `M/D(曜) HH:mm` で整形する。Date でない／不正な場合は空文字。
 * @param {Date|string|number} value
 * @returns {string}
 */
function formatDateTime(value) {
  if (value === undefined || value === null || value === '') return '';
  const d = (value instanceof Date) ? value : new Date(value);
  if (isNaN(d.getTime())) return '';
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const w = WEEKDAY_JA[d.getDay()];
  const hh = ('0' + d.getHours()).slice(-2);
  const mm = ('0' + d.getMinutes()).slice(-2);
  return m + '/' + day + '(' + w + ') ' + hh + ':' + mm;
}
