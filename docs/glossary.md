# プロジェクト用語集 (Glossary)

## 概要

このドキュメントは、ShareEvent（社内イベント共有プラットフォーム）で使用される用語の定義を管理します。すべての永続ドキュメントで使用する用語を統一します。

**更新日**: 2026-06-23

## ドメイン用語

プロジェクト固有のビジネス概念・機能に関する用語。

### イベント (Event)

**定義**: 社員が開催・共有する社内イベント。タイトル・開催日時・場所を必須に持ち、誰でも承認なしで作成・即公開できる。

**説明**: events シートに格納される本プロダクトの中心エンティティ。定員の有無を選択でき、固定カテゴリと自由タグで分類される。ステータスは原則自動算出される。

**関連用語**: [参加](#参加-going) / [興味あり](#興味あり-interested) / [やりたいことボード](#やりたいことボード-idea-board) / [固定カテゴリ](#固定カテゴリ-fixed-category) / [自由タグ](#自由タグ-free-tag)

**使用例**:
- 「イベントを作成する」: 新しいイベントを登録し即公開する。
- 「イベントを複製する」: 過去イベントを元に素早く新規作成する。

**データモデル**: events シート（`docs/functional-design.md`）

**英語表記**: Event

### 参加 (going)

**定義**: イベントへの参加意思表示のうち、定員にカウントされる確定的な表明。

**説明**: participations シートの `status='going'`。定員ありイベントで going 件数が定員に達すると満員になる。本人がいつでも取り消せる。

**関連用語**: [興味あり](#興味あり-interested) / [定員](#定員-capacity) / [満員](#満員-full)

**使用例**: 「参加ボタンを押す」「参加を取り消す」

**英語表記**: going

### 興味あり (interested)

**定義**: イベントへのゆるい関心表明。人数制限なく集められ、定員にはカウントしない。

**説明**: participations シートの `status='interested'`。需要把握に利用する。「参加」と合わせた2段階表明の一方。

**関連用語**: [参加](#参加-going)

**使用例**: 「興味ありで様子を見る」

**英語表記**: interested

### やりたいことボード (Idea Board)

**定義**: 「これやりたい人いる？」をゆるく投稿し、賛同・需要を可視化する場（開催リクエスト）。

**説明**: ideas シートに格納。リアクションで賛同を集められる。自動ではイベント化せず、賛同が集まったら主催者本人が新規イベントを立ち上げる（手動昇格）。

**関連用語**: [アイデア](#アイデア-idea) / [昇格](#昇格-promotion) / [リアクション](#リアクション-reaction)

**使用例**: 「ボードにアイデアを投稿する」「アイデアにリアクションする」

**英語表記**: Idea Board

### アイデア (Idea)

**定義**: やりたいことボードに投稿される開催リクエストの1単位。

**説明**: タイトル・説明と任意のカテゴリ・タグを持つ。ステータス（募集中／イベント化済み／クローズ）を持ち、昇格時に `linked_event_id` で実イベントと紐づく。

**関連用語**: [やりたいことボード](#やりたいことボード-idea-board) / [昇格](#昇格-promotion)

**データモデル**: ideas シート

**英語表記**: Idea

### 昇格 (Promotion)

**定義**: やりたいことボードのアイデアを元に、主催者本人が新規イベントを立ち上げる手動操作。

**説明**: イベント作成時に `source_idea_id` を設定し、元アイデアの `status` を「イベント化済み」、`linked_event_id` を新イベントIDに更新する。自動昇格は行わない。

**関連用語**: [アイデア](#アイデア-idea) / [イベント](#イベント-event)

**使用例**: 「賛同が集まったのでアイデアをイベントに昇格する」

**英語表記**: Promotion

### リアクション (Reaction)

**定義**: アイデアとイベントの両方に付けられる「行きたい！」等の意思表示。人数と顔ぶれ（実名）を可視化する。

**説明**: reactions シートに `target_type`（idea/event）と `target_id` で対象を区別して格納。`(target_type, target_id, user_email, reaction_type)` で一意。MVP では単一種別を想定するが、複数種別へ拡張可能。

**関連用語**: [やりたいことボード](#やりたいことボード-idea-board) / [イベント](#イベント-event)

**データモデル**: reactions シート

**英語表記**: Reaction

### 固定カテゴリ (Fixed Category)

**定義**: イベント分類のためにマスタ管理される選択式カテゴリ。

**説明**: categories シートで管理（勉強会・LT／懇親会・ランチ／部活動・サークル／スポーツ・運動／もくもく会・作業／社内行事／その他）。`active` と `sort_order` を持ち、コード変更なしで運用者が増減・並べ替えできる。自由タグと併用する。

**関連用語**: [自由タグ](#自由タグ-free-tag)

**英語表記**: Fixed Category

### 自由タグ (Free Tag)

**定義**: イベント・アイデアに自由に付与できる文字列タグ。

**説明**: 専用シートを持たず、events / ideas の `tags` 列にカンマ区切りで保持する。絞り込みに利用する。

**関連用語**: [固定カテゴリ](#固定カテゴリ-fixed-category)

**英語表記**: Free Tag

### 定員 (Capacity)

**定義**: イベントに参加（going）できる人数の上限。イベント単位で有無を選択する。

**説明**: `capacity_enabled=true` のとき `capacity` を参照。満員判定・残席（`定員 − 参加者数`）・「あと○人で満員」の表示に用いる。

**関連用語**: [参加](#参加-going) / [満員](#満員-full)

**英語表記**: Capacity

### 満員 (Full)

**定義**: 定員ありイベントで「参加（going）」の件数が定員に達し、新規の参加を受け付けない状態。

**説明**: `capacity_enabled=true` かつ going 件数 ≥ `capacity` のときに [イベントステータス](#イベントステータス-event-status) が「満員」となる（[ステータス自動算出](#ステータス自動算出-computestatus)）。満員時も「興味あり（interested）」の表明は引き続き可能。参加取り消しで空きが出れば「募集中」に戻る。

**関連用語**: [定員](#定員-capacity) / [参加](#参加-going) / [興味あり](#興味あり-interested) / [残席計算](#残席計算-remaining)

**英語表記**: Full

### 主催者 (Organizer)

**定義**: イベントまたはアイデアの作成者本人。

**説明**: `created_by` に記録されるログインユーザー。自分のイベントの編集・キャンセル（ステータスを「キャンセル」に変更）、自分のアイデアの編集・クローズが可能（物理削除ではない）。

**関連用語**: [管理者](#管理者-admin)

**英語表記**: Organizer

### 管理者 (Admin)

**定義**: すべてのイベントを編集・キャンセル（ステータス変更）でき、すべてのアイデアを編集・クローズできる運用権限を持つユーザー。

**説明**: admins シートにメールアドレスを登録し、ログインユーザーが含まれるかで判定する。

**関連用語**: [主催者](#主催者-organizer) / [認可](#認可-authorization)

**英語表記**: Admin

## 技術用語

### Google Apps Script (GAS)

**定義**: Google が提供する、Google Workspace 上で動作するサーバーサイド JavaScript 実行環境。

**公式サイト**: https://developers.google.com/apps-script

**本プロジェクトでの用途**: Web アプリ本体（doGet によるエントリ、API 公開関数、ビジネスロジック）の実行基盤。V8 ランタイムを使用。

**バージョン**: V8 ランタイム

**選定理由**: 社内 Workspace にゼロインフラで公開でき、ドメイン限定公開・ユーザー自動識別・LockService 等が標準提供される。

**関連ドキュメント**: `docs/architecture.md`（テクノロジースタック）

### Google スプレッドシート (Google Sheets)

**定義**: Google のクラウド表計算サービス。本プロジェクトのデータストア。

**本プロジェクトでの用途**: events / participations / ideas / reactions / categories / admins の6シートをテーブルとして使用。

**選定理由**: 追加コスト不要、非エンジニアも閲覧・管理でき、GAS（SpreadsheetApp）と親和性が高い。

**関連ドキュメント**: `docs/functional-design.md`（データモデル）

### HtmlService

**定義**: GAS で HTML/CSS/JS をブラウザに配信するためのサービス。

**本プロジェクトでの用途**: クライアントUI（一覧・カレンダー・詳細・ボード）の配信。`google.script.run` でサーバー関数を呼ぶ。自動エスケープは行わないため、表示時は `escapeHtml` を介す。

### google.script.run

**定義**: GAS の HtmlService が提供する、クライアント（ブラウザ）→サーバー（GAS 公開関数）の呼び出し機構。

**本プロジェクトでの用途**: クライアントから API レイヤーの公開関数を非同期呼び出しする。`google.script.run.withSuccessHandler(fn).apiCreateEvent(input)` の形で使用し、REST API の代わりとなる。

**関連用語**: [API レイヤー](#api-レイヤー-api-layer) / [HtmlService](#htmlservice)

### LockService

**定義**: GAS で排他制御（ロック）を行うサービス。

**本プロジェクトでの用途**: participations / reactions の追加・更新および ID 採番を直列化し、同時書き込みによるデータ破損・定員超過・二重登録を防ぐ。共通関数 `withLock`（API レイヤーで取得、待機 15 秒）経由で使用。

**関連ドキュメント**: `docs/development-guidelines.md`（排他制御）

### CacheService

**定義**: GAS でキー・バリュー形式の一時キャッシュを扱うサービス。

**本プロジェクトでの用途**: 低頻度更新データ（categories / admins）の読み込み高速化（任意）。TTL は categories=600 秒・admins=60 秒を目安とし、更新時にキャッシュを無効化する。

**関連ドキュメント**: `docs/architecture.md`（データ永続化戦略）

### FullCalendar

**定義**: JavaScript 製のカレンダー表示ライブラリ。

**公式サイト**: https://fullcalendar.io/

**本プロジェクトでの用途**: イベント一覧の月カレンダー表示。CDN から読み込む（バージョンは URL 固定）。第一候補であり最終選定は実装フェーズで確定。

**バージョン**: 6.x（CDN）

### clasp

**定義**: GAS プロジェクトをローカルで開発・デプロイするための公式 CLI（Command Line Apps Script Projects）。

**公式サイト**: https://github.com/google/clasp

**本プロジェクトでの用途**: ローカルでのソース管理（Git 連携）と `clasp push` / `clasp deploy`。MVP では GAS エディタ直編集も許容。

**バージョン**: 2.x

## 略語・頭字語

### GAS

**正式名称**: Google Apps Script

**意味**: Google Workspace 上で動作するサーバーサイド JavaScript 実行環境。

**本プロジェクトでの使用**: 実行基盤全般（`docs/architecture.md` 参照）。

### PRD

**正式名称**: Product Requirements Document

**意味**: プロダクト要求定義書。何を作るかを定義する。

**本プロジェクトでの使用**: `docs/product-requirements.md`。

### MVP

**正式名称**: Minimum Viable Product

**意味**: 実用最小限のプロダクト。価値検証のための初期スコープ。

**本プロジェクトでの使用**: 優先度 P0 機能群（イベント作成・一覧・詳細・参加・ボード・リアクション・権限・ステータス）。

### CRUD

**正式名称**: Create / Read / Update / Delete

**意味**: データの基本操作。

**本プロジェクトでの使用**: リポジトリレイヤー（SheetRepository）の汎用操作。

## アーキテクチャ用語

### レイヤードアーキテクチャ (Layered Architecture)

**定義**: システムを役割ごとの層に分け、上位層から下位層への一方向依存に保つ設計パターン。

**本プロジェクトでの適用**:
```
ui/ (クライアント)
  ↓ google.script.run
api/ (公開関数)
  ↓
services/ (ビジネスロジック)
  ↓
repositories/ (スプレッドシートI/O)
  ↓
スプレッドシート
```

**メリット**: 関心の分離・テスト容易性・影響範囲の限定。

**依存関係のルール**:
- ✅ api → services → repositories
- ❌ repositories → services / api、services → api / ui

**関連コンポーネント**: EventApi / EventService / EventRepository ほか

**参考資料**: `docs/architecture.md` / `docs/repository-structure.md`

### クライアントレイヤー (Client/UI Layer)

**定義**: ブラウザ上で動作する最上位レイヤー。画面描画・入力受付・結果表示を担う。

**本プロジェクトでの適用**: `src/ui/*.html`（HtmlService）。`google.script.run` で API レイヤーの公開関数を呼び出す。スプレッドシートやサービス／リポジトリへ直接アクセスしない。初期描画に必要なデータは `doGet` 時点で埋め込み、往復を最小化する。

**関連用語**: [API レイヤー](#api-レイヤー-api-layer) / [google.script.run](#googlescriptrun)

### API レイヤー (API Layer)

**定義**: `google.script.run` から呼ばれる公開関数群。認可チェック → サービス呼び出し → プレーンオブジェクト返却を担う。LockService（`withLock`）の取得・解放もこの層で行う。

**本プロジェクトでの適用**: `src/api/*Api.gs`。関数名は `api` + 動詞 + 対象（例: `apiCreateEvent`）。

**関連用語**: [クライアントレイヤー](#クライアントレイヤー-clientui-layer) / [サービスレイヤー](#サービスレイヤー-service-layer) / [認可](#認可-authorization)

### サービスレイヤー (Service Layer)

**定義**: ビジネスロジックを実装する層。

**本プロジェクトでの適用**: `src/services/*Service.gs`。ステータス自動算出・定員判定・昇格・リアクション集計・認可判定を担う。

**関連コンポーネント**: EventService / ParticipationService / IdeaService / ReactionService / AuthService

### リポジトリレイヤー (Repository Layer)

**定義**: データ永続化を担う層。

**本プロジェクトでの適用**: `src/repositories/*Repository.gs`。スプレッドシートの一括読み書き、行⇔オブジェクト変換、ID 採番を行う。ビジネスロジックは持たない。

### 認証 (Authentication)

**定義**: 「誰がアクセスしているか」を識別する仕組み。

**本プロジェクトでの適用**: GAS の `Session.getActiveUser().getEmail()` でログイン中の社員を自動識別する。独自認証・ユーザー登録は不要。識別したメールアドレスを `created_by` / `user_email` に用い、クライアント入力は信用しない。

**関連用語**: [認可](#認可-authorization) / [管理者](#管理者-admin)

### 認可 (Authorization)

**定義**: 「その操作を実行する権限があるか」を判定する仕組み。

**本プロジェクトでの適用**: AuthService の `canEditEvent` / `canEditIdea` / `isAdmin`。更新系 API は必ずサーバー側で再検証し、クライアントの表示制御だけに依存しない。

**関連用語**: [認証](#認証-authentication) / [主催者](#主催者-organizer) / [管理者](#管理者-admin)

## ステータス・状態

### イベントステータス (Event Status)

**定義**: イベントの状態を示す値。原則自動算出（キャンセルのみ手動）。

**取りうる値**:

| ステータス | 意味 | 遷移条件 | 次の状態 |
|----------|------|---------|---------|
| 募集中 | 参加・興味ありを受付中 | 作成時の初期状態 | 満員 / 終了 / キャンセル |
| 満員 | 参加が定員に到達 | `capacity_enabled` かつ going 数 ≥ capacity | 募集中（取消で空き）/ 終了 / キャンセル |
| 終了 | 開催日時を経過 | 現在時刻 > (end_at ?? start_at) | （終端） |
| キャンセル | 主催者・管理者が中止 | 手動操作 | （終端・最優先で維持） |

**状態遷移図**:
```mermaid
stateDiagram-v2
    [*] --> 募集中: 作成（即公開）
    募集中 --> 満員: going >= 定員
    満員 --> 募集中: 参加取消で空き
    募集中 --> 終了: 日時経過
    満員 --> 終了: 日時経過
    募集中 --> キャンセル: 手動中止
    満員 --> キャンセル: 手動中止
    終了 --> [*]
    キャンセル --> [*]
```

**実装箇所**: `src/shared/statusLogic.gs`（`computeStatus`）

**ビジネスルール**: `キャンセル` は手動フラグであり、算出時に最優先で維持する。

### アイデアステータス (Idea Status)

**定義**: やりたいことボードのアイデアの状態。

**取りうる値**:

| ステータス | 意味 | 遷移条件 |
|----------|------|---------|
| 募集中 | 賛同を募集中 | 投稿時の初期状態 |
| イベント化済み | 昇格してイベント化された | 主催者が昇格操作 |
| クローズ | 取り下げ・終了 | 作成者・管理者の操作 |

### 参加ステータス (Participation Status)

**定義**: ユーザーのイベントに対する表明状態。

**取りうる値**: `going`（参加・定員カウント対象）/ `interested`（興味あり・カウント外）。未表明は participations に行が存在しない状態。`apiSetParticipation` の `status` パラメータでは取り消しを `none` として渡し、対応する行を削除する。`(event_id, user_email)` で一意。

## データモデル用語

### events シート

**定義**: イベント本体を格納するシート。

**主要フィールド**: `event_id`(PK) / `title` / `category` / `tags` / `start_at` / `end_at` / `location_type` / `location` / `capacity_enabled` / `capacity` / `deadline` / `description` / `status` / `created_by` / `source_idea_id`

**関連エンティティ**: participations / reactions / ideas（昇格元）/ categories

**制約**: `event_id` 一意。title / start_at / location は必須。

### participations シート

**定義**: 参加・興味ありを格納するシート。

**主要フィールド**: `participation_id`(PK) / `event_id`(FK) / `user_email` / `user_name` / `status`(going/interested)

**制約**: `(event_id, user_email)` で一意。追加・更新は LockService で排他。

### ideas シート

**定義**: やりたいことボードのアイデアを格納するシート。

**主要フィールド**: `idea_id`(PK) / `title` / `description` / `category` / `tags` / `created_by` / `created_at` / `updated_at` / `status`(募集中/イベント化済み/クローズ) / `linked_event_id`(FK・昇格先)

**制約**: `idea_id` 一意。昇格・クローズ時に `status` と `updated_at` を更新。

### categories シート

**定義**: 固定カテゴリのマスタを管理するシート。

**主要フィールド**: `category_id`(PK) / `name` / `sort_order` / `active`

**制約**: `active=false` で論理的に無効化。運用者がスプレッドシート上で直接メンテ可能。

### reactions シート

**定義**: アイデア・イベント共通のリアクションを格納するシート。

**主要フィールド**: `reaction_id`(PK) / `target_type`(idea/event) / `target_id` / `user_email` / `user_name` / `reaction_type`

**制約**: `(target_type, target_id, user_email, reaction_type)` で一意。

### admins シート

**定義**: 管理者ロールを管理するシート。

**主要フィールド**: `email`(PK) / `name` / `added_at`

**制約**: ログインユーザーの email が含まれるかで管理者判定。

## エラー・例外

### バリデーションエラー (Validation Error)

**クラス名**: `ValidationError`（継承元: `Error`）

**発生条件**: 必須項目未入力（title/start_at/location）、文字数超過、日時不正、定員不整合など。

**対処方法**: ユーザー — メッセージに従い入力修正。開発者 — `src/shared/validators.gs` の検証ロジックを確認。

**ログレベル**: WARN（ユーザー起因）

**使用例**:
```javascript
if (!input.title) throw new ValidationError('タイトルは必須です', 'title');
```

### 満員エラー (Capacity Error)

**発生条件**: 定員ありイベントで going 件数が定員に達した状態で「参加」を試みたとき。

**対処方法**: ユーザー — 「興味あり」での表明は可能。開発者 — 件数の再集計がロック内で行われているか確認。

**ログレベル**: INFO/WARN

### 締切エラー (Deadline Error)

**発生条件**: 申込締切（`deadline`）を過ぎたイベントに対し、新規の参加・興味あり表明を試みたとき。

**対処方法**: ユーザー — 締切後は新規表明不可（取り消しは可能）。開発者 — 締切チェックが新規表明・going への変更時に行われ、取り消し（none）は除外されているか確認。

**ログレベル**: INFO/WARN

### 認可エラー (Authorization Error)

**発生条件**: 主催者・管理者でないユーザーが編集・キャンセルを試みたとき。

**対処方法**: ユーザー — 権限のある操作のみ実行。開発者 — `canEditEvent` / `canEditIdea` が更新系で必ず通っているか確認。

### ロック取得失敗 (Lock Timeout)

**発生条件**: LockService の待機時間（15秒）内にロックを取得できなかったとき。

**対処方法**: ユーザー — 時間をおいて再試行。開発者 — ロック保持時間が長すぎないか、I/O が一括化されているか確認。

## 計算・アルゴリズム

### ステータス自動算出 (computeStatus)

**定義**: イベントの `status` を表示時・更新時に自動決定するロジック（キャンセルを除く）。

**計算ロジック（優先順）**:
```
1. status === 'キャンセル' なら → 'キャンセル'
2. now > (end_at ?? start_at) なら → '終了'
3. capacity_enabled かつ goingCount >= capacity なら → '満員'
4. それ以外 → '募集中'
```

**実装箇所**: `src/shared/statusLogic.gs`

**例**:
```
入力: capacity_enabled=true, capacity=10, goingCount=10, start_at=未来
出力: '満員'
```

### 残席計算 (Remaining)

**定義**: 定員ありイベントの残り受付可能人数。

**計算式**:
```
remaining = capacity_enabled ? max(capacity - goingCount, 0) : null
```

**用途**: 「あと○人で満員」「残席」の表示。

### リアクション集計 (summarizeReactions)

**定義**: 対象（event/idea）ごとに reaction_type 別の人数と顔ぶれ（実名）を集計する。

**実装箇所**: `src/shared/statusLogic.gs`（純粋ドメインロジックを集約するファイル。ステータス算出・残席計算と同居）

**例**:
```
入力: [{type:'行きたい',name:'佐藤'},{type:'行きたい',name:'山田'}]
出力: [{ reaction_type:'行きたい', count:2, users:['佐藤','山田'] }]
```

## 索引

### あ行
- [アイデア](#アイデア-idea) - ドメイン用語
- [イベント](#イベント-event) - ドメイン用語
- [イベントステータス](#イベントステータス-event-status) - ステータス

### か行
- [カテゴリ（categories シート）](#categories-シート) - データモデル
- [管理者](#管理者-admin) - ドメイン用語
- [興味あり](#興味あり-interested) - ドメイン用語
- [クライアントレイヤー](#クライアントレイヤー-clientui-layer) - アーキテクチャ
- [固定カテゴリ](#固定カテゴリ-fixed-category) - ドメイン用語

### さ行
- [サービスレイヤー](#サービスレイヤー-service-layer) - アーキテクチャ
- [残席計算](#残席計算-remaining) - アルゴリズム
- [参加](#参加-going) - ドメイン用語
- [参加ステータス](#参加ステータス-participation-status) - ステータス
- [自由タグ](#自由タグ-free-tag) - ドメイン用語
- [主催者](#主催者-organizer) - ドメイン用語
- [昇格](#昇格-promotion) - ドメイン用語
- [ステータス自動算出](#ステータス自動算出-computestatus) - アルゴリズム
- [締切エラー](#締切エラー-deadline-error) - エラー

### た行
- [定員](#定員-capacity) - ドメイン用語

### な行
- [認証](#認証-authentication) - アーキテクチャ
- [認可](#認可-authorization) - アーキテクチャ

### は行
- [バリデーションエラー](#バリデーションエラー-validation-error) - エラー

### ま行
- [満員](#満員-full) - ドメイン用語
- [満員エラー](#満員エラー-capacity-error) - エラー

### や行
- [やりたいことボード](#やりたいことボード-idea-board) - ドメイン用語

### ら行
- [リアクション](#リアクション-reaction) - ドメイン用語
- [リアクション集計](#リアクション集計-summarizereactions) - アルゴリズム
- [リポジトリレイヤー](#リポジトリレイヤー-repository-layer) - アーキテクチャ
- [レイヤードアーキテクチャ](#レイヤードアーキテクチャ-layered-architecture) - アーキテクチャ
- [ロック取得失敗](#ロック取得失敗-lock-timeout) - エラー

### データモデル（シート）
- [events シート](#events-シート) - データモデル
- [participations シート](#participations-シート) - データモデル
- [ideas シート](#ideas-シート) - データモデル
- [reactions シート](#reactions-シート) - データモデル
- [categories シート](#categories-シート) - データモデル
- [admins シート](#admins-シート) - データモデル

### A-Z
- [API レイヤー](#api-レイヤー-api-layer) - アーキテクチャ
- [CacheService](#cacheservice) - 技術用語
- [clasp](#clasp) - 技術用語
- [CRUD](#crud) - 略語
- [FullCalendar](#fullcalendar) - 技術用語
- [GAS / Google Apps Script](#google-apps-script-gas) - 技術用語
- [google.script.run](#googlescriptrun) - 技術用語
- [Google スプレッドシート](#google-スプレッドシート-google-sheets) - 技術用語
- [HtmlService](#htmlservice) - 技術用語
- [LockService](#lockservice) - 技術用語
- [MVP](#mvp) - 略語
- [PRD](#prd) - 略語

## 変更履歴

| 日付 | 変更内容 |
|------|---------|
| 2026-06-23 | 初版作成（初回セットアップ） |
| 2026-06-24 | ドキュメントレビュー反映: 満員/締切エラー/認証/google.script.run/CacheService/クライアントレイヤー 追加、ideas/categories シート追加、索引を全セクション網羅に更新、壊れたアンカー修正、「キャンセル＝ステータス変更」に統一 |
