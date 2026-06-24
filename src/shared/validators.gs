/**
 * 入力検証ユーティリティ。
 *
 * U1 では ValidationError と最小ヘルパのみを用意する。
 * エンティティ別の検証（validateEvent / validateIdea 等）は U3 / U6 で追加する。
 */

/** 入力検証エラー。ユーザー起因のため呼び出し側でメッセージに変換する。 */
class ValidationError extends Error {
  /**
   * @param {string} message ユーザー向けメッセージ
   * @param {string} [field] 対象フィールド名
   */
  constructor(message, field) {
    super(message);
    this.name = 'ValidationError';
    this.field = field;
  }
}

/**
 * 値が空（null/undefined/空文字/空白のみ）でないことを検証する。
 * @param {*} value
 * @param {string} field
 * @param {string} [label] メッセージ用の表示名
 * @returns {string} トリム済みの文字列
 * @throws {ValidationError}
 */
function requireNonEmpty(value, field, label) {
  const s = value === undefined || value === null ? '' : String(value).trim();
  if (s === '') {
    throw new ValidationError((label || field) + 'は必須です', field);
  }
  return s;
}

/**
 * 文字列長の上限を検証する。
 * @param {*} value
 * @param {number} max
 * @param {string} field
 * @param {string} [label]
 * @returns {string}
 * @throws {ValidationError}
 */
function maxLength(value, max, field, label) {
  const s = value === undefined || value === null ? '' : String(value);
  if (s.length > max) {
    throw new ValidationError((label || field) + 'は' + max + '文字以内で入力してください', field);
  }
  return s;
}

/**
 * Date として妥当か判定する（検証ヘルパ。throw はしない）。
 * @param {Date|string|number} value
 * @returns {boolean}
 */
function isValidDate(value) {
  if (value === undefined || value === null || value === '') return false;
  const d = (value instanceof Date) ? value : new Date(value);
  return !isNaN(d.getTime());
}
