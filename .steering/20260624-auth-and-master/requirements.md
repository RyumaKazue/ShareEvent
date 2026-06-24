# 要求内容

## 概要

ShareEvent MVP の **U2: 認証・カテゴリ基盤**。ログインユーザーの識別（認証）・管理者判定／編集権限判定（認可）・固定カテゴリの取得を実装し、`google.script.run` 経由でクライアントに公開する。U3 以降の作成フォーム・認可チェックの前提を整える。

## 背景

U1 で基盤（共通レイヤー・SheetRepository・6シート）が整った。U2 では、その上に services / api を最初に乗せる。認証・認可は全機能の前提であり、固定カテゴリはイベント作成フォーム（U3）で必要になる。`google.script.run` の往復もここで初めて実機接続する。

## 実装対象の機能

### 1. 認証（ユーザー識別）
- `Session.getActiveUser().getEmail()` でログインユーザーを識別し、`{ email, name }` を返す。`name` はメールのローカル部（@ の前）から導出する（正式な表示名は Directory API が必要なため MVP 範囲外）。

### 2. 認可（権限判定）
- `isAdmin(email)`: admins シートに該当メールがあるか判定。
- `canEditEvent(email, event)` / `canEditIdea(email, idea)`: 作成者本人または管理者なら true。

### 3. 管理者リポジトリ（AdminRepository）
- admins シートの照合（メールでの存在確認）。

### 4. カテゴリリポジトリ（CategoryRepository）
- categories シートから `active=true` のみを `sort_order` 昇順で取得。

### 5. API（公開関数）
- `apiGetCurrentUser()` → `{ email, name, isAdmin }`。
- `apiListCategories()` → 有効カテゴリ配列（U3 のフォームで使用）。

### 6. クライアント接続（疎通確認）
- `client.html` から `google.script.run.apiGetCurrentUser()` を呼び、現在ユーザー（とカテゴリ件数）を画面に表示する。api→service→repository→スプレッドシートの往復を実機で確認する。

## 受け入れ条件

### 認証
- [ ] `apiGetCurrentUser()` がログインユーザーの `email` / `name` / `isAdmin` を返す
- [ ] `name` がメールのローカル部から導出される

### 認可
- [ ] admins に登録されたメールで `isAdmin=true`、未登録で `false`
- [ ] `canEditEvent` / `canEditIdea` が「作成者本人」または「管理者」で true、第三者で false（純粋ロジックのユニットテスト）

### カテゴリ
- [ ] `apiListCategories()` が `active=true` のカテゴリのみを `sort_order` 昇順で返す
- [ ] `active=false` のカテゴリは含まれない（純粋ロジックのユニットテスト）

### 疎通・実機
- [ ] クライアントが `apiGetCurrentUser` を呼び、現在ユーザーを表示できる
- [ ] `clasp run apiGetCurrentUser` / `clasp run apiListCategories` が実機で期待結果を返す
- [ ] 既存のユニットテスト（U1分）と U2 追加分が `runAllTests()` で全て pass

## 成功指標

- U3（イベント作成・詳細）が、本ユニットの `AuthService`（認可）と `apiListCategories`（カテゴリ選択）をそのまま利用して実装着手できる状態になっていること。
- `google.script.run` の往復が実機で確認できていること。

## スコープ外

- イベント／アイデア／参加／リアクションの CRUD … U3 以降
- 管理者の追加・削除 UI（admins は当面スプレッドシート直編集で運用）
- 正式な表示名取得（Directory API 連携）… Post-MVP
- カテゴリの追加・並べ替え UI（categories はスプレッドシート直編集で運用）
- CacheService によるキャッシュ（任意。MVP では未導入でよい）

## 参照ドキュメント

- `docs/mvp-implementation-plan.md` - U2 のスコープ・完了条件
- `docs/functional-design.md` - AuthService / API設計（apiGetCurrentUser）/ データモデル（admins・categories）
- `docs/architecture.md` - レイヤー・認可の二重化・セキュリティ
- `docs/development-guidelines.md` - 命名（名前空間オブジェクト）・認可・エラーハンドリング
- `docs/repository-structure.md` - services/ ・api/ ・repositories/ の配置と依存
- `docs/glossary.md` - 認証 / 認可 / 管理者 / 主催者
