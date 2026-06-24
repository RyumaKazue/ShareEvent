# 開発ガイドライン (Development Guidelines)

- 最終更新: 2026-06-23
- 対象: ShareEvent（社内イベント共有プラットフォーム）MVP
- 関連: `docs/architecture.md` / `docs/repository-structure.md`

本プロジェクトは Google Apps Script（GAS / V8 ランタイム・JavaScript）で実装する。以下の規約は GAS の特性（グローバルスコープ共有・ビルド工程なし・スプレッドシートI/O・LockService）を前提とする。

## コーディング規約

### 言語・スタイルの前提
- ランタイムは GAS V8。`let`/`const`・アロー関数・クラス・テンプレートリテラルを使用してよい。
- `var` は使わず `const`（再代入不要）/ `let`（再代入あり）を使う。
- ビルド工程は持たない（Vanilla JS）。TypeScript は導入しないが、JSDoc の型注釈で型の意図を明示する。

### 命名規則

#### 変数・関数
```javascript
// ✅ 良い例
const goingCount = countGoing(participations);
function computeEventStatus(event, goingCount) { /* ... */ }

// ❌ 悪い例
const cnt = c(p);
function calc(a, b) { /* ... */ }
```

**原則**:
- 変数: camelCase、名詞または名詞句。
- 関数: camelCase、動詞で始める。
- 定数: UPPER_SNAKE_CASE。ただし定数群は名前空間オブジェクトにまとめる（後述）。
- Boolean: `is` / `has` / `should` で始める（例: `isAdmin`, `capacityEnabled`）。

#### GAS のグローバルスコープ対策（重要）
すべての `.gs` はグローバルスコープを共有するため、名前衝突を避ける規約を設ける。

- **API 公開関数**: `api` + 動詞 + 対象（例: `apiCreateEvent`, `apiSetParticipation`）。`google.script.run` から呼べる必要があるためトップレベル関数で定義する。
- **サービス/リポジトリ**: クラスまたは名前空間オブジェクトにまとめ、内部関数のグローバル露出を最小化する。
  ```javascript
  // クラス方式
  class EventService {
    constructor(repo, auth) { this.repo = repo; this.auth = auth; }
    create(input, user) { /* ... */ }
  }
  ```
- **定数**: 名前空間オブジェクトに集約する。
  ```javascript
  const SHEETS = Object.freeze({
    EVENTS: 'events',
    PARTICIPATIONS: 'participations',
    IDEAS: 'ideas',
    REACTIONS: 'reactions',
    CATEGORIES: 'categories',
    ADMINS: 'admins',
  });
  const EVENT_STATUS = Object.freeze({
    OPEN: '募集中', FULL: '満員', CLOSED: '終了', CANCELED: 'キャンセル',
  });
  ```

#### クラス・型
```javascript
// クラス: PascalCase、名詞
class ParticipationService { }

// JSDoc で型の意図を明示
/**
 * @typedef {Object} Event
 * @property {string} event_id
 * @property {string} title
 * @property {Date} start_at
 * @property {boolean} capacity_enabled
 * @property {number} [capacity]
 */
```

### コードフォーマット
- **インデント**: 2 スペース。
- **行の長さ**: 最大 100 文字を目安。
- **セミコロン**: 付ける。
- **文字列**: シングルクォートを基本とする（HTML 属性等で必要な場合のみダブル）。

### コメント規約

**関数・クラスのドキュメント（JSDoc）**:
```javascript
/**
 * イベントのステータスを自動算出する（キャンセルは手動フラグを維持）。
 *
 * @param {Event} event - 対象イベント
 * @param {number} goingCount - status='going' の参加者数
 * @param {Date} [now] - 現在時刻（テスト用に注入可能）
 * @returns {string} EVENT_STATUS のいずれか
 */
function computeStatus(event, goingCount, now) { /* ... */ }
```

