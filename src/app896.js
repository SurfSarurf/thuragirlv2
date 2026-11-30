
/* ── Onboarding and migration (design: project files onboarding/ThuraGirl-Onboarding-Migration-Design.pdf, agreed by Chet 30 Nov 2026).
   1. Business profile: the kind of business sets a first guess, five quick taps correct it, and the first weeks of real bank lines keep correcting it.
      Every company keeps the same accounts. The profile only decides what is shown and what is switched on.
   2. Existing companies bring one set of starting figures from their current accountant or accounting firm ("Ask my accountant").
      Daily work runs from day one; the balance sheet waits until ThuraGirl's auditor has confirmed the figures.
   3. Moving from FlowAccount or PEAK to "ThuraGirl keeps your books" is a month-end switch with an archive first.
   Test build: nothing is really sent, and the auditor's check is simulated. ── */
(function(){
  var add = {
    "What kind of business?": "ธุรกิจของคุณเป็นแบบไหน",
    "I register one for you with DBD. Free on the annual plan.": "ธุระเกิร์ลจดทะเบียนกับกรมพัฒน์ฯ ให้ ฟรีเมื่อสมัครแบบรายปี"
  };
  for (var k in add) if (!TH[k]) TH[k] = add[k];
})();

var PF_WHERE = [["shop", "Shop or premises", "หน้าร้าน"], ["market", "Online marketplaces", "มาร์เก็ตเพลส"], ["delivery", "Delivery apps", "แอปเดลิเวอรี"], ["social", "Own website or social", "เว็บไซต์หรือโซเชียลของร้าน"], ["b2b", "Direct to businesses", "ขายให้ธุรกิจโดยตรง"]];
var PF_PAID = [["cash", "Cash", "เงินสด"], ["qr", "Transfer or QR", "โอนหรือสแกน QR"], ["card", "Card machine", "เครื่องรูดบัตร"], ["invoice", "Invoice, paid later", "วางบิล จ่ายทีหลัง"]];
var PF_STAFF = [["none", "None", "ไม่มี"], ["monthly", "Monthly", "รายเดือน"], ["daily", "Daily or hourly", "รายวันหรือรายชั่วโมง"]];
var PF_YN = [["yes", "Yes", "ใช่"], ["no", "No", "ไม่"]];
var PF_PRESET = {
  "Restaurant": { where: ["shop", "delivery"], paid: ["cash", "qr", "card"], stock: "yes", staff: "monthly", abroad: "no" },
  "Cafe / Bakery": { where: ["shop", "delivery"], paid: ["cash", "qr"], stock: "yes", staff: "monthly", abroad: "no" },
  "Retail / Shopfront": { where: ["shop"], paid: ["cash", "qr", "card"], stock: "yes", staff: "monthly", abroad: "no" },
  "Online / E-commerce": { where: ["market", "social"], paid: ["qr"], stock: "yes", staff: "none", abroad: "no" },
  "Beauty / Salon": { where: ["shop"], paid: ["cash", "qr", "card"], stock: "no", staff: "monthly", abroad: "no" },
  "Services / Agency": { where: ["b2b"], paid: ["invoice", "qr"], stock: "no", staff: "monthly", abroad: "no" },
  "Manufacturing": { where: ["b2b"], paid: ["invoice"], stock: "yes", staff: "daily", abroad: "no" },
  "Other": { where: [], paid: [], stock: "", staff: "", abroad: "" }
};
/* what each kind of business sees first. The accounts underneath are the same for everyone. */
var PF_LINES = {
  "Restaurant": [["Sales in store and by delivery app", "ยอดขายหน้าร้านและผ่านแอปเดลิเวอรี"], ["Food and drink cost", "ต้นทุนอาหารและเครื่องดื่ม"], ["Packaging", "บรรจุภัณฑ์"], ["Delivery app commission", "ค่าคอมมิชชันแอปเดลิเวอรี"]],
  "Cafe / Bakery": [["Sales in store and by delivery app", "ยอดขายหน้าร้านและผ่านแอปเดลิเวอรี"], ["Ingredients", "วัตถุดิบ"], ["Packaging", "บรรจุภัณฑ์"], ["Delivery app commission", "ค่าคอมมิชชันแอปเดลิเวอรี"]],
  "Retail / Shopfront": [["Shop sales", "ยอดขายหน้าร้าน"], ["Cost of goods sold", "ต้นทุนสินค้าที่ขาย"], ["Card and payment fees", "ค่าธรรมเนียมบัตรและการรับชำระ"], ["Rent", "ค่าเช่า"]],
  "Online / E-commerce": [["Sales by marketplace", "ยอดขายแยกตามมาร์เก็ตเพลส"], ["Cost of goods sold", "ต้นทุนสินค้าที่ขาย"], ["Marketplace fees", "ค่าธรรมเนียมมาร์เก็ตเพลส"], ["Shipping and packing", "ค่าส่งและค่าแพ็กสินค้า"]],
  "Beauty / Salon": [["Service sales", "รายได้ค่าบริการ"], ["Products used and sold", "ผลิตภัณฑ์ที่ใช้และขาย"], ["Staff and commission", "ค่าแรงและค่าคอมมิชชันพนักงาน"], ["Rent", "ค่าเช่า"]],
  "Services / Agency": [["Fees by client", "รายได้ค่าบริการแยกตามลูกค้า"], ["Freelancers and subcontractors", "ฟรีแลนซ์และผู้รับจ้างช่วง"], ["Software and subscriptions", "ซอฟต์แวร์และค่าบริการรายเดือน"], ["Travel and client entertainment", "ค่าเดินทางและค่ารับรองลูกค้า"]],
  "Manufacturing": [["Sales by customer", "ยอดขายแยกตามลูกค้า"], ["Materials", "วัตถุดิบ"], ["Production wages", "ค่าแรงฝ่ายผลิต"], ["Machines and repairs", "เครื่องจักรและค่าซ่อมบำรุง"]],
  "Other": [["Sales", "ยอดขาย"], ["Direct costs", "ต้นทุนทางตรง"], ["Staff", "พนักงาน"], ["Rent and running costs", "ค่าเช่าและค่าใช้จ่ายดำเนินงาน"]]
};
function typeTh(t){ return ({ "Restaurant": "ร้านอาหาร", "Cafe / Bakery": "คาเฟ่ / เบเกอรี", "Retail / Shopfront": "ร้านค้าปลีก / หน้าร้าน", "Online / E-commerce": "ขายออนไลน์ / อีคอมเมิร์ซ", "Beauty / Salon": "ความงาม / ซาลอน", "Services / Agency": "บริการ / เอเจนซี", "Manufacturing": "การผลิต", "Other": "อื่น ๆ" })[t] || t; }
function prof(u){
  var t = (u.company && u.company.type) || "";
  if (!u.prof || (u.prof.from !== t && !u.prof.touched)){
    var p = PF_PRESET[t] || PF_PRESET.Other;
    u.prof = { from: t, where: p.where.slice(), paid: p.paid.slice(), stock: p.stock, staff: p.staff, abroad: p.abroad, touched: false, seen: (u.prof && u.prof.seen) || {} };
  }
  if (!u.prof.seen) u.prof.seen = {};
  return u.prof;
}
function pfLabel(list, k){ for (var i = 0; i < list.length; i++) if (list[i][0] === k) return L(list[i][1], list[i][2]); return ""; }
/* one question: a label and a row of chips. multi = several can be on */
function pfQ(title, list, cur, multi, on){
  var w = el("div", "pfq"); w.setAttribute("data-noi18n", ""); w.appendChild(el("b", "", title));
  var g = el("div", "pfc"); g.setAttribute("role", "group"); g.setAttribute("aria-label", title);
  list.forEach(function(o){
    var isOn = multi ? cur.indexOf(o[0]) >= 0 : cur === o[0], b = el("button", "", L(o[1], o[2])); b.type = "button"; b.setAttribute("aria-pressed", String(isOn));
    b.addEventListener("click", function(){
      if (multi){ var i = cur.indexOf(o[0]); if (i >= 0) cur.splice(i, 1); else cur.push(o[0]); b.setAttribute("aria-pressed", String(i < 0)); on(cur); }
      else { cur = o[0]; $$("button", g).forEach(function(x){ x.setAttribute("aria-pressed", String(x === b)); }); on(o[0]); }
    });
    g.appendChild(b);
  });
  w.appendChild(g); return w;
}
function pfForm(u, changed){
  var p = prof(u), w = el("div", "pfs"), ch = function(){ p.touched = true; save(); if (changed) changed(); };
  w.appendChild(pfQ(L("Where do you sell?", "ขายที่ไหน"), PF_WHERE, p.where, true, ch));
  w.appendChild(pfQ(L("How do customers pay you?", "ลูกค้าจ่ายเงินทางไหน"), PF_PAID, p.paid, true, ch));
  w.appendChild(pfQ(L("Do you keep stock or make things?", "มีสต็อกสินค้าหรือผลิตของเองไหม"), PF_YN, p.stock, false, function(v){ p.stock = v; ch(); }));
  w.appendChild(pfQ(L("Staff on the payroll?", "มีพนักงานประจำไหม"), PF_STAFF, p.staff, false, function(v){ p.staff = v; ch(); }));
  w.appendChild(pfQ(L("Anything from abroad? Imports, foreign suppliers or customers", "มีรายการกับต่างประเทศไหม เช่น นำเข้า ซัพพลายเออร์หรือลูกค้าต่างประเทศ"), PF_YN, p.abroad, false, function(v){ p.abroad = v; ch(); }));
  return w;
}
function pfOk(u){ var p = prof(u); return !!(p.where.length && p.paid.length && p.stock && p.staff && p.abroad); }

