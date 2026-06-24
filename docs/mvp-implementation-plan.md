# MVP 実装手順書 (MVP Implementation Plan)

- 最終更新: 2026-06-24
- 対象: ShareEvent（社内イベント共有プラットフォーム）MVP
- 位置づけ: この手順書は **steering スキルで実装を進めるための工程表**。各「実装ユニット」を 1 つの steering セッション（`.steering/[YYYYMMDD]-[機能名]/` の requirements / design / tasklist）として着手する。
- 参照: `docs/product-requirements.md`（PRD）/ `docs/functional-design.md`（FD）/ `docs/architecture.md`（ARCH）/ `docs/repository-structure.md`（REPO）/ `docs/development-guidelines.md`（DEV）/ `docs/glossary.md` / `docs/ui-style-guide.md`（STYLE）

## この手順書の使い方（steering 連携）

1. 下記の「実装ユニット」を **U1 → U8 の順** に進める。各ユニットの先頭に **steering 機能名（ディレクトリ名）の推奨値**を記載している。
2. 各ユニット着手時に steering スキルのモード1で `.steering/[日付]-[機能名]/` を作成する。本書の「スコープ」「作成・変更ファイル」「主な実装内容」を requirements.md / design.md に、「完了条件」を受け入れ条件に展開する。
3. ゲート1（計画承認）→ 実装 → ゲート2（受け入れ承認）を各ユニットで回す。**1 ユニット = 1 PR** を基本とする（DEV のブランチ戦略・squash マージに従う）。
4. 依存関係（各ユニットの「依存」）を必ず守る。先行ユニットが未完だと後続は着手できない。

## 全体アーキテクチャの再確認（実装の前提）

- レイヤー: `ui → api → services → repositories → スプレッドシート`。`shared` は各層から参照可（逆方向禁止）。詳細は ARCH / REPO。
- 排他制御: 参加・リアクションの書き込みと ID 採番は **API レイヤーで `withLock`（待機 15 秒）** を取得して実行。サービス層はロックを取得しない。
- ユーザー識別: `Session.getActiveUser().getEmail()` のみを信頼。`created_by` / `user_email` はサーバー側で付与。
- ステータス・残席・集計などの純粋ロジックは `src/shared/statusLogic.gs`。
- ディレクトリ・ファイル名・命名規則は REPO に従う（`src/` 配下が clasp push 対象）。

## 依存関係グラフ

```mermaid
graph TD
    U1[U1 基盤セットアップ]
    U2[U2 認証・カテゴリ基盤]
    U3[U3 イベント作成・取得CRUD]
    U4[U4 一覧表示 リスト/カレンダー]
    U5[U5 参加・興味あり]
    U6[U6 やりたいことボード・昇格]
    U7[U7 リアクション]
    U8[U8 仕上げ・テスト・デプロイ]

    U1 --> U2
    U2 --> U3
    U3 --> U4
    U3 --> U5
    U2 --> U6
    U3 --> U6
    U3 --> U7
    U6 --> U7
    U4 --> U8
    U5 --> U8
    U6 --> U8
    U7 --> U8
```

> U4（一覧UI）と U5（参加）は U3 完了後に並行着手も可能。ただし MVP は逐次（U3→U4→U5）を推奨。

---

## U1: 基盤セットアップ

- **steering 機能名（推奨）**: `setup-foundation`
- **依存**: なし（最初に着手）
- **目的**: GAS プロジェクトの土台（clasp 設定・スプレッドシート・共通レイヤー・リポジトリ基盤・UI シェル）を整え、以降の全ユニットが乗る基盤を作る。

### スコープ
- clasp プロジェクト構成、6 シートの初期化、汎用リポジトリ、共通ユーティリティ、`doGet` の骨格、UI シェル。
- 機能としての画面はまだ出さない（「動く土台」まで）。

### 作成・変更ファイル
```
.clasp.json / .claspignore / .gitignore / README.md
src/appsscript.json                  # V8 / Asia/Tokyo / Webアプリ=ドメイン内限定
src/main.gs                          # doGet（テンプレ返却・ビュー分岐）/ include
src/shared/constants.gs              # SHEETS / COLUMNS / EVENT_STATUS / IDEA_STATUS / 固定カテゴリ初期値
src/shared/lock.gs                   # withLock(fn)（waitLock(15000) / try-finally）
src/shared/format.gs                 # escapeHtml / 日時整形 / rowsToObjects
src/shared/validators.gs             # 検証関数の枠（ValidationError 含む）
src/repositories/SheetRepository.gs  # findAll/findById/append/updateRow/deleteRow + ID採番(連番)
src/setup/setupSheets.gs             # 6シートのヘッダ作成 + categories シード
src/tests/testHelpers.gs             # assertEquals 等
src/ui/index.html / styles.html / client.html  # UIシェル（include 構成）
```

