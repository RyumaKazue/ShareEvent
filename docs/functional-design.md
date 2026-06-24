# 機能設計書 (Functional Design Document)

- 最終更新: 2026-06-23
- 対象: ShareEvent（社内イベント共有プラットフォーム）MVP
- 関連: `docs/product-requirements.md`

## システム構成図

Google Apps Script（GAS）の Web アプリとして提供し、データストアに Google スプレッドシートを用いる。クライアント（ブラウザ）は `google.script.run` を介してサーバー側 GAS 関数を呼び出す。

```mermaid
graph TB
    User[社員ブラウザ]
    subgraph Client[クライアント / HTMLService]
        HTML[index.html / UI]
        JS[クライアントJS / fetch via google.script.run]
        Cal[FullCalendar 等]
    end
    subgraph GAS[GAS サーバー / Apps Script]
        WebApp[doGet ルーター]
        API[API レイヤー / 公開関数群]
        Service[サービスレイヤー / ビジネスロジック]
        Repo[リポジトリレイヤー / Sheet アクセス]
        Auth[認証・認可 / Session + admins]
        Lock[LockService 排他制御]
    end
    Sheet[(Google スプレッドシート)]

    User --> HTML
    HTML --> JS
    JS --> Cal
    JS -->|google.script.run| API
    WebApp --> HTML
    API --> Auth
    API --> Lock
    API --> Service
    Service --> Repo
    Repo --> Sheet
```

> 排他制御の方針: LockService は **API レイヤー**で `withLock` により取得・解放する（`docs/architecture.md` に準拠）。サービスレイヤーはロックに包まれた状態で純粋なロジックを実行し、自らロックを取得しない。

## 技術スタック

| 分類 | 技術 | 選定理由 |
|------|------|----------|
| 実行基盤 | Google Apps Script (V8) | 社内 Google Workspace 環境にゼロインフラで提供でき、ドメイン限定公開・自動認証が標準で使える |
| Web 配信 | GAS HtmlService（Web アプリ） | サーバーレスで HTML/JS を配信、`doGet` でエントリポイントを構成できる |
| データストア | Google スプレッドシート | 追加コストなしで運用でき、非エンジニアでも閲覧・管理できる |
| 認証 | Session（`Session.getActiveUser().getEmail()`） | ログイン中の社員を自動識別、独自認証不要 |
| 排他制御 | LockService | スプレッドシートへの同時書き込み（参加・リアクション）を直列化 |
| クライアントUI | HTML / CSS / Vanilla JS（+ FullCalendar 等） | 軽量。カレンダー表示にライブラリを利用 |
| サーバー連携 | `google.script.run` | クライアント⇔サーバー GAS 関数の非同期呼び出し |

## データモデル定義

スプレッドシートの各シートを 1 エンティティとして扱う。型は論理的な定義（GAS 上は文字列／数値／真偽値・日時で保持）。

### エンティティ: Event（events シート）

```typescript
interface Event {
  event_id: string;          // 一意ID（採番）
  title: string;             // 必須・イベント名
  category: string;          // 固定カテゴリ名（categories.name）
  tags: string;              // 自由タグ・カンマ区切り
  start_at: Date;            // 必須・開催日時
  end_at?: Date;             // 任意・終了時刻
  location_type: 'online' | 'offline'; // 必須・開催形態
  location: string;          // 会場名 or URL
  capacity_enabled: boolean; // 定員の有無
  capacity?: number;         // 定員数（capacity_enabled=true のとき有効）
  deadline?: Date;           // 任意・申込締切
  description: string;       // 説明
  image_url?: string;        // 任意（v2 想定）
  status: '募集中' | '満員' | '終了' | 'キャンセル'; // 主に自動算出
  created_by: string;        // 作成者メールアドレス（自動記録）
  created_at: Date;          // 作成日時（自動記録）
  updated_at: Date;          // 更新日時（自動記録）
  source_idea_id?: string;   // 元アイデアID（昇格時に紐づけ）
}
```

