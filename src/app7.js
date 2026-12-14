/* ── morning brief ── */
function catsBetween(u, a, b){ var o = {}; (u.tx || []).forEach(function(x){ if (x.d < a || x.d > b || x.a >= 0) return; var c = cat(x.t, x.a); o[c] = (o[c] || 0) - x.a; }); return o; }
function sparkSvg(vals, w, h){
  var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals); if (hi === lo){ hi++; lo--; }
  var pad = 3, pts = vals.map(function(v, i){ return (pad + i / (vals.length - 1) * (w - pad * 2)).toFixed(1) + "," + (h - pad - (v - lo) / (hi - lo) * (h - pad * 2)).toFixed(1); });
  return '<svg class="br-spk" viewBox="0 0 ' + w + " " + h + '" preserveAspectRatio="none" aria-hidden="true"><polyline points="' + pts.join(" ") + '"/><circle cx="' + pts[pts.length - 1].split(",")[0] + '" cy="' + pts[pts.length - 1].split(",")[1] + '" r="2.6"/></svg>';
}
/* draw the sparkline at the size it is shown, so the line and the end dot are never stretched or squashed; redraw when its box changes */
function fitSpark(svg, vals){
  if (!svg || svg.tagName.toLowerCase() !== "svg") return;
  function draw(){ var r = svg.getBoundingClientRect(), w = Math.round(r.width), h = Math.round(r.height); if (w < 10 || h < 10 || (svg._w === w && svg._h === h)) return; svg._w = w; svg._h = h;
    var tmp = document.createElement("div"); tmp.innerHTML = sparkSvg(vals, w, h); var n = tmp.firstChild; svg.setAttribute("viewBox", n.getAttribute("viewBox")); svg.innerHTML = n.innerHTML; }
  requestAnimationFrame(draw);
  if (window.ResizeObserver) new ResizeObserver(draw).observe(svg);
}
/* what is worth knowing today. Each one is a label, one figure and one plain line, so it reads at a glance:
   the month so far, the biggest cost, the cost that moved most, the strongest weekday and how long the cash lasts */
