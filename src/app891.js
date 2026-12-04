/* ── the brief through the day: fresh each morning, tucks into Home once read, turns into "Today so far" and then a "Day wrap", and resets overnight ── */
function briefHour(){ var m = location.search.match(/[?&]hour=(\d{1,2})/); return m ? +m[1] : new Date().getHours(); }
function briefPhase(){ var h = briefHour(); return h < 12 ? "morning" : h < 17 ? "midday" : "evening"; }
function briefName(ph){ return ph === "morning" ? L("The Morning Brief", "สรุปยามเช้า") : ph === "midday" ? L("Today so far", "วันนี้ถึงตอนนี้") : L("Day wrap", "สรุปท้ายวัน"); }
/* today's brief record. On a new day yesterday's is filed under Past briefs (last 14 kept) and a fresh one starts unread */
function briefDay(u){
  var d = today(), b = u.brief;
  if (!b || b.day !== d){
    if (b && b.sum){ u.briefs = [b].concat((u.briefs || []).filter(function(x){ return x.day !== b.day; })).slice(0, 14); }
    b = u.brief = { day: d, seen: 0, keys: null, sum: null };
    save();
  }
  return b;
}
function briefSeenToday(u){ var b = u.brief; return !!(b && b.day === today() && b.seen); }
/* first look of the day fixes the morning list; later views count what got done since */
function briefProgress(u, top){
  var b = briefDay(u);
  if (!b.keys){ b.keys = top.map(function(t){ return t.k; }); b.heads = {}; top.forEach(function(t){ b.heads[t.k] = t.h; }); save(); }
  return briefLive(u);
}
/* progress against this morning's list, worked out live so the Home strip is right without reopening the brief */
function briefLive(u){
  var b = briefDay(u); if (!b.keys) return null;
  var TK = tasks(u), B = books(u), p = B && B.pack;
  function isDone(k){ return k === "rev" ? !!(p && u.done["rev:" + p.key]) || !p : !TK.some(function(x){ return x.k === k; }); }
  var items = b.keys.map(function(k){ return { h: (b.heads || {})[k] || "", d: isDone(k) }; }).filter(function(x){ return x.h; });
  var done = b.keys.filter(isDone).length;
  return { done: done, total: b.keys.length, left: b.keys.length - done, items: items };
}
function briefSave(u, sum){ var b = briefDay(u); b.sum = sum; save(); }

