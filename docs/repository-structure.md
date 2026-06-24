# リポジトリ構造定義書 (Repository Structure Document)

- 最終更新: 2026-06-23
- 対象: ShareEvent（社内イベント共有プラットフォーム）MVP
- 関連: `docs/product-requirements.md` / `docs/functional-design.md` / `docs/architecture.md`

## 前提: GAS プロジェクトの構造制約

本プロジェクトは Google Apps Script（GAS）の Web アプリである。GAS と clasp の特性により、リポジトリ構造には以下の制約・方針がある。

- **サーバーコードは `.gs`（または `.js`）、UI は `.html`**。GAS には TypeScript やビルド工程は前提として持たない（Vanilla JS）。
- **clasp はディレクトリを名前のプレフィックスとして扱う**。`.clasp.json` で `rootDir=src` を指定するため、`src/services/EventService.gs` は GAS エディタ上で `services/EventService`（rootDir からの相対パス。`src/` プレフィックスは付かない）として展開される（GAS エディタ上はフラットなファイル一覧として見える）。本書ではローカルリポジトリ上の論理ディレクトリ構造を定義する。
- **`rootDir=src` のため、`src/` 配下のみが `clasp push` 対象**となる。テスト・初期化スクリプトも GAS 上で実行するものは `src/` 配下に置く（後述）。
- レイヤー分離（アーキテクチャ設計書）は、ディレクトリ＋ファイル名接尾辞（`*Service`, `*Repository`）で表現する。

## プロジェクト構造

```
ShareEvent/
├── src/                        # GAS ソースコード（clasp 管理対象）
│   ├── appsscript.json         # GAS マニフェスト（ランタイム・公開設定・タイムゾーン）
│   ├── main.gs                 # doGet ルーター / include ヘルパ（エントリポイント）
│   ├── api/                    # API レイヤー（google.script.run 公開関数）
│   │   ├── EventApi.gs         # イベント関連の公開関数
│   │   ├── ParticipationApi.gs # 参加・興味あり
│   │   ├── IdeaApi.gs          # やりたいことボード
│   │   ├── ReactionApi.gs      # リアクション
│   │   └── UserApi.gs          # 現在ユーザー・管理者判定
│   ├── services/               # サービスレイヤー（ビジネスロジック）
│   │   ├── EventService.gs
│   │   ├── ParticipationService.gs
│   │   ├── IdeaService.gs
│   │   ├── ReactionService.gs
│   │   └── AuthService.gs
│   ├── repositories/           # リポジトリレイヤー（スプレッドシートI/O）
│   │   ├── SheetRepository.gs  # 汎用 CRUD（行⇔OBJ変換・採番）
│   │   ├── EventRepository.gs
│   │   ├── ParticipationRepository.gs
│   │   ├── IdeaRepository.gs
│   │   ├── ReactionRepository.gs
│   │   ├── CategoryRepository.gs
│   │   └── AdminRepository.gs
│   ├── shared/                 # 横断的関心・共通処理
│   │   ├── constants.gs        # シート名・列名・ステータス定数・固定カテゴリ
│   │   ├── validators.gs       # 入力検証関数
│   │   ├── statusLogic.gs      # 純粋ドメインロジック（computeStatus / summarizeReactions / 残席計算）
│   │   ├── lock.gs             # LockService ラッパ（withLock）
│   │   └── format.gs           # 日時整形・HTMLエスケープ（escapeHtml）
│   ├── ui/                     # クライアント（HtmlService）
│   │   ├── index.html          # ルートテンプレート
│   │   ├── styles.html         # CSS（include）
│   │   ├── client.html         # クライアントJS（google.script.run 呼び出し）
│   │   ├── list.html           # 一覧（リスト）部分テンプレート
│   │   ├── calendar.html       # カレンダー（FullCalendar）部分テンプレート
│   │   ├── detail.html         # 詳細ページ部分テンプレート
│   │   └── board.html          # やりたいことボード部分テンプレート
│   ├── tests/                  # テストコード（GASテスト関数。src/配下なのでpush対象、本番はclaspignoreで除外）
│   │   ├── testHelpers.gs      # 簡易アサーション（assertEquals 等）
│   │   ├── unit/               # ユニットテスト（純粋ロジック）
│   │   │   ├── statusLogic.test.gs
│   │   │   ├── validators.test.gs
│   │   │   └── auth.test.gs
│   │   └── integration/        # 統合テスト（テスト用スプレッドシートに対して実行）
│   │       ├── participation.test.gs
│   │       └── ideaPromotion.test.gs
│   ├── setup/                  # 初期化スクリプト（GAS上で手動実行）
│   │   └── setupSheets.gs      # 初期シート（ヘッダ・カテゴリ）作成
│   # triggers/                 # Post-MVP: time-driven トリガー用（Slack通知・バックアップ等）
├── docs/                       # プロジェクトドキュメント（push対象外）
│   ├── ideas/
│   │   └── initial-requirements.md
│   ├── product-requirements.md
│   ├── functional-design.md
│   ├── architecture.md
│   ├── repository-structure.md  # 本ドキュメント
│   ├── development-guidelines.md
│   └── glossary.md
├── .clasp.json                 # clasp 設定（スクリプトID・rootDir=src）
├── .claspignore                # clasp プッシュ除外設定（src/内のテスト等を本番から除外）
├── .gitignore
└── README.md
```