### 主な実装内容
- `constants.gs`: シート名・列名・ステータス文字列（`募集中/満員/終了/キャンセル`、`募集中/イベント化済み/クローズ`）・固定カテゴリ初期値を名前空間オブジェクト（`Object.freeze`）で定義。
- `SheetRepository`: 一括 `getValues()`/`setValues()`、`rowsToObjects` による行⇔オブジェクト変換。ID は **`withLock` 下のプレフィックス付き連番**（`evt_000001` 等）で採番。
- `setupSheets.gs`: GAS エディタで手動実行し、ヘッダ行と固定カテゴリを投入。
- `main.gs`: `doGet(e)` で `index.html` を返し、`e.parameter.view`（list/calendar/detail/board）で分岐。`include()` 実装。初期表示用にログインユーザー情報の埋め込み口を用意（実装は U2 で接続）。
- `styles.html`: STYLE（`docs/ui-style-guide.md`）の CSS カスタムプロパティ（`:root` トークン）と基本要素スタイルを定義し、`index.html` から `include('styles')` する。以降の全画面はこのトークンを使う。

### 完了条件
- [ ] `clasp push` が成功し、Web アプリとして空ページが表示される
- [ ] `setupSheets` 実行で 6 シートがヘッダ付きで作成され、categories に初期カテゴリが入る
- [ ] `SheetRepository` の CRUD と ID 採番が `src/tests` のテストで通る（採番の一意性を含む）
- [ ] `withLock` が `try/finally` で確実に解放される
- [ ] `escapeHtml` / `rowsToObjects` のユニットテストが通る

### 参照
REPO（ディレクトリ全体）/ ARCH（排他制御・データ永続化・ID 採番）/ DEV（スプレッドシートI/O・排他制御・HTMLエスケープ）

---

## U2: 認証・カテゴリ基盤

- **steering 機能名（推奨）**: `auth-and-master`
- **依存**: U1
- **目的**: ログインユーザー識別・管理者判定・固定カテゴリ取得を整え、以降の認可と作成フォームの前提を作る。

### スコープ
- 認証（Session）・認可（admins 照合）・カテゴリ/管理者マスタの読み出し・現在ユーザー API。

### 作成・変更ファイル
```
src/services/AuthService.gs          # getCurrentUser / isAdmin / canEditEvent / canEditIdea
src/repositories/AdminRepository.gs  # admins 照合（CacheService TTL=60s 任意）
src/repositories/CategoryRepository.gs # categories 取得（active のみ / sort_order）（CacheService TTL=600s 任意）
src/api/UserApi.gs                   # apiGetCurrentUser → {email, name, isAdmin}
src/tests/unit/auth.test.gs
src/main.gs（更新）                   # doGet で現在ユーザー・カテゴリを初期埋め込み
```

### 主な実装内容
- `AuthService.getCurrentUser()` は Session 由来。`isAdmin` は admins 照合。`canEditEvent/canEditIdea` は「作成者本人 or 管理者」。
- CacheService 利用時は更新系での無効化方針（DEV）に従う。MVP では未使用でも可。
- `apiGetCurrentUser` をクライアントが起動時に取得し、編集ボタン等の表示制御に使う（ただし更新系はサーバー側で再検証）。

### 完了条件
- [ ] `apiGetCurrentUser` がログインユーザーのメール・氏名・管理者判定を返す
- [ ] admins に登録されたメールで `isAdmin=true`、未登録で `false`（`auth.test.gs`）
- [ ] `canEditEvent/canEditIdea` が作成者本人・管理者で true、第三者で false
- [ ] 固定カテゴリが `active=true` のみ `sort_order` 順で取得できる

### 参照
FD（AuthService / 認証・認可）/ ARCH（セキュリティ・認可）/ glossary（認証・認可）

---

## U3: イベント作成・取得（CRUD）

- **steering 機能名（推奨）**: `event-crud`
- **依存**: U2
- **目的**: イベントの作成（即公開）・複製・編集・キャンセル・詳細取得と、ステータス自動算出を実装する。MVP の中核。

### スコープ
- EventRepository / EventService / statusLogic（computeStatus・残席）/ event バリデーション / EventApi / 作成フォーム・詳細ページ（基本）。

