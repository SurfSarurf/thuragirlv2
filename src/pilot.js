import {planPage} from './pilot-plan.js';
import {financeUI} from './pilot-finance.js';
// Same-origin pilot entry for the existing signup shell. Never load the demo app alongside it.
const root = document.querySelector('#su');
root.closest('.scr').hidden = false;
const route = location.pathname.replace(/\/$/, '');
let token = new URLSearchParams(location.hash.slice(1)).get('token');
history.replaceState(null, '', '/signup/');
let lang = 'th';
let languageChosen = false;
let redraw;
const t = (th, en) => lang === 'th' ? th : en;

async function api(path, data, method = data ? 'POST' : 'GET') {
  const res = await fetch('/api/' + path, {
    method, cache: 'no-store', credentials: 'same-origin', redirect: 'error',
    headers: { 'Accept-Language': lang, ...(data && {'Content-Type':'application/json'}) },
    body: data && JSON.stringify(data)
  });
  const body = res.status === 204 ? null : await res.json();
  if (!res.ok) throw Object.assign(new Error(body?.error?.message), {code: body?.error?.code, status: res.status});
  return body;
}

function add(parent, tag, cls, text) {
  const node = document.createElement(tag);
  node.className = cls;
  if (text != null) node.textContent = text;
  parent.append(node);
  return node;
}

let busy = false;
async function run(action) {
  if (busy) return;
  busy = true;
  root.inert = true;
  const error = () => root.querySelector('[role=alert]');
  if (error()) error().textContent = '';
  try { await action(); }
  catch (err) {
    if (err.code === 'MFA_SETUP_REQUIRED') return setup();
    if (err.code === 'MFA_REQUIRED') return secondStep();
    if (err.code === 'UNAUTHENTICATED') login();
    if (!error()) screen(login, 'ThuraGirl');
    error().textContent = err.code ? err.message : t('เชื่อมต่อไม่ได้ กรุณาลองอีกครั้ง','Connection failed. Try again.');
  } finally { busy = root.inert = false; }
}

function button(parent, label, action, cls = 'su-pk') {
  const b = add(parent,'button',cls,label);
  b.type = 'button';
  b.onclick = () => run(action);
  return b;
}

function screen(render, title, subtitle, signed = false) {
  redraw = render;
  document.documentElement.lang = lang;
  root.replaceChildren();
  const top = add(root,'div','su-top');
  add(top,'strong','','ThuraGirl');
  button(add(top,'div','su-lang'),t('EN','ไทย'),() => {
    languageChosen = true;
    lang = t('en','th');
    return redraw();
  });
  if (signed) button(top,t('ออกจากระบบ','Sign out'),async () => {
    await api('auth/logout', {});
    token = null;
    login();
  },'su-cancel');
  const body = add(root,'div','su-body');
  const q = add(body,'div','su-q');
  q.innerHTML = '<svg class="tg" width="48" height="50"><use href="#tg"/></svg>';
  const heading = add(q,'div','su-qt');
  add(heading,'h2','',title);
  if (subtitle) add(heading,'p','',subtitle);
  const form = add(body,'form','su-a');
  form.onsubmit = e => e.preventDefault();
  add(body,'p','su-hint').setAttribute('role','alert');
  return form;
}

function field(form, name, label, type = 'text', auto = 'off') {
  const box = add(form,'label','',label);
  const input = add(box,Array.isArray(type) ? 'select':'input','su-in');
  input.name = name;
  input.required = true;
  if (Array.isArray(type)) {
    for (const [value,text] of type) add(input,'option','',text).value = value;
  } else {
    input.type = type;
    input.autocomplete = auto;
    if (type === 'checkbox') input.className = '';
  }
  return input;
}
function submit(form,label,action) {
  add(form,'button','su-next',label).type = 'submit';
  form.onsubmit = e => {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(form));
    run(() => action(values));
  };
}
const email = form => field(form,'email',t('อีเมล','Email'),'email','email');
const password = (form,fresh=false) => field(form,'password',fresh?t('ตั้งรหัสผ่าน','New password'):t('รหัสผ่าน','Password'),'password',fresh?'new-password':'current-password');
const signIn = () => t('เข้าสู่ระบบ','Sign in');
const signUp = () => t('สมัครสมาชิก','Create account');
const forgot = () => t('ลืมรหัสผ่าน','Forgot password');

