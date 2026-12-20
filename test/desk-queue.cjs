// Requires the running desk-local.sh fixture and node test/desk-local.cjs.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const api = 'http://127.0.0.1:4174/api/';
async function check() {
  async function lead(path) {
    const response = await fetch(api+path,{headers:{'X-Desk-Actor':'lead'}});
    assert.equal(response.status,200,path);
    return response.json();
  }
  const primary = await lead('local/fixture');
  const {companies} = await lead('auditor/companies?scope=mine');
  const {mixed:threeStates,empty:noTasks} = primary.reviewMonths;
  const scopes = await Promise.all([primary,...primary.additional,threeStates,noTasks].map(async scope => ({
    ...scope,
    queue:await lead('auditor/review?companyId='+scope.companyId+'&period='+scope.period),
    overview:await lead('auditor/companies/'+scope.companyId+'/overview?period='+scope.period),
    backlog:companies.find(c=>c.companyId===scope.companyId).openItems
  })));
  const [fixture] = scopes;
  const states = ['open','waiting_owner','resolved'];
  const second = scopes.find(s => s.companyId !== fixture.companyId && s.period === fixture.period);
  const mixed = scopes.find(s => states.every(state=>s.queue.items.some(i=>i.state===state)));
  const empty = scopes.find(s => !s.queue.items.length && !s.queue.summary.totalEntries);
  const later = scopes.find(s => s.companyId===fixture.companyId && s.period!==fixture.period &&
    s!==mixed && s.queue.items.some(i=>i.entryId===s.entryId));
  assert.ok(second && later && mixed && empty,'Expected two companies, another populated month, mixed states and an empty month');
  const browser = await chromium.launch({channel:'chrome'});
  try {
    for (const lang of ['th','en']) {
      const page = await browser.newPage({viewport:{width:1280,height:820}});
      page.setDefaultTimeout(5000);
      const errors = [];
      page.on('pageerror',error => errors.push(error.message));
      page.on('request',req => {
        if (req.method() !== 'GET' && req.method() !== 'OPTIONS') errors.push(req.method());
      });
      const ui = selector => page.locator('#'+selector);
      const select = async (id,value) => {
        if (id === 'actor') await ui('me').click();
        return ui(id).selectOption(value);
      };
      const open = async scope=>{
        await ui('per').selectOption(scope.period);
        await page.locator('.co[data-company="'+scope.companyId+'"]').click();
      };
      async function summary(scope) {
        await ui('completion').waitFor();
        assert.equal(await ui('detail').getAttribute('data-company'),scope.companyId);
        assert.equal(await ui('per').inputValue(),scope.period);
        const {queue} = scope;
        const stages = {open:['เปิดอยู่','Open'],closed:['ปิดงวดแล้ว','Closed'],locked:['ล็อกแล้ว','Locked']};
        assert.equal(await ui('stage').innerText(),stages[scope.overview.status][lang==='th'?0:1]);
        assert.equal(await ui('backlog').innerText(),String(scope.backlog));
        assert.equal(await ui('total').innerText(),String(queue.summary.totalEntries));
        assert.equal(await ui('pending').innerText(),String(queue.summary.pendingEntryIds.length));
        const complete = queue.summary.complete ? ['ตรวจครบแล้ว','Complete'] : ['ยังตรวจไม่ครบ','Incomplete'];
        assert.equal(await ui('completion').innerText(),complete[lang==='th'?0:1]);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      }
      async function ready(scope) {
        await ui('detail table').waitFor();
        await summary(scope);
        const item = scope.queue.items.find(i=>i.entryId === scope.entryId);
        assert.ok((await ui('detail').innerText()).includes(item.itemId));
        assert.ok(await ui('detail tbody tr').count() >= 2);
      }
      try {
        await page.goto('http://127.0.0.1:4173/');
        await ui(lang).click();
        await page.locator('.co').first().waitFor();
        await ui('per').selectOption(fixture.period);
        await page.locator('.co[data-company="'+second.companyId+'"]').waitFor();
        await page.getByRole('heading',{name:lang==='th'?'บริษัท':'Companies',exact:true}).waitFor();
        await page.click('[data-scope="unowned"]');
        assert.equal(await page.locator('.co').count(),0);
        await page.click('[data-scope="everyone"]');
        assert.equal(await page.locator('.co').count(),2);
        await page.click('[data-scope="mine"]');
        await ui('search').fill('ทดสอบสอง');
        assert.equal(await page.locator('.co').count(),1);
        await ui('search').fill('');
        await ui('search').blur();
        const template = require('node:fs').readFileSync(__dirname+'/../auditor/index.html','utf8');
        assert.equal(await page.locator('style').first().textContent(),template.match(/<style>([\s\S]*?)<\/style>/)[1]);
        for (const width of [1280,375]) {
          await page.setViewportSize({width,height:820});
          await page.mouse.move(0,0);
          await page.evaluate(()=>document.fonts.ready);
          assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
          if (process.env.QUEUE_PREVIEW) await page.screenshot({path:'/tmp/tg-list-'+lang+width+'.png',fullPage:true});
          await open(fixture);
          await ready(fixture);
          await page.evaluate(()=>document.getAnimations().forEach(a=>a.finish()));
          if (width===375) {
            const switchBox = await page.locator('.lng').boundingBox();
            const ledger = await ui('detail table').boundingBox();
            assert.ok(switchBox.y >= ledger.y+ledger.height);
          }
          if (process.env.QUEUE_PREVIEW) await page.screenshot({path:'/tmp/tg-queue-'+lang+width+'.png',fullPage:true});
          await page.click('.back');
          await open(later);
          await ready(later);
          await page.keyboard.press('Escape');
          await ui('per').selectOption(mixed.period);
          await page.locator('.co[data-company="'+mixed.companyId+'"]').waitFor();
          for (const key of [...states,'finished','companies']) {
            await page.click('.stat[data-group="'+key+'"]');
            assert.equal(await page.locator('.co').count(),key==='finished'?0:1);
          }
          await page.locator('.co[data-company="'+mixed.companyId+'"]').click();
          await summary(mixed);
          assert.equal(await ui('list button').count(),mixed.queue.items.length);
          if (process.env.QUEUE_PREVIEW) {
            await page.evaluate(()=>document.getAnimations().forEach(a=>a.finish()));
            await page.screenshot({path:'/tmp/tg-mixed-'+lang+width+'.png',fullPage:true});
          }
          for (const state of states) {
            await select('filter',state);
            await summary(mixed);
            const expected = mixed.queue.items.filter(item=>item.state===state);
            assert.equal(await ui('list button').count(),expected.length);
            for (const item of expected) {
              const section = ui('list .sec[data-item="'+item.itemId+'"]');
              const toggle = section.locator('button');
              if (await toggle.getAttribute('aria-expanded')==='false') await toggle.click();
              await section.getByText(item.itemId,{exact:true}).waitFor();
              if (item.entryId) await section.locator('table').waitFor();
              for (const key of ['question','answer','reason']) {
                if (item[key]) assert.ok((await section.innerText()).includes(item[key]));
              }
            }
          }
          await page.click('.back');
          await open(empty);
          await summary(empty);
          assert.equal(await ui('filter').inputValue(),'');
          assert.equal(await ui('list').innerText(),lang==='th'?'ยังไม่มีงานตรวจในงวดนี้':'No review items for this month.');
          assert.equal(await ui('detail table').count(),0);
          assert.equal(await ui('list .sec').count(),0);
          if (process.env.QUEUE_PREVIEW) {
            await page.evaluate(()=>document.getAnimations().forEach(a=>a.finish()));
            await page.screenshot({path:'/tmp/tg-empty-'+lang+width+'.png',fullPage:true});
          }
          await page.click('.back');
          await open(second);
          await ready(second);
          await page.click('#detail .pri');
          await ready(second);
          for (const filter of ['resolved','waiting_owner']) {
            await select('filter',filter);
            assert.equal(await ui('list button').count(),0);
            assert.equal(await ui('detail table').count(),0);
            assert.equal(await ui('completion').innerText(),lang==='th'?'ยังตรวจไม่ครบ':'Incomplete');
          }
          await select('filter','open');
          await ready(second);
          await page.click('.back');
          for (const role of ['owner','staff','successor']) {
            await select('actor',role);
            const expected = role === 'successor' ?
              ['ยังไม่มีบริษัทที่ได้รับมอบหมาย','No companies assigned.'] :
              ['ไม่มีสิทธิ์เข้าถึงคิวนี้ หรือไม่พบข้อมูล','Access denied or queue unavailable.'];
            await page.getByText(expected[lang==='th'?0:1],{exact:true}).waitFor();
            assert.equal(await ui('queue .co').count(),0);
            assert.equal(await ui('detail').textContent(),'');
            assert.equal(await page.locator('#list').count(),0);
            await select('actor','lead');
            await page.locator('.co').first().waitFor();
          }
        }
        // Hold the monthly response until after the browser switches to staff.
        await ui('per').selectOption(mixed.period);
        await page.locator('.co').first().waitFor();
        await page.evaluate(() => {
          const fetchNow = window.fetch.bind(window);
          window.fetch = async (url,opts) => {
            const response = await fetchNow(url,opts);
            if (!url.includes('/auditor/review?')) return response;
            const payload = await response.json();
            // Simulate an already decoded response that abort() cannot cancel.
            await new Promise(resolve => { window.releaseQueue = resolve; });
            return {ok:true,json:async () => payload};
          };
        });
        await ui('refresh').click();
        await page.waitForFunction(()=>typeof window.releaseQueue === 'function');
        await select('actor','staff');
        await page.getByText(/Access denied|ไม่มีสิทธิ์/).waitFor();
        await page.evaluate(()=>window.releaseQueue());
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>resolve())));
        assert.equal(await page.locator('.co').count(),0);
        assert.equal(await ui('detail').textContent(),'');
        assert.deepEqual(errors,[]);
        console.log(lang,'PASS desktop + mobile, mixed and empty months, filters, refresh, 4 actors and stale response');
      } catch (err) {
        console.error(errors, await page.locator('body').innerText());
        throw err;
      } finally { await page.close(); }
    }
    // Opt-in only. This changes the second assignment in a disposable Lane 4 fixture.
    if (process.argv.includes('--handover')) {
      const headers = {'X-Desk-Actor':'lead','Content-Type':'application/json',Origin:'http://127.0.0.1:4173'};
      const queueUrl = api+'auditor/review?companyId='+second.companyId+'&period='+second.period;
      const before = await fetch(queueUrl,{headers}).then(r=>r.json());
      const item = before.items.find(i=>i.entryId === second.entryId);
      const page = await browser.newPage();
      page.setDefaultTimeout(5000);
      await page.goto('http://127.0.0.1:4173/');
      await page.click('.co[data-company="'+second.companyId+'"]');
      await page.getByText(item.itemId,{exact:true}).waitFor();
      const transfer = await fetch(api+'auditor/companies/'+second.companyId+'/assign',{
        method:'POST', headers, body:JSON.stringify({
          expectedAssignmentId:before.assignmentId,auditorId:second.successorId,reason:'Local UI handover check'
        })
      });
      assert.equal(transfer.status,200);
      assert.equal((await fetch(queueUrl,{headers})).status,404);
      await page.click('.back');
      await page.click('#refresh');
      await page.waitForSelector('.co');
      for (const lang of ['th','en']) {
        await page.click('#'+lang);
        if (lang === 'en') { await page.click('#me'); await page.selectOption('#actor','lead'); }
        await page.waitForSelector('.co');
        assert.equal(await page.locator('.co').first().getAttribute('data-company'),fixture.companyId);
        assert.equal(await page.locator('.co').count(),1);
        assert.ok(!(await page.locator('body').innerText()).includes(item.itemId));
        await page.click('#me');
        await page.selectOption('#actor','successor');
        await page.click('.co[data-company="'+second.companyId+'"]');
        await page.getByText(item.itemId,{exact:true}).waitFor();
        assert.equal(await page.locator('.co').first().getAttribute('data-company'),second.companyId);
        assert.equal(await page.locator('.co').count(),1);
        assert.equal(await page.locator('#per option').count(),1);
        await page.click('.back');
        console.log(lang,'PASS handover: previous lead removed, successor sees only assigned company');
      }
      await page.close();
    }
  } finally { await browser.close(); }
}
check().catch(error=>{console.error(error);process.exitCode=1;});
