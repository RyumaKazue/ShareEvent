/**
 * SheetRepository のユニットテスト。
 *
 * ID 採番の中核ロジック（computeNextId_）は純粋関数として切り出してあり、
 * スプレッドシートに触れずに連番・一意性・ゼロ詰めを検証できる。
 * 実シートに対する append→findById の往復は setupSheets 実行時の categories 投入で
 * 実地確認できるため、ここでは純粋ロジックを重点的に検証する。
 *
 * GAS エディタで runRepositoryTests() を実行し、実行ログで結果を確認する。
 */

function test_computeNextId_emptyStartsAtOne() {
  assertEquals('evt_000001', computeNextId_([], 'evt_'), '空 → 000001');
}

function test_computeNextId_incrementsMax() {
  const ids = ['evt_000001', 'evt_000002', 'evt_000005'];
  assertEquals('evt_000006', computeNextId_(ids, 'evt_'), '最大+1');
}

function test_computeNextId_ignoresOtherPrefixesAndBlanks() {
  const ids = ['idea_000009', '', null, 'evt_000003', 'evt_x'];
  assertEquals('evt_000004', computeNextId_(ids, 'evt_'), '他プレフィックス/空は無視');
}

function test_computeNextId_padsToSixDigits() {
  const ids = ['cat_000123'];
  assertEquals('cat_000124', computeNextId_(ids, 'cat_'), '6桁ゼロ詰め');
}

function test_computeNextId_uniquenessAcrossSequence() {
  // 連番採番が常に一意（既存に追加しても重複しない）であることを確認
  let ids = [];
  const seen = {};
  for (let i = 0; i < 5; i++) {
    const id = computeNextId_(ids, 'pcp_');
    assertTrue(!seen[id], '重複なし: ' + id);
    seen[id] = true;
    ids.push(id);
  }
  assertDeepEquals(
    ['pcp_000001', 'pcp_000002', 'pcp_000003', 'pcp_000004', 'pcp_000005'],
    ids,
    '連番の一意な並び'
  );
}

function runRepositoryTests() {
  return runTests('SheetRepository', [
    test_computeNextId_emptyStartsAtOne,
    test_computeNextId_incrementsMax,
    test_computeNextId_ignoresOtherPrefixesAndBlanks,
    test_computeNextId_padsToSixDigits,
    test_computeNextId_uniquenessAcrossSequence,
  ]);
}