function login() {
  const f = screen(login,signIn());
  email(f);
  password(f);
  submit(f,signIn(),async data => {
    const session = await api('auth/login',{...data,lang});
    return session.mfaRequired ? secondStep() : home();
  });
  button(f,signUp(),signup);
  button(f,forgot(),reset);
}
function secondStep() {
  const f = screen(secondStep,t('ยืนยันตัวตน','Two-step verification'));
  field(f,'code',t('รหัสยืนยันหรือรหัสสำรอง','Verification or backup code'),'text','one-time-code');
  submit(f,t('ยืนยัน','Verify'),async data => { await api('auth/2fa/verify',data); await home(); });
  button(f,signIn(),login);
}
function setup() {
  const f = screen(setup,t('เปิดการยืนยันสองขั้น','Set up two-step verification'),
    t('ยืนยันรหัสผ่านก่อนเชื่อมแอปยืนยันตัวตน','Confirm your password to connect an authenticator app.'),true);
  password(f);
  submit(f,t('ตั้งค่า','Set up'),async data => {
    await api('auth/reauth',data);
    const {secret} = await api('auth/2fa/setup',{});
    enroll(secret);
  });
}
function enroll(secret) {
  const f = screen(() => enroll(secret),t('เพิ่มคีย์นี้ในแอปยืนยันตัวตน','Enter this key in your authenticator'),null,true);
  add(f,'code','',secret).style.overflowWrap = 'anywhere';
  field(f,'code',t('รหัส 6 หลัก','Six-digit code'),'text','one-time-code').pattern = '[0-9]{6}';
  submit(f,t('ยืนยัน','Confirm'),async data => {
    const {backupCodes} = await api('auth/2fa/enable',data);
    if (backupCodes?.length) return backups(backupCodes);
    await home();
  });
}
function backups(codes) {
  const f = screen(() => backups(codes),t('เก็บรหัสสำรองไว้ในที่ปลอดภัย','Save these backup codes securely'),
    t('แสดงครั้งเดียว ใช้แต่ละรหัสได้ครั้งเดียว','Shown once. Each code works once.'),true);
  for (const code of codes) add(f,'code','',code);
  button(f,t('บันทึกแล้ว','Saved'),home);
}
function signup() {
  const f = screen(signup,signUp());
  field(f,'name',t('ชื่อ','Name'),'text','name');
  email(f);
  password(f,true);
  field(f,'acceptTerms',t('ยอมรับข้อกำหนดการใช้งาน ','Accept terms of use '),'checkbox');
  submit(f,signUp(),async data => {
    await api('auth/signup',{...data,acceptTerms:true,lang});
    checkMail();
  });
  button(f,signIn(),login);
}
function checkMail() {
  const f = screen(checkMail,t('ตรวจกล่องจดหมาย','Check your inbox'),
    t('หากได้รับลิงก์ ให้เปิดจากอีเมล หากสมัครไว้แล้ว ให้เข้าสู่ระบบหรือเลือกลืมรหัสผ่าน',
      'Open the link if you receive one. Already registered? Sign in or choose Forgot password.'));
  button(f,signIn(),login);
  button(f,forgot(),reset);
}
function verify(needPassword=false) {
  const f = screen(() => verify(needPassword),t('ยืนยันอีเมล','Confirm email'));
  if (needPassword) password(f);
  submit(f,t('ยืนยัน','Confirm'),async data => {
    try { await api('auth/email/verify',{token,...data,lang}); }
    catch (err) {
      if (err.code === 'SIGNUP_PASSWORD_NEEDED' && !needPassword) return verify(true);
      throw err;
    }
    token = null;
    await home();
  });
  button(f,signIn(),login);
}
function reset() {
  const f = screen(reset,forgot());
  email(f);
  submit(f,t('ขอลิงก์','Request link'),async data => { await api('auth/password/reset',{...data,lang}); checkMail(); });
  button(f,signIn(),login);
}
function change() {
  const f = screen(change,t('ตั้งรหัสผ่านใหม่','Reset password'));
  password(f,true);
  submit(f,t('บันทึก','Save'),async data => {
    await api('auth/password/reset/confirm',{...data,token,lang});
    token = null;
    login();
  });
  button(f,signIn(),login);
}