**インラインコメント**: 「何を」ではなく「なぜ」を書く。
```javascript
// ✅ 良い例: 理由を説明
// 同時書き込みで定員を超過しないよう、件数の再集計はロック内で行う
const goingCount = repo.countGoing(eventId);

// ❌ 悪い例: コードを見れば分かること
// goingCount を取得する
const goingCount = repo.countGoing(eventId);
```

### エラーハンドリング

**原則**:
- 予期されるエラー（バリデーション・認可・満員・締切）は専用エラーや判別可能な戻り値で表現し、ユーザー向けメッセージに変換して返す。
- 予期しないエラーはログ（`console.error`）に記録し、クライアントには内部詳細を出さない。
- エラーを握りつぶさない（空 catch を作らない）。

**例**:
```javascript
class ValidationError extends Error {
  constructor(message, field) {
    super(message);
    this.name = 'ValidationError';
    this.field = field;
  }
}

function apiCreateEvent(input) {
  try {
    const user = AuthService.getCurrentUser();
    return EventService.createEvent(input, user); // 成功時はプレーンOBJを返す
  } catch (e) {
    if (e instanceof ValidationError) {
      return { ok: false, error: e.message, field: e.field };
    }
    console.error('apiCreateEvent failed', e);     // 内部詳細はログのみ
    return { ok: false, error: '処理に失敗しました。時間をおいて再試行してください' };
  }
}
```

### 排他制御（LockService）
- participations / reactions の **追加・更新、および ID 採番は必ずロック内**で行う。
- ロックは取得・解放を `try/finally` でラップした共通関数 `withLock` 経由で使う。
- **`withLock` は API レイヤー**（`src/api/*Api.gs`）から呼び出す。サービスレイヤーは `withLock` に包まれた状態で実行され、自らロックを取得しない（`docs/architecture.md` の排他制御方針に準拠）。
```javascript
/**
 * スクリプトロックを取得して fn を実行し、必ず解放する。
 * 呼び出しは API レイヤーから行う（サービス層は呼ばない）。
 * @param {function(): T} fn
 * @returns {T}
 * @template T
 */
function withLock(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000); // 最大15秒待機
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

// API レイヤーでの使用例
function apiSetParticipation(eventId, status) {
  const user = AuthService.getCurrentUser();
  return withLock(() => ParticipationService.setParticipation(eventId, user, status));
}
```

### スプレッドシートI/O
- 読み込みは `getDataRange().getValues()` で一括取得し、行ループで処理する。セル単位の `getValue()` を多用しない。1 行目はヘッダとして扱い、列名→オブジェクトに変換する（`SheetRepository.findAll` の典型パターン）。
```javascript
// shared/format.gs など: 行配列をオブジェクト化する典型パターン
function rowsToObjects(values) {
  const [header, ...rows] = values;            // 1行目=ヘッダ
  return rows.map(row => header.reduce((obj, key, i) => {
    obj[key] = row[i];
    return obj;
  }, {}));
}
```
- 書き込みも可能な限りまとめて `setValues()` を使う。
- ユーザー識別値（`created_by` / `user_email`）は必ず `Session.getActiveUser().getEmail()` から取得し、クライアント入力を信用しない。
- 低頻度更新データ（`categories` / `admins`）は `CacheService` でキャッシュを検討する。TTL は categories=600 秒・admins=60 秒を目安とし、**管理者やカテゴリを更新した際はキャッシュを無効化**する（`CacheService.getScriptCache().remove(key)`）。

### セキュリティ
- 更新系 API は必ず認可チェック（`AuthService.canEditEvent` 等）を通す。クライアントの表示制御に依存しない。
- 表示時に HTML エスケープを行い、説明・タグの XSS を防ぐ。GAS の `HtmlService` は自動エスケープしないため、`shared/format.gs` の `escapeHtml` を介して出力する。
```javascript
// shared/format.gs
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
```
- 機密値が必要になった場合は `PropertiesService` で管理し、コードにハードコードしない。

