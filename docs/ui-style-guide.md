# UI スタイルガイド (UI Style Guide)

- 最終更新: 2026-06-24
- 対象: ShareEvent（社内イベント共有プラットフォーム）MVP
- 方向性: **静かで上質（quiet & refined）**。質素に見えず、派手にもしない。色で主張せず、余白とタイポgrafィの階層で整える。
- 基調パレット: **中間（セージ／ティール ニュートラル）** ＝ 緑みのあるニュートラルで「落ち着き＋清潔感」。
- 適用先: `src/ui/styles.html`（トークン定義）、`src/ui/*.html` 全般、FullCalendar の配色上書き。

## デザイン原則

1. **色は主張させない**：アクセントは1色（ティール）。原色・濃いグラデーション・強い影は使わない。
2. **余白で整える**：8px グリッド。詰め込まず、情報密度はやや低め。
3. **階層はタイポで作る**：フォントサイズは4段階に絞る。種類を増やさない。
4. **状態は淡背景＋濃文字**：バッジは塗りつぶしの原色にしない（淡い背景色に濃い文字）。
5. **やらないこと**：濃いグラデーション / 強いドロップシャドウ / 原色多用 / 装飾アイコンの乱用 / 過剰アニメーション。

## カラートークン

| 用途 | トークン | 値 | 補足 |
|------|---------|-----|------|
| アプリ背景 | `--color-bg` | `#F5F7F6` | 純白を避けた緑みの淡グレー |
| サーフェス（カード） | `--color-surface` | `#FFFFFF` | カード・モーダル・ヘッダ |
| サーフェス薄 | `--color-surface-2` | `#EFF3F1` | テーブル縞・hover 等 |
| 境界線 | `--color-border` | `#E3EAE7` | 細線。二重線にしない |
| 本文テキスト | `--color-text` | `#22302C` | 真っ黒は避ける |
| 補助テキスト | `--color-text-muted` | `#67756F` | キャプション・メタ |
| アクセント | `--color-accent` | `#3E7C73` | ボタン・リンク・選択状態（ティール） |
| アクセント濃 | `--color-accent-strong` | `#33655E` | hover / active |
| アクセント淡 | `--color-accent-soft` | `#E6EFEC` | 選択中の背景・タグ下地 |
| フォーカスリング | `--color-focus` | `#3E7C73` | `outline` に 2px |

### ステータスバッジ（淡背景＋濃文字）

| 状態 | 背景トークン | 文字トークン | 値（背景 / 文字） |
|------|------------|------------|------------------|
| 募集中 | `--badge-open-bg` / `--badge-open-fg` | | `#E6EFE9` / `#2F6B47` |
| 満員 | `--badge-full-bg` / `--badge-full-fg` | | `#F4EDD8` / `#857017` |
| 終了 | `--badge-closed-bg` / `--badge-closed-fg` | | `#ECEFEE` / `#67756F` |
| キャンセル | `--badge-canceled-bg` / `--badge-canceled-fg` | | `#F2E5E4` / `#97413E`（文字に取り消し線） |

> アイデアのステータス（募集中／イベント化済み／クローズ）も同系で表現：募集中＝募集中色、イベント化済み＝アクセント淡、クローズ＝終了色。

### カテゴリ色（ミュート）
固定カテゴリのバッジは**彩度を落としたミュートカラー**を割り当てる（原色禁止）。カレンダーの色分けも同じ値を使う。実装時に `categories` の `sort_order` 順で以下のような淡色を循環適用する（目安）：

`#E6EFE9` / `#E9EEF3` / `#F4EDD8` / `#EFE8F0` / `#E6EFE9` / `#F1EAE3` / `#ECEFEE`（「その他」はグレー寄り）

文字色は常に濃いニュートラル（`#3A4742` 程度）にして判読性を確保。

## タイポグラフィ

- **フォント**: `"Noto Sans JP", system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`
- **サイズ（4段階）**:
  | 役割 | トークン | サイズ / 行間 / 太さ |
  |------|---------|---------------------|
  | 見出し | `--text-title` | 20px / 1.4 / 600 |
  | 小見出し | `--text-subtitle` | 16px / 1.5 / 600 |
  | 本文 | `--text-body` | 14px / 1.6 / 400 |
  | 補助 | `--text-caption` | 12px / 1.5 / 400（`--color-text-muted`） |
- 数字（残席・参加数）は等幅感を出すため `font-variant-numeric: tabular-nums;` を推奨。

## スペーシング・形状

