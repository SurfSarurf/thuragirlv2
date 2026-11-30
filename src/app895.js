/* ── Polish pass: motion and touch refinements carried over from the website, tuned for daily use.
   Everything here is an extra. If any of it fails or the browser lacks a feature, the app works as before.
   Reduced motion (calm) skips all of it. ── */

/* hover looks only where there is a real pointer, so nothing stays "stuck" lit after a tap on a phone */
(function(){
  var root = document.documentElement;
  try { var hq = window.matchMedia("(hover: hover) and (pointer: fine)"), set = function(){ root.classList.toggle("hov", hq.matches); }; set(); if (hq.addEventListener) hq.addEventListener("change", set); else if (hq.addListener) hq.addListener(set); }
  catch (e) { root.classList.add("hov"); }
})();

/* language and day/night changes crossfade and keep your place on the page */
function softSwap(fn){
  if (calm || !document.startViewTransition){ fn(); return; }
  try { document.startViewTransition(function(){ fn(); }); } catch (e) { fn(); }
}
var _setLang = setLang;
setLang = function(l){
  if (l === lang()){ _setLang(l); return; }
  softSwap(function(){ var y = window.scrollY; _setLang(l); if (Math.abs(window.scrollY - y) > 1) window.scrollTo(0, y); });
};
var _applyTheme = applyTheme, themedOnce = false;
applyTheme = function(){
  var u = me(), pref = (u && u.theme) || "auto", dark = false;
  try { dark = window.matchMedia("(prefers-color-scheme: dark)").matches; } catch (e) {}
  var night = pref === "night" || (pref === "auto" && dark), was = document.documentElement.classList.contains("night");
  if (themedOnce && night !== was) softSwap(_applyTheme); else _applyTheme();
  themedOnce = true;
};

/* gliding highlight: the selected option in a switch slides to its new place instead of jumping.
   Switches are often rebuilt when the page re-renders, so the last position is remembered and the slide starts from there. */
var GL_SEL = ".ob-yn,.seg,.chseg,.tabs.per", glMem = {}, glClick = { key: "", at: 0 }, glBusy = false;
function glKeys(){
  var seen = {}, out = [];
  $$(GL_SEL).forEach(function(w){ var k = (w.className || "").replace(/\s*\bgl(-rel|-snap)?\b/g, "").trim() + "|" + $$("button", w).map(function(b){ return b.textContent.trim(); }).join("/"); seen[k] = (seen[k] || 0) + 1; out.push([w, k + "|" + seen[k]]); });
  return out;
}
function glOn(w){ return $('button[aria-pressed="true"]', w) || $("button.on", w); }
function glSync(){
  glBusy = false;
  var night = document.documentElement.classList.contains("night") ? "n" : "d";
  glKeys().forEach(function(p){
    var w = p[0], key = p[1], on = glOn(w);
    if (!on || on.parentNode !== w || !w.offsetWidth){ if (w.classList.contains("gl")) w.classList.remove("gl", "gl-rel", "gl-snap"); w._gl = null; return; }
    var fresh = !w._gl;
    if (fresh || w._gl.mode !== night){
      /* read the native selected look once, so the glider wears exactly the same colours */
      var had = w.classList.contains("gl"); if (had) w.classList.remove("gl");
      var tr = on.style.transition; on.style.transition = "none";
      var cs = getComputedStyle(on), pos = getComputedStyle(w).position;
      w._gl = { mode: night, bg: cs.backgroundColor, sh: cs.boxShadow, rad: cs.borderTopLeftRadius, rel: pos === "static" }; on.style.transition = tr;
      w.style.setProperty("--gbg", w._gl.bg); w.style.setProperty("--gsh", w._gl.sh === "none" ? "none" : w._gl.sh); w.style.setProperty("--grad", w._gl.rad);
    }
    var own = on.offsetParent === w, wr = own ? null : w.getBoundingClientRect(), br = own ? null : on.getBoundingClientRect();
    /* measured against the switch itself, so it is right even before the switch becomes the positioning parent; sizes ignore the press-in scale */
    var to = { x: own ? on.offsetLeft : Math.round(br.left + (br.width - on.offsetWidth) / 2 - wr.left - w.clientLeft + w.scrollLeft), y: own ? on.offsetTop : Math.round(br.top + (br.height - on.offsetHeight) / 2 - wr.top - w.clientTop + w.scrollTop), w: on.offsetWidth, h: on.offsetHeight }, mem = glMem[key], from = mem;
    /* rebuilt while its glider was still on the way: start again from where that slide began */
    if (mem && mem.prev && Date.now() - mem.at < 360 && mem.x === to.x && mem.y === to.y) from = mem.prev;
    function put(r){ w.style.setProperty("--gx", r.x + "px"); w.style.setProperty("--gy", r.y + "px"); w.style.setProperty("--gw", r.w + "px"); w.style.setProperty("--gh", r.h + "px"); }
    if (!w.classList.contains("gl")){
      var slide = !calm && fresh && from && glClick.key === key && Date.now() - glClick.at < 700 && (from.x !== to.x || from.y !== to.y);
      put(slide ? from : to);
      w.classList.add("gl", "gl-snap"); if (w._gl.rel) w.classList.add("gl-rel");
      void w.offsetWidth; w.classList.remove("gl-snap");
      if (slide) put(to);
    } else put(to);
    if (mem && (mem.x !== to.x || mem.y !== to.y)){ to.prev = { x: mem.x, y: mem.y, w: mem.w, h: mem.h }; to.at = Date.now(); } else if (mem){ to.prev = mem.prev; to.at = mem.at; }
    glMem[key] = to;
  });
}
function glQueue(){ if (glBusy) return; glBusy = true; (window.requestAnimationFrame || setTimeout)(glSync); }
document.addEventListener("click", function(ev){
  var b = ev.target && ev.target.closest ? ev.target.closest("button") : null, w = b && b.parentNode;
  if (!w || !w.matches || !w.matches(GL_SEL)) return;
  var hit = glKeys().filter(function(p){ return p[0] === w; })[0]; if (hit) glClick = { key: hit[1], at: Date.now() };
}, true);
try {
  new MutationObserver(glQueue).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["aria-pressed", "class", "hidden", "data-mode"] });
  window.addEventListener("resize", glQueue);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(glQueue);
  window.addEventListener("hashchange", function(){ glMem = {}; });
  glQueue();
} catch (e) {}