/* the slim strip on Home: an invitation before it's read, the day's numbers after */
function briefStrip(u){
  var home = $("#b-home"), s = $("#b-tbrief"); if (!home) return;
  var B = u.hasData && books(u); if (!B || gated(u)){ if (s) s.remove(); return; }
  var b = briefDay(u), ph = briefPhase(), seen = !!b.seen, sum = briefLive(u) || b.sum || {};
  /* once everything on today's list is done, the strip says so once and then leaves Home. The Brief button still opens it */
  var allDone = seen && (!sum.total || !sum.left);
  if (allDone && b.doneShown){ if (s) s.remove(); return; }
  if (!s){ s = el("button", "tbrief"); s.type = "button"; s.id = "b-tbrief"; s.addEventListener("click", function(){ go("brief"); }); var w = $("#b-wel"); w.parentNode.insertBefore(s, w.nextSibling); }
  s.setAttribute("data-noi18n", ""); s.classList.toggle("fresh", !seen); s.textContent = "";
  var now = new Date(), th = lang() === "th";
  var dt = el("span", "tb-dt"); dt.appendChild(el("small", "", th ? now.toLocaleDateString("th-TH", { weekday: "short" }) : now.toLocaleDateString("en-GB", { weekday: "short" }).toUpperCase())); dt.appendChild(el("b", "num", String(now.getDate()))); s.appendChild(dt);
  var tx = el("span", "tb-tx");
  if (allDone){
    s.classList.add("alldone");
    tx.appendChild(el("b", "", sum.total ? L("All done for today", "วันนี้เรียบร้อยหมดแล้ว") : L("Nothing needs you today", "วันนี้ไม่มีอะไรต้องทำ")));
    tx.appendChild(el("small", "", L("Your brief stays under Brief", "ดูสรุปได้ที่ปุ่มสรุป")));
    b.doneShown = Date.now(); save();
    setTimeout(function(){ s.classList.add("gone"); setTimeout(function(){ if (s.parentNode) s.remove(); }, calm ? 0 : 480); }, 2600);
  } else if (!seen){
    tx.appendChild(el("b", "", ph === "morning" ? L("Your Morning Brief is ready", "สรุปยามเช้าพร้อมแล้ว") : ph === "midday" ? L("Your brief, so far today", "สรุปของวันนี้ถึงตอนนี้") : L("Your day wrap is ready", "สรุปท้ายวันพร้อมแล้ว")));
    tx.appendChild(el("small", "", L("Two minutes, the day at a glance", "สองนาที เห็นภาพรวมของวัน")));
  } else {
    tx.appendChild(el("b", "", briefName(ph)));
    var bits = [];
    if (sum.total) bits.push(ph === "evening" ? L(sum.done + " of " + sum.total + " done", "ทำแล้ว " + sum.done + " จาก " + sum.total) : sum.left ? L(sum.left + " still need you", "รอคุณอีก " + sum.left) : L("All done", "เรียบร้อยหมดแล้ว"));
    else bits.push(L("Nothing urgent", "ไม่มีเรื่องด่วน"));
    bits.push(L("Cash ", "เงินสด ") + baht(B.cash));
    tx.appendChild(el("small", "num", bits.join(" · ")));
  }
  s.appendChild(tx);
  if (allDone){ var ok = el("i", "tb-ring ok"); ok.style.setProperty("--p", 100); ok.innerHTML = '<em><svg class="i"><use href="#i-check"/></svg></em>'; s.appendChild(ok); }
  else if (seen && sum.total){ var ring = el("i", "tb-ring"); ring.style.setProperty("--p", Math.round(sum.done / sum.total * 100)); ring.appendChild(el("em", "num", sum.done + "/" + sum.total)); s.appendChild(ring); }
  s.insertAdjacentHTML("beforeend", '<svg class="i tb-go"><use href="#i-chevr"/></svg>');
  s.setAttribute("aria-label", tx.textContent);
}
/* coming back from the brief, the page folds itself into the strip */
/* the class comes off as soon as the move ends. Left on, the browser would replay it every time Home is shown again */
function briefTuck(){
  var s = $("#b-tbrief"); if (!s || calm) return;
  s.classList.remove("tuck"); void s.offsetWidth; s.classList.add("tuck");
  var off = function(){ s.classList.remove("tuck"); s.removeEventListener("animationend", off); s.removeEventListener("animationcancel", off); clearTimeout(t); };
  var t = setTimeout(off, 700); s.addEventListener("animationend", off); s.addEventListener("animationcancel", off);
}

