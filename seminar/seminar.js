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

/* ── Video click-to-load ─────────────────────────────────────────────────── */
(function () {
  var cover = document.querySelector('.seminar-video-cover[data-yt]');
  if (!cover) return;
  var id = cover.dataset.yt;
  if (!id || !/^[a-zA-Z0-9_-]{11}$/.test(id)) return;

  cover.addEventListener('click', function () {
    var wrap = cover.closest('.seminar-video');
    var frame = document.createElement('iframe');
    frame.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0' + (document.documentElement.lang === 'en' ? '&cc_load_policy=1&cc_lang_pref=en&hl=en' : '');
    frame.title = document.documentElement.lang === 'en' ? 'Seminar trailer' : 'AI 時代的真正分水嶺｜研討會宣傳片';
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

  /* 場次選項的值＝下一場日期 */
  function showSession() {
    var s = TBSeminar.next();
    form.querySelector('input[name="sr_session"]').value = s;
    form.querySelector('[data-seminar-next]').textContent = s ? TBSeminar.label(s, en) : (en ? 'Registration for this series has closed' : '本系列研討會報名已截止');
    if (!s) submitBtn.disabled = true;
  }
  if (typeof TBSeminar !== 'undefined') showSession();

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var data = validate();
    if (!data) return;

    /* 場次一律由 /assets/seminar-schedule.js 決定；頁面開著跨過開播時間，送出前會重新確認一次 */
    if (typeof TBSeminar === 'undefined') { setStatus(en ? 'Script not ready, please refresh' : '元件載入中，請重新整理再試', true); return; }
    var sessDate = TBSeminar.next();
    var radio = form.querySelector('input[name="sr_session"]');
    if (sessDate && radio.value !== sessDate) {
      showSession();
      setStatus(en ? 'The session has changed to ' + TBSeminar.label(sessDate, true) + '. Please submit again to confirm.' : '場次已更新為 ' + TBSeminar.label(sessDate) + '，請確認後再送出一次', true);
      return;
    }
    if (!sessDate) { setStatus(en ? 'Registration for this series has closed' : '本系列研討會報名已截止', true); return; }
    submitBtn.disabled = true;
    setStatus(en ? 'Submitting…' : '送出中…');

    var needLines = [
      'consent_version: seminar-v1-20261223',
      'entry: page'
    ];
    if (data.consentTb) needLines.push('\u540c\u610f\u884c\u92b7\u901a\u77e5\uff1a\u662f'); /* 同意行銷通知：是 */
    var sessionInfo = '[' + (en ? 'Seminar ' : '\u7814\u8a0e\u6703 ') + TBSeminar.label(sessDate, en) + ']' + (data.question ? ' ' + data.question : '');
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
        setStatus(en ? 'Submission error. Please check your details and try again.' : (r.message || '送出失敗，請稍後重試'), true);
        submitBtn.disabled = false;
      }
    });
  });
})();
