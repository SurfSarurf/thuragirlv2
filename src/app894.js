/* Chat actions in natural words, English and Thai: make an invoice, pay a bill, run payroll, log leave.
   Questions about amounts ("how much did I pay ...", "จ่ายค่าไฟไปเท่าไหร่") still go to the answers, not to an action. */
var ASKING = /how much|how many|what did|when did|did i|เท่าไหร่|เท่าไร|กี่|ไหม|มั้ย|หรือยัง|ยังไง|อะไรบ้าง|\?/i;
var ACTS = [
  ["invoice", /(create|make|new|send|write|issue|raise|draft|prepare|start)\b.*\b(invoice|bill to)|^invoice|(ออก|ทำ|สร้าง|เปิด|ส่ง|เขียน|ร่าง|ขอ|อยากได้|ต้องการ)\s*(ใบ\s*แจ้งหนี้|ใบวางบิล|ใบเรียกเก็บเงิน|ใบกำกับ|อินวอยซ์|invoice)|^(ใบ\s*แจ้งหนี้|ใบวางบิล|อินวอยซ์)\s*(ใหม่|ให้)|วางบิล(ลูกค้า|ให้)/i],
  ["payroll", /^(run|do|approve|open|show|start|check|prepare)\b.*\b(payroll|pay ?run|payslips?)|^payroll$|^pay (my |the )?(staff|team|employees|people|wages|salaries)|(ทำ|จ่าย|อนุมัติ|เปิด|ดู|รัน|เตรียม|คิด|คำนวณ)\s*(รอบ)?\s*(เงินเดือน|ค่าจ้าง|สลิป)|^(รอบ)?เงินเดือน(เดือนนี้)?$|สลิปเงินเดือน/i],
  ["leave", /\b(log|record|add|book|request|enter|mark)\b.*\b(leave|day off|days off|sick|absence|absent|overtime|ot)\b|^(sick|annual|personal) leave|(ลา\s*(งาน|ป่วย|กิจ|พักร้อน|คลอด)|ขอลา|วันลา|บันทึก\s*(การ)?ลา|ขาดงาน|บันทึก\s*(โอที|OT|ชั่วโมง|เวลา))/i],
  ["pay", /^(pay|i want to pay|i need to pay|make a payment|settle)\b|^(ช่วย)?(จ่าย|ชำระ|โอนจ่าย|โอนเงินจ่าย|เคลียร์)\s*(บิล|ค่า|เงิน|หนี้|ให้)|^(อยาก|ต้องการ|ขอ)\s*(จ่าย|ชำระ)/i]
];
/* "pay the electricity bill": when exactly one open bill fits the words, open it straight away */
var BILLWORDS = [[/electric|power|ไฟ/i, /electric|MEA|PEA|ไฟฟ้า/i], [/water|น้ำประปา|ค่าน้ำ/i, /water|MWA|PWA|ประปา/i], [/internet|wifi|เน็ต|อินเทอร์เน็ต/i, /internet|fibre|AIS|True|3BB|NT/i], [/rent|ค่าเช่า/i, /rent|property|tower|building|เช่า/i]];
function namedBill(u, t){
  var open = ((u && u.bills) || []).filter(function(v){ return !v.paid; }), lo = t.toLowerCase();
  var fit = open.filter(function(v){
    var to = String(v.to || ""), th = T_(to);
    if (to.split(/[\s()]+/).some(function(w){ return w.length > 3 && lo.indexOf(w.toLowerCase()) >= 0; }) || (th && th !== to && t.indexOf(th) >= 0)) return true;
    return BILLWORDS.some(function(p){ return p[0].test(t) && p[1].test(to); });
  });
  return fit.length === 1 ? fit[0] : null;
}
function chatAct(q){
  var t = String(q || "").trim(), u = me(); if (!t) return null;
  var hit = null; for (var i = 0; i < ACTS.length; i++) if (ACTS[i][1].test(t)){ hit = ACTS[i][0]; break; }
  if (!hit) return null;
  if (hit !== "invoice" && hit !== "leave" && ASKING.test(t)) return null;
  if (hit === "invoice"){ setTimeout(function(){ startInvoiceFlow(); }, 300); return L("Opening a new invoice for you.", "เปิดใบแจ้งหนี้ใบใหม่ให้แล้วค่ะ"); }
  if (hit === "pay"){ if (/เงินเดือน|ค่าจ้าง|payroll|wages|salar/i.test(t)) hit = "payroll"; else { var one = namedBill(u, t); if (one){ setTimeout(function(){ openBill(one); }, 300); return L("Opening the " + one.to + " bill, " + baht(one.amount) + ".", "เปิดบิล " + T_(one.to) + " " + baht(one.amount) + " ให้แล้วค่ะ"); } setTimeout(function(){ payPick(); }, 300); return L("Here are the bills I have. Pick one, or add a new one.", "นี่คือบิลที่มีอยู่ เลือกบิลที่จะจ่าย หรือเพิ่มบิลใหม่ได้เลยค่ะ"); } }
  var team = (u && u.team) || [];
  if (!team.length) return L("Add your team first on the Team page, then I can do payroll and leave for you.", "เพิ่มพนักงานในหน้าทีมก่อนนะคะ แล้วธุระเกิร์ลจะดูแลเงินเดือนและวันลาให้");
  if (hit === "payroll"){ setTimeout(function(){ hrOpenRun(); }, 300); return L("Opening this month's payroll.", "เปิดรอบเงินเดือนของเดือนนี้ให้แล้วค่ะ"); }
  var who = team.filter(function(p){ var n = String(p.name || "").trim(); if (!n) return false; var f = n.split(/\s+/)[0]; return t.toLowerCase().indexOf(f.toLowerCase()) >= 0; })[0];
  setTimeout(function(){ openLog(who ? who.id : undefined); }, 300);
  return who ? L("Logging leave or time for " + who.name + ".", "บันทึกวันลาหรือเวลาทำงานของ " + who.name + " ค่ะ") : L("Pick the person and the kind of leave or time.", "เลือกพนักงานและประเภทการลาหรือเวลาทำงานได้เลยค่ะ");
}
brain = (function(orig){ return function(q){ var a = chatAct(q); return a != null ? a : orig(q); }; })(brain);
