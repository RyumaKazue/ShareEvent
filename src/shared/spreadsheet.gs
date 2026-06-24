/**
 * データ用スプレッドシートの解決を 1 箇所に集約する。
 *
 * 本プロジェクトは clasp で作る standalone スクリプトのため、
 * SpreadsheetApp.getActiveSpreadsheet() は null を返す（コンテナバインドではない）。
 * そこで対象スプレッドシートの ID をスクリプトプロパティ（SCRIPT_PROP.SPREADSHEET_ID）に
 * 保持し、openById で開く。全レイヤーはこの getTargetSpreadsheet() 経由で取得する。
 *
 * テスト/本番のスプレッドシート切替もこのプロパティの差し替えで行える。
 */

/**
 * 設定済みの対象スプレッドシートを返す。未設定ならエラー。
 * @returns {GoogleAppsScript.Spreadsheet.Spreadsheet}
 */
function getTargetSpreadsheet() {
  const id = getSpreadsheetId();
  if (id) {
    return SpreadsheetApp.openById(id);
  }
  // コンテナバインドのケース（保険）
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) return active;
  throw new Error(
    '対象スプレッドシートが未設定です。setupSheets() を実行すると自動作成・設定されます' +
    '（既存のスプレッドシートを使う場合は setSpreadsheetId("<ID>") を先に実行してください）。'
  );
}

/**
 * 設定済みのスプレッドシート ID を返す（未設定なら null）。
 * @returns {string|null}
 */
function getSpreadsheetId() {
  return PropertiesService.getScriptProperties().getProperty(SCRIPT_PROP.SPREADSHEET_ID);
}

/**
 * 対象スプレッドシート ID を設定する（既存スプレッドシートを使う場合に手動実行）。
 * @param {string} id スプレッドシートID（URLの /d/<ID>/edit の部分）
 */
function setSpreadsheetId(id) {
  const trimmed = String(id || '').trim();
  if (!trimmed) throw new Error('スプレッドシートIDが空です');
  PropertiesService.getScriptProperties().setProperty(SCRIPT_PROP.SPREADSHEET_ID, trimmed);
  Logger.log('SPREADSHEET_ID を設定しました: ' + trimmed);
}

/**
 * 対象スプレッドシートを解決する。未設定かつバインドも無い場合は新規作成して ID を保存する。
 * setupSheets から使う。
 * @returns {GoogleAppsScript.Spreadsheet.Spreadsheet}
 */
function resolveOrCreateSpreadsheet_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty(SCRIPT_PROP.SPREADSHEET_ID);
  if (id) {
    return SpreadsheetApp.openById(id);
  }
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) {
    props.setProperty(SCRIPT_PROP.SPREADSHEET_ID, active.getId());
    return active;
  }
  const created = SpreadsheetApp.create(DATA_SPREADSHEET_NAME);
  props.setProperty(SCRIPT_PROP.SPREADSHEET_ID, created.getId());
  Logger.log('データ用スプレッドシートを新規作成しました: ' + created.getUrl());
  return created;
}