### ファイルサイズ
- 1 ファイル 300 行以下を推奨。500 行を超える場合は責務単位で分割する（`docs/repository-structure.md` のスケーリング戦略に準拠）。

## Git運用ルール

> 注: 本プロジェクトのデプロイは clasp（`clasp push` / `clasp deploy`）で行う。Git はソース管理・レビューに用いる。

### ブランチ戦略
- `main`: デプロイ可能な安定状態。
- `develop`: 開発の最新状態。
- `feature/[機能名]`: 新機能（例: `feature/event-create`）。
- `fix/[修正内容]`: バグ修正。
- `refactor/[対象]`: リファクタリング。

```
main
  └─ develop
      ├─ feature/event-create
      ├─ feature/participation
      └─ fix/capacity-overflow
```

### コミットメッセージ規約（Conventional Commits）
```
<type>(<scope>): <subject>

<body>

<footer>
```
**Type**: `feat` / `fix` / `docs` / `style` / `refactor` / `test` / `chore`

**例**:
```
feat(participation): 参加表明の2段階（参加/興味あり）を実装

- ParticipationService に setParticipation を追加
- LockService 下で going 件数を再集計し定員超過を防止
- (event_id, user_email) の一意性を担保

Closes #12
```

### プルリクエストプロセス

**作成前チェック**:
- [ ] ユニットテスト（純粋ロジック）がパスする
- [ ] 主要シナリオを手動確認した（または統合テストがパス）
- [ ] グローバル名の衝突がない（命名規約に従っている）
- [ ] 更新系に認可チェックが入っている

**PRテンプレート**:
```markdown
## 概要
[変更内容の簡潔な説明]

## 変更理由
[なぜこの変更が必要か]

## 変更内容
- [変更点1]
- [変更点2]

## テスト
- [ ] ユニットテスト追加
- [ ] 手動テスト実施（シナリオ: ...）

## 関連Issue
Closes #[Issue番号]
```

**レビューフロー**: セルフレビュー → テスト実行 → レビュアーアサイン → フィードバック対応 → 承認後マージ。

**マージ方針**: 承認 1 名以上を必須とする。マージは **squash merge を推奨**（1 つのデプロイ単位＝1 コミットに対応させ、GAS の版管理と履歴を揃えやすくするため）。

## テスト戦略

GAS にはブラウザの jest 等が直接使えないため、GAS エディタから実行する `test_*` 関数として実装する。純粋ロジックは外部依存を持たないため重点的にユニットテストする。

### ユニットテスト
**対象**: 純粋ロジック（`computeStatus`、`summarizeReactions`、バリデーション、認可判定）。
**カバレッジ目標**: コアロジックの主要分岐・境界値を網羅。

```javascript
function test_computeStatus_atCapacity_returnsFull() {
  const event = { status: '募集中', start_at: futureDate(), capacity_enabled: true, capacity: 10 };
  const result = computeStatus(event, 10, new Date());
  assertEquals('満員', result);
}

function test_computeStatus_past_returnsClosed() {
  const event = { status: '募集中', start_at: pastDate(), capacity_enabled: false };
  assertEquals('終了', computeStatus(event, 0, new Date()));
}

function test_computeStatus_canceled_staysCanceled() {
  const event = { status: 'キャンセル', start_at: futureDate(), capacity_enabled: false };
  assertEquals('キャンセル', computeStatus(event, 0, new Date()));
}
```

簡易アサーション関数を `src/tests/testHelpers.gs` に用意し、各テスト関数は GAS のグローバルスコープ経由で参照する。
```javascript
// src/tests/testHelpers.gs
function assertEquals(expected, actual) {
  if (expected !== actual) {
    throw new Error(`Assertion failed: expected ${expected}, got ${actual}`);
  }
}
```

### 統合テスト
**対象**: 複数コンポーネントの連携（本番とは別のテスト用スプレッドシートに対して実行。スプレッドシートIDは `PropertiesService` で切替）。
- 参加表明の排他: 連続実行で定員超過・二重登録が発生しないこと。
- アイデア昇格: events 追加と ideas 更新（status・linked_event_id）が整合すること。

