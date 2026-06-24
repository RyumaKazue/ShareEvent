/**
 * ユーザー関連の公開関数（google.script.run から呼ばれる）。
 *
 * 認可チェック → サービス呼び出し → プレーンオブジェクト返却。
 * 例外は console.error に記録し、内部詳細を出さない安全なエラーを返す。
 */

/**
 * ログイン中のユーザー情報を返す。
 * @returns {{email: string, name: string, isAdmin: boolean}|{ok: false, error: string}}
 */
function apiGetCurrentUser() {
  try {
    const user = AuthService.getCurrentUser();
    return {
      email: user.email,
      name: user.name,
      isAdmin: AuthService.isAdmin(user.email),
    };
  } catch (e) {
    console.error('apiGetCurrentUser failed', e);
    return { ok: false, error: 'ユーザー情報を取得できませんでした。再読み込みしてください' };
  }
}
