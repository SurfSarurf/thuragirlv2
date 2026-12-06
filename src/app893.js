
/* ── HR and payroll: staff records, leave and time, pay run, bank file, HR tasks.
   Design: project files hr-payroll/ThuraGirl-HR-Payroll-Design.pdf (Chet, 29 Nov 2026).
   Labour and tax figures are research status until the CPA review. ── */
var HR_BANKS = [["KBank", "004"], ["SCB", "014"], ["Bangkok Bank", "002"], ["Krungsri", "025"], ["Krungthai", "006"], ["ttb", "011"]];
var HR_MINWAGE = 337;           /* lowest provincial daily minimum wage, 2025 (Bangkok and some provinces 400) */
var HR_KINDS = [
  ["sick", "Sick leave", "days"], ["annual", "Annual leave", "days"], ["personal", "Personal business leave", "days"],
  ["unpaid", "Unpaid leave", "days"], ["absent", "Absent without leave", "days"], ["maternity", "Maternity leave", "days"],
  ["partner", "Leave for a partner's birth", "days"], ["infant", "Infant care leave", "days"],
  ["ot", "Overtime on a working day", "hours"], ["hol", "Work on a holiday", "hours"], ["holot", "Overtime on a holiday", "hours"]];
function hrKind(k){ for (var i = 0; i < HR_KINDS.length; i++) if (HR_KINDS[i][0] === k) return HR_KINDS[i]; return HR_KINDS[0]; }
function hrPaidCap(k, set){ return { sick: 30, annual: set.annual, personal: 3, maternity: 60, partner: 15, infant: 15 }[k] || 0; }
function hrT(s){ return lang() === "th" ? T(s) : s; }
function hrId(){ return "p" + Math.random().toString(36).slice(2, 8); }

/* bring older team records up to the full staff record, and give the sample company a lived-in month */
function hrEnsure(u){
  u.team = u.team || [];
  u.team.forEach(function(p){ if (!p.id){ p.id = hrId(); } if (!p.type){ p.type = "monthly"; } if (p.rate == null) p.rate = p.pay; });
  if (!u.hr) u.hr = { set: { payDay: "last", payDayConfirmed: false, cutoff: "end", annual: 6, holidays: 13, pvd: { on: false, ee: 3, er: 3 }, bank: "KBank" }, log: [], run: {} };
  var H = u.hr; H.set.pvd = H.set.pvd || { on: false, ee: 3, er: 3 }; H.log = H.log || []; H.run = H.run || {};
  if (u.sample && !H.seeded && u.team.length){
    H.seeded = 1; H.set.pvd.on = true;
    var t = today(), m0 = t.slice(0, 8), dd = function(n){ return m0 + ("0" + Math.min(n, day(t).getDate())).slice(-2); };
    var banks = ["KBank", "SCB", "KBank", "Bangkok Bank", "KBank", "Krungthai", "SCB"];
    u.team.forEach(function(p, i){
      p.idno = p.idno || "1 1037 0" + (2310 + i * 7) + " 4" + i + " " + (i + 2) % 10; p.dob = p.dob || (1982 + i * 2) + "-0" + (1 + i % 9) + "-1" + i;
      p.start = p.start || addDays(t, -(380 + i * 140)); p.bank = p.bank || banks[i % banks.length]; p.acct = p.acct || "0" + (41 + i) + "-" + (2 + i) + "-" + (10331 + i * 1117) + "-" + i;
      p.ssoNo = p.ssoNo || p.idno; p.ly01 = p.ly01 || (i !== 5 ? "ly01-" + (i + 1) + ".jpg" : ""); p.pvd = p.pvd != null ? p.pvd : (i === 1 || i === 3);
      p.allow = p.allow != null ? p.allow : (i === 0 || i === 1 ? 2000 : 0);
    });
    u.team.push({ id: hrId(), name: "Mya Thandar", role: "Kitchen helper", type: "daily", rate: 400, pay: 400 * 26, start: addDays(t, -300), idno: "MC 482 1907", dob: "1997-04-02", bank: "KBank", acct: "052-1-44871-3",
      ssoNo: "8 9412 07731 22 4", ly01: "ly01-mya.jpg", foreign: { nat: "Myanmar", permit: "WP 6702-118843", permitExp: addDays(t, 41), visaExp: addDays(t, 41) } });
    u.team.push({ id: hrId(), name: "Kittipong Srisuk", role: "Dishwasher", type: "daily", rate: 400, pay: 400 * 26, start: addDays(t, -12), idno: "1 5099 01842 31 6", dob: "2004-09-18", bank: "", acct: "", ssoNo: "", ly01: "" });
    var T = u.team, id = function(n){ return (T.filter(function(p){ return p.name.indexOf(n) === 0; })[0] || T[0]).id; };
    H.log = [
      { id: "l1", pid: id("Suwannee"), kind: "sick", from: dd(4), days: 2, note: "Fever" },
      { id: "l2", pid: id("Anucha"), kind: "unpaid", from: dd(11), days: 1, note: "Family trip" },
      { id: "l3", pid: id("Somchai"), kind: "ot", from: dd(15), hours: 6, note: "Catering order" },
      { id: "l4", pid: id("Kanokwan"), kind: "hol", from: dd(5), hours: 8, note: "Public holiday" },
      { id: "l5", pid: id("Thanapon"), kind: "annual", from: dd(18), days: 2, note: "" },
      { id: "l6", pid: id("Mya"), kind: "ot", from: dd(16), hours: 4, note: "" }];
  }
  return H;
}

function hrPayConfirmed(u){
  if (!u.hr) return false;
  var S = u.hr.set;
  // Before confirmation was stored, 25 was the default. Any other valid saved value came from the setting.
  return S.payDayConfirmed ?? (S.payDay === "last" || (+S.payDay !== 25 && /^([1-9]|[12][0-9]|3[01])$/.test(S.payDay)));
}
function hrPayLabel(u, pd){
  var date = nice(pd);
  return hrPayConfirmed(u)
    ? L("Pay day " + date + " (public holidays unverified)", "วันจ่ายเงินเดือน " + dates(date) + " (ยังไม่ได้ตรวจสอบวันหยุดราชการ)")
    : L("Month-end preview " + date + " (public holidays unverified) · Confirm pay day in payroll settings", "วันที่ประมาณการสิ้นเดือน " + dates(date) + " (ยังไม่ได้ตรวจสอบวันหยุดราชการ) · ยืนยันวันจ่ายในการตั้งค่าเงินเดือน");
}
function hrPaySettings(){ setTab = "team"; go("settings"); }

/* pay day for a month: a set date (moved back to Friday when it falls on a weekend) or the last working day */
function hrPayDate(u, y, m){
  var H = hrEnsure(u), last = new Date(y, m + 1, 0).getDate(), d = !hrPayConfirmed(u) || H.set.payDay === "last" ? last : Math.min(+H.set.payDay, last), dt = new Date(y, m, d);
  while (dt.getDay() === 0 || dt.getDay() === 6) dt.setDate(dt.getDate() - 1);
  return iso(dt);
}
payDay = function(){ var t = day(today()); return hrPayDate(me(), t.getFullYear(), t.getMonth()); };
function hrPeriod(u, ym){
  var H = hrEnsure(u), y = +ym.slice(0, 4), m = +ym.slice(5, 7) - 1, c = H.set.cutoff;
  if (c === "end") return [iso(new Date(y, m, 1)), iso(new Date(y, m + 1, 0))];
  return [iso(new Date(y, m - 1, +c + 1)), iso(new Date(y, m, +c))];
}
function hrRun(u, ym){ var H = hrEnsure(u); var r = H.run[ym] = H.run[ym] || {}; ["bonus", "comm", "dil", "svc", "ded", "days", "hours"].forEach(function(k){ r[k] = r[k] || {}; }); return r; }
function hrTaxYear(net){ var tax = 0, lo = 0; [[150000, 0], [300000, .05], [500000, .1], [750000, .15], [1000000, .2], [2000000, .25], [5000000, .3], [1e15, .35]].forEach(function(b){ if (net > lo) tax += (Math.min(net, b[0]) - lo) * b[1]; lo = b[0]; }); return tax; }
function hrActive(p, per){ return (!p.start || p.start <= per[1]) && (!p.left || p.left >= per[0]); }

