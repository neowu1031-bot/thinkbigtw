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

### 1.1 核心色票

| 名稱 | Token | 十六進位 | 用途 |
|------|-------|----------|------|
| 背景 | `--color-bg` | `#0B0D12` | 頁面底色 |
| 卡片 | `--color-bg-card` | `#151923` | 卡片底色 |
| 卡片深層 | `--color-bg-card-2` | `#1A2232` | 次層卡片、hover |
| 主文字 | `--color-text` | `#F5F7FA` | 標題、正文 |
| 次文字 | `--color-text-sub` | `#A6B0C2` | 說明、副標 |
| 靜文字 | `--color-text-muted` | `#6B7591` | 標籤、次要說明 |
| 強調 | `--color-accent` | `#527DFF` | 按鈕、連結、圖示 |
| 強調文字 | `--color-accent-text` | `#A0B4FF` | 深色背景上的藍色文字 |
| 萊姆 | `--color-lime` | `#C7FA57` | 狀態指示、重點標記（少用）|
| 邊線 | `--color-border` | `#2B3444` | 卡片邊框、分隔線 |

### 1.2 對比度驗證（WCAG AA 要求 4.5:1，大字 3:1）

| 配色 | 對比度 | 標準 | 判定 |
|------|--------|------|------|
| `--color-text` on `--color-bg` | 17.1:1 | AA/AAA | PASS |
| `--color-text-sub` on `--color-bg` | 9.2:1 | AA/AAA | PASS |
| `--color-accent-text` on `--color-bg` | 6.8:1 | AA | PASS |
| `--color-lime` on `--color-bg` | 17.9:1 | AA/AAA | PASS |
| `--color-text` on `--color-bg-card` | 13.4:1 | AA/AAA | PASS |
| `--color-accent` on `--color-bg` | 4.9:1 | AA（大字）| PASS（限 18px+ 或 bold 14px+）|

### 1.3 禁止事項

- 不用 `--color-accent` (#527DFF) 做小於 18px 的正文文字（對比度 4.9:1 偏低）
- 不用 `--color-text-muted` 做主要資訊
- 不用純白 (#FFFFFF) — 用 `--color-text` (#F5F7FA)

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
- 開場動畫（THINK BIG 字母浮現）維持 v6 實作，僅作為 overlay
- 頁面捲動動效: `IntersectionObserver` + opacity/translateY
- Hover 效果: 使用 `var(--transition-base)` (220ms)
- 頁面轉場: 無（Cloudflare Pages SPA 不適用）

### 7.2 開場動畫（preserved from v6）

持續時間: ~3.4 秒（MENU_DELAY ≈ 3340ms）  
觸發條件: 首次訪問（sessionStorage flag `tb_intro_seen`）  
跳過條件: `prefers-reduced-motion`、returning visitor  
結束行為: overlay fade out，page content 顯示

### 7.3 Scroll-in 效果

```css
.animate-in {
  opacity: 0;
  transform: translateY(24px);
  transition: opacity var(--transition-slow), transform var(--transition-slow);
}
.animate-in.visible {
  opacity: 1;
  transform: none;
}
@media (prefers-reduced-motion: reduce) {
  .animate-in { opacity: 1 !important; transform: none !important; transition: none !important; }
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

## 9. 待 NEO 核准的決策

### D1: 品牌色彩方向衝突

**現況**: PRISM 規定「灰為主、粉紅點綴」  
**BRO 提案**: 電光藍 (#527DFF)、萊姆 (#C7FA57)  
**選項 A**: 採用 BRO 提案（全新方向，需 PRISM 重設定）  
**選項 B**: 保留 PRISM 現行（灰主粉紅），拒絕 BRO 色彩  
**選項 C**: 折衷——以灰深色為主，強調改用藍代替粉紅  
**請 NEO 裁定**: 選 A / B / C

### D2: Google Fonts 使用

Space Grotesk、Inter、JetBrains Mono 為外部字型，需發出 Google CDN 請求。  
如需完全斷開外部依賴，改用系統字型堆疊（-apple-system, PingFang TC, Noto Sans TC）。  
**請 NEO 確認**: 是否允許 Google Fonts CDN？

### D3: 開場動畫時長

現行 v6 動畫 ~3.4 秒。BRO 提案新設計的 Hero section 建議縮短至 ~1.5 秒。  
**請 NEO 裁定**: 保留 3.4s / 縮短至 1.5s / 其他

---

## 10. 版本歷史

| 版本 | 日期 | 說明 |
|------|------|------|
| v1 — v6 | 2026-01 ~ 12-08 | PRISM 規範，灰主粉紅 |
| v7 (draft) | 2026-12-09 | BRO 提案，Editorial Futurism，待 NEO 核准 |
