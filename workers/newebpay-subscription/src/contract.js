/**
 * contract.js — 線上簽約「最小殼」：合約全文＋簽署前確認項＋簽署紀錄結構＋稽核軌跡頁
 *
 * 依 LEX 報告（ThinkBIG-KB/07-法務/電子合約與自動扣款-20261216.md）A 自建＋補強：
 *   - CBK7「同意以電子方式簽署及收受通知」要先勾，其他欄位才會開
 *   - B2B 簽署人必填職稱＋勾「為代表人或經代表人授權」
 *   - 每個確認項各自記時間（client 時間＋server 收件時間都存）
 *   - 合約全文 SHA-256 存入紀錄，稽核頁與 PDF 頁尾印前 12 碼
 *
 * 合約全文目前是 PLACEHOLDER，LEX 12/18 交正式條款後只換 CONTRACT_TEXT 與 CONTRACT_VERSION。
 */

export const CONTRACT_VERSION = 'PLACEHOLDER-20261216';

export const CONTRACT_TEXT = `【測試用佔位合約，非正式條款】
ThinkBIG AI 服務合約（線上簽署測試版）

第 1 條　本文件僅供系統測試，不構成任何權利義務。
第 2 條　簽約日：雙方均於電子簽署系統完成簽署、系統記錄之日，以台灣時間（UTC+8）為準。
第 6 條之 1　信用卡定期定額自動扣款授權（正式條文由法務提供）。
第 21 條　雙方同意以電子方式簽署本合約，與親筆簽名或蓋章有相同效力。
第 21 條第 8 項　簽署紀錄：系統記錄合約版本、全文雜湊值、寄送、開啟、勾選與簽署時間、IP 位址、裝置資訊及驗證碼驗證紀錄，作為簽署的證明。

（以下為捲動測試用空白段落）
${Array.from({ length: 40 }, (_, i) => `測試段落 ${i + 1}。`).join('\n')}
【合約全文結束】`;

/** 簽署前確認項（LEX 第四節第 14 項）。正式文字待 LEX，key 固定不變。 */
export const CHECKS = [
  { key: 'CBK7', text: '我同意以電子方式簽署本合約，並以電子方式收受本合約及依本合約所為的通知。', first: true },
  { key: 'CBK1', text: '（佔位）已閱讀合約全文。' },
  { key: 'CBK2', text: '（佔位）已確認方案內容與金額。' },
  { key: 'CBK3', text: '（佔位）已確認服務範圍。' },
  { key: 'CBK4', text: '（佔位）已確認雲端服務歸甲方所有。' },
  { key: 'CBK5', text: '（佔位）已閱讀個人資料告知事項。' },
  { key: 'CBK6', text: '已閱讀並同意第 6 條之 1 信用卡定期定額自動扣款授權，包括扣款日、金額、取消方式及原卡刷退。' },
];

export const AUTHORITY_DECLARATION = '本人為甲方代表人，或已經甲方合法授權代表甲方簽署本合約。';

/** 簽署方式：可換介面。email_otp 為預設；moeaca_cert（工商憑證）先留選項。 */
export const SIGN_METHODS = {
  email_otp: { label: 'Email 驗證碼', partyTypes: ['B2B', 'B2C'], requiresSms: { B2C: true } },
  moeaca_cert: { label: '工商憑證數位簽章（甲方自行插卡簽署）', partyTypes: ['B2B'], available: false },
};

export async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

