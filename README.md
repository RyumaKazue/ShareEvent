# ShareEvent

社内イベント共有プラットフォーム（MVP）。Google Apps Script（GAS）の Web アプリ＋ Google スプレッドシートで動作する。誰でも気軽にイベントを立ち上げ、参加・興味あり・リアクションで需要を可視化できる。

- 設計ドキュメント: `docs/`（PRD / 機能設計 / アーキテクチャ / リポジトリ構造 / 開発ガイドライン / 用語集 / UIスタイルガイド / MVP実装手順書）
- 実装の進め方: `docs/mvp-implementation-plan.md`（U1〜U8）と steering スキル（`.steering/`）

## 必要なもの

- 社内 Google Workspace アカウント（GAS・スプレッドシートの権限）
- Node.js 18+ と clasp（ローカル開発する場合）: `npm install -g @google/clasp`

## セットアップ

```bash
# 1. clasp ログイン
clasp login

# 2. 新規スクリプトを作成（または既存に紐付け）
#    新規: clasp create --type webapp --rootDir ./src
#    既存: .clasp.json の scriptId を設定（<YOUR_SCRIPT_ID> を置き換え）

# 3. ソースをプッシュ（rootDir=src 配下が対象）
clasp push

# 4. 初期シート作成
#    GAS エディタで src/setup/setupSheets.gs の setupSheets() を実行
#    → events / participations / ideas / reactions / categories / admins の
#      6シートがヘッダ付きで作成され、categories に固定カテゴリが投入される

# 5. Web アプリとしてデプロイ（公開範囲: ドメイン内のユーザー）
clasp deploy
```

## 日常開発フロー

```bash
clasp push      # ローカル編集を GAS に反映
# GAS エディタの実行ログ（console.log）で動作確認、test_* 関数を実行
clasp deploy    # バージョンを固定してデプロイ
clasp pull      # GAS エディタで直接編集した場合はローカルへ取り戻す
```

> 編集はローカルか GAS エディタのどちらか一方に寄せる。エディタ側で変更したら必ず `clasp pull` してからコミットする。

## テスト

- ユニットテストは `src/tests/` 配下に `test_*` 関数として実装。GAS エディタから実行し、実行ログで結果を確認する。
- 純粋ロジック（`escapeHtml` / `rowsToObjects` / `nextId` など）を重点的にテストする。
- テストコードは `.claspignore` により本番デプロイには含まれない。

## ディレクトリ

```
src/
├── appsscript.json   # GAS マニフェスト
├── main.gs           # doGet ルーター / include
├── shared/           # 共通レイヤー（constants / lock / format / validators / statusLogic*）
├── repositories/     # スプレッドシートI/O（SheetRepository ほか*）
├── services/         # ビジネスロジック（*）
├── api/              # google.script.run 公開関数（*）
├── ui/               # HtmlService テンプレート
├── setup/            # 初期化スクリプト（setupSheets）
└── tests/            # テスト（本番除外）
```

（`*` は U2 以降で追加）
