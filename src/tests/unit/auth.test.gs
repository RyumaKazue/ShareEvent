/**
 * AuthService / CategoryRepository / AdminRepository の純粋ロジックのユニットテスト。
 * GAS エディタで runAuthTests() を実行、または runAllTests() で一括実行する。
 */

/* ---- isOwnerOrAdmin_ ---- */

function test_isOwnerOrAdmin_owner_returnsTrue() {
  assertTrue(isOwnerOrAdmin_('user@example.com', 'user@example.com', false), '本人');
}

function test_isOwnerOrAdmin_adminThirdParty_returnsTrue() {
  assertTrue(isOwnerOrAdmin_('admin@example.com', 'someone@example.com', true), '管理者は第三者でも可');
}

function test_isOwnerOrAdmin_thirdPartyNonAdmin_returnsFalse() {
  assertEquals(false, isOwnerOrAdmin_('other@example.com', 'owner@example.com', false), '第三者×非管理者');
}

function test_isOwnerOrAdmin_caseAndSpaceInsensitive() {
  assertTrue(isOwnerOrAdmin_('  User@Example.com ', 'user@example.com', false), '大小・空白を正規化');
}

function test_isOwnerOrAdmin_emptyOwner_returnsFalse() {
  assertEquals(false, isOwnerOrAdmin_('user@example.com', '', false), '作成者空はfalse');
  assertEquals(false, isOwnerOrAdmin_('', '', false), '両方空はfalse');
}

/* ---- deriveName_ ---- */

function test_deriveName_localPart() {
  assertEquals('a.b', deriveName_('a.b@example.com'), 'ローカル部');
}

function test_deriveName_emptyOrNull_returnsUnknown() {
  assertEquals('unknown', deriveName_(''), '空');
  assertEquals('unknown', deriveName_(null), 'null');
}

/* ---- normalizeEmail_（AdminRepository） ---- */

function test_normalizeEmail_trimsAndLowercases() {
  assertEquals('user@example.com', AdminRepository.normalizeEmail_('  User@Example.COM '), '正規化');
  assertEquals('', AdminRepository.normalizeEmail_(null), 'null→空');
}

/* ---- normalizeBool_（CategoryRepository） ---- */

function test_normalizeBool_variants() {
  assertEquals(true, normalizeBool_(true), 'boolean true');
  assertEquals(true, normalizeBool_('TRUE'), '文字列TRUE');
  assertEquals(true, normalizeBool_('true'), '文字列true（大小無視）');
  assertEquals(true, normalizeBool_(1), '数値1');
  assertEquals(false, normalizeBool_(false), 'boolean false');
  assertEquals(false, normalizeBool_('FALSE'), '文字列FALSE');
  assertEquals(false, normalizeBool_(''), '空');
  assertEquals(false, normalizeBool_(0), '数値0');
}

/* ---- filterActiveSorted_（CategoryRepository） ---- */

function test_filterActiveSorted_excludesInactive_andSorts() {
  const rows = [
    { category_id: 'cat_000003', name: 'C', sort_order: 3, active: true },
    { category_id: 'cat_000002', name: 'B(無効)', sort_order: 2, active: false },
    { category_id: 'cat_000001', name: 'A', sort_order: 1, active: 'TRUE' },
  ];
  const result = filterActiveSorted_(rows);
  assertEquals(2, result.length, '無効を除外して2件');
  assertEquals('A', result[0].name, 'sort_order昇順 先頭A');
  assertEquals('C', result[1].name, '次がC');
}

function test_filterActiveSorted_empty() {
  assertDeepEquals([], filterActiveSorted_([]), '空配列');
  assertDeepEquals([], filterActiveSorted_(null), 'null');
}

function runAuthTests() {
  return runTests('AuthService / Category / Admin', [
    test_isOwnerOrAdmin_owner_returnsTrue,
    test_isOwnerOrAdmin_adminThirdParty_returnsTrue,
    test_isOwnerOrAdmin_thirdPartyNonAdmin_returnsFalse,
    test_isOwnerOrAdmin_caseAndSpaceInsensitive,
    test_isOwnerOrAdmin_emptyOwner_returnsFalse,
    test_deriveName_localPart,
    test_deriveName_emptyOrNull_returnsUnknown,
    test_normalizeEmail_trimsAndLowercases,
    test_normalizeBool_variants,
    test_filterActiveSorted_excludesInactive_andSorts,
    test_filterActiveSorted_empty,
  ]);
}
