// Same company and session as the Pilot switcher. Keep all API amounts in satang.
export function financeUI({api,screen,button,field,submit,add,t,home}) {
  const amount = (form,key,label) => {
    const input = field(form,key,label+' (฿)');
    input.inputMode = 'decimal';
    input.pattern = '[0-9]{1,11}([.][0-9]{1,2})?';
    return input;
  };
  function satang(value) {
    const [whole,fraction=''] = value.split('.');
    return Number(whole)*100 + Number(fraction.padEnd(2,'0'));
  }
  const money = value => (value/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
  const back = (f,go) => button(f,t('ย้อนกลับ','Back'),go);
  const kinds = () => ({documents:t('เอกสาร','Documents'),invoices:t('ลูกหนี้','Receivables'),bills:t('เจ้าหนี้','Payables')});
  return async function list(company,kind='documents',before='') {
    const base = 'companies/'+company.id+'/';
    const refresh = () => list(company,kind);
    const data = await api(base+kind+(before?'?before='+encodeURIComponent(before):''));
    const f = screen(refresh,kinds()[kind],company.profile.nameTh,true);
    back(f,home);
    for (const [key,label] of Object.entries(kinds())) {
      if (key !== kind) button(f,label,() => list(company,key));
    }
    if (kind === 'documents') {
      button(f,t('แนบใบเสร็จ','Upload receipt'),files);
      button(f,t('ใบแจ้งหนี้ใหม่','New invoice'),() => enter(true));
      button(f,t('บิลหรือค่าใช้จ่าย','Bill or expense'),() => enter(false));
    }
    for (const row of data[kind]) {
      const name = [row.docNumber || row.id.slice(-8),row.docDate,money(row.gross)].join(' · ');
      if (kind === 'documents') {
        button(f,name+' · '+row.state,async () => review(await api(base+'documents/'+row.id)));
      } else {
        add(f,'strong','',name);
        add(f,'p','',t('ชำระแล้ว ','Paid ')+money(row.paid)+t(' · คงค้าง ',' · Outstanding ')+money(row.open));
        if (row.open > 0) button(f,t('บันทึกชำระ','Record payment'),() => settle(row));
      }
    }
    if (data.next) button(f,t('ถัดไป','Next'),() => list(company,kind,data.next));
    if (before) button(f,t('หน้าแรก','First page'),refresh);

    async function files() {
      const result = await api(base+'files?class=evidence&state=clean');
      const form = screen(files,t('แนบใบเสร็จ','Upload receipt'),company.profile.nameTh,true);
      const input = field(form,'file',t('เลือกรูปหรือ PDF','Choose an image or PDF'),'file');
      input.accept = 'image/jpeg,image/png,application/pdf';
      submit(form,t('อัปโหลด','Upload'),async ({file}) => {
        const ticket = await api(base+'files/upload-url',{class:'evidence',name:file.name,size:file.size,type:file.type});
        const body = new FormData();
        for (const [key,value] of Object.entries(ticket.fields)) body.append(key,value);
        body.append('file',file);
        const url = new URL(ticket.url);
        if (url.protocol !== 'https:') throw new Error('Upload requires TLS');
        const upload = await fetch(url,{method:'POST',body,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
        if (!upload.ok) throw new Error('Upload failed');
        await api(base+'files/'+ticket.fileId+'/complete',{});
        await files();
      });
      back(form,refresh);
      for (const item of result.items) button(form,item.name,() => extraction(item));
    }
    async function extraction(item) {
      const path = base+'files/'+item.id+'/extraction';
      let info;
      try { info = await api(path); }
      catch (error) {
        if (error.status !== 404) throw error;
        info = {state:'pending'};
      }
      if (info.documentId) return review(await api(base+'documents/'+info.documentId));
      const again = () => extraction(item);
      const form = screen(again,item.name,[info.state,info.reason,...(info.problems || [])].filter(Boolean).join(' · '),true);
      button(form,t('ตรวจสถานะ','Refresh status'),again);
      if (['needs_person','failed','waiting'].includes(info.state)) {
        button(form,t('กรอกบิลเอง','Enter bill manually'),() => enter(false,item.id));
      }
      back(form,files);
    }
    function enter(sale,fileId) {
      const sourceRef = fileId ? 'pilot-file-'+fileId : crypto.randomUUID();
      const form = screen(refresh,sale?t('ใบแจ้งหนี้ใหม่','New invoice'):t('บิลหรือค่าใช้จ่าย','Bill or expense'),company.profile.nameTh,true);
      field(form,'docNumber',t('เลขที่เอกสาร','Document number'));
      field(form,'docDate',t('วันที่','Date'),'date');
      field(form,'docType',t('เอกสาร','Document'),[['invoice',t('ใบแจ้งหนี้','Invoice')],['tax_invoice',t('ใบกำกับภาษี','Tax invoice')],['receipt',t('ใบเสร็จ','Receipt')]]);
      field(form,'line',t('รายการ','Line'),sale ? [['service',t('บริการ','Service')],['goods',t('สินค้า','Goods')]] :
        [['office',t('ของใช้สำนักงาน','Office goods')],['professional',t('ค่าบริการที่ปรึกษา','Consulting')]]);
      if (!sale) field(form,'lineType',t('ประเภทบรรทัด','Line type'),[['expense',t('ค่าใช้จ่าย','Expense')],['stock',t('สินค้าในสต็อก','Stock')],['prepaid',t('จ่ายล่วงหน้า','Prepaid')],['deposit',t('เงินมัดจำ','Deposit')]]);
      field(form,'party',t('คู่ค้า (บริษัท)','Counterparty (company)'));
      amount(form,'net',t('ก่อน VAT','Before VAT'));
      amount(form,'vat','VAT');
      field(form,'paid',t('ชำระเงิน','Payment'),[['unpaid',t('ยังไม่ชำระ','Unpaid')],['cash',t('เงินสด','Cash')],['bank',t('โอนเงิน','Bank')]]);
      submit(form,t('ตรวจรายการ','Review'),async input => {
        const net = satang(input.net), vat = satang(input.vat);
        const line = sale ? {saleKind:input.line} :
          {category:input.line,lineType:input.lineType,whtType:input.line==='office'?'goods':'service',vat:vat?'std':'none'};
        const document = {
          kind:sale?'sale_invoice':'purchase_bill',docDate:input.docDate,docNumber:input.docNumber,docType:input.docType,
          lines:[{amount:net,...line}],totals:{net,vat,gross:net+vat},
          counterparty:{name:input.party,kind:'company'},
          payment:input.paid==='unpaid'?{status:'unpaid'}:{status:'paid',method:input.paid}
        };
        if (fileId) document.evidence = [fileId];
        review(await api(base+'documents',{sourceRef,document}));
      });
      back(form,refresh);
    }
    function review(row) {
      const doc = row.document;
      const form = screen(refresh,doc.docNumber || doc.kind,company.profile.nameTh+' · '+row.state,true);
      add(form,'p','',[doc.docDate,doc.counterparty?.name,doc.payment?.method || doc.payment?.status].filter(Boolean).join(' · '));
      if (doc.totals) add(form,'strong','',money(doc.totals.net)+' + VAT '+money(doc.totals.vat)+' = '+money(doc.totals.gross));
      if (doc.amount != null) add(form,'strong','',money(doc.amount));
      for (const reason of row.holds) add(form,'p','',[reason.code,t(reason.th,reason.meaning)].filter(Boolean).join(' · '));
      for (const ask of row.asks) {
        const options = ask.choices.map((choice,i) => [String(i),String(choice)]);
        field(form,ask.id,t(ask.th,ask.en) || ask.id,[['',t('เลือก','Choose')],...options]);
      }
      if (row.asks.length) submit(form,t('ส่งคำตอบ','Answer'),async data => {
        const answers = Object.fromEntries(row.asks.map(q => [q.id,q.choices[Number(data[q.id])]]));
        review(await api(base+'documents/'+row.id+'/resolve',{round:row.round,answers}));
      });
      if (row.state === 'decided' && !row.asks.length && !row.holds.length) {
        button(form,t('ยืนยันลงสมุด','Confirm posting'),async () => {
          await api(base+'documents/'+row.id+'/confirm',{round:row.round});
          await refresh();
        });
      }
      back(form,refresh);
    }
    function settle(row) {
      const ref = crypto.randomUUID();
      const form = screen(refresh,row.docNumber || row.id.slice(-8),company.profile.nameTh+' · '+money(row.open),true);
      field(form,'docDate',t('วันที่ชำระ','Payment date'),'date');
      amount(form,'amount',t('ยอดชำระก่อนหัก','Gross payment'));
      field(form,'method',t('ช่องทาง','Method'),[['bank',t('โอนเงิน','Bank')],['cash',t('เงินสด','Cash')]]);
      if (kind==='invoices') amount(form,'custWht',t('ภาษีที่ลูกค้าหัก','Withheld by customer')).value='0';
      else field(form,'withheld',t('หัก ณ ที่จ่าย','Withheld'),[['',t('เลือก','Choose')],['yes',t('หัก','Yes')],['no',t('ไม่หัก','No')]]);
      submit(form,t('ยืนยันชำระ','Confirm payment'),async input => {
        const payment = {docDate:input.docDate,amount:satang(input.amount),method:input.method};
        if (kind==='invoices') payment.custWht = satang(input.custWht);
        else payment.whtWithheld = input.withheld==='yes';
        const result = await api(base+kind+'/'+row.id+'/payments',{ref,payment});
        if (result.state !== 'posted') return review(result);
        await refresh();
      });
      back(form,refresh);
    }
  };
}