/* ── one day, from the bank lines: what came in, what went out, and the largest of each ── */
function dayFlow(u, d){
  var o = { inc: 0, out: 0, nin: 0, nout: 0, bigIn: null, bigOut: null };
  (u.tx || []).forEach(function(x){ if (x.d !== d) return;
    if (x.a > 0){ o.inc += x.a; o.nin++; if (!o.bigIn || x.a > o.bigIn.a) o.bigIn = x; }
    else if (x.a < 0){ o.out -= x.a; o.nout++; if (!o.bigOut || x.a < o.bigOut.a) o.bigOut = x; } });
  o.net = o.inc - o.out; return o;
}
function cashAt(B, d){ for (var i = 0; i < B.series.length; i++) if (B.series[i][0] === d) return B.series[i][1]; return null; }
/* what the same weekday usually brings in: the four before it, when the books go back that far */
function usualIn(u, B, d){
  var v = [], i; for (i = 1; i <= 4; i++){ var p = addDays(d, -7 * i); if (p >= B.first) v.push(dayFlow(u, p).inc); }
  return v.length >= 3 ? v.reduce(function(a, b){ return a + b; }, 0) / v.length : null;
}
/* bank lines come in capitals. Shown as names: short codes (MEA, CP, QR) keep their capitals */
function txName(t){ return String(t || "").trim().split(/\s+/).map(function(w){ return w.length <= 3 || /\d/.test(w) ? w : w.charAt(0) + w.slice(1).toLowerCase(); }).join(" "); }
function wdName(d, th, long){ return d.toLocaleDateString(th ? "th-TH" : "en-GB", { weekday: long ? "long" : "short" }); }
function dLabel(s, th, long){ var d = day(s); return (long ? wdName(d, th, true) + (th ? "ที่ " : " ") : "") + d.getDate() + " " + (th ? mth(MONTH[d.getMonth()]) : long ? MONTH[d.getMonth()].slice(0, 3) : MONTH[d.getMonth()]); }
function secHead(title, kick){ var h = el("div", "mb-sh"); h.setAttribute("data-noi18n", ""); h.appendChild(el("span", "mb-kick", kick)); h.appendChild(el("h2", "", title)); return h; }
/* the money block shared by the wrap and by each past day: net for the day, in against out, and the largest line each way */
function flowCard(u, B, d, opt){
  var th = lang() === "th", f = dayFlow(u, d), c = el("div", "mw-flow"); c.setAttribute("data-noi18n", "");
  if (!f.nin && !f.nout){ c.appendChild(el("p", "mw-none", d > B.asOf ? L("The bank statement does not reach this day yet. The numbers show up once the next one is in.", "รายการเดินบัญชียังมาไม่ถึงวันนี้ ตัวเลขจะขึ้นเมื่อได้รายการชุดถัดไป") : L("No money moved on this day.", "วันนี้ไม่มีเงินเข้าหรือออก"))); return c; }
  var net = el("div", "mw-net"); net.appendChild(el("span", "", f.net >= 0 ? L("More came in than went out", "เงินเข้ามากกว่าเงินออก") : L("More went out than came in", "เงินออกมากกว่าเงินเข้า")));
  net.appendChild(el("b", "num " + (f.net >= 0 ? "up" : "dn"), (f.net >= 0 ? "+" : "−") + baht(Math.abs(f.net)))); c.appendChild(net);
  var bar = el("div", "mw-bar"), bi = el("i"); bi.style.width = Math.max(4, Math.min(96, f.inc / (f.inc + f.out) * 100)).toFixed(1) + "%"; bar.appendChild(bi); bar.setAttribute("aria-hidden", "true"); c.appendChild(bar);
  var io = el("div", "mw-io");
  [["in", L("Came in", "เงินเข้า"), f.inc, f.nin], ["out", L("Went out", "เงินออก"), f.out, f.nout]].forEach(function(x){
    var k = el("div", "mw-k " + x[0]); k.appendChild(el("small", "", x[1])); k.appendChild(el("b", "num", baht(x[2])));
    k.appendChild(el("span", "", L(x[3] + (x[3] === 1 ? " payment" : " payments"), x[3] + " รายการ"))); io.appendChild(k); });
  c.appendChild(io);
  var cs = cashAt(B, d);
  if (opt && opt.close && cs != null){ var cl = el("div", "mw-ln"); cl.appendChild(el("span", "", L("Cash at the end of the day", "เงินสดตอนสิ้นวัน"))); cl.appendChild(el("b", "num", baht(cs))); c.appendChild(cl); }
  [[f.bigIn, L("Largest in", "เข้ามากสุด")], [f.bigOut, L("Largest out", "ออกมากสุด")]].forEach(function(x){ if (!x[0]) return;
    var r = el("div", "mw-ln"), n = el("span", ""); n.appendChild(el("small", "", x[1])); n.appendChild(document.createTextNode(txName(x[0].t))); r.appendChild(n); r.appendChild(el("b", "num", baht(Math.abs(x[0].a)))); c.appendChild(r); });
  if (opt && opt.usual){ var us = usualIn(u, B, d);
    if (us != null && us > 0 && f.inc > 0){ var df = Math.round((f.inc - us) / us * 100), wdn = wdName(day(d), th, true), ub = baht(Math.round(us / 100) * 100), p = el("p", "mw-tip");
      p.innerHTML = '<svg class="i" aria-hidden="true"><use href="#i-trend"/></svg><span>' + (Math.abs(df) < 5
        ? L("Right in line with a usual " + esc(wdn) + ", which brings in about <b>" + ub + "</b>.", "ใกล้เคียงกับ" + esc(wdn) + "ทั่วไป ซึ่งมีเงินเข้าราว <b>" + ub + "</b>")
        : L("A usual " + esc(wdn) + " brings in about <b>" + ub + "</b>. This one was <b>" + Math.abs(df) + "% " + (df > 0 ? "above" : "below") + "</b>.", esc(wdn) + "ทั่วไปมีเงินเข้าราว <b>" + ub + "</b> วันนี้" + (df > 0 ? "มากกว่า" : "น้อยกว่า") + "ปกติ <b>" + Math.abs(df) + "%</b>")) + "</span>";
      c.appendChild(p); } }
  return c;
}
/* the wrap, part one: how the latest day in the bank went */
function wrapDay(u, B, wrap){
  var th = lang() === "th", d = B.asOf, t = today(), s = el("section", "mb-sec mw");
  s.appendChild(secHead(d === t ? L("Today's money", "เงินของวันนี้") : d === addDays(t, -1) ? L("Yesterday's money", "เงินของเมื่อวาน") : L("Money on " + dLabel(d, false), "เงินของวันที่ " + dLabel(d, true)),
    d === t ? L("From your bank, as of this evening", "จากบัญชีธนาคาร ณ เย็นนี้") : L(dLabel(d, false, true) + ", the latest day in your bank statement", dLabel(d, true, true) + " วันล่าสุดในรายการเดินบัญชี")));
  var c = el("div", "mw-card"); c.appendChild(flowCard(u, B, d, { usual: true })); s.appendChild(c); wrap.appendChild(s);
}
/* the wrap, part two: what tomorrow starts with, and the money that moves over the next seven days */
function wrapTomorrow(u, B, wrap, acts, top){
  var th = lang() === "th", t = today(), end = addDays(t, 7), ev = [], n = top.length, s = el("section", "mb-sec mw");
  function inTop(k){ return top.some(function(x){ return x.k === k; }); }
  (u.bills || []).forEach(function(v){ if (!v.paid && v.due > t && v.due <= end && !inTop("bill:" + v.id)) ev.push({ d: v.due, t: L("Pay " + v.to, "จ่าย " + T_(v.to)), a: v.amount, dir: "out", fn: function(){ openBill(v); } }); });
  (u.invoices || []).forEach(function(v){ if (!v.paid && v.due > t && v.due <= end) ev.push({ d: v.due, t: L(v.to + " is due to pay you", "ครบกำหนดที่ " + v.to + " ต้องจ่าย"), a: invTotal(v), dir: "in", fn: function(){ openInvoice(v); } }); });
  if ((u.team || []).length && !u.done["pay:" + payKey()]){ var pd = payDay(), nP = u.team.length; if (pd > t && pd <= end) ev.push({ d: pd, t: L("Payroll for " + nP + (nP === 1 ? " person" : " people"), "จ่ายเงินเดือน " + nP + " คน"), a: payRun(u).net, dir: "out", fn: function(){ go("team"); } }); }
  var T = taxPack(u, B); if (T) T.forms.forEach(function(f){ if (f[3] > t && f[3] <= end && f[2] > 0) ev.push({ d: f[3], t: L(f[0] + " to the Revenue Department", "นำส่ง" + T_(f[0])), a: f[2], dir: "out", fn: openTax }); });
  ev.sort(function(a, z){ return a.d < z.d ? -1 : a.d > z.d ? 1 : z.a - a.a; });
  s.appendChild(secHead(L("Tomorrow", "พรุ่งนี้"), n ? L(n === 1 ? "Start with this one" : "Start with these " + n, "เริ่มจาก " + n + " เรื่องนี้ก่อน") : L("Nothing is waiting for you", "ไม่มีอะไรรออยู่")));
  if (acts) s.appendChild(acts);
  if (ev.length){
    var c = el("div", "mw-card"), h = el("div", "mw-ch"), out = ev.reduce(function(m, x){ return m + (x.dir === "out" ? x.a : 0); }, 0); h.setAttribute("data-noi18n", "");
    h.appendChild(el("b", "", L("Coming up in the next 7 days", "อีก 7 วันข้างหน้า"))); if (out) h.appendChild(el("small", "num", L(baht(out) + " going out", "เงินออกรวม " + baht(out)))); c.appendChild(h);
    ev.slice(0, 5).forEach(function(x){
      var r = el("button", "mw-ev"), dd = day(x.d), dy = el("span", "mw-evd"); r.type = "button"; r.setAttribute("data-noi18n", ""); r.addEventListener("click", x.fn);
      dy.appendChild(el("small", "", th ? wdName(dd, true) : wdName(dd, false).toUpperCase())); dy.appendChild(el("b", "num", String(dd.getDate()))); r.appendChild(dy);
      r.appendChild(el("span", "mw-evt", x.t)); r.appendChild(el("b", "num mw-eva " + x.dir, (x.dir === "in" ? "+" : "−") + baht(x.a))); c.appendChild(r); });
    if (ev.length > 5){ var mo = el("p", "mw-none"); mo.setAttribute("data-noi18n", ""); mo.textContent = L("And " + (ev.length - 5) + " more on Home.", "และอีก " + (ev.length - 5) + " รายการที่หน้าหลัก"); c.appendChild(mo); }
    s.appendChild(c);
  } else if (!acts){ var q = el("div", "mw-card"), qp = el("p", "mw-none", L("Nothing is due in or out over the next 7 days.", "อีก 7 วันข้างหน้ายังไม่มีรายการครบกำหนด")); qp.setAttribute("data-noi18n", ""); q.appendChild(qp); s.appendChild(q); }
  wrap.appendChild(s);
}