/* one person's month, from the staff record, the leave and time log and the pay run inputs */
function hrSlip(u, p, ym){
  var H = hrEnsure(u), S = H.set, per = hrPeriod(u, ym), R = hrRun(u, ym), yr = ym.slice(0, 4);
  var hourly = p.type === "monthly" ? p.rate / 30 / 8 : p.type === "daily" ? p.rate / 8 : p.rate, dayRate = p.type === "monthly" ? p.rate / 30 : p.type === "daily" ? p.rate : p.rate * 8;
  var mine = H.log.filter(function(e){ return e.pid === p.id; }), inP = mine.filter(function(e){ return e.from >= per[0] && e.from <= per[1]; });
  var lines = [], warn = [], paidLeave = 0, unpaid = 0, half = 0, leaveDays = 0, ot = 0, otH = 0, used = {};
  mine.filter(function(e){ return e.from.slice(0, 4) === yr && e.from < per[0]; }).forEach(function(e){ used[e.kind] = (used[e.kind] || 0) + (+e.days || 0); });
  inP.sort(function(a, b){ return a.from < b.from ? -1 : 1; }).forEach(function(e){
    var K = hrKind(e.kind);
    if (K[2] === "hours"){
      var mult = e.kind === "ot" ? 1.5 : e.kind === "holot" ? 3 : p.type === "monthly" ? 1 : 2, amt = Math.round(e.hours * hourly * mult);
      ot += amt; otH += +e.hours || 0; var hr = money(Math.round(hourly * 100) / 100); lines.push([L(K[1] + ", " + e.hours + " h × " + hr + " × " + mult, hrT(K[1]) + " " + e.hours + " ชม. × " + hr + " × " + mult), amt]); return;
    }
    var n = +e.days || 0; leaveDays += n;
    if (e.kind === "unpaid" || e.kind === "absent"){ unpaid += n; return; }
    var cap = hrPaidCap(e.kind, S) - (used[e.kind] || 0), paid = Math.max(0, Math.min(n, cap)); used[e.kind] = (used[e.kind] || 0) + n;
    if (e.kind === "annual" && p.start && diffDays(per[1], p.start) < 365){ paid = 0; warn.push(L("Annual leave before one year of work is unpaid unless the company allows it", "ลาพักร้อนก่อนทำงานครบ 1 ปี ไม่ได้รับค่าจ้าง เว้นแต่บริษัทอนุญาต")); }
    if (e.kind === "infant"){ half += paid; } else paidLeave += paid;
    unpaid += n - paid;
    if (n - paid > 0) warn.push(L(K[1] + ": " + (n - paid) + " day(s) over the paid limit, unpaid", hrT(K[1]) + ": เกินสิทธิ์ที่ได้ค่าจ้าง " + (n - paid) + " วัน ไม่ได้รับค่าจ้าง"));
  });
  var base;
  if (p.type === "monthly"){
    base = p.rate; lines.unshift([L("Salary", "เงินเดือน"), base]);
    if (unpaid){ lines.push([L("Unpaid days, " + unpaid + " × " + money(dayRate), "วันที่ไม่ได้รับค่าจ้าง " + unpaid + " × " + money(dayRate)), -Math.round(unpaid * dayRate)]); base -= Math.round(unpaid * dayRate); }
    if (half){ lines.push([L("Infant care leave at half pay, " + half + " day(s)", "ลาดูแลทารก รับค่าจ้างครึ่งหนึ่ง " + half + " วัน"), -Math.round(half * dayRate / 2)]); base -= Math.round(half * dayRate / 2); }
  } else {
    var std = p.type === "daily" ? 26 : (+p.hours || 120);
    var worked = p.type === "daily" ? (R.days[p.id] != null ? +R.days[p.id] : Math.max(0, std - leaveDays)) : (R.hours[p.id] != null ? +R.hours[p.id] : Math.max(0, std - leaveDays * 8));
    base = Math.round(worked * p.rate); lines.unshift([p.type === "daily" ? L("Days worked, " + worked + " × " + money(p.rate), "วันทำงาน " + worked + " × " + money(p.rate)) : L("Hours worked, " + worked + " × " + money(p.rate), "ชั่วโมงทำงาน " + worked + " × " + money(p.rate)), base]);
    if (paidLeave + half){ var pl = Math.round((paidLeave + half / 2) * dayRate); lines.push([L("Paid leave, " + (paidLeave + half) + " day(s)", "ลาโดยได้รับค่าจ้าง " + (paidLeave + half) + " วัน"), pl]); base += pl; }
    if (p.type === "daily" && p.rate < HR_MINWAGE) warn.push(L("Below the lowest minimum wage (฿" + HR_MINWAGE + " a day). Check the province's rate", "ต่ำกว่าค่าแรงขั้นต่ำต่ำสุด (" + HR_MINWAGE + " บาทต่อวัน) ตรวจอัตราของจังหวัด"));
    if (p.type === "hourly" && p.rate * 8 < HR_MINWAGE) warn.push(L("Below the lowest minimum wage per hour. Check the province's rate", "ต่ำกว่าค่าแรงขั้นต่ำรายชั่วโมง ตรวจอัตราของจังหวัด"));
  }
  if (!hrActive(p, per)) base = 0;
  var allow = +p.allow || 0; if (allow) lines.push([L("Fixed allowance", "ค่าตอบแทนประจำ"), allow]);
  var bonus = 0; [["bonus", "Bonus", "โบนัส"], ["comm", "Commission", "ค่าคอมมิชชัน"], ["dil", "Diligence allowance", "เบี้ยขยัน"], ["svc", "Service charge", "เซอร์วิสชาร์จ"]].forEach(function(x){ var v = +R[x[0]][p.id] || 0; if (v){ lines.push([L(x[1], x[2]), v]); bonus += v; } });
  if (otH > 36 * 4) warn.push(L("More than 36 hours of overtime and holiday work a week on average", "ทำงานล่วงเวลาและวันหยุดเฉลี่ยเกิน 36 ชั่วโมงต่อสัปดาห์"));
  var regular = base + allow, irregular = ot + bonus, gross = regular + irregular;
  var insured = u.setup.sso !== "No" && p.sso !== "no" && !p.dir;
  var sso = insured && regular > 0 ? Math.round(Math.min(Math.max(regular, 1650), 17500) * 0.05) : 0;
  var inFund = S.pvd.on && p.pvd, pvdEe = inFund ? Math.round(base * S.pvd.ee / 100) : 0, pvdEr = inFund ? Math.round(base * Math.max(S.pvd.er, S.pvd.ee) / 100) : 0;
  var A = regular * 12, taxable = function(x){ return Math.max(0, x - Math.min(x * 0.5, 100000) - 60000 - Math.min(sso * 12, 10500) - Math.min(pvdEe * 12, x * 0.15)); };
  var taxReg = hrTaxYear(taxable(A)) / 12, taxIrr = irregular ? hrTaxYear(taxable(A + irregular)) - hrTaxYear(taxable(A)) : 0, tax = Math.round(taxReg + taxIrr);
  var ded = +R.ded[p.id] || 0;
  if (!p.bank || !p.acct) warn.push(L("No bank account, so not in the bank file", "ยังไม่มีบัญชีธนาคาร จึงไม่อยู่ในไฟล์โอนเงิน"));
  if (!p.ly01) warn.push(L("Tax form photo missing, so tax uses the standard allowances", "ยังไม่มีรูปแบบฟอร์มลดหย่อนภาษี ภาษีจึงคิดจากค่าลดหย่อนพื้นฐาน"));
  return { p: p, lines: lines, gross: gross, regular: regular, ot: ot, bonus: bonus, sso: sso, tax: tax, pvd: pvdEe, pvdEr: pvdEr, ded: ded, net: gross - sso - tax - pvdEe - ded, warn: warn, leave: inP, active: hrActive(p, per) };
}
payRun = function(u, ym){
  ym = ym || payKey(); var r = { gross: 0, sso: 0, tax: 0, pvd: 0, pvdEr: 0, ded: 0, net: 0, rows: [], ym: ym };
  hrEnsure(u); var per = hrPeriod(u, ym);
  (u.team || []).filter(function(p){ return hrActive(p, per); }).forEach(function(p){ var s = hrSlip(u, p, ym); r.rows.push(s); ["gross", "sso", "tax", "pvd", "pvdEr", "ded", "net"].forEach(function(k){ r[k] += s[k]; }); });
  return r;
};
function hrBalances(u, p){
  var H = hrEnsure(u), yr = today().slice(0, 4), used = {};
  H.log.forEach(function(e){ if (e.pid === p.id && e.from.slice(0, 4) === yr && e.days) used[e.kind] = (used[e.kind] || 0) + +e.days; });
  var annual = p.start && diffDays(today(), p.start) >= 365 ? H.set.annual : 0;
  return [["Sick leave", used.sick || 0, 30], ["Annual leave", used.annual || 0, annual], ["Personal business leave", used.personal || 0, 3]];
}
function payLabel(p){ return p.type === "daily" ? L(baht(p.rate) + " a day", baht(p.rate) + " ต่อวัน") : p.type === "hourly" ? L(baht(p.rate) + " an hour", baht(p.rate) + " ต่อชั่วโมง") : L(baht(p.rate) + " a month", baht(p.rate) + " ต่อเดือน"); }
function hrFile(accept, fn){ var f = el("input"); f.type = "file"; f.accept = accept; f.hidden = true; document.body.appendChild(f); f.addEventListener("change", function(){ if (f.files[0]) fn(f.files[0]); f.remove(); }); f.click(); }
function hrDownload(name, text, type){ var url = URL.createObjectURL(new Blob(["﻿" + text], { type: type || "text/csv" })), a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(url); }, 30000); }

