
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
    "I register one for you with DBD. Free on the annual plan.": "ธุระเกิร์ลจดทะเบียนกับกรมพัฒน์ฯ ให้ ฟรีเมื่อสมัครแบบรายปี",
    "If you already use one": "ถ้าใช้อยู่แล้ว", "ThuraGirl does your accounts": "ธุระเกิร์ลทำบัญชีให้คุณ", "No accounting app?": "ไม่มีโปรแกรมบัญชี?",
    "Nothing to connect. I do it for you.": "ไม่ต้องเชื่อมต่ออะไร ธุระเกิร์ลทำให้เอง", "Let ThuraGirl do your accounts instead": "ให้ธุระเกิร์ลทำบัญชีให้แทน",
    "So I know what to look out for. Pick the closest one.": "ธุระเกิร์ลจะได้รู้ว่าต้องดูแลเรื่องไหนบ้าง เลือกแบบที่ใกล้เคียงที่สุดได้เลยค่ะ"
  };
  for (var k in add) if (!TH[k]) TH[k] = add[k];
})();

var PF_WHERE = [["shop", "Shop or premises", "หน้าร้าน"], ["market", "Online marketplaces", "มาร์เก็ตเพลส"], ["delivery", "Delivery apps", "แอปเดลิเวอรี"], ["social", "Own website or social", "เว็บไซต์หรือโซเชียลของร้าน"], ["b2b", "Direct to businesses", "ขายให้ธุรกิจโดยตรง"]];
var PF_PAID = [["cash", "Cash", "เงินสด"], ["qr", "Transfer or QR", "โอนหรือสแกน QR"], ["card", "Card machine", "เครื่องรูดบัตร"], ["invoice", "Invoice, paid later", "วางบิล จ่ายทีหลัง"]];
var PF_STAFF = [["none", "No", "ไม่มี"], ["monthly", "Yes, paid monthly", "มี จ่ายรายเดือน"], ["daily", "Yes, paid daily or hourly", "มี จ่ายรายวันหรือรายชั่วโมง"]];
var PF_YN = [["yes", "Yes", "มี"], ["no", "No", "ไม่มี"]];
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
  w.appendChild(pfQ(L("How do customers pay?", "ลูกค้าจ่ายเงินทางไหน"), PF_PAID, p.paid, true, ch));
  w.appendChild(pfQ(L("Do you keep stock?", "มีสต็อกสินค้าไหม"), PF_YN, p.stock, false, function(v){ p.stock = v; ch(); }));
  w.appendChild(pfQ(L("Do you have staff?", "มีพนักงานไหม"), PF_STAFF, p.staff, false, function(v){ p.staff = v; ch(); }));
  w.appendChild(pfQ(L("Do you buy or sell abroad?", "ซื้อหรือขายกับต่างประเทศไหม"), PF_YN, p.abroad, false, function(v){ p.abroad = v; ch(); }));
  return w;
}
function pfOk(u){ var p = prof(u); return !!(p.where.length && p.paid.length && p.stock && p.staff && p.abroad); }

/* the two sign-up steps added to renderAuth (app1). Returns the step's own "can continue" test */
function obStep(key, u, x){
  if (key === "vat") return vatStep(u, x);
  if (key === "how"){
    var t = u.company.type || "Other", guessed = t !== "Other";
    x.head(guessed ? L("Does this sound like you?", "แบบนี้ใช่ไหมคะ") : L("A few quick taps", "แตะสั้น ๆ ไม่กี่ข้อ"),
      guessed ? L("I filled it in for a typical " + t.toLowerCase().replace(" / ", " or ") + ". Tap anything that is different.", "ธุระเกิร์ลกรอกไว้ให้ตาม" + typeTh(t) + "ทั่วไป ตรงไหนไม่ใช่ แตะเปลี่ยนได้เลยค่ะ")
        : L("So I know how your business runs.", "ธุระเกิร์ลจะได้รู้ว่าธุรกิจของคุณเป็นแบบไหน"));
    x.form.appendChild(pfForm(u, x.check));
    var n = x.nextBtn(guessed ? L("Yes, that's me", "ใช่ ถูกต้อง") : L("Continue", "ต่อไป")); n.setAttribute("data-noi18n", ""); x.form.appendChild(n);
    var note = el("p", "tnote", L("You can change this later.", "เปลี่ยนทีหลังได้ค่ะ")); note.setAttribute("data-noi18n", ""); x.form.appendChild(note);
    $$("*", x.qt).forEach(function(e){ e.setAttribute("data-noi18n", ""); });
    return function(){ return pfOk(u); };
  }
  x.head(L("Last one. Who does your accounts now?", "ข้อสุดท้าย ตอนนี้ใครทำบัญชีให้บริษัท"), L("So I know where to get last year's numbers. Nothing to prepare.", "ธุระเกิร์ลจะได้รู้ว่าจะขอตัวเลขบัญชีปีที่แล้วจากที่ไหน ไม่ต้องเตรียมอะไรค่ะ"));
  [["firm", L("An accountant or accounting firm", "นักบัญชีหรือสำนักงานบัญชี"), L("Just give me their contact. I ask them for you.", "แค่ให้ช่องทางติดต่อ ธุระเกิร์ลขอจากเขาให้เอง")],
   ["flow", L("We use FlowAccount", "ใช้ FlowAccount"), L("I bring your numbers over from it.", "ธุระเกิร์ลย้ายตัวเลขมาจากที่นั่นให้")],
   ["peak", L("We use PEAK", "ใช้ PEAK"), L("I bring your numbers over from it.", "ธุระเกิร์ลย้ายตัวเลขมาจากที่นั่นให้")],
   ["other", L("Someone else, or not sure", "อย่างอื่น หรือไม่แน่ใจ"), L("That's fine. We sort it out later.", "ไม่เป็นไรค่ะ ค่อยจัดการทีหลังได้")]].forEach(function(o){
    var b = el("button", "su-choice"); b.type = "button"; b.setAttribute("data-noi18n", "");
    b.appendChild(el("b", "", o[1])); b.appendChild(el("span", "", o[2]));
    b.insertAdjacentHTML("beforeend", '<svg class="i su-chev"><use href="#i-chevr"/></svg>');
    b.addEventListener("click", function(){
      var c = u.setup.conn = u.setup.conn || {};
      mig(u).books = o[0];
      /* no accounting app of their own: ThuraGirl keeps the books by default (changeable in Settings), so the owner has one less choice to make */
      if ((o[0] === "firm" || o[0] === "other") && !c.flow && !c.peak){ c.tgbooks = c.tgbooks || Date.now(); mig(u).autoBooks = true; }
      else if (mig(u).autoBooks){ delete c.tgbooks; mig(u).autoBooks = false; }
      save(); x.next(); });
    x.form.appendChild(b);
  });
  $$("*", x.qt).forEach(function(e){ e.setAttribute("data-noi18n", ""); });
  return null;
}

/* VAT is asked once, here at sign-up, and never again on the setup card (Chet, 2 Dec 2026). Three answers, one tap each.
   "Not sure" never blocks. For a company that already exists ThuraGirl or the auditor finds out. For a new one ThuraGirl says the rule
   in two lines and offers two buttons.
   WORDING PENDING CPA REVIEW (thuragirl-backend issue #34): the ฿1.8 million line and the advice on who should register must be confirmed before this goes live.
   Backend: POST /companies takes vatRegistered true or false, or leaves it out for "not sure". Here: u.setup.vat "Yes" / "No" / "Check".
   u.setup.vatPlan ("register" / "wait") is kept for a company that is not registered yet, so the backend knows what the founder chose. */