### 作成・変更ファイル
```
src/repositories/EventRepository.gs  # findByEventId 等
src/services/EventService.gs         # createEvent/duplicateEvent/updateEvent/cancelEvent/getEventDetail/listEvents
src/shared/statusLogic.gs            # computeStatus(event, goingCount, now) / remaining
src/shared/validators.gs（更新）      # validateEvent（FD バリデーション仕様）
src/api/EventApi.gs                  # apiCreateEvent/apiDuplicateEvent/apiUpdateEvent/apiCancelEvent/apiGetEvent/apiListEvents
src/ui/detail.html                   # 詳細ページ（表示中心）
src/ui/（作成フォーム）               # client.html 内 or 専用テンプレート
src/tests/unit/statusLogic.test.gs / validators.test.gs
```

### 主な実装内容
- `validateEvent`: 必須（title/start_at/location）、文字数（title≤100, description≤2000, tags 合計≤200/各≤30）、`end_at≥start_at`、`deadline≤start_at`、`capacity_enabled=true` なら `capacity≥1`（更新時は現 going 件数以上）。FD「バリデーション仕様」に準拠。
- `createEvent`: ID 採番・`created_by/at`・`status=募集中` を付与し append。`source_idea_id` は任意。
- `duplicateEvent`: 複製元を初期値に新規作成。日時系（start_at/end_at/deadline）は未設定、`source_idea_id` 引き継がない。
- `cancelEvent`: `status=キャンセル`（物理削除しない、冪等）。`updateEvent` は `canEditEvent` 必須・`updated_at` 更新。
- `computeStatus`: キャンセル最優先 → 終了 → 満員 → 募集中（FD アルゴリズム）。`listEvents`/`getEventDetail` で算出済みステータス・残席を付与。
- 詳細ページ: タイトル/カテゴリ/タグ/日時/場所/主催者/説明/定員と参加数（U5 で参加実数を接続）。編集・キャンセルボタンは主催者・管理者のみ表示（表示制御＋サーバー再検証）。

### 完了条件
- [ ] 必須項目でイベントを作成でき、即公開（status=募集中）される
- [ ] 複製で日時未設定の新規ドラフトが作られる
- [ ] 主催者・管理者のみ編集/キャンセルでき、第三者は認可エラー
- [ ] `computeStatus` の全分岐（キャンセル維持・終了・満員境界 going==capacity・募集中）がテストで通る
- [ ] バリデーション（必須/文字数/日時/定員整合）がテストで通る
- [ ] 詳細ページが取得データを正しく表示し、HTML エスケープされている

### 参照
FD（データモデル / EventService / API設計 / バリデーション仕様 / ステータス自動算出）/ PRD（イベント作成・詳細・ステータス）

---

## U4: 一覧表示（リスト / カレンダー）

- **steering 機能名（推奨）**: `event-listing`
- **依存**: U3
- **目的**: リスト表示と月カレンダー表示の切り替え、カテゴリ・タグ絞り込みを実装する。

### スコープ
- 一覧 UI（リスト/カレンダー切替・絞り込み・遷移）。サーバーは U3 の `apiListEvents` を利用（フィルタ拡張のみ）。

### 作成・変更ファイル
```
src/ui/list.html                     # リスト表示（開催日時昇順、終了/キャンセルは末尾）
src/ui/calendar.html                 # FullCalendar（CDN・バージョンURL固定）
src/ui/client.html（更新）            # 表示切替・絞り込み・詳細遷移
src/api/EventApi.gs（更新）           # apiListEvents の filter（category/tags/view/includeClosed）
```

### 主な実装内容
- リスト: デフォルト開催日時昇順、終了・キャンセルは末尾。カテゴリ・タグで絞り込み。各行に参加状況・ステータスのバッジ。
- カレンダー: FullCalendar に `start_at` で配置、カテゴリ色分け（配色はここで確定）。クリックで詳細へ。
- 絞り込み・切替はクライアントで状態管理し、必要に応じて `apiListEvents` を再取得。

### 完了条件
- [ ] リスト/カレンダーを切り替えられる
- [ ] カテゴリ・タグで絞り込める
- [ ] リストが開催日時昇順、終了/キャンセルが末尾に表示される
- [ ] 一覧項目から詳細へ遷移できる
- [ ] 一覧初期表示が目標レスポンス（〜数百件で3秒以内）に収まる

