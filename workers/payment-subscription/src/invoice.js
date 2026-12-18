/**
 * invoice.js — 光貿 Amego 電子發票介面（STUB）
 *
 * 發票資格核准、拿到光貿 API 文件與金鑰後，在 amegoProvider.issue 內實作。
 * 介面固定：issue(ledgerEntry) → { status: 'stub'|'issued'|'failed', invoiceNo?, randomCode?, error? }
 * 目前不發任何網路請求、不讀金鑰。
 *
 * 呼叫時機：notify 確認扣款成功、記帳完成後呼叫一次；結果回寫到 ledger.invoice。
 * 冪等：同一筆 tradeNo 已有 invoice.status==='issued' 就不再呼叫。
 */

export const amegoProvider = {
  name: 'amego',
  implemented: false,
  /**
   * @param {object} entry  ledger 紀錄（見 index.js recordCharge）
   * @param {object} env    之後會用到 AMEGO_APP_KEY / AMEGO_APP_SECRET / AMEGO_API_URL
   */
  async issue(entry /* , env */) {
    return { status: 'stub', relateNumber: entry.tradeNo, amount: entry.amount };
  },
};
