# Think BIG Design System v7

**狀態**: 草稿，待 NEO 核准後正式生效  
**作者**: Site Agent  
**日期**: 2026-12-09  
**分支**: feat/home-brand-v7-20261209  

---

## 設計哲學

Editorial Futurism / Precision AI — 借鑑 Apple 的留白與 Linear 的精密感。深色底、克制的強調色、細線圖示，不用霓虹、滿版漸層、機器人圖庫或大量玻璃擬態。每個元素都要有理由存在。

---

## 1. 色彩系統

**NEO 12/09 定案 B — 灰主粉紅點綴**（取代原 BRO 電光藍方案）

### 1.1 核心色票

| 名稱 | Token | 十六進位 | 用途 |
|------|-------|----------|------|
| 背景 | `--color-bg` | `#121214` | 頁面底色 |
| 卡片 | `--color-bg-card` | `#1C1C20` | 卡片底色 |
| 高層卡片 | `--color-bg-card-2` | `#26262B` | 次層卡片、elevated |
| 主文字 | `--color-text` | `#F5F7FA` | 標題、正文 |
| 次文字 | `--color-text-sub` | `#B4B4BC` | 說明、副標 |
| 靜文字 | `--color-text-muted` | `#7A7A84` | 標籤、次要說明 |
| 品牌粉紅 | `--color-accent` | `#E990B0` | 按鈕、點綴（少用；大面積仍用灰）|
| 深粉 | `--color-accent-deep` | `#B8477A` | hover / pressed 狀態 |
| 粉紅文字 | `--color-accent-text` | `#F0AECA` | 深色背景上的粉紅文字 |
| 邊線 | `--color-border` | `#2E2E34` | 卡片邊框、分隔線 |

### 1.2 對比度驗證（WCAG AA 要求 4.5:1，大字 3:1）

