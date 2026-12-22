/* seminar.js — video click-to-load + registration form (FORGE r1) */
'use strict';

/* ── Helpers ─────────────────────────────────────────────────────────────── */
function uuid4() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    var r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

function nextSeminarDate() {
  /* Returns YYYYMMDD of next Wednesday 20:00 Taipei (UTC+8).
     If today IS Wednesday and TPE time < 20:00, returns today; otherwise next Wednesday. */
  var now = new Date();
  var tpe = new Date(now.getTime() + 8 * 3600 * 1000);
  var d = tpe.getUTCDay(); /* 0=Sun … 3=Wed … 6=Sat */
  var h = tpe.getUTCHours();
  var daysToWed;
  if (d === 3 && h < 20) {
    daysToWed = 0;
  } else {
    daysToWed = (3 - d + 7) % 7;
    if (daysToWed === 0) daysToWed = 7; /* Wednesday after 20:00 → next week */
  }
  var nextWed = new Date(tpe.getTime() + daysToWed * 24 * 3600 * 1000);
  var y = nextWed.getUTCFullYear();
  var mo = String(nextWed.getUTCMonth() + 1).padStart(2, '0');
  var dy = String(nextWed.getUTCDate()).padStart(2, '0');
  var s = y + '' + mo + '' + dy;
  /* AEGIS D4 12/22: seminar_mail only mails real sessions (first 2026-12-30, last 2027-02-24); earlier dates -> first session, after last -> '' (closed) */
  if (s < '20261230') s = '20261230';
  if (s > '20270224') s = '';
  return s;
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

/* ── Registration form (/seminar/ + /en/seminar/) ────────────────────────── */
(function () {
  var form = document.getElementById('sr-form');
  if (!form) return;
  var submitBtn = document.getElementById('sr-submit');
  var statusEl = document.getElementById('sr-status');
  var successEl = document.getElementById('sr-success');
  var en = (document.documentElement.getAttribute('lang') || '').toLowerCase().indexOf('en') === 0;

  function setStatus(msg, isErr) {
    statusEl.textContent = msg;
    statusEl.className = 'sr-status' + (isErr ? ' error' : '');
  }

  function markInvalid(input) {
    input.setAttribute('aria-invalid', 'true');
    input.focus();
  }

  function clearInvalid() {
    form.querySelectorAll('[aria-invalid]').forEach(function (el) { el.removeAttribute('aria-invalid'); });
  }

  function validate() {
    clearInvalid();
    var name = form.elements['sr_name'].value.trim();
    var email = form.elements['sr_email'].value.trim();
    var session = form.querySelector('input[name="sr_session"]:checked');
    var consentNotify = form.elements['sr_consent_notify'].checked;

    if (!name) { markInvalid(form.elements['sr_name']); setStatus(en ? 'Please enter your name' : '請填寫稱呼', true); return null; }
    if (!email || !/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email)) {
      markInvalid(form.elements['sr_email']); setStatus(en ? 'Please enter a valid email' : '請填寫正確的 Email', true); return null;
    }
    if (!session) { setStatus(en ? 'Please select a session' : '請選擇場次', true); return null; }
    if (!consentNotify) { setStatus(en ? 'Please accept reminder emails' : '請勾選同意接收通知信', true); return null; }

    return {
      name: name,
      email: email,
      session: session.value,
      org: form.elements['sr_org'] ? form.elements['sr_org'].value.trim() : '',
      question: form.elements['sr_question'] ? form.elements['sr_question'].value.trim() : '',
      consentTb: form.elements['sr_consent_tb'] ? form.elements['sr_consent_tb'].checked : false
    };
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var data = validate();
    if (!data) return;

    var sessDate = nextSeminarDate();
    if (!sessDate) { setStatus(en ? 'Registration for this series has closed' : '本系列研討會報名已截止', true); return; }
    submitBtn.disabled = true;
    setStatus(en ? 'Submitting…' : '送出中…');

    var sessionLabel = data.session === '1230' ? (en ? 'Dec 30 first session' : '首場：12/30') : (en ? 'later session' : '後續場次');
    var needLines = [
      'consent_version: seminar-v1-20261223',
      'entry: page'
    ];
    if (data.consentTb) needLines.push('\u540c\u610f\u884c\u92b7\u901a\u77e5\uff1a\u662f'); /* 同意行銷通知：是 */
    var sessionInfo = '[' + (en ? 'Seminar ' : '\u7814\u8a0e\u6703') + sessionLabel + ']' + (data.question ? ' ' + data.question : '');
    needLines.push(sessionInfo);

    var payload = {
      id: uuid4(),
      consent: true,
      contactMethod: 'email',
      name: data.name,
      organization: data.org,
      need: needLines.join('\n'),
      scale: 'source=seminar-' + sessDate,
      contact: data.email.toLowerCase()
    };

    if (typeof TBIntake === 'undefined') {
      setStatus(en ? 'Script not ready, please refresh' : '元件載入中，請重新整理再試', true);
      submitBtn.disabled = false;
      return;
    }

    TBIntake.submit(payload).then(function (r) {
      if (r.accepted) {
        form.style.display = 'none';
        successEl.style.display = 'block';
        successEl.classList.add('visible');
        if (typeof gtag === 'function') gtag('event', 'seminar_signup', { session: data.session, entry: 'page' });
      } else if (r.queued) {
        form.style.display = 'none';
        successEl.style.display = 'block';
        successEl.classList.add('visible');
        if (typeof gtag === 'function') gtag('event', 'seminar_signup', { session: data.session, entry: 'page' });
      } else {
        setStatus(r.message || (en ? 'Submission failed, please try again' : '送出失敗，請稍後重試'), true);
        submitBtn.disabled = false;
      }
    });
  });
})();