### 参照
PRD（一覧・表示）/ FD（UI設計 / apiListEvents）/ ARCH（FullCalendar / パフォーマンス）/ STYLE（カード・バッジ・FullCalendar 配色・カテゴリ色）

---

## U5: 参加・興味あり（2段階）

- **steering 機能名（推奨）**: `participation`
- **依存**: U3
- **目的**: 「参加（going）」「興味あり（interested）」の2段階表明・取消、定員/締切判定、実名一覧を実装する。排他制御の要。

### スコープ
- ParticipationRepository / ParticipationService / ParticipationApi（withLock）/ 詳細ページの参加 UI・実名一覧。

### 作成・変更ファイル
```
src/repositories/ParticipationRepository.gs # (event_id,user_email)検索 / going件数集計
src/services/ParticipationService.gs        # setParticipation（定員・締切判定・status再算出）
src/api/ParticipationApi.gs                 # apiSetParticipation（API層で withLock）
src/ui/detail.html（更新）                   # 参加/興味あり/取消ボタン・自分の状態・実名一覧・残席
src/tests/integration/participation.test.gs # 排他・定員超過しないこと
```

### 主な実装内容
- `setParticipation(eventId, user, status)`: `(event_id,user_email)` 一意。新規 going・going への変更時に **締切（deadline 超過）→ 満員（capacity 到達）** を判定。`none` は取消（行削除）で、締切後・満員でも常に受付。going 件数を再集計し `computeStatus` で status 更新。
- `apiSetParticipation` は **API レイヤーで `withLock`** に包んで呼ぶ（U1 の `withLock`）。
- 詳細ページ: 自分の現在状態をハイライト、参加者・興味ありを実名一覧表示、残席・「あと○人で満員」を表示。

### 完了条件
- [ ] going/interested/none を表明・変更・取消できる
- [ ] 定員到達時に新規 going を拒否（満員エラー）、interested は可能
- [ ] 締切超過時に新規表明を拒否（締切エラー）、取消は可能
- [ ] `(event_id,user_email)` の一意性が保たれる（二重登録なし）
- [ ] 連続実行の統合テストで定員超過が発生しない（LockService 排他）
- [ ] 参加者・興味ありが実名一覧で表示される

### 参照
PRD（参加・興味あり）/ FD（ParticipationService / 参加表明シーケンス / エラー表）/ ARCH（排他制御）/ glossary（参加/興味あり/満員/締切エラー）

---

## U6: やりたいことボード・昇格

- **steering 機能名（推奨）**: `idea-board`
- **依存**: U2, U3
- **目的**: アイデアの投稿・クローズ・イベントへの手動昇格（元アイデアと紐付け）を実装する。

### スコープ
- IdeaRepository / IdeaService / IdeaApi / board UI。

### 作成・変更ファイル
```
src/repositories/IdeaRepository.gs   # idea CRUD
src/services/IdeaService.gs          # createIdea / closeIdea / promoteIdea
src/api/IdeaApi.gs                   # apiCreateIdea / apiCloseIdea / apiPromoteIdea / apiListIdeas
src/shared/validators.gs（更新）      # validateIdea
src/ui/board.html                    # ボード（投稿・一覧・昇格導線）
src/tests/integration/ideaPromotion.test.gs
```

### 主な実装内容
- `createIdea`: タイトル必須、説明・カテゴリ・タグ任意。`status=募集中`。
- `closeIdea`: `canEditIdea` 必須、`status=クローズ`・`updated_at` 更新。
- `promoteIdea`: `EventService.createEvent` を呼んで `source_idea_id` を付与し、ideas を `status=イベント化済み`・`linked_event_id=新ID`・`updated_at` 更新（events 追加と ideas 更新の整合）。
- リアクション表示は U7 で接続（ボードのリアクションは U7）。

### 完了条件
- [ ] アイデアを投稿でき、一覧表示される
- [ ] 作成者本人・管理者がクローズできる
- [ ] 昇格でイベントが作成され、元アイデアと相互に紐づく（source_idea_id / linked_event_id）
- [ ] 昇格時の events 追加と ideas 更新が整合する（統合テスト）

### 参照
PRD（やりたいことボード）/ FD（IdeaService / 昇格シーケンス / apiCloseIdea・apiPromoteIdea）/ glossary（アイデア/昇格）

---

## U7: リアクション

- **steering 機能名（推奨）**: `reactions`
- **依存**: U3, U6
- **目的**: アイデア・イベント共通のリアクション（トグル）と、人数・顔ぶれ（実名）の集計表示を実装する。