/* the two sign-up steps added to renderAuth (app1). Returns the step's own "can continue" test */
function obStep(key, u, x){
  if (key === "how"){
    var t = u.company.type || "Other", guessed = t !== "Other";
    x.head(guessed ? L("Here is my guess. Fix anything that is off.", "ธุระเกิร์ลเดาไว้ให้แล้ว แก้ตรงที่ไม่ใช่ได้เลยค่ะ") : L("Five quick taps about how you work", "แตะ 5 ข้อสั้น ๆ ว่าธุรกิจทำงานอย่างไร"),
      guessed ? L("Based on “" + t + "”. This sets up your income and cost lines, your reminders and your tax checks.", "เดาจาก “" + typeTh(t) + "” ใช้ตั้งรายการรายได้และค่าใช้จ่าย การแจ้งเตือน และการตรวจภาษีให้ตรงกับธุรกิจ")
        : L("This sets up your income and cost lines, your reminders and your tax checks.", "ใช้ตั้งรายการรายได้และค่าใช้จ่าย การแจ้งเตือน และการตรวจภาษีให้ตรงกับธุรกิจ"));
    x.form.appendChild(pfForm(u, x.check));
    var n = x.nextBtn(guessed ? L("Looks right", "ถูกต้องแล้ว") : L("Continue", "ต่อไป")); n.setAttribute("data-noi18n", ""); x.form.appendChild(n);
    var note = el("p", "tnote", L("You can change these any time in Settings. I also keep learning from your real bank lines and receipts.", "เปลี่ยนได้ทุกเมื่อในการตั้งค่า และธุระเกิร์ลจะเรียนรู้เพิ่มจากรายการธนาคารและใบเสร็จจริงของคุณค่ะ")); note.setAttribute("data-noi18n", ""); x.form.appendChild(note);
    $$("*", x.qt).forEach(function(e){ e.setAttribute("data-noi18n", ""); });
    return function(){ return pfOk(u); };
  }
  x.head(L("Last one. Where are your books today?", "ข้อสุดท้าย ตอนนี้บัญชีของบริษัทอยู่ที่ไหน"), L("So I know where your starting figures come from. Nothing to prepare now.", "เพื่อให้ธุระเกิร์ลรู้ว่าจะรับตัวเลขตั้งต้นจากที่ไหน ตอนนี้ยังไม่ต้องเตรียมอะไรค่ะ"));
  [["firm", L("With my accountant or accounting firm", "อยู่กับนักบัญชีหรือสำนักงานบัญชี"), L("I ask them for the figures on your behalf. One tap, inside the app.", "ธุระเกิร์ลขอตัวเลขจากเขาให้ แตะครั้งเดียวในแอป")],
   ["flow", L("In FlowAccount", "อยู่ใน FlowAccount"), L("I carry on from the figures already in there.", "ธุระเกิร์ลทำต่อจากตัวเลขที่มีอยู่ในนั้น")],
   ["peak", L("In PEAK", "อยู่ใน PEAK"), L("I carry on from the figures already in there.", "ธุระเกิร์ลทำต่อจากตัวเลขที่มีอยู่ในนั้น")],
   ["other", L("Other software, Excel, or not sure", "โปรแกรมอื่น Excel หรือไม่แน่ใจ"), L("No problem. We sort it out together inside the app.", "ไม่เป็นไรค่ะ ค่อยจัดการด้วยกันในแอป")]].forEach(function(o){
    var b = el("button", "su-choice"); b.type = "button"; b.setAttribute("data-noi18n", "");
    b.appendChild(el("b", "", o[1])); b.appendChild(el("span", "", o[2]));
    b.insertAdjacentHTML("beforeend", '<svg class="i su-chev"><use href="#i-chevr"/></svg>');
    b.addEventListener("click", function(){ mig(u).books = o[0]; save(); x.next(); });
    x.form.appendChild(b);
  });
  $$("*", x.qt).forEach(function(e){ e.setAttribute("data-noi18n", ""); });
  return null;
}