const EMAIL_RE = /^[^\s@<>"']{1,64}@[A-Za-z0-9.-]{1,190}\.[A-Za-z]{2,24}$/;

/**
 * 驗證簽署表單。回傳 { ok, errors[], data }。
 * body 欄位：plan, partyType(B2B|B2C), company, taxId, signerName, signerTitle, authority(bool),
 *   email, phone, method, scrolledToEnd(bool), contractSha256, checks: { CBKx: clientIsoTime }
 */
export function validateSignForm(body, { contractSha256, plans }) {
  const errors = [];
  const b = body && typeof body === 'object' ? body : {};
  const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const partyType = b.partyType === 'B2C' ? 'B2C' : b.partyType === 'B2B' ? 'B2B' : '';
  if (!partyType) errors.push('partyType');
  const plan = str(b.plan, 40);
  if (!plans[plan]) errors.push('plan');
  const company = str(b.company, 100);
  const taxId = str(b.taxId, 8);
  const signerName = str(b.signerName, 50);
  const signerTitle = str(b.signerTitle, 50);
  const email = str(b.email, 254);
  const phone = str(b.phone, 20);
  const method = SIGN_METHODS[b.method] ? b.method : 'email_otp';
  if (!signerName) errors.push('signerName');
  if (!EMAIL_RE.test(email)) errors.push('email');
  if (partyType === 'B2B') {
    if (!company) errors.push('company');
    if (!/^\d{8}$/.test(taxId)) errors.push('taxId');
    if (!signerTitle) errors.push('signerTitle');
    if (b.authority !== true) errors.push('authority');
  }
  if (partyType === 'B2C' && !/^09\d{8}$/.test(phone)) errors.push('phone');
  if (!SIGN_METHODS[method].partyTypes.includes(partyType || 'B2B')) errors.push('method');
  if (b.scrolledToEnd !== true) errors.push('scrolledToEnd');
  if (b.contractSha256 !== contractSha256) errors.push('contractSha256'); // 頁面上的版本跟伺服器不同 → 要重新整理
  const checks = b.checks && typeof b.checks === 'object' ? b.checks : {};
  for (const c of CHECKS) {
    const t = checks[c.key];
    if (typeof t !== 'string' || Number.isNaN(Date.parse(t))) errors.push(`check:${c.key}`);
  }
  // CBK7 必須是第一個勾的（同意電子方式在先）
  if (!errors.some((e) => e.startsWith('check:'))) {
    const t7 = Date.parse(checks.CBK7);
    if (CHECKS.some((c) => !c.first && Date.parse(checks[c.key]) < t7)) errors.push('check:CBK7-order');
  }
  return {
    ok: errors.length === 0,
    errors,
    data: { plan, partyType, company, taxId, signerName, signerTitle, email, phone, method, checks },
  };
}

/** 簽署紀錄結構（存 KV `sign:<id>`）。events 是稽核軌跡，只增不改。 */
export function newSignRecord({ id, data, contractSha256, ip, ua, now }) {
  const at = now.toISOString();
  return {
    id,
    schema: 1,
    contractVersion: CONTRACT_VERSION,
    contractSha256,
    plan: data.plan,
    partyA: {
      type: data.partyType,
      company: data.company,
      taxId: data.taxId,
      signerName: data.signerName,
      signerTitle: data.signerTitle,
      authorityDeclaration: data.partyType === 'B2B' ? AUTHORITY_DECLARATION : null,
      email: data.email,
      phone: data.phone || null,
    },
    method: data.method,
    checks: Object.fromEntries(CHECKS.map((c) => [c.key, { text: c.text, clientAt: data.checks[c.key], serverAt: at }])),
    status: 'pending_otp', // pending_otp → party_a_signed → party_b_signed → payment_authorized
    partyB: { signedAt: null, method: 'moeaca_cert', pdfSha256: null },
    events: [{ at, type: 'submitted', ip, ua }],
  };
}

export function addEvent(rec, ev) {
  rec.events.push({ at: new Date().toISOString(), ...ev });
  return rec;
}

export function renderContractPage({ plan, planInfo, contractSha256, nonce }) {
  const checks = CHECKS.map(
    (c) =>
      `<label class="chk"><input type="checkbox" data-key="${c.key}"${c.first ? ' id="cbk7"' : ' class="later" disabled'}> ${esc(c.text)}</label>`,
  ).join('\n');
  return `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>線上簽約（測試）</title><style nonce="${nonce}">
body{font-family:system-ui,sans-serif;max-width:760px;margin:24px auto;padding:0 16px;color:#222}
#doc{white-space:pre-wrap;border:1px solid #bbb;height:320px;overflow-y:auto;padding:12px;background:#fafafa}
.chk{display:block;margin:6px 0}fieldset{margin:12px 0}label.f{display:block;margin:6px 0}
input[type=text],input[type=email],input[type=tel]{width:100%;padding:6px}.muted{color:#666;font-size:13px}
button{padding:10px 18px;font-size:16px}
</style></head><body>
<h1>線上簽約（測試環境）</h1>
<p class="muted">方案：${esc(planInfo.name)}／每期新臺幣 ${esc(planInfo.amount)} 元／合約版本 ${esc(CONTRACT_VERSION)}／全文 SHA-256 前 12 碼 ${esc(contractSha256.slice(0, 12))}</p>
<div id="doc" tabindex="0">${esc(CONTRACT_TEXT)}</div>
<p id="scrollhint" class="muted">請捲到合約最後才能繼續。</p>
<form id="f" autocomplete="on">
<fieldset><legend>簽署前確認（先勾第一項）</legend>${checks}</fieldset>
<fieldset id="who" disabled><legend>甲方資料</legend>
<label class="f"><input type="radio" name="partyType" value="B2B" checked> 公司／行號</label>
<label class="f"><input type="radio" name="partyType" value="B2C"> 個人</label>
<label class="f b2b">公司名稱 <input type="text" name="company" maxlength="100"></label>
<label class="f b2b">統一編號 <input type="text" name="taxId" maxlength="8" inputmode="numeric"></label>
<label class="f">簽署人姓名 <input type="text" name="signerName" maxlength="50" required></label>
<label class="f b2b">簽署人職稱 <input type="text" name="signerTitle" maxlength="50"></label>
<label class="f b2b"><input type="checkbox" name="authority"> ${esc(AUTHORITY_DECLARATION)}</label>
<label class="f">Email（寄驗證碼與合約）<input type="email" name="email" maxlength="254" required></label>
<label class="f b2c" hidden>手機（簡訊驗證碼）<input type="tel" name="phone" maxlength="10"></label>
<label class="f b2b">簽署方式 <select name="method"><option value="email_otp">Email 驗證碼</option><option value="moeaca_cert" disabled>工商憑證數位簽章（即將開放）</option></select></label>
<button type="submit" id="go">送出並寄驗證碼</button></fieldset></form>
<form id="otp" hidden><label class="f">Email 驗證碼 <input type="text" name="otp" maxlength="6" inputmode="numeric"></label><button>確認簽署</button></form>
<p id="msg" role="status"></p>
<script nonce="${nonce}">
(()=>{const doc=document.getElementById('doc'),who=document.getElementById('who'),cbk7=document.getElementById('cbk7');
let scrolled=false;const checks={};let signId=null;
function gate(){who.disabled=!(scrolled&&cbk7.checked);document.querySelectorAll('.later').forEach(e=>e.disabled=!cbk7.checked);}
doc.addEventListener('scroll',()=>{if(doc.scrollTop+doc.clientHeight>=doc.scrollHeight-4){scrolled=true;document.getElementById('scrollhint').hidden=true;gate();}});
document.querySelectorAll('[data-key]').forEach(e=>e.addEventListener('change',()=>{if(e.checked)checks[e.dataset.key]=new Date().toISOString();else delete checks[e.dataset.key];gate();}));
document.querySelectorAll('input[name=partyType]').forEach(r=>r.addEventListener('change',()=>{const b2c=document.querySelector('input[name=partyType]:checked').value==='B2C';document.querySelectorAll('.b2b').forEach(e=>e.hidden=b2c);document.querySelectorAll('.b2c').forEach(e=>e.hidden=!b2c);}));
const msg=t=>document.getElementById('msg').textContent=t;
document.getElementById('f').addEventListener('submit',async ev=>{ev.preventDefault();const fd=new FormData(ev.target);
const body={plan:${JSON.stringify(plan)},contractSha256:${JSON.stringify(contractSha256)},scrolledToEnd:scrolled,checks,
partyType:fd.get('partyType'),company:fd.get('company')||'',taxId:fd.get('taxId')||'',signerName:fd.get('signerName')||'',
signerTitle:fd.get('signerTitle')||'',authority:fd.get('authority')==='on',email:fd.get('email')||'',phone:fd.get('phone')||'',method:fd.get('method')||'email_otp'};
const r=await fetch('/contract/sign',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});const j=await r.json();
if(!r.ok){msg('請檢查：'+(j.errors||[j.error]).join('、'));return;}signId=j.signId;document.getElementById('otp').hidden=false;msg('驗證碼已寄出，10 分鐘內有效。');});
document.getElementById('otp').addEventListener('submit',async ev=>{ev.preventDefault();const otp=new FormData(ev.target).get('otp');
const r=await fetch('/contract/verify',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({signId,otp})});const j=await r.json();
if(!r.ok){msg(j.error||'驗證失敗');return;}msg(j.next==='pay'?'簽署完成，前往信用卡授權…':'簽署完成，合約副本會寄到您的 Email。');if(j.payUrl)location.href=j.payUrl;});
})();
</script></body></html>`;
}

/** 稽核軌跡頁（簽署證明頁）。PDF 由 TB 端把這頁＋合約全文轉 PDF 後以工商憑證加章（見 signing.js partyBSigner）。 */
export function renderAuditPage(rec, nonce) {
  const rows = rec.events
    .map((e) => `<tr><td>${esc(e.at)}</td><td>${esc(e.type)}</td><td>${esc(e.ip || '')}</td><td>${esc(e.ua || '')}</td><td>${esc(e.detail || '')}</td></tr>`)
    .join('');
  const checks = Object.entries(rec.checks)
    .map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v.text)}</td><td>${esc(v.clientAt)}</td><td>${esc(v.serverAt)}</td></tr>`)
    .join('');
  const a = rec.partyA;
  return `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><title>簽署證明 ${esc(rec.id)}</title>
