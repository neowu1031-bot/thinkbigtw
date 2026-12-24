/**
 * input-mask.js — 客人訊息的遮蔽，分兩層：
 *
 *   第一層（收到就做，之後存脈絡、寫報告、送 AI 都用遮過的）
 *     detectSecret()  找 API 金鑰／存取憑證，找到就回警告
 *     redactSecrets() 把金鑰換成 [已遮蔽：金鑰]
 *     maskPII()       遮身分證／居留證號、信用卡號
 *   第二層（只在送進 AI 的那一刻做，見 ai-models.js runModel）
 *     maskForAI()     再遮電話、Email、LINE ID、自報的姓名
 *   報告（存進資料庫給真人看的那一份）
 *     contactCard()   只留客人留下的聯絡方式，不留對話逐字稿
 *   回覆（AI 的回答送給客人之前）
 *     stripMaskLabels() 把 AI 照念出來的遮蔽記號拿掉
 *
 * 電話與 Email 不在第一層遮：客人留聯絡方式給真人的流程（報告、hasContact）要看得到。
 * 沒有自報句型的單獨人名（例如整句只有「王小明」）規則認不出來，不保證遮到。
 */

/** 全形轉半形，長度與位置不變（不用 NFKC：「…」「㈱」會變長，遮蔽位置會跑掉）。 */
function fold(text) {
  return text.replace(/[\uFF01-\uFF5E\u3000\u2010-\u2015\u2212]/g, c => {
    const n = c.charCodeAt(0);
    if (n === 0x3000) return ' ';
    if (n >= 0xFF01) return String.fromCharCode(n - 0xFEE0);
    return '-';
  });
}

/** 在 fold 後的字串找位置，換掉原文同一段。ranges: [start, end, label] */
function replaceRanges(text, ranges) {
  if (!ranges.length) return text;
  ranges.sort((a, b) => a[0] - b[0]);
  let out = ''; let pos = 0;
  for (const [start, end, label] of ranges) {
    if (start < pos) continue;
    out += text.slice(pos, start) + label;
    pos = end;
  }
  return out + text.slice(pos);
}

// ──────────────────────────────────────────────
// 金鑰
// ──────────────────────────────────────────────
// 規則都要求「像真的金鑰」（有固定開頭、夠長、含數字），一般句子和商品網址不會中。
const SECRET_PATTERNS = [
  ['api_key', /(?<![A-Za-z0-9])sk-(?:proj|ant|or|svcacct|admin)-[A-Za-z0-9_-]{16,}/g],
  ['api_key', /(?<![A-Za-z0-9])sk-(?=[A-Za-z]*\d)[A-Za-z0-9]{20,}/g],
  ['payment_key', /(?<![A-Za-z0-9])[sr]k_(?:live|test)_[A-Za-z0-9]{16,}/g],
  ['github_token', /(?<![A-Za-z0-9])(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})/g],
  ['gitlab_token', /(?<![A-Za-z0-9])glpat-[A-Za-z0-9_-]{20,}/g],
  ['aws_key', /(?<![A-Za-z0-9])A(?:KI|SI)A[A-Z0-9]{16}(?![A-Za-z0-9])/g],
  ['google_key', /(?<![A-Za-z0-9])AIza[A-Za-z0-9_-]{35}/g],
  ['slack_token', /(?<![A-Za-z0-9])xox[abeoprs]-[A-Za-z0-9-]{20,}/g],
  ['supabase_key', /(?<![A-Za-z0-9])sb_secret_[A-Za-z0-9_-]{20,}/g],
  ['telegram_token', /(?<![A-Za-z0-9])\d{8,10}:[A-Za-z0-9_-]{35}(?![A-Za-z0-9_-])/g],
  ['bearer_token', /\bBearer\s+(?=[A-Za-z_.~+/-]*\d)[A-Za-z0-9_.~+/-]{20,}=*/gi],
  ['jwt', /(?<![A-Za-z0-9])eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g],
  ['line_token', /(?<![A-Za-z0-9+/])[A-Za-z0-9+/]{120,}={1,2}/g],
  ['private_key', /-----BEGIN [A-Z ]{0,20}PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]{0,20}PRIVATE KEY-----|$)/g],
];

