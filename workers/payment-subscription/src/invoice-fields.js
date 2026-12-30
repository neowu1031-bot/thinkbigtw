export function invoiceData(form) {
  const kind = form.get('kind');
  const email = form.get('email')?.trim();
  if (!email || email.length > 254 || !/^[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(email))
    return '請填寫正確的 Email。';
  if (kind === 'email') return { kind, email };
  if (kind === 'barcode') {
    const barcode = form.get('barcode');
    if (!/^\/[a-zA-Z0-9+.\-]{7}$/.test(barcode))
      return '手機條碼請填 / 加 7 碼英文字母、數字或 + - .';
    return { kind, email, barcode: barcode.toUpperCase() };
  }
  if (kind !== 'company') return '請選擇發票怎麼開。';
  const taxId = form.get('taxId');
  const title = form.get('title')?.trim();
  if (!title || title.length > 100 || /[\x00-\x1f\x7f]/.test(title)) return '請填寫公司抬頭（最多 100 字）。';
  if (!/^\d{8}$/.test(taxId)) return '統一編號請填 8 碼數字。';
  const sum = [1,2,1,2,1,2,4,1].reduce((total, weight, index) => {
    const product = weight * Number(taxId[index]);
    return total + Math.floor(product / 10) + product % 10;
  }, 0);
  if (sum % 5 && !(taxId[6] === '7' && (sum + 1) % 5 === 0)) return '請確認統一編號是否正確。';
  return { kind, email, taxId, title };
}

export function invoiceNotice(data, amount) {
  const lines = ['Email：' + data.email];
  if (data.kind === 'company') {
    const net = Math.round(amount / 1.05);
    lines.push('公司：' + data.title, '統一編號：' + data.taxId, `未稅金額 ${net} 元，稅額 ${amount - net} 元`);
  } else {
    lines.push(data.barcode ? '手機條碼：' + data.barcode : '個人發票寄到 Email');
  }
  return lines.join('\n');
}

export function invoiceFields(data, esc, nonce) {
  const kind = data.kind || 'barcode';
  const radio = (value, label) => `<label><input type="radio" name="kind" value="${value}" ${kind === value ? 'checked' : ''}>${label}</label>`;
  return `<fieldset><legend>發票怎麼開</legend>
    ${radio('barcode', '個人 · 手機條碼載具')}
    ${radio('email', '個人 · 寄到 Email')}
    ${radio('company', '公司')}
    <div id="barcode" ${kind !== 'barcode' ? 'hidden' : ''}>
      <label>手機條碼<input name="barcode" placeholder="/ABC1234" maxlength="8" pattern="/[A-Za-z0-9+.\\-]{7}" value="${esc(data.barcode)}"></label>
    </div>
    <div id="company" ${kind !== 'company' ? 'hidden' : ''}>
      <label>統一編號<input name="taxId" inputmode="numeric" maxlength="8" pattern="[0-9]{8}" value="${esc(data.taxId)}"></label>
      <label>公司抬頭<input name="title" maxlength="100" value="${esc(data.title)}"></label>
    </div>
    <label>Email（寄通知用）<input type="email" name="email" required maxlength="254" autocomplete="email" value="${esc(data.email)}"></label>
    <small>資料只用來開立這筆付款的電子發票。 <a href="https://thinkbigtw.com/privacy.html" target="_blank" rel="noopener">隱私權政策</a></small>
    </fieldset>
    <script nonce="${nonce}">
    const validate = ${invoiceData.toString()};
    const form = document.forms[0];
    form.addEventListener('submit', event => {
      const error = validate(new FormData(form));
      if (typeof error !== 'string') return;
      event.preventDefault();
      const input = form.elements[error.includes('統一編號') ? 'taxId' :
        error.includes('抬頭') ? 'title' : error.includes('Email') ? 'email' : 'barcode'];
      input.setCustomValidity(error);
      input.reportValidity();
    });
    function update() {
      for (const id of ['barcode','company']) {
        const group = document.getElementById(id);
        group.hidden = form.elements.kind.value !== id;
        for (const input of group.querySelectorAll('input')) {
          input.disabled = group.hidden;
          input.required = !group.hidden;
        }
      }
    }
    form.addEventListener('change', update);
    form.elements.barcode.addEventListener('input', event => {
      const input = event.target;
      const pos = input.selectionStart;
      input.value = input.value.replace(/[a-z]/g, c => c.toUpperCase());
      input.setSelectionRange(pos, pos);
    });
    for (const input of form.querySelectorAll('input')) {
      input.addEventListener('input', () => input.setCustomValidity(''));
      input.addEventListener('invalid', () => input.setCustomValidity({
        barcode:'請填 / 加 7 碼英文字母、數字或 + - .',
        email:'請填寫正確的 Email。', title:'請填寫公司抬頭。', taxId:'請填寫 8 碼統一編號。'
      }[input.name] || '請選擇付款方式。'));
    }
    update();
    addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
    </script>`;
}