## ディレクトリ詳細

### src/ (ソースコードディレクトリ)

#### src/（直下: main.gs / appsscript.json）

**役割**: Web アプリのエントリポイントと GAS マニフェスト。

**配置ファイル**:
- `main.gs`: `doGet(e)`（HTML テンプレート返却・ビュー分岐）と `include(filename)`（部分テンプレート取り込み）。
- `appsscript.json`: ランタイム（V8）、タイムゾーン（Asia/Tokyo）、Web アプリ公開設定（ドメイン内限定）。

**依存関係**:
- 依存可能: api/、ui/、shared/
- 依存禁止: repositories/・services/ への直接アクセス（サービスは必ず api/ 経由で呼ぶ）

#### api/

**役割**: API レイヤー。`google.script.run` から呼ばれる公開関数を定義し、認可チェック → サービス呼び出し → プレーンオブジェクト返却を行う。

**配置ファイル**:
- `*Api.gs`: エンティティ単位の公開関数群（例: `apiCreateEvent`, `apiSetParticipation`）。

**命名規則**:
- ファイル: `[エンティティ]Api.gs`（PascalCase + `Api`）。
- 公開関数: `api[動詞][対象]`（camelCase、例: `apiListEvents`）。

**依存関係**:
- 依存可能: services/、shared/（lock, validators, format）
- 依存禁止: repositories/ への直接アクセス、ui/ への依存

#### services/

**役割**: サービスレイヤー。ビジネスロジック（ステータス算出・定員判定・昇格・集計・認可）を実装。

**配置ファイル**:
- `*Service.gs`: エンティティ／関心単位のサービスクラス・関数群。
- `AuthService.gs`: ユーザー識別と権限判定。

**命名規則**:
- ファイル: `[関心]Service.gs`（PascalCase + `Service`）。

**依存関係**:
- 依存可能: repositories/、shared/
- 依存禁止: api/・ui/ への依存（上位レイヤーに依存しない）

#### repositories/

**役割**: リポジトリレイヤー。スプレッドシートの読み書き、行⇔オブジェクト変換、ID 採番。

**配置ファイル**:
- `SheetRepository.gs`: 汎用 CRUD（`findAll`/`findById`/`append`/`updateRow`/`deleteRow`）。
- `[エンティティ]Repository.gs`: 各シート固有のアクセス（必要に応じて SheetRepository を利用）。

**命名規則**:
- ファイル: `[エンティティ]Repository.gs`（PascalCase + `Repository`）。

**依存関係**:
- 依存可能: shared/constants（シート名・列名）、SpreadsheetApp
- 依存禁止: services/・api/・ui/ への依存、ビジネスロジックの実装

#### shared/

**役割**: 複数レイヤーで使う共通処理・定数・純粋ロジック。

**配置ファイル**:
- `constants.gs`: シート名・列名・ステータス文字列・固定カテゴリ初期値。
- `validators.gs`: 入力検証関数（必須・文字数・日時・定員整合）。
- `statusLogic.gs`: 外部依存のない純粋ドメインロジックを集約する。`computeStatus`（ステータス算出）・`summarizeReactions`（リアクション集計）・残席計算を含む。ファイル名はステータスを代表名としているが、対象は集計を含む純粋ドメインロジック全般。
- `lock.gs`: `withLock(fn)` — LockService の取得・解放・`try/finally` をラップ。**ロックは API レイヤーから `withLock` を通じて取得**する。
- `format.gs`: 日時整形、HTML エスケープ（`escapeHtml`）。