### E2Eテスト（手動）
**対象**: ユーザーシナリオ全体。
- 作成 → 一覧（リスト/カレンダー）反映 → 詳細 → 参加 → 満員 → 終了の遷移。
- ロール別（一般社員・主催者・管理者）の編集ボタン表示と操作可否。
- ボード投稿 → リアクション → 昇格 → 紐付け表示。

### テスト命名規則
**パターン**: `test_[対象]_[条件]_[期待結果]`
```javascript
// ✅ 良い例
function test_setParticipation_full_throwsCapacityError() { }
function test_isAdmin_listedEmail_returnsTrue() { }

// ❌ 悪い例
function test1() { }
function works() { }
```

## コードレビュー基準

### レビューポイント
**機能性**: 要件充足／エッジケース（境界の定員・締切ちょうど）／エラーハンドリング。
**可読性**: 命名の明確さ／コメントの妥当性／複雑ロジックの説明。
**保守性**: 重複の有無／レイヤー責務の分離（リポジトリにロジックが漏れていないか）／影響範囲。
**パフォーマンス**: スプレッドシートI/O が一括化されているか／不要な再読み込みがないか。
**セキュリティ**: 入力検証／ユーザー識別が Session 由来か／更新系の認可チェック／HTML エスケープ。
**GAS 固有**: グローバル名衝突がないか／ロックが必要な書き込みで `withLock` を使っているか／6 分実行制限に収まる処理か。

### レビューコメントの書き方
建設的に、理由とともに。優先度を明示する。
- `[必須]`: 修正必須
- `[推奨]`: 修正推奨
- `[提案]`: 検討してほしい
- `[質問]`: 理解のための質問

## 開発環境セットアップ

### 必要なツール

| ツール | バージョン | インストール方法 |
|--------|-----------|-----------------|
| Node.js | 18+ | clasp 実行のため（公式インストーラ / nvm） |
| clasp | 2.x | `npm install -g @google/clasp` |
| Google アカウント | - | 社内 Workspace アカウント（GAS・スプレッドシートの権限） |

### セットアップ手順
```bash
# 1. リポジトリのクローン
git clone [URL]
cd ShareEvent

# 2. clasp ログイン
clasp login

# 3. 既存スクリプトに紐付け（.clasp.json にスクリプトIDを設定）
#    新規の場合: clasp create --type webapp --rootDir ./src

# 4. ソースをプッシュ（rootDir=src 配下が対象）
clasp push

# 5. 初期シート作成（GAS エディタで src/setup/setupSheets.gs の関数を実行）
#    events/participations/ideas/reactions/categories/admins のヘッダと固定カテゴリを作成

# 6. Web アプリとしてデプロイ（公開範囲: ドメイン内のユーザー）
clasp deploy
```

### 日常開発フロー

```bash
# ローカルで編集 → GAS に反映
clasp push

# GAS エディタの実行ログ（console.log）で動作確認、テスト関数（test_*）を実行

# 問題なければバージョンを固定してデプロイ
clasp deploy

# GAS エディタ上で直接編集してしまった場合は、ローカルへ取り戻す
clasp pull   # ローカルとGASの乖離を防ぐ
```

> 注意: GAS エディタ直編集とローカル編集を混在させると乖離が起きる。編集はどちらか一方に寄せ、エディタ側で変更した場合は必ず `clasp pull` でローカルへ反映してからコミットする。

### 推奨開発ツール
- **clasp**: ローカル編集と Git 連携。MVP では GAS エディタ直編集も可。
- **GAS 実行ログ（`console.log` / Cloud Logging）**: デバッグ・実行時間計測に利用。主要 API は `Date.now()` 差分で実行時間を記録し、6 分制限・目標レスポンスタイムを確認する。
- **テスト用スプレッドシート**: 本番と分離した検証用ブックを用意し、`PropertiesService` でスプレッドシートIDを切り替える。
