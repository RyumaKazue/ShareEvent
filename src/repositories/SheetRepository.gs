/**
 * 汎用リポジトリ。スプレッドシートの読み書き・行⇔オブジェクト変換・ID 採番を担う。
 *
 * - 一括 getValues()/setValues() を用い、セル単位アクセスを避ける。
 * - 列順は constants.gs の COLUMNS を唯一の真実源とする。
 * - ID 採番は withLock 下のプレフィックス付き連番（例: evt_000001）で一意性を担保する。
 *
 * 依存方向: services/api から呼ばれる下層。ビジネスロジックは持たない。
 * スプレッドシートの取得は getSpreadsheet_() の 1 箇所に閉じ、将来 PropertiesService 切替
 * （U8）に差し替えられるようにする。
 */
const SheetRepository = {
  /**
   * 操作対象のスプレッドシートを返す。
   * 解決ロジックは shared/spreadsheet.gs の getTargetSpreadsheet() に集約している
   * （スクリプトプロパティ SPREADSHEET_ID を参照。テスト/本番切替もそこで行う）。
   * @returns {GoogleAppsScript.Spreadsheet.Spreadsheet}
   * @private
   */
  getSpreadsheet_: function () {
    return getTargetSpreadsheet();
  },

  /**
   * シートを取得する。存在しなければエラー。
   * @param {string} sheetName
   * @returns {GoogleAppsScript.Spreadsheet.Sheet}
   * @private
   */
  getSheet_: function (sheetName) {
    const sheet = this.getSpreadsheet_().getSheetByName(sheetName);
    if (!sheet) {
      throw new Error('シートが存在しません: ' + sheetName);
    }
    return sheet;
  },

  /**
   * 全レコードをオブジェクト配列で取得する。
   * @param {string} sheetName
   * @returns {Array<Object>}
   */
  findAll: function (sheetName) {
    const values = this.getSheet_(sheetName).getDataRange().getValues();
    return rowsToObjects(values);
  },

  /**
   * 主キーで 1 件取得する。レコードとシート上の行番号（1 始まり、ヘッダが 1 行目）を返す。
   * 見つからなければ null。
   * @param {string} sheetName
   * @param {string} idCol 主キー列名
   * @param {*} id
   * @returns {{record: Object, rowIndex: number}|null}
   */
  findById: function (sheetName, idCol, id) {
    const values = this.getSheet_(sheetName).getDataRange().getValues();
    if (!values || values.length < 2) return null;
    const header = values[0];
    const colIndex = header.indexOf(idCol);
    if (colIndex === -1) {
      throw new Error('列が存在しません: ' + idCol + ' (' + sheetName + ')');
    }
    for (let r = 1; r < values.length; r++) {
      if (String(values[r][colIndex]) === String(id)) {
        const record = {};
        for (let i = 0; i < header.length; i++) record[header[i]] = values[r][i];
        return { record: record, rowIndex: r + 1 }; // シートは 1 始まり
      }
    }
    return null;
  },

  /**
   * レコードを末尾に追加する。COLUMNS の列順で並べて書き込む。
   * @param {string} sheetName
   * @param {Object} record
   * @returns {Object} 追加した record（そのまま返す）
   */
  append: function (sheetName, record) {
    const columns = COLUMNS[sheetName];
    if (!columns) throw new Error('列定義がありません: ' + sheetName);
    const row = objectToRow(record, columns);
    this.getSheet_(sheetName).appendRow(row);
    return record;
  },

  /**
   * 指定行を record の内容で上書きする。
   * @param {string} sheetName
   * @param {number} rowIndex シート上の行番号（1 始まり）
   * @param {Object} record
   * @returns {Object} record
   */
  updateRow: function (sheetName, rowIndex, record) {
    const columns = COLUMNS[sheetName];
    if (!columns) throw new Error('列定義がありません: ' + sheetName);
    const row = objectToRow(record, columns);
    this.getSheet_(sheetName).getRange(rowIndex, 1, 1, columns.length).setValues([row]);
    return record;
  },

  /**
   * 指定行を削除する。
   * @param {string} sheetName
   * @param {number} rowIndex シート上の行番号（1 始まり）
   */
  deleteRow: function (sheetName, rowIndex) {
    this.getSheet_(sheetName).deleteRow(rowIndex);
  },

  /**
   * プレフィックス付き連番の新しい ID を採番する（withLock 下）。
   * 既存の最大連番 + 1 を 6 桁ゼロ詰めで返す（例: evt_000001）。
   * @param {string} sheetName
   * @returns {string}
   */
  nextId: function (sheetName) {
    const prefix = ID_PREFIX[sheetName];
    const idCol = PRIMARY_KEY[sheetName];
    if (!prefix) throw new Error('採番対象外のシートです: ' + sheetName);
    const self = this;
    return withLock(function () {
      const values = self.getSheet_(sheetName).getDataRange().getValues();
      let idValues = [];
      if (values && values.length >= 2) {
        const colIndex = values[0].indexOf(idCol);
        idValues = values.slice(1).map(function (row) { return row[colIndex]; });
      }
      return computeNextId_(idValues, prefix);
    });
  },
};

/**
 * 既存 ID 群とプレフィックスから次の ID を計算する純粋関数（単体テスト対象）。
 * 既存の最大連番 + 1 を 6 桁ゼロ詰めで返す。該当が無ければ 000001。
 * @param {Array<*>} idValues 既存の ID 列の値
 * @param {string} prefix 例: 'evt_'
 * @returns {string} 例: 'evt_000001'
 */
function computeNextId_(idValues, prefix) {
  let max = 0;
  (idValues || []).forEach(function (raw) {
    const s = String(raw == null ? '' : raw);
    if (s.indexOf(prefix) === 0) {
      const n = parseInt(s.slice(prefix.length), 10);
      if (!isNaN(n) && n > max) max = n;
    }
  });
  return prefix + ('000000' + (max + 1)).slice(-6);
}
