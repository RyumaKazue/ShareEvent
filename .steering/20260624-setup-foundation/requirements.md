# 要求内容

## 概要

ShareEvent（社内イベント共有プラットフォーム）MVP の **基盤セットアップ（U1）**。GAS Web アプリの土台（clasp 構成・スプレッドシート初期化・共通レイヤー・汎用リポジトリ・`doGet` 骨格・UI シェル）を整え、以降の全ユニット（U2 以降）が乗る基盤を作る。

## 背景

`docs/mvp-implementation-plan.md` で MVP を U1〜U8 に分割した。U1 はすべての先行依存であり、ここで「動く土台」を用意しないと機能実装に着手できない。機能としての画面はまだ出さず、基盤の動作確認までを範囲とする。

## 実装対象の機能

### 1. clasp プロジェクト構成
- `.clasp.json`（rootDir=src）/ `.claspignore` / `appsscript.json`（V8・Asia/Tokyo・Web アプリ＝ドメイン内限定）を用意し、`clasp push` できる状態にする。

### 2. 共通定数（constants.gs）
- シート名・列名・ステータス文字列・固定カテゴリ初期値を名前空間オブジェクト（`Object.freeze`）で定義する。

### 3. 共通ユーティリティ（shared）
- `withLock(fn)`（LockService・15秒・try/finally）、`escapeHtml` / 日時整形 / `rowsToObjects`、`ValidationError` と検証関数の枠を用意する。

### 4. 汎用リポジトリ（SheetRepository）
- `findAll` / `findById` / `append` / `updateRow` / `deleteRow` を実装。一括 I/O・行⇔オブジェクト変換・`withLock` 下のプレフィックス付き連番採番を行う。

### 5. スプレッドシート初期化（setupSheets）
- 6 シート（events/participations/ideas/reactions/categories/admins）をヘッダ付きで作成し、categories に固定カテゴリ初期データを投入する GAS 関数。

### 6. エントリポイント（main.gs）と UI シェル
- `doGet(e)` が `index.html` を返し、`e.parameter.view`（list/calendar/detail/board）で分岐。`include()` を実装。`styles.html` に UI スタイルガイドのトークンを定義し、空ページが表示できる。

### 7. テスト基盤（testHelpers）
- `assertEquals` 等の簡易アサーションを用意し、純粋ロジックのユニットテストを書ける状態にする。

## 受け入れ条件

### clasp / デプロイ
- [ ] `clasp push` が成功する（rootDir=src 配下が対象）
- [ ] Web アプリとして空ページ（UI シェル）が表示される
- [ ] `appsscript.json` の公開設定がドメイン内限定になっている

### スプレッドシート初期化
- [ ] `setupSheets` 実行で 6 シートがヘッダ付きで作成される
- [ ] categories シートに固定カテゴリ初期データ（勉強会・LT／懇親会・ランチ／部活動・サークル／スポーツ・運動／もくもく会・作業／社内行事／その他）が `sort_order`・`active` 付きで投入される

### SheetRepository
- [ ] `append` → `findAll` / `findById` で書き込んだレコードを取得できる
- [ ] `updateRow` / `deleteRow` が機能する
- [ ] ID 採番がプレフィックス付き連番で一意（`withLock` 下）であることがテストで確認できる

### shared
- [ ] `withLock` が `try/finally` でロックを確実に解放する
- [ ] `escapeHtml` が `& < > "` をエスケープする（ユニットテスト）
- [ ] `rowsToObjects` がヘッダ行＋データ行をオブジェクト配列に変換する（ユニットテスト）

### テスト
- [ ] `testHelpers` の `assertEquals` で上記ユニットテストが GAS エディタから実行・成功する

## 成功指標

- 後続ユニット（U2 以降）が、この基盤の上に services / api / ui を追加するだけで実装着手できる状態になっていること。
- 基盤レイヤー（SheetRepository・shared）の純粋ロジックがユニットテストで検証されていること。

## スコープ外

以下はこのユニット（U1）では実装しない:

- 認証・認可（AuthService）、カテゴリ/管理者の読み出し API … **U2**
- イベント作成・取得・ステータス算出 … **U3**
- 一覧表示（リスト/カレンダー）の本実装 … **U4**
- 参加・リアクション・ボード … **U5〜U7**
- バックアップ・本番デプロイの仕上げ … **U8**
- 機能画面の具体的な UI（シェルとスタイルトークンのみ用意）

## 参照ドキュメント

- `docs/mvp-implementation-plan.md` - U1 のスコープ・完了条件
- `docs/repository-structure.md` - ディレクトリ・命名・clasp 構成・.claspignore
- `docs/architecture.md` - レイヤー・排他制御・ID 採番・データ永続化
- `docs/functional-design.md` - データモデル（シート・列）・rowsToObjects
- `docs/development-guidelines.md` - コーディング規約・withLock・I/O・HTMLエスケープ
- `docs/ui-style-guide.md` - styles.html のトークン
- `docs/glossary.md` - 用語・シート定義
