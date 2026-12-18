/**
 * checkMacValue.js
 * 綠界 ECPay CheckMacValue 計算與驗證
 *
 * 演算法（官方文件 ECPay_Payment_API_V5.1.6）：
 * 1. 取所有參數（排除 CheckMacValue 本身），依 key 名稱 ASCII 升冪排序
 * 2. 組成 HashKey=<HashKey>&key1=val1&...&HashIV=<HashIV>
 * 3. URL encode（ECPay 自訂規則：encodeURIComponent 後把 %20→+，把 !→%21 …等還原）
 * 4. 全轉小寫
 * 5. SHA-256
 * 6. 全轉大寫
 *
 * 使用 Web Crypto API（Cloudflare Workers 內建）
 */

/**
 * ECPay 自訂 URL encode
 * 規則：先 encodeURIComponent，再把下列字元還原，空格改成 +
 * 還原清單來自綠界官方 PHP SDK UrlEncode() 方法
 */
function ecpayUrlEncode(str) {
  return encodeURIComponent(str)
    .replace(/%20/g, '+')
    .replace(/%21/g, '!')
    .replace(/%27/g, "'")
    .replace(/%28/g, '(')
    .replace(/%29/g, ')')
    .replace(/%2A/g, '*')
    .replace(/%7E/g, '~');
}

/**
 * 計算 CheckMacValue
 * @param {Object} params  付款參數（不含 CheckMacValue）
 * @param {string} hashKey 綠界 HashKey
 * @param {string} hashIV  綠界 HashIV
 * @returns {Promise<string>} 大寫 SHA-256 hex
 */
export async function computeCheckMacValue(params, hashKey, hashIV) {
  // 1. 排序
  const sortedKeys = Object.keys(params).sort((a, b) =>
    a.toLowerCase().localeCompare(b.toLowerCase())
  );

  // 2. 組字串
  const raw = [
    `HashKey=${hashKey}`,
    ...sortedKeys.map((k) => `${k}=${params[k]}`),
    `HashIV=${hashIV}`,
  ].join('&');

  // 3. URL encode
  const encoded = ecpayUrlEncode(raw).toLowerCase();

  // 4. SHA-256（Web Crypto）
  const msgBuffer = new TextEncoder().encode(encoded);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
}

/**
 * 驗證綠界通知中的 CheckMacValue
 * @param {Object} notifyParams 綠界 POST 過來的全部欄位（含 CheckMacValue）
 * @param {string} hashKey
 * @param {string} hashIV
 * @returns {Promise<boolean>}
 */
export async function verifyCheckMacValue(notifyParams, hashKey, hashIV) {
  const { CheckMacValue, ...rest } = notifyParams;
  if (!CheckMacValue) return false;
  const expected = await computeCheckMacValue(rest, hashKey, hashIV);
  return expected === CheckMacValue.toUpperCase();
}