- **8px グリッド**: `--space-1:4px / --space-2:8px / --space-3:12px / --space-4:16px / --space-6:24px / --space-8:32px`
- **角丸**: カード・入力・ボタン `--radius:8px`、バッジ `--radius-pill:999px`
- **影（ごく薄く）**: `--shadow-card: 0 1px 3px rgba(0,0,0,.06)`、hover 時 `--shadow-hover: 0 2px 8px rgba(0,0,0,.08)`
- **コンテンツ幅**: 一覧・詳細の最大幅 `--content-max:1040px`、中央寄せ。左右パディング 16〜24px。

## コンポーネント規定

- **カード**: 背景 surface ＋ `--color-border` の細線 ＋ `--shadow-card`、角丸8px、内側パディング `--space-4`〜`--space-6`。hover で `--shadow-hover`（リンクカードのみ）。
- **ボタン**:
  - プライマリ：背景 `--color-accent`、文字白、hover で `--color-accent-strong`。
  - セカンダリ：背景 surface、文字 `--color-text`、`--color-border` の枠。
  - 危険操作（キャンセル）：枠線＋`#97413E` 文字のアウトライン型（塗りつぶしの赤にしない）。
- **入力フォーム**: 枠 `--color-border`、フォーカスで枠を `--color-accent`＋`outline`。ラベルは小見出し相当、補助説明は caption。
- **バッジ**: pill 形、上記ステータス色。アイコンは付けすぎない。
- **タブ/トグル（リスト⇆カレンダー）**: 選択中はアクセント下線または `--color-accent-soft` 背景。塗りつぶしの強い切替にしない。
- **参加状態の表示**: 自分の現在状態（参加／興味あり／未表明）はアクセント淡背景でハイライト。実名一覧はアバター無しのテキストチップで可。

## FullCalendar の配色

- デフォルトの濃い青を上書きし、イベントの色はカテゴリのミュート色、文字は濃いニュートラル。
- 今日セルの強調は `--color-accent-soft`、ヘッダ・枠線は `--color-border`。
- 「派手な塗り」を避け、ドット＋淡い帯で表現する。

## styles.html に入れるトークン（コピー用）

```css
:root {
  /* color */
  --color-bg: #F5F7F6;
  --color-surface: #FFFFFF;
  --color-surface-2: #EFF3F1;
  --color-border: #E3EAE7;
  --color-text: #22302C;
  --color-text-muted: #67756F;
  --color-accent: #3E7C73;
  --color-accent-strong: #33655E;
  --color-accent-soft: #E6EFEC;
  --color-focus: #3E7C73;

  /* status badges */
  --badge-open-bg: #E6EFE9;     --badge-open-fg: #2F6B47;
  --badge-full-bg: #F4EDD8;     --badge-full-fg: #857017;
  --badge-closed-bg: #ECEFEE;   --badge-closed-fg: #67756F;
  --badge-canceled-bg: #F2E5E4; --badge-canceled-fg: #97413E;

  /* typography */
  --font-sans: "Noto Sans JP", system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  --text-title: 20px;
  --text-subtitle: 16px;
  --text-body: 14px;
  --text-caption: 12px;

  /* spacing */
  --space-1: 4px;  --space-2: 8px;  --space-3: 12px;
  --space-4: 16px; --space-6: 24px; --space-8: 32px;

  /* shape */
  --radius: 8px;
  --radius-pill: 999px;
  --shadow-card: 0 1px 3px rgba(0,0,0,.06);
  --shadow-hover: 0 2px 8px rgba(0,0,0,.08);
  --content-max: 1040px;
}

body {
  margin: 0;
  background: var(--color-bg);
  color: var(--color-text);
  font-family: var(--font-sans);
  font-size: var(--text-body);
  line-height: 1.6;
}
```

## アクセシビリティ

- 本文・バッジは文字色／背景色のコントラスト比 4.5:1 以上を確認（上記の淡背景＋濃文字はこれを満たす想定）。
- 状態は色だけに依存せず、テキストラベル（「募集中」等）を併記する。
- フォーカス可視化（`outline`）を消さない。

## 実装上の注意（GAS）

- スタイルは `src/ui/styles.html`（`<style>`）に定義し、`index.html` から `include('styles')` で読み込む。
- ユーザー入力文字列は表示時に `escapeHtml`（`src/shared/format.gs`）でエスケープしてから差し込む。
- FullCalendar は CDN（バージョン URL 固定）。テーマ変数を上記トークンで上書きする。
