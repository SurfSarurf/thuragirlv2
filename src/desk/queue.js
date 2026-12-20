const labels = {
  booksMatched:['งบทดลองตรงกัน','Trial balances match'], booksPending:['รอตรวจงบทดลอง','Awaiting trial balance'],
  booksDiffer:['งบทดลองไม่ตรงกัน','Trial balances differ'], queuedBooks:['รายการรอส่ง','Queued entries'],
  bookDelta:['ส่วนต่างเดบิต / เครดิต (สตางค์)','Debit / credit difference (satang)'],
  noLedger:['ไม่พบในสมุด','Missing from ledger'], noReport:['ไม่พบในไฟล์','Missing from file'],
  reauth:['กรุณายืนยันตัวตนอีกครั้งก่อนเปิดคิว','Sign in again to view the queue.'],
  pendingReopen:['รอพิจารณาเปิดงวดใหม่','Reopening requested'],overdue:['เกินกำหนด','Overdue'],
  requestId:['รหัสคำขอ','Request ID'],noEntries:['ไม่มีรายการบัญชี','No ledger entries'],
  unowned:['ยังไม่มีผู้รับผิดชอบ','Unassigned'],everyone:['ทั้งหมด',"Everyone's"],
  close:['ปิดงบรายเดือน','Close month'],auditor:['ผู้สอบบัญชี','Auditor'],
  companies:['ทุกบริษัท','All companies'],mine:['ของฉัน','Mine'],dismiss:['ปิด','Close'],
  noMatch:['ไม่มีบริษัทที่ตรงกัน','No companies match.'],finished:['ตรวจครบแล้ว','Review complete'],
  noDue:['ไม่ระบุกำหนด','No deadline'],count:['บริษัท','companies'],read:['งานที่ได้รับมอบหมายเท่านั้น','Assigned work only'],
  note:['ข้อมูลจำลองสำหรับทดสอบคิวรายเดือน กดชื่อผู้สอบเพื่อสลับสิทธิ์','Monthly review sandbox. Select the auditor profile to switch roles.'],
  year:['ยังไม่เปิดการปิดงบรายปีในระบบทดสอบ','Yearly close is unavailable in this sandbox.'],
  title:['คิวตรวจสอบ','Review queue'],desk:['โต๊ะผู้สอบ','Auditor desk'],
  sandbox:['ระบบทดสอบ · อ่านอย่างเดียว','Sandbox · Read only'],role:['สิทธิ์ทดสอบ','Test role'],
  lead:['หัวหน้าผู้สอบ','Lead auditor'],owner:['เจ้าของบริษัท','Owner'],
  successor:['ผู้สอบรับช่วง','Successor'],staff:['เจ้าหน้าที่','Staff'],refresh:['โหลดใหม่','Refresh'],
  company:['บริษัทที่รับผิดชอบ','Assigned company'],period:['เดือนที่ตรวจ','Review month'],
  backlog:['งานค้างทุกงวด','Outstanding across all periods'],monthStatus:['สถานะงวด','Period status'],
  periodOpen:['เปิดอยู่','Open'],closed:['ปิดงวดแล้ว','Closed'],locked:['ล็อกแล้ว','Locked'],
  entries:['รายการบัญชีในเดือน','Monthly entries'],pending:['รายการรอตรวจ','Pending entries'],
  review:['ผลตรวจทั้งเดือน','Monthly review'],complete:['ตรวจครบแล้ว','Complete'],incomplete:['ยังตรวจไม่ครบ','Incomplete'],
  items:['งานตรวจ','Review items'],filter:['กรองสถานะงาน','Filter by status'],all:['ทุกสถานะ','All statuses'],
  open:['รอตรวจ','Open'],waiting_owner:['รอเจ้าของตอบ','Awaiting owner'],resolved:['ตรวจแล้ว','Resolved'],
  entry:['รายการบัญชี','Journal entry'],sample:['รายการสุ่มตรวจ','Sample'],research_rule:['ตรวจสอบกฎ','Rule review'],
  missing_fact:['ข้อมูลไม่ครบ','Missing information'],tax:['ภาษี','Tax'],late_change:['แก้ไขย้อนหลัง','Late change'],
  reopen_request:['คำขอเปิดงวด','Reopening request'],platform:['แพลตฟอร์ม','Platform'],
  detail:['รายละเอียดงาน','Item details'],status:['สถานะงาน','Item status'],kind:['ประเภท','Type'],
  question:['คำถาม','Question'],answer:['คำตอบ','Answer'],reason:['เหตุผล','Reason'],due:['กำหนดส่ง','Due date'],
  date:['วันที่ลงบัญชี','Entry date'],account:['รหัสบัญชี','Account'],debit:['เดบิต (บาท)','Debit (THB)'],
  credit:['เครดิต (บาท)','Credit (THB)'],reference:['รหัสงาน','Item ID'],revision:['รุ่นรายการ','Entry revision'],
  missing:['ไม่พบรายละเอียดรายการบัญชีในงวดนี้','Entry details unavailable for this period.'],
  loading:['กำลังโหลดคิว…','Loading queue…'],empty:['ไม่มีงานตรงกับตัวกรอง','No items match this filter.'],
  none:['ยังไม่มีงานตรวจในงวดนี้','No review items for this month.'],
  unassigned:['ยังไม่มีบริษัทที่ได้รับมอบหมาย','No companies assigned.'],
  denied:['ไม่มีสิทธิ์เข้าถึงคิวนี้ หรือไม่พบข้อมูล','Access denied or queue unavailable.'],
  failed:['โหลดข้อมูลไม่ได้ โปรดตรวจการเชื่อมต่อแล้วโหลดใหม่','Could not load data. Check the connection and refresh.'],
  stale:['ข้อมูลการมอบหมายเปลี่ยนไป โปรดโหลดใหม่','Assignment changed. Please refresh.']
};

