/**
 * thinkbig-ecpay-payment Worker
 * 綠界 ECPay 金流整合
 *
 * 端點：
 *   POST /ecpay/create   → 建立訂單，回傳 HTML auto-submit form（導向綠界結帳頁）
 *   POST /ecpay/notify   → 接收綠界付款結果通知（server-to-server），驗簽、冪等入帳、開票
 *   GET  /ecpay/return   → 買家付款後導回頁（僅展示，不做業務處理）
 *   GET  /ecpay/health   → 存活確認
 *
 * 環境變數（全部走 Cloudflare Secrets，不進 git）：
 *   ECPAY_MERCHANT_ID   綠界廠商編號
 *   ECPAY_HASH_KEY      綠界 HashKey
 *   ECPAY_HASH_IV       綠界 HashIV
 *   ECPAY_PAYMENT_URL   結帳 URL（wrangler.toml vars，測試 vs 正式）
 *   AMEGO_APP_KEY       光貿 Amego APP Key（預留，開票用）
 *   AMEGO_APP_SECRET    光貿 Amego APP Secret（預留）
 *
 * KV Bindings：
 *   PAYMENT_IDEMPOTENCY  冪等 KV，key = MerchantTradeNo，value = "paid" | "failed"
 *
 * 測試商店參數（綠界官方公開）：
 *   MerchantID: 2000132
 *   HashKey:    5294y06JbISpM5x9
 *   HashIV:     v77hoKGq4kWxNNIS
 *   Payment URL: https://payment-stage.ecpay.com.tw/Checkout/Index
 */

import { computeCheckMacValue, verifyCheckMacValue } from './checkMacValue.js';
import { issueInvoice } from './amego.js';

// CORS：只接受 thinkbigtw.com 和測試來源（localhost）
const ALLOWED_ORIGINS = [
  'https://thinkbigtw.com',
  'https://www.thinkbigtw.com',
  'http://localhost:8788',
  'http://localhost:3000',
];

function corsHeaders(origin) {
  const allow = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
}

// ─── 工具 ────────────────────────────────────────────────────────────────────

/** 格式化台灣時間給綠界（yyyyMMddHHmmss） */
function tradeDate() {
  const now = new Date(Date.now() + 8 * 3600 * 1000); // UTC+8
  const pad = (n) => String(n).padStart(2, '0');
  return (
    `${now.getUTCFullYear()}/${pad(now.getUTCMonth() + 1)}/${pad(now.getUTCDate())} ` +
    `${pad(now.getUTCHours())}:${pad(now.getUTCMinutes())}:${pad(now.getUTCSeconds())}`
  );
}

/** 解析 application/x-www-form-urlencoded */
function parseFormBody(body) {
  const params = {};
  for (const [k, v] of new URLSearchParams(body)) {
    params[k] = v;
  }
  return params;
}

/** HTML auto-submit form，把買家導向綠界結帳頁 */
function buildAutoSubmitForm(paymentUrl, params) {
  const inputs = Object.entries(params)
    .map(([k, v]) => `<input type="hidden" name="${k}" value="${v.replace(/"/g, '&quot;')}">`)
    .join('\n    ');

  return `<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><title>正在前往付款頁面…</title></head>
<body>
  <form id="f" method="POST" action="${paymentUrl}">
    ${inputs}
  </form>
  <script>document.getElementById('f').submit();</script>
  <noscript><p>請<a href="javascript:document.getElementById('f').submit()">點此前往付款</a></noscript>
</body>
</html>`;
}

// ─── 路由 ─────────────────────────────────────────────────────────────────────

/**
 * POST /ecpay/create
 * 請求 body（JSON）：
 *   { tradeNo, amount, itemName, tradeDesc, buyerEmail }
 *
 * 回傳 HTML（Content-Type: text/html），瀏覽器會自動 POST 到綠界
 */
