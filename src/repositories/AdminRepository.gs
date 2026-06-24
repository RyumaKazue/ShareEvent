/**
 * admins シートの参照。指定メールが管理者として登録されているか判定する。
 *
 * 依存方向: services（AuthService）から呼ばれる下層。ビジネスロジックは持たない。
 */
const AdminRepository = {
  /**
   * メールを正規化する（前後空白除去・小文字化）。
   * @param {*} email
   * @returns {string}
   * @private
   */
  normalizeEmail_: function (email) {
    return String(email == null ? '' : email).trim().toLowerCase();
  },

  /**
   * admins から該当メールのレコードを返す。無ければ null。
   * @param {string} email
   * @returns {Object|null}
   */
  findByEmail: function (email) {
    const normalized = this.normalizeEmail_(email);
    if (normalized === '') return null;
    // admins は件数が少ないため全件取得して正規化比較する
    const rows = SheetRepository.findAll(SHEETS.ADMINS);
    for (let i = 0; i < rows.length; i++) {
      if (this.normalizeEmail_(rows[i].email) === normalized) {
        return rows[i];
      }
    }
    return null;
  },

  /**
   * 管理者かどうか。空・null は false。
   * @param {string} email
   * @returns {boolean}
   */
  isAdmin: function (email) {
    return this.findByEmail(email) !== null;
  },
};