**制約**:
- `event_id` は一意。`title` / `start_at` / `location` は必須。
- `capacity_enabled=true` の場合のみ `capacity` を参照する。
- `status` は原則自動算出（後述）。`キャンセル` のみ手動。

### エンティティ: Participation（participations シート）

```typescript
interface Participation {
  participation_id: string;  // 一意ID（採番）
  event_id: string;          // 対象イベント（events.event_id）
  user_email: string;        // 参加者メールアドレス
  user_name: string;         // 参加者表示名
  status: 'going' | 'interested'; // 参加 / 興味あり
  created_at: Date;
  updated_at: Date;
}
```

**制約**:
- `(event_id, user_email)` で一意。状態変更は同一行を更新する。
- 定員カウントは `status='going'` の件数。
- 追加・更新は LockService で排他。

### エンティティ: Idea（ideas シート）

```typescript
interface Idea {
  idea_id: string;           // 一意ID（採番）
  title: string;             // 必須
  description: string;
  category?: string;         // 任意
  tags?: string;             // 任意・カンマ区切り
  created_by: string;        // 投稿者メールアドレス
  created_at: Date;
  updated_at: Date;          // 更新日時（昇格・クローズ時に更新）
  status: '募集中' | 'イベント化済み' | 'クローズ';
  linked_event_id?: string;  // 昇格先イベントID
}
```

**制約**: `idea_id` は一意。イベント昇格時に `status='イベント化済み'` と `linked_event_id` を設定。クローズ時に `status='クローズ'` を設定し、いずれも `updated_at` を更新する。

### エンティティ: Reaction（reactions シート）

```typescript
interface Reaction {
  reaction_id: string;       // 一意ID（採番）
  target_type: 'idea' | 'event'; // 対象種別
  target_id: string;         // 対象ID（idea_id または event_id）
  user_email: string;
  user_name: string;
  reaction_type: string;     // リアクション種別（MVP は単一種別を想定、複数対応可）
  created_at: Date;
}
```

**制約**:
- `(target_type, target_id, user_email, reaction_type)` で一意。
- 追加・削除は LockService で排他。集計して人数と顔ぶれを表示。

### エンティティ: Category（categories シート）

```typescript
interface Category {
  category_id: string;
  name: string;       // 表示名
  sort_order: number; // 並び順
  active: boolean;     // 有効フラグ
}
```

### エンティティ: Admin（admins シート）

```typescript
interface Admin {
  email: string;   // 管理者メールアドレス
  name: string;
  added_at: Date;
}
```

### ER図

```mermaid
erDiagram
    EVENT ||--o{ PARTICIPATION : has
    EVENT ||--o{ REACTION : "target(event)"
    IDEA  ||--o{ REACTION : "target(idea)"
    IDEA  ||--o| EVENT : "promoted to"
    CATEGORY ||--o{ EVENT : categorizes

    EVENT {
        string event_id PK
        string title
        string category
        string tags
        datetime start_at
        datetime end_at
        string location_type
        boolean capacity_enabled
        int capacity
        string status
        string created_by
        string source_idea_id FK
    }
    PARTICIPATION {
        string participation_id PK
        string event_id FK
        string user_email
        string status
    }
    IDEA {
        string idea_id PK
        string title
        string status
        string linked_event_id FK
        string created_by
    }
    REACTION {
        string reaction_id PK
        string target_type
        string target_id
        string user_email
        string reaction_type
    }
    CATEGORY {
        string category_id PK
        string name
        int sort_order
        boolean active
    }
    ADMIN {
        string email PK
        string name
    }
```

## コンポーネント設計

GAS 上は `.gs` ファイル（サーバー）と HtmlService（クライアント）で構成。レイヤーを論理的に分離する。

### Web エントリポイント（doGet ルーター）

**責務**:
- Web アプリへのアクセスを受け、HTML テンプレートを返す
- 初期表示に必要なログインユーザー情報（メール・管理者判定）を埋め込む