/* ── Settings › Team ── */
teamCard = function(u, root){
  var H = hrEnsure(u), c = card(L("Staff", "พนักงาน")), R = payRun(u), pd = payDay();
  if (!u.team.length || tab !== "team") c.appendChild(el("p", "st-p", u.team.length ? L(R.rows.length + " people", R.rows.length + " คน") + " · " + hrPayLabel(u, pd) + " · " + L(baht(R.gross) + " this month before deductions", "เดือนนี้ " + baht(R.gross) + " ก่อนหักต่าง ๆ")
    : L("Add the people you pay. ThuraGirl works out leave, overtime, social security, tax and provident fund, and asks you to approve before pay day.", "เพิ่มคนที่คุณจ่ายเงินให้ ธุระเกิร์ลคิดวันลา โอที ประกันสังคม ภาษี และกองทุนสำรองเลี้ยงชีพให้ แล้วให้คุณอนุมัติก่อนวันจ่าย")));
  var rows = el("div", "ob-rows");
  u.team.forEach(function(p){
    var r = el("div", "ob-row tm"); r.appendChild(el("span", "ob-av", initials(p.name)));
    var t = el("div", "tx"); var nb = el("b", "", p.name); nb.setAttribute("data-noi18n", ""); t.appendChild(nb);
    t.appendChild(el("span", "", (p.role || "Staff") + " · " + payLabel(p)));
    var tags = el("div", "hrtags"), tg = function(txt, cls){ tags.appendChild(el("span", "hrtag " + (cls || ""), txt)); };
    if (p.left) tg(L("Leaving " + nice(p.left), "ออก " + dates(nice(p.left))), "warn");
    if (p.foreign) tg(L("Work permit", "ใบอนุญาตทำงาน"), p.foreign.permitExp && diffDays(p.foreign.permitExp, today()) <= 60 ? "warn" : "");
    if (p.start && diffDays(today(), p.start) <= 30 && !p.ssoNo && p.sso !== "no" && !p.dir) tg(L("Register for social security", "ต้องขึ้นทะเบียนประกันสังคม"), "warn");
    if (!p.ly01) tg(L("Tax form photo needed", "ต้องถ่ายรูปแบบฟอร์มลดหย่อน"));
    if (!p.acct) tg(L("No bank account", "ยังไม่มีบัญชีธนาคาร"));
    if (tags.children.length) t.appendChild(tags);
    r.appendChild(t); r.appendChild(btn("pill soft act", "Edit", function(){ editPerson(u, p); })); rows.appendChild(r);
  });
  c.appendChild(rows);
  var ch = el("div", "chips");
  ch.appendChild(btn("pill soft act", "Add a person", function(){ editPerson(u, null); }, "i-plus"));
  ch.appendChild(btn("pill soft act", "Add from Excel", openImport));
  if (u.team.length && tab !== "team"){ ch.appendChild(btn("pill soft act", "Log leave or time", function(){ openLog(); })); ch.appendChild(btn("pill acc", "See this month's payroll", openPayroll)); }
  c.appendChild(ch); root.appendChild(c);
  if (u.team.length) timeCard(u, root);
};
var hrLogAll = false;
function timeCard(u, root){
  var H = hrEnsure(u), per = hrPeriod(u, payKey()), c = card("Leave and time this month"), list = H.log.filter(function(e){ return e.from >= per[0] && e.from <= per[1]; }).sort(function(a, b){ return a.from < b.from ? -1 : 1; });
  c.appendChild(el("p", "st-p", L("Everyone is counted as working their normal days. Log only what was different: leave, absences, overtime, holiday work.", "ทุกคนนับว่ามาทำงานตามปกติ บันทึกเฉพาะที่ต่างไป เช่น วันลา ขาดงาน โอที หรือทำงานวันหยุด")));
  var rows = el("div", "ob-rows");
  /* the three latest show; the rest are one tap away */
  list = list.filter(function(e){ return u.team.some(function(x){ return x.id === e.pid; }); });
  var all = list.length, few = all > 4 && !hrLogAll;
  list.forEach(function(e){
    var p = u.team.filter(function(x){ return x.id === e.pid; })[0]; if (!p) return; var K = hrKind(e.kind);
    var r = el("div", "ob-row"), t = el("div", "tx"), nb = el("b", "", p.name); nb.setAttribute("data-noi18n", ""); t.appendChild(nb);
    t.appendChild(el("span", "", hrT(K[1]) + " · " + (K[2] === "hours" ? L(e.hours + " h", e.hours + " ชม.") : L(e.days + (e.days == 1 ? " day" : " days"), e.days + " วัน")) + " · " + (lang() === "th" ? dates(nice(e.from)) : nice(e.from)) + (e.note ? " · " + hrT(e.note) : "")));
    r.appendChild(t); r.appendChild(btn("pill soft act", "Remove", function(){ H.log = H.log.filter(function(x){ return x !== e; }); save(); hrRe(); })); rows.appendChild(r);
  });
  /* opens and closes in place: the page is not redrawn, so it does not move */
  var lr = [].slice.call(rows.children), lpaint = function(){ var f = all > 4 && !hrLogAll; lr.forEach(function(r, i){ r.hidden = f && i < lr.length - 3; }); };
  lpaint();
  if (!list.length) rows.appendChild(el("p", "tnote", L("Nothing logged this month.", "เดือนนี้ยังไม่มีรายการ")));
  c.appendChild(rows);
  if (all > 4){ var mo = el("button", "alt hr-more", few ? L("See all " + all, "ดูทั้งหมด " + all + " รายการ") : L("Show fewer", "แสดงน้อยลง")); mo.type = "button"; mo.setAttribute("data-noi18n", ""); mo.addEventListener("click", function(){ var y = mo.getBoundingClientRect().top; hrLogAll = !hrLogAll; lpaint(); mo.textContent = hrLogAll ? L("Show fewer", "แสดงน้อยลง") : L("See all " + all, "ดูทั้งหมด " + all + " รายการ"); mo.setAttribute("aria-expanded", String(hrLogAll)); if (!hrLogAll) window.scrollBy(0, mo.getBoundingClientRect().top - y); }); mo.setAttribute("aria-expanded", String(!few)); c.appendChild(mo); }
  var ch = el("div", "chips duo"); ch.appendChild(btn("pill soft act", "Log leave or time", function(){ openLog(); })); ch.appendChild(btn("pill soft act", "Upload time clock file", openClock));
  c.appendChild(ch); root.appendChild(c);
}
function paySetCard(u, root){
  var H = hrEnsure(u), S = H.set, c = card("Payroll settings"), g = el("div", "fgrid");
  var days = [["", L("Choose a pay day", "เลือกวันจ่ายเงินเดือน")], ["last", L("Last day of the month", "วันสุดท้ายของเดือน")]]; for (var i = 1; i <= 31; i++) days.push([String(i), L("Day " + i + " of the month", "วันที่ " + i + " ของเดือน")]);
  var f1 = fld("Pay day", hrPayConfirmed(u) ? S.payDay : "", { options: days, on: function(v){ if (!v) return; S.payDay = v; S.payDayConfirmed = true; save(); hrRe(); toast(L("Pay day saved", "บันทึกวันจ่ายแล้ว")); } }); $("option", f1).disabled = true; g.appendChild(f1);
  g.appendChild(fld("Cut-off for leave and overtime", S.cutoff, { options: [["end", L("End of the month", "สิ้นเดือน")], ["15", L("15th", "วันที่ 15")], ["20", L("20th", "วันที่ 20")], ["25", L("25th", "วันที่ 25")]], on: function(v){ S.cutoff = v; save(); toast("Saved"); } }));
  g.appendChild(fld("Annual leave days a year", S.annual, { mode: "numeric", on: function(v, inp){ inp.value = v.replace(/\D/g, ""); var n = +inp.value; if (n < 6) return L("The law asks for at least 6", "กฎหมายกำหนดอย่างน้อย 6 วัน"); S.annual = n; save(); return ""; } }));
  g.appendChild(fld("Paid public holidays a year", S.holidays, { mode: "numeric", on: function(v, inp){ inp.value = v.replace(/\D/g, ""); var n = +inp.value; if (n < 13) return L("The law asks for at least 13", "กฎหมายกำหนดอย่างน้อย 13 วัน"); S.holidays = n; save(); return ""; } }));
  g.appendChild(fld("Bank for the payroll file", S.bank, { options: HR_BANKS.map(function(b){ return [b[0], b[0]]; }), on: function(v){ S.bank = v; save(); toast("Saved"); } }));
  c.appendChild(g);
  c.appendChild(qrow("Provident fund", L("Staff put in 2% to 15%; the company puts in at least the same", "พนักงานสะสม 2% ถึง 15% บริษัทสมทบไม่น้อยกว่าพนักงาน"), ["Yes", "No"], S.pvd.on ? "Yes" : "No", function(v){ S.pvd.on = v === "Yes"; save(); hrRe(); }));
  if (S.pvd.on){
    var g2 = el("div", "fgrid");
    g2.appendChild(fld("Staff rate", S.pvd.ee, { suffix: "%", mode: "numeric", on: function(v, inp){ inp.value = v.replace(/\D/g, ""); var n = +inp.value; if (n < 2 || n > 15) return L("Between 2 and 15", "ระหว่าง 2 ถึง 15"); S.pvd.ee = n; save(); return ""; } }));
    g2.appendChild(fld("Company rate", S.pvd.er, { suffix: "%", mode: "numeric", on: function(v, inp){ inp.value = v.replace(/\D/g, ""); var n = +inp.value; if (n < S.pvd.ee) return L("At least the staff rate", "ไม่น้อยกว่าอัตราของพนักงาน"); S.pvd.er = n; save(); return ""; } }));
    c.appendChild(g2);
  }
  c.appendChild(el("p", "tnote", L("Pay is worked out for each pay period up to the cut-off. Leave and overtime after the cut-off go into next month's pay. The pay run is ready 5 days before pay day. In a shorter month, day 29, 30 or 31 means the last day. If pay day falls on a weekend, staff are paid on the Friday before.", "เงินเดือนคิดตามรอบถึงวันตัดรอบ วันลาและโอทีหลังวันตัดรอบไปรวมกับเดือนถัดไป รอบเงินเดือนพร้อมก่อนวันจ่าย 5 วัน เดือนที่สั้นกว่า วันที่ 29, 30 หรือ 31 หมายถึงวันสุดท้ายของเดือน ถ้าวันจ่ายตรงกับเสาร์อาทิตย์ จะจ่ายวันศุกร์ก่อนหน้า")));
  root.appendChild(c);
}

