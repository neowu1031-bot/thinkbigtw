/**
 * reply-tidy.js — 回覆送給客人之前的最後整理（官網客服、LINE、體驗頁共用）。
 *
 *   stripMaskLabels()  AI 有時會把遮蔽記號照念出來（「您好 [姓名]」）。記號一律不給客人看，拿掉後句子要通順。
 *   stripEmoji()       公司規定對外不放表情符號。只拿表情符號，標點、中文、數字、©®™ 都不動。
 *   tidyReply()        兩個都做。
 *
 * 只處理固定樣式，不呼叫模型。
 */

const OPEN = '[\\[［【〔]';
const CLOSE = '[\\]］】〕](?!\\()';   // 後面接 ( 的是 Markdown 連結，不動
// 模型有時把方括號改成圓括號；只有中文記號才認，英文的 (name) 是一般寫法
const ROUND = /[（(]\s*(姓名|客人已留[^）)\n]{0,12}|已遮蔽[^）)\n]{0,8})\s*[）)]/g;
// 記號種類（input-mask.js 的中文記號，加上模型可能自己翻成的英文）
const NAME_WORDS = "姓名|name|customer(?:'s)? name|your name";
const PHONE_WORDS = "客人已留\\s*電話|客戶已留\\s*電話|phone(?: number)?|customer(?:'s)? phone(?: number)?";
const EMAIL_WORDS = "客人已留\\s*e-?mail|客戶已留\\s*e-?mail|e-?mail(?: address)?|customer(?:'s)? e-?mail(?: address)?";
const LINE_WORDS = "客人已留\\s*LINE\\s*ID|客戶已留\\s*LINE\\s*ID|LINE\\s*ID|customer(?:'s)? LINE\\s*ID";
const SECRET_WORDS = '已遮蔽\\s*[：:]?\\s*(?:金鑰|身分證|付款資訊)?|redacted[^\\]］】〕\\n]{0,24}|masked[^\\]］】〕\\n]{0,24}';
const label = (words, pad = '') => new RegExp(`${pad}${OPEN}\\s*(?:${words})\\s*${CLOSE}${pad}`, 'gi');
const HONORIFIC = '(?:先生|小姐|女士|太太)';
const CJK = /[\u3400-\u9fff]/;

/**
 * 拿掉遮蔽記號。稱呼類直接拿掉或改成「您」；聯絡方式改成「您留的電話」這種說法。
 * @param {string} text
 * @returns {string}
 */
export function stripMaskLabels(text) {
  if (typeof text !== 'string' || !text) return text;
  const original = text;
  text = text.replace(ROUND, '[$1]');
  const N = `${OPEN}\\s*(?:${NAME_WORDS})\\s*${CLOSE}`;
  const ANY = new RegExp(`${OPEN}\\s*(?:${[NAME_WORDS, LINE_WORDS, PHONE_WORDS, EMAIL_WORDS, SECRET_WORDS].join('|')})\\s*${CLOSE}`, 'gi');
  if (!ANY.test(text)) return original;
  // 記號本身是中文，判斷回覆語言時要先拿掉
  const zh = CJK.test(text.replace(ANY, ''));
  const pad = zh ? '[ \\t]*' : '';   // 中文句子裡，記號前後的空白一起收掉
  let out = text;
  // 「您好 [姓名]，」「Hi [Name],」「[姓名]先生您好」→ 只留招呼語
  out = out.replace(new RegExp(`(您好|你好|妳好|嗨|哈囉|早安|午安|晚安|hi|hello|hey|dear)[ \\t,，]*${N}\\s*${HONORIFIC}?`, 'gi'), '$1');
  out = out.replace(new RegExp(`${N}\\s*${HONORIFIC}?[ \\t,，]*(您好|你好|妳好)`, 'gi'), '$1');
  // 句子中間的稱呼：中文改「您」，英文直接拿掉（連同前面的逗號）
  out = zh
    ? out.replace(new RegExp(`[ \\t]*${N}\\s*${HONORIFIC}?[ \\t]*`, 'gi'), '您')
    : out.replace(new RegExp(`[ \\t]*,?[ \\t]*${N}`, 'gi'), '');
  out = out.replace(label(LINE_WORDS, pad), zh ? '您留的 LINE ID' : 'the LINE ID you provided');
  out = out.replace(label(PHONE_WORDS, pad), zh ? '您留的電話' : 'the phone number you provided');
  out = out.replace(label(EMAIL_WORDS, pad), zh ? '您留的 Email' : 'the email address you provided');
  out = out.replace(label(SECRET_WORDS, pad), zh ? '您提供的資料' : 'the information you provided');
  return out
    .replace(/您[ \t]*您/g, '您')
    .replace(/您留的您留的/g, '您留的')
    .replace(/(您留的 (?:Email|LINE ID))(?=[\u3400-\u9fff])/g, '$1 ')
    .replace(/[ \t]+([，。！？、：；,.!?;:])/g, '$1')
    .replace(/([，、,])\s*(?=[，。！？,.!?])/g, '')
    .replace(/^[ \t]*[，、,][ \t]*/gm, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/[ \t]+$/gm, '')
    .trim();
}

// 表情符號：圖形符號、國旗、膚色、變體選擇符、連接符、鍵帽。©®™ 是一般符號，留著。
const EMOJI = /(?![©®™])[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}\u{E0020}-\u{E007F}\uFE0F\u200D\u20E3]/gu;

/**
 * 拿掉表情符號，不動其他字。
 * @param {string} text
 * @returns {string}
 */
export function stripEmoji(text) {
  if (typeof text !== 'string' || !text) return text;
  const out = text.replace(EMOJI, '');
  if (out === text) return text;
  return out
    .replace(/[ \t]+([，。！？、：；,.!?;:～~])/g, '$1')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/[ \t]+$/gm, '')
    .replace(/^[ \t]+/gm, '')
    .trim();
}

/** 回覆送出前：記號不外露、不放表情符號。 */
export function tidyReply(text) {
  return stripEmoji(stripMaskLabels(text));
}