function secretRanges(text) {
  const n = fold(text);
  const out = [];
  for (const [type, re] of SECRET_PATTERNS) {
    for (const m of n.matchAll(re)) out.push([m.index, m.index + m[0].length, '[已遮蔽：金鑰]', type]);
  }
  return out;
}

/**
 * @param {string} text
 * @returns {{ found: boolean, type?: string }}
 */
export function detectSecret(text) {
  if (typeof text !== 'string' || !text) return { found: false };
  const hit = secretRanges(text)[0];
  return hit ? { found: true, type: hit[3] } : { found: false };
}

export function redactSecrets(text) {
  return typeof text === 'string' ? replaceRanges(text, secretRanges(text)) : text;
}

/** 金鑰警告文字（LINE 與網頁客服共用；英文訪客用 EN）。 */
export const SECRET_WARNING =
  '請立刻把這把金鑰作廢，不要再貼出來。' +
  '金鑰一旦外流，要盡快到發行服務撤銷它，才能防止被盜用。';
export const SECRET_WARNING_EN =
  'Your message seems to contain an API key or access token. Please revoke it now at the service that issued it, and do not paste it again.';

// ──────────────────────────────────────────────
// 身分證、信用卡
// ──────────────────────────────────────────────
// 各發卡組織的開頭與長度；要同時符合開頭、長度、Luhn 才算卡號。
const CARD_RULES = [
  [/^4/, [16, 19, 13]], [/^(?:5[1-5]|2[2-7])/, [16]], [/^3[47]/, [15]],
  [/^3(?:0|6|8|9)/, [14]], [/^35/, [16]], [/^6/, [16, 19]],
];

// 前面寫明是訂單、發票這類編號，而且沒提到卡：不當成卡號（16 碼流水號有一成會剛好通過 Luhn）。
const ORDER_HINT = /(?:訂單|單號|編號|序號|交易|物流|貨號|發票|order|invoice|tracking)[^0-9]{0,8}$/i;
const CARD_HINT = /卡|card|visa|master|jcb|amex/i;
const INVOICE_HINT = /(?:發票|收據|invoice|receipt)[^0-9A-Za-z]{0,8}$/i;
const before = (n, at, len = 16) => n.slice(Math.max(0, at - len), at);

/** 一串「數字＋空格／連字號／點／斜線／底線」裡找卡號；後面接著有效期限或安全碼也找得到。 */
function cardRanges(n) {
  const out = [];
  // 前面緊接英文字通常是編號（例如訂單 TB…），只有 visa、card 這類字後面才算卡號。
  for (const run of n.matchAll(/(?:(?<![A-Za-z0-9])|(?<=visa|card|jcb|amex|master))\d(?:[\s./_-]{0,3}\d){12,}/gi)) {
    const at = [];   // 每個數字在原文的位置
    for (let i = 0; i < run[0].length; i++) if (/\d/.test(run[0][i])) at.push(run.index + i);
    for (let i = 0; i + 13 <= at.length; i++) {
      if (i > 0 && at[i] === at[i - 1] + 1) continue;            // 只從一組數字的開頭開始
      const head = n[at[i]] + n[at[i + 1]];
      const lengths = CARD_RULES.find(([re]) => re.test(head))?.[1] || [];
      for (const len of lengths) {
        const last = i + len - 1;
        if (last >= at.length) continue;
        if (last + 1 < at.length && at[last + 1] === at[last] + 1) continue;   // 要剛好停在一組數字的結尾
        const digits = at.slice(i, last + 1).map(p => n[p]).join('');
        if (_looksLikeSafe(digits) || !_luhn(digits)) continue;
        const lead = before(n, at[i]);
        if (ORDER_HINT.test(lead) && !CARD_HINT.test(lead)) continue;
        out.push([at[i], at[last] + 1, '[已遮蔽：付款資訊]']);
        i = last;
        break;
      }
    }
  }
  return out;
}