/* ── add or edit a person: entered by the owner, as light as possible ── */
editPerson = function(u, p){
  hrEnsure(u); var isNew = !p, S = u.hr.set;
  var d = JSON.parse(JSON.stringify(p || { id: hrId(), name: "", role: "", type: "monthly", rate: "", allow: "", start: today(), idno: "", dob: "", bank: S.bank, acct: "", sso: "yes", ssoNo: "", pvd: false, ly01: "", left: "" }));
  var b = openGS("Team", isNew ? "Add a person" : d.name, isNew ? L("About two minutes. Only the first part is needed today.", "ใช้เวลาประมาณสองนาที วันนี้กรอกแค่ส่วนแรกก็พอ") : ""), go2, rateF;
  b.setAttribute("data-noi18n", "");
  var sync = function(){ go2.disabled = !(String(d.name).trim() && num(d.rate) > 0); };
  var redraw = function(){ var y = $(".shB-card", $("#gs")).scrollTop; editPersonBody(); $(".shB-card", $("#gs")).scrollTop = y; };
  function sec(t){ b.appendChild(el("h4", "hrsec", t)); }
  function editPersonBody(){
    b.textContent = "";
    var scan = el("div", "hrscan"); scan.appendChild(el("b", "", L("Snap the ID card or passport", "ถ่ายรูปบัตรประชาชนหรือพาสปอร์ต")));
    scan.appendChild(el("span", "", L("Fills the name, ID number and date of birth. You check them.", "กรอกชื่อ เลขบัตร และวันเกิดให้ คุณแค่ตรวจทาน")));
    scan.appendChild(btn("pill soft act", L("Take or choose a photo", "ถ่ายหรือเลือกรูป"), function(){ hrFile("image/*,application/pdf", function(){
      if (!d.name) d.name = "Pranee Khamsuk"; if (!d.idno) d.idno = "1 1020 03317 54 2"; if (!d.dob) d.dob = "1999-02-14";
      redraw(); sync(); toast(L("Card read. In this test build sample details are filled in.", "อ่านบัตรแล้ว ในเวอร์ชันทดสอบจะกรอกข้อมูลตัวอย่างให้")); }); }, "i-up"));
    b.appendChild(scan);
    sec(L("Who and what job", "ข้อมูลและงาน"));
    var g = el("div", "fgrid");
    g.appendChild(fld(L("Full name", "ชื่อ-นามสกุล"), d.name, { on: function(v){ d.name = v; sync(); } }));
    g.appendChild(fld(L("Thai ID or passport", "เลขบัตรประชาชนหรือพาสปอร์ต"), d.idno, { on: function(v){ d.idno = v; } }));
    g.appendChild(fld(L("Job", "ตำแหน่ง"), d.role, { ph: "Head chef", on: function(v){ d.role = v; } }));
    g.appendChild(fld(L("Start date", "วันเริ่มงาน"), d.start, { type: "date", on: function(v){ d.start = v; } }));
    b.appendChild(g);
    sec(L("Pay", "ค่าจ้าง"));
    var row = el("div", "frow"); row.appendChild(el("b", "", L("Paid by", "จ่ายแบบ")));
    var lab = { monthly: L("Month", "รายเดือน"), daily: L("Day", "รายวัน"), hourly: L("Hour", "รายชั่วโมง") }, back = {}; Object.keys(lab).forEach(function(k){ back[lab[k]] = k; });
    var sg = seg([lab.monthly, lab.daily, lab.hourly], lab[d.type], function(v){ d.type = back[v]; redraw(); }); sg.classList.add("on-soft"); row.appendChild(sg); b.appendChild(row);
    var g2 = el("div", "fgrid");
    g2.appendChild(fld(d.type === "daily" ? L("Daily wage", "ค่าจ้างรายวัน") : d.type === "hourly" ? L("Hourly rate", "ค่าจ้างรายชั่วโมง") : L("Monthly salary", "เงินเดือน"), d.rate, { prefix: "฿", mode: "decimal", on: function(v, inp){ inp.value = v.replace(/[^\d.]/g, ""); d.rate = inp.value; sync(); return d.type === "daily" && num(d.rate) > 0 && num(d.rate) < HR_MINWAGE ? L("Below the lowest minimum wage (฿" + HR_MINWAGE + ")", "ต่ำกว่าค่าแรงขั้นต่ำต่ำสุด (" + HR_MINWAGE + " บาท)") : ""; } }));
    if (d.type === "hourly") g2.appendChild(fld(L("Usual hours a month", "ชั่วโมงปกติต่อเดือน"), d.hours || 120, { mode: "numeric", on: function(v, inp){ inp.value = v.replace(/\D/g, ""); d.hours = +inp.value; } }));
    g2.appendChild(fld(L("Fixed allowance a month", "ค่าตอบแทนประจำต่อเดือน"), d.allow, { prefix: "฿", mode: "decimal", ph: "0", on: function(v, inp){ inp.value = v.replace(/[^\d.]/g, ""); d.allow = inp.value; } }));
    g2.appendChild(fld(L("Bank", "ธนาคาร"), d.bank || S.bank, { options: HR_BANKS.map(function(x){ return [x[0], x[0]]; }).concat([["PromptPay", "PromptPay"]]), on: function(v){ d.bank = v; } }));
    g2.appendChild(fld(L("Account number or PromptPay", "เลขบัญชีหรือพร้อมเพย์"), d.acct, { mode: "numeric", on: function(v){ d.acct = v; } }));
    b.appendChild(g2);
    sec(L("Can come later", "กรอกทีหลังได้"));
    b.appendChild(qrow(L("Social security", "ประกันสังคม"), L("Directors who are not employees are not insured", "กรรมการที่ไม่ใช่ลูกจ้างไม่ต้องเข้าประกันสังคม"), [L("Insured", "เข้าประกัน"), L("Not insured", "ไม่เข้าประกัน")], d.sso === "no" ? L("Not insured", "ไม่เข้าประกัน") : L("Insured", "เข้าประกัน"), function(v){ d.sso = v === L("Insured", "เข้าประกัน") ? "yes" : "no"; redraw(); }));
    var g3 = el("div", "fgrid");
    if (d.sso !== "no") g3.appendChild(fld(L("Social security number", "เลขประกันสังคม"), d.ssoNo, { ph: L("After registering", "หลังขึ้นทะเบียน"), on: function(v){ d.ssoNo = v; } }));
    g3.appendChild(fld(L("Date of birth", "วันเกิด"), d.dob, { type: "date", on: function(v){ d.dob = v; } }));
    b.appendChild(g3);
    if (S.pvd.on) b.appendChild(qrow(L("Provident fund member", "สมาชิกกองทุนสำรองเลี้ยงชีพ"), L("Staff " + S.pvd.ee + "%, company " + Math.max(S.pvd.er, S.pvd.ee) + "%", "พนักงาน " + S.pvd.ee + "% บริษัท " + Math.max(S.pvd.er, S.pvd.ee) + "%"), [L("Yes", "ใช่"), L("No", "ไม่ใช่")], d.pvd ? L("Yes", "ใช่") : L("No", "ไม่ใช่"), function(v){ d.pvd = v === L("Yes", "ใช่"); }));
    var ly = el("div", "ob-row"), lt = el("div", "tx"); lt.appendChild(el("b", "", L("Tax allowance form", "แบบฟอร์มลดหย่อนภาษี")));
    lt.appendChild(el("span", "", d.ly01 ? L("Photo added. Your CPA partner enters the allowances.", "แนบรูปแล้ว ผู้สอบบัญชีจะกรอกค่าลดหย่อนให้") : L("The paper form staff sign to claim tax allowances (ล.ย.01). A photo is enough.", "แบบฟอร์มกระดาษที่พนักงานเซ็นเพื่อขอลดหย่อนภาษี (ล.ย.01) ถ่ายรูปมาก็พอ"))); ly.appendChild(lt);
    ly.appendChild(btn("pill soft act", d.ly01 ? L("Replace", "เปลี่ยนรูป") : L("Add photo", "แนบรูป"), function(){ hrFile("image/*,application/pdf", function(f){ d.ly01 = f.name; redraw(); }); })); b.appendChild(ly);
    b.appendChild(qrow(L("Foreign worker", "แรงงานต่างด้าว"), L("Reminders before the work permit and visa run out", "เตือนก่อนใบอนุญาตทำงานและวีซ่าหมดอายุ"), [L("No", "ไม่ใช่"), L("Yes", "ใช่")], d.foreign ? L("Yes", "ใช่") : L("No", "ไม่ใช่"), function(v){ d.foreign = v === L("Yes", "ใช่") ? (d.foreign || { nat: "", permit: "", permitExp: "", visaExp: "" }) : null; redraw(); }));
    if (d.foreign){
      var g4 = el("div", "fgrid");
      g4.appendChild(fld(L("Nationality", "สัญชาติ"), d.foreign.nat, { on: function(v){ d.foreign.nat = v; } }));
      g4.appendChild(fld(L("Work permit number", "เลขใบอนุญาตทำงาน"), d.foreign.permit, { on: function(v){ d.foreign.permit = v; } }));
      g4.appendChild(fld(L("Work permit ends", "ใบอนุญาตทำงานหมดอายุ"), d.foreign.permitExp, { type: "date", on: function(v){ d.foreign.permitExp = v; } }));
      g4.appendChild(fld(L("Visa ends", "วีซ่าหมดอายุ"), d.foreign.visaExp, { type: "date", on: function(v){ d.foreign.visaExp = v; } }));
      b.appendChild(g4);
    }
    if (!isNew){
      sec(L("Leave this year", "วันลาปีนี้"));
      var bl = el("div", "hrbal");
      hrBalances(u, d).forEach(function(x){ var k = el("div", "hrb"); k.appendChild(el("b", "num", x[2] ? Math.max(0, x[2] - x[1]) + "/" + x[2] : "0")); k.appendChild(el("span", "", hrT(x[0]) + (x[2] ? "" : L(" (after 1 year)", " (หลังทำงานครบ 1 ปี)")))); bl.appendChild(k); });
      b.appendChild(bl); b.appendChild(el("p", "tnote", L("Days left / days a year with pay.", "วันที่เหลือ / วันที่ได้ค่าจ้างต่อปี")));
      sec(L("Leaving", "ลาออก"));
      var g5 = el("div", "fgrid"); g5.appendChild(fld(L("Last day of work", "วันทำงานวันสุดท้าย"), d.left, { type: "date", on: function(v){ d.left = v; } })); b.appendChild(g5);
      b.appendChild(el("p", "tnote", L("ThuraGirl adds the Social Security report as a task, and sends severance to your CPA partner to work out.", "ธุระเกิร์ลจะเพิ่มงานแจ้งออกกับประกันสังคม และส่งเรื่องค่าชดเชยให้ผู้สอบบัญชีคำนวณ")));
    }
    var left = isNew ? btn("pill soft", L("Cancel", "ยกเลิก"), closeGS) : btn("pill soft danger", L("Remove", "ลบ"), function(){ if (left.getAttribute("data-arm")){ u.team = u.team.filter(function(x){ return x.id !== d.id; }); save(); closeGS(); hrRe(); } else { left.setAttribute("data-arm", "1"); left.textContent = L("Tap again to remove", "แตะอีกครั้งเพื่อลบ"); } });
    go2 = btn("pill acc", isNew ? L("Add", "เพิ่ม") : L("Save", "บันทึก"), function(){
      d.name = d.name.trim(); d.role = (d.role || "").trim() || "Staff"; d.rate = Math.round(num(d.rate) * 100) / 100; d.allow = num(d.allow) || 0;
      d.pay = d.type === "monthly" ? d.rate : d.type === "daily" ? d.rate * 26 : d.rate * (d.hours || 120);
      if (isNew) u.team.push(d); else u.team = u.team.map(function(x){ return x.id === d.id ? d : x; });
      save(); closeGS(); hrRe(); toast(isNew ? L(d.name + " added", "เพิ่ม " + d.name + " แล้ว") : L("Saved", "บันทึกแล้ว"));
    });
    b.appendChild(foot(left, go2)); sync();
  }
  editPersonBody();
};

