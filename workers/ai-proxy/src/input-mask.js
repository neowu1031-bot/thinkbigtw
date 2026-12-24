/**
 * input-mask.js — 送 AI 與存脈絡前的輸入清洗
 *
 * 設計原則：
 *   - detectSecret()：偵測 API 金鑰 / 存取憑證，偵測到就立即回警告，不送 AI
 *   - maskPII()：遮蔽身分證字號、信用卡號，對話可繼續
 *   - email 與電話：客人留聯絡用，不遮（由報表層 maskSummaryPII 處理）
 *   - 全形字元先 NFKC normalize 再偵測（sk－→sk-）
 *   - 信用卡：13–19 碼連續數字 + Luhn check，避免誤傷訂單、日期、電話
 *   - 身分證：[A-Za-z][12]\d{8}，前後無其他數字
 *   - 金鑰偵測：sk-、ghp_ / gho_ / ghu_ / ghs_ / ghr_、AKIA、顯式 Bearer token
 */

// ──────────────────────────────────────────────
// 金鑰偵測
// ──────────────────────────────────────────────

/**
 * 偵測訊息中是否含可撤銷憑證 / API 金鑰。
 * 全形字元先 NFKC normalize（ｓｋ－ → sk-）再比對。
 * 中文緊鄰英數不需空格也能偵測（lookbehind 只排除 ASCII 英數）。
 *
 * @param {string} text 原始訊息
 * @returns {{ found: boolean, type?: string }}
 */
export function detectSecret(text) {
  if (typeof text !== 'string' || !text) return { found: false };

  const n = text.normalize('NFKC');

  // OpenAI / Anthropic：sk-... (sk-proj-, sk-ant-api03-, sk-xxxxxxxx)
  if (/(?<![A-Za-z0-9])sk-[A-Za-z0-9\-_]{20,}/.test(n)) {
    return { found: true, type: 'api_key' };
  }

  // GitHub personal / OAuth / user / server / refresh token
  if (/(?<![A-Za-z0-9])gh[pousr]_[A-Za-z0-9]{30,}/.test(n)) {
    return { found: true, type: 'github_token' };
  }

  // AWS Access Key ID
  if (/(?<![A-Za-z0-9])AKIA[A-Z0-9]{16}(?![A-Za-z0-9])/.test(n)) {
    return { found: true, type: 'aws_key' };
  }

  // 顯式 Bearer token（需有 Bearer 關鍵字 + 空格 + 20 字元以上）
  // 排除常見分隔符後的短字串（如 Bearer Token 範例說明）
  if (/\bBearer\s+[A-Za-z0-9\-_.~+/]{20,}/.test(n)) {
    return { found: true, type: 'bearer_token' };
  }

  return { found: false };
}

/**
 * 金鑰洩漏警告文字（LINE 與網頁客服共用）。
 */
export const SECRET_WARNING =
  '請立刻把這把金鑰作廢，不要再貼出來。' +
  '金鑰一旦外流，要盡快到發行服務撤銷它，才能防止被盜用。';

// ──────────────────────────────────────────────
// PII 遮蔽
// ──────────────────────────────────────────────

/**
 * 遮蔽身分證字號與信用卡號，回傳遮蔽後的文字。
 * email 與電話不遮（客服留聯絡用）。
 * 全形字元用 NFKC normalize 後做 PII 偵測，遮蔽位置對應原文（1 字元 → 1 字元），
 * 所以未偵測到 PII 時直接回傳原文，中文全形標點（，。等）不受影響。
 *
 * @param {string} text
 * @returns {string}
 */
export function maskPII(text) {
  if (typeof text !== 'string') return text;

  // 全形 → 半形：僅供偵測用；BMP 全形字元與半形 1:1 對應，字串 index 相同
  const norm = text.normalize('NFKC');

  // 收集所有 PII 區間 [start, end, label]（在 norm 內的位置，等同原文位置）
  const masks = [];

  // ── 身分證字號：[A-Za-z][12]\d{8}，共 10 字元 ──
  for (const m of norm.matchAll(/(?<![A-Za-z0-9])[A-Za-z][12]\d{8}(?!\d)/g)) {
    masks.push({ start: m.index, end: m.index + m[0].length, label: '[已遮蔽：身分證]' });
  }

  // ── 信用卡號：13–19 碼，可含空格或連字號分隔，需通過 Luhn 驗算 ──
  for (const m of norm.matchAll(/(?<![A-Za-z0-9\-])[\d][\d \-]{11,22}[\d](?![A-Za-z0-9])/g)) {
    const digits = m[0].replace(/[\s\-]/g, '');
    if (
      digits.length >= 13 &&
      digits.length <= 19 &&
      !_looksLikeSafe(digits) &&
      _luhn(digits)
    ) {
      masks.push({ start: m.index, end: m.index + m[0].length, label: '[已遮蔽：付款資訊]' });
    }
  }

  // 無 PII：直接回傳原文（保留全形標點、原始編碼）
  if (masks.length === 0) return text;

  // 以原文為基底，在偵測到的位置插入遮蔽標籤
  masks.sort((a, b) => a.start - b.start);
  let result = '';
  let pos = 0;
  for (const mask of masks) {
    if (mask.start < pos) continue; // 重疊區間略過
    result += text.slice(pos, mask.start) + mask.label;
    pos = mask.end;
  }
  result += text.slice(pos);
  return result;
}

// ──────────────────────────────────────────────
// 內部工具函式
// ──────────────────────────────────────────────

/**
 * Luhn 驗算（標準信用卡校驗碼）。
 * @param {string} digits 純數字字串
 * @returns {boolean}
 */
export function _luhn(digits) {
  let sum = 0;
  const parity = digits.length % 2;
  for (let i = 0; i < digits.length; i++) {
    let d = parseInt(digits[i], 10);
    if (i % 2 === parity) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}

/**
 * 排除常見「看起來像卡號」但不是的情況：
 *   - 台灣行動電話（09xx，10 碼）
 *   - 台灣市話（02/03/04/06/07/08 開頭，8–9 碼）
 *   - 民國或西元日期格式（8 碼以 2026/2027/1131... 開頭）
 *   - 純數字少於 13 碼（已由長度擋掉，但留作安全網）
 * @param {string} digits 純數字字串
 * @returns {boolean} true = 不是卡號，不要遮
 */
export function _looksLikeSafe(digits) {
  // 長度不在卡號範圍
  if (digits.length < 13 || digits.length > 19) return true;
  // 台灣行動電話：09xxxxxxxx（10 碼）
  if (/^09/.test(digits) && digits.length === 10) return true;
  // 台灣市話（含區碼）：通常 8–10 碼，不可能達到 13 碼
  // 西元年開頭的日期序列（如 20261224001234 = 14 碼）
  if (/^202[0-9]/.test(digits) && digits.length <= 14) return true;
  // 民國日期（114xxxx，7–8 碼）：長度不到 13，已被上面攔截
  return false;
}
