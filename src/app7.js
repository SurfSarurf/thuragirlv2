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
function noticed(u, B){
  var F = B.fin.mtd, out = [], A = day(B.asOf), pa = iso(new Date(A.getFullYear(), A.getMonth() - 1, 1)), pb = iso(new Date(A.getFullYear(), A.getMonth() - 1, Math.min(A.getDate(), new Date(A.getFullYear(), A.getMonth(), 0).getDate())));
  if (pa >= B.first){
    var cur = catsBetween(u, F.from, B.asOf), prev = catsBetween(u, pa, pb), best = null;
    Object.keys(cur).forEach(function(c){ var p = prev[c] || 0, d = cur[c] - p; if (p > 5000 && Math.abs(d) > 4000 && (!best || Math.abs(d) > Math.abs(best.d))) best = { c: c, d: d, p: p, v: cur[c] }; });
    if (best) out.push(cap(best.c) + " is " + (best.d > 0 ? "up " : "down ") + pctTxt(Math.abs(best.d) / best.p * 100) + " on the same days last month: " + baht(best.v) + " against " + baht(best.p) + ".");
  }
  var since = addDays(B.asOf, -27), byWd = [0, 0, 0, 0, 0, 0, 0], days = {};
  (u.tx || []).forEach(function(x){ if (x.d < since || x.a <= 0) return; byWd[day(x.d).getDay()] += x.a; days[x.d] = 1; });
  var top = byWd.indexOf(Math.max.apply(null, byWd)), WD = ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"];
  if (Object.keys(days).length >= 14 && byWd[top] > 0) out.push(WD[top] + " bring in the most: about " + baht(Math.round(byWd[top] / 4 / 100) * 100) + " each over the last four weeks.");
  var spent = 0; (u.tx || []).forEach(function(x){ if (x.d > addDays(B.asOf, -90) && x.a < 0) spent -= x.a; });
  var mo = spent / 3; if (mo > 0 && B.cash > 0) out.push("Your cash covers about " + (B.cash / mo).toFixed(1) + " months of spending at the pace of the last three months.");
  return out.slice(0, 3);
}
function cap(s){ s = String(s || ""); return s.charAt(0).toUpperCase() + s.slice(1); }
function weekAhead(u, B){
  var t = today(), end = addDays(t, 6), ev = [];
  (u.bills || []).forEach(function(v){ if (!v.paid && v.due >= t && v.due <= end) ev.push([v.due, v.to, baht(v.amount), "out"]); });
  (u.invoices || []).forEach(function(v){ if (!v.paid && v.due >= t && v.due <= end) ev.push([v.due, v.to + " pays you", baht(invTotal(v)), "in"]); });
  if ((u.team || []).length && !u.done["pay:" + payKey()]){ var pd = payDay(); if (pd >= t && pd <= end) ev.push([pd, "Payroll", baht(payRun(u).net), "out"]); }
  var T = taxPack(u, B); if (T && !u.done["tax:" + T.key]) T.forms.forEach(function(f){ if (f[3] >= t && f[3] <= end) ev.push([f[3], "File " + f[0] + " (" + f[1] + ")", baht(f[2]), "out"]); });
  return ev;
}
function renderBrief(){
  var u = me(), B = books(u), pg = $("#b-brief"); if (!B) return;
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

  var wrap = el("div", "mb");

  // ── hero
  var hero = el("header", "mb-hero");
  var tr = el("div", "mb-top"), dt = el("div", "mb-dt");
  dt.appendChild(NI(el("small", "", th ? now.toLocaleDateString("th-TH", { weekday: "short" }) : now.toLocaleDateString("en-GB", { weekday: "short" }).toUpperCase())));
  dt.appendChild(el("b", "num", String(now.getDate()))); tr.appendChild(dt);
  var tt = el("div", "mb-tt"); tt.appendChild(NI(el("span", "mb-name", briefName(ph)))); tt.appendChild(NI(el("span", "mb-meta", (th ? mth(MONTH[now.getMonth()]) + " " + (now.getFullYear() + 543) : MONTH[now.getMonth()] + " " + now.getFullYear()) + L(" · 2 min read", " · อ่าน 2 นาที")))); tr.appendChild(tt);
  tr.insertAdjacentHTML("beforeend", '<svg class="tg mb-logo" width="40" height="42"><use href="#tg"/></svg>');
  hero.appendChild(tr);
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
  if ((u.team || []).length && !u.done["pay:" + payKey()]) due(payDay(), payRun(u).net);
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
  if (ph !== "morning" && PG.total){
    hl.innerHTML = ph === "midday"
      ? L("Since this morning, <em>" + PG.done + " of " + PG.total + "</em> done" + (PG.left ? ", and <em>" + PG.left + (PG.left === 1 ? " thing" : " things") + "</em> still need" + (PG.left === 1 ? "s" : "") + " you." : ". Nothing else needs you today."), "ตั้งแต่เช้า ทำไปแล้ว <em>" + PG.done + " จาก " + PG.total + "</em> เรื่อง" + (PG.left ? " ยังรอคุณอีก <em>" + PG.left + " เรื่อง</em>" : " วันนี้ไม่มีอะไรต้องทำแล้ว"))
      : L("Today you cleared <em>" + PG.done + " of " + PG.total + "</em>." + (PG.left ? " <em>" + PG.left + "</em> can wait for tomorrow." : " Nothing carries over."), "วันนี้เคลียร์ไป <em>" + PG.done + " จาก " + PG.total + "</em> เรื่อง" + (PG.left ? " อีก <em>" + PG.left + " เรื่อง</em>ไว้พรุ่งนี้" : " ไม่มีอะไรค้าง"));
  }
  hero.appendChild(hl);
  if (ph !== "morning" && PG.total){ var pr = el("div", "mb-prog"); pr.style.setProperty("--p", Math.round(PG.done / PG.total * 100)); pr.appendChild(el("i")); hero.appendChild(pr); }
  hero.appendChild(sub);
  var mgP = F.rev ? K / F.rev * 100 : 0, nb = (u.bills || []).filter(function(v){ return !v.paid && v.due >= today() && diffDays(v.due, today()) <= 7 && !top.some(function(t){ return t.k === "bill:" + v.id; }); }).sort(function(a, z){ return a.due < z.due ? -1 : 1; })[0];
  function bb(v){ return "<b>" + esc(v) + "</b>"; }
  var bparts = []; bparts.push(["i-trend", L(esc(mName) + " so far: revenue " + bb(baht(F.rev)) + ", costs " + bb(baht(F.exp)) + ", " + (K >= 0 ? "profit " + bb(baht(K)) + " (" + bb(mgP.toFixed(1) + "%") + " of revenue)" : "a loss of " + bb(baht(-K))) + (F.d != null && Math.abs(F.d) < 200 && K > 0 ? ", " + bb((F.d >= 0 ? "+" : "−") + pctTxt(F.d)) + " on last month" : "") + ". ",
    esc(mT) + " ถึงวันนี้ รายได้ " + bb(baht(F.rev)) + " ค่าใช้จ่าย " + bb(baht(F.exp)) + (K >= 0 ? " กำไร " + bb(baht(K)) + " (" + bb(mgP.toFixed(1) + "%") + " ของรายได้)" : " ขาดทุน " + bb(baht(-K))) + (F.d != null && Math.abs(F.d) < 200 && K > 0 ? " " + bb((F.d >= 0 ? "+" : "−") + pctTxt(F.d)) + " เทียบเดือนก่อน" : "") + "")]);
  if (nb) bparts.push(["i-clock", L("Next bill: " + esc(nb.to) + ", " + bb(baht(nb.amount)) + " on " + bb(nice(nb.due)), "บิลถัดไป: " + esc(T_(nb.to)) + " " + bb(baht(nb.amount)) + " วันที่ " + bb(dTH(nb.due)))]);
  /* what needs a yes sits right under the headline, each with its own button, so reading and acting happen in one place */
  if (top.length){
    var al = el("div", "mb-acts");
    al.appendChild(NI(el("span", "mb-al", ph === "evening" ? L("Pick these up first thing tomorrow", "พรุ่งนี้เริ่มจากเรื่องเหล่านี้ก่อน") : L(top.length + (top.length === 1 ? " thing needs" : " things need") + " you today", "วันนี้มี " + top.length + " เรื่องรอคุณอยู่"))));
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
    hero.appendChild(al);
  }
  var bl = NI(el("ul", "mb-blurb"));
  bparts.forEach(function(x){ var li = el("li"); li.innerHTML = '<i class="mb-bi"><svg class="i"><use href="#' + x[0] + '"/></svg></i><span>' + x[1].replace(/\.\s*$/, "") + '</span>'; bl.appendChild(li); });
  hero.appendChild(bl);
  var st = el("div", "mb-stats");
  [[L("Cash", "เงินสด"), baht(B.cash), B.cashD == null ? "" : (B.cashD >= 0 ? "↑ " : "↓ ") + pctTxt(B.cashD)],
   [L("Revenue", "รายได้"), baht(F.rev), F.dIn == null ? mT : (F.dIn >= 0 ? "↑ " : "↓ ") + pctTxt(F.dIn)],
   [L("Costs", "ค่าใช้จ่าย"), baht(F.exp), F.dOut == null ? mT : (F.dOut >= 0 ? "↑ " : "↓ ") + pctTxt(F.dOut)],
   [L("Profit in ", "กำไรเดือน") + mT, (K < 0 ? "−" : "") + baht(Math.abs(K)), mgP.toFixed(1) + L("% margin", "% อัตรากำไร")]].forEach(function(x){
    var t = NI(el("div", "mb-stat")); t.appendChild(el("span", "", x[0])); t.appendChild(el("b", "num", x[1])); if (x[2]) t.appendChild(el("small", "num", x[2])); st.appendChild(t);
  });
  var tiles = $$(".mb-stat", st), mg = F.rev ? Math.max(0, Math.min(100, K / F.rev * 100)) : 0;
  var spv = B.series.map(function(z){ return z[1]; });
  tiles[0].insertAdjacentHTML("beforeend", sparkSvg(spv, 120, 26).replace("br-spk", "br-spk mb-spk"));
  fitSpark(tiles[0].lastElementChild, spv);
  var ring = el("i", "mb-ring"); ring.style.setProperty("--p", mg.toFixed(1)); ring.appendChild(el("em", "num", Math.round(mg) + "%")); tiles[3].appendChild(ring);
  hero.appendChild(st); wrap.appendChild(hero);

  // ── insights, a swipeable rail
  var ns = noticed(u, B), big = F.expMix[0];
  if (big && F.exp) ns.unshift("Your biggest cost this month is " + big[0].toLowerCase() + ": " + baht(big[1]) + ", or " + Math.round(big[1] / F.exp * 100) + "% of all costs.");
  if (ns.length){
    var is = sec("Worth knowing", L("Nothing to do, just good to know", "ไม่ต้องทำอะไร แค่น่ารู้ไว้")); NI($(".mb-kick", is));
    var rail = el("div", "mb-rail"); rail.tabIndex = 0; rail.setAttribute("role", "group"); rail.setAttribute("aria-label", "Worth knowing");
    ns.slice(0, 4).forEach(function(s, i){
      var m = s.match(/covers about ([\d.]+) months?/), fig, unit = "";
      if (m){ fig = m[1]; unit = L("months of cash", "เดือน ที่เงินสดพอใช้"); }
      else { var q = s.match(/(\d[\d.]*)%/) || s.match(/฿[\d,]+/); fig = q ? (q[1] ? q[1] + "%" : q[0]) : ""; if (/ down /.test(s) && q && q[1]) fig = "−" + fig; else if (/ up /.test(s) && q && q[1]) fig = "+" + fig; }
      var c = el("article", "mb-ins t" + (i % 3) + (/^−/.test(fig || "") ? " dn" : "")); c.innerHTML = '<i class="mb-ic sm"><svg class="i"><use href="#i-trend"/></svg></i>';
      if (fig){ var f = NI(el("b", "num mb-fig", fig)); c.appendChild(f); if (unit) c.appendChild(NI(el("span", "mb-unit", unit))); }
      c.appendChild(el("p", "", s)); rail.appendChild(c);
    });
    is.appendChild(rail); wrap.appendChild(is);
  }

  // ── today's receipt: what ThuraGirl did
  /* results, not activity: what moved since the last brief, in baht and dates, grouped the way an owner asks about it.
     Every line comes from the books as they stand; a line with nothing behind it is not shown. */
  var lastB = (u.briefs || [])[0], yest = addDays(today(), -1), since = lastB && lastB.day < today() && lastB.day >= addDays(today(), -7) ? lastB.day : yest;
  var rs = sec("What I took care of", NIS(since === yest ? L("Since yesterday", "ตั้งแต่เมื่อวาน") : L("Since " + nice(since), "ตั้งแต่วันที่ " + dTH(since))));
  function cnt(n, one, many){ return n + " " + (n === 1 ? one : many); }
  var G = { money: [], dead: [], books: [], eye: [] };
  function row(g, ic, en, tH, fn){ G[g].push({ ic: ic, t: L(en, tH), fn: fn }); }
  var nin = 0, sin = 0, nout = 0, sout = 0, mN = 0;
  (u.tx || []).forEach(function(x){ if (x.d >= F.from) mN++; if (x.d < since) return; if (x.a > 0){ nin++; sin += x.a; } else if (x.a < 0){ nout++; sout -= x.a; } });
  var invs = u.invoices || [], bls = u.bills || [], mMatch = 0;
  invs.forEach(function(v){
    if (v.paid && v.via === "statement" && v.paid >= F.from) mMatch++;
    if (v.paid && v.via === "statement" && v.paid >= since){ var aft = v.reminded && v.reminded <= v.paid;
      row("money", "i-check", v.to + " paid " + baht(invTotal(v)) + (aft ? " after the reminder" : "") + ". Matched to invoice " + v.id, v.to + " จ่ายแล้ว " + baht(invTotal(v)) + (aft ? " หลังส่งข้อความเตือน" : "") + " จับคู่กับใบแจ้งหนี้ " + v.id + " แล้ว", function(){ openInvoice(v); }); }
  });
  bls.forEach(function(v){
    if (v.paid && v.via === "statement" && v.paid >= F.from) mMatch++;
    if (v.paid && v.via === "statement" && v.paid >= since) row("money", "i-check", "Your " + baht(v.amount) + " payment to " + v.to + " showed up in the bank. Bill closed", "พบรายการจ่าย " + v.to + " " + baht(v.amount) + " ในบัญชีแล้ว ปิดบิลให้แล้ว", function(){ openBill(v); });
  });
  if (nin) row("money", "i-check", baht(Math.round(sin)) + " came in across " + cnt(nin, "payment", "payments") + ". All recorded", "เงินเข้า " + baht(Math.round(sin)) + " จาก " + nin + " รายการ บันทึกครบแล้ว", function(){ go("money"); });
  if (nout) row("money", "i-check", baht(Math.round(sout)) + " went out across " + cnt(nout, "payment", "payments") + ". Each one sorted", "เงินออก " + baht(Math.round(sout)) + " จาก " + nout + " รายการ จัดหมวดครบแล้ว", function(){ go("money"); });
  var TP = taxPack(u, B), tOk = TP && u.done["tax:" + TP.key];
  if (TP && TP.forms.length && TP.due >= today()){ var tT = th ? mth(TP.name) : TP.name;
    row("dead", "i-check", TP.name + " taxes " + (tOk ? "approved" : "prepared and checked") + ": " + cnt(TP.forms.length, "form", "forms") + ", " + baht(TP.total) + ". First one due " + nice(TP.due), "ภาษีเดือน" + tT + (tOk ? " อนุมัติแล้ว " : " เตรียมและตรวจแล้ว ") + TP.forms.length + " แบบ รวม " + baht(TP.total) + " ครบกำหนดแรก " + dTH(TP.due), openTax); }
  if ((u.team || []).length && !u.done["pay:" + payKey()] && payDay() >= today()){ var PR = payRun(u), nT = u.team.length;
    row("dead", "i-check", mName + " payroll worked out: " + baht(PR.net) + " for " + cnt(nT, "person", "people") + ", pay day " + nice(payDay()), "คำนวณเงินเดือนของเดือน" + mT + "แล้ว " + baht(PR.net) + " สำหรับ " + nT + " คน จ่ายวันที่ " + dTH(payDay()), function(){ go("team"); }); }
  if (p && u.done["rev:" + p.key]) row("books", "i-check", p.name + " books closed and signed off", "ปิดบัญชีเดือน" + (th ? mth(p.name) : p.name) + "และรับรองแล้ว", openSheet);
  row("books", "i-check", "Books are up to date through " + nice(B.asOf), "บัญชีเป็นปัจจุบันถึงวันที่ " + dTH(B.asOf), function(){ go("money"); });
  invs.filter(function(v){ return !v.paid && v.reminded && diffDays(today(), v.reminded) <= 7; }).forEach(function(v){ var dn = diffDays(today(), v.reminded);
    row("eye", "i-eye", "Waiting on " + v.to + " to pay " + baht(invTotal(v)) + ". Reminded " + (dn <= 0 ? "today" : dn === 1 ? "yesterday" : dn + " days ago"), "รอ " + v.to + " จ่าย " + baht(invTotal(v)) + " เตือนไปแล้ว" + (dn <= 0 ? "วันนี้" : dn === 1 ? "เมื่อวาน" : "เมื่อ " + dn + " วันก่อน"), function(){ openInvoice(v); }); });
  var owed = invs.filter(function(v){ return !v.paid && v.due >= today(); }), oS = owed.reduce(function(m, v){ return m + invTotal(v); }, 0);
  if (owed.length) row("eye", "i-eye", "Customers owe you " + baht(Math.round(oS)) + " on " + cnt(owed.length, "invoice", "invoices") + ". None is due yet", "ลูกค้าค้างจ่าย " + baht(Math.round(oS)) + " จากใบแจ้งหนี้ " + owed.length + " ใบ ยังไม่ถึงกำหนด", function(){ go("money"); });
  var rp = el("div", "mb-rcpt res"), quiet = !G.money.length && !G.dead.length && !G.eye.length && G.books.length === 1;
  [["money", L("Money", "เงิน")], ["dead", L("Deadlines", "กำหนดส่ง")], ["books", L("Books", "บัญชี")], ["eye", L("Keeping an eye on", "คอยดูให้อยู่"), L("Nothing for you to do", "ไม่ต้องทำอะไร")]].forEach(function(g){
    var rows = G[g[0]]; if (!rows.length) return;
    var gp = el("div", "mb-rg"); if (!quiet){ var gh = NI(el("div", "mb-rgh")); gh.appendChild(el("b", "", g[1])); if (g[2]) gh.appendChild(el("small", "", g[2])); gp.appendChild(gh); }
    rows.forEach(function(x){
      var r = el(x.fn ? "button" : "div", "mb-rl" + (x.fn ? " tap" : "")); if (x.fn){ r.type = "button"; r.addEventListener("click", x.fn); }
      r.innerHTML = '<svg class="i"><use href="#' + x.ic + '"/></svg>'; r.appendChild(NI(el("span", "", (quiet ? L("All quiet. ", "เงียบดีค่ะ ") : "") + x.t)));
      if (x.fn) r.insertAdjacentHTML("beforeend", '<svg class="i go"><use href="#i-chevr"/></svg>');
      gp.appendChild(r);
    });
    rp.appendChild(gp);
  });
  /* the value of the month, once, at the foot: an estimate of the hand work behind it, with its sums on show */
  var rc = Object.keys(u.rcpt || {}).length, mins = 0, basis = [];
  function est(m, en, tH){ mins += m; basis.push([L(en, tH), m]); }
  if (mN) est(mN / 6, cnt(mN, "bank line", "bank lines") + " × 10 sec to sort by hand", mN + " รายการ × 10 วินาที ถ้าแยกเอง");
  if (mMatch) est(mMatch * 2, cnt(mMatch, "payment", "payments") + " × 2 min to match", mMatch + " รายการ × 2 นาที ในการจับคู่");
  if (rc) est(rc * 2, cnt(rc, "receipt", "receipts") + " × 2 min to file", rc + " ใบ × 2 นาที ในการเก็บ");
  if (TP) est(45, "Tax forms: 45 min to prepare", "แบบภาษี: 45 นาที ในการเตรียม");
  if (p) est(30, "Month-end pack: 30 min", "สรุปสิ้นเดือน: 30 นาที");
  var mr = Math.max(5, Math.round(mins / 5) * 5), h = Math.floor(mr / 60), mm = mr % 60, tot = el("div", "mb-rt");
  tot.appendChild(NI(el("span", "", L("Work done for you in " + mName + ", about", "งานที่ทำให้ในเดือน" + mT + " ประมาณ"))));
  tot.appendChild(NI(el("b", "num", L(((h ? h + " h " : "") + (mm ? mm + " min" : "")).trim(), ((h ? h + " ชม. " : "") + (mm ? mm + " นาที" : "")).trim())))); rp.appendChild(tot);
  var how = el("details", "mb-how"), hs = el("summary", "", "How I work this out"); how.appendChild(hs);
  var hl2 = NI(el("ul"));
  basis.forEach(function(x){ var li = el("li"); li.appendChild(el("span", "", x[0])); var mn = Math.round(x[1]); li.appendChild(el("b", "num", mn >= 60 ? Math.floor(mn / 60) + L(" h ", " ชม. ") + (mn % 60 ? mn % 60 + L(" min", " นาที") : "") : mn + L(" min", " นาที"))); hl2.appendChild(li); });
  how.appendChild(hl2); how.appendChild(el("p", "", "Typical times for a small business doing this by hand. An estimate, not a measurement.")); rp.appendChild(how);
  rs.appendChild(rp); wrap.appendChild(rs);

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
  end.appendChild(el("p", "mb-by", "ThuraGirl, your bookkeeper. Ask me anything below."));
  /* the one way to put it away: back to Home, where it folds into the strip */
  var gi = btn("pill mb-done", L("Got it", "รับทราบ"), function(){ go(""); }, "i-check"); gi.setAttribute("data-noi18n", ""); end.appendChild(gi);
  wrap.appendChild(end);
  pastBriefs(u, wrap);
  briefSave(u, { cash: B.cash, inc: F.rev, exp: F.exp, done: PG.done, total: PG.total, left: PG.left, items: PG.items || [] });
  var bd = briefDay(u); if (!bd.seen){ bd.seen = Date.now(); u.briefSeen = true; save(); }
  pg.appendChild(wrap);
  setTimeout(function(){ mbBold(wrap); }, 140);
}
var MB_RX = null;
function mbBold(root){
  if (!MB_RX){
    var en = "January|February|March|April|May|June|July|August|September|October|November|December", thm = Object.keys(MF).map(function(k){ return MF[k]; }).join("|");
    MB_RX = new RegExp("(−?฿[\\d,]+(?:\\.\\d+)?(?:\\s?(?:M|K|ล้าน|พัน))?|[+−-]?\\d[\\d.,]*\\s?%|#?INV-[\\w-]+|\\d{1,2} (?:" + en + "|" + thm + ")(?: \\d{4})?|\\d[\\d,.]*\\s?(?:days?|people|months?|things?|bank lines|kinds|payments?|receipts?|reminders?|slips?|invoices?|forms?|วัน|คน|เดือน|เรื่อง|รายการ|ประเภท|ครั้ง|ใบ|แบบ))", "g");
  }
  $$(".mb-p, .mb-tx h3, .mb-ins p, .mb-rl span, .mb-calm", root).forEach(function(e){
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
function dayRow(e){
  var dd = day(e[0]), r = el("div", "pb-row"), dy = el("span", "pb-day");
  dy.appendChild(el("small", "", e[0] === today() ? "Today" : dd.toLocaleDateString("en-GB", { weekday: "short" }))); dy.appendChild(el("b", "num", String(dd.getDate()))); r.appendChild(dy);
  r.appendChild(el("span", "pb-rt", e[1])); r.appendChild(el("b", "num pb-v " + e[3], (e[3] === "in" ? "+" : "−") + e[2])); return r;
}
