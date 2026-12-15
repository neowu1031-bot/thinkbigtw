/**
 * amego.js
 * 光貿 Amego 電子發票介面（預留介面，待 NEO 申請後補實作）
 *
 * 文件參考：Amego HTTPS API，MD5 簽章
 * 簽章：md5(JSON.stringify(data) + time + APP_KEY)
 *
 * 目前此模組只提供介面定義，issueInvoice 會 log 並回傳 { stub: true }
 * 正式上線前在 TODO 標記處補入 Amego endpoint 和完整欄位
 */

/**
 * 開立發票（預留介面）
 *
 * @param {Object} opts
 * @param {string} opts.tradeNo         我方訂單編號（MerchantTradeNo）
 * @param {number} opts.amount          訂單金額（整數，元）
 * @param {string} opts.buyerEmail      買方 email
 * @param {string} opts.buyerName       買方姓名（B2C 可填「客戶」）
 * @param {string} opts.itemName        品項名稱
 * @param {string} opts.appKey          Amego APP Key（來自 env）
 * @param {string} opts.appSecret       Amego APP Secret（來自 env）
 * @returns {Promise<{ stub: boolean, tradeNo: string } | { invoiceNo: string, randomCode: string }>}
 */
export async function issueInvoice({ tradeNo, amount, buyerEmail, buyerName, itemName, appKey, appSecret }) {
  if (!appKey || !appSecret) {
    // 金鑰未設定時不擋主流程，只記 log
    console.warn(`[amego] AMEGO_APP_KEY / AMEGO_APP_SECRET 未設定，跳過開票 tradeNo=${tradeNo}`);
    return { stub: true, tradeNo };
  }

  // TODO: 補 Amego 正式 API endpoint 與完整欄位
  // 參考文件：https://www.amego.com.tw/developer（申請後取得）
  //
  // const time = Math.floor(Date.now() / 1000).toString();
  // const data = {
  //   MerchantID: '...',      // 光貿廠商編號
  //   RelateNumber: tradeNo,
  //   CustomerEmail: buyerEmail,
  //   CustomerName: buyerName,
  //   SalesAmount: amount,
  //   ItemName: itemName,
  //   ItemCount: '1',
  //   ItemUnit: '式',
  //   ItemPrice: amount.toString(),
  //   ItemTaxType: '1',       // 1=應稅
  //   TaxType: '1',
  //   TaxRate: '5',
  //   TaxAmount: Math.round(amount * 5 / 105).toString(),
  //   ItemAmount: amount.toString(),
  //   InvType: '07',          // 07=一般稅額
  //   vat: '1',
  // };
  // const sign = md5(JSON.stringify(data) + time + appKey); // Web Crypto 無原生 MD5，需 polyfill
  // const resp = await fetch('https://AMEGO_ENDPOINT/B2CInvoice/Issue', {
  //   method: 'POST',
  //   headers: { 'Content-Type': 'application/json' },
  //   body: JSON.stringify({ ...data, TimeStamp: time, CheckMacValue: sign }),
  // });
  // const result = await resp.json();
  // return { invoiceNo: result.InvoiceNo, randomCode: result.RandomNumber };

  console.warn(`[amego] stub 模式，tradeNo=${tradeNo} amount=${amount}`);
  return { stub: true, tradeNo };
}