const el = id => document.getElementById(id);
function node(tag, text) {
  const element = document.createElement(tag);
  if (text != null) element.textContent = text;
  return element;
}
function baht(value) {
  const amount = BigInt(value);
  const n = amount < 0n ? -amount : amount;
  return (amount < 0n ? '-' : '') + (n / 100n).toLocaleString('en-US') + '.' + String(n % 100n).padStart(2,'0');
}

function part(tag, cls, text, id) {
  const n = node(tag,text);
  n.className = cls;
  if (id) n.id = id;
  return n;
}
function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  const use = document.createElementNS(svg.namespaceURI,'use');
  use.setAttribute('href','#i-'+name);
  svg.setAttribute('class','i');
  svg.append(use);
  return svg;
}

export function start(read, periodChoices) {
  const actor = el('actor'), period = el('per'), detail = el('detail'), search = el('search');
  const expanded = new Set();
  let scope = 'mine', directories = {};
  let active, rows = [], selected, current, message, group = 'companies', filter = '';
  const t = key => labels[key]?.[document.documentElement.lang === 'th' ? 0 : 1] ?? key;
  const date = (value,monthOnly=false) => new Intl.DateTimeFormat(
    document.documentElement.lang === 'th' ? 'th-TH' : 'en-GB',
    {year:'numeric',month:'long',day:monthOnly ? undefined : 'numeric',timeZone:'Asia/Bangkok'}
  ).format(new Date(value));
  el('app').hidden = false;
  document.body.prepend(el('aud-demo'));
  el('samples').parentElement.hidden = true;
  const yearly = document.querySelector('[data-m="year"]');
  yearly.disabled = true;
  const languages = document.querySelectorAll('.lng button');
  for (const id of ['stats','scope','queue','detail','me','qn','per']) el(id).setAttribute('data-noi18n','');
  el('queue').setAttribute('aria-live','polite');

  function translate() {
    for (const id of ['role','sandbox','refresh','dismiss']) el(id).textContent = t(id);
    for (const option of actor.options) option.text = t(option.value);
    for (const option of period.options) option.text = date(option.value+'-01',true);
    el('me-n').textContent = t(actor.value);
    el('me-i').textContent = {lead:'LA',owner:'O',staff:'S',successor:'SA'}[actor.value];
    el('me').setAttribute('aria-label',t('role')+' · '+t(actor.value));
    document.querySelector('.foot').textContent = t('note');
    yearly.title = t('year');
    renderQueue();
    if (current) renderDetail();
  }
  languages.forEach((button,i)=>{
    button.id = i ? 'th' : 'en';
    button.addEventListener('click',translate);
  });

  function closeDetail() {
    el('desk').classList.remove('detail');
    document.body.classList.remove('focus');
    detail.replaceChildren();
    delete detail.dataset.company;
    current = null;
    expanded.clear();
    filter = '';
    document.querySelector('.co[aria-current]')?.focus({preventScroll:true});
  }

  function reset(key) {
    closeDetail();
    selected = null;
    rows = [];
    message = key;
    translate();
  }
  function failed(error,signal) {
    if (signal.aborted) return;
    period.replaceChildren();
    search.value = '';
    directories = {};
    reset(['denied','stale','reauth'].includes(error.message) ? error.message : 'failed');
  }
  function begin() {
    active?.abort();
    active = new AbortController();
    const {signal} = active;
    const role = actor.value;
    return {signal,role,get:path=>read(path,role,signal)};
  }
  async function load(changeRole=false) {
    const {role,get,signal} = begin();
    const previous = changeRole ? '' : period.value;
    if (changeRole) search.value = '';
    scope = 'mine';
    directories = {};
    period.replaceChildren();
    group = 'companies';
    reset('loading');
    try {
      const {companies} = await get('auditor/companies?scope=mine');
      if (signal.aborted) return;
      if (!companies.length) return reset('unassigned');
      const choices = await periodChoices(role, signal);
      if (signal.aborted) return;
      const scopes = choices.filter(s=>companies.some(c=>c.companyId === s.companyId));
      const months = [...new Set(scopes.map(s=>s.period))].sort();
      if (!months.length) throw Error('stale');
      period.replaceChildren(...months.map(m=>new Option(date(m+'-01',true),m)));
      if (months.includes(previous)) period.value = previous;
      const month = period.value;
      const inMonth = c=>scopes.some(s=>s.companyId === c.companyId && s.period === month);
      const visible = companies.filter(inMonth);
      if (role === 'lead') {
        const [unowned,everyone] = await Promise.all(['unassigned','all'].map(key=>get('auditor/companies?scope='+key)));
        if (signal.aborted) return;
        const available = c=>choices.some(s=>s.companyId===c.companyId && s.period===month);
        directories = {mine:visible,unowned:unowned.companies.filter(available),everyone:everyone.companies.filter(available)};
      }
      const results = await Promise.all(visible.map(async company=>{
        const queue = await get('auditor/review?companyId='+company.companyId+'&period='+month);
        if (!company.assignmentId || queue.assignmentId !== company.assignmentId ||
            queue.summary.companyId !== company.companyId || queue.summary.period !== month) throw Error('stale');
        return {company,queue};
      }));
      if (signal.aborted) return;
      rows = results;
      selected = rows[0]?.company.companyId;
      message = '';
      renderQueue();
      return results;
    } catch (error) { failed(error,signal); }
  }

  async function openCompany(row) {
    const {signal,get} = begin();
    const {company} = row;
    let {queue} = row;
    const id = company.companyId, month = period.value;
    selected = id;
    current = null;
    expanded.clear();
    renderQueue();
    el('desk').classList.add('detail');
    document.body.classList.add('focus');
    detail.replaceChildren(part('div','none',t('loading')));
    detail.focus({preventScroll:true});
    detail.scrollTop = 0;
    if (matchMedia('(max-width:900px)').matches) window.scrollTo(0,0);
    const path = 'auditor/companies/'+id+'/';
    try {
      const [overview,ledger] = await Promise.all(['overview','ledger'].map(key=>get(path+key+'?period='+month)));
      if (signal.aborted) return;
      if (overview.company.id !== id || overview.assignmentId !== queue.assignmentId) {
        throw Error('stale');
      }
      if (ledger.companyId !== id || ledger.period !== month ||
          ledger.assignmentId !== queue.assignmentId) throw Error('stale');
      // Keep the next actionable review ahead of completed work, regardless of the fixture's UUID order.
      const items = [...queue.items].sort((a,b)=>states.indexOf(a.state)-states.indexOf(b.state) ||
        (a.dueAt ?? Infinity)-(b.dueAt ?? Infinity));
      queue = {...queue,items};
      if (items.length) expanded.add(items[0].itemId);
      current = {company,queue,overview,entries:new Map(ledger.entries.map(e=>[e.entryId,e]))};
      renderDetail();
    } catch (error) { failed(error,signal); }
  }

  const states = ['open','waiting_owner','resolved'];
  const colors = {open:'miss',waiting_owner:'ask',resolved:'done'};
  function matches({queue},key) {
    if (key === 'companies') return true;
    if (!queue) return false;
    if (key === 'finished') return queue.summary.complete;
    return queue.items.some(item=>item.state === key);
  }
  function renderQueue() {
    const root = el('queue');
    root.replaceChildren();
    el('stats').replaceChildren();
    el('scope').replaceChildren();
    el('scope').hidden = !!message || actor.value !== 'lead';
    el('qn').textContent = '';
    if (message) return root.append(part('div','none',t(message)));
    const allRows = scope==='mine' ? rows : directories[scope].map(company=>
      rows.find(row=>row.company.companyId===company.companyId) || {company});
    for (const key of Object.keys(directories)) {
      const b = part('button','',t(key)+' '+directories[key].length);
      b.dataset.scope = key;
      b.setAttribute('aria-pressed',String(scope===key));
      b.onclick = ()=>{ scope=key; group='companies'; renderQueue(); };
      el('scope').append(b);
    }
    for (const key of ['companies',...states,'finished']) {
      const stat = part('button','stat');
      stat.dataset.group = key;
      stat.setAttribute('aria-pressed',String(key === group));
      stat.append(node('span',t(key)),part('b','num',allRows.filter(row=>matches(row,key)).length));
      stat.onclick = ()=>{ group=key; renderQueue(); };
      el('stats').append(stat);
    }
    const term = search.value.trim().toLowerCase();
    const visible = allRows.filter(r=>matches(r,group) && (r.company.nameTh || r.company.companyId).toLowerCase().includes(term));
    el('qn').textContent = visible.length+' '+(visible.length===1 && document.documentElement.lang==='en'?'company':t('count'));
    if (!visible.length) return root.append(part('div','none',t('noMatch')));
    const heading = part('div','gh');
    heading.append(node('b',date(period.value+'-01',true)),node('span',visible.length+' · '+t('read')));
    root.append(heading);
    for (const row of visible) {
      const {company:c,queue:q} = row;
      const card = part('button','co');
      card.dataset.company = c.companyId;
      if (selected === c.companyId) card.setAttribute('aria-current','true');
      const left = node('div'),right = node('div'),strip = part('div','strip');
      left.append(part('div','nm',c.nameTh || c.companyId),part('div','ty',t('backlog')+' · '+c.openItems));
      if (!q) {
        card.disabled = true;
        right.append(part('div','cnt',t('read')));
        card.append(left,right);
        root.append(card);
        continue;
      }
      right.append(part('div','due '+(q.summary.complete?'ok':''),c.nextDeadline?date(c.nextDeadline):t('noDue')),
        part('div','cnt',t('pending')+' · '+q.summary.pendingEntryIds.length));
      for (const key of states) {
        const count = q.items.filter(item=>item.state===key).length;
        strip.append(part('span','fs '+(count?colors[key]:'na'),t(key)+' '+count));
      }
      card.append(left,right,strip);
      card.onclick = ()=>openCompany(row);
      root.append(card);
    }
  }

  function renderDetail() {
    const {company,overview,queue:{summary,items},entries} = current;
    detail.dataset.company = company.companyId;
    const head = part('div','dh'), back = part('button','btn back');
    back.append(icon('chevl'),t('companies'));
    back.onclick = closeDetail;
    back.style.justifySelf = 'start';
    const tags = part('div','tags');
    tags.append(part('span','tag',date(period.value+'-01',true)),
      part('span','tag',t(overview.status==='open'?'periodOpen':overview.status),'stage'),
      part('span','tag',t(summary.complete?'complete':'incomplete'),'completion'));
    const pending = overview.reopening;
    if (pending) {
      tags.append(part('span','pill '+(pending.overdue?'miss':'ask'),t('pendingReopen')));
      if (pending.overdue) tags.append(part('span','tag',t('overdue')));
    }
    if (!summary.totalEntries) tags.append(part('span','tag',t('noEntries')));
    const sum = part('dl','sum');
    for (const [key,value,id] of [['entries',summary.totalEntries,'total'],['pending',summary.pendingEntryIds.length,'pending'],['backlog',company.openItems,'backlog']]) {
      const cell = node('div');
      cell.append(node('dt',t(key)),part('dd','num',value,id));
      sum.append(cell);
    }
    const bar = part('div','bar'), fill = node('i');
    fill.style.width = (summary.totalEntries ? 100*(1-summary.pendingEntryIds.length/summary.totalEntries) : 0)+'%';
    bar.append(fill);
    const actions = part('div','acts'), assign = part('div','assign'), label = node('label'), select = part('select','',null,'filter');
    select.setAttribute('aria-label',t('filter'));
    for (const key of ['',...states]) select.add(new Option(t(key||'all'),key));
    select.value = filter;
    select.onchange = ()=>{
      filter=select.value;
      expanded.clear();
      const first = items.find(i=>!filter || filter===i.state);
      if (first) expanded.add(first.itemId);
      renderDetail();
      el('filter').focus();
    };
    label.append(node('span',t('filter')),select);
    assign.append(label);
    const reload = part('button','btn pri',t('refresh'));
    reload.onclick = async ()=>{
      const id = company.companyId;
      // Only reopen this company's detail if this refresh completed under the same actor.
      const refreshed = await load();
      const row = refreshed?.find(r=>r.company.companyId===id);
      if (row) openCompany(row);
    };
    const lock = part('button','btn');
    lock.disabled = true;
    lock.append(icon('lock'),t('close'));
    lock.title = t('sandbox');
    actions.append(reload,lock);
    head.append(back,node('h2',company.nameTh || company.companyId),tags);
    const books = overview.reconciliation;
    if (books) {
      tags.append(part('span','tag',t(books.files==='matched'?'booksMatched':books.files==='mismatch'?'booksDiffer':'booksPending')));
      const figures = part('dl','vw-d');
      figures.append(node('dt',t('queuedBooks')),node('dd',String(books.queued)));
      for (const d of books.differences) {
        const missing = d.missing ? ' · '+t(d.missing==='ledger'?'noLedger':'noReport') : '';
        figures.append(node('dt',d.account+' · '+t('bookDelta')), node('dd',d.debitDelta+' / '+d.creditDelta+missing));
      }
      head.append(figures);
    }
    if (pending) {
      const info = part('dl','vw-d');
      info.append(node('dt',t('requestId')),node('dd',pending.requestId),
        node('dt',t('due')),node('dd',date(pending.dueAt)));
      head.append(info);
    }
    head.append(assign,sum,bar,actions);
    const list = part('div','',null,'list');
    detail.replaceChildren(head,list);
    const filtered = items.filter(i=>!filter || filter===i.state);
    if (!filtered.length) list.append(part('div','none',t(items.length?'empty':'none')));
    for (const item of filtered) {
      const section = part('div','sec'), toggle = part('button','sh'), body = part('div','sb');
      section.dataset.item = item.itemId;
      const text = part('div','t'), entry = entries.get(item.entryId);
      text.append(node('b',t(item.kind)),node('small',[entry && date(entry.entryDate),item.itemId.slice(-8)].filter(Boolean).join(' · ')));
      if (item.dueAt != null) text.append(part('small','dl',t('due')+' '+date(item.dueAt)));
      const badge = part('span','pill '+colors[item.state]), arrow = icon('chev');
      badge.append(icon(item.state==='resolved'?'check':'clock'),t(item.state));
      arrow.classList.add('cv');
      toggle.append(text,badge,arrow);
      function expand(open) {
        section.classList.toggle('open',open);
        toggle.setAttribute('aria-expanded',String(open));
      }
      toggle.onclick = ()=>{
        if (expanded.has(item.itemId)) expanded.delete(item.itemId);
        else expanded.add(item.itemId);
        expand(expanded.has(item.itemId));
      };
      expand(expanded.has(item.itemId));
      const fields = part('dl','vw-d');
      function field(key,value) {
        if (value!=null) fields.append(node('dt',t(key)),node('dd',value));
      }
      field('reference',item.itemId);
      field('revision',item.revision);
      for (const key of ['question','answer','reason']) field(key,item[key]);
      body.append(fields);
      if (entry) {
        const table = node('table'), header = table.createTHead().insertRow();
        for (const key of ['account','debit','credit']) header.append(node('th',t(key)));
        const tbody = table.createTBody();
        for (const line of entry.lines) {
          const tr = tbody.insertRow();
          for (const value of [line.account,baht(line.debitSatang),baht(line.creditSatang)]) tr.insertCell().textContent=value;
        }
        body.append(table);
      } else if (item.entryId) body.append(part('div','none',t('missing')));
      section.append(toggle,body);
      list.append(section);
    }
  }

  function dismiss() {
    if (!el('roles').hidden) {
      el('roles').hidden = true;
      el('me').focus();
    } else if (el('desk').classList.contains('detail')) {
      active.abort();
      closeDetail();
    }
  }
  el('me').onclick = ()=>{ el('roles').hidden=false; actor.focus(); };
  el('dismiss').onclick = el('scrim').onclick = dismiss;
  document.addEventListener('keydown',event=>{ if (event.key==='Escape') dismiss(); });
  actor.onchange = ()=>{ dismiss(); load(true); };
  search.oninput = renderQueue;
  period.onchange = el('refresh').onclick = ()=>load();
  load(true);
}