/* the week behind you: one tile per day, every day, whether or not the brief was opened. Each day shows how its money went,
   read from the bank lines, plus that morning's list when there was one. Read-only */
function pastBriefs(u, B, wrap){
  var th = lang() === "th", t = today(), saved = {}, days = [], i;
  (u.briefs || []).forEach(function(b){ if (b.sum) saved[b.day] = b; });
  for (i = 7; i >= 1; i--){ var d0 = addDays(t, -i); if (d0 >= B.first || saved[d0]) days.push(d0); }
  if (!days.length) return;
  var sec = el("section", "mb-sec mb-past"); sec.setAttribute("data-noi18n", "");
  sec.appendChild(secHead(L("Past briefs", "สรุปย้อนหลัง"), days.length === 1 ? L("Yesterday", "เมื่อวาน") : L("The last " + days.length + " days. Tap a day to look back", "ย้อนหลัง " + days.length + " วัน แตะวันที่เพื่อดู")));
  var dates = el("div", "mb-pdates"), panel = el("div", "mb-pday"); dates.setAttribute("role", "group"); dates.setAttribute("aria-label", L("Past briefs", "สรุปย้อนหลัง")); dates.style.setProperty("--n", days.length);
  function show(ix){
    $$("button", dates).forEach(function(x, j){ x.setAttribute("aria-pressed", String(j === ix)); });
    var d = days[ix], b = saved[d], sm = b && b.sum; panel.textContent = "";
    var top = el("div", "mb-pdh"); top.appendChild(el("b", "", dLabel(d, th, true)));
    top.appendChild(el("span", "mb-pst" + (sm && sm.total && sm.done === sm.total ? " ok" : ""), !sm ? L("Brief not opened", "ไม่ได้เปิดสรุป") : sm.total ? L(sm.done + " of " + sm.total + " done", "ทำแล้ว " + sm.done + " จาก " + sm.total) : L("Nothing needed you", "ไม่มีอะไรต้องทำ"))); panel.appendChild(top);
    panel.appendChild(flowCard(u, B, d, { close: true }));
    if (sm && (sm.items || []).length){
      var lst = el("div", "mb-pl"); lst.appendChild(el("small", "mb-plh", L("That morning's list", "รายการของเช้าวันนั้น")));
      sm.items.forEach(function(it){ var r = el("div", "mb-pit" + (it.d ? " d" : "")); r.innerHTML = '<svg class="i"><use href="#' + (it.d ? "i-check" : "i-clock") + '"/></svg>'; r.appendChild(el("span", "", T_(it.h))); r.appendChild(el("small", "", it.d ? L("Done", "เสร็จแล้ว") : L("Moved to the next day", "ยกไปวันถัดไป"))); lst.appendChild(r); });
      panel.appendChild(lst);
    }
  }
  days.forEach(function(d0, ix){
    var d = day(d0), bt = el("button", "mb-pd"), sm = saved[d0] && saved[d0].sum; bt.type = "button";
    bt.appendChild(el("small", "", th ? wdName(d, true) : wdName(d, false).toUpperCase()));
    bt.appendChild(el("b", "num", String(d.getDate())));
    bt.appendChild(el("i", "mb-pdot" + (!sm ? " off" : sm.total && sm.done < sm.total ? " part" : "")));
    bt.setAttribute("aria-label", dLabel(d0, th, true)); bt.addEventListener("click", function(){ show(ix); if (!calm){ panel.classList.remove("sw"); void panel.offsetWidth; panel.classList.add("sw"); } }); dates.appendChild(bt);
  });
  sec.appendChild(dates); sec.appendChild(panel); show(days.length - 1);
  wrap.appendChild(sec);
}
/* the demo comes with a few past days, so Past briefs has something to show */
function demoBriefs(u){
  if (u.briefs && u.briefs.length) return;
  var B = books(u); if (!B) return;
  var TK = tasks(u), heads = TK.slice(0, 3).map(function(x){ return x.story ? x.story.h : x.t; }); if (!heads.length) return;
  var pat = [[1, 1, 1], [1, 0, 1], [1, 1, 0], [1, 1, 1]];
  u.briefs = pat.map(function(dn, ix){
    var items = heads.map(function(h, j){ return { h: h, d: !!dn[j] }; }), done = items.filter(function(x){ return x.d; }).length;
    return { day: addDays(today(), -(ix + 1)), seen: 1, keys: [], sum: { cash: Math.round(B.cash - (ix + 1) * 8150), inc: Math.round(B.fin.mtd.rev * (1 - (ix + 1) * 0.06)), exp: Math.round(B.fin.mtd.exp * (1 - (ix + 1) * 0.05)), done: done, total: items.length, left: items.length - done, items: items } };
  });
}