/* fold-outs ("How this is counted", "Change password", paid taxes) open and close smoothly */
document.addEventListener("click", function(ev){
  var s = ev.target && ev.target.closest ? ev.target.closest("summary") : null, d = s && s.parentNode;
  if (!d || d.tagName !== "DETAILS" || calm || !d.animate || ev.defaultPrevented) return;
  ev.preventDefault();
  if (d._an){ d._an.cancel(); d._an = null; }
  var opening = !d.open, h0, h1;
  if (opening){ h0 = d.offsetHeight; d.open = true; h1 = d.offsetHeight; }
  else { h0 = d.offsetHeight; d.open = false; h1 = d.offsetHeight; d.open = true; }
  if (Math.abs(h1 - h0) < 2){ d.open = opening; return; }
  var ov = d.style.overflow; d.style.overflow = "hidden";
  var an = d._an = d.animate([{ height: h0 + "px" }, { height: h1 + "px" }], { duration: Math.min(320, 160 + Math.abs(h1 - h0) * .5), easing: "cubic-bezier(.3,.7,.2,1)" });
  function end(){ if (d._an !== an) return; d._an = null; d.style.overflow = ov; if (!opening) d.open = false; }
  an.onfinish = end; an.oncancel = function(){ d.style.overflow = ov; };
});

/* settings tabs on a phone: a soft edge shows there are more tabs to the side */
function fadeEdges(w){
  var max = w.scrollWidth - w.clientWidth, x = w.scrollLeft, v = max < 4 ? "" : (x > 4 ? "l" : "") + (x < max - 4 ? "r" : "");
  if ((w.getAttribute("data-fade") || "") !== v){ if (v) w.setAttribute("data-fade", v); else w.removeAttribute("data-fade"); }
}
function fadeAll(){ $$(".stabs").forEach(function(w){ if (!w._fd){ w._fd = 1; w.addEventListener("scroll", function(){ fadeEdges(w); }, { passive: true }); } fadeEdges(w); }); }

/* looping motion rests while it is off screen, and whenever the tab is in the background */
var restIO = null;
try { restIO = new IntersectionObserver(function(es){ es.forEach(function(e){ e.target.classList.toggle("off", !e.isIntersecting); }); }, { rootMargin: "80px" }); } catch (e) {}
function restWatch(){ if (!restIO) return; $$("svg.tg").forEach(function(s){ if (!s._io){ s._io = 1; restIO.observe(s); } }); }
document.addEventListener("visibilitychange", function(){ document.documentElement.classList.toggle("bg", document.hidden); });

var tidyBusy = false;
function tidy(){ tidyBusy = false; fadeAll(); restWatch(); }
function tidyQueue(){ if (tidyBusy) return; tidyBusy = true; setTimeout(tidy, 120); }
try { new MutationObserver(tidyQueue).observe(document.body, { childList: true, subtree: true }); window.addEventListener("resize", tidyQueue); tidyQueue(); } catch (e) {}