function insights(u, B){
  var F = B.fin.mtd, out = [], A = day(B.asOf), mName = MONTH[A.getMonth()], K = F.rev - F.exp, th = lang() === "th";
  var pa = iso(new Date(A.getFullYear(), A.getMonth() - 1, 1)), pb = iso(new Date(A.getFullYear(), A.getMonth() - 1, Math.min(A.getDate(), new Date(A.getFullYear(), A.getMonth(), 0).getDate())));
  function add(k, fig, t, unit){ out.push({ k: k, fig: fig, t: t, unit: unit || "" }); }
  if (F.rev || F.exp) add(L(mName + (K < 0 ? " loss so far" : " profit so far"), (K < 0 ? "ขาดทุนเดือน" : "กำไรเดือน") + mth(mName) + "ถึงวันนี้"), baht(Math.abs(K)),
    K >= 0 ? L("Profit so far: revenue of " + baht(F.rev) + " against costs of " + baht(F.exp) + ".", "ถึงวันนี้มีกำไร รายได้ " + baht(F.rev) + " ค่าใช้จ่าย " + baht(F.exp))
           : L("A loss so far: revenue of " + baht(F.rev) + " against costs of " + baht(F.exp) + ".", "ถึงวันนี้ยังขาดทุน รายได้ " + baht(F.rev) + " ค่าใช้จ่าย " + baht(F.exp)));
  var big = F.expMix[0];
  if (big && F.exp) add(L("Biggest cost this month", "ค่าใช้จ่ายก้อนใหญ่สุดเดือนนี้"), Math.round(big[1] / F.exp * 100) + "%",
    L(cap(big[0]) + ": " + baht(big[1]) + " of the " + baht(F.exp) + " spent.", T_(big[0]) + " " + baht(big[1]) + " จากที่จ่ายไปทั้งหมด " + baht(F.exp)));
  if (pa >= B.first){
    var cur = catsBetween(u, F.from, B.asOf), prev = catsBetween(u, pa, pb), best = null;
    Object.keys(cur).forEach(function(c){ var p = prev[c] || 0, d = cur[c] - p; if (p > 5000 && Math.abs(d) > 4000 && (!best || Math.abs(d) > Math.abs(best.d))) best = { c: c, d: d, p: p, v: cur[c] }; });
    if (best) add(L(cap(best.c), T_(best.c)), (best.d > 0 ? "+" : "−") + Math.round(Math.abs(best.d) / best.p * 100) + "%",
      L(baht(best.v) + " so far, against " + baht(best.p) + " by this day last month.", "ถึงวันนี้ " + baht(best.v) + " เทียบกับ " + baht(best.p) + " ช่วงเดียวกันของเดือนก่อน"));
  }
  var since = addDays(B.asOf, -27), byWd = [0, 0, 0, 0, 0, 0, 0], days = {};
  (u.tx || []).forEach(function(x){ if (x.d < since || x.a <= 0) return; byWd[day(x.d).getDay()] += x.a; days[x.d] = 1; });
  var top = byWd.indexOf(Math.max.apply(null, byWd));
  if (Object.keys(days).length >= 14 && byWd[top] > 0){ var wn = new Date(2024, 0, 7 + top).toLocaleDateString(th ? "th-TH" : "en-GB", { weekday: "long" });
    add(L("A usual " + wn, wn + "ทั่วไป"), baht(Math.round(byWd[top] / 4 / 100) * 100), L("Your strongest day for money coming in, on the last four weeks.", "วันที่เงินเข้ามากที่สุด เฉลี่ยจาก 4 สัปดาห์ล่าสุด")); }
  var spent = 0; (u.tx || []).forEach(function(x){ if (x.d > addDays(B.asOf, -90) && x.a < 0) spent -= x.a; });
  var mo = spent / 3; if (mo > 0 && B.cash > 0) add(L("Cash lasts about", "เงินสดพอใช้อีกราว"), (B.cash / mo).toFixed(1), L("At the pace you have spent over the last three months.", "ถ้าใช้จ่ายเท่ากับช่วง 3 เดือนที่ผ่านมา"), L("months", "เดือน"));
  return out.slice(0, 5);
}
function cap(s){ s = String(s || ""); return s.charAt(0).toUpperCase() + s.slice(1); }
function renderBrief(){
  var u = me(), B = books(u), pg = $("#b-brief"); if (!B) return;
  /* the page eases in when it is opened, not every time a tap redraws it */
  var again = !!$("#b-brief > .mb") && pg.offsetParent !== null;
  $$("#b-brief > :not(.emptyP)").forEach(function(n){ n.remove(); });
  var th = lang() === "th", now = new Date(), TK = tasks(u), p = B.pack, F = B.fin.mtd, mName = MONTH[day(B.asOf).getMonth()], hr = briefHour(), nm = first(u), ph = briefPhase();
  var mT = th ? mth(mName) : mName, K = F.rev - F.exp;
  function NI(e){ e.setAttribute("data-noi18n", ""); return e; }
  function shortB(v){ var a = Math.abs(v), s = a >= 1e6 ? (a / 1e6).toFixed(2).replace(/\.?0+$/, "") + L("M", " ล้าน") : a >= 1e4 ? Math.round(a / 1e3) + L("K", " พัน") : money(a); return (v < 0 ? "−" : "") + "฿" + s; }
  function NIS(t){ return { ni: t }; }
  function sec(title, kick){ if (kick && kick.ni != null){ var s0 = sec(title, " "); var kk = $(".mb-kick", s0); kk.textContent = kick.ni; NI(kk); return s0; } var s = el("section", "mb-sec"), h = el("div", "mb-sh"); if (kick) h.appendChild(el("span", "mb-kick", kick)); h.appendChild(el("h2", "", title)); s.appendChild(h); return s; }

  // what needs a yes, most pressing first
  var urgent = [];
  if (p && !u.done["rev:" + p.key]) urgent.push({ ic: "i-chart", h: "Your " + p.name + " books are ready to sign off", p: "It is all on one page: revenue " + baht(p.inc) + ", costs " + baht(p.exp) + ", profit " + baht(p.kept) + ".", btn: "Review", fn: openSheet, k: "rev" });
  TK.filter(function(x){ return x.k.indexOf("rev") !== 0 && ((x.late && x.late.cls === "bad") || (x.due && diffDays(x.due, today()) <= 1) || x.rank <= 1); }).forEach(function(x){ urgent.push({ ic: x.ic || "i-clock", h: x.story ? x.story.h : x.t, p: x.story ? x.story.p : (x.m || ""), btn: x.btn, fn: x.fn, k: x.k, amt: x.amt, late: x.late }); });
  var top = urgent.slice(0, 3), allN = TK.filter(function(x){ return x.k.indexOf("rev") !== 0; }).length + (p && !u.done["rev:" + p.key] ? 1 : 0), restN = allN + laterBills(u).length - top.length;

  var wrap = el("div", "mb lv");
  /* once today's brief has been wrapped up, the page is ThuraGirl saying so, with the past days under it. A new part of the
     day (midday, evening) brings a new brief; "Read it again" reopens this one without unwrapping it */
  var bd0 = briefDay(u), fx = mbFx; mbFx = false; if (!again) mbAgain = false;
  if (bd0.wrap && bd0.wrap.ph === ph && !mbAgain){ briefDone(u, B, wrap, ph, nm, fx || !again); pg.appendChild(wrap); return; }

  // ── hero
  var hero = el("header", "lv-open lv-s");
  hero.insertAdjacentHTML("beforeend", '<svg class="tg lv-tg" width="68" height="71" aria-hidden="true"><use href="#tg"/></svg>');
  var wdl = now.toLocaleDateString(th ? "th-TH" : "en-GB", { weekday: "long" }), dl = th ? wdl + "ที่ " + now.getDate() + " " + mth(MONTH[now.getMonth()]) : wdl + " " + now.getDate() + " " + MONTH[now.getMonth()];
  var pill = NI(el("p", "lv-pill")); pill.appendChild(el("b", "", briefName(ph))); pill.appendChild(el("span", "", dl)); hero.appendChild(pill);
  // one greeting and one sign-off per day, picked from a pool, so it isn't the same line every morning
  var seed = 0, dk = iso(now); for (var si = 0; si < dk.length; si++) seed = (seed * 31 + dk.charCodeAt(si)) >>> 0;
  function pick(a, o){ return a[(seed + (o || 0)) % a.length]; }
  var wd = now.getDay(), part = hr < 12 ? 0 : hr < 18 ? 1 : 2;
  var GREET = [
    [["Good morning, ", "อรุณสวัสดิ์ คุณ "], ["Morning, ", "สวัสดีตอนเช้า คุณ "], ["Hello again, ", "สวัสดีอีกครั้ง คุณ "], ["Rise and shine, ", "ตื่นมาสดใสนะคะ คุณ "], ["Hi there, ", "สวัสดีค่ะ คุณ "]],
    [["Good afternoon, ", "สวัสดีตอนบ่าย คุณ "], ["Hello, ", "สวัสดีค่ะ คุณ "], ["Afternoon, ", "บ่ายนี้เป็นไงบ้างคะ คุณ "], ["Welcome back, ", "ยินดีต้อนรับกลับมา คุณ "]],
    [["Good evening, ", "สวัสดีตอนเย็น คุณ "], ["Evening, ", "เย็นนี้เป็นไงบ้างคะ คุณ "], ["Hello, ", "สวัสดีค่ะ คุณ "], ["Still at it, ", "ยังทำงานอยู่เลยนะคะ คุณ "]]][part];
  var gr = wd === 1 && part === 0 && seed % 2 ? ["Happy Monday, ", "สุขสันต์วันจันทร์ คุณ "] : wd === 5 && seed % 2 ? ["Happy Friday, ", "สุขสันต์วันศุกร์ คุณ "] : pick(GREET);
  hero.appendChild(NI(el("p", "mb-hi", L(gr[0], gr[1]) + nm)));
  var hl = NI(el("h1", "mb-hl"));
  /* the headline is the day's story, not a count: what matters most this morning, picked in order of weight.
     Under it, one line on where cash will stand once this week's known bills, payroll and taxes have gone out. */
  function dTH(s2){ var d2 = day(s2); return d2.getDate() + " " + mth(MONTH[d2.getMonth()]); }
  var t0 = today(), wEnd = addDays(t0, 6), wOut = 0, wLast = "";
  function due(d0, a0){ if (d0 >= t0 && d0 <= wEnd && a0 > 0){ wOut += a0; if (d0 > wLast) wLast = d0; } }
  (u.bills || []).forEach(function(v){ if (!v.paid) due(v.due, v.amount); });
  if ((u.team || []).length && hrPayConfirmed(u) && !u.done["pay:" + payKey()]) due(payDay(), payRun(u).net);
  var TW = taxPack(u, B); if (TW) TW.forms.forEach(function(f){ due(f[3], f[2]); });
  var lateI = (u.invoices || []).filter(function(v){ return !v.paid && v.due < t0; }), lateS = lateI.reduce(function(m, v){ return m + invTotal(v); }, 0), lateC = {}; lateI.forEach(function(v){ lateC[v.to] = 1; }); var lateN = Object.keys(lateC).length;
  var sp90 = 0; (u.tx || []).forEach(function(x){ if (x.d > addDays(B.asOf, -90) && x.a < 0) sp90 -= x.a; });
  var left = B.cash - wOut, tight = wOut > 0 && left < sp90 / 6, E = function(v){ return "<em>" + esc(v) + "</em>"; };
  hl.innerHTML = tight
    ? L("Cash gets tight this week: " + E(baht(Math.round(wOut))) + " is due out and " + E(shortB(B.cash)) + " is in the bank.", "สัปดาห์นี้เงินสดจะตึง มีรายจ่ายครบกำหนด " + E(baht(Math.round(wOut))) + " ขณะที่มีเงินในบัญชี " + E(shortB(B.cash)))
    : lateN ? L(E(baht(Math.round(lateS))) + " is overdue from " + E(lateN + (lateN === 1 ? " customer" : " customers")) + ". Worth a nudge today.", "ลูกค้า " + E(lateN + " ราย") + " ค้างจ่ายเกินกำหนด " + E(baht(Math.round(lateS))) + " วันนี้ควรทวงค่ะ")
    : top.length ? L(E(top.length + (top.length === 1 ? " thing" : " things")) + (top.length === 1 ? " needs" : " need") + " a yes today. Everything else is handled.", "วันนี้มี " + E(top.length + " เรื่อง") + "รอคุณกดยืนยัน ที่เหลือจัดการให้แล้ว")
    : K > 0 ? L("Nothing needs you today. " + esc(mName) + " is " + E(baht(Math.round(K))) + " in profit so far.", "วันนี้ไม่มีอะไรรอคุณ เดือน" + esc(mT) + "กำไรแล้ว " + E(baht(Math.round(K))))
    : L("Nothing needs you today. Books are up to date through " + E(nice(B.asOf)) + ".", "วันนี้ไม่มีอะไรรอคุณ บัญชีเป็นปัจจุบันถึงวันที่ " + E(dTH(B.asOf)));
  var sub = NI(el("p", "mb-sub"));
  sub.innerHTML = wOut > 0
    ? L("You have <b>" + esc(shortB(B.cash)) + "</b> in the bank. <b>" + esc(baht(Math.round(wOut))) + "</b> is due out by <b>" + esc(nice(wLast)) + "</b>, leaving about <b>" + esc(shortB(left)) + "</b>.", "มีเงินในบัญชี <b>" + esc(shortB(B.cash)) + "</b> มีรายจ่ายครบกำหนด <b>" + esc(baht(Math.round(wOut))) + "</b> ภายในวันที่ <b>" + esc(dTH(wLast)) + "</b> จะเหลือประมาณ <b>" + esc(shortB(left)) + "</b>")
    : L("You have <b>" + esc(shortB(B.cash)) + "</b> in the bank, and nothing is due out this week.", "มีเงินในบัญชี <b>" + esc(shortB(B.cash)) + "</b> สัปดาห์นี้ยังไม่มีรายจ่ายครบกำหนด");
  var PG = briefProgress(u, top);
  /* later in the day the headline reports progress against this morning's list */
  var eve = ph === "evening", nT = top.length, dN = PG.done || 0;
  /* midday says where the day stands in plain words. What is done and what is left are named apart, never as "0 of 1" beside "1 left".
     The count of what is left is the list shown right below, so the two always agree */
  var mid = ph === "midday", midT = function(n){ return n + (n === 1 ? " thing" : " things"); };
  if (mid && (dN || nT)){
    hl.innerHTML = dN && nT ? L("<em>" + dN + " done</em> since this morning. <em>" + midT(nT) + "</em> still " + (nT === 1 ? "needs" : "need") + " you.", "ตั้งแต่เช้าเสร็จไป <em>" + dN + " เรื่อง</em> ยังรอคุณอีก <em>" + nT + " เรื่อง</em>")
      : nT ? L("<em>" + midT(nT) + "</em> still " + (nT === 1 ? "needs" : "need") + " you today.", "วันนี้ยังมี <em>" + nT + " เรื่อง</em>รอคุณอยู่")
      : L(dN === 1 ? "This morning's <em>1 thing</em> is done. Nothing else needs you today." : "All <em>" + dN + " done</em>. Nothing else needs you today.", "เคลียร์ครบ <em>" + dN + " เรื่อง</em>แล้ว วันนี้ไม่มีอะไรต้องทำอีก");
  }
  /* the wrap closes the day in one plain sentence: what got done, and what tomorrow starts with. The numbers in it are the same
     ones the Tomorrow list below shows, so the headline and the list can never disagree */
  if (eve){
    var things = function(n){ return n + (n === 1 ? " thing" : " things"); };
    hl.innerHTML = dN && !nT ? L(dN === 1 ? "You cleared today's <em>1 thing</em>. Tomorrow starts clean." : "You cleared <em>all " + dN + "</em> today. Tomorrow starts clean.", "วันนี้เคลียร์ครบ <em>" + dN + " เรื่อง</em>แล้ว <span class=\"nb\">พรุ่งนี้</span>เริ่มวันใหม่ได้สบาย ๆ")
      : dN ? L("<em>" + dN + " done</em> today. <em>" + things(nT) + "</em> to start tomorrow with.", "วันนี้เสร็จไป <em>" + dN + " เรื่อง</em> <span class=\"nb\">พรุ่งนี้</span>เริ่มจากอีก <em>" + nT + " เรื่อง</em>")
      : nT ? L("Today is done. <em>" + things(nT) + "</em> " + (nT === 1 ? "is" : "are") + " first up tomorrow.", "วันนี้ปิดงานเรียบร้อย <span class=\"nb\">พรุ่งนี้</span>เริ่มจาก <em>" + nT + " เรื่อง</em>นี้ก่อน")
      : L("A quiet day. Nothing needed you, and nothing is waiting.", "วันนี้เงียบดีค่ะ ไม่มีอะไรต้องทำ และไม่มีอะไรค้าง");
  }
  hero.appendChild(hl);
  if (mid && PG.total && dN){ var pr = el("div", "mb-prog"); pr.style.setProperty("--p", Math.round(PG.done / PG.total * 100)); pr.appendChild(el("i")); hero.appendChild(pr); }
  hero.appendChild(sub);
  /* what needs a yes sits right under the headline, each with its own button, so reading and acting happen in one place */
  function buildActs(){
    var al = el("div", "mb-acts");
    top.forEach(function(s, i){
      var r = el("article", "mb-act" + (i === 0 ? " lead" : ""));
      r.innerHTML = '<i class="mb-bi"><svg class="i"><use href="#' + s.ic + '"/></svg></i>';
      var tx = el("button", "mb-tx"); tx.type = "button"; tx.setAttribute("aria-expanded", "false");
      tx.appendChild(el("h3", "", s.h));
      var sub = el("span", "mb-as"); if (s.amt) sub.appendChild(el("b", "num", baht(s.amt))); if (s.late && s.late.txt) sub.appendChild(el("span", "mb-tag " + (s.late.cls || ""), s.late.txt));
      if (sub.firstChild) tx.appendChild(sub);
      r.appendChild(tx);
      r.appendChild(btn("pill " + (i === 0 ? "acc" : "soft") + " act", s.btn, s.fn));
      var more = el("p", "mb-p"); more.textContent = s.p; more.hidden = true; r.appendChild(more);
      if (s.p){ tx.querySelector("h3").insertAdjacentHTML("beforeend", ' <svg class="i mb-cv" aria-hidden="true"><use href="#i-chev"/></svg>'); tx.addEventListener("click", function(){ var o = more.hidden; more.hidden = !o; tx.setAttribute("aria-expanded", String(o)); }); } else tx.disabled = true;
      al.appendChild(r);
    });
    if (restN > 0){ var lk = btn("mb-more", L(restN + (restN === 1 ? " more thing" : " more things") + " can wait. See all on Home", "อีก " + restN + " เรื่องรอได้ ดูทั้งหมดที่หน้าหลัก"), function(){ go(""); }); NI(lk); lk.insertAdjacentHTML("beforeend", '<svg class="i"><use href="#i-chevr"/></svg>'); al.appendChild(lk); }
    return al;
  }
  wrap.appendChild(hero);
  /* the first thing after the headline is what needs a yes: its own part of the brief, and the only dark block on the page */
  if (top.length && !eve){ var as = sec(L(top.length === 1 ? "First, one thing needs your yes." : "First, " + top.length + " things need your yes.", "เริ่มจาก " + top.length + " เรื่องที่รอคุณกดยืนยัน"), L(top.length === 1 ? "One tap and it is done" : "One tap each", top.length === 1 ? "แตะครั้งเดียวจบ" : "เรื่องละแตะเดียว")); NI($(".mb-sh", as)); as.classList.add("lv-yes"); as.appendChild(buildActs()); wrap.appendChild(as); }
  /* every brief looks back, then ahead: how the latest day in the bank went, then what is due. In the evening the look ahead
     opens with what tomorrow starts with. Home keeps the totals and the full list */
  wrapDay(u, B, wrap); wrapTomorrow(u, B, wrap, eve && top.length ? buildActs() : null, top, eve);

  // ── insights, a swipeable rail
  var ns = insights(u, B);
  if (ns.length){
    var is = sec(L("A few things worth knowing.", "มีเรื่องน่ารู้มาฝาก"), L("Nothing to do, just good to know", "ไม่ต้องทำอะไร แค่น่ารู้ไว้")); NI($(".mb-sh", is)); is.classList.add("lv-know");
    var rail = el("div", "mb-rail"); rail.tabIndex = 0; rail.setAttribute("role", "group"); rail.setAttribute("aria-label", L("Worth knowing", "เรื่องน่ารู้"));
    ns.forEach(function(x, i){
      var c = NI(el("article", "mb-ins v2 t" + (i % 3)));
      c.appendChild(el("span", "mb-ik", x.k));
      var fw = el("div", "mb-fw"); fw.appendChild(el("b", "num mb-fig", x.fig)); if (x.unit) fw.appendChild(el("span", "mb-unit", x.unit)); c.appendChild(fw);
      c.appendChild(el("p", "", x.t)); rail.appendChild(c);
    });
    is.appendChild(rail); wrap.appendChild(is);
  }

  // ── today's receipt: what ThuraGirl did
  /* results, not activity: what moved since the last brief, in baht and dates, grouped the way an owner asks about it.
     Every line comes from the books as they stand; a line with nothing behind it is not shown. */
  var lastB = (u.briefs || [])[0], yest = addDays(today(), -1), since = lastB && lastB.day < today() && lastB.day >= addDays(today(), -7) ? lastB.day : yest;
  var rs = sec(L("Meanwhile, I took care of these.", "ระหว่างนี้จัดการเรื่องเหล่านี้ให้แล้วค่ะ"), NIS(since === yest ? L("Since yesterday", "ตั้งแต่เมื่อวาน") : L("Since " + nice(since), "ตั้งแต่วันที่ " + dTH(since)))); NI($(".mb-sh", rs)); rs.classList.add("lv-care");
  function cnt(n, one, many){ return n + " " + (n === 1 ? one : many); }
  var G = { money: [], dead: [], books: [], eye: [] };
  function nbd(x){ return String(x).replace(/ /g, "\u00a0"); }
  function row(g, ic, t, d, fn){ G[g].push({ ic: ic, t: L(t[0], t[1]), d: d ? L(d[0], d[1]) : "", fn: fn }); }
  var invs = u.invoices || [], bls = u.bills || [];
  invs.forEach(function(v){
    if (v.paid && v.via === "statement" && v.paid >= since){ var aft = v.reminded && v.reminded <= v.paid;
      row("money", "i-check", [v.to + " paid " + baht(invTotal(v)), v.to + " จ่ายแล้ว " + baht(invTotal(v))], [(aft ? "After the reminder. " : "") + "Matched to invoice " + v.id, (aft ? "หลังส่งข้อความเตือน " : "") + "จับคู่กับใบแจ้งหนี้ " + v.id + " แล้ว"], function(){ openInvoice(v); }); }
  });
  bls.forEach(function(v){
    if (v.paid && v.via === "statement" && v.paid >= since) row("money", "i-check", ["Your payment to " + v.to + " went through", "จ่าย " + T_(v.to) + " เรียบร้อย"], [baht(v.amount) + " showed up in the bank. Bill closed", "พบรายการ " + baht(v.amount) + " ในบัญชีแล้ว ปิดบิลให้แล้ว"], function(){ openBill(v); });
  });
  var TP = taxPack(u, B), tOk = TP && u.done["tax:" + TP.key];
  if (TP && TP.forms.length && TP.due >= today()){ var tT = th ? mth(TP.name) : TP.name;
    row("dead", "i-check", [TP.name + " taxes " + (tOk ? "approved" : "prepared and checked"), "ภาษีเดือน" + tT + (tOk ? " อนุมัติแล้ว" : " เตรียมและตรวจแล้ว")],
      [cnt(TP.forms.length, "form", "forms") + ", " + baht(TP.total) + " · first one due " + nbd(nice(TP.due)), TP.forms.length + " แบบ รวม " + baht(TP.total) + " · ครบกำหนดแรก " + nbd(dTH(TP.due))], openTax); }
  if ((u.team || []).length && hrPayConfirmed(u) && !u.done["pay:" + payKey()] && payDay() >= today()){ var PR = payRun(u), nP = u.team.length;
    row("dead", "i-check", [mName + " payroll worked out", "คำนวณเงินเดือน" + mT + "แล้ว"], [baht(PR.net) + " for " + cnt(nP, "person", "people") + " · " + hrPayLabel(u, payDay()), baht(PR.net) + " สำหรับ " + nP + " คน · " + hrPayLabel(u, payDay())], function(){ goSpot("team", ".hrpay"); }); }
  if (p && u.done["rev:" + p.key]) row("books", "i-check", [p.name + " books closed and signed off", "ปิดบัญชีเดือน" + (th ? mth(p.name) : p.name) + "และรับรองแล้ว"], null, openSheet);
  row("books", "i-check", ["Books are up to date", "บัญชีเป็นปัจจุบัน"], ["Every bank line through " + nbd(nice(B.asOf)) + " is sorted", "จัดหมวดรายการครบถึงวันที่ " + dTH(B.asOf)], function(){ goSpot("money", ".plB", true); });
  invs.filter(function(v){ return !v.paid && v.reminded && diffDays(today(), v.reminded) <= 7; }).forEach(function(v){ var dn = diffDays(today(), v.reminded);
    row("eye", "i-eye", ["Waiting on " + v.to + " to pay " + baht(invTotal(v)), "รอ " + v.to + " จ่าย " + baht(invTotal(v))], ["Reminded " + (dn <= 0 ? "today" : dn === 1 ? "yesterday" : dn + " days ago"), "เตือนไปแล้ว" + (dn <= 0 ? "วันนี้" : dn === 1 ? "เมื่อวาน" : "เมื่อ " + dn + " วันก่อน")], function(){ openInvoice(v); }); });
  var owed = invs.filter(function(v){ return !v.paid && v.due >= today(); }), oS = owed.reduce(function(m, v){ return m + invTotal(v); }, 0);
  if (owed.length) row("eye", "i-eye", ["Customers owe you " + baht(Math.round(oS)), "ลูกค้าค้างจ่าย " + baht(Math.round(oS))], ["On " + cnt(owed.length, "invoice", "invoices") + ", none due yet", "จากใบแจ้งหนี้ " + owed.length + " ใบ ยังไม่ถึงกำหนด"], function(){ goSpot("money", "#b-money .two > .listB"); });
  var rp = el("div", "mb-rcpt res"), quiet = !G.money.length && !G.dead.length && !G.eye.length && G.books.length === 1;
  var groups = [["money", L("Money", "เงิน")], ["dead", L("Deadlines", "กำหนดส่ง")], ["books", L("Books", "บัญชี")], ["eye", L("Keeping an eye on", "คอยดูให้อยู่"), L("Nothing for you to do", "ไม่ต้องทำอะไร")]];
  var totalResults = groups.reduce(function(n, g){ return n + G[g[0]].length; }, 0);
  function renderResults(limit){
    rp.replaceChildren();
    var remaining = limit;
    groups.forEach(function(g){
      var rows = G[g[0]].slice(0, remaining); if (!rows.length) return;
      remaining -= rows.length;
      var gp = el("div", "mb-rg"); if (!quiet){ var gh = NI(el("div", "mb-rgh")); gh.appendChild(el("b", "", g[1])); if (g[2]) gh.appendChild(el("small", "", g[2])); gp.appendChild(gh); }
      rows.forEach(function(x){
        var r = el(x.fn ? "button" : "div", "mb-rl" + (x.fn ? " tap" : "")); if (x.fn){ r.type = "button"; r.addEventListener("click", x.fn); }
        r.innerHTML = '<svg class="i"><use href="#' + x.ic + '"/></svg>'; var sp = NI(el("span", "mb-r2")); sp.appendChild(el("b", "", (quiet ? L("All quiet. ", "เงียบดีค่ะ ") : "") + x.t)); if (x.d) sp.appendChild(el("small", "", x.d)); r.appendChild(sp);
        if (x.fn) r.insertAdjacentHTML("beforeend", '<svg class="i go"><use href="#i-chevr"/></svg>');
        gp.appendChild(r);
      });
      rp.appendChild(gp);
    });
  }
  var firstResults = 50;
  renderResults(firstResults);
  rs.appendChild(rp);
  if (totalResults > firstResults){
    var more = NI(btn("mb-more", L("See all " + totalResults, "ดูทั้งหมด " + totalResults + " รายการ"), function(){
      var expanded = more.getAttribute("aria-expanded") === "true";
      renderResults(expanded ? firstResults : totalResults);
      more.setAttribute("aria-expanded", String(!expanded));
      more.textContent = expanded ? L("See all " + totalResults, "ดูทั้งหมด " + totalResults + " รายการ") : L("Show fewer", "แสดงน้อยลง");
      if (!expanded){
        var firstNew = $$(".mb-rl", rp)[firstResults];
        firstNew.tabIndex = firstNew.matches("button") ? 0 : -1;
        firstNew.focus();
      }
    }));
    rp.id = "mb-results";
    more.setAttribute("aria-controls", rp.id);
    more.setAttribute("aria-expanded", "false");
    rs.appendChild(more);
  }
  wrap.appendChild(rs);

  // ── sign-off
  var end = el("div", "mb-end"); end.innerHTML = '<svg class="tg" width="44" height="46"><use href="#tg"/></svg>';
  var BYE = [
    ["That's all for today. Enjoy your coffee, {n}.", "วันนี้มีแค่นี้ ดื่มกาแฟให้อร่อยนะคะ คุณ {n}"],
    ["That's everything. Go get them, {n}.", "ครบแล้วค่ะ ลุยเลยนะคะ คุณ {n}"],
    ["All caught up. Have a lovely day, {n}.", "ตามทันหมดแล้ว ขอให้เป็นวันที่ดีนะคะ คุณ {n}"],
    ["The books are in good hands. Off you go, {n}.", "บัญชีอยู่ในมือธุระเกิร์ลแล้ว ไปทำงานได้เลยค่ะ คุณ {n}"],
    ["That's the lot. I'll keep an eye on things, {n}.", "หมดแล้วค่ะ เดี๋ยวธุระเกิร์ลคอยดูให้นะคะ คุณ {n}"],
    ["Done for now. Take a breath, {n}.", "เท่านี้ก่อนค่ะ พักหายใจสักนิดนะคะ คุณ {n}"],
    ["You're all set. Make it a good one, {n}.", "พร้อมแล้วค่ะ ขอให้วันนี้ดีนะคะ คุณ {n}"]];
  var bye = wd === 1 ? ["That's your week started. Have a good one, {n}.", "เริ่มต้นสัปดาห์เรียบร้อย ขอให้เป็นสัปดาห์ที่ดีนะคะ คุณ {n}"]
    : wd === 5 ? ["That's all for today. Have a lovely weekend, {n}.", "วันนี้มีแค่นี้ ขอให้สุดสัปดาห์นี้สบาย ๆ นะคะ คุณ {n}"]
    : wd === 0 || wd === 6 ? ["That's all. Enjoy the rest of your weekend, {n}.", "เท่านี้ค่ะ พักผ่อนสุดสัปดาห์ให้เต็มที่นะคะ คุณ {n}"]
    : part === 2 ? ["That's all for today. Get some rest, {n}.", "วันนี้มีแค่นี้ พักผ่อนเยอะ ๆ นะคะ คุณ {n}"]
    : !top.length ? ["Nothing needs you today. Enjoy the quiet, {n}.", "วันนี้ไม่มีอะไรต้องทำ สบาย ๆ นะคะ คุณ {n}"]
    : F.d != null && F.d > 10 && K > 0 && seed % 2 ? ["A strong month so far. Keep it going, {n}.", "เดือนนี้ไปได้สวย ไปต่อเลยค่ะ คุณ {n}"]
    : pick(BYE, 3);
  end.appendChild(NI(el("p", "mb-sign", L(bye[0], bye[1]).replace("{n}", nm))));
  /* the one way to put it away: wrap it up. The brief folds away and the page becomes the "done" note with the past days */
  var wb = btn("pill mb-done", L("Wrap up", "ปิดสรุปวันนี้"), function(){
    var fin = function(){ var b = briefDay(u); b.wrap = { ph: ph, at: Date.now() }; save(); mbAgain = false; mbFx = true; renderBrief(); window.scrollTo(0, 0); };
    if (calm) fin(); else { wrap.classList.add("lv-out"); setTimeout(fin, 430); }
  }, "i-check"); wb.setAttribute("data-noi18n", ""); end.appendChild(wb);
  end.appendChild(NI(el("p", "mb-by", L("I'll file this one under Past briefs.", "จะเก็บฉบับนี้ไว้ในสรุปย้อนหลังให้ค่ะ"))));
  wrap.appendChild(end);
  /* each part is numbered, so it reads as a run-through with an end, and eases in as it is scrolled to */
  var parts = $$(".mb-sec", wrap); parts.forEach(function(x, i){ var n = NI(el("span", "lv-n num", (i + 1) + " / " + parts.length)), sh = $(".mb-sh", x); sh.insertBefore(n, sh.firstChild); sh.insertBefore(lvLink(), n); x.classList.add("lv-s"); });
  end.insertBefore(lvLink(), end.firstChild);
  hero.insertAdjacentHTML("beforeend", '<span class="lv-cue" aria-hidden="true"><svg class="i"><use href="#i-chev"/></svg></span>');
  
  end.classList.add("lv-s");
  briefSave(u, { cash: B.cash, inc: F.rev, exp: F.exp, done: PG.done, total: PG.total, left: PG.left, items: PG.items || [] });
  var bd = briefDay(u); if (!bd.seen){ bd.seen = Date.now(); u.briefSeen = true; save(); }
  pg.appendChild(wrap);
  mbReveal(wrap, again);
  setTimeout(function(){ mbBold(wrap); }, 140);
}
var mbAgain = false, mbFx = false;
/* the thread that joins one part of the brief to the next: it draws downward as you scroll and lands on the next part's number */
function lvLink(){ var l = el("i", "lv-link"); l.setAttribute("aria-hidden", "true"); return l; }
/* parts fade up as they come into view, the way the website does. Not on a redraw, and not when motion is turned down */
var mbScroll = null;
/* the brief is driven by the scroll, the way a product page is: each line and block comes in as it is scrolled to, and
   moves with the finger, not on a timer. A line at the top shows how far through you are. Nothing of this runs on a
   redraw or when motion is turned down: then everything is simply there */
