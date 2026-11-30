/* P1 finance behavior: payables, aging, statements and checks (manual + Agent), Chinese and English.
   JSDOM_MODULE=/path/to/jsdom node scripts/test-erp-finance.cjs */
const assert=require('node:assert/strict');
const {boot}=require('./test-portfolio-dom.cjs');
const tick=()=>new Promise(r=>setTimeout(r,0));
const offset=days=>{const d=new Date();d.setDate(d.getDate()+days);return d.toLocaleDateString('sv-SE');};
(async()=>{let checks=0;for(const en of [false,true]){
 const b=boot(en),{q,w,click,input,submit,nav,data,errors}=b;
 const qa=s=>[...w.document.querySelectorAll(s)];
 const agent=text=>{input('#agent-input',text);submit('#agent-form');};
 const unpaid=(d,type,party)=>[...d.orders.filter(o=>o.type===type&&(o.status||'posted')==='posted'&&o.paid===false&&o.partyId===party).map(o=>o.total),...d.openItems.filter(i=>i.kind===(type==='purchase'?'ap':'ar')&&!i.paid&&i.partyId===party).map(i=>i.amount)].reduce((a,b)=>a+b,0);
 click('[data-action=tour-skip]');
 // Seed: opening balances, 30-day supplier terms and fictional checks.
 let d=data();assert.equal(d.financeVersion,1);assert.equal(d.openItems.length,5);assert.equal(d.checks.length,8);assert.equal(d.payments.length,0);
 assert.equal(d.orders.filter(o=>o.type==='purchase'&&o.paid===false).length,15);assert.equal(d.orders.length,120);checks+=6;
 for(const v of ['payables','aging','statements','checks']){nav(v);assert.ok(q('#erp-content').textContent.trim().length>200,v);assert.ok(q(`#module-nav [data-view=${v}][aria-current=page]`));checks+=2;}
 // Payables: manual payment slip settles every selected document, undo restores.
 nav('payables');input('[data-fin-supplier]','S02');const s02=unpaid(data(),'purchase','S02');assert.ok(s02>0);
 assert.equal(qa('#erp-content [data-fin-form=payment] [name=ref]').length,data().orders.filter(o=>o.type==='purchase'&&o.paid===false&&o.partyId==='S02').length+1);
 submit('#erp-content [data-fin-form=payment]');d=data();assert.equal(d.payments.length,1);assert.equal(d.payments[0].amount,s02);assert.equal(unpaid(d,'purchase','S02'),0);assert.ok(d.openItems.find(i=>i.id==='OB-AP-01').paid);checks+=5;
 assert.ok(q('#erp-content').textContent.includes('PAY-001'));click('[data-action=undo]');assert.equal(data().payments.length,0);assert.equal(unpaid(data(),'purchase','S02'),s02);checks+=3;
 // Paying by check issues a check with the same amount.
 nav('payables');input('[data-fin-supplier]','S04');input('#erp-content [data-fin-form=payment] [name=method]','check');input('#erp-content [data-fin-form=payment] [name=checkDue]',offset(45));const s04=unpaid(data(),'purchase','S04');submit('#erp-content [data-fin-form=payment]');
 d=data();const issued=d.checks.find(c=>c.id===d.payments[0].checkId);assert.equal(issued.kind,'issued');assert.equal(issued.amount,s04);assert.equal(issued.dueDate,offset(45));checks+=3;
 click('[data-fin-overdue]');assert.ok(qa('#erp-content table')[0].querySelectorAll('tbody tr').length>0);assert.ok([...qa('#erp-content table')[0].querySelectorAll('tbody tr')].every(r=>/逾期|overdue/.test(r.textContent)));click('[data-fin-overdue]');checks+=2;
 // Aging: receivables include 61–90 and 90+ bands; totals reconcile to unpaid documents.
 nav('aging');const ar=q('#erp-content .aging-table');assert.ok(ar.textContent.includes(en?'Demo stationery store C06':'示範文具行 C06'));assert.ok(q('#erp-content svg.report-chart'));
 const totalCell=[...ar.querySelectorAll('tbody tr')].at(-1).lastElementChild.textContent.replace(/[^\d.]/g,'');
 d=data();const allAr=d.customers.reduce((n,c)=>n+unpaid(d,'sale',c.id),0);assert.equal(Number(totalCell),allAr/100);checks+=3;
 input('[data-fin-aging]','ap');assert.ok(q('#erp-content .aging-table').textContent.includes(en?'Demo supplier S01':'示範供應商 S01'));checks++;
 // Statements: closing balance this month equals the party's unpaid total, for every customer and supplier.
 nav('statements');for(const kind of ['ar','ap']){input('[data-fin-stmt=kind]',kind);for(const p of (kind==='ar'?data().customers:data().suppliers)){input('[data-fin-stmt=party]',p.id);const last=[...q('#erp-content .statement-table tbody').children].at(-1).lastElementChild.textContent.replace(/[^\d.-]/g,'');assert.equal(Number(last),unpaid(data(),kind==='ar'?'sale':'purchase',p.id)/100,`${kind} ${p.id}`);checks++;}}
 input('[data-fin-stmt=kind]','ar');input('[data-fin-stmt=party]','C03');click('#erp-content [data-action=print-statement]');assert.ok(q('#detail-dialog').open);assert.ok(q('#detail-body .print-sheet .statement-table'));assert.match(q('#detail-title').textContent,/客戶對帳單|Customer statement/);click('#detail-dialog [data-action=close-dialog]');checks+=3;
 click('[data-action=export]');const csv=await b.readBlob();assert.ok(csv.includes(en?'Demo stationery store C03':'示範文具行 C03'));assert.ok(csv.includes(en?'Balance brought forward':'前期餘額'));checks+=2;
 // Checks: reminders, aging, receive, clear with confirmation, undo.
 nav('checks');assert.ok(q('#erp-content .morning').textContent.includes('DM100231'));assert.ok(q('#erp-content .morning').textContent.includes('DM100198'));assert.equal(q('#erp-content .checks-table tbody').children.length,data().checks.length);checks+=3;
 const form=qa('#erp-content [data-fin-form=check]')[0];form.querySelector('[name=partyId]').value='C08';form.querySelector('[name=amount]').value='4321';form.querySelector('[name=no]').value='QA-CHECK-1';form.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
 d=data();const rec=d.checks.find(c=>c.no==='QA-CHECK-1');assert.equal(rec.kind,'received');assert.equal(rec.amount,432100);assert.equal(rec.status,'open');checks+=3;
 const again=qa('#erp-content [data-fin-form=check]')[0];again.querySelector('[name=no]').value='QA-CHECK-1';again.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));assert.equal(data().checks.filter(c=>c.no==='QA-CHECK-1').length,1);assert.match(q('#app-status').textContent,/已登記過|already recorded/);checks+=2;
 click('#erp-content [data-action=fin-clear][data-id="CK-001"]');q('#confirm-dialog').close('cancel');await tick();assert.equal(data().checks.find(c=>c.id==='CK-001').status,'open');
 click('#erp-content [data-action=fin-clear][data-id="CK-001"]');q('#confirm-dialog').close('confirm');await tick();assert.equal(data().checks.find(c=>c.id==='CK-001').status,'cleared');click('[data-action=undo]');assert.equal(data().checks.find(c=>c.id==='CK-001').status,'open');checks+=3;
 input('[data-fin-checks]','issued');assert.ok([...q('#erp-content .checks-table tbody').children].every(r=>/應付票據|Issued/.test(r.textContent)));checks++;
 // Agent: read-only answers do not write; actions wait for confirmation.
 click('[data-mode=agent]');let before=w.localStorage.getItem('tb-erp-demo-v1');
 agent(en?'Which supplier do we owe the most?':'欠廠商最多的是誰？');assert.match(q('#agent-result').textContent,/欠最多|owe the most/);assert.ok(q('#agent-data [data-fin-form=payment]'));
 agent(en?'Which receivables are over 60 days past due?':'應收帳款超過 60 天的有哪些？');assert.ok(q('#agent-result').textContent.includes(en?'C03':'C03'));assert.ok(q('#agent-result').textContent.includes('C06'));assert.ok(q('#agent-data .aging-table'));
 agent(en?'Prepare this month’s statement for C01':'幫我出 C01 這個月的對帳單');assert.match(q('#agent-result').textContent,/期末餘額|closing/);assert.ok(q('#agent-data .statement-table'));click('#agent-result [data-action=print-statement]');assert.ok(q('#detail-dialog').open);click('#detail-dialog [data-action=close-dialog]');
 agent(en?'Which checks are due next week?':'下週有哪些票要兌現？');assert.match(q('#agent-result').textContent,/要兌現 \d+ 張|\d+ checks due/);assert.ok(q('#agent-data .checks-table'));
 assert.equal(w.localStorage.getItem('tb-erp-demo-v1'),before,'read-only answers must not write');checks+=9;
 agent(en?'Received a 1200 check from C02, due in 30 days':'收到 C02 支票 1200 元，30 天後到期');assert.ok(q('#ops-agent-confirm[data-fin-form=check]'));assert.equal(q('#ops-agent-confirm [name=partyId]').value,'C02');assert.equal(q('#ops-agent-confirm [name=amount]').value,'1200');assert.equal(q('#ops-agent-confirm [name=dueDate]').value,offset(30));assert.equal(w.localStorage.getItem('tb-erp-demo-v1'),before);
 submit('#ops-agent-confirm');d=data();assert.equal(d.checks.at(-1).amount,120000);assert.equal(d.checks.at(-1).partyId,'C02');assert.equal(q('#ops-agent-confirm'),null);assert.ok(q('#agent-result .agent-receipt'));checks+=9;
 agent(en?'Pay everything we owe S02':'把欠示範供應商 S02 的貨款全部付清');assert.ok(q('#ops-agent-confirm[data-fin-form=payment]'));const owed=unpaid(data(),'purchase','S02');assert.ok(owed>0);before=w.localStorage.getItem('tb-erp-demo-v1');
 click('#agent-preview [data-action=agent-cancel]');assert.equal(w.localStorage.getItem('tb-erp-demo-v1'),before);
 agent(en?'Pay everything we owe S02':'把欠示範供應商 S02 的貨款全部付清');submit('#ops-agent-confirm');assert.equal(unpaid(data(),'purchase','S02'),0);assert.equal(data().payments.at(-1).amount,owed);
 click('#agent-result [data-action=undo]');assert.equal(unpaid(data(),'purchase','S02'),owed);checks+=6;
 // Existing phrases keep their routes.
 agent(en?'Which payments are over 30 days overdue':'哪些客戶超過 30 天沒付款');assert.equal(q('#agent-data [data-ops-overdue]').checked,true);
 agent(en?'Morning brief':'每日晨報');assert.match(q('#agent-result').textContent,/票據|checks are due/);checks+=2;
 // Legacy saves upgrade in place; corrupt finance data is preserved and flagged.
 const legacy=data();for(const k of ['financeVersion','openItems','payments','checks'])delete legacy[k];const up=boot(en,JSON.stringify(legacy));assert.equal(up.q('#storage-status').textContent,'');up.nav('checks');assert.ok(up.q('#erp-content .checks-table'));assert.deepEqual(up.errors,[]);up.w.close();
 const bad=data();bad.checks[0].amount=-1;const broken=boot(en,JSON.stringify(bad));assert.ok(broken.q('#storage-status').textContent);assert.equal(broken.w.localStorage.getItem('tb-erp-demo-v1'),JSON.stringify(bad));broken.w.close();checks+=5;
 for(const k of ['customers','suppliers']){const empty=data();empty[k]=[];const e=boot(en,JSON.stringify(empty));assert.ok(e.q('#storage-status').textContent,k);assert.ok(e.q('#erp-content').textContent.length>50,k+' renders');assert.deepEqual(e.errors,[]);e.w.close();checks+=3;}
 // Nothing in the new modules may contain a raw script tag from data.
 assert.equal(q('#erp-content script'),null);assert.deepEqual(errors,[]);checks+=2;w.close();
 }console.log(`PASS: ${checks} P1 finance assertions (payables, aging, statements, checks; manual + Agent; Chinese + English).`);
})().catch(e=>{console.error(e);process.exitCode=1});
