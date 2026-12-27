/* The chat and inquiry are separate flows. Contact fields never enter model context.
   Opening the panel or choosing a local FAQ makes no API request. */
(function () {
  'use strict';
  if (document.getElementById('tb-ai-launcher')) return;
  const endpoint = 'https://moneyradar-ai-proxy.thinkbigtw.workers.dev';
  const line = 'https://lin.ee/n5KW430';
  // 一鍵三連（SSOT 同開發信）
  const SOCIAL_LINKS = [
    { label: 'IG 追蹤', icon: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="4.5" stroke="currentColor" stroke-width="1.6"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>', href: 'https://www.instagram.com/think_big_ai/?utm_source=site-chat' },
    { label: 'LINE 聯繫', icon: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3C6.5 3 2 6.6 2 11c0 2.4 1.3 4.6 3.4 6.1-.2.8-.7 2.9-.8 3.3 0 0 0 .1.1.1.1 0 .1 0 .2-.1l3.9-2.4C9.8 18.3 10.9 18.4 12 18.4c5.5 0 10-3.6 10-8s-4.5-7.4-10-7.4z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>', href: line },
  ];
  const css = document.createElement('link');
  css.rel = 'stylesheet'; css.href = '/assets/brand/assistant.css?v=0928social'; document.head.appendChild(css);
  const arrow = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 19V5m-6 6 6-6 6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const launcher = document.createElement('button');
  launcher.id = 'tb-ai-launcher'; launcher.type = 'button';
  launcher.innerHTML = '<svg class="ai-mark" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 5.5h14v10H12l-4 3v-3H5z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M9 10.5h6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg><span>AI 顧問</span>';
  launcher.setAttribute('aria-label', '開啟 Think BIG AI 顧問');
  launcher.setAttribute('aria-haspopup', 'dialog'); launcher.setAttribute('aria-controls', 'tb-ai-dialog'); launcher.setAttribute('aria-expanded', 'false');
  const dialog = document.createElement('dialog'); dialog.id = 'tb-ai-dialog'; dialog.setAttribute('aria-labelledby', 'tb-ai-title');
  dialog.innerHTML = '<div class="ai-sheet-handle" aria-hidden="true"></div><header class="ai-header"><div class="ai-identity"><img class="ai-avatar" src="/assets/brand/ai-avatar.png" width="40" height="40" alt="" aria-hidden="true"><div><h2 id="tb-ai-title">AI 顧問</h2><p>Think BIG AI 顧問</p></div></div><button class="ai-close" type="button" aria-label="關閉 AI 顧問"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg></button></header><div class="ai-log" role="log" aria-live="polite" aria-relevant="additions" aria-label="對話紀錄" tabindex="0"></div><div class="ai-tools"><button type="button" class="ai-inquiry-open">整理諮詢摘要 <span aria-hidden="true">↗</span></button><a href="/privacy.html#ai-inquiry" target="_blank" rel="noopener">隱私說明</a></div><form class="ai-composer"><label class="ai-sr-only" for="tb-ai-input">輸入問題</label><div class="ai-input-row"><textarea id="tb-ai-input" rows="1" maxlength="1200" placeholder="想了解什麼？" enterkeyhint="send" required></textarea><button class="ai-send" type="submit" aria-label="送出問題">'+arrow+'</button></div><p class="ai-disclaimer">回覆由 AI 產生，請勿輸入密碼或機密</p><p class="ai-processing">自由提問使用外部 AI 服務</p><p class="ai-privacy-note">對話結束後，摘要和你留下的聯絡方式會自動傳給 Think BIG，用於回覆與後續聯繫，保存 1 年。<a href="/privacy.html#ai-inquiry" target="_blank" rel="noopener">隱私說明</a></p><p id="tb-ai-status" role="status"></p></form>';
  document.body.append(launcher, dialog);
  // M10: set English UI strings for English pages
  const isEn = /^en\b/i.test(document.documentElement.lang) || location.pathname.startsWith('/en/');
  const translate = (zh, en) => isEn ? en : zh;
  if (isEn) {
    dialog.querySelector('.ai-log').setAttribute('aria-label', 'Chat history');
    dialog.querySelector('.ai-inquiry-open').firstChild.textContent = 'Prepare inquiry summary ';
    const privacy = dialog.querySelector('.ai-tools a');
    privacy.href = '/en/privacy/';
    privacy.textContent = 'Privacy';
    dialog.querySelector('label[for="tb-ai-input"]').textContent = 'Your question';
    dialog.querySelector('.ai-send').setAttribute('aria-label', 'Send question');
    dialog.querySelector('.ai-processing').textContent = 'Open-ended questions use an external AI service.';
    SOCIAL_LINKS[0].label = 'Follow on Instagram';
    SOCIAL_LINKS[1].label = 'Contact on LINE';
    launcher.querySelector('span').textContent = 'AI Assistant';
    launcher.setAttribute('aria-label', 'Open the Think BIG AI Assistant');
    dialog.querySelector('#tb-ai-title').textContent = 'AI Assistant';
    dialog.querySelector('.ai-identity p').textContent = 'Think BIG AI Assistant';
    dialog.querySelector('.ai-close').setAttribute('aria-label', 'Close AI Assistant');
    dialog.querySelector('.ai-disclaimer').textContent = 'Replies are AI-generated. Please do not enter passwords or confidential information.';
    dialog.querySelector('#tb-ai-input').setAttribute('placeholder', 'What would you like to know?');
    dialog.querySelector('.ai-privacy-note').innerHTML = 'When the chat ends, a summary and any contact details you leave are sent to Think BIG automatically so we can reply and follow up. Kept for 1 year. <a href="/en/privacy/" target="_blank" rel="noopener">Privacy</a>';
  }
  const log = dialog.querySelector('.ai-log');
  const composer = dialog.querySelector('.ai-composer');
  const input = dialog.querySelector('#tb-ai-input');
  const send = dialog.querySelector('.ai-send');
  const status = dialog.querySelector('#tb-ai-status');
  const inquiryButton = dialog.querySelector('.ai-inquiry-open');
  let history = [], latestNeed = '', loading = false, opener = launcher, chatController, inquiryCard, inquirySent = false;
  // Session tracking for end-of-chat report
  const sessionId = crypto.randomUUID();
  let reportSent = false, idleTimer = null;
  const IDLE_MS = 2 * 60 * 1000; // 2 minutes
  const scroll = () => { log.scrollTop = log.scrollHeight; };
  function message(role, text, label) {
    const item = document.createElement('div'); item.className = 'ai-message'; item.dataset.role = role;
    const name = document.createElement('span'); name.className = 'ai-sr-only'; name.textContent = role === 'user' ? translate('你：', 'You:') : translate('AI 顧問：', 'AI Assistant:');
    const body = document.createElement('span'); body.textContent = text;
    item.append(name, body);
    if (label) { const note = document.createElement('small'); note.textContent = label; item.append(note); }
    log.append(item); scroll(); return item;
  }
  const chips = document.createElement('div'); chips.className = 'ai-chips'; chips.setAttribute('aria-label', translate('建議問題', 'Suggested questions'));
  const englishFAQs = [
    { question: 'How do I get a quote?', answer: 'Prepare an inquiry summary with your goals and preferred contact method. Review it before sending it to our team for a written quote.' },
    { question: 'How do I start an enterprise project?', answer: 'Choose one workflow. Identify the data you can authorize, the expected output and who will approve it. We can then review access and data requirements with you.' },
    { question: 'Does data leave my company?', answer: 'On-premises deployments run on company equipment. Cloud models, LINE and other external services receive the requests they handle. Check the model, network access, logs and backups before deployment.' },
    { question: 'Can I cancel before work starts?', answer: 'Consumers may cancel before work starts for a full refund. For business orders, check your signed agreement, quote or statement of work. See the Refund Policy in the footer.' }
  ];
  function renderFAQs() {
    chips.replaceChildren();
    for (const item of isEn ? englishFAQs : window.TB_AGENT_FAQ || []) {
      const button = document.createElement('button'); button.type = 'button'; button.textContent = item.question;
      button.addEventListener('click', () => localAnswer(item)); chips.append(button);
    }
  }
  if (isEn) renderFAQs();
  const faqScript = document.createElement('script'); faqScript.src = '/assets/agent-faq.generated.js'; faqScript.onload = renderFAQs; if (!isEn) document.head.append(faqScript);
  function localAnswer(item) {
    if (loading) return;
    message('user', item.question); message('assistant', item.answer, translate('官網常見問題', 'Website FAQ'));
    history = history.concat({ role: 'user', content: item.question }, { role: 'assistant', content: item.answer }).slice(-12);
  }
  function open(source) {
    if (!dialog.open) {
      opener = source || launcher; dialog.showModal(); launcher.setAttribute('aria-expanded', 'true'); launcher.hidden = true;
    }
    if (!log.childElementCount) {
      if (isEn) {
        message('assistant', "Hi, I'm Think BIG's AI assistant. Replies are generated by AI and may contain mistakes. For anything important, please rely on our written quote and contract. Would you like to start with enterprise deployment or personal plans?");
      } else {
        message('assistant', '您好，我是 Think BIG 的 AI 客服。回覆由 AI 產生，可能有誤；重要事項請以報價單與合約為準。想先了解企業導入，還是個人方案？');
      }
      const note = document.createElement('p'); note.className = 'ai-start-note'; note.textContent = isEn ? 'Start with one question' : '從一個問題開始'; log.append(note, chips);
    }
    input.focus({ preventScroll: true }); scroll();
  }
  launcher.addEventListener('click', () => open(launcher));
  dialog.querySelector('.ai-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    clearTimeout(idleTimer);
    if (chatController) chatController.abort();
    launcher.hidden = false; launcher.setAttribute('aria-expanded', 'false');
    if (opener?.isConnected) opener.focus({ preventScroll: true });
    // Send report on close if >=2 user turns
    sendEndChatReport();
  });
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const targets = Array.from(dialog.querySelectorAll('button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]')).filter(el => el.getClientRects().length && !el.closest('[hidden]'));
    const first = targets[0], last = targets.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  });
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-ai-question]'); if (!button) return;
    const id = { start: '03', privacy: '06', support: '04' }[button.dataset.aiQuestion];
    const item = (window.TB_AGENT_FAQ || []).find(x => x.id === id);
    open(button); if (item) localAnswer(item);
  });
  // ─── 一鍵三連社群卡片 ───
  let socialCard = null;
  function ensureSocialCard() {
    if (socialCard) return;
    socialCard = document.createElement('div');
    socialCard.className = 'ai-social-card';
    socialCard.setAttribute('aria-label', translate('聯繫我們的其他管道', 'Other ways to contact us'));
    const title = document.createElement('p');
    title.className = 'ai-social-title';
    title.textContent = translate('聊完了？三個地方找得到我們', 'Stay in touch');
    const btns = document.createElement('div');
    btns.className = 'ai-social-btns';
    for (const s of SOCIAL_LINKS) {
      const a = document.createElement('a');
      a.href = s.href; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.className = 'ai-social-btn'; a.innerHTML = s.icon + '<span>' + s.label + '</span>';
      btns.append(a);
    }
    socialCard.append(title, btns);
    log.append(socialCard);
    scroll();
  }

  // ─── 對話結束：送摘要報告到 Worker ───
  function sendEndChatReport() {
    if (reportSent) return;
    const userTurns = history.filter(m => m.role === 'user').length;
    if (userTurns < 2) return;
    reportSent = true;
    // Fire-and-forget; failure is silent (non-critical path)
    try {
      fetch(endpoint + '/' + 'thinkbig-' + 'end-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: sessionId, messages: history }),
        keepalive: true,  // survive page close
      }).catch(() => {});
    } catch (_) {}
  }

  // ─── 閒置計時器 ───
  function resetIdleTimer() {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      if (dialog.open && history.filter(m => m.role === 'user').length >= 1) {
        ensureSocialCard();
        sendEndChatReport();
      }
    }, IDLE_MS);
  }

  function resize() { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 112) + 'px'; }
  input.addEventListener('input', () => { resize(); resetIdleTimer(); });
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing && event.keyCode !== 229) { event.preventDefault(); composer.requestSubmit(); }
  });
  composer.addEventListener('submit', async event => {
    event.preventDefault(); const text = input.value.trim(); if (loading || !text) return;
    loading = true; send.disabled = true; input.value = ''; resize(); status.textContent = '';
    if (text.length > 12 && !/[^\s@]+@[^\s@]+|\+?\d[\d ()-]{7,}/.test(text)) latestNeed = text;
    message('user', text);
    const typing = document.createElement('div'); typing.className = 'ai-typing'; typing.setAttribute('role', 'status'); typing.setAttribute('aria-label', translate('正在整理回覆', 'Preparing a reply'));
    typing.innerHTML = '<i></i><i></i><i></i>'; log.append(typing); scroll();
    chatController = new AbortController(); const timeout = setTimeout(() => chatController?.abort(), 40000);
    const pending = history.concat({ role: 'user', content: text });
    try {
      const response = await fetch(endpoint + '/' + 'thinkbig-' + 'chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: pending }), signal: chatController.signal });
      if (!response.ok) throw new Error();
      const data = await response.json(); if (typeof data.reply !== 'string' || !data.reply.trim()) throw new Error();
      typing.remove(); message('assistant', data.reply);
      history = pending.concat({ role: 'assistant', content: data.reply.slice(0, 1200) }).slice(-12);
      if (data.inquirySuggested && !inquirySent && !inquiryCard) offerInquiry();
      // Show social card after first full exchange (1 user + 1 AI)
      if (history.filter(m => m.role === 'user').length >= 1) ensureSocialCard();
      resetIdleTimer();
    } catch (_) {
      status.replaceChildren(document.createTextNode(translate('暫時無法取得回覆。請稍後再試，或 ', 'Unable to get a reply. Try again later or ')), fallbackLink());
      if (!input.value) input.value = text; resize();
    } finally {
      clearTimeout(timeout); typing.remove(); chatController = null; loading = false; send.disabled = false;
      if (dialog.open && !inquiryCard) input.focus({ preventScroll: true });
    }
  });
  function fallbackLink() {
    const a = document.createElement('a'); a.href = line; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = translate('聯絡 LINE 顧問', 'contact us on LINE'); return a;
  }
  function offerInquiry() {
    const item = message('assistant', translate('可以先整理需求摘要，核對內容與聯絡方式後，再決定是否送出。', 'Prepare a summary, review your details and decide whether to send it.'));
    const button = document.createElement('button'); button.type = 'button'; button.className = 'ai-inline-action'; button.textContent = translate('整理諮詢摘要', 'Prepare inquiry summary'); button.addEventListener('click', beginInquiry); item.append(button); scroll();
  }
  function beginInquiry() {
    if (inquirySent) return;
    if (inquiryCard) { inquiryCard.scrollIntoView({ block: 'nearest' }); inquiryCard.querySelector('input,button')?.focus(); return; }
    inquiryCard = document.createElement('section'); inquiryCard.className = 'ai-inquiry'; inquiryCard.setAttribute('aria-label', translate('諮詢需求摘要', 'Inquiry summary')); inquiryCard.setAttribute('aria-live', 'off');
    inquiryCard.innerHTML = isEn
        ? '<h3>Describe your needs</h3><p>Summarize your needs and check the fields below. These fields are never sent to the AI.</p><form class="ai-inquiry-form"><label>Name<input name="name" autocomplete="name" maxlength="80" required></label><label>Company or industry (optional)<input name="organization" autocomplete="organization" maxlength="120"></label><label>Problem to solve<textarea name="need" rows="3" maxlength="1200" required></textarea></label><label>Scope<input name="scale" placeholder="Departments, team size or to be confirmed" maxlength="120" required></label><label>Preferred contact method<select name="contactMethod"><option value="email">Email</option><option value="phone">Phone</option><option value="line">LINE ID</option></select></label><label><span class="ai-contact-label">Email</span><input name="contact" type="email" autocomplete="email" maxlength="254" required></label><div class="ai-card-actions"><button type="button" class="ai-cancel">Cancel</button><button type="submit" class="ai-primary">Preview summary</button></div></form><div class="ai-preview" hidden></div>'
        : '<h3>整理你的需求</h3><p>請將需求整理成摘要，確認下列欄位。這些欄位不會送給 AI。</p><form class="ai-inquiry-form"><label>稱呼<input name="name" autocomplete="name" maxlength="80" required></label><label>公司／產業（可略）<input name="organization" autocomplete="organization" maxlength="120"></label><label>想解決的問題<textarea name="need" rows="3" maxlength="1200" required></textarea></label><label>規模<input name="scale" placeholder="例如：使用部門、人數，或待確認" maxlength="120" required></label><label>偏好聯絡方式<select name="contactMethod"><option value="email">Email</option><option value="phone">電話</option><option value="line">LINE ID</option></select></label><label><span class="ai-contact-label">Email</span><input name="contact" type="email" autocomplete="email" maxlength="254" required></label><div class="ai-card-actions"><button type="button" class="ai-cancel">取消</button><button type="submit" class="ai-primary">預覽摘要</button></div></form><div class="ai-preview" hidden></div>';
    const form = inquiryCard.querySelector('form'); form.elements.need.value = latestNeed.slice(0, 1200);
    form.elements.scale.value = translate('待確認', 'To be confirmed');
    form.elements.contactMethod.addEventListener('change', () => {
      const kind = form.elements.contactMethod.value, field = form.elements.contact;
      field.value = ''; field.type = kind === 'email' ? 'email' : kind === 'phone' ? 'tel' : 'text';
      field.autocomplete = kind === 'email' ? 'email' : kind === 'phone' ? 'tel' : 'off';
      field.pattern = kind === 'line' ? '[a-zA-Z0-9._-]{2,64}' : kind === 'phone' ? '[+0-9() -]{8,25}' : '.*';
      inquiryCard.querySelector('.ai-contact-label').textContent = { email: 'Email', phone: translate('電話', 'Phone'), line: translate('LINE ID（請開啟允許 ID 搜尋）', 'LINE ID (enable ID search)') }[kind];
    });
    inquiryCard.querySelector('.ai-cancel').addEventListener('click', () => { inquiryCard.remove(); inquiryCard = null; input.focus(); });
    form.addEventListener('submit', event => { event.preventDefault(); previewInquiry(form); });
    log.append(inquiryCard); scroll(); form.elements.name.focus({ preventScroll: true });
  }
  inquiryButton.addEventListener('click', beginInquiry);
  function previewInquiry(form) {
    const card = inquiryCard, preview = card.querySelector('.ai-preview');
    const data = Object.fromEntries(new FormData(form));
    for (const key of Object.keys(data)) data[key] = data[key].trim();
    if (!data.name || !data.need || !data.scale || !data.contact) { form.reportValidity(); return; }
    data.id = crypto.randomUUID(); data.consent = true;
    form.hidden = true; preview.hidden = false;
    preview.innerHTML = isEn
        ? '<h4 tabindex="-1">Review your summary</h4><dl></dl><p class="ai-retention">We use your summary and contact details to reply and follow up. We keep them for two years from submission, then delete them. Encrypted archives may remain for up to 90 more days. Request early deletion anytime by emailing AI@thinkbigtw.com or messaging our official LINE account. We reply within 14 days. We do not retain the full conversation.</p><label class="ai-consent"><input type="checkbox">I agree to share this summary and contact information with Think BIG so an advisor can contact me.</label><div class="ai-card-actions"><button type="button" class="ai-edit">Edit</button><button type="button" class="ai-primary ai-confirm" disabled>Confirm and send</button></div><p class="ai-receipt" role="status"></p>'
        : '<h4 tabindex="-1">確認需求摘要</h4><dl></dl><p class="ai-retention">本卡摘要與聯絡方式用於回覆本次諮詢及後續聯繫，自送出日起保存 2 年，期滿刪除，加密封存最多再 90 天。您可以隨時寄信至 AI@thinkbigtw.com 或透過 LINE 官方帳號要求提早刪除，我們會在 14 天內回覆。本公司不保存整段對話。</p><label class="ai-consent"><input type="checkbox">我同意將以上摘要與聯絡資料交給 Think BIG 顧問聯繫。</label><div class="ai-card-actions"><button type="button" class="ai-edit">返回編輯</button><button type="button" class="ai-primary ai-confirm" disabled>確認送出</button></div><p class="ai-receipt" role="status"></p>';
    const labels = { name: translate('稱呼', 'Name'), organization: translate('公司／產業', 'Company or industry'), need: translate('想解決的問題', 'Problem to solve'), scale: translate('規模', 'Scope'), contactMethod: translate('聯絡方式', 'Contact method'), contact: translate('聯絡資料', 'Contact details') };
    for (const [key, label] of Object.entries(labels)) {
      const term = document.createElement('dt'), value = document.createElement('dd'); term.textContent = label;
      value.textContent = key === 'contactMethod' ? { email: 'Email', phone: translate('電話', 'Phone'), line: 'LINE ID' }[data[key]] : data[key] || translate('未填寫', 'Not provided'); preview.querySelector('dl').append(term, value);
    }
    const consent = preview.querySelector('input'), confirm = preview.querySelector('.ai-confirm'), edit = preview.querySelector('.ai-edit'), receipt = preview.querySelector('.ai-receipt');
    let attempts = 0, submitting = false, exhausted = false;
    consent.addEventListener('change', () => { confirm.disabled = !consent.checked || submitting || exhausted; });
    edit.addEventListener('click', () => { preview.hidden = true; preview.replaceChildren(); form.hidden = false; form.elements.name.focus(); });
    confirm.addEventListener('click', async () => {
      if (!consent.checked || submitting || exhausted) return;
      attempts++; submitting = true; confirm.disabled = true; consent.disabled = true; edit.disabled = true;
      receipt.textContent = translate('正在送出…', 'Sending…');
      const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 15000);
      try {
        const response = await fetch(endpoint + '/' + 'thinkbig-' + 'inquiry', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), signal: controller.signal });
        if (!response.ok) {
          if ([400, 403, 409, 429].includes(response.status)) exhausted = true;
          throw new Error(response.status === 429 ? 'rate' : 'failed');
        }
        const result = await response.json(); if (result.accepted !== true) throw new Error('failed');
        if (typeof gtag === 'function') { try { gtag('event', 'generate_lead', { method: 'ask_ai_widget' }); } catch (_) {} }
        inquirySent = true; inquiryButton.disabled = true;
        card.replaceChildren(); const done = document.createElement('p'); done.setAttribute('role', 'status'); done.textContent = translate('已送出，顧問會主動與你聯繫', 'Sent. Our team will contact you.'); card.append(done);
        form.reset(); for (const key of Object.keys(data)) delete data[key];
      } catch (error) {
        exhausted = exhausted || attempts >= 3;
        receipt.replaceChildren(document.createTextNode(error.message === 'rate' ? translate('送出次數較多，請稍後再試，或 ', 'Too many attempts. Try again later or ') : translate('尚未確認收件。', 'Receipt unconfirmed. ')+(exhausted ? translate('請改用 ', 'Please ') : translate('可重試同一份摘要，或 ', 'Retry this summary or '))), fallbackLink());
        confirm.textContent = exhausted ? translate('請使用 LINE 聯繫', 'Contact us on LINE') : translate('重試送出（', 'Retry (')+attempts+translate('/3）', '/3)');
      } finally {
        clearTimeout(timer); submitting = false; confirm.disabled = exhausted || inquirySent; scroll();
      }
    });
    scroll(); preview.querySelector('h4').focus({ preventScroll: true });
  }
  // Resize the sheet above the virtual keyboard without changing document scroll.
  function viewport() {
    const view = window.visualViewport; if (!view) return;
    dialog.style.setProperty('--ai-viewport', view.height + 'px');
    dialog.style.setProperty('--ai-keyboard-inset', Math.max(0, window.innerHeight - view.height - view.offsetTop) + 'px');
  }
  window.visualViewport?.addEventListener('resize', viewport);
  window.visualViewport?.addEventListener('scroll', viewport); viewport();
  window.toggleChat = () => dialog.open ? dialog.close() : open(document.activeElement);
  window.askQuick = text => { open(document.activeElement); input.value = text; resize(); };
  // GA4: LINE clicks report as `line_click` (same name as nav.js). nav.js already
  // tracks every LINE link, so only fall back here on pages that do not load it.
  document.addEventListener('click', e => {
    if (window.__tbNavLoaded) return;
    const a = e.target.closest('a[href*="lin.ee"]');
    if (!a) return;
    try { if (typeof gtag === 'function') { const lp = { page_location: location.href, page_path: location.pathname, link_url: a.href, cta: 'inline' }; gtag('event', 'click_line', lp); gtag('event', 'line_click', lp); } } catch (_) {}
  }, { passive: true });
})();