**インターフェース**:
```javascript
function doGet(e) {
  // HtmlService.createTemplateFromFile('index') を返す
  // 必要に応じて e.parameter でビュー（list / calendar / detail / board）を分岐
}
function include(filename) { /* HTML 部分テンプレートの取り込み */ }
```

### API レイヤー（クライアント公開関数群）

**責務**: `google.script.run` から呼ばれる公開関数。認可チェック → サービス呼び出し → 結果（プレーンオブジェクト）を返す。

**インターフェース**:
```javascript
// 取得系
function apiListEvents(filter)        // {category?, tags?, view?} → Event[]（集計付き）
function apiGetEvent(eventId)         // → {event, participants, reactions, myStatus}
function apiListIdeas(filter)         // → Idea[]（リアクション集計付き）
function apiGetCurrentUser()          // → {email, name, isAdmin}

// 更新系（要認可。参加・リアクションは API レイヤーの withLock 内で実行）
function apiCreateEvent(input)        // → Event
function apiDuplicateEvent(sourceEventId) // 複製元を初期値に新規作成 → Event(draft)
function apiUpdateEvent(eventId, input)
function apiCancelEvent(eventId)              // status を「キャンセル」に変更（冪等）
function apiSetParticipation(eventId, status) // status: going|interested|none(取消)
function apiCreateIdea(input)
function apiCloseIdea(ideaId)                 // status を「クローズ」に変更（作成者本人 or 管理者）
function apiPromoteIdea(ideaId, eventInput)   // アイデア→イベント昇格
function apiToggleReaction(targetType, targetId, reactionType)
```

### 認証・認可（AuthService）

**責務**: ログインユーザー識別と権限判定。

```javascript
const AuthService = {
  getCurrentUser(),              // {email, name}（Session から）
  isAdmin(email),                // admins シート照合
  canEditEvent(email, event),    // 作成者本人 or 管理者
  canEditIdea(email, idea),      // 作成者本人 or 管理者
};
```

> 各サービスは状態を持たないため、シングルトン的な名前空間オブジェクト（または `const xxxService = new XxxService_()` のインスタンス）として公開し、`AuthService.getCurrentUser()` のように呼び出す。本書とコード（`docs/development-guidelines.md`）で呼び出し形を統一する。

**依存**: Session、AdminRepository。

### サービスレイヤー

**責務**: ビジネスロジック（定員判定、昇格、集計、認可呼び出し）。ステータス算出・リアクション集計などの純粋ロジックは `src/shared/statusLogic.gs` に定義し、サービスはそれを呼び出す。LockService は取得せず、API レイヤーの `withLock` に包まれた状態で実行される。

```javascript
const EventService = {
  createEvent(input, user),
  duplicateEvent(sourceEventId, user),   // 複製元を初期値に新規作成（テンプレ/複製）
  updateEvent(eventId, input, user),
  cancelEvent(eventId, user),            // status を「キャンセル」に変更（物理削除しない）
  listEvents(filter),            // 各イベントに参加数・残席・ステータスを付与（computeStatus を呼ぶ）
  getEventDetail(eventId, user), // 参加者一覧・リアクション・自分の状態
  // 注: ステータス算出本体は shared/statusLogic.gs の computeStatus(event, goingCount, now)
};
const ParticipationService = {
  setParticipation(eventId, user, status), // 定員・締切判定を含む。呼び出しは withLock 内（API 層）
};
const IdeaService = {
  createIdea(input, user),
  closeIdea(ideaId, user),                 // status を「クローズ」に変更
  promoteIdea(ideaId, eventInput, user),   // イベント作成＋紐付け
};
const ReactionService = {
  toggleReaction(targetType, targetId, reactionType, user), // 呼び出しは withLock 内（API 層）
  summarize(targetType, targetId),          // 種別ごとの人数・顔ぶれ（shared の summarizeReactions を利用）
};
```

**依存**: 各 Repository、AuthService、shared/statusLogic.gs。（LockService は API レイヤーが管理する）

### リポジトリレイヤー

**責務**: スプレッドシートの読み書き。行⇔オブジェクト変換、ID 採番。汎用 CRUD は `SheetRepository` が担い、エンティティ固有の検索（例: `findByEventId`）は各 `*Repository.gs`（EventRepository / ParticipationRepository ほか）に実装する。

