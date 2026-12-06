/* ── Audit pass, 30 Nov 2026: small fixes found while walking every screen. Kept in one place so they are easy to review. ── */
(function(){
  var add = {
    "This company is already on ThuraGirl. Sign in instead.": "บริษัทนี้อยู่ในธุระเกิร์ลแล้ว เข้าสู่ระบบแทนได้เลยค่ะ",
    "Tap again to delete": "แตะอีกครั้งเพื่อลบ", "Receipt": "ใบเสร็จ", "just now": "เมื่อสักครู่"
  };
  for (var k in add) TH[k] = add[k];
  /* Thai button labels that were longer than their buttons on a phone */
  TH["Mark as paid"] = "บันทึกว่าจ่ายแล้ว"; TH["Printable invoice"] = "พิมพ์ใบแจ้งหนี้"; TH["Mark as unpaid"] = "ยกเลิกว่าจ่ายแล้ว"; TH["Send invoice"] = "ส่งใบแจ้งหนี้";
  TH["Check your company records"] = "ตรวจข้อมูลบริษัท"; TH["Takes a minute"] = "ใช้เวลาไม่นาน"; TH["Check"] = "ตรวจ";
  TH["Directors and shareholders from DBD"] = "กรรมการและผู้ถือหุ้นจากกรมพัฒน์ฯ"; TH["DBD didn't find them. Add them in Settings"] = "กรมพัฒน์ฯ ไม่พบข้อมูล เพิ่มเองได้ในตั้งค่า";
  TH["Connections"] = "การเชื่อมต่อ"; TH["Connect your apps"] = "เชื่อมต่อแอปของคุณ"; TH["Connected"] = "เชื่อมต่อแล้ว";
  TH["Directors, shareholders, capital and signing rules. I pull them from DBD with your tax ID, and you check them."] = "กรรมการ ผู้ถือหุ้น ทุนจดทะเบียน และอำนาจลงนาม ธุระเกิร์ลดึงจากกรมพัฒน์ฯ ด้วยเลขผู้เสียภาษี แล้วให้คุณตรวจค่ะ";
  TH["Pull my records from DBD"] = "ดึงข้อมูลจากกรมพัฒน์ฯ";
  TH["Test build: only the demo tax ID 0105561023456 returns records. The live app asks DBD for every company."] = "เวอร์ชันทดสอบ: มีข้อมูลเฉพาะเลขผู้เสียภาษีตัวอย่าง 0105561023456 แอปจริงจะดึงจากกรมพัฒน์ฯ ได้ทุกบริษัท";
  TH["Tap again to erase everything"] = "แตะอีกครั้งเพื่อลบทั้งหมด"; TH["You confirmed these just now."] = "ยืนยันข้อมูลเมื่อสักครู่";
  RULES.unshift([/^(฿[\d,]+)\. A photo or PDF of the receipt or tax invoice\.$/, "$1 รูปถ่ายหรือ PDF ของใบเสร็จหรือใบกำกับภาษี"]);
  RULES.unshift(
    [/^Paid on (\d{1,2} [A-Z][a-z]{2} \d{4})\.$/, function(m){ return "จ่ายแล้วเมื่อ " + dates(m[1]); }],
    [/^Paid on (\d{1,2} [A-Z][a-z]{2} \d{4})\. I found the payment in your bank statement\.$/, function(m){ return "จ่ายแล้วเมื่อ " + dates(m[1]) + " พบรายการรับเงินในสเตทเมนต์ธนาคารแล้วค่ะ"; }],
    [/^Payment slip filed: (.+)\.$/, "เก็บสลิปแล้ว: $1"]
  );
  /* invoice status line: "Due in 15 days." stayed English because of the full stop */
  var DUE = "(Due in \\d+ days?|Due today|\\d+ days? late)";
  RULES.unshift(
    [new RegExp("^" + DUE + "\\.$"), function(m){ return T(m[1]); }],
    [new RegExp("^" + DUE + "\\. Reminder sent (.+)\\.$"), function(m){ return T(m[1]) + " ส่งข้อความทวงแล้วเมื่อ " + T(m[2]); }]
  );
  /* "3 minutes ago" and friends had no Thai at all */
  var UNIT = { minute: "นาที", hour: "ชั่วโมง", day: "วัน", m: "นาที", h: "ชม.", d: "วัน" };
  function agoTh(x){ if (x === "just now") return "เมื่อสักครู่"; var m = /^(\d+) ?(minute|hour|day|m|h|d)s? ago$/.exec(x); return m ? m[1] + " " + UNIT[m[2]] + "ที่แล้ว" : x; }
  var AGO = "(just now|\\d+ ?(?:minute|hour|day|m|h|d)s? ago)";
  var VERB = { "uploaded": "อัปโหลด", "Uploaded": "อัปโหลด", "Last uploaded": "อัปโหลดล่าสุด", "Requested": "ขอไว้", "Added": "เพิ่ม", "Approved": "อนุมัติ", "last used": "ใช้ล่าสุด" };
  RULES.unshift([new RegExp("^You confirmed these " + AGO + "\\.$"), function(m){ return "ยืนยันข้อมูลแล้ว " + agoTh(m[1]); }]);
  RULES.unshift(
    [new RegExp("^" + AGO + "$"), function(m){ return agoTh(m[1]); }],
    [new RegExp("^(uploaded|Uploaded|Last uploaded|Requested|Added|Approved|last used) " + AGO + "\\.?$"), function(m){ return VERB[m[1]] + "เมื่อ " + agoTh(m[2]).replace(/^เมื่อ/, ""); }],
    [new RegExp("^From DBD " + AGO + "\\. Check each line, fix anything out of date, then confirm\\.$"), function(m){ return "ดึงจากกรมพัฒน์ฯ เมื่อ " + agoTh(m[1]).replace(/^เมื่อ/, "") + " ตรวจทีละบรรทัด แก้ส่วนที่ไม่เป็นปัจจุบัน แล้วกดยืนยันค่ะ"; }],
    [/^(.+) · (฿[\d,.]+)\. A photo or PDF of the receipt or tax invoice\.$/, function(m){ return m[1] + " · " + m[2] + " ถ่ายรูปหรือแนบ PDF ของใบเสร็จหรือใบกำกับภาษีค่ะ"; }]
  );
})();

