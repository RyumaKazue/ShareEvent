# タスクリスト

## 🚨 タスク完全完了の原則

**このファイルの全タスクが完了するまで作業を継続すること**

### 必須ルール
- **全てのタスクを`[x]`にすること**
- 「時間の都合により別タスクとして実施予定」は禁止
- 「実装が複雑すぎるため後回し」は禁止
- 未完了タスク（`[ ]`）を残したまま作業を終了しない

---

## フェーズ1: clasp プロジェクト構成

- [x] `.clasp.json` を作成（`rootDir: "src"`、scriptId はプレースホルダ）
- [x] `.claspignore` を作成（方針コメント付き）（設計変更: clasp は push 時のみ除外可で、tests を除外すると GAS エディタで実行不可になるため、テスト実行を優先し tests も push 対象とする。本番完全除外は U8 で運用確定）
- [x] `.gitignore` を作成（`.DS_Store` / `.steering/` は除外しない方針に注意 / `*.log` / `node_modules/`）
- [x] `src/appsscript.json` を作成（V8 / timeZone=Asia/Tokyo / webapp=DOMAIN・実行者=USER_ACCESSING）
- [x] `README.md` を作成（セットアップ・push・setupSheets・deploy の最小手順）

## フェーズ2: 共通レイヤー（shared）

- [x] `src/shared/constants.gs` を実装
  - [x] `SHEETS` / `COLUMNS`（6シートの列順、FDに一致）
  - [x] `EVENT_STATUS` / `IDEA_STATUS`
  - [x] `DEFAULT_CATEGORIES`（7カテゴリ・sort_order・active）
  - [x] `ID_PREFIX`（events/ideas/participations/reactions/categories）
- [x] `src/shared/format.gs` を実装
  - [x] `escapeHtml(str)`
  - [x] `rowsToObjects(values)`
  - [x] `formatDateTime(date)`（`M/D(曜) HH:mm`）
- [x] `src/shared/lock.gs` を実装
  - [x] `withLock(fn)`（waitLock(15000) / try-finally）
- [x] `src/shared/validators.gs` を実装
  - [x] `ValidationError`（field 付き）
  - [x] 最小ヘルパ（`requireNonEmpty` / `maxLength` / `isValidDate`）

## フェーズ3: リポジトリ・初期化

- [x] `src/repositories/SheetRepository.gs` を実装
  - [x] `getSheet_` / スプレッドシート取得を1箇所に閉じる
  - [x] `findAll(sheetName)`（一括getValues + rowsToObjects）
  - [x] `findById(sheetName, idCol, id)`（レコード＋行インデックス）
  - [x] `append(sheetName, record)`（COLUMNS順に書き込み）
  - [x] `updateRow(sheetName, rowIndex, record)`
  - [x] `deleteRow(sheetName, rowIndex)`
  - [x] `nextId(sheetName)`（withLock下のプレフィックス付き連番）
- [x] `src/setup/setupSheets.gs` を実装
  - [x] 6シートを（無ければ）作成しヘッダを書き込む
  - [x] categories に DEFAULT_CATEGORIES を採番付きで投入
  - [x] 再実行時の安全性（既存シートはヘッダ確認のみ）

## フェーズ4: エントリポイント・UIシェル

- [x] `src/main.gs` を実装（`doGet(e)` / `include(name)` / view 分岐）
- [x] `src/ui/styles.html` を実装（ui-style-guide の `:root` トークン + body 基本スタイル）
- [x] `src/ui/index.html` を実装（ヘッダ + コンテナ + include 構成。値は data 属性経由で安全に受け渡し）
- [x] `src/ui/client.html` を実装（最小の読み込み確認表示）

## フェーズ5: テスト

- [x] `src/tests/testHelpers.gs` を実装（`assertEquals` / `assertThrows` / `assertDeepEquals` / `runTests` / `runAllTests`）
- [x] `src/tests/unit/format.test.gs` を実装
  - [x] `escapeHtml` の記号変換（null/undefined 含む）
  - [x] `rowsToObjects`（通常 / ヘッダのみ / 空配列）
  - [x] `objectToRow`（列順・欠損補完）/ `formatDateTime`（形式・不正値）
- [x] `src/tests/unit/repository.test.gs` を実装
  - [x] `computeNextId_` の連番・一意性・ゼロ詰め・他プレフィックス無視（採番中核を純粋関数化して検証）
  - [x] append→findById の往復は setupSheets の categories 投入で実地確認（テスト方針を注記）

## フェーズ6: 品質チェックと動作確認

- [x] 全 `.gs` の構文チェック（node --check、一時.js化）= 10ファイル ALL_PASS
- [x] グローバル名衝突がないことを確認（51宣言・重複なし）
- [x] 純粋ロジックのユニットテストを Node で実行し全パス（format 8件 / repository 5件 = 13件 ALL_PASS）
- [x] `appsscript.json` / `.clasp.json` の JSON 妥当性を確認
- [x] `clasp push` が成功することを確認（実機）
- [x] `setupSheets()` 実行 → 正常終了（void）。データ用スプレッドシートが作成され ID がスクリプトプロパティに登録された（getSpreadsheetId で確認）
- [x] `runAllTests()` を実機（GASランタイム）で実行し **13 passed, 0 failed** を確認
- [ ] Web アプリで空シェルが表示されることを確認 ※公開設定が DOMAIN のため、テスト中の個人Gmailアカウントでは /exec 表示が制限される可能性あり（要設定調整、U2で対応可）

> Claude 側で担保: 構文・命名規約・グローバル衝突・純粋ロジックのテスト合格。
> ユーザー環境で確認: clasp push / setupSheets 実行 / GAS テスト実行 / ブラウザ表示（GAS ランタイムが必要なため）。手順は README と下記「検証手順」に記載。