/* ── starting figures ── */
var MIG_ITEMS = {
  firm: [["tb", "Closing trial balance and ledger", "งบทดลองและบัญชีแยกประเภท ณ วันปิดบัญชี"], ["fs", "Audited financial statements and annual tax return (ภ.ง.ด.50)", "งบการเงินที่ตรวจสอบแล้ว และแบบ ภ.ง.ด.50"],
    ["ar", "Unpaid customer invoices, by invoice", "ใบแจ้งหนี้ที่ลูกค้ายังไม่จ่าย แยกตามใบ"], ["ap", "Unpaid supplier bills, by bill", "บิลซัพพลายเออร์ที่ยังไม่จ่าย แยกตามใบ"],
    ["fa", "Equipment list with cost and wear to date", "ทะเบียนทรัพย์สิน พร้อมราคาทุนและค่าเสื่อมสะสม"], ["tax", "Latest ภ.พ.30, withholding certificates received, tax losses carried forward", "ภ.พ.30 ล่าสุด หนังสือรับรองหัก ณ ที่จ่ายที่ได้รับ และขาดทุนสะสมยกมา"],
    ["pay", "Staff pay totals for this year and any director loan agreements", "ยอดเงินเดือนพนักงานสะสมปีนี้ และสัญญาเงินกู้กรรมการ (ถ้ามี)"]],
  flow: [["tb", "Trial balance report", "รายงานงบทดลอง"], ["gl", "General ledger report", "รายงานบัญชีแยกประเภท"], ["open", "Unpaid invoices and unpaid bills", "ใบแจ้งหนี้และบิลที่ยังไม่ได้ชำระ"], ["fa", "Equipment list", "ทะเบียนทรัพย์สิน"]],
  filed: [["fs", "Audited financial statements you filed (or I use DBD's copy)", "งบการเงินที่ยื่นแล้ว (หรือใช้ฉบับจากกรมพัฒน์ฯ)"], ["ar", "Your list of unpaid customer invoices", "รายการใบแจ้งหนี้ที่ลูกค้ายังไม่จ่าย"], ["ap", "Your list of unpaid supplier bills", "รายการบิลซัพพลายเออร์ที่ยังไม่จ่าย"]]
};
function mig(u){
  if (!u.mig) u.mig = { books: "", items: {}, name: "", contact: "", sentAt: 0, reminded: 0, filed: false, okAt: 0, redo: false };
  if (!u.mig.items) u.mig.items = {};
  return u.mig;
}
function migOn(u){ return u.path === "have" && !u.demo; }
function migKind(u){ var m = mig(u), c = u.setup.conn || {}; return m.filed ? "filed" : (m.books === "peak" || (!m.books && c.peak)) ? "peak" : (m.books === "flow" || (!m.books && c.flow)) ? "flow" : "firm"; }
function migList(u){ var k = migKind(u), l = MIG_ITEMS[k === "peak" ? "flow" : k].slice(); if (k === "firm" && prof(u).stock === "yes") l.splice(5, 0, ["stock", "Stock list with quantities and cost", "รายการสต็อก พร้อมจำนวนและราคาทุน"]); return l; }
function migGot(u){ var m = mig(u); return migList(u).filter(function(i){ return m.items[i[0]]; }).length; }
function migDone(u){ return !migOn(u) || !!mig(u).okAt; }
/* where ThuraGirl's books begin. Software books that are up to date: next month. Books closed once a year by a firm: this year if it is still early, next year if nine months have gone. */
function migStart(u){
  var m = mig(u), d = new Date(m.at || Date.now()), y = d.getFullYear(), mo = d.getMonth(), k = migKind(u);
  if (!m.at){ m.at = Date.now(); }
  if ((k === "flow" || k === "peak") && !m.filed) return { d: iso(new Date(y, mo + 1, 1)), kind: "soft", y: y };
  if (mo >= 9 && !m.redo) return { d: iso(new Date(y + 1, 0, 1)), kind: "late", y: y, months: mo };
  return { d: iso(new Date(y, 0, 1)), kind: "early", y: y, months: mo };
}
function dTh(s){ var d = day(s); return d.getDate() + " " + mth(MONTH[d.getMonth()]) + " " + (d.getFullYear() + 543); }
function migDate(s){ return L(niceY(s), dTh(s)); }
function whoTh(u){ var m = mig(u); return m.name ? " " + m.name + " " : "นักบัญชีคนปัจจุบันของคุณ"; }
function migWho(u){ var m = mig(u); return m.name || L("your current accountant", "นักบัญชีคนปัจจุบันของคุณ"); }
function migStep(u){
  if (!migOn(u)) return null;
  var m = mig(u), k = migKind(u), L2 = migList(u), got = migGot(u), all = got === L2.length;
  var o = { k: "mig", on: !!m.okAt, ic: "i-doc", t: L("Bring your starting figures", "นำตัวเลขตั้งต้นเข้ามา"), done: L("Confirmed. Books complete from " + migDate(migStart(u).d), "ยืนยันแล้ว บัญชีครบถ้วนตั้งแต่ " + migDate(migStart(u).d)), fn: function(){ openMig(); } };
  if (all){ o.m = L("All in. ThuraGirl's auditor is checking them", "ได้รับครบแล้ว ผู้สอบบัญชีของธุระเกิร์ลกำลังตรวจ"); o.b = L("View", "ดู"); o.wait = true; }
  else if (m.sentAt){ o.m = L("Waiting for " + migWho(u) + " · " + got + " of " + L2.length + " received", "รอ" + whoTh(u).replace(/ $/, "") + " · ได้รับ " + got + " จาก " + L2.length); o.b = L("View", "ดู"); o.wait = true; }
  else if (k === "peak"){ o.m = L("Comes across from PEAK", "ดึงจาก PEAK ให้"); o.b = L("Start", "เริ่ม"); }
  else if (k === "flow"){ o.m = got ? L(got + " of " + L2.length + " report files added", "เพิ่มไฟล์รายงานแล้ว " + got + " จาก " + L2.length) : L("Four report files from FlowAccount", "ไฟล์รายงาน 4 ไฟล์จาก FlowAccount"); o.b = L("Add", "เพิ่ม"); }
  else { o.m = got ? L(got + " of " + L2.length + " added", "เพิ่มแล้ว " + got + " จาก " + L2.length) : L("Ask your current accountant. One tap", "ขอจากนักบัญชีคนปัจจุบัน แตะครั้งเดียว"); o.b = L("Ask", "ขอ"); }
  return o;
}
function migHead(u){
  var m = mig(u), all = migGot(u) === migList(u).length;
  return all ? L("Your starting figures are being checked", "กำลังตรวจตัวเลขตั้งต้นของคุณ") : m.sentAt ? L("Waiting for your current accountant", "กำลังรอนักบัญชีคนปัจจุบันของคุณ") : L("Last step: your starting figures", "ขั้นสุดท้าย: ตัวเลขตั้งต้น");
}
function migSub(u){
  var m = mig(u);
  return m.sentAt || migGot(u) === migList(u).length ? L("Everything day to day already works. Only the balance sheet waits.", "งานประจำวันใช้ได้ครบแล้ว เหลือแค่งบแสดงฐานะการเงินที่ยังรออยู่")
    : L("What the company owned and owed before ThuraGirl. It comes from your current accountant or accounting firm, once.", "สิ่งที่บริษัทมีและเป็นหนี้ก่อนใช้ธุระเกิร์ล ขอจากนักบัญชีหรือสำนักงานบัญชีคนปัจจุบันเพียงครั้งเดียว");
}
function migMsg(u, th){
  var s = migStart(u), co = (u.company && u.company.name) || "", list = migList(u).map(function(i, n){ return (n + 1) + ". " + (th ? i[2] : i[1]); }).join("\n");
  var asAt = iso(new Date(day(s.d).getTime() - 864e5)), wait = asAt > today();
  return th ? "เรียน " + (mig(u).name || "ท่านผู้ทำบัญชี") + "\n\n" + co + " จะเริ่มใช้ธุระเกิร์ลดูแลงานบัญชีตั้งแต่วันที่ " + dTh(s.d) + " จึงขอความอนุเคราะห์เอกสาร ณ วันที่ " + dTh(asAt) + " ดังนี้\n\n" + list + "\n\n" + (wait ? "ระหว่างที่ยังปิดบัญชีปีนี้ไม่เสร็จ รบกวนส่งชุดของปีที่ปิดล่าสุดมาก่อน เพื่อเริ่มงานได้ แล้วส่งตัวเลขปิดบัญชีปีนี้ตามมาเมื่อเรียบร้อย\n\n" : "") + "อัปโหลดได้ที่ลิงก์ปลอดภัยด้านล่าง หากรายการใดยังไม่พร้อม ส่งเท่าที่มีก่อนได้เลย\n\nขอบคุณมากค่ะ\n" + (u.name || "")
    : "Dear " + (mig(u).name || "accountant") + ",\n\n" + co + " starts keeping its books on ThuraGirl from " + niceY(s.d) + ". Could you share the following, as at " + niceY(asAt) + ":\n\n" + list + "\n\n" + (wait ? "While this year's closing is still in progress, please send the same items for the last closed year so we can begin, and the final figures once the year is closed.\n\n" : "") + "Please upload them through the secure link below. If something is not ready yet, send what you have.\n\nThank you,\n" + (u.name || "");
}
function migExplain(u){
  var s = migStart(u), m = mig(u), box = el("div", "mgx"), y = s.y;
  box.appendChild(el("span", "mgx-k", L("ThuraGirl's books start", "บัญชีของธุระเกิร์ลเริ่ม")));
  box.appendChild(el("b", "", migDate(s.d)));
  var t = s.kind === "soft" ? L("I carry on from the figures in your accounting software on that date. Nothing before it is redone.", "ธุระเกิร์ลทำต่อจากตัวเลขในโปรแกรมบัญชี ณ วันนั้น ไม่ทำรายการก่อนหน้านั้นซ้ำ")
    : s.kind === "late" ? L("Day-to-day work starts today. Your current accountant or accounting firm still closes " + y + ", and I hand them clean figures for the months I ran. From " + (y + 1) + " the year-end closing and audit are mine.", "งานประจำวันเริ่มได้ตั้งแต่วันนี้ นักบัญชีหรือสำนักงานบัญชีคนปัจจุบันยังปิดบัญชีปี " + (y + 543) + " ตามเดิม โดยธุระเกิร์ลส่งตัวเลขของเดือนที่ดูแลให้ ตั้งแต่ปี " + (y + 544) + " ธุระเกิร์ลปิดบัญชีสิ้นปีและตรวจสอบบัญชีให้เอง")
    : L("I rebuild " + y + " so far from your statements and documents, and check each month against the tax returns already filed. Nothing already filed is filed again.", "ธุระเกิร์ลทำบัญชีปี " + (y + 543) + " ย้อนหลังจากสเตทเมนต์และเอกสาร แล้วเทียบแต่ละเดือนกับแบบภาษีที่ยื่นไปแล้ว ไม่ยื่นซ้ำ");
  box.appendChild(el("p", "", t));
  if (s.kind !== "soft" && (s.months >= 9 || m.redo)){
    var r = qrow(L("Have ThuraGirl redo all of " + y + " instead", "ให้ธุระเกิร์ลทำบัญชีปี " + (y + 543) + " ใหม่ทั้งปีแทน"), L("Earlier months are free on the annual plan for up to six months, then ฿800 per 200 documents.", "เดือนย้อนหลังฟรีสำหรับแพ็กเกจรายปีไม่เกิน 6 เดือน จากนั้น ฿800 ต่อ 200 เอกสาร"), [L("No", "ไม่"), L("Yes", "ใช่")], m.redo ? L("Yes", "ใช่") : L("No", "ไม่"), function(v){ m.redo = v === L("Yes", "ใช่"); save(); openMig(); }, " q");
    box.appendChild(r);
  } else if (s.kind === "early" && s.months > 0){
    box.appendChild(el("small", "", L("Earlier months of this year are free on the annual plan for up to six months, otherwise ฿800 per 200 documents.", "เดือนย้อนหลังของปีนี้ฟรีสำหรับแพ็กเกจรายปีไม่เกิน 6 เดือน นอกนั้น ฿800 ต่อ 200 เอกสาร")));
  }
  return box;
}
function migReady(u){
  var w = el("div", "mgr"), bank = !!(u.banks || []).length, ok = !!mig(u).okAt;
  [[L("Cash and bank", "เงินสดและธนาคาร"), bank, bank ? L("Ready", "พร้อมใช้") : L("Connect your bank", "เชื่อมต่อธนาคารก่อน")],
   [L("Bills and invoices", "บิลและใบแจ้งหนี้"), true, L("Ready", "พร้อมใช้")],
   [L("Monthly taxes", "ภาษีรายเดือน"), bank, bank ? L("Ready from the first full month", "พร้อมตั้งแต่เดือนแรกที่ครบเดือน") : L("Needs your bank", "ต้องเชื่อมต่อธนาคารก่อน")],
   [L("Full books and balance sheet", "บัญชีครบถ้วนและงบแสดงฐานะการเงิน"), ok, ok ? L("Ready", "พร้อมใช้") : L("Waiting for starting figures", "รอตัวเลขตั้งต้น")]].forEach(function(r){
    var d = el("div", "mgr-r" + (r[1] ? " on" : "")); d.innerHTML = '<i>' + (r[1] ? CHECK : "") + "</i>"; d.appendChild(el("b", "", r[0])); d.appendChild(el("span", "", r[2])); w.appendChild(d);
  });
  return w;
}
function migItems(u, canAdd){
  var m = mig(u), w = el("div", "mgi");
  migList(u).forEach(function(i){
    var got = m.items[i[0]], r = el("div", "mgi-r" + (got ? " on" : ""));
    r.innerHTML = '<i>' + (got ? CHECK : "") + "</i>";
    var t = el("div", "tx"); t.appendChild(el("b", "", L(i[1], i[2]))); if (got) t.appendChild(el("span", "", got.n ? got.n : L("Received", "ได้รับแล้ว"))); r.appendChild(t);
    if (canAdd && !m.okAt){
      var f = el("input"); f.type = "file"; f.hidden = true; f.accept = ".pdf,.xlsx,.xls,.csv,image/*";
      f.addEventListener("change", function(){ var x = f.files && f.files[0]; if (!x) return; if (x.size > MAX){ toast(L("That file is " + size(x.size) + ". The limit is 10 MB.", "ไฟล์นี้ขนาด " + size(x.size) + " เกินขีดจำกัด 10 MB")); return; } m.items[i[0]] = { at: Date.now(), n: x.name }; save(); paintSync(u); openMig(); });
      r.appendChild(f); r.appendChild(btn("pill soft act", got ? L("Replace", "เปลี่ยน") : L("Add", "เพิ่ม"), function(){ f.click(); }));
    }
    w.appendChild(r);
  });
  return w;
}
function openMig(){
  var u = me(), m = mig(u), k = migKind(u), list = migList(u), got = migGot(u), all = got === list.length, s = migStart(u);
  var b = openGS(L("Your books", "บัญชีของคุณ"), m.okAt ? L("Your books are complete", "บัญชีของคุณครบถ้วนแล้ว") : L("Starting figures", "ตัวเลขตั้งต้น"),
    m.okAt ? L("Confirmed by ThuraGirl's auditor. Complete from " + migDate(s.d) + ".", "ผู้สอบบัญชีของธุระเกิร์ลยืนยันแล้ว ครบถ้วนตั้งแต่ " + migDate(s.d))
      : L("What the company owned and owed before ThuraGirl. It comes across once, as one summary.", "สิ่งที่บริษัทมีและเป็นหนี้ก่อนใช้ธุระเกิร์ล ย้ายเข้ามาครั้งเดียวเป็นยอดสรุป"));
  b.setAttribute("data-noi18n", "");
  var paintAll = function(){ paintSync(u); refresh(); };
  if (m.okAt){ b.appendChild(migReady(u)); b.appendChild(foot(btn("pill acc", L("Done", "เสร็จ"), closeGS))); return; }
  b.appendChild(migExplain(u));
  if (all){
    b.appendChild(el("h4", "mgh", L("ThuraGirl's auditor is checking them", "ผู้สอบบัญชีของธุระเกิร์ลกำลังตรวจ")));
    b.appendChild(el("p", "st-p", L("About three working days. You do nothing. The five checks:", "ใช้เวลาประมาณ 3 วันทำการ คุณไม่ต้องทำอะไร การตรวจ 5 ข้อ:")));
    var ck = el("div", "mgi");
    [[L("The bank balance in the old books equals your bank statement", "ยอดเงินฝากในบัญชีเดิมตรงกับสเตทเมนต์")], [L("Each list adds up to its total", "รายการย่อยรวมแล้วตรงกับยอดรวม")], [L("VAT and withholding match the last returns filed", "ภาษีมูลค่าเพิ่มและภาษีหัก ณ ที่จ่ายตรงกับแบบที่ยื่นล่าสุด")],
     [L("Totals match the statements filed with DBD", "ยอดรวมตรงกับงบที่ยื่นกรมพัฒน์ฯ")], [L("Nothing is left unexplained", "ไม่มียอดค้างที่อธิบายไม่ได้")]].forEach(function(c){ var r = el("div", "mgi-r"); r.innerHTML = "<i></i>"; var t = el("div", "tx"); t.appendChild(el("b", "", c[0])); r.appendChild(t); ck.appendChild(r); });
    b.appendChild(ck);
    b.appendChild(migReady(u));
    b.appendChild(foot(btn("pill acc", L("Done", "เสร็จ"), closeGS)));
    var tb = el("button", "alt", L("Test build: show me the auditor confirming", "รุ่นทดสอบ: ดูตอนผู้สอบบัญชียืนยันแล้ว")); tb.type = "button";
    tb.addEventListener("click", function(){ m.okAt = Date.now(); save(); paintAll(); openMig(); toast(L("Starting figures confirmed. Your balance sheet is on.", "ยืนยันตัวเลขตั้งต้นแล้ว\nเปิดงบแสดงฐานะการเงินให้แล้วค่ะ")); });
    b.appendChild(tb); return;
  }
  if (k === "peak" && !m.sentAt){
    b.appendChild(el("h4", "mgh", L("PEAK hands these over", "PEAK ส่งข้อมูลเหล่านี้ให้")));
    b.appendChild(migItems(u, false));
    b.appendChild(el("p", "st-p", L("Connect PEAK and I read them from there. No files, no accountant needed.", "เชื่อมต่อ PEAK แล้วธุระเกิร์ลอ่านจากที่นั่นให้ ไม่ต้องใช้ไฟล์ ไม่ต้องรบกวนนักบัญชี")));
    b.appendChild(foot(btn("pill soft", L("Not now", "ไว้ก่อน"), closeGS), btn("pill acc", u.setup.conn.peak ? L("Read from PEAK", "อ่านจาก PEAK") : L("Connect PEAK", "เชื่อมต่อ PEAK"), function(){
      u.setup.conn.peak = u.setup.conn.peak || Date.now(); delete u.setup.conn.tgbooks; list.forEach(function(i){ m.items[i[0]] = { at: Date.now(), n: "PEAK" }; }); save(); paintAll(); openMig();
      toast(L("Read from PEAK (test). ThuraGirl's auditor checks them next.", "อ่านจาก PEAK แล้ว (ทดสอบ)\nผู้สอบบัญชีของธุระเกิร์ลจะตรวจต่อค่ะ")); })));
    b.appendChild(migAlt(u)); return;
  }
  if (k === "flow"){
    b.appendChild(el("h4", "mgh", L("Four report files from FlowAccount", "ไฟล์รายงาน 4 ไฟล์จาก FlowAccount")));
    b.appendChild(el("p", "st-p", L("In FlowAccount, open Reports, download each of these as at " + migDate(iso(new Date(day(s.d).getTime() - 864e5))) + ", and add it here. You or whoever keeps your FlowAccount can do it. About five minutes, once.", "ใน FlowAccount เปิดเมนูรายงาน ดาวน์โหลดแต่ละรายการ ณ วันที่ " + migDate(iso(new Date(day(s.d).getTime() - 864e5))) + " แล้วเพิ่มที่นี่ ทำเองหรือให้คนที่ดูแล FlowAccount ทำก็ได้ ประมาณ 5 นาที ครั้งเดียว")));
    b.appendChild(migItems(u, true));
    b.appendChild(migReady(u));
    b.appendChild(foot(btn("pill acc", L("Done", "เสร็จ"), closeGS)));
    b.appendChild(migAlt(u)); return;
  }
  /* an accountant or accounting firm holds the books */
  if (!m.sentAt){
    b.appendChild(el("h4", "mgh", k === "filed" ? L("Three things, from you", "สามอย่างจากคุณ") : L("Ask your current accountant or accounting firm", "ขอจากนักบัญชีหรือสำนักงานบัญชีคนปัจจุบัน")));
    if (k === "filed"){
      b.appendChild(el("p", "st-p", L("Less detail than the full pack, so ThuraGirl's auditor rebuilds the rest from your documents. It takes a little longer.", "รายละเอียดน้อยกว่าชุดเต็ม ผู้สอบบัญชีของธุระเกิร์ลจึงต้องทำส่วนที่เหลือจากเอกสารของคุณ ใช้เวลานานขึ้นเล็กน้อย")));
      b.appendChild(migItems(u, true)); b.appendChild(migReady(u));
      b.appendChild(foot(btn("pill acc", L("Done", "เสร็จ"), closeGS)));
      var back = el("button", "alt", L("Ask my accountant instead", "ขอจากนักบัญชีแทน")); back.type = "button"; back.addEventListener("click", function(){ m.filed = false; save(); paintAll(); openMig(); }); b.appendChild(back); return;
    }
    b.appendChild(el("p", "st-p", L("I send them a short request with a secure upload link and this checklist. They know what each item is. I do the reminding.", "ธุระเกิร์ลส่งคำขอสั้น ๆ พร้อมลิงก์อัปโหลดที่ปลอดภัยและรายการด้านล่างให้ เขารู้ว่าแต่ละรายการคืออะไร และธุระเกิร์ลจะเป็นฝ่ายติดตามให้เอง")));
    var g = el("div", "fgrid"), ok = function(){ send.disabled = !(/\S+@\S+\.\S+/.test(m.contact) || m.contact.replace(/\D/g, "").length >= 9 || /^@?\w[\w.\-]{2,}$/.test(m.contact.trim())); };
    g.appendChild(fld(L("Accountant or firm name", "ชื่อนักบัญชีหรือสำนักงานบัญชี"), m.name, { ph: L("Optional", "ไม่บังคับ"), on: function(v){ m.name = v.trim(); save(); pre.textContent = migMsg(u, lang() === "th"); } }));
    g.appendChild(fld(L("Their email, phone or LINE ID", "อีเมล เบอร์โทร หรือ LINE ID ของเขา"), m.contact, { on: function(v){ m.contact = v.trim(); save(); ok(); } }));
    b.appendChild(g);
    b.appendChild(migItems(u, false));
    var det = el("details", "mgd"), sm = el("summary", "", L("Read the message", "อ่านข้อความที่จะส่ง")), pre = el("pre", "", migMsg(u, lang() === "th")); det.appendChild(sm); det.appendChild(pre); b.appendChild(det);
    var send = btn("pill acc", L("Send the request", "ส่งคำขอ"), function(){ m.sentAt = Date.now(); save(); paintAll(); openMig(); toast(L("Request ready for " + migWho(u) + " (test build: nothing is sent). I remind them on day 3 and day 7.", "เตรียมคำขอถึง" + whoTh(u) + "แล้ว (รุ่นทดสอบ: ยังไม่ส่งจริง)\nธุระเกิร์ลจะเตือนให้ในวันที่ 3 และวันที่ 7 ค่ะ")); });
    b.appendChild(foot(btn("pill soft", L("Not now", "ไว้ก่อน"), closeGS), send)); ok();
    b.appendChild(migAlt(u)); return;
  }
  b.appendChild(el("h4", "mgh", L(got + " of " + list.length + " received", "ได้รับ " + got + " จาก " + list.length)));
  var days = Math.floor((Date.now() - m.sentAt) / 864e5);
  b.appendChild(el("p", "st-p", L("Asked " + migWho(u) + (days ? " " + days + (days === 1 ? " day ago" : " days ago") : " today") + ". I remind them on day 3 and day 7, and tell you only if it stalls. You can also add anything you already hold.",
    "ขอ" + whoTh(u) + (days ? "เมื่อ " + days + " วันก่อน" : "วันนี้") + " ธุระเกิร์ลจะเตือนให้ในวันที่ 3 และวันที่ 7 และแจ้งคุณเฉพาะเมื่อเรื่องค้างนาน เอกสารที่มีอยู่แล้วเพิ่มเองได้เลยค่ะ")));
  b.appendChild(migItems(u, true));
  b.appendChild(migReady(u));
  b.appendChild(foot(btn("pill soft", L("Remind them now", "เตือนตอนนี้"), function(){ m.reminded = Date.now(); save(); toast(L("Reminder ready for " + migWho(u) + " (test build: nothing is sent).", "เตรียมข้อความเตือนถึง" + whoTh(u) + "แล้ว (รุ่นทดสอบ: ยังไม่ส่งจริง)")); }), btn("pill acc", L("Done", "เสร็จ"), closeGS)));
  b.appendChild(migAlt(u));
  var tb2 = el("button", "alt", L("Test build: show me everything received", "รุ่นทดสอบ: ดูตอนได้รับครบแล้ว")); tb2.type = "button";
  tb2.addEventListener("click", function(){ list.forEach(function(i){ if (!m.items[i[0]]) m.items[i[0]] = { at: Date.now(), n: "" }; }); save(); paintAll(); openMig(); });
  b.appendChild(tb2);
}
function migAlt(u){
  var m = mig(u), k = migKind(u), a = el("button", "alt"); a.type = "button";
  a.textContent = k === "firm" ? L("They can't help? Use my filed statements instead", "นักบัญชีช่วยไม่ได้? ใช้งบการเงินที่ยื่นแล้วแทน") : L("My accountant holds the books instead", "บัญชีอยู่กับนักบัญชีของฉันแทน");
  a.addEventListener("click", function(){ if (k === "firm"){ m.filed = true; m.sentAt = 0; } else { m.books = "firm"; } save(); paintSync(u); openMig(); });
  return a;
}

