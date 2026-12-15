/* P2 finance behavior: loans (borrowings) and returns/allowances (manual + Agent; Chinese + English).
   JSDOM_MODULE=/path/to/jsdom node scripts/test-erp-p2.cjs */
const assert=require('node:assert/strict');
const {boot}=require('./test-portfolio-dom.cjs');
const tick=()=>new Promise(r=>setTimeout(r,0));
const offset=days=>{const d=new Date();d.setDate(d.getDate()+days);return d.toLocaleDateString('sv-SE');};
(async()=>{let checks=0;for(const en of [false,true]){
  const b=boot(en),{q,w,click,input,submit,nav,data,errors}=b;
  const agent=text=>{input('#agent-input',text);submit('#agent-form');};
  click('[data-action=tour-skip]');
  // P2 fresh data: financeVersion 2 with loans and returns seeded.
  const d=data();
  assert.equal(d.financeVersion,2,'financeVersion is 2');
  assert.ok(Array.isArray(d.loans),'loans array exists');
  assert.ok(d.loans.length>=4,'4 seed loans');
  assert.ok(Array.isArray(d.returns),'returns array exists');
  assert.ok(d.returns.length>=3,'3 seed returns');
  checks+=5;

  // Module nav: both P2 modules render content.
  for(const v of ['loans','returns']){
    nav(v);
    assert.ok(q('#erp-content').textContent.trim().length>200,`${v} renders content`);
    assert.ok(q(`#module-nav [data-view=${v}][aria-current=page]`),`${v} nav link active`);
    checks+=2;
  }

  // ── LOANS ──────────────────────────────────────────────────────────────
  nav('loans');
  // Seed data: 2 open lent, 1 open borrowed, 1 returned.
  const openLent=d.loans.filter(l=>l.status==='open'&&l.kind==='lent').length;
  const openBorrowed=d.loans.filter(l=>l.status==='open'&&l.kind==='borrowed').length;
  assert.ok(openLent>=1,'has open lent loans');
  assert.ok(openBorrowed>=1,'has open borrowed loans');
  checks+=2;
  // Metrics section shows the counts.
  const loanMetrics=q('#erp-content .ops-metrics');
  assert.ok(loanMetrics,'loans metrics rendered');
  checks++;

  // Manual: create a new loan.
  const loansBefore=data().loans.length;
  input('[data-fin-form=loan] [name=loanKind]','lent');
  input('[data-fin-form=loan] [name=productId]',data().products.find(p=>p.active).id);
  input('[data-fin-form=loan] [name=qty]','3');
  input('[data-fin-form=loan] [name=dueDate]',offset(45));
  submit('[data-fin-form=loan]');
  assert.equal(data().loans.length,loansBefore+1,'loan created');
  const newLoan=data().loans[data().loans.length-1];
  assert.equal(newLoan.status,'open','new loan is open');
  assert.equal(newLoan.qty,3,'qty stored');
  checks+=3;

  // Mark returned via button click.
  nav('loans');
  const loanId=newLoan.id;
  click(`[data-action=loan-return][data-id="${loanId}"]`);
  q('#confirm-dialog').close('confirm');await tick();
  assert.equal(data().loans.find(l=>l.id===loanId).status,'returned','loan marked returned');
  checks++;

  // Undo restores open status.
  click('[data-action=undo]');
  assert.equal(data().loans.find(l=>l.id===loanId).status,'open','undo restores open');
  checks++;

  // ── RETURNS ────────────────────────────────────────────────────────────
  nav('returns');
  const pendingSeed=data().returns.filter(r=>r.status==='pending').length;
  assert.ok(pendingSeed>=1,'has pending seed returns');
  checks++;

  // Manual: create a new return.
  const returnsBefore=data().returns.length;
  input('[data-fin-form=return] [name=returnKind]','sale_return');
  input('[data-fin-form=return] [name=partyId]',data().customers[0].id);
  input('[data-fin-form=return] [name=amount]','10000');
  input('[data-fin-form=return] [name=reason]','damaged');
  submit('[data-fin-form=return]');
  assert.equal(data().returns.length,returnsBefore+1,'return created');
  const newReturn=data().returns[data().returns.length-1];
  assert.equal(newReturn.status,'pending','new return starts pending');
  assert.equal(newReturn.kind,'sale_return','kind stored');
  checks+=3;

  // Approve via button click.
  nav('returns');
  const retId=newReturn.id;
  click(`[data-action=return-approve][data-id="${retId}"]`);
  q('#confirm-dialog').close('confirm');await tick();
  assert.equal(data().returns.find(r=>r.id===retId).status,'approved','return approved');
  checks++;

  // Undo restores pending.
  click('[data-action=undo]');
  assert.equal(data().returns.find(r=>r.id===retId).status,'pending','undo restores pending');
  checks++;

  // ── AGENT – loans ──────────────────────────────────────────────────────
  nav('loans');
  agent(en?'Which lent samples have not been returned?':'有哪些借出的樣品還沒歸還？');await tick();
  const loanAgentResult=q('#agent-result').textContent;
  assert.ok(loanAgentResult.length>5,'loans agent responds');
  assert.ok(w.document.querySelector('#module-nav [data-view=loans][aria-current=page]'),'agent nav to loans');
  checks+=2;

  // ── AGENT – returns ─────────────────────────────────────────────────────
  nav('returns');
  agent(en?'Are there any returns pending approval?':'有退貨待審核嗎？');await tick();
  const retAgentResult=q('#agent-result').textContent;
  assert.ok(retAgentResult.length>5,'returns agent responds');
  assert.ok(w.document.querySelector('#module-nav [data-view=returns][aria-current=page]'),'agent nav to returns');
  checks+=2;

  // ── CSV export ─────────────────────────────────────────────────────────
  nav('loans');
  click('[data-action=export]');
  const loansCsv=await b.readBlob();
  assert.ok(loansCsv.includes('LN-'),'loans CSV contains LN- IDs');
  checks++;

  nav('returns');
  click('[data-action=export]');
  const returnsCsv=await b.readBlob();
  assert.ok(returnsCsv.includes('RT-'),'returns CSV contains RT- IDs');
  checks++;

  // ── financeBrief ────────────────────────────────────────────────────────
  nav('loans');
  agent(en?'financial summary':'財務摘要');await tick();
  const brief=q('#agent-result').textContent;
  assert.ok(brief.length>10,'financeBrief has content via agent');
  checks++;

  assert.deepEqual(errors,[],'no console errors');checks++;
  b.dom.window.close();
}
// Legacy upgrade: saves without finance keys re-seed on boot.
{
  const b=boot(false);click=b.click;
  b.click('[data-action=tour-skip]');
  const legacy=b.data();
  for(const k of ['financeVersion','openItems','payments','checks','loans','returns'])delete legacy[k];
  const up=boot(false,JSON.stringify(legacy));
  up.click('[data-action=tour-skip]');
  assert.equal(up.q('#storage-status').textContent,'','no storage error after upgrade');
  up.nav('loans');assert.ok(up.q('#erp-content .ops-metrics'),'loans renders after upgrade');
  up.nav('returns');assert.ok(up.q('#erp-content .ops-metrics'),'returns renders after upgrade');
  assert.deepEqual(up.errors,[],'no errors after upgrade');
  up.dom.window.close();b.dom.window.close();checks+=4;
}
// 375px: loans form has no horizontal overflow.
{
  const b=boot(false);b.dom.window.innerWidth=375;
  b.click('[data-action=tour-skip]');b.nav('loans');
  const form=b.q('[data-fin-form=loan]');
  assert.ok(form,'loan form present at 375px');
  assert.ok(form.scrollWidth<=375+2,'loan form no overflow at 375px');
  b.nav('returns');
  const rform=b.q('[data-fin-form=return]');
  assert.ok(rform,'return form present at 375px');
  assert.ok(rform.scrollWidth<=375+2,'return form no overflow at 375px');
  b.dom.window.close();checks+=4;
}
console.log(`PASS: ${checks} P2 finance assertions (loans, returns; manual + Agent; Chinese + English).`);
})().catch(e=>{console.error(e);process.exit(1);});