/* chat box: grows with the question (up to five lines) so nothing typed, or typed for you, is ever cut off */
var askBox = $("#b-in");
function askFit(){
  var i = askBox; if (!i || i.tagName !== "TEXTAREA") return;
  i.style.height = "46px"; var h = Math.min(134, Math.max(46, i.scrollHeight)); i.style.height = h + "px";
  i.style.overflowY = i.scrollHeight > 136 ? "auto" : "hidden";
}
(function(){
  var i = askBox; if (!i || i.tagName !== "TEXTAREA") return;
  try {
    var d = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value");
    Object.defineProperty(i, "value", { configurable: true, get: function(){ return d.get.call(i); }, set: function(v){ d.set.call(i, v); askFit(); } });
  } catch (e) {}
  i.addEventListener("input", function(){ if (/\n/.test(i.value)) i.value = i.value.replace(/\s*\n+\s*/g, " "); askFit(); });
  i.addEventListener("keydown", function(ev){
    if (ev.key !== "Enter" || ev.isComposing || ev.keyCode === 229) return;
    ev.preventDefault(); if (!i.value.trim()) return;
    var f = $("#b-chat"); if (f.requestSubmit) f.requestSubmit(); else f.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
  });
  window.addEventListener("resize", askFit); if (document.fonts && document.fonts.ready) document.fonts.ready.then(askFit);
  askFit();
})();

/* "Ask about this": ThuraGirl opens the conversation about that line, then you type. She keeps the line in mind for the follow-up,
   and answers from the same payments the breakdown showed, so the figures match. */
function topicName(tp){ return lang() === "th" ? T_(cap(tp.name)) : cap(tp.name); }
function topicEnd(){ if (!chat.topic) return; chat.topic = null; chat.histFloor = 0; var i = $("#b-in"); if (i) i.placeholder = L("Ask ThuraGirl", "ถามธุระเกิร์ล"); }
function topicRange(F){ var a = day(F.from), z = day(F.to), th = lang() === "th"; function m(d){ return th ? mth(MONTH[d.getMonth()]) : MONTH[d.getMonth()]; }
  return a.getMonth() === z.getMonth() && a.getFullYear() === z.getFullYear() ? a.getDate() + "–" + z.getDate() + " " + m(z) : a.getDate() + " " + m(a) + " – " + z.getDate() + " " + m(z); }
