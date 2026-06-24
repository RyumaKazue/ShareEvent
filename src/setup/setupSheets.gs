/**
 * 初期化スクリプト。GAS エディタから手動実行する。
 *
 * - 6 シート（events/participations/ideas/reactions/categories/admins）を
 *   （無ければ）作成し、ヘッダ行を COLUMNS の定義で書き込む。
 * - categories シートに DEFAULT_CATEGORIES を採番付きで投入する（未投入の場合のみ）。
 *
 * 再実行しても安全（既存シートはヘッダを確認・補完するのみ。既存データは消さない）。
 *
 * standalone スクリプトのため、対象スプレッドシートはスクリプトプロパティ
 * SPREADSHEET_ID で解決する。未設定の場合は新規作成して ID を保存する
 * （既存スプレッドシートを使う場合は事前に setSpreadsheetId("<ID>") を実行）。
 */
function setupSheets() {
  const ss = resolveOrCreateSpreadsheet_();

  Object.keys(SHEETS).forEach(function (key) {
    const sheetName = SHEETS[key];
    ensureSheetWithHeader_(ss, sheetName, COLUMNS[sheetName]);
  });

  seedCategories_();

  // 既定で作成される空の 'シート1' / 'Sheet1' が残っていれば削除（任意）
  removeDefaultEmptySheet_(ss);

  Logger.log('setupSheets 完了: ' + Object.keys(SHEETS).map(function (k) { return SHEETS[k]; }).join(', '));
  Logger.log('対象スプレッドシート: ' + ss.getUrl());
}

/**
 * シートが無ければ作成し、1 行目をヘッダで埋める。既存ならヘッダの不足を補完する。
 * @param {GoogleAppsScript.Spreadsheet.Spreadsheet} ss
 * @param {string} sheetName
 * @param {Array<string>} columns
 * @private
 */
function ensureSheetWithHeader_(ss, sheetName, columns) {
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
  }
  const firstRow = sheet.getRange(1, 1, 1, columns.length).getValues()[0];
  const isEmpty = firstRow.every(function (c) { return c === '' || c === null; });
  if (isEmpty) {
    sheet.getRange(1, 1, 1, columns.length).setValues([columns]);
    sheet.setFrozenRows(1);
  }
}

/**
 * categories が空（ヘッダのみ）の場合に固定カテゴリを投入する。
 * @private
 */
function seedCategories_() {
  const existing = SheetRepository.findAll(SHEETS.CATEGORIES);
  if (existing.length > 0) return; // 既に投入済みなら何もしない

  DEFAULT_CATEGORIES.forEach(function (cat) {
    const id = SheetRepository.nextId(SHEETS.CATEGORIES);
    SheetRepository.append(SHEETS.CATEGORIES, {
      category_id: id,
      name: cat.name,
      sort_order: cat.sort_order,
      active: cat.active,
    });
  });
}

/**
 * 新規スプレッドシートに残りがちな既定の空シートを削除する（データのある業務シートは触らない）。
 * @param {GoogleAppsScript.Spreadsheet.Spreadsheet} ss
 * @private
 */
function removeDefaultEmptySheet_(ss) {
  const managed = Object.keys(SHEETS).map(function (k) { return SHEETS[k]; });
  ['シート1', 'Sheet1'].forEach(function (name) {
    const sheet = ss.getSheetByName(name);
    if (sheet && managed.indexOf(name) === -1 && ss.getSheets().length > 1) {
      ss.deleteSheet(sheet);
    }
  });
}
