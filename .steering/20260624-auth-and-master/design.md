# 設計書

## アーキテクチャ概要

U1 の基盤の上に、初めて services / api レイヤーを乗せる。依存方向は `ui → api → services → repositories → スプレッドシート`、`shared` は各層から参照可。

```
client.html ──(google.script.run)──► api/UserApi, api/CategoryApi
                                         │
                                         ▼
                                   services/AuthService ──► repositories/AdminRepository
                                                          └► repositories/CategoryRepository ──► スプレッドシート
```

## コンポーネント設計

### 1. AdminRepository（repositories）

**責務**:
- admins シートの参照。指定メールが管理者として登録されているか判定する。

**実装の要点**:
- `findByEmail(email)`: `SheetRepository.findById(SHEETS.ADMINS, PRIMARY_KEY.admins, email)` を利用（admins の PK は email）。レコード or null。
- `isAdmin(email)`: `findByEmail` が非 null かどうか。空・null は false。
- メール比較は前後空白除去・小文字化で正規化（`normalizeEmail_`）。

### 2. CategoryRepository（repositories）

**責務**:
- categories シートから有効カテゴリを取得する。

**実装の要点**:
- `listActive()`: `SheetRepository.findAll(SHEETS.CATEGORIES)` → `active` が真のもののみ → `sort_order` 昇順。
- 並び替え・フィルタの中核は純粋関数 `filterActiveSorted_(rows)` に切り出してユニットテスト可能にする。
- スプレッドシートの真偽値は boolean / 'TRUE' 文字列の両方を考慮し `normalizeBool_` で正規化。

### 3. AuthService（services）

**責務**:
- ログインユーザー識別と権限判定。

**実装の要点**:
- 名前空間オブジェクトで公開（`const AuthService = { ... }`）。呼び出し形は `AuthService.getCurrentUser()`（docs と統一）。
- `getCurrentUser()`: `{ email, name }`。email は `Session.getActiveUser().getEmail()`。name は `deriveName_(email)`（@ の前。空なら 'unknown'）。
- `isAdmin(email)`: `AdminRepository.isAdmin(email)` に委譲。
- `canEditEvent(email, event)`: `isOwnerOrAdmin_(email, event.created_by, isAdmin(email))`。
- `canEditIdea(email, idea)`: `isOwnerOrAdmin_(email, idea.created_by, isAdmin(email))`。
- 認可の中核 `isOwnerOrAdmin_(email, ownerEmail, isAdminFlag)` は純粋関数として切り出し、ユニットテストする（email 正規化込み）。

### 4. UserApi（api）

**責務**:
- 現在ユーザー情報の公開。

**実装の要点**:
- `apiGetCurrentUser()`: `const u = AuthService.getCurrentUser(); return { email, name, isAdmin: AuthService.isAdmin(u.email) }`。
- 例外時はログに記録し、ユーザー向けの安全なエラーオブジェクトを返す（DEV のパターン）。

### 5. CategoryApi（api）

**責務**:
- 有効カテゴリの公開。

**実装の要点**:
- `apiListCategories()`: `CategoryRepository.listActive()` を返す（`{ category_id, name, sort_order }` の配列）。

### 6. client.html（ui・更新）

**責務**:
- 起動時に `apiGetCurrentUser` を呼び、現在ユーザーを表示（疎通確認）。

**実装の要点**:
- `google.script.run.withSuccessHandler(...).withFailureHandler(...).apiGetCurrentUser()`。
- 取得した email / name / isAdmin を `escapeText` してカードに表示。失敗時はエラーメッセージ表示。
- あわせて `apiListCategories` を呼び、取得件数を表示（カテゴリ取得の疎通確認）。

> 注（軽微な設計判断）: 実装手順書では「doGet で現在ユーザー・カテゴリを初期埋め込み」とあるが、`google.script.run` の往復を実機検証する目的と、テンプレート複雑化の回避のため、U2 ではクライアントからの取得方式とする。初期埋め込みによる最適化（PRD のユーザビリティ要件）が必要になれば後続で導入する。

## データフロー