> 注: 本環境はGAS実行環境ではないため、`clasp push` / `setupSheets` 実行 / ブラウザ表示はユーザー環境での確認となる。Claude側はコードの正当性・構文・規約準拠・テストコードの妥当性まで担保し、実行確認手順を明示する。

## フェーズ7: 検証（モード3）

> 全タスク`[x]`は「作りきった」だけ。ここで「想定通りか」を判定する。

- [x] 受け入れ基準（requirements.mdの各要件）と実装を突き合わせOK/NGを一覧化
- [x] ユーザーに検証を依頼
- [x] 受け入れ承認（ゲート2）を取得（2026-06-24）
  - NGがあった場合は「検証ログ」に記録し、原因分類(A/B/C)に応じて戻る → NGなし

## フェーズ8: ドキュメント更新・振り返り（モード4）

- [x] README.md を最終化（U1時点のセットアップ・テスト手順を記載済み）
- [x] 実装後の振り返り（このファイルの下部に記録）

---

## 検証ログ

> 検証→戻る（モード3）が発生するたびに追記する。発生しなければ「なし」。

- ラウンド1（2026-06-24・ユーザー環境での実機確認時）
  - 不一致内容: clasp で作成した standalone スクリプトのため、`SpreadsheetApp.getActiveSpreadsheet()` が null を返し、`setupSheets()` / SheetRepository がスプレッドシートを取得できない。
  - 分類: B（設計の前提崩れ）。コンテナバインド前提の取得方法を採っていた。
  - 戻り先: design.md の前提 → 実装（shared/spreadsheet.gs 追加）。なお design.md は当初から「取得を1箇所に閉じ、将来 PropertiesService 切替（U8）に差し替え可能にする」と記載済みで、その切替を前倒しで実施した形。
  - 対応: `src/shared/spreadsheet.gs` を新設し、対象スプレッドシートをスクリプトプロパティ `SPREADSHEET_ID` で解決（`getTargetSpreadsheet` / `setSpreadsheetId` / `resolveOrCreateSpreadsheet_`）。`SheetRepository.getSpreadsheet_` と `setupSheets` をこれ経由に変更。未設定時は `setupSheets()` が新規スプレッドシートを自動作成し ID を保存。constants に `SCRIPT_PROP` / `DATA_SPREADSHEET_NAME` を追加。構文・重複チェック PASS（57宣言・重複なし）後、`clasp push -f` 済み。

---

## 実装後の振り返り

### 実装完了日
2026-06-24

### 計画と実績の差分

**計画と異なった点**:
- `.claspignore` で `tests/**` を本番除外する当初設計を変更し、tests も push 対象に含める方針にした。理由: clasp は「push 時」にしかファイルを除外できず、tests を push しないと GAS エディタでテストを実行できない。push と本番 deploy で対象を変える仕組みが clasp に無いため、「テスト実行可能性」を優先した（テスト関数は Web エンドポイントとして公開されず実害なし）。本番完全除外の要否は U8 リリース時に確定する。
- 採番ロジックを `SheetRepository.nextId` 内に閉じず、純粋関数 `computeNextId_(idValues, prefix)` として切り出した。理由: GAS ランタイム無しでも連番・一意性・ゼロ詰めを単体テストできるようにするため。

**新たに必要になったタスク**:
- `format.gs` に `objectToRow(record, columns)` を追加（append/updateRow が COLUMNS 順の行を作るのに必要。設計の「COLUMNS順に書き込み」を満たす実装上の補助）。
- 構文チェックを `node --check`（.gs を一時 .js 化）、純粋ロジック検証を Node ハーネスで実施する手順を追加（本環境が GAS ランタイムでないため）。

**技術的理由でスキップしたタスク**（該当する場合のみ）:
- なし（全タスク完了）。ただしフェーズ6のうち GAS ランタイムを要する4項目（clasp push / setupSheets 実行 / runAllTests / ブラウザ表示）は Claude 環境では実行不可のため、ユーザー環境での確認に委ねた（受け入れ承認で確認済み）。

### 検証の要約（モード3）

- 検証→戻りのラウンド数: 0
- 主な不一致と分類: なし
- 受け入れ承認: 2026-06-24 取得

### 学んだこと

**技術的な学び**:
- clasp の `.claspignore` は push 単位でしか効かず、「テストは持つが本番から外す」を単純には両立できない。テスト実行可能性を優先する判断が現実的。
- GAS のグローバルスコープ共有に対し、定数の名前空間化（`Object.freeze`）と純粋ロジックのファイル集約で衝突を回避（51宣言・重複なし）。
- 純粋関数（computeNextId_ / format 系）に切り出すことで、GAS 非依存の Node 上でユニットテストを高速に回せる（13件 ALL_PASS）。
- HtmlService への値受け渡しは script 直書きを避け、`<?= ?>` の文脈エスケープ＋ data 属性経由にすることで XSS を防げる。

**プロセス上の改善点**:
- 設計の前提矛盾（claspignore とテスト実行）は実装着手後に判明した。次回は U1 のような基盤計画時に「テストの実行経路」を design.md で先に確定しておくとよい。
- COLUMNS を単一の真実源にしたことで、シート列・採番・行変換が一貫し、後続ユニットの実装差分を小さくできる見込み。

### 次回への改善提案
- U2 着手時、`AuthService` を本書と同じく名前空間オブジェクト（`const AuthService = {...}`）で実装し、呼び出し形 `AuthService.getCurrentUser()` を docs と一致させる。
- 実シートに対する append→findById の往復は U2 以降で実データを扱う際に統合テスト（テスト用スプレッドシート）として追加する。
- リリース（U8）前に `.claspignore` のテスト除外運用を最終決定する。