/* ── log leave, absence or time ── */
function openLog(pid){
  var u = me(), H = hrEnsure(u), d = { pid: pid || u.team[0].id, kind: "sick", from: today(), days: "1", hours: "2", note: "" };
  var b = openGS("Team", L("Log leave or time", "บันทึกวันลาหรือเวลาทำงาน"), L("Only what was different from a normal day", "เฉพาะที่ต่างจากวันปกติ")), go2;
  b.setAttribute("data-noi18n", "");
  function body(){
    b.textContent = ""; var g = el("div", "fgrid"), K = hrKind(d.kind);
    g.appendChild(fld(L("Person", "พนักงาน"), d.pid, { options: u.team.filter(function(p){ return !p.left || p.left >= today(); }).map(function(p){ return [p.id, p.name]; }), on: function(v){ d.pid = v; body(); } }));
    g.appendChild(fld(L("What", "ประเภท"), d.kind, { options: HR_KINDS.map(function(k){ return [k[0], hrT(k[1])]; }), on: function(v){ d.kind = v; body(); } }));
    g.appendChild(fld(K[2] === "hours" ? L("Date", "วันที่") : L("First day", "วันแรก"), d.from, { type: "date", on: function(v){ d.from = v; } }));
    if (K[2] === "hours") g.appendChild(fld(L("Hours", "จำนวนชั่วโมง"), d.hours, { mode: "decimal", on: function(v, inp){ inp.value = v.replace(/[^\d.]/g, ""); d.hours = inp.value; go2.disabled = !(num(d.hours) > 0); } }));
    else g.appendChild(fld(L("Working days", "จำนวนวันทำงาน"), d.days, { mode: "decimal", on: function(v, inp){ inp.value = v.replace(/[^\d.]/g, ""); d.days = inp.value; go2.disabled = !(num(d.days) > 0); } }));
    g.appendChild(fld(L("Note", "หมายเหตุ"), d.note, { wide: 1, ph: L("Optional", "ไม่บังคับ"), on: function(v){ d.note = v; } }));
    b.appendChild(g);
    var p = u.team.filter(function(x){ return x.id === d.pid; })[0], hint = {
      sick: L("Paid up to 30 working days a year. A medical certificate can be asked for 3 days or more.", "ได้ค่าจ้างไม่เกิน 30 วันทำงานต่อปี ลาตั้งแต่ 3 วันขอใบรับรองแพทย์ได้"),
      annual: L("Paid. At least 6 days a year after one year of work.", "ได้ค่าจ้าง อย่างน้อยปีละ 6 วัน หลังทำงานครบ 1 ปี"),
      personal: L("Paid, at least 3 working days a year.", "ได้ค่าจ้าง อย่างน้อยปีละ 3 วันทำงาน"),
      unpaid: L("No pay for these days.", "ไม่ได้รับค่าจ้างในวันเหล่านี้"), absent: L("No pay for these days.", "ไม่ได้รับค่าจ้างในวันเหล่านี้"),
      maternity: L("Up to 120 days. The company pays the first 60; Social Security pays a benefit for part of the rest.", "ลาได้ไม่เกิน 120 วัน บริษัทจ่าย 60 วันแรก ส่วนที่เหลือประกันสังคมจ่ายเงินสงเคราะห์บางส่วน"),
      partner: L("Up to 15 days with full pay, within 90 days of the birth.", "ลาได้ไม่เกิน 15 วัน ได้ค่าจ้างเต็ม ภายใน 90 วันหลังคลอด"),
      infant: L("Up to 15 days after maternity leave when the baby needs care, at half pay. Needs a medical certificate.", "ลาได้ไม่เกิน 15 วันต่อจากลาคลอด เมื่อทารกต้องได้รับการดูแล ได้ค่าจ้างครึ่งหนึ่ง ต้องมีใบรับรองแพทย์"),
      ot: L("1.5 times the hourly rate.", "1.5 เท่าของค่าจ้างต่อชั่วโมง"), holot: L("3 times the hourly rate.", "3 เท่าของค่าจ้างต่อชั่วโมง"),
      hol: p && p.type === "monthly" ? L("Monthly staff get 1 times the hourly rate on top of their salary.", "พนักงานรายเดือนได้เพิ่ม 1 เท่าของค่าจ้างต่อชั่วโมง") : L("Daily and hourly staff get 2 times the hourly rate.", "พนักงานรายวันและรายชั่วโมงได้ 2 เท่าของค่าจ้างต่อชั่วโมง") }[d.kind];
    b.appendChild(el("p", "tnote", hint));
    go2 = btn("pill acc", L("Save", "บันทึก"), function(){
      var e = { id: "l" + Date.now().toString(36), pid: d.pid, kind: d.kind, from: d.from, note: d.note.trim() }; if (K[2] === "hours") e.hours = num(d.hours); else e.days = num(d.days);
      H.log.push(e); save(); closeGS(); hrRe(); toast(L("Logged. It's in this month's pay run.", "บันทึกแล้ว รวมอยู่ในเงินเดือนเดือนนี้"));
    });
    b.appendChild(foot(btn("pill soft", L("Cancel", "ยกเลิก"), closeGS), go2));
  }
  body();
}

/* ── time clock file: name, date, clock in, clock out ── */
function openClock(){
  var u = me(), H = hrEnsure(u), b = openGS("Team", L("Upload a time clock file", "อัปโหลดไฟล์เครื่องสแกนเวลา"), L("CSV from a fingerprint or face scanner", "ไฟล์ CSV จากเครื่องสแกนนิ้วหรือใบหน้า"));
  b.setAttribute("data-noi18n", "");
  b.appendChild(el("p", "st-p", L("One row per clock-in: name, date, time in, time out. ThuraGirl counts days worked for daily staff, and hours past 8 a day (after a 1-hour break) as overtime.", "หนึ่งแถวต่อการสแกนหนึ่งครั้ง: ชื่อ วันที่ เวลาเข้า เวลาออก ธุระเกิร์ลนับวันทำงานของพนักงานรายวัน และนับชั่วโมงที่เกิน 8 ชั่วโมงต่อวัน (หลังหักพัก 1 ชั่วโมง) เป็นโอที")));
  var ch = el("div", "chips");
  ch.appendChild(btn("pill soft act", L("Download a sample file", "ดาวน์โหลดไฟล์ตัวอย่าง"), function(){
    var t = today().slice(0, 8), rows = ["Name,Date,In,Out"]; u.team.slice(0, 3).forEach(function(p){ for (var i = 1; i <= 5; i++) rows.push(p.name + "," + t + ("0" + i).slice(-2) + ",08:00," + (i === 3 ? "19:30" : "17:00")); });
    hrDownload("time-clock-sample.csv", rows.join("\n")); }));
  ch.appendChild(btn("pill acc", L("Choose the file", "เลือกไฟล์"), function(){ hrFile(".csv,text/csv", function(f){ f.text().then(function(txt){
    var per = hrPeriod(u, payKey()), R = hrRun(u, payKey()), seen = {}, ot = {}, n = 0, miss = [];
    txt.replace(/^﻿/, "").split(/\r?\n/).slice(1).forEach(function(line){
      var c = line.split(","); if (c.length < 4) return; var p = u.team.filter(function(x){ return x.name.toLowerCase() === c[0].trim().toLowerCase(); })[0];
      if (!p){ if (c[0].trim() && miss.indexOf(c[0].trim()) < 0) miss.push(c[0].trim()); return; }
      var dt = c[1].trim(); if (dt < per[0] || dt > per[1]) return;
      var tm = function(s){ var m = s.trim().match(/(\d{1,2}):(\d{2})/); return m ? +m[1] + m[2] / 60 : NaN; }, h = tm(c[3]) - tm(c[2]); if (!(h > 0)) return;
      seen[p.id] = seen[p.id] || {}; seen[p.id][dt] = 1; var w = h > 5 ? h - 1 : h; if (w > 8) ot[p.id] = (ot[p.id] || 0) + Math.round((w - 8) * 2) / 2; n++;
    });
    Object.keys(seen).forEach(function(id){ var p = u.team.filter(function(x){ return x.id === id; })[0]; if (p.type === "daily") R.days[id] = Object.keys(seen[id]).length; });
    Object.keys(ot).forEach(function(id){ H.log.push({ id: "c" + id + Date.now().toString(36), pid: id, kind: "ot", from: per[1] > today() ? today() : per[1], hours: ot[id], note: L("From the time clock", "จากเครื่องสแกนเวลา") }); });
    save(); closeGS(); hrRe();
    toast(L(n + " clock-ins read." + (miss.length ? " Not on the team: " + miss.slice(0, 3).join(", ") + "." : ""), "อ่านการสแกน " + n + " รายการ" + (miss.length ? " ไม่มีในทีม: " + miss.slice(0, 3).join(", ") : "")));
  }); }); }));
  b.appendChild(ch);
}

/* ── many people from Excel ── */
function openImport(){
  var u = me(), b = openGS("Team", L("Add people from Excel", "เพิ่มพนักงานจาก Excel"), L("Fill the template, save it as CSV and upload it", "กรอกแบบฟอร์ม บันทึกเป็น CSV แล้วอัปโหลด"));
  b.setAttribute("data-noi18n", "");
  var head = "Name ชื่อ,Job ตำแหน่ง,Paid by (month/day/hour) จ่ายแบบ,Rate ค่าจ้าง,Start date วันเริ่มงาน (YYYY-MM-DD),ID or passport เลขบัตร,Bank ธนาคาร,Account เลขบัญชี";
  b.appendChild(el("p", "st-p", L("Name, job, pay type and rate are enough. ThuraGirl lists what is still missing for each person.", "ชื่อ ตำแหน่ง แบบการจ่าย และค่าจ้างก็พอ ธุระเกิร์ลจะบอกว่าแต่ละคนยังขาดอะไร")));
  var ch = el("div", "chips");
  ch.appendChild(btn("pill soft act", L("Download the template", "ดาวน์โหลดแบบฟอร์ม"), function(){ hrDownload("thuragirl-staff-template.csv", head + "\nSomsri Jaidee,Cashier,month,16000," + today() + ",,KBank,\nBoonmee Dee,Kitchen helper,day,400," + today() + ",,,\n"); }));
  ch.appendChild(btn("pill acc", L("Upload the file", "อัปโหลดไฟล์"), function(){ hrFile(".csv,text/csv", function(f){ f.text().then(function(txt){
    var add = 0; txt.replace(/^﻿/, "").split(/\r?\n/).slice(1).forEach(function(line){
      var c = line.split(",").map(function(x){ return x.trim(); }); if (!c[0] || !(num(c[3]) > 0)) return;
      var ty = /^d|วัน/.test(c[2]) ? "daily" : /^h|ชั่วโมง/.test(c[2]) ? "hourly" : "monthly", r = num(c[3]);
      u.team.push({ id: hrId(), name: c[0], role: c[1] || "Staff", type: ty, rate: r, pay: ty === "monthly" ? r : ty === "daily" ? r * 26 : r * 120, start: /^\d{4}-\d\d-\d\d$/.test(c[4]) ? c[4] : today(), idno: c[5] || "", bank: c[6] || "", acct: c[7] || "", sso: "yes", ssoNo: "", ly01: "", allow: 0 }); add++;
    });
    save(); closeGS(); hrRe(); toast(add ? L(add + " people added. Check the tags for what's missing.", "เพิ่ม " + add + " คนแล้ว ดูป้ายกำกับว่ายังขาดอะไร") : L("No rows with a name and a rate", "ไม่มีแถวที่มีชื่อและค่าจ้าง"));
  }); }); }));
  b.appendChild(ch);
}

