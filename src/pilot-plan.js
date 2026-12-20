export async function planPage(company,{api,screen,button,add,t,home}) {
  const base = 'companies/'+company.id+'/';
  const [plan,credit,ref] = await Promise.all(['plan','ai/usage','referral'].map(path => api(base+path)));
  const money = n => (n/100).toLocaleString('th-TH',{style:'currency',currency:'THB'});
  const date = iso => new Date(iso).toLocaleString(t('th-TH','en-GB'),{timeZone:'Asia/Bangkok',dateStyle:'medium',timeStyle:'short'});
  const term = interval => interval === 'month' ? t('รายเดือน','Monthly') : t('รายปี','Annual');
  const f = screen(() => planPage(company,{api,screen,button,add,t,home}),t('แผนและสิทธิ์','Plan and usage'),company.profile.nameTh,true);
  button(f,t('กลับหน้าหลัก','Home'),home);
  const line = text => add(f,'p','',text);
  add(f,'h3','',plan.plan.toUpperCase()+' · '+term(plan.interval));
  if (plan.access === 'read_only') line(t('อ่านได้อย่างเดียว','Read only'));
  if (plan.trialWaiting) line(t('รอเริ่มทดลอง 14 วัน เมื่อส่งเอกสารแรกหรือครบ 30 วันหลังเปิดบริษัท แล้วแต่ว่าอย่างใดถึงก่อน','14-day trial starts at first submission or after 30 days, whichever comes first.'));
  if (plan.freeMonthsWaiting) line(t('สิทธิ์ฟรีรอเริ่ม (เดือน) ','Pending free months ')+plan.freeMonthsWaiting);
  const end = plan.freeUntil || plan.currentPeriodEnd;
  if (end) line((plan.trial ? t('สิ้นสุดทดลอง','Trial ends') : plan.free ? t('สิ้นสุดสิทธิ์ฟรี','Free access ends') : t('สิ้นรอบบิล','Period ends'))+' · '+date(end)+' (GMT+7)');
  line(t('เครดิตแนะนำเพื่อนปีนี้ (เดือน) ','Referral months this year ')+ref.monthsEarnedThisYear+' / '+ref.yearlyCap);
  line(t('เครดิตรอใช้ (เดือน) ','Unused credit months ')+ref.freeMonthsWaiting);
  if (plan.nextPlan) line(t('แผนรอบถัดไป ','Next plan ')+plan.nextPlan.plan.toUpperCase()+' · '+term(plan.nextPlan.interval));
  if (plan.cancelAt) line(t('ยกเลิกวันที่ ','Cancellation ')+date(plan.cancelAt));
  add(f,'h3','',t('การใช้เดือนนี้','This month'));
  for (const [name,used,max,format] of [
    [t('เอกสาร','Documents'),plan.usage.documents,plan.limits.documents,String],
    [t('รายการธนาคาร','Bank lines'),plan.usage.bankLines,plan.limits.bankLines,String],
    [t('ข้อความแชต','Chat messages'),plan.usage.chatMessages ?? 0,plan.limits.chatMessages,String],
    [t('เครดิต AI','AI credit'),credit.usedSatang,credit.limitSatang,money]
  ]) {
    const warn = max == null || used*5 < max*4 ? '' : used >= max ? t('ครบโควตา','Limit reached') : t('ใช้แล้วอย่างน้อย 80%','At least 80% used');
    const row = line(name+' · '+format(used)+' / '+(max == null ? '∞' : format(max)));
    if (warn) add(row,'strong','',' · '+warn);
    if (max > 0) {
      const meter = add(row,'progress','');
      meter.setAttribute('aria-label',name);
      meter.max = max;
      meter.value = used;
      meter.style.width = '100%';
    }
  }
  line(t('เมื่อครบโควตายังส่งเอกสารและรายการธนาคารได้ แชตและ AI พักเมื่อถึงเพดานของแต่ละบริการ ไม่มีการตัดเงินอัตโนมัติ','Documents and bank lines remain available. Chat and AI pause at their respective limits. No automatic charges.'));
  add(f,'a','',t('สอบถามเรื่องเติมโควตา · ','Top-up enquiries · ')+'support@thuragirl.com').href='mailto:support@thuragirl.com';
  add(f,'h3','',t('เลือกแผนเพื่อดูราคารวมภาษี','Select a plan for a VAT-inclusive quote'));
  const result = add(f,'div','');
  result.setAttribute('aria-live','polite');
  function showOrder(order) {
    if (order.status !== 'pending') return planPage(company,{api,screen,button,add,t,home});
    if (!order.url || new URL(order.url).origin !== 'https://playground-pay.beamcheckout.com') throw Error();
    result.replaceChildren();
    add(result,'strong','',order.plan.toUpperCase()+' · '+term(order.interval)+' · '+money(order.total));
    add(result,'a','',t('เปิด Beam ทดสอบ','Open Beam sandbox')).href=order.url;
  }
  for (const name of ['Standard','Pro']) for (const interval of ['month','year']) {
    const choice = {plan:name.toLowerCase(),interval};
    const label = name+' · '+term(interval);
    button(f,label,async () => {
      result.replaceChildren();
      const q = await api(base+'billing/quote',choice);
      add(result,'strong','',label+' · '+money(q.total));
      add(result,'p','',t('ส่วนลด ','Discount ')+money(q.discount)+' · VAT '+money(q.vat));
      if (q.pendingOrder) {
        add(result,'p','',t('มีรายการเดิมรอยืนยัน','An existing order is pending.'));
        button(result,t('ตรวจรายการเดิม','Check existing order'),async () =>
          showOrder(await api(base+'billing/orders/'+q.pendingOrder+'/refresh',{})));
        return;
      }
      if (!q.checkoutAvailable) {
        add(result,'p','',t('ยังไม่เปิดชำระเงิน ไม่มีการเรียกเก็บเงิน','Checkout unavailable. No payment taken.'));
        return;
      }
      const requestId = crypto.randomUUID();
      const action = q.total === 0 ? t('ใช้เครดิตทดสอบ','Apply sandbox credit') : t('สร้างลิงก์ทดสอบ Beam','Create Beam sandbox link');
      button(result,action,async () => {
        const order = await api(base+'billing/checkout',{...choice,requestId});
        return showOrder(order);
      });
    });
  }
}
