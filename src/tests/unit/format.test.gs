/**
 * format.gs のユニットテスト（純粋関数）。
 * GAS エディタで runFormatTests() を実行し、実行ログで結果を確認する。
 */

function test_escapeHtml_escapesSpecialChars() {
  assertEquals('&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;',
    escapeHtml('<a href="x">&\'</a>'), 'escapeHtml 記号変換');
}

function test_escapeHtml_nullAndUndefined_returnEmpty() {
  assertEquals('', escapeHtml(null));
  assertEquals('', escapeHtml(undefined));
}

function test_rowsToObjects_mapsHeaderToKeys() {
  const values = [
    ['id', 'name', 'active'],
    ['cat_000001', '勉強会・LT', true],
    ['cat_000002', 'その他', false],
  ];
  const result = rowsToObjects(values);
  assertDeepEquals(
    [
      { id: 'cat_000001', name: '勉強会・LT', active: true },
      { id: 'cat_000002', name: 'その他', active: false },
    ],
    result,
    'rowsToObjects 変換'
  );
}

function test_rowsToObjects_headerOnly_returnsEmpty() {
  assertDeepEquals([], rowsToObjects([['id', 'name']]), 'ヘッダのみ');
}

function test_rowsToObjects_empty_returnsEmpty() {
  assertDeepEquals([], rowsToObjects([]), '空配列');
  assertDeepEquals([], rowsToObjects(null), 'null');
}

function test_objectToRow_ordersByColumns_andFillsMissing() {
  const row = objectToRow({ b: 2, a: 1 }, ['a', 'b', 'c']);
  assertDeepEquals([1, 2, ''], row, 'objectToRow 列順・欠損補完');
}

function test_formatDateTime_invalidReturnsEmpty() {
  assertEquals('', formatDateTime(''), '空');
  assertEquals('', formatDateTime('not-a-date'), '不正');
  assertEquals('', formatDateTime(null), 'null');
}

function test_formatDateTime_formatsDate() {
  // 2026-07-01 18:05（水曜）
  const d = new Date(2026, 6, 1, 18, 5);
  assertEquals('7/1(水) 18:05', formatDateTime(d), 'formatDateTime 形式');
}

function runFormatTests() {
  return runTests('format.gs', [
    test_escapeHtml_escapesSpecialChars,
    test_escapeHtml_nullAndUndefined_returnEmpty,
    test_rowsToObjects_mapsHeaderToKeys,
    test_rowsToObjects_headerOnly_returnsEmpty,
    test_rowsToObjects_empty_returnsEmpty,
    test_objectToRow_ordersByColumns_andFillsMissing,
    test_formatDateTime_invalidReturnsEmpty,
    test_formatDateTime_formatsDate,
  ]);
}
