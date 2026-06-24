# 設計書

## アーキテクチャ概要

GAS Web アプリのレイヤード構成の「土台」を作る。U1 では下層（shared / repositories）とエントリポイント（main.gs）・UI シェルを用意し、上層（api / services）は枠だけ用意せず U2 以降に委ねる。

```
ui/ (index/styles/client) ── doGet(main.gs) ── [U2以降: api → services] ── repositories(SheetRepository) ── スプレッドシート
                                                          shared(constants/lock/format/validators) は全層から参照可
```

依存方向（REPO 準拠）: `ui → api → services → repositories`、`shared` は各層から参照可・逆方向禁止。U1 で作るのは `shared` / `repositories` / `main.gs` / `ui(シェル)` / `setup` / `tests`。

## コンポーネント設計

### 1. constants.gs（shared）

**責務**:
- シート名・列名・ステータス文字列・固定カテゴリ初期値を一元管理する。

**実装の要点**:
- グローバル衝突回避のため `Object.freeze` した名前空間オブジェクトで公開。
- 例:
  ```javascript
  const SHEETS = Object.freeze({
    EVENTS: 'events', PARTICIPATIONS: 'participations', IDEAS: 'ideas',
    REACTIONS: 'reactions', CATEGORIES: 'categories', ADMINS: 'admins',
  });
  const EVENT_STATUS = Object.freeze({ OPEN: '募集中', FULL: '満員', CLOSED: '終了', CANCELED: 'キャンセル' });
  const IDEA_STATUS  = Object.freeze({ OPEN: '募集中', PROMOTED: 'イベント化済み', CLOSED: 'クローズ' });
  ```
- 各シートの列順（ヘッダ）を `COLUMNS`（シート名→列名配列）で定義。FD のデータモデルに一致させる。
- `DEFAULT_CATEGORIES`（name/sort_order/active）を定義。
- ID プレフィックス（`ID_PREFIX = { events: 'evt_', ideas: 'idea_', ... }`）を定義。

### 2. lock.gs（shared）

**責務**:
- LockService の取得・解放をラップした `withLock(fn)` を提供。

**実装の要点**:
- `LockService.getScriptLock()` → `waitLock(15000)` → `try { return fn() } finally { releaseLock() }`。
- 呼び出しは API レイヤーから行う前提（U1 ではリポジトリの採番でも内部利用するため、採番ヘルパ内でも使用可）。

### 3. format.gs（shared）

**責務**:
- `escapeHtml(str)`、日時整形（`formatDateTime` 等）、`rowsToObjects(values)` を提供。

**実装の要点**:
- `escapeHtml`: `& < > "` を実体参照へ。`String(x)` で null/undefined を安全化。
- `rowsToObjects`: 1 行目をヘッダとしてオブジェクト配列に変換（DEV のパターン）。
- 日時整形: `M/D(曜) HH:mm` 形式。タイムゾーンは Asia/Tokyo 前提。

### 4. validators.gs（shared）

**責務**:
- `ValidationError` クラスと、U3 以降で使う検証関数の枠を用意。

**実装の要点**:
- `class ValidationError extends Error { constructor(message, field){...} }`。
- U1 では汎用ヘルパ（`requireNonEmpty`, `maxLength`, `isValidDate` 等）の最小セットのみ。エンティティ別の `validateEvent` 等は U3 で追加。

### 5. SheetRepository.gs（repositories）

**責務**:
- スプレッドシートの汎用 CRUD と ID 採番。行⇔オブジェクト変換。

**実装の要点**:
- `findAll(sheetName)`: `getDataRange().getValues()` → `rowsToObjects`。
- `findById(sheetName, idCol, id)`: findAll から該当 1 件（と行インデックス）。
- `append(sheetName, record)`: ヘッダ順に並べた 1 行を `appendRow`/`setValues`。
- `updateRow(sheetName, rowIndex, record)` / `deleteRow(sheetName, rowIndex)`。
- `nextId(sheetName)`: `withLock` 下で現在最大連番＋1 をプレフィックス付きで返す（例 `evt_000001`）。一意性をアプリ側で担保。
- アクティブなスプレッドシートは `SpreadsheetApp.getActiveSpreadsheet()`（U1）。テスト/本番分離（PropertiesService）は U8 で対応。

### 6. setupSheets.gs（setup）

**責務**:
- 6 シートのヘッダ作成と categories シードを行う初期化関数。

**実装の要点**:
- 既存シートがあればスキップ/再作成を選べるようにする（MVP は「無ければ作成」）。
- `COLUMNS` を使ってヘッダ行を `setValues`。
- `DEFAULT_CATEGORIES` を categories に投入（`category_id` は採番）。
- GAS エディタから手動実行する関数（`setupSheets()`）。

### 7. main.gs（エントリポイント）

**責務**:
- `doGet(e)` で UI を返し、ビュー分岐。`include()` 提供。

**実装の要点**:
- `HtmlService.createTemplateFromFile('ui/index')` を評価して返す。`setXFrameOptionsMode`・title 設定。
- `e.parameter.view` を読み、テンプレートに渡す（デフォルト list）。
- `include(name)` は `HtmlService.createHtmlOutputFromFile(name).getContent()`。

### 8. UI シェル（ui/index.html, styles.html, client.html）

**責務**:
- 最小の HTML 骨格と CSS トークン、クライアント JS の枠。