const createLabel = () => t('เพิ่มบริษัท','Add company');
async function choose(id) {
  await api('me',{currentCompanyId:id},'PATCH');
  await home();
}
async function home() {
  const me = await api('me');
  if (!languageChosen) lang = me.lang;
  if (token && route === '/invite') {
    const f = screen(home,t('คำเชิญเข้าบริษัท','Company invitation'),me.email,true);
    button(f,t('รับคำเชิญ','Accept invitation'),async () => {
      const result = await api('invites/accept',{token});
      token = null;
      await choose(result.companyId);
    });
    button(f,t('ข้าม','Skip'),() => { token = null; return home(); });
    return;
  }
  const companies = await Promise.all(me.companies.map(c => api('companies/'+c.id)));
  const current = companies.find(c => c.id === me.currentCompanyId);
  const f = screen(home,current?.profile.nameTh || t('เลือกบริษัท','Choose company'),me.email,true);
  for (const c of companies) {
    const b = button(f,c.profile.nameTh+' · '+c.role,() => choose(c.id));
    b.setAttribute('aria-pressed',String(c === current));
    if (c === current) b.className = 'su-next';
  }
  if (current?.role === 'owner') button(f,t('แผนและสิทธิ์','Plan and usage'),() => planPage(current,{api,screen,button,add,t,home}));
  if (current && current.role !== 'staff') {
    const statements = button(f,'Statement',() => statementList(current));
    statements.disabled = !registered(current.registrationState);
    if (statements.disabled) add(f,'small','',statementNotice());
    button(f,t('การเงิน','Finance'),() => financeUI({api,screen,button,field,submit,add,t,home})(current));
  }
  if (current) button(f,t('สมาชิก','Team'),() => team(current));
  if (current && ['owner','manager'].includes(current.role)) {
    if (current.registrationState !== 'existing') button(f,registrationLabel(),() => registration(current));
    button(f,t('ตั้งค่าบริษัท','Company setup'),() => companySetup(current.id));
  }
  button(f,createLabel(),create);
  button(f,t('บัญชีส่วนตัว','My account'),account);
}
const statementNotice = () => t('เปิด Statement ได้เมื่อจดทะเบียนแล้ว','Statements unlock after registration.');
const registered = state => ['registered','existing'].includes(state);
async function statementList(company) {
  const {statements} = await api('companies/'+company.id+'/statements');
  const f = screen(() => statementList(company),'Statement',company.profile.nameTh,true);
  button(f,t('ย้อนกลับ','Back'),home);
  if (!statements.length) add(f,'p','',t('ยังไม่มี Statement','No statements yet'));
  for (const item of statements) add(f,'p','',[item.from,item.to,item.state].filter(Boolean).join(' · '));
}
const registrationLabel = () => t('ติดตามการจดทะเบียน','Track registration');
async function registration(company,notice = '') {
  const owner = company.role === 'owner';
  const path = 'companies/'+company.id+'/registration';
  const record = await api(path+(owner ? '' : '/status'));
  const states = {
    draft:t('แบบร่าง','Draft'), submitted:t('ส่งแล้ว รอตรวจ','Submitted for review'),
    name_reserved:t('จองชื่อแล้ว','Name reserved'), documents_signed:t('ลงนามแล้ว','Documents signed'),
    registered:t('จดทะเบียนแล้ว','Registered'), rejected:t('ต้องแก้ไขและส่งใหม่','Update and resubmit'),
    existing:t('บริษัทเดิม','Existing company')
  };
  const f = screen(() => registration(company),registrationLabel(),company.profile.nameTh,true);
  button(f,t('ย้อนกลับ','Back'),home);
  add(f,'strong','',states[record.state]);
  if (notice) add(f,'p','',notice).setAttribute('role','status');
  if (registered(record.state)) return;
  add(f,'p','',statementNotice());
  if (!owner) return;
  if (record.unsent && record.state !== 'draft') add(f,'strong','',t('ยังไม่ได้ส่งข้อมูลแก้ไข','Changes have not been submitted'));
  add(f,'small','',t('ส่งให้ทีมตรวจในระบบเท่านั้น ยังไม่ได้ยื่นกับ DBD','For internal review only. This does not file with DBD.'));
  const fields = [
    ['name',t('ชื่อที่ขอจด','Proposed name'),200],
    ['objectives',t('วัตถุประสงค์','Objectives'),500],
    ['capital',t('ทุนจดทะเบียน (บาท)','Capital (THB)'),12],
    ['people',t('ผู้เกี่ยวข้อง','People involved'),500],
    ['office',t('ที่ตั้งสำนักงาน','Office address'),500]
  ];
  for (const [key,label,limit] of fields) {
    const input = field(f,key,label);
    input.maxLength = limit;
    input.value = record.draft?.[key] ?? (key === 'name' ? company.profile.nameTh : '');
    if (key === 'capital') {
      input.inputMode = 'numeric';
      input.pattern = '[1-9][0-9]{0,11}';
    }
  }
  async function save(draft) {
    const saved = await api(path,{revision:record.revision,draft},'PUT');
    record.revision = saved.revision;
  }
  button(f,t('บันทึกแบบร่าง','Save draft'),async () => {
    await save(Object.fromEntries(new FormData(f)));
    await registration(company,t('บันทึกแล้ว','Saved'));
  });
  submit(f,record.state === 'draft' ? t('ส่งคำขอ','Submit request') : t('ส่งข้อมูลแก้ไข','Submit changes'),async data => {
    await save(data);
    await api(path+'/submit',{revision:record.revision});
    await registration(company,t('ส่งข้อมูลแล้ว','Submitted'));
  });
}
async function account() {
  const [me,sessions] = await Promise.all([api('me'),api('me/sessions')]);
  const f = screen(account,t('บัญชีส่วนตัว','My account'),me.email,true);
  button(f,t('ย้อนกลับ','Back'),home);
  field(f,'name',t('ชื่อ','Name'),'text','name').value = me.name || '';
  field(f,'lang',t('ภาษา','Language'),[['th','ไทย'],['en','English']]).value = me.lang;
  submit(f,t('บันทึก','Save'),async input => {
    await api('me',input,'PATCH');
    languageChosen = false;
    await home();
  });
  add(f,'strong','',t('อุปกรณ์ที่เข้าสู่ระบบ','Signed-in devices'));
  for (const device of sessions.items) {
    add(f,'small','',new Date(device.createdAt).toLocaleString(lang)+' · '+(device.userAgent || '')).style.overflowWrap = 'anywhere';
    if (device.current) add(f,'small','',t('อุปกรณ์นี้','This device'));
    else button(f,t('ออกจากระบบอุปกรณ์นี้','Sign out device'),async () => {
      await api('me/sessions/'+device.id,undefined,'DELETE');
      await account();
    });
  }
}
async function companySetup(id) {
  const path = 'companies/'+id;
  const [company,state] = await Promise.all([api(path),api(path+'/setup')]);
  const refresh = () => companySetup(id);
  const f = screen(refresh,company.profile.nameTh,t('ตั้งค่าแล้ว ','Completed ')+state.done+' / '+state.of,true);
  button(f,t('ย้อนกลับ','Back'),home);
  const {accounts,taxes,verify} = state.steps;
  const status = value => value == null ? t('รอยืนยัน','Pending') : value ? t('จดแล้ว','Registered') : t('ยังไม่จด','Unregistered');
  add(f,'p','','VAT · '+status(taxes.vatRegistered)+' / SSO · '+status(taxes.ssoRegistered));
  const proof = verify.by === 'registry' ? t('ตรงกับ DBD','Matched DBD')
    : verify.by === 'certificate' ? t('ส่งหนังสือรับรองแล้ว รอตรวจ','Certificate submitted for review')
    : t('รอหลักฐาน','Pending evidence');
  add(f,'p','',t('ทะเบียนบริษัท','Company registration')+' · '+proof);
  if (!verify.done && registered(company.registrationState) && company.role === 'owner') {
    button(f,t('แนบหนังสือรับรอง','Attach certificate'),async () => {
      const files = path+'/files';
      const {items} = await api(files+'?class=registration&state=clean');
      const form = screen(refresh,t('ส่งหนังสือรับรองให้ตรวจ','Submit certificate for review'),company.profile.nameTh,true);
      const send = async fileId => {
        await api(path+'/certificate',{fileId},'PUT');
        await refresh();
      };
      const input = field(form,'file',t('หนังสือรับรอง PDF หรือรูปภาพ','Certificate PDF or image'),'file');
      input.accept = 'application/pdf,image/png,image/jpeg';
      submit(form,t('ส่งให้ตรวจ','Submit for review'),async ({file}) => {
        const ticket = await api(files+'/upload-url',{class:'registration',name:file.name,size:file.size,type:file.type});
        const url = new URL(ticket.url);
        if (url.protocol !== 'https:') throw new Error('Upload requires TLS');
        const body = new FormData();
        for (const [key,value] of Object.entries(ticket.fields)) body.append(key,value);
        body.append('file',file);
        const res = await fetch(url,{method:'POST',body,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
        if (!res.ok) throw new Error('Upload failed');
        await api(files+'/'+ticket.fileId+'/complete',{});
        await send(ticket.fileId);
      });
      for (const item of items) button(form,t('ส่งไฟล์ ','Submit ')+item.name,() => send(item.id));
      button(form,t('ย้อนกลับ','Back'),refresh);
    });
  }
  if (registered(company.registrationState)) button(f,t('แก้ข้อมูลภาษี','Edit tax status'),() => {
    const edit = screen(refresh,t('แก้ข้อมูลภาษี','Edit tax status'),company.profile.nameTh,true);
    for (const key of ['vatRegistered','ssoRegistered']) {
      field(edit,key,key === 'vatRegistered'?'VAT':'SSO',[['',t('เลือก','Select')],['true',status(true)],['false',status(false)]]).value = String(taxes[key] ?? '');
    }
    field(edit,'effectiveFrom',t('มีผลวันที่','Effective from'),'date');
    submit(edit,t('ยืนยัน','Confirm'),async data => {
      const changes = {effectiveFrom:data.effectiveFrom};
      for (const key of ['vatRegistered','ssoRegistered']) {
        if (String(taxes[key]) !== data[key]) changes[key] = data[key] === 'true';
      }
      if (Object.keys(changes).length > 1) await api(path,changes,'PATCH');
      await refresh();
    });
    button(edit,t('ยกเลิก','Cancel'),refresh);
  });
  const mode = field(f,'mode',t('วิธีทำบัญชี','Bookkeeping'),[['',t('เลือก','Select')],['thuragirl','ThuraGirl'],['flowaccount','FlowAccount'],['peak','PEAK']]);
  mode.value = accounts.done ? accounts.bookkeepingMode : '';
  if (accounts.done) mode.disabled = true;
  else submit(f,t('ยืนยันวิธีทำบัญชี','Confirm bookkeeping'),async data => {
    await api(path+'/bookkeeping-mode',data,'PUT');
    await refresh();
  });
}
function roleOptions(owner) {
  const roles = [['staff',t('พนักงาน','Staff')],['bookkeeper',t('ผู้ทำบัญชี','Bookkeeper')]];
  if (owner) roles.push(['manager',t('ผู้จัดการ','Manager')],['owner',t('เจ้าของ','Owner')]);
  return roles;
}
async function team(company) {
  const base = 'companies/'+company.id+'/';
  const refresh = () => team(company);
  const data = await api(base+'members');
  const f = screen(refresh,t('สมาชิก','Team'),company.profile.nameTh,true);
  button(f,t('กลับไปเลือกบริษัท','Companies'),home);
  const roles = roleOptions(data.you.changesRoles);
  if (data.you.invites) {
    email(f);
    field(f,'role',t('สิทธิ์','Role'),roles);
    submit(f,t('เชิญสมาชิก','Invite'),async input => {
      const send = async () => {
        await api(base+'invites',{...input,lang});
        await refresh();
      };
      if (input.role === 'owner') return prove(input.email+' · owner',send,refresh);
      await send();
    });
  }
  if (data.you.seesInvites) for (const invite of data.invites) {
    add(f,'p','',invite.email+' · '+invite.role);
    button(f,t('ยกเลิกคำเชิญ','Cancel invite'),async () => {
      await api(base+'invites/'+invite.id,undefined,'DELETE');
      await refresh();
    });
  }
  for (const member of data.members) {
    const label = member.email || member.name || member.nickname || member.role;
    add(f,'strong','',label+' · '+member.role);
    if (!data.you.changesRoles || member.you) continue;
    const path = base+'members/'+member.memberId;
    button(f,t('เปลี่ยนสิทธิ์','Change role'),() => {
      const edit = screen(refresh,t('เปลี่ยนสิทธิ์','Change role'),label,true);
      field(edit,'role',t('สิทธิ์','Role'),roles).value = member.role;
      submit(edit,t('ถัดไป','Continue'),input => prove(label+' · '+input.role,async () => {
        await api(path,input,'PATCH');
        await refresh();
      },refresh));
      button(edit,t('ยกเลิก','Cancel'),refresh);
    });
    button(f,t('ถอนสิทธิ์','Remove'),() => prove(t('ถอนสิทธิ์ ','Remove ')+label,async () => {
      await api(path,undefined,'DELETE');
      await refresh();
    },refresh));
  }
}
function prove(summary,action,back) {
  const f = screen(back,t('ยืนยันการเปลี่ยนแปลง','Confirm change'),summary,true);
  field(f,'code',t('รหัสยืนยันหรือรหัสสำรอง','Verification or backup code'),'text','one-time-code');
  submit(f,t('ยืนยัน','Confirm'),async data => {
    await api('auth/reauth',data);
    await action();
  });
  button(f,t('ยกเลิก','Cancel'),back);
}
function create() {
  const f = screen(create,createLabel(),null,true);
  const path = field(f,'path',t('สถานะ','Registration'),[['existing',t('จดทะเบียนแล้ว','Registered')],['new',t('รอจดทะเบียน','Not yet registered')]]);
  const name = field(f,'nameTh',t('ชื่อกิจการ','Business name'));
  name.maxLength = 200;
  const type = field(f,'type',t('ประเภท','Type'),[['limited',t('บริษัทจำกัด','Limited')],['partnership',t('ห้างหุ้นส่วน','Partnership')],['public_limited',t('บริษัทมหาชน','Public limited')],['sole_proprietor',t('บุคคลธรรมดา','Sole proprietor')]]);
  const tax = field(f,'taxId',t('เลขประจำตัวผู้เสียภาษี','Tax ID'));
  tax.pattern = '[0-9]{13}';
  tax.inputMode = 'numeric';
  let record, filledName, previousType, checkedId;
  const manual = t('กรอกเองได้ แล้วแนบหนังสือรับรองที่ตั้งค่าบริษัท','Enter details manually, then attach your certificate in Company setup.');
  const lookup = button(f,t('ค้นจาก DBD','Look up in DBD'),() => checkRegistry(true));
  async function checkRegistry(fill) {
    if (!tax.reportValidity()) return;
    reset();
    try {
      const result = await api('dbd/company/'+tax.value);
      checkedId = tax.value;
      if (!result.found) {
        note.textContent = (result.available ? t('ไม่พบเลขนี้ ','No record. ') : t('DBD ไม่พร้อม ','DBD unavailable. '))+manual;
        return;
      }
      record = result;
      if (fill && record.nameTh && !name.value.trim()) {
        filledName = record.nameTh;
        name.value = filledName;
      }
      if (fill && record.type) {
        previousType = type.value;
        type.value = record.type;
      }
      note.textContent = [record.nameTh,record.status,t('ข้อมูลทะเบียนไม่ยืนยันตัวบุคคล','Registry data does not verify your identity.')].filter(Boolean).join(' · ');
    } catch (err) {
      if (err.code !== 'DBD_NOT_AVAILABLE' && err.code !== 'TOO_MANY_REQUESTS' && !(err instanceof TypeError)) throw err;
      checkedId = tax.value;
      note.textContent = t('DBD ไม่พร้อม ','DBD unavailable. ')+manual;
    }
  }
  const note = add(f,'p','su-hint',manual);
  note.setAttribute('role','status');
  function reset() {
    if (filledName === name.value) name.value = '';
    if (previousType && type.value === record?.type) type.value = previousType;
    previousType = filledName = checkedId = null;
    record = null;
    note.textContent = manual;
  }
  tax.oninput = reset;
  type.onchange = () => {
    previousType = null;
    lookup.hidden = note.hidden = type.value === 'sole_proprietor' || path.value === 'new';
    if (lookup.hidden) reset();
  };
  path.onchange = () => {
    const draft = path.value === 'new';
    tax.disabled = tax.parentElement.hidden = type.lastElementChild.disabled = draft;
    if (draft && type.value === 'sole_proprietor') type.value = 'limited';
    if (draft) reset();
    lookup.hidden = note.hidden = draft;
  };
  submit(f,createLabel(),async data => {
    // Check manual submissions too, without overwriting the owner's entries.
    if (data.path === 'existing' && data.type !== 'sole_proprietor' && checkedId !== data.taxId) {
      await checkRegistry(false);
    }
    if ((record?.type && record.type !== data.type) || (record?.nameTh && record.nameTh !== data.nameTh.trim())) {
      note.textContent = t('ข้อมูลไม่ตรงกับ DBD โปรดตรวจชื่อและประเภท','Check the name and type against DBD.')+' '+[record.nameTh,record.type].filter(Boolean).join(' · ');
      return;
    }
    try {
      const company = await api('companies',data);
      await choose(company.id);
    } catch (err) {
      if (err.code !== 'COMPANY_TAX_ID_TAKEN') throw err;
      note.textContent = t('เลขนี้ถูกใช้แล้ว โปรดตรวจเลขอีกครั้งหรือติดต่อฝ่ายช่วยเหลือ','This tax ID is in use. Check the number or contact support.');
      note.hidden = false;
    }
  });
  button(f,t('ย้อนกลับ','Back'),home);
}
window.addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
run(() => {
  if (route === '/forgot-password') return reset();
  if (token && route === '/verify-email') return verify();
  if (token && route === '/reset-password') return change();
  return home().catch(err => { if (err.status === 401) login(); else throw err; });
});
