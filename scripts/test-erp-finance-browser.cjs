/* Native Chrome acceptance for the P1 finance modules at 375 and 1280 px, both languages.
   Serve the repo on localhost:8766 first. PLAYWRIGHT_MODULE=/path/to/playwright node scripts/test-erp-finance-browser.cjs */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const origin=process.env.REVIEW_ORIGIN||'http://127.0.0.1:8766';
const out=process.env.REVIEW_OUTPUT||path.resolve(__dirname,'../docs/verification/erp-finance-p1');
const KEY='tb-erp-demo-v1';
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 const results=[];
 try{
  for(const width of [375,1280])for(const en of [false,true]){
   const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
   await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.fulfill({status:200,body:''}));
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
   await page.addInitScript(()=>{try{localStorage.setItem('tb-erp-tour','done');localStorage.setItem('tb-erp-theme','light');}catch(_){}});
   await page.goto(origin+`/portfolio/erp-demo/${en?'en/':''}`);await page.waitForLoadState('networkidle');
   const data=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),KEY);
   const noOverflow=async label=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${label}: overflow at ${width}px`);
   const shot=async name=>page.screenshot({path:path.join(out,`${width}-${en?'en':'zh'}-${name}.png`),fullPage:true});
   const nav=v=>page.locator(`#module-nav [data-view="${v}"]`).click();
   const ask=async text=>{await page.locator('#agent-input').fill(text);await page.locator('#agent-form [type=submit]').click();};
   for(const v of ['payables','aging','statements','checks']){await nav(v);await page.locator('#module-title').waitFor();await noOverflow(v);assert.ok((await page.locator('#erp-content').innerText()).length>200);await shot(`manual-${v}`);}
   // Manual payment by check, then undo.
   await nav('payables');await page.locator('#erp-content [data-fin-supplier]').selectOption('S02');
   await page.locator('#erp-content [data-fin-form=payment] [name=method]').selectOption('check');
   await page.locator('#erp-content [data-fin-form=payment] button.primary').click();
   let d=await data();assert.equal(d.payments.length,1);assert.ok(d.payments[0].checkId);
   await page.locator('#undo-toast [data-action=undo]').click();assert.equal((await data()).payments.length,0);
   // Customer statement print preview.
   await nav('statements');await page.locator('#erp-content [data-fin-stmt=party]').selectOption('C03');await page.locator('#erp-content [data-action=print-statement]').click();
   assert.ok(await page.locator('#detail-dialog .statement-table').isVisible());await noOverflow('statement dialog');await shot('statement-print');
   await page.emulateMedia({media:'print'});assert.ok(await page.locator('#tb-nav').isHidden());await page.emulateMedia({media:'screen'});await page.keyboard.press('Escape');
   // Check clearing with confirmation.
   await nav('checks');await page.locator('#erp-content [data-action=fin-clear][data-id="CK-001"]').click();await page.locator('#confirm-dialog [value=confirm]').click();
   await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).checks.find(c=>c.id==='CK-001').status==='cleared',KEY);
   await page.locator('#undo-toast [data-action=undo]').click();
   // Agent: answers and confirm-before-write cards.
   await page.locator('[data-mode=agent]').click();
   await ask(en?'Which checks are due next week?':'下週有哪些票要兌現？');assert.match(await page.locator('#agent-result').innerText(),/要兌現|checks due/);await noOverflow('agent checks');await shot('agent-checks');
   await ask(en?'Which supplier do we owe the most?':'欠廠商最多的是誰？');assert.match(await page.locator('#agent-result').innerText(),/欠最多|owe the most/);await shot('agent-payables');
   await ask(en?'Which receivables are over 60 days past due?':'應收帳款超過 60 天的有哪些？');assert.match(await page.locator('#agent-result').innerText(),/C06/);await shot('agent-aging');
   await ask(en?'Prepare this month’s statement for C01':'幫我出 C01 這個月的對帳單');assert.ok(await page.locator('#agent-data .statement-table').isVisible());await shot('agent-statement');
   const before=JSON.stringify(await data());
   await ask(en?'Pay everything we owe S02':'把欠示範供應商 S02 的貨款全部付清');assert.ok(await page.locator('#ops-agent-confirm').isVisible());assert.equal(JSON.stringify(await data()),before);await noOverflow('agent pay preview');await shot('agent-pay-preview');
   await page.locator('#ops-agent-confirm [type=submit]').click();assert.equal((await data()).payments.length,1);assert.ok(await page.locator('#agent-result .agent-receipt').isVisible());
   await ask(en?'Received a 1200 check from C02, due in 30 days':'收到 C02 支票 1200 元，30 天後到期');assert.equal(await page.locator('#ops-agent-confirm [name=amount]').inputValue(),'1200');await shot('agent-check-preview');
   await page.locator('#ops-agent-confirm [type=submit]').click();assert.equal((await data()).checks.at(-1).amount,120000);
   await noOverflow('agent done');
   if(width<=480){await page.locator('[data-mode=manual]').click();for(const v of ['payables','aging','checks','statements']){await nav(v);const shape=await page.evaluate(()=>[...document.querySelectorAll('#erp-content table.fin-cards')].map(t=>({thead:getComputedStyle(t.querySelector('thead')).position,row:getComputedStyle(t.querySelector('tbody tr')).display,narrow:t.getBoundingClientRect().width<=innerWidth})));assert.ok(shape.length,v);assert.ok(shape.every(s=>s.thead==='absolute'&&s.row==='grid'&&s.narrow),v+' cards');await noOverflow(v+' cards');}}
   assert.deepEqual(errors,[]);results.push({width,en,consoleErrors:errors.length});await context.close();
  }
  fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(results,null,2));console.log('PASS',JSON.stringify(results));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
