const {chromium} = require('playwright');
const assert = require('node:assert/strict');

module.exports = async (origin, mail, otp, storage, png) => {
  const browser = await chromium.launch({headless:true});
  const page = async () => {
    const p = await browser.newPage({viewport:{width:390,height:844}});
    p.setDefaultTimeout(3500);
    await p.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    await p.addInitScript(() => Object.defineProperty(window,'localStorage',{get(){throw Error('storage disabled')}}));
    p.on('pageerror', err => console.error(err.message));
    await p.route('https://storage.invalid/*',async route => {
      const body = route.request().postDataBuffer();
      const ticket = storage.tickets.at(-1);
      assert.ok(body.includes(ticket.at.key) && body.includes(png));
      storage.put(ticket.at,png);
      await route.fulfill({status:204,headers:{'Access-Control-Allow-Origin':origin}});
    });
    await p.goto(origin+'/signup/');
    return p;
  };
  const probe = (p,path,data) => p.evaluate(async ({path,data}) => {
    const res = await fetch('/api/'+path,data ? {method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)} : {});
    return {status:res.status,body:await res.json()};
  },{path,data});
  const click = (p,name) => p.getByRole('button',{name,exact:true}).click();
  const fill = (p,key,value) => p.locator('[name="'+key+'"]').fill(value);
  const heading = (p,text) => p.locator('#su h2').filter({hasText:text}).waitFor();
  const first = 'dbd-owner@example.test', pw = 'Pilot orange river 9823!';
  async function link(p,email,path) {
    const msg = mail.findLast(m => m.to === email && m.text.includes(path+'#token='));
    assert.ok(msg, 'expected '+path);
    const url = msg.text.split(/\s+/).find(s => s.startsWith(origin+path+'#token='));
    assert.ok(url);
    await p.goto(url);
    assert.equal(new URL(p.url()).hash,'');
    return url;
  }
  async function signup(p,address) {
    await click(p,'สมัครสมาชิก');
    await fill(p,'name','Pilot');
    await fill(p,'email',address);
    await fill(p,'password',pw);
    await p.locator('[name=acceptTerms]').check();
    await click(p,'สมัครสมาชิก');
    await heading(p,'ตรวจกล่องจดหมาย');
    await link(p,address,'/verify-email');
    await click(p,'ยืนยัน');
    await heading(p,'เลือกบริษัท');
  }
  const a = await page();
  try {
    await signup(a,first);
    const lookup = async id => {
      await click(a,'เพิ่มบริษัท');
      await fill(a,'taxId',id);
      await click(a,'ค้นจาก DBD');
    };
    let starts = 0;
    a.on('request',request => {
      if (request.url() === origin+'/api/companies' && request.method()==='POST') starts++;
    });
    await click(a,'เพิ่มบริษัท');
    await fill(a,'taxId','0105544095743');
    await fill(a,'nameTh','ชื่อผิด');
    await click(a,'เพิ่มบริษัท');
    await a.getByText(/ข้อมูลไม่ตรง/).waitFor();
    assert.equal(starts,0);
    await fill(a,'nameTh','');
    await a.locator('[name=type]').selectOption('partnership');
    await click(a,'ค้นจาก DBD');
    await a.getByText(/ข้อมูลทะเบียนไม่ยืนยัน/).waitFor();
    assert.equal(await a.locator('[name=nameTh]').inputValue(),'บริษัท จำลอง จำกัด');
    await fill(a,'taxId','0990000000011');
    assert.equal(await a.locator('[name=nameTh]').inputValue(),'');
    assert.equal(await a.locator('[name=type]').inputValue(),'partnership');
    await fill(a,'taxId','0105544095743');
    await click(a,'ค้นจาก DBD');
    await a.getByText(/ข้อมูลทะเบียนไม่ยืนยัน/).waitFor();
    await a.locator('[name=type]').selectOption('partnership');
    await click(a,'เพิ่มบริษัท');
    await a.getByText(/ข้อมูลไม่ตรง/).waitFor();
    assert.equal(starts,0);
    await a.locator('[name=type]').selectOption('limited');
    await fill(a,'nameTh','ผิด');
    await click(a,'เพิ่มบริษัท');
    await a.getByText(/ข้อมูลไม่ตรง/).waitFor();
    assert.match(await a.locator('[role=status]').innerText(),/ข้อมูลไม่ตรง/);
    assert.equal(starts,0);
    await fill(a,'nameTh','บริษัท จำลอง จำกัด');
    await click(a,'เพิ่มบริษัท');
    await fill(a,'password',pw);
    await click(a,'ตั้งค่า');
    await fill(a,'code',otp(await a.locator('#su code').innerText()));
    await click(a,'ยืนยัน');
    await heading(a,'เก็บรหัสสำรอง');
    await click(a,'บันทึกแล้ว');
    await click(a,'Statement');
    await a.getByText('ยังไม่มี Statement',{exact:true}).waitFor();
    await click(a,'ย้อนกลับ');
    await click(a,'ตั้งค่าบริษัท');
    await a.getByText(/ตรงกับ DBD/).waitFor();
    const registered = (await probe(a,'me')).body.currentCompanyId;
    assert.equal((await probe(a,'companies/'+registered+'/setup')).body.steps.verify.by,'registry');
    assert.equal(await a.getByRole('button',{name:'แนบหนังสือรับรอง'}).count(),0);
    await click(a,'ย้อนกลับ');
    await lookup('0105544095743');
    const duplicate = a.waitForResponse(r => r.url() === origin+'/api/companies' && r.request().method()==='POST');
    await click(a,'เพิ่มบริษัท');
    assert.equal((await (await duplicate).json()).error.code,'COMPANY_TAX_ID_TAKEN');
    await a.getByText(/เลขนี้ถูกใช้แล้ว/).waitFor();
    await click(a,'ย้อนกลับ');
    await lookup('0990000000011');
    await a.getByText(/DBD ไม่พร้อม/).waitFor();
    await fill(a,'nameTh','บริษัท สำรอง จำกัด');
    await click(a,'เพิ่มบริษัท');
    await heading(a,'บริษัท สำรอง จำกัด');
    await click(a,'ตั้งค่าบริษัท');
    await click(a,'แนบหนังสือรับรอง');
    await a.locator('[name=file]').setInputFiles({name:'certificate.png',mimeType:'image/png',buffer:png});
    await a.route('https://storage.invalid/*',route => route.fulfill({
      status:503,headers:{'Access-Control-Allow-Origin':origin}
    }),{times:1});
    await click(a,'ส่งให้ตรวจ');
    await a.getByText(/เชื่อมต่อไม่ได้/).waitFor();
    const fallback = (await probe(a,'me')).body.currentCompanyId;
    assert.equal((await probe(a,'companies/'+fallback+'/setup')).body.steps.verify.done,false);
    await click(a,'ส่งให้ตรวจ');
    await a.getByText(/ส่งหนังสือรับรองแล้ว รอตรวจ/).waitFor();
    const id = (await probe(a,'me')).body.currentCompanyId;
    assert.equal((await probe(a,'companies/'+id+'/setup')).body.steps.verify.by,'certificate');
  } finally { await browser.close(); }
};