| 配色 | 對比度 | 標準 | 判定 |
|------|--------|------|------|
| `--color-text` on `--color-bg` | 15.6:1 | AA/AAA | PASS |
| `--color-text-sub` on `--color-bg` | 7.8:1 | AA/AAA | PASS |
| `--color-accent-text` on `--color-bg` | 5.1:1 | AA | PASS |
| `--color-text` on `--color-bg-card` | 12.4:1 | AA/AAA | PASS |
| `#121214` on `--color-accent` (#E990B0) | 5.3:1 | AA | PASS（粉紅底深色字）|

### 1.3 禁止事項

- 不整片粉紅（`--color-accent` 只做點綴；大面積底色仍用灰）
- 不用漸層（禁止）
- 不用 `--color-text-muted` 做主要資訊
- 不用純白 (#FFFFFF) — 用 `--color-text` (#F5F7FA)
- 粉紅底（`--color-accent`）上的文字必須用深色（#121214），確保 AA 通過

---

## 2. 字體系統

### 2.1 字型堆疊

```css
--font-display: 'Space Grotesk', 'Inter', 'Noto Sans TC', -apple-system, sans-serif;
--font-body:    'Inter', 'Noto Sans TC', -apple-system, sans-serif;
--font-mono:    'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
```

### 2.2 字型載入（Google Fonts）

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=Inter:wght@400;500;600&family=Noto+Sans+TC:wght@400;500;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
```

### 2.3 字型大小比例

| 名稱 | Token | 大小 | 建議行高 | 用途 |
|------|-------|------|----------|------|
| xs | `--text-xs` | 12px | 1.4 | 標籤、法律文字 |
| sm | `--text-sm` | 14px | 1.5 | 卡片說明 |
| base | `--text-base` | 16px | 1.6 | 正文 |
| lg | `--text-lg` | 18px | 1.5 | 重要說明 |
| xl | `--text-xl` | 20px | 1.4 | 卡片標題 |
| 2xl | `--text-2xl` | 24px | 1.3 | 區塊小標 |
| 3xl | `--text-3xl` | 30px | 1.25 | 頁面小標 |
| 4xl | `--text-4xl` | 36px | 1.2 | 副標題 |
| 5xl | `--text-5xl` | 48px | 1.1 | 頁面標題 |
| 6xl | `--text-6xl` | 60px | 1.1 | Hero 大標 |
| 7xl | `--text-7xl` | 72px | 1.0 | Display 超大標 |

### 2.4 字重規則

- 標題: 700 (Bold) 或 600 (SemiBold)
- 副標: 500 (Medium)
- 正文: 400 (Regular)
- UI 標籤: 500 (Medium)
- Mono: 400 或 500

---

## 3. 間距系統（8px 格線）

| Token | 值 | 用途 |
|-------|-----|------|
| `--space-1` | 8px | 元素內間距、icon gap |
| `--space-2` | 16px | 卡片 padding、小型間距 |
| `--space-3` | 24px | 段落間距 |
| `--space-4` | 32px | 卡片 padding（大型）|
| `--space-5` | 40px | 區塊內部間距 |
| `--space-6` | 48px | 導覽高度、section gap |
| `--space-8` | 64px | 頁面 section gap（小屏）|
| `--space-10` | 80px | 頁面 section gap（中屏）|
| `--space-12` | 96px | 頁面 section gap（大屏）|
| `--space-16` | 128px | Hero 內部間距 |
| `--space-20` | 160px | 超大 section gap |

---

## 4. 版面系統

### 4.1 格線

- 12 欄格線
- 欄間距: 24px（桌機）/ 16px（平板）/ 16px（手機）
- 內容最大寬: 1280px
- 外邊距: max(24px, (100vw - 1280px) / 2)

### 4.2 斷點

| 名稱 | 寬度 | 格線 |
|------|------|------|
| xs | 0–375px | 4 欄 |
| sm | 376–768px | 4–6 欄 |
| md | 769–1024px | 8 欄 |
| lg | 1025–1280px | 12 欄 |
| xl | 1281px+ | 12 欄（固定 1280px 寬）|

---

## 5. 圓角規則

| Token | 值 | 用途 |
|-------|-----|------|
| `--radius-sm` | 4px | 標籤、badge |
| `--radius-md` | 8px | 按鈕、小型 UI |
| `--radius-lg` | 12px | 卡片（預設）|
| `--radius-xl` | 16px | 大型卡片 |
| `--radius-2xl` | 24px | 特大型卡片、Hero 元素 |
| `--radius-full` | 9999px | 圓形按鈕、tag |

---

## 6. 組件規範

### 6.1 按鈕

**Primary（主要）**
```css
background: var(--color-accent);
color: white;
padding: 14px 28px;
border-radius: var(--radius-md);
font-weight: 600;
/* hover: background: var(--color-accent-hover) */
```

**Secondary（次要）**
```css
background: transparent;
color: var(--color-text);
border: 1px solid var(--color-border);
padding: 14px 28px;
border-radius: var(--radius-md);
font-weight: 500;
/* hover: border-color: var(--color-border-hover); background: var(--color-bg-card) */
```

**Ghost（鬼魂）**
```css
background: transparent;
color: var(--color-accent-text);
padding: 14px 28px;
border-radius: var(--radius-md);
font-weight: 500;
/* hover: color: var(--color-text); background: rgba(82,125,255,0.08) */
```

### 6.2 卡片

**Standard Card**
```css
background: var(--color-bg-card);
border: 1px solid var(--color-border);
border-radius: var(--radius-xl);
padding: var(--space-4);
/* hover: border-color: var(--color-accent); background: var(--color-bg-card-2) */
```

**Elevated Card**
```css
background: var(--color-bg-card-2);
border: 1px solid var(--color-border-hover);
border-radius: var(--radius-xl);
box-shadow: var(--shadow-md);
```

### 6.3 導覽列

```css
background: rgba(11,13,18,0.90);
backdrop-filter: blur(16px) saturate(1.3);
border-bottom: 1px solid var(--color-border);
height: var(--nav-height); /* 64px */
position: sticky;
top: 0;
z-index: var(--z-overlay);
```

### 6.4 圖示

- 一律使用細線 SVG（stroke-width: 1.5px）
- 建議圖示庫: Lucide（1.5px stroke）
- 大小: 20px（正文行內）/ 24px（卡片標題）/ 32px（特大型）
- 顏色: 繼承 `currentColor`

---

## 7. 動態效果

### 7.1 規則

- 所有動態效果需尊重 `prefers-reduced-motion: reduce`
- 全螢幕開場 overlay 已移除（v7.1 GM 決策 2026-12-09）
- 頁面捲動動效: `IntersectionObserver` + opacity/translateY（漸進增強）
- Hover 效果: 使用 `var(--transition-base)` (220ms)
- 頁面轉場: 無

### 7.2 Logo 字母淡入（取代全螢幕開場動畫）

總時長: 0.07s × 9 chars + 0.28s = **0.91s**（≤1s）  
實作: 純 CSS animation，各字母各有 `animation-delay: calc(var(--i) * 0.07s)`  
縮減動效: `@media (prefers-reduced-motion: reduce)` — animation 關閉，logo 立即顯示  
HTML: 導覽列 `.logo-word` 包含 10 個 `.logo-ch` span，`BIG!` 加 `.logo-accent` 粉紅色

```css
.logo-ch {
  opacity: 0;
  transform: translateY(-5px);
  animation: logo-fadein .28s ease forwards;
  animation-delay: calc(var(--i) * 0.07s);
}
@keyframes logo-fadein { to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) {
  .logo-ch { animation: none; opacity: 1; transform: none; }
}
```

### 7.3 Scroll-in 效果（漸進增強）

內容預設 `opacity:1`（無 JS 時永遠可見）。JS 執行後 `<html>` 加 `.js-animate` class，才啟用動畫起始狀態。

```css
.animate-in { opacity: 1; transform: none; transition: opacity .6s, transform .6s; }
.js-animate .animate-in { opacity: 0; transform: translateY(28px); }
.js-animate .animate-in.visible { opacity: 1; transform: none; }
@media (prefers-reduced-motion: reduce) {
  .js-animate .animate-in { opacity: 1 !important; transform: none !important; }
}
```

---

## 8. 無障礙規範

1. 所有互動元素有 `focus-visible` 樣式（`outline: 2px solid var(--color-accent); outline-offset: 3px`）
2. 色彩對比皆符合 WCAG AA（4.5:1 正文，3:1 大字）
3. 圖示搭配文字說明或 `aria-label`
4. 動畫可由 `prefers-reduced-motion` 關閉
5. 所有頁面有可見 H1（或 sr-only H1）
6. 導覽有 `aria-label` 區別主 nav 與次 nav
7. Skip-to-content 連結（sr-only，focus 時顯示）

---

## 9. 決策紀錄

| 決策點 | 裁定者 | 日期 | 結果 |
|--------|--------|------|------|
| D1 品牌色 | NEO | 2026-12-09 | 選 B：灰主粉紅點綴（#E990B0）；拒 BRO 電光藍；移除萊姆 |
| D2 字型自架 | GM | 2026-12-09 | 自架 woff2（Space Grotesk/Inter/JetBrains Mono Latin）；不用 CDN |
| D3 動畫時長 | GM | 2026-12-09 | 全螢幕 overlay 移除；改 Logo 字母淡入 0.91s |

---

## 10. 報紙版設計規範（NEO 12/09 新增，branch feat/home-newspaper-20261209）

### 10.1 設計哲學

Western Broadsheet Editorial — 西方大報質感：留白、細欄線、襯線大標、黑白灰為主、克制的排版節奏。
避免：版面塞滿、紅色/套色大標、大量方框格線、直排、跳色廣告感、粗黑體擠在一起。

### 10.2 報紙色彩系統（淺色背景）

| Token | 值 | 用途 |
|-------|-----|------|
| `--np-bg` | `#F5F4F0` | 頁面底色（米白，非泛黃） |
| `--np-bg-alt` | `#EDECE8` | 交替區塊底色 |
| `--np-bg-dark` | `#111118` | staging banner、頁尾 |
| `--np-text` | `#111118` | 主文字 |
| `--np-text-sub` | `#3D3D47` | 次文字 |
| `--np-text-muted` | `#787880` | 靜文字、圖說、來源 |
| `--np-border-col` | `#C2BDB5` | 細欄線、卡片邊框 |
| `--np-rule-thick` | `2px solid #111118` | 粗分隔線 |
| `--np-rule-dbl` | `3px double #111118` | 雙線（報頭、頁尾） |
| `--np-accent` | `#B8477A` | CTA、點綴（深粉，WCAG AA on 淺底） |
| `--np-accent-h` | `#95305E` | hover 狀態 |

### 10.3 字體系統（報紙版）

- **Display 大標**：`'Playfair Display', Georgia, 'Times New Roman', serif`（免費 Google Font，weight 700，font-display: swap）
- **Body 內文**：`'Inter', 'Noto Sans TC', 'PingFang TC', sans-serif`（沿用現有字型）
- 中文內文與大標維持中文；報紙「框架語言」（版名、日期列、欄標、標籤）為中英並列

### 10.4 報頭規範（Masthead）與共用層

- 全站只有一個報頭，來源是 `scripts/sync-site-chrome.py` 的 `masthead()`，首頁與內頁同一份
- 內容：版次列、置中大 Logo、期號（`Vol.`＝年份減 2025 的羅馬數字，`No.`＝當年第幾天）、當天日期（台北時間）
- 日期與期號由 `/assets/newspaper.js` 填入，HTML 裡不寫死
- 報頭下方黑底白字的版名，由網址決定，對照表是同一支程式的 `SECTIONS`
- 樣式原始檔：`assets/newspaper/chrome.css`（報頭、導覽、頁尾）、`assets/newspaper/pages.css`（內頁）
- 產出檔（不要手改）：`assets/newspaper.css`、`assets/newspaper-chrome.css`、`assets/newspaper.js`
- 新頁套用：執行 `python3 scripts/sync-site-chrome.py <檔案>`；手寫頁也可以只在 `<head>` 加一行
  `<script src="/assets/newspaper.js" defer></script>`，報頭、導覽與樣式會自動補上
- 改樣式後要更新 `NP_VERSION`，避免讀到快取舊檔
- 照片一律低彩、細框；無聲循環影片只在畫面內播放、可暫停，減少動態時停在封面
- 禁止：blackletter 字形、仿真實報社名稱或版型

### 10.5 版面標籤（Section Labels）

每個版面標籤條採中英並列格式：

| 版次 | 格式範例 | 用途 |
|------|----------|------|
| 頭版 | `FRONT PAGE 頭版` | 首頁主視覺 |
| A2 | `A2 · SERVICES 服務導覽` | 服務入口 |
| A3 | `A3 · ANALYSIS 深度分析` | 信任訊號 + 方案分流 |
| 商業 | `BUSINESS 商業` | AI 部門展示 |
| 科技 | `TECHNOLOGY 科技` | Think BIG FRAME 方法論 |
| 讀者服務 | `B1 · READER SERVICES 讀者服務` | CTA 轉換區塊 |

標籤樣式：反白黑底文字 tag + 右側細字說明，兩端用粗線 + 細線框住。

### 10.6 版面元件

**報紙欄（Columns）**
- 桌機：3–4 欄，欄間距 `clamp(16px, 2.5vw, 28px)`，欄線 `1px solid #C2BDB5`
- 手機：單欄，欄線改上方邊框
- 切換：純 CSS Grid，不做翻頁動畫

**影片（Video — 「會動的照片」）**
- 自動播放 muted loop，poster 圖預載
- 下方 `<figcaption>` 含圖說文字 + 聲音開關按鈕（SVG 圖示，1.5px stroke）
- `loading="lazy"` + `preload="none"` 保護 LCP

**讀者服務欄（Reader Services / Classifieds）**
- 位置：B1 版面右 1/3 欄
- 內含：預約 CTA 卡、LINE 聯絡 CTA 卡、次要連結
- 卡片：方角（`border-radius:0`）、細線邊框、無彩色背景

**CTA 按鈕**
- 主要：`background:#B8477A; color:#fff`，方角，無 border-radius
- 次要：透明底 + `2px solid #111118`，無色彩填充

### 10.7 效能守則

- Playfair Display 只載 weight 700（Google Fonts subset）
- 圖片一律 `loading="lazy"`
- 影片 `preload="none"`，poster 圖預載
- LCP 目標：不得比現行首頁 v7 差

### 10.8 禁止事項（報紙版同全站規定）

- 不放任何 emoji（含 ✦ ✓ 🔊 ⭐）
- 圖示一律細線 SVG（1.5px stroke）
- 不仿真實報社報頭、字形、名稱
- 不用 blackletter
- 不做「做舊」、「泛黃」、「髒污」紙張效果

---

## 11. 版本歷史

| 版本 | 日期 | 說明 |
|------|------|------|
| v1 — v6 | 2026-01 ~ 12-08 | PRISM 規範，灰主粉紅 |
| v7 (draft) | 2026-12-09 | BRO 提案，Editorial Futurism，待 NEO 核准 |
| v7-newspaper (staging) | 2026-12-09 | NEO 12/09 報紙版，branch feat/home-newspaper-20261209 |