/** 遮身分證／居留證號與信用卡號。沒有命中就原樣回傳。 */
export function maskPII(text) {
  if (typeof text !== 'string') return text;
  const n = fold(text);
  const ranges = cardRanges(n);
  // 身分證 [字母][1289]＋8 碼（中間可有空格或連字號）；舊式居留證 [字母][A-D]＋8 碼。前面緊接「ID」也算。
  for (const m of n.matchAll(/(?:(?<![A-Za-z0-9])|(?<=id))[A-Za-z][ -]?(?:[1289](?:[ -]?\d){8}|[A-D]\d{8})(?!\d)/gi)) {
    // 兩個字母＋8 碼跟發票號碼同一個樣子：前面寫明是發票就不遮。
    if (/^[A-Za-z][ -]?[A-Za-z]/.test(m[0]) && INVOICE_HINT.test(before(n, m.index))) continue;
    ranges.push([m.index, m.index + m[0].length, '[已遮蔽：身分證]']);
  }
  return replaceRanges(text, ranges);
}

// ──────────────────────────────────────────────
// 送 AI 前：電話、Email、LINE ID、姓名
// ──────────────────────────────────────────────
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g;
const PHONES = [
  /(?<![\d])(?:(?:\+|00)?886[ .-]{0,2}\(?0?\)?|0)[ .-]?9(?:[ .-]{0,2}\d){8}(?!\d)/g,                           // 手機
  /(?<![\d])\(?09\d{2}\)?(?:\s?[-/_*.,、]\s?|\s)?\d{3}(?:\s?[-/_*.,、]\s?|\s)?\d{3}(?!\d)/g,                  // 手機：括號、斜線、底線等分隔（只認 4-3-3，日期不會中）
  /(?<![\d])(?:(?:\+|00)?886[ .-]{0,2}\(?0?\)?[ .-]?|\(?0)[2-8](?:[ .()-]{0,2}\d){7,8}(?!\d)/g,              // 市話
  /(?<![\d])\+\d{1,3}(?:[ .()-]{0,2}\d){7,12}(?!\d)/g,                                                         // 其他國碼
  /(?<![\dA-Za-z-])(?:\+?1[ .-]?)?(?:\([2-9]\d{2}\)[ .-]?|[2-9]\d{2}[ .-])\d{3}[ .-]\d{4}(?!\d)/g,              // 美加：沒有加號的 3-3-4（一定要有分隔）
];
// 沒有區碼的市話：8 碼容易跟日期、統編撞，前面有「電話」這類字才算。
const LOCAL_PHONES = [
  /((?:電話|市話|專線|tel|phone)[^\d\n]{0,6})(\d{4}[ -]?\d{4})(?!\d)/gi,
];
const LINE_IDS = [
  /(LINE\s*(?:(?:ID|帳號)\s*(?:是|為|[:=])?|[:=])\s*)(@?[A-Za-z0-9][\w.-]{3,})/gi,
];
const SURNAME = '(?:歐陽|司馬|諸葛|上官|張簡|范姜|[陳林黃張李王吳劉蔡楊許鄭謝洪郭邱曾廖賴徐周葉蘇莊呂江何蕭羅高潘簡朱鍾游彭詹胡施沈余盧梁趙顏柯翁魏孫戴范方宋鄧杜傅侯曹薛丁卓馬董溫唐藍石蔣田康鄒白涂尤巫韓龔嚴袁黎童阮姚倪湯汪俞章夏])';
const NAMES = [
  new RegExp(`((?:我叫做?|我的名字(?:是|叫)|名字(?:是|叫)|本名|姓名(?:是|[:])?|聯絡人(?:是|[:])?|稱呼我|叫我|我是)\\s*)(${SURNAME}[\\u4e00-\\u9fff]{1,2})(?=$|[\\s,.!?;:、。()想要的請，]|電話|手機|信箱)`, 'g'),
  new RegExp(`((?:我叫做?|我的名字(?:是|叫)|名字(?:是|叫)|稱呼我|叫我)\\s*)([小阿][\\u4e00-\\u9fff])(?=$|[\\s,.!?;:、。()想要的請，])`, 'g'),
  new RegExp(`((?:我姓|敝姓|本人姓|小姓|免貴姓)\\s*)(${SURNAME})`, 'g'),
  new RegExp(`()(${SURNAME}[\\u4e00-\\u9fff]{0,2})(?=先生|小姐|女士|太太)`, 'g'),
  /((?:my name is|my name's)\s+)([A-Z][A-Za-z'-]+(?:\s+[A-Z][A-Za-z'-]+){0,2})/gi,
];
// 我們自己公開的聯絡方式不遮，AI 才答得出「你們電話幾號」。
const isOwnContact = v => {
  const d = v.replace(/\D/g, '').replace(/^8860?/, '0');
  return d === '0908898903' || /@thinkbigtw\.com$/i.test(v);
};

/**
 * 送進 AI 前的最後一道遮蔽（含第一層，重複做也安全）。
 * @param {string} text
 * @param {{ names?: boolean }} [opts] names:false＝不遮姓名（擬稿示範用，不然「寫信給王小姐」會寫不出來）
 */
export function maskForAI(text, { names = true } = {}) {
  if (typeof text !== 'string') return text;
  let out = maskPII(redactSecrets(text));
  const pass = (re, label, group = 0) => {
    const ranges = [];
    for (const m of fold(out).matchAll(re)) {
      const start = m.index + (group ? m[1].length : 0);
      const value = group ? m[2] : m[0];
      if (!isOwnContact(value)) ranges.push([start, start + value.length, label]);
    }
    out = replaceRanges(out, ranges);
  };
  pass(EMAIL, '[客人已留 Email]');
  for (const re of PHONES) pass(re, '[客人已留電話]');
  for (const re of LOCAL_PHONES) pass(re, '[客人已留電話]', 2);
  for (const re of LINE_IDS) pass(re, '[客人已留 LINE ID]', 2);
  if (names) for (const re of NAMES) pass(re, '[姓名]', 2);
  return out;
}

/** 系統提示不動，其餘每一則（含歷史）都遮。不改到傳入的陣列。 */
export function maskMessagesForAI(messages, opts) {
  return messages.map(m => m.role === 'system' ? m : { ...m, content: maskForAI(m.content, opts) });
}

// ──────────────────────────────────────────────
// 報告：只留聯絡方式，不留逐字稿
// ──────────────────────────────────────────────

/**
 * 從客人說的話裡找出聯絡方式（電話、Email、LINE ID、自報的稱呼）。只看 role === 'user'。
 * @returns {{ phones: string[], emails: string[], lineIds: string[], names: string[] }}
 */
export function extractContacts(messages) {
  const found = { phones: [], emails: [], lineIds: [], names: [] };
  const add = (list, v) => { v = v.trim().slice(0, 80); if (v && !isOwnContact(v) && !list.includes(v) && list.length < 5) list.push(v); };
  for (const m of Array.isArray(messages) ? messages : []) {
    if (!m || m.role !== 'user' || typeof m.content !== 'string') continue;
    let n = fold(maskPII(redactSecrets(m.content)));
    const take = (re, list, group = 0) => {
      const ranges = [];
      for (const x of n.matchAll(re)) {
        const start = x.index + (group ? x[1].length : 0);
        const value = group ? x[2] : x[0];
        add(list, value);
        ranges.push([start, start + value.length, ' ']);
      }
      n = replaceRanges(n, ranges);   // 找到的先拿掉，同一段不會被下一條規則再算一次
    };
    take(EMAIL, found.emails);
    for (const re of PHONES) take(re, found.phones);
    for (const re of LOCAL_PHONES) take(re, found.phones, 2);
    for (const re of LINE_IDS) take(re, found.lineIds, 2);
    for (const re of NAMES) take(re, found.names, 2);
  }
  return found;
}

/**
 * 給真人看的報告只放這一張「聯絡方式」，不放對話逐字稿（隱私頁：不保存聊天逐字稿）。
 * 沒留聯絡方式就回空陣列。格式沿用 [{ role, content }]，資料庫欄位與本機轉送程式不用改。
 */
export function contactCard(messages) {
  const c = extractContacts(messages);
  const parts = [];
  if (c.names.length) parts.push('稱呼 ' + c.names.join('、'));
  if (c.phones.length) parts.push('電話 ' + c.phones.join('、'));
  if (c.emails.length) parts.push('Email ' + c.emails.join('、'));
  if (c.lineIds.length) parts.push('LINE ID ' + c.lineIds.join('、'));
  if (!parts.length) return [];
  return [{ role: 'user', content: '客人留下的聯絡方式（系統從對話擷取；對話逐字稿不保存）：' + parts.join('；') }];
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
