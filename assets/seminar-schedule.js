/**
 * Seminar schedule constants — single source of truth.
 * Used by: workers/ai-proxy/src/line-webhook.js, seminar landing page, get-quote page.
 *
 * WEEKDAY: 0=Sun, 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat
 * HOUR: Taiwan time (UTC+8), 24-hour
 */
export const SEMINAR_FIRST   = '20261230'; // YYYYMMDD, first session date
export const SEMINAR_LAST    = '20270224'; // YYYYMMDD, last session date
export const SEMINAR_WEEKDAY = 3;          // Wednesday
export const SEMINAR_HOUR    = 20;         // 20:00 Taiwan time

export const SEMINAR_TITLE   = 'AI 時代的真正分水嶺';
export const SEMINAR_YT_CHANNEL = 'https://www.youtube.com/@think_big_ai_tw';