function mbReveal(wrap, again){
  if (mbScroll){ window.removeEventListener("scroll", mbScroll); window.removeEventListener("resize", mbScroll); }
  /* the line sits on the body so it can stay fixed to the top of the screen; it shows only while the brief is the page on screen */
  var bar = $("#lv-bar"); if (!bar){ bar = el("div", "lv-bar"); bar.id = "lv-bar"; bar.setAttribute("aria-hidden", "true"); bar.appendChild(el("i")); document.body.appendChild(bar); window.addEventListener("hashchange", function(){ setTimeout(function(){ if (mbScroll) mbScroll(); else bar.classList.remove("on"); }, 60); }); }
  var fill = bar.firstChild, endEl = $(".mb-end", wrap), live = !(again || calm), els = [], raf = 0;
  if (live){
    wrap.classList.add("rvl");
    $$(".lv-open .mb-hl, .mb-sh h2, .mb-sign", wrap).forEach(function(h){ mbWords(h); h.classList.add("lv-w"); });
    $$(".lv-s > *, .mb-act, .mw-ev, .mb-rl, .mb-ins, .mw-k, .mw-ln, .mw-tip, .mw-bar", wrap).forEach(function(x){
      if (x.classList.contains("mb-sh")){ [].forEach.call(x.children, function(c){ if (!c.classList.contains("lv-w")) c.classList.add("lv-q"); els.push(c); }); return; }
      if (x.classList.contains("lv-bar") || x.classList.contains("lv-cue")) return;
      if (!x.classList.contains("lv-w")) x.classList.add("lv-q"); els.push(x);
    });
  }
  function paint(){
    raf = 0;
    if (!wrap.isConnected){ window.removeEventListener("scroll", mbScroll); window.removeEventListener("resize", mbScroll); mbScroll = null; bar.classList.remove("on"); return; }
    if (wrap.offsetParent === null || !endEl){ bar.classList.remove("on"); return; }
    var vh = window.innerHeight, y = window.scrollY, total = endEl.getBoundingClientRect().bottom + y - vh, pr = total <= 0 ? 1 : Math.max(0, Math.min(1, y / total));
    fill.style.transform = "scaleX(" + pr.toFixed(4) + ")"; wrap.classList.toggle("lv-moved", y > 40); bar.classList.toggle("on", y > 40);
    if (!live) return;
    var atEnd = y + vh >= document.documentElement.scrollHeight - 4;
    els.forEach(function(x){
      if (x._q === 1) return;
      var w = x.classList.contains("lv-w"), shift = (1 - (x._q || 0)) * (w ? 0 : 36), top = x.getBoundingClientRect().top - shift;
      var q = atEnd ? 1 : Math.max(0, Math.min(1, (vh * (w ? .94 : .97) - top) / (vh * (w ? .42 : .2))));
      if (q < (x._q || 0)) return;            /* once in, it stays in: scrolling back up does not take things away */
      if (q > .999) q = 1; x._q = q; x.style.setProperty("--q", q.toFixed(3));
      if (q > .6 && !x._c && x.classList.contains("mw-k")){ x._c = 1; $$("b", x).forEach(mbCount); }
    });
  }
  mbScroll = function(){ if (!raf) raf = requestAnimationFrame(paint); };
  window.addEventListener("scroll", mbScroll, { passive: true }); window.addEventListener("resize", mbScroll, { passive: true }); paint();
}
/* each word of a spoken line gets its own place in the queue, so the sentence arrives the way it is said */
function mbWords(h){
  var w = document.createTreeWalker(h, NodeFilter.SHOW_TEXT), list = [], n, i = 0;
  while ((n = w.nextNode())) list.push(n);
  list.forEach(function(t){
    var f = document.createDocumentFragment();
    t.nodeValue.split(/(\s+)/).forEach(function(part){ if (!part) return; if (/^\s+$/.test(part)){ f.appendChild(document.createTextNode(part)); return; } var sp = el("span", "hw", part); sp.style.setProperty("--i", i++); f.appendChild(sp); });
    /* a full stop or comma that follows a highlighted figure stays on the figure's line */
    var pv = t.previousSibling, fc = f.firstChild;
    if (pv && pv.nodeType === 1 && fc && fc.nodeType === 1 && /^[.,!?:;…]+$/.test(fc.textContent)){ var nb = el("span", "nb"); t.parentNode.insertBefore(nb, pv); nb.appendChild(pv); nb.appendChild(fc); }
    t.parentNode.replaceChild(f, t);
  });
  h.style.setProperty("--n", i);
}
/* a baht figure counts up to its value as it comes into view */
function mbCount(b){
  var m = /^(\D*)([\d,]+)(\D*)$/.exec(b.textContent); if (!m) return; var to = +m[2].replace(/,/g, ""); if (!(to > 0)) return;
  var t0 = null, dur = 900, fin = b.textContent;
  function step(ts){ if (t0 == null) t0 = ts; var k = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - k, 3); b.textContent = k >= 1 ? fin : m[1] + Math.round(to * e).toLocaleString("en-US") + m[3]; if (k < 1) requestAnimationFrame(step); }
  b.textContent = m[1] + "0" + m[3]; requestAnimationFrame(step);
}
/* today's brief, after it has been wrapped up: a short note from ThuraGirl, what is still open, and the past days */
function briefDone(u, B, wrap, ph, nm, fx){
  var live = briefLive(u) || {}, left = live.left || 0;
  wrap.classList.add("lv-fin"); if (fx && !calm) wrap.classList.add("lv-finin");
  var d = el("section", "lv-done"); d.setAttribute("data-noi18n", "");
  d.innerHTML = '<span class="lv-av"><svg class="tg" width="76" height="80"><use href="#tg"/></svg><i><svg class="i"><use href="#i-check"/></svg></i></span>';
  d.appendChild(el("h1", "lv-dh", ph === "morning" ? L("This morning's brief is done, " + nm + ".", "สรุปเช้านี้เรียบร้อยแล้วค่ะ คุณ " + nm)
    : ph === "midday" ? L("You're up to date for today, " + nm + ".", "อัปเดตของวันนี้ครบแล้วค่ะ คุณ " + nm)
    : L("Today is wrapped, " + nm + ".", "ปิดวันนี้เรียบร้อยแล้วค่ะ คุณ " + nm)));
  d.appendChild(el("p", "lv-dp", (ph === "morning" ? L("Come back from midday to see how the day is going.", "กลับมาดูความคืบหน้าของวันได้ตั้งแต่เที่ยงนะคะ")
    : ph === "midday" ? L("Your day wrap will be ready from 5 PM.", "สรุปท้ายวันจะพร้อมตั้งแต่ 5 โมงเย็นนะคะ")
    : L("Your next Morning Brief will be waiting tomorrow.", "สรุปยามเช้าฉบับถัดไปจะรออยู่พรุ่งนี้เช้านะคะ")) + " " + L("Until then, I'm keeping the books.", "ระหว่างนี้ธุระเกิร์ลดูแลบัญชีให้เอง")));
  if (left){ var st = el("p", "lv-dl"); st.innerHTML = '<svg class="i" aria-hidden="true"><use href="#i-clock"/></svg>'; st.appendChild(el("span", "", L(left === 1 ? "1 thing still needs your yes. It is waiting on Home." : left + " things still need your yes. They are waiting on Home.", "ยังมี " + left + " เรื่องรอคุณกดยืนยัน อยู่ที่หน้าหลักค่ะ"))); d.appendChild(st); }
  var row = el("div", "lv-db");
  row.appendChild(btn("pill " + (left ? "acc" : "soft") + " act", left ? L("Go to Home", "ไปหน้าหลัก") : L("Back to Home", "กลับหน้าหลัก"), function(){ go(""); }));
  row.appendChild(btn("pill soft act", L("Read it again", "อ่านอีกครั้ง"), function(){ mbAgain = true; renderBrief(); window.scrollTo(0, 0); }));
  d.appendChild(row); wrap.appendChild(d);
  pastBriefs(u, B, wrap);
}
/* open a page at the exact card a brief line is about: scroll it into view under the top bar, open it if it is folded,
   and light it up for a moment so the eye lands on it */