### スコープ
- ReactionRepository / ReactionService / summarizeReactions / ReactionApi（withLock）/ 両画面のリアクション UI。

### 作成・変更ファイル
```
src/repositories/ReactionRepository.gs # target で検索
src/services/ReactionService.gs        # toggleReaction / summarize
src/shared/statusLogic.gs（更新）       # summarizeReactions（純粋関数）
src/api/ReactionApi.gs                  # apiToggleReaction（API層で withLock）
src/ui/detail.html / board.html（更新）  # リアクションボタン・集計表示
src/tests/unit/statusLogic.test.gs（更新）# summarizeReactions
```

### 主な実装内容
- `toggleReaction`: `(target_type,target_id,user_email,reaction_type)` 一意。存在すれば削除、なければ追加（トグル）。**API レイヤーで `withLock`**。
- `summarizeReactions`: reaction_type 別に人数と実名一覧を返す（純粋関数）。
- MVP のリアクション種別は単一を基本（`reaction_type` 可変構造は維持）。
- イベント・アイデア両方に表示。イベントの「あと○人で満員」は残席を併用。

### 完了条件
- [ ] イベント・アイデア両方にリアクションでき、トグルで取り消せる
- [ ] 人数と顔ぶれ（実名）が表示される
- [ ] 一意制約が保たれる（重複リアクションなし）
- [ ] `summarizeReactions` のユニットテスト（種別別集計・空配列）が通る
- [ ] 書き込みが LockService 排他で行われる

### 参照
PRD（リアクション）/ FD（ReactionService / apiToggleReaction / リアクション集計）/ glossary（リアクション/リアクション集計）

---

## U8: 仕上げ・テスト・デプロイ

- **steering 機能名（推奨）**: `release-hardening`
- **依存**: U4, U5, U6, U7
- **目的**: 統合テスト・手動 E2E・公開設定・運用初期整備を行い、MVP をリリース可能な状態にする。

### スコープ
- 統合/E2E の総仕上げ、`.claspignore` でのテスト除外、ドメイン限定デプロイ、admins 初期登録、README、（任意）バックアップ。

### 作成・変更ファイル
```
src/tests/integration/*（補強）
.claspignore（更新）                  # 本番から tests/** を除外
README.md（更新）                     # セットアップ・運用手順
（任意）src/setup or triggers でのバックアップ雛形  # ARCH のバックアップ戦略（Post-MVP でも可）
```

### 主な実装内容
- E2E 手動シナリオ（FD/ARCH のテスト戦略）を一通り実施: 作成→一覧（リスト/カレンダー）→詳細→参加→満員→終了、ロール別の編集ボタン表示、ボード投稿→リアクション→昇格→紐付け。
- Web アプリ公開設定を「ドメイン内のユーザー」に限定してデプロイ。
- admins シートへ初期管理者を登録。テスト用スプレッドシートと本番の分離（PropertiesService）を確認。
- バックアップ（日次・7世代）は ARCH 記載。MVP 必須でなければ Post-MVP に送ってよい（その場合は手順書にその旨を記録）。

### 完了条件
- [ ] 統合テスト（参加排他・昇格整合・一意制約）が通る
- [ ] E2E 手動シナリオが全て成功する
- [ ] 本番デプロイがドメイン限定で公開され、社外からアクセスできない
- [ ] テストコードが本番デプロイに含まれない（`.claspignore`）
- [ ] README に初回セットアップ・運用手順が記載されている

### 参照
ARCH（テスト戦略 / バックアップ / セキュリティ）/ FD（テスト戦略）/ DEV（PR・デプロイ・日常開発フロー）

---

## スコープ外（この MVP 工程では実装しない）

PRD「スコープ外」に従い、以下は対象外（Post-MVP）:
Slack 連携 / リマインダー通知 / 新着・今週の予定の見せ方 / 画像（サムネイル）/ スマホ最適化 / コメント・Q&A / 繰り返しイベント / キャンセル待ち / 共同主催 / 感謝バッジ。

## 進め方チェックリスト（各ユニット共通）

- [ ] steering モード1で `.steering/[日付]-[機能名]/` を作成（本書の該当ユニットを展開）
- [ ] ゲート1（計画承認）を取得してから実装着手
- [ ] DEV のコーディング規約・命名・排他制御・認可・HTMLエスケープを順守
- [ ] 純粋ロジックはユニットテスト、書き込み系は統合テストで検証
- [ ] ゲート2（受け入れ承認）を取得し、振り返りを記録
- [ ] 1 ユニット = 1 PR（squash マージ）