```javascript
const SheetRepository = {
  findAll(sheetName),                 // 全行を取得しオブジェクト化
  findById(sheetName, idCol, id),
  append(sheetName, record),          // 末尾追加（ID は LockService 下の連番で採番）
  updateRow(sheetName, rowIndex, record),
  deleteRow(sheetName, rowIndex),     // 物理削除（キャンセル・クローズは status 更新を基本とし、物理削除は使わない）
};
```

**依存**: SpreadsheetApp、shared/constants（シート名・列名）。

## ユースケース図

### イベント作成

```mermaid
sequenceDiagram
    participant U as 社員
    participant C as クライアントUI
    participant API as apiCreateEvent
    participant Auth as AuthService
    participant Svc as EventService
    participant Repo as SheetRepository
    participant S as スプレッドシート

    U->>C: フォーム入力 → 作成
    C->>API: google.script.run.apiCreateEvent(input)
    API->>Auth: getCurrentUser()
    Auth-->>API: {email, name}
    API->>Svc: createEvent(input, user)
    Svc->>Svc: バリデーション・ID採番・created_by/at 付与・status=募集中
    Svc->>Repo: append('events', record)
    Repo->>S: 行追加
    S-->>Repo: OK
    Repo-->>Svc: Event
    Svc-->>API: Event
    API-->>C: Event
    C-->>U: 詳細ページへ遷移（即公開）
```

### 参加表明（LockService による排他・定員判定）

```mermaid
sequenceDiagram
    participant U as 社員
    participant C as クライアントUI
    participant API as apiSetParticipation
    participant Lock as LockService
    participant Svc as ParticipationService
    participant Repo as SheetRepository

    U->>C: 「参加」ボタン
    C->>API: apiSetParticipation(eventId, 'going')
    API->>Lock: waitLock(15000)
    Lock-->>API: 取得
    API->>Svc: setParticipation(eventId, user, 'going')
    Svc->>Repo: 既存 (event_id,user_email) を検索
    alt 新規 going かつ 申込締切を過ぎている
        Svc-->>API: エラー（締切超過）
    else 新規 going かつ 定員あり満員
        Svc-->>API: エラー（満員）
    else 受付可
        Svc->>Repo: 無ければ append / 有れば updateRow
        Svc->>Svc: going件数を再集計し status 更新（computeStatus）
    end
    API->>Lock: releaseLock()
    API-->>C: 更新後の参加状況
    C-->>U: 自分の状態・残席を再描画
```

> 注: 締切・満員のチェックは「新規の表明・going への変更」に対して行う。取り消し（none）は締切後・満員でも常に受け付ける。LockService（`waitLock(15000)`＝15秒）の取得・解放は API レイヤーが行い、`try/finally`（`withLock`）で確実に解放する。

### やりたいことボードからの昇格

```mermaid
sequenceDiagram
    participant U as 主催者
    participant C as クライアントUI
    participant API as apiPromoteIdea
    participant Svc as IdeaService
    participant ESvc as EventService
    participant Repo as SheetRepository

    U->>C: アイデアから「イベントを立ち上げる」
    C->>API: apiPromoteIdea(ideaId, eventInput)
    API->>Svc: promoteIdea(ideaId, eventInput, user)
    Svc->>ESvc: createEvent(eventInput + source_idea_id, user)
    ESvc->>Repo: append('events', record)
    Svc->>Repo: ideas を status=イベント化済み, linked_event_id=新ID に更新
    Svc-->>API: {event, idea}
    API-->>C: 新イベント
    C-->>U: 新イベント詳細へ遷移
```

## 画面遷移図

