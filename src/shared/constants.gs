/**
 * 共通定数。
 *
 * GAS はすべての .gs がグローバルスコープを共有するため、定数は Object.freeze した
 * 名前空間オブジェクトにまとめて衝突を避ける。
 *
 * 列定義（COLUMNS）は docs/functional-design.md のデータモデルと一致させること。
 * スプレッドシート各シートの 1 行目（ヘッダ）はこの列名・順序で作成する。
 */

/** シート名 */
const SHEETS = Object.freeze({
  EVENTS: 'events',
  PARTICIPATIONS: 'participations',
  IDEAS: 'ideas',
  REACTIONS: 'reactions',
  CATEGORIES: 'categories',
  ADMINS: 'admins',
});

/** 各シートの列（ヘッダ順）。SheetRepository / setupSheets が唯一の真実源として参照する。 */
const COLUMNS = Object.freeze({
  events: Object.freeze([
    'event_id', 'title', 'category', 'tags', 'start_at', 'end_at',
    'location_type', 'location', 'capacity_enabled', 'capacity', 'deadline',
    'description', 'image_url', 'status', 'created_by', 'created_at',
    'updated_at', 'source_idea_id',
  ]),
  participations: Object.freeze([
    'participation_id', 'event_id', 'user_email', 'user_name', 'status',
    'created_at', 'updated_at',
  ]),
  ideas: Object.freeze([
    'idea_id', 'title', 'description', 'category', 'tags', 'created_by',
    'created_at', 'updated_at', 'status', 'linked_event_id',
  ]),
  reactions: Object.freeze([
    'reaction_id', 'target_type', 'target_id', 'user_email', 'user_name',
    'reaction_type', 'created_at',
  ]),
  categories: Object.freeze([
    'category_id', 'name', 'sort_order', 'active',
  ]),
  admins: Object.freeze([
    'email', 'name', 'added_at',
  ]),
});

/** 各シートの主キー列名 */
const PRIMARY_KEY = Object.freeze({
  events: 'event_id',
  participations: 'participation_id',
  ideas: 'idea_id',
  reactions: 'reaction_id',
  categories: 'category_id',
  admins: 'email',
});

/** ID 採番のプレフィックス（admins は email がキーのため採番対象外） */
const ID_PREFIX = Object.freeze({
  events: 'evt_',
  participations: 'pcp_',
  ideas: 'idea_',
  reactions: 'rcn_',
  categories: 'cat_',
});

/** イベントステータス（原則自動算出。キャンセルのみ手動） */
const EVENT_STATUS = Object.freeze({
  OPEN: '募集中',
  FULL: '満員',
  CLOSED: '終了',
  CANCELED: 'キャンセル',
});

/** アイデアステータス */
const IDEA_STATUS = Object.freeze({
  OPEN: '募集中',
  PROMOTED: 'イベント化済み',
  CLOSED: 'クローズ',
});

/** 参加ステータス */
const PARTICIPATION_STATUS = Object.freeze({
  GOING: 'going',
  INTERESTED: 'interested',
});

/** 場所種別 */
const LOCATION_TYPE = Object.freeze({
  ONLINE: 'online',
  OFFLINE: 'offline',
});

/** リアクション対象種別 */
const REACTION_TARGET = Object.freeze({
  EVENT: 'event',
  IDEA: 'idea',
});

/** 固定カテゴリの初期データ（categories シードに使用） */
const DEFAULT_CATEGORIES = Object.freeze([
  Object.freeze({ name: '勉強会・LT', sort_order: 1, active: true }),
  Object.freeze({ name: '懇親会・ランチ', sort_order: 2, active: true }),
  Object.freeze({ name: '部活動・サークル', sort_order: 3, active: true }),
  Object.freeze({ name: 'スポーツ・運動', sort_order: 4, active: true }),
  Object.freeze({ name: 'もくもく会・作業', sort_order: 5, active: true }),
  Object.freeze({ name: '社内行事', sort_order: 6, active: true }),
  Object.freeze({ name: 'その他', sort_order: 7, active: true }),
]);

/** LockService の待機時間（ミリ秒） */
const LOCK_TIMEOUT_MS = 15000;

/** スクリプトプロパティのキー */
const SCRIPT_PROP = Object.freeze({
  /** データ用スプレッドシートの ID（standalone スクリプトのため明示保持） */
  SPREADSHEET_ID: 'SPREADSHEET_ID',
});

/** 自動作成するデータ用スプレッドシートの名前 */
const DATA_SPREADSHEET_NAME = 'ShareEvent Data';