/* ── each company keeps its own payroll, stock counts, past briefs, pinned charts, chat, plan and auditor.
   These sat on the sign-in, so a second company showed the first company's payroll history and stock. ── */
["hr", "stock", "briefs", "brief", "cmail", "pins", "chatLog", "plan", "planPending", "auditor", "syncNag", "noConnAsk"].forEach(function(k){ if (COFIELDS.indexOf(k) < 0) COFIELDS.push(k); });

/* ── the sample restaurant: bank, payroll and tax lines tell one story ──
   The sample statement paid "7 staff" a round figure while Team showed nine people and its own totals.
   Now every past month in the statement has an approved payroll, and the bank shows exactly that payroll's
   net pay, salary tax and social security. A month that is not approved yet has no salary transfer. */
function demoTie(u){
  if (!u || !u.sample || !(u.tx || []).length || !(u.team || []).length) return;
  var H = hrEnsure(u); if (H.tied) return; H.tied = 1;
  if (typeof hrHistSeed === "function") hrHistSeed(u);
  var cur = payKey(), rx = /PAYROLL SALARY/i, months = {};
  u.tx.forEach(function(x){ if (rx.test(x.t)) months[x.d.slice(0, 7)] = 1; });
  Object.keys(months).sort().forEach(function(ym){
    var run = hrRun(u, ym); if (run.snap || ym === cur) return;
    hrSnap(u, ym); var paidAt = day(hrPayDate(u, +ym.slice(0, 4), +ym.slice(5, 7) - 1)).getTime(); run.snap.at = paidAt - 2 * 864e5; run.paid = paidAt; u.done["pay:" + ym] = run.snap.at;
  });
  var tot = function(ym){ var r = H.run[ym]; return r && r.snap ? hrTot(r.snap.rows) : null; }, delta = {}, keep = [];
  u.tx.forEach(function(x){
    var ym = x.d.slice(0, 7), was = x.a, t, gone = false;
    if (rx.test(x.t)){ t = tot(ym); if (t){ x.a = -t.net; x.t = x.t.replace(/\d+ STAFF/i, H.run[ym].snap.rows.length + " STAFF"); } else if (ym === cur) gone = true; }
    else if (/PND ?1\b.*PAYMENT/i.test(x.t)){ t = tot(ymPrev(ym)); if (t){ if (t.tax) x.a = -t.tax; else gone = true; } }
    else if (/SOCIAL SECURITY OFFICE/i.test(x.t)){ t = tot(ymPrev(ym)); if (t){ if (t.sso) x.a = -t.sso * 2; else gone = true; } }
    delta[x.k] = (delta[x.k] || 0) + ((gone ? 0 : x.a) - was);
    if (x.b != null) x.b = Math.round((x.b + delta[x.k]) * 100) / 100;
    if (!gone) keep.push(x);
  });
  u.tx = keep; u.txv = (u.txv || 0) + 1;
  (u.banks || []).forEach(function(b){ var k = b.bank + "|" + b.acct, last = null; u.tx.forEach(function(x){ if (x.k === k) last = x; }); if (last && last.b != null) b.bal = last.b; });
  BK_CACHE.key = ""; delete u.briefs; if (typeof demoBriefs === "function") demoBriefs(u);
  save();
}
/* the books follow payroll: a change to staff, pay or leave refreshes the profit and loss too */
var BK_PAY = "", tieBusy = false;
function paySig(u){ var s = JSON.stringify([u.team || [], u.hr ? [u.hr.run, u.hr.log, u.hr.set] : 0]), h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return u.email + ":" + (u.cur || "") + ":" + s.length + ":" + h + ":" + today(); }
books = (function(orig){ return function(u){
  if (u && u.sample && u.demo && !tieBusy && !(u.hr && u.hr.tied)){ tieBusy = true; try { demoTie(u); } catch (e) {} tieBusy = false; }
  if (u && (u.team || []).length){ var sig = paySig(u); if (sig !== BK_PAY){ BK_PAY = sig; BK_CACHE.key = ""; } }
  return orig(u);
}; })(books);
BS_TH["Staff pay earned, not paid yet"] = "ค่าจ้างพนักงานที่ถึงกำหนดแต่ยังไม่ได้จ่าย";
/* tap Wages in the profit and loss: the payroll months behind the figure, not a list of bank transfers */
plDrill = (function(orig){ return function(name, F, inc){
  var u = me(), W = !inc && String(name).toLowerCase() === "wages" ? wagesFor(u, F.from, F.to) : null;
  if (!W || !W.months.length) return orig(name, F, inc);
  var th = lang() === "th", b = openGS(L("Costs", "ค่าใช้จ่าย"), L("Wages", "ค่าจ้าง"), th ? dmy(F.from) + " ถึง " + dmy(F.to) : nice(F.from) + " to " + nice(F.to));
  b.setAttribute("data-noi18n", "");
  var ul = el("ul", "shB-l"), tot = 0;
  W.months.forEach(function(m){
    var li = el("li"), a = el("span"), part = m.days < m.of; tot += m.v;
    a.appendChild(document.createTextNode(hrMonTx(m.ym)));
    a.appendChild(el("small", "tkr", " " + (part ? L(m.days + " of " + m.of + " days", m.days + " จาก " + m.of + " วัน") : L("whole month", "ทั้งเดือน")) + (m.P.snap ? "" : L(" · estimate", " · ประมาณการ"))));
    li.appendChild(a); li.appendChild(el("b", "num", baht(Math.round(m.v)))); ul.appendChild(li);
  });
  b.appendChild(ul);
  var last = W.months[W.months.length - 1].P, ul2 = el("ul", "shB-l");
  [[L("Gross pay for " + hrMonTx(W.months[W.months.length - 1].ym), "ค่าจ้างรวม " + hrMonTx(W.months[W.months.length - 1].ym)), last.gross], [L("Social security the company adds", "ประกันสังคมที่บริษัทสมทบ"), last.sso], [L("Provident fund the company adds", "กองทุนสำรองเลี้ยงชีพที่บริษัทสมทบ"), last.pvdEr]].forEach(function(r){
    if (!r[1]) return; var li = el("li"); li.appendChild(el("span", "", r[0])); li.appendChild(el("b", "num", baht(Math.round(r[1])))); ul2.appendChild(li); });
  b.appendChild(ul2);
  b.appendChild(el("p", "tnote", L("Staff cost comes from payroll: gross pay plus what the company adds on top, counted day by day through the month. The salary transfer in the bank pays it, so it is not counted twice.", "ต้นทุนพนักงานมาจากเงินเดือน คือค่าจ้างรวมบวกส่วนที่บริษัทสมทบ นับทีละวันตลอดเดือน เงินที่โอนจ่ายเงินเดือนในธนาคารเป็นการจ่ายยอดนี้ จึงไม่นับซ้ำ")));
  b.appendChild(foot(btn("pill soft", L("Open payroll", "เปิดเงินเดือน"), function(){ closeGS(); go("team"); }), btn("pill acc", L("Done", "เสร็จ"), closeGS)));
}; })(plDrill);

