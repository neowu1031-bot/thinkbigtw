/* seminar.js — video click-to-load + registration form */
'use strict';

var WORKER = 'https://moneyradar-ai-proxy.thinkbigtw.workers.dev';

/* ── Helpers ─────────────────────────────────────────────────────────────── */
function uuid4() {
  /* crypto.randomUUID() where available, polyfill otherwise */
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  /* RFC4122 v4 polyfill */
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    var r = Math.random() * 16 | 0;
    var v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

/* ── Video click-to-load ─────────────────────────────────────────────────── */
(function () {
  var cover = document.querySelector('.seminar-video-cover[data-yt]');
  if (!cover) return;
  var id = cover.dataset.yt;
  if (!id || !/^[a-zA-Z0-9_-]{11}$/.test(id)) return;

  cover.addEventListener('click', function () {
    var wrap = cover.closest('.seminar-video');
    var frame = document.createElement('iframe');
    frame.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0';
    frame.title = 'AI 時代的真正分水嶺｜研討會宣傳片';
    frame.allowFullscreen = true;
    frame.allow = 'autoplay; encrypted-media; picture-in-picture';
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    wrap.replaceChildren(frame);
    frame.focus();
  }, { once: true });
})();

/* ── Registration form ───────────────────────────────────────────────────── */
(function () {
  var form = document.getElementById('sr-form');
  if (!form) return;
  var submitBtn = document.getElementById('sr-submit');
  var statusEl = document.getElementById('sr-status');
  var successEl = document.getElementById('sr-success');

  function setStatus(msg, isErr) {
    statusEl.textContent = msg;
    statusEl.className = 'sr-status' + (isErr ? ' error' : '');
  }

  function markInvalid(input, msg) {
    input.setAttribute('aria-invalid', 'true');
    if (msg) input.setAttribute('aria-describedby', input.id + '-err');
    input.focus();
  }

  function clearInvalid() {
    form.querySelectorAll('[aria-invalid]').forEach(function (el) {
      el.removeAttribute('aria-invalid');
    });
  }

  function validate() {
    clearInvalid();
    var name = form.elements['sr_name'].value.trim();
    var email = form.elements['sr_email'].value.trim();
    var session = form.querySelector('input[name="sr_session"]:checked');
    var consentNotify = form.elements['sr_consent_notify'].checked;

    if (!name) { markInvalid(form.elements['sr_name']); setStatus('請填寫稱呼', true); return null; }
    if (!email || !/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email)) {
      markInvalid(form.elements['sr_email']); setStatus('請填寫正確的 Email', true); return null;
    }
    if (!session) { setStatus('請選擇場次', true); return null; }
    if (!consentNotify) { setStatus('請勾選同意接收通知信', true); return null; }

    return {
      name: name,
      email: email,
      session: session.value,
      org: (form.elements['sr_org'] ? form.elements['sr_org'].value.trim() : ''),
      question: (form.elements['sr_question'] ? form.elements['sr_question'].value.trim() : ''),
      consentTb: form.elements['sr_consent_tb'] ? form.elements['sr_consent_tb'].checked : false
    };
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var data = validate();
    if (!data) return;

    submitBtn.disabled = true;
    setStatus('送出中…');

    var sessionLabel = data.session === '1230' ? '首場：12/30' : '後續場次';
    var need = '[研討會' + sessionLabel + ']' + (data.question ? ' ' + data.question : '');
    var scale = 'seminar' + (data.consentTb ? '+info' : '');

    var payload = {
      id: uuid4(),
      consent: true,
      contactMethod: 'email',
      name: data.name,
      organization: data.org,
      need: need,
      scale: scale,
      contact: data.email.toLowerCase()
    };

    fetch(WORKER + '/thinkbig-inquiry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
      .then(function (res) { return res.json(); })
      .then(function (json) {
        if (json.accepted) {
          form.style.display = 'none';
          successEl.style.display = 'block';
          successEl.classList.add('visible');
          /* GA4 */
          if (typeof gtag === 'function') {
            gtag('event', 'seminar_signup', { session: data.session, page_path: location.pathname });
          }
        } else if (json.error === 'rate_limited') {
          setStatus('系統忙碌，請稍後再試或直接到 Accupass 報名', true);
          submitBtn.disabled = false;
        } else {
          setStatus('送出失敗，請稍後重試或至 Accupass 報名', true);
          submitBtn.disabled = false;
        }
      })
      .catch(function () {
        setStatus('網路錯誤，請稍後重試或至 Accupass 報名', true);
        submitBtn.disabled = false;
      });
  });
})();