```mermaid
stateDiagram-v2
    [*] --> 一覧
    一覧 --> 一覧: リスト/カレンダー切替・絞り込み
    一覧 --> 作成: 新規作成 / テンプレ・複製
    一覧 --> 詳細: イベント選択
    作成 --> 詳細: 作成完了(即公開)
    詳細 --> 詳細: 参加/興味あり/リアクション
    詳細 --> 編集: 主催者・管理者のみ
    編集 --> 詳細: 保存 / キャンセル(中止)
    一覧 --> ボード: やりたいことボードへ
    ボード --> ボード: 投稿・リアクション
    ボード --> 作成: アイデアを昇格
    詳細 --> [*]
```

## API設計（google.script.run 公開関数）

GAS では REST ではなく公開関数を `google.script.run.withSuccessHandler(...).fn(args)` で呼ぶ。代表例を示す。

### apiCreateEvent(input)

**入力**:
```json
{
  "title": "GAS 勉強会",
  "category": "勉強会・LT",
  "tags": "GAS,初心者歓迎",
  "start_at": "2026-07-01T18:00:00+09:00",
  "end_at": "2026-07-01T19:30:00+09:00",
  "location_type": "offline",
  "location": "本社 5F セミナールーム",
  "capacity_enabled": true,
  "capacity": 20,
  "deadline": "2026-06-30T18:00:00+09:00",
  "description": "GAS で社内ツールを作る話",
  "source_idea_id": null
}
```

**成功レスポンス**:
```json
{ "event_id": "evt_000123", "status": "募集中", "created_by": "user@example.com", "created_at": "2026-06-23T10:00:00+09:00" }
```

**エラー**:
- バリデーションエラー: 必須項目（title/start_at/location）未入力
- 認証エラー: ログインユーザーを識別できない

### apiSetParticipation(eventId, status)

**入力**: `eventId: string`, `status: 'going' | 'interested' | 'none'`

**成功レスポンス**:
```json
{ "myStatus": "going", "goingCount": 12, "remaining": 8, "eventStatus": "募集中" }
```

**エラー**:
- 満員エラー: `going` 希望だが `capacity` に達している
- 締切エラー: `deadline` を過ぎている
- 対象なし: `eventId` が存在しない

### apiToggleReaction(targetType, targetId, reactionType)

**入力**: `targetType: 'event'|'idea'`, `targetId: string`, `reactionType: string`

**動作**: 同一 `(target_type, target_id, user_email, reaction_type)` が存在すれば削除、なければ追加するトグル。

**成功レスポンス**:
```json
{ "reactions": [{ "reaction_type": "行きたい", "count": 7, "users": ["佐藤健太", "山田真理"] }], "myReacted": true }
```

### apiDuplicateEvent(sourceEventId)

**入力**: `sourceEventId: string`（複製元イベントID）

**動作**: 複製元イベントの内容を初期値とした新規イベントを作成する（テンプレート機能は複製に統一）。日時系（`start_at` / `end_at` / `deadline`）は複製せず未設定（null）にし、`status` は「募集中」、`created_by` / `created_at` は実行ユーザー・現在時刻で再採番する。`source_idea_id` は引き継がない。

**成功レスポンス**: 新規作成された Event（`apiCreateEvent` と同形式）。

**エラー**: 対象なし（sourceEventId が存在しない）／認証エラー。

### apiUpdateEvent(eventId, input)

**入力**: `eventId: string`、`input`（更新するフィールド。`event_id` / `created_by` / `created_at` は変更不可）

**認可**: 主催者本人または管理者（`canEditEvent`）。満たさない場合は認可エラー。

**動作**: 指定フィールドを更新し `updated_at` を現在時刻に。定員を参加者数より小さくするなど整合性を欠く更新はバリデーションエラー。

**成功レスポンス**: 更新後の Event。

### apiCancelEvent(eventId)

**入力**: `eventId: string`

**認可**: 主催者本人または管理者。

**動作**: `status` を「キャンセル」に変更（物理削除しない）。既にキャンセル済みでも成功を返す（冪等）。

**成功レスポンス**: `{ "event_id": "...", "status": "キャンセル" }`

### apiCloseIdea(ideaId)

**入力**: `ideaId: string`

**認可**: 作成者本人または管理者（`canEditIdea`）。

**動作**: アイデアの `status` を「クローズ」に変更し `updated_at` を更新。

