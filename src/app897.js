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