/* the balance sheet waits for confirmed starting figures, so nothing wrong is ever shown */
var bsCard0 = bsCard;
bsCard = function(u, B){
  if (migDone(u)) return bsCard0(u, B);
  var old = $("#m-bs"); if (old) old.remove();
  bsCard0(u, B);
  var c = $("#m-bs"); if (!c) return;
  var h = $(".cardh", c); c.textContent = ""; c.classList.add("bsWait"); c.setAttribute("data-noi18n", "");
  if (h){ var sub = $(".sub", h); if (sub) sub.textContent = L("Waiting for starting figures", "รอตัวเลขตั้งต้น"); c.appendChild(h); }
  c.appendChild(el("p", "st-p", L("A balance sheet needs what the company owned and owed before ThuraGirl. I show it once ThuraGirl's auditor has confirmed those figures, so you never see a wrong one. Until then, profit covers this period only.", "งบแสดงฐานะการเงินต้องใช้ยอดที่บริษัทมีและเป็นหนี้ก่อนใช้ธุระเกิร์ล จึงจะแสดงเมื่อผู้สอบบัญชีของธุระเกิร์ลยืนยันตัวเลขแล้ว เพื่อไม่ให้เห็นงบที่ผิด ระหว่างนี้กำไรแสดงเฉพาะงวดนี้")));
  var bt = btn("pill soft act", L("See what is missing", "ดูว่ายังขาดอะไร"), openMig); bt.style.justifySelf = "start"; c.appendChild(bt);
};