var vatHelp = false;
function vatSet(u, v, plan){ u.setup.vat = v; if (plan) u.setup.vatPlan = plan; else delete u.setup.vatPlan; save(); }
function vatStep(u, x){
  var isNew = u.path === "new", cur = u.setup.vat, done = function(v, plan){ vatHelp = false; vatSet(u, v, plan); x.next(); };
  if (!isNew) vatHelp = false;
  if (vatHelp){
    x.head(L("You only have to register once sales pass ฿1.8 million a year.", "ต้องจด VAT ก็ต่อเมื่อยอด\u2060ขายเกิน 1.8 ล้านบาทต่อปีค่ะ"),
      L("Most new shops that sell to consumers wait. If your customers are companies that need tax invoices, register now.", "ร้านเปิดใหม่ที่ขายให้ลูกค้าทั่วไปส่วนใหญ่ยังไม่จด แต่ถ้าลูกค้าเป็นบริษัทที่ต้องใช้ใบกำกับภาษี แนะนำให้จดเลยค่ะ"));
    x.qt.classList.add("vat-say");
    var two = el("div", "vat-two"); two.setAttribute("data-noi18n", "");
    var w8 = el("button", "pill acc", L("Wait for now", "ยังไม่จดตอนนี้")); w8.type = "button"; w8.addEventListener("click", function(){ done("No", "wait"); });
    var rg = el("button", "pill soft", L("Register now", "จดเลย")); rg.type = "button"; rg.addEventListener("click", function(){ done("Yes", "register"); });
    two.appendChild(w8); two.appendChild(rg); x.form.appendChild(two);
    var cn = el("p", "tnote", L("Test build: this guidance is waiting for a CPA to confirm it.", "เวอร์ชันทดสอบ: คำแนะนำนี้รอผู้สอบบัญชีตรวจยืนยันอยู่ค่ะ")); cn.setAttribute("data-noi18n", ""); x.form.appendChild(cn);
    x.back(function(){ vatHelp = false; x.again(); return true; });
    $$("*", x.qt).forEach(function(e){ e.setAttribute("data-noi18n", ""); });
    return null;
  }
  if (isNew) x.head(L("Should the new company register for VAT?", "บริษัทใหม่จะจด\u2060ทะเบียน VAT เลยไหมคะ"), L("Registered companies add 7% VAT to their prices.", "บริษัทที่จด VAT ต้องบวก VAT 7% ในราคาขาย"));
  else x.head(L("Is the company registered for VAT?", "บริษัทจดทะเบียน VAT แล้วหรือยังคะ"), L("It is if your receipts show 7% VAT.", "ถ้าใบเสร็จของคุณมี VAT 7% แสดงว่าจดแล้วค่ะ"));
  (isNew ? [["Yes", L("Yes", "จดเลย"), L("Register from the start.", "จด VAT ตั้งแต่เริ่มต้น")],
            ["No", L("No", "ยังไม่จด"), L("Not for now.", "ไว้ก่อน ยังไม่จดตอนนี้")],
            ["Check", L("Not sure", "ไม่แน่ใจ"), L("I help you decide.", "ธุระเกิร์ลช่วยตัดสินใจให้ค่ะ")]]
         : [["Yes", L("Yes", "จดแล้ว"), L("You add 7% VAT to your sales.", "คิด VAT 7% กับลูกค้าอยู่")],
            ["No", L("No", "ยังไม่ได้จด"), L("No VAT on your sales.", "ไม่ได้คิด VAT กับลูกค้า")],
            ["Check", L("Not sure", "ไม่แน่ใจ"), L("That's fine. I find out for you.", "ไม่เป็นไรค่ะ ธุระเกิร์ลตรวจให้เอง")]]).forEach(function(o){
    var b = el("button", "su-choice"); b.type = "button"; b.setAttribute("data-noi18n", ""); b.setAttribute("data-vat", o[0]);
    if (cur && cur === o[0]) b.setAttribute("aria-pressed", "true");
    b.appendChild(el("b", "", o[1])); b.appendChild(el("span", "", o[2]));
    b.insertAdjacentHTML("beforeend", '<svg class="i su-chev"><use href="#i-chevr"/></svg>');
    b.addEventListener("click", function(){
      if (o[0] === "Check" && isNew){ vatHelp = true; x.again(); return; }
      done(o[0], isNew ? (o[0] === "Yes" ? "register" : "wait") : "");
    });
    x.form.appendChild(b);
  });
  $$("*", x.qt).forEach(function(e){ e.setAttribute("data-noi18n", ""); });
  return null;
}