/* ── the pay run ── */
openPayroll = function(){
  var u = me(); if (!hrPayConfirmed(u)){ hrPaySettings(); return; }
  var ym = payKey(), R = payRun(u, ym), RUN = hrRun(u, ym), m = MONTH[day(today()).getMonth()], pd = payDay(), k = "pay:" + ym, done = u.done[k], th = lang() === "th";
  var b = openGS("Payroll", L(m + " payroll", "เงินเดือน" + hrT(m)), L(R.rows.length + " people", R.rows.length + " คน") + " · " + hrPayLabel(u, pd));
  b.setAttribute("data-noi18n", "");
  var tiles = el("div", "hrtiles");
  [[L("Gross pay", "รวมค่าจ้าง"), R.gross], [L("Deducted", "หักไว้"), R.sso + R.tax + R.pvd + R.ded], [L("Net to staff", "จ่ายสุทธิ"), R.net], [L("Company also pays", "บริษัทจ่ายเพิ่ม"), R.sso + R.pvdEr]].forEach(function(x, i){
    var t = el("div", "hrt" + (i === 2 ? " on" : "")); t.appendChild(el("span", "", x[0])); t.appendChild(el("b", "num", baht(x[1]))); tiles.appendChild(t); });
  b.appendChild(tiles);
  var list = el("div", "hrrun");
  R.rows.forEach(function(s){
    var r = el("button", "hrr"); r.type = "button";
    var a = el("div", "a"), nb = el("b", "", s.p.name); a.appendChild(nb); a.appendChild(el("small", "", L("Gross " + baht(s.gross) + " · social security " + baht(s.sso) + " · tax " + baht(s.tax) + (s.pvd ? " · fund " + baht(s.pvd) : ""), "รวม " + baht(s.gross) + " · ประกันสังคม " + baht(s.sso) + " · ภาษี " + baht(s.tax) + (s.pvd ? " · กองทุน " + baht(s.pvd) : ""))));
    if (s.leave.length || s.bonus || s.ot) a.appendChild(el("small", "hl", s.leave.map(function(e){ return hrT(hrKind(e.kind)[1]) + " " + (e.hours ? e.hours + (th ? " ชม." : " h") : e.days + (th ? " วัน" : " d")); }).concat(s.bonus ? [L("extras", "รายได้เพิ่ม")] : []).join(" · ")));
    if (s.warn.length) a.appendChild(el("small", "wn", s.warn[0] + (s.warn.length > 1 ? L(" (+" + (s.warn.length - 1) + " more)", " (และอีก " + (s.warn.length - 1) + " เรื่อง)") : "")));
    r.appendChild(a); r.appendChild(el("span", "num", baht(s.net))); r.addEventListener("click", function(){ openSlip(s.p.id); }); list.appendChild(r);
  });
  b.appendChild(list);
  b.appendChild(el("p", "tnote", L("Tap a person to see the payslip or add a bonus, commission or deduction. Tax is this month's estimate; your CPA partner checks each person's allowances.", "แตะชื่อเพื่อดูสลิปเงินเดือน หรือใส่โบนัส ค่าคอมมิชชัน หรือรายการหัก ภาษีเป็นยอดประมาณของเดือนนี้ ผู้สอบบัญชีจะตรวจค่าลดหย่อนของแต่ละคนให้")));
  if (done){
    var paid = RUN.paid, bank = hrEnsure(u).set.bank;
    b.appendChild(el("p", "okt", L("Approved " + ago(done, true) + (paid ? ". Marked as paid." : "."), "อนุมัติแล้ว" + (paid ? " และทำเครื่องหมายว่าจ่ายแล้ว" : ""))));
    var fileB = btn("pill soft act", L("Download the " + bank + " file", "ดาวน์โหลดไฟล์ " + bank), function(){ bankFile(u, R, bank); }, "i-up");
    var paidB = btn("pill acc", paid ? L("Close", "ปิด") : L("Mark as paid", "บันทึกว่าจ่ายแล้ว"), function(){ if (!paid){ RUN.paid = Date.now(); save(); toast(L("Payroll marked as paid. ThuraGirl matches it to the bank statement.", "ทำเครื่องหมายว่าจ่ายแล้ว ธุระเกิร์ลจะจับคู่กับสเตทเมนต์ให้")); } closeGS(); refresh(); });
    b.appendChild(el("p", "tnote", L("Upload the file in " + bank + "'s business banking. The bank pays everyone in one batch. ThuraGirl never moves money.", "อัปโหลดไฟล์ในบริการธนาคารธุรกิจของ " + bank + " ธนาคารจะโอนให้ทุกคนในครั้งเดียว ธุระเกิร์ลไม่ได้โอนเงินเอง")));
    b.appendChild(foot(fileB, paidB)); return;
  }
  var ok = el("label", "shB-ok"), cb = el("input"); cb.type = "checkbox"; ok.appendChild(cb); ok.appendChild(el("span", "", L("Pay " + baht(R.net) + " to " + R.rows.length + " people on " + nice(pd) + ".", "จ่าย " + baht(R.net) + " ให้ " + R.rows.length + " คน วันที่ " + dates(nice(pd))))); b.appendChild(ok);
  var go2 = btn("pill acc", L("Approve payroll", "อนุมัติเงินเดือน"), function(){ u.done[k] = Date.now(); hrSnap(u, ym); save(); refresh(); openPayroll(); toast(L(m + " payroll approved. Download the bank file next.", "อนุมัติเงินเดือน" + hrT(m) + "แล้ว ขั้นต่อไปดาวน์โหลดไฟล์โอนเงิน")); }); go2.disabled = true;
  cb.addEventListener("change", function(){ go2.disabled = !cb.checked; });
  b.appendChild(foot(btn("pill soft", L("Log leave or time", "บันทึกวันลาหรือเวลา"), function(){ openLog(); }), go2));
};
function bankFile(u, R, bank){
  var code = (HR_BANKS.filter(function(x){ return x[0] === bank; })[0] || ["", ""])[1], ym = R.ym, n = 0;
  var rows = ["No,Bank code,Account,Name,Amount,Reference"];
  R.rows.forEach(function(s){ if (!s.p.acct || s.net <= 0) return; var bc = (HR_BANKS.filter(function(x){ return x[0] === s.p.bank; })[0] || ["", "PromptPay"])[1]; n++; rows.push([n, bc, s.p.acct.replace(/\D/g, ""), '"' + s.p.name + '"', s.net.toFixed(2), "SALARY " + ym].join(",")); });
  hrDownload("payroll-" + ym + "-" + bank.toLowerCase().replace(/\s+/g, "") + ".csv", rows.join("\n"));
  var miss = R.rows.filter(function(s){ return !s.p.acct; }).map(function(s){ return s.p.name; });
  toast(L(n + " people in the file." + (miss.length ? " Pay by hand: " + miss.join(", ") + "." : ""), "มี " + n + " คนในไฟล์" + (miss.length ? " จ่ายเองอีก: " + miss.join(", ") : "")));
}
function openSlip(pid){
  var u = me(), ym = payKey(), RUN = hrRun(u, ym), p = u.team.filter(function(x){ return x.id === pid; })[0], s = hrSlip(u, p, ym), locked = !!u.done["pay:" + ym];
  var b = openGS("Payslip", p.name, (p.role || "") + " · " + payLabel(p)); b.setAttribute("data-noi18n", "");
  var tb = el("div", "hrslip"), line = function(a, v, cls){ var r = el("div", "sl " + (cls || "")); r.appendChild(el("span", "", a)); r.appendChild(el("span", "num", (v < 0 ? "−" : "") + baht(Math.abs(v)))); tb.appendChild(r); };
  s.lines.forEach(function(x){ line(x[0], x[1]); });
  line(L("Gross pay", "รวมค่าจ้าง"), s.gross, "t");
  if (s.sso) line(L("Social security 5%", "ประกันสังคม 5%"), -s.sso); line(L("Salary tax", "ภาษีเงินเดือน"), -s.tax);
  if (s.pvd) line(L("Provident fund", "กองทุนสำรองเลี้ยงชีพ"), -s.pvd); if (s.ded) line(L("Advance or other deduction", "เงินเบิกล่วงหน้าหรือรายการหักอื่น"), -s.ded);
  line(L("Net pay", "รับสุทธิ"), s.net, "t big");
  b.appendChild(tb);
  if (s.warn.length){ var w = el("ul", "hrwarn"); s.warn.forEach(function(x){ w.appendChild(el("li", "", x)); }); b.appendChild(w); }
  if (!locked){
    var g = el("div", "fgrid"), upd = function(){ save(); openSlip(pid); };
    [["bonus", "Bonus", "โบนัส"], ["comm", "Commission", "ค่าคอมมิชชัน"], ["dil", "Diligence allowance", "เบี้ยขยัน"], ["svc", "Service charge", "เซอร์วิสชาร์จ"]].forEach(function(x){ g.appendChild(fld(L(x[1], x[2]), RUN[x[0]][pid] || "", { prefix: "฿", mode: "decimal", ph: "0", on: function(v, inp){ inp.value = v.replace(/[^\d.]/g, ""); RUN[x[0]][pid] = num(inp.value) || 0; } })); });
    g.appendChild(fld(L("Advance to deduct", "เงินเบิกล่วงหน้าที่จะหัก"), RUN.ded[pid] || "", { prefix: "฿", mode: "decimal", ph: "0", on: function(v, inp){ inp.value = v.replace(/[^\d.]/g, ""); RUN.ded[pid] = num(inp.value) || 0; } }));
    if (p.type === "daily") g.appendChild(fld(L("Days worked", "วันทำงาน"), RUN.days[pid] != null ? RUN.days[pid] : "", { mode: "decimal", ph: "26", on: function(v, inp){ inp.value = v.replace(/[^\d.]/g, ""); if (inp.value === "") delete RUN.days[pid]; else RUN.days[pid] = num(inp.value); } }));
    if (p.type === "hourly") g.appendChild(fld(L("Hours worked", "ชั่วโมงทำงาน"), RUN.hours[pid] != null ? RUN.hours[pid] : "", { mode: "decimal", ph: String(p.hours || 120), on: function(v, inp){ inp.value = v.replace(/[^\d.]/g, ""); if (inp.value === "") delete RUN.hours[pid]; else RUN.hours[pid] = num(inp.value); } }));
    b.appendChild(g);
    b.appendChild(el("p", "tnote", L("A deduction needs the staff member's written consent, kept on file.", "การหักเงินต้องมีหนังสือยินยอมจากพนักงานเก็บไว้")));
    b.appendChild(foot(btn("pill soft", L("Back to payroll", "กลับไปหน้าเงินเดือน"), function(){ save(); openPayroll(); }), btn("pill acc", L("Update", "อัปเดต"), upd)));
  } else b.appendChild(foot(btn("pill soft", L("Back to payroll", "กลับไปหน้าเงินเดือน"), openPayroll), btn("pill acc", L("Print payslip", "พิมพ์สลิป"), function(){ printSlip(u, s, ym); })));
}
function printSlip(u, s, ym){
  var TH = lang() === "th", B2 = function(en, th){ return TH ? th + " / " + en : en; }, c = u.company || {};
  var rows = s.lines.map(function(x){ return "<tr><td>" + esc(x[0]) + "</td><td class=r>" + (x[1] < 0 ? "−" : "") + baht(Math.abs(x[1])) + "</td></tr>"; }).join("");
  var ded = [[B2("Social security", "ประกันสังคม"), s.sso], [B2("Salary tax", "ภาษีหัก ณ ที่จ่าย"), s.tax], [B2("Provident fund", "กองทุนสำรองเลี้ยงชีพ"), s.pvd], [B2("Other deduction", "รายการหักอื่น"), s.ded]].filter(function(x){ return x[1]; }).map(function(x){ return "<tr><td>" + x[0] + "</td><td class=r>−" + baht(x[1]) + "</td></tr>"; }).join("");
  var h = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(s.p.name) + " " + ym + "</title><style>body{font:15px/1.5 system-ui,sans-serif;color:#0F1514;margin:0;background:#F4F5F5}main{max-width:640px;margin:24px auto;background:#fff;border-radius:18px;padding:36px}h1{font-size:24px;margin:0}.mute{color:#667270}table{width:100%;border-collapse:collapse;margin:20px 0}td{padding:8px 4px;border-bottom:1px solid #E2E6E5}.r{text-align:right}.t td{font-weight:700;border-top:2px solid #0F1514}.bar{max-width:640px;margin:24px auto 0;text-align:right}button{border:0;border-radius:99px;padding:11px 18px;font:700 14px system-ui;background:#0FBFB6;color:#04201D}@media print{body{background:#fff}main{margin:0}.bar{display:none}}</style></head><body>" +
    '<div class="bar"><button onclick="print()">' + (TH ? "พิมพ์หรือบันทึกเป็น PDF" : "Print or save as PDF") + "</button></div><main><h1>" + B2("Payslip", "สลิปเงินเดือน") + " " + ym + '</h1><p class="mute">' + esc(c.name || coLabel(u)) + "</p><p><b>" + esc(s.p.name) + "</b><br>" + esc(s.p.role || "") + "</p><table>" + rows +
    '<tr class="t"><td>' + B2("Gross pay", "รวมค่าจ้าง") + "</td><td class=r>" + baht(s.gross) + "</td></tr>" + ded + '<tr class="t"><td>' + B2("Net pay", "รับสุทธิ") + "</td><td class=r>" + baht(s.net) + '</td></tr></table><p class="mute">' + (TH ? "จัดทำด้วยธุระเกิร์ล (เวอร์ชันทดสอบ)" : "Made with ThuraGirl (test build)") + "</p></main></body></html>";
  var url = URL.createObjectURL(new Blob([h], { type: "text/html" })), w = window.open(url, "_blank"); if (!w) hrDownload("payslip-" + ym + ".html", h, "text/html");
}