**成功レスポンス**: `{ "idea_id": "...", "status": "クローズ" }`

### apiListEvents(filter)

**入力（filter スキーマ）**:
```json
{
  "category": "勉強会・LT",          // 任意。固定カテゴリ名で絞り込み
  "tags": ["GAS", "初心者歓迎"],     // 任意。いずれかを含むイベント
  "view": "list",                     // "list" | "calendar"
  "includeClosed": false              // 任意。終了・キャンセル済みを含めるか（既定 false）
}
```

**成功レスポンス**: 各イベントに参加数・残席・算出済みステータスを付与した `Event[]`（リスト表示は開催日時の昇順）。

## アルゴリズム設計

### イベントステータス自動算出

**目的**: events の `status` を表示時・更新時に自動決定する（`キャンセル` を除く）。

**計算ロジック**:

#### 入力
- `event`（start_at, end_at, capacity_enabled, capacity, status）
- `goingCount`（`status='going'` の participations 件数）

#### ルール（優先順）
```
1. event.status が 'キャンセル' なら → 'キャンセル'（手動フラグを最優先で維持）
2. 現在時刻 > (end_at ?? start_at) なら → '終了'
3. capacity_enabled かつ goingCount >= capacity なら → '満員'
4. それ以外 → '募集中'
```

**実装例**:
```javascript
function computeStatus(event, goingCount, now) {
  now = now || new Date();
  if (event.status === 'キャンセル') return 'キャンセル';

  const endTime = event.end_at || event.start_at;
  if (now > new Date(endTime)) return '終了';

  if (event.capacity_enabled && event.capacity != null && goingCount >= event.capacity) {
    return '満員';
  }
  return '募集中';
}
```

**残席表示**: `remaining = capacity_enabled ? Math.max(capacity - goingCount, 0) : null`。「あと○人で満員」は `remaining` を用いて表示する。

### リアクション集計

**目的**: 対象（event/idea）ごとに reaction_type 別の人数と顔ぶれ（実名）を返す。

```javascript
function summarizeReactions(reactions) {
  const byType = {};
  reactions.forEach(r => {
    (byType[r.reaction_type] = byType[r.reaction_type] || []).push(r.user_name);
  });
  return Object.keys(byType).map(type => ({
    reaction_type: type,
    count: byType[type].length,
    users: byType[type]
  }));
}
```

## バリデーション仕様

イベント・アイデア作成／更新時にサーバー側（`src/shared/validators.gs`）で検証する。値はクライアント入力ではなく Session 由来のユーザー情報を優先する。

### イベント（events）

| 項目 | ルール |
|------|--------|
| `title` | 必須。1〜100 文字 |
| `start_at` | 必須。日時として妥当であること |
| `end_at` | 任意。指定時は `start_at` 以降 |
| `location_type` | 必須。`online` / `offline` のいずれか |
| `location` | 必須。1〜200 文字（online の場合は URL を推奨） |
| `category` | 任意。categories シートの有効なカテゴリ名 |
| `tags` | 任意。カンマ区切り、合計 200 文字以内、各タグ 30 文字以内 |
| `capacity_enabled` | 真偽値 |
| `capacity` | `capacity_enabled=true` の場合のみ必須。1 以上の整数。更新時は現在の going 件数以上であること |
| `deadline` | 任意。指定時は `start_at` 以前 |
| `description` | 任意。最大 2000 文字 |

### アイデア（ideas）

| 項目 | ルール |
|------|--------|
| `title` | 必須。1〜100 文字 |
| `description` | 任意。最大 2000 文字 |
| `category` / `tags` | 任意。イベントと同基準 |

> 入力文字列は表示時に HTML エスケープする（`src/shared/format.gs` の `escapeHtml`）。

## UI設計

### 一覧（リスト表示）項目