/* the profile decides whether the month-end stock count is asked for */
var serviceCo0 = serviceCo;
serviceCo = function(u){ var p = u.prof; if (p && p.stock && (p.touched || p.from === (u.company && u.company.type))) return p.stock === "no"; return serviceCo0(u); };

/* ── what ThuraGirl noticed: the profile keeps learning from real bank lines ── */
function notices(u){
  var p = prof(u), out = [], tx = u.tx || [], seen = p.seen;
  function has(re, sign){ return tx.some(function(x){ return (sign > 0 ? x.a > 0 : x.a < 0) && re.test(x.t || ""); }); }
  if (!tx.length){
    if (u.path === "new" && u.reg && u.reg.submitted && !seen.preinc) out.push({ k: "preinc", t: L("Did anyone pay for things before the company existed?", "มีใครออกเงินไปก่อนที่บริษัทจะจดทะเบียนไหม"), m: L("A deposit, equipment or fees. The company owes that person, and I record it from day one.", "เช่น เงินมัดจำ อุปกรณ์ หรือค่าธรรมเนียม บริษัทเป็นหนี้คนนั้น ธุระเกิร์ลบันทึกให้ตั้งแต่วันแรก"), y: L("Yes", "มี"), n: L("No", "ไม่มี"), yes: function(){ openPreinc(); } });
    return out;
  }
  [["market", /SHOPEE|LAZADA|TIKTOK/i, "Shopee, Lazada or TikTok Shop", L("online marketplaces", "มาร์เก็ตเพลส")], ["delivery", /GRAB|LINE ?MAN|WONGNAI|FOODPANDA|ROBINHOOD/i, "a delivery app", L("delivery apps", "แอปเดลิเวอรี")]].forEach(function(c){
    if (p.where.indexOf(c[0]) < 0 && !seen[c[0]] && has(c[1], 1)) out.push({ k: c[0], t: L("Money came in from " + c[2] + ".", c[0] === "market" ? "มีเงินเข้าจาก Shopee, Lazada หรือ TikTok Shop" : "มีเงินเข้าจากแอปเดลิเวอรี"), m: L("Add " + c[3] + " as a sales channel? Their fees and payouts then get their own lines.", "เพิ่ม" + c[3] + "เป็นช่องทางขายไหม ค่าธรรมเนียมและยอดโอนจะแยกบรรทัดให้"), y: L("Add it", "เพิ่ม"), n: L("Not ours", "ไม่ใช่ของร้าน"), yes: function(){ p.where.push(c[0]); p.touched = true; } });
  });
  if (!seen.rent && !p.rent && has(/RENT|ค่าเช่า/i, -1)) out.push({ k: "rent", t: L("You pay rent every month.", "มีการจ่ายค่าเช่าทุกเดือน"), m: L("Want a reminder each month to withhold tax on it and send the landlord the certificate?", "ให้เตือนทุกเดือนเรื่องหักภาษี ณ ที่จ่าย และส่งหนังสือรับรองให้ผู้ให้เช่าไหม"), y: L("Remind me", "เตือนด้วย"), n: L("No need", "ไม่ต้อง"), yes: function(){ p.rent = true; } });
  if (!seen.staff && p.staff === "none" && has(/SALARY|PAYROLL|เงินเดือน/i, -1)) out.push({ k: "staff", t: L("It looks like you pay salaries.", "ดูเหมือนมีการจ่ายเงินเดือน"), m: L("Turn on payroll, so pay slips, tax and social security are worked out for you?", "เปิดใช้เงินเดือนไหม สลิป ภาษี และประกันสังคมจะคำนวณให้"), y: L("Turn on", "เปิดใช้"), n: L("Not yet", "ยังก่อน"), yes: function(){ p.staff = "monthly"; p.touched = true; } });
  return out;
}
function openPreinc(){
  var u = me(), p = prof(u), d = p.preinc || { who: "", amt: "" }, b = openGS(L("Before the company", "ก่อนจดทะเบียนบริษัท"), L("Paid before the company existed", "จ่ายไปก่อนมีบริษัท"), L("The company owes this back. Add the receipts later from Upload.", "บริษัทต้องคืนเงินส่วนนี้ ใบเสร็จเพิ่มทีหลังได้จากปุ่มอัปโหลด")); b.setAttribute("data-noi18n", "");
  var g = el("div", "fgrid");
  g.appendChild(fld(L("Who paid", "ใครเป็นคนจ่าย"), d.who, { on: function(v){ d.who = v.trim(); } }));
  g.appendChild(fld(L("About how much (฿)", "ประมาณเท่าไร (บาท)"), d.amt, { mode: "decimal", on: function(v, inp){ inp.value = v.replace(/[^\d.,]/g, ""); d.amt = inp.value; } }));
  b.appendChild(g);
  b.appendChild(foot(btn("pill soft", L("Cancel", "ยกเลิก"), closeGS), btn("pill acc", L("Save", "บันทึก"), function(){ if (!d.who || !(num(d.amt) > 0)){ toast(L("Add who paid and about how much.", "ใส่ชื่อคนจ่ายและยอดโดยประมาณก่อนนะคะ")); return; } p.preinc = d; p.seen.preinc = 1; save(); closeGS(); paintNotices(u); toast(L("Saved. The company owes " + d.who + " " + baht(num(d.amt)) + ".", "บันทึกแล้ว บริษัทเป็นหนี้ " + d.who + " " + baht(num(d.amt)))); })));
}
function paintNotices(u){
  u = u || me(); $$(".ntB").forEach(function(n){ n.remove(); }); if (!u || gated(u)) return;
  var N = notices(u).slice(0, 2), home = $("#b-home"); if (!N.length || !home) return;
  var c = el("section", "ntB"); c.setAttribute("data-noi18n", "");
  c.appendChild(el("span", "gsB-k", L("ThuraGirl noticed", "ธุระเกิร์ลสังเกตเห็น")));
  N.forEach(function(n){
    var r = el("div", "ntB-r"), t = el("div", "tx"); t.appendChild(el("b", "", n.t)); t.appendChild(el("span", "", n.m)); r.appendChild(t);
    var a = el("div", "ntB-a");
    a.appendChild(btn("pill soft", n.n, function(){ prof(u).seen[n.k] = 1; save(); paintNotices(u); }));
    a.appendChild(btn("pill acc", n.y, function(){ n.yes(); if (n.k !== "preinc"){ prof(u).seen[n.k] = 1; save(); paintNotices(u); toast(L("Done. Your profile is updated.", "เรียบร้อย อัปเดตโปรไฟล์ธุรกิจแล้วค่ะ")); } }));
    r.appendChild(a); c.appendChild(r);
  });
  var after = $(".gsB", home) || $("#b-wel");
  home.insertBefore(c, after ? after.nextSibling : home.firstChild);
}
var paintSync0 = paintSync;
paintSync = function(u){ paintSync0(u); try { paintNotices(u); } catch (e) {} };