**命名規則**: 関数ファイルは camelCase（`validators.gs`, `format.gs`）。

**依存関係**:
- 依存可能: なし（または GAS 組み込みサービスのみ）。純粋・低依存に保つ。
- 依存禁止: services/・api/ への依存（循環依存防止）。

#### ui/

**役割**: クライアント（HtmlService）。HTML テンプレート・CSS・クライアント JS。

**配置ファイル**:
- `index.html`: ルートテンプレート。`include()` で styles/client/各ビューを取り込む。
- `client.html`: `<script>` 内のクライアント JS（`google.script.run.withSuccessHandler(...)` 呼び出し）。
- `styles.html`: `<style>` 内の CSS。
- `list.html` / `calendar.html` / `detail.html` / `board.html`: 各画面の部分テンプレート。

**命名規則**: 単一語はそのまま、多語の場合は kebab-case + `.html`（例: `event-form.html`, `idea-board.html`）。GAS の都合上 HTML 拡張子で統一。

**依存関係**:
- 依存可能: api/ の公開関数（`google.script.run` 経由）
- 依存禁止: services/・repositories/ への直接アクセス（不可能かつ設計上も禁止）

### src/tests/ (テストディレクトリ)

`src/` 配下に置くことで `clasp push` 対象となり、GAS エディタから実行できる（本番デプロイには `.claspignore` で含めない）。

#### testHelpers.gs
**役割**: テスト共通の簡易アサーション（`assertEquals` 等）。各テスト関数が GAS のグローバルスコープ経由で参照する。

#### unit/
**役割**: 外部依存のない純粋ロジックの検証。GAS エディタから実行する `test_*` 関数として実装。
**命名規則**: `[対象].test.gs`（例: `statusLogic.test.gs`）。各テストは `test_` プレフィックスの関数。

#### integration/
**役割**: テスト用スプレッドシート（本番とは別ブック。スプレッドシートIDは `PropertiesService` で切替）に対し、API/サービスを通して挙動を検証。
**構造**: 機能単位（`participation.test.gs`, `ideaPromotion.test.gs`）。

> 注: E2E は MVP では手動シナリオ（`docs/functional-design.md` のテスト戦略を参照）。自動 E2E ディレクトリは MVP では設けない。

### src/setup/ (初期化スクリプト)
**役割**: 初期セットアップ補助。GAS エディタ上で対象関数を手動実行する（`src/` 配下のため `clasp push` で反映される）。
- `setupSheets.gs`: 6 シート（events/participations/ideas/reactions/categories/admins）のヘッダ行と固定カテゴリ初期データを作成する GAS 関数。

### docs/ (ドキュメントディレクトリ)
PRD・機能設計・アーキテクチャ・本書・開発ガイドライン・用語集の 6 永続ドキュメントと、`ideas/` の初期要求を配置。`rootDir=src` の外にあるため `clasp push` 対象外。

## ファイル配置規則

### ソースファイル

| ファイル種別 | 配置先 | 命名規則 | 例 |
|------------|--------|---------|-----|
| API 公開関数 | src/api/ | `[エンティティ]Api.gs` | `EventApi.gs` |
| サービス | src/services/ | `[関心]Service.gs` | `EventService.gs` |
| リポジトリ | src/repositories/ | `[エンティティ]Repository.gs` | `EventRepository.gs` |
| 共通関数 | src/shared/ | camelCase `.gs` | `validators.gs` |
| 定数 | src/shared/ | `constants.gs` | `constants.gs` |
| UI テンプレート | src/ui/ | 単一語 or kebab `.html` | `detail.html` / `idea-board.html` |
| エントリポイント | src/ | `main.gs` | `main.gs` |
| 初期化スクリプト | src/setup/ | camelCase `.gs` | `setupSheets.gs` |

### テストファイル

| テスト種別 | 配置先 | 命名規則 | 例 |
|-----------|--------|---------|-----|
| アサーション補助 | src/tests/ | camelCase `.gs` | `testHelpers.gs` |
| ユニットテスト | src/tests/unit/ | `[対象].test.gs` | `statusLogic.test.gs` |
| 統合テスト | src/tests/integration/ | `[機能].test.gs` | `participation.test.gs` |

### 設定ファイル

| ファイル種別 | 配置先 | 命名規則 |
|------------|--------|---------|
| GAS マニフェスト | src/ | `appsscript.json` |
| clasp 設定 | プロジェクトルート | `.clasp.json` |
| clasp 除外 | プロジェクトルート | `.claspignore` |