<style nonce="${nonce}">body{font-family:system-ui,sans-serif;max-width:900px;margin:24px auto;font-size:13px}table{border-collapse:collapse;width:100%;margin:8px 0}td,th{border:1px solid #999;padding:4px;vertical-align:top;word-break:break-all}</style></head><body>
<h1>簽署證明頁</h1>
<table><tr><th>簽署編號</th><td>${esc(rec.id)}</td></tr><tr><th>合約版本</th><td>${esc(rec.contractVersion)}</td></tr>
<tr><th>合約全文 SHA-256</th><td>${esc(rec.contractSha256)}</td></tr><tr><th>狀態</th><td>${esc(rec.status)}</td></tr>
<tr><th>甲方</th><td>${esc(a.type)}／${esc(a.company)}／統編 ${esc(a.taxId)}</td></tr>
<tr><th>簽署人</th><td>${esc(a.signerName)}（${esc(a.signerTitle)}）</td></tr>
<tr><th>授權聲明</th><td>${esc(a.authorityDeclaration || '—')}</td></tr><tr><th>驗證 Email</th><td>${esc(a.email)}</td></tr>
<tr><th>簽署方式</th><td>${esc(rec.method)}</td></tr><tr><th>乙方加章</th><td>${esc(rec.partyB.signedAt || '尚未加章')}</td></tr></table>
<h2>簽署前確認</h2><table><tr><th>項目</th><th>內容</th><th>勾選時間（甲方裝置）</th><th>伺服器收件時間</th></tr>${checks}</table>
<h2>稽核軌跡</h2><table><tr><th>時間（UTC）</th><th>事件</th><th>IP</th><th>裝置</th><th>說明</th></tr>${rows}</table>
<p>頁尾：合約版本 ${esc(rec.contractVersion)}／文件雜湊前 12 碼 ${esc(rec.contractSha256.slice(0, 12))}</p></body></html>`;
}