### 現在ユーザー取得（疎通）
```
1. ページ読み込み → client.html が google.script.run.apiGetCurrentUser()
2. UserApi.apiGetCurrentUser → AuthService.getCurrentUser()（Session）＋ isAdmin()（AdminRepository→admins）
3. { email, name, isAdmin } を返却
4. クライアントがカードに表示
```

### カテゴリ取得
```
1. client.html が apiListCategories()
2. CategoryApi → CategoryRepository.listActive()（categories を一括取得→active抽出→sort_order昇順）
3. 配列を返却 → 件数を表示
```

## エラーハンドリング戦略

- API 層は `try/catch`。`ValidationError` などは想定エラーとしてメッセージ返却、想定外は `console.error` に記録し汎用メッセージを返す（内部詳細は出さない）。
- `getCurrentUser` が email を取得できない場合（理論上は起きにくい）でも、空文字で進めず認証エラー的に扱う。

## テスト戦略

### ユニットテスト（src/tests/unit/auth.test.gs）— 純粋関数中心
- `isOwnerOrAdmin_`:
  - 作成者本人 → true
  - 管理者フラグ true（第三者でも） → true
  - 第三者かつ非管理者 → false
  - email 大文字小文字・前後空白の差異を正規化して比較
- `deriveName_`: 'a.b@x.com' → 'a.b'、空 → 'unknown'
- `filterActiveSorted_`（CategoryRepository）:
  - active=false を除外
  - sort_order 昇順
  - 'TRUE' 文字列／boolean true の両方を有効と判定
- `normalizeEmail_` / `normalizeBool_` の基本

### 実機（clasp run）
- `apiGetCurrentUser` → `{ email: ryumaa0426@gmail.com, name: 'ryumaa0426', isAdmin: false }`（admins 未登録のため false）
- `apiListCategories` → 7 件、name が sort_order 順
- `runAllTests` → U1 13 件 + U2 追加分が全て pass

## 依存ライブラリ
- 追加なし（GAS 組み込みのみ）。

## ディレクトリ構造（追加・変更）

```
src/
├── services/
│   └── AuthService.gs        # 新規
├── repositories/
│   ├── AdminRepository.gs    # 新規
│   └── CategoryRepository.gs # 新規
├── api/
│   ├── UserApi.gs            # 新規（apiGetCurrentUser）
│   └── CategoryApi.gs        # 新規（apiListCategories）
├── ui/
│   └── client.html           # 更新（現在ユーザー・カテゴリ件数を表示）
└── tests/
    ├── unit/
    │   └── auth.test.gs       # 新規
    └── testHelpers.gs         # 更新（runAuthTests を runAllTests に登録）
```

## 実装の順序

1. AdminRepository.gs（normalizeEmail_ / findByEmail / isAdmin）
2. CategoryRepository.gs（normalizeBool_ / filterActiveSorted_ / listActive）
3. AuthService.gs（deriveName_ / isOwnerOrAdmin_ / getCurrentUser / isAdmin / canEditEvent / canEditIdea）
4. UserApi.gs（apiGetCurrentUser）/ CategoryApi.gs（apiListCategories）
5. client.html 更新（疎通表示）
6. auth.test.gs ＋ testHelpers.gs に runAuthTests 登録
7. 構文・重複チェック → Node でユニットテスト → clasp push → clasp run で実機確認

## セキュリティ考慮事項
- ユーザー識別は Session 由来のみを信頼（クライアント入力を信用しない）。
- 認可は API 層で必ず通す前提（更新系は U3 以降で `canEdit*` を経由）。本ユニットでは判定ロジックを提供。
- 表示時は `escapeText`（クライアント）/ `escapeHtml`（サーバ）でエスケープ。

## パフォーマンス考慮事項
- admins / categories は一括 `getValues()` で取得。件数が少ないため十分高速。
- 将来 CacheService（categories=600s / admins=60s）を導入可能だが MVP では未導入（design 上のフックのみ）。

## 将来の拡張性
- 表示名は将来 Directory API で正式名称に差し替え可能（`deriveName_` を置換点にする）。
- 管理者・カテゴリの管理 UI は Post-MVP。リポジトリ I/F は CRUD 拡張に耐える。
