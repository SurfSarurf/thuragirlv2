const {readFileSync} = require('node:fs');
const {runInNewContext} = require('node:vm');
const assert = require('node:assert/strict');
const test = require('node:test');
const code = readFileSync(__dirname + '/../src/app8991.js','utf8');
for (const lang of ['th','en']) {
  test(lang + ' opens the right task, reconciliation and preview without crossing companies', () => {
    const u = {cur:'a',setup:{conn:{}},mig:{books:'tgbooks'}};
    const opened = [];
    const tasks = [{ k:'t1',t:'VAT',fn:()=>opened.push('vat') }];
    const ctx = {me:()=>u,tasks:()=>tasks,renderBrief:()=>{},today:()=>'2026-12-25',
      L:(en,th)=>lang==='th'?th:en,openGS:period=>opened.push(period),
      openApps:kind=>opened.push(kind),goSpot:(page,selector)=>opened.push(page+selector)};
    runInNewContext(code,ctx);
    const data = {companyId:'a',period:'2026-12',urgent:[{id:'t1',due:'2026-12-25'}],
      sync:{status:'pending',queued:2},payroll:{kind:'preview'}};
    ctx.acceptMorningBrief(data);
    const rows = ctx.briefFollowUps(u,tasks);
    assert.equal(rows.length,3);
    assert.doesNotMatch(JSON.stringify(rows),/FlowAccount|PEAK/);
    assert.match(rows[2].label,lang==='th'?/ยืนยัน/:/Confirm/);
    rows.forEach(r=>r.open());
    tasks.length=0;
    rows[0].open();
    u.cur='b';
    rows.forEach(r=>r.open());
    assert.equal(ctx.briefFollowUps(u,tasks).length,0);
    assert.deepEqual(opened,['vat','2026-12','team.hrpay']);
    u.mig.books='peak';
    ctx.briefFollowUps(u,tasks)[0].open();
    assert.equal(opened.at(-1),'books');
    u.setup.conn.peak=true;
    ctx.acceptMorningBrief({...data,companyId:'b',sync:null,payroll:{kind:'confirmed',netSatang:'100'}});
    assert.equal(ctx.briefFollowUps(u,tasks).length,0);
  });
}

test('a desk filing opens its own period and reference even without a demo task', () => {
  const user = {cur:'company',setup:{}}, form = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const opened = [];
  const ctx = {me:()=>user,renderBrief:()=>{},today:()=>'2026-12-25',L:en=>en,
    el:(_tag,_cls,text)=>text, openGS:(period,_title,detail)=>{
      opened.push(period,detail);
      return { appendChild:text=>opened.push(text) };
    }};
  runInNewContext(code,ctx);
  ctx.acceptMorningBrief({companyId:user.cur,period:'2026-12',urgent:[{id:'2026-11/'+form,due:'2026-12-26'}]});
  ctx.briefFollowUps(user,[])[0].open();
  assert.deepEqual(opened,['2026-11','Due 2026-12-26','Form ID '+form]);
});