**実装の要点**:
- `index.html`: `<?!= include('ui/styles') ?>` で CSS を取り込み、ヘッダ＋コンテナ＋`<?!= include('ui/client') ?>`。
- `styles.html`: `docs/ui-style-guide.md` の `:root` トークンと body 基本スタイル。
- `client.html`: `google.script.run` 呼び出しの枠（U2 で apiGetCurrentUser を接続）。U1 では「読み込めている」ことが分かる最小表示。

### 9. testHelpers.gs（tests）

**責務**:
- `assertEquals(expected, actual)` 等の簡易アサーション。

**実装の要点**:
- 失敗時に `throw new Error(...)`。GAS エディタで `test_*` 関数を実行してログで結果確認。

## データフロー

### 初期化（setupSheets 実行）
```
1. GAS エディタで setupSheets() を実行
2. SHEETS の各シートを（無ければ）作成
3. COLUMNS でヘッダ行を書き込む
4. DEFAULT_CATEGORIES を categories に採番付きで投入
```

### 画面表示（doGet）
```
1. ブラウザが Web アプリURLにアクセス
2. doGet が view を判定し index テンプレートを評価
3. include で styles / client を結合し HTML 返却
4. クライアント JS がロードされ、空のシェルが表示される
```

### レコード追加（SheetRepository）
```
1. append(sheetName, record) 呼び出し
2. nextId(sheetName) が withLock 下で連番採番
3. COLUMNS 順に並べた行を書き込み
4. findById / findAll で取得して検証
```

## エラーハンドリング戦略

### カスタムエラークラス
- `ValidationError`（field 付き）を validators.gs に定義。U1 では主にリポジトリ/採番の前提条件チェックに使用。

### エラーハンドリングパターン
- リポジトリは存在しないシート等で明示的に throw。呼び出し側（U2 以降の api）でユーザー向けメッセージに変換する方針（DEV）。

## テスト戦略

### ユニットテスト（src/tests/unit）
- `format.test.gs`: `escapeHtml`（記号変換）、`rowsToObjects`（ヘッダ→オブジェクト、空配列）。
- `repository.test.gs`: `nextId` の連番・一意性、append→findById の往復。
  - 注: スプレッドシートに触れるため厳密には統合寄り。U1 では専用テストシート or 一時シートで検証する。
- `lock.test.gs`（任意）: `withLock` が値を返し解放される（簡易）。

### 統合テスト
- U1 ではフル統合は行わない。`setupSheets` 実行後に手動で 6 シートとヘッダ・カテゴリを目視確認する。

## 依存ライブラリ

- 新規 npm 依存なし（GAS 組み込みのみ）。clasp はローカル開発ツール（任意）。
- FullCalendar は U4 で導入（U1 では読み込まない）。

## ディレクトリ構造

```
ShareEvent/
├── .clasp.json            # 新規（scriptId / rootDir=src）
├── .claspignore           # 新規（tests/** を本番除外）
├── .gitignore             # 新規/更新
├── README.md              # 新規（セットアップ手順の最小版）
└── src/
    ├── appsscript.json    # 新規（V8 / Asia/Tokyo / webapp ドメイン限定）
    ├── main.gs            # 新規（doGet / include）
    ├── shared/
    │   ├── constants.gs   # 新規
    │   ├── lock.gs        # 新規
    │   ├── format.gs      # 新規
    │   └── validators.gs  # 新規（ValidationError + 最小ヘルパ）
    ├── repositories/
    │   └── SheetRepository.gs  # 新規
    ├── setup/
    │   └── setupSheets.gs  # 新規
    ├── ui/
    │   ├── index.html     # 新規（シェル）
    │   ├── styles.html    # 新規（トークン）
    │   └── client.html    # 新規（最小）
    └── tests/
        ├── testHelpers.gs # 新規
        └── unit/
            ├── format.test.gs      # 新規
            └── repository.test.gs  # 新規
```

## 実装の順序

1. clasp 構成（.clasp.json / .claspignore / .gitignore / appsscript.json / README）
2. shared/constants.gs（SHEETS / COLUMNS / ステータス / DEFAULT_CATEGORIES / ID_PREFIX）
3. shared/format.gs（escapeHtml / rowsToObjects / formatDateTime）
4. shared/lock.gs（withLock）
5. shared/validators.gs（ValidationError + 最小ヘルパ）
6. repositories/SheetRepository.gs（CRUD + nextId）
7. setup/setupSheets.gs（ヘッダ作成 + categories シード）
8. main.gs（doGet / include）
9. ui/index.html / styles.html / client.html（シェル + トークン）
10. tests/testHelpers.gs + unit テスト（format / repository）
11. push・setupSheets 実行・表示確認・テスト実行

## セキュリティ考慮事項

- `appsscript.json` の Web アプリ公開範囲をドメイン内限定にする。
- 文字列出力は `escapeHtml` を介す前提を最初から徹底（client.html）。
- ユーザー識別は U2 で Session を導入（U1 ではユーザー値を扱わない）。

## パフォーマンス考慮事項

- リポジトリは一括 `getValues()`/`setValues()` を用い、セル単位アクセスを避ける。
- ID 採番は `withLock` 下で行い、競合時の二重採番を防ぐ。

## 将来の拡張性

- `COLUMNS` を単一の真実源にすることで、シート列の追加・順序変更に追従しやすくする。
- スプレッドシート ID の取得は将来 `PropertiesService` 切替（U8）に差し替えられるよう、取得箇所を 1 箇所に閉じる。