/* ── Team is its own page (icon in the top bar); Settings keeps only the one-time payroll setup ── */
function hrOpenRun(){ go("team"); openPayroll(); }
function hrRe(){ if (tab === "team") renderTeam(); else if (tab === "settings") renderSettings(); else refresh(); }
function teamDot(u){ var d = $("#b-team-dot"); if (!d) return; var on = false; try { if ((u.team || []).length && u.hasData && hrPayConfirmed(u)){ var ym = payKey(), pd = payDay(); on = (!u.done["pay:" + ym] && diffDays(pd, today()) <= 5) || (!!u.done["pay:" + ym] && !hrRun(u, ym).paid); } } catch (e) {} d.hidden = !on || tab === "team"; }
function renderTeam(){
  var u = me(), root = $("#b-team"), H = hrEnsure(u); root.textContent = "";
  var h = el("div", "pgh"); h.appendChild(el("h1", "", L("Team and payroll", "ทีมและเงินเดือน")));
  h.appendChild(el("p", "", u.team.length ? L(u.team.length + " people", u.team.length + " คน") + " · " + hrPayLabel(u, payDay()) : L("Your staff, their leave and time, and the monthly pay run.", "พนักงาน วันลาและเวลาทำงาน และเงินเดือนประจำเดือน")));
  root.appendChild(h);
  if (u.team.length) payCard(u, root);
  teamCard(u, root);
  var sw = el("button", "set-sw"); sw.type = "button"; sw.setAttribute("data-noi18n", "");
  sw.appendChild(document.createTextNode(L("Payroll settings: pay day, cut-off, leave days, provident fund", "ตั้งค่าเงินเดือน: วันจ่าย วันตัดรอบ วันลา กองทุนสำรองเลี้ยงชีพ")));
  sw.insertAdjacentHTML("beforeend", '<svg class="i"><use href="#i-chevr"/></svg>');
  sw.addEventListener("click", function(){ setTab = "team"; go("settings"); }); root.appendChild(sw);
}
function payCard(u, root){
  var ym = payKey(), R = payRun(u, ym), pd = payDay(), k = "pay:" + ym, ap = u.done[k], paid = ap && hrRun(u, ym).paid, t = today(), m = MONTH[day(t).getMonth()];
  var c = el("section", "setc hrpay"), top = el("div", "hrpay-t");
  var a = el("div", ""); a.appendChild(el("span", "hrpay-k", L(m + " payroll", "เงินเดือน" + hrT(m))));
  a.appendChild(el("b", "num hrpay-n", baht(R.net)));
  a.appendChild(el("span", "hrpay-s", L("Net to " + R.rows.length + " people", "จ่ายสุทธิ " + R.rows.length + " คน") + " · " + hrPayLabel(u, pd)));
  top.appendChild(a);
  var st = !hrPayConfirmed(u) ? ["", L("Pay day awaiting confirmation", "รอยืนยันวันจ่ายเงินเดือน")] : paid ? ["ok", L("Paid", "จ่ายแล้ว")] : ap ? ["warn", L("Approved, not paid yet", "อนุมัติแล้ว ยังไม่ได้จ่าย")] : pd < t ? ["bad", L(lateTxt(pd), lateTxt(pd).replace(/(\d+) days? late/, "เลยกำหนด $1 วัน"))] : diffDays(pd, t) <= 5 ? ["warn", L("Ready for your approval", "รอคุณอนุมัติ")] : ["", L("Building through the month", "กำลังรวบรวมตลอดเดือน")];
  top.appendChild(el("span", "hrtag hrst " + st[0], st[1])); c.appendChild(top);
  var nums = el("div", "hrtiles");
  [[L("Gross pay", "รวมค่าจ้าง"), R.gross], [L("Social security", "ประกันสังคม"), R.sso], [L("Salary tax", "ภาษีเงินเดือน"), R.tax], [L("Provident fund", "กองทุนสำรองเลี้ยงชีพ"), R.pvd]].forEach(function(x){ var d = el("div", "hrt"); d.appendChild(el("span", "", x[0])); d.appendChild(el("b", "num", baht(x[1]))); nums.appendChild(d); });
  c.appendChild(nums);
  var ch = el("div", "chips");
  ch.appendChild(btn("pill acc", !hrPayConfirmed(u) ? L("Set pay day", "ตั้งวันจ่ายเงินเดือน") : paid ? L("See payroll", "ดูเงินเดือน") : ap ? L("Pay your staff", "จ่ายเงินเดือนพนักงาน") : L("Check and approve", "ตรวจและอนุมัติ"), openPayroll));
  /* one action here. Logging leave lives in its own card just below */
  c.appendChild(ch); root.appendChild(c);
}
var _hrRenderSettings = renderSettings;
renderSettings = function(){
  _hrRenderSettings();
  if (setTab !== "team") return;
  var root = $("#b-settings"), u = me(), sw = $(".set-sw", root), first = $(".setc", root);
  var c = card(L("Staff and payroll", "พนักงานและเงินเดือน"));
  c.appendChild(el("p", "st-p", L("Staff, leave and time, and the monthly pay run have their own page. The team icon at the top opens it.", "พนักงาน วันลาและเวลาทำงาน และเงินเดือนประจำเดือนมีหน้าของตัวเอง เปิดได้จากไอคอนทีมด้านบน")));
  c.appendChild(btn("pill soft act", L("Open Team and payroll", "เปิดหน้าทีมและเงินเดือน"), function(){ go("team"); }));
  root.insertBefore(c, first);
  if (sw) root.appendChild(sw);
};

