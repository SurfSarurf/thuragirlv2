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