async function handleCreate(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: '請求格式錯誤，需 JSON' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { tradeNo, amount, itemName, tradeDesc, buyerEmail } = body;
  if (!tradeNo || !amount || !itemName) {
    return new Response(JSON.stringify({ error: '缺少必要欄位：tradeNo, amount, itemName' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (typeof amount !== 'number' || amount <= 0 || !Number.isInteger(amount)) {
    return new Response(JSON.stringify({ error: 'amount 必須為正整數（新台幣元）' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const merchantId = env.ECPAY_MERCHANT_ID;
  const hashKey = env.ECPAY_HASH_KEY;
  const hashIV = env.ECPAY_HASH_IV;

  if (!merchantId || !hashKey || !hashIV) {
    return new Response(JSON.stringify({ error: '金流金鑰未設定，請聯絡管理員' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  // 決定 ReturnURL 和 OrderResultURL
  const origin = new URL(request.url).origin;
  const returnUrl = `${origin}/ecpay/return`;
  const notifyUrl = `${origin}/ecpay/notify`;

  const params = {
    MerchantID: merchantId,
    MerchantTradeNo: tradeNo,          // 廠商訂單編號，唯一
    MerchantTradeDate: tradeDate(),
    PaymentType: 'aio',
    TotalAmount: String(amount),
    TradeDesc: encodeURIComponent(tradeDesc || itemName),
    ItemName: itemName,
    ReturnURL: notifyUrl,              // server-to-server 通知
    OrderResultURL: returnUrl,         // 買家完成後導回
    ChoosePayment: 'ALL',
    EncryptType: '1',
  };

  if (buyerEmail) {
    params.Email = buyerEmail;
  }

  params.CheckMacValue = await computeCheckMacValue(params, hashKey, hashIV);

  const html = buildAutoSubmitForm(env.ECPAY_PAYMENT_URL, params);
  return new Response(html, {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}

/**
 * POST /ecpay/notify
 * 綠界 server-to-server 付款結果通知
 * 必須回傳純文字 "1|OK" 表示收到
 */
async function handleNotify(request, env, ctx) {
  const rawBody = await request.text();
  const params = parseFormBody(rawBody);

  const merchantId = env.ECPAY_MERCHANT_ID;
  const hashKey = env.ECPAY_HASH_KEY;
  const hashIV = env.ECPAY_HASH_IV;

  if (!merchantId || !hashKey || !hashIV) {
    console.error('[notify] 金鑰未設定');
    return new Response('0|MISSING_KEYS', { status: 500, headers: { 'Content-Type': 'text/plain' } });
  }

  // 1. 驗簽
  const valid = await verifyCheckMacValue(params, hashKey, hashIV);
  if (!valid) {
    console.warn('[notify] CheckMacValue 驗證失敗', JSON.stringify(params));
    return new Response('0|INVALID_SIGNATURE', { status: 400, headers: { 'Content-Type': 'text/plain' } });
  }

  const tradeNo = params.MerchantTradeNo;
  const rtnCode = params.RtnCode; // "1" = 付款成功
  const paymentDate = params.PaymentDate || '';

  // 2. 冪等檢查（KV）
  const kvKey = `notify:${tradeNo}`;
  const existing = await env.PAYMENT_IDEMPOTENCY.get(kvKey);
  if (existing) {
    console.log(`[notify] 重複通知，略過 tradeNo=${tradeNo} existing=${existing}`);
    return new Response('1|OK', { status: 200, headers: { 'Content-Type': 'text/plain' } });
  }

  // 3. 標記（先存 KV，再做後續業務，防止重複）
  //    TTL 設 7 天（604800 秒），足以覆蓋綠界 72 小時重發窗口
  const statusValue = rtnCode === '1' ? 'paid' : `failed:${rtnCode}`;
  await env.PAYMENT_IDEMPOTENCY.put(kvKey, statusValue, { expirationTtl: 604800 });

  if (rtnCode !== '1') {
    console.log(`[notify] 付款失敗 tradeNo=${tradeNo} rtnCode=${rtnCode}`);
    return new Response('1|OK', { status: 200, headers: { 'Content-Type': 'text/plain' } });
  }

  // 4. 付款成功：呼叫 Amego 開票（非同步，不阻塞回應）
  ctx.waitUntil(
    issueInvoice({
      tradeNo,
      amount: parseInt(params.TradeAmt || '0', 10),
      buyerEmail: params.Email || '',
      buyerName: params.BuyerName || '客戶',
      itemName: params.ItemName || '',
      appKey: env.AMEGO_APP_KEY,
      appSecret: env.AMEGO_APP_SECRET,
    }).catch((err) => console.error('[amego] 開票失敗', err))
  );

  console.log(`[notify] 付款成功 tradeNo=${tradeNo} paymentDate=${paymentDate}`);
  return new Response('1|OK', { status: 200, headers: { 'Content-Type': 'text/plain' } });
}

/**
 * GET /ecpay/return
 * 買家完成付款後導回頁（綠界 OrderResultURL）
 * 業務結果以 notify 為準，此端點只展示等待頁
 */
function handleReturn(request) {
  const url = new URL(request.url);
  const rtnCode = url.searchParams.get('RtnCode') || '0';
  const success = rtnCode === '1';

  const html = `<!DOCTYPE html>
<html lang="zh-TW">
<head><meta charset="UTF-8"><title>${success ? '付款完成' : '付款處理中'}</title>
<meta http-equiv="refresh" content="5;url=/">
</head>
<body style="font-family:sans-serif;text-align:center;padding:3rem">
  <h1>${success ? '謝謝您的購買' : '付款處理中'}</h1>
  <p>${success ? '您的訂單已確認，我們將儘速與您聯繫。' : '付款結果確認中，請稍候。'}</p>
  <p style="color:#888;font-size:0.9rem">5 秒後自動回到首頁</p>
</body>
</html>`;

  return new Response(html, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

// ─── 主入口 ───────────────────────────────────────────────────────────────────

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const { pathname, method } = { pathname: url.pathname, method: request.method };
    const origin = request.headers.get('Origin') || '';

    if (method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    // 健康檢查
    if (pathname === '/ecpay/health' && method === 'GET') {
      return new Response(JSON.stringify({ status: 'ok', ts: Date.now() }), {
        headers: { 'Content-Type': 'application/json', ...corsHeaders(origin) },
      });
    }

    // 建立訂單
    if (pathname === '/ecpay/create' && method === 'POST') {
      const resp = await handleCreate(request, env);
      // 建立訂單回傳 HTML（auto-submit），不加 CORS（前端頁面直接跳轉）
      return resp;
    }

    // 綠界付款通知（server-to-server，無 CORS）
    if (pathname === '/ecpay/notify' && method === 'POST') {
      return handleNotify(request, env, ctx);
    }

    // 買家導回頁
    if (pathname === '/ecpay/return' && method === 'GET') {
      return handleReturn(request);
    }

    return new Response(JSON.stringify({ error: 'Not found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  },
};