function goSpot(path, sel, unfold){
  go(path);
  var tries = 0, run = function(){
    var t = $(sel); if (!t || t.offsetParent === null){ if (++tries < 12) setTimeout(run, 60); return; }
    if (unfold && !t.classList.contains("open")){ t.classList.add("open"); var hb = t.querySelector(":scope > .fold-h"); if (hb) hb.setAttribute("aria-expanded", "true"); }
    t.style.scrollMarginTop = "calc(var(--topban, 0px) + 84px)";
    t.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    t.classList.remove("spot"); void t.offsetWidth; t.classList.add("spot"); setTimeout(function(){ t.classList.remove("spot"); }, 2200);
  };
  setTimeout(run, 80);
}
var MB_RX = null;
function mbBold(root){
  if (!MB_RX){
    var en = "January|February|March|April|May|June|July|August|September|October|November|December", thm = Object.keys(MF).map(function(k){ return MF[k]; }).join("|");
    MB_RX = new RegExp("(−?฿[\\d,]+(?:\\.\\d+)?(?:\\s?(?:M|K|ล้าน|พัน))?|[+−-]?\\d[\\d.,]*\\s?%|#?INV-[\\w-]+|\\d{1,2} (?:" + en + "|" + thm + ")(?: \\d{4})?|\\d[\\d,.]*\\s?(?:days?|people|months?|things?|bank lines|kinds|payments?|receipts?|reminders?|slips?|invoices?|forms?|วัน|คน|เดือน|เรื่อง|รายการ|ประเภท|ครั้ง|ใบ|แบบ))", "g");
  }
  $$(".mb-p, .mb-tx h3, .mb-ins p, .mb-calm", root).forEach(function(e){
    var w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), list = [], n;
    while ((n = w.nextNode())) if (!n.parentNode.closest("b,em")) list.push(n);
    list.forEach(function(t){
      var v = t.nodeValue; MB_RX.lastIndex = 0; if (!MB_RX.test(v)) return; MB_RX.lastIndex = 0;
      var f = document.createDocumentFragment(), last = 0, m;
      while ((m = MB_RX.exec(v))){ if (m.index > last) f.appendChild(document.createTextNode(v.slice(last, m.index))); var b = el("b", "kd num", m[0]); b.setAttribute("data-noi18n", ""); f.appendChild(b); last = m.index + m[0].length; }
      if (last < v.length) f.appendChild(document.createTextNode(v.slice(last)));
      e.setAttribute("data-noi18n", ""); t.parentNode.replaceChild(f, t);
    });
  });
}
function T_(s){ return lang() === "th" ? T(s) : s; }
