/* Cookie choice and ad pixels, shared by every page of the website.

   Nothing from Meta or TikTok is loaded, and no cookie is set, until the visitor presses Accept.
   The choice is kept on the visitor's own device (localStorage "tg.web.consent") and asked again after a year.
   "Cookie settings" links ([data-cookies]) reopen the card so the choice can be changed at any time.

   Pages report events with window.tgTrack("lead") and window.tgTrack("answers").
   On copies of the site that are not thuragirl.com the card is shown but the pixels stay off,
   unless the address carries ?pixels=test (remembered for that tab) so events can be checked. */
(function(){
  var META = "1654940666182820", TIKTOK = "DC8IJ0BC77U8PRO9OUI0";
  var KEY = "tg.web.consent", YEAR = 365 * 864e5;
  var EVENTS = { lead: "Lead", answers: "CompleteRegistration" };
  var d = document, root = d.documentElement, w = window;

  function get(s, k){ try { return w[s].getItem(k); } catch (e) { return null; } }
  function set(s, k, v){ try { w[s].setItem(k, v); } catch (e) {} }

  var LIVE = /(^|\.)thuragirl\.com$/.test(location.hostname);
  if (/[?&]pixels=test(&|$)/.test(location.search)) set("sessionStorage", "tg.web.pixels", "test");
  var PIXELS = LIVE || get("sessionStorage", "tg.web.pixels") === "test";

  function choice(){
    try { var c = JSON.parse(get("localStorage", KEY) || "null"); if (c && (c.v === "yes" || c.v === "no") && Date.now() - c.t < YEAR) return c.v; } catch (e) {}
    return "";
  }

  /* ---------- pixels ---------- */
  var loaded = false, queue = [];
  function fire(name){ if (w.fbq) w.fbq("track", name); if (w.ttq) w.ttq.track(name); }
  function load(){
    if (loaded || !PIXELS) return;
    loaded = true;
    /* Meta Pixel base code. autoConfig off: no automatic button-click or form-field collection. */
    (function(f, b, e, v, n, t, s){ if (f.fbq) return; n = f.fbq = function(){ n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v;
      s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); })(w, d, "script", "https://connect.facebook.net/en_US/fbevents.js");
    w.fbq("set", "autoConfig", false, META);
    w.fbq("init", META);
    w.fbq("track", "PageView");
    /* TikTok Pixel base code */
    (function(w, d, t){ w.TiktokAnalyticsObject = t; var ttq = w[t] = w[t] || [];
      ttq.methods = ["page", "track", "identify", "instances", "debug", "on", "off", "once", "ready", "alias", "group", "enableCookie", "disableCookie", "holdConsent", "revokeConsent", "grantConsent"];
      ttq.setAndDefer = function(t, e){ t[e] = function(){ t.push([e].concat(Array.prototype.slice.call(arguments, 0))); }; };
      for (var i = 0; i < ttq.methods.length; i++) ttq.setAndDefer(ttq, ttq.methods[i]);
      ttq.instance = function(t){ for (var e = ttq._i[t] || [], n = 0; n < ttq.methods.length; n++) ttq.setAndDefer(e, ttq.methods[n]); return e; };
      ttq.load = function(e, n){ var r = "https://analytics.tiktok.com/i18n/pixel/events.js";
        ttq._i = ttq._i || {}; ttq._i[e] = []; ttq._i[e]._u = r; ttq._t = ttq._t || {}; ttq._t[e] = +new Date; ttq._o = ttq._o || {}; ttq._o[e] = n || {};
        var s = d.createElement("script"); s.type = "text/javascript"; s.async = !0; s.src = r + "?sdkid=" + e + "&lib=" + t;
        var x = d.getElementsByTagName("script")[0]; x.parentNode.insertBefore(s, x); };
      ttq.load(TIKTOK); ttq.page(); })(w, d, "ttq");
    queue.splice(0).forEach(fire);
  }
  /* a page the browser prepared ahead of time only counts once the visitor really opens it */
  function start(){ if (d.prerendering) d.addEventListener("prerenderingchange", load, { once: true }); else load(); }

  w.tgTrack = function(key){
    var name = EVENTS[key]; if (!name) return;
    if (loaded) fire(name); else if (choice() !== "no" && queue.length < 10) queue.push(name);   /* sent only if Accept follows in this visit */
  };

  function forget(){
    var host = location.hostname.split("."), doms = ["", location.hostname];
    for (var i = 1; i < host.length - 1; i++) doms.push("." + host.slice(i).join("."));
    doms.push("." + location.hostname);
    d.cookie.split(";").forEach(function(c){
      var n = c.split("=")[0].trim();
      if (!/^(_fb|_tt|ttcsid|tt_)/.test(n)) return;
      doms.forEach(function(dm){ d.cookie = n + "=; Max-Age=0; path=/" + (dm ? "; domain=" + dm : ""); });
    });
  }

  /* ---------- the card ---------- */
  var CSS = ".tgc{position:fixed;z-index:60;right:max(20px,env(safe-area-inset-right));bottom:max(20px,env(safe-area-inset-bottom));width:min(400px,calc(100vw - 40px));box-sizing:border-box;margin:0;padding:22px 22px 20px;border-radius:24px;background:#fff;color:#0F1514;text-align:left;" +
    "box-shadow:0 30px 60px -24px rgba(15,21,20,.4),0 2px 10px rgba(15,21,20,.06);font:500 14.5px/1.55 var(--body,system-ui,sans-serif);opacity:0;transform:translateY(16px) scale(.98);transition:opacity .3s ease,transform .55s cubic-bezier(.22,1,.36,1);pointer-events:none}" +
    ".tgc.on{opacity:1;transform:none;pointer-events:auto}" +
    ".tgc[hidden]{display:none}" +
    ".tgc .tgc-p{margin:0;color:#3E4A47}" +
    ".tgc .tgc-l{color:#0F1514;font-size:15px}.tgc[data-now] .tgc-l{padding-right:36px}" +
    ".tgc .tgc-d{margin-top:8px;font-size:13.5px}html[lang=th] .tgc .tgc-d{font-size:14px}.tgc .tgc-d[hidden]{display:none}" +
    ".tgc .tgc-more{display:inline;width:auto;min-height:0;margin:0;padding:0;border:0;background:none;color:#067A73;font:inherit;font-weight:700;white-space:nowrap;cursor:pointer;text-decoration:underline;text-decoration-thickness:1.5px;text-underline-offset:3px}" +
    "html[lang=th] .tgc .tgc-p{font-size:15px;line-height:1.65}" +
    ".tgc .tgc-p a{white-space:nowrap;color:#067A73;font-weight:700;text-decoration:underline;text-decoration-thickness:1.5px;text-underline-offset:3px}" +
    ".tgc .tgc-now{display:inline-flex;align-items:center;gap:7px;margin:12px 0 0;padding:5px 11px 5px 9px;border-radius:999px;background:#F1F3F2;color:#3E4A47;font-size:13px;font-weight:700}" +
    ".tgc .tgc-now i{width:8px;height:8px;border-radius:50%;background:#5E6967}" +
    ".tgc[data-now=yes] .tgc-now i{background:#0FBFB6}" +
    ".tgc:not([data-now=yes]) .tgc-now .y,.tgc[data-now=yes] .tgc-now .n,.tgc:not([data-now]) .tgc-now,.tgc:not([data-now]) .tgc-x{display:none}" +
    ".tgc .tgc-b{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:16px 0 0}" +
    ".tgc .tgc-b button{min-height:48px;width:auto;margin:0;padding:0 14px;border:0;border-radius:999px;font:700 15px/1 var(--body,system-ui,sans-serif);cursor:pointer;white-space:nowrap;transition:transform .4s cubic-bezier(.22,1,.36,1),background .2s ease,box-shadow .4s cubic-bezier(.22,1,.36,1)}" +
    ".tgc .tgc-yes{background:#0F1514;color:#fff}.tgc .tgc-no{background:#F1F3F2;color:#0F1514}" +
    ".tgc .tgc-b button:active{transform:scale(.96);transition-duration:.12s}" +
    ".tgc .tgc-x{position:absolute;top:14px;right:14px;width:34px;height:34px;padding:0;border:0;border-radius:50%;background:#F1F3F2;color:#0F1514;cursor:pointer;display:grid;place-items:center}" +
    ".tgc .tgc-x svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round}" +
    ".tgc button:focus-visible,.tgc a:focus-visible{outline:2.5px solid #067A73;outline-offset:2px}" +
    "@media (hover:hover){.tgc .tgc-b button:hover{transform:translateY(-2px)}.tgc .tgc-yes:hover{box-shadow:0 14px 26px -14px rgba(15,21,20,.6)}.tgc .tgc-no:hover,.tgc .tgc-x:hover{background:#E3E7E5}}" +
    "@media (max-width:520px){.tgc{left:12px;right:12px;bottom:max(12px,env(safe-area-inset-bottom));width:auto;padding:20px 18px 18px}}" +
    /* inside the early-access dialog on anything but a wide desktop: a quiet block under the form, never on top of it */
    "@media (max-width:1299px),(max-height:759px){dialog>.tgc{position:static;width:auto;margin:22px 0 0;padding:16px 16px 14px;border-radius:18px;background:#F4F6F5;box-shadow:none;font-size:13.5px;transform:none;transition:opacity .35s ease,height .45s cubic-bezier(.22,1,.36,1),margin .45s cubic-bezier(.22,1,.36,1),padding .45s cubic-bezier(.22,1,.36,1)}" +
    "dialog>.tgc.shut{height:0!important;margin-top:0;padding-top:0;padding-bottom:0;overflow:hidden}" +
    "dialog>.tgc .tgc-l{font-size:14px;padding-right:0}html[lang=th] dialog>.tgc .tgc-p{font-size:14px;line-height:1.6}dialog>.tgc .tgc-d{font-size:13px}" +
    "dialog>.tgc .tgc-b{margin-top:12px;gap:8px}dialog>.tgc .tgc-b button{min-height:42px;font-size:14.5px}dialog>.tgc .tgc-no{background:#fff}dialog>.tgc .tgc-x{display:none}}" +
    "@media (prefers-reduced-motion:reduce){.tgc,.tgc .tgc-b button{transition:none}.tgc{transform:none}}" +
    "@media print{.tgc{display:none}}";
  function two(en, th){ return '<span class="en">' + en + '</span><span class="th" lang="th">' + th + '</span>'; }
  var card = null, timer = 0, back = null;
  function privacyHref(){
    var a = d.querySelector('footer a[href$="privacy/"]');
    return a ? a.getAttribute("href") : "/privacy/";
  }
  function build(){
    var st = d.createElement("style"); st.textContent = CSS; d.head.appendChild(st);
    card = d.createElement("div");
    card.className = "tgc"; card.id = "tgc"; card.hidden = true;
    card.setAttribute("role", "region");
    card.innerHTML =
      '<button type="button" class="tgc-x">' + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>' +
      '<div class="tgc-p tgc-l">' + two("We use cookies to measure our ads and make them more relevant.", "เว็บไซต์นี้ใช้คุกกี้เพื่อวัดผลโฆษณา และแสดงโฆษณาที่ตรงกับความสนใจของคุณมากขึ้นค่ะ") +
        ' <button type="button" class="tgc-more" aria-expanded="false" aria-controls="tgc-d">' + two("Details", "รายละเอียด") + '</button></div>' +
      '<div class="tgc-p tgc-d" id="tgc-d" hidden>' + two(
        "If you accept, Meta and TikTok cookies show us which ads bring people here and let us show ThuraGirl ads to people who have visited. Nothing is switched on unless you accept, and you can change your mind in Cookie settings at the bottom of any page.",
        'เมื่อคุณกดยอมรับ คุกกี้ของ Meta และ TikTok จะช่วยให้เรารู้ว่าโฆษณาไหนพาคนมาที่เว็บไซต์ และช่วยแสดงโฆษณาของธุระเกิร์ลให้กับคนที่เคยแวะมา ถ้าคุณไม่ยอมรับ คุกกี้เหล่านี้จะไม่ทำงานเลย และคุณสามารถเปลี่ยนใจได้ทุกเมื่อผ่าน <span style="white-space:nowrap">"ตั้งค่าคุกกี้"</span> ที่ด้านล่างของเว็บไซต์ค่ะ') +
        ' <a href="' + privacyHref() + '">' + two("Privacy", "ความเป็นส่วนตัว") + '</a></div>' +
      '<div class="tgc-now"><i></i><span class="y">' + two("Ad cookies are on", "ตอนนี้เปิดคุกกี้โฆษณาอยู่") + '</span><span class="n">' + two("Ad cookies are off", "ตอนนี้ปิดคุกกี้โฆษณาอยู่") + '</span></div>' +
      '<div class="tgc-b"><button type="button" class="tgc-no">' + two("Reject", "ปฏิเสธ") + '</button><button type="button" class="tgc-yes">' + two("Accept", "ยอมรับ") + '</button></div>';
    card.querySelector(".tgc-yes").addEventListener("click", function(){ decide("yes"); });
    card.querySelector(".tgc-no").addEventListener("click", function(){ decide("no"); });
    card.querySelector(".tgc-x").addEventListener("click", function(){ hide(true); });
    var more = card.querySelector(".tgc-more"), det = card.querySelector(".tgc-d");
    more.addEventListener("click", function(){ det.hidden = !det.hidden; more.setAttribute("aria-expanded", String(!det.hidden)); });
    card.addEventListener("keydown", function(e){ if (e.key === "Escape" && card.hasAttribute("data-now")) { e.stopPropagation(); e.preventDefault(); hide(true); } });
    label(); new MutationObserver(label).observe(root, { attributes: true, attributeFilter: ["lang"] });
    place();
  }
  function label(){ if (!card) return; var th = root.lang === "th"; card.setAttribute("aria-label", th ? "คุกกี้" : "Cookies"); card.querySelector(".tgc-x").setAttribute("aria-label", th ? "ปิด" : "Close"); }
  /* an open dialog blocks everything outside it, so the card moves inside while the dialog is up */
  function place(){
    var dlg = d.querySelector("dialog[open]"), home = dlg || d.body;
    if (card && card.parentNode !== home) home.appendChild(card);
  }
  function show(again){
    if (!card) build();
    clearTimeout(timer);
    var c = choice();
    if (again && c) card.setAttribute("data-now", c); else card.removeAttribute("data-now");
    var det = card.querySelector(".tgc-d"); det.hidden = !again; card.querySelector(".tgc-more").setAttribute("aria-expanded", String(again));   /* settings opens with the details showing */
    card.classList.remove("shut"); card.style.height = "";
    place(); card.hidden = false; void card.offsetHeight; card.classList.add("on");
    if (again) card.querySelector(c === "yes" ? ".tgc-no" : ".tgc-yes").focus({ preventScroll: true });
  }
  function hide(refocus){
    if (!card || card.hidden) return;
    var inline = getComputedStyle(card).position === "static";
    if (inline){ card.style.height = card.offsetHeight + "px"; void card.offsetHeight; card.classList.add("shut"); }
    card.classList.remove("on");
    clearTimeout(timer); timer = setTimeout(function(){ card.hidden = true; card.classList.remove("shut"); card.style.height = ""; }, inline ? 470 : 320);
    if (refocus && back && d.contains(back)) back.focus({ preventScroll: true });
    back = null;
  }
  function decide(v){
    set("localStorage", KEY, JSON.stringify({ v: v, t: Date.now() }));
    hide(true);
    if (v === "yes") start();
    else { queue.length = 0; forget(); if (loaded) location.reload(); }   /* a fresh page, with the pixels gone */
  }

  function init(){
    var c = choice();
    if (c === "yes") start();
    else if (!c) { timer = setTimeout(function(){ show(false); }, d.querySelector("dialog[open]") ? 700 : 900); }
    d.addEventListener("click", function(e){
      var a = e.target.closest ? e.target.closest("[data-cookies]") : null;
      if (!a) return;
      e.preventDefault(); back = a; show(true);
    });
    /* follow the early-access dialog in and out */
    [].forEach.call(d.querySelectorAll("dialog"), function(dlg){
      new MutationObserver(function(){
        if (!card || card.hidden) return;
        if (dlg.open){ card.classList.remove("on"); clearTimeout(timer); timer = setTimeout(function(){ place(); void card.offsetHeight; card.classList.add("on"); }, 560); }   /* after the dialog has settled */
        else { place(); }
      }).observe(dlg, { attributes: true, attributeFilter: ["open"] });
    });
  }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", init); else init();
})();
