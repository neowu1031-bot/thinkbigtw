/**
 * embed-js.js — 放在 online-sign 合約頁（同源 /sign/*）的同頁付款元件，由 GET /pay/embed.js 送出。
 *
 * 用法（online-sign 簽署封存後在同一頁輸出）：
 *   <div id="tb-pay"></div>
 *   <script src="/pay/embed.js" data-session="<session_id>"></script>
 *
 * AIO：簽署後整頁跳轉，回原頁輪詢伺服器狀態。
 * 站內付：在 #tb-pay 裡嵌入綠界刷卡表單（官方 JS SDK）；需要 3D 驗證時整頁轉到銀行，驗證後回到同一頁（?paid=1）。
 * 藍新：開彈窗付款，完成後彈窗通知原頁並關閉；彈窗被擋就整頁轉過去，結束後回到同一頁。
 * 畫面上的成功與否一律以伺服器狀態（GET /pay/api/sessions/<id>）為準。
 *
 * online-sign 頁面的 CSP 要允許：script-src 綠界 SDK 網域與 code.jquery.com；frame-src 綠界網域。
 */
export const EMBED_JS = String.raw`(function () {
  'use strict';
  var me = document.currentScript;
  var sid = me && me.getAttribute('data-session');
  var mount = document.querySelector((me && me.getAttribute('data-mount')) || '#tb-pay');
  if (!sid || !/^[0-9a-f]{64}$/.test(sid) || !mount) return;
  var base = '/pay/api/sessions/' + sid;
  var polling = 0;

  function el(tag, attrs, text) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text) e.textContent = text;
    return e;
  }
  var box = el('section', { 'aria-live': 'polite' });
  var msg = el('p', { id: 'tb-pay-msg' });
  var area = el('div');
  box.appendChild(el('h2', null, '首期信用卡授權'));
  box.appendChild(msg);
  box.appendChild(area);
  mount.appendChild(box);
  function say(t) { msg.textContent = t; }

  function api(path, method, body) {
    return fetch(base + path, {
      method: method || 'GET',
      headers: body ? { 'content-type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
      credentials: 'same-origin',
      cache: 'no-store'
    }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, code: r.status, j: j }; }); });
  }

  function loadScript(src) {
    return new Promise(function (res, rej) {
      if (document.querySelector('script[data-tb-src="' + src + '"]')) return res();
      var s = el('script', { src: src, 'data-tb-src': src });
      s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
  }

  function render(st) {
    area.textContent = '';
    if (st.status === 'completed') {
      if (st.provider === 'ecpay-aio') { say('簽約完成。已確認收到款項。'); return; }
      say('簽約完成。已完成首期授權' + (st.card_last4 ? '（卡號末四碼 ' + st.card_last4 + '）' : '') + '，合約副本會寄到您的 Email。');
      return;
    }
    if (st.status === 'expired') { say('付款期限已過，本次簽署已失效。請聯絡我們重新安排簽約。'); return; }
    if (st.status === 'refund_required' || st.status === 'refund_done' || st.status === 'refund_manual') {
      say('付款在期限之後才完成，本次簽署已失效，我們會人工核對款項。'); return;
    }
    if (st.locked_until) { say('嘗試次數過多，請於 ' + new Date(st.locked_until).toLocaleString() + ' 後再試。'); return; }
    var until = new Date(st.expires_at).toLocaleString();
    if (st.provider === 'ecpay-aio') {
      var returning = /[?&]paid=1(&|$)/.test(window.location.search);
      var pending = st.status === 'payment_in_progress' || returning;
      var retry = st.status === 'payment_failed';
      say((retry ? '付款未成功，請再試一次。' : '已簽署，待付款。') +
        (st.recurring ? '每期' : '') + '新臺幣 ' + st.amount + ' 元，請於 ' + until + ' 前完成。');
      if (!pending && !retry) { window.location.assign('/pay/aio/start/' + sid); return; }
      var pay = el('button', { type: 'button' }, '前往付款');
      pay.onclick = function () { window.location.assign('/pay/aio/start/' + sid); };
      area.appendChild(pay);
      if (pending && !retry && !polling) poll();
      return;
    }
    if (st.status === 'payment_failed') say('授權未成功：' + (st.message || '請再試一次') + '。請於 ' + until + ' 前完成，否則本次簽署失效。');
    else say('合約已簽署，完成首期信用卡授權後才算簽約完成（每期新臺幣 ' + st.amount + ' 元）。請於 ' + until + ' 前完成。');
    var btn = el('button', { type: 'button' }, st.status === 'payment_failed' ? '重新授權' : '開始信用卡授權');
    btn.onclick = st.provider === 'newebpay' ? startNewebpay : startEcpay;
    area.appendChild(btn);
  }

  function refresh() {
    return api('', 'GET').then(function (r) { if (r.ok) render(r.j); return r.j; });
  }

  function poll() {
    if (polling) return;
    polling = 1;
    var n = 0;
    say('正在確認授權結果…');
    (function tick() {
      refresh().then(function (st) {
        n++;
        if (st && ['payment_in_progress', 'signed_pending_payment'].indexOf(st.status) >= 0 && n < 40) setTimeout(tick, 3000);
        else polling = 0;
      }, function () { polling = 0; });
    })();
  }

  function startEcpay() {
    area.textContent = '';
    say('正在載入安全付款表單…');
    api('/ecpay/token', 'POST', {}).then(function (r) {
      if (!r.ok) { say('付款服務暫時無法使用，請稍後再試。'); setTimeout(refresh, 1500); return; }
      var t = r.j;
      area.appendChild(el('div', { id: 'ECPayPayment' }));
      loadScript('https://code.jquery.com/jquery-3.5.1.min.js').then(function () { return loadScript(t.sdk); }).then(function () {
        window.ECPay.initialize(t.server_type, 1, function (err) {
          if (err) { say('付款表單載入失敗，請重新整理。'); return; }
          window.ECPay.createPayment(t.token, window.ECPay.Language.zhTW, function (err2) {
            if (err2) { say('付款表單載入失敗，請重新整理。'); return; }
            say('請輸入信用卡資料，按「確認授權」完成簽約。卡號由綠界處理，Think BIG 不會取得完整卡號。');
            var go = el('button', { type: 'button' }, '確認授權');
            go.onclick = function () {
              go.disabled = true;
              window.ECPay.getPayToken(function (info, err3) {
                if (err3 || !info || !info.PayToken) { go.disabled = false; say('請確認卡片資料。'); return; }
                api('/ecpay/pay', 'POST', { pay_token: info.PayToken }).then(function (p) {
                  if (p.j && p.j.result === 'redirect' && p.j.url) { say('轉往發卡銀行進行 3D 驗證…'); window.location.assign(p.j.url); return; }
                  poll();
                });
              });
            };
            area.appendChild(go);
          }, 'V2');
        });
      }, function () { say('付款元件載入失敗，請檢查網路後重新整理。'); });
    });
  }

  function startNewebpay() {
    var url = '/pay/newebpay/start?s=' + sid;
    var w = window.open(url, 'tbpay', 'width=480,height=760');
    if (!w) { window.location.assign(url); return; }
    say('已開啟藍新付款視窗，完成後會自動回到這裡。');
  }

  window.addEventListener('message', function (e) {
    if (e.origin === window.location.origin && e.data && e.data.type === 'tb-pay-done') poll();
  });

  if (/[?&]paid=1(&|$)/.test(window.location.search)) poll(); else refresh();
})();
`;
