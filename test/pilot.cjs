const {chromium} = require('playwright');
const assert = require('node:assert/strict');

module.exports = async (origin, mail, otp, storage, png, register, trialExpiry) => {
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
  let codes;
  const first = 'owner@example.test', other = 'staff@example.test', pw = 'Pilot orange river 9823!';
  async function link(p,email,path) {
    const msg = mail.findLast(m => m.to === email && m.text.includes(path+'#token='));
    assert.ok(msg, 'expected '+path);
    const url = msg.text.split(/\s+/).find(s => s.startsWith(origin+path+'#token='));
    assert.ok(url);
    await p.goto(url);
    assert.equal(new URL(p.url()).hash,'');
    return url;
  }
  async function signup(p,address,duplicate=false) {
    await click(p,'สมัครสมาชิก');
    await fill(p,'name','Pilot');
    await fill(p,'email',address);
    await fill(p,'password',pw);
    await p.locator('[name=acceptTerms]').check();
    await click(p,'สมัครสมาชิก');
    await heading(p,'ตรวจกล่องจดหมาย');
    if (duplicate) return;
    await link(p,address,'/verify-email');
    await click(p,'ยืนยัน');
    await heading(p,'เลือกบริษัท');
  }
  async function login(p,password) {
    await fill(p,'email',first);
    await fill(p,'password',password);
    await click(p,'เข้าสู่ระบบ');
    await fill(p,'code',codes.pop());
    await click(p,'ยืนยัน');
    await heading(p,'บริษัท ทดสอบ');
  }
  async function create(p,name) {
    await click(p,'เพิ่มบริษัท');
    await p.locator('[name=path]').selectOption('new');
    await fill(p,'nameTh',name);
    await click(p,'เพิ่มบริษัท');
    if (!codes) {
      await fill(p,'password',pw);
      await click(p,'ตั้งค่า');
      await fill(p,'code',otp(await p.locator('#su code').innerText()));
      await click(p,'ยืนยัน');
      await heading(p,'เก็บรหัสสำรอง');
      codes = await p.locator('#su code').allInnerTexts();
      assert.equal(codes.length,10);
      await click(p,'บันทึกแล้ว');
    }
    await heading(p,name);
  }
  try {
    const a = await page();
    await signup(a,first);
    await create(a,'บริษัท ทดสอบ');
    const id = (await probe(a,'me')).body.currentCompanyId;
    assert.ok(id);
    const locked = async p => {
      assert.ok(await p.getByRole('button',{name:'Statement',exact:true}).isDisabled());
      assert.equal((await probe(p,'companies/'+id+'/statements')).status,409);
    };
    await locked(a);
    await click(a,'ติดตามการจดทะเบียน');
    await a.getByText('แบบร่าง',{exact:true}).waitFor();
    await fill(a,'objectives','ขายสินค้า');
    await fill(a,'capital','100000');
    await fill(a,'people','กรรมการทดสอบ');
    await click(a,'บันทึกแบบร่าง');
    await a.getByText('บันทึกแล้ว',{exact:true}).waitFor();
    await click(a,'ออกจากระบบ');
    await heading(a,'เข้าสู่ระบบ');
    assert.equal((await probe(a,'me')).status,401);
    const b = await page();
    await login(b,pw);
    await click(b,'ติดตามการจดทะเบียน');
    assert.equal(await b.locator('[name=capital]').inputValue(),'100000');
    await fill(b,'office','สำนักงานหนึ่ง');
    await click(b,'ส่งคำขอ');
    await b.getByText('ส่งแล้ว รอตรวจ',{exact:true}).waitFor();
    await b.reload();
    await locked(b);
    await click(b,'ติดตามการจดทะเบียน');
    await fill(b,'office','สำนักงานสอง');
    await click(b,'บันทึกแบบร่าง');
    await b.getByText('บันทึกแล้ว',{exact:true}).waitFor();
    await b.reload();
    await click(b,'ติดตามการจดทะเบียน');
    await b.getByText('ยังไม่ได้ส่งข้อมูลแก้ไข',{exact:true}).waitFor();
    await click(b,'ส่งข้อมูลแก้ไข');
    await b.getByText('ส่งข้อมูลแล้ว',{exact:true}).waitFor();
    await b.reload();
    await click(b,'ติดตามการจดทะเบียน');
    assert.equal(await b.locator('[name=office]').inputValue(),'สำนักงานสอง');
    assert.equal((await probe(b,'companies/'+id+'/registration/status')).body.state,'submitted');
    const c = await page();
    await signup(c,other);
    assert.equal((await probe(c,'companies/'+id)).status,404);
    for (const route of ['plan','referral','ai/usage']) {
      assert.equal((await probe(c,'companies/'+id+'/'+route)).status,404);
    }
    assert.equal((await probe(c,'me',{currentCompanyId:id})).status,400);
    await signup(a,first,true);
    await click(a,'ลืมรหัสผ่าน');
    await fill(a,'email',first);
    await click(a,'ขอลิงก์');
    await heading(a,'ตรวจกล่องจดหมาย');
    await link(a,first,'/reset-password');
    await fill(a,'password',pw+'2');
    await click(a,'บันทึก');
    await heading(a,'เข้าสู่ระบบ');
    assert.equal((await probe(b,'me')).status,401);
    await login(a,pw+'2');
    await click(a,'สมาชิก');
    const invite = async address => {
      await fill(a,'email',address);
      await click(a,'เชิญสมาชิก');
      await a.getByText(address+' · staff',{exact:true}).waitFor();
    };
    await invite(other);
    const invitation = await link(c,other,'/invite');
    await click(c,'รับคำเชิญ');
    await heading(c,'บริษัท ทดสอบ');
    await c.goto(invitation);
    const rejected = c.waitForResponse(res => res.url() === origin+'/api/invites/accept');
    await click(c,'รับคำเชิญ');
    assert.equal((await (await rejected).json()).error.code,'INVALID_TOKEN');
    await click(c,'ข้าม');
    await a.reload();
    await click(a,'สมาชิก');
    await invite('pending@example.test');
    await click(c,'สมาชิก');
    await heading(c,'สมาชิก');
    assert.equal(await c.getByText(/pending@example/).count(),0);
    assert.equal((await probe(c,'companies/'+id+'/members')).body.invites,undefined);
    await click(a,'เปลี่ยนสิทธิ์');
    await a.locator('[name=role]').selectOption('bookkeeper');
    await click(a,'ถัดไป');
    await fill(a,'code',codes.pop());
    await click(a,'ยืนยัน');
    await heading(a,'สมาชิก');
    assert.equal((await probe(c,'companies/'+id+'/members')).body.you.role,'bookkeeper');
    await click(a,'ถอนสิทธิ์');
    await fill(a,'code',codes.pop());
    await click(a,'ยืนยัน');
    await heading(a,'สมาชิก');
    assert.equal((await probe(c,'companies/'+id)).status,404);
    for (const route of ['plan','referral','ai/usage']) {
      assert.equal((await probe(c,'companies/'+id+'/'+route)).status,404);
    }
    await c.reload();
    await heading(c,'เลือกบริษัท');
    await click(a,'กลับไปเลือกบริษัท');
    await create(a,'บริษัท ตัวอย่างสอง');
    await click(a,'บริษัท ทดสอบ · owner');
    await heading(a,'บริษัท ทดสอบ');
    await click(a,'สมาชิก');
    await click(a,'ยกเลิกคำเชิญ');
    await a.getByText(/pending@example/).waitFor({state:'detached'});
    await click(a,'กลับไปเลือกบริษัท');
    await click(a,'ตั้งค่าบริษัท');
    await a.locator('[name=mode]').selectOption('thuragirl');
    await click(a,'ยืนยันวิธีทำบัญชี');
    await a.locator('[name=mode]:disabled').waitFor();
    assert.equal((await probe(a,'companies/'+id+'/setup')).body.steps.accounts.bookkeepingMode,'thuragirl');
    await click(a,'ย้อนกลับ');
    await click(a,'การเงิน');
    await click(a,'แนบใบเสร็จ');
    await a.locator('[name=file]').setInputFiles({name:'sample.png',mimeType:'image/png',buffer:png});
    await click(a,'อัปโหลด');
    await click(a,'sample.png');
    await heading(a,'sample.png');
    await click(a,'ย้อนกลับ');
    await click(a,'ย้อนกลับ');
    await click(a,'ใบแจ้งหนี้ใหม่');
    const today = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok'}).format(new Date());
    for (const [key,val] of Object.entries({docNumber:'INV-101',docDate:today,party:'Pilot Co',net:'1000',vat:'0'})) await fill(a,key,val);
    await click(a,'ตรวจรายการ');
    await click(a,'ยืนยันลงสมุด');
    await click(a,'ลูกหนี้');
    await click(a,'บันทึกชำระ');
    await fill(a,'docDate',today);
    await fill(a,'amount','500');
    await a.locator('[name=method]').selectOption('cash');
    await click(a,'ยืนยันชำระ');
    await a.getByText(/คงค้าง 500.00/).waitFor();
    await a.reload();
    await click(a,'การเงิน');
    await click(a,'ลูกหนี้');
    await a.getByText(/คงค้าง 500.00/).waitFor();
    await click(a,'ย้อนกลับ');
    await click(a,'การเงิน');
    await click(a,'บิลหรือค่าใช้จ่าย');
    for (const [key,val] of Object.entries({docNumber:'B-102',docDate:today,party:'Vendor',net:'400',vat:'0'})) await fill(a,key,val);
    await click(a,'ตรวจรายการ');
    await click(a,'ยืนยันลงสมุด');
    await click(a,'เจ้าหนี้');
    await click(a,'บันทึกชำระ');
    await fill(a,'docDate',today);
    await fill(a,'amount','123.25');
    await a.locator('[name=method]').selectOption('cash');
    await a.locator('[name=withheld]').selectOption('no');
    await click(a,'ยืนยันชำระ');
    await a.getByText(/คงค้าง 276.75/).waitFor();
    await click(a,'ย้อนกลับ');
    await click(a,'บัญชีส่วนตัว');
    await fill(a,'name','Pilot owner');
    await a.locator('[name=lang]').selectOption('en');
    await click(a,'บันทึก');
    await a.getByText('Add company',{exact:true}).waitFor();
    await a.reload();
    await click(a,'My account');
    assert.equal(await a.locator('[name=name]').inputValue(),'Pilot owner');
    await click(a,'Back');
    await click(a,'ไทย');
    await heading(a,'บริษัท ทดสอบ');
    await locked(a);
    await register(id);
    await a.reload();
    await click(a,'ไทย');
    await click(a,'แผนและสิทธิ์');
    await heading(a,'แผนและสิทธิ์');
    assert.equal(await a.locator('progress').count(),4);
    assert.equal(await a.locator('#su').getByText(/Lite/i).count(),0);
    for (const name of ['Standard','Pro']) for (const term of ['รายเดือน','รายปี']) {
      await click(a,name+' · '+term);
      await a.getByText('ยังไม่เปิดชำระเงิน ไม่มีการเรียกเก็บเงิน').waitFor();
      assert.ok((await a.locator('#su [aria-live=polite]').innerText()).includes(name+' · '+term));
    }
    await click(a,'กลับหน้าหลัก');
    const expires = await trialExpiry(id);
    await click(a,'แผนและสิทธิ์');
    const display = new Date(expires).toLocaleString('th-TH',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Bangkok'});
    await a.getByText('สิ้นสุดทดลอง · '+display+' (GMT+7)',{exact:true}).waitFor();
    await click(a,'กลับหน้าหลัก');
    await click(a,'Statement');
    await a.getByText('ยังไม่มี Statement',{exact:true}).waitFor();
    await click(a,'ย้อนกลับ');
    await click(a,'ติดตามการจดทะเบียน');
    await a.getByText('จดทะเบียนแล้ว',{exact:true}).waitFor();
    assert.equal(await a.locator('[name=office]').count(),0);
  } catch (err) {
    for (const ctx of browser.contexts()) for (const p of ctx.pages())
      console.error(await p.locator('#su h2, #su [role=alert]').allInnerTexts());
    throw err;
  } finally { await browser.close(); }
};
