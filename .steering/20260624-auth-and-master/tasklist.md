# タスクリスト

## 🚨 タスク完全完了の原則

**このファイルの全タスクが完了するまで作業を継続すること**

### 必須ルール
- **全てのタスクを`[x]`にすること**
- 「時間の都合により別タスクとして実施予定」は禁止
- 未完了タスク（`[ ]`）を残したまま作業を終了しない

---

## フェーズ1: リポジトリ層

- [x] `src/repositories/AdminRepository.gs` を実装
  - [x] `normalizeEmail_(email)`（trim + 小文字化）
  - [x] `findByEmail(email)`（全件取得＋正規化比較、null 許容）
  - [x] `isAdmin(email)`（存在判定、空/null は false）
- [x] `src/repositories/CategoryRepository.gs` を実装
  - [x] `normalizeBool_(v)`（boolean / 'TRUE' / 1 を真と判定）
  - [x] `filterActiveSorted_(rows)`（純粋関数: active 抽出 + sort_order 昇順）
  - [x] `listActive()`（findAll → filterActiveSorted_）

## フェーズ2: サービス層

- [x] `src/services/AuthService.gs` を実装（名前空間オブジェクト）
  - [x] `deriveName_(email)`（@ の前。空なら 'unknown'）
  - [x] `isOwnerOrAdmin_(email, ownerEmail, isAdminFlag)`（純粋関数・email 正規化）
  - [x] `getCurrentUser()`（Session → { email, name }）
  - [x] `isAdmin(email)`（AdminRepository へ委譲）
  - [x] `canEditEvent(email, event)` / `canEditIdea(email, idea)`

## フェーズ3: API層

- [x] `src/api/UserApi.gs` を実装（`apiGetCurrentUser` → { email, name, isAdmin }、try/catch）
- [x] `src/api/CategoryApi.gs` を実装（`apiListCategories` → 有効カテゴリ配列）

## フェーズ4: クライアント疎通

- [x] `src/ui/client.html` を更新
  - [x] 起動時に `apiGetCurrentUser` を呼び、email/name/isAdmin を表示（escapeText・管理者バッジ）
  - [x] `apiListCategories` を呼び、取得件数を表示
  - [x] 失敗時のエラーメッセージ表示（withFailureHandler）

## フェーズ5: テスト

- [x] `src/tests/unit/auth.test.gs` を実装
  - [x] `isOwnerOrAdmin_`（本人/管理者/第三者、大小・空白正規化、空作成者）
  - [x] `deriveName_`（通常・空・null）
  - [x] `filterActiveSorted_`（active除外・sort_order昇順・'TRUE'/boolean・空）
  - [x] `normalizeEmail_` / `normalizeBool_` の基本
- [x] `src/tests/testHelpers.gs` を更新（`runAuthTests` を `runAllTests` に登録）

## フェーズ6: 品質チェックと実機確認

- [x] 全 `.gs` の構文チェック（node --check）= 全ファイルOK
- [x] グローバル名衝突がないことを確認（78宣言・重複なし）
- [x] Node でユニットテスト（U1 + U2 純粋ロジック）が全 pass（24件 ALL_PASS）
- [x] `clasp push` 成功
- [x] `clasp run runAllTests` で全テスト pass（実機）= 24 passed, 0 failed
- [x] `clasp run apiGetCurrentUser` が { email:'ryumaa0426@gmail.com', name:'ryumaa0426', isAdmin:false } を返す
- [x] `clasp run apiListCategories` が 7 件を sort_order 順で返す（実機の api→service→repo→sheet 往復を実証）
- [x] ~~（任意）admins にテスト行を入れて isAdmin=true 確認~~（任意・未実施: isAdmin の true 経路は isOwnerOrAdmin_ のユニットテストで担保。実シートに対する false 経路は apiGetCurrentUser で実証済み。admins 行投入用の関数が無く、UIも未実装のため任意項目として見送り）

## フェーズ7: 検証（モード3）

- [ ] 受け入れ基準（requirements.md）と実装を突き合わせ OK/NG 一覧化
- [ ] ユーザーに検証を依頼
- [ ] 受け入れ承認（ゲート2）を取得

## フェーズ8: 振り返り（モード4）

- [ ] 実装後の振り返りを記録

---

## 検証ログ

> 検証→戻る（モード3）が発生するたびに追記する。発生しなければ「なし」。

- ラウンド1（2026-06-24・Webアプリ表示確認時）
  - 不一致内容: Webアプリを開くと「現在、ファイルを開くことができません」。`clasp run doGet` で `SyntaxError: Unexpected token ';'`（doGet の template.evaluate）を検出。原因は `index.html` の (a) force-print スクリプトレット `<?!= include('...'); ?>` の末尾セミコロン、(b) HTMLコメント内の空スクリプトレット `<?= ?>`（コメント内でも評価される）。
  - 分類: A（実装欠陥）。設計・要件は正しく、テンプレート記述のミス。
  - 戻り先: モード2（index.html 修正）。
  - 対応: セミコロン除去・コメント内スクリプトレット除去。`clasp run doGet` が構文エラーなく HtmlOutput を生成することを確認（再push・redeploy 済み）。今後の知見: 新規テンプレート追加時は `clasp run doGet` で評価エラーを早期検出する。

- ラウンド2（2026-06-24・Webアプリ表示確認時／環境要因）
  - 不一致内容: doGet 修正後も、個人GmailのブラウザからWebアプリ /exec・/dev が開けない（access=MYSELF / executeAs=USER_DEPLOYING でも不可）。
  - 分類: 環境要因（コード欠陥ではない）。standalone スクリプトが個人アカウント＋カスタムGCPプロジェクト（OAuth同意画面=テスト中/External）に紐づくため、Webアプリのアクセス時認可が個人環境で通らない。本番（会社Workspace・DOMAIN・検証済み同意）とは条件が異なる。
  - 対応方針（ユーザー合意）: Webアプリのブラウザ表示確認は**会社Workspace環境**で行う運用に変更。サーバ側は `clasp run`（24テスト＋apiGetCurrentUser＋apiListCategories＋doGet生成）で実証済み。マニフェストは本番想定（USER_ACCESSING＋DOMAIN）に戻した。会社Workspaceへの再ホストは別途実施。

---

## 実装後の振り返り

### 実装完了日
（未記入）

### 計画と実績の差分
- （未記入）

### 検証の要約（モード3）
- 検証→戻りのラウンド数: （未記入）
- 主な不一致と分類: （未記入）
- 受け入れ承認: （未記入）

### 学んだこと
- （未記入）

### 次回への改善提案
- （未記入）