## 命名規則

### ディレクトリ名
- レイヤーディレクトリ: 複数形・kebab-case（`api/`, `services/`, `repositories/`）。
- 共通: `shared/`、UI: `ui/`。

### ファイル名
- クラス／レイヤーファイル: PascalCase + 役割接尾辞（`EventService.gs`, `SheetRepository.gs`）。
- 関数ファイル: camelCase（`validators.gs`, `format.gs`）。
- 定数ファイル: `constants.gs`（GAS はグローバルスコープを共有するため、定数は名前空間オブジェクトにまとめる。例: `const SHEETS = { EVENTS: 'events', ... }`）。
- UI: `.html`（kebab/機能名）。

> GAS の注意点: すべての `.gs` はグローバルスコープを共有する。名前衝突を避けるため、(1) 公開関数名にレイヤー／対象を含める（例: `apiCreateEvent`）、(2) サービス・リポジトリは名前空間オブジェクト（推奨）またはクラスにまとめる（例: `const EventService = { createEvent() { ... } }`）。本書・機能設計書・開発ガイドラインで呼び出し形（`EventService.createEvent(...)`）を統一する。

## 依存関係のルール

### レイヤー間の依存

```
ui/ (クライアント)
    ↓ (google.script.run, OK)
api/
    ↓ (OK)
services/
    ↓ (OK)
repositories/
    ↓ (OK)
スプレッドシート

shared/ は各レイヤーから参照可（ただし shared → services/api は禁止）
```

**禁止される依存**:
- repositories/ → services/・api/・ui/（❌）
- services/ → api/・ui/（❌）
- shared/ → services/・api/・ui/（❌）

### 排他制御（LockService）の取得レイヤー
- `shared/lock.gs` の `withLock` は **API レイヤー**から呼び出す。services/ は `withLock` に包まれた状態でサービス処理を実行し、自らロックを取得しない（`docs/architecture.md` の排他制御方針に従う）。

### 循環依存の回避
- 共有される型・定数・純粋ロジックは `shared/` に抽出する。
- サービス間で相互参照が必要な場合（例: IdeaService が EventService を利用）は、一方向（IdeaService → EventService）に保ち、逆向き参照を作らない。

## スケーリング戦略

### 機能の追加
- 小規模: 既存の `*Service.gs` / `*Api.gs` に関数を追加。
- 中規模: 新しい `[関心]Service.gs` / `[関心]Api.gs` を追加。
- 大規模（例: Slack 連携・通知）: `services/` に新サービス（`NotificationService.gs` 等）と、必要なら time-driven トリガー用エントリを `src/triggers/` に分離して追加。

### ファイルサイズの管理
- 1 ファイル 300 行以下を推奨。500 行を超える場合は責務単位で分割（例: `EventService.gs` → CRUD と集計を分離）。

## 特殊ディレクトリ

### .steering/（ステアリングファイル）
**役割**: 作業単位の計画・設計・タスクリストを記録（steering スキル）。
**構造**:
```
.steering/
└── [YYYYMMDD]-[task-name]/
    ├── requirements.md
    ├── design.md
    └── tasklist.md
```
**命名規則**: `20260623-add-reminder` 形式。Git 管理対象外（一時ファイル）。

### .claude/（Claude Code 設定）
**役割**: スラッシュコマンド・スキル・サブエージェント定義。
```
.claude/
├── commands/
├── skills/
└── agents/
```

## 除外設定

### .gitignore
- `.DS_Store`
- `.steering/`（作業用一時ファイル）
- `*.log`
- `node_modules/`（clasp をローカルに npm 導入する場合）

### .claspignore（`clasp push` に含めないもの）

> 前提: `.clasp.json` の `rootDir=src` により、`clasp push` は `src/` 配下のみを対象とする。したがって `docs/`・`.steering/` など `src/` の外にあるものは `.claspignore` に書かなくても元々プッシュされない。`.claspignore` で実際に意味を持つのは **`src/` 配下のうち本番に含めたくないファイル**である。

本番デプロイから除外する `src/` 配下のパス:
- `tests/**`（テストコードは本番に含めない）
- `tests/testHelpers.gs`

> 補足: `src/setup/`（初期化スクリプト）は初回のシート作成に必要なため、push 対象に含めてよい（実行は手動）。安定後に除外しても良い。`docs/`・`**/*.md`・`.steering/` は `rootDir=src` の外なので記載は任意（明示する場合も実害はないが冗長）。
