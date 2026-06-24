/**
 * 排他制御ユーティリティ。
 *
 * 参加・リアクションの書き込みおよび ID 採番は、同時書き込みによるデータ破損・
 * 定員超過・二重登録・二重採番を防ぐため LockService で直列化する。
 *
 * 方針（docs/architecture.md）: ロックは API レイヤーで withLock を通じて取得する。
 * サービス層は withLock に包まれた状態で実行され、自らロックを取得しない。
 * （U1 では SheetRepository.nextId の採番でも内部利用する）
 */

/**
 * スクリプトロックを取得して fn を実行し、必ず解放する。
 * @template T
 * @param {function(): T} fn ロック内で実行する処理
 * @returns {T} fn の戻り値
 * @throws ロックを時間内に取得できなかった場合
 */
function withLock(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(LOCK_TIMEOUT_MS);
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}