function askAbout(tp){
  if (chat.flow) endFlow();
  tp.at = Date.now(); chat.topic = tp;
  var nm = topicName(tp), top = tp.rows[0], multi = tp.rows.length > 1, share = top && tp.tot ? Math.round(top[1] / tp.tot * 100) : 0, topN = top ? (top[0] === "Other" ? L("everything else", "รายการอื่น ๆ") : top[0]) : "";
  var en = nm + ": " + baht(Math.round(tp.tot)) + (tp.inc ? " received in " : " paid in ") + tp.n + (tp.n === 1 ? " payment" : " payments") + ", " + topicRange(tp.F) + (tp.inc ? ", VAT included. " : ". ") + (!top ? "" : multi ? "The biggest part is " + topN + " at " + share + "%. " : "All of it is " + topN + ". ") + "What would you like to know?";
  var th = nm + (tp.inc ? " รับเข้า " : " จ่ายไป ") + baht(Math.round(tp.tot)) + " รวม " + tp.n + " รายการ ช่วง " + topicRange(tp.F) + (tp.inc ? " (รวม VAT) " : " ") + (!top ? "" : multi ? "ส่วนที่ใหญ่ที่สุดคือ " + topN + " คิดเป็น " + share + "% ค่ะ " : "ทั้งหมดมาจาก " + topN + " ค่ะ ") + "อยากให้ธุระเกิร์ลดูเรื่องไหนต่อดีคะ";
  var i = $("#b-in"); i.value = ""; $("#b-send").disabled = true; i.placeholder = L("Ask about this", "ถามเรื่องนี้");
  /* a fresh conversation: earlier, unrelated replies stay out of the way */
  try { chatKeep(); chat.histFloor = chatLog().length; } catch (e) {}
  chat.nofocus = !document.documentElement.classList.contains("hov");
  tgSays("", L(en, th), []);
}
function topicMonths(tp){
  var u = me(), z = day(tp.F.to), out = [], k;
  for (k = 2; k >= 0; k--){ var d = new Date(z.getFullYear(), z.getMonth() - k, 1); out.push({ y: d.getFullYear(), m: d.getMonth(), v: 0 }); }
  (u.tx || []).forEach(function(x){ if ((x.a > 0) !== tp.inc) return; if ((x.c || cat(x.t, x.a)).toLowerCase() !== String(tp.name).toLowerCase()) return; var d = day(x.d); out.forEach(function(o){ if (o.y === d.getFullYear() && o.m === d.getMonth() && x.d <= tp.F.to) o.v += Math.abs(x.a); }); });
  return out;
}
function topicReply(tp, q){
  var t = q.toLowerCase(), th = lang() === "th", nm = topicName(tp);
  if (/month|trend|over time|histor|compar|last|previous|before|why|up\b|down\b|drop|grow|increase|decrease|chang|เดือน|แนวโน้ม|เทียบ|ก่อน|ทำไม|เพิ่ม|ลด|เปลี่ยน/.test(t)){
    var ms = topicMonths(tp), z = day(tp.F.to), part = z.getDate() < new Date(z.getFullYear(), z.getMonth() + 1, 0).getDate();
    var a = ms[1], b = ms[2], ch = a.v ? (b.v - a.v) / a.v * 100 : null;
    function mn(o){ return th ? mth(MONTH[o.m]) : MONTH[o.m]; }
    var list = ms.map(function(o, i){ return mn(o) + (i === 2 && part ? L(" so far", " (ถึงวันนี้)") : "") + " " + baht(Math.round(o.v)); }).join(th ? " · " : ", ");
    return L(nm + " by month: " + list + "." + (ch == null ? "" : " " + mn(b) + " is " + (ch >= 0 ? "up " : "down ") + pctTxt(ch) + " on " + mn(a) + (part ? ", with " + (function(n){ return n + (n === 1 ? " day" : " days"); })(new Date(z.getFullYear(), z.getMonth() + 1, 0).getDate() - z.getDate()) + " still to come." : ".")),
      nm + "รายเดือน: " + list + (ch == null ? " ค่ะ" : " " + mn(b) + (ch >= 0 ? "เพิ่มขึ้น " : "ลดลง ") + pctTxt(ch) + " จาก" + mn(a) + (part ? " และยังเหลืออีก " + (new Date(z.getFullYear(), z.getMonth() + 1, 0).getDate() - z.getDate()) + " วันค่ะ" : "ค่ะ")));
  }
  if (/big|larg|top|most|who|which|where|what.*(in|inside)|made of|break|ใคร|ใหญ่|มากสุด|มากที่สุด|อะไรบ้าง|จากไหน|ที่ไหน|แยก/.test(t)){
    var rs = tp.rows.slice(0, 3).map(function(r){ return (r[0] === "Other" ? L("everything else", "รายการอื่น ๆ") : r[0]) + " " + baht(Math.round(r[1])) + " (" + (tp.tot ? Math.round(r[1] / tp.tot * 100) : 0) + "%)"; });
    return tp.rows.length > 1 ? L("In " + nm.toLowerCase() + ", " + topicRange(tp.F) + ": " + rs.join(", ") + ".", nm + " ช่วง " + topicRange(tp.F) + ": " + rs.join(" · ") + " ค่ะ")
      : L("All " + baht(Math.round(tp.tot)) + " of " + nm.toLowerCase() + " is " + rs[0].replace(/ \(100%\)$/, "").replace(/ ฿[\d,]+$/, "") + ", across " + tp.n + (tp.n === 1 ? " payment." : " payments."), nm + "ทั้ง " + baht(Math.round(tp.tot)) + " มาจาก " + tp.rows[0][0] + " รวม " + tp.n + " รายการค่ะ");
  }
  if (/how much|total|sum|average|avg|per|เท่าไหร่|เท่าไร|รวม|เฉลี่ย/.test(t)){
    var av = tp.n ? tp.tot / tp.n : 0;
    return L(nm + " came to " + baht(Math.round(tp.tot)) + " over " + topicRange(tp.F) + ": " + tp.n + (tp.n === 1 ? " payment" : " payments") + ", about " + baht(Math.round(av)) + " each.", nm + "รวม " + baht(Math.round(tp.tot)) + " ช่วง " + topicRange(tp.F) + " ทั้งหมด " + tp.n + " รายการ เฉลี่ยรายการละ " + baht(Math.round(av)) + " ค่ะ");
  }
  return "";
}
(function(){
  var _ask = ask;
  ask = function(q){
    var tp = chat.topic; q = (q || "").trim();
    if (!tp || !q || chat.flow || Date.now() - tp.at > 6e5){ topicEnd(); return _ask(q); }
    var a = topicReply(tp, q);
    if (!a){ topicEnd(); return _ask(q); }
    tp.at = Date.now(); var i = $("#b-in"); i.value = ""; $("#b-send").disabled = true;
    chat.nofocus = !document.documentElement.classList.contains("hov");
    tgSays(q, a, []);
  };
  var px = $("#b-popx"); if (px) px.addEventListener("click", topicEnd);
  window.addEventListener("hashchange", topicEnd);
})();

/* phones with the keyboard open: the chat never grows taller than the space left above the keyboard */
(function(){
  var vv = window.visualViewport, root = document.documentElement;
  function set(){ try { root.style.setProperty("--vvh", Math.round(vv ? vv.height : window.innerHeight) + "px"); } catch (e) {} }
  set(); if (vv){ vv.addEventListener("resize", set); } window.addEventListener("resize", set); window.addEventListener("orientationchange", set);
})();
