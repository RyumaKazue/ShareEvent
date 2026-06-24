/**
 * Web アプリのエントリポイント。
 *
 * doGet がクライアント（HtmlService）を返す。e.parameter.view でビューを分岐する
 * （list / calendar / detail / board）。include で部分テンプレート（styles / client）を結合する。
 *
 * rootDir=src のため、GAS 上のファイル名は `ui/index` 等（src/ プレフィックスは付かない）。
 */

/** 有効なビュー（デフォルトは list） */
const VALID_VIEWS = ['list', 'calendar', 'detail', 'board'];

/**
 * Web アプリの GET エントリ。
 * @param {GoogleAppsScript.Events.DoGet} e
 * @returns {GoogleAppsScript.HTML.HtmlOutput}
 */
function doGet(e) {
  const params = (e && e.parameter) || {};
  const view = VALID_VIEWS.indexOf(params.view) !== -1 ? params.view : 'list';

  const template = HtmlService.createTemplateFromFile('ui/index');
  template.view = view;
  template.eventId = params.eventId || '';

  return template.evaluate()
    .setTitle('ShareEvent')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * 部分テンプレートの内容を取り込む（index.html から呼ぶ）。
 * @param {string} filename 例: 'ui/styles'
 * @returns {string}
 */
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}