/* Thai says กรมพัฒน์ฯ, the everyday name, never the English short form "DBD" (Chet, 29 Nov 2026) */
function dbdTh(o){ return typeof o === "string" && o.indexOf("DBD") >= 0 && /[\u0E00-\u0E7F]/.test(o) ? o.replace(/ ?\bDBD\b/g, function(m, i){ return (i === 0 ? "" : "") + "กรมพัฒน์ฯ"; }) : o; }
L = (function(orig){ return function(en, th){ return dbdTh(orig(en, th)); }; })(L);
T = (function(orig){ return function(s){ return dbdTh(orig(s)); }; })(T);

/* Keyboard: Tab stays inside an open sheet instead of wandering to the page behind it */
document.addEventListener("keydown", function(e){
  if (e.key !== "Tab") return;
  var open = $$(".shB, .kyc").filter(function(d){ return !d.hidden && getComputedStyle(d).display !== "none"; });
  if (!open.length) return;
  var d = open[open.length - 1];
  var f = $$('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])', d).filter(function(x){ return x.offsetParent !== null; });
  if (!f.length) return;
  var first = f[0], last = f[f.length - 1], a = document.activeElement;
  if (!d.contains(a)){ e.preventDefault(); (e.shiftKey ? last : first).focus(); }
  else if (e.shiftKey && a === first){ e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && a === last){ e.preventDefault(); first.focus(); }
});