/* ── Settings: the business profile, and how the books are kept ── */
function profCard(u, root){
  var c = card(L("How your business works", "ธุรกิจของคุณทำงานอย่างไร")); c.setAttribute("data-noi18n", "");
  c.appendChild(el("p", "st-p", L("This decides which income and cost lines you see first, which reminders you get and which tax checks run. The accounts underneath are the same for every company, so changing it never redoes your books.", "ส่วนนี้กำหนดว่าจะเห็นรายการรายได้และค่าใช้จ่ายใดก่อน ได้รับการแจ้งเตือนอะไร และตรวจภาษีเรื่องใด ผังบัญชีเบื้องหลังเหมือนกันทุกบริษัท การเปลี่ยนตรงนี้จึงไม่กระทบบัญชีที่ทำไปแล้ว")));
  c.appendChild(pfForm(u, function(){ paintSync(u); paintLines(); }));
  var lw = el("div", "pfl"); c.appendChild(lw);
  function paintLines(){
    lw.textContent = ""; lw.appendChild(el("span", "gsB-k", L("Lines you see first", "รายการที่เห็นก่อน")));
    var ul = el("div", "pfl-l"), p = prof(u);
    (PF_LINES[u.company.type] || PF_LINES.Other).forEach(function(x){ ul.appendChild(el("span", "", L(x[0], x[1]))); });
    ul.appendChild(el("span", p.stock === "yes" ? "on" : "off", p.stock === "yes" ? L("Month-end stock count: on", "นับสต็อกสิ้นเดือน: เปิด") : L("Month-end stock count: off", "นับสต็อกสิ้นเดือน: ปิด")));
    if (p.rent) ul.appendChild(el("span", "on", L("Rent withholding reminder: on", "เตือนหัก ณ ที่จ่ายค่าเช่า: เปิด")));
    lw.appendChild(ul);
  }
  paintLines(); root.appendChild(c);
}
function booksCard(u, root){
  if (u.path !== "have") return;
  var c = card(L("How your books are kept", "วิธีดูแลบัญชีของคุณ")), cn = u.setup.conn || {}, cur = cn.tgbooks ? "tg" : cn.flow ? "flow" : cn.peak ? "peak" : ""; c.setAttribute("data-noi18n", "");
  var name = cur === "flow" ? "FlowAccount" : cur === "peak" ? "PEAK" : "";
  var sw = u.bkSwitch;
  c.appendChild(el("p", "st-p", cur === "tg" ? L("ThuraGirl keeps your books. Nothing to sync.", "ธุระเกิร์ลดูแลบัญชีให้ ไม่ต้องเชื่อมต่อโปรแกรมใด")
    : name ? L("In your own " + name + ". I write every entry there and compare the two each night.", "อยู่ใน " + name + " ของคุณ ธุระเกิร์ลบันทึกทุกรายการลงที่นั่นและเทียบยอดกันทุกคืน")
    : L("Not chosen yet. Use your own accounting software, or let ThuraGirl keep the books.", "ยังไม่ได้เลือก ใช้โปรแกรมบัญชีของคุณเอง หรือให้ธุระเกิร์ลดูแลบัญชีให้ก็ได้")));
  if (sw){
    var box = el("div", "mgx"); box.appendChild(el("span", "mgx-k", L("Switch in progress", "กำลังเปลี่ยน"))); box.appendChild(el("b", "", L("ThuraGirl keeps your books from " + migDate(sw.from), "ธุระเกิร์ลดูแลบัญชีตั้งแต่ " + migDate(sw.from))));
    box.appendChild(el("p", "", L("A full copy of your " + sw.name + " file is saved in your Files first. You can cancel " + sw.name + " any time after " + migDate(sw.end) + ". Not before.", "ธุระเกิร์ลจะเก็บสำเนาไฟล์ " + sw.name + " ทั้งหมดไว้ในเมนูไฟล์ก่อน ยกเลิก " + sw.name + " ได้ทุกเมื่อหลังวันที่ " + migDate(sw.end) + " อย่ายกเลิกก่อนนั้นนะคะ")));
    c.appendChild(box);
    var un = btn("pill soft act", L("Undo the switch", "ยกเลิกการเปลี่ยน"), function(){ delete u.bkSwitch; save(); renderSettings(); }); un.style.justifySelf = "start"; c.appendChild(un);
  } else if (name){
    var b1 = btn("pill soft act", L("Let ThuraGirl keep the books instead", "ให้ธุระเกิร์ลดูแลบัญชีแทน"), function(){ openSwitch(name); }); b1.style.justifySelf = "start"; c.appendChild(b1);
  } else {
    var b2 = btn("pill soft act", cur === "tg" ? L("Use my own software instead", "ใช้โปรแกรมบัญชีของฉันแทน") : L("Choose", "เลือก"), function(){ openConnect(false); }); b2.style.justifySelf = "start"; c.appendChild(b2);
  }
  root.appendChild(c);
}
function openSwitch(name){
  var u = me(), d = new Date(), end = iso(new Date(d.getFullYear(), d.getMonth() + 1, 0)), from = iso(new Date(d.getFullYear(), d.getMonth() + 1, 1));
  var b = openGS(L("Your books", "บัญชีของคุณ"), L("Move from " + name + " to ThuraGirl", "ย้ายจาก " + name + " มาให้ธุระเกิร์ลดูแล"), L("Your figures, tasks, taxes and Morning Brief stay exactly as they are.", "ตัวเลข งานที่ต้องทำ ภาษี และสรุปเช้า เหมือนเดิมทุกอย่าง")); b.setAttribute("data-noi18n", "");
  var w = el("div", "mgi");
  [[L("Switch date: " + migDate(from), "วันที่เปลี่ยน: " + migDate(from)), L("At a month end, after last night's figures matched " + name + ".", "เปลี่ยนตอนสิ้นเดือน หลังยอดของเมื่อคืนตรงกับ " + name)],
   [L("A full copy of your " + name + " file is saved first", "เก็บสำเนาไฟล์ " + name + " ทั้งหมดไว้ก่อน"), L("Ledger, reports and every document issued, kept in your Files. The law expects you to keep them for years.", "บัญชีแยกประเภท รายงาน และเอกสารที่ออกทุกฉบับ เก็บไว้ในเมนูไฟล์ กฎหมายกำหนดให้เก็บไว้หลายปี")],
   [L("Invoices and quotes are issued from ThuraGirl", "ออกใบแจ้งหนี้และใบเสนอราคาจากธุระเกิร์ล"), L("Numbering continues from your last number. Customers, products and your logo come across.", "เลขที่เอกสารต่อจากเลขล่าสุด รายชื่อลูกค้า สินค้า และโลโก้ย้ายมาด้วย")],
   [L("Cancel " + name + " any time after " + migDate(end), "ยกเลิก " + name + " ได้ทุกเมื่อหลังวันที่ " + migDate(end)), L("Not before. I tell you when it is safe.", "อย่ายกเลิกก่อนนั้น ธุระเกิร์ลจะแจ้งเมื่อปลอดภัยแล้วค่ะ")]].forEach(function(r, i){
    var x = el("div", "mgi-r num"); x.innerHTML = "<i>" + (i + 1) + "</i>"; var t = el("div", "tx"); t.appendChild(el("b", "", r[0])); t.appendChild(el("span", "", r[1])); x.appendChild(t); w.appendChild(x);
  });
  b.appendChild(w);
  b.appendChild(el("p", "tnote", L("Anything you use in " + name + " that ThuraGirl does not do yet is listed for you before the switch date, so nothing is found out afterwards.", "สิ่งที่ใช้ใน " + name + " แต่ธุระเกิร์ลยังทำไม่ได้ จะแจ้งให้ทราบก่อนวันเปลี่ยน จะได้ไม่มารู้ทีหลัง")));
  b.appendChild(foot(btn("pill soft", L("Not now", "ไว้ก่อน"), closeGS), btn("pill acc", L("Switch on " + migDate(from), "เปลี่ยนวันที่ " + migDate(from)), function(){
    u.bkSwitch = { name: name, from: from, end: end, at: Date.now() }; save(); closeGS(); if (tab === "settings") renderSettings();
    toast(L("Set. Keep " + name + " until " + migDate(end) + ".", "ตั้งค่าแล้ว ใช้ " + name + " ต่อไปจนถึง " + migDate(end) + " นะคะ")); })));
}
var companyCard0 = companyCard;
companyCard = function(u, root){ companyCard0(u, root); try { if (u.path === "have" || (u.company && u.company.type)) profCard(u, root); booksCard(u, root); } catch (e) {} };

