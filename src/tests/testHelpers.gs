/**
 * テスト用の簡易アサーション・ランナー。
 *
 * GAS にはテストフレームワークが無いため、`test_*` 関数を定義し、各テストファイルの
 * ランナー関数（例: runFormatTests）を GAS エディタから実行して実行ログで結果を確認する。
 * このファイルは src/tests 配下にあり、.claspignore により本番デプロイには含まれない。
 */

/**
 * 厳密等価を検証する。
 * @param {*} expected
 * @param {*} actual
 * @param {string} [message]
 */
function assertEquals(expected, actual, message) {
  if (expected !== actual) {
    throw new Error('Assertion failed: ' + (message || '') +
      ' (expected=' + JSON.stringify(expected) + ', actual=' + JSON.stringify(actual) + ')');
  }
}

/**
 * 条件が真であることを検証する。
 * @param {boolean} cond
 * @param {string} [message]
 */
function assertTrue(cond, message) {
  if (!cond) {
    throw new Error('Assertion failed (expected truthy): ' + (message || ''));
  }
}

/**
 * 2 つの配列／オブジェクトが JSON 等価であることを検証する。
 * @param {*} expected
 * @param {*} actual
 * @param {string} [message]
 */
function assertDeepEquals(expected, actual, message) {
  const e = JSON.stringify(expected);
  const a = JSON.stringify(actual);
  if (e !== a) {
    throw new Error('Assertion failed: ' + (message || '') + ' (expected=' + e + ', actual=' + a + ')');
  }
}

/**
 * fn が例外を投げることを検証する。
 * @param {function(): *} fn
 * @param {string} [message]
 */
function assertThrows(fn, message) {
  let threw = false;
  try {
    fn();
  } catch (e) {
    threw = true;
  }
  if (!threw) {
    throw new Error('Assertion failed (expected throw): ' + (message || ''));
  }
}

/**
 * テスト関数の配列を実行し、結果をログ出力する。
 * @param {string} suiteName
 * @param {Array<function(): void>} tests
 * @returns {{passed: number, failed: number}}
 */
function runTests(suiteName, tests) {
  let passed = 0;
  let failed = 0;
  Logger.log('=== ' + suiteName + ' ===');
  tests.forEach(function (fn) {
    const name = fn.name || '(anonymous)';
    try {
      fn();
      passed++;
      Logger.log('  PASS ' + name);
    } catch (e) {
      failed++;
      Logger.log('  FAIL ' + name + ' : ' + e.message);
    }
  });
  Logger.log('--- ' + suiteName + ': ' + passed + ' passed, ' + failed + ' failed ---');
  return { passed: passed, failed: failed };
}

/**
 * すべてのスイートをまとめて実行する（GAS エディタから実行）。
 */
function runAllTests() {
  const total = { passed: 0, failed: 0 };
  [runFormatTests, runRepositoryTests, runAuthTests].forEach(function (suite) {
    const r = suite();
    total.passed += r.passed;
    total.failed += r.failed;
  });
  Logger.log('===== TOTAL: ' + total.passed + ' passed, ' + total.failed + ' failed =====');
  return total;
}