/* ── tasks on Home and in the Brief ── */
var _hrMoreTasks = moreTasks;
moreTasks = function(u, B, out){
  _hrMoreTasks(u, B, out);
  for (var i = out.length - 1; i >= 0; i--) if (/^pay:/.test(out[i].k)) out.splice(i, 1);
  if (!(u.team || []).length) return;
  var H = hrEnsure(u), t = today(), ym = payKey(), pd = payDay(), k = "pay:" + ym;
  if (hrPayConfirmed(u) && diffDays(pd, t) <= 5 && !u.done[k]){
    var R = payRun(u, ym);
    out.push({ k: k, ic: "i-users", t: MONTH[day(t).getMonth()] + " payroll is ready", m: R.rows.length + " people", amt: R.net, late: { txt: pd < t ? lateTxt(pd) : pd === t ? "Pay day is today" : "Pay day " + nice(pd), cls: pd < t ? "bad" : pd === t ? "warn" : "" }, btn: "Approve", rank: pd <= t ? 2 : 3, fn: hrOpenRun,
      story: { h: "Payroll is ready for your yes", p: baht(R.net) + " to " + R.rows.length + " people on " + nice(pd) + ", after social security and tax." } });
  } else if (hrPayConfirmed(u) && u.done[k] && !hrRun(u, ym).paid){
    out.push({ k: "paid:" + ym, ic: "i-pay", t: "Pay your staff", m: "Bank file ready for " + H.set.bank, amt: payRun(u, ym).net, late: { txt: pd < t ? lateTxt(pd) : "Pay day " + nice(pd), cls: pd < t ? "bad" : "warn" }, btn: "Pay", rank: 2, fn: hrOpenRun,
      story: { h: "Payroll is approved", p: "Download the bank file and upload it in business banking." } });
  }
  u.team.forEach(function(p){
    if (p.sso !== "no" && !p.dir && !p.ssoNo && p.start && !p.left){ var due = addDays(p.start, 30);
      out.push({ k: "sso-in:" + p.id, ic: "i-users", t: "Register " + p.name + " with Social Security", m: "Within 30 days of starting (SPS 1-03)", late: { txt: lateTxt(due), cls: due < t ? "bad" : diffDays(due, t) <= 7 ? "warn" : "" }, btn: "Add number", rank: due < t ? 2 : 4, fn: function(){ go("team"); editPerson(u, p); },
        story: { h: p.name + " needs registering with Social Security", p: "Within 30 days of starting, by " + nice(due) + ". Add their social security number when it's done." } }); }
    if (p.left && !u.done["sso-out:" + p.id]){ var ld = day(p.left), due2 = iso(new Date(ld.getFullYear(), ld.getMonth() + 1, 15));
      out.push({ k: "sso-out:" + p.id, ic: "i-users", t: "Report " + p.name + " leaving to Social Security", m: "Your CPA partner prepares the form (SPS 6-09)", late: { txt: lateTxt(due2), cls: due2 < t ? "bad" : "" }, btn: "Done", rank: 4, fn: function(){ u.done["sso-out:" + p.id] = Date.now(); save(); refresh(); toast("Marked as reported"); },
        story: { h: p.name + " is leaving", p: "Report it to Social Security by " + nice(due2) + ". Your CPA partner works out any severance." } }); }
    if (p.foreign && !p.left) [["permitExp", "work permit"], ["visaExp", "visa"]].forEach(function(f){ var ex = p.foreign[f[0]]; if (!ex) return; var left = diffDays(ex, t);
      if (left <= 60 && !u.done["wp:" + p.id + f[0] + ex]) out.push({ k: "wp:" + p.id + f[0] + ex, ic: "i-alert", t: p.name + "'s " + f[1] + " ends " + nice(ex), m: "Renew before it ends", late: { txt: left < 0 ? "Ended" : "In " + left + " days", cls: left <= 7 ? "bad" : left <= 30 ? "warn" : "" }, btn: "Update", rank: left <= 7 ? 2 : 5, fn: function(){ go("team"); editPerson(u, p); },
        story: { h: p.name + "'s " + f[1] + " ends soon", p: "It ends on " + nice(ex) + ". Renew it and update the date." } }); });
    if (p.start && !p.left){ var pe = addDays(p.start, 119), dl = diffDays(pe, t); if (dl >= 0 && dl <= 14) out.push({ k: "prob:" + p.id, ic: "i-users", t: p.name + "'s probation ends " + nice(pe), m: "From 120 days of work, severance rights begin", late: { txt: "In " + dl + " days", cls: "" }, btn: "Got it", rank: 6, fn: function(){ u.done["prob:" + p.id] = Date.now(); save(); refresh(); } }); }
  });
  var noLy = u.team.filter(function(p){ return !p.ly01 && !p.left; });
  if (noLy.length) out.push({ k: "ly01:" + noLy.length, ic: "i-doc", t: noLy.length + (noLy.length === 1 ? " person needs" : " people need") + " a tax form photo", m: noLy.map(function(p){ return p.name; }).join(", "), late: { txt: "Tax uses the standard allowances", cls: "" }, btn: "Add", rank: 6, fn: function(){ go("team"); editPerson(u, noLy[0]); } });
  if (H.set.pvd.on && u.done[k] && hrRun(u, ym).paid && !u.done["pvd:" + ym]){ var R2 = payRun(u, ym);
    if (R2.pvd) out.push({ k: "pvd:" + ym, ic: "i-pay", t: "Send the provident fund money", m: "Staff and company contributions", amt: R2.pvd + R2.pvdEr, late: { txt: "Within 3 working days of pay day", cls: "warn" }, btn: "Done", rank: 3, fn: function(){ u.done["pvd:" + ym] = Date.now(); save(); refresh(); toast("Marked as sent"); } }); }
};
/* ── Thai for the fixed English strings above (dynamic ones use L()) ── */
(function(){
  var X = {
    "Team and payroll": "ทีมและเงินเดือน", "Staff": "พนักงาน", "Add a person": "เพิ่มพนักงาน", "Add from Excel": "เพิ่มจาก Excel", "Log leave or time": "บันทึกวันลาหรือเวลา", "See this month's payroll": "ดูเงินเดือนเดือนนี้",
    "Leave and time this month": "วันลาและเวลาทำงานเดือนนี้", "Upload a time clock file": "อัปโหลดไฟล์เครื่องสแกนเวลา", "Upload time clock file": "อัปโหลดไฟล์สแกนเวลา", "Payroll settings": "ตั้งค่าเงินเดือน", "Pay day": "วันจ่ายเงินเดือน",
    "Cut-off for leave and overtime": "วันตัดรอบวันลาและโอที", "Annual leave days a year": "วันลาพักร้อนต่อปี", "Paid public holidays a year": "วันหยุดตามประเพณีที่ได้ค่าจ้างต่อปี", "Bank for the payroll file": "ธนาคารสำหรับไฟล์โอนเงินเดือน",
    "Provident fund": "กองทุนสำรองเลี้ยงชีพ", "Staff rate": "อัตราของพนักงาน", "Company rate": "อัตราของบริษัท", "Yes": "ใช่", "No": "ไม่ใช่", "Remove": "ลบ", "Edit": "แก้ไข", "Saved": "บันทึกแล้ว",
    "Sick leave": "ลาป่วย", "Annual leave": "ลาพักร้อน", "Personal business leave": "ลากิจ", "Unpaid leave": "ลาไม่รับค่าจ้าง", "Absent without leave": "ขาดงาน", "Maternity leave": "ลาคลอด",
    "Leave for a partner's birth": "ลาช่วยภรรยาคลอด", "Infant care leave": "ลาดูแลทารก", "Overtime on a working day": "โอทีวันทำงาน", "Work on a holiday": "ทำงานวันหยุด", "Overtime on a holiday": "โอทีวันหยุด",
    "Payroll": "เงินเดือน", "Kitchen helper": "ผู้ช่วยครัว", "Dishwasher": "พนักงานล้างจาน", "Payslip": "สลิปเงินเดือน", "Team": "ทีม", "Staff": "พนักงาน",
    "Pay your staff": "จ่ายเงินเดือนพนักงาน", "Payroll is approved": "อนุมัติเงินเดือนแล้ว", "Download the bank file and upload it in business banking.": "ดาวน์โหลดไฟล์โอนเงินแล้วอัปโหลดในบริการธนาคารธุรกิจ",
    "Pay": "จ่าย", "Done": "เสร็จแล้ว", "Update": "อัปเดต", "Add": "เพิ่ม", "Got it": "รับทราบ", "Add number": "ใส่เลข",
    "Within 30 days of starting (SPS 1-03)": "ภายใน 30 วันนับจากวันเริ่มงาน (สปส.1-03)", "Your CPA partner prepares the form (SPS 6-09)": "ผู้สอบบัญชีเตรียมแบบฟอร์มให้ (สปส.6-09)",
    "Renew before it ends": "ต่ออายุก่อนหมด", "Ended": "หมดอายุแล้ว", "From 120 days of work, severance rights begin": "ทำงานครบ 120 วัน เริ่มมีสิทธิ์ได้ค่าชดเชย",
    "Tax uses the standard allowances": "ภาษีคิดจากค่าลดหย่อนพื้นฐาน", "Send the provident fund money": "ส่งเงินเข้ากองทุนสำรองเลี้ยงชีพ", "Staff and company contributions": "เงินสะสมของพนักงานและเงินสมทบของบริษัท",
    "Within 3 working days of pay day": "ภายใน 3 วันทำงานหลังวันจ่ายเงินเดือน", "Marked as reported": "ทำเครื่องหมายว่าแจ้งแล้ว", "Marked as sent": "ทำเครื่องหมายว่าส่งแล้ว"
  };
  for (var k in X) if (!TH.hasOwnProperty(k)) TH[k] = X[k];
  RULES.push(
    [/^Register (.+) with Social Security$/, "ขึ้นทะเบียนประกันสังคมให้ $1"], [/^Report (.+) leaving to Social Security$/, "แจ้งประกันสังคมว่า $1 ลาออก"],
    [/^(.+)'s (work permit|visa) ends (.+)$/, function(m){ return (m[2] === "visa" ? "วีซ่าของ " : "ใบอนุญาตทำงานของ ") + m[1] + " หมดอายุ " + dates(m[3]); }],
    [/^(.+)'s (work permit|visa) ends soon$/, function(m){ return (m[2] === "visa" ? "วีซ่าของ " : "ใบอนุญาตทำงานของ ") + m[1] + " ใกล้หมดอายุ"; }],
    [/^It ends on (.+)\. Renew it and update the date\.$/, function(m){ return "หมดอายุวันที่ " + dates(m[1]) + " ต่ออายุแล้วอัปเดตวันที่ในระบบ"; }],
    [/^(.+)'s probation ends (.+)$/, function(m){ return "ทดลองงานของ " + m[1] + " ครบ " + dates(m[2]); }],
    [/^(\d+) (?:person needs|people need) a tax form photo$/, "$1 คนยังต้องถ่ายรูปแบบฟอร์มลดหย่อน"], [/^In (\d+) days$/, "อีก $1 วัน"],
    [/^Bank file ready for (.+)$/, "ไฟล์โอนเงินสำหรับ $1 พร้อมแล้ว"], [/^Pay day (.+)$/, function(m){ return "วันจ่าย " + dates(m[1]); }],
    [/^(.+) needs registering with Social Security$/, "ต้องขึ้นทะเบียนประกันสังคมให้ $1"],
    [/^Within 30 days of starting, by (.+)\. Add their social security number when it's done\.$/, function(m){ return "ภายใน 30 วันนับจากวันเริ่มงาน ก่อน " + dates(m[1]) + " ขึ้นทะเบียนแล้วใส่เลขประกันสังคมในระบบ"; }],
    [/^(.+) is leaving$/, "$1 กำลังจะลาออก"], [/^Report it to Social Security by (.+)\. Your CPA partner works out any severance\.$/, function(m){ return "แจ้งประกันสังคมภายใน " + dates(m[1]) + " ผู้สอบบัญชีจะคำนวณค่าชดเชยให้ถ้ามี"; }]
  );
})();