| 項目 | 説明 | フォーマット |
|------|------|-------------|
| タイトル | イベント名 | テキスト（クリックで詳細） |
| カテゴリ/タグ | 固定カテゴリ＋自由タグ | バッジ表示 |
| 開催日時 | start_at（〜end_at） | `M/D(曜) HH:mm` |
| 場所 | online/offline + location | アイコン＋テキスト |
| 参加状況 | going 数 / 定員 | `12 / 20`（定員なしは `12` のみ） |
| ステータス | 募集中/満員/終了/キャンセル | カラーバッジ |

### カレンダー表示
- 月カレンダー（FullCalendar 等）に start_at で配置。クリックで詳細へ。
- カテゴリ別に色分け（実装フェーズで配色決定）。

### カラーコーディング（ステータス）
- 募集中: 緑
- 満員: 黄
- 終了: グレー
- キャンセル: 赤（取り消し線）

### 操作の表示制御
- 「参加／興味あり」: 全社員に表示。自分の現在状態をハイライト。
- 「編集／キャンセル」: 主催者・管理者にのみ表示（表示制御に加えサーバー側で再検証）。

## ファイル構造（スプレッドシート）

データ保存はスプレッドシートの 6 シート。

```
ShareEvent スプレッドシート/
├── events          # イベント本体
├── participations  # 参加・興味あり
├── ideas           # やりたいことボード
├── reactions       # リアクション（idea/event 共通）
├── categories      # 固定カテゴリマスタ
└── admins          # 管理者ロール
```

各シートの 1 行目はヘッダ（列名）。列名はデータモデルのフィールド名に一致させる。

## パフォーマンス最適化
- 一覧取得は `getDataRange().getValues()` で一括読み込みし、行ループでのセル単位アクセスを避ける。
- 参加数・リアクション数の集計はサーバー側でまとめて行い、クライアントへ集計済みデータを返す。
- 必要に応じて CacheService でカテゴリ・管理者リストを短時間キャッシュ（更新頻度が低いため）。

## セキュリティ考慮事項
- ドメイン限定公開: Web アプリの公開設定を「ドメイン内のユーザー」に限定。
- 認可の二重化: クライアントのボタン表示制御に依存せず、更新系 API でサーバー側に `canEditEvent` / `canEditIdea` を必ず通す。
- ユーザー識別: `created_by` / `user_email` はクライアント入力ではなく `Session` から取得した値を使用（なりすまし防止）。
- 入力検証: 文字数・必須・日時妥当性をサーバー側で検証。

## エラーハンドリング

| エラー種別 | 処理 | ユーザーへの表示 |
|-----------|------|-----------------|
| 入力検証エラー | 処理中断 | 「タイトル・開催日時・場所は必須です」 |
| 認証エラー | 処理中断 | 「ログイン情報を取得できませんでした。再読み込みしてください」 |
| 認可エラー | 処理中断 | 「この操作を行う権限がありません」 |
| 満員エラー | 参加を受け付けない | 「定員に達したため参加できません（興味ありは可能です）」 |
| 締切超過 | 参加を受け付けない | 「申込締切を過ぎています」 |
| ロック取得失敗 | 一定時間（15秒）待機後に失敗 | 「処理が混み合っています。少し待って再試行してください」 |
| 対象が存在しない | 処理中断 | 「対象のイベント／アイデアが見つかりません」 |

## テスト戦略

### ユニットテスト
- `computeStatus`（終了・満員・募集中・キャンセル維持の各分岐、境界値 goingCount == capacity）
- `summarizeReactions`（種別別集計・空配列）
- バリデーション関数（必須・日時・定員整合）
- 認可判定（`isAdmin` / `canEditEvent`）

### 統合テスト
- 参加表明の同時実行（LockService 下で定員超過が発生しないこと）
- アイデア昇格（events 追加と ideas 更新が整合）
- `(event_id, user_email)` / リアクション一意制約の維持

### E2Eテスト（手動シナリオ）
- 作成 → 一覧（リスト/カレンダー）反映 → 詳細 → 参加 → 満員 → 終了の遷移
- 主催者・管理者・一般社員それぞれの編集ボタン表示と操作可否
- ボード投稿 → リアクション → 昇格 → 元アイデアとの紐付け表示