/* the upload sheet says how far back to go, and why the earlier year helps */
var renderUpload0 = renderUpload;
renderUpload = function(){
  renderUpload0();
  var u = me(), body = $("#up-body"); if (!u || !body || !migOn(u) || $(".upH", body)) return;
  var s = migStart(u), t = today(), from = s.d <= t ? s.d : t.slice(0, 8) + "01", h = el("div", "upH"); h.setAttribute("data-noi18n", "");
  h.appendChild(el("b", "", L("Every company account, from " + migDate(from) + " to today", "ทุกบัญชีของบริษัท ตั้งแต่ " + migDate(from) + " ถึงวันนี้")));
  h.appendChild(el("span", "", L("Optional: add the 12 months before too, so ThuraGirl knows your business better: your regular suppliers, recurring bills and last year's comparison. Those earlier months are for learning only.", "ถ้าสะดวก เพิ่มย้อนหลังอีก 12 เดือนด้วย ธุระเกิร์ลจะรู้จักธุรกิจของคุณดีขึ้น ทั้งซัพพลายเออร์ประจำ บิลที่จ่ายทุกเดือน และตัวเลขเทียบกับปีก่อน เดือนย้อนหลังใช้เพื่อเรียนรู้เท่านั้น")));
  body.insertBefore(h, body.firstChild);
};
/* the "Sync your books" step speaks to what the owner said at sign-up */
function booksHint(u){
  var k = u.mig && u.mig.books;
  return k === "flow" ? L("Connect your FlowAccount, or let ThuraGirl keep them", "เชื่อมต่อ FlowAccount ของคุณ หรือให้ธุระเกิร์ลทำให้")
    : k === "peak" ? L("Connect your PEAK, or let ThuraGirl keep them", "เชื่อมต่อ PEAK ของคุณ หรือให้ธุระเกิร์ลทำให้")
    : k === "firm" || k === "other" ? L("Let ThuraGirl keep them, or connect your accounting app", "ให้ธุระเกิร์ลทำให้ หรือเชื่อมต่อโปรแกรมบัญชีของคุณ")
    : L("Your accounting app, or let ThuraGirl keep them", "โปรแกรมบัญชีของคุณ หรือให้ธุระเกิร์ลทำให้");
}
