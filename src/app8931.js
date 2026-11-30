
/* ── HR round 2 (Bo's review, approved by Chet 30 Nov 2026). The owner sees plain words only:
   payroll history, one monthly sheet, taxes as "amount, pay by, filed, paid". Form names, file formats,
   taxable and social-security flags stay with ThuraGirl and the CPA partner (backend). ── */
function hrLib(){ if (!xlsxP) xlsxP = window.XLSX ? Promise.resolve() : loadScript("../assets/vendor/xlsx.core.min.js"); return xlsxP; }
function hrSheetOut(name, rows, widths){
  hrLib().then(function(){
    var ws = XLSX.utils.aoa_to_sheet(rows); ws["!cols"] = (widths || rows[0].map(function(h, i){ return i ? 16 : 26; })).map(function(w){ return { wch: w }; });
    var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "Sheet1"); XLSX.writeFile(wb, name);
  }).catch(function(){ hrDownload(name.replace(/\.xlsx$/, ".csv"), rows.map(function(r){ return r.map(function(c){ return /[",\n]/.test(String(c)) ? '"' + String(c).replace(/"/g, '""') + '"' : c; }).join(","); }).join("\n")); });
}
function hrSheetIn(file, fn){
  file.arrayBuffer().then(function(buf){ return hrLib().then(function(){
    var wb = XLSX.read(buf, { type: "array", cellDates: true }), ws = wb.Sheets[wb.SheetNames[0]];
    fn(XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: "" }).map(function(r){ return r.map(function(c){ return c instanceof Date ? iso(c) : String(c).trim(); }); }));
  }); }).catch(function(){ toast(L("That file could not be read. Use the sheet you downloaded here.", "อ่านไฟล์นี้ไม่ได้ ใช้ไฟล์ที่ดาวน์โหลดจากหน้านี้นะคะ")); });
}
function hrMonTx(ym){ var m = MONTH[+ym.slice(5, 7) - 1], y = +ym.slice(0, 4); return L(m + " " + y, hrT(m) + " " + (y + 543)); }
function hrFind(u, name){ var n = String(name).trim().toLowerCase(); return u.team.filter(function(p){ return p.name.trim().toLowerCase() === n; })[0]; }

/* ── payroll history: every approved month is kept as it was approved ── */
function hrSnap(u, ym){
  var R = payRun(u, ym), run = hrRun(u, ym);
  run.snap = { at: Date.now(), rows: R.rows.map(function(s){ return { id: s.p.id, name: s.p.name, role: s.p.role || "", gross: s.gross, sso: s.sso, tax: s.tax, pvd: s.pvd, pvdEr: s.pvdEr, ded: s.ded, net: s.net }; }) };
  return run.snap;
}
function hrHistSeed(u){
  var H = hrEnsure(u); if (!u.sample || H.hist || !u.team.length) return; H.hist = 1;
  var t = day(today());
  [3, 2, 1].forEach(function(off){
    var d = new Date(t.getFullYear(), t.getMonth() - off, 1), ym = iso(d).slice(0, 7), run = hrRun(u, ym);
    if (off === 1){ var b = u.team[0]; if (b) run.bonus[b.id] = 5000; }
    if (off === 2){ var c = u.team[4]; if (c) run.svc[c.id] = 1800; }
    hrSnap(u, ym); var paidAt = day(hrPayDate(u, d.getFullYear(), d.getMonth())).getTime(); run.snap.at = paidAt - 2 * 864e5; run.paid = paidAt; u.done["pay:" + ym] = run.snap.at;
  });
  save();
}
function hrMonths(u){ var H = hrEnsure(u); return Object.keys(H.run).filter(function(ym){ return H.run[ym].snap; }).sort().reverse(); }
function hrTot(rows){ var t = { gross: 0, sso: 0, tax: 0, pvd: 0, pvdEr: 0, ded: 0, net: 0 }; rows.forEach(function(r){ for (var k in t) t[k] += +r[k] || 0; }); return t; }
function histCard(u, root){
  var c = card(L("Past payroll", "เงินเดือนย้อนหลัง")), ms = hrMonths(u), H = hrEnsure(u);
  if (!ms.length){ c.appendChild(el("p", "st-p", L("Each month appears here once you approve it.", "แต่ละเดือนจะมาอยู่ตรงนี้เมื่อคุณอนุมัติแล้ว"))); root.appendChild(c); return; }
  var list = el("div", "hrrun");
  ms.slice(0, 6).forEach(function(ym){
    var sn = H.run[ym].snap, tt = hrTot(sn.rows), r = el("button", "hrr"); r.type = "button";
    var a = el("div", "a"); a.appendChild(el("b", "", hrMonTx(ym)));
    a.appendChild(el("small", "", L(sn.rows.length + " people · " + (H.run[ym].paid ? "paid" : "approved, not paid yet"), sn.rows.length + " คน · " + (H.run[ym].paid ? "จ่ายแล้ว" : "อนุมัติแล้ว ยังไม่ได้จ่าย"))));
    r.appendChild(a); r.appendChild(el("span", "num", baht(tt.net))); r.addEventListener("click", function(){ openRegister(ym); }); list.appendChild(r);
  });
  c.appendChild(list);
  var ch = el("div", "chips"), yr = ms[0].slice(0, 4);
  ch.appendChild(btn("pill soft act", L("See " + yr + " by person", "ดูทั้งปี " + (+yr + 543) + " รายคน"), function(){ openYear(yr); }));
  if (ms.length > 6) ch.appendChild(btn("pill soft act", L("Older months", "เดือนก่อนหน้านั้น"), function(){ openYear(yr); }));
  c.appendChild(ch); root.appendChild(c);
}
function regTable(b, head, rows, total){
  var tb = el("div", "ptab hrreg"), hd = el("div", "ptr ph"); head.forEach(function(x){ hd.appendChild(el("span", "", x)); }); tb.appendChild(hd);
  rows.forEach(function(r){ var x = el("div", "ptr"), n = el("span", "pn"); n.appendChild(el("b", "", r[0])); if (r[4]) n.appendChild(el("small", "", r[4])); x.appendChild(n); [r[1], r[2], r[3]].forEach(function(v){ x.appendChild(el("span", "num", baht(v))); }); tb.appendChild(x); });
  var tot = el("div", "ptr pt"); tot.appendChild(el("span", "", L("Total", "รวม"))); total.forEach(function(v){ tot.appendChild(el("span", "num", baht(v))); }); tb.appendChild(tot);
  b.appendChild(tb);
}
function openRegister(ym){
  var u = me(), H = hrEnsure(u), run = H.run[ym], sn = run.snap, tt = hrTot(sn.rows);
  var b = openGS(L("Payroll", "เงินเดือน"), hrMonTx(ym), L(sn.rows.length + " people · " + (run.paid ? "paid" : "approved, not paid yet"), sn.rows.length + " คน · " + (run.paid ? "จ่ายแล้ว" : "อนุมัติแล้ว ยังไม่ได้จ่าย")));
  b.setAttribute("data-noi18n", "");
  regTable(b, [L("Person", "พนักงาน"), L("Gross", "ค่าจ้างรวม"), L("Deducted", "หักไว้"), L("Net pay", "รับสุทธิ")],
    sn.rows.map(function(r){ return [r.name, r.gross, r.sso + r.tax + r.pvd + r.ded, r.net, hrT(r.role)]; }), [tt.gross, tt.sso + tt.tax + tt.pvd + tt.ded, tt.net]);
  var ul = el("ul", "shB-l"), li = function(a, v){ var x = el("li"); x.appendChild(el("span", "", a)); x.appendChild(el("b", "num", baht(v))); ul.appendChild(x); };
  li(L("Social security taken from pay", "ประกันสังคมที่หักจากค่าจ้าง"), tt.sso); li(L("Salary tax taken from pay", "ภาษีเงินเดือนที่หักไว้"), tt.tax);
  if (tt.pvd) li(L("Provident fund taken from pay", "กองทุนสำรองเลี้ยงชีพที่หักไว้"), tt.pvd); if (tt.ded) li(L("Advances and other deductions", "เงินเบิกล่วงหน้าและรายการหักอื่น"), tt.ded);
  li(L("The company added on top", "บริษัทจ่ายสมทบเพิ่ม"), tt.sso + tt.pvdEr);
  b.appendChild(ul);
  b.appendChild(el("p", "tnote", L("Kept exactly as you approved it. Later changes to staff or pay do not alter past months.", "เก็บไว้ตามที่คุณอนุมัติ การแก้ข้อมูลพนักงานหรือค่าจ้างภายหลังไม่กระทบเดือนที่ผ่านมา")));
  b.appendChild(foot(btn("pill soft", L("Download for Excel", "ดาวน์โหลดเป็น Excel"), function(){
    var rows = [["Name ชื่อ", "Job ตำแหน่ง", "Gross pay ค่าจ้างรวม", "Social security ประกันสังคม", "Salary tax ภาษีเงินเดือน", "Provident fund กองทุนสำรองเลี้ยงชีพ", "Other deductions รายการหักอื่น", "Net pay รับสุทธิ", "Company social security บริษัทสมทบประกันสังคม", "Company provident fund บริษัทสมทบกองทุน"]];
    sn.rows.forEach(function(r){ rows.push([r.name, r.role, r.gross, r.sso, r.tax, r.pvd, r.ded, r.net, r.sso, r.pvdEr]); });
    rows.push(["Total รวม", "", tt.gross, tt.sso, tt.tax, tt.pvd, tt.ded, tt.net, tt.sso, tt.pvdEr]); hrSheetOut("payroll-" + ym + ".xlsx", rows);
  }, "i-up"), btn("pill acc", L("Close", "ปิด"), closeGS)));
}
function openYear(yr){
  var u = me(), H = hrEnsure(u), ms = hrMonths(u).filter(function(ym){ return ym.slice(0, 4) === yr; }), by = {}, order = [];
  ms.forEach(function(ym){ H.run[ym].snap.rows.forEach(function(r){ if (!by[r.id]){ by[r.id] = { name: r.name, role: r.role, gross: 0, sso: 0, tax: 0, pvd: 0, ded: 0, net: 0, pvdEr: 0, n: 0 }; order.push(r.id); } var o = by[r.id]; ["gross", "sso", "tax", "pvd", "ded", "net", "pvdEr"].forEach(function(k){ o[k] += +r[k] || 0; }); o.n++; }); });
  var rows = order.map(function(id){ return by[id]; }), tt = hrTot(rows);
  var b = openGS(L("Payroll", "เงินเดือน"), L(yr + " by person", "ทั้งปี " + (+yr + 543) + " รายคน"), L(ms.length + (ms.length === 1 ? " month" : " months") + " approved so far", "อนุมัติแล้ว " + ms.length + " เดือน"));
  b.setAttribute("data-noi18n", "");
  regTable(b, [L("Person", "พนักงาน"), L("Gross", "ค่าจ้างรวม"), L("Tax", "ภาษี"), L("Social sec.", "ประกันสังคม")],
    rows.map(function(r){ return [r.name, r.gross, r.tax, r.sso, L(r.n + (r.n === 1 ? " month" : " months"), r.n + " เดือน")]; }), [tt.gross, tt.tax, tt.sso]);
  b.appendChild(el("p", "tnote", L("Your CPA partner uses these yearly figures for each person's tax certificate (50 Tawi) and the yearly salary tax summary (PND.1 Kor). Nothing for you to fill in.", "ผู้สอบบัญชีใช้ยอดทั้งปีนี้ออกหนังสือรับรองภาษีของแต่ละคน (50 ทวิ) และยื่นสรุปภาษีเงินเดือนประจำปี (ภ.ง.ด.1ก) ให้ คุณไม่ต้องกรอกอะไร")));
  b.appendChild(foot(btn("pill soft", L("Download for Excel", "ดาวน์โหลดเป็น Excel"), function(){
    var out = [["Name ชื่อ", "Months เดือน", "Gross pay ค่าจ้างรวม", "Salary tax ภาษีเงินเดือน", "Social security ประกันสังคม", "Provident fund กองทุนสำรองเลี้ยงชีพ", "Net pay รับสุทธิ"]];
    rows.forEach(function(r){ out.push([r.name, r.n, r.gross, r.tax, r.sso, r.pvd, r.net]); }); out.push(["Total รวม", "", tt.gross, tt.tax, tt.sso, tt.pvd, tt.net]); hrSheetOut("payroll-" + yr + "-by-person.xlsx", out);
  }, "i-up"), btn("pill acc", L("Close", "ปิด"), closeGS)));
}

/* ── one sheet for the whole month: overtime, leave, bonus, commission, deductions ── */
var HR_MCOLS = [["days", "Days worked (daily staff) วันทำงาน (รายวัน)"], ["ot", "Overtime hours โอที (ชม.)"], ["hol", "Holiday work hours ทำงานวันหยุด (ชม.)"], ["holot", "Holiday overtime hours โอทีวันหยุด (ชม.)"],
  ["sick", "Sick days ลาป่วย (วัน)"], ["annual", "Annual leave days ลาพักร้อน (วัน)"], ["personal", "Personal leave days ลากิจ (วัน)"], ["unpaid", "Unpaid leave days ลาไม่รับค่าจ้าง (วัน)"], ["absent", "Absent days ขาดงาน (วัน)"],
  ["bonus", "Bonus โบนัส (บาท)"], ["comm", "Commission ค่าคอมมิชชัน (บาท)"], ["dil", "Diligence allowance เบี้ยขยัน (บาท)"], ["svc", "Service charge เซอร์วิสชาร์จ (บาท)"], ["ded", "Deduction รายการหัก (บาท)"]];
var HR_MLOG = ["ot", "hol", "holot", "sick", "annual", "personal", "unpaid", "absent"], HR_MRUN = ["bonus", "comm", "dil", "svc", "ded"];
function monthSheetOut(u){
  var H = hrEnsure(u), ym = payKey(), per = hrPeriod(u, ym), RUN = hrRun(u, ym), rows = [["Name ชื่อ"].concat(HR_MCOLS.map(function(c){ return c[1]; }))];
  u.team.filter(function(p){ return hrActive(p, per); }).forEach(function(p){
    var sum = {}; H.log.forEach(function(e){ if (e.pid === p.id && e.from >= per[0] && e.from <= per[1]) sum[e.kind] = (sum[e.kind] || 0) + (+e.hours || +e.days || 0); });
    rows.push([p.name].concat(HR_MCOLS.map(function(c){ var k = c[0]; return k === "days" ? (p.type === "daily" && RUN.days[p.id] != null ? RUN.days[p.id] : "") : HR_MLOG.indexOf(k) >= 0 ? (sum[k] || "") : (RUN[k][p.id] || ""); })));
  });
  hrSheetOut("thuragirl-month-" + ym + ".xlsx", rows, [26].concat(HR_MCOLS.map(function(){ return 18; })));
}
function monthSheetIn(u, rows){
  var H = hrEnsure(u), ym = payKey(), per = hrPeriod(u, ym), RUN = hrRun(u, ym), n = 0, miss = [], at = per[1] > today() ? today() : per[1];
  rows.slice(1).forEach(function(r){
    if (!r[0]) return; var p = hrFind(u, r[0]); if (!p){ if (miss.indexOf(r[0]) < 0) miss.push(r[0]); return; }
    n++; H.log = H.log.filter(function(e){ return !(e.pid === p.id && e.from >= per[0] && e.from <= per[1] && HR_MLOG.indexOf(e.kind) >= 0); });
    HR_MCOLS.forEach(function(c, i){
      var k = c[0], v = num(r[i + 1]); v = v > 0 ? v : 0;
      if (k === "days"){ if (p.type === "daily"){ if (String(r[i + 1]) === "") delete RUN.days[p.id]; else RUN.days[p.id] = v; } }
      else if (HR_MLOG.indexOf(k) >= 0){ if (v){ var e = { id: "s" + p.id + k, pid: p.id, kind: k, from: at, note: L("From the monthly sheet", "จากไฟล์ประจำเดือน"), src: "sheet" }; if (hrKind(k)[2] === "hours") e.hours = v; else e.days = v; H.log.push(e); } }
      else RUN[k][p.id] = v;
    });
  });
  save(); closeGS(); hrRe();
  toast(n ? L(n + " people updated from the sheet." + (miss.length ? " Not on the team: " + miss.slice(0, 3).join(", ") + "." : ""), "อัปเดต " + n + " คนจากไฟล์แล้ว" + (miss.length ? " ไม่มีในทีม: " + miss.slice(0, 3).join(", ") : "")) : L("No names in the sheet match your team", "ไม่มีชื่อในไฟล์ที่ตรงกับทีมของคุณ"));
}
function openMonthSheet(){
  var u = me(), b = openGS(L("Team", "ทีม"), L("This month in one sheet", "ทั้งเดือนในไฟล์เดียว"), L("Overtime, leave, bonus, commission and deductions for everyone", "โอที วันลา โบนัส ค่าคอมมิชชัน และรายการหักของทุกคน"));
  b.setAttribute("data-noi18n", "");
  var ol = el("ol", "st-list"); [L("Download the sheet. Your staff are already in it, with what you have logged so far.", "ดาวน์โหลดไฟล์ มีรายชื่อพนักงานและรายการที่บันทึกไว้แล้วอยู่ในนั้น"), L("Fill in the numbers in Excel. Leave a cell empty for nothing.", "กรอกตัวเลขใน Excel ช่องไหนไม่มีก็เว้นว่างไว้"), L("Upload it here. ThuraGirl works out the pay.", "อัปโหลดกลับมาที่นี่ ธุระเกิร์ลคิดเงินเดือนให้")].forEach(function(t){ ol.appendChild(el("li", "", t)); });
  b.appendChild(ol);
  b.appendChild(el("p", "tnote", L("The sheet replaces this month's overtime and leave for the people in it. Maternity and other long leave stay as logged.", "ไฟล์นี้จะแทนที่โอทีและวันลาของเดือนนี้สำหรับคนที่อยู่ในไฟล์ ส่วนลาคลอดและการลายาวอื่น ๆ คงไว้ตามที่บันทึก")));
  b.appendChild(foot(btn("pill soft", L("Download the sheet", "ดาวน์โหลดไฟล์"), function(){ monthSheetOut(u); }, "i-up"), btn("pill acc", L("Upload the sheet", "อัปโหลดไฟล์"), function(){ hrFile(".xlsx,.xls,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", function(f){ hrSheetIn(f, function(rows){ monthSheetIn(u, rows); }); }); })));
}

/* ── staff sheet with every detail the owner may have; only the first four columns are needed ── */
var HR_SCOLS = ["Name ชื่อ *", "Job ตำแหน่ง *", "Paid by: month, day or hour จ่ายแบบ: เดือน วัน หรือ ชั่วโมง *", "Rate in baht ค่าจ้าง (บาท) *", "Start date วันเริ่มงาน (YYYY-MM-DD)", "ID card or passport เลขบัตรประชาชนหรือพาสปอร์ต", "Date of birth วันเกิด (YYYY-MM-DD)", "Bank ธนาคาร", "Account number เลขบัญชี",
  "Fixed allowance a month ค่าตอบแทนประจำต่อเดือน (บาท)", "Social security number เลขประกันสังคม", "Provident fund member: yes or no สมาชิกกองทุนสำรองเลี้ยงชีพ: ใช่ หรือ ไม่", "Foreign worker nationality สัญชาติ (แรงงานต่างด้าว)", "Work permit number เลขใบอนุญาตทำงาน", "Work permit ends ใบอนุญาตหมดอายุ (YYYY-MM-DD)", "Visa ends วีซ่าหมดอายุ (YYYY-MM-DD)"];
openImport = function(){
  var u = me(), b = openGS(L("Team", "ทีม"), L("Add people from Excel", "เพิ่มพนักงานจาก Excel"), L("One row per person", "หนึ่งแถวต่อหนึ่งคน"));
  b.setAttribute("data-noi18n", "");
  b.appendChild(el("p", "st-p", L("Only the first four columns are needed: name, job, how they are paid and the rate. Fill in the rest if you have it. A name already on the team is updated, not added twice.", "ต้องกรอกแค่สี่คอลัมน์แรก: ชื่อ ตำแหน่ง แบบการจ่าย และค่าจ้าง ที่เหลือกรอกเท่าที่มี ถ้าชื่อมีอยู่ในทีมแล้วจะอัปเดตข้อมูล ไม่เพิ่มซ้ำ")));
  b.appendChild(el("p", "tnote", L("Tax allowances are not in the sheet. Take a photo of each person's signed tax form and your CPA partner enters them.", "ค่าลดหย่อนภาษีไม่อยู่ในไฟล์นี้ ถ่ายรูปแบบฟอร์มที่พนักงานเซ็นแล้ว ผู้สอบบัญชีจะกรอกให้")));
  var isD = function(v){ return /^\d{4}-\d\d-\d\d$/.test(v) ? v : ""; };
  b.appendChild(foot(btn("pill soft", L("Download the sheet", "ดาวน์โหลดไฟล์"), function(){
    var rows = [HR_SCOLS, ["Somsri Jaidee", "Cashier", "month", 16000, today(), "", "1998-05-20", "KBank", "", 500, "", "no", "", "", "", ""], ["Boonmee Dee", "Kitchen helper", "day", 400, today(), "", "", "", "", "", "", "", "", "", "", ""]];
    hrSheetOut("thuragirl-staff.xlsx", rows, HR_SCOLS.map(function(h, i){ return i < 2 ? 22 : 20; }));
  }, "i-up"), btn("pill acc", L("Upload the sheet", "อัปโหลดไฟล์"), function(){ hrFile(".xlsx,.xls,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", function(f){ hrSheetIn(f, function(rows){
    var add = 0, upd = 0;
    rows.slice(1).forEach(function(c){
      if (!c[0] || !(num(c[3]) > 0)) return;
      var ty = /^d|วัน/i.test(c[2]) ? "daily" : /^h|ชั่วโมง/i.test(c[2]) ? "hourly" : "monthly", r = num(c[3]), p = hrFind(u, c[0]), isNew = !p;
      if (isNew){ p = { id: hrId(), name: c[0], sso: "yes", ssoNo: "", ly01: "", allow: 0, idno: "", bank: "", acct: "" }; u.team.push(p); add++; } else upd++;
      p.role = c[1] || p.role || "Staff"; p.type = ty; p.rate = r; p.pay = ty === "monthly" ? r : ty === "daily" ? r * 26 : r * (p.hours || 120);
      p.start = isD(c[4]) || p.start || today(); if (c[5]) p.idno = c[5]; if (isD(c[6])) p.dob = c[6]; if (c[7]) p.bank = c[7]; if (c[8]) p.acct = c[8];
      if (c[9] !== "" && c[9] != null && num(c[9]) >= 0) p.allow = num(c[9]); if (c[10]) p.ssoNo = c[10]; if (c[11]) p.pvd = /^(y|ใช่)/i.test(c[11]);
      if (c[12] || c[13]) p.foreign = { nat: c[12] || "", permit: c[13] || "", permitExp: isD(c[14]), visaExp: isD(c[15]) };
    });
    save(); closeGS(); hrRe();
    toast(add + upd ? L(add + " added, " + upd + " updated. The tags show what is still missing.", "เพิ่ม " + add + " คน อัปเดต " + upd + " คน ป้ายกำกับบอกว่ายังขาดอะไร") : L("No rows with a name and a rate", "ไม่มีแถวที่มีชื่อและค่าจ้าง"));
  }); }); })));
};

/* ── payroll taxes in plain words: amount, pay by, filed, paid. The forms and files are the CPA partner's side. ── */
var HR_TAXN = { pnd1: ["Salary tax", "ภาษีเงินเดือน"], sso: ["Social security", "ประกันสังคม"] };
var HR_TAXS = { estimated: ["Estimate", "ประมาณการ"], confirmed: ["With your CPA partner", "อยู่กับผู้สอบบัญชี"], filed: ["Filed, to pay", "ยื่นแล้ว รอจ่าย"], paid: ["Paid", "จ่ายแล้ว"] };
function hrTaxList(u){ var B = books(u); if (!B) return []; try { return taxFilings(u, B).list.filter(function(f){ return HR_TAXN[f.k]; }); } catch (e) { return []; } }
function hrRcptKey(f){ return f.k + ":" + f.key; }
function payTaxCard(u, root){
  var list = hrTaxList(u); if (!list.length) return;
  var H = hrEnsure(u), c = card(L("Tax and social security on pay", "ภาษีและประกันสังคมจากเงินเดือน"));
  c.appendChild(el("p", "st-p", L("Taken from pay each month and sent to the government the month after. ThuraGirl prepares it, your CPA partner files it, you pay it.", "หักจากค่าจ้างทุกเดือนแล้วนำส่งรัฐในเดือนถัดไป ธุระเกิร์ลเตรียมให้ ผู้สอบบัญชียื่นให้ คุณเป็นคนจ่าย")));
  var wrap = el("div", "hrrun");
  list.forEach(function(f){
    var r = el("button", "hrr"); r.type = "button"; var a = el("div", "a");
    var nb = el("b", "", L(HR_TAXN[f.k][0], HR_TAXN[f.k][1])); nb.appendChild(el("span", "tech", " (" + techTx(f.form) + ")")); nb.appendChild(document.createTextNode(" · " + hrT(f.month))); a.appendChild(nb);
    a.appendChild(el("small", "", f.st === "paid" ? L("Paid " + nice(f.paidOn), "จ่ายแล้ว " + dates(nice(f.paidOn))) + (H.rcpt && H.rcpt[hrRcptKey(f)] ? L(" · receipt kept", " · เก็บใบเสร็จแล้ว") : "") : L("Pay by " + nice(f.due), "จ่ายภายใน " + dates(nice(f.due)))));
    r.appendChild(a); var rt = el("span", "hrtx"); rt.appendChild(el("span", "num", baht(f.amt))); rt.appendChild(el("span", "txs " + f.st, L(HR_TAXS[f.st][0], HR_TAXS[f.st][1]))); r.appendChild(rt);
    r.addEventListener("click", function(){ openPayTax(f); }); wrap.appendChild(r);
  });
  c.appendChild(wrap);
  if (!H.set.cpaAuth) c.appendChild(authRow(u));
  root.appendChild(c);
}
function authRow(u){
  var H = hrEnsure(u);
  return qrow(L("Let your CPA partner file for you", "ให้ผู้สอบบัญชียื่นแทนคุณ"), L("A one-time permission to file salary tax and social security in your company's name. You still approve and pay.", "อนุญาตครั้งเดียวให้ยื่นภาษีเงินเดือนและประกันสังคมในนามบริษัท คุณยังเป็นคนอนุมัติและจ่ายเอง"), [L("Yes", "ใช่"), L("Not yet", "ยังก่อน")], H.set.cpaAuth ? L("Yes", "ใช่") : L("Not yet", "ยังก่อน"), function(v){ H.set.cpaAuth = v === L("Yes", "ใช่") ? Date.now() : 0; save(); hrRe(); if (H.set.cpaAuth) toast(L("Thank you. Your CPA partner can now file for you.", "ขอบคุณค่ะ ผู้สอบบัญชียื่นแทนคุณได้แล้ว")); });
}
function openPayTax(f){
  var u = me(), H = hrEnsure(u), key = hrRcptKey(f), nm = L(HR_TAXN[f.k][0], HR_TAXN[f.k][1]);
  var b = openGS(L("Payroll", "เงินเดือน"), nm, hrT(f.month) + " · " + baht(f.amt)); gsTech(techTx(f.form)); b.setAttribute("data-noi18n", "");
  var order = ["estimated", "confirmed", "filed", "paid"], at = order.indexOf(f.st), tl = el("div", "tx-tl");
  var DESC = { estimated: f.st === "estimated" ? L("Worked out from this month's pay. It can still change until payroll is approved.", "คิดจากเงินเดือนเดือนนี้ ยังเปลี่ยนได้จนกว่าจะอนุมัติเงินเดือน") : L("Worked out from the month's approved pay.", "คิดจากเงินเดือนที่อนุมัติแล้วของเดือนนั้น"),
    confirmed: L("Final figure. ThuraGirl has prepared the filing and sent it to your CPA partner to check and file.", "ยอดสุดท้าย ธุระเกิร์ลเตรียมเอกสารและส่งให้ผู้สอบบัญชีตรวจและยื่นแล้ว"),
    filed: f.st === "paid" ? L("Filed for you by your CPA partner.", "ผู้สอบบัญชียื่นให้แล้ว") : L("Filed for you. Pay " + baht(f.amt) + " by " + nice(f.due) + ".", "ยื่นให้แล้ว จ่าย " + baht(f.amt) + " ภายใน " + dates(nice(f.due))),
    paid: f.st === "paid" ? L("Found in your bank statement on " + nice(f.paidOn) + ".", "พบรายการจ่ายในสเตทเมนต์เมื่อ " + dates(nice(f.paidOn))) : L("ThuraGirl spots the payment in your bank statement.", "ธุระเกิร์ลจะเห็นรายการจ่ายในสเตทเมนต์เอง") };
  order.forEach(function(s, i){ var r = el("div", "tx-st" + (i <= at ? " on" : "")); r.appendChild(el("i")); var t = el("div"); t.appendChild(el("b", "", L(HR_TAXS[s][0], HR_TAXS[s][1]))); t.appendChild(el("small", "", DESC[s])); r.appendChild(t); tl.appendChild(r); });
  b.appendChild(tl);
  if (f.k === "sso") b.appendChild(el("p", "tnote", L("Half was taken from your staff's pay and half is the company's share.", "ครึ่งหนึ่งหักจากค่าจ้างพนักงาน อีกครึ่งเป็นส่วนที่บริษัทสมทบ")));
  var have = H.rcpt && H.rcpt[key], can = at >= 2;
  if (have) b.appendChild(el("p", "okt", L("Receipt kept: " + have.name, "เก็บใบเสร็จแล้ว: " + have.name)));
  if (can) b.appendChild(el("p", "tnote", L("The receipt is kept as proof of payment. It is not counted as a new expense, because this cost is already in your payroll.", "ใบเสร็จเก็บไว้เป็นหลักฐานการจ่าย ไม่นับเป็นค่าใช้จ่ายใหม่ เพราะต้นทุนนี้อยู่ในเงินเดือนแล้ว")));
  else b.appendChild(el("p", "tnote", L("Nothing for you to do yet. ThuraGirl tells you when it is time to pay.", "ตอนนี้ยังไม่ต้องทำอะไร ธุระเกิร์ลจะแจ้งเมื่อถึงเวลาจ่าย")));
  var up = btn("pill acc", have ? L("Replace receipt", "เปลี่ยนใบเสร็จ") : L("Add receipt", "แนบใบเสร็จ"), function(){ hrFile("image/*,application/pdf", function(file){ H.rcpt = H.rcpt || {}; H.rcpt[key] = { name: file.name, at: Date.now() }; save(); hrRe(); openPayTax(f); toast(L("Receipt kept as proof of payment", "เก็บใบเสร็จเป็นหลักฐานการจ่ายแล้ว")); }); }, "i-up");
  b.appendChild(can ? foot(btn("pill soft", L("Close", "ปิด"), closeGS), up) : foot(btn("pill acc", L("Close", "ปิด"), closeGS)));
}

/* ── put the new cards on the Team page and in Settings ── */
var _hr2RenderTeam = renderTeam;
renderTeam = function(){
  var u = me(); hrEnsure(u); hrHistSeed(u); _hr2RenderTeam();
  var root = $("#b-team"), sw = $(".set-sw", root);
  if (u.team.length){
    var tc = $$(".setc", root).filter(function(c){ var b = $(".chips", c); return b && /time clock|เครื่องสแกนเวลา/.test(b.textContent); })[0];
    if (tc) $(".chips", tc).insertBefore(btn("pill soft act", L("Fill in one sheet", "กรอกในไฟล์เดียว"), openMonthSheet), $(".chips", tc).children[1] || null);
    payTaxCard(u, root); histCard(u, root);
  }
  if (sw) root.appendChild(sw);
};
var _hr2PaySet = paySetCard;
paySetCard = function(u, root){ _hr2PaySet(u, root); var cs = $$(".setc", root), c = cs[cs.length - 1], note = c && $(".tnote", c); if (c) c.insertBefore(authRow(u), note); };
var _hr2MoreTasks = moreTasks;
moreTasks = function(u, B, out){
  _hr2MoreTasks(u, B, out);
  if (!(u.team || []).length) return; var H = hrEnsure(u);
  if (!H.set.cpaAuth && hrMonths(u).length) out.push({ k: "cpa-auth", ic: "i-doc", t: "Let your CPA partner file your payroll taxes", m: "A one-time permission", late: { txt: "Takes a minute", cls: "" }, btn: "Open", rank: 5, fn: function(){ var uu = me(); uu.fold = uu.fold || {}; uu.fold.paytax = 1; save(); go("team"); },
    story: { h: "One permission for your CPA partner", p: "So they can file salary tax and social security in your company's name. You still approve and pay." } });
  hrTaxList(u).forEach(function(f){ if (f.st !== "filed") return; var t = today();
    out.push({ k: "ptax:" + hrRcptKey(f), ic: "i-pay", t: "Pay " + HR_TAXN[f.k][0].toLowerCase() + " for " + f.month, m: "Filed for you by your CPA partner", amt: f.amt, late: { txt: f.due < t ? lateTxt(f.due) : "Pay by " + nice(f.due), cls: f.due < t ? "bad" : diffDays(f.due, t) <= 3 ? "warn" : "" }, btn: "See", rank: f.due < t ? 2 : 4, fn: function(){ go("team"); openPayTax(f); } }); });
};
(function(){
  var X = { "Let your CPA partner file your payroll taxes": "ให้ผู้สอบบัญชียื่นภาษีจากเงินเดือนแทนคุณ", "A one-time permission": "อนุญาตครั้งเดียว", "Open": "เปิด", "See": "ดู", "Filed for you by your CPA partner": "ผู้สอบบัญชียื่นให้แล้ว",
    "One permission for your CPA partner": "อนุญาตผู้สอบบัญชีหนึ่งครั้ง", "So they can file salary tax and social security in your company's name. You still approve and pay.": "เพื่อให้ยื่นภาษีเงินเดือนและประกันสังคมในนามบริษัทได้ คุณยังเป็นคนอนุมัติและจ่ายเอง",
    "Kitchen helper": "ผู้ช่วยครัว", "Dishwasher": "พนักงานล้างจาน", "Cashier": "แคชเชียร์" };
  for (var k in X) if (!TH.hasOwnProperty(k)) TH[k] = X[k];
  RULES.push([/^Pay (salary tax|social security) for (.+)$/, function(m){ return "จ่าย" + (m[1] === "salary tax" ? "ภาษีเงินเดือน" : "ประกันสังคม") + "ของ" + T(m[2]); }], [/^Pay by (.+)$/, function(m){ return "จ่ายภายใน " + dates(m[1]); }]);
})();

/* plain words first, the technical name as a small bracketed remark (Chet, 30 Nov 2026) */
function gsTech(code){ $("#gs-t").appendChild(el("span", "tech", " (" + code + ")")); }
function techTx(form){ return lang() === "th" ? (FORM_TH[form] || form) : form; }
(function(){ var N = { "Salary tax": "ภาษีเงินเดือน", "Social security": "ประกันสังคม", "Company income tax": "ภาษีเงินได้นิติบุคคล", "VAT": "ภาษีมูลค่าเพิ่ม", "Withholding tax on rent and services": "ภาษีหัก ณ ที่จ่าย ค่าเช่าและค่าบริการ" }; for (var n in N) if (!TH.hasOwnProperty(n)) TH[n] = N[n];
  for (var k in FORM_TH){ var a = "(" + k + ")"; if (!TH.hasOwnProperty(a)) TH[a] = "(" + FORM_TH[k] + ")"; }
  RULES.push([/^File (.+) \((.+)\)$/, function(m){ return "ยื่น" + T(m[1]) + " (" + (FORM_TH[m[2]] || m[2]) + ")"; }]); })();
