/**
 * 認証・認可サービス。
 *
 * - 認証: Session.getActiveUser().getEmail() でログインユーザーを識別する。
 * - 認可: admins 照合（isAdmin）と、作成者本人 or 管理者かの判定（canEdit*）。
 *
 * 名前空間オブジェクトで公開し、呼び出しは AuthService.xxx() で統一する（docs と一致）。
 * 認可の中核・名前導出は純粋関数に切り出してユニットテスト可能にする。
 */
const AuthService = {
  /**
   * ログイン中のユーザーを返す。
   * @returns {{email: string, name: string}}
   */
  getCurrentUser: function () {
    const email = String(Session.getActiveUser().getEmail() || '').trim();
    return { email: email, name: deriveName_(email) };
  },

  /**
   * 管理者かどうか。
   * @param {string} email
   * @returns {boolean}
   */
  isAdmin: function (email) {
    return AdminRepository.isAdmin(email);
  },

  /**
   * イベントを編集・キャンセルできるか（作成者本人 or 管理者）。
   * @param {string} email
   * @param {{created_by: string}} event
   * @returns {boolean}
   */
  canEditEvent: function (email, event) {
    return isOwnerOrAdmin_(email, event && event.created_by, this.isAdmin(email));
  },

  /**
   * アイデアを編集・クローズできるか（作成者本人 or 管理者）。
   * @param {string} email
   * @param {{created_by: string}} idea
   * @returns {boolean}
   */
  canEditIdea: function (email, idea) {
    return isOwnerOrAdmin_(email, idea && idea.created_by, this.isAdmin(email));
  },
};

/**
 * メールから表示名を導出する（@ の前。空なら 'unknown'）。
 * 正式な表示名は Directory API が必要なため、MVP ではローカル部で代用する。
 * @param {string} email
 * @returns {string}
 */
function deriveName_(email) {
  const s = String(email == null ? '' : email).trim();
  if (s === '') return 'unknown';
  const at = s.indexOf('@');
  const local = at === -1 ? s : s.slice(0, at);
  return local === '' ? 'unknown' : local;
}

/**
 * 作成者本人または管理者かを判定する純粋関数（email は正規化して比較）。
 * @param {string} email 操作者
 * @param {string} ownerEmail 作成者
 * @param {boolean} isAdminFlag 操作者が管理者か
 * @returns {boolean}
 */
function isOwnerOrAdmin_(email, ownerEmail, isAdminFlag) {
  if (isAdminFlag === true) return true;
  const a = String(email == null ? '' : email).trim().toLowerCase();
  const b = String(ownerEmail == null ? '' : ownerEmail).trim().toLowerCase();
  if (a === '' || b === '') return false;
  return a === b;
}
