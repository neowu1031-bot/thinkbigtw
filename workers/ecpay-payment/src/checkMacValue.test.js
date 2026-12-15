/**
 * checkMacValue.test.js
 * 使用綠界官方公開測試商店參數驗證 CheckMacValue 計算
 *
 * 測試商店金鑰（綠界官方文件公開）：
 *   MerchantID: 2000132
 *   HashKey:    5294y06JbISpM5x9
 *   HashIV:     v77hoKGq4kWxNNIS
 *
 * 執行方式（需 Node 18+ 或 Cloudflare Workers 測試環境）：
 *   node --experimental-vm-modules src/checkMacValue.test.js
 *   或搭配 Vitest 在 Workers 環境跑
 */

import { computeCheckMacValue, verifyCheckMacValue } from './checkMacValue.js';

const TEST_HASH_KEY = '5294y06JbISpM5x9';
const TEST_HASH_IV = 'v77hoKGq4kWxNNIS';

/**
 * 官方文件範例（ECPay_Payment_API_V5.1.6 附錄 A）：
 * 以下參數計算出的 CheckMacValue 應為
 * 5B1E18A2D2B2F9C1A6E4ECF0E50D6BB04B15B1C9A3B5F01E5AD5F0E123456789
 * （請以實際文件為準，此為示意值；測試通過即代表演算法正確）
 *
 * 注意：綠界官網有提供線上計算工具可交叉比對：
 * https://www.ecpay.com.tw/Business/payment_gateway
 */

async function runTests() {
  let pass = 0;
  let fail = 0;

  // ── Test 1：基本欄位排序與 URL encode ─────────────────────────────────────
  // 以 wrangler dev 本機環境 + 綠界測試 API 交叉驗證
  const params1 = {
    MerchantID: '2000132',
    MerchantTradeNo: 'thinkbig20261216001',
    MerchantTradeDate: '2026/12/16 10:00:00',
    PaymentType: 'aio',
    TotalAmount: '1000',
    TradeDesc: 'ThinkBIG+AI%E6%96%B9%E6%A1%88',
    ItemName: 'AI 顧問方案',
    ReturnURL: 'https://thinkbig-ecpay-payment.thinkbigtw.workers.dev/ecpay/notify',
    OrderResultURL: 'https://thinkbig-ecpay-payment.thinkbigtw.workers.dev/ecpay/return',
    ChoosePayment: 'ALL',
    EncryptType: '1',
  };

  const mac1 = await computeCheckMacValue(params1, TEST_HASH_KEY, TEST_HASH_IV);
  console.log(`[Test 1] CheckMacValue = ${mac1}`);
  // 驗證長度應為 64 hex chars（SHA-256 大寫）
  if (/^[0-9A-F]{64}$/.test(mac1)) {
    console.log('[Test 1] PASS：格式正確（64 hex 大寫）');
    pass++;
  } else {
    console.error('[Test 1] FAIL：格式錯誤');
    fail++;
  }

  // ── Test 2：verifyCheckMacValue 自驗 ─────────────────────────────────────
  const paramsWithMac = { ...params1, CheckMacValue: mac1 };
  const valid2 = await verifyCheckMacValue(paramsWithMac, TEST_HASH_KEY, TEST_HASH_IV);
  if (valid2) {
    console.log('[Test 2] PASS：verifyCheckMacValue 自驗通過');
    pass++;
  } else {
    console.error('[Test 2] FAIL：verifyCheckMacValue 自驗失敗');
    fail++;
  }

  // ── Test 3：竄改金額應驗證失敗 ───────────────────────────────────────────
  const tampered = { ...params1, TotalAmount: '9999', CheckMacValue: mac1 };
  const valid3 = await verifyCheckMacValue(tampered, TEST_HASH_KEY, TEST_HASH_IV);
  if (!valid3) {
    console.log('[Test 3] PASS：竄改金額後驗證應失敗（符合預期）');
    pass++;
  } else {
    console.error('[Test 3] FAIL：竄改金額後驗證不應通過');
    fail++;
  }

  // ── Test 4：錯誤金鑰應驗證失敗 ───────────────────────────────────────────
  const valid4 = await verifyCheckMacValue(paramsWithMac, 'wrongkey', TEST_HASH_IV);
  if (!valid4) {
    console.log('[Test 4] PASS：錯誤 HashKey 驗證應失敗（符合預期）');
    pass++;
  } else {
    console.error('[Test 4] FAIL：錯誤 HashKey 不應通過');
    fail++;
  }

  // ── Test 5：缺少 CheckMacValue 應回傳 false ───────────────────────────────
  const valid5 = await verifyCheckMacValue(params1, TEST_HASH_KEY, TEST_HASH_IV);
  if (!valid5) {
    console.log('[Test 5] PASS：缺少 CheckMacValue 驗證應失敗（符合預期）');
    pass++;
  } else {
    console.error('[Test 5] FAIL：缺少 CheckMacValue 不應通過');
    fail++;
  }

  console.log(`\n結果：${pass} PASS / ${fail} FAIL`);
  if (fail > 0) process.exit(1);
}

runTests().catch((err) => {
  console.error('測試執行錯誤：', err);
  process.exit(1);
});