/* Each page names itself in the browser tab and to screen readers */
function pageTitle(){
  if (!/\/dashboard\//.test(location.pathname)) return;
  var h = (location.hash || "").replace(/^#\/?/, "").split("/")[0];
  var N = { "": ["Home", "หน้าหลัก"], money: ["Finance", "การเงิน"], brief: ["Morning Brief", "สรุปยามเช้า"], team: ["Team and payroll", "ทีมและเงินเดือน"], settings: ["Settings", "ตั้งค่า"], register: ["Register your company", "จดทะเบียนบริษัท"] }[h];
  if (N) document.title = L(N[0], N[1]) + " · ThuraGirl";
}
window.addEventListener("hashchange", function(){ setTimeout(pageTitle, 0); });
setTimeout(pageTitle, 0);

/* Chat: everyday owner questions the test build used to miss or answer with the wrong topic
   (VAT asked, bills answered; social security "not found"; "what is PND.1"; "what do I do today"). */
var GLOSS = [
  [/pnd\.? ?1\b|ภ\.?ง\.?ด\.? ?1(?!\d)|salary tax|ภาษีเงินเดือน/, "Salary tax (PND.1) is the income tax you hold back from staff pay each month and send to the Revenue Department by the 15th of the next month. I work it out in each pay run and your CPA partner files it.", "ภาษีเงินเดือน (ภ.ง.ด.1) คือภาษีเงินได้ที่บริษัทหักจากเงินเดือนพนักงานทุกเดือน แล้วนำส่งกรมสรรพากรภายในวันที่ 15 ของเดือนถัดไป ธุระเกิร์ลคำนวณให้ในรอบจ่ายเงินเดือน และผู้สอบบัญชียื่นให้ค่ะ"],
  [/pnd\.? ?(3|53)\b|ภ\.?ง\.?ด\.? ?(3|53)|withholding|หัก ณ ที่จ่าย/, "Withholding tax (PND.3 / PND.53) is a small part of a payment, such as 5% of rent or 3% of a service fee, that you keep back when you pay a supplier and send to the Revenue Department by the 15th of the next month. The supplier gets a certificate and uses it as tax already paid.", "ภาษีหัก ณ ที่จ่าย (ภ.ง.ด.3 / ภ.ง.ด.53) คือเงินส่วนหนึ่งที่บริษัทหักไว้เมื่อจ่ายค่าเช่าหรือค่าบริการ เช่น ค่าเช่า 5% ค่าบริการ 3% แล้วนำส่งกรมสรรพากรภายในวันที่ 15 ของเดือนถัดไป ผู้รับเงินได้หนังสือรับรองไว้ใช้เป็นภาษีที่จ่ายแล้วค่ะ"],
  [/pp\.? ?30|ภ\.?พ\.? ?30|\bvat\b|ภาษีมูลค่าเพิ่ม/, "VAT (PP.30) is the 7% you add to your sales, minus the 7% you paid on purchases with a full tax invoice. The difference goes to the Revenue Department each month, by the 23rd when filed online.", "ภาษีมูลค่าเพิ่ม (ภ.พ.30) คือ VAT 7% ที่เก็บจากยอดขาย หักด้วย VAT 7% ที่จ่ายไปตอนซื้อของซึ่งมีใบกำกับภาษีเต็มรูป ส่วนต่างนำส่งกรมสรรพากรทุกเดือน ภายในวันที่ 23 เมื่อยื่นออนไลน์ค่ะ"],
  [/social security|\bsso\b|ประกันสังคม/, "Social security is 5% of each employee's pay, up to a monthly cap, taken from their pay, and the company adds the same amount. Both parts go to the Social Security Office by the 15th of the next month.", "ประกันสังคมคือเงินสมทบ 5% ของค่าจ้างพนักงานแต่ละคน (มีเพดานต่อเดือน) หักจากเงินเดือน และบริษัทสมทบเพิ่มในจำนวนเท่ากัน นำส่งสำนักงานประกันสังคมภายในวันที่ 15 ของเดือนถัดไปค่ะ"],
  [/provident fund|กองทุนสำรองเลี้ยงชีพ/, "A provident fund is a savings plan for staff. The employee puts in part of their pay each month and the company adds its share. It is optional for the company.", "กองทุนสำรองเลี้ยงชีพคือเงินออมของพนักงาน พนักงานสะสมจากเงินเดือนทุกเดือน และบริษัทสมทบเพิ่มให้ บริษัทเลือกได้ว่าจะมีหรือไม่มีค่ะ"],
  [/pnd\.? ?5[01]|ภ\.?ง\.?ด\.? ?5[01]|company (income )?tax|corporate tax|ภาษีนิติบุคคล|ภาษีเงินได้นิติบุคคล/, "Company income tax (PND.50) is the yearly tax on the company's profit, due within 150 days after the year ends. A half-year estimate (PND.51) is due by the end of August. Your CPA partner prepares both.", "ภาษีเงินได้นิติบุคคล (ภ.ง.ด.50) คือภาษีประจำปีจากกำไรของบริษัท ยื่นภายใน 150 วันหลังสิ้นปีบัญชี และมีประมาณการครึ่งปี (ภ.ง.ด.51) ยื่นภายในสิ้นเดือนสิงหาคม ผู้สอบบัญชีจัดทำให้ทั้งสองแบบค่ะ"]
];
brain = (function(orig){
  function fl(u, k){ try { var B = books(u); return taxFilings(u, B).list.filter(function(f){ return f.k === k && f.st !== "paid"; })[0]; } catch (e) { return null; } }
  function dueTx(d){ return L(nice(d), dmy(d)); }
  function pre(q){
    var u = me(), t = q.toLowerCase(), B = books(u); if (!u) return null;
    var what = /what is|what's|what are|what does|explain|meaning of|คืออะไร|หมายถึง|อธิบาย|คือ(ภาษี)?อะไร/.test(t);
    if (what){ for (var i = 0; i < GLOSS.length; i++) if (GLOSS[i][0].test(t)) return L(GLOSS[i][1], GLOSS[i][2]); }
    if (!B) return null;
    var th = /[฀-๿]/.test(q);
    if (/ใครค้าง|ลูกค้าค้าง|ค้างรับ|ใครยังไม่จ่าย/.test(t)) return orig("who owes me");
    if (/(ต้นทุน|ค่าใช้จ่าย|รายจ่าย).*(สูง|มาก|เยอะ|ใหญ่)|เงินไปไหน|จ่ายอะไรไป/.test(t)) return orig("where did the money go");
    if (/\bvat\b|pp\.? ?30|ภาษีมูลค่าเพิ่ม|ภ\.?พ\.? ?30/.test(t) && !/set aside|กันเงิน/.test(t)){
      if (u.setup && u.setup.vat === "No") return L("Your company is not registered for VAT, so there is none to pay.", "บริษัทยังไม่ได้จดทะเบียน VAT จึงไม่มียอดต้องจ่ายค่ะ");
      var v = fl(u, "vat"); if (v) return L("VAT for " + v.month + " is " + baht(v.amt) + " so far: " + baht(v.out) + " on your sales minus " + baht(v.in) + " on your purchases. It is due on " + dueTx(v.due) + ". The figure moves until the month closes.",
        "VAT เดือน" + monTx(v.month) + " ถึงตอนนี้ " + baht(v.amt) + " มาจากภาษีขาย " + baht(v.out) + " หักภาษีซื้อ " + baht(v.in) + " ครบกำหนดจ่าย " + dueTx(v.due) + " ตัวเลขยังเปลี่ยนได้จนกว่าจะปิดเดือนค่ะ");
    }
    if (/social security|\bsso\b|ประกันสังคม/.test(t)){
      var s = fl(u, "sso"); if (s) return L("Social security for " + s.month + " is " + baht(s.amt) + ": half comes out of staff pay and the company adds the same. It is due on " + dueTx(s.due) + ".",
        "ประกันสังคมเดือน" + monTx(s.month) + " " + baht(s.amt) + " ครึ่งหนึ่งหักจากเงินเดือนพนักงาน อีกครึ่งบริษัทสมทบ ครบกำหนดจ่าย " + dueTx(s.due) + " ค่ะ");
    }
    if (/salary tax|pnd\.? ?1\b|ภาษีเงินเดือน|ภ\.?ง\.?ด\.? ?1(?!\d)/.test(t)){
      var p1 = fl(u, "pnd1"); if (p1) return L("Salary tax for " + p1.month + " is " + baht(p1.amt) + ", held back from staff pay. It is due on " + dueTx(p1.due) + ".", "ภาษีเงินเดือนเดือน" + monTx(p1.month) + " " + baht(p1.amt) + " หักจากเงินเดือนพนักงานแล้ว ครบกำหนดจ่าย " + dueTx(p1.due) + " ค่ะ");
    }
    if (/payroll|pay day|payday|when.*(pay|salar)|salar(y|ies).*(when|how much)|เงินเดือน.*(วันไหน|เมื่อไหร่|เท่าไหร่|เท่าไร)|วันจ่ายเงินเดือน|จ่ายเงินเดือน/.test(t) && (u.team || []).length){
      var R = payRun(u), A = day(today()), pd = hrPayDate(u, A.getFullYear(), A.getMonth()), n = R.rows.length;
      if (!hrPayConfirmed(u)) return hrPayLabel(u, pd);
      return hrPayLabel(u, pd) + L(". This month's payroll is " + baht(R.net) + " to " + n + (n === 1 ? " person" : " people") + ", after " + baht(R.sso) + " social security and " + baht(R.tax) + " salary tax. Total pay before deductions is " + baht(R.gross) + ". Open Team and payroll to review and approve it.",
        " เดือนนี้จ่ายสุทธิ " + baht(R.net) + " ให้พนักงาน " + n + " คน หลังหักประกันสังคม " + baht(R.sso) + " และภาษีเงินเดือน " + baht(R.tax) + " รวมค่าจ้างก่อนหัก " + baht(R.gross) + " ตรวจและอนุมัติได้ที่หน้าทีมและเงินเดือนค่ะ");
    }
    if (/to file|file anything|filing|deadline|due.*tax|tax.*due|ต้องยื่น|ยื่นภาษี|ยื่นอะไร|กำหนดยื่น|ภาษี.*ครบกำหนด/.test(t)){
      var fs = taxFilings(u, B).list.filter(function(f){ return f.st !== "paid" && f.k !== "pnd50"; }).sort(function(a, b){ return a.due < b.due ? -1 : 1; }).slice(0, 4);
      if (fs.length) return L("You do not file anything yourself. Your CPA partner files these for you, and I ask you to approve and pay: " + fs.map(function(f){ return f.name + " " + baht(f.amt) + " (due " + nice(f.due) + ")"; }).join(", ") + ". See each one under Taxes in Finance.",
        "ไม่ต้องยื่นเองค่ะ ผู้สอบบัญชียื่นให้ ธุระเกิร์ลจะแจ้งให้อนุมัติและจ่าย: " + fs.map(function(f){ return (TAX_TH[f.name] || f.name) + " " + baht(f.amt) + " (ครบกำหนด " + dmy(f.due) + ")"; }).join(", ") + " ดูแต่ละรายการได้ที่หัวข้อภาษีในหน้าการเงินค่ะ");
    }
    if (/what (should|do) i (need to )?do|to-?do|what needs|need(s)? me|anything (for me|i need)|ต้องทำอะไร|มีอะไรต้องทำ|มีอะไรรอ/.test(t)){
      var ts = tasks(u).slice(0, 3), all = tasks(u).length + laterBills(u).length + (B.pack && !(u.done || {})["rev:" + B.pack.key] ? 1 : 0);
      if (!ts.length) return L("Nothing needs you right now. Everything is up to date.", "ตอนนี้ไม่มีเรื่องที่ต้องทำค่ะ ทุกอย่างเรียบร้อย");
      return L((all === 1 ? "One thing needs you" : all + " things need you") + ". Start with: " + ts.map(function(x){ return x.t; }).join("; ") + ". They are all under Needs you on Home.",
        "มี " + all + " เรื่องที่รอคุณอยู่ เริ่มจาก: " + ts.map(function(x){ return T(x.t); }).join("; ") + " ดูทั้งหมดได้ที่หัวข้อ \"รอคุณอยู่\" ในหน้าหลักค่ะ");
    }
    var hire = /afford|can i hire|should i hire|จ้าง.*(ไหว|ได้ไหม|เพิ่ม)|ไหวไหม/.test(t), amt = (t.replace(/,/g, "").match(/(\d{4,7})/) || [])[1];
    if (hire && amt){
      amt = +amt; var sso = u.setup && u.setup.sso === "No" ? 0 : Math.min(Math.round(amt * 0.05), 875), cost = amt + sso, F = B.fin.mtd, kept = F.rev - F.exp, after = kept - cost, mo = F.exp ? B.cash / F.exp : 0;
      return L("A new hire at " + baht(amt) + " a month costs the company about " + baht(cost) + " with social security. Profit this month so far is " + baht(kept) + ", so it would be about " + baht(after) + " after that pay. " + (after > 0 ? "The business can carry it" : "It would turn this month into a loss") + ", and cash of " + baht(B.cash) + " covers about " + mo.toFixed(1) + " months of costs. This is a guide from this month's figures, not a forecast.",
        "จ้างเพิ่มที่เดือนละ " + baht(amt) + " บริษัทมีต้นทุนราว " + baht(cost) + " รวมประกันสังคมส่วนของบริษัท กำไรเดือนนี้ถึงตอนนี้ " + baht(kept) + " หลังจ่ายค่าจ้างนี้จะเหลือราว " + baht(after) + " " + (after > 0 ? "ธุรกิจรับไหว" : "เดือนนี้จะกลายเป็นขาดทุน") + " และเงินสด " + baht(B.cash) + " รองรับค่าใช้จ่ายได้ราว " + mo.toFixed(1) + " เดือน ตัวเลขนี้เป็นแนวทางจากเดือนนี้ ยังไม่ใช่ประมาณการล่วงหน้าค่ะ");
    }
    if (/why.*(profit|margin)|profit.*(down|up|drop|fell|lower|higher)|ทำไมกำไร|กำไร.*(ลด|เพิ่ม|ตก|น้อยลง)/.test(t)){
      var F2 = B.fin.mtd, A2 = day(B.asOf), pa = iso(new Date(A2.getFullYear(), A2.getMonth() - 1, 1)), pe = iso(new Date(A2.getFullYear(), A2.getMonth() - 1, A2.getDate()));
      var cur = span(u, F2.from, B.asOf), prv = span(u, pa, pe), keys = {}; Object.keys(cur.cats).concat(Object.keys(prv.cats)).forEach(function(c){ keys[c] = 1; });
      var ds = Object.keys(keys).map(function(c){ var d = (cur.cats[c] || 0) - (prv.cats[c] || 0); return { c: c, d: d, hit: isIncCat(c) ? d : -d }; }).filter(function(x){ return Math.abs(x.d) >= 1; });
      var dk = cur.kept - prv.kept, down = dk < 0; ds.sort(function(a, b){ return down ? a.hit - b.hit : b.hit - a.hit; }); ds = ds.filter(function(x){ return down ? x.hit < 0 : x.hit > 0; }).slice(0, 3);
      if (!prv.n) return null;
      return L("Profit is " + baht(cur.kept) + " this month so far, " + (down ? "down " : "up ") + baht(Math.abs(dk)) + " on the same days last month. The main reasons: " + ds.map(function(x){ return x.c.toLowerCase() + " " + (x.d > 0 ? "up " : "down ") + baht(Math.abs(x.d)); }).join(", ") + ".",
        "กำไรเดือนนี้ถึงตอนนี้ " + baht(cur.kept) + " " + (down ? "ลดลง " : "เพิ่มขึ้น ") + baht(Math.abs(dk)) + " เทียบกับช่วงวันเดียวกันของเดือนก่อน สาเหตุหลัก: " + ds.map(function(x){ return T(x.c) + " " + (x.d > 0 ? "เพิ่มขึ้น " : "ลดลง ") + baht(Math.abs(x.d)); }).join(", ") + " ค่ะ");
    }
    return null;
  }
  return function(q){ var a = null; try { a = pre(q); } catch (e) { a = null; } return a || orig(q); };
})(brain);

/* English: the department is named in full before its short form (Chet: plain words first, code in brackets) */
TH["I register one for you with the Department of Business Development (DBD). Free on the annual plan."] = "ธุระเกิร์ลจดทะเบียนกับกรมพัฒน์ฯ ให้ ฟรีเมื่อสมัครแบบรายปี";
TH["They tell me which papers the Department of Business Development (DBD) will ask for. You add the papers later, from inside the app."] = "คำตอบจะบอกว่า DBD ต้องใช้เอกสารอะไร คุณค่อยเพิ่มเอกสารภายหลังในแอปได้";
TH["Directors and shareholders from the Department of Business Development (DBD)"] = "กรรมการและผู้ถือหุ้นจากกรมพัฒน์ฯ";
TH["The Department of Business Development (DBD) didn't find them. Add them in Settings"] = "กรมพัฒน์ฯ ไม่พบข้อมูล เพิ่มเองได้ในตั้งค่า";
TH["I check everything and reserve the name with the Department of Business Development (DBD). A name holds for 30 days."] = "ธุระเกิร์ลตรวจทุกอย่างและจองชื่อกับ DBD ชื่อที่จองมีอายุ 30 วัน";
TH["Your application is in. In the real app I file it with the Department of Business Development (DBD) and keep you posted here. This test build sends nothing."] = "ส่งคำขอแล้วค่ะ ในแอปจริงธุระเกิร์ลจะยื่นกับกรมพัฒน์ฯ และแจ้งความคืบหน้าที่นี่ เวอร์ชันทดสอบนี้ยังไม่ส่งข้อมูลจริง";

/* The sample restaurant is rebuilt each day, so its figures always run up to yesterday and agree with each other.
   An older saved copy kept stale dates and totals. Language, theme and nickname are kept. */
startDemo = (function(orig){
  return function(){
    var email = "demo@thuragirl.test", u = db.users[email], keep = null;
    if (u && u.demo && u.sample && u.demoDay !== today() && !Object.keys(u.cos || {}).length){ keep = { lang: u.lang, theme: u.theme, nick: u.nick }; delete db.users[email]; }
    orig();
    u = db.users[email]; if (u){ if (keep){ if (keep.lang) u.lang = keep.lang; if (keep.theme) u.theme = keep.theme; if (keep.nick) u.nick = keep.nick; } if (u.sample && !u.demoDay) u.demoDay = today(); save(); }
  };
})(startDemo);
(function(){ try { var d = me(); if (d && d.demo && d.sample && d.demoDay !== today() && !Object.keys(d.cos || {}).length) startDemo(); } catch (e) {} })();