/* ── starting figures ── */
var MIG_ITEMS = {
  firm: [["tb", "All account balances at year end, with the full list of entries (trial balance and general ledger)", "ยอดคงเหลือทุกบัญชี ณ วันปิดบัญชี พร้อมรายการทั้งหมด (งบทดลองและบัญชีแยกประเภท)"],
    ["fs", "Last year's financial statements and company tax return (audited statements, ภ.ง.ด.50)", "งบการเงินและแบบภาษีนิติบุคคลปีที่แล้ว (งบที่ตรวจสอบแล้ว, ภ.ง.ด.50)"],
    ["ar", "Customers who still owe you, invoice by invoice (accounts receivable)", "ลูกค้าที่ยังค้างจ่าย แยกตามใบแจ้งหนี้ (ลูกหนี้การค้า)"],
    ["ap", "Suppliers you still owe, bill by bill (accounts payable)", "ซัพพลายเออร์ที่ยังค้างจ่าย แยกตามบิล (เจ้าหนี้การค้า)"],
    ["fa", "Equipment the company owns, with cost and depreciation to date (fixed asset register)", "อุปกรณ์ที่บริษัทเป็นเจ้าของ พร้อมราคาทุนและค่าเสื่อม (ทะเบียนทรัพย์สิน)"],
    ["tax", "Latest VAT return, tax withheld from you, and past losses (ภ.พ.30, 50 ทวิ, losses carried forward)", "แบบ VAT ล่าสุด ภาษีที่ถูกหักไว้ และขาดทุนปีก่อน (ภ.พ.30, 50 ทวิ, ขาดทุนสะสมยกมา)"],
    ["pay", "Staff pay so far this year, and any loans between directors and the company (payroll totals, director loans)", "ยอดจ่ายพนักงานปีนี้ และเงินกู้ระหว่างกรรมการกับบริษัท (ยอดเงินเดือนสะสม, สัญญาเงินกู้กรรมการ)"]],
  flow: [["tb", "All account balances (Trial balance report)", "ยอดคงเหลือทุกบัญชี (รายงานงบทดลอง)"], ["gl", "Full list of entries (General ledger report)", "รายการทั้งหมด (รายงานบัญชีแยกประเภท)"], ["open", "Unpaid invoices and unpaid bills", "ใบแจ้งหนี้และบิลที่ยังไม่ได้ชำระ"], ["fa", "Equipment list (fixed assets)", "รายการอุปกรณ์ (ทะเบียนทรัพย์สิน)"]],
  filed: [["fs", "Financial statements you filed, or I use the copy held by the Department of Business Development (DBD)", "งบการเงินที่ยื่นแล้ว หรือใช้ฉบับจากกรมพัฒน์ฯ"], ["ar", "Your list of customers who still owe you", "รายการลูกค้าที่ยังค้างจ่าย"], ["ap", "Your list of suppliers you still owe", "รายการซัพพลายเออร์ที่ยังค้างจ่าย"]]
};
/* plain words first, the technical term after it as a small bracketed remark (Chet, 30 Nov 2026) */
function techSmall(root){
  $$("b", root).forEach(function(b){
    if (b.children.length) return; var m = /^(.*\S)\s*\(([^()]+)\)$/.exec(b.textContent || ""); if (!m) return;
    b.textContent = m[1] + " "; b.appendChild(el("small", "tkr", "(" + m[2] + ")"));
  });
  return root;
}
function mig(u){
  if (!u.mig) u.mig = { books: "", items: {}, name: "", contact: "", sentAt: 0, reminded: 0, filed: false, okAt: 0, redo: false };
  if (!u.mig.items) u.mig.items = {};
  return u.mig;
}
/* per company, so a second company added to the same sign-in starts clean and keeps its own answers */
["mig", "prof", "bkSwitch"].forEach(function(k){ if (COFIELDS.indexOf(k) < 0) COFIELDS.push(k); });
/* the ready-made demo company has nothing to bring over; a company added from the demo sign-in does */
function migOn(u){ return u.path === "have" && !(u.demo && u.sample); }
function migKind(u){ var m = mig(u), c = u.setup.conn || {}; return m.filed ? "filed" : (m.books === "peak" || (!m.books && c.peak)) ? "peak" : (m.books === "flow" || (!m.books && c.flow)) ? "flow" : "firm"; }
function migList(u){ var k = migKind(u), l = MIG_ITEMS[k === "peak" ? "flow" : k].slice(); if (k === "firm" && prof(u).stock === "yes") l.splice(5, 0, ["stock", "Stock on hand, with quantities and cost (inventory list)", "สินค้าคงเหลือ พร้อมจำนวนและราคาทุน (รายการสินค้าคงคลัง)"]); return l; }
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
  var soft = k === "flow" || k === "peak";
  var o = { k: "mig", on: !!m.okAt, ic: "i-doc", t: soft ? L("Bring over your numbers", "ย้ายตัวเลขบัญชีมา") : L("Get last year's numbers", "ขอตัวเลขบัญชีปีที่แล้ว"), done: L("Checked and confirmed", "ตรวจและยืนยันแล้ว"), fn: function(){ openMig(); } };
  if (all){ o.m = L("All in. Being checked, nothing for you to do", "ได้รับครบแล้ว กำลังตรวจ คุณไม่ต้องทำอะไรค่ะ"); o.b = L("View", "ดู"); o.wait = true; }
  else if (m.sentAt){ o.m = L("Asked " + migWho(u) + " · " + got + " of " + L2.length + " received", "ขอจาก" + whoTh(u) + "แล้ว · ได้รับ " + got + " จาก " + L2.length); o.b = L("View", "ดู"); o.wait = true; }
  else if (k === "peak"){ o.m = L("Straight from PEAK", "ดึงจาก PEAK ให้โดยตรง"); o.b = L("Start", "เริ่ม"); }
  else if (k === "flow"){ o.m = got ? L(got + " of " + L2.length + " reports added", "เพิ่มรายงานแล้ว " + got + " จาก " + L2.length) : L("4 reports from FlowAccount, about 5 minutes", "รายงาน 4 ไฟล์จาก FlowAccount ใช้เวลาราว 5 นาที"); o.b = L("Add", "เพิ่ม"); }
  else if (k === "filed"){ o.m = L(got + " of " + L2.length + " added", "เพิ่มแล้ว " + got + " จาก " + L2.length); o.b = L("Add", "เพิ่ม"); }
  else { o.m = L("Give me your accountant's contact and I ask them", "ให้ช่องทางติดต่อนักบัญชี แล้วธุระเกิร์ลขอให้เอง"); o.b = L("Add contact", "ใส่ข้อมูล"); }
  return o;
}
function migHead(u){
  var m = mig(u), all = migGot(u) === migList(u).length, k = migKind(u);
  return all ? L("Checking your numbers", "กำลังตรวจตัวเลขบัญชีของคุณ") : m.sentAt ? L("Waiting for your accountant", "กำลังรอนักบัญชีของคุณ")
    : k === "flow" || k === "peak" ? L("Last step: bring over your numbers", "ขั้นสุดท้าย: ย้ายตัวเลขบัญชีมา") : L("Last step: last year's numbers", "ขั้นสุดท้าย: ตัวเลขบัญชีปีที่แล้ว");
}
function migSub(u){
  var m = mig(u);
  return m.sentAt || migGot(u) === migList(u).length ? L("Everything else already works. Nothing for you to do.", "อย่างอื่นใช้ได้หมดแล้ว คุณไม่ต้องทำอะไรค่ะ")
    : L("So what the company owns and owes is right from day one.", "เพื่อให้ยอดทรัพย์สินและหนี้สินของบริษัทถูกต้องตั้งแต่วันแรก");
}
function migMsg(u, th){
  var s = migStart(u), co = (u.company && u.company.name) || "", list = migList(u).map(function(i, n){ return (n + 1) + ". " + (th ? i[2] : i[1]); }).join("\n");
  var asAt = iso(new Date(day(s.d).getTime() - 864e5)), wait = asAt > today();
  return th ? "เรียน " + (mig(u).name || "ท่านผู้ทำบัญชี") + "\n\n" + co + " จะเริ่มใช้ธุระเกิร์ลดูแลงานบัญชีตั้งแต่วันที่ " + dTh(s.d) + " จึงขอความอนุเคราะห์เอกสาร ณ วันที่ " + dTh(asAt) + " ดังนี้\n\n" + list + "\n\n" + (wait ? "ระหว่างที่ยังปิดบัญชีปีนี้ไม่เสร็จ รบกวนส่งชุดของปีที่ปิดล่าสุดมาก่อน เพื่อเริ่มงานได้ แล้วส่งตัวเลขปิดบัญชีปีนี้ตามมาเมื่อเรียบร้อย\n\n" : "") + "อัปโหลดได้ที่ลิงก์ปลอดภัยด้านล่าง หากรายการใดยังไม่พร้อม ส่งเท่าที่มีก่อนได้เลย\n\nขอบคุณมากค่ะ\n" + (u.name || "")
    : "Dear " + (mig(u).name || "accountant") + ",\n\n" + co + " starts keeping its books on ThuraGirl from " + niceY(s.d) + ". Could you share the following, as at " + niceY(asAt) + ":\n\n" + list + "\n\n" + (wait ? "While this year's closing is still in progress, please send the same items for the last closed year so we can begin, and the final figures once the year is closed.\n\n" : "") + "Please upload them through the secure link below. If something is not ready yet, send what you have.\n\nThank you,\n" + (u.name || "");
}
function migExplain(u){
  var s = migStart(u), box = el("div", "mgx"), y = s.y;
  box.appendChild(el("span", "mgx-k", L("ThuraGirl takes over from", "ธุระเกิร์ลเริ่มดูแลตั้งแต่")));
  box.appendChild(el("b", "", migDate(s.d)));
  var t = s.kind === "soft" ? L("Everything before that stays as it is.", "รายการก่อนหน้านั้นคงไว้ตามเดิม")
    : s.kind === "late" ? L("Your accountant finishes " + y + " as usual. From " + (y + 1) + ", ThuraGirl does it all, year-end included.", "นักบัญชีของคุณปิดบัญชีปี " + (y + 543) + " ตามเดิม ตั้งแต่ปี " + (y + 544) + " ธุระเกิร์ลดูแลทั้งหมด รวมถึงปิดบัญชีสิ้นปี")
    : s.months > 0 ? L("ThuraGirl also catches up the months of " + y + " so far. Nothing already filed is filed again.", "ธุระเกิร์ลทำเดือนที่ผ่านมาของปี " + (y + 543) + " ให้ด้วย แบบภาษีที่ยื่นไปแล้วไม่ต้องยื่นซ้ำ")
    : L("Nothing before that needs redoing.", "ไม่ต้องทำรายการก่อนหน้านั้นใหม่");
  box.appendChild(el("p", "", t));
  return box;
}
/* the choices most owners never need, kept out of the way */
function migMore(u, opts){
  var m = mig(u), s = migStart(u), y = s.y, k = migKind(u), det = el("details", "mgd mgMore"); det.appendChild(el("summary", "", L("More options", "ตัวเลือกเพิ่มเติม")));
  var w = el("div", "mgMore-b"); det.appendChild(w);
  if (opts.msg){
    var md = el("details", "mgd"); md.appendChild(el("summary", "", L("See the message I send", "ดูข้อความที่จะส่ง"))); var pre = el("pre", "", migMsg(u, lang() === "th")); md.appendChild(pre); w.appendChild(md);
    opts.pre && opts.pre(pre);
  }
  if (s.kind !== "soft" && (s.months >= 9 || m.redo)){
    w.appendChild(qrow(L("Have ThuraGirl redo all of " + y + " instead", "ให้ธุระเกิร์ลทำบัญชีปี " + (y + 543) + " ใหม่ทั้งปีแทน"), L("Free on the annual plan for up to six earlier months, then ฿800 per 200 documents.", "ฟรีสำหรับแพ็กเกจรายปี ย้อนหลังได้ไม่เกิน 6 เดือน จากนั้น ฿800 ต่อ 200 เอกสาร"), [L("No", "ไม่"), L("Yes", "ใช่")], m.redo ? L("Yes", "ใช่") : L("No", "ไม่"), function(v){ m.redo = v === L("Yes", "ใช่"); save(); openMig(true); }, " q"));
  } else if (s.kind === "early" && s.months > 0){
    w.appendChild(el("p", "tnote", L("Catching up earlier months is free on the annual plan for up to six months, otherwise ฿800 per 200 documents.", "การทำเดือนย้อนหลังฟรีสำหรับแพ็กเกจรายปีไม่เกิน 6 เดือน นอกนั้น ฿800 ต่อ 200 เอกสาร")));
  }
  if (opts.alt !== false) w.appendChild(migAlt(u));
  if (opts.open) det.open = true;
  return det;
}
/* a small progress bar: how many of the items have come in */
function migBar(u){
  var got = migGot(u), n = migList(u).length, w = el("div", "mgBar"); w.appendChild(el("b", "", L(got + " of " + n + " received", "ได้รับ " + got + " จาก " + n)));
  var bar = el("div", "gsB-bar"), f = el("i"); f.style.width = Math.round(got / n * 100) + "%"; bar.appendChild(f); w.appendChild(bar); return w;
}
function migReady(u){
  var w = el("div", "mgr"), bank = !!(u.banks || []).length, ok = !!mig(u).okAt;
  w.appendChild(el("span", "mgx-k mgr-k", L("What works now", "ใช้อะไรได้แล้วบ้าง")));
  [[L("Cash and bank", "เงินสดและธนาคาร"), bank, bank ? L("Ready", "พร้อมใช้") : L("Connect your bank", "เชื่อมต่อธนาคารก่อน")],
   [L("Bills and invoices", "บิลและใบแจ้งหนี้"), true, L("Ready", "พร้อมใช้")],
   [L("Monthly taxes (VAT, withholding tax)", "ภาษีรายเดือน (VAT, ภาษีหัก ณ ที่จ่าย)"), bank, bank ? L("Ready from the first full month", "พร้อมตั้งแต่เดือนแรกที่ครบเดือน") : L("Needs your bank", "ต้องเชื่อมต่อธนาคารก่อน")],
   [L("What you own and owe (balance sheet)", "ทรัพย์สินและหนี้สิน (งบแสดงฐานะการเงิน)"), ok, ok ? L("Ready", "พร้อมใช้") : L("After the check", "หลังตรวจเสร็จ")]].forEach(function(r){
    var d = el("div", "mgr-r" + (r[1] ? " on" : "")); d.innerHTML = '<i>' + (r[1] ? CHECK : "") + "</i>"; d.appendChild(el("b", "", r[0])); d.appendChild(el("span", "", r[2])); w.appendChild(d);
  });
  return techSmall(w);
}
function migItems(u, canAdd){
  var m = mig(u), w = el("div", "mgi");
  migList(u).forEach(function(i){
    var got = m.items[i[0]], r = el("div", "mgi-r" + (got ? " on" : ""));
    r.innerHTML = '<i>' + (got ? CHECK : "") + "</i>";
    var t = el("div", "tx"); t.appendChild(el("b", "", L(i[1], i[2]))); if (got) t.appendChild(el("span", "", got.n ? got.n : L("Received", "ได้รับแล้ว"))); r.appendChild(t);
    if (canAdd && !m.okAt){
      var f = el("input"); f.type = "file"; f.hidden = true; f.accept = ".pdf,.xlsx,.xls,.csv,image/*";
      f.addEventListener("change", function(){ var x = f.files && f.files[0]; if (!x) return; if (x.size > MAX){ toast(L("That file is " + size(x.size) + ". The limit is 10 MB.", "ไฟล์นี้ขนาด " + size(x.size) + " เกินขีดจำกัด 10 MB")); return; } m.items[i[0]] = { at: Date.now(), n: x.name }; save(); paintSync(u); migKeepOpen = true; openMig(); });
      r.appendChild(f); r.appendChild(btn("pill soft act", got ? L("Replace", "เปลี่ยน") : L("Add", "เพิ่ม"), function(){ f.click(); }));
    }
    w.appendChild(r);
  });
  return techSmall(w);
}
var migKeepOpen = false;
function openMig(moreOpen){
  var keep = migKeepOpen; migKeepOpen = false;
  var u = me(), m = mig(u), k = migKind(u), list = migList(u), got = migGot(u), all = got === list.length, s = migStart(u), soft = k === "flow" || k === "peak";
  var paintAll = function(){ paintSync(u); refresh(); };
  var b;
  if (m.okAt){
    b = openGS(L("Done", "เรียบร้อย"), L("Your numbers are confirmed", "ยืนยันตัวเลขบัญชีแล้ว"), L("Checked by ThuraGirl's auditor. Everything is on, from " + migDate(s.d) + ".", "ผู้สอบบัญชีของธุระเกิร์ลตรวจแล้ว ทุกอย่างเปิดใช้ได้ ตั้งแต่ " + migDate(s.d)));
    b.setAttribute("data-noi18n", ""); b.appendChild(migReady(u)); b.appendChild(foot(btn("pill acc", L("Done", "เสร็จ"), closeGS))); return;
  }
  if (all){
    b = openGS(L("Nothing for you to do", "คุณไม่ต้องทำอะไร"), L("Checking your numbers", "กำลังตรวจตัวเลขบัญชี"), L("Everything is in. ThuraGirl's auditor checks it, usually within 3 working days.", "ได้รับครบแล้ว ผู้สอบบัญชีของธุระเกิร์ลกำลังตรวจ ปกติไม่เกิน 3 วันทำการค่ะ"));
    b.setAttribute("data-noi18n", "");
    b.appendChild(migReady(u));
    var cd = el("details", "mgd"); cd.appendChild(el("summary", "", L("What gets checked", "ตรวจอะไรบ้าง")));
    var ck = el("div", "mgi");
    [L("The bank balance matches your bank statement", "ยอดเงินในบัญชีตรงกับสเตทเมนต์"), L("Each list adds up to its total", "รายการย่อยรวมแล้วตรงกับยอดรวม"), L("VAT and tax withheld match the last returns filed (ภ.พ.30, ภ.ง.ด.3, ภ.ง.ด.53)", "VAT และภาษีหัก ณ ที่จ่ายตรงกับแบบที่ยื่นล่าสุด (ภ.พ.30, ภ.ง.ด.3, ภ.ง.ด.53)"),
     L("Totals match what was filed with the Department of Business Development (DBD)", "ยอดรวมตรงกับงบที่ยื่นกรมพัฒน์ฯ"), L("Nothing is left unexplained", "ไม่มียอดที่อธิบายไม่ได้")].forEach(function(c){ var r = el("div", "mgi-r"); r.innerHTML = "<i></i>"; var t = el("div", "tx"); t.appendChild(el("b", "", c)); r.appendChild(t); ck.appendChild(r); });
    cd.appendChild(techSmall(ck)); b.appendChild(cd);
    b.appendChild(foot(btn("pill acc", L("Done", "เสร็จ"), closeGS)));
    var tb = el("button", "alt", L("Test build: show me the auditor confirming", "เวอร์ชันทดสอบ: ดูตอนผู้สอบบัญชียืนยันแล้ว")); tb.type = "button";
    tb.addEventListener("click", function(){ m.okAt = Date.now(); save(); paintAll(); openMig(); toast(L("Your numbers are confirmed. Everything is on.", "ยืนยันตัวเลขบัญชีแล้ว\nเปิดใช้ได้ครบทุกอย่างค่ะ")); });
    b.appendChild(tb); return;
  }
  if (k === "peak"){
    b = openGS(L("One-time step", "ทำครั้งเดียว"), L("Bring over your PEAK numbers", "ย้ายตัวเลขบัญชีจาก PEAK"), L("Connect PEAK and ThuraGirl reads them for you. No files, no accountant needed.", "เชื่อมต่อ PEAK แล้วธุระเกิร์ลอ่านตัวเลขให้เอง ไม่ต้องใช้ไฟล์ ไม่ต้องรบกวนนักบัญชีค่ะ"));
    b.setAttribute("data-noi18n", "");
    b.appendChild(foot(btn("pill soft", L("Not now", "ไว้ก่อน"), closeGS), btn("pill acc", u.setup.conn.peak ? L("Read from PEAK", "อ่านจาก PEAK") : L("Connect PEAK", "เชื่อมต่อ PEAK"), function(){
      u.setup.conn.peak = u.setup.conn.peak || Date.now(); delete u.setup.conn.tgbooks; list.forEach(function(i){ m.items[i[0]] = { at: Date.now(), n: "PEAK" }; }); save(); paintAll(); openMig();
      toast(L("Read from PEAK (test). ThuraGirl's auditor checks them next.", "อ่านจาก PEAK แล้ว (ทดสอบ)\nผู้สอบบัญชีของธุระเกิร์ลจะตรวจต่อค่ะ")); })));
    b.appendChild(migExplain(u));
    var pd = el("details", "mgd"); pd.appendChild(el("summary", "", L("What comes across", "ข้อมูลที่ย้ายมา"))); pd.appendChild(migItems(u, false)); b.appendChild(pd);
    b.appendChild(migMore(u, { open: moreOpen })); return;
  }
  if (k === "flow"){
    var asAt = migDate(iso(new Date(day(s.d).getTime() - 864e5)));
    b = openGS(L("One-time step", "ทำครั้งเดียว"), L("Bring over your FlowAccount numbers", "ย้ายตัวเลขบัญชีจาก FlowAccount"), L("4 reports, about 5 minutes. You, or whoever looks after your FlowAccount, can do it.", "รายงาน 4 ไฟล์ ใช้เวลาราว 5 นาที ทำเองหรือให้คนที่ดูแล FlowAccount ทำก็ได้ค่ะ"));
    b.setAttribute("data-noi18n", "");
    b.appendChild(el("p", "st-p", L("In FlowAccount, open Reports. Download each one below as at " + asAt + ", then add it here.", "ใน FlowAccount เปิดเมนูรายงาน ดาวน์โหลดแต่ละรายการด้านล่าง ณ วันที่ " + asAt + " แล้วเพิ่มที่นี่")));
    b.appendChild(migBar(u));
    b.appendChild(migItems(u, true));
    b.appendChild(foot(btn("pill acc", L("Done", "เสร็จ"), closeGS)));
    b.appendChild(migExplain(u));
    b.appendChild(migMore(u, { open: moreOpen })); return;
  }
  if (k === "filed"){
    b = openGS(L("One-time step", "ทำครั้งเดียว"), L("Use the statements you filed", "ใช้งบการเงินที่ยื่นแล้ว"), L("ThuraGirl's auditor fills in the rest from your documents. It takes a little longer.", "ผู้สอบบัญชีของธุระเกิร์ลจะทำส่วนที่เหลือจากเอกสารของคุณ ใช้เวลานานขึ้นเล็กน้อยค่ะ"));
    b.setAttribute("data-noi18n", "");
    b.appendChild(migBar(u)); b.appendChild(migItems(u, true));
    b.appendChild(foot(btn("pill acc", L("Done", "เสร็จ"), closeGS)));
    var back = el("button", "alt", L("Ask my accountant instead", "ขอจากนักบัญชีแทน")); back.type = "button"; back.addEventListener("click", function(){ m.filed = false; save(); paintAll(); openMig(); }); b.appendChild(back); return;
  }
  /* an accountant or accounting firm has them */
  if (!m.sentAt){
    b = openGS(L("One-time step", "ทำครั้งเดียว"), L("Let me ask your accountant", "ให้ธุระเกิร์ลขอจากนักบัญชีของคุณ"), L("ThuraGirl needs last year's numbers to show what the company owns and owes. Your accountant already has them. Just tell me who they are.", "ธุระเกิร์ลต้องใช้ตัวเลขบัญชีปีที่แล้ว เพื่อแสดงว่าบริษัทมีทรัพย์สินและหนี้สินเท่าไร นักบัญชีของคุณมีอยู่แล้ว แค่บอกว่าเป็นใครก็พอค่ะ"));
    b.setAttribute("data-noi18n", "");
    var pre = null, g = el("div", "fgrid"), ok = function(){ send.disabled = !(/\S+@\S+\.\S+/.test(m.contact) || m.contact.replace(/\D/g, "").length >= 9 || /^@?\w[\w.\-]{2,}$/.test(m.contact.trim())); };
    g.appendChild(fld(L("Accountant or firm name (optional)", "ชื่อนักบัญชีหรือสำนักงานบัญชี (ไม่บังคับ)"), m.name, { on: function(v){ m.name = v.trim(); save(); if (pre) pre.textContent = migMsg(u, lang() === "th"); } }));
    g.appendChild(fld(L("Their email, phone or LINE ID", "อีเมล เบอร์โทร หรือ LINE ID ของเขา"), m.contact, { on: function(v){ m.contact = v.trim(); save(); ok(); } }));
    b.appendChild(g);
    var send = btn("pill acc", L("Ask them for me", "ขอให้เลย"), function(){ m.sentAt = Date.now(); save(); paintAll(); openMig(); toast(L("Request ready for " + migWho(u) + " (test build: nothing is sent). I remind them on day 3 and day 7.", "เตรียมคำขอถึง" + whoTh(u) + "แล้ว (เวอร์ชันทดสอบ: ยังไม่ส่งจริง)\nธุระเกิร์ลจะเตือนให้ในวันที่ 3 และวันที่ 7 ค่ะ")); });
    b.appendChild(foot(btn("pill soft", L("Not now", "ไว้ก่อน"), closeGS), send)); ok();
    b.appendChild(el("p", "tnote", L("I send a short message with a secure upload link, and do the reminding. Nothing for you to prepare.", "ธุระเกิร์ลส่งข้อความสั้น ๆ พร้อมลิงก์อัปโหลดที่ปลอดภัย และติดตามให้เอง คุณไม่ต้องเตรียมอะไรค่ะ")));
    b.appendChild(migExplain(u));
    b.appendChild(migMore(u, { msg: true, pre: function(p){ pre = p; }, open: moreOpen })); return;
  }
  var days = Math.floor((Date.now() - m.sentAt) / 864e5);
  b = openGS(L("Nothing for you to do", "คุณไม่ต้องทำอะไร"), L("Waiting for " + migWho(u), "รอ" + whoTh(u).replace(/ $/, "")),
    L("Asked " + (days ? days + (days === 1 ? " day ago" : " days ago") : "today") + ". I remind them on day 3 and day 7, and tell you only if it gets stuck.", "ขอไป" + (days ? "เมื่อ " + days + " วันก่อน" : "วันนี้") + " ธุระเกิร์ลจะเตือนให้ในวันที่ 3 และวันที่ 7 และแจ้งคุณเฉพาะเมื่อเรื่องค้างนานค่ะ"));
  b.setAttribute("data-noi18n", "");
  b.appendChild(migBar(u));
  b.appendChild(migReady(u));
  var id = el("details", "mgd"); id.appendChild(el("summary", "", L("What they're sending", "รายการที่เขาจะส่งมา")));
  id.appendChild(el("p", "tnote", L("Already have some of these? Add them yourself.", "มีบางรายการอยู่แล้ว? เพิ่มเองได้เลยค่ะ"))); id.appendChild(migItems(u, true)); id.open = keep; b.appendChild(id);
  b.appendChild(foot(btn("pill soft", L("Remind them now", "เตือนตอนนี้"), function(){ m.reminded = Date.now(); save(); toast(L("Reminder ready for " + migWho(u) + " (test build: nothing is sent).", "เตรียมข้อความเตือนถึง" + whoTh(u) + "แล้ว (เวอร์ชันทดสอบ: ยังไม่ส่งจริง)")); }), btn("pill acc", L("Done", "เสร็จ"), closeGS)));
  b.appendChild(migMore(u, { open: moreOpen }));
  var tb2 = el("button", "alt", L("Test build: show me everything received", "เวอร์ชันทดสอบ: ดูตอนได้รับครบแล้ว")); tb2.type = "button";
  tb2.addEventListener("click", function(){ list.forEach(function(i){ if (!m.items[i[0]]) m.items[i[0]] = { at: Date.now(), n: "" }; }); save(); paintAll(); openMig(); });
  b.appendChild(tb2);
}
function migAlt(u){
  var m = mig(u), k = migKind(u), a = el("button", "alt"); a.type = "button";
  a.textContent = k === "firm" ? L("Accountant can't help? Use the statements I filed", "นักบัญชีช่วยไม่ได้? ใช้งบการเงินที่ยื่นแล้วแทน") : L("My accountant has them instead", "ตัวเลขอยู่กับนักบัญชีของฉันแทน");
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
  if (h){ var sub = $(".sub", h); if (sub) sub.textContent = L("Waiting for last year's numbers", "รอตัวเลขบัญชีปีที่แล้ว"); c.appendChild(h); }
  c.appendChild(el("p", "st-p", L("This shows what the company owns and owes, so it needs last year's numbers. It appears once they are checked, so you never see a wrong one. Everything else works now.", "ส่วนนี้แสดงทรัพย์สินและหนี้สินของบริษัท จึงต้องใช้ตัวเลขบัญชีปีที่แล้ว จะแสดงเมื่อตรวจเสร็จ เพื่อไม่ให้เห็นตัวเลขที่ผิด ส่วนอื่นใช้ได้หมดแล้วค่ะ")));
  var bt = btn("pill soft act", L("See progress", "ดูความคืบหน้า"), function(){ openMig(); }); bt.style.justifySelf = "start"; c.appendChild(bt);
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
  if (!seen.rent && !p.rent && has(/RENT|ค่าเช่า/i, -1)) out.push({ k: "rent", t: L("You pay rent every month.", "มีการจ่ายค่าเช่าทุกเดือน"), m: L("Want a reminder each month to deduct tax from it and send the landlord the certificate? (withholding tax, 50 ทวิ)", "ให้เตือนทุกเดือนเรื่องหักภาษีจากค่าเช่า และส่งหนังสือรับรองให้ผู้ให้เช่าไหม (ภาษีหัก ณ ที่จ่าย, 50 ทวิ)"), y: L("Remind me", "เตือนด้วย"), n: L("No need", "ไม่ต้อง"), yes: function(){ p.rent = true; } });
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
  /* one thing at a time: while a get-started step is waiting on the owner, nothing else asks for a decision */
  var nx = syncSteps(u).filter(function(x){ return !x.on && x.k !== "sales"; })[0]; if (nx && !nx.wait) return;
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
  var c = card(L("About your business", "เกี่ยวกับธุรกิจของคุณ")); c.setAttribute("data-noi18n", "");
  c.appendChild(el("p", "st-p", L("Change anything that is different. Your past records stay as they are.", "ตรงไหนไม่ใช่ แตะเปลี่ยนได้เลย รายการที่บันทึกไปแล้วไม่เปลี่ยนตามค่ะ")));
  c.appendChild(pfForm(u, function(){ paintSync(u); paintLines(); }));
  var lw = el("div", "pfl"); c.appendChild(lw);
  /* only what was switched on from a "ThuraGirl noticed" card shows here: the rest is the answers above */
  function paintLines(){
    lw.textContent = ""; var p = prof(u);
    if (p.rent){ var ul = el("div", "pfl-l"); ul.appendChild(el("span", "on", L("Monthly rent tax reminder: on", "เตือนหักภาษีค่าเช่าทุกเดือน: เปิด"))); lw.appendChild(ul); }
    lw.hidden = !p.rent;
  }
  paintLines(); root.appendChild(c);
}
function booksCard(u, root){
  if (u.path !== "have") return;
  var c = card(L("Who does your accounts", "ใครทำบัญชีให้คุณ")), cn = u.setup.conn || {}, cur = cn.tgbooks ? "tg" : cn.flow ? "flow" : cn.peak ? "peak" : ""; c.setAttribute("data-noi18n", "");
  var name = cur === "flow" ? "FlowAccount" : cur === "peak" ? "PEAK" : "";
  var sw = u.bkSwitch;
  c.appendChild(el("p", "st-p", cur === "tg" ? L("ThuraGirl does them for you. Nothing to connect.", "ธุระเกิร์ลทำให้ทั้งหมด ไม่ต้องเชื่อมต่ออะไรค่ะ")
    : name ? L("Kept in your " + name + ". ThuraGirl adds everything there and checks it each night.", "เก็บใน " + name + " ของคุณ ธุระเกิร์ลบันทึกทุกรายการลงที่นั่นและตรวจทุกคืน")
    : L("Not chosen yet. ThuraGirl can do them, or connect FlowAccount or PEAK.", "ยังไม่ได้เลือก ให้ธุระเกิร์ลทำให้ หรือเชื่อมต่อ FlowAccount หรือ PEAK ก็ได้ค่ะ")));
  if (sw){
    var box = el("div", "mgx"); box.appendChild(el("span", "mgx-k", L("Switch in progress", "กำลังเปลี่ยน"))); box.appendChild(el("b", "", L("ThuraGirl keeps your books from " + migDate(sw.from), "ธุระเกิร์ลดูแลบัญชีตั้งแต่ " + migDate(sw.from))));
    box.appendChild(el("p", "", L("A full copy of your " + sw.name + " file is saved in your Files first. You can cancel " + sw.name + " any time after " + migDate(sw.end) + ". Not before.", "ธุระเกิร์ลจะเก็บสำเนาไฟล์ " + sw.name + " ทั้งหมดไว้ในเมนูไฟล์ก่อน ยกเลิก " + sw.name + " ได้ทุกเมื่อหลังวันที่ " + migDate(sw.end) + " อย่ายกเลิกก่อนนั้นนะคะ")));
    c.appendChild(box);
    var un = btn("pill soft act", L("Undo the switch", "ยกเลิกการเปลี่ยน"), function(){ delete u.bkSwitch; save(); renderSettings(); }); un.style.justifySelf = "start"; c.appendChild(un);
  } else if (name){
    var b1 = btn("pill soft act", L("Let ThuraGirl do them instead", "ให้ธุระเกิร์ลทำแทน"), function(){ openSwitch(name); }); b1.style.justifySelf = "start"; c.appendChild(b1);
  } else {
    var b2 = btn("pill soft act", cur === "tg" ? L("Use FlowAccount or PEAK instead", "ใช้ FlowAccount หรือ PEAK แทน") : L("Choose", "เลือก"), function(){ openConnect(false); }); b2.style.justifySelf = "start"; c.appendChild(b2);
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

/* ── the three screens behind the get-started card, made to be followed one small step at a time ── */
/* a company added later has its own age, so its card does not say "Reminder" on day one */
function coBorn(u){ var t = u.created || Date.now(), c = u.cur && /^c[0-9a-z]+$/.test(u.cur) ? parseInt(u.cur.slice(1), 36) : 0; return c > t && c <= Date.now() ? c : t; }

/* 1. Connect your bank: pick the bank, see where to get the file, add it */
var BANK_APP = { "K-Bank": "K PLUS, K BIZ", "SCB": "SCB EASY, SCB Business Anywhere", "Bangkok Bank": "Bualuang mBanking, Bualuang iBanking", "Krungsri": "KMA krungsri, Krungsri Biz Online", "Krungthai": "Krungthai NEXT, Krungthai Business", "ttb": "ttb touch, ttb business one" };
function upStep(n, t){ var h = el("div", "upS"); h.appendChild(el("i", "", String(n))); h.appendChild(el("b", "", t)); return h; }
var renderUpload0 = renderUpload;
renderUpload = function(){
  renderUpload0();
  var u = me(), body = $("#up-body"); if (!u || !body) return;
  var T = $("#up-t"), S = T && T.parentNode && $(".shB-sub", T.parentNode), K = T && T.parentNode && $(".shB-k", T.parentNode);
  [T, S, K].forEach(function(n){ if (n) n.setAttribute("data-noi18n", ""); });
  if (K) K.textContent = L("Your bank", "ธนาคารของคุณ");
  if (T) T.textContent = L("Connect your bank", "เชื่อมต่อบัญชีธนาคาร");
  if (S) S.textContent = L("ThuraGirl reads your bank statement to see money in and out. Three small steps.", "ธุระเกิร์ลอ่านสเตทเมนต์เพื่อดูเงินเข้าและออก ทำแค่ 3 ขั้นตอนสั้น ๆ ค่ะ");
  var drop = $(".drop", body), g = $(".fgrid", body), er = $(".ferrB", body), f = $(".shB-f", body), note = $(".tnote", body); if (!drop || !g || !f) return;
  var flds = [].slice.call(g.children), bankF = flds[0], acctF = flds[1], hasFile = !!up.file, picked = !!up.bank;
  body.textContent = ""; body.classList.add("upG");
  /* step 1 */
  body.appendChild(upStep(1, L("Which bank?", "ธนาคารไหน")));
  var chips = el("div", "pfc upBanks"); chips.setAttribute("role", "group"); chips.setAttribute("data-noi18n", "");
  BANKS.forEach(function(b){
    var c = el("button", "", b === "Other" ? L("Other", "อื่น ๆ") : b); c.type = "button"; c.setAttribute("aria-pressed", String(up.bank === b));
    c.addEventListener("click", function(){ up.bank = b; renderUpload(); }); chips.appendChild(c);
  });
  body.appendChild(chips);
  if (bankF) bankF.style.display = "none";
  if (picked || hasFile){
    /* step 2 */
    var s = migOn(u) ? migStart(u) : null, t = today(), from = s ? (s.d <= t ? s.d : t.slice(0, 8) + "01") : "";
    var s2 = upStep(2, L("Get the statement file", "ดาวน์โหลดไฟล์สเตทเมนต์")); s2.setAttribute("data-noi18n", ""); body.appendChild(s2);
    var app = BANK_APP[up.bank], how = el("div", "upH"); how.setAttribute("data-noi18n", "");
    how.appendChild(el("span", "", L("In your bank's app or business website" + (app ? " (" + app + ")" : "") + ", open Statement, choose " + (from ? migDate(from) + " to today" : "the dates you want") + ", and save it as Excel or CSV.",
      "ในแอปหรือเว็บไซต์ธุรกิจของธนาคาร" + (app ? " (" + app + ")" : "") + " เปิดเมนูรายการเดินบัญชี (Statement) เลือกช่วง" + (from ? "ตั้งแต่ " + migDate(from) + " ถึงวันนี้" : "วันที่ที่ต้องการ") + " แล้วบันทึกเป็นไฟล์ Excel หรือ CSV")));
    if (from) how.appendChild(el("small", "", L("Have the 12 months before too? Add them later and ThuraGirl learns your regular bills faster. Optional.", "มีย้อนหลังอีก 12 เดือนไหม เพิ่มทีหลังได้ ธุระเกิร์ลจะรู้จักบิลประจำของคุณเร็วขึ้น ไม่บังคับค่ะ")));
    body.appendChild(how);
    /* step 3 */
    var s3 = upStep(3, L("Add it here", "เพิ่มไฟล์ที่นี่")); s3.setAttribute("data-noi18n", ""); body.appendChild(s3);
    body.appendChild(drop);
    if (acctF && !up.parsed) acctF.style.display = "none";
    if (flds.length > 2 || up.parsed) body.appendChild(g); else { g.style.display = "none"; body.appendChild(g); }
    if (er) body.appendChild(er);
  }
  body.appendChild(f);
  var samp = $(".pill.soft", f), okb = $(".pill.acc", f);
  if (samp){ samp.setAttribute("data-noi18n", ""); samp.textContent = L("Try a sample file", "ลองใช้ไฟล์ตัวอย่าง"); }
  if (okb){ okb.setAttribute("data-noi18n", ""); okb.textContent = L("Done", "เสร็จ"); if (!picked && !hasFile) okb.style.display = "none"; }
  if (note){ note.setAttribute("data-noi18n", ""); note.textContent = L("Test build: the file is read in your browser and is not sent anywhere. PDF statements are not read yet.", "เวอร์ชันทดสอบ: ไฟล์ถูกอ่านในเบราว์เซอร์ของคุณ ไม่ได้ส่งไปที่ใด และยังอ่านสเตทเมนต์แบบ PDF ไม่ได้ค่ะ"); body.appendChild(note); }
};

/* 2. Company setup: one plain question and one photo. Connections are their own steps on the card.
   VAT is not asked here: it is asked once at sign-up (vatStep above), and an owner who was not sure is never asked again. */
var setupLeft0 = setupLeft;
setupLeft = function(u){ return u.path === "have" ? (u.setup.sso ? 0 : 1) + (u.setup.verify ? 0 : 1) : setupLeft0(u); };
/* ThuraGirl answers what she can herself: social security from what the owner said about staff */
var setupAsk = false, calmNote = true;
function setupGuess(u){ var st = prof(u).staff; return { sso: st === "none" ? "No" : st ? "Yes" : "" }; }
function vatRow(u, again){ return qrow(L("Is the company registered for VAT? (ภ.พ.20)", "บริษัทจดทะเบียน VAT แล้วใช่ไหม (ภ.พ.20)"), u.setup.vat === "Check" || !u.setup.vat ? L("ThuraGirl is checking this for you.", "ธุระเกิร์ลกำลังตรวจให้ค่ะ") : L("Yes if your receipts show 7% VAT.", "ถ้าใบเสร็จของคุณมี VAT 7% แสดงว่าจดแล้ว"), ["Yes", "No"], u.setup.vat, function(v){ u.setup.vat = v; delete u.setup.vatPlan; save(); again(); }); }
function ssoRow(u, again){ return qrow(L("Do you pay social security for staff? (SSO)", "จ่ายประกันสังคมให้พนักงานอยู่ใช่ไหม (สปส.)"), u.setup.sso === "Check" ? L("ThuraGirl is checking this for you.", "ธุระเกิร์ลกำลังตรวจให้ค่ะ") : L("Yes if you have staff on a salary.", "ถ้ามีพนักงานประจำ ปกติคือจ่ายอยู่"), ["Yes", "No"], u.setup.sso, function(v){ u.setup.sso = v; save(); again(); }); }
function setupRows(rows){ var r = el("div", "ob-rows"); rows.forEach(function(x){ r.appendChild(x); }); techSmall(r); $$(".tx", r).forEach(function(t){ t.setAttribute("data-noi18n", ""); }); return r; }
/* Settings keeps both answers, so the owner can correct one. Plain words, the official name in small brackets */
vatRows = function(u, again){ return setupRows([vatRow(u, again), ssoRow(u, again)]); };
var renderSetup0 = renderSetup;
renderSetup = function(){
  var u = me(); if (!u || u.path !== "have") return renderSetup0();
  var b = $("#st-body"), again = function(){ renderSetup(); paintSetup(); setCount(); paintSync(u); }; b.textContent = "";
  var n = setupLeft(u), sub = $("#st-sub"); sub.setAttribute("data-noi18n", "");
  var answered = !!u.setup.sso, g = setupGuess(u), found = !answered && g.sso && !setupAsk;
  sub.textContent = !n ? L("All done. You can change these in Settings.", "เรียบร้อยแล้ว เปลี่ยนได้ในการตั้งค่าค่ะ")
    : found ? L("I checked what I could. Confirm it and add your company certificate, then your company is set.", "ธุระเกิร์ลตรวจให้แล้วเท่าที่ทำได้ ยืนยันข้อมูล แล้วเพิ่มหนังสือรับรองบริษัท บริษัทของคุณก็พร้อมค่ะ")
    : n === 1 ? L("One quick thing, then your company is set.", "อีกแค่เรื่องเดียวสั้น ๆ บริษัทของคุณก็พร้อมค่ะ") : L("Two quick things, then your company is set.", "อีกแค่ 2 เรื่องสั้น ๆ บริษัทของคุณก็พร้อมค่ะ");
  var s1 = stSec(found ? L("What ThuraGirl found", "สิ่งที่ธุระเกิร์ลตรวจพบ") : L("Staff", "พนักงาน"), "", answered);
  if (found){
    var w = el("div", "mgi stF"); w.setAttribute("data-noi18n", "");
    [[g.sso === "Yes" ? L("You pay social security for your staff (SSO)", "บริษัทจ่ายประกันสังคมให้พนักงาน (สปส.)") : L("No social security to pay yet (SSO)", "ยังไม่ต้องจ่ายประกันสังคม (สปส.)"), g.sso === "Yes" ? L("Because you told me you have staff.", "เพราะคุณบอกว่ามีพนักงาน") : L("Because you told me you have no staff.", "เพราะคุณบอกว่าไม่มีพนักงาน")]].forEach(function(x){
      var r0 = el("div", "mgi-r num"); r0.innerHTML = '<i><svg class="i"><use href="#i-check"/></svg></i>'; var t = el("div", "tx"); t.appendChild(el("b", "", x[0])); t.appendChild(el("span", "", x[1])); r0.appendChild(t); w.appendChild(r0);
    });
    s1.appendChild(techSmall(w));
    var ok = btn("pill acc stF-ok", L("Yes, that's right", "ใช่ ถูกต้อง"), function(){ u.setup.sso = g.sso; save(); again(); });
    var no = el("button", "alt stF-no", L("Something is different", "มีบางอย่างไม่ตรง")); no.type = "button"; no.addEventListener("click", function(){ setupAsk = true; again(); });
    var acts = el("div", "stF-a"); acts.setAttribute("data-noi18n", ""); acts.appendChild(ok); acts.appendChild(no); s1.appendChild(acts);
  } else {
    s1.appendChild(setupRows([ssoRow(u, again)]));
    if (!answered){
      var ns = el("button", "alt stF-no", L("Not sure? Leave it to ThuraGirl. I check and tell you.", "ไม่แน่ใจใช่ไหม ปล่อยให้ธุระเกิร์ลตรวจให้ แล้วจะแจ้งผลค่ะ")); ns.type = "button"; ns.setAttribute("data-noi18n", "");
      ns.addEventListener("click", function(){ u.setup.sso = u.setup.sso || g.sso || "Check"; save(); again(); toast(L("Left with me. I check and tell you.", "ธุระเกิร์ลรับไปตรวจให้ แล้วจะแจ้งผลนะคะ")); });
      s1.appendChild(ns);
    }
  }
  b.appendChild(s1);
  /* Chet, 30 Nov: the original certificate wording was already good. Kept as it was. */
  var s3 = stSec("Verify your company", "", !!u.setup.verify), vb = verifyBlock(u, again);
  while (vb.firstChild) s3.appendChild(vb.firstChild);
  b.appendChild(s3);
};

/* 3. Apps: each step shows only the apps that belong to it */
var connFocus = null, connList0 = connList;
connList = function(u, again, compact){
  var w = connList0(u, again, compact); if (!connFocus) return w;
  var secs = $$(".apps-g", w), off = gated(u) ? 1 : 0;
  secs.forEach(function(s, i){ if (connFocus.indexOf(i + off) < 0) s.remove(); });
  return w;
};
function openApps(kind){
  var u = me(), k = u.mig && u.mig.books, nm = k === "flow" ? "FlowAccount" : k === "peak" ? "PEAK" : "", p = prof(u);
  var groups = kind === "books" ? [1] : (p.where.indexOf("shop") < 0 && (p.where.indexOf("delivery") >= 0 || p.where.indexOf("market") >= 0) ? [3] : p.where.length && p.where.indexOf("delivery") < 0 && p.where.indexOf("market") < 0 ? [2] : [2, 3]);
  var b = kind === "books"
    ? openGS(L("Your accounts", "บัญชีของคุณ"), nm ? L("Connect " + nm, "เชื่อมต่อ " + nm) : L("Who does your accounts?", "ใครทำบัญชีให้คุณ"), nm ? L("ThuraGirl adds everything to your " + nm + " for you.", "ธุระเกิร์ลบันทึกทุกรายการลง " + nm + " ของคุณให้เอง") : L("Let ThuraGirl do them, or connect the app you already use.", "ให้ธุระเกิร์ลทำให้ หรือเชื่อมต่อโปรแกรมที่ใช้อยู่"))
    : openGS(L("Optional", "ไม่บังคับ"), L("Add your sales apps", "เพิ่มแอปขาย"), L("Tap the ones you sell through. ThuraGirl reads your sales and their fees from them.", "แตะแอปที่คุณใช้ขาย ธุระเกิร์ลจะอ่านยอดขายและค่าธรรมเนียมจากแอปให้"));
  var holder = el("div"); b.appendChild(holder);
  var paint = function(){ holder.textContent = ""; connFocus = groups; try { holder.appendChild(connList(u, paint, true)); } finally { connFocus = null; } };
  paint();
  b.appendChild(foot(btn("pill acc", L("Done", "เสร็จ"), function(){ closeGS(); refresh(); })));
  var all = el("button", "alt", kind === "books" ? L("See every app", "ดูแอปทั้งหมด") : L("Mine is not here. See every app", "ไม่มีแอปของฉัน ดูแอปทั้งหมด")); all.type = "button"; all.setAttribute("data-noi18n", "");
  all.addEventListener("click", function(){ openConnect(false); }); b.appendChild(all);
}
/* the "Sync your books" step speaks to what the owner said at sign-up */
function booksHint(u){
  var k = u.mig && u.mig.books;
  return k === "flow" || k === "peak" ? L("So everything stays in step with it", "ให้ข้อมูลตรงกันตลอด")
    : L("ThuraGirl does it, or connect FlowAccount or PEAK", "ให้ธุระเกิร์ลทำให้ หรือเชื่อมต่อ FlowAccount หรือ PEAK");
}
/* the accounts row, named for what the owner said at sign-up. Hidden when ThuraGirl took it on by default. */
function booksRow(u, on){
  var k = u.mig && u.mig.books, nm = k === "flow" ? "FlowAccount" : k === "peak" ? "PEAK" : "";
  if (on && u.mig && u.mig.autoBooks) return null;
  return { k: "books", on: on, ic: "i-doc", t: nm ? L("Connect " + nm, "เชื่อมต่อ " + nm) : L("Choose who does your accounts", "เลือกว่าใครทำบัญชี"), m: booksHint(u), b: nm ? L("Connect", "เชื่อมต่อ") : L("Choose", "เลือก"), fn: function(){ openApps("books"); } };
}
/* company setup (VAT, social security, verification) is a step in the same card, so Home has one action card, not three */
function setupRow(u){
  if (u.path !== "have") return null;
  var n = setupLeft(u);
  return { k: "setup", on: n === 0, ic: "i-set", t: L("Finish setting up your company", "ตั้งค่าบริษัทให้เสร็จ"), m: n === 1 ? L("1 quick thing left", "เหลืออีก 1 เรื่องสั้น ๆ") : L(n + " quick things left", "เหลืออีก " + n + " เรื่องสั้น ๆ"), b: L("Set up", "ตั้งค่า"), fn: function(){ openSetup(); } };
}
function oneCard(u){ return !!u && !gated(u) && !syncDone(u); }
/* while the get-started card is on Home it is the only call to action: the welcome strip, the welcome block and the Needs you setup row all step aside */
var paintSetup0 = paintSetup;
paintSetup = function(){
  paintSetup0();
  var u = me(), on = oneCard(u), home = $("#b-home"); if (!home) return;
  home.classList.toggle("onecard", on); home.classList.toggle("onecard-empty", on && !u.hasData);
  if (gated(u)){ var wg = $("#b-wel-go"); if (wg) wg.hidden = true; }
  if (on){ var row = $("#b-setuprow"); if (row) row.hidden = true; $("#b-wel").hidden = true; if (u.welcome){ u.welcome = false; save(); } }
};
var paintSync1 = paintSync;
paintSync = function(u){ u = u || me(); paintSync1(u); if (!u) return; var was = $("#b-home") && $("#b-home").classList.contains("onecard"); paintSetup(); if (was !== oneCard(u)){ try { setCount(); } catch (e) {} } };
/* no pop-up right after sign-up while the get-started card is on Home: it asks the same thing */
var maybeConnect0 = maybeConnect;
maybeConnect = function(u){ if (u && u.justIn && !gated(u) && !syncDone(u)){ delete u.justIn; save(); return; } maybeConnect0(u); };

/* ── Settings > Company: long cards fold to one line that opens on tap ── */
var SETFOLD = {};
function foldCard(c, key, sub){
  var h = c.querySelector("h2"); if (!h) return;
  var open = !!SETFOLD[key], hb = el("button", "ct-head"), ht = el("div", "ct-ht"), body = el("div", "setfold");
  hb.type = "button"; hb.setAttribute("aria-expanded", String(open));
  while (h.nextSibling) body.appendChild(h.nextSibling);
  ht.appendChild(h); var sb = el("div", "sub", sub); sb.setAttribute("data-noi18n", ""); ht.appendChild(sb);
  hb.appendChild(ht); hb.insertAdjacentHTML("beforeend", '<svg class="i ct-chev"><use href="#i-chev"/></svg>');
  c.appendChild(hb); c.appendChild(body); c.classList.add("ctB", "setF"); c.classList.toggle("open", open); body.hidden = !open;
  hb.addEventListener("click", function(){ open = SETFOLD[key] = !open; hb.setAttribute("aria-expanded", String(open)); c.classList.toggle("open", open); body.hidden = !open; });
}
var profCard1 = profCard;
profCard = function(u, root){
  profCard1(u, root); var c = root.lastElementChild, p = prof(u);
  var w = PF_WHERE.filter(function(x){ return (p.where || []).indexOf(x[0]) >= 0; }).map(function(x){ return L(x[1], x[2]); });
  foldCard(c, "prof", w.length ? w.join(" · ") : L("Tap to see or change your answers", "แตะเพื่อดูหรือเปลี่ยนคำตอบ"));
};
var recordsCard0 = recordsCard;
recordsCard = function(u, root){
  recordsCard0(u, root); var c = root.lastElementChild, R = u.path === "new" ? null : u.records;
  /* stays open while there is something to do: nothing pulled yet, or lines still to confirm */
  if (c) dbdPlain(c);
  if (!c || !R || R.miss || !R.ok) return;
  var d = (R.directors || []).length, h = (R.holders || []).length;
  foldCard(c, "recs", L(d + (d === 1 ? " director" : " directors") + " · " + h + (h === 1 ? " shareholder" : " shareholders"), "กรรมการ " + d + " คน · ผู้ถือหุ้น " + h + " คน"));
};

/* English: owners see the department's name first, "DBD" after it in brackets. Buttons stay short. (Thai already says the department's Thai name.) */
function dbdPlain(root){
  if (L("e", "t") !== "e") return;
  var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, list = [];
  while ((n = w.nextNode())) if (/\bDBD\b/.test(n.nodeValue) && !/\(DBD\)/.test(n.nodeValue)) list.push(n);
  list.forEach(function(n){
    var inBtn = n.parentNode.closest && n.parentNode.closest("button");
    if (inBtn){ n.nodeValue = n.nodeValue.replace(/ from DBD\b/, ""); inBtn.setAttribute("data-noi18n", ""); return; }
    var p = n.parentNode; if (p && p.setAttribute) p.setAttribute("data-noi18n", "");
    n.nodeValue = n.nodeValue.replace(/\bDBD\b/, "the Department of Business Development (DBD)").replace(/^the D/, "The D");
  });
}
