(function(){
"use strict";
/* ThuraGirl test build. Everything is saved in this browser only. */
var $ = function(s, r){ return (r || document).querySelector(s); };
var $$ = function(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
function el(tag, cls, text){ var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
function money(n){ return Math.round(n).toLocaleString("en-US"); }
function baht(n){ n = Math.round(n) || 0; return (n < 0 ? "-" : "") + "฿" + money(Math.abs(n)); }
function num(v){ var n = parseFloat(String(v).replace(/,/g, "")); return isFinite(n) ? n : NaN; }
function size(b){ return b >= 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(b / 1024)) + " KB"; }
var calm = false; try { calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
var CHECK = '<svg class="i"><use href="#i-check"/></svg>';
var MAX = 10 * 1048576;

/* ── storage ── */
var KEY = "tg.v2", db;
try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
if (!db || !db.users) db = { users: {}, session: "" };
function save(){ try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {} }
function me(){ return (db.session && db.users[db.session]) || null; }
function blankReg(){ return { names: ["", "", ""], objectives: "", fy: "12", capital: "", par: "", paid: "", people: [], office: { no: "", sub: "", dist: "", prov: "", zip: "" }, owner: "", applicant: "", signing: "", signers: [], seal: "", meeting: "", chair: "", auditor: { name: "", lic: "", fee: "" }, files: {}, submitted: false }; }
function digest(text){
  if (window.crypto && crypto.subtle && window.TextEncoder){
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)).then(function(buf){
      return Array.prototype.map.call(new Uint8Array(buf), function(b){ return ("0" + b.toString(16)).slice(-2); }).join("");
    });
  }
  var h = 5381; for (var i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return Promise.resolve("x" + (h >>> 0).toString(16));
}
function salt(){ var a = new Uint8Array(8); try { crypto.getRandomValues(a); } catch (e) { for (var i = 0; i < 8; i++) a[i] = Math.random() * 256; } return Array.prototype.map.call(a, function(b){ return ("0" + b.toString(16)).slice(-2); }).join(""); }

/* ── small ui helpers ── */
var toastT = 0;
var toastTr = function(s){ return s; };
function toast(msg){
  var t = $("#toast"); if (!t){ t = el("div", "toast"); t.id = "toast"; t.setAttribute("role", "status"); t.setAttribute("data-noi18n", ""); t.addEventListener("click", function(){ t.hidden = true; }); document.body.appendChild(t); }
  msg = String(msg || ""); var nl = msg.indexOf("\n"), cut = nl > 0 ? nl : msg.search(/[.!?] /), head = cut > 0 ? msg.slice(0, nl > 0 ? cut : cut + 1) : msg, rest = cut > 0 ? msg.slice(nl > 0 ? cut + 1 : cut + 2) : "";
  t.textContent = ""; t.className = "toast" + (rest || msg.length > 46 ? " card" : "");
  t.innerHTML = '<i class="tst-i"><svg class="i tk-draw" viewBox="0 0 24 24" aria-hidden="true"><path d="m5.5 12.5 4.2 4.2L18.5 8" pathLength="1"/></svg></i>';
  var tx = el("div", "tst-t"); var hd = toastTr(head); if (hd === head) hd = toastTr(head.replace(/\.$/, "")); tx.appendChild(el("b", "", hd.replace(/\.$/, ""))); if (rest) tx.appendChild(el("span", "", toastTr(rest))); t.appendChild(tx);
  t.hidden = false; t.style.animation = "none"; void t.offsetWidth; t.style.animation = "";
  clearTimeout(toastT); toastT = setTimeout(function(){ t.hidden = true; }, rest ? 4200 : 2600);
}
function seg(opts, cur, on){
  var w = el("div", "ob-yn"); w.setAttribute("role", "group");
  opts.forEach(function(v){
    var b = el("button", "", v); b.type = "button"; b.setAttribute("aria-pressed", String(cur === v));
    b.addEventListener("click", function(){ $$("button", w).forEach(function(x){ x.setAttribute("aria-pressed", String(x === b)); }); on(v); });
    w.appendChild(b);
  });
  return w;
}
function qrow(title, sub, opts, cur, on, cls){
  var row = el("div", "ob-row" + (cls || "")), tx = el("div", "tx"); tx.appendChild(el("b", "", title)); if (sub) tx.appendChild(el("span", "", sub));
  row.appendChild(tx); row.appendChild(seg(opts, cur, on)); return row;
}
// a labelled field. o.on(value) saves and may return an error message
function fld(label, val, o){
  o = o || {};
  var l = el("label", "fld" + (o.wide ? " wide" : "")); l.appendChild(el("span", "", label));
  var box = el("div", "fbox"); if (o.prefix) box.appendChild(el("i", "", o.prefix));
  var inp;
  if (o.options){ inp = el("select"); o.options.forEach(function(p){ var op = el("option", "", p[1]); op.value = p[0]; inp.appendChild(op); }); }
  else if (o.area) inp = el("textarea");
  else { inp = el("input"); inp.type = o.type || "text"; }
  inp.value = val == null ? "" : val; inp.autocomplete = "off";
  if (o.ph) inp.placeholder = o.ph; if (o.mode) inp.inputMode = o.mode; if (o.max) inp.maxLength = o.max; if (o.ro) inp.readOnly = true; if (o.maxDate) inp.max = o.maxDate;
  box.appendChild(inp); if (o.suffix) box.appendChild(el("i", "", o.suffix)); l.appendChild(box);
  if (o.type === "date") dateUI(inp, o);
  var er = el("small", "ferr"); l.appendChild(er);
  var run = function(){ var m = o.on ? o.on(inp.value, inp) : ""; er.textContent = m || ""; return m; };
  inp.addEventListener("input", run);
  if (o.saved) inp.addEventListener("change", function(){ if (!er.textContent) toast("Saved"); });
  return l;
}
function today(){ var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
function first(u){ return ((u && ((u.nick || "").trim() || u.name)) || "there").trim().split(/\s+/)[0]; }
function mascot(){ var d = document.createElement("div"); d.innerHTML = '<svg class="tg" width="48" height="50"><use href="#tg"/></svg>'; return d.firstChild; }

/* ── theme ── */
function applyTheme(){
  var u = me(), pref = (u && u.theme) || "auto", dark = false;
  try { dark = window.matchMedia("(prefers-color-scheme: dark)").matches; } catch (e) {}
  var night = pref === "night" || (pref === "auto" && dark);
  $("#mock").setAttribute("data-mode", night ? "night" : "day");
  document.documentElement.classList.toggle("night", night);
}
try { window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", applyTheme); } catch (e) {}
/* paper is white: print in day colours, then put the theme back */
window.addEventListener("beforeprint", function(){ var m = $("#mock"); if (m) m.setAttribute("data-mode", "day"); document.documentElement.classList.remove("night"); });
window.addEventListener("afterprint", applyTheme);

/* ── router ── */
var tab = "home", lastTab = "", lastKey = "", PAGE = document.body.getAttribute("data-page") || "dashboard";
function toAuth(h){ if (PAGE === "signup") go(h); else location.href = "../signup/" + (h ? "#/" + h : ""); }
function go(path){ var h = "#/" + path; if (location.hash === h) route(); else location.hash = h; }
function route(){
  var r0 = (location.hash || "").replace(/^#\/?/, "");
  if (PAGE !== "signup" && (r0 === "demo" || /[?&]demo\b/.test(location.search))){ startDemo(); history.replaceState(null, "", location.pathname + "#/"); }
  var u = me(), r = (location.hash || "").replace(/^#\/?/, "");
  applyTheme(); demoBar(u);
  if (!u || !u.onboarded){
    if (PAGE !== "signup"){ location.replace("../signup/" + (!u && Object.keys(db.users).length ? "#/login" : "")); return; }
    $("#scr-auth").hidden = false; $("#app").hidden = true; closeAll(); lastKey = "";
    authMode = (!u && r === "login") ? "login" : "signup";
    if (u && suStep === 0) suStep = 1;
    renderAuth(); window.scrollTo(0, 0); return;
  }
  if (PAGE === "signup"){ location.replace("../dashboard/"); return; }
  $("#scr-auth").hidden = true; $("#app").hidden = false;
  tab = ["money", "brief", "team", "settings", "register"].indexOf(r) >= 0 ? r : "home";
  if (tab === "register" && u.path !== "new") tab = "home";
  showTab();
}
window.addEventListener("hashchange", route);

/* ── sign up and sign in ── */
var TYPES = [["Restaurant","rest"],["Retail / Shopfront","shop"],["Online / E-commerce","online"],["Cafe / Bakery","cafe"],["Beauty / Salon","beauty"],["Services / Agency","serv"],["Manufacturing","mfg"],["Other","other"]];
var TAKEN = "0105537000123";
var DEMO = { "0105561023456": { name: "Bangkok Bites Co., Ltd.", addr: "88/12 Sukhumvit Soi 31, Watthana, Bangkok 10110" } };
var draft = { name: "", email: "", pw: "", agree: false }, suStep = 0, suMoved = false, authMode = "signup";
/* "vat" is the one place the owner is asked whether the business is VAT registered (Chet, 2 Dec 2026). The step itself is vatStep in app896.js */
function suSteps(u){ return (u && u.path === "new") ? ["account", "fork", "four", "type", "how", "vat"] : ["account", "fork", "taxid", "vat", "type", "how", "books"]; }
function taxTaken(id, self){
  if (id === TAKEN) return true;
  for (var k in db.users) if (db.users[k] !== self && db.users[k].company && db.users[k].company.taxid === id) return true;
  return false;
}
function suGo(n){
  var u = me(); suStep = Math.max(u ? 1 : 0, suStep + n); suMoved = true;
  if (u && suStep >= suSteps(u).length){ u.onboarded = true; u.welcome = true; u.justIn = true; save(); suStep = 0; suMoved = false; go(""); return; }
  renderAuth();
}
function renderAuth(){
  var root = $("#su"), u = me(), S = suSteps(u), key = authMode === "login" ? "login" : S[suStep];
  root.textContent = "";
  var top = el("div", "su-top");
  var back = el("button", "su-back", "‹"); back.type = "button"; back.setAttribute("aria-label", "Back");
  back.disabled = key === "login" || suStep <= (u ? 1 : 0);
  var onBack = null;
  back.addEventListener("click", function(){ if (onBack && onBack()) return; suGo(-1); });
  var logo = el("div", "logo"); logo.innerHTML = '<svg class="tg" width="26" height="27"><use href="#tg"/></svg><span>thuragirl<i>.</i></span>';
  top.appendChild(back); top.appendChild(logo);
  if (key !== "login"){
    var prog = el("div", "su-prog"); for (var i = 0; i < S.length; i++) prog.appendChild(el("i", i <= suStep ? "on" : ""));
    top.appendChild(prog); top.appendChild(el("span", "su-count num", (suStep + 1) + " / " + S.length));
  }
  root.appendChild(top);

  var body = el("div", "su-body"), q = el("div", "su-q"), qt = el("div", "su-qt"), form = el("form", "su-a");
  form.setAttribute("novalidate", ""); q.appendChild(mascot());
  var valid = function(){ return true; }, next = null, firstInput = null, submit = function(){ suGo(1); };
  var err = el("div", "ferrB");
  function head(title, sub){ qt.appendChild(el("h2", "", title)); if (sub) qt.appendChild(el("p", "", sub)); }
  function nextBtn(label){ next = el("button", "su-next"); next.type = "submit"; next.innerHTML = '<span class="lbl">' + label + '</span><svg class="i"><use href="#i-arrow"/></svg>'; return next; }
  function field(id, ph, val, type, auto){
    var lab = el("label", "sr", ph); lab.htmlFor = id;
    var inp = el("input", "su-in"); inp.id = id; inp.type = type || "text"; inp.placeholder = ph; inp.autocomplete = auto || "off"; inp.value = val || "";
    form.appendChild(lab); if (!firstInput) firstInput = inp; return inp;
  }
  function pwField(id, ph, val, auto){
    var w = el("div", "ob-pw"), pw = field(id, ph, val, "password", auto); w.appendChild(pw);
    var eye = el("button", "eye"); eye.type = "button"; eye.setAttribute("aria-label", "Show password"); eye.innerHTML = '<svg class="i"><use href="#i-eye"/></svg>';
    eye.addEventListener("click", function(){ var show = pw.type === "password"; pw.type = show ? "text" : "password"; $("use", eye).setAttribute("href", show ? "#i-eyeoff" : "#i-eye"); });
    w.appendChild(eye); form.appendChild(w); return pw;
  }
  function check(){ if (next) next.disabled = !valid(); }
  function altLink(html, fn){ var a = el("button", "alt"); a.type = "button"; a.innerHTML = html; a.addEventListener("click", fn); return a; }

  if (key === "login"){
    head("Welcome back.", "Sign in to pick up where you left off.");
    var le = field("li-email", "Email", "", "email", "username"); form.appendChild(le);
    var lp = pwField("li-pass", "Password", "", "current-password");
    form.appendChild(err);
    [le, lp].forEach(function(n){ n.addEventListener("input", function(){ err.textContent = ""; check(); }); });
    valid = function(){ return !!le.value.trim() && !!lp.value; };
    submit = function(){
      var acc = db.users[le.value.trim().toLowerCase()];
      if (!acc){ err.textContent = "I can't find an account with that email in this browser."; return; }
      digest(acc.salt + lp.value).then(function(h){
        if (h !== acc.hash){ err.textContent = "That password doesn't match."; return; }
        var inNow = function(){ db.session = acc.email; acc.justIn = true; save(); suStep = acc.onboarded ? 0 : 1; go(""); };
        if (acc.tfa) tfaLogin(acc, inNow); else inNow();
      });
    };
    form.appendChild(nextBtn("Sign in"));
    if (pkOk()) form.appendChild(pkButton(err));
    form.appendChild(altLink(L("<u>Forgot your password?</u>", "<u>ลืมรหัสผ่าน?</u>"), function(){ openForgot(le.value, function(em){ le.value = em; lp.value = ""; check(); try { lp.focus(); } catch (e) {} }); }));
    form.appendChild(altLink("New here? <u>Create an account</u>", function(){ go("signup"); }));
  } else if (key === "account"){
    head("Let's get you in.", "It takes about a minute. Everything else can wait until you are inside.");
    var nm = field("su-name", "Your name", draft.name, "text", "name"); form.appendChild(nm);
    var em = field("su-email", "Email", draft.email, "email", "email"); form.appendChild(em);
    var emh = el("div", "su-hint su-emh"); emh.setAttribute("role", "status"); form.appendChild(emh);
    em.addEventListener("blur", function(){ var v = em.value.trim(), bad = v && !/^\S+@\S+\.\S+$/.test(v); emh.textContent = bad ? L("Check the email, like name@company.com", "ตรวจอีเมลอีกครั้ง เช่น name@company.com") : ""; em.setAttribute("aria-invalid", bad ? "true" : "false"); });
    em.addEventListener("input", function(){ if (emh.textContent && /^\S+@\S+\.\S+$/.test(em.value.trim())){ emh.textContent = ""; em.setAttribute("aria-invalid", "false"); } });
    var pw = pwField("su-pass", "Create a password", draft.pw, "new-password");
    var rule = el("div", "su-hint ob-rule"); form.appendChild(rule);
    var ok = el("label", "shB-ok ob-ok"), cb = el("input"); cb.type = "checkbox"; cb.checked = draft.agree;
    var okt = el("span"); okt.innerHTML = "I accept the <u>Terms</u> and the <u>PDPA privacy notice</u>.";
    ok.appendChild(cb); ok.appendChild(okt); form.appendChild(ok); form.appendChild(err);
    $$("u", okt).forEach(function(n){ n.setAttribute("role", "link"); n.tabIndex = 0; n.addEventListener("click", function(ev){ ev.preventDefault(); ev.stopPropagation(); openTerms(); }); n.addEventListener("keydown", function(ev){ if (ev.key === "Enter"){ ev.preventDefault(); openTerms(); } }); });
    var syncA = function(){
      draft.name = nm.value; draft.email = em.value; draft.pw = pw.value; draft.agree = cb.checked; err.textContent = "";
      var long = draft.pw.length >= 8; rule.textContent = long ? "✓ 8 or more characters" : "At least 8 characters"; rule.classList.toggle("off", !long);
      check();
    };
    [nm, em, pw].forEach(function(n){ n.addEventListener("input", syncA); }); cb.addEventListener("change", syncA);
    valid = function(){ return !!draft.name.trim() && /^\S+@\S+\.\S+$/.test(draft.email.trim()) && draft.pw.length >= 8 && draft.agree; };
    submit = function(){
      var email = draft.email.trim().toLowerCase();
      if (db.users[email]){ err.textContent = "That email already has an account. Sign in instead."; return; }
      var s = salt();
      digest(s + draft.pw).then(function(h){
        db.users[email] = { name: draft.name.trim(), email: email, salt: s, hash: h, created: Date.now(), onboarded: false, path: "", company: { taxid: "", name: "", addr: "", type: "" }, four: {},
          setup: { vat: "", sso: "", conn: {}, verify: null }, banks: [], hasData: false, stmt: null, done: {}, welcome: false, briefSeen: false, theme: "auto", reg: blankReg() };
        db.session = email; save(); draft = { name: "", email: "", pw: "", agree: false }; suStep = 0; suGo(1);
      });
    };
    form.appendChild(nextBtn("Create account")); syncA();
    form.appendChild(altLink("Already have an account? <u>Sign in</u>", function(){ go("login"); }));
    form.appendChild(el("p", "tnote", "Test build: your details stay in this browser and are not sent anywhere. Please use a made-up password."));
  } else if (key === "fork"){
    head("Do you already have a company, " + first(u) + "?", "Either way, I handle the paperwork.");
    [["have", "Yes, it is registered", "I set it up from your 13-digit tax ID."], ["new", "Not yet", "I register one for you with the Department of Business Development (DBD). Free on the annual plan."]].forEach(function(o){
      var b = el("button", "su-choice"); b.type = "button";
      b.appendChild(el("b", "", o[1])); b.appendChild(el("span", "", o[2]));
      b.insertAdjacentHTML("beforeend", '<svg class="i su-chev"><use href="#i-chevr"/></svg>');
      b.addEventListener("click", function(){ u.path = o[0]; save(); suGo(1); });
      form.appendChild(b);
    });
  } else if (key === "taxid"){
    head("What is the company tax ID?", "The 13 digits on your company certificate.");
    var c = u.company;
    var tx = field("su-tax", "13-digit tax ID", c.taxid); tx.classList.add("ob-tax"); tx.inputMode = "numeric"; tx.maxLength = 13; form.appendChild(tx);
    var tr = el("div", "su-hint ob-rule"); form.appendChild(tr);
    var demoL = altLink("No tax ID to hand? <u>Use the demo company</u>", function(){ tx.value = "0105561023456"; cn.value = ""; ad.value = ""; syncT(); });
    form.appendChild(demoL);
    var found = el("div", "ob-found"), fh = el("div", "ob-fh"); found.appendChild(fh);
    var mk = function(id, label, val){ var l = el("label", "ob-f"); l.appendChild(el("span", "", label)); var n = el("input"); n.id = id; n.type = "text"; n.value = val; n.autocomplete = "off"; l.appendChild(n); found.appendChild(l); return n; };
    var cn = mk("su-cname", "Registered company name", c.name), ad = mk("su-addr", "Registered address", c.addr);
    form.appendChild(found);
    var syncT = function(){
      tx.value = tx.value.replace(/\D/g, "").slice(0, 13);
      var n = tx.value.length, dup = n === 13 && taxTaken(tx.value, u), d = DEMO[tx.value];
      if (d && !cn.value && !ad.value){ cn.value = d.name; ad.value = d.addr; }
      c.taxid = tx.value; c.name = cn.value; c.addr = ad.value; save();
      tr.textContent = n < 13 ? n + " of 13 digits" : dup ? "This company is already on ThuraGirl. Sign in instead." : "✓ 13 digits";
      tr.classList.toggle("off", n < 13); tr.classList.toggle("err", dup);
      found.hidden = !(n === 13 && !dup); demoL.hidden = n === 13;
      fh.innerHTML = d ? CHECK + "Demo company found. Fix anything that is out of date." : "Add the name and address exactly as registered.";
      check();
    };
    [tx, cn, ad].forEach(function(n){ n.addEventListener("input", syncT); });
    valid = function(){ return c.taxid.length === 13 && !taxTaken(c.taxid, u) && c.name.trim().length >= 2 && c.addr.trim().length >= 5; };
    form.appendChild(nextBtn("Continue")); syncT();
  } else if (key === "type"){
    head("What kind of business?", "So I know what to look out for. Pick the closest one.");
    var grid = el("div", "ob-types");
    TYPES.forEach(function(t){
      var b = el("button", "ob-type"); b.type = "button"; b.setAttribute("aria-pressed", String(u.company.type === t[0]));
      b.innerHTML = '<svg class="i"><use href="#i-t-' + t[1] + '"/></svg>'; b.appendChild(el("span", "", t[0]));
      b.addEventListener("click", function(){
        u.company.type = t[0]; save(); $$(".ob-type", grid).forEach(function(x){ x.setAttribute("aria-pressed", String(x === b)); });
        setTimeout(function(){ suGo(1); }, calm ? 0 : 240);
      });
      grid.appendChild(b);
    });
    form.appendChild(grid);
  } else if (key === "four"){
    head("Four quick questions", "They tell me which papers the Department of Business Development (DBD) will ask for. You add the papers later, from inside the app.");
    var rows = el("div", "ob-rows");
    [["foreign", "Is any shareholder or director not Thai?", ["Yes", "No"]], ["licence", "Does the business need a specific licence?", ["Yes", "No"]],
     ["premises", "Are the premises rented or owned?", ["Rented", "Owned"]], ["thaiid", "Do all founders have a Thai ID that works for online identity checks?", ["Yes", "No"]]].forEach(function(r){
      rows.appendChild(qrow(r[1], "", r[2], u.four[r[0]], function(v){ u.four[r[0]] = v; save(); check(); }, " q"));
    });
    form.appendChild(rows);
    valid = function(){ return !!(u.four.foreign && u.four.licence && u.four.premises && u.four.thaiid); };
    form.appendChild(nextBtn("Continue"));
  } else if (key === "how" || key === "books" || key === "vat"){
    valid = obStep(key, u, { head: head, qt: qt, form: form, nextBtn: nextBtn, check: function(){ check(); }, next: function(){ suGo(1); }, again: renderAuth, back: function(fn){ onBack = fn; } }) || valid;
  }
  form.addEventListener("submit", function(ev){ ev.preventDefault(); if (valid()) submit(); });
  check();
  q.appendChild(qt); body.appendChild(q); body.appendChild(form); root.appendChild(body);
  if (suMoved && firstInput) setTimeout(function(){ try { firstInput.focus({ preventScroll: true }); } catch (e) {} }, 0);
}

/* ── the app shell ── */
function closeAll(){ ["#b-sheet", "#b-setup", "#kyc", "#up-sheet"].forEach(function(s){ var n = $(s); if (n) n.hidden = true; }); }
function coName(u){ if (u.path === "new"){ var n = u.reg.names[0].trim(); return n ? "บริษัท " + n + " จำกัด" : L("New company", "บริษัทใหม่"); } return u.company.name || L("My company", "บริษัทของฉัน"); }
function initials(s){ var w = s.replace(/^บริษัท\s*/, "").replace(/\s*จำกัด$/, "").trim().split(/\s+/), a = (w[0] || "?").charAt(0), b = w[1] ? w[1].charAt(0) : (w[0] || "").charAt(1); return (a + (b || "")).toUpperCase(); }
function showTab(){
  var u = me(), app = $("#app");
  app.classList.toggle("nodata", !u.hasData);
  ["home", "money", "brief", "team", "settings", "register"].forEach(function(t){ $("#b-" + t).hidden = t !== tab; });
  $("#b-back").hidden = tab === "home";
  $("#b-money-btn").setAttribute("aria-pressed", String(tab === "money"));
  $("#b-brief-btn").setAttribute("aria-pressed", String(tab === "brief")); $("#b-team-btn").setAttribute("aria-pressed", String(tab === "team"));
  $(".dockB").hidden = tab === "settings" || tab === "register"; app.setAttribute("data-tab", tab || "home");
  $("#b-co-n").textContent = coName(u); $("#b-co-i").textContent = initials(coName(u));
  var wasBrief = lastTab === "brief"; lastTab = tab;
  $("#b-brief-dot").hidden = !u.hasData || (tab === "brief" || briefSeenToday(u));
  paintHome();
  if (tab === "money"){ renderMoney(); paintLists(u); paintContacts(u); }
  if (tab === "brief") renderBrief();
  if (tab === "settings") renderSettings();
  if (tab === "team") renderTeam();
  teamDot(u);
  if (tab === "register") renderRegister();
  paintSync(u);
  briefStrip(u); var tb = $("#b-tbrief"); if (tb) tb.classList.remove("tuck"); if (tab === "home" && wasBrief) briefTuck();
  var cs = chips(); $$("#b-sug button").forEach(function(b, i){ b.textContent = cs[i]; });
  var key = db.session + ":" + tab + ":" + (u.hasData ? 1 : 0);
  if (key !== lastKey){ closeAll(); play(); window.scrollTo(0, 0); }
  lastKey = key;
  maybeConnect(u);
}
function play(){
  var u = me(), pg = $("#b-" + tab);
  if (!calm){ pg.classList.remove("in"); void pg.offsetWidth; pg.classList.add("in"); }
  var B = books(u); if (!B) return;
  if (tab === "money") countUp($("#m-val"), Math.abs(B.fin[per].rev - B.fin[per].exp), 700);
  if (tab === "home"){ restDay(); countUp($("#b-val"), TOTAL, 900); }
}

/* ── home: cash line ── */
var CDAYS = [], CASH = [1731500,1738200,1744900,1741300,1752600,1761000,1757400,1722800,1729500,1741100,1750700,1763900,1771200,1768000,1779400,
            1790600,1786100,1797300,1808800,1802500,1774900,1783600,1795000,1806700,1815300,1811800,1824400,1833000,1836900,1842300];
var N = CASH.length, TOTAL = CASH[N - 1], raf = 0, lo = Math.min.apply(null, CASH), hi = Math.max.apply(null, CASH);
function pt(i){ return [i / (N - 1) * 600, 88 - (CASH[i] - lo) / (hi - lo) * 76]; }
function buildSpark(){
  var P = [], i; for (i = 0; i < N; i++) P.push(pt(i));
  var d = "M" + P[0][0] + " " + P[0][1].toFixed(1);
  for (i = 0; i < N - 1; i++){
    var a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], e = P[Math.min(N - 1, i + 2)];
    d += " C" + (b[0] + (c[0] - a[0]) / 6).toFixed(1) + " " + (b[1] + (c[1] - a[1]) / 6).toFixed(1) + " " + (c[0] - (e[0] - b[0]) / 6).toFixed(1) + " " + (c[1] - (e[1] - b[1]) / 6).toFixed(1) + " " + c[0].toFixed(1) + " " + c[1].toFixed(1);
  }
  $("#b-line").setAttribute("d", d); $("#b-area").setAttribute("d", d + " L600 100 L0 100 Z"); mark(N - 1);
}
function mark(i){ var p = pt(i), dot = $("#b-dot"), x = $("#b-x"); dot.style.left = x.style.left = (p[0] / 6) + "%"; dot.style.top = p[1] + "%"; }
function showDay(i){
  cancelAnimationFrame(raf); var ago = N - 1 - i;
  $("#b-val").textContent = money(CASH[i]);
  $("#b-dtxt").textContent = CDAYS[i] ? nice(CDAYS[i]) : ago === 0 ? "Today" : ago === 1 ? "Yesterday" : ago + " days ago";
  $("#b-delta").classList.add("scrub"); $("#b-spark").classList.add("on"); mark(i);
}
function restDay(){ var B = books(me()), d = B && B.cashD; $("#b-val").textContent = money(TOTAL); $("#b-dtxt").textContent = d == null ? (B ? "As of " + nice(B.asOf) : "") : (d >= 0 ? "Up " : "Down ") + pctTxt(d) + " this month"; $("#b-delta").classList.toggle("down", d != null && d < 0); $("#b-delta").classList.remove("scrub"); $("#b-spark").classList.remove("on"); mark(N - 1); }
function countUp(val, to, ms){
  cancelAnimationFrame(raf); if (calm){ val.textContent = money(to); return; }
  var t0 = 0, from = to * 0.94;
  raf = requestAnimationFrame(function tick(t){ if (!t0) t0 = t; var k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3); val.textContent = money(from + (to - from) * e); if (k < 1) raf = requestAnimationFrame(tick); });
}

/* ── home: banks ── */
function ago(ts, long){
  var m = Math.floor((Date.now() - ts) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return long ? m + (m === 1 ? " minute ago" : " minutes ago") : m + "m ago";
  var h = Math.floor(m / 60); if (h < 24) return long ? h + (h === 1 ? " hour ago" : " hours ago") : h + "h ago";
  var d = Math.floor(h / 24); return long ? d + (d === 1 ? " day ago" : " days ago") : d + "d ago";
}
function isStale(ts){ return Date.now() - ts > 36 * 3600e3; }
function fullAcct(a){ return a.length > 6 ? a.slice(0, 3) + " " + a.slice(3, 6) + " " + a.slice(6) : a; }
function bankBal(u, b){ var k = b.bank + "|" + b.acct, t = u.tx || []; for (var i = t.length - 1; i >= 0; i--) if (t[i].k === k && t[i].b != null) return t[i].b; return b.bal != null ? b.bal : null; }
function paintBanks(){
  var u = me(), bar = $("#b-bkbar"), panel = $("#b-bkpanel"), many = u.banks.length > 1;
  /* several banks: the bar says how many and flags any that are out of date; the panel lists each with its balance, then the total */
  if (many){
    var st = u.banks.filter(function(b){ return isStale(b.at); }).length;
    bar.innerHTML = "<span><b>" + L(u.banks.length + " banks", "บัญชี " + u.banks.length + " ธนาคาร") + '</b><em class="' + (st ? "stale" : "") + '">' + (st ? L(st + " out of date", "ไม่อัปเดต " + st) : esc(u.banks.map(function(b){ return b.bank; }).join(", "))) + '</em></span><svg class="i"><use href="#i-chev"/></svg>';
  } else bar.innerHTML = u.banks.map(function(b){ return "<span><b>" + esc(b.bank) + '</b><em class="' + (isStale(b.at) ? "stale" : "") + '">' + ago(b.at) + "</em></span>"; }).join("") + '<svg class="i"><use href="#i-chev"/></svg>';
  bar.setAttribute("data-noi18n", "");
  panel.textContent = "";
  var tot = 0, anyBal = false;
  u.banks.forEach(function(b){
    var row = el("div", "bkrow"); row.appendChild(el("div", "nm", b.bank));
    var bal = bankBal(u, b); if (bal != null){ tot += bal; anyBal = true; }
    row.appendChild(el("div", "bal num", bal != null ? baht(bal) : ""));
    var meta = el("div", "meta"), acc = el("span", "num acc", "···· " + b.acct.slice(-4)); meta.appendChild(acc);
    if (b.acct.length > 4){
      var eye = el("button", "eye"); eye.type = "button"; eye.setAttribute("aria-label", L("Show " + b.bank + " account number", "แสดงเลขบัญชี " + b.bank)); eye.setAttribute("aria-pressed", "false"); eye.innerHTML = '<svg class="i"><use href="#i-eye"/></svg>';
      eye.addEventListener("click", function(){ var show = eye.getAttribute("aria-pressed") !== "true"; eye.setAttribute("aria-pressed", String(show)); acc.textContent = show ? fullAcct(b.acct) : "···· " + b.acct.slice(-4); $("use", eye).setAttribute("href", show ? "#i-eyeoff" : "#i-eye"); });
      meta.appendChild(eye);
    }
    meta.appendChild(el("span", "syn" + (isStale(b.at) ? " stale" : ""), (b.to ? "Up to " + nice(b.to) + " · " : "") + "uploaded " + ago(b.at, true))); row.appendChild(meta);
    var up = el("button", "pill up " + (isStale(b.at) ? "acc" : "soft"), "Upload"); up.type = "button"; up.addEventListener("click", function(){ openUpload(b); });
    row.appendChild(up); panel.appendChild(row);
  });
  if (many && anyBal){ var tr = el("div", "bktot"); tr.appendChild(el("span", "", L("All banks", "รวมทุกธนาคาร"))); tr.appendChild(el("b", "num", baht(tot))); panel.appendChild(tr); }
  var add = btn("pill soft bkadd", L("Add another bank", "เพิ่มธนาคาร"), function(){ openUpload(); }, "i-plus"); panel.appendChild(add);
}

/* ── home: tasks, setup reminder, welcome ── */
function collapse(n){ n.style.height = n.offsetHeight + "px"; void n.offsetHeight; n.classList.add("gone"); n.style.height = "0px"; setTimeout(function(){ n.hidden = true; }, calm ? 0 : 380); }
function setupLeft(u){ return (u.setup.vat && u.setup.sso ? 0 : 1) + (Object.keys(u.setup.conn).length ? 0 : 1) + (u.setup.verify ? 0 : 1); }
function setCount(){
  var u = me(), n = $$(".needB .tk").filter(function(r){ return !r.hidden && !r.classList.contains("gone") && !r.classList.contains("going") && (u.hasData || r.id === "b-setuprow"); }).length;
  $("#b-cnt").textContent = n; $("#b-clear").hidden = n !== 0;
  $("#b-clear-t").textContent = u.hasData ? "You're all caught up" : "Nothing needs you yet";
  $("#b-clear-m").textContent = u.hasData ? "Nothing else needs you today." : "Upload a bank statement and I will find what does.";
  $("#b-reset").hidden = true;
  if (tab === "home" && u.hasData) briefStrip(u);
}
function paintSetup(){
  var u = me(), isNew = u.path === "new", n = isNew ? regLeft(u) : setupLeft(u), things = n === 1 ? "1 quick thing" : n + " quick things";
  var row = $("#b-setuprow"); row.classList.remove("gone", "going"); row.style.height = ""; row.hidden = isNew ? !!u.reg.submitted : n === 0;
  $("#b-setup-t").textContent = isNew ? "Register your company" : "Finish setting up your company";
  $("#b-setup-m").textContent = isNew ? (n ? n + " of 5 parts still need you" : "Ready to submit") : things + " left";
  $("#b-setup-btn").textContent = isNew ? "Continue" : "Set up";
  $("#b-wel").hidden = !u.welcome;
  $("#b-wel-t").textContent = "You're in, " + first(u) + ".";
  $("#b-wel-m").textContent = isNew ? (u.reg.submitted ? "Your registration is in. Have a look around." : "Have a look around. Registering the company is five short parts, whenever you are ready.")
    : n ? L("Have a look around. The steps below fill in your numbers, whenever you are ready.", "ลองดูรอบ ๆ ได้เลย ทำขั้นตอนด้านล่างเมื่อพร้อม ตัวเลขของคุณจะขึ้นเอง") : "Have a look around. Setup is complete.";
  var goB = $("#b-wel-go"); goB.textContent = isNew ? "Register" : "Finish setup"; goB.hidden = isNew ? !!u.reg.submitted : true;
}
function paintHome(){
  var u = me();
  if (u.hasData && !(u.tx && u.tx.length)){ u.hasData = false; save(); $("#app").classList.add("nodata"); }
  autoRecords(u); paintSetup(); paintBanks(); paintHero(u); paintNeeds(u); setCount(); paintEmpty(u);
}
function openSetupTask(){ var u = me(); if (u.path === "new") go("register"); else openSetup(); }

/* ── upload a bank statement ── */
var BANKS = ["K-Bank", "SCB", "Bangkok Bank", "Krungsri", "Krungthai", "ttb", "Other"], up = { file: null, bank: "", acct: "", err: "" };
function takeFile(f){
  up.err = ""; up.parsed = null; up.close = "";
  var ext = (f.name.split(".").pop() || "").toLowerCase();
  if (ext === "pdf") up.err = "I can't read PDF statements in this test build yet. Download a CSV or Excel file from your bank's app or website instead.";
  else if (["csv", "xlsx", "xls", "txt"].indexOf(ext) < 0) up.err = "That file type doesn't work here. Use CSV or Excel.";
  else if (f.size > MAX) up.err = "That file is " + size(f.size) + ". The limit is 10 MB.";
  else if (!f.size) up.err = L("That file is empty. Download the statement again from your bank.", "ไฟล์นี้ว่างเปล่า ลองดาวน์โหลดรายการเดินบัญชีจากธนาคารอีกครั้ง");
  if (up.err){ up.file = null; renderUpload(); return; }
  up.file = { name: f.name, size: f.size, reading: true }; renderUpload();
  var done = function(p){ if (!up.file || up.file.name !== f.name) return; up.file.reading = false; if (p.err){ up.err = p.err; up.file = null; } else { up.parsed = p; if (p.acct && !up.acct) up.acct = p.acct; } renderUpload(); };
  var fail = function(){ done({ err: "I couldn't open that file. Check that it is a CSV or Excel statement." }); };
  var fr = new FileReader();
  if (ext === "csv" || ext === "txt"){ fr.onload = function(){ try { done(readTable(splitCsv(String(fr.result)))); } catch (e) { fail(); } }; fr.onerror = fail; fr.readAsText(f); }
  else { fr.onload = function(){ readSheet(new Uint8Array(fr.result)).then(done, fail); }; fr.onerror = fail; fr.readAsArrayBuffer(f); }
}
function renderUpload(){
  var body = $("#up-body"); body.textContent = "";
  var drop = el("button", "drop" + (up.file ? " has" : "")); drop.type = "button";
  if (up.file){
    var P = up.parsed, extra = up.file.reading ? "Reading…" : P ? P.tx.length + (P.tx.length === 1 ? " transaction, " : " transactions, ") + niceY(P.tx[0].d) + " to " + niceY(P.tx[P.tx.length - 1].d) + (P.hasBal ? ", closing balance " + baht(P.tx[P.tx.length - 1].b) : "") : size(up.file.size);
    drop.innerHTML = '<svg class="i"><use href="#i-doc"/></svg>'; drop.appendChild(el("span", "", up.file.name)); drop.appendChild(el("small", "", extra + " · tap to change"));
  } else { drop.innerHTML = '<svg class="i"><use href="#i-up"/></svg><span>Choose a file or drop it here</span><small>CSV or Excel from your bank, up to 10 MB</small>'; }
  drop.addEventListener("click", function(){ $("#up-file").click(); });
  drop.addEventListener("dragover", function(ev){ ev.preventDefault(); drop.classList.add("over"); });
  drop.addEventListener("dragleave", function(){ drop.classList.remove("over"); });
  drop.addEventListener("drop", function(ev){ ev.preventDefault(); var f = ev.dataTransfer && ev.dataTransfer.files[0]; if (f) takeFile(f); });
  body.appendChild(drop);
  var g = el("div", "fgrid"), okBtn, needClose = up.parsed && !up.parsed.hasBal;
  var sync = function(){ if (okBtn) okBtn.disabled = !(up.parsed && up.bank && /^\d{4,15}$/.test(up.acct) && (!needClose || isFinite(num(up.close)))); };
  g.appendChild(fld("Bank", up.bank, { options: [["", "Choose a bank"]].concat(BANKS.map(function(b){ return [b, lang() === "th" ? T(b) : b]; })), on: function(v){ up.bank = v; sync(); } }));
  g.appendChild(fld("Account number", up.acct, { mode: "numeric", max: 15, ph: "Digits only", on: function(v, inp){ inp.value = v.replace(/\D/g, ""); up.acct = inp.value; sync(); return up.acct && up.acct.length < 4 ? "At least the last 4 digits" : ""; } }));
  if (needClose) g.appendChild(fld("Balance at the end of this statement", up.close, { wide: 1, prefix: "฿", mode: "decimal", ph: "The file has no balance column", on: function(v, inp){ inp.value = v.replace(/[^\d.\-]/g, ""); up.close = inp.value; sync(); } }));
  body.appendChild(g);
  var er = el("div", "ferrB", up.err); body.appendChild(er);
  var f = el("div", "shB-f"), samp = el("button", "pill soft", "Use the sample"); samp.type = "button";
  samp.addEventListener("click", function(){ var p = readTable(splitCsv(sampleCsv())); up = { file: { name: "sample-kbank-statement.csv", size: 0 }, parsed: p, bank: "K-Bank", acct: p.acct || "0483511234", err: "", sample: true, close: "" }; renderUpload(); });
  okBtn = el("button", "pill acc", "Upload"); okBtn.type = "button";
  okBtn.addEventListener("click", function(){
    var u = me(), r = addStatement(u, up.bank, up.acct, up.parsed, needClose ? num(up.close) : null);
    if (up.sample){ sampleBooks(u); u.sample = true; }
    save(); BK_CACHE.key = "";
    var msg = r.added + " transactions read" + (r.matched ? ", " + r.matched + " payments matched" : "") + ".";
    $("#up-sheet").hidden = true; up = { file: null, bank: "", acct: "", err: "" }; if (tab !== "home") go(""); else refresh(); toast(msg);
  });
  f.appendChild(samp); f.appendChild(okBtn); body.appendChild(f); sync();
  body.appendChild(el("p", "tnote", "Your bank's app or website can export statements as CSV or Excel. The file is read here, in your browser, and is not sent anywhere."));
}
function openUpload(b){
  if (gated(me())){ toast(L("Register the company first. Statements open after that.", "จดทะเบียนบริษัทก่อนนะคะ\nแล้วจึงอัปโหลดสเตทเมนต์ได้")); go("register"); return; }
  up = { file: null, bank: b ? b.bank : "", acct: b ? b.acct : "", err: "" }; renderUpload();
  var s = $("#up-sheet"); s.hidden = false; try { $("#up-x").focus({ preventScroll: true }); $(".shB-card", s).scrollIntoView({ block: "nearest" }); } catch (e) {}
}

/* ── money ── */
function plCard(F){
  var root = $("#m-plc"); if (!root) return; root.textContent = "";
  $("#m-plp").textContent = nice(F.from) + " to " + nice(F.to);
  function block(title, rows, total, cls){
    var h = el("div", "pl-h " + cls); h.appendChild(el("span", "", title)); h.appendChild(el("b", "num", baht(total))); root.appendChild(h);
    var list = rows.slice(0, 6), rest = rows.slice(6).reduce(function(a, r){ return a + r[1]; }, 0);
    if (rest > 0) list = list.concat([["Everything else", rest]]);
    list.forEach(function(r){ var d = el("div", "pl-r"); d.appendChild(el("span", "", cap(r[0]))); d.appendChild(el("em", "num", total ? Math.round(r[1] / total * 100) + "%" : "")); d.appendChild(el("span", "num", baht(r[1]))); if (r[0] !== "Everything else") plTap(d, r[0], F, cls === "in"); root.appendChild(d); });
    if (!list.length) root.appendChild(el("div", "pl-r", "Nothing yet"));
  }
  block("Money in", F.revMix, F.rev, "in"); block("Money out", F.expMix, F.exp, "out");
  var k = F.rev - F.exp, t = el("div", "pl-t" + (k < 0 ? " neg" : "")); t.appendChild(el("span", "", k < 0 ? "Loss" : "Kept (profit)"));
  var v = el("div", "pl-tv"); v.appendChild(el("b", "num", (k < 0 ? "−" : "") + baht(Math.abs(k)))); if (F.rev) v.appendChild(el("small", "num", (k / F.rev * 100).toFixed(1) + "% of money in")); t.appendChild(v); root.appendChild(t);
  plActions(root, F);
}
var per = "mtd";
function tickL(n){ return n === 0 ? "0" : n >= 1e6 ? (n / 1e6) + "M" : (n / 1e3) + "K"; }
function niceStep(max){ var pow = Math.pow(10, Math.floor(Math.log(max) / Math.LN10)), c = [1, 2, 5, 10]; for (var i = 0; i < c.length; i++) if (max / (c[i] * pow) <= 4) return c[i] * pow; return 10 * pow; }
function mix(root, rows, cls){
  root.textContent = ""; var total = rows.reduce(function(a, r){ return a + r[1]; }, 0), top = Math.max.apply(null, rows.map(function(r){ return r[1]; }));
  rows.forEach(function(r){ var d = el("div", "mx"); d.appendChild(el("span", "mx-n", r[0])); d.appendChild(el("span", "mx-v num", baht(r[1]))); d.appendChild(el("span", "mx-p num", Math.round(r[1] / total * 100) + "%")); var bar = el("i", "mx-b" + cls); bar.style.width = (r[1] / top * 100) + "%"; d.appendChild(bar); root.appendChild(d); });
}
function renderMoney(){
  var B = books(me()); if (!B) return;
  var F = B.fin[per], profit = F.rev - F.exp;
  $("#m-lab").textContent = F.lab; $("#m-val").textContent = money(Math.abs(profit)); $("#m-val").previousElementSibling.textContent = profit < 0 ? "−฿" : "฿";
  $("#m-dtxt").textContent = F.d == null ? "From " + nice(F.from) + " to " + nice(F.to) : (F.d >= 0 ? "Up " : "Down ") + pctTxt(F.d) + " " + F.vs; $("#m-dtxt").parentNode.classList.toggle("down", F.d != null && F.d < 0);
  $("#m-mg").textContent = F.rev ? (profit / F.rev * 100).toFixed(1) + "% margin" : "";
  $("#m-in").textContent = baht(F.rev); $("#m-out").textContent = baht(F.exp);
  var top = Math.max(1, Math.max.apply(null, F.flow.map(function(r){ return Math.max(r[1], r[2]); }))), step = niceStep(top), max = Math.ceil(top / step) * step;
  var grid = $("#m-grid"), cols = $("#m-cols"), xs = $("#m-x"), tip = $("#m-tip"), tbl = $("#m-tbl");
  grid.textContent = ""; cols.textContent = ""; xs.textContent = ""; tip.hidden = true;
  for (var v = 0; v <= max; v += step){ var g = el("span"); g.style.bottom = (v / max * 100) + "%"; g.appendChild(el("em", "", tickL(v))); grid.appendChild(g); }
  tbl.innerHTML = "<caption>Money in and out</caption><tr><th>Period</th><th>In</th><th>Out</th><th>Net</th></tr>";
  F.flow.forEach(function(r){
    var b = el("button", "bcol"); b.type = "button"; b.setAttribute("aria-label", L(r[0] + ": in " + baht(r[1]) + ", out " + baht(r[2]) + ", net " + baht(r[1] - r[2]), r[0].replace(/^Wk /, "สัปดาห์ ") + ": เข้า " + baht(r[1]) + " ออก " + baht(r[2]) + " สุทธิ " + baht(r[1] - r[2])));
    var pair = el("span", "bpair"), i1 = el("i", "in"), i2 = el("i", "out"); i1.style.height = (r[1] / max * 100) + "%"; i2.style.height = (r[2] / max * 100) + "%"; pair.appendChild(i1); pair.appendChild(i2); b.appendChild(pair);
    var show = function(){
      tip.innerHTML = ""; tip.appendChild(el("b", "", r[0]));
      [["in", "In", r[1]], ["out", "Out", r[2]], ["", "Net", r[1] - r[2]]].forEach(function(x){ var line = el("span"); if (x[0]) line.appendChild(el("i", "swc " + x[0])); line.appendChild(document.createTextNode(x[1])); line.appendChild(el("em", "", baht(x[2]))); tip.appendChild(line); });
      tip.hidden = false; var W = cols.clientWidth, w = tip.offsetWidth, cx = b.offsetLeft + b.offsetWidth / 2, gap = pair.offsetWidth / 2 + 10;
      tip.style.left = (cx + gap + w <= W ? cx + gap : Math.max(0, cx - gap - w)) + "px";
    }, hide = function(){ tip.hidden = true; };
    b.addEventListener("pointerenter", show); b.addEventListener("focus", show); b.addEventListener("click", show); b.addEventListener("pointerleave", hide); b.addEventListener("blur", hide);
    cols.appendChild(b); xs.appendChild(el("span", "", r[0]));
    var tr = el("tr"); [r[0], baht(r[1]), baht(r[2]), baht(r[1] - r[2])].forEach(function(c){ tr.appendChild(el("td", "", c)); }); tbl.appendChild(tr);
  });
  plCard(F);
  var mv = $("#m-vat");
  if (mv){
    mv.previousElementSibling.lastChild.textContent = me().setup.vat === "No" ? "Not VAT registered" : "Monthly VAT, net payable (estimate)";
    mv.textContent = baht(F.tax[0]); $("#m-wht").textContent = baht(F.tax[1]); $("#m-corp").textContent = baht(F.tax[2]); $("#m-tax").textContent = baht(F.tax[0] + F.tax[1] + F.tax[2]);
  }
  chCard(me());
}

/* ── setup that follows signup (registered company) ── */
function stSec(title, tag, done){
  var sec = el("div", "st-sec"), h = el("div", "st-h"); h.appendChild(el("b", "", title));
  if (done) h.insertAdjacentHTML("beforeend", '<span class="st-ok">' + CHECK + "Done</span>"); else if (tag) h.appendChild(el("span", "st-tag", tag));
  sec.appendChild(h); return sec;
}
function connRows(u, again){ return connList(u, again, true); }
function vatRows(u, again){
  var r = el("div", "ob-rows");
  r.appendChild(qrow("VAT registered", "You charge 7% VAT and file PP.30", ["Yes", "No"], u.setup.vat, function(v){ u.setup.vat = v; save(); again(); }));
  r.appendChild(qrow("Social security (SSO)", "Your employees are enrolled", ["Yes", "No"], u.setup.sso, function(v){ u.setup.sso = v; save(); again(); }));
  return r;
}
function verifyBlock(u, again){
  var w = el("div", "st-sec");
  if (u.setup.verify){ var g = el("div", "ob-got"); g.innerHTML = CHECK; g.appendChild(el("span", "", "Received: " + u.setup.verify.name + " (" + size(u.setup.verify.size) + ")")); w.appendChild(g); }
  else w.appendChild(el("p", "st-p", "One photo or PDF of your company certificate, up to 10 MB."));
  var v = el("button", "pill soft act"); v.type = "button"; v.innerHTML = '<svg class="i"><use href="#i-lock"/></svg>' + (u.setup.verify ? "Replace the file" : "Verify now");
  v.addEventListener("click", function(){ openKyc("Company certificate", "One PDF or image, up to 10 MB. Make sure the company name and tax ID are readable.", function(meta){ u.setup.verify = meta; save(); again(); toast(L("Company certificate received", "ได้รับหนังสือรับรองบริษัทแล้วค่ะ")); }); });
  w.appendChild(v); return w;
}
function renderSetup(){
  var u = me(), b = $("#st-body"), again = function(){ renderSetup(); paintSetup(); setCount(); }; b.textContent = "";
  $("#st-sub").textContent = "Three quick things. They also live in Settings, so there is no rush.";
  var s1 = stSec("VAT and social security", "Before your first filing", !!(u.setup.vat && u.setup.sso)); s1.appendChild(vatRows(u, again)); b.appendChild(s1);
  var s2 = stSec("Connect your accounts", "Optional", Object.keys(u.setup.conn).length > 0); s2.appendChild(connRows(u, again)); b.appendChild(s2);
  var s3 = stSec("Verify your company", "Optional", !!u.setup.verify), vb = verifyBlock(u, again); while (vb.firstChild) s3.appendChild(vb.firstChild); b.appendChild(s3);
}
function openSetup(){ renderSetup(); var s = $("#b-setup"); s.hidden = false; try { $("#st-x").focus({ preventScroll: true }); $(".shB-card", s).scrollIntoView({ block: "nearest" }); } catch (e) {} }

/* ── documents: handed to a verification partner. Here the file is checked and only its name and size are kept ── */
var kycT = 0, kycCb = null, kycDoc = ["", ""], kycFile = null;
function kycStage(st, err){
  var b = $("#kyc-body"); b.textContent = ""; clearTimeout(kycT);
  if (st === "pick"){
    b.appendChild(el("h3", "", kycDoc[0])); b.appendChild(el("p", "", kycDoc[1]));
    if (err) b.appendChild(el("div", "ferrB", err));
    [["#kyc-cam", "i-cam", "Take a photo", "Use your camera"], ["#kyc-file", "i-doc", "Upload a file", "PDF, JPG or PNG"]].forEach(function(o){
      var x = el("button", "kyc-opt"); x.type = "button"; x.innerHTML = '<svg class="i"><use href="#' + o[1] + '"/></svg>'; var t = el("span", "", o[2]); t.appendChild(el("small", "", o[3])); x.appendChild(t);
      x.addEventListener("click", function(){ $(o[0]).click(); }); b.appendChild(x);
    });
  } else if (st === "check"){
    var w = el("div", "kyc-ok"); w.innerHTML = '<span class="dotsT" aria-hidden="true"><i></i><i></i><i></i></span>'; w.appendChild(el("h3", "", "Checking the document")); w.appendChild(el("p", "", "This takes a few seconds.")); b.appendChild(w);
    kycT = setTimeout(function(){ kycStage("ok"); }, calm ? 0 : 1200);
  } else {
    var o2 = el("div", "kyc-ok"); o2.innerHTML = '<span class="ck">' + CHECK + "</span>"; o2.appendChild(el("h3", "", "Looks good")); o2.appendChild(el("p", "", kycFile.name + " · " + size(kycFile.size)));
    var d = el("button", "pill acc", "Done"); d.type = "button"; d.addEventListener("click", function(){ var cb = kycCb, f = kycFile; closeKyc(); if (cb) cb(f); }); o2.appendChild(d); b.appendChild(o2);
  }
}
function kycTake(inp){
  var f = inp.files && inp.files[0]; inp.value = ""; if (!f) return;
  if (!(f.type === "application/pdf" || /^image\//.test(f.type))) return kycStage("pick", "Only a PDF or an image works here.");
  if (f.size > MAX) return kycStage("pick", "That file is " + size(f.size) + ". The limit is 10 MB.");
  kycFile = { name: f.name, size: f.size }; kycStage("check");
}
function openKyc(title, sub, cb){ kycDoc = [title, sub]; kycCb = cb; var k = $("#kyc"); k.hidden = false; kycStage("pick"); try { $("#kyc-x").focus({ preventScroll: true }); $(".kyc-card").scrollIntoView({ block: "nearest" }); } catch (e) {} }
function closeKyc(){ clearTimeout(kycT); $("#kyc").hidden = true; kycCb = null; }

/* ── settings ── */
function card(title){ var c = el("section", "setc"); c.appendChild(el("h2", "", title)); return c; }
var eraseArmed = false;

/* ── register a new company (path B) ── */
var SECS = [["basics", "Name and purpose"], ["capital", "Capital and shares"], ["people", "People"], ["office", "Office and running the company"], ["docs", "Documents"]];
var MONTHS = ["31 January", "28 February", "31 March", "30 April", "31 May", "30 June", "31 July", "31 August", "30 September", "31 October", "30 November", "31 December"];
var regOpen = "", regEdit = "";
function lines(t){ return String(t || "").split(/\n/).map(function(s){ return s.trim(); }).filter(Boolean); }
function pname(p){ return ((p.first || "") + " " + (p.last || "")).trim() || "New person"; }
function shareCount(r){ var c = num(r.capital), p = num(r.par); return (c > 0 && p >= 5 && c % p === 0) ? c / p : 0; }
function holder(p){ return !!(p.roles.p || p.roles.s); }
function anyForeign(u){ return u.four.foreign === "Yes" || u.reg.people.some(function(p){ return p.nat === "fo"; }); }
function personMissing(p){
  var m = [];
  if (!p.first.trim() || !p.last.trim()) m.push("first and last name");
  if (!(p.roles.p || p.roles.d || p.roles.s)) m.push("a role");
  if (!p.nat) m.push("nationality");
  if (!p.dob) m.push("birth date"); else if (p.dob >= today()) m.push("a birth date in the past");
  if (p.addr.trim().length < 5) m.push("complete address");
  if (p.roles.p && !p.occ.trim()) m.push("occupation");
  if (p.nat === "th" && !thaiIdOk(p.nid)) m.push(/^\d{13}$/.test(p.nid) ? "a national ID that checks out (one digit looks wrong)" : "13-digit national ID");
  if (p.nat === "fo" && (!p.passport.trim() || !p.country.trim())) m.push("passport number and country");
  if (holder(p) && !(num(p.shares) >= 1)) m.push("at least 1 share");
  return m;
}
function docList(u){
  var r = u.reg, out = [], foreign = anyForeign(u);
  r.people.forEach(function(p){
    if (p.nat === "fo") out.push({ k: "pp:" + p.id, label: "Passport copy", sub: pname(p) });
    else out.push({ k: "id:" + p.id, label: "ID card copy", sub: pname(p) });
    if (foreign && p.nat !== "fo" && holder(p)) out.push({ k: "bs:" + p.id, label: "Bank statement", sub: pname(p) + " · needed because someone in the company is not Thai" });
  });
  if (num(r.capital) > 5000000) out.push({ k: "capital", label: "Proof of paid-up capital", sub: "Needed because capital is above ฿5,000,000" });
  out.push({ k: "title", label: "Title document for the premises", sub: "Always needed" });
  out.push({ k: "consent", label: "Signed consent letter to use the premises", sub: "Always needed" });
  return out;
}
function regCheck(u){
  var r = u.reg, o = { basics: [], capital: [], people: [], office: [], docs: [] };
  if (!r.names[0].trim()) o.basics.push("A first-choice company name"); else if (/[A-Za-z]/.test(r.names[0]) && !/[\u0E00-\u0E7F]/.test(r.names[0])) o.basics.push("The first-choice name in Thai letters");
  var ob = lines(r.objectives); if (!ob.length) o.basics.push("At least one objective"); else if (ob.length > 30) o.basics.push("No more than 30 objectives (you have " + ob.length + ")");
  var cap = num(r.capital), par = num(r.par), paid = num(r.paid);
  if (!(cap > 0)) o.capital.push("Registered capital");
  if (!(par >= 5)) o.capital.push("Par value of at least ฿5 per share"); else if (cap > 0 && cap % par !== 0) o.capital.push("A par value that divides the capital evenly");
  if (!(paid > 0)) o.capital.push("Paid-up amount per share"); else if (par >= 5 && paid < par * 0.25) o.capital.push("Paid-up amount of at least 25% of par (฿" + (par * 0.25).toLocaleString("en-US", { maximumFractionDigits: 2 }) + " or more)"); else if (par >= 5 && paid > par) o.capital.push("Paid-up amount no higher than the par value");
  var P = r.people, pro = P.filter(function(p){ return p.roles.p; }).length, dir = P.filter(function(p){ return p.roles.d; }).length;
  if (pro < 2) o.people.push("At least 2 founders (you have " + pro + ")");
  if (dir < 1) o.people.push("At least 1 director");
  P.forEach(function(p){ var m = personMissing(p); if (m.length) o.people.push(pname(p) + ": " + m.join(", ")); });
  var sc = shareCount(r), held = P.reduce(function(a, p){ return a + (holder(p) && num(p.shares) > 0 ? num(p.shares) : 0); }, 0);
  if (sc && held !== sc) o.people.push("Shares must add up to " + money(sc) + " (now " + money(held) + ")");
  var of = r.office;
  if (!of.no.trim() || !of.sub.trim() || !of.dist.trim() || !of.prov.trim()) o.office.push("Full office address");
  if (!/^\d{5}$/.test(of.zip)) o.office.push("5-digit postcode");
  if (!r.owner.trim()) o.office.push("Who owns the premises");
  var ap = P.filter(function(p){ return p.id === r.applicant; })[0];
  if (!ap) o.office.push("The applicant"); else if (!(ap.roles.p && ap.roles.d)) o.office.push("An applicant who is both a founder and a director");
  if (!r.signing) o.office.push("Who can sign for the company"); else if (r.signing === "Named directors" && !r.signers.filter(function(id){ return P.some(function(p){ return p.id === id && p.roles.d; }); }).length) o.office.push("At least one named director who can sign");
  else if (r.signing === "Two directors jointly" && dir < 2) o.office.push("Two directors, to sign jointly");
  if (!r.seal) o.office.push("Whether there is a company seal");
  if (!r.meeting) o.office.push("First meeting date"); else if (r.meeting > today()) o.office.push("A first meeting date that is not in the future");
  if (!P.some(function(p){ return p.id === r.chair; })) o.office.push("Who chaired the meeting");
  docList(u).forEach(function(d){ if (!r.files[d.k]) o.docs.push(d.label + (d.sub && d.k.indexOf(":") > 0 ? " for " + d.sub.split(" · ")[0] : "")); });
  return o;
}
function regLeft(u){ var c = regCheck(u); return SECS.filter(function(s){ return c[s[0]].length; }).length; }
function regStatus(){
  var u = me(), c = regCheck(u), left = 0;
  SECS.forEach(function(s){
    var m = c[s[0]], head = $("#rh-" + s[0]), need = $("#rn-" + s[0]); if (!head) return; if (m.length) left += 1;
    head.classList.toggle("ok", !m.length); $(".chip", head).textContent = m.length ? m.length + " to go" : "Done";
    need.textContent = ""; if (m.length){ need.appendChild(el("b", "", "Still needed")); m.forEach(function(t){ need.appendChild(el("span", "", "· " + t)); }); }
  });
  var sub = $("#reg-submit"); if (sub){ sub.disabled = left > 0; $("#reg-note").textContent = left ? left + " of 5 parts still need you. Everything saves as you go." : "Everything is in. Submit when you are ready."; }
  var sc = $("#reg-shares"); if (sc){ var n = shareCount(u.reg); sc.textContent = n ? "That makes " + money(n) + " shares." : "The par value must divide the capital evenly."; }
  $("#b-co-n").textContent = coName(u); $("#b-co-i").textContent = initials(coName(u));
}
function renderRegister(){
  var u = me(), r = u.reg, root = $("#b-register"), c = regCheck(u); root.textContent = ""; root.classList.remove("in");
  var keep = function(){ save(); regStatus(); }, redo = function(){ save(); renderRegister(); };
  var h = el("div", "pgh"); h.appendChild(el("h1", "", "Register your company"));
  if (r.submitted){
    h.appendChild(el("p", "", "Your application is in. In the real app I file it with the Department of Business Development (DBD) and keep you posted here. This test build sends nothing."));
    root.appendChild(h);
    var done = card("What you sent"), ul = el("ul", "st-list");
    ["บริษัท " + r.names[0].trim() + " จำกัด", money(shareCount(r)) + " shares of " + baht(num(r.par)) + ", capital " + baht(num(r.capital)), r.people.length + " people, " + docList(u).length + " documents"].forEach(function(t){ ul.appendChild(el("li", "", t)); });
    done.appendChild(ul);
    var ed = el("button", "pill soft act", "Edit the application"); ed.type = "button"; ed.style.justifySelf = "start"; ed.addEventListener("click", function(){ r.submitted = false; redo(); paintSetup(); }); done.appendChild(ed);
    root.appendChild(done); return;
  }
  h.appendChild(el("p", "", "Five short parts, in any order. Most people finish in about 15 minutes. Everything saves as you go.")); root.appendChild(h);
  var doneN = SECS.filter(function(s){ return !c[s[0]].length; }).length, ov = el("div", "regov");
  var bar = el("div", "regbar"); SECS.forEach(function(s){ bar.appendChild(el("i", c[s[0]].length ? "" : "on")); }); ov.appendChild(bar);
  ov.appendChild(el("b", "", doneN + " of 5 parts done"));
  var nx = el("details", "regnext"); nx.appendChild(el("summary", "", "What happens after you submit"));
  var ol = el("ol"); ["I check everything and reserve the name with the Department of Business Development (DBD). A name holds for 30 days.", "Everyone named confirms, online with a Thai ID or on paper.", "DBD registers the company, usually in 1 to 3 working days. The company tax ID is the registration number.", "You open the company bank account with the certificate, and upload its first statement here."].forEach(function(t){ ol.appendChild(el("li", "", t)); });
  nx.appendChild(ol); ov.appendChild(nx); root.appendChild(ov);
  if (!regOpen){ var firstOpen = SECS.filter(function(s){ return c[s[0]].length; })[0]; regOpen = firstOpen ? firstOpen[0] : "basics"; }

  SECS.forEach(function(s, i){
    var k = s[0], box = el("section", "regc" + (regOpen === k ? " open" : ""));
    var head = el("button", "regh"); head.type = "button"; head.id = "rh-" + k; head.setAttribute("aria-expanded", String(regOpen === k));
    head.innerHTML = '<span class="n">' + (i + 1) + "</span><b>" + esc(s[1]) + '</b><span class="chip"></span><svg class="i cv"><use href="#i-chev"/></svg>';
    head.addEventListener("click", function(){ regOpen = regOpen === k ? "none" : k; renderRegister(); });
    box.appendChild(head);
    var b = el("div", "regb"), need = el("div", "need"); need.id = "rn-" + k;
    if (regOpen === k){
      if (k === "basics"){
        var nw = el("div", "names");
        b.appendChild(el("p", "st-p", "Give up to three names in Thai, best first. If DBD says the first is taken, I try the next one."));
        ["First choice", "Second choice (optional)", "Third choice (optional)"].forEach(function(lab, j){ nw.appendChild(fld(lab, r.names[j], { prefix: "บริษัท", suffix: "จำกัด", ph: j ? "Another name, in case" : "ชื่อบริษัท", on: function(v){ r.names[j] = v; keep(); return nameWarn(v); } })); });
        b.appendChild(nw);
        b.appendChild(fld("English name (optional)", r.en || "", { suffix: "Co., Ltd.", ph: "Bangkok Bites", on: function(v){ r.en = v; keep(); return /co\.?,?\s*ltd|company limited/i.test(v) ? "Leave out Co., Ltd. I add it." : ""; } }));
        b.appendChild(el("b", "regsub", "What the company will do"));
        b.appendChild(el("p", "st-p", "Tap your kind of business to start from the usual wording, then edit. One line per activity, up to 30. Wider is fine; you can do less than you list, never more."));
        b.appendChild(chipRow(TYPES.map(function(t){ return [t[0], t[0]]; }), function(k){ var have = lines(r.objectives); (OBJ[k] || []).forEach(function(o){ if (have.indexOf(o) < 0) have.push(o); }); r.objectives = have.join("\n"); redo(); }));
        var obf = fld("One per line", r.objectives, { area: 1, ph: "Operate restaurants and sell food and drinks\nProvide catering and event food services", on: function(v){ r.objectives = v; keep(); var n = lines(v).length; return n > 30 ? n + " lines. The limit is 30." : ""; } }); obf.classList.add("wide"); b.appendChild(obf);
        b.appendChild(el("b", "regsub", "When the financial year ends"));
        b.appendChild(el("p", "st-p", "Most companies use 31 December. Your first year can be shorter than 12 months."));
        b.appendChild(fld("Year ends on", r.fy, { options: MONTHS.map(function(m, j){ return [String(j + 1), m]; }), on: function(v){ r.fy = v; keep(); } }));
      } else if (k === "capital"){
        var g = el("div", "fgrid"), digits = function(set){ return function(v, inp){ inp.value = v.replace(/[^\d.]/g, ""); set(inp.value); keep(); }; };
        g.appendChild(fld("Registered capital", r.capital, { prefix: "฿", mode: "numeric", ph: "1000000", on: digits(function(v){ r.capital = v; }) }));
        g.appendChild(fld("Par value per share (at least ฿5)", r.par, { prefix: "฿", mode: "numeric", ph: "100", on: digits(function(v){ r.par = v; }) }));
        g.appendChild(fld("Paid-up per share (at least 25% of par)", r.paid, { prefix: "฿", mode: "numeric", ph: "25", on: digits(function(v){ r.paid = v; }) }));
        b.appendChild(el("p", "st-p", "Capital is what the owners promise to put in. It is not a fee. ฿1,000,000 is the most common, and only a quarter of it has to be paid in at the start."));
        b.appendChild(chipRow([["฿1,000,000 (most common)", "1000000", r.capital === "1000000"], ["฿2,000,000", "2000000", r.capital === "2000000"], ["฿5,000,000", "5000000", r.capital === "5000000"]], function(v){ r.capital = v; if (!r.par) r.par = "100"; if (!r.paid) r.paid = "25"; redo(); }));
        b.appendChild(g);
        b.appendChild(el("b", "regsub", "How much is paid in now"));
        b.appendChild(chipRow([["All of it", "all", r.par && r.paid === r.par], ["A quarter (the minimum)", "q", r.par && num(r.paid) === num(r.par) * 0.25]], function(v){ var pr = num(r.par) || 100; r.par = String(pr); r.paid = String(v === "all" ? pr : pr * 0.25); redo(); }));
        var sh = el("p", "fhint"); sh.id = "reg-shares"; b.appendChild(sh);
        var cap = num(r.capital), sc0 = shareCount(r);
        if (cap > 0){
          var sm2 = el("ul", "st-list");
          if (sc0 && num(r.paid) > 0) sm2.appendChild(el("li", "", "The founders pay in " + baht(sc0 * num(r.paid)) + " now, into the company bank account once it is open."));
          sm2.appendChild(el("li", "", "Government fees for this capital: about " + baht(regFees(cap)) + " (memorandum and registration). ThuraGirl's fee is separate."));
          if (cap > 5000000) sm2.appendChild(el("li", "", "Above ฿5,000,000 DBD asks for proof the money is paid in. It is on the documents list."));
          if (anyForeign(u)) sm2.appendChild(el("li", "", "With a foreign founder, Thais must hold more than half the shares unless you have a foreign business licence. I check this in People."));
          b.appendChild(sm2);
        }
      } else if (k === "people"){
        b.appendChild(el("p", "st-p", "Add everyone involved. One person can hold several roles."));
        var rl = el("ul", "st-list"); [["Founder", "signs the memorandum and must hold at least 1 share. You need 2 or more."], ["Director", "runs the company and signs for it. You need 1 or more."], ["Shareholder", "owns shares but has no say in day-to-day running."]].forEach(function(x){ var li = el("li"); li.appendChild(el("b", "", x[0] + ": ")); li.appendChild(document.createTextNode(x[1])); rl.appendChild(li); }); b.appendChild(rl);
        var P0 = r.people, nPro = P0.filter(function(p){ return p.roles.p; }).length, nDir = P0.filter(function(p){ return p.roles.d; }).length, sc1 = shareCount(r), held1 = P0.reduce(function(a, p){ return a + (holder(p) ? num(p.shares) || 0 : 0); }, 0);
        var pst = el("div", "regstat");
        [["Founders", nPro + " of 2", nPro >= 2], ["Directors", nDir + " of 1", nDir >= 1], ["Shares given out", sc1 ? money(held1) + " of " + money(sc1) : "Set capital first", sc1 && held1 === sc1]].forEach(function(x){ var d0 = el("div", x[2] ? "ok" : ""); d0.appendChild(el("span", "", x[0])); d0.appendChild(el("b", "num", x[1])); pst.appendChild(d0); });
        b.appendChild(pst);
        var thaiHeld = P0.filter(function(p){ return holder(p) && p.nat === "th"; }).reduce(function(a, p){ return a + (num(p.shares) || 0); }, 0);
        if (anyForeign(u) && sc1 && held1 && thaiHeld * 2 <= held1) b.appendChild(el("p", "ferrB", "Thai shareholders hold " + Math.round(thaiHeld / held1 * 100) + "% of the shares. Without a foreign business licence they need more than 50%. Tell me if you have a licence or BOI promotion."));
        r.people.forEach(function(p){
          var pc = el("div", "person"), ph = el("div", "ph"), roles = [p.roles.p && "Founder", p.roles.d && "Director", p.roles.s && "Shareholder"].filter(Boolean).join(", ");
          ph.appendChild(el("b", "", pname(p))); ph.appendChild(el("span", "", roles || "No role yet"));
          var tg = el("button", "pill soft", regEdit === p.id ? "Close" : "Edit"); tg.type = "button"; tg.addEventListener("click", function(){ regEdit = regEdit === p.id ? "" : p.id; renderRegister(); }); ph.appendChild(tg); pc.appendChild(ph);
          if (regEdit === p.id){
            var pg = el("div", "fgrid");
            pg.appendChild(fld("First name", p.first, { on: function(v){ p.first = v; keep(); $("b", ph).textContent = pname(p); } }));
            pg.appendChild(fld("Last name", p.last, { on: function(v){ p.last = v; keep(); $("b", ph).textContent = pname(p); } }));
            pc.appendChild(pg);
            var rc = el("div", "chips"); rc.setAttribute("role", "group"); rc.setAttribute("aria-label", "Roles");
            [["p", "Founder"], ["d", "Director"], ["s", "Shareholder"]].forEach(function(x){ var rb = el("button", "", x[1]); rb.type = "button"; rb.setAttribute("aria-pressed", String(!!p.roles[x[0]])); rb.addEventListener("click", function(){ p.roles[x[0]] = !p.roles[x[0]]; redo(); }); rc.appendChild(rb); });
            pc.appendChild(rc);
            var nr = el("div", "frow"); nr.appendChild(el("b", "", "Nationality")); nr.appendChild(seg(["Thai", "Foreign"], p.nat === "th" ? "Thai" : p.nat === "fo" ? "Foreign" : "", function(v){ p.nat = v === "Thai" ? "th" : "fo"; redo(); })); pc.appendChild(nr);
            var pg2 = el("div", "fgrid");
            if (p.nat === "th") pg2.appendChild(fld("National ID (13 digits)", p.nid, { mode: "numeric", max: 13, ph: "On the front of the ID card", on: function(v, inp){ inp.value = v.replace(/\D/g, ""); p.nid = inp.value; keep(); return inp.value.length === 13 && !thaiIdOk(inp.value) ? "One digit looks wrong. Check it against the card." : ""; } }));
            if (p.nat === "fo"){ pg2.appendChild(fld("Passport number", p.passport, { on: function(v){ p.passport = v; keep(); } })); pg2.appendChild(fld("Country", p.country, { on: function(v){ p.country = v; keep(); } })); }
            pg2.appendChild(fld("Birth date", p.dob, { type: "date", maxDate: today(), startYearsBack: 35, on: function(v){ p.dob = v; keep(); } }));
            if (p.roles.p) pg2.appendChild(fld("Occupation", p.occ, { on: function(v){ p.occ = v; keep(); } }));
            if (holder(p)) pg2.appendChild(fld("Shares held", p.shares, { mode: "numeric", on: function(v, inp){ inp.value = v.replace(/\D/g, ""); p.shares = inp.value; keep(); } }));
            pg2.appendChild(fld("Home address, as on the ID card or passport", p.addr, { wide: 1, ph: "House number, street, subdistrict, district, province, postcode", on: function(v){ p.addr = v; keep(); } }));
            pc.appendChild(pg2);
            var rm = el("button", "alt danger", "Remove this person"); rm.type = "button"; rm.addEventListener("click", function(){ r.people = r.people.filter(function(x){ return x !== p; }); regEdit = ""; redo(); }); pc.appendChild(rm);
          }
          b.appendChild(pc);
        });
        var pch = el("div", "chips");
        if (!r.people.some(function(p){ return p.me; })) pch.appendChild(btn("pill soft act", "Add me", function(){ var nm2 = (u.name || "").trim().split(/\s+/), id = "p" + Date.now().toString(36); r.people.push({ id: id, me: 1, first: nm2[0] || "", last: nm2.slice(1).join(" "), roles: { p: true, d: true, s: false }, nat: "th", country: "", dob: "", addr: "", occ: "", nid: "", passport: "", shares: "" }); regEdit = id; redo(); }, "i-plus"));
        var hs = r.people.filter(holder);
        if (sc1 && hs.length >= 2) pch.appendChild(btn("pill soft act", "Split shares equally", function(){ var each = Math.floor(sc1 / hs.length), rest = sc1 - each * hs.length; hs.forEach(function(p, i){ p.shares = String(each + (i === 0 ? rest : 0)); }); redo(); toast(L("Shares split " + hs.length + " ways", "แบ่งหุ้นเท่ากัน " + hs.length + " คนแล้วค่ะ")); }));
        b.appendChild(pch);
        var addP = el("button", "pill soft act", "Add a person"); addP.type = "button"; addP.style.justifySelf = "start";
        addP.addEventListener("click", function(){ var id = "p" + Date.now().toString(36); r.people.push({ id: id, first: "", last: "", roles: { p: false, d: false, s: false }, nat: "", country: "", dob: "", addr: "", occ: "", nid: "", passport: "", shares: "" }); regEdit = id; redo(); });
        b.appendChild(addP);
      } else if (k === "office"){
        var of = r.office, og = el("div", "fgrid"), who = [["", "Choose a person"]].concat(r.people.map(function(p){ return [p.id, pname(p)]; }));
        var both = r.people.filter(function(p){ return p.roles.p && p.roles.d; })[0];
        if (!r.applicant && both){ r.applicant = both.id; save(); }
        if (!r.chair && both){ r.chair = both.id; save(); }
        b.appendChild(el("p", "st-p", "The registered office is where DBD and the Revenue Department send letters. A rented shop, an office or your home all work, with the owner's consent."));
        og.appendChild(fld("House number and street", of.no, { wide: 1, on: function(v){ of.no = v; keep(); } }));
        og.appendChild(fld("Subdistrict", of.sub, { on: function(v){ of.sub = v; keep(); } }));
        og.appendChild(fld("District", of.dist, { on: function(v){ of.dist = v; keep(); } }));
        og.appendChild(fld("Province", of.prov, { on: function(v){ of.prov = v; keep(); } }));
        og.appendChild(fld("Postcode", of.zip, { mode: "numeric", max: 5, on: function(v, inp){ inp.value = v.replace(/\D/g, ""); of.zip = inp.value; keep(); if (inp.value.length === 5 && !of.prov && ZIPPROV[inp.value.slice(0, 2)]){ of.prov = ZIPPROV[inp.value.slice(0, 2)]; var pv = $$("#b-register .fld input").filter(function(x){ return /^(Province|จังหวัด)$/.test(x.parentNode.parentNode.firstChild.textContent); })[0]; if (pv) pv.value = of.prov; } } }));
        og.appendChild(fld("Who owns the place", r.owner, { wide: 1, ph: "Landlord's name, or yours if you own it", on: function(v){ r.owner = v; keep(); } }));
        og.appendChild(fld("Applicant (must be a founder and a director)", r.applicant, { options: who, on: function(v){ r.applicant = v; keep(); } }));
        og.appendChild(fld("Chair of the first meeting", r.chair, { options: who, on: function(v){ r.chair = v; keep(); } }));
        og.appendChild(fld("First meeting date", r.meeting, { type: "date", maxDate: today(), quick: [["Today", 0]], on: function(v){ r.meeting = v; keep(); } }));
        b.appendChild(og);
        b.appendChild(el("p", "st-p", "The first meeting is when the founders agree the rules and appoint the directors. It can be the same day you submit. The applicant files the papers and is usually you."));
        var sr = el("div", "frow"); sr.appendChild(el("b", "", "Who can sign for the company")); sr.appendChild(seg(["Any one director", "Two directors jointly", "Named directors"], r.signing, function(v){ r.signing = v; redo(); })); b.appendChild(sr);
        b.appendChild(el("p", "fhint", r.signing === "Two directors jointly" ? "Safer: no one can sign a contract or move money alone." : r.signing === "Named directors" ? "Only the directors you pick can sign." : "Simplest: any director can sign alone. Most small companies choose this."));
        if (r.signing === "Named directors"){
          var dc = el("div", "chips"), dirs = r.people.filter(function(p){ return p.roles.d; });
          if (!dirs.length) b.appendChild(el("p", "st-p", "Add a director in People first."));
          dirs.forEach(function(p){ var x = el("button", "", pname(p)); x.type = "button"; x.setAttribute("aria-pressed", String(r.signers.indexOf(p.id) >= 0)); x.addEventListener("click", function(){ var i = r.signers.indexOf(p.id); if (i >= 0) r.signers.splice(i, 1); else r.signers.push(p.id); redo(); }); dc.appendChild(x); });
          b.appendChild(dc);
        }
        var sl = el("div", "frow"); sl.appendChild(el("b", "", "Company seal")); sl.appendChild(seg(["Yes", "No"], r.seal, function(v){ r.seal = v; keep(); })); b.appendChild(sl);
        b.appendChild(el("p", "fhint", "Optional. Without a seal, the directors' signatures are enough."));
        b.appendChild(el("p", "st-p", "Auditor: ThuraGirl appoints a licensed auditor for you. Nothing to fill in here."));
      } else {
        var DL = docList(u), got = DL.filter(function(d){ return r.files[d.k]; }).length;
        b.appendChild(el("p", "st-p", got + " of " + DL.length + " added. A clear phone photo is fine; PDF or image, up to 10 MB each. The list follows the people and capital you entered."));
        var dl = el("div", "");
        docList(u).forEach(function(d){
          var row = el("div", "docrow"), tx = el("div", "tx"), f = r.files[d.k]; tx.appendChild(el("b", "", d.label));
          tx.appendChild(el("span", f ? "got" : "", f ? "✓ " + f.name + " (" + size(f.size) + ")" : d.sub)); row.appendChild(tx);
          var x = el("button", "pill soft act", f ? "Replace" : "Add"); x.type = "button";
          x.addEventListener("click", function(){ openKyc(d.label, (d.k.indexOf(":") > 0 ? d.sub.split(" · ")[0] + ". " : "") + "One PDF or image, up to 10 MB.", function(meta){ r.files[d.k] = meta; redo(); toast(L(d.label + " received", "ได้รับ " + T_(d.label) + " แล้วค่ะ")); }); });
          row.appendChild(x); dl.appendChild(row);
        });
        b.appendChild(dl);
      }
    }
    b.appendChild(need); box.appendChild(b); root.appendChild(box);
  });
  var sm = el("div", "subm"), note = el("p", "st-p"); note.id = "reg-note";
  var sb = el("button", "pill acc", "Submit for registration"); sb.type = "button"; sb.id = "reg-submit";
  sb.addEventListener("click", function(){ if (regLeft(u)) return; r.submitted = true; save(); renderRegister(); paintSetup(); setCount(); window.scrollTo(0, 0); toast(L("Application submitted", "ส่งคำขอจดทะเบียนแล้วค่ะ")); });
  sm.appendChild(note); sm.appendChild(sb); root.appendChild(sm);
  regStatus();
}

/* ── wiring ── */
(function(){
  var sp = $("#b-spark");
  function at(ev){ var r = sp.getBoundingClientRect(), t = Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)); showDay(Math.round(t * (N - 1))); }
  sp.addEventListener("pointerdown", at); sp.addEventListener("pointermove", at); sp.addEventListener("pointerleave", restDay); sp.addEventListener("pointercancel", restDay);
})();
$("#b-bkbar").addEventListener("click", function(){ var open = this.getAttribute("aria-expanded") !== "true"; this.setAttribute("aria-expanded", String(open)); $("#b-bkpanel").hidden = !open; });
$("#b-back").addEventListener("click", function(){ go(""); });
$("#b-logo").addEventListener("click", function(){ go(""); });
$("#b-money-btn").addEventListener("click", function(){ go(tab === "money" ? "" : "money"); });
$("#b-brief-btn").addEventListener("click", function(){ go(tab === "brief" ? "" : "brief"); });
$("#b-team-btn").addEventListener("click", function(){ go(tab === "team" ? "" : "team"); });
$("#b-co").addEventListener("click", function(){ go(tab === "settings" ? "" : "settings"); });
$$('#app [data-go="money"]').forEach(function(b){ b.addEventListener("click", function(){ go("money"); }); });
$$("#app .js-upload").forEach(function(b){ b.addEventListener("click", function(){ openUpload(); }); });
$$("#app .js-invoice").forEach(function(b){ b.addEventListener("click", function(){ startInvoiceFlow(); }); });
$$("#app .js-pay").forEach(function(b){ b.addEventListener("click", function(){ payPick(); }); });
$$("#app .js-sample").forEach(function(b){ b.addEventListener("click", function(){ useSample(); }); });
$("#b-setup-btn").addEventListener("click", openSetupTask);
$("#b-wel-go").addEventListener("click", openSetupTask);
$("#b-wel-x").addEventListener("click", function(){ me().welcome = false; save(); paintSetup(); });
$("#st-x").addEventListener("click", function(){ $("#b-setup").hidden = true; });
$("#st-done").addEventListener("click", function(){ $("#b-setup").hidden = true; });
$("#up-x").addEventListener("click", function(){ $("#up-sheet").hidden = true; });
$("#up-file").addEventListener("change", function(){ var f = this.files && this.files[0]; this.value = ""; if (f) takeFile(f); });
$("#kyc-x").addEventListener("click", closeKyc);
$("#kyc-cam").addEventListener("change", function(){ kycTake(this); });
$("#kyc-file").addEventListener("change", function(){ kycTake(this); });
gsInit();
["#b-sheet", "#b-setup", "#up-sheet", "#kyc"].forEach(function(s){ var n = $(s); n.addEventListener("click", function(ev){ if (ev.target === n){ if (s === "#kyc") closeKyc(); else n.hidden = true; } }); });
document.addEventListener("keydown", function(ev){
  if (ev.key !== "Escape") return;
  if (!$("#kyc").hidden) return closeKyc();
  if ($("#gs") && !$("#gs").hidden) return closeGS();
  var open1 = ["#up-sheet", "#b-setup", "#b-sheet"].some(function(s){ return !$(s).hidden; }); ["#up-sheet", "#b-setup", "#b-sheet"].forEach(function(s){ $(s).hidden = true; });
  if (!open1 && !$("#b-pop").hidden) $("#b-popx").click();
});
// review pack
$("#b-review").addEventListener("click", openSheet);
$("#b-shx").addEventListener("click", closeSheet);
$("#b-agree").addEventListener("change", function(){ $("#b-approve").disabled = !this.checked; });
$("#b-approve").addEventListener("click", approvePack);
$("#b-shask").addEventListener("click", function(){ var B = books(me()); closeSheet(); var q = "How was " + (B && B.pack ? B.pack.name : "last month") + "?"; fillAsk(lang() === "th" ? T(q) : q); });
// money
$$("#m-per button").forEach(function(b){ b.addEventListener("click", function(){ per = b.getAttribute("data-per"); $$("#m-per button").forEach(function(x){ var a = x === b; x.classList.toggle("on", a); x.setAttribute("aria-pressed", String(a)); }); renderMoney(); var B = books(me()); if (B) countUp($("#m-val"), Math.abs(B.fin[per].rev - B.fin[per].exp), 500); }); });
// chat
(function(){
  var inp = $("#b-in"), send = $("#b-send"), sug = $("#b-sug"), pop = $("#b-pop");
  inp.addEventListener("focus", function(){ if (!inp.value && pop.hidden) sug.hidden = false; });
  inp.addEventListener("blur", function(){ setTimeout(function(){ sug.hidden = true; }, 150); });
  inp.addEventListener("input", function(){ send.disabled = !inp.value.trim(); sug.hidden = !!inp.value || !pop.hidden; });
  $$("button", sug).forEach(function(b){ b.addEventListener("mousedown", function(ev){ ev.preventDefault(); }); b.addEventListener("click", function(){ ask(b.textContent); }); });
  $("#b-chat").addEventListener("submit", function(ev){ ev.preventDefault(); if (chat.on && chat.rec) chat.rec.abort(); ask(inp.value); });
  $("#b-popx").addEventListener("click", function(){ clearTimeout(chat.timer); pop.hidden = true; });
  var mic = $('#b-chat [aria-label="Speak"]'); mic.id = "b-mic"; mic.setAttribute("aria-pressed", "false"); mic.addEventListener("click", micToggle);
  if (!(window.SpeechRecognition || window.webkitSpeechRecognition)) mic.hidden = true;
  var plus = $('#b-chat [aria-label="Upload a file"]'), fi = el("input"); fi.type = "file"; fi.hidden = true; fi.accept = ".csv,.xlsx,.xls,.pdf,text/csv,text/comma-separated-values,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/pdf,image/*,.heic,.heif"; fi.id = "b-chatfile";
  plus.setAttribute("aria-label", "Add a statement or receipt"); plus.title = "Add a statement or receipt";
  $("#b-chat").appendChild(fi); plus.addEventListener("click", function(){ fi.click(); });
  fi.addEventListener("change", function(){ var f = fi.files && fi.files[0]; fi.value = ""; if (f) chatFile(f); });
})();


/* ── books: everything on the dashboard is worked out from the statements in this browser ── */
var MONTH = ["January","February","March","April","May","June","July","August","September","October","November","December"];
var MON3 = ["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"];
var THMON = ["ม.ค.","ก.พ.","มี.ค.","เม.ย.","พ.ค.","มิ.ย.","ก.ค.","ส.ค.","ก.ย.","ต.ค.","พ.ย.","ธ.ค."];
function iso(d){ return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
function day(s){ var p = String(s).split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
function addDays(s, n){ var d = day(s); d.setDate(d.getDate() + n); return iso(d); }
function diffDays(a, b){ return Math.round((day(a) - day(b)) / 864e5); }
function nice(s){ var d = day(s); return d.getDate() + " " + MONTH[d.getMonth()]; }
function niceY(s){ var d = day(s); return d.getDate() + " " + MONTH[d.getMonth()].slice(0, 3) + " " + d.getFullYear(); }
function pct(a, b){ return b ? (a - b) / Math.abs(b) * 100 : null; }
function pctTxt(p){ return p == null ? "" : Math.abs(p) >= 1000 ? Math.round(Math.abs(p)).toLocaleString("en-US") + "%" : Math.abs(p).toFixed(1) + "%"; }

/* reading a statement: CSV text or a spreadsheet, in English or Thai */
function splitCsv(text){
  text = String(text).replace(/^﻿/, "");
  var first = text.split(/\r?\n/).slice(0, 20).join("\n"), cnt = function(c){ return (first.match(new RegExp(c === "\t" ? "\t" : "\\" + c, "g")) || []).length; };
  var dl = [",", ";", "\t"].sort(function(a, b){ return cnt(b) - cnt(a); })[0];
  var rows = [], row = [], cell = "", q = false;
  for (var i = 0; i < text.length; i++){
    var c = text[i];
    if (q){ if (c === '"'){ if (text[i + 1] === '"'){ cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === dl){ row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r"){ if (c === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell || row.length){ row.push(cell); rows.push(row); }
  return rows.filter(function(r){ return r.some(function(x){ return String(x).trim(); }); });
}
function amt(v){
  if (v == null || v === "") return NaN;
  if (typeof v === "number") return v;
  var s = String(v).trim(), neg = /^\(.*\)$/.test(s) || /-$/.test(s) || /^-/.test(s) || /\bDR\b/i.test(s);
  s = s.replace(/[^\d.]/g, ""); if (!s) return NaN;
  var n = parseFloat(s); return isFinite(n) ? (neg ? -n : n) : NaN;
}
function yr(y){ y = +y; if (y < 100) y = y >= 50 ? 2500 + y : 2000 + y; if (y > 2400) y -= 543; return y; }
function pdate(v){
  if (v == null || v === "") return "";
  if (v instanceof Date && !isNaN(v)) return iso(v);
  if (typeof v === "number" && v > 20000 && v < 80000){ var d0 = new Date(Date.UTC(1899, 11, 30) + v * 864e5); return iso(new Date(d0.getUTCFullYear(), d0.getUTCMonth(), d0.getUTCDate())); }
  var s = String(v).trim().replace(/\s+\d{1,2}:\d{2}(:\d{2})?.*$/, ""), m;
  if ((m = s.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})$/))) return iso(new Date(yr(m[1]), m[2] - 1, +m[3]));
  if ((m = s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})$/))) return iso(new Date(yr(m[3]), m[2] - 1, +m[1]));
  if ((m = s.match(/^(\d{1,2})[\s-]*([A-Za-z]{3})[A-Za-z]*[\s-]*(\d{2,4})$/))){ var mi = MON3.indexOf(m[2].toLowerCase()); if (mi >= 0) return iso(new Date(yr(m[3]), mi, +m[1])); }
  if ((m = s.match(/^(\d{1,2})\s*(\S+\.\S*\.?)\s*(\d{2,4})$/))){ var ti = THMON.indexOf(m[2].replace(/\.?$/, ".")); if (ti >= 0) return iso(new Date(yr(m[3]), ti, +m[1])); }
  return "";
}
var HEAD = {
  date: /^(date|txn date|transaction date|posting date|value date|วันที่|วันที่ทำรายการ|วัน)/i,
  desc: /(desc|detail|รายการ|narrative|particular|memo|remark|channel|ช่องทาง|รายละเอียด)/i,
  ref: /(reference|ref\b|ref\.|เลขที่อ้างอิง)/i,
  credit: /(credit|deposit|ฝาก|money in|เงินเข้า|^in$|รับ)/i,
  debit: /(debit|withdraw|ถอน|money out|เงินออก|^out$|จ่าย)/i,
  amount: /(amount|จำนวนเงิน|^ยอดเงิน$)/i,
  balance: /(balance|คงเหลือ|ยอดคงเหลือ)/i
};
function readTable(rows){
  var hi = -1, col = {};
  for (var i = 0; i < Math.min(rows.length, 25) && hi < 0; i++){
    var c = {}, r = rows[i];
    r.forEach(function(h, j){
      h = String(h == null ? "" : h).trim(); if (!h) return;
      if (HEAD.balance.test(h)){ if (c.balance == null) c.balance = j; }
      else if (HEAD.date.test(h)){ if (c.date == null) c.date = j; }
      else if (HEAD.credit.test(h)){ if (c.credit == null) c.credit = j; }
      else if (HEAD.debit.test(h)){ if (c.debit == null) c.debit = j; }
      else if (HEAD.amount.test(h)){ if (c.amount == null) c.amount = j; }
      else if (HEAD.desc.test(h)){ if (c.desc == null) c.desc = j; }
      else if (HEAD.ref.test(h)){ if (c.ref == null) c.ref = j; }
    });
    if (c.date != null && (c.amount != null || c.credit != null || c.debit != null)){ hi = i; col = c; }
  }
  var acct = "";
  rows.slice(0, Math.max(hi, 0)).forEach(function(r){ var m = r.join(" ").match(/(\d{3}-?\d-?\d{5}-?\d)/); if (m && !acct) acct = m[1].replace(/\D/g, ""); });
  if (hi < 0) return { err: "I couldn't find the date and amount columns in this file. Export the statement from your bank as CSV or Excel and try again." };
  var out = [];
  rows.slice(hi + 1).forEach(function(r){
    var d = pdate(r[col.date]); if (!d) return;
    var a = NaN;
    if (col.amount != null) a = amt(r[col.amount]);
    if (!isFinite(a) || col.amount == null){ var cr = amt(r[col.credit]), db = amt(r[col.debit]); a = (isFinite(cr) ? Math.abs(cr) : 0) - (isFinite(db) ? Math.abs(db) : 0); if (!isFinite(cr) && !isFinite(db)) a = NaN; }
    if (!isFinite(a) || a === 0) return;
    var t = [r[col.desc], col.ref != null && r[col.ref] && String(r[col.desc] || "").indexOf(r[col.ref]) < 0 ? r[col.ref] : ""].filter(function(x){ return x != null && String(x).trim(); }).join(" ").trim() || (a > 0 ? "Money in" : "Money out");
    var b = col.balance != null ? amt(r[col.balance]) : NaN;
    out.push({ d: d, t: t, a: Math.round(a * 100) / 100, b: isFinite(b) ? b : null });
  });
  if (!out.length) return { err: "I found the columns but no transactions under them. Check that the file is a bank statement." };
  if (out.length > 1 && out[0].d > out[out.length - 1].d) out.reverse();
  out = out.map(function(x, i){ x.i = i; return x; }).sort(function(p, q){ return p.d < q.d ? -1 : p.d > q.d ? 1 : p.i - q.i; });
  out.forEach(function(x){ delete x.i; });
  return { tx: out, acct: acct, hasBal: out.some(function(x){ return x.b != null; }) };
}
var xlsxP = null;
function loadScript(src){ return new Promise(function(ok, no){ var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = function(){ no(new Error("load")); }; document.head.appendChild(s); }); }
function readSheet(buf){
  if (!xlsxP) xlsxP = window.XLSX ? Promise.resolve() : loadScript("../assets/vendor/xlsx.core.min.js");
  return xlsxP.then(function(){ var wb = XLSX.read(buf, { type: "array", cellDates: true }), ws = wb.Sheets[wb.SheetNames[0]]; return readTable(XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: "" })); });
}

/* what each line is */
var INC = [[/GRAB|LINE ?MAN|WONGNAI|FOODPANDA|ROBINHOOD|SHOPEE|LAZADA|TIKTOK/i, "Delivery and marketplaces"], [/POS|EDC|CARD|SETTLE|MERCHANT/i, "Card sales"],
  [/QR|PROMPTPAY|พร้อมเพย์/i, "QR payments"], [/INTEREST|ดอกเบี้ย/i, "Interest"], [/REFUND|คืนเงิน/i, "Refunds"], [/TRF|TRANSFER|INWARD|โอน|DEPOSIT|ฝาก/i, "Transfers from customers"]];
var EXP = [[/PAYROLL|SALARY|WAGE|เงินเดือน|ค่าจ้าง/i, "Wages"], [/RENT|ค่าเช่า|PROPERTY|LEASE/i, "Rent"],
  [/REVENUE DEP|กรมสรรพากร|\bRD\b|VAT|TAX|SOCIAL SEC|\bSSO\b|ประกันสังคม/i, "Tax and social security"],
  [/\bMEA\b|\bPEA\b|ELECTRIC|ไฟฟ้า|WATER|\bMWA\b|\bPWA\b|ประปา|\bAIS\b|TRUE|DTAC|3BB|INTERNET|\bNT\b/i, "Utilities"],
  [/FACEBOOK|\bMETA\b|GOOGLE|\bADS?\b|MARKETING|โฆษณา/i, "Marketing"],
  [/MAKRO|LOTUS|BIG ?C|\bCP\b|WHOLESALE|SUPPL|MARKET|FOOD|BEVERAGE|INGRED|ตลาด|วัตถุดิบ/i, "Stock and supplies"],
  [/FEE|CHARGE|ค่าธรรมเนียม/i, "Bank fees"]];
function cat(t, a){ var L = a > 0 ? INC : EXP; for (var i = 0; i < L.length; i++) if (L[i][0].test(t)) return L[i][1]; return a > 0 ? "Other income" : "Other costs"; }
function txid(x){ return x.k + "|" + x.d + "|" + x.a + "|" + x.t; }

/* the numbers */
var BK_CACHE = { key: "", v: null };
function books(u){
  if (!u || !u.tx || !u.tx.length) return null;
  var key = u.email + ":" + u.tx.length + ":" + (u.txv || 0) + ":" + (u.setup && u.setup.vat);
  if (BK_CACHE.key === key) return BK_CACHE.v;
  var tx = u.tx, asOf = tx.reduce(function(m, x){ return x.d > m ? x.d : m; }, tx[0].d);
  var accts = {};
  tx.forEach(function(x){ (accts[x.k] = accts[x.k] || []).push(x); });
  function balAt(k, d){
    var L = accts[k], last = null;
    for (var i = 0; i < L.length && L[i].d <= d; i++) last = L[i];
    if (last) return last.b;
    var f = L[0]; return f.b != null ? f.b - f.a : null;
  }
  // fill balances that the file did not have, from the closing balance the owner gave us
  Object.keys(accts).forEach(function(k){
    var L = accts[k], bank = (u.banks || []).filter(function(b){ return b.bank + "|" + b.acct === k; })[0];
    if (L.every(function(x){ return x.b != null; })) return;
    var run = bank && bank.close != null ? bank.close : 0;
    for (var i = L.length - 1; i >= 0; i--){ if (L[i].b == null) L[i].b = run; run = L[i].b - L[i].a; }
  });
  var cash = Object.keys(accts).reduce(function(s, k){ return s + (balAt(k, asOf) || 0); }, 0);
  var series = [];
  for (var i = 29; i >= 0; i--){ var d = addDays(asOf, -i); series.push([d, Object.keys(accts).reduce(function(s, k){ return s + (balAt(k, d) || 0); }, 0)]); }
  var A = day(asOf), y = A.getFullYear(), mo = A.getMonth(), dd = A.getDate();
  var mStart = iso(new Date(y, mo, 1)), pmStart = iso(new Date(y, mo - 1, 1)), pmEnd = iso(new Date(y, mo - 1, Math.min(dd, new Date(y, mo, 0).getDate())));
  var q0 = Math.floor(mo / 3) * 3, qStart = iso(new Date(y, q0, 1)), off = diffDays(asOf, qStart), pqStart = iso(new Date(y, q0 - 3, 1)), pqEnd = addDays(pqStart, off);
  var yStart = iso(new Date(y, 0, 1)), pyStart = iso(new Date(y - 1, 0, 1)), pyEnd = iso(new Date(y - 1, mo, dd));
  var first = tx[0].d, links = docLinks(u);
  /* accrual: income when earned, costs when incurred, VAT and WHT as amounts owed (see app41) */
  function sum(a, b){ return accSum(u, a, b, links); }
  function mixOf(o, inc){
    var rows = Object.keys(o.cats).filter(function(c){ return isIncCat(c) === inc; }).map(function(c){ return [c, o.cats[c]]; }).sort(function(p, q){ return q[1] - p[1]; });
    if (rows.length > 6){ var rest = rows.slice(5).reduce(function(s, r){ return s + r[1]; }, 0); rows = rows.slice(0, 5).concat([[inc ? "Everything else" : "Everything else", rest]]); }
    return rows;
  }
  var vatOn = !(u.setup && u.setup.vat === "No");
  function taxes(o, months, ytdKept){
    var vat = vatOn ? Math.max(0, o.outVat - o.inVat) : 0, wht = (o.ccats["Rent"] || 0) * 0.05 + (o.ccats["Marketing"] || 0) * 0.02 + (o.ccats["Other costs"] || 0) * 0.01;
    var annual = Math.max(0, ytdKept / Math.max(1, (mo + dd / 31)) * 12), cit = annual <= 300000 ? 0 : annual <= 3000000 ? (annual - 300000) * 0.15 : 405000 + (annual - 3000000) * 0.2;
    return [Math.round(vat), Math.round(wht), Math.round(cit * months / 12)];
  }
  /* the bar chart shows cash in and out; profit is shown separately */
  function weeks(a, b){ var r = [], s = a, n = 1; while (s <= b){ var e = addDays(s, 6); if (e > b) e = b; var o = sum(s, e); r.push(["Wk " + n, o.cin, o.cout]); s = addDays(e, 1); n++; } return r; }
  function months(a, b){ var r = [], d = day(a); while (iso(d) <= b){ var s = iso(d), e = iso(new Date(d.getFullYear(), d.getMonth() + 1, 0)); if (e > b) e = b; if (e >= first){ var o = sum(s, e); r.push([MONTH[d.getMonth()].slice(0, 3), o.cin, o.cout]); } d = new Date(d.getFullYear(), d.getMonth() + 1, 1); } return r; }
  var ytd = sum(yStart, asOf);
  function per(lab, vs, a, b, pa, pb, flow, mths){
    var o = sum(a, b), p = pa >= first ? sum(pa, pb) : null;
    return { lab: lab, vs: vs, rev: o.inc, exp: o.exp, d: p ? pct(o.kept, p.kept) : null, dIn: p ? pct(o.inc, p.inc) : null, dOut: p ? pct(o.exp, p.exp) : null, flow: flow, prevKept: p ? p.kept : null,
      revMix: mixOf(o, true), expMix: mixOf(o, false), tax: taxes(o, mths, ytd.kept), cats: o.cats, from: a < first ? first : a, to: b,
      cin: o.cin, cout: o.cout, ccats: o.ccats, cogs: o.cogs, buys: o.buys, dStock: o.dStock, outVat: o.outVat, inVat: o.inVat, settled: o.settled };
  }
  var fin = {
    mtd: per("Profit this month", "vs last month", mStart, asOf, pmStart, pmEnd, weeks(mStart, asOf), 1),
    qtd: per("Profit this quarter", "vs last quarter", qStart, asOf, pqStart, pqEnd, months(qStart, asOf), 3),
    ytd: per("Profit this year", "vs last year", yStart, asOf, pyStart, pyEnd, months(yStart, asOf), mo + 1)
  };
  // the last full month, for the Review Pack
  var lmS = pmStart, lmE = iso(new Date(y, mo, 0)), lm = sum(lmS, lmE), pack = null;
  if (first <= addDays(lmS, 10) && lm.n) pack = { key: lmS.slice(0, 7), name: MONTH[day(lmS).getMonth()], from: lmS, to: lmE, inc: lm.inc, exp: lm.exp, kept: lm.kept, tax: taxes(lm, 1, ytd.kept), F: per("Profit in " + MONTH[day(lmS).getMonth()], "vs the month before", lmS, lmE, iso(new Date(y, mo - 2, 1)), iso(new Date(y, mo - 1, 0)), weeks(lmS, lmE), 1) };
  var mStartBal = series.length ? Object.keys(accts).reduce(function(s, k){ return s + (balAt(k, addDays(mStart, -1)) || 0); }, 0) : 0;
  var v = { links: links, asOf: asOf, first: first, cash: cash, series: series, fin: fin, pack: pack, cashD: mStart > first ? pct(cash, mStartBal) : null, n: tx.length, accts: Object.keys(accts).length };
  BK_CACHE = { key: key, v: v }; return v;
}

/* a sample restaurant, so the whole app can be tried without a real statement */
function sampleCsv(){
  var s = 20260425; function r(){ s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }
  function between(a, b){ return Math.round((a + r() * (b - a)) / 10) * 10; }
  var end = addDays(today(), -1), start = addDays(end, -150), d = start, bal = 640000, rows = [], n = 4800;
  function add(t, a, ref){ bal = Math.round((bal + a) * 100) / 100; rows.push([d, t, ref || "", a > 0 ? a.toFixed(2) : "", a < 0 ? (-a).toFixed(2) : "", bal.toFixed(2)]); }
  while (d <= end){
    var dt = day(d), wd = dt.getDay(), dm = dt.getDate(), wk = wd === 0 || wd === 6, mname = MONTH[dt.getMonth()].slice(0, 3).toUpperCase();
    if (dm === 1) add("WATTHANA PROPERTY MGMT RENT " + mname, -65000);
    if (dm === 3) add("MEA ELECTRICITY BILL PAYMENT", -between(10800, 13600));
    if (dm === 4) add("MWA WATER BILL PAYMENT", -between(1500, 2100));
    if (dm === 6) add("AIS FIBRE INTERNET", -1290);
    if (dm === 7 || dm === 21) add("FACEBOOK ADS META PLATFORMS", -between(4800, 7600));
    if (dm === 7){ add("REVENUE DEPT PND1 PAYMENT", -4503); add("REVENUE DEPT PND53 WHT PAYMENT", -between(4200, 5200)); }
    if (dm === 15){ add("REVENUE DEPT VAT PP30 PAYMENT", -between(17000, 26000)); add("SOCIAL SECURITY OFFICE SSO", -5250); }
    if (dm === 10) add("TRANSFER FROM SUKHUMVIT CATERING CO", between(68000, 142000), "INV-" + (n++));
    if (dm === 18 && r() < .7) add("INWARD TRF BANGKOK HOTEL GROUP", between(42000, 88500), "INV-" + (n++));
    add("POS SETTLEMENT BATCH " + (4000 + Math.floor(r() * 999)), between(wk ? 14500 : 9000, wk ? 21000 : 14500));
    add("QR PAYMENT RECEIVED PROMPTPAY", between(wk ? 7000 : 4200, wk ? 11000 : 7600));
    if (wd === 1 || wd === 4) add("GRAB FOOD MERCHANT PAYOUT", between(17000, 29000));
    if (wd === 2) add("LINE MAN WONGNAI PAYOUT", between(11000, 19000));
    if (wd === 2 || wd === 5) add("MAKRO SUKHUMVIT", -between(13500, 24500));
    if (wd !== 0) add("KLONG TOEY MARKET SUPPLIER", -between(3200, 6200));
    if (wd === 3 && r() < .5) add("THAI BEVERAGE CO SUPPLIER", -between(8000, 16000));
    if (dm === 25) add("PAYROLL SALARY " + mname + " 7 STAFF", -between(232000, 241000));
    if (wd === 1) add("PTT LPG GAS DELIVERY", -between(6200, 8800));
    if (wd === 4) add("CP FRESH MEAT SUPPLY", -between(21000, 29000));
    if (wd === 6) add("SIAM FRESH SEAFOOD", -between(16000, 23000));
    if (dm === 12) add("BANGKOK INSURANCE PREMIUM", -between(8500, 9500));
    if (dm === 20) add("KITCHEN EQUIPMENT LEASE TISCO", -18500);
    if (dm === 28) add("ACCOUNT FEE", -50);
    d = addDays(d, 1);
  }
  var head = [["K-Bank Statement"], ["Account No.", "048-3-51123-4"], ["Account Name", "Sample restaurant"], [], ["Date", "Description", "Reference", "Credit", "Debit", "Balance"]];
  return head.concat(rows).map(function(r){ return r.map(function(c){ return /[",]/.test(c) ? '"' + String(c).replace(/"/g, '""') + '"' : c; }).join(","); }).join("\n");
}
function sampleBooks(u){
  var t = today();
  if (!u.cmail) u.cmail = { "bangkok hotel group": "accounts.bkkhotel@example.com", "lotus wholesale": "ap.lotus@example.com", "sukhumvit catering": "finance.sukhumvit@example.com", "asok tower building": "office.asoktower@example.com" };
  if (!u.invoices || !u.invoices.length) u.invoices = [
    { id: "INV-2026-038", to: "Bangkok Hotel Group", email: "", issued: addDays(t, -75), due: addDays(t, -45), items: [["Catering, staff party", 1, 82710.28]], vat: true, paid: "" },
    { id: "INV-2026-039", to: "Lotus Wholesale", email: "", issued: addDays(t, -39), due: addDays(t, -9), items: [["Prepared meals, bulk order", 1, 60000]], vat: true, paid: "" },
    { id: "INV-2026-040", to: "Sukhumvit Catering", email: "", issued: addDays(t, -15), due: addDays(t, 15), items: [["Event catering, 120 guests", 1, 132710.28]], vat: true, paid: "" },
    { id: "INV-2026-041", to: "Asok Tower Building", email: "", issued: addDays(t, -7), due: addDays(t, 23), items: [["Lobby café supply", 1, 26168.22]], vat: true, paid: "" }];
  if (!u.bills || !u.bills.length) u.bills = [
    { id: "b1", to: "Watthana Property Mgmt", amount: 65000, due: addDays(t, -2), pp: "", note: "Rent", paid: "" },
    { id: "b2", to: "MEA (electricity)", amount: 12200, due: addDays(t, 3), pp: "", note: "", paid: "" },
    { id: "b3", to: "Makro Sukhumvit", amount: 18400, due: addDays(t, 5), pp: "", note: "Credit account", paid: "" },
    { id: "b4", to: "Thai Beverage Co", amount: 32800, due: addDays(t, 8), pp: "", note: "", paid: "" }];
  if (!u.setup.vat) u.setup.vat = "Yes";
  if (!u.setup.sso) u.setup.sso = "Yes";
  if (!u.team || !u.team.length) u.team = [["Somchai Saetang", "Head chef", 48000], ["Pimchanok Wongsa", "Operations manager", 55000], ["Anucha Phromsiri", "Sous chef", 32000], ["Niran Chaiyaporn", "Bookkeeper", 36000], ["Kanokwan Jaidee", "Front of house lead", 28000], ["Thanapon Rattanakul", "Marketing", 26000], ["Suwannee Tanyaluk", "Server", 18500]].map(function(p){ return { name: p[0], role: p[1], pay: p[2] }; });
  sampleStock(u);
  var pd = day(addDays(t, -1)); u.done["tax:" + iso(new Date(pd.getFullYear(), pd.getMonth() - 1, 1)).slice(0, 7)] = Date.now() - 6 * 864e5;
}
function invTotal(v){ var s = v.items.reduce(function(a, it){ return a + (+it[1] || 0) * (+it[2] || 0); }, 0); return Math.round((v.vat ? s * 1.07 : s) * 100) / 100; }
function lateTxt(due){ var n = diffDays(today(), due); return n > 0 ? n + (n === 1 ? " day late" : " days late") : n === 0 ? "Due today" : "Due in " + (-n) + (n === -1 ? " day" : " days"); }

/* add a parsed statement to the books, and tick off what it pays */
function addStatement(u, bank, acct, parsed, close){
  var k = bank + "|" + acct;
  u.tx = (u.tx || []).filter(function(x){ return x.k !== k || x.d < parsed.tx[0].d || x.d > parsed.tx[parsed.tx.length - 1].d; });
  var seen = {}; u.tx.forEach(function(x){ seen[txid(x)] = 1; });
  var added = 0;
  parsed.tx.forEach(function(x){ var y = { d: x.d, t: x.t, a: x.a, b: x.b, k: k }; if (!seen[txid(y)]){ u.tx.push(y); added++; } });
  u.tx.sort(function(p, q){ return p.d < q.d ? -1 : p.d > q.d ? 1 : 0; });
  u.txv = (u.txv || 0) + 1;
  var last = parsed.tx[parsed.tx.length - 1], b = (u.banks || []).filter(function(x){ return x.bank === bank && x.acct === acct; })[0];
  if (!b){ b = { bank: bank, acct: acct }; u.banks.push(b); }
  b.at = Date.now(); b.to = last.d; if (close != null) b.close = close; b.bal = last.b != null ? last.b : close;
  var matched = 0;
  (u.invoices || []).forEach(function(v){
    if (v.paid) return; var tot = invTotal(v);
    var hit = u.tx.filter(function(x){ return x.a > 0 && x.d >= v.issued && Math.abs(x.a - tot) < 1; })[0];
    if (hit){ v.paid = hit.d; v.via = "statement"; matched++; }
  });
  (u.bills || []).forEach(function(v){
    if (v.paid) return;
    var hit = u.tx.filter(function(x){ return x.a < 0 && Math.abs(-x.a - v.amount) < 1 && x.d >= addDays(v.due, -30); })[0];
    if (hit){ v.paid = hit.d; v.via = "statement"; matched++; }
  });
  u.matched = (u.matched || 0) + matched;
  u.hasData = true;
  return { added: added, matched: matched };
}

/* PromptPay QR (EMVCo), so a bill can be paid by scanning it in any Thai banking app */
function crc16(s){ var c = 0xFFFF; for (var i = 0; i < s.length; i++){ c ^= s.charCodeAt(i) << 8; for (var j = 0; j < 8; j++) c = c & 0x8000 ? (c << 1) ^ 0x1021 : c << 1; c &= 0xFFFF; } return ("000" + c.toString(16).toUpperCase()).slice(-4); }
function tlv(t, v){ return t + ("0" + v.length).slice(-2) + v; }
function promptPay(id, amount){
  id = String(id).replace(/\D/g, ""); var acc;
  if (id.length === 10 && id[0] === "0") acc = tlv("01", "0066" + id.slice(1));
  else if (id.length === 13) acc = tlv("02", id);
  else if (id.length === 15) acc = tlv("03", id);
  else return "";
  var p = tlv("00", "01") + tlv("01", amount ? "12" : "11") + tlv("29", tlv("00", "A000000677010111") + acc) + tlv("53", "764") + (amount ? tlv("54", (+amount).toFixed(2)) : "") + tlv("58", "TH") + "6304";
  return p + crc16(p);
}
var qrP = null;
function qrSvg(text){
  if (!qrP) qrP = window.qrcode ? Promise.resolve() : loadScript("../assets/vendor/qrcode.js");
  return qrP.then(function(){
    var q = qrcode(0, "M"); q.addData(text); q.make();
    var n = q.getModuleCount(), m = 2, path = "";
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) path += "M" + (c + m) + " " + (r + m) + "h1v1h-1z";
    return '<svg viewBox="0 0 ' + (n + m * 2) + " " + (n + m * 2) + '" role="img" aria-label="PromptPay QR code" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="' + path + '" fill="#0F1514"/></svg>';
  });
}
/* ── the books on an accrual basis ──
   Bank lines are cash. Profit is not cash. This turns the two into proper management accounts:
   - sales are recognised when invoiced (unpaid invoices count), shop sales on the day, both without VAT
   - a bank line that settles an invoice or a bill is a collection or a payment, not new income or cost
   - stock bought goes to inventory; cost of goods sold = purchases − the change in stock on hand
   - VAT, withholding tax and the staff half of social security are money owed to the state, not costs
   Treatment follows bible-v2 (revenue, inventory, VAT and WHT rules). Estimates until the auditor closes the month. */
var SALES_C = { "Card sales": 1, "QR payments": 1, "Delivery and marketplaces": 1, "Transfers from customers": 1, "Invoiced sales": 1 };
var OTHER_INC = { "Interest": 1, "Refunds": 1, "Other income": 1 };
function isIncCat(c){ return !!(SALES_C[c] || OTHER_INC[c]); }
var STOCK_RX = /MAKRO|LOTUS|BIG ?C|\bCP\b|WHOLESALE|SUPPL|MARKET|FOOD|BEVERAGE|INGRED|SEAFOOD|MEAT|ตลาด|วัตถุดิบ/i;
function billDate(v){ return v.date || addDays(v.due, -30); }
function billKind(v){ return v.kind || (STOCK_RX.test(v.to + " " + (v.note || "")) ? "stock" : "expense"); }
function billCat(v){ var c = cat(v.to + " " + (v.note || ""), -1); return c === "Stock and supplies" ? "Other costs" : c; }
function billVat(u, v){ return u.setup && u.setup.vat !== "No" && v.vat !== false; }
function invNet(v){ return v.items.reduce(function(a, it){ return a + (+it[1] || 0) * (+it[2] || 0); }, 0); }
/* stock on hand: the latest count on or before a day */
function stockAt(u, d){ var best = null; (u.stock || []).forEach(function(s){ if (s.d <= d && (!best || s.d > best.d)) best = s; }); return best; }

/* which bank lines settle an invoice or a bill. One line settles one document, never two.
   A bill marked paid by hand is linked when the matching line arrives, so it is not counted again. */
function docLinks(u){
  var used = {}, out = {};
  function find(sign, amount, from, to){
    var hit = null; (u.tx || []).forEach(function(x){ if (hit || used[txid(x)] || (x.a > 0) !== (sign > 0)) return; if (Math.abs(Math.abs(x.a) - amount) < 1 && x.d >= from && x.d <= to) hit = x; }); return hit;
  }
  (u.invoices || []).forEach(function(v){
    if (!v.paid) return; var x = v.tx && (u.tx || []).filter(function(y){ return txid(y) === v.tx; })[0];
    if (!x) x = find(1, invTotal(v), v.issued, v.via === "hand" ? addDays(v.paid, 15) : "9999");
    if (x){ used[txid(x)] = 1; out[txid(x)] = { kind: "inv", doc: v }; v.tx = txid(x); }
  });
  (u.bills || []).forEach(function(v){
    if (!v.paid) return; var x = v.tx && (u.tx || []).filter(function(y){ return txid(y) === v.tx; })[0];
    if (!x) x = find(-1, v.amount, addDays(billDate(v), -5), v.via === "hand" ? addDays(v.paid, 15) : "9999");
    if (x){ used[txid(x)] = 1; out[txid(x)] = { kind: "bill", doc: v }; v.tx = txid(x); }
  });
  return out;
}

/* payroll for one month as ThuraGirl knows it: the approved run kept in history, or this month's run so far.
   null when there is none, and then wages come from the bank lines as before. */
function payMonth(u, ym){
  if (!u || !(u.team || []).length || typeof hrEnsure !== "function") return null;
  var H = hrEnsure(u), run = H.run && H.run[ym], t = null;
  if (run && run.snap) t = hrTot(run.snap.rows);
  else if (ym === payKey()) t = payRun(u, ym);
  if (!t || !t.gross) return null;
  return { gross: t.gross, sso: t.sso, tax: t.tax, pvd: t.pvd || 0, pvdEr: t.pvdEr || 0, net: t.net, cost: t.gross + t.sso + (t.pvdEr || 0), paid: !!(run && run.paid), snap: !!(run && run.snap) };
}
function ymPrev(ym){ var d = new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 2, 1); return iso(d).slice(0, 7); }
/* staff cost earned between two days: each month's payroll (gross pay plus what the company adds), spread evenly over the month */
function wagesFor(u, a, b){
  var out = { total: 0, months: [] }, d = new Date(+a.slice(0, 4), +a.slice(5, 7) - 1, 1);
  for (var g = 0; g < 60 && iso(d) <= b; g++){
    var ym = iso(d).slice(0, 7), P = payMonth(u, ym), last = new Date(d.getFullYear(), d.getMonth() + 1, 0), n = last.getDate();
    if (P){ var from = iso(d) < a ? a : iso(d), to = iso(last) > b ? b : iso(last), days = diffDays(to, from) + 1, v = P.cost * days / n; out.total += v; out.months.push({ ym: ym, P: P, days: days, of: n, v: v }); }
    d = new Date(d.getFullYear(), d.getMonth() + 1, 1);
  }
  return out;
}
function accSum(u, a, b, links){
  var vatOn = !(u.setup && u.setup.vat === "No"), pmc = {};
  function pm(ym){ if (!(ym in pmc)) pmc[ym] = payMonth(u, ym); return pmc[ym]; }
  var o = { inc: 0, exp: 0, cats: {}, n: 0, cin: 0, cout: 0, ccats: {}, outVat: 0, inVat: 0, buys: 0, cogs: 0, settled: 0, isInc: {} };
  function add(c, v, inc){ o.cats[c] = (o.cats[c] || 0) + v; if (inc){ o.inc += v; o.isInc[c] = 1; } else o.exp += v; }
  (u.tx || []).forEach(function(x){
    if (x.d < a || x.d > b) return; o.n++;
    var c = x.c || cat(x.t, x.a), v = Math.abs(x.a);
    if (x.a > 0) o.cin += v; else o.cout += v; o.ccats[c] = (o.ccats[c] || 0) + v;
    if (links[txid(x)]){ o.settled += v; return; }
    if (x.a > 0){
      if (SALES_C[c]){ var net = vatOn ? v / 1.07 : v; o.outVat += v - net; add(c, net, 1); }
      else add(c, v, 1);
      return;
    }
    /* a month with a payroll run counts staff cost from the run, so the salary transfer and the social security payment only settle it */
    if (c === "Wages" && pm(x.d.slice(0, 7))){ o.settled += v; return; }
    if (c === "Tax and social security"){ if (/SOCIAL|\bSSO\b|ประกันสังคม/i.test(x.t) && !pm(ymPrev(x.d.slice(0, 7)))) add("Wages", v / 2); return; }
    if (c === "Stock and supplies"){ var nb = vatOn && !/MARKET|ตลาด/i.test(x.t) ? v / 1.07 : v; o.inVat += v - nb; o.buys += nb; return; }
    if (c === "Utilities" && vatOn){ var nu = v / 1.07; o.inVat += v - nu; add(c, nu); return; }
    add(c, v);
  });
  (u.invoices || []).forEach(function(v){ if (v.issued < a || v.issued > b) return; var net = invNet(v); add("Invoiced sales", net, 1); if (v.vat) o.outVat += net * 0.07; });
  (u.bills || []).forEach(function(v){
    var d = billDate(v); if (d < a || d > b) return;
    var net = billVat(u, v) ? v.amount / 1.07 : v.amount; o.inVat += v.amount - net;
    if (billKind(v) === "stock") o.buys += net; else if (billKind(v) === "asset") o.equip = (o.equip || 0) + net; else add(billCat(v), net);
  });
  var s0 = stockAt(u, addDays(a, -1)), s1 = stockAt(u, b), dS = s0 && s1 ? s1.v - s0.v : 0;
  o.cogs = Math.max(0, o.buys - dS); o.dStock = dS; if (o.cogs) add("Cost of goods sold", o.cogs);
  var W = wagesFor(u, a, b); if (W.total) add("Wages", W.total); o.wages = W;
  ["outVat", "inVat", "buys"].forEach(function(k){ o[k] = Math.round(o[k] * 100) / 100; });
  /* every line is a whole baht and the totals are the sum of the lines shown, so the page always adds up */
  o.inc = 0; o.exp = 0;
  Object.keys(o.cats).forEach(function(k){ o.cats[k] = Math.round(o.cats[k]); if (o.isInc[k]) o.inc += o.cats[k]; else o.exp += o.cats[k]; });
  o.kept = o.inc - o.exp; o.ckept = o.cin - o.cout;
  return o;
}

/* balance sheet at a day: what the company has and what it owes */
function bsheet(u, B){
  var d = B.asOf, vatOn = !(u.setup && u.setup.vat === "No");
  var ar = (u.invoices || []).filter(function(v){ return !v.paid && v.issued <= d; }).reduce(function(s, v){ return s + invTotal(v); }, 0);
  var ap = (u.bills || []).filter(function(v){ return !v.paid && billDate(v) <= d; }).reduce(function(s, v){ return s + v.amount; }, 0);
  var st = stockAt(u, d), stock = st ? st.v : 0;
  var T = taxFilings(u, B), owed = T.list.filter(function(f){ return f.st !== "paid" && f.liab; });
  var vat = owed.filter(function(f){ return f.k === "vat"; }).reduce(function(s, f){ return s + f.amt; }, 0);
  var wht = owed.filter(function(f){ return f.k === "pnd1" || f.k === "pnd3" || f.k === "sso"; }).reduce(function(s, f){ return s + f.amt; }, 0);
  var cit = T.citYear;
  var Wm = wagesFor(u, d.slice(0, 8) + "01", d).months[0], due = Wm && !Wm.P.paid ? Math.round(Wm.P.net * Wm.days / Wm.of) : 0;
  var equip = (u.bills || []).filter(function(v){ return billKind(v) === "asset" && billDate(v) <= d; }).reduce(function(s, v){ return s + (billVat(u, v) ? v.amount / 1.07 : v.amount); }, 0);
  var assets = [["Cash at bank", B.cash], ["Owed to you (receivables)", ar], ["Stock on hand", stock], ["Equipment", equip]].filter(function(r){ return r[1]; });
  var liabs = [["You owe suppliers (payables)", ap], ["Staff pay earned, not paid yet", due], ["VAT to pay", vatOn ? vat : 0], ["Withholding tax and social security to pay", wht], ["Company income tax so far (estimate)", cit]].filter(function(r){ return r[1]; });
  var tA = assets.reduce(function(s, r){ return s + r[1]; }, 0), tL = liabs.reduce(function(s, r){ return s + r[1]; }, 0);
  return { asOf: d, assets: assets, liabs: liabs, tA: tA, tL: tL, eq: tA - tL, stockAt: st ? st.d : "" };
}

/* each tax filing with its status: estimated (month still running), confirmed (month closed and approved),
   filed, paid (the payment is in the bank). Due dates are the e-filing dates (Revenue Department, SSO). */
function taxFilings(u, B){
  var A = day(B.asOf), list = [], vatOn = !(u.setup && u.setup.vat === "No");
  var links = docLinks(u);
  function monthRange(off){ var s = new Date(A.getFullYear(), A.getMonth() + off, 1), e = new Date(A.getFullYear(), A.getMonth() + off + 1, 0); return [iso(s), iso(e) > B.asOf ? B.asOf : iso(e), s]; }
  var R = (u.team || []).length ? payRun(u) : null;
  [-1, 0].forEach(function(off){
    var m = monthRange(off), s = accSum(u, m[0], m[1], links), key = m[0].slice(0, 7), nx = new Date(m[2].getFullYear(), m[2].getMonth() + 1, 1), ym = iso(nx).slice(0, 8);
    var closed = off < 0, approved = !!u.done["tax:" + key];
    var paidLine = function(rx){ return (u.tx || []).filter(function(x){ return x.a < 0 && rx.test(x.t) && x.d >= iso(nx) && x.d <= addDays(iso(nx), 25); })[0]; };
    function st(rx){ var pl = paidLine(rx); return pl ? ["paid", pl] : closed && approved ? ["filed", null] : closed ? ["confirmed", null] : ["estimated", null]; }
    var mName = MONTH[m[2].getMonth()];
    if (vatOn){ var vs = st(/VAT|PP ?30/i), va = vs[1] ? -vs[1].a : Math.max(0, Math.round(s.outVat - s.inVat)); list.push({ k: "vat", form: "PP.30", name: "VAT", month: mName, key: key, amt: va, due: ym + "23", st: vs[0], paidOn: vs[1] && vs[1].d, liab: 1, out: Math.round(s.outVat), in: Math.round(s.inVat) }); }
    var whtAmt = Math.round((s.ccats["Rent"] || 0) * 0.05 + (s.ccats["Marketing"] || 0) * 0.02 + (s.ccats["Other costs"] || 0) * 0.01);
    if (whtAmt){ var ws = st(/PND ?(3|53)/i); list.push({ k: "pnd3", form: "PND.3 / PND.53", name: "Withholding tax on rent and services", month: mName, key: key, amt: ws[1] ? -ws[1].a : whtAmt, due: ym + "15", st: ws[0], paidOn: ws[1] && ws[1].d, liab: 1 }); }
    var Rm = payMonth(u, key) || R;
    if (Rm){
      var ps = st(/PND ?1\b/i); if (Rm.tax) list.push({ k: "pnd1", form: "PND.1", name: "Salary tax", month: mName, key: key, amt: ps[1] ? -ps[1].a : Math.round(Rm.tax), due: ym + "15", st: off < 0 || A.getDate() >= 25 ? ps[0] : "estimated", paidOn: ps[1] && ps[1].d, liab: 1 });
      if (u.setup.sso !== "No"){ var ss = st(/SOCIAL|\bSSO\b/i); list.push({ k: "sso", form: "SPS 1-10", name: "Social security", month: mName, key: key, amt: ss[1] ? -ss[1].a : Math.round(Rm.sso * 2), due: ym + "15", st: off < 0 || A.getDate() >= 25 ? ss[0] : "estimated", paidOn: ss[1] && ss[1].d, liab: 1 }); }
    }
  });
  /* company income tax: half-year PND.51 and year-end PND.50, estimated from this year's profit so far */
  var yS = iso(new Date(A.getFullYear(), 0, 1)), Y = accSum(u, yS, B.asOf, links), mo = A.getMonth() + A.getDate() / 31, annual = Math.max(0, Y.kept / Math.max(1, mo) * 12);
  var cit = annual <= 300000 ? 0 : annual <= 3000000 ? (annual - 300000) * 0.15 : 405000 + (annual - 3000000) * 0.2, citYear = Math.round(cit * Math.min(12, mo) / 12);
  list.push({ k: "pnd50", form: "PND.50", name: "Company income tax", month: String(A.getFullYear()), key: "y" + A.getFullYear(), amt: Math.round(cit), due: (A.getFullYear() + 1) + "-05-30", st: "estimated", liab: 0 });
  return { list: list, citYear: citYear, annual: annual };
}

/* sample data: monthly stock counts, and bills dated so nothing is counted twice */
function sampleStock(u){
  if (u.stock && u.stock.length) return;
  var t = today(), d = day(t), v = [172000, 181500, 176800, 188200, 184600, 191300], out = [];
  for (var i = 5; i >= 1; i--){ out.push({ d: iso(new Date(d.getFullYear(), d.getMonth() - i + 1, 0)), v: v[5 - i] }); }
  out.push({ d: addDays(t, -2), v: v[5] });
  u.stock = out;
  (u.bills || []).forEach(function(b){
    if (b.id === "b1" && b.note === "Rent"){ b.amount = 19500; b.note = "Service charge, Q4"; }
    if (!b.date) b.date = addDays(b.due, b.id === "b1" ? -15 : -20);
  });
}

/* ── one general-purpose sheet for invoices, payments, reminders and the rest ── */
function gsInit(){
  if ($("#gs")) return;
  var w = el("div", "shB"); w.id = "gs"; w.hidden = true;
  w.innerHTML = '<div class="shB-card" role="dialog" aria-modal="true" aria-labelledby="gs-t"><div class="shB-h"><div><div class="shB-k" id="gs-k"></div><h3 id="gs-t"></h3><div class="shB-sub" id="gs-sub"></div></div>' +
    '<button type="button" class="cb-btn shB-x" id="gs-x" aria-label="Close"><svg class="i"><use href="#i-x"/></svg></button></div><div class="gs-b" id="gs-b"></div></div>';
  $("#mock").appendChild(w);
  $("#gs-x").addEventListener("click", closeGS);
  w.addEventListener("click", function(ev){ if (ev.target === w) closeGS(); });
}
function openGS(k, title, sub){
  gsInit(); $("#gs-k").textContent = k; $("#gs-t").textContent = title; $("#gs-sub").textContent = sub || ""; $("#gs-sub").hidden = !sub;
  var b = $("#gs-b"); b.textContent = ""; b.removeAttribute("data-noi18n"); var s = $("#gs"); s.hidden = false; s.classList.remove("comenu");
  try { $("#gs-x").focus({ preventScroll: true }); $(".shB-card", s).scrollIntoView({ block: "nearest" }); } catch (e) {}
  return b;
}
function closeGS(){ var s = $("#gs"); if (s){ var was = !s.hidden; s.hidden = true; if (was && s.getAttribute("data-dirty")){ s.removeAttribute("data-dirty"); refresh(); } } }
function btn(cls, label, fn, icon){ var b = el("button", cls); b.type = "button"; b.innerHTML = icon ? '<svg class="i"><use href="#' + icon + '"/></svg>' : ""; b.appendChild(document.createTextNode(label)); if (fn) b.addEventListener("click", fn); return b; }
function foot(a, b){ var f = el("div", "shB-f" + (b ? "" : " one")); f.appendChild(a); if (b) f.appendChild(b); return f; }
/* a question written for you: it goes into the chat box in full, ready to send or edit. The keyboard stays down and the page stays where it is,
   so the whole question can be read first. Tapping the box opens the keyboard with the cursor at the end. */
function fillAsk(q){
  var i = $("#b-in"), y = window.scrollY; i.value = q; $("#b-send").disabled = !q.trim(); $("#b-sug").hidden = true;
  if (Math.abs(window.scrollY - y) > 1) window.scrollTo(0, y);
  var c = $("#b-chat"); c.classList.remove("nudge"); void c.offsetWidth; c.classList.add("nudge"); setTimeout(function(){ c.classList.remove("nudge"); }, 1300);
  try { i.setSelectionRange(q.length, q.length); } catch (e) {}
}
/* after an action: update the page in place. Same tab, same scroll position, no replayed entrance animation */
function refresh(){
  BK_CACHE.key = ""; var y = window.scrollY; showTab();
  if (tab === "money"){ var B = books(me()); if (B && B.fin[per]) $("#m-val").textContent = money(Math.abs(B.fin[per].rev - B.fin[per].exp)); }
  window.scrollTo(0, y);
}

/* ── terms (signup) ── */
function openTerms(){
  var b = openGS("Before launch", "Terms and PDPA notice", "");
  b.appendChild(el("p", "st-p", "The full Terms of Service and the PDPA privacy notice will be published here before ThuraGirl opens to customers."));
  var ul = el("ul", "st-list");
  ["In this test build your details stay in this browser. Nothing is sent to a server.", "Your password is stored only as a salted hash.", "You can erase the account and everything in it from Settings at any time."].forEach(function(t){ ul.appendChild(el("li", "", t)); });
  b.appendChild(ul); b.appendChild(foot(btn("pill acc", "Got it", closeGS)));
}

/* ── the sample, in one tap ── */
function useSample(silent){
  var u = me(), p = readTable(splitCsv(sampleCsv()));
  addStatement(u, "K-Bank", "0483511234", p); sampleBooks(u); u.sample = true; save();
  if (!silent){ if (tab !== "home") go(""); else refresh(); toast("Sample statement loaded. " + p.tx.length + " transactions read."); }
}

/* ── what needs the owner ── */
function sendReq(r, after){ openKyc(r.form, r.doc + ". One PDF or image, up to 10 MB.", function(meta){ r.file = meta; r.file.at = Date.now(); r.done = Date.now(); save(); refresh(); toast(L("Sent to your accountant", "ส่งให้นักบัญชีแล้วค่ะ")); if (after) after(); }); }
function openReqs(){
  var u = me(), reqs = (u.requests || []).filter(function(r){ return !r.file; });
  if (!reqs.length){ closeGS(); return; }
  var b = openGS("Your accountant", reqs.length + " documents to send", "Send them one by one, whenever you can. Each goes straight to your accountant.");
  var by = {}; reqs.forEach(function(r){ (by[r.form] = by[r.form] || []).push(r); });
  Object.keys(by).forEach(function(f){
    b.appendChild(el("b", "regsub", f));
    var rows = el("div", "ob-rows");
    by[f].forEach(function(r){ var row = el("div", "docrow"), tx = el("div", "tx"); tx.appendChild(el("b", "", r.doc)); tx.appendChild(el("span", "", "Requested " + ago(r.at, true))); row.appendChild(tx); row.appendChild(btn("pill soft act", "Upload", function(){ closeGS(); sendReq(r, openReqs); })); rows.appendChild(row); });
    b.appendChild(rows);
  });
  b.appendChild(foot(btn("pill acc", "Later", closeGS)));
}
function tasks(u){
  var B = books(u), t = today(), out = [];
  if (!B) return out;
  var reqs = (u.requests || []).filter(function(r){ return !r.file; });
  if (reqs.length === 1){ var r1 = reqs[0];
    out.push({ k: "req:" + r1.id, ic: "i-doc", t: "Your accountant asked for a document", m: r1.doc, late: { txt: "Requested " + ago(r1.at, true), cls: "warn" }, btn: "Upload", rank: 1, fn: function(){ sendReq(r1); },
      story: { h: "Your accountant needs one more document", p: r1.doc + ", for " + r1.form + "." } }); }
  else if (reqs.length > 1) out.push({ k: "req:all", ic: "i-doc", t: "Your accountant asked for " + reqs.length + " documents", m: reqs.map(function(r){ return r.form; }).filter(function(v, i, a){ return a.indexOf(v) === i; }).join(", "), late: { txt: "Requested " + ago(reqs[0].at, true), cls: "warn" }, btn: "See list", rank: 1, fn: openReqs,
      story: { h: "Your accountant needs " + reqs.length + " documents", p: "For " + reqs.map(function(r){ return r.form; }).filter(function(v, i, a){ return a.indexOf(v) === i; }).slice(0, 3).join(", ") + ". Most are a quick photo or a download from your bank." } });
  (u.invoices || []).filter(function(v){ return !v.paid && v.due < t && (!v.reminded || diffDays(t, v.reminded) >= 7); }).sort(function(a, b){ return a.due < b.due ? -1 : 1; }).forEach(function(v){
    var tot = invTotal(v);
    out.push({ k: "inv:" + v.id, ic: "i-alert", t: "Invoice #" + v.id + " is unpaid", m: v.to, amt: tot, late: { txt: lateTxt(v.due), cls: "bad" }, btn: "Remind", rank: 2, fn: function(){ openRemind(v); },
      story: { h: v.to + " has not paid you", p: "Invoice #" + v.id + " for " + baht(tot) + " is " + lateTxt(v.due).replace("late", "late") + ". I have a polite reminder ready to go." } });
  });
  (u.bills || []).filter(function(v){ return !v.paid && diffDays(v.due, t) <= 7; }).sort(function(a, b){ return a.due < b.due ? -1 : 1; }).forEach(function(v){
    var late = v.due < t;
    out.push({ k: "bill:" + v.id, due: v.due, ic: "i-pay", t: "Pay " + v.to, m: v.note || "Bill", amt: v.amount, late: { txt: lateTxt(v.due), cls: late ? "bad" : v.due === t ? "warn" : "" }, btn: "Pay", rank: late ? 2 : 4, fn: function(){ openBill(v); },
      story: { h: late ? "The " + v.to + " bill is overdue" : v.to + " is due " + (v.due === t ? "today" : "soon"), p: baht(v.amount) + ", " + lateTxt(v.due).toLowerCase() + ". Scan the PromptPay code or mark it paid." } });
  });
  var since = addDays(B.asOf, -30);
  u.tx.filter(function(x){ return x.a <= -10000 && x.d >= since && /Stock and supplies|Marketing|Other costs|Utilities/.test(cat(x.t, x.a)) && !(u.rcpt || {})[txid(x)]; })
    .sort(function(a, b){ return a.a - b.a; }).slice(0, 2).forEach(function(x){
      out.push({ k: "rc:" + txid(x), ic: "i-receipt", t: "Receipt missing: " + cap(x.t.toLowerCase()), m: x.t + ", " + nice(x.d), amt: -x.a, late: { txt: "Left your account on " + nice(x.d), cls: "" }, btn: "Upload", rank: 5,
        fn: function(){ openKyc("Receipt", x.t + " · " + baht(-x.a) + ". A photo or PDF of the receipt or tax invoice.", function(meta){ u.rcpt = u.rcpt || {}; u.rcpt[txid(x)] = meta; save(); refresh(); toast(L("Receipt filed", "เก็บใบเสร็จแล้วค่ะ")); }); },
        story: { h: "A receipt is missing", p: baht(-x.a) + " to " + x.t + " on " + nice(x.d) + ". Snap the receipt and I file it." } });
    });
  (u.banks || []).filter(function(b){ return Date.now() - b.at > 7 * 864e5; }).forEach(function(b){
    out.push({ k: "bk:" + b.bank + b.acct, ic: "i-up", t: b.bank + " statement is getting old", m: "Last uploaded " + ago(b.at, true), late: { txt: "Uploaded " + ago(b.at, true), cls: "warn" }, btn: "Upload", rank: 6, fn: function(){ openUpload(b); } });
  });
  moreTasks(u, B, out); proofTasks(u, out);
  return out.sort(function(a, b){ return a.rank - b.rank; });
}
function rowFor(x){
  var r = el("div", "row tk dyn"); r.setAttribute("data-k", x.k);
  r.innerHTML = '<span class="ic"><svg class="i"><use href="#' + x.ic + '"/></svg></span>';
  var rt = el("div", "rt"); rt.appendChild(el("div", "t", x.t));
  var m = el("div", "m"); m.appendChild(el("span", x.late.cls, x.late.txt)); if (x.amt){ var ma = el("span", "ma", " · "); ma.appendChild(el("span", "num", baht(x.amt))); m.appendChild(ma); }
  rt.appendChild(m); r.appendChild(rt);
  if (x.amt) r.appendChild(el("span", "amt num", baht(x.amt)));
  r.appendChild(btn("pill soft act", x.btn, x.fn)); return r;
}
function paintNeeds(u){
  var sec = $(".needB"), setup = $("#b-setuprow"), rev = $("#b-rev"), B = books(u);
  $$(".needB .tk[data-k]:not(#b-rev)").forEach(function(n){ n.remove(); });
  var T = tasks(u), lat = laterBills(u), shown = needsAll ? T.concat(lat) : T.slice(0, 6);
  shown.forEach(function(x){ sec.insertBefore(rowFor(x), setup); });
  var p = B && B.pack, showRev = !!(p && !(u.done["rev:" + p.key]));
  rev.hidden = !showRev; rev.classList.remove("gone", "going"); rev.style.height = "";
  if (p){ $(".rt .t", rev).textContent = p.name + " Review Pack"; $(".rt .m", rev).textContent = "Your month on one page. " + baht(p.kept) + " profit."; }
  var later = lat.length + Math.max(0, T.length - 6);
  var more = $(".needB .more");
  if (!more.getAttribute("role")){ more.setAttribute("role", "button"); more.tabIndex = 0; more.addEventListener("click", function(){ needsAll = !needsAll; paintNeeds(me()); if (!needsAll) $(".needB").scrollIntoView({ block: "start", behavior: "smooth" }); }); more.addEventListener("keydown", function(e){ if (e.key === "Enter" || e.key === " "){ e.preventDefault(); more.click(); } }); }
  more.hidden = !later; more.classList.toggle("open", needsAll);
  if (later) more.firstChild.nodeValue = needsAll ? "Show less" : later + (later === 1 ? " more thing" : " more things") + " coming up this month";
}
var needsAll = false;
function laterBills(u){
  var t = today();
  return (u.bills || []).filter(function(v){ return !v.paid && diffDays(v.due, t) > 7 && diffDays(v.due, t) <= 31; }).sort(function(a, b){ return a.due < b.due ? -1 : 1; }).map(function(v){
    return { k: "later:" + v.id, ic: "i-clock", t: "Pay " + v.to, m: v.note || "Bill", amt: v.amount, late: { txt: lateTxt(v.due), cls: "" }, btn: "View", rank: 9, fn: function(){ openBill(v); } };
  });
}

/* ── home: hero and tiles ── */
function paintHero(u){
  var B = books(u); if (!B) return;
  CASH = B.series.map(function(s){ return s[1]; }); CDAYS = B.series.map(function(s){ return s[0]; }); N = CASH.length; TOTAL = B.cash;
  lo = Math.min.apply(null, CASH); hi = Math.max.apply(null, CASH); if (hi === lo){ hi += 1; lo -= 1; }
  buildSpark(); restDay();
  $(".dB-hero .big").setAttribute("aria-label", money(B.cash) + " baht");
  $("#b-spark").setAttribute("aria-label", "Cash over the last 30 days, from " + baht(CASH[0]) + " to " + baht(TOTAL));
  var F = B.fin.mtd, tiles = [[".mini.t1", "Revenue", F.rev, F.dIn, "vs last month"], [".mini.t2", "Expenses", F.exp, F.dOut, "vs last month"], [".mini.t3", "Profit", F.rev - F.exp, F.d, F.rev ? ((F.rev - F.exp) / F.rev * 100).toFixed(1) + "% margin" : ""]];
  tiles.forEach(function(x){
    var b = $(x[0]); $(".n", b).textContent = baht(x[2]); b.setAttribute("aria-label", x[1] + ", " + money(x[2]) + " baht. Open Finance");
    var d = $(".d", b); d.textContent = ""; if (x[3] != null){ d.insertAdjacentHTML("beforeend", '<svg class="i"' + (x[3] < 0 ? ' style="transform:scaleY(-1)"' : "") + '><use href="#i-trend"/></svg>'); d.appendChild(document.createTextNode(pctTxt(x[3]))); }
    d.appendChild(el("em", "", x[3] == null && x[0] !== ".mini.t3" ? "this month" : x[4])); d.classList.toggle("down", x[3] != null && x[3] < 0);
  });
  $(".snapB .sech span").textContent = MONTH[day(B.asOf).getMonth()] + " so far";
  profitTileFix();
}

/* ── money lists ── */
var FOLD = {};
function foldBtn(open, n, fn){ var b = btn("fold lpad", open ? "Show fewer" : "Show all " + n, fn, "i-chev"); b.setAttribute("aria-expanded", String(open)); if (open) b.classList.add("open"); return b; }
function paintLists(u){
  var L = $$("#b-money .listB"), t = today();
  function fill(sec, title, items, empty, addLabel, addFn){
    sec.textContent = "";
    var tot = items.reduce(function(s, x){ return s + x.amt; }, 0), late = items.filter(function(x){ return x.due < t; }).length;
    var h = el("div", "cardh"); h.appendChild(el("h2", "", title)); h.appendChild(el("span", "tot num", baht(tot)));
    var sub = el("div", "sub", items.length + (items.length === 1 ? " open" : " open")); if (late){ sub.appendChild(document.createTextNode(" · ")); sub.appendChild(el("span", "bad", late + " overdue")); }
    h.appendChild(sub); sec.appendChild(h);
    if (!items.length) sec.appendChild(el("p", "st-p lpad", empty));
    var key = "fold:" + title, open = !!FOLD[key], cut = 4;
    items.forEach(function(x, i){
      if (i >= cut && !open) return;
      var r = el("div", "row"), rt = el("button", "rt rtb"); rt.type = "button"; rt.addEventListener("click", x.open);
      rt.appendChild(el("div", "t", x.name)); var m = el("div", "m"); m.appendChild(el("span", x.due < t ? "bad" : "", lateTxt(x.due))); var ma = el("span", "ma", " · "); ma.appendChild(el("span", "num", baht(x.amt))); m.appendChild(ma); rt.appendChild(m);
      r.appendChild(rt); r.appendChild(el("span", "amt num", baht(x.amt))); r.appendChild(btn("pill soft act", x.btn, x.act)); sec.appendChild(r);
    });
    if (items.length > cut) sec.appendChild(foldBtn(open, items.length, function(){ FOLD[key] = !open; paintLists(u); }));
    var add = btn("alt lpad", "", addFn); add.innerHTML = "<u>" + addLabel + "</u>"; sec.appendChild(add);
  }
  fill(L[0], "Owed to you", (u.invoices || []).filter(function(v){ return !v.paid; }).sort(function(a, b){ return a.due < b.due ? -1 : 1; }).map(function(v){
    return { name: v.to, due: v.due, amt: invTotal(v), btn: v.due < t ? "Remind" : "View", act: function(){ if (v.due < t) openRemind(v); else openInvoice(v); }, open: function(){ openInvoice(v); } };
  }), "No unpaid invoices. Make one and I keep track of it.", "Create an invoice", function(){ startInvoiceFlow(); });
  fill(L[1], "You owe", (u.bills || []).filter(function(v){ return !v.paid; }).sort(function(a, b){ return a.due < b.due ? -1 : 1; }).map(function(v){
    return { name: v.to, due: v.due, amt: v.amount, btn: "Pay", act: function(){ openBill(v); }, open: function(){ openBill(v); } };
  }), "No bills waiting. Add one and I remind you before it is due.", "Add a bill", function(){ startPayFlow(); });
}

/* ── review pack ── */
function paintPack(u){
  var B = books(u), p = B && B.pack, s = $("#b-sheet"); if (!p) return;
  var all = (u.invoices || []).filter(function(v){ return !v.paid && v.due < today(); }).reduce(function(a, v){ return a + invTotal(v); }, 0);
  var miss = tasks(u).filter(function(x){ return x.k.indexOf("rc:") === 0; }).length;
  $("#b-sh-t").textContent = p.name + ", on one page"; $(".shB-sub", s).textContent = coName(u) + " · 1 to " + day(p.to).getDate() + " " + p.name;
  var dd = $$(".shB-n dd", s); dd[0].textContent = baht(p.inc); dd[1].textContent = baht(p.exp); dd[2].textContent = baht(p.kept);
  var li = $$(".shB-l li b", s); li[0].textContent = p.inc ? (p.kept / p.inc * 100).toFixed(1) + "%" : "–"; li[1].textContent = baht(p.tax[0] + p.tax[1]); li[2].textContent = baht(all); li[3].textContent = String(miss);
  $$(".shB-l li span", s)[1].textContent = "Tax to set aside (estimate)";
  $(".shB-ok span", s).textContent = "I've reviewed " + p.name + " and it looks right.";
  packMore(p, s);
}
/* the full month behind the one-pager: every money-in and money-out line, week by week, and the statement itself */
var packOpen = false;
function packMore(p, s){
  var old = $(".pk-more", s); if (old) old.remove(); if (!p.F) return;
  var w = el("div", "pk-more"), F = p.F;
  var t = btn("pk-tog", packOpen ? L("Hide the full month", "ซ่อนรายละเอียดทั้งเดือน") : L("See the full month", "ดูรายละเอียดทั้งเดือน"), function(){ packOpen = !packOpen; packMore(p, s); }, "i-chev");
  t.setAttribute("aria-expanded", String(packOpen)); w.appendChild(t);
  if (packOpen){
    var body = el("div", "pk-body");
    [[L("Revenue", "รายได้"), F.revMix, F.rev], [L("Costs", "ค่าใช้จ่าย"), F.expMix, F.exp]].forEach(function(g){
      var h = el("div", "pk-h"); h.appendChild(el("span", "", g[0])); h.appendChild(el("b", "num", baht(g[2]))); body.appendChild(h);
      g[1].forEach(function(r){ var row = el("div", "pk-r"); row.appendChild(el("span", "", r[0])); row.appendChild(el("em", "num", g[2] ? Math.round(r[1] / g[2] * 100) + "%" : "")); row.appendChild(el("b", "num", baht(r[1]))); body.appendChild(row); });
    });
    var wk = el("div", "pk-wk"), mx = Math.max.apply(null, F.flow.map(function(x){ return Math.max(x[1], x[2]); }).concat([1]));
    var wh = el("div", "pk-h"); wh.appendChild(el("span", "", L("Week by week", "รายสัปดาห์"))); body.appendChild(wh);
    F.flow.forEach(function(x){
      var r = el("div", "pk-wr"); r.appendChild(el("span", "", x[0]));
      var bars = el("div", "pk-bars"), bi = el("i", "in"), bo = el("i", "out"); bi.style.width = (x[1] / mx * 100) + "%"; bo.style.width = (x[2] / mx * 100) + "%"; bars.appendChild(bi); bars.appendChild(bo); r.appendChild(bars);
      r.appendChild(el("b", "num", baht(x[1] - x[2]))); wk.appendChild(r);
    });
    body.appendChild(wk);
    var act = el("div", "pk-act"); plActions(act, F); body.appendChild(act);
    w.appendChild(body);
  }
  var ok = $(".shB-ok", s); ok.parentNode.insertBefore(w, ok);
}
function openSheet(){ var u = me(); packOpen = false; paintPack(u); var s = $("#b-sheet"); $("#b-agree").checked = false; $("#b-approve").disabled = true; s.hidden = false; try { $("#b-shx").focus({ preventScroll: true }); $(".shB-card", s).scrollIntoView({ block: "nearest" }); } catch (e) {} }
function closeSheet(){ $("#b-sheet").hidden = true; }
function approvePack(){ var u = me(), B = books(u); if (!B || !B.pack) return; u.done["rev:" + B.pack.key] = { at: Date.now() }; save(); closeSheet(); collapse($("#b-rev")); setTimeout(function(){ setCount(); }, 400); if (tab === "brief") renderBrief(); toast(L(B.pack.name + " is signed off", "รับรองบัญชีเดือน" + T_(B.pack.name) + "แล้วค่ะ")); }


/* ── invoices ── */
function nextInvNo(u){ var y = new Date().getFullYear(), n = (u.invoices || []).reduce(function(m, v){ var x = String(v.id).match(/(\d+)$/); return x ? Math.max(m, +x[1]) : m; }, 0) + 1; return "INV-" + y + "-" + ("00" + n).slice(-3); }
function newInvoice(pre){
  var u = me(), d = { to: (pre && pre.to) || "", email: "", items: [["", "1", ""]], vat: u.setup.vat !== "No", days: "30" };
  var b = openGS("New invoice", "Create an invoice", "I number it, add VAT if you charge it, and remind you when it is late.");
  var err = el("div", "ferrB"), tot = el("dl", "shB-n"), lines = el("div", "inv-lines");
  function sums(){ var s = d.items.reduce(function(a, it){ return a + (num(it[1]) || 0) * (num(it[2]) || 0); }, 0), v = d.vat ? s * 0.07 : 0; return [s, v, s + v]; }
  function paintTot(){ var s = sums(); tot.innerHTML = ""; [["Subtotal", s[0]], [d.vat ? "VAT 7%" : "No VAT", s[1]], ["Total", s[2]]].forEach(function(x){ var w = el("div"); w.appendChild(el("dt", "", x[0])); w.appendChild(el("dd", "num", baht(x[1]))); tot.appendChild(w); }); }
  function paintLines(){
    lines.textContent = "";
    d.items.forEach(function(it, i){
      var r = el("div", "inv-line");
      r.appendChild(fld(i ? "" : "What for", it[0], { ph: "Catering, 50 guests", on: function(v){ it[0] = v; } }));
      r.appendChild(fld(i ? "" : "Qty", it[1], { mode: "decimal", on: function(v, inp){ inp.value = v.replace(/[^\d.]/g, ""); it[1] = inp.value; paintTot(); } }));
      r.appendChild(fld(i ? "" : "Price each", it[2], { prefix: "฿", mode: "decimal", ph: "0", on: function(v, inp){ inp.value = v.replace(/[^\d.]/g, ""); it[2] = inp.value; paintTot(); } }));
      if (d.items.length > 1){ var x = el("button", "cb-btn rm"); x.type = "button"; x.setAttribute("aria-label", "Remove this line"); x.innerHTML = '<svg class="i"><use href="#i-x"/></svg>'; x.addEventListener("click", function(){ d.items.splice(i, 1); paintLines(); paintTot(); }); r.appendChild(x); }
      lines.appendChild(r);
    });
  }
  var g = el("div", "fgrid");
  var emF, emAuto = true;
  g.appendChild(fld("Customer", d.to, { ph: "Company or person", on: function(v){ d.to = v; err.textContent = ""; var k = knownEmail(u, v); if (emAuto && emF){ d.email = k; $("input", emF).value = k; } } }));
  g.appendChild(emF = fld("Customer email (optional)", d.email, { type: "email", ph: "For sending it", on: function(v){ d.email = v.trim(); emAuto = !d.email; } }));
  b.appendChild(g); paintLines(); b.appendChild(lines);
  var addL = btn("alt", "", function(){ d.items.push(["", "1", ""]); paintLines(); paintTot(); }); addL.innerHTML = "<u>Add a line</u>"; b.appendChild(addL);
  var r1 = el("div", "frow"); r1.appendChild(el("b", "", "Charge VAT (7%)")); r1.appendChild(seg(["Yes", "No"], d.vat ? "Yes" : "No", function(v){ d.vat = v === "Yes"; paintTot(); })); b.appendChild(r1);
  var r2 = el("div", "frow"); r2.appendChild(el("b", "", "Payment due in")); r2.appendChild(seg(["7 days", "15 days", "30 days"], d.days + " days", function(v){ d.days = v.split(" ")[0]; })); b.appendChild(r2);
  paintTot(); b.appendChild(tot); b.appendChild(err);
  b.appendChild(foot(btn("pill soft", "Cancel", closeGS), btn("pill acc", "Create invoice", function(){
    var items = d.items.filter(function(it){ return it[0].trim() || num(it[2]); });
    if (!d.to.trim()) return (err.textContent = "Add who the invoice is for.");
    if (!items.length || items.some(function(it){ return !it[0].trim() || !(num(it[1]) > 0) || !(num(it[2]) > 0); })) return (err.textContent = "Each line needs a description, a quantity and a price.");
    rememberEmail(u, d.to, d.email);
    var v = { id: nextInvNo(u), to: d.to.trim(), email: d.email, issued: today(), due: addDays(today(), +d.days), items: items.map(function(it){ return [it[0].trim(), num(it[1]), num(it[2])]; }), vat: d.vat, paid: "" };
    u.invoices = u.invoices || []; u.invoices.push(v); save(); refresh(); openInvoice(v); toast(L("Invoice " + v.id + " created", "สร้างใบแจ้งหนี้ " + v.id + " แล้วค่ะ"));
  })));
}
function openInvoice(v){
  var u = me(), tot = invTotal(v), sub = Math.round(tot / (v.vat ? 1.07 : 1) * 100) / 100;
  var b = openGS("Invoice " + v.id, v.to, "Issued " + niceY(v.issued) + " · due " + niceY(v.due));
  var n = el("dl", "shB-n"); [["Subtotal", sub], [v.vat ? "VAT 7%" : "No VAT", tot - sub], ["Total", tot]].forEach(function(x){ var w = el("div"); w.appendChild(el("dt", "", x[0])); w.appendChild(el("dd", "num", baht(x[1]))); n.appendChild(w); }); b.appendChild(n);
  var ul = el("ul", "shB-l"); v.items.forEach(function(it){ var li = el("li"); li.appendChild(el("span", "", it[0] + (it[1] !== 1 ? " × " + it[1] : ""))); li.appendChild(el("b", "num", baht(it[1] * it[2]))); ul.appendChild(li); }); b.appendChild(ul);
  b.appendChild(el("p", "st-p" + (v.paid ? " okt" : v.due < today() ? " badt" : ""), v.paid ? "Paid on " + niceY(v.paid) + (v.via === "statement" ? ". I found the payment in your bank statement." : ".") : lateTxt(v.due) + (v.reminded ? ". Reminder sent " + niceY(v.reminded) + "." : ".")));
  var pr = btn("pill soft", "Printable invoice", function(){ printInvoice(v); }, "i-doc");
  if (v.paid && v.via === "hand"){
    if (v.proof) b.appendChild(el("p", "st-p", "Payment slip filed: " + v.proof.name + "."));
    else b.appendChild(btn("pill soft wide", "Upload the payment slip", function(){ proofUp(v, "in"); }, "i-up"));
  }
  var sec = v.paid ? btn("pill soft", "Mark as unpaid", function(){ v.paid = ""; v.via = ""; v.proof = null; save(); refresh(); openInvoice(v); })
    : btn("pill acc", "Mark as paid", function(){ v.paid = today(); v.via = "hand"; v.proof = null; save(); refresh(); openInvoice(v); toast("Marked as paid. Add the payment slip when you can. It waits in Needs you."); });
  b.appendChild(foot(pr, sec));
  if (!v.paid){ var rm = btn("pill soft wide", v.due < today() ? "Send a reminder" : "Send it to the customer", function(){ openRemind(v, v.due >= today()); }, "i-chat"); b.appendChild(rm); }
  var del = btn("alt danger", "Delete this invoice", function(){ if (del.getAttribute("data-arm")){ u.invoices = u.invoices.filter(function(x){ return x !== v; }); save(); refresh(); closeGS(); toast(L("Invoice deleted", "ลบใบแจ้งหนี้แล้วค่ะ")); } else { del.setAttribute("data-arm", "1"); del.textContent = "Tap again to delete"; } });
  b.appendChild(del);
}
function printInvoice(v){
  var TH = lang() === "th", B2 = function(en, th){ return TH ? th + " / " + en : en; }, D = function(s){ return TH && typeof dates === "function" ? dates(s) : s; };
  var u = me(), tot = invTotal(v), sub = Math.round(tot / (v.vat ? 1.07 : 1) * 100) / 100, c = u.company || {};
  var rows = v.items.map(function(it){ return "<tr><td>" + esc(it[0]) + "</td><td class=r>" + esc(it[1]) + "</td><td class=r>" + baht(it[2]) + "</td><td class=r>" + baht(it[1] * it[2]) + "</td></tr>"; }).join("");
  var h = '<!doctype html><html lang="' + (TH ? "th" : "en") + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(v.id) + "</title><style>" +
    "body{font:15px/1.5 system-ui,-apple-system,'Segoe UI',sans-serif;color:#0F1514;margin:0;background:#F4F5F5}main{max-width:760px;margin:24px auto;background:#fff;border-radius:18px;padding:40px}" +
    "h1{font-size:30px;letter-spacing:-.03em;margin:0}.top{display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap}.mute{color:#667270}table{width:100%;border-collapse:collapse;margin:28px 0}" +
    "th,td{text-align:left;padding:10px 6px;border-bottom:1px solid #E2E6E5}th{font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:#667270}.r{text-align:right}.tot td{border:0;padding:6px}.tot .big td{font-size:19px;font-weight:700}" +
    ".bar{display:flex;gap:10px;justify-content:flex-end;max-width:760px;margin:24px auto 0}button{border:0;border-radius:99px;padding:11px 18px;font:700 14px system-ui;background:#0FBFB6;color:#04201D;cursor:pointer}" +
    ".note{font-size:12.5px;color:#667270;margin-top:28px}@media print{body{background:#fff}main{margin:0;padding:0}.bar{display:none}}</style></head><body>" +
    '<div class="bar"><button onclick="print()">' + (TH ? "พิมพ์หรือบันทึกเป็น PDF" : "Print or save as PDF") + '</button></div><main><div class="top"><div><h1>' + (v.vat ? B2("Tax invoice", "ใบกำกับภาษี") : B2("Invoice", "ใบแจ้งหนี้")) + '</h1><div class="mute">' + esc(v.id) + "</div></div><div><b>" + esc(coName(u)) + "</b><br>" +
    (c.addr ? esc(c.addr) + "<br>" : "") + (c.taxid ? B2("Tax ID", "เลขประจำตัวผู้เสียภาษี") + " " + esc(c.taxid) : "") + "</div></div>" +
    '<div class="top" style="margin-top:26px"><div><div class="mute">' + B2("Bill to", "ลูกค้า") + '</div><b>' + esc(v.to) + "</b>" + (v.email ? "<br>" + esc(v.email) : "") + '</div><div><div class="mute">' + B2("Issued", "วันที่ออก") + '</div>' + D(niceY(v.issued)) + '<div class="mute" style="margin-top:6px">' + B2("Due", "ครบกำหนด") + '</div>' + D(niceY(v.due)) + "</div></div>" +
    "<table><tr><th>" + B2("Description", "รายการ") + "</th><th class=r>" + B2("Qty", "จำนวน") + "</th><th class=r>" + B2("Price", "ราคา") + "</th><th class=r>" + B2("Amount", "จำนวนเงิน") + "</th></tr>" + rows + "</table>" +
    '<table class="tot"><tr><td class=r>' + B2("Subtotal", "รวมก่อน VAT") + '</td><td class=r style="width:160px">' + baht(sub) + "</td></tr><tr><td class=r>" + (v.vat ? B2("VAT 7%", "ภาษีมูลค่าเพิ่ม 7%") : B2("No VAT", "ไม่มี VAT")) + "</td><td class=r>" + baht(tot - sub) + '</td></tr><tr class="big"><td class=r>' + B2("Total", "รวมทั้งสิ้น") + '</td><td class=r>' + baht(tot) + "</td></tr></table>" +
    (v.paid ? "<p><b>" + (TH ? "ชำระแล้วเมื่อ " + D(niceY(v.paid)) : "Paid on " + niceY(v.paid) + ".") + "</b></p>" : "") + '<p class="note">' + (TH ? "จัดทำด้วยธุระเกิร์ล (เวอร์ชันทดสอบ)" : "Made with ThuraGirl (test build).") + '</p></main></body></html>';
  var url = URL.createObjectURL(new Blob([h], { type: "text/html" })), w = window.open(url, "_blank");
  if (!w){ var a = document.createElement("a"); a.href = url; a.download = v.id + ".html"; document.body.appendChild(a); a.click(); a.remove(); toast("Saved the invoice as a file"); }
  setTimeout(function(){ URL.revokeObjectURL(url); }, 60000);
}

/* ── reminders: written for the owner to send from their own email or chat ── */
function knownEmail(u, name){
  var k = String(name || "").trim().toLowerCase(); if (!k) return "";
  if (u.cmail && u.cmail[k]) return u.cmail[k];
  var hit = (u.invoices || []).slice().reverse().filter(function(x){ return x.email && String(x.to).trim().toLowerCase() === k; })[0];
  return hit ? hit.email : "";
}
function rememberEmail(u, name, email){ var k = String(name || "").trim().toLowerCase(); if (!k || !/^\S+@\S+\.\S+$/.test(email || "")) return; u.cmail = u.cmail || {}; u.cmail[k] = email; }
function openRemind(v, initial){
  var u = me(), tot = invTotal(v), sign = "\n" + (u.name || "") + "\n" + coName(u);
  var dd = day(v.due), thD = dd.getDate() + " " + mth(MONTH[dd.getMonth()]) + " " + (dd.getFullYear() + 543);
  var msg = initial ? L("Hello " + v.to + ",\n\nPlease find invoice " + v.id + " for " + baht(tot) + ", due on " + niceY(v.due) + ".\n\nThank you," + sign, "เรียน " + v.to + "\n\nขอส่งใบแจ้งหนี้เลขที่ " + v.id + " ยอด " + baht(tot) + " ครบกำหนดชำระวันที่ " + thD + "\n\nขอบคุณ" + sign)
    : L("Hello " + v.to + ",\n\nA friendly reminder that invoice " + v.id + " for " + baht(tot) + " was due on " + niceY(v.due) + ". If you have already paid, thank you, and please ignore this message.\n\nKind regards," + sign, "เรียน " + v.to + "\n\nขอเรียนแจ้งว่าใบแจ้งหนี้เลขที่ " + v.id + " ยอด " + baht(tot) + " ครบกำหนดชำระเมื่อวันที่ " + thD + " หากชำระแล้ว ขอบคุณ และขออภัยหากข้อความนี้ซ้ำซ้อน\n\nขอแสดงความนับถือ" + sign);
  var b = openGS(initial ? "Send invoice" : "Reminder", v.to, "Invoice " + v.id + " · " + baht(tot) + " · " + lateTxt(v.due));
  /* suggest the address I already know for this customer, from contacts or an earlier invoice */
  var known = knownEmail(u, v.to), sug = !v.email && known;
  if (sug) v.email = known;
  var em = fld("Send to", v.email, { type: "email", ph: "customer@example.com", on: function(x){ v.email = x.trim(); rememberEmail(u, v.to, v.email); save(); hint.hidden = true; } }); b.appendChild(em);
  var hint = el("p", "em-hint", sug ? L("Suggested from your contacts. Change it if it should go to someone else.", "แนะนำจากรายชื่อติดต่อของคุณ แก้ได้ถ้าต้องส่งให้คนอื่น") : !v.email ? L("No email for " + v.to + " yet. Add it once and I remember it for next time.", "ยังไม่มีอีเมลของ " + v.to + " ใส่ครั้งเดียว ครั้งหน้าจะจำไว้ให้ค่ะ") : "");
  hint.hidden = !hint.textContent; hint.setAttribute("data-noi18n", ""); b.appendChild(hint);
  var ta = fld("Message", msg, { area: 1, wide: 1 }); $("textarea", ta).rows = 8; b.appendChild(ta);
  function done(how){ if (!initial){ v.reminded = today(); } else v.sent = today(); save(); refresh(); closeGS(); toast(how); }
  var mail = btn("pill acc", "Email it", function(){
    var t = $("textarea", ta).value; location.href = "mailto:" + encodeURIComponent(v.email || "") + "?subject=" + encodeURIComponent((initial ? "Invoice " : "Reminder: invoice ") + v.id + " from " + coName(u)) + "&body=" + encodeURIComponent(t);
    done(L("Opened your email app", "เปิดแอปอีเมลให้แล้วค่ะ"));
  }, "i-chat");
  var copy = btn("pill soft", "Copy message", function(){
    var t = $("textarea", ta).value;
    function ok(){
      if (!initial) v.reminded = today(); else v.sent = today(); save();
      $("#gs").setAttribute("data-dirty", "1"); copy.classList.add("copied"); copy.innerHTML = '<svg class="i"><use href="#i-check"/></svg>'; copy.appendChild(document.createTextNode("Copied"));
      clearTimeout(copy._t); copy._t = setTimeout(function(){ copy.classList.remove("copied"); copy.textContent = "Copy message"; }, 2200);
    }
    function legacy(){ var x = $("textarea", ta); x.focus(); x.select(); try { if (document.execCommand("copy")) return ok(); } catch (e) {} toast(L("Select the text and copy it", "เลือกข้อความแล้วกดคัดลอกนะคะ")); }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(ok, legacy); else legacy();
  });
  b.appendChild(foot(copy, mail));
  if (navigator.share){ b.appendChild(btn("pill soft wide", "Share to LINE or another app", function(){ navigator.share({ title: "Invoice " + v.id, text: $("textarea", ta).value }).then(function(){ done(L("Shared", "แชร์แล้วค่ะ")); }, function(){}); })); }
  b.appendChild(el("p", "tnote", "In the full app I send this for you. Here it goes out from your own email or chat app."));
}

/* ── bills and paying them ── */
function newBill(pre){
  var u = me(), d = { to: "", amount: "", due: today(), pp: "", note: "" };
  var b = openGS("Pay", "Pay someone", "Add the bill. With a PromptPay ID I make a QR code you can scan in any Thai banking app.");
  var err = el("div", "ferrB"), g = el("div", "fgrid");
  g.appendChild(fld("Pay to", d.to, { ph: "Supplier or person", on: function(v){ d.to = v; err.textContent = ""; } }));
  g.appendChild(fld("Amount", d.amount, { prefix: "฿", mode: "decimal", ph: "0", on: function(v, inp){ inp.value = v.replace(/[^\d.]/g, ""); d.amount = inp.value; } }));
  g.appendChild(fld("Due", d.due, { type: "date", required: 1, quick: [["Today", 0], ["In 7 days", 7], ["In 15 days", 15], ["In 30 days", 30]], on: function(v){ d.due = v; } }));
  g.appendChild(fld("PromptPay ID (optional)", d.pp, { mode: "numeric", max: 13, ph: "Phone or tax ID", on: function(v, inp){ inp.value = v.replace(/\D/g, ""); d.pp = inp.value; return d.pp && !(d.pp.length === 10 || d.pp.length === 13) ? "A 10-digit phone number or a 13-digit ID" : ""; } }));
  g.appendChild(fld("Note (optional)", d.note, { wide: 1, ph: "Invoice number, what it is for", on: function(v){ d.note = v; } }));
  b.appendChild(g); b.appendChild(err);
  b.appendChild(foot(btn("pill soft", "Cancel", closeGS), btn("pill acc", "Save bill", function(){
    if (!d.to.trim()) return (err.textContent = "Add who you are paying.");
    if (!(num(d.amount) > 0)) return (err.textContent = "Add the amount.");
    if (!d.due) return (err.textContent = "Add the due date.");
    if (d.pp && !(d.pp.length === 10 || d.pp.length === 13)) return (err.textContent = "Check the PromptPay ID.");
    var v = { id: "b" + Date.now().toString(36), to: d.to.trim(), amount: num(d.amount), due: d.due, pp: d.pp, note: d.note.trim(), paid: "" };
    u.bills = u.bills || []; u.bills.push(v); save(); refresh(); openBill(v); toast(L("Bill saved", "บันทึกบิลแล้วค่ะ"));
  })));
}
function openBill(v){
  var u = me(), b = openGS("Bill", v.to, baht(v.amount) + " · " + (v.paid ? "paid " + niceY(v.paid) : lateTxt(v.due)) + (v.note ? " · " + v.note : ""));
  var qr = el("div", "qrbox");
  function paintQr(){
    qr.textContent = "";
    if (!v.pp){ qr.appendChild(el("p", "st-p", "Add the supplier's PromptPay ID and I make a QR code with the amount filled in.")); return; }
    var pl = promptPay(v.pp, v.amount); if (!pl){ qr.appendChild(el("p", "ferrB", "That PromptPay ID does not look right.")); return; }
    var box = el("div", "qr"); box.appendChild(el("span", "st-p", "Making the code…")); qr.appendChild(box);
    qrSvg(pl).then(function(svg){ box.innerHTML = svg; }, function(){ box.textContent = "The QR code could not load. Check your connection."; });
    qr.appendChild(el("p", "st-p", "Scan with any Thai banking app. PromptPay " + v.pp + ", " + baht(v.amount) + "."));
  }
  if (!v.paid){
    b.appendChild(fld("PromptPay ID", v.pp, { mode: "numeric", max: 13, ph: "Phone or tax ID", on: function(x, inp){ inp.value = x.replace(/\D/g, ""); if (inp.value.length === 10 || inp.value.length === 13){ v.pp = inp.value; save(); paintQr(); return ""; } if (!inp.value){ v.pp = ""; save(); paintQr(); } return inp.value ? "A 10-digit phone number or a 13-digit ID" : ""; } }));
    paintQr(); b.appendChild(qr);
    b.appendChild(foot(btn("pill soft", "Close", closeGS), btn("pill acc", "Mark as paid", function(){ v.paid = today(); v.via = "hand"; v.proof = null; save(); refresh(); closeGS(); toast(L(v.to + " marked as paid. Add the transfer slip when you can. It waits in Needs you.", "จ่าย " + T_(v.to) + " แล้ว\nเพิ่มสลิปโอนเงินได้เมื่อสะดวก รายการนี้รออยู่ในหัวข้อรอคุณอยู่ค่ะ")); })));
  } else {
    b.appendChild(el("p", "st-p okt", "Paid on " + niceY(v.paid) + (v.via === "statement" ? ". I found it in your bank statement." : ".")));
    if (v.via === "hand"){ if (v.proof) b.appendChild(el("p", "st-p", "Transfer slip filed: " + v.proof.name + ".")); else b.appendChild(btn("pill soft wide", "Upload the transfer slip", function(){ proofUp(v, "out"); }, "i-up")); }
    b.appendChild(foot(btn("pill soft", "Mark as unpaid", function(){ v.paid = ""; v.via = ""; v.proof = null; save(); refresh(); openBill(v); })));
  }
  var del = btn("alt danger", "Delete this bill", function(){ if (del.getAttribute("data-arm")){ u.bills = u.bills.filter(function(x){ return x !== v; }); save(); refresh(); closeGS(); toast(L("Bill deleted", "ลบบิลแล้วค่ะ")); } else { del.setAttribute("data-arm", "1"); del.textContent = "Tap again to delete"; } });
  b.appendChild(del);
}

/* ── receipts and other files dropped into the chat ── */
function fileReceipt(f){
  var u = me(), meta = { name: f.name, size: f.size, at: Date.now() };
  var open = tasks(u).filter(function(x){ return x.k.indexOf("rc:") === 0; })[0];
  u.rcpt = u.rcpt || {};
  if (open){ u.rcpt[open.k.slice(3)] = meta; save(); refresh(); return "Got it. I filed " + f.name + " as the receipt for " + open.m + "."; }
  u.rcpt["file:" + Date.now()] = meta; save(); refresh(); return "Got it. I saved " + f.name + " with your receipts.";
}

/* ── ThuraGirl answers from the books ── */
function span(u, a, b){ return accSum(u, a, b, docLinks(u)); }
function whichMonth(t, asOf){
  var A = day(asOf), y = A.getFullYear(), m = -1;
  if (/last month|previous month|เดือนที่แล้ว|เดือนก่อน/.test(t)) m = A.getMonth() - 1;
  else if (/this month|เดือนนี้/.test(t)) m = A.getMonth();
  else MONTH.forEach(function(n, i){ if (new RegExp("\\b(" + n.toLowerCase() + "|" + MON3[i] + ")\\b").test(t)) m = i; });
  if (m < 0) return null;
  if (m > A.getMonth()) y -= 1; if (m < 0){ m += 12; y -= 1; }
  var a = iso(new Date(y, m, 1)), b = iso(new Date(y, m + 1, 0)); if (b > asOf) b = asOf;
  return { a: a, b: b, name: MONTH[m], partial: b === asOf && day(asOf).getDate() < new Date(y, m + 1, 0).getDate() };
}
var CATWORDS = [[/wage|salar|payroll|staff|ค่าจ้าง|เงินเดือน|พนักงาน/, "Wages"], [/rent|landlord|ค่าเช่า/, "Rent"], [/marketing|ads?\b|advert|facebook|การตลาด|โฆษณา/, "Marketing"], [/stock|ingredient|supplies|makro|food cost|supplier|วัตถุดิบ|สต็อก/, "Stock and supplies"],
  [/utilit|electric|water|internet|power|ค่าน้ำ|ค่าไฟ|อินเทอร์เน็ต/, "Utilities"], [/tax|vat|sso|social security|ประกันสังคม/, "Tax and social security"], [/fee|bank charge|ค่าธรรมเนียม/, "Bank fees"]];
function brain(q){
  var u = me(), t = q.toLowerCase(), B = books(u), T = today();
  if (/^(hi|hello|hey|สวัสดี)/.test(t)) return "Hello " + first(u) + ". Ask me about your cash, a month, who owes you, your bills or where the money goes.";
  if (/(create|make|new|send|write|ทำ|สร้าง).*(invoice|bill to|ใบแจ้งหนี้)|^invoice/.test(t)){ setTimeout(function(){ startInvoiceFlow(); }, 300); return "Opening a new invoice for you."; }
  if (/upload|statement|import/.test(t) && !/p&l|profit/.test(t)){ setTimeout(function(){ openUpload(); }, 300); return "Opening the statement upload. CSV and Excel files work best."; }
  if (!B) return "I don't have any numbers yet. Upload a bank statement, or try the sample, and I can answer that.";
  var F = B.fin.mtd, mName = MONTH[day(B.asOf).getMonth()];
  var openInv = (u.invoices || []).filter(function(v){ return !v.paid; }), lateInv = openInv.filter(function(v){ return v.due < T; });
  var openBills = (u.bills || []).filter(function(v){ return !v.paid; }), lateBills = openBills.filter(function(v){ return v.due < T; });
  if (/^(pay|i want to pay|make a payment)/.test(t)){ setTimeout(function(){ payPick(); }, 300); return "Here are the bills I have. Pick one, or add a new one."; }
  if (/who owes|owes me|owed to me|receivable|unpaid invoice|outstanding invoice/.test(t)){
    if (!openInv.length) return "Nobody owes you anything right now. Every invoice is paid.";
    return openInv.length + (openInv.length === 1 ? " invoice is" : " invoices are") + " open, " + baht(openInv.reduce(function(s, v){ return s + invTotal(v); }, 0)) + " in total." +
      (lateInv.length ? " Late: " + lateInv.map(function(v){ return v.to + " (" + baht(invTotal(v)) + ", " + lateTxt(v.due) + ")"; }).join(", ") + ". Open one in Finance and tap Remind." : " None are late yet.");
  }
  if (/overdue|late|behind/.test(t)){
    var L = lateInv.map(function(v){ return "invoice #" + v.id + " from " + v.to + " (" + baht(invTotal(v)) + ", " + lateTxt(v.due) + ")"; }).concat(lateBills.map(function(v){ return "your " + v.to + " bill (" + baht(v.amount) + ", " + lateTxt(v.due) + ")"; }));
    return L.length ? (L.length === 1 ? "One thing is overdue: " : L.length + " things are overdue: ") + L.join("; ") + "." : "Nothing is overdue. Well done.";
  }
  if (/bill|i owe|do i owe|payable|due soon|upcoming/.test(t)){
    if (!openBills.length) return "No bills are waiting. Add one with Pay and I remind you before it is due.";
    return "You have " + openBills.length + (openBills.length === 1 ? " bill" : " bills") + " to pay, " + baht(openBills.reduce(function(s, v){ return s + v.amount; }, 0)) + " in total. Next: " +
      openBills.sort(function(a, b){ return a.due < b.due ? -1 : 1; }).slice(0, 3).map(function(v){ return v.to + " " + baht(v.amount) + " (" + lateTxt(v.due).toLowerCase() + ")"; }).join(", ") + ".";
  }
  if (/vat|tax|set aside|pp\.?30/.test(t)){
    var x = F.tax; return "For " + mName + " so far I would set aside " + baht(x[0] + x[1] + x[2]) + ": VAT " + baht(x[0]) + (u.setup.vat === "No" ? " (you said you are not VAT registered)" : "") + ", withholding " + baht(x[1]) + ", and " + baht(x[2]) + " towards company tax. These are estimates from your statements, not a filing.";
  }
  var wm = whichMonth(t, B.asOf);
  if (/\bstock\b|inventory|สต็อก|สินค้าคงเหลือ/.test(t)){
    var r6 = wm || { a: B.fin.mtd.from, b: B.asOf, name: mName + " so far" }, s6 = span(u, r6.a, r6.b), sc = stockAt(u, r6.b);
    return "Stock bought in " + r6.name + ": " + baht(s6.buys || 0) + ". Cost of goods sold: " + baht(s6.cogs || 0) + ". " + (sc ? "Last stock count: " + baht(sc.v) + " on " + nice(sc.d) + "." : "No stock count yet.");
  }
  var cw = CATWORDS.filter(function(c){ return c[0].test(t); })[0];
  if (cw && /how much|spend|spent|cost|pay|paid|on /.test(t) || cw && !/profit|p&l/.test(t)){
    var r = wm || { a: B.fin.mtd.from, b: B.asOf, name: mName + " so far" }, s = span(u, r.a, r.b), v = s.cats[cw[1]] || 0;
    return v ? cw[1] + " in " + r.name + ": " + baht(v) + ", " + (s.exp ? Math.round(v / s.exp * 100) : 0) + "% of all costs." : "I don't see any " + cw[1].toLowerCase() + " in " + r.name + ".";
  }
  if (/where.*(go|went)|spend|spent|expens|cost|money out/.test(t)){
    var r2 = wm || { a: B.fin.mtd.from, b: B.asOf, name: mName + " so far" }, s2 = span(u, r2.a, r2.b), top = Object.keys(s2.cats).filter(function(c){ return !isIncCat(c); }).sort(function(a, b){ return s2.cats[b] - s2.cats[a]; });
    return "Costs in " + r2.name + ": " + baht(s2.exp) + ". The biggest: " + top.slice(0, 4).map(function(c){ return c.toLowerCase() + " " + baht(s2.cats[c]) + " (" + Math.round(s2.cats[c] / s2.exp * 100) + "%)"; }).join(", ") + ".";
  }
  if (/come from|revenue|sales|income|earn|money in|customers?/.test(t)){
    var r3 = wm || { a: B.fin.mtd.from, b: B.asOf, name: mName + " so far" }, s3 = span(u, r3.a, r3.b), tops = Object.keys(s3.cats).filter(function(c){ return isIncCat(c); }).sort(function(a, b){ return s3.cats[b] - s3.cats[a]; });
    return baht(s3.inc) + " came in during " + r3.name + ": " + tops.slice(0, 4).map(function(c){ return c.toLowerCase().replace(/\bqr\b/, "QR") + " " + baht(s3.cats[c]); }).join(", ") + ".";
  }
  if (/p&l|profit and loss|income statement|full p/.test(t)){
    var r4 = wm || { a: B.fin.mtd.from, b: B.asOf, name: mName + " so far" }, s4 = span(u, r4.a, r4.b), lines = ["Profit and loss, " + r4.name + " (accrual basis)", "Revenue " + baht(s4.inc)];
    Object.keys(s4.cats).filter(function(c){ return !isIncCat(c); }).sort(function(a, b){ return s4.cats[b] - s4.cats[a]; }).forEach(function(c){ lines.push("  " + c + " " + baht(s4.cats[c])); });
    lines.push("Costs " + baht(s4.exp)); lines.push((s4.kept >= 0 ? "Profit " : "Loss ") + baht(Math.abs(s4.kept)) + (s4.inc ? ", a " + (s4.kept / s4.inc * 100).toFixed(1) + "% margin" : ""));
    return lines.join("\n");
  }
  if (wm || /how was|how did|profit|month|quarter|year|doing|perform/.test(t)){
    var r5 = wm || { a: B.fin.mtd.from, b: B.asOf, name: mName + " so far" };
    if (/quarter/.test(t)){ var Q = B.fin.qtd; return "This quarter so far: revenue " + baht(Q.rev) + ", costs " + baht(Q.exp) + ", profit " + baht(Q.rev - Q.exp) + (Q.prevKept != null ? ", against " + baht(Q.prevKept) + " at the same point last quarter." : "."); }
    if (/year/.test(t)){ var Y = B.fin.ytd; return "This year so far (since your statements start on " + nice(B.first) + "): revenue " + baht(Y.rev) + ", costs " + baht(Y.exp) + ", profit " + baht(Y.rev - Y.exp) + "."; }
    var s5 = span(u, r5.a, r5.b); if (!s5.n) return "I don't have statements for " + r5.name + ". They start on " + niceY(B.first) + ".";
    var big = Object.keys(s5.cats).filter(function(c){ return !isIncCat(c); }).sort(function(a, b){ return s5.cats[b] - s5.cats[a]; })[0];
    return r5.name + ": revenue " + baht(s5.inc) + " and costs " + baht(s5.exp) + ". " + (s5.kept >= 0 ? "Profit " + baht(s5.kept) : "A loss of " + baht(-s5.kept)) + (s5.inc ? ", a " + (s5.kept / s5.inc * 100).toFixed(1) + "% margin" : "") + "." + (big ? " The biggest cost was " + big.toLowerCase() + " at " + baht(s5.cats[big]) + "." : "");
  }
  if (/cash|bank|balance|money|how much do i have/.test(t)){
    var low = B.series.reduce(function(m, s){ return s[1] < m[1] ? s : m; }, B.series[0]);
    return "Cash is " + baht(B.cash) + " across " + u.banks.length + (u.banks.length === 1 ? " account" : " accounts") + ", as of " + nice(B.asOf) + "." + (B.cashD != null ? " That is " + (B.cashD >= 0 ? "up " : "down ") + pctTxt(B.cashD) + " since the start of " + mName + "." : "") + " The lowest point in the last 30 days was " + baht(low[1]) + " on " + nice(low[0]) + ".";
  }
  if (/receipt/.test(t)){ var n = Object.keys(u.rcpt || {}).length, miss = tasks(u).filter(function(x){ return x.k.indexOf("rc:") === 0; }).length; return n + (n === 1 ? " receipt is" : " receipts are") + " filed." + (miss ? " " + miss + " large payments still need one. Tap + to add a photo." : ""); }
  if (/help|what can you|how do/.test(t)) return "I read your bank statements and keep your books. Ask me things like \"How was " + (B.pack ? B.pack.name : mName) + "?\", \"Where did the money go?\", \"Who owes me money?\", \"How much did I spend on wages?\" or \"Show the full P&L\". I can also make an invoice or a payment.";
  return "I'm not sure about that one yet. In this test build I answer from your statements, invoices and bills. Try \"How's my cash?\", \"What's overdue?\" or \"Where did the money go?\"";
}

/* ── chat: send, suggestions, + and the mic ── */
var chat = { timer: 0, rec: null, on: false };
function ask(q){
  q = (q || "").trim(); if (!q) return;
  if (chat.flow){ $("#b-in").value = ""; $("#b-send").disabled = true; return flowAnswer(q); }
  var inp = $("#b-in"), pop = $("#b-pop"); inp.value = ""; $("#b-send").disabled = true; $("#b-sug").hidden = true; pop.hidden = false; $("#b-me").textContent = q;
  var r = $("#b-reply"); r.innerHTML = '<span class="dotsT" aria-label="ThuraGirl is typing"><i></i><i></i><i></i></span>';
  popOpts([]); var cq = chQuery(q); clearTimeout(chat.timer); chat.timer = setTimeout(function(){ if (cq) chAnswer(q, cq); else r.textContent = brain(q); }, calm ? 0 : 650);
}
function say(me2, reply){ var pop = $("#b-pop"); pop.hidden = false; $("#b-sug").hidden = true; $("#b-me").textContent = me2; $("#b-reply").textContent = reply; }
function chips(){
  var u = me(), B = books(u), last = B && B.pack ? B.pack.name : "this month";
  return tab === "money" ? ["Who owes me money?", "Where did the money go?", "Show the full P&L"] : ["What's overdue?", "How was " + last + "?", "How's my cash?"];
}
function micToggle(){
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition, mic = $("#b-mic"), inp = $("#b-in");
  if (!SR){ toast("Voice input doesn't work in this browser. Try Chrome, Edge or Safari."); return; }
  if (chat.on && chat.rec){ chat.rec.stop(); return; }
  var r = new SR(), got = "";
  r.lang = lang() === "th" ? "th-TH" : "en-US"; r.interimResults = true; r.continuous = false;
  r.onstart = function(){ chat.on = true; mic.classList.add("rec"); mic.setAttribute("aria-pressed", "true"); inp.placeholder = L("Listening…", "กำลังฟัง…"); };
  r.onresult = function(ev){ var s = ""; for (var i = 0; i < ev.results.length; i++) s += ev.results[i][0].transcript; inp.value = s; $("#b-send").disabled = !s.trim(); if (ev.results[ev.results.length - 1].isFinal) got = s; };
  r.onerror = function(ev){ if (ev.error === "not-allowed" || ev.error === "service-not-allowed") toast("Microphone access is blocked. Allow it for this site to talk to me."); else if (ev.error === "no-speech") toast("I didn't hear anything. Tap the mic and try again."); else if (ev.error !== "aborted") toast(L("Voice input stopped. Tap the mic to try again.", "การรับเสียงหยุดไป แตะไมค์เพื่อลองอีกครั้ง")); };
  r.onend = function(){ chat.on = false; mic.classList.remove("rec"); mic.setAttribute("aria-pressed", "false"); inp.placeholder = L("Ask ThuraGirl", "ถามธุระเกิร์ล"); if (got.trim()) ask(got); };
  chat.rec = r; try { r.start(); } catch (e) { toast("Voice input could not start."); }
}
function chatFile(f){ anyUpload(f); }

/* ── settings: your data ── */
var dataArmed = false;
function dataCard(u, root){
  var c = card("Your data");
  c.appendChild(el("p", "st-p", u.tx && u.tx.length ? L(u.tx.length + " bank lines from " + u.banks.length + (u.banks.length === 1 ? " account" : " accounts") + ", " + (u.invoices || []).length + " invoices, " + (u.bills || []).length + " bills and " + Object.keys(u.rcpt || {}).length + " receipts are saved in this browser.", "รายการเดินบัญชี " + u.tx.length + " รายการจาก " + u.banks.length + " บัญชี ใบแจ้งหนี้ " + (u.invoices || []).length + " ใบ บิล " + (u.bills || []).length + " ใบ และใบเสร็จ " + Object.keys(u.rcpt || {}).length + " ใบ บันทึกอยู่ในเบราว์เซอร์นี้") : "Nothing is loaded yet. Upload a statement or try the sample."));
  var r = el("div", "chips");
  r.appendChild(btn("pill soft act", "Download a copy", function(){
    var copy = JSON.parse(JSON.stringify(u)); delete copy.salt; delete copy.hash;
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(copy, null, 2)], { type: "application/json" })); a.download = "thuragirl-" + today() + ".json"; document.body.appendChild(a); a.click(); a.remove();
  }));
  if (!u.tx || !u.tx.length) r.appendChild(btn("pill soft act", "Load the sample", function(){ useSample(); }));
  else r.appendChild(btn("pill soft act danger", dataArmed ? L("Tap again to clear", "แตะอีกครั้งเพื่อล้าง") : L("Clear statements and invoices", "ล้างรายการเดินบัญชีและใบแจ้งหนี้"), function(){
    if (!dataArmed){ dataArmed = true; renderSettings(); return; }
    dataArmed = false; u.tx = []; u.banks = []; u.invoices = []; u.bills = []; u.rcpt = {}; u.done = {}; u.hasData = false; u.matched = 0; u.sample = false; save(); BK_CACHE.key = ""; renderSettings(); toast("Cleared");
  }));
  c.appendChild(r); root.appendChild(c);
}

/* ── proof of payment, asked for after a hand-marked payment ── */
function proofUp(v, kind){
  closeGS();
  openKyc(kind === "in" ? "Payment slip" : "Transfer slip", (kind === "in" ? "From " + v.to + ", invoice " + v.id : "To " + v.to) + ". A photo or PDF of the slip or bank notification.", function(meta){ v.proof = meta; save(); refresh(); toast(kind === "in" ? "Payment slip filed" : "Transfer slip filed"); });
}
function proofTasks(u, out){
  (u.invoices || []).filter(function(v){ return v.paid && v.via === "hand" && !v.proof; }).forEach(function(v){
    out.push({ k: "pf:" + v.id, ic: "i-receipt", t: "Add the payment slip from " + v.to, m: "Invoice #" + v.id, amt: invTotal(v), late: { txt: "Marked paid " + nice(v.paid), cls: "" }, btn: "Upload", rank: 3, fn: function(){ proofUp(v, "in"); },
      story: { h: "Add the payment slip from " + v.to, p: "You marked invoice #" + v.id + " as paid. A photo of the slip keeps the books audit-ready." } });
  });
  (u.bills || []).filter(function(v){ return v.paid && v.via === "hand" && !v.proof; }).forEach(function(v){
    out.push({ k: "pf:" + v.id, ic: "i-receipt", t: "Add the transfer slip for " + v.to, m: v.note || "Bill", amt: v.amount, late: { txt: "Marked paid " + nice(v.paid), cls: "" }, btn: "Upload", rank: 3, fn: function(){ proofUp(v, "out"); },
      story: { h: "Add the transfer slip for " + v.to, p: "You marked the " + v.to + " bill as paid. A photo of the slip keeps the books audit-ready." } });
  });
}
/* ── extra line icons, same 1.5px stroke as the sprite ── */
(function(){
  var s = $("#i-x"); if (!s || $("#i-cal")) return;
  s.parentNode.insertAdjacentHTML("beforeend",
    '<symbol id="i-cal" viewBox="0 0 24 24"><rect x="4" y="5.5" width="16" height="14.5" rx="3"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/></symbol>' +
    '<symbol id="i-face" viewBox="0 0 24 24"><path d="M4 8.5V6.5A2.5 2.5 0 0 1 6.5 4h2M15.5 4h2A2.5 2.5 0 0 1 20 6.5v2M20 15.5v2a2.5 2.5 0 0 1-2.5 2.5h-2M8.5 20h-2A2.5 2.5 0 0 1 4 17.5v-2"/><path d="M9 9.5v1M15 9.5v1M12 9.5v3.5h-1M9.5 16a3.5 3.5 0 0 0 5 0"/></symbol>' +
    '<symbol id="i-link" viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></symbol>' +
    '<symbol id="i-users" viewBox="0 0 24 24"><circle cx="9" cy="8.5" r="3.5"/><path d="M3 19.5a6 6 0 0 1 12 0M16 5.2a3.5 3.5 0 0 1 0 6.6M18 14.2a6 6 0 0 1 3 5.3"/></symbol>' +
    '<symbol id="i-folder" viewBox="0 0 24 24"><path d="M3.5 7.5A2.5 2.5 0 0 1 6 5h3.5l2 2.5H18a2.5 2.5 0 0 1 2.5 2.5v7.5A2.5 2.5 0 0 1 18 20H6a2.5 2.5 0 0 1-2.5-2.5z"/></symbol>' +
    '<symbol id="i-bell" viewBox="0 0 24 24"><path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 2h-14z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></symbol>');
})();

/* ── a calendar that replaces the browser's date box ── */
var DP_WD = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
function dateUI(inp, o){
  inp.type = "text"; inp.hidden = true; inp.tabIndex = -1;
  var box = inp.parentNode, lab = box.parentNode, b = el("button", "dp-btn"), pop = null;
  b.type = "button"; b.setAttribute("aria-haspopup", "dialog"); b.setAttribute("aria-expanded", "false");
  function show(){ b.innerHTML = '<svg class="i"><use href="#i-cal"/></svg>'; b.appendChild(el("span", inp.value ? "" : "ph", inp.value ? (lang() === "th" ? dates(niceY(inp.value)) : niceY(inp.value)) : (o.ph || L("Choose a date", "เลือกวันที่")))); }
  function close(){ if (!pop) return; pop.remove(); pop = null; document.removeEventListener("mousedown", outside, true); document.removeEventListener("keydown", esc2, true); b.setAttribute("aria-expanded", "false"); }
  function outside(ev){ if (pop && !pop.contains(ev.target) && !b.contains(ev.target)) close(); }
  function esc2(ev){ if (ev.key === "Escape"){ ev.stopPropagation(); close(); b.focus(); } }
  function set(v){ inp.value = v; inp.dispatchEvent(new Event("input")); inp.dispatchEvent(new Event("change")); show(); close(); try { b.focus({ preventScroll: true }); } catch (e) {} }
  function ok(v){ return !(o.maxDate && v > o.maxDate) && !(o.minDate && v < o.minDate); }
  function open(){
    var t = today(), start = inp.value || (o.maxDate && o.maxDate < t ? (o.startYearsBack ? iso(new Date(day(t).getFullYear() - o.startYearsBack, 0, 1)) : o.maxDate) : t), view = day(start);
    var vy = view.getFullYear(), vm = view.getMonth();
    pop = el("div", "dp"); pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", "Choose a date");
    function paint(focusSel){
      pop.textContent = "";
      var h = el("div", "dp-h"), prev = btn("cb-btn dp-nav", "", function(){ vm--; if (vm < 0){ vm = 11; vy--; } paint(); }, "i-chevl"), next = btn("cb-btn dp-nav", "", function(){ vm++; if (vm > 11){ vm = 0; vy++; } paint(); }, "i-chevr");
      prev.setAttribute("aria-label", "Previous month"); next.setAttribute("aria-label", "Next month");
      var ms = el("select", "dp-sel"), ys = el("select", "dp-sel"), ty = day(t).getFullYear();
      MONTH.forEach(function(m, i){ var op = el("option", "", m); op.value = i; ms.appendChild(op); }); ms.value = vm; ms.setAttribute("aria-label", "Month");
      var y0 = o.maxDate && o.maxDate <= t ? ty - 100 : ty - 5, y1 = o.maxDate && o.maxDate <= t ? ty : ty + 5;
      for (var y = y1; y >= y0; y--){ var oy = el("option", "", String(y)); oy.value = y; ys.appendChild(oy); } ys.value = vy; ys.setAttribute("aria-label", "Year");
      ms.addEventListener("change", function(){ vm = +ms.value; paint(); }); ys.addEventListener("change", function(){ vy = +ys.value; paint(); });
      h.appendChild(prev); var mid = el("div", "dp-my"); mid.appendChild(ms); mid.appendChild(ys); h.appendChild(mid); h.appendChild(next); pop.appendChild(h);
      if (o.quick){
        var q = el("div", "dp-q");
        o.quick.forEach(function(x){ var v = addDays(o.from ? o.from() : t, x[1]); q.appendChild(btn("dp-chip" + (inp.value === v ? " on" : ""), x[0], function(){ set(v); })); });
        pop.appendChild(q);
      }
      var g = el("div", "dp-g"); g.setAttribute("role", "grid");
      DP_WD.forEach(function(w){ g.appendChild(el("span", "dp-wd", w)); });
      var f = new Date(vy, vm, 1), lead = (f.getDay() + 6) % 7, n = new Date(vy, vm + 1, 0).getDate(), selBtn = null;
      for (var i = 0; i < lead; i++) g.appendChild(el("span"));
      for (var d = 1; d <= n; d++){
        (function(v, dd){
          var c = el("button", "dp-d" + (v === t ? " now" : "") + (v === inp.value ? " on" : ""), String(dd)); c.type = "button";
          c.setAttribute("aria-label", niceY(v)); if (v === inp.value) c.setAttribute("aria-current", "date");
          if (!ok(v)) c.disabled = true; else c.addEventListener("click", function(){ set(v); });
          c.addEventListener("keydown", function(ev){
            var m = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[ev.key]; if (!m) return; ev.preventDefault();
            var nv = addDays(v, m), nd = day(nv); if (nd.getMonth() !== vm){ vm = nd.getMonth(); vy = nd.getFullYear(); paint(nv); } else { var x = $('[aria-label="' + niceY(nv) + '"]', pop); if (x) x.focus(); }
          });
          if (v === (focusSel || inp.value || t)) selBtn = c;
          g.appendChild(c);
        })(iso(new Date(vy, vm, d)), d);
      }
      pop.appendChild(g);
      var ft = el("div", "dp-f");
      if (ok(t)) ft.appendChild(btn("lnk", L("Today", "วันนี้"), function(){ set(t); }));
      if (inp.value && !o.required) ft.appendChild(btn("lnk", L("Clear", "ล้าง"), function(){ set(""); }));
      pop.appendChild(ft);
      if (focusSel !== false) setTimeout(function(){ try { (selBtn || $(".dp-d:not([disabled])", pop)).focus({ preventScroll: true }); } catch (e) {} }, 0);
    }
    lab.appendChild(pop); paint();
    b.setAttribute("aria-expanded", "true");
    document.addEventListener("mousedown", outside, true); document.addEventListener("keydown", esc2, true);
    try { pop.scrollIntoView({ block: "nearest" }); } catch (e) {}
  }
  b.addEventListener("click", function(ev){ ev.preventDefault(); if (pop) close(); else open(); });
  box.appendChild(b); show();
  inp._dpShow = show;
}

/* ── passkeys: Face ID, Touch ID, Windows Hello or a phone ── */
function pkOk(){ return !!(window.PublicKeyCredential && navigator.credentials && navigator.credentials.create) && window.isSecureContext; }
function b64u(buf){ var s = "", a = new Uint8Array(buf); for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
function rnd(n){ var a = new Uint8Array(n); crypto.getRandomValues(a); return a; }
function pkName(){ var ua = navigator.userAgent; return /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Mac/.test(ua) ? "Mac" : /Android/.test(ua) ? "Android phone" : /Windows/.test(ua) ? "Windows PC" : "This device"; }
function pkCreate(u, done){
  if (!pkOk()) return toast(L("This browser can't make passkeys.", "เบราว์เซอร์นี้สร้างพาสคีย์ไม่ได้ค่ะ"));
  var uid = u.pkUser || b64u(rnd(16)); u.pkUser = uid;
  var raw = Uint8Array.from(atob(uid.replace(/-/g, "+").replace(/_/g, "/") + "==".slice(0, (4 - uid.length % 4) % 4)), function(c){ return c.charCodeAt(0); });
  navigator.credentials.create({ publicKey: {
    challenge: rnd(32), rp: { name: "ThuraGirl" }, user: { id: raw, name: u.email, displayName: u.name || u.email },
    pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
    authenticatorSelection: { residentKey: "required", requireResidentKey: true, userVerification: "required" }, timeout: 60000, attestation: "none"
  } }).then(function(c){
    if (!c) return;
    u.passkeys = (u.passkeys || []).concat([{ id: b64u(c.rawId), at: Date.now(), on: pkName() }]); save();
    toast(L("Passkey added. Next time, sign in with " + (/iPhone|iPad|Mac/.test(pkName()) ? "Face ID or Touch ID" : "your device") + ".", "เพิ่มพาสคีย์แล้ว\nครั้งหน้าเข้าสู่ระบบด้วย" + (/iPhone|iPad|Mac/.test(pkName()) ? " Face ID หรือ Touch ID " : "อุปกรณ์นี้") + "ได้เลยค่ะ")); if (done) done();
  }).catch(function(e){ if (e && e.name !== "NotAllowedError" && e.name !== "AbortError") toast(L("The passkey was not added. This device or browser may not support it. Your password still works.", "เพิ่มพาสคีย์ไม่สำเร็จ อุปกรณ์หรือเบราว์เซอร์นี้อาจยังไม่รองรับ ยังเข้าสู่ระบบด้วยรหัสผ่านได้ตามเดิมค่ะ")); });
}
function pkSignIn(err){
  if (!pkOk()) return;
  navigator.credentials.get({ publicKey: { challenge: rnd(32), userVerification: "required", timeout: 60000 } }).then(function(c){
    if (!c) return;
    var id = b64u(c.rawId), acc = null;
    Object.keys(db.users).forEach(function(k){ if ((db.users[k].passkeys || []).some(function(p){ return p.id === id; })) acc = db.users[k]; });
    if (!acc){ err.textContent = "That passkey isn't linked to an account in this browser."; return; }
    (acc.passkeys || []).forEach(function(p){ if (p.id === id) p.used = Date.now(); });
    db.session = acc.email; acc.justIn = true; save(); suStep = acc.onboarded ? 0 : 1; go("");
  }).catch(function(e){ if (e && e.name !== "NotAllowedError" && e.name !== "AbortError") err.textContent = "Passkey sign-in didn't work: " + (e.message || e.name); });
}
function pkButton(err){
  var b = btn("su-pk", "Sign in with Face ID or a passkey", function(){ err.textContent = ""; pkSignIn(err); }, "i-face");
  return b;
}
function securityCard(u, root){
  var c = card("Sign-in and security");
  var row = el("div", "ob-row"); row.appendChild(el("span", "ob-av ic", "")); $(".ob-av", row).innerHTML = '<svg class="i"><use href="#i-face"/></svg>';
  var tx = el("div", "tx"); tx.appendChild(el("b", "", "Passkey (recommended)"));
  var pk = u.passkeys || [];
  tx.appendChild(el("span", "", !pkOk() ? "This browser can't make passkeys. Try Safari or Chrome on your phone or computer." : pk.length ? "On " + pk.map(function(p){ return p.on; }).join(", ") + ". Sign in with Face ID, Touch ID or your screen lock." : "Sign in with Face ID or Touch ID instead of a password."));
  row.appendChild(tx);
  if (pkOk()) row.classList.add("stk"); if (pkOk()) row.appendChild(btn("pill soft act", pk.length ? "Add another" : "Add passkey", function(){ pkCreate(u, function(){ renderSettings(); }); }));
  var rows = el("div", "ob-rows"); rows.appendChild(row);
  pk.forEach(function(p, i){
    var r = el("div", "ob-row sub"), t2 = el("div", "tx"); t2.appendChild(el("b", "", p.on)); t2.appendChild(el("span", "", "Added " + ago(p.at, true) + (p.used ? " · last used " + ago(p.used, true) : ""))); r.appendChild(t2);
    var x = btn("pill soft act", p.arm ? "Tap again to remove" : "Remove", function(){ if (!p.arm){ p.arm = 1; renderSettings(); return; } pk.splice(i, 1); save(); renderSettings(); toast(L("Passkey removed from your account. Also delete it from your device's password settings.", "ลบพาสคีย์ออกจากบัญชีแล้ว\nอย่าลืมลบออกจากการตั้งค่ารหัสผ่านในอุปกรณ์ด้วยนะคะ")); });
    r.appendChild(x); rows.appendChild(r); delete p.arm;
  });
  c.appendChild(rows);
  var pw = el("details", "pwd"), sm = el("summary", "", "Change password"); pw.appendChild(sm);
  var g = el("div", "fgrid"), v = { cur: "", a: "", b: "" };
  g.appendChild(fld("Current password", "", { wide: 1, on: function(x, inp){ inp.type = "password"; v.cur = x; } }));
  g.appendChild(fld("New password", "", { on: function(x, inp){ inp.type = "password"; v.a = x; return x && x.length < 8 ? "At least 8 characters" : ""; } }));
  g.appendChild(fld("Type it again", "", { on: function(x, inp){ inp.type = "password"; v.b = x; return x && x !== v.a ? "Doesn't match" : ""; } }));
  $$("input", g).forEach(function(i){ i.type = "password"; i.autocomplete = "new-password"; });
  pw.appendChild(g);
  var er = el("div", "ferrB"); pw.appendChild(er);
  pw.appendChild(btn("pill acc", "Update password", function(){
    er.textContent = "";
    if (!v.cur || !v.a || !v.b) return er.textContent = "Fill in all three.";
    if (v.a.length < 8) return er.textContent = "The new password needs 8 or more characters.";
    if (v.a !== v.b) return er.textContent = "The new passwords don't match.";
    digest(u.salt + v.cur).then(function(h){
      if (h !== u.hash){ er.textContent = "The current password isn't right."; return; }
      var s = salt(); digest(s + v.a).then(function(h2){ u.salt = s; u.hash = h2; save(); toast(L("Password updated", "เปลี่ยนรหัสผ่านแล้วค่ะ")); renderSettings(); });
    });
  }));
  c.appendChild(pw);
  c.appendChild(el("p", "tnote", "Test build: the passkey is made on your device for real, but sign-in is checked in this browser only. The live app checks it on ThuraGirl's server."));
  root.appendChild(c);
}

/* ── apps to connect ── */
var APPS = [
  ["Banks", "Your money in and out", [["kbank", "KB", "K-Bank"], ["scb", "SC", "SCB"], ["bbl", "BB", "Bangkok Bank"], ["bay", "KS", "Krungsri"], ["ktb", "KT", "Krungthai"], ["ttb", "TT", "ttb"]]],
  ["Accounting", "If you already use one", [["flow", "FA", "FlowAccount"], ["peak", "PK", "PEAK"]]],
  ["Point of sale", "Card, cash and QR sales", [["loyverse", "LV", "Loyverse POS"], ["ocha", "OC", "Ocha"], ["foodstory", "FS", "FoodStory"], ["wongnai", "WN", "Wongnai POS"]]],
  ["Delivery and marketplaces", "Payouts and fees", [["grab", "GF", "GrabFood"], ["lineman", "LM", "LINE MAN"], ["shopee", "SH", "Shopee"], ["lazada", "LZ", "Lazada"], ["tiktok", "TS", "TikTok Shop"]]],
  ["Messaging", "Send receipts from chat", [["line", "LN", "LINE"]]]
];
var BANKMAP = { kbank: "K-Bank", scb: "SCB", bbl: "Bangkok Bank", bay: "Krungsri", ktb: "Krungthai", ttb: "ttb" };
function hasBank(u, id){ return (u.banks || []).some(function(b){ return b.bank === BANKMAP[id]; }); }
function connCount(u){ return Object.keys(u.setup.conn || {}).length + (u.banks || []).length; }
function gated(u){ return u.path === "new" && !(u.reg && u.reg.submitted); }
function connList(u, again, compact){
  var w = el("div", "apps");
  APPS.forEach(function(g, gi){
    if (gated(u) && gi === 0) return;
    var sec = el("div", "apps-g"), h = el("div", "apps-h"); h.appendChild(el("b", "", g[0])); h.appendChild(el("span", "", g[1])); sec.appendChild(h);
    var list = el("div", "apps-l");
    g[2].forEach(function(a){
      var bank = !!BANKMAP[a[0]], on = bank ? hasBank(u, a[0]) : !!u.setup.conn[a[0]];
      var b = el("button", "app" + (on ? " on" : "")); b.type = "button"; b.setAttribute("aria-pressed", String(on));
      b.appendChild(el("span", "ob-av", a[1])); var t = el("span", "tx"); t.appendChild(el("b", "", a[2])); t.appendChild(el("small", "", on ? (bank ? "Statement in" : "Connected") : bank ? "Upload a statement" : "Connect")); b.appendChild(t);
      if (on) b.insertAdjacentHTML("beforeend", '<svg class="i ck"><use href="#i-check"/></svg>');
      b.addEventListener("click", function(){
        if (bank){ closeGS(); var have = (u.banks || []).filter(function(x){ return x.bank === BANKMAP[a[0]]; })[0]; openUpload(have || { bank: BANKMAP[a[0]], acct: "" }); return; }
        if (on) delete u.setup.conn[a[0]]; else { u.setup.conn[a[0]] = Date.now(); if (gi === 1) delete u.setup.conn.tgbooks; } save(); if (again) again(); var gsd = $("#gs"); if (gsd && !gsd.hidden) gsd.setAttribute("data-dirty", "1"); paintSync(u);
        if (!on) toast(L(a[2] + " connected (test). I start reading it once the live link is on.", "เชื่อมต่อ " + a[2] + " แล้ว (ทดสอบ)\nธุระเกิร์ลจะเริ่มอ่านข้อมูลเมื่อเปิดการเชื่อมต่อจริงค่ะ"));
      });
      list.appendChild(b);
    });
    if (gi === 1){
      /* no accounting software: ThuraGirl keeps the books instead of syncing */
      var tgOn = !!u.setup.conn.tgbooks, tb = el("button", "app tgb" + (tgOn ? " on" : "")); tb.type = "button"; tb.setAttribute("aria-pressed", String(tgOn));
      tb.innerHTML = '<span class="ob-av ic"><svg class="i"><use href="#i-doc"/></svg></span>';
      var tt = el("span", "tx"); tt.appendChild(el("b", "", tgOn ? "ThuraGirl does your accounts" : "No accounting app?")); tt.appendChild(el("small", "", tgOn ? "Nothing to connect. I do it for you." : "Let ThuraGirl do your accounts instead")); tb.appendChild(tt);
      if (tgOn) tb.insertAdjacentHTML("beforeend", '<svg class="i ck"><use href="#i-check"/></svg>');
      tb.addEventListener("click", function(){
        if (tgOn) delete u.setup.conn.tgbooks; else { u.setup.conn.tgbooks = Date.now(); ["flow", "peak"].forEach(function(k){ delete u.setup.conn[k]; }); }
        save(); if (again) again(); var gsd2 = $("#gs"); if (gsd2 && !gsd2.hidden) gsd2.setAttribute("data-dirty", "1"); paintSync(u);
        if (!tgOn) toast(L("Done. I do your accounts, so there is nothing to connect.", "เรียบร้อย ธุระเกิร์ลดูแลบัญชีให้เอง ไม่ต้องเชื่อมต่อโปรแกรมใด"));
      });
      list.appendChild(tb);
    }
    sec.appendChild(list); w.appendChild(sec);
  });
  if (!compact) w.appendChild(el("p", "tnote", "Banks: live feeds need each bank's approval, so for now upload a CSV or Excel statement from your banking app. Other apps: tapping Connect marks them in this test build. The live link is set up on ThuraGirl's server."));
  return w;
}
function openConnect(firstTime){
  var u = me(), b = openGS(firstTime ? (Date.now() - (u.created || 0) < 36e5 ? "One more thing" : "Welcome back") : "Connections", firstTime ? "Connect your apps, " + first(u) : "Connect your apps", "The more I can read, the less you type. Pick the ones you use.");
  if (firstTime && pkOk() && !(u.passkeys || []).length){
    var r = el("div", "ob-row pkoffer"); r.appendChild(el("span", "ob-av ic")); $(".ob-av", r).innerHTML = '<svg class="i"><use href="#i-face"/></svg>';
    var t = el("div", "tx"); t.appendChild(el("b", "", "Sign in faster next time")); t.appendChild(el("span", "", "Use Face ID or Touch ID instead of your password.")); r.appendChild(t);
    r.appendChild(btn("pill soft act", "Turn on", function(){ pkCreate(u, function(){ r.remove(); }); })); b.appendChild(r);
  }
  var holder = el("div"); b.appendChild(holder);
  var paint = function(){ holder.textContent = ""; holder.appendChild(connList(u, paint)); };
  paint();
  var later = btn("pill soft", "Not now", function(){ closeGS(); });
  var done = btn("pill acc", "Done", function(){ closeGS(); refresh(); });
  b.appendChild(foot(later, done));
  if (firstTime){
    var na = el("label", "shB-ok"), cb = el("input"); cb.type = "checkbox"; cb.checked = !!u.noConnAsk; cb.addEventListener("change", function(){ u.noConnAsk = cb.checked; save(); });
    na.appendChild(cb); na.appendChild(el("span", "", "Don't ask me when I sign in")); b.appendChild(na);
  }
}
function maybeConnect(u){
  if (!u.justIn) return;
  delete u.justIn; save();
  if (gated(u) || u.noConnAsk) return;
  if (Object.keys(u.setup.conn || {}).length >= 2 && (u.banks || []).length) return;
  setTimeout(function(){ openConnect(true); }, calm ? 0 : 450);
}

/* ── the empty dashboard: first visit, and the new-company lock ── */
function paintEmpty(u){
  var lock = gated(u), e = $("#b-home .emptyB"); if (!e) return;
  var h = $("h1", e), p = $("p", e);
  if (lock){
    var left = regLeft(u);
    h.textContent = "First, your company.";
    p.textContent = (left ? L(left + " of 5 parts left. ", "เหลืออีก " + left + " จาก 5 ส่วน ") : L("All 5 parts are done. ", "ครบทั้ง 5 ส่วนแล้ว ")) + L("Bank statements and your dashboard open once the company is registered, and I take it to DBD for you.", "รายการเดินบัญชีและแดชบอร์ดจะเปิดเมื่อบริษัทจดทะเบียนแล้ว ธุระเกิร์ลยื่น DBD ให้เอง");
  } else {
    h.textContent = (u.banks || []).length ? "Almost there." : "Welcome, " + first(u) + ".";
    p.textContent = "Connect your bank or upload a statement, and I build your dashboard from it: your cash, money in and out, and what needs you.";
  }
  $$(".js-upload, .js-sample, .js-reg, .js-conn", e).forEach(function(x){ x.hidden = true; });
  var bar = $(".upbar", e) || e;
  var reg = $(".js-reg", e); if (!reg){ reg = btn("pill acc js-reg", "Continue registration", function(){ go("register"); }); bar.appendChild(reg); }
  var cn = $(".js-conn", e); if (!cn){ cn = btn("pill soft js-conn", "Connect apps", function(){ openConnect(false); }, "i-link"); bar.appendChild(cn); }
  reg.hidden = !lock; reg.textContent = lock && !regLeft(u) ? L("Review and submit", "ตรวจและยื่น") : L("Continue registration", "จดทะเบียนต่อ");
  /* one call to action: while the company is not registered, the card above is the only way in, so the welcome strip and Needs you don't repeat it */
  var nb = $("#b-home .needB"); if (nb) nb.hidden = lock;
  var wg = $("#b-wel-go"); if (wg && lock) wg.hidden = true;
  $$(".js-upload, .js-sample", e).forEach(function(x){ x.hidden = lock; });
  cn.hidden = lock;
  $$(".emptyP").forEach(function(ep){
    var hh = $("h1", ep), pp = $("p", ep);
    if (lock){ hh.textContent = "Not yet."; pp.textContent = "This fills in after your company is registered and its bank account has a statement."; }
    $$(".js-upload, .js-sample", ep).forEach(function(x){ x.hidden = lock; });
    var r2 = $(".js-reg", ep); if (lock && !r2){ r2 = btn("pill acc js-reg", "Continue registration", function(){ go("register"); }); ep.appendChild(r2); } if (r2) r2.hidden = !lock;
  });
}

/* ── payroll ── */
var SSO_CAP = 17500;
function ssoOf(pay){ return Math.round(Math.min(Math.max(pay, 1650), SSO_CAP) * 0.05); }
function pnd1Of(pay){
  var yr = pay * 12, net = Math.max(0, yr - Math.min(yr * 0.5, 100000) - 60000 - Math.min(ssoOf(pay) * 12, 10500)), tax = 0, lo = 0;
  [[150000, 0], [300000, .05], [500000, .1], [750000, .15], [1000000, .2], [2000000, .25], [5000000, .3], [1e15, .35]].forEach(function(b){ if (net > lo) tax += (Math.min(net, b[0]) - lo) * b[1]; lo = b[0]; });
  return Math.round(tax / 12);
}
function payRun(u){
  var r = { gross: 0, sso: 0, tax: 0, net: 0, rows: [] };
  (u.team || []).forEach(function(p){ var s = u.setup.sso === "No" ? 0 : ssoOf(p.pay), t = pnd1Of(p.pay); r.rows.push({ p: p, sso: s, tax: t, net: p.pay - s - t }); r.gross += p.pay; r.sso += s; r.tax += t; r.net += p.pay - s - t; });
  return r;
}
function payKey(){ return today().slice(0, 7); }
function payDay(){ var t = day(today()); return iso(new Date(t.getFullYear(), t.getMonth(), 25)); }
function openPayroll(){
  var u = me(), R = payRun(u), m = MONTH[day(today()).getMonth()], k = "pay:" + payKey(), done = u.done[k];
  var b = openGS("Payroll", m + " payroll", (u.team || []).length + " people · paid on " + nice(payDay()));
  var tb = el("div", "ptab"), hd = el("div", "ptr ph"); ["Person", "Salary", "SSO", "Tax", "Pay"].forEach(function(x){ hd.appendChild(el("span", "", x)); }); tb.appendChild(hd);
  R.rows.forEach(function(r){ var x = el("div", "ptr"), n = el("span", "pn"); n.appendChild(el("b", "", r.p.name)); n.appendChild(el("small", "", r.p.role)); x.appendChild(n); [r.p.pay, r.sso, r.tax, r.net].forEach(function(v){ x.appendChild(el("span", "num", baht(v))); }); tb.appendChild(x); });
  var tot = el("div", "ptr pt"); tot.appendChild(el("span", "", "Total")); [R.gross, R.sso, R.tax, R.net].forEach(function(v){ tot.appendChild(el("span", "num", baht(v))); }); tb.appendChild(tot);
  b.appendChild(tb);
  b.appendChild(el("p", "tnote", "SSO is 5% of salary up to ฿" + money(SSO_CAP) + " a month (max ฿875), and you add the same again as the employer. Tax is a monthly PND.1 estimate with the standard allowances. ThuraGirl's accountant checks each person's real allowances in the live app."));
  if (done){ b.appendChild(el("p", "okt", "Approved " + ago(done, true) + ".")); b.appendChild(foot(btn("pill acc", "Close", closeGS))); return; }
  var ok = el("label", "shB-ok"), cb = el("input"); cb.type = "checkbox"; ok.appendChild(cb); ok.appendChild(el("span", "", "Pay " + baht(R.net) + " to " + R.rows.length + " people on " + nice(payDay()) + "."));
  b.appendChild(ok);
  var go2 = btn("pill acc", "Approve payroll", function(){ u.done[k] = Date.now(); save(); closeGS(); refresh(); toast(L(m + " payroll approved. In this test build no money moves.", "อนุมัติเงินเดือน" + T_(m) + "แล้ว\nเวอร์ชันทดสอบนี้ยังไม่มีการโอนเงินจริงค่ะ")); }); go2.disabled = true;
  cb.addEventListener("change", function(){ go2.disabled = !cb.checked; });
  b.appendChild(foot(btn("pill soft", "Not yet", closeGS), go2));
}
function teamCard(u, root){
  var c = card("Team and payroll"), R = payRun(u);
  c.appendChild(el("p", "st-p", (u.team || []).length ? R.rows.length + " people · " + baht(R.gross) + " a month before SSO and tax." : "Add the people you pay each month. I work out SSO and withholding tax, and ask you to approve payroll before the 25th."));
  var rows = el("div", "ob-rows");
  (u.team || []).forEach(function(p, i){
    var r = el("div", "ob-row tm"); r.appendChild(el("span", "ob-av", initials(p.name)));
    var t = el("div", "tx"); t.appendChild(el("b", "", p.name)); t.appendChild(el("span", "", p.role + " · " + baht(p.pay) + " a month")); r.appendChild(t);
    r.appendChild(btn("pill soft act", "Edit", function(){ editPerson(u, p, i); })); rows.appendChild(r);
  });
  c.appendChild(rows);
  var ch = el("div", "chips");
  ch.appendChild(btn("pill soft act", "Add a person", function(){ editPerson(u, null, -1); }, "i-plus"));
  if ((u.team || []).length) ch.appendChild(btn("pill soft act", "See this month's payroll", openPayroll));
  c.appendChild(ch); root.appendChild(c);
}
function editPerson(u, p, i){
  var d = p ? { name: p.name, role: p.role, pay: String(p.pay) } : { name: "", role: "", pay: "" };
  var b = openGS("Team", p ? p.name : "Add a person", ""), g = el("div", "fgrid"), go2;
  var sync = function(){ go2.disabled = !(d.name.trim() && num(d.pay) > 0); };
  g.appendChild(fld("Full name", d.name, { wide: 1, on: function(v){ d.name = v; sync(); } }));
  g.appendChild(fld("Job", d.role, { ph: "Head chef", on: function(v){ d.role = v; } }));
  g.appendChild(fld("Monthly salary", d.pay, { prefix: "฿", mode: "decimal", on: function(v, inp){ inp.value = v.replace(/[^\d.]/g, ""); d.pay = inp.value; sync(); } }));
  b.appendChild(g);
  var left = p ? btn("pill soft danger", "Remove", function(){ u.team.splice(i, 1); save(); closeGS(); renderSettings(); }) : btn("pill soft", "Cancel", closeGS);
  go2 = btn("pill acc", p ? "Save" : "Add", function(){ var x = { name: d.name.trim(), role: d.role.trim() || "Staff", pay: Math.round(num(d.pay)) }; u.team = u.team || []; if (p) u.team[i] = x; else u.team.push(x); save(); closeGS(); renderSettings(); toast(p ? L("Saved", "บันทึกแล้วค่ะ") : L(x.name + " added", "เพิ่ม " + x.name + " แล้วค่ะ")); });
  b.appendChild(foot(left, go2)); sync();
}

/* ── monthly tax forms ── */
function taxPack(u, B){
  var p = B.pack; if (!p) return null;
  var R = payRun(u), d = day(p.to), nm = new Date(d.getFullYear(), d.getMonth() + 1, 1), ym = iso(nm).slice(0, 8);
  var f = [];
  if (u.setup.vat !== "No") f.push(["VAT", "PP.30", p.tax[0], ym + "23"]);
  if (p.tax[1]) f.push(["Withholding tax on rent and services", "PND.3 / PND.53", p.tax[1], ym + "15"]);
  if ((u.team || []).length){ f.push(["Salary tax", "PND.1", R.tax, ym + "15"]); if (u.setup.sso !== "No") f.push(["Social security", "SPS 1-10", R.sso * 2, ym + "15"]); }
  return { key: p.key, name: p.name, forms: f, total: f.reduce(function(s, x){ return s + x[2]; }, 0), due: f.reduce(function(m, x){ return x[3] < m ? x[3] : m; }, "9999") };
}
function openTax(){
  var u = me(), B = books(u), T = B && taxPack(u, B); if (!T) return;
  var k = "tax:" + T.key, done = u.done[k];
  var b = openGS("Taxes", T.name + " tax forms", "Prepared from your statements and payroll");
  var ul = el("div", "ptab tx3");
  T.forms.forEach(function(f){ var r = el("div", "ptr"), n = el("span", "pn"); var nb = el("b", "", f[0]); nb.appendChild(el("span", "tech", " (" + techTx(f[1]) + ")")); n.appendChild(nb); r.appendChild(n); r.appendChild(el("span", f[3] < today() && !done ? "bad" : "", "File by " + nice(f[3]))); r.appendChild(el("span", "num", baht(f[2]))); ul.appendChild(r); });
  var tot = el("div", "ptr pt"); tot.appendChild(el("span", "", "To pay")); tot.appendChild(el("span", "")); tot.appendChild(el("span", "num", baht(T.total))); ul.appendChild(tot);
  b.appendChild(ul);
  b.appendChild(el("p", "tnote", "These are estimates from your bank lines. In the live app ThuraGirl's accountant checks them against your receipts before anything is filed."));
  if (done){ b.appendChild(el("p", "okt", "Approved " + ago(done, true) + ".")); b.appendChild(foot(btn("pill acc", "Close", closeGS))); return; }
  var ok = el("label", "shB-ok"), cb = el("input"); cb.type = "checkbox"; ok.appendChild(cb); ok.appendChild(el("span", "", "File these for " + T.name + " and pay " + baht(T.total) + ".")); b.appendChild(ok);
  var go2 = btn("pill acc", "Approve and file", function(){ u.done[k] = Date.now(); save(); closeGS(); refresh(); toast(L(T.name + " taxes approved. In this test build nothing is sent to the Revenue Department.", "อนุมัติภาษีเดือน" + T_(T.name) + "แล้ว\nเวอร์ชันทดสอบนี้ยังไม่ส่งข้อมูลถึงกรมสรรพากรค่ะ")); }); go2.disabled = true;
  cb.addEventListener("change", function(){ go2.disabled = !cb.checked; });
  b.appendChild(foot(btn("pill soft", "Ask a question", function(){ closeGS(); ask("How much VAT should I set aside?"); }), go2));
}
function moreTasks(u, B, out){
  var T = taxPack(u, B), t = today();
  var SC = stockDue(u); if (SC) out.push({ k: "stock:" + SC.end, ic: "i-doc", t: "Count your stock for " + SC.month, m: "Keeps cost of sales and profit right", late: { txt: SC.end < t ? lateTxt(addDays(SC.end, 3)) : "Count on " + nice(SC.end), cls: SC.end < t && diffDays(t, SC.end) > 3 ? "bad" : "warn" }, btn: "Count", rank: SC.end < t ? 2 : 3, fn: function(){ stockSheet(SC); },
    story: { h: "Count your stock for " + SC.month, p: "Close the month with what is on the shelves, so cost of goods sold and profit come out right." } });
  if (T && T.forms.length && !u.done["tax:" + T.key]){
    out.push({ k: "tax:" + T.key, ic: "i-doc", t: T.name + " tax forms are ready", m: T.forms.map(function(f){ return f[0]; }).join(" · "), amt: T.total, late: { txt: T.due < t ? lateTxt(T.due) : "File by " + nice(T.due), cls: T.due < t ? "bad" : diffDays(T.due, t) <= 3 ? "warn" : "" }, btn: "Approve", rank: T.due < t ? 2 : 3, fn: openTax,
      story: { h: "Your " + T.name + " taxes are ready to file", p: T.forms.map(function(f){ return f[0] + " " + baht(f[2]); }).join(", ") + ". Approve and I file them before " + nice(T.due) + "." } });
  }
  if (u.records && u.records.src === "dbd" && !u.records.ok) out.push({ k: "recs", ic: "i-doc", t: "Check your company records", m: u.records.miss ? "The Department of Business Development (DBD) didn't find them. Add them in Settings" : "Directors and shareholders from the Department of Business Development (DBD)", late: { txt: "Takes a minute", cls: "" }, btn: "Check", rank: 5, fn: function(){ setTab = "company"; go("settings"); } });
  if ((u.team || []).length && day(t).getDate() >= 18 && !u.done["pay:" + payKey()]){
    var R = payRun(u), pd = payDay();
    out.push({ k: "pay:" + payKey(), ic: "i-users", t: MONTH[day(t).getMonth()] + " payroll is ready", m: R.rows.length + " people", amt: R.net, late: { txt: pd < t ? lateTxt(pd) : pd === t ? "Pay day is today" : "Pay day " + nice(pd), cls: pd < t ? "bad" : pd === t ? "warn" : "" }, btn: "Approve", rank: pd <= t ? 2 : 3, fn: openPayroll,
      story: { h: "Payroll is ready for your yes", p: baht(R.net) + " to " + R.rows.length + " people on " + nice(pd) + ", after SSO and tax." } });
  }
}

/* ── settings extras: notifications, team access, files ── */
function notifCard(u, root){
  var c = card("Notifications"); u.notif = u.notif || { tax: 1, pay: 1, late: 1, week: 1, ch: "LINE" };
  if (u.notif.ch === "LINE" || u.notif.ch === "Email" || u.notif.ch === "Both") u.notif.ch2 = u.notif.ch2 || u.notif.ch;
  var push = el("div", "nt-push"); push.innerHTML = '<i><svg class="i"><use href="#i-bell"/></svg></i>'; var pt = el("div", "tx"); pt.appendChild(el("b", "", "App notifications are always on")); pt.appendChild(el("span", "", "Everything below pops up on your phone first. Turn any of it off here.")); push.appendChild(pt); c.appendChild(push);
  var rows = el("div", "ob-rows");
  [["tax", "Tax filing reminders", "3 days and 1 day before every deadline"], ["pay", "Payroll approvals", "When the month's payroll is ready"], ["late", "Overdue invoices and bills", "One daily summary of what's late"], ["week", "Weekly money digest", "Monday morning: cash in, cash out, what to watch"]].forEach(function(x){
    rows.appendChild(qrow(x[1], x[2], ["On", "Off"], u.notif[x[0]] ? "On" : "Off", function(v){ u.notif[x[0]] = v === "On" ? 1 : 0; save(); }));
  });
  rows.appendChild(qrow("Also send a copy by", "On top of the app notification", ["LINE", "Email", "Both", "None"], u.notif.ch2 || "None", function(v){ u.notif.ch2 = v; u.notif.ch = v; save(); }));
  c.appendChild(rows); c.appendChild(el("p", "tnote", "Test build: choices are saved, but nothing is sent yet."));
  root.appendChild(c);
}
var ROLES = [["Admin", "Everything except billing and deleting the company"], ["Bookkeeper", "Books, invoices, bills and uploads"], ["Viewer", "Can look, can't change anything"]];
function accessCard(u, root){
  var c = card("People with access"), rows = el("div", "ob-rows");
  var me1 = el("div", "ob-row"); me1.appendChild(el("span", "ob-av", initials(u.name || u.email))); var t = el("div", "tx"); t.appendChild(el("b", "", (u.name || u.email) + " (you)")); t.appendChild(el("span", "", "Owner")); me1.appendChild(t); rows.appendChild(me1);
  (u.invites || []).forEach(function(v, i){
    var r = el("div", "ob-row"); r.appendChild(el("span", "ob-av", initials(v.email))); var tx = el("div", "tx"); tx.appendChild(el("b", "", v.email)); tx.appendChild(el("span", "", v.role + " · invited " + ago(v.at, true))); r.appendChild(tx);
    r.appendChild(btn("pill soft act", "Remove", function(){ u.invites.splice(i, 1); save(); renderSettings(); })); rows.appendChild(r);
  });
  c.appendChild(rows);
  var d = { email: "", role: "Bookkeeper" }, g = el("div", "fgrid"), add;
  g.appendChild(fld("Email", "", { ph: "name@company.co.th", on: function(v){ d.email = v.trim(); add.disabled = !/^\S+@\S+\.\S+$/.test(d.email); } }));
  g.appendChild(fld("Role", d.role, { options: ROLES.map(function(r){ return [r[0], r[0] + ": " + r[1]]; }), on: function(v){ d.role = v; } }));
  c.appendChild(g);
  add = btn("pill soft act", "Invite", function(){ var e = d.email.toLowerCase(); if (e === u.email || (u.invites || []).some(function(v){ return v.email === e; })) return toast(L("They're already on the list.", "คนนี้อยู่ในรายชื่อแล้วค่ะ")); u.invites = (u.invites || []).concat([{ email: e, role: d.role, at: Date.now() }]); save(); renderSettings(); toast(L("Invite saved. In the live app they get an email.", "บันทึกคำเชิญแล้ว\nในแอปจริงจะมีอีเมลส่งไปถึงคนนี้ค่ะ")); }); add.disabled = true; add.style.justifySelf = "start";
  c.appendChild(add); root.appendChild(c);
}
function filesCard(u, root){
  var c = card("Files"), F = [];
  (u.invoices || []).forEach(function(v){ F.push(["Invoices", v.id + ".pdf", v.issued, function(){ openInvoice(v); }]); });
  Object.keys(u.rcpt || {}).forEach(function(k){ var r = u.rcpt[k]; F.push(["Receipts", r.name, r.at ? iso(new Date(r.at)) : "", null]); });
  (u.banks || []).forEach(function(b){ F.push(["Bank statements", b.bank + " ···· " + b.acct.slice(-4) + (b.file ? " · " + b.file : ""), b.at ? iso(new Date(b.at)) : "", function(){ openUpload(b); }]); });
  (u.requests || []).filter(function(r){ return r.file; }).forEach(function(r){ F.push(["Sent to your accountant", r.file.name, r.done ? iso(new Date(r.done)) : "", null]); });
  if (u.setup.verify) F.push(["Company", u.setup.verify.name, "", null]);
  (u.docs || []).forEach(function(x){ F.push([x.kind || "Other", x.name, iso(new Date(x.at)), null]); });
  (u.bills || []).filter(function(v){ return v.file; }).forEach(function(v){ F.push(["Bills", v.file.name + " · " + v.to, iso(new Date(v.file.at)), function(){ openBill(v); }]); });
  Object.keys((u.reg && u.reg.files) || {}).forEach(function(k){ F.push(["Company", u.reg.files[k].name, "", null]); });
  var groups = {}; F.forEach(function(f){ (groups[f[0]] = groups[f[0]] || []).push(f); });
  if (!F.length) c.appendChild(el("p", "st-p", "Invoices you make, receipts you send and statements you upload all land here."));
  var cur = u.filesTab && groups[u.filesTab] ? u.filesTab : Object.keys(groups)[0];
  if (F.length){
    var ch = el("div", "chips");
    Object.keys(groups).forEach(function(g){ var x = el("button", "", g + " " + groups[g].length); x.type = "button"; x.setAttribute("aria-pressed", String(g === cur)); x.addEventListener("click", function(){ u.filesTab = g; renderSettings(); }); ch.appendChild(x); });
    c.appendChild(ch);
    var list = el("div", "ob-rows");
    groups[cur].sort(function(a, b){ return a[2] < b[2] ? 1 : -1; }).slice(0, 12).forEach(function(f){
      var r = el("div", "docrow"), tx = el("div", "tx"); tx.appendChild(el("b", "", f[1])); tx.appendChild(el("span", "", f[2] ? niceY(f[2]) : "Kept")); r.appendChild(tx);
      if (f[3]) r.appendChild(btn("pill soft act", "Open", f[3])); list.appendChild(r);
    });
    c.appendChild(list);
  }
  c.appendChild(el("p", "tnote", "Test build: only the name and size of each file are kept, in this browser. The live app stores them in your company vault."));
  root.appendChild(c);
}

/* ── customers and suppliers, from invoices, bills and bank lines ── */
function paintContacts(u){
  /* full width under the Owed to you / You owe pair, not squeezed in as a third half-width card */
  var host = $("#m-contacts"), anchor = $("#b-money .two") || $$("#b-money .listB")[1];
  if (!host && anchor){ host = el("section", "card listB ctB"); host.id = "m-contacts"; host.setAttribute("aria-label", "Customers and suppliers"); anchor.parentNode.insertBefore(host, anchor.nextSibling); }
  if (!host) return;
  host.textContent = ""; host.classList.add("ctB");
  var C = {};
  function add(name, kind, amt, open, v){ var k = kind + ":" + name.trim().toLowerCase(); var c = C[k] = C[k] || { name: name.trim(), kind: kind, n: 0, total: 0, open: 0, docs: [] }; c.n++; c.total += amt; c.open += open; c.docs.push(v); }
  (u.invoices || []).forEach(function(v){ add(v.to, "Customer", invTotal(v), v.paid ? 0 : invTotal(v), v); });
  (u.bills || []).forEach(function(v){ add(v.to, "Supplier", v.amount, v.paid ? 0 : v.amount, v); });
  var list = Object.keys(C).map(function(k){ return C[k]; }), tab = u.ctab || "Customer";
  var nC = list.filter(function(c){ return c.kind === "Customer"; }).length, nS = list.length - nC, isOpen = !!u.cOpen;
  var hb = el("button", "ct-head"); hb.type = "button"; hb.setAttribute("aria-expanded", String(isOpen));
  var ht = el("div", "ct-ht"); ht.appendChild(el("h2", "", "Customers and suppliers"));
  ht.appendChild(el("div", "sub", nC + (nC === 1 ? " customer" : " customers") + " · " + nS + (nS === 1 ? " supplier" : " suppliers")));
  hb.appendChild(ht); hb.insertAdjacentHTML("beforeend", '<svg class="i ct-chev"><use href="#i-chev"/></svg>');
  hb.addEventListener("click", function(){ u.cOpen = !isOpen; save(); paintContacts(u); });
  host.appendChild(hb); host.classList.toggle("open", isOpen);
  if (!isOpen) return;
  var ch = el("div", "chips lpad");
  [["Customer", "Customers", nC], ["Supplier", "Suppliers", nS]].forEach(function(k){ var x = el("button", "", k[1] + " " + k[2]); x.type = "button"; x.setAttribute("aria-pressed", String(tab === k[0])); x.addEventListener("click", function(){ u.ctab = k[0]; save(); paintContacts(u); }); ch.appendChild(x); });
  host.appendChild(ch);
  var rows = list.filter(function(c){ return c.kind === tab; }).sort(function(a, b){ return b.total - a.total; });
  if (!rows.length) host.appendChild(el("p", "st-p lpad", tab === "Customer" ? "Customers appear here when you make an invoice." : "Suppliers appear here when you add a bill."));
  var fk = "fold:c" + tab, open = !!FOLD[fk], cut = 5, needle = (CQ[tab] || "").trim().toLowerCase();
  if (rows.length > cut){
    var q = el("input", "csearch"); q.type = "search"; q.placeholder = tab === "Customer" ? "Find a customer" : "Find a supplier"; q.setAttribute("aria-label", q.placeholder); q.value = CQ[tab] || "";
    q.addEventListener("input", function(){ CQ[tab] = q.value; var pos = q.selectionStart; paintContacts(u); var n = $("#m-contacts .csearch"); if (n){ n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} } });
    var qw = el("div", "lpad"); qw.appendChild(q); host.appendChild(qw);
    if (needle){ rows = rows.filter(function(c){ return c.name.toLowerCase().indexOf(needle) >= 0; }); open = true; if (!rows.length) host.appendChild(el("p", "st-p lpad", "No one by that name yet.")); }
  }
  var all = rows.length;
  if (!open) rows = rows.slice(0, cut);
  var rw = el("div", "ct-rows"); host.appendChild(rw);
  rows.forEach(function(c){
    var r = el("div", "row"), rt = el("button", "rt rtb"); rt.type = "button"; rt.addEventListener("click", function(){ openContact(c); });
    rt.appendChild(el("div", "t", c.name));
    rt.appendChild(el("div", "m", c.n + (tab === "Customer" ? (c.n === 1 ? " invoice" : " invoices") : (c.n === 1 ? " bill" : " bills")) + (c.open ? " · " + baht(c.open) + " open" : " · all settled")));
    r.appendChild(rt); r.appendChild(el("span", "amt num", baht(c.total))); rw.appendChild(r);
  });
  if (all > cut && !needle) host.appendChild(foldBtn(open, all, function(){ FOLD[fk] = !open; paintContacts(u); }));
}
function openContact(c){
  var cust = c.kind === "Customer", b = openGS(cust ? "Customer" : "Supplier", c.name, c.n + (cust ? (c.n === 1 ? " invoice" : " invoices") : (c.n === 1 ? " bill" : " bills")) + " · " + baht(c.total) + " in total");
  var n = el("dl", "shB-n"); [["Total", c.total], ["Open", c.open], ["Settled", c.total - c.open]].forEach(function(x){ var w = el("div"); w.appendChild(el("dt", "", x[0])); w.appendChild(el("dd", "num", baht(x[1]))); n.appendChild(w); }); b.appendChild(n);
  var rows = el("div", "ob-rows");
  c.docs.slice().sort(function(a, z){ return (a.due || "") < (z.due || "") ? 1 : -1; }).forEach(function(v){
    var amt = cust ? invTotal(v) : v.amount, r = el("div", "docrow"), tx = el("div", "tx");
    tx.appendChild(el("b", "", cust ? "Invoice " + v.id : (v.note || "Bill")));
    tx.appendChild(el("span", v.paid ? "" : v.due < today() ? "bad" : "", v.paid ? "Paid " + niceY(v.paid) : lateTxt(v.due)));
    r.appendChild(tx); r.appendChild(el("b", "num", baht(amt)));
    r.appendChild(btn("pill soft act", "View", function(){ if (cust) openInvoice(v); else openBill(v); }));
    rows.appendChild(r);
  });
  b.appendChild(rows);
  b.appendChild(foot(btn("pill soft", "Close", closeGS), btn("pill acc", cust ? "New invoice" : "New bill", function(){ closeGS(); if (cust) startInvoiceFlow(); else startPayFlow(); })));
}
var CQ = {};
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
/* ── guided chat: ThuraGirl asks, the owner answers by typing, talking or tapping ── */
function popOpts(list){
  var pop = $("#b-pop"), o = $("#b-opts", pop);
  if (!o){ o = el("div", "popO"); o.id = "b-opts"; pop.appendChild(o); }
  o.textContent = ""; o.hidden = !list || !list.length;
  (list || []).forEach(function(x){ o.appendChild(btn("pill " + (x.acc ? "acc" : "soft"), x.l, x.fn)); });
}
function tgSays(me2, reply, opts){
  var pop = $("#b-pop"); pop.hidden = false; $("#b-sug").hidden = true; $("#b-me").textContent = me2 || ""; $("#b-me").hidden = !me2;
  var r = $("#b-reply"); clearTimeout(chat.timer);
  if (calm || !me2){ r.textContent = reply; popOpts(opts); }
  else { r.innerHTML = '<span class="dotsT" aria-label="ThuraGirl is typing"><i></i><i></i><i></i></span>'; popOpts([]); chat.timer = setTimeout(function(){ r.textContent = reply; popOpts(opts); }, 420); }
  setTimeout(function(){ if (chat.nofocus){ chat.nofocus = false; return; } try { $("#b-in").focus({ preventScroll: true }); } catch (e) {} }, 0);
}
function amtOf(s){
  var m = String(s).replace(/,/g, "").replace(/฿|baht|บาท/gi, "").match(/(-?\d+(?:\.\d+)?)\s*(k|m|พัน|หมื่น|แสน|ล้าน)?/i); if (!m) return NaN;
  var n = +m[1], u = (m[2] || "").toLowerCase(); return Math.round(n * ({ k: 1e3, m: 1e6, "พัน": 1e3, "หมื่น": 1e4, "แสน": 1e5, "ล้าน": 1e6 }[u] || 1) * 100) / 100;
}
function daysOf(s){
  s = String(s).toLowerCase(); if (/today|now|วันนี้/.test(s)) return 0; if (/tomorrow|พรุ่งนี้/.test(s)) return 1;
  var m = s.match(/(\d+)\s*(day|d|วัน|week|wk|สัปดาห์|month|เดือน)?/); if (!m) return null;
  var n = +m[1], u = m[2] || "day"; return /week|wk|สัปดาห์/.test(u) ? n * 7 : /month|เดือน/.test(u) ? n * 30 : n;
}
function people(list){ var seen = {}, out = []; list.slice().reverse().forEach(function(v){ var k = v.to.toLowerCase(); if (!seen[k]){ seen[k] = 1; out.push(v.to); } }); return out.slice(0, 3); }
function endFlow(msg){ chat.flow = null; if (msg) tgSays("", msg); else { popOpts([]); $("#b-pop").hidden = true; } }
function flowStep(f, said){
  var u = me(), d = f.d, cancel = { l: "Cancel", fn: function(){ endFlow("Okay, I dropped it."); } };
  var q = f.steps[f.i];
  if (!q){ return; }
  var opts = (q.opts ? q.opts() : []).map(function(x){ return { l: x[0], fn: function(){ flowAnswer(x[1] != null ? x[1] : x[0], x[0]); } }; });
  if (q.extra) opts = opts.concat(q.extra());
  var ask = q.ask(); if (f.note){ ask = f.note + " " + ask; f.note = ""; }
  tgSays(said || "", ask, opts.concat([cancel]));
}
/* names you already deal with, matched as you type */
function contactNames(u, kind){
  var seen = {}, out = [];
  ((kind === "in" ? u.invoices : u.bills) || []).concat((kind === "in" ? u.bills : u.invoices) || []).forEach(function(v){ var k = (v.to || "").trim().toLowerCase(); if (k && !seen[k]){ seen[k] = 1; out.push(v.to.trim()); } });
  return out;
}
function matchName(list, t){ var k = t.trim().toLowerCase(); for (var i = 0; i < list.length; i++) if (list[i].toLowerCase() === k) return list[i]; return t.trim(); }
function suggestNames(){
  var f = chat.flow, q = f && f.steps[f.i], o = $("#b-opts"); if (!q || !q.suggest || !o) return;
  var v = $("#b-in").value.trim().toLowerCase(); o.textContent = "";
  if (!v){ o.hidden = true; return; }
  var hits = q.suggest().filter(function(n){ var l = n.toLowerCase(); return l.indexOf(v) === 0 || l.indexOf(" " + v) > 0; }).slice(0, 4);
  hits.forEach(function(n){ o.appendChild(btn("pill soft", n, function(){ $("#b-in").value = ""; flowAnswer(n, n); })); });
  o.hidden = !hits.length;
}
function flowAnswer(text, shown){
  var f = chat.flow, q = f && f.steps[f.i]; if (!q) return;
  var err = q.take(String(text).trim(), f.d);
  if (err){ tgSays(shown || text, err, (q.opts ? q.opts() : []).map(function(x){ return { l: x[0], fn: function(){ flowAnswer(x[1] != null ? x[1] : x[0], x[0]); } }; }).concat([{ l: "Cancel", fn: function(){ endFlow("Okay, I dropped it."); } }])); return; }
  var wasName = !!q.suggest;
  f.i++; while (f.steps[f.i] && f.steps[f.i].skip && f.steps[f.i].skip(f.d)) f.i++;
  if (wasName && f.d.isNew) f.note = "New name. I add them to your contacts when this is saved.";
  flowStep(f, shown || text);
}
function startInvoiceFlow(file){
  var u = me(), vatOn = u.setup.vat !== "No";
  if (gated(u)) return tgSays("", "Invoices open once the company is registered. Finish the registration first and I'll be ready.", [{ l: "Continue registration", acc: 1, fn: function(){ endFlow(); go("register"); } }]);
  chat.flow = { d: { file: file || null }, i: 0, steps: [
    { ask: function(){ return file ? "Which customer is this invoice for? Type their name." : "Let's make an invoice. Who is it for? Type their name."; }, suggest: function(){ return contactNames(u, "in"); },
      take: function(t, d){ if (t.length < 2) return "Type the customer's name, please."; d.to = matchName(contactNames(u, "in"), t); d.isNew = d.to === t && contactNames(u, "in").indexOf(t) < 0; } },
    { ask: function(){ return "What is it for? One line is enough, like \"Catering for 80 guests\"."; }, take: function(t, d){ if (!t) return "A short description, please."; d.what = t; } },
    { ask: function(){ return "How much" + (vatOn ? ", before VAT?" : "?"); }, take: function(t, d){ var n = amtOf(t); if (!(n > 0)) return "I need an amount, like 25,000 or 25k."; d.amt = n; } },
    { skip: function(){ return !vatOn; }, ask: function(){ return "Add 7% VAT on top?"; }, opts: function(){ return [["Yes, add VAT", "yes"], ["No VAT", "no"]]; },
      take: function(t, d){ if (/^(y|yes|ใช่|add)/i.test(t)) d.vat = true; else if (/^(n|no|ไม่)/i.test(t)) d.vat = false; else return "Yes or no?"; } },
    { ask: function(){ return "When should they pay?"; }, opts: function(){ return [["In 7 days", "7"], ["In 15 days", "15"], ["In 30 days", "30"]]; },
      take: function(t, d){ var n = daysOf(t); if (n == null) return "Tell me a number of days, like 15."; d.days = n; } },
    { ask: function(){ var d = chat.flow.d, tot = d.amt * (d.vat ? 1.07 : 1); return "Here it is: " + d.to + ", " + d.what + ", " + baht(Math.round(tot * 100) / 100) + (d.vat ? " with VAT" : "") + ", due " + nice(addDays(today(), d.days)) + ". Shall I create it?"; },
      extra: function(){ return [{ l: "Create invoice", acc: 1, fn: function(){ var d = chat.flow.d; var v = { id: nextInvNo(u), to: d.to, email: "", issued: today(), due: addDays(today(), d.days), items: [[d.what, 1, d.amt]], vat: !!d.vat, paid: "" }; if (d.file) v.file = d.file; u.invoices = u.invoices || []; u.invoices.push(v); save(); endFlow(); refresh(); openInvoice(v); toast(L("Invoice " + v.id + " created", "สร้างใบแจ้งหนี้ " + v.id + " แล้วค่ะ")); } },
        { l: "Use the full form", fn: function(){ endFlow(); newInvoice(); } }]; },
      take: function(t){ if (/^(y|yes|ok|create|ใช่|ตกลง)/i.test(t)){ $("#b-opts .pill.acc").click(); return "Creating it."; } return "Tap Create invoice, or Use the full form to add more lines."; } }
  ] };
  chat.flow.d.vat = vatOn;
  flowStep(chat.flow, "");
}
function startPayFlow(file){
  var u = me();
  chat.flow = { d: { file: file || null, pp: "" }, i: 0, steps: [
    { ask: function(){ return file ? "Got the bill. Who is it from? Type their name." : "Who do you need to pay? Type their name."; }, suggest: function(){ return contactNames(u, "out"); },
      take: function(t, d){ if (t.length < 2) return "Type who you're paying, please."; d.to = matchName(contactNames(u, "out"), t); d.isNew = d.to === t && contactNames(u, "out").indexOf(t) < 0; } },
    { ask: function(){ return "How much?"; }, take: function(t, d){ var n = amtOf(t); if (!(n > 0)) return "I need an amount, like 12,500."; d.amt = n; } },
    { ask: function(){ return "What is it? Stock you sell, a business expense, or equipment?"; }, skip: function(){ return serviceCo(u); }, opts: function(){ return [["For resale (stock)", "stock"], ["Business expense", "expense"], ["Equipment", "asset"]]; },
      take: function(t, d){ d.kind = /stock|resale|สต็อก|ขาย/i.test(t) ? "stock" : /equip|อุปกรณ์|asset/i.test(t) ? "asset" : "expense"; } },
    { ask: function(){ return "When is it due?"; }, opts: function(){ return [["Today", "0"], ["In 7 days", "7"], ["In 30 days", "30"]]; },
      take: function(t, d){ var n = daysOf(t); if (n == null) return "Tell me when, like today or in 7 days."; d.days = n; } },
    { ask: function(){ return "Do you have their PromptPay ID? A phone number or a 13-digit ID. I turn it into a QR code you can scan."; }, opts: function(){ return [["Skip", "skip"]]; },
      take: function(t, d){ if (/^skip|^no|ไม่มี|ข้าม/i.test(t)){ d.pp = ""; return; } var x = t.replace(/\D/g, ""); if (!(x.length === 10 || x.length === 13)) return "A 10-digit phone number or a 13-digit ID, or tap Skip."; d.pp = x; } },
    { ask: function(){ var d = chat.flow.d; return "Pay " + d.to + " " + baht(d.amt) + ", due " + nice(addDays(today(), d.days)) + (d.pp ? ", by PromptPay." : ".") + " Save it?"; },
      extra: function(){ return [{ l: "Save bill", acc: 1, fn: function(){ var d = chat.flow.d; var v = { id: "b" + Date.now(), to: d.to, amount: d.amt, date: today(), kind: d.kind || "", due: addDays(today(), d.days), pp: d.pp, note: "", paid: "" }; if (d.file) v.file = d.file; u.bills = u.bills || []; u.bills.push(v); save(); endFlow(); refresh(); openBill(v); toast(L("Bill saved", "บันทึกบิลแล้วค่ะ")); } },
        { l: "Use the full form", fn: function(){ endFlow(); newBill(); } }]; },
      take: function(t){ if (/^(y|yes|ok|save|ใช่|ตกลง)/i.test(t)){ $("#b-opts .pill.acc").click(); return "Saving it."; } return "Tap Save bill, or Use the full form."; } }
  ] };
  flowStep(chat.flow, "");
}

/* ── one Upload for everything: statements, receipts, bills, invoices, papers ── */
function anyUpload(f){
  var u = me(), ext = (f.name.split(".").pop() || "").toLowerCase(), meta = { name: f.name, size: f.size, at: Date.now() };
  chat.flow = null;
  if (["csv", "xlsx", "xls"].indexOf(ext) >= 0){
    if (gated(u)) return tgSays(f.name, "Bank statements open once the company is registered.", [{ l: "Continue registration", acc: 1, fn: function(){ endFlow(); go("register"); } }]);
    $("#b-pop").hidden = true; openUpload(); takeFile(f); return;
  }
  if (f.size > MAX) return tgSays(f.name, "That file is " + size(f.size) + ". The limit is 10 MB.");
  if (!f.size) return tgSays(f.name, L("That file is empty. Try it again.", "ไฟล์นี้ว่างเปล่า ลองใหม่อีกครั้งนะคะ"));
  if (!(/^image\//.test(f.type) || ext === "pdf" || /^(heic|heif|jpg|jpeg|png|webp)$/.test(ext))) return tgSays(f.name, "I can read photos, PDFs, and CSV or Excel statements. That file type doesn't work here.");
  var keep = function(kind){ u.docs = (u.docs || []).concat([{ name: f.name, size: f.size, at: Date.now(), kind: kind }]); save(); };
  var opts = [
    { l: "A receipt", fn: function(){ if (!u.hasData){ keep("Receipts"); endFlow("Saved with your receipts. Once a statement is in, I match receipts to payments."); return; } chat.flow = null; tgSays("A receipt", fileReceipt(f)); } },
    { l: "A bill to pay", fn: function(){ startPayFlow(meta); } },
    { l: "An invoice I sent", fn: function(){ startInvoiceFlow(meta); } },
    { l: "A company paper", fn: function(){ keep("Company"); endFlow("Filed under Company in Settings, Files."); } },
    { l: "A bank statement", fn: function(){ endFlow("I can't read PDF or photo statements in this test build. Download the CSV or Excel version from your banking app and upload that."); } }
  ];
  tgSays(f.name, "Thanks. What is it?", opts.concat([{ l: "Cancel", fn: function(){ endFlow(); } }]));
}
(function(){
  $$("#app .js-anyup").forEach(function(b){ b.addEventListener("click", function(){ $("#b-chatfile").click(); }); });
  var pop = $("#b-pop"); if (pop) $("#b-popx").addEventListener("click", function(){ chat.flow = null; popOpts([]); });
})();

/* ── registration helpers ── */
function thaiIdOk(s){ if (!/^\d{13}$/.test(s)) return false; var t = 0; for (var i = 0; i < 12; i++) t += +s[i] * (13 - i); return (11 - t % 11) % 10 === +s[12]; }
var BADWORDS = [["ธนาคาร", "bank"], ["ประกันภัย", "insurance"], ["ประกันชีวิต", "life insurance"], ["หลักทรัพย์", "securities"], ["มหาวิทยาลัย", "university"], ["กองทุน", "fund"], ["ราช", "royal"], ["สหกรณ์", "cooperative"], ["มูลนิธิ", "foundation"], ["รัฐบาล", "government"]];
function nameWarn(n){
  n = (n || "").trim(); if (!n) return "";
  if (/[A-Za-z]/.test(n) && !/[฀-๿]/.test(n)) return "DBD needs the name in Thai letters. Write how it sounds in Thai, like แบงค็อก ไบท์ส. The English name goes below.";
  if (/บริษัท|จำกัด/.test(n)) return "Leave out บริษัท and จำกัด. I add them for you.";
  var b = BADWORDS.filter(function(w){ return n.indexOf(w[0]) >= 0; })[0];
  if (b) return "Names with " + b[0] + " (" + b[1] + ") need special permission. Pick another word if you can.";
  return "";
}
var OBJ = {
  "Restaurant": ["Operate restaurants and sell food and drinks", "Provide catering and event food services", "Sell food through delivery apps and online channels"],
  "Retail / Shopfront": ["Retail sale of general goods", "Import and distribute goods for sale", "Sell goods online"],
  "Online / E-commerce": ["Sell goods through websites, marketplaces and social media", "Provide online marketing and fulfilment services", "Import goods for online sale"],
  "Cafe / Bakery": ["Operate cafés and sell coffee, drinks and baked goods", "Produce and sell bakery products wholesale", "Provide catering for events"],
  "Beauty / Salon": ["Operate beauty salons, spas and hair services", "Sell beauty and personal care products", "Provide training in beauty services"],
  "Services / Agency": ["Provide consulting and professional services", "Provide marketing, design and advertising services", "Provide IT and software services"],
  "Manufacturing": ["Manufacture and process goods", "Sell manufactured goods wholesale and retail", "Import raw materials and export finished goods"],
  "Other": ["Carry on trade and services in general", "Buy, sell, import and export goods", "Provide services to businesses and the public"]
};
var ZIPPROV = { "10": "Bangkok", "11": "Nonthaburi", "12": "Pathum Thani", "13": "Phra Nakhon Si Ayutthaya", "20": "Chon Buri", "21": "Rayong", "50": "Chiang Mai", "57": "Chiang Rai", "73": "Nakhon Pathom", "74": "Samut Sakhon", "76": "Phetchaburi", "77": "Prachuap Khiri Khan", "80": "Nakhon Si Thammarat", "81": "Krabi", "83": "Phuket", "84": "Surat Thani", "90": "Songkhla", "40": "Khon Kaen", "30": "Nakhon Ratchasima", "34": "Ubon Ratchathani", "41": "Udon Thani", "65": "Phitsanulok" };
function regFees(cap){ var u = Math.ceil(cap / 100000); return Math.min(25000, Math.max(500, u * 50)) + Math.min(250000, Math.max(5000, u * 500)); }
function chipRow(items, on){ var c = el("div", "chips qch"); items.forEach(function(x){ var b2 = el("button", "", x[0]); b2.type = "button"; if (x[2]) b2.setAttribute("aria-pressed", "true"); b2.addEventListener("click", function(){ on(x[1]); }); c.appendChild(b2); }); return c; }

/* ── settings, in tabs so nothing crowds ── */
/* two pages: Company settings (this company only) and Your account (you, whichever company is open) */
var setTab = "account", PTABS = [["account", "Profile"], ["notif", "Notifications"], ["security", "Security"]], CTABS = [["company", "Company"], ["team", "Team"], ["apps", "Apps"], ["files", "Files"], ["billing", "Plan"]];
function setScope(){ return PTABS.some(function(t){ return t[0] === setTab; }) ? "you" : "co"; }
function renderSettings(){
  var u = me(), root = $("#b-settings"), oldNav = $(".stabs", root), keepX = oldNav ? oldNav.scrollLeft : 0; root.textContent = ""; root.classList.remove("in");
  var you = setScope() === "you", STABS = you ? PTABS : CTABS;
  var h = el("div", "pgh"); h.appendChild(el("h1", "", you ? "Your account" : "Company settings"));
  var hp = el("p", "", you ? L("Your profile, sign-in and preferences. Changes save as you type.", "โปรไฟล์ การเข้าสู่ระบบ และการตั้งค่าของคุณ บันทึกให้อัตโนมัติขณะพิมพ์") : coLabel(u) + L(" · Changes save as you type.", " · บันทึกให้อัตโนมัติขณะพิมพ์")); hp.setAttribute("data-noi18n", ""); h.appendChild(hp); root.appendChild(h);
  var nav = el("div", "chips stabs"); nav.setAttribute("role", "group"); nav.setAttribute("aria-label", L("Sections", "หมวด"));
  STABS.forEach(function(t){ var b = el("button", "", t[1]); b.type = "button"; b.setAttribute("aria-pressed", String(setTab === t[0])); b.addEventListener("click", function(){ setTab = t[0]; renderSettings(); }); nav.appendChild(b); });
  root.appendChild(nav);
  nav.scrollLeft = keepX;
  var on = $('[aria-pressed="true"]', nav);
  if (on) requestAnimationFrame(function(){ var l = on.offsetLeft - nav.offsetLeft, r = l + on.offsetWidth; if (l < nav.scrollLeft + 16 || r > nav.scrollLeft + nav.clientWidth - 16) nav.scrollTo({ left: Math.max(0, l - (nav.clientWidth - on.offsetWidth) / 2), behavior: keepX ? "smooth" : "auto" }); });
  var T = setTab;
  if (T === "account"){ profileCard(u, root); appearanceCard(u, root); accountCard(u, root); }
  else if (T === "notif") notifCard(u, root);
  else if (T === "company"){ companyCard(u, root); recordsCard(u, root); }
  else if (T === "team"){ paySetCard(u, root); accessCard(u, root); }
  else if (T === "apps"){ var cn = card("Connected apps"); cn.appendChild(connList(u, function(){ renderSettings(); })); root.appendChild(cn); if (!gated(u)) banksCard(u, root); }
  else if (T === "files"){ filesCard(u, root); if (!gated(u)) dataCard(u, root); }
  else if (T === "security"){ securityCard(u, root); tfaCard(u, root); deleteCard(u, root); }
  else if (T === "billing") billingCard(u, root);
  /* a quiet way across to the other page */
  var sw = el("button", "set-sw"); sw.type = "button"; sw.setAttribute("data-noi18n", "");
  sw.appendChild(document.createTextNode(you ? L("Settings for ", "ตั้งค่าของ ") + coLabel(u) : L("Your account settings", "ตั้งค่าบัญชีของคุณ")));
  sw.insertAdjacentHTML("beforeend", '<svg class="i"><use href="#i-chevr"/></svg>');
  sw.addEventListener("click", function(){ setTab = you ? "company" : "account"; renderSettings(); scrollTo(0, 0); }); root.appendChild(sw);
}
function profileCard(u, root){
  var c = card("Your profile"), g = el("div", "fgrid");
  g.appendChild(fld("Full name", u.name, { saved: 1, on: function(v){ if (!v.trim()) return "Please add your name"; u.name = v.trim(); save(); return ""; } }));
  g.appendChild(fld("What I call you", u.nick || first(u), { saved: 1, on: function(v){ u.nick = v.trim(); save(); } }));
  g.appendChild(fld("Email", u.email, { ro: 1 }));
  g.appendChild(fld("Phone", u.phone || "", { saved: 1, mode: "tel", ph: "081 234 5678", on: function(v, inp){ inp.value = v.replace(/[^\d+ ]/g, ""); u.phone = inp.value; save(); return u.phone && u.phone.replace(/\D/g, "").length < 9 ? "At least 9 digits" : ""; } }));
  g.appendChild(fld("Role", u.path === "new" && !(u.reg && u.reg.submitted) ? L("Founder", "ผู้ก่อตั้ง") : L("Owner", "เจ้าของ"), { ro: 1 }));
  g.appendChild(fld("Time zone", "Bangkok (GMT+7)", { ro: 1 }));
  c.appendChild(g);
  var lr = el("div", "frow"); lr.appendChild(el("b", "", "Language")); lr.appendChild(langSeg()); c.appendChild(lr);
  c.appendChild(el("p", "tnote", "Screens switch straight away. ThuraGirl answers in the language you write in."));
  root.appendChild(c);
}
function appearanceCard(u, root){
  var ap = card("Appearance"), row = el("div", "frow"); row.appendChild(el("b", "", "Theme"));
  var labels = { auto: "Auto", day: "Day", night: "Night" }, sg = seg(["Auto", "Day", "Night"], labels[u.theme || "auto"], function(v){ u.theme = v.toLowerCase(); db.theme = u.theme; save(); applyTheme(); });
  sg.classList.add("on-soft"); row.appendChild(sg); ap.appendChild(row); root.appendChild(ap);
}
function accountCard(u, root){
  var ac = card("Account"), r2 = el("div", "chips");
  r2.appendChild(btn("pill soft act", "Sign out", function(){ db.session = ""; save(); suStep = 0; toAuth("login"); }));
  r2.appendChild(btn("pill soft act danger", eraseArmed ? "Tap again to erase everything" : "Erase this test account", function(){ if (!eraseArmed){ eraseArmed = true; renderSettings(); return; } eraseArmed = false; delete db.users[u.email]; db.session = ""; save(); suStep = 0; toAuth(""); }));
  ac.appendChild(r2); ac.appendChild(el("p", "tnote", "Test build: this account lives only in this browser. Signing in on another device will not find it."));
  root.appendChild(ac);
}
function banksCard(u, root){
  var bk = card("Bank statements");
  if (!u.banks.length) bk.appendChild(el("p", "st-p", "No statements yet. Upload one and I build your dashboard from it."));
  u.banks.forEach(function(b){ var r = el("div", "docrow"), tx = el("div", "tx"); tx.appendChild(el("b", "", b.bank + " ···· " + b.acct.slice(-4))); tx.appendChild(el("span", "", (b.to ? "Up to " + nice(b.to) + " · " : "") + "uploaded " + ago(b.at, true))); r.appendChild(tx); r.appendChild(btn("pill soft act", "Upload", function(){ openUpload(b); })); bk.appendChild(r); });
  var ub = btn("pill soft act", u.banks.length ? "Add another bank" : "Upload a statement", function(){ openUpload(); }); ub.style.justifySelf = "start"; bk.appendChild(ub);
  root.appendChild(bk);
}
function companyCard(u, root){
  var co = card("Company");
  if (u.path === "new"){
    co.appendChild(el("p", "st-p", u.reg.submitted ? "Your registration has been submitted." : "Not registered yet. " + (regLeft(u) ? regLeft(u) + " of 5 parts still need you." : "Everything is ready to submit.")));
    var rb = btn("pill soft act", u.reg.submitted ? "View registration" : "Continue registration", function(){ go("register"); }); rb.style.justifySelf = "start"; co.appendChild(rb);
    root.appendChild(co); return;
  }
  var g2 = el("div", "fgrid"), c = u.company;
  g2.appendChild(fld("Registered company name", c.name, { saved: 1, on: function(v){ if (v.trim().length < 2) return "At least 2 characters"; c.name = v.trim(); save(); $("#b-co-n").textContent = coName(u); $("#b-co-i").textContent = initials(coName(u)); return ""; } }));
  g2.appendChild(fld("Tax ID", c.taxid, { saved: 1, mode: "numeric", max: 13, on: function(v, inp){ inp.value = v.replace(/\D/g, ""); if (inp.value.length !== 13) return "Exactly 13 digits"; if (taxTaken(inp.value, u)) return "This company is already on ThuraGirl"; c.taxid = inp.value; save(); return ""; } }));
  g2.appendChild(fld("Registered address", c.addr, { saved: 1, wide: 1, on: function(v){ if (v.trim().length < 5) return "At least 5 characters"; c.addr = v.trim(); save(); return ""; } }));
  g2.appendChild(fld("Business type", c.type, { saved: 1, options: TYPES.map(function(t){ return [t[0], t[0]]; }), on: function(v){ c.type = v; save(); return ""; } }));
  co.appendChild(g2); co.appendChild(vatRows(u, function(){ renderSettings(); paintSetup(); setCount(); toast("Saved"); }));
  root.appendChild(co);
  var cv = card("Company verification"), vb = verifyBlock(u, function(){ renderSettings(); paintSetup(); setCount(); }); while (vb.firstChild) cv.appendChild(vb.firstChild); root.appendChild(cv);
}

/* company records: from the registration, or pulled from DBD and confirmed */
var DBDDEMO = { "0105561023456": { reg: "2018-06-22", capital: 2000000, par: 100, status: "Active", signing: "Any one director signs and affixes the company seal",
  directors: ["Chet Suriya", "Pimchanok Wongsa"], holders: [["Chet Suriya", 12000], ["Pimchanok Wongsa", 6000], ["Somchai Saetang", 2000]], objectives: 4 } };
function recordsFromReg(u){
  var r = u.reg, sc = shareCount(r);
  return { src: "reg", capital: num(r.capital), par: num(r.par), signing: r.signing, reg: "", status: r.submitted ? "Submitted to DBD" : "Not registered yet",
    directors: r.people.filter(function(p){ return p.roles.d; }).map(pname), holders: r.people.filter(holder).map(function(p){ return [pname(p), num(p.shares) || 0]; }), objectives: lines(r.objectives).length, shares: sc };
}
function autoRecords(u){
  if (u.path === "new" || u.records || !u.company || u.company.taxid.length !== 13) return;
  var d = DBDDEMO[u.company.taxid];
  u.records = d ? JSON.parse(JSON.stringify(d)) : { reg: "", capital: 0, par: 0, status: "", signing: "", directors: [], holders: [], objectives: 0, miss: 1 };
  u.records.src = "dbd"; u.records.at = Date.now(); u.records.ok = false; save();
}
function recordsCard(u, root){
  var c = card("Company records"), R = u.path === "new" ? recordsFromReg(u) : u.records;
  if (u.path !== "new" && !R){
    c.appendChild(el("p", "st-p", "Directors, shareholders, capital and signing rules. I pull them from DBD with your tax ID, and you check them."));
    var pb = btn("pill acc", "Pull my records from DBD", function(){
      pb.disabled = true; pb.textContent = "Asking DBD…";
      setTimeout(function(){
        var d = DBDDEMO[u.company.taxid];
        u.records = d ? JSON.parse(JSON.stringify(d)) : { reg: "", capital: 0, par: 0, status: "", signing: "", directors: [], holders: [], objectives: 0, miss: 1 };
        u.records.src = "dbd"; u.records.at = Date.now(); u.records.ok = false; save(); renderSettings();
      }, calm ? 0 : 900);
    }, "i-arrow"); pb.style.justifySelf = "start"; c.appendChild(pb);
    c.appendChild(el("p", "tnote", "Test build: only the demo tax ID 0105561023456 returns records. The live app asks DBD for every company."));
    root.appendChild(c); return;
  }
  if (R.miss) c.appendChild(el("p", "ferrB", "DBD has no record for this tax ID in the test build. Add them below, or upload your company affidavit and BOJ.5 and I read them."));
  if (R.src === "dbd" && !R.ok) c.appendChild(el("div", "confirm-note", "From DBD " + ago(R.at, true) + ". Check each line, fix anything out of date, then confirm."));
  if (R.src === "reg") c.appendChild(el("p", "st-p", "From your registration. " + (u.reg.submitted ? "These become the official records once DBD registers the company." : "Change them in the registration.")));
  var dl = el("dl", "recs");
  function row(k, v){ dl.appendChild(el("dt", "", k)); dl.appendChild(el("dd", "", v || "Not set")); }
  row("Status", R.status); if (R.reg) row("Registered", niceY(R.reg)); row("Registered capital", R.capital ? baht(R.capital) + (R.par ? " · " + money(R.capital / R.par) + " shares of " + baht(R.par) : "") : ""); row("Who can sign", R.signing); row("Objectives", R.objectives ? R.objectives + " on file" : "");
  c.appendChild(dl);
  var edit = R.src === "dbd";
  function list(title, items, add, fmt, rm){
    c.appendChild(el("b", "regsub", title + " · " + items.length));
    var rows = el("div", "ob-rows");
    items.forEach(function(x, i){ var r = el("div", "ob-row"), nm = typeof x === "string" ? x : x[0]; r.appendChild(el("span", "ob-av", initials(nm))); var t = el("div", "tx"); t.appendChild(el("b", "", nm)); if (fmt) t.appendChild(el("span", "", fmt(x))); r.appendChild(t); if (edit) r.appendChild(btn("pill soft act", "Remove", function(){ rm(i); })); rows.appendChild(r); });
    c.appendChild(rows); if (edit) c.appendChild(add);
  }
  var tot = R.holders.reduce(function(a, h){ return a + h[1]; }, 0);
  var nd = { n: "" }, addD = el("div", "addrow"); addD.appendChild(fld("Add a director", "", { ph: "Full name", on: function(v){ nd.n = v; } })); addD.appendChild(btn("pill soft act", "Add", function(){ if (nd.n.trim().length < 2) return; R.directors.push(nd.n.trim()); R.ok = false; save(); renderSettings(); toast(L("Director added. A change of directors must also be filed with DBD within 14 days.", "เพิ่มกรรมการแล้ว\nการเปลี่ยนกรรมการต้องแจ้งกรมพัฒน์ฯ ภายใน 14 วันด้วยนะคะ")); }));
  list("Directors", R.directors, addD, null, function(i){ R.directors.splice(i, 1); R.ok = false; save(); renderSettings(); });
  var nh = { n: "", s: "" }, addH = el("div", "addrow two"); addH.appendChild(fld("Add a shareholder", "", { ph: "Full name", on: function(v){ nh.n = v; } })); addH.appendChild(fld("Shares", "", { ph: "0", mode: "numeric", on: function(v, inp){ inp.value = v.replace(/\D/g, ""); nh.s = inp.value; } }));
  addH.appendChild(btn("pill soft act", "Add", function(){ if (nh.n.trim().length < 2 || !(+nh.s > 0)) return; R.holders.push([nh.n.trim(), +nh.s]); R.ok = false; save(); renderSettings(); toast(L("Shareholder added. File an updated BOJ.5 with DBD to make it official.", "เพิ่มผู้ถือหุ้นแล้ว\nยื่น บอจ.5 ฉบับใหม่กับกรมพัฒน์ฯ เพื่อให้มีผลอย่างเป็นทางการนะคะ")); }));
  list("Shareholders", R.holders, addH, function(h){ return money(h[1]) + " shares" + (tot ? " · " + (h[1] / tot * 100).toFixed(1) + "%" : ""); }, function(i){ R.holders.splice(i, 1); R.ok = false; save(); renderSettings(); });
  if (edit){
    if (R.ok) c.appendChild(el("p", "okt", "You confirmed these " + ago(R.ok, true) + "."));
    else { var cf = btn("pill acc", "These are right", function(){ R.ok = Date.now(); save(); renderSettings(); toast(L("Records confirmed", "ยืนยันข้อมูลแล้วค่ะ")); }); cf.style.justifySelf = "start"; c.appendChild(cf); }
    var again = btn("alt", "", function(){ delete u.records; save(); renderSettings(); }); again.innerHTML = "<u>Pull from DBD again</u>"; c.appendChild(again);
  }
  root.appendChild(c);
}

/* two-step sign-in with an authenticator app (TOTP, RFC 6238) */
var B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
function b32(bytes){ var bits = "", out = ""; for (var i = 0; i < bytes.length; i++) bits += ("00000000" + bytes[i].toString(2)).slice(-8); for (var j = 0; j + 5 <= bits.length; j += 5) out += B32[parseInt(bits.substr(j, 5), 2)]; return out; }
function unb32(s){ var bits = "", out = []; s.replace(/=+$/, "").toUpperCase().split("").forEach(function(c){ bits += ("00000" + B32.indexOf(c).toString(2)).slice(-5); }); for (var i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.substr(i, 8), 2)); return new Uint8Array(out); }
function totp(secret, step){
  var c = new Uint8Array(8), n = step; for (var i = 7; i >= 0; i--){ c[i] = n & 255; n = Math.floor(n / 256); }
  return crypto.subtle.importKey("raw", unb32(secret), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]).then(function(k){ return crypto.subtle.sign("HMAC", k, c); }).then(function(sig){
    var h = new Uint8Array(sig), o = h[19] & 15, v = ((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]; return ("000000" + (v % 1e6)).slice(-6);
  });
}
function totpOk(secret, code){ var s = Math.floor(Date.now() / 30000); return Promise.all([s - 1, s, s + 1].map(function(x){ return totp(secret, x); })).then(function(a){ return a.indexOf(code) >= 0; }); }
function tfaCard(u, root){
  var c = card("Two-step sign-in");
  if (u.tfa){
    c.appendChild(el("p", "okt", "On, with an authenticator app. Added " + ago(u.tfa.at, true) + "."));
    c.appendChild(el("p", "st-p", (u.tfa.codes || []).filter(function(x){ return !x.used; }).length + " backup codes left. Each one works once, if you lose your phone."));
    var ch = el("div", "chips");
    ch.appendChild(btn("pill soft act", "New backup codes", function(){ u.tfa.codes = mkCodes(); save(); showCodes(u.tfa.codes); }));
    ch.appendChild(btn("pill soft act danger", u.tfaArm ? "Tap again to turn off" : "Turn off", function(){ if (!u.tfaArm){ u.tfaArm = 1; renderSettings(); return; } delete u.tfaArm; delete u.tfa; save(); renderSettings(); toast(L("Two-step sign-in is off", "ปิดการยืนยันตัวตนสองขั้นตอนแล้วค่ะ")); }));
    c.appendChild(ch); delete u.tfaArm; root.appendChild(c); return;
  }
  c.appendChild(el("p", "st-p", "After your password, I also ask for a 6-digit code from an app like Google Authenticator, Microsoft Authenticator or 1Password."));
  var b = btn("pill soft act", "Set it up", function(){ setupTfa(u); }); b.style.justifySelf = "start"; c.appendChild(b);
  root.appendChild(c);
}
function mkCodes(){ var out = []; for (var i = 0; i < 10; i++){ var r = rnd(5), s = ""; for (var j = 0; j < 5; j++) s += ("0" + r[j].toString(16)).slice(-2); out.push({ c: s.slice(0, 5) + "-" + s.slice(5), used: 0 }); } return out; }
function showCodes(codes){
  var b = openGS("Two-step sign-in", "Your backup codes", "Keep them somewhere safe. Each one works once.");
  var g = el("div", "codes"); codes.forEach(function(x){ g.appendChild(el("code", "", x.c)); }); b.appendChild(g);
  b.appendChild(foot(btn("pill soft", "Copy", function(){ try { navigator.clipboard.writeText(codes.map(function(x){ return x.c; }).join("\n")); toast("Copied"); } catch (e) {} }), btn("pill acc", "Done", function(){ closeGS(); renderSettings(); })));
}
function setupTfa(u){
  var sec = b32(rnd(20)), uri = "otpauth://totp/ThuraGirl:" + encodeURIComponent(u.email) + "?secret=" + sec + "&issuer=ThuraGirl&digits=6&period=30";
  var b = openGS("Two-step sign-in", "Scan this in your authenticator app", "Or type the key by hand.");
  var qb = el("div", "qrbox"), q = el("div", "qr"); qb.appendChild(q); qb.appendChild(el("code", "key", sec.match(/.{1,4}/g).join(" "))); b.appendChild(qb);
  qrSvg(uri).then(function(svg){ q.innerHTML = svg; }, function(){ q.textContent = "QR code didn't load. Type the key instead."; });
  var d = { c: "" }, g = el("div", "fgrid"); g.appendChild(fld("6-digit code from the app", "", { mode: "numeric", max: 6, wide: 1, on: function(v, inp){ inp.value = v.replace(/\D/g, ""); d.c = inp.value; ok.disabled = d.c.length !== 6; } })); b.appendChild(g);
  var er = el("div", "ferrB"); b.appendChild(er);
  var ok = btn("pill acc", "Turn on", function(){ totpOk(sec, d.c).then(function(good){ if (!good){ er.textContent = "That code doesn't match. Check the phone's time is set automatically, and try the newest code."; return; } u.tfa = { secret: sec, at: Date.now(), codes: mkCodes() }; save(); toast(L("Two-step sign-in is on", "เปิดการยืนยันตัวตนสองขั้นตอนแล้วค่ะ")); showCodes(u.tfa.codes); }); }); ok.disabled = true;
  b.appendChild(foot(btn("pill soft", "Cancel", closeGS), ok));
}
function tfaLogin(acc, done){
  var root = $("#su"), body = $(".su-body", root), form = el("form", "su-a"), qt = $(".su-qt", root);
  qt.textContent = ""; qt.appendChild(el("h2", "", "One more step.")); qt.appendChild(el("p", "", "Type the 6-digit code from your authenticator app, or a backup code."));
  var lab = el("label", "sr", "Code"), inp = el("input", "su-in"); inp.id = "li-code"; inp.autocomplete = "one-time-code"; inp.inputMode = "numeric"; inp.placeholder = "123456"; form.appendChild(lab); form.appendChild(inp);
  var err = el("div", "ferrB"); form.appendChild(err);
  var nb = el("button", "su-next"); nb.type = "submit"; nb.innerHTML = '<span class="lbl">Verify</span><svg class="i"><use href="#i-arrow"/></svg>'; form.appendChild(nb);
  form.addEventListener("submit", function(ev){
    ev.preventDefault(); var v = inp.value.trim().toLowerCase();
    var bc = (acc.tfa.codes || []).filter(function(x){ return !x.used && x.c === v; })[0];
    if (bc){ bc.used = Date.now(); save(); done(); return; }
    totpOk(acc.tfa.secret, v.replace(/\D/g, "")).then(function(g){ if (g) done(); else err.textContent = "That code doesn't match. Try the newest one."; });
  });
  var old = $("form", body); body.replaceChild(form, old); setTimeout(function(){ inp.focus(); }, 0);
}

/* plan and billing: the page is ready; payments go through Beam once Surf's backend is live */
var PLANS = [["standard", "Standard", 1999, ["200 documents a month", "500 bank and platform lines, 300 chat messages", "3 sign-ins, payroll for up to 10 staff", "VAT, withholding tax and social security every month"]],
  ["pro", "Pro", 3999, ["1,000 documents a month", "3,000 bank and platform lines, 1,500 chat messages", "10 sign-ins, payroll for up to 50 staff", "Everything in Standard, with higher limits"]]];
function billingCard(u, root){
  var c = card("Your plan"), trialEnd = addDays(iso(new Date(u.created || Date.now())), 14), cur = u.plan || "";
  c.appendChild(el("p", "st-p", cur ? "You're on " + PLANS.filter(function(p){ return p[0] === cur; })[0][1] + (u.planPending ? ". Payment is waiting for checkout." : ".") : "Free trial until " + niceY(trialEnd) + ". Pick a plan whenever you're ready; nothing is charged until the trial ends."));
  var g = el("div", "plans");
  PLANS.forEach(function(p){
    var on = cur === p[0], b = el("div", "plan" + (on ? " on" : ""));
    var hd = el("div", "plh"); hd.appendChild(el("b", "", p[1])); if (p[0] === "standard") hd.appendChild(el("span", "tag", "Most popular")); b.appendChild(hd);
    var pr = el("div", "plp"); pr.appendChild(el("b", "num", baht(p[2]))); pr.appendChild(el("span", "", " a month")); b.appendChild(pr);
    var ul = el("ul"); p[3].forEach(function(f){ var li = el("li"); li.innerHTML = '<svg class="i"><use href="#i-check"/></svg>'; li.appendChild(document.createTextNode(f)); ul.appendChild(li); }); b.appendChild(ul);
    b.appendChild(btn("pill " + (on ? "soft" : "acc") + " wide", on ? "Your plan" : cur ? "Switch to " + p[1] : "Choose " + p[1], on ? null : function(){ checkout(u, p); }));
    g.appendChild(b);
  });
  c.appendChild(g);
  c.appendChild(el("p", "tnote", "Prices in baht, before VAT. Pay yearly and get 2 months free."));
  root.appendChild(c);
  var pm = card("Payment and receipts");
  pm.appendChild(el("p", "st-p", u.planPending ? "Checkout is ready to open on Beam, our payment partner. Card details are typed on Beam's page, never in ThuraGirl." : "Pay by card or PromptPay through Beam, our payment partner. Card details are typed on Beam's page, never in ThuraGirl."));
  pm.appendChild(el("p", "st-p", "Tax invoices for each payment appear here."));
  if (cur){ var cx = btn("alt", "", function(){ delete u.plan; delete u.planPending; save(); renderSettings(); toast(L("Plan cancelled. The trial or current period runs to its end.", "ยกเลิกแพ็กเกจแล้ว\nช่วงทดลองใช้หรือรอบปัจจุบันยังใช้ได้จนครบกำหนดค่ะ")); }); cx.innerHTML = "<u>Cancel the plan</u>"; pm.appendChild(cx); }
  root.appendChild(pm);
}
function checkout(u, p){
  var b = openGS("Plan", "Switch to " + p[1], baht(p[2]) + " a month, VAT included");
  b.appendChild(el("p", "st-p", "Next you go to Beam's secure checkout to pay by card or PromptPay. Your plan starts as soon as Beam confirms the payment, and renews every month until you cancel."));
  b.appendChild(el("p", "tnote", "Test build: Beam checkout is not connected yet, so this only records your choice."));
  b.appendChild(foot(btn("pill soft", "Not now", closeGS), btn("pill acc", "Continue to payment", function(){ u.plan = p[0]; u.planPending = true; save(); closeGS(); renderSettings(); toast(L(p[1] + " chosen. Payment opens when billing goes live.", "เลือกแพ็กเกจ " + p[1] + " แล้ว\nหน้าชำระเงินจะเปิดเมื่อระบบเก็บเงินพร้อมใช้งานค่ะ")); })));
}

(function(){ var i = $("#b-in"); if (i) i.addEventListener("input", suggestNames); })();

/* ── Thai words for every screen. Exact English → Thai; patterns with numbers live in app85. ── */
var TH = {
  "Fever": "มีไข้", "Family trip": "ไปธุระกับครอบครัว", "Catering order": "งานจัดเลี้ยง", "Public holiday": "วันหยุดนักขัตฤกษ์",
  "Send them by": "ส่งทาง", "Let's make an invoice. Who is it for? Type their name.": "มาออกใบแจ้งหนี้กัน ออกให้ใคร พิมพ์ชื่อได้เลย", "Which customer is this invoice for? Type their name.": "ใบแจ้งหนี้นี้ออกให้ลูกค้าคนไหน พิมพ์ชื่อได้เลย", "Got the bill. Who is it from? Type their name.": "ได้บิลแล้ว บิลจากใคร พิมพ์ชื่อได้เลย", "Who do you need to pay? Type their name.": "ต้องจ่ายใคร พิมพ์ชื่อได้เลย", "New name. I add them to your contacts when this is saved.": "ชื่อใหม่ จะเพิ่มเข้ารายชื่อติดต่อให้เมื่อบันทึก", "Opening a new invoice for you.": "กำลังเปิดใบแจ้งหนี้ใหม่ให้", "Opening a new payment. Add the PromptPay ID and I make a QR code.": "กำลังเปิดรายการจ่ายใหม่ ใส่พร้อมเพย์แล้วจะทำ QR ให้ค่ะ", "Set capital first": "ตั้งทุนก่อน", "Registered already, or one I register for you": "จดทะเบียนแล้ว หรือให้ธุระเกิร์ลจดให้",

  ". You have": " คุณมี", "Add the name and address exactly as registered.": "ใส่ชื่อและที่อยู่ให้ตรงกับที่จดทะเบียน", "Card, cash and QR sales": "ยอดขายบัตร เงินสด และ QR", "Done for now": "พอแค่นี้ก่อน", "Everything else": "อื่น ๆ ทั้งหมด",
  "For sending it": "สำหรับส่ง", "Send to": "ส่งถึง", "vs last month": "เทียบเดือนก่อน", "Tick the box and I lock the month.": "ติ๊กช่องแล้วจะปิดเดือนให้ค่ะ",
  "Operate restaurants and sell food and drinks": "ประกอบกิจการร้านอาหารและจำหน่ายอาหารและเครื่องดื่ม", "Provide catering and event food services": "ให้บริการจัดเลี้ยงและอาหารสำหรับงานอีเวนต์",

  "Screens switch straight away. ThuraGirl answers in the language you write in.": "หน้าจอเปลี่ยนทันที ธุระเกิร์ลตอบเป็นภาษาที่คุณพิมพ์มา",
  "Everything saves as you go.": "บันทึกให้อัตโนมัติ", "Not registered yet.": "ยังไม่ได้จดทะเบียน", "Shareholders": "ผู้ถือหุ้น", "Invoices": "ใบแจ้งหนี้", "Bills": "บิล", "Receipts": "ใบเสร็จ", "Statements": "รายการเดินบัญชี",
  "A clear phone photo is fine; PDF or image, up to 10 MB each.": "ถ่ายด้วยมือถือให้ชัดก็พอ PDF หรือรูปภาพ ไม่เกินไฟล์ละ 10 MB", "The list follows the people and capital you entered.": "รายการนี้ปรับตามบุคคลและทุนที่คุณกรอก",
  "Pick a plan whenever you're ready; nothing is charged until the trial ends.": "เลือกแพ็กเกจเมื่อพร้อม ไม่มีการเรียกเก็บเงินจนกว่าช่วงทดลองจะจบ", "uploaded just now": "อัปโหลดเมื่อสักครู่",
  "Due today": "ครบกำหนดวันนี้", "Due today.": "ครบกำหนดวันนี้", "Your month on one page.": "เดือนของคุณในหน้าเดียว", "Monthly Review Pack": "สรุปประจำเดือน", "Ready to send": "พร้อมส่ง", "Credit account": "เครดิต",
  "These are estimates from your statements, not a filing.": "เป็นตัวเลขประมาณจากรายการเดินบัญชี ยังไม่ใช่การยื่นแบบ", "Open one in Money and tap Remind.": "เปิดในหน้าการเงินแล้วกดทวง",
  "Sample statement loaded.": "โหลดรายการเดินบัญชีตัวอย่างแล้ว", "Cash is up": "เงินสดเพิ่มขึ้น", "Your companies": "บริษัทของคุณ",
  "Have a look around.": "ลองดูรอบ ๆ ได้เลย", "Registering the company is five short parts, whenever you are ready.": "การจดทะเบียนบริษัทมีห้าส่วนสั้น ๆ พร้อมเมื่อไหร่ก็เริ่มได้",
  "Please add your name": "กรุณาใส่ชื่อ", "At least 2 characters": "อย่างน้อย 2 ตัวอักษร", "At least 5 characters": "อย่างน้อย 5 ตัวอักษร", "Exactly 13 digits": "ต้องมี 13 หลักพอดี", "This company is already on ThuraGirl": "บริษัทนี้อยู่ในธุระเกิร์ลแล้ว",
  "Type the customer's name, please.": "พิมพ์ชื่อลูกค้าด้วยนะ", "A short description, please.": "ขอคำอธิบายสั้น ๆ หน่อย", "I need an amount, like 25,000 or 25k.": "ขอจำนวนเงิน เช่น 25,000 หรือ 25k", "Yes or no?": "ใช่หรือไม่",
  "Tell me a number of days, like 15.": "บอกจำนวนวัน เช่น 15", "Creating it.": "กำลังสร้าง", "Tap Create invoice, or Use the full form to add more lines.": "กดสร้างใบแจ้งหนี้ หรือใช้แบบฟอร์มเต็มเพื่อเพิ่มรายการ",
  "Which customer is this invoice for?": "ใบแจ้งหนี้นี้ออกให้ลูกค้าคนไหน", "Got the bill. Who is it from?": "ได้บิลแล้ว บิลจากใคร", "Type who you're paying, please.": "พิมพ์ชื่อคนที่จะจ่ายด้วยนะ", "How much?": "เท่าไหร่",
  "I need an amount, like 12,500.": "ขอจำนวนเงิน เช่น 12,500", "When is it due?": "ครบกำหนดเมื่อไหร่", "Tell me when, like today or in 7 days.": "บอกวันครบกำหนด เช่น วันนี้ หรือภายใน 7 วัน",
  "Do you have their PromptPay ID? A phone number or a 13-digit ID. I turn it into a QR code you can scan.": "มีพร้อมเพย์ของเขาไหม เบอร์โทรหรือเลข 13 หลัก จะทำเป็น QR ให้สแกนจ่ายค่ะ", "Skip": "ข้าม",
  "A 10-digit phone number or a 13-digit ID, or tap Skip.": "เบอร์โทร 10 หลัก หรือเลข 13 หลัก หรือกดข้าม", "Saving it.": "กำลังบันทึก", "Tap Save bill, or Use the full form.": "กดบันทึกบิล หรือใช้แบบฟอร์มเต็ม",
  "Invoices open once the company is registered. Finish the registration first and I'll be ready.": "ใบแจ้งหนี้จะเปิดใช้ได้เมื่อจดทะเบียนบริษัทแล้ว กรอกการจดทะเบียนให้เสร็จก่อนนะ", "Bank statements open once the company is registered.": "รายการเดินบัญชีจะเปิดใช้ได้เมื่อจดทะเบียนบริษัทแล้ว",
  "Thanks. What is it?": "ขอบคุณ ไฟล์นี้คืออะไร", "A receipt": "ใบเสร็จ", "I can read photos, PDFs, and CSV or Excel statements. That file type doesn't work here.": "ธุระเกิร์ลอ่านได้ทั้งรูปภาพ PDF และรายการเดินบัญชี CSV หรือ Excel ไฟล์ประเภทนี้ใช้ไม่ได้",
  "Leave out บริษัท and จำกัด. I add them for you.": "ไม่ต้องใส่ บริษัท และ จำกัด เติมให้เอง", "DBD needs the name in Thai letters. Write how it sounds in Thai, like แบงค็อก ไบท์ส. The English name goes below.": "DBD ต้องการชื่อเป็นตัวอักษรไทย เขียนตามเสียงอ่าน เช่น แบงค็อก ไบท์ส ส่วนชื่ออังกฤษใส่ด้านล่าง",
  // shell and navigation
  "Home": "หน้าหลัก", "Money": "การเงิน", "Finance": "การเงิน", "See finance": "ดูการเงิน", "Finance fills in once you upload a bank statement.": "หน้าการเงินจะขึ้นเมื่อคุณอัปโหลดรายการเดินบัญชี", "Open one in Finance and tap Remind.": "เปิดในหน้าการเงินแล้วกดทวง", "Morning brief": "สรุปยามเช้า", "The Morning Brief": "สรุปยามเช้า", "Settings": "ตั้งค่า", "Back": "กลับ", "Back to Home": "กลับหน้าหลัก",
  "Ask ThuraGirl": "ถามธุระเกิร์ล", "Speak": "พูด", "Send": "ส่ง", "Upload": "อัปโหลด", "Invoice": "ใบแจ้งหนี้", "Pay": "จ่าย", "Close": "ปิด", "Close reply": "ปิดคำตอบ",
  "Dismiss": "ปิด", "Cancel": "ยกเลิก", "Continue": "ต่อไป", "Done": "เสร็จแล้ว", "Edit": "แก้ไข", "Remove": "ลบ", "Add": "เพิ่ม", "Open": "เปิด", "View": "ดู", "Review": "ตรวจดู",
  "Approve": "อนุมัติ", "Yes": "ใช่", "No": "ไม่", "Both": "ทั้งสองแบบ", "On": "เปิด", "Off": "ปิด", "Not now": "ไว้ทีหลัง", "Got it": "เข้าใจแล้ว", "Optional": "ไม่บังคับ",
  "Update": "อัปเดต", "Interest": "ดอกเบี้ยรับ", "Connect": "เชื่อมต่อ", "Invite": "เชิญ", "Remind": "ทวง", "Register": "จดทะเบียน", "Set up": "ตั้งค่า", "Set it up": "ตั้งค่าเลย", "Turn on": "เปิดใช้", "Verify now": "ยืนยันตอนนี้",
  "Today": "วันนี้", "just now": "เมื่อสักครู่", "Saved": "บันทึกแล้ว", "Copied": "คัดลอกแล้ว", "Cleared": "ล้างแล้ว", "Not set": "ยังไม่ได้ตั้ง", "Not yet": "ยังไม่", "Not yet.": "ยังไม่มี",
  "Month": "เดือน", "Quarter": "ไตรมาส", "Year": "ปี", "This month": "เดือนนี้", "Period": "ช่วงเวลา", "Status": "สถานะ", "Total": "รวม", "Subtotal": "รวมก่อน VAT", "Amount": "จำนวนเงิน", "Due": "ครบกำหนด",
  "In": "เข้า", "Out": "ออก", "Kept": "เหลือ", "Invoiced sales": "ยอดขายตามใบแจ้งหนี้", "Cost of goods sold": "ต้นทุนขาย", "Keeps cost of sales and profit right": "ให้ต้นทุนขายและกำไรถูกต้อง", "Count": "นับ", "Close the month with what is on the shelves, so cost of goods sold and profit come out right.": "ปิดเดือนด้วยสต็อกที่มีจริง เพื่อให้ต้นทุนขายและกำไรถูกต้อง", "Net": "สุทธิ", "Costs": "ค่าใช้จ่าย", "Profit": "กำไร", "Revenue": "รายได้", "Expenses": "ค่าใช้จ่าย", "Wages": "ค่าจ้าง", "Rent": "ค่าเช่า", "Utilities": "ค่าน้ำค่าไฟ", "Marketing": "การตลาด",
  "Stock and supplies": "สินค้าและวัตถุดิบ", "Other costs": "ค่าใช้จ่ายอื่น", "Tax and social security": "ภาษีและประกันสังคม", "Card sales": "ยอดขายบัตร", "QR payments": "รับชำระผ่าน QR", "Transfers from customers": "เงินโอนจากลูกค้า",
  "Delivery and marketplaces": "เดลิเวอรีและมาร์เก็ตเพลส", "Supplier payments": "จ่ายซัพพลายเออร์", "Payouts and fees": "เงินโอนเข้าและค่าธรรมเนียม", "Payroll": "เงินเดือน",
  "Mon": "จ.", "Tue": "อ.", "Wed": "พ.", "Thu": "พฤ.", "Fri": "ศ.", "Sat": "ส.", "Sun": "อา.",
  "Jan": "ม.ค.", "Feb": "ก.พ.", "Mar": "มี.ค.", "Apr": "เม.ย.", "May": "พ.ค.", "Jun": "มิ.ย.", "Jul": "ก.ค.", "Aug": "ส.ค.", "Sep": "ก.ย.", "Oct": "ต.ค.", "Nov": "พ.ย.", "Dec": "ธ.ค.",
  "English": "English", "Thai": "ไทย", "Foreign": "ต่างชาติ", "thuragirl": "thuragirl",

  // home
  "Needs you": "รอคุณอยู่", "Needs your yes": "รอคุณกดยืนยัน", "Tasks that need you": "งานที่รอคุณ", "Coming up": "เร็ว ๆ นี้", "You're all caught up": "เคลียร์ครบแล้ว",
  "Nothing else needs you today.": "วันนี้ไม่มีอะไรรอคุณแล้ว", "Nothing needs you yet": "ยังไม่มีอะไรรอคุณ", "That is everything for today. Ask me anything below.": "วันนี้มีแค่นี้ ถามได้ทุกเรื่องด้านล่างเลยค่ะ",
  "Cash on hand": "เงินสดคงเหลือ", "in the bank": "ในบัญชีธนาคาร", "Cash, last 30 days": "เงินสด 30 วันล่าสุด", "Money in": "เงินเข้า", "Money out": "เงินออก", "Money in and out": "เงินเข้าและออก", "Your money in and out": "เงินเข้าออกของคุณ",
  "Profit this month": "กำไรเดือนนี้", "Profit this quarter": "กำไรไตรมาสนี้", "Profit this year": "กำไรปีนี้", "Profit margin": "อัตรากำไร", "Owed to you": "ลูกค้าค้างจ่าย", "You owe": "คุณค้างจ่าย",
  "Set aside for taxes": "กันไว้จ่ายภาษี", "Tax to set aside (estimate)": "ภาษีที่ควรกันไว้ (ประมาณ)", "See money": "ดูการเงิน", "Upload a statement": "อัปโหลดรายการเดินบัญชี", "Upload a file": "อัปโหลดไฟล์",
  "Add a statement or receipt": "เพิ่มรายการเดินบัญชีหรือใบเสร็จ", "Try it with sample data": "ลองด้วยข้อมูลตัวอย่าง", "Show the sample tasks again": "แสดงงานตัวอย่างอีกครั้ง",
  "Finish setting up": "ตั้งค่าให้เสร็จ", "Finish setup": "ตั้งค่าให้เสร็จ", "Finish setting up your company": "ตั้งค่าบริษัทให้เสร็จ", "Setup": "ตั้งค่า", "Three things": "สามเรื่อง",
  "Three quick things. They also live in Settings, so there is no rush.": "สามเรื่องสั้น ๆ อยู่ในหน้าตั้งค่าด้วย ไม่ต้องรีบ",
  "Connect your bank or upload a statement, and I build your dashboard from it: your cash, money in and out, and what needs you.": "เชื่อมบัญชีธนาคารหรืออัปโหลดรายการเดินบัญชี แล้วธุระเกิร์ลจะสร้างแดชบอร์ดให้ ทั้งเงินสด เงินเข้าออก และเรื่องที่รอคุณ",
  "Money fills in once you upload a bank statement.": "หน้าการเงินจะขึ้นเมื่อคุณอัปโหลดรายการเดินบัญชี", "Upload a bank statement and I will find what does.": "อัปโหลดรายการเดินบัญชี แล้วธุระเกิร์ลจะหาให้ว่ามีอะไรบ้าง",
  "Nothing to show yet.": "ยังไม่มีอะไรให้ดู", "This fills in after your company is registered and its bank account has a statement.": "ส่วนนี้จะขึ้นหลังจดทะเบียนบริษัทและบัญชีธนาคารของบริษัทมีรายการเดินบัญชีแล้ว",
  "Bank statements and your dashboard open once the company is registered. Finish the registration and I take it to DBD for you.": "รายการเดินบัญชีและแดชบอร์ดจะเปิดใช้ได้เมื่อจดทะเบียนบริษัทแล้ว กรอกการจดทะเบียนให้ครบ แล้วธุระเกิร์ลจะยื่นกับ DBD ให้",
  "Have a look around. Registering the company is five short parts, whenever you are ready.": "ลองดูรอบ ๆ ได้เลย การจดทะเบียนบริษัทมีห้าส่วนสั้น ๆ พร้อมเมื่อไหร่ก็เริ่มได้",
  "Welcome to ThuraGirl.": "ยินดีต้อนรับสู่ธุระเกิร์ล", "Welcome back.": "ยินดีต้อนรับกลับมา", "Good morning,": "สวัสดีตอนเช้า", "Good afternoon,": "สวัสดีตอนบ่าย", "Good evening,": "สวัสดีตอนเย็น",
  "Sample statement loaded. 680 transactions read.": "โหลดรายการเดินบัญชีตัวอย่างแล้ว อ่านไป 680 รายการ",
  "Bank statement": "รายการเดินบัญชี", "Bank statements": "รายการเดินบัญชี", "Banks": "ธนาคาร", "Add another bank": "เพิ่มธนาคาร", "Statement in": "รับรายการเดินบัญชีแล้ว",
  "Show K-Bank account number": "แสดงเลขบัญชีกสิกรไทย", "Pay day is today": "วันนี้วันจ่ายเงินเดือน",

  // upload sheet
  "CSV, Excel or PDF from your bank, up to 10 MB.": "ไฟล์ CSV, Excel หรือ PDF จากธนาคาร ไม่เกิน 10 MB", "Take a photo": "ถ่ายรูป", "Use your camera": "ใช้กล้อง", "PDF, JPG or PNG": "PDF, JPG หรือ PNG",

  // chat and guided flows
  "How's my cash?": "เงินสดเป็นยังไงบ้าง", "What's overdue?": "มีอะไรเลยกำหนดบ้าง", "Where did the money go?": "เงินไปไหนหมด", "Who owes me money?": "ใครค้างเงินบ้าง",
  "Show the full P&L": "ดูงบกำไรขาดทุนทั้งหมด",
  "Microphone access is blocked": "ไมโครโฟนถูกบล็อกอยู่",
  "Allow it for this site to talk to me.": "อนุญาตให้เว็บนี้ใช้ไมค์ก่อน แล้วค่อยพูดได้เลยนะคะ",
  "I didn't hear anything": "ไม่ได้ยินเสียงเลยค่ะ",
  "Tap the mic and try again.": "แตะไมค์แล้วลองพูดอีกครั้งนะคะ",
  "Voice input doesn't work in this browser": "เบราว์เซอร์นี้ใช้เสียงพิมพ์ไม่ได้",
  "Try Chrome, Edge or Safari.": "ลองใช้ Chrome, Edge หรือ Safari",
  "Voice input could not start": "เริ่มรับเสียงไม่ได้",
  "Bank": "ธนาคาร",
  "Choose a bank": "เลือกธนาคาร",
  "Account number": "เลขที่บัญชี",
  "Digits only": "ตัวเลขเท่านั้น",
  "At least the last 4 digits": "อย่างน้อย 4 หลักสุดท้าย",
  "Balance at the end of this statement": "ยอดคงเหลือ ณ วันสุดท้ายของรายการเดินบัญชีนี้",
  "The file has no balance column": "ไฟล์นี้ไม่มีคอลัมน์ยอดคงเหลือ",
  "Use the sample": "ใช้ข้อมูลตัวอย่าง",
  "Your bank's app or website can export statements as CSV or Excel. The file is read here, in your browser, and is not sent anywhere.": "แอปหรือเว็บไซต์ของธนาคารส่งออกรายการเดินบัญชีเป็น CSV หรือ Excel ได้ ไฟล์จะถูกอ่านในเบราว์เซอร์นี้ ไม่ถูกส่งไปที่ไหน",
  "Choose a file or drop it here": "เลือกไฟล์ หรือลากมาวางตรงนี้",
  "CSV or Excel from your bank, up to 10 MB": "CSV หรือ Excel จากธนาคาร ไม่เกิน 10 MB",
  "Reading…": "กำลังอ่าน…",
  "Replace the file": "เปลี่ยนไฟล์",
  "I can't read PDF statements in this test build yet. Download a CSV or Excel file from your bank's app or website instead.": "เวอร์ชันทดสอบนี้ยังอ่านรายการเดินบัญชีแบบ PDF ไม่ได้ ดาวน์โหลดไฟล์ CSV หรือ Excel จากแอปหรือเว็บไซต์ธนาคารแทนนะคะ",
  "That file type doesn't work here. Use CSV or Excel.": "ไฟล์ประเภทนี้ใช้ไม่ได้ ใช้ CSV หรือ Excel นะคะ",
  "I couldn't open that file. Check that it is a CSV or Excel statement.": "เปิดไฟล์นี้ไม่ได้ค่ะ ตรวจดูว่าเป็นรายการเดินบัญชีแบบ CSV หรือ Excel",
  "Register the company first. Statements open after that.": "จดทะเบียนบริษัทก่อน แล้วจึงอัปโหลดรายการเดินบัญชีได้",
  "Checking the document": "กำลังตรวจเอกสาร",
  "This takes a few seconds.": "ใช้เวลาไม่กี่วินาที",
  "Looks good": "เรียบร้อย",
  "Only a PDF or an image works here.": "ใช้ได้เฉพาะไฟล์ PDF หรือรูปภาพ",
  "A bill to pay": "บิลที่ต้องจ่าย",
  "An invoice I sent": "ใบแจ้งหนี้ที่ฉันส่ง",
  "A company paper": "เอกสารบริษัท",
  "A bank statement": "รายการเดินบัญชี",
  "Filed under Company in Settings, Files.": "เก็บไว้ในหมวดบริษัท ที่ตั้งค่า > ไฟล์ แล้ว",
  "I can't read PDF or photo statements in this test build. Download the CSV or Excel version from your banking app and upload that.": "เวอร์ชันทดสอบนี้ยังอ่านรายการเดินบัญชีแบบ PDF หรือรูปภาพไม่ได้ ดาวน์โหลดแบบ CSV หรือ Excel จากแอปธนาคารแล้วอัปโหลดแทนนะคะ",
  "Have a look around. Setup is complete.": "ลองดูรอบ ๆ ได้เลย ตั้งค่าเสร็จแล้ว",
  "Your registration is in. Have a look around.": "ส่งคำขอจดทะเบียนแล้ว ลองดูรอบ ๆ ได้เลย",
  "Ready to submit": "พร้อมส่ง",
  "Not VAT registered": "ไม่ได้จดทะเบียน VAT",
  "Voice input doesn't work in this browser. Try Chrome, Edge or Safari.": "เบราว์เซอร์นี้ใช้เสียงพิมพ์ไม่ได้ ลองใช้ Chrome, Edge หรือ Safari",
  "Microphone access is blocked. Allow it for this site to talk to me.": "ไมโครโฟนถูกบล็อกอยู่ อนุญาตให้เว็บนี้ใช้ไมค์ก่อนนะคะ แล้วค่อยพูดได้เลย",
  "I didn't hear anything. Tap the mic and try again.": "ไม่ได้ยินเสียงเลยค่ะ แตะไมค์แล้วลองพูดอีกครั้งนะคะ",
  "Voice input could not start.": "เริ่มรับเสียงไม่ได้",
  "Saved the invoice as a file": "บันทึกใบแจ้งหนี้เป็นไฟล์แล้ว",
  "I don't have any numbers yet. Upload a bank statement, or try the sample, and I can answer that.": "ยังไม่มีตัวเลขเลยค่ะ อัปโหลดรายการเดินบัญชี หรือลองข้อมูลตัวอย่าง แล้วจะตอบได้ทันที",
  "I can't find an account with that email in this browser.": "ไม่พบบัญชีที่ใช้อีเมลนี้ในเบราว์เซอร์นี้", "What bills do I have?": "มีบิลอะไรต้องจ่ายบ้าง", "How much VAT should I set aside?": "ควรกัน VAT ไว้เท่าไหร่", "How was this month?": "เดือนนี้เป็นยังไง",
  "Ask ThuraGirl for the full profit and loss": "ขอดูงบกำไรขาดทุนทั้งหมดจากธุระเกิร์ล",
  "I'm not sure about that one yet. In this test build I answer from your statements, invoices and bills. Try \"How's my cash?\", \"What's overdue?\" or \"Where did the money go?\"": "เรื่องนี้ยังตอบไม่ได้ค่ะ เวอร์ชันทดสอบนี้ตอบจากรายการเดินบัญชี ใบแจ้งหนี้ และบิลของคุณ ลองถาม \"เงินสดเป็นยังไงบ้าง\" \"มีอะไรเลยกำหนดบ้าง\" หรือ \"เงินไปไหนหมด\"",
  "Let's make an invoice. Who is it for?": "มาออกใบแจ้งหนี้กัน ออกให้ใคร", "What is it for? One line is enough, like \"Catering for 80 guests\".": "ค่าอะไร เขียนบรรทัดเดียวพอ เช่น \"จัดเลี้ยง 80 ท่าน\"",
  "How much, before VAT?": "เท่าไหร่ (ก่อน VAT)", "Add 7% VAT on top?": "บวก VAT 7% ไหม", "Yes, add VAT": "ใช่ บวก VAT", "No VAT": "ไม่มี VAT", "When should they pay?": "ให้จ่ายเมื่อไหร่",
  "In 7 days": "ภายใน 7 วัน", "In 15 days": "ภายใน 15 วัน", "In 30 days": "ภายใน 30 วัน", "Use the full form": "ใช้แบบฟอร์มเต็ม", "Create invoice": "สร้างใบแจ้งหนี้", "Create an invoice": "สร้างใบแจ้งหนี้",
  "Who do you need to pay?": "ต้องจ่ายใคร", "Okay, I dropped it.": "โอเค ยกเลิกแล้ว", "Copy message": "คัดลอกข้อความ", "Message": "ข้อความ", "Email it": "ส่งอีเมล",
  "In the full app I send this for you. Here it goes out from your own email or chat app.": "ในแอปตัวจริงธุระเกิร์ลจะส่งให้เอง ตอนนี้จะส่งผ่านอีเมลหรือแอปแชตของคุณ",
  "Reminder sent. I will tell you the moment they pay.": "ส่งข้อความทวงแล้ว ลูกค้าจ่ายเมื่อไหร่จะแจ้งทันทีค่ะ",

  // invoices, bills, money tab
  "New invoice": "ใบแจ้งหนี้ใหม่", "Customer": "ลูกค้า", "Customer email (optional)": "อีเมลลูกค้า (ไม่บังคับ)", "What for": "ค่าอะไร", "Qty": "จำนวน", "Price each": "ราคาต่อหน่วย", "Add a line": "เพิ่มรายการ",
  "Charge VAT (7%)": "คิด VAT (7%)", "VAT 7%": "VAT 7%", "Payment due in": "ครบกำหนดชำระใน", "15 days": "15 วัน", "30 days": "30 วัน", "7 days": "7 วัน", "Printable invoice": "ใบแจ้งหนี้สำหรับพิมพ์",
  "I number it, add VAT if you charge it, and remind you when it is late.": "ใส่เลขที่ให้ บวก VAT ถ้าคุณคิด และเตือนเมื่อเลยกำหนด",
  "Add a bill": "เพิ่มบิล", "Bill": "บิล", "Pay to": "จ่ายให้", "Supplier or person": "ซัพพลายเออร์หรือบุคคล", "Save bill": "บันทึกบิล", "Pay someone": "จ่ายเงิน", "Mark as paid": "ทำเครื่องหมายว่าจ่ายแล้ว",
  "PromptPay ID": "พร้อมเพย์", "PromptPay ID (optional)": "พร้อมเพย์ (ไม่บังคับ)", "PromptPay QR code": "QR พร้อมเพย์", "Phone or tax ID": "เบอร์โทรหรือเลขผู้เสียภาษี", "Note (optional)": "หมายเหตุ (ไม่บังคับ)",
  "Add the bill. With a PromptPay ID I make a QR code you can scan in any Thai banking app.": "เพิ่มบิล ถ้ามีพร้อมเพย์ จะทำ QR ให้สแกนจ่ายได้จากแอปธนาคารไทยทุกแอป",
  "Add the supplier's PromptPay ID and I make a QR code with the amount filled in.": "ใส่พร้อมเพย์ของซัพพลายเออร์ แล้วจะทำ QR พร้อมยอดเงินให้",
  "Delete this bill": "ลบบิลนี้", "Delete this invoice": "ลบใบแจ้งหนี้นี้", "Send a reminder": "ส่งข้อความทวง", "Send reminder": "ส่งข้อความทวง", "Send it to the customer": "ส่งให้ลูกค้า", "Reminder": "ข้อความทวง",
  "Choose a date": "เลือกวันที่", "Overdue invoices": "ใบแจ้งหนี้เลยกำหนด", "Overdue invoices and bills": "ใบแจ้งหนี้และบิลที่เลยกำหนด",
  "Customers": "ลูกค้า", "Suppliers": "ซัพพลายเออร์", "Customers and suppliers": "ลูกค้าและซัพพลายเออร์", "Company or person": "บริษัทหรือบุคคล",
  "Where it comes from": "เงินมาจากไหน", "Where it goes": "เงินไปไหน", "Where it went": "เงินไปไหน", "Receipts still missing": "ใบเสร็จที่ยังขาด", "Missing Makro receipt": "ขาดใบเสร็จแม็คโคร",
  "Send receipts from chat": "ส่งใบเสร็จทางแชต", "Filed. The receipts are in your files.": "จัดเก็บแล้ว ใบเสร็จอยู่ในไฟล์ของคุณ", "Download a copy": "ดาวน์โหลดสำเนา",

  // brief
  "No brief yet.": "ยังไม่มีสรุป", "Your morning brief starts the day after I have a bank statement to read.": "สรุปยามเช้าจะเริ่มวันถัดไป หลังธุระเกิร์ลได้อ่านรายการเดินบัญชีแล้ว",
  "By ThuraGirl, your bookkeeper": "โดยธุระเกิร์ล นักบัญชีของคุณ", "The week ahead": "สัปดาห์หน้า", "Can wait": "รอได้", "What I noticed": "สิ่งที่น่าสังเกต", "Done for you": "ทำให้แล้ว",
  "It is all on one page:": "ทุกอย่างอยู่ในหน้าเดียว:", "The package comes to": "ยอดรวมทั้งชุด", "need your yes.": "รอคุณกดยืนยัน", "and it was due yesterday. One yes files all of it.": "และครบกำหนดเมื่อวาน กดยืนยันครั้งเดียวยื่นได้ทั้งหมด",
  "kept. Tick the box and I lock the month.": "เหลือเก็บ ติ๊กช่องแล้วจะปิดเดือนให้ค่ะ", "so far, and you have kept": "แล้ว และคุณเหลือเก็บ", "of it.": "", "in,": "เข้า", "out,": "ออก", "and the": "และ",
  "Approve and file": "อนุมัติและยื่น", "Approve payroll": "อนุมัติเงินเดือน", "Filings submitted for you": "ยื่นแบบให้แล้ว", "Monday morning: cash in, cash out, what to watch": "เช้าวันจันทร์: เงินเข้า เงินออก เรื่องที่ต้องจับตา",
  "Your cash covers about 1.6 months of spending at the pace of the last three months.": "เงินสดของคุณพอใช้จ่ายได้ราว 1.6 เดือน ตามอัตราใช้จ่ายสามเดือนที่ผ่านมา",

  // tax and payroll
  "Tax": "ภาษี", "Tax to file": "ภาษีที่ต้องยื่น", "VAT (PP.30)": "VAT (ภ.พ.30)", "Withholding (PND.3)": "หัก ณ ที่จ่าย (ภ.ง.ด.3)", "Social security (SSO)": "ประกันสังคม (สปส.)", "SSO": "ประกันสังคม",
  "Monthly VAT, net payable": "VAT รายเดือน ยอดชำระสุทธิ", "Monthly VAT, net payable (estimate)": "VAT รายเดือน ยอดชำระสุทธิ (ประมาณ)", "Company tax estimate": "ประมาณการภาษีนิติบุคคล", "End-of-year liability": "ภาระภาษีปลายปี",
  "Your employees are enrolled": "ลูกจ้างของคุณขึ้นทะเบียนแล้ว", "VAT and social security": "VAT และประกันสังคม", "VAT registered": "จดทะเบียน VAT", "You charge 7% VAT and file PP.30": "คุณเก็บ VAT 7% และยื่น ภ.พ.30",
  "Team and payroll": "ทีมและเงินเดือน", "Add a person": "เพิ่มคน", "New person": "คนใหม่", "Remove this person": "ลบคนนี้", "Monthly salary": "เงินเดือน", "Salary": "เงินเดือน", "Job": "ตำแหน่ง",
  "See this month's payroll": "ดูเงินเดือนเดือนนี้", "Add the people you pay each month. I work out SSO and withholding tax, and ask you to approve payroll before the 25th.": "เพิ่มคนที่คุณจ่ายเงินทุกเดือน ธุระเกิร์ลคำนวณประกันสังคมและภาษีหัก ณ ที่จ่าย แล้วให้คุณอนุมัติเงินเดือนก่อนวันที่ 25",
  "SSO is 5% of salary up to ฿17,500 a month (max ฿875), and you add the same again as the employer. Tax is a monthly PND.1 estimate with the standard allowances. ThuraGirl's accountant checks each person's real allowances in the live app.": "ประกันสังคม 5% ของเงินเดือน คิดสูงสุดที่ ฿17,500 ต่อเดือน (ไม่เกิน ฿875) และนายจ้างสมทบเท่ากัน ภาษีเป็นประมาณการ ภ.ง.ด.1 รายเดือนตามค่าลดหย่อนมาตรฐาน ในแอปตัวจริงนักบัญชีของธุระเกิร์ล จะตรวจค่าลดหย่อนจริงของแต่ละคน",
  "Head chef": "หัวหน้าเชฟ", "Sous chef": "ซูเชฟ", "Server": "พนักงานเสิร์ฟ", "Bookkeeper": "พนักงานบัญชี", "Operations manager": "ผู้จัดการฝ่ายปฏิบัติการ", "Front of house lead": "หัวหน้าหน้าร้าน",
  "Payroll approvals": "อนุมัติเงินเดือน", "When the month's payroll is ready": "เมื่อเงินเดือนของเดือนพร้อม",

  // settings
  "Account": "บัญชีผู้ใช้", "Profile": "โปรไฟล์", "Your account": "บัญชีของคุณ", "Company settings": "ตั้งค่าบริษัท", "Company": "บริษัท", "Team": "ทีม", "Apps": "แอป", "Files": "ไฟล์", "Security": "ความปลอดภัย", "Plan": "แพ็กเกจ",
  "Your profile": "โปรไฟล์ของคุณ", "Your name": "ชื่อของคุณ", "What I call you": "ชื่อที่ให้ธุระเกิร์ลเรียก", "Email": "อีเมล", "Phone": "โทรศัพท์", "Language": "ภาษา", "Time zone": "เขตเวลา",
  "Appearance": "การแสดงผล", "Theme": "ธีม", "Auto": "อัตโนมัติ", "Day": "กลางวัน", "Night": "กลางคืน", "Changes save as you type.": "บันทึกให้อัตโนมัติขณะพิมพ์",
  "Notifications": "การแจ้งเตือน", "Tax filing reminders": "เตือนยื่นภาษี", "3 days and 1 day before every deadline": "ก่อนครบกำหนด 3 วันและ 1 วัน", "Overdue 1 day": "เลยกำหนด 1 วัน",
  "One daily summary of what's late": "สรุปรายวันว่ามีอะไรเลยกำหนด", "Weekly money digest": "สรุปการเงินรายสัปดาห์", "Test build: choices are saved, but nothing is sent yet.": "เวอร์ชันทดสอบ: บันทึกตัวเลือกแล้ว แต่ยังไม่มีการส่งจริง",
  "Your data": "ข้อมูลของคุณ", "Erase this test account": "ลบบัญชีทดสอบนี้", "Sign out": "ออกจากระบบ", "You can erase the account and everything in it from Settings at any time.": "คุณลบบัญชีและข้อมูลทั้งหมดได้จากหน้าตั้งค่าทุกเมื่อ",
  "680 bank lines from 1 account, 4 invoices, 4 bills and 0 receipts are saved in this browser.": "รายการเดินบัญชี 680 รายการจาก 1 บัญชี ใบแจ้งหนี้ 4 ใบ บิล 4 ใบ และใบเสร็จ 0 ใบ บันทึกอยู่ในเบราว์เซอร์นี้",
  "Company records": "ข้อมูลบริษัท", "Registered company name": "ชื่อบริษัทที่จดทะเบียน", "Registered address": "ที่อยู่ที่จดทะเบียน", "Registered capital": "ทุนจดทะเบียน", "Tax ID": "เลขประจำตัวผู้เสียภาษี",
  "Business type": "ประเภทธุรกิจ", "Directors": "กรรมการ", "Director": "กรรมการ", "Director:": "กรรมการ:", "Shareholder": "ผู้ถือหุ้น", "Shareholder:": "ผู้ถือหุ้น:", "Shares": "หุ้น", "Shares held": "จำนวนหุ้นที่ถือ",
  "Who can sign": "ผู้มีอำนาจลงนาม", "Who can sign for the company": "ผู้มีอำนาจลงนามแทนบริษัท", "These are right": "ข้อมูลถูกต้อง", "Pull from DBD again": "ดึงข้อมูลจาก DBD อีกครั้ง",
  "From DBD just now. Check each line, fix anything out of date, then confirm.": "ดึงจาก DBD เมื่อสักครู่ ตรวจทีละบรรทัด แก้ส่วนที่ไม่เป็นปัจจุบัน แล้วกดยืนยัน",
  "From your registration. Change them in the registration.": "มาจากการจดทะเบียนของคุณ แก้ไขได้ในหน้าจดทะเบียน",
  "Company verification": "ยืนยันตัวตนบริษัท", "Verify your company": "ยืนยันตัวตนบริษัท", "Secure verification": "ยืนยันอย่างปลอดภัย", "Company certificate": "หนังสือรับรองบริษัท",
  "One photo or PDF of your company certificate, up to 10 MB.": "รูปถ่ายหรือ PDF ของหนังสือรับรองบริษัท หนึ่งไฟล์ ไม่เกิน 10 MB",
  "One PDF or image, up to 10 MB. Make sure the company name and tax ID are readable.": "PDF หรือรูปภาพหนึ่งไฟล์ ไม่เกิน 10 MB ชื่อบริษัทและเลขผู้เสียภาษีต้องอ่านออก",
  "In the live app a verification partner handles this step. In this test build the file never leaves your browser.": "ในแอปตัวจริง พาร์ตเนอร์ยืนยันตัวตนจะดูแลขั้นตอนนี้ ในเวอร์ชันทดสอบ ไฟล์จะไม่ออกจากเบราว์เซอร์ของคุณ",
  "People with access": "ผู้มีสิทธิ์เข้าถึง", "Owner": "เจ้าของ", "Role": "บทบาท", "Roles": "บทบาท", "No role yet": "ยังไม่มีบทบาท",
  "Admin: Everything except billing and deleting the company": "ผู้ดูแล: ทำได้ทุกอย่าง ยกเว้นเรื่องค่าบริการและลบบริษัท", "Bookkeeper: Books, invoices, bills and uploads": "พนักงานบัญชี: บัญชี ใบแจ้งหนี้ บิล และการอัปโหลด",
  "Viewer: Can look, can't change anything": "ผู้ดู: ดูได้ แต่แก้ไขไม่ได้", "Accounting": "บัญชี", "Point of sale": "ระบบขายหน้าร้าน", "Messaging": "แชต", "Books you already keep": "โปรแกรมบัญชีที่ใช้อยู่",
  "Connected apps": "แอปที่เชื่อมต่อ", "Connect apps": "เชื่อมต่อแอป", "Connect your accounts": "เชื่อมต่อบัญชีของคุณ", "The more I can read, the less you type. Pick the ones you use.": "ยิ่งธุระเกิร์ลอ่านได้มาก คุณยิ่งพิมพ์น้อย เลือกแอปที่คุณใช้",
  "Banks: live feeds need each bank's approval, so for now upload a CSV or Excel statement from your banking app. Other apps: tapping Connect marks them in this test build. The live link is set up on ThuraGirl's server.": "ธนาคาร: การดึงข้อมูลอัตโนมัติต้องได้รับอนุมัติจากแต่ละธนาคาร ตอนนี้ให้อัปโหลดรายการเดินบัญชี CSV หรือ Excel จากแอปธนาคารไปก่อน แอปอื่น: ในเวอร์ชันทดสอบ การกดเชื่อมต่อจะทำเครื่องหมายไว้ การเชื่อมจริงตั้งค่าบนเซิร์ฟเวอร์ของธุระเกิร์ล",
  "Don't ask me when I sign in": "ไม่ต้องถามตอนเข้าสู่ระบบ", "Active": "ใช้งานอยู่", "Documents": "เอกสาร", "Invoices you make, receipts you send and statements you upload all land here.": "ใบแจ้งหนี้ที่คุณออก ใบเสร็จที่ส่ง และรายการเดินบัญชีที่อัปโหลด จะมาอยู่ที่นี่ทั้งหมด",
  "Test build: only the name and size of each file are kept, in this browser. The live app stores them in your company vault.": "เวอร์ชันทดสอบ: เก็บเฉพาะชื่อและขนาดไฟล์ไว้ในเบราว์เซอร์นี้ แอปตัวจริงจะเก็บไฟล์ไว้ในคลังเอกสารของบริษัท",
  "Tax invoices for each payment appear here.": "ใบกำกับภาษีของแต่ละการชำระจะแสดงที่นี่",
  "Sign-in and security": "การเข้าสู่ระบบและความปลอดภัย", "Passkey (recommended)": "พาสคีย์ (แนะนำ)", "Add passkey": "เพิ่มพาสคีย์", "Use Face ID or Touch ID instead of your password.": "ใช้ Face ID หรือ Touch ID แทนรหัสผ่าน",
  "Test build: the passkey is made on your device for real, but sign-in is checked in this browser only. The live app checks it on ThuraGirl's server.": "เวอร์ชันทดสอบ: สร้างพาสคีย์บนเครื่องของคุณจริง แต่ตรวจการเข้าสู่ระบบในเบราว์เซอร์นี้เท่านั้น แอปตัวจริงตรวจบนเซิร์ฟเวอร์ของธุระเกิร์ล",
  "Two-step sign-in": "ยืนยันตัวตนสองขั้นตอน", "After your password, I also ask for a 6-digit code from an app like Google Authenticator, Microsoft Authenticator or 1Password.": "หลังใส่รหัสผ่าน จะขอรหัส 6 หลักจากแอปอย่าง Google Authenticator, Microsoft Authenticator หรือ 1Password ด้วย",
  "Scan this in your authenticator app": "สแกนด้วยแอปยืนยันตัวตน", "Or type the key by hand.": "หรือพิมพ์คีย์เอง", "6-digit code from the app": "รหัส 6 หลักจากแอป", "Change password": "เปลี่ยนรหัสผ่าน",
  "Current password": "รหัสผ่านปัจจุบัน", "New password": "รหัสผ่านใหม่", "Type it again": "พิมพ์อีกครั้ง", "Update password": "อัปเดตรหัสผ่าน", "Your password is stored only as a salted hash.": "รหัสผ่านของคุณถูกเก็บเป็นค่าแฮชแบบ salt เท่านั้น",
  "Your plan": "แพ็กเกจของคุณ", "Standard": "Standard", "Pro": "Pro", "Most popular": "ยอดนิยม", "Choose Standard": "เลือก Standard", "Choose Pro": "เลือก Pro", "Switch to Pro": "เปลี่ยนเป็น Pro", "a month": "ต่อเดือน",
  "Bookkeeping, up to 150 documents a month": "ทำบัญชี สูงสุด 150 เอกสารต่อเดือน", "VAT, withholding tax and social security prepared every month": "เตรียม VAT ภาษีหัก ณ ที่จ่าย และประกันสังคมทุกเดือน", "Chat and LINE, unlimited": "แชตและ LINE ไม่จำกัด",
  "Year-end closing with the auditor": "ปิดงบสิ้นปีกับผู้สอบบัญชี", "Everything in Standard, unlimited documents": "ทุกอย่างใน Standard เอกสารไม่จำกัด", "Payroll and more than one company": "เงินเดือน และดูแลได้มากกว่าหนึ่งบริษัท",
  "200 documents a month": "เอกสาร 200 รายการต่อเดือน", "500 bank and platform lines, 300 chat messages": "รายการธนาคารและแพลตฟอร์ม 500 รายการ แชท 300 ข้อความ", "3 sign-ins, payroll for up to 10 staff": "ผู้ใช้ 3 คน เงินเดือนพนักงานสูงสุด 10 คน", "VAT, withholding tax and social security every month": "VAT ภาษีหัก ณ ที่จ่าย และประกันสังคมทุกเดือน", "1,000 documents a month": "เอกสาร 1,000 รายการต่อเดือน", "3,000 bank and platform lines, 1,500 chat messages": "รายการธนาคารและแพลตฟอร์ม 3,000 รายการ แชท 1,500 ข้อความ", "10 sign-ins, payroll for up to 50 staff": "ผู้ใช้ 10 คน เงินเดือนพนักงานสูงสุด 50 คน", "Everything in Standard, with higher limits": "ทุกอย่างใน Standard พร้อมโควตาที่สูงกว่า", "Prices in baht, before VAT. Pay yearly and get 2 months free.": "ราคาเป็นบาท ยังไม่รวม VAT จ่ายรายปีรับฟรี 2 เดือน", "Company registration included": "รวมบริการจดทะเบียนบริษัท", "Prices are launch prices in baht, VAT included. Early customers keep them.": "ราคาเปิดตัวเป็นเงินบาท รวม VAT แล้ว ลูกค้ากลุ่มแรกได้ราคานี้ตลอด",
  "Payment and receipts": "การชำระเงินและใบเสร็จ", "Pay by card or PromptPay through Beam, our payment partner. Card details are typed on Beam's page, never in ThuraGirl.": "จ่ายด้วยบัตรหรือพร้อมเพย์ผ่าน Beam พาร์ตเนอร์รับชำระเงินของธุระเกิร์ล ข้อมูลบัตรกรอกบนหน้าของ Beam ไม่ผ่านธุระเกิร์ล",
  "Continue to payment": "ไปที่การชำระเงิน", "Next you go to Beam's secure checkout to pay by card or PromptPay. Your plan starts as soon as Beam confirms the payment, and renews every month until you cancel.": "ขั้นต่อไปคุณจะไปหน้าชำระเงินที่ปลอดภัยของ Beam จ่ายด้วยบัตรหรือพร้อมเพย์ แพ็กเกจเริ่มทันทีที่ Beam ยืนยันการชำระ และต่ออายุทุกเดือนจนกว่าคุณจะยกเลิก",
  "Test build: Beam checkout is not connected yet, so this only records your choice.": "เวอร์ชันทดสอบ: ยังไม่ได้เชื่อมหน้าชำระเงิน Beam ตอนนี้จึงบันทึกแค่ตัวเลือกของคุณ",
  "Sign in faster next time": "ครั้งหน้าเข้าสู่ระบบได้เร็วขึ้น", "Sign in with Face ID or Touch ID instead of a password.": "เข้าสู่ระบบด้วย Face ID หรือ Touch ID แทนรหัสผ่าน",

  // company menu (app85)
  "Your companies": "บริษัทของคุณ", "Add a company": "เพิ่มบริษัท", "Current": "ใช้อยู่", "Switch company": "เปลี่ยนบริษัท", "All settings": "ตั้งค่าทั้งหมด",
  "Add another company to the same sign-in. Each one keeps its own books, bank statements and tasks.": "เพิ่มบริษัทอื่นในบัญชีเดียวกัน แต่ละบริษัทแยกบัญชี รายการเดินบัญชี และงานของตัวเอง",
  "Back to my company": "กลับไปบริษัทเดิม", "Screens switch to Thai straight away. ThuraGirl answers in the language you write in.": "หน้าจอเปลี่ยนเป็นภาษาไทยทันที ธุระเกิร์ลตอบเป็นภาษาที่คุณพิมพ์มา",

  // sign up and sign in
  "Create an account": "สร้างบัญชี", "Create account": "สร้างบัญชี", "Sign in": "เข้าสู่ระบบ", "Already have an account?": "มีบัญชีอยู่แล้ว?", "New here?": "เพิ่งเคยมา?", "Let's get you in.": "มาเริ่มกันเลย",
  "Sign in to pick up where you left off.": "เข้าสู่ระบบเพื่อทำต่อจากที่ค้างไว้", "Full name": "ชื่อ-นามสกุล", "Password": "รหัสผ่าน", "Create a password": "ตั้งรหัสผ่าน", "Show password": "แสดงรหัสผ่าน",
  "At least 8 characters": "อย่างน้อย 8 ตัวอักษร", "✓ 8 or more characters": "✓ 8 ตัวอักษรขึ้นไป", "I accept the": "ฉันยอมรับ", "Terms": "ข้อกำหนด", "PDPA privacy notice": "ประกาศความเป็นส่วนตัวตาม PDPA",
  "Terms and PDPA notice": "ข้อกำหนดและประกาศ PDPA", "Before launch": "ก่อนเปิดตัว", "The full Terms of Service and the PDPA privacy notice will be published here before ThuraGirl opens to customers.": "ข้อกำหนดการใช้บริการฉบับเต็มและประกาศความเป็นส่วนตัวตาม PDPA จะเผยแพร่ที่นี่ก่อนธุระเกิร์ลเปิดให้บริการ",
  "Test build: your details stay in this browser and are not sent anywhere. Please use a made-up password.": "เวอร์ชันทดสอบ: ข้อมูลของคุณอยู่ในเบราว์เซอร์นี้และไม่ถูกส่งไปไหน กรุณาใช้รหัสผ่านสมมติ",
  "Test build: this account lives only in this browser. Signing in on another device will not find it.": "เวอร์ชันทดสอบ: บัญชีนี้อยู่ในเบราว์เซอร์นี้เท่านั้น เข้าสู่ระบบจากเครื่องอื่นจะไม่พบ",
  "In this test build your details stay in this browser. Nothing is sent to a server.": "ในเวอร์ชันทดสอบนี้ ข้อมูลของคุณอยู่ในเบราว์เซอร์นี้ ไม่มีการส่งไปยังเซิร์ฟเวอร์",
  "It takes about a minute. Everything else can wait until you are inside.": "ใช้เวลาประมาณหนึ่งนาที เรื่องอื่นไว้ทำหลังเข้าแอปได้",
  "Sign in with Face ID or a passkey": "เข้าสู่ระบบด้วย Face ID หรือพาสคีย์", "Almost there.": "ใกล้เสร็จแล้ว", "One more thing": "อีกเรื่องเดียว",
  "First, your company.": "เริ่มจากบริษัทของคุณ", "Yes, it is registered": "ใช่ จดทะเบียนแล้ว", "Not registered yet": "ยังไม่ได้จดทะเบียน", "Either way, I handle the paperwork.": "ทางไหนก็ได้ ธุระเกิร์ลจัดการเอกสารให้ค่ะ",
  "I set it up from your 13-digit tax ID.": "ตั้งค่าให้จากเลขผู้เสียภาษี 13 หลัก", "I register one for you with DBD. It is included in every plan.": "ธุระเกิร์ลจดทะเบียนกับ DBD ให้ รวมอยู่ในทุกแพ็กเกจ",
  "What is the company tax ID?": "เลขผู้เสียภาษีของบริษัทคืออะไร", "The 13 digits on your company certificate.": "เลข 13 หลักบนหนังสือรับรองบริษัท", "13-digit tax ID": "เลขผู้เสียภาษี 13 หลัก", "✓ 13 digits": "✓ ครบ 13 หลัก",
  "No tax ID to hand?": "ไม่มีเลขผู้เสียภาษีอยู่ตรงนี้?", "Use the demo company": "ใช้บริษัทตัวอย่าง", "Demo company found. Fix anything that is out of date.": "พบบริษัทตัวอย่าง แก้ส่วนที่ไม่เป็นปัจจุบันได้เลย",
  "Last one. What kind of business?": "ข้อสุดท้าย ธุรกิจของคุณเป็นแบบไหน", "So I can pick the right tax forms, accounts and vendor categories for you.": "ธุระเกิร์ลจะได้เลือกแบบภาษี ผังบัญชี และหมวดผู้ขายให้ถูก",
  "Restaurant": "ร้านอาหาร", "Retail / Shopfront": "ร้านค้าปลีก / หน้าร้าน", "Online / E-commerce": "ออนไลน์ / อีคอมเมิร์ซ", "Cafe / Bakery": "คาเฟ่ / เบเกอรี่", "Beauty / Salon": "ความงาม / ซาลอน",
  "Services / Agency": "บริการ / เอเจนซี่", "Manufacturing": "การผลิต", "Other": "อื่น ๆ", "Four quick questions": "สี่คำถามสั้น ๆ", "Always needed": "ต้องมีเสมอ",
  "Take me in": "พาเข้าไปเลย", "Welcome back.": "ยินดีต้อนรับกลับมา",
  "Is any shareholder or director not Thai?": "มีผู้ถือหุ้นหรือกรรมการที่ไม่ใช่คนไทยไหม", "Do all founders have a Thai ID that works for online identity checks?": "ผู้ก่อการทุกคนมีบัตรประชาชนที่ใช้ยืนยันตัวตนออนไลน์ได้ไหม",
  "Are the premises rented or owned?": "สถานที่ตั้งเช่าหรือเป็นเจ้าของ", "Rented": "เช่า", "Owned": "เป็นเจ้าของ", "Does the business need a specific licence?": "ธุรกิจต้องมีใบอนุญาตเฉพาะไหม",
  "They tell me which papers DBD will ask for. You add the papers later, from inside the app.": "คำตอบจะบอกว่า DBD ต้องใช้เอกสารอะไร คุณค่อยเพิ่มเอกสารภายหลังในแอปได้",
  "Charge VAT": "เก็บ VAT", "Have employees (SSO)": "มีลูกจ้าง (ประกันสังคม)",

  // registration
  "Register your company": "จดทะเบียนบริษัท", "Continue registration": "จดทะเบียนต่อ", "New company": "บริษัทใหม่", "Registered": "จดทะเบียนแล้ว",
  "Five short parts, in any order. Most people finish in about 15 minutes. Everything saves as you go.": "ห้าส่วนสั้น ๆ ทำส่วนไหนก่อนก็ได้ ส่วนใหญ่เสร็จในราว 15 นาที บันทึกให้อัตโนมัติ",
  "Name and purpose": "ชื่อและวัตถุประสงค์", "Capital and shares": "ทุนและหุ้น", "People": "บุคคล", "Office and running the company": "สำนักงานและการบริหาร",
  "What happens after you submit": "หลังส่งแล้วจะเกิดอะไรขึ้น", "Submit for registration": "ส่งจดทะเบียน", "Still needed": "ยังขาด",
  "I check everything and reserve the name with DBD. A name holds for 30 days.": "ธุระเกิร์ลตรวจทุกอย่างและจองชื่อกับ DBD ชื่อที่จองมีอายุ 30 วัน",
  "Everyone named confirms, online with a Thai ID or on paper.": "ทุกคนที่มีชื่อยืนยัน ออนไลน์ด้วยบัตรประชาชนหรือบนกระดาษ",
  "DBD registers the company, usually in 1 to 3 working days. The company tax ID is the registration number.": "DBD จดทะเบียนบริษัท ปกติใช้เวลา 1 ถึง 3 วันทำการ เลขทะเบียนบริษัทคือเลขผู้เสียภาษี",
  "You open the company bank account with the certificate, and upload its first statement here.": "คุณเปิดบัญชีธนาคารของบริษัทด้วยหนังสือรับรอง แล้วอัปโหลดรายการเดินบัญชีแรกที่นี่",
  "Give up to three names in Thai, best first. If DBD says the first is taken, I try the next one.": "ตั้งชื่อภาษาไทยได้สูงสุดสามชื่อ เรียงจากที่ชอบที่สุด ถ้าชื่อแรกมีคนใช้แล้ว จะลองชื่อถัดไปให้",
  "First choice": "ชื่อแรก", "Second choice (optional)": "ชื่อที่สอง (ไม่บังคับ)", "Third choice (optional)": "ชื่อที่สาม (ไม่บังคับ)", "Another name, in case": "ชื่อสำรอง", "English name (optional)": "ชื่อภาษาอังกฤษ (ไม่บังคับ)",
  "Co., Ltd.": "จำกัด", "What the company will do": "วัตถุประสงค์ของบริษัท", "Objectives": "วัตถุประสงค์", "One per line": "บรรทัดละหนึ่งข้อ",
  "Tap your kind of business to start from the usual wording, then edit. One line per activity, up to 30. Wider is fine; you can do less than you list, never more.": "แตะประเภทธุรกิจเพื่อเริ่มจากข้อความที่ใช้กันทั่วไป แล้วแก้ไขได้ บรรทัดละหนึ่งกิจกรรม สูงสุด 30 ข้อ เขียนกว้างไว้ได้ ทำน้อยกว่าที่เขียนได้ แต่ทำเกินไม่ได้",
  "When the financial year ends": "วันสิ้นรอบปีบัญชี", "Year ends on": "สิ้นปีบัญชีวันที่", "Most companies use 31 December. Your first year can be shorter than 12 months.": "บริษัทส่วนใหญ่ใช้ 31 ธันวาคม ปีแรกสั้นกว่า 12 เดือนได้",
  "Capital is what the owners promise to put in. It is not a fee. ฿1,000,000 is the most common, and only a quarter of it has to be paid in at the start.": "ทุนคือเงินที่เจ้าของสัญญาว่าจะลงในบริษัท ไม่ใช่ค่าธรรมเนียม ที่นิยมที่สุดคือ ฿1,000,000 และชำระตอนเริ่มแค่หนึ่งในสี่",
  "฿1,000,000 (most common)": "฿1,000,000 (นิยมที่สุด)", "Par value per share (at least ฿5)": "มูลค่าหุ้นละ (อย่างน้อย ฿5)", "The par value must divide the capital evenly.": "มูลค่าหุ้นต้องหารทุนได้ลงตัว",
  "How much is paid in now": "ชำระค่าหุ้นตอนนี้เท่าไหร่", "A quarter (the minimum)": "หนึ่งในสี่ (ขั้นต่ำ)", "All of it": "ทั้งหมด", "Paid-up per share (at least 25% of par)": "ชำระต่อหุ้น (อย่างน้อย 25% ของมูลค่า)",
  "The founders pay in ฿250,000 now, into the company bank account once it is open.": "ผู้ก่อการชำระ ฿250,000 ตอนนี้ เข้าบัญชีธนาคารของบริษัทเมื่อเปิดบัญชีแล้ว",
  "Government fees for this capital: about ฿5,500 (memorandum and registration). ThuraGirl's fee is separate.": "ค่าธรรมเนียมราชการสำหรับทุนนี้: ประมาณ ฿5,500 (หนังสือบริคณห์สนธิและจดทะเบียน) ค่าบริการของธุระเกิร์ลแยกต่างหาก",
  "Shares given out": "หุ้นที่จัดสรรแล้ว", "0 shares": "0 หุ้น",
  "Add everyone involved. One person can hold several roles.": "เพิ่มทุกคนที่เกี่ยวข้อง หนึ่งคนมีได้หลายบทบาท", "Add me": "เพิ่มตัวฉัน", "Add a director": "เพิ่มกรรมการ", "Add a shareholder": "เพิ่มผู้ถือหุ้น",
  "Founder": "ผู้ก่อการ", "Founder:": "ผู้ก่อการ:", "Founders": "ผู้ก่อการ", "Founder, Director": "ผู้ก่อการ, กรรมการ",
  "signs the memorandum and must hold at least 1 share. You need 2 or more.": "ลงนามในหนังสือบริคณห์สนธิและต้องถืออย่างน้อย 1 หุ้น ต้องมีตั้งแต่ 2 คนขึ้นไป",
  "runs the company and signs for it. You need 1 or more.": "บริหารบริษัทและลงนามแทนบริษัท ต้องมีตั้งแต่ 1 คนขึ้นไป", "owns shares but has no say in day-to-day running.": "ถือหุ้นแต่ไม่ได้บริหารงานประจำวัน",
  "First name": "ชื่อ", "Last name": "นามสกุล", "Nationality": "สัญชาติ", "Birth date": "วันเกิด", "Occupation": "อาชีพ", "National ID (13 digits)": "เลขบัตรประชาชน (13 หลัก)", "On the front of the ID card": "อยู่ด้านหน้าบัตรประชาชน",
  "Home address, as on the ID card or passport": "ที่อยู่ตามบัตรประชาชนหรือหนังสือเดินทาง", "House number, street, subdistrict, district, province, postcode": "บ้านเลขที่ ถนน ตำบล/แขวง อำเภอ/เขต จังหวัด รหัสไปรษณีย์",
  "Choose a person": "เลือกบุคคล", "Person": "บุคคล", "Applicant (must be a founder and a director)": "ผู้ขอจดทะเบียน (ต้องเป็นผู้ก่อการและกรรมการ)",
  "The registered office is where DBD and the Revenue Department send letters. A rented shop, an office or your home all work, with the owner's consent.": "สำนักงานที่จดทะเบียนคือที่ที่ DBD และกรมสรรพากรส่งจดหมายไป จะเป็นร้านที่เช่า สำนักงาน หรือบ้านก็ได้ ถ้าเจ้าของยินยอม",
  "House number and street": "บ้านเลขที่และถนน", "Subdistrict": "ตำบล/แขวง", "District": "อำเภอ/เขต", "Province": "จังหวัด", "Postcode": "รหัสไปรษณีย์",
  "Who owns the place": "เจ้าของสถานที่", "Landlord's name, or yours if you own it": "ชื่อผู้ให้เช่า หรือชื่อคุณถ้าเป็นเจ้าของ",
  "Any one director": "กรรมการคนใดคนหนึ่ง", "Two directors jointly": "กรรมการสองคนร่วมกัน", "Named directors": "กรรมการที่ระบุชื่อ",
  "Simplest: any director can sign alone. Most small companies choose this.": "ง่ายที่สุด: กรรมการคนใดลงนามคนเดียวได้ บริษัทเล็กส่วนใหญ่เลือกแบบนี้", "Only the directors you pick can sign.": "เฉพาะกรรมการที่คุณเลือกเท่านั้นที่ลงนามได้",
  "Any one director signs and affixes the company seal": "กรรมการคนใดคนหนึ่งลงนามและประทับตราบริษัท", "Company seal": "ตราบริษัท", "Optional. Without a seal, the directors' signatures are enough.": "ไม่บังคับ ถ้าไม่มีตรา ลายมือชื่อกรรมการก็พอ",
  "First meeting date": "วันประชุมจัดตั้งบริษัท", "Chair of the first meeting": "ประธานที่ประชุมจัดตั้ง",
  "The first meeting is when the founders agree the rules and appoint the directors. It can be the same day you submit. The applicant files the papers and is usually you.": "การประชุมจัดตั้งคือตอนที่ผู้ก่อการตกลงข้อบังคับและแต่งตั้งกรรมการ เป็นวันเดียวกับที่ส่งได้ ผู้ขอจดทะเบียนเป็นคนยื่นเอกสาร ซึ่งปกติคือคุณ",
  "Auditor: ThuraGirl appoints a licensed auditor for you. Nothing to fill in here.": "ผู้สอบบัญชี: ธุระเกิร์ลแต่งตั้งผู้สอบบัญชีรับอนุญาตให้ ไม่ต้องกรอกอะไรตรงนี้",
  "ID card copy": "สำเนาบัตรประชาชน", "Signed consent letter to use the premises": "หนังสือยินยอมให้ใช้สถานที่ที่ลงนามแล้ว", "Title document for the premises": "เอกสารสิทธิ์ของสถานที่", "Upload": "อัปโหลด",
  "· A first-choice company name": "· ชื่อบริษัทลำดับแรก", "· At least 1 director": "· กรรมการอย่างน้อย 1 คน", "· At least one named director who can sign": "· กรรมการที่ระบุชื่อและลงนามได้อย่างน้อย 1 คน",
  "· At least one objective": "· วัตถุประสงค์อย่างน้อย 1 ข้อ", "· First meeting date": "· วันประชุมจัดตั้ง", "· Full office address": "· ที่อยู่สำนักงานครบถ้วน", "· Paid-up amount per share": "· ยอดชำระต่อหุ้น",
  "· Par value of at least ฿5 per share": "· มูลค่าหุ้นอย่างน้อย ฿5", "· Registered capital": "· ทุนจดทะเบียน", "· The applicant": "· ผู้ขอจดทะเบียน", "· Whether there is a company seal": "· มีตราบริษัทหรือไม่",
  "· Who can sign for the company": "· ผู้มีอำนาจลงนาม", "· Who chaired the meeting": "· ประธานที่ประชุม", "· Who owns the premises": "· เจ้าของสถานที่", "· 5-digit postcode": "· รหัสไปรษณีย์ 5 หลัก",
  "· Signed consent letter to use the premises": "· หนังสือยินยอมให้ใช้สถานที่", "· Title document for the premises": "· เอกสารสิทธิ์ของสถานที่",
  "Operate restaurants and sell food and drinks\nProvide catering and event food services": "ประกอบกิจการร้านอาหารและจำหน่ายอาหารและเครื่องดื่ม\nให้บริการจัดเลี้ยงและอาหารสำหรับงานอีเวนต์",

  // auth top / misc placeholders
  "name@company.co.th": "name@company.co.th", "customer@example.com": "customer@example.com", "Invoice number, what it is for": "เลขที่ใบแจ้งหนี้ ค่าอะไร",
  "Bangkok Bank": "ธนาคารกรุงเทพ", "Krungsri": "กรุงศรี", "Krungthai": "กรุงไทย", "Lotus Wholesale": "Lotus Wholesale",
  "MEA (electricity)": "กฟน. (ค่าไฟ)", "PTT (electricity)": "PTT (ค่าไฟ)", "Electricity, PTT": "ค่าไฟ, PTT", "Rent, Watthana Property": "ค่าเช่า, Watthana Property",
  "Catering": "จัดเลี้ยง", "Catering, 50 guests": "จัดเลี้ยง 50 ท่าน", "Catering, staff party": "จัดเลี้ยงงานเลี้ยงพนักงาน", "Thai Beverage Co": "Thai Beverage Co",
  "Show less": "ย่อลง", "Show fewer": "แสดงน้อยลง", "Upload the payment slip": "อัปโหลดสลิปรับเงิน", "Upload the transfer slip": "อัปโหลดสลิปโอนเงิน",
  "Payment slip": "สลิปรับเงิน", "Transfer slip": "สลิปโอนเงิน", "Payment slip filed": "เก็บสลิปรับเงินแล้ว", "Transfer slip filed": "เก็บสลิปโอนเงินแล้ว", "Marked as paid.": "ทำเครื่องหมายว่าจ่ายแล้ว", "Marked as paid": "ทำเครื่องหมายว่าจ่ายแล้ว",
  "Add the payment slip when you can. It waits in Needs you.": "เพิ่มสลิปได้เมื่อสะดวก รายการนี้รออยู่ในหัวข้อรอคุณอยู่", "Add the transfer slip when you can. It waits in Needs you.": "เพิ่มสลิปได้เมื่อสะดวก รายการนี้รออยู่ในหัวข้อรอคุณอยู่",
  "App notifications are always on": "การแจ้งเตือนในแอปเปิดอยู่เสมอ", "Everything below pops up on your phone first. Turn any of it off here.": "ทุกเรื่องด้านล่างจะเด้งเตือนในมือถือก่อน ปิดเรื่องไหนก็ได้ที่นี่",
  "Also send a copy by": "ส่งสำเนาทางอื่นด้วย", "On top of the app notification": "นอกเหนือจากการแจ้งเตือนในแอป", "None": "ไม่ส่ง",
  "Profit and loss": "กำไรขาดทุน", "Kept (profit)": "เหลือเก็บ (กำไร)", "Loss": "ขาดทุน", "Everything else": "อื่น ๆ", "Nothing yet": "ยังไม่มี",
  "Find a customer": "ค้นหาลูกค้า", "Find a supplier": "ค้นหาซัพพลายเออร์", "No one by that name yet.": "ยังไม่มีชื่อนี้",
  "The short version": "สรุปสั้น ๆ", "What's urgent": "เรื่องด่วน", "Nothing urgent": "ไม่มีเรื่องด่วน", "What I did while you slept": "ทำให้แล้วระหว่างที่คุณพักผ่อน",
  "Worth a look": "ควรดูสักหน่อย", "Coming up": "ใกล้ถึง", "That is everything for today. Enjoy your coffee. Ask me anything below.": "วันนี้มีแค่นี้ ดื่มกาแฟให้อร่อยนะคะ ถามได้ทุกเรื่องด้านล่างเลยค่ะ",
  "Nothing is late and nothing needs signing. I will tell you here when something does.": "ไม่มีอะไรเลยกำหนดและไม่มีอะไรต้องเซ็น ถ้ามีจะแจ้งตรงนี้ค่ะ",
  "No bills, invoices or filings fall due in the next seven days.": "เจ็ดวันข้างหน้าไม่มีบิล ใบแจ้งหนี้ หรือแบบภาษีที่ครบกำหนด",
  "PDF": "PDF", "Share": "แชร์", "Print": "พิมพ์", "A statement in the standard layout that accountants and banks use (TFRS for NPAEs): revenue, cost of sales, gross profit, expenses, tax and net profit.": "งบตามรูปแบบมาตรฐานที่นักบัญชีและธนาคารใช้ (TFRS for NPAEs): รายได้ ต้นทุนขาย กำไรขั้นต้น ค่าใช้จ่าย ภาษี และกำไรสุทธิ",
  "Sharing isn't available here, so I saved the PDF instead": "อุปกรณ์นี้แชร์ไม่ได้ เลยบันทึกเป็น PDF ให้แทนค่ะ",
  "Customer": "ลูกค้า", "Supplier": "ซัพพลายเออร์", "Open": "ค้างอยู่", "Settled": "ชำระแล้ว", "New invoice": "ออกใบแจ้งหนี้ใหม่", "New bill": "เพิ่มบิลใหม่",
  "Pour yourself a coffee. Here is your business this morning, in about five minutes.": "ชงกาแฟสักแก้ว แล้วมาดูธุรกิจเช้านี้ด้วยกัน ใช้เวลาราว 5 นาที",
  "Here's the gist": "สรุปสั้น ๆ", "First, the bits that need you": "เรื่องแรก ๆ ที่รอคุณอยู่", "Nothing needs you today": "วันนี้ไม่มีอะไรรอคุณ", "Just one thing": "มีแค่เรื่องเดียว",
  "What I took care of": "จัดการให้แล้ว", "While you were busy": "ระหว่างที่คุณยุ่งอยู่", "A few things I noticed": "สิ่งที่น่าสังเกต", "Nothing to do, just good to know": "ไม่ต้องทำอะไร แค่น่ารู้ไว้",
  "ThuraGirl, your bookkeeper. Ask me anything below.": "ธุระเกิร์ล ผู้ช่วยทำบัญชีของคุณ ถามได้ทุกเรื่องด้านล่างเลยค่ะ",
  "Today's list": "เรื่องที่ต้องทำวันนี้", "Nothing on today's list": "วันนี้ไม่มีเรื่องต้องทำ", "Start here": "เริ่มตรงนี้", "Worth knowing": "เรื่องน่ารู้",
  "This month at a glance": "ภาพรวมเดือนนี้", "Where the money went": "เงินไปไหนบ้าง",
  "Needs you today": "วันนี้ต้องทำ", "Waits for tomorrow": "ไว้พรุ่งนี้", "Nothing urgent today": "วันนี้ไม่มีเรื่องด่วน", "Nothing is late and nothing is due today.": "ไม่มีอะไรเลยกำหนดหรือครบกำหนดวันนี้",
  "How I work this out": "คำนวณอย่างไร", "Typical times for a small business doing this by hand. An estimate, not a measurement.": "เวลาโดยประมาณที่ธุรกิจเล็ก ๆ ใช้ทำเองด้วยมือ เป็นค่าประมาณ ไม่ใช่การวัดจริง",
  "Details": "รายละเอียด",
  "No accounting software?": "ไม่มีโปรแกรมบัญชี?", "Let ThuraGirl keep your books instead": "ให้ธุระเกิร์ลทำบัญชีให้แทน",
  "ThuraGirl keeps your books": "ธุระเกิร์ลทำบัญชีให้คุณ", "Nothing to sync. I do it for you.": "ไม่ต้องเชื่อมต่ออะไร ธุระเกิร์ลทำให้เอง"
};

/* ── several companies under one sign-in ── */
var COFIELDS = ["onboarded", "path", "company", "four", "setup", "banks", "tx", "txv", "hasData", "stmt", "done", "briefSeen", "reg", "invoices", "bills", "rcpt", "requests", "team", "records", "docs", "matched", "sample", "ctab", "welcome", "filesTab", "invites"];
function coSnap(u){ var o = {}; COFIELDS.forEach(function(k){ if (u[k] !== undefined) o[k] = u[k]; }); return o; }
function coEnsure(u){ if (!u.cos) u.cos = {}; if (!u.cur) u.cur = "c" + (u.created || Date.now()).toString(36); }
function coLoad(u, snap){ COFIELDS.forEach(function(k){ delete u[k]; }); Object.keys(snap).forEach(function(k){ u[k] = snap[k]; }); }
function coSub(s){
  if (!s.onboarded) return L("Not set up yet", "ยังตั้งค่าไม่เสร็จ");
  if (s.path === "new") return s.reg && s.reg.submitted ? L("Registering with DBD", "กำลังจดทะเบียนกับ DBD") : L("Not registered yet", "ยังไม่ได้จดทะเบียน");
  return (s.company && s.company.type ? T(s.company.type) : L("Company", "บริษัท")) + (s.company && s.company.taxid ? " · " + s.company.taxid : "");
}
function coLabel(s){ try { return coName(s); } catch (e) { return L("New company", "บริษัทใหม่"); } }
function switchCo(id, quiet){
  var u = me(); coEnsure(u); var tgt = u.cos[id]; if (!tgt || id === u.cur) return;
  if (u.onboarded) u.cos[u.cur] = coSnap(u);
  coLoad(u, tgt); delete u.cos[id]; u.cur = id; delete u.prevCo; save();
  BK_CACHE.key = ""; lastKey = ""; closeGS();
  if (!u.onboarded){ location.href = "../signup/"; return; }
  if (PAGE === "signup"){ location.replace("../dashboard/"); return; }
  go(""); if (!quiet) toast(L("Switched to ", "เปลี่ยนเป็น ") + coLabel(u));
}
function addCo(){
  var u = me(); coEnsure(u);
  var prev = u.cur; u.cos[prev] = coSnap(u);
  coLoad(u, { onboarded: false, path: "", company: { taxid: "", name: "", addr: "", type: "" }, four: {}, setup: { vat: "", sso: "", conn: {}, verify: null }, banks: [], hasData: false, stmt: null, done: {}, welcome: false, briefSeen: false, reg: blankReg() });
  u.cur = "c" + Date.now().toString(36); u.prevCo = prev; save();
  location.href = "../signup/";
}
function cancelAddCo(){
  var u = me(); if (!u || !u.prevCo || !u.cos || !u.cos[u.prevCo]) return;
  var id = u.prevCo; coLoad(u, u.cos[id]); delete u.cos[id]; u.cur = id; delete u.prevCo; save();
  location.replace("../dashboard/");
}
function openCoMenu(){
  var u = me(); coEnsure(u);
  var b = openGS(L("Company", "บริษัท"), L("Your companies", "บริษัทของคุณ"), "");
  var list = el("div", "co-list");
  var rows = [{ id: u.cur, s: u, cur: true }].concat(Object.keys(u.cos).map(function(id){ return { id: id, s: u.cos[id] }; }));
  rows.forEach(function(r){
    var n = coLabel(r.s), row = el("button", "co-row" + (r.cur ? " cur" : "")); row.type = "button";
    row.appendChild(el("b", "co-av", initials(n)));
    var tx = el("span", "co-tx"); tx.appendChild(el("strong", "", n)); tx.appendChild(el("small", "", coSub(r.s))); row.appendChild(tx);
    if (r.cur){ row.setAttribute("aria-current", "true"); var ck = el("span", "co-ck"); ck.innerHTML = '<svg class="i"><use href="#i-check"/></svg>'; row.appendChild(ck); }
    else row.addEventListener("click", function(){ switchCo(r.id); });
    list.appendChild(row);
  });
  var add = el("button", "co-row co-add"); add.type = "button"; add.innerHTML = '<b class="co-av"><svg class="i"><use href="#i-plus"/></svg></b>';
  var at = el("span", "co-tx"); at.appendChild(el("strong", "", L("Add a company", "เพิ่มบริษัท"))); at.appendChild(el("small", "", L("Own books and team, same sign-in", "แยกบัญชีและทีม ใช้บัญชีเข้าสู่ระบบเดียวกัน"))); add.appendChild(at);
  add.addEventListener("click", addCo); list.appendChild(add);
  b.appendChild(list);
  /* compact, so the whole menu fits one phone screen without scrolling */
  $("#gs").classList.add("comenu");
  /* two clearly scoped groups, so nobody reads one settings button as "settings for every company" */
  var cn = coLabel(u);
  var cs = el("div", "co-sec"), ch = el("h3", "", cn); ch.setAttribute("data-noi18n", ""); cs.appendChild(ch);
  cs.appendChild(coLink(L("Company settings", "ตั้งค่าบริษัท"), L("Records, team, apps, files and plan", "ข้อมูลบริษัท ทีม แอป ไฟล์ และแพ็กเกจ"), "company")); b.appendChild(cs);
  var ys = el("div", "co-sec"); ys.appendChild(el("h3", "", L("Your account", "บัญชีของคุณ")));
  var prefs = el("div", "co-prefs");
  prefs.appendChild(prefRow(L("Language", "ภาษา"), langSeg()));
  prefs.appendChild(prefRow(L("Theme", "ธีม"), themeSeg()));
  ys.appendChild(prefs);
  ys.appendChild(coLink(L("Account settings", "ตั้งค่าบัญชี"), L("Profile, notifications and security", "โปรไฟล์ การแจ้งเตือน และความปลอดภัย"), "account")); b.appendChild(ys);
}
function coLink(t, sub, tabKey){
  var r = el("button", "co-link"); r.type = "button"; r.setAttribute("data-noi18n", "");
  var tx = el("span", "co-tx"); tx.appendChild(el("strong", "", t)); tx.appendChild(el("small", "", sub)); r.appendChild(tx);
  r.insertAdjacentHTML("beforeend", '<svg class="i"><use href="#i-chevr"/></svg>');
  r.addEventListener("click", function(){ setTab = tabKey; closeGS(); go("settings"); }); return r;
}
function prefRow(label, ctl){ var r = el("div", "frow"); r.appendChild(el("b", "", label)); r.appendChild(ctl); return r; }
function themeSeg(){
  var u = me(), labels = { auto: L("Auto", "อัตโนมัติ"), day: L("Day", "กลางวัน"), night: L("Night", "กลางคืน") }, keys = ["auto", "day", "night"];
  var cur = (u && u.theme) || db.theme || "auto";
  var w = seg(keys.map(function(k){ return labels[k]; }), labels[cur], function(v){ var k = keys[keys.map(function(x){ return labels[x]; }).indexOf(v)]; if (u) u.theme = k; db.theme = k; save(); applyTheme(); });
  $$("button", w).forEach(function(x){ x.setAttribute("data-noi18n", ""); }); return w;
}
function langSeg(){
  var w = seg(["English", "ไทย"], lang() === "th" ? "ไทย" : "English", function(v){ setLang(v === "ไทย" ? "th" : "en"); });
  w.setAttribute("data-noi18n", ""); $$("button", w).forEach(function(x){ x.setAttribute("data-noi18n", ""); x.setAttribute("lang", x.textContent === "ไทย" ? "th" : "en"); }); return w;
}
(function(){ var oc = $("#b-co"); if (!oc) return; var nc = oc.cloneNode(true); oc.parentNode.replaceChild(nc, oc); nc.addEventListener("click", openCoMenu); nc.setAttribute("aria-haspopup", "dialog"); })();

/* theme also works before sign-in */
applyTheme = (function(orig){ return function(){
  var u = me(); if (!u && db.theme){ var dark = false; try { dark = window.matchMedia("(prefers-color-scheme: dark)").matches; } catch (e) {} var night = db.theme === "night" || (db.theme === "auto" && dark); $("#mock").setAttribute("data-mode", night ? "night" : "day"); document.documentElement.classList.toggle("night", night); return; }
  orig();
}; })(applyTheme);

/* sign-up screens: language and theme in the top bar, and a way back when adding a company */
renderAuth = (function(orig){ return function(){
  orig();
  var top = $("#su .su-top"); if (top && !$(".su-lang", top)){ var w = langSeg(); w.classList.add("su-lang"); top.appendChild(w); }
  var u = me();
  if (u && u.prevCo && u.cos && u.cos[u.prevCo] && authMode !== "login"){
    var bk = el("button", "alt su-cancel", L("Back to ", "กลับไปที่ ") + coLabel(u.cos[u.prevCo])); bk.type = "button"; bk.addEventListener("click", cancelAddCo);
    var body = $("#su .su-body"); if (body) body.appendChild(bk);
  }
}; })(renderAuth);

/* ── language ── */
function lang(){ var u = me(); return (u && u.lang) || db.lang || "en"; }
function L(en, th){ return lang() === "th" ? th : en; }
function setLang(l){
  var u = me(); if (u) u.lang = l; db.lang = l; save();
  document.documentElement.lang = l;
  i18nAll();
  if (u && u.onboarded && PAGE !== "signup"){ refresh(); if ($("#gs") && !$("#gs").hidden && $(".co-list")) openCoMenu(); }
  else if (PAGE === "signup") renderAuth();
}

var MF = { January: "มกราคม", February: "กุมภาพันธ์", March: "มีนาคม", April: "เมษายน", May: "พฤษภาคม", June: "มิถุนายน", July: "กรกฎาคม", August: "สิงหาคม", September: "กันยายน", October: "ตุลาคม", November: "พฤศจิกายน", December: "ธันวาคม" };
var MS = { Jan: "ม.ค.", Feb: "ก.พ.", Mar: "มี.ค.", Apr: "เม.ย.", May: "พ.ค.", Jun: "มิ.ย.", Jul: "ก.ค.", Aug: "ส.ค.", Sep: "ก.ย.", Oct: "ต.ค.", Nov: "พ.ย.", Dec: "ธ.ค." };
var WD = { Monday: "วันจันทร์", Tuesday: "วันอังคาร", Wednesday: "วันพุธ", Thursday: "วันพฤหัสบดี", Friday: "วันศุกร์", Saturday: "วันเสาร์", Sunday: "วันอาทิตย์" };
var MO = "(January|February|March|April|May|June|July|August|September|October|November|December)";
var CATL = { "stock and supplies": "สินค้าและวัตถุดิบ", "rent": "ค่าเช่า", "other costs": "ค่าใช้จ่ายอื่น", "tax and social security": "ภาษีและประกันสังคม", "utilities": "ค่าน้ำค่าไฟ", "marketing": "การตลาด", "wages": "ค่าจ้าง", "payroll": "เงินเดือน", "cost of goods sold": "ต้นทุนขาย" };
function mth(m){ return MF[m] || m; }
function dates(s){
  return s.replace(/\b(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})\b/g, function(x, d, m, y){ return d + " " + MS[m] + " " + (+y + 543); })
    .replace(new RegExp("\\b(\\d{1,2}) " + MO + "(?: (\\d{4}))?\\b", "g"), function(x, d, m, y){ return d + " " + MF[m] + (y ? " " + (+y + 543) : ""); })
    .replace(/\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b/g, function(x){ return WD[x]; });
}
// fragments inside longer sentences
function inl(s){
  s = dates(s)
    .replace(/(\d+) days? late/g, "เลยกำหนด $1 วัน").replace(/\b[Dd]ue in (\d+) days?/g, "ครบกำหนดใน $1 วัน").replace(/\b[Dd]ue today\b/g, "ครบกำหนดวันนี้")
    .replace(/\binvoice (#\S+) from ([^(;]+?) \(/g, "ใบแจ้งหนี้ $1 จาก $2 (").replace(/\byour ([^(;]+?) bill \(/g, "บิล $1 ของคุณ (")
    .replace(/\bcost of goods sold|\bstock and supplies|\bother costs|\btax and social security|\brent\b|\butilities\b|\bmarketing\b|\bwages\b/g, function(x){ return CATL[x] || x; });
  Object.keys(TH).forEach(function(k){ if (k.length > 3 && /\(/.test(k) && s.indexOf(k) >= 0) s = s.split(k).join(TH[k]); });
  return s;
}
var UPD = function(d){ return d === "Up" || d === "up" ? "เพิ่มขึ้น" : "ลดลง"; };
var RULES = [
  [/^(\d[\d,]*) of (\d[\d,]*)$/, "$1 จาก $2"],
  [/^(\d+) of (\d+) digits$/, "$1 จาก $2 หลัก"],
  [/^(\d+) of (\d+) parts done$/, "เสร็จแล้ว $1 จาก $2 ส่วน"],
  [/^(\d+) of (\d+) parts still need you\.?$/, "ยังเหลืออีก $1 จาก $2 ส่วน"],
  [/^(\d+) of (\d+) added\.$/, "เพิ่มแล้ว $1 จาก $2"],
  [/^(\d+) invoices?$/, "ใบแจ้งหนี้ $1 ใบ"], [/^(\d+) bills?$/, "บิล $1 ใบ"], [/^(\d+) receipts?$/, "ใบเสร็จ $1 ใบ"], [/^(\d+) people$/, "$1 คน"], [/^(\d+) (?:person|people)$/, "$1 คน"],
  [/^(฿[\d,.]+) open$/, "ค้างรับ $1"], [/^(\d+) min read$/, "อ่าน $1 นาที"], [/^(\d+) overdue$/, "เลยกำหนด $1 รายการ"], [/^([\d,.]+) baht$/, "$1 บาท"],
  [/^(\d+) days? late\.?$/, "เลยกำหนด $1 วัน"], [/^Overdue (\d+) days?$/, "เลยกำหนด $1 วัน"], [/^(\d+) days?$/, "$1 วัน"], [/^Due in (\d+) days?$/, "ครบกำหนดใน $1 วัน"],
  [/^([\d,]+) shares?$/, "$1 หุ้น"], [/^([\d,]+) shares of (฿[\d,]+)$/, "$1 หุ้น หุ้นละ $2"], [/^That makes ([\d,]+) shares\.$/, "รวมเป็น $1 หุ้น"],
  [/^(-?[\d.]+)% margin$/, "อัตรากำไร $1%"], [/^(-?[\d.]+)% vs last month$/, "$1% เทียบเดือนก่อน"], [/^(-?[\d.]+)% this month$/, "$1% เดือนนี้"],
  [/^(\d+) quick things? (?:are|is) left, whenever you are ready\.$/, "เหลืออีก $1 เรื่องสั้น ๆ พร้อมเมื่อไหร่ก็ทำได้"],
  [/^(\d+) quick things? (?:are )?left$/, "เหลืออีก $1 เรื่องสั้น ๆ"], [/^(\d+) to go$/, "เหลืออีก $1"], [/^(\d+) more scheduled this week$/, "สัปดาห์นี้มีอีก $1 รายการ"],
  [/^(\d+) more things? coming up this month$/, "เดือนนี้มีอีก $1 เรื่องที่ใกล้ถึง"], [/^(\d+) on file$/, "มีแล้ว $1"], [/^(\d+) open$/, "ค้างอยู่ $1"],
  [/^paid on (.+)$/, function(m){ return "จ่ายวันที่ " + dates(m[1]); }],
  [/^(฿[\d,]+) a month before SSO and tax\.$/, "$1 ต่อเดือน ก่อนหักประกันสังคมและภาษี"], [/^(฿[\d,]+) a month$/, "$1 ต่อเดือน"], [/^(฿[\d,]+) a month, VAT included$/, "$1 ต่อเดือน รวม VAT"],
  [/^(Up|Down) ([\d.]+[%×]) (?:on|vs) last month$/, function(m){ return UPD(m[1]) + " " + m[2] + " จากเดือนก่อน"; }],
  [/^(Up|Down) ([\d.]+[%×]) (?:on|vs) last quarter$/, function(m){ return UPD(m[1]) + " " + m[2] + " จากไตรมาสก่อน"; }],
  [/^(Up|Down) ([\d.]+[%×]) (?:on|vs) last year$/, function(m){ return UPD(m[1]) + " " + m[2] + " จากปีก่อน"; }],
  [/^(Up|Down) ([\d.]+[%×]) since (.+)$/, function(m){ return UPD(m[1]) + " " + m[2] + " ตั้งแต่ " + dates(m[3]); }],
  [/^(Up|Down) ([\d.]+[%×]) this (month|quarter|year)$/, function(m){ return UPD(m[1]) + " " + m[2] + " " + { month: "เดือนนี้", quarter: "ไตรมาสนี้", year: "ปีนี้" }[m[3]]; }],
  [/^Cash is (up|down) ([\d.]+)%\.$/, function(m){ return "เงินสด" + UPD(m[1]) + " " + m[2] + "%"; }],
  [/^(Revenue|Expenses|Profit|Money in|Money out), ([\d,.-]+) baht\. Open (?:Money|Finance)$/, function(m){ return T(m[1]) + " " + m[2] + " บาท เปิดหน้าการเงิน"; }],
  [/^([^.]+): in (฿[\d,]+), out (฿[\d,]+), kept (-?฿[\d,-]+)$/, function(m){ return T(m[1]) + ": เข้า " + m[2] + " ออก " + m[3] + " เหลือ " + m[4]; }],
  [/^Wk (\d+)$/, "สัปดาห์ $1"],
  [/^(Invoices|Bills|Bank statements|Receipts|Statements|Files) (\d+)$/, function(m){ return T(m[1]) + " " + m[2]; }],
  [/^Good (morning|afternoon|evening), (.+?)\. You have$/, function(m){ return "สวัสดีตอน" + { morning: "เช้า", afternoon: "บ่าย", evening: "เย็น" }[m[1]] + " คุณ " + m[2] + " คุณมี"; }],
  [/^Good (morning|afternoon|evening), (.+?)\.?$/, function(m){ return "สวัสดีตอน" + { morning: "เช้า", afternoon: "บ่าย", evening: "เย็น" }[m[1]] + " คุณ " + m[2]; }],
  [/^Do you already have a company, (.+)\?$/, "คุณ $1 มีบริษัทอยู่แล้วหรือยัง"], [/^You're in, ([^.]+)\.$/, "เข้ามาแล้ว คุณ $1"], [/^Welcome, ([^.]+)\.$/, "ยินดีต้อนรับ คุณ $1"],
  [/^Welcome back, (.+)\.$/, "ยินดีต้อนรับกลับมา คุณ $1"], [/^Connect your apps, (.+)$/, "คุณ $1 มาเชื่อมต่อแอปกัน"], [/^([^.]+) \(you\)$/, "$1 (คุณ)"],
  [/^Invoice (#?\S+) for (฿[\d,.]+) is (\d+) days late\. I have a polite reminder ready to go\.$/, "ใบแจ้งหนี้ $1 ยอด $2 เลยกำหนดมา $3 วันแล้ว เตรียมข้อความทวงแบบสุภาพไว้ให้แล้วค่ะ"],
  [/^Invoice (#?\S+) for$/, "ใบแจ้งหนี้ $1 ยอด"], [/^is (\d+) days late\. I have a polite reminder ready to go\.$/, "เลยกำหนดมา $1 วันแล้ว เตรียมข้อความทวงแบบสุภาพไว้ให้แล้วค่ะ"],
  [/^Invoice (#?\S+) is unpaid$/, "ใบแจ้งหนี้ $1 ยังไม่ได้รับชำระ"], [/^Invoice (#?INV-\S+)$/, "ใบแจ้งหนี้ $1"], [/^([^.]+) has not paid you$/, "$1 ยังไม่จ่ายเงิน"],
  [/^Invoice to (.+)$/, "ใบแจ้งหนี้ถึง $1"],
  [/^Pay (฿[\d,]+) to (\d+) people on ([^.]+)\.$/, function(m){ return "จ่าย " + m[1] + " ให้ " + m[2] + " คน วันที่ " + dates(m[3]); }],
  [/^Here it is: (.+?), (.+), (฿[\d,.]+)( with VAT)?, due (.+)\. Shall I create it\?$/, function(m){ return "สรุปนะ: " + m[1] + ", " + m[2] + ", " + m[3] + (m[4] ? " รวม VAT" : "") + " ครบกำหนด " + dates(m[5]) + " สร้างเลยไหมคะ"; }],
  [/^Pay (.+?) (฿[\d,.]+), due (.+?)(, by PromptPay)?\. Save it\?$/, function(m){ return "จ่าย " + m[1] + " " + m[2] + " ครบกำหนด " + dates(m[3]) + (m[4] ? " ผ่านพร้อมเพย์" : "") + " บันทึกเลยไหม"; }],
  [/^Pay ([^.]+)$/, function(m){ return "จ่าย " + T(m[1]); }],
  [new RegExp("^Your " + MO + " books are ready to sign off$"), function(m){ return "บัญชีเดือน" + mth(m[1]) + " พร้อมให้คุณรับรองแล้ว"; }],
  [new RegExp("^Your " + MO + " taxes are ready$"), function(m){ return "ภาษีเดือน" + mth(m[1]) + " พร้อมแล้ว"; }],
  [new RegExp("^" + MO + " Review Pack$"), function(m){ return "สรุปประจำเดือน" + mth(m[1]); }],
  [new RegExp("^" + MO + " tax package$"), function(m){ return "ชุดภาษีเดือน" + mth(m[1]); }],
  [new RegExp("^" + MO + ", on one page$"), function(m){ return "เดือน" + mth(m[1]) + " ในหน้าเดียว"; }],
  [new RegExp("^Signed off\\. " + MO + " is locked and filed\\.$"), function(m){ return "รับรองแล้ว ปิดบัญชีเดือน" + mth(m[1]) + " และยื่นเรียบร้อย"; }],
  [new RegExp("^I've reviewed " + MO + " and it looks right\\.$"), function(m){ return "ฉันตรวจบัญชีเดือน" + mth(m[1]) + " แล้ว ถูกต้อง"; }],
  [new RegExp("^How was " + MO + "\\?$"), function(m){ return "เดือน" + mth(m[1]) + " เป็นยังไงบ้าง"; }],
  [new RegExp("^" + MO + " books signed off$"), function(m){ return "ปิดบัญชีเดือน" + mth(m[1]) + " แล้ว"; }],
  [new RegExp("^" + MO + " tax forms approved$"), function(m){ return "อนุมัติแบบภาษีเดือน" + mth(m[1]) + " แล้ว"; }],
  [new RegExp("^Closed your " + MO + " books, every baht accounted for$"), function(m){ return "ปิดบัญชีเดือน" + mth(m[1]) + " แล้ว ครบทุกบาท"; }],
  [new RegExp("^" + MO + " payroll$"), function(m){ return "เงินเดือนเดือน" + mth(m[1]); }],
  [new RegExp("^" + MO + " payroll is ready$"), function(m){ return "เงินเดือนเดือน" + mth(m[1]) + " พร้อมแล้ว"; }],
  [new RegExp("^" + MO + " so far$"), function(m){ return "เดือน" + mth(m[1]) + " ถึงตอนนี้"; }],
  [new RegExp("^(\\d+) to (\\d+) " + MO + "$"), function(m){ return m[1] + " ถึง " + m[2] + " " + mth(m[3]); }],
  [new RegExp("^\\. " + MO + " has brought in$"), function(m){ return " เดือน" + mth(m[1]) + " มีเงินเข้า"; }],
  [new RegExp("^across (.+), as of (.+?)\\. " + MO + " has brought in$"), function(m){ return "ใน " + T(m[1]) + " ณ วันที่ " + dates(m[2]) + " เดือน" + mth(m[3]) + " มีเงินเข้า"; }],
  [/^(฿[\d,]+) kept\.$/, "เหลือเก็บ $1"],
  [new RegExp("^Count your stock for " + MO + "$"), function(m){ return "นับสต็อกสิ้นเดือน" + mth(m[1]); }],
  [/^Count on (\d+) (\w+)$/, function(m){ return "นับวันที่ " + m[1] + " " + mth(m[2]); }],
  [/^Your month on one page\. (-?฿[\d,-]+) profit\.$/, "สรุปเดือนในหน้าเดียว กำไร $1"],
  [/^Issued (.+)$/, function(m){ return "ออกวันที่ " + dates(m[1]); }], [/^due (.+)$/, function(m){ return "ครบกำหนด " + dates(m[1]); }],
  [/^Free trial until ([^.]+)\.$/, function(m){ return "ทดลองใช้ฟรีถึง " + dates(m[1]); }],
  [/^From (\d.+) to (\d.+)$/, function(m){ return "ตั้งแต่ " + dates(m[1]) + " ถึง " + dates(m[2]); }],
  [/^Up to (\d.+)$/, function(m){ return "ถึง " + dates(m[1]); }], [/^Left your account on (.+)$/, function(m){ return "ออกจากบัญชีวันที่ " + dates(m[1]); }],
  [/^· ID card copy for (.+)$/, "· สำเนาบัตรประชาชนของ $1"], [/^· At least 2 founders \(you have (\d+)\)$/, "· ผู้ก่อการอย่างน้อย 2 คน (ตอนนี้มี $1)"],
  [/^· Shares must add up to ([\d,]+) \(now ([\d,]+)\)$/, "· หุ้นรวมต้องได้ $1 หุ้น (ตอนนี้ $2)"],
  [/^· (.+?): ((?:birth date|complete address|occupation|13-digit national ID|at least 1 share|first and last name|a role|nationality)(?:, .+)?)$/, function(m){ var P = { "birth date": "วันเกิด", "complete address": "ที่อยู่ครบถ้วน", "occupation": "อาชีพ", "13-digit national ID": "เลขบัตรประชาชน 13 หลัก", "at least 1 share": "อย่างน้อย 1 หุ้น", "first and last name": "ชื่อและนามสกุล", "a role": "บทบาท", "nationality": "สัญชาติ" }; return "· " + m[1] + ": " + m[2].split(", ").map(function(x){ return P[x] || x; }).join(", "); }],
  [/^Filed (\d+) receipts you snapped or forwarded$/, "จัดเก็บใบเสร็จ $1 ใบที่คุณถ่ายหรือส่งต่อมา"], [/^Matched (\d+) bank payments to the right bills$/, "จับคู่รายการจ่าย $1 รายการกับบิลที่ถูกต้อง"],
  [/^(\d[\d,]*) bank lines read and sorted into (\d+) kinds of cost$/, "อ่านรายการเดินบัญชี $1 รายการ แยกเป็นค่าใช้จ่าย $2 ประเภท"], [/^(\d[\d,]*) transactions read\.$/, "อ่านไป $1 รายการ"],
  [/^Cash is (฿[\d,]+) across (\d+) accounts?, as of ([^.]+)\.$/, function(m){ return "เงินสด " + m[1] + " จาก " + m[2] + " บัญชี ณ วันที่ " + dates(m[3]); }],
  [new RegExp("^That is (up|down) ([\\d.]+)% since the start of " + MO + "\\.$"), function(m){ return UPD(m[1]) + " " + m[2] + "% นับจากต้นเดือน" + mth(m[3]); }],
  [/^The lowest point in the last 30 days was (฿[\d,]+) on ([^.]+)\.$/, function(m){ return "จุดต่ำสุดใน 30 วันที่ผ่านมาคือ " + m[1] + " เมื่อ " + dates(m[2]); }],
  [/^Cash over the last 30 days, from (฿[\d,]+) to (฿[\d,]+)$/, "เงินสด 30 วันล่าสุด จาก $1 เป็น $2"],
  [/^Cash over the last 30 days, (rising|falling) from ([\d.]+) to ([\d.]+) million baht$/, function(m){ return "เงินสด 30 วันล่าสุด " + (m[1] === "rising" ? "เพิ่ม" : "ลด") + "จาก " + m[2] + " เป็น " + m[3] + " ล้านบาท"; }],
  [/^([^.]+) is (up|down) ([\d.]+)% on the same days last month: (฿[\d,]+) against (฿[\d,]+)\.$/, function(m){ return T(m[1]) + " " + UPD(m[2]) + " " + m[3] + "% เทียบช่วงเดียวกันของเดือนก่อน: " + m[4] + " เทียบกับ " + m[5]; }],
  [/^(Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)days bring in the most: about (฿[\d,]+) each over the last four weeks\.$/, function(m){ return WD[m[1] + "day"] + "ขายได้มากที่สุด: เฉลี่ยราว " + m[2] + " ต่อวัน ในสี่สัปดาห์ที่ผ่านมา"; }],
  [/^Your cash covers about ([\d.]+) months? of spending at the pace of the last three months\.$/, "เงินสดของคุณพอใช้จ่ายได้ราว $1 เดือน ตามอัตราการใช้จ่ายสามเดือนที่ผ่านมา"],
  [new RegExp("^" + MO + ": (฿[\\d,]+) in and (฿[\\d,]+) out\\.$"), function(m){ return "เดือน" + mth(m[1]) + ": เงินเข้า " + m[2] + " เงินออก " + m[3]; }],
  [/^You kept (-?฿[\d,-]+), a (-?[\d.]+)% margin\.$/, "คุณเหลือเก็บ $1 อัตรากำไร $2%"],
  [new RegExp("^" + MO + "( so far)?: revenue (฿[\\d,]+) and costs (฿[\\d,]+)\\.$"), function(m){ return "เดือน" + mth(m[1]) + (m[2] ? " ถึงตอนนี้" : "") + ": รายได้ " + m[3] + " ต้นทุน " + m[4]; }],
  [/^Profit (฿[\d,]+), a (-?[\d.]+)% margin\.$/, "กำไร $1 อัตรากำไร $2%"],
  [/^A loss of (฿[\d,]+), a (-?[\d.]+)% margin\.$/, "ขาดทุน $1 อัตรากำไร $2%"],
  [new RegExp("^Stock bought in " + MO + "( so far)?: (฿[\\d,]+)\\.$"), function(m){ return "ซื้อสินค้าเข้าสต็อกเดือน" + mth(m[1]) + (m[2] ? " ถึงตอนนี้" : "") + " " + m[3]; }],
  [/^Cost of goods sold: (฿[\d,]+)\.$/, "ต้นทุนขาย $1"],
  [/^Last stock count: (฿[\d,]+) on (\d+ \w+)\.$/, function(m){ return "นับสต็อกล่าสุด " + m[1] + " เมื่อ " + dates(m[2]); }],
  [/^No stock count yet\.$/, "ยังไม่มีการนับสต็อก"],
  [new RegExp("^(฿[\\d,]+) came in during " + MO + "( so far)?: (.+)\\.$"), function(m){ return "รายได้เดือน" + mth(m[2]) + (m[3] ? " ถึงตอนนี้" : "") + " " + m[1] + ": " + m[4].replace(/card sales/, "ยอดขายบัตร").replace(/delivery and marketplaces/, "เดลิเวอรีและมาร์เก็ตเพลส").replace(/QR payments/, "รับชำระผ่าน QR").replace(/invoiced sales/, "ยอดขายตามใบแจ้งหนี้").replace(/transfers from customers/, "เงินโอนจากลูกค้า").replace(/interest/, "ดอกเบี้ยรับ"); }],
  [new RegExp("^I don't see any ([^.]+?) in " + MO + "( so far)?\\.$"), function(m){ return "ไม่พบ" + (CATL[m[1]] || T(m[1])) + " ในเดือน" + mth(m[2]) + (m[3] ? " ถึงตอนนี้" : ""); }],
  [/^This quarter so far: revenue (-?฿[\d,]+), costs (-?฿[\d,]+), profit (-?฿[\d,]+)(?:, against (-?฿[\d,]+) at the same point last quarter)?\.$/, function(m){ return "ไตรมาสนี้ถึงตอนนี้: รายได้ " + m[1] + " ต้นทุน " + m[2] + " กำไร " + m[3] + (m[4] ? " เทียบกับ " + m[4] + " ช่วงเดียวกันของไตรมาสก่อน" : ""); }],
  [/^This year so far \(since your statements start on ([^)]+)\): revenue (-?฿[\d,]+), costs (-?฿[\d,]+), profit (-?฿[\d,]+)\.$/, function(m){ return "ปีนี้ถึงตอนนี้ (นับจากรายการเดินบัญชีแรก " + dates(m[1]) + "): รายได้ " + m[2] + " ต้นทุน " + m[3] + " กำไร " + m[4]; }],
  [/^That file is ([\d.]+ [KM]B)\. The limit is 10 MB\.$/, "ไฟล์นี้ขนาด $1 เกินขนาดสูงสุด 10 MB"],
  [/^(\d+) transactions?, (\d+ \w+ \d{4}) to (\d+ \w+ \d{4})(?:, closing balance (฿[\d,.]+))?$/, function(m){ return m[1] + " รายการ " + dates(m[2]) + " ถึง " + dates(m[3]) + (m[4] ? " ยอดคงเหลือ " + m[4] : ""); }],
  [/^tap to change$/, "แตะเพื่อเปลี่ยน"],
  [/^The biggest cost was ([^.]+) at (฿[\d,]+)\.$/, function(m){ return "ค่าใช้จ่ายก้อนใหญ่สุดคือ" + (CATL[m[1]] || m[1]) + " " + m[2]; }],
  [new RegExp("^Costs in " + MO + "( so far)?: (฿[\\d,]+)\\.$"), function(m){ return "ต้นทุนเดือน" + mth(m[1]) + (m[2] ? " ถึงตอนนี้" : "") + " " + m[3]; }],
  [new RegExp("^([A-Z][^:]*) in " + MO + "( so far)?: (฿[\\d,]+), (\\d+)% of all costs\\.$"), function(m){ return (CATL[m[1].toLowerCase()] || T(m[1])) + " เดือน" + mth(m[2]) + (m[3] ? " ถึงตอนนี้" : "") + " " + m[4] + " คิดเป็น " + m[5] + "% ของต้นทุนทั้งหมด"; }],
  [/^Your biggest cost this month is ([^:]+): (฿[\d,]+), or (\d+)% of all costs\.$/, function(m){ return "ต้นทุนก้อนใหญ่สุดเดือนนี้คือ" + (CATL[m[1]] || T(m[1])) + " " + m[2] + " หรือ " + m[3] + "% ของต้นทุนทั้งหมด"; }],
  [/^The biggest: ([^.]+)\.$/, function(m){ return "ก้อนใหญ่สุด: " + inl(m[1]); }],
  [new RegExp("^For " + MO + " so far I would set aside (฿[\\d,]+): VAT (฿[\\d,]+), withholding (฿[\\d,]+), and (฿[\\d,]+) towards company tax\\.$"), function(m){ return "สำหรับเดือน" + mth(m[1]) + " ถึงตอนนี้ แนะนำให้กันไว้ " + m[2] + ": VAT " + m[3] + " ภาษีหัก ณ ที่จ่าย " + m[4] + " และภาษีนิติบุคคล " + m[5]; }],
  [/^You have (\d+) bills? to pay, (฿[\d,]+) in total\.$/, "คุณมีบิลต้องจ่าย $1 ใบ รวม $2"], [/^Next: ([^.]+)\.$/, function(m){ return "ถัดไป: " + inl(m[1]); }],
  [/^(\d+) invoices? (?:are|is) open, (฿[\d,]+) in total\.$/, "มีใบแจ้งหนี้ค้างรับ $1 ใบ รวม $2"], [/^Late: ([^.]+)\.$/, function(m){ return "เลยกำหนด: " + inl(m[1]); }],
  [/^(\d+) things are overdue: ([^.]+)\.$/, function(m){ return "มี " + m[1] + " รายการเลยกำหนด: " + inl(m[2]); }],
  [/^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday) (\d{1,2} \w+)$/, function(m){ return WD[m[1]] + "ที่ " + dates(m[2]); }],
  [new RegExp("^(\\d{1,2} " + MO + "( \\d{4})?|\\d{1,2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \\d{4})$"), function(m){ return dates(m[0]); }],
  [new RegExp("^" + MO + "$"), function(m){ return mth(m[1]); }],
  [/^Switched to (.+)$/, "เปลี่ยนเป็น $1 แล้ว"], [/^Request(?:s)? sent to (.+)$/, "ส่งคำขอถึง $1 แล้ว"],
  [/^Your accountant asked for (\d+) documents$/, "นักบัญชีขอเอกสาร $1 รายการ"], [/^Receipt missing: (.+)$/, function(m){ return "ขาดใบเสร็จ: " + T(m[1]); }],
  [/^It is all on one page: (฿[\d,]+) in, (฿[\d,]+) out, (-?฿[\d,-]+) kept\.$/, "ทุกอย่างอยู่ในหน้าเดียว: เงินเข้า $1 เงินออก $2 เหลือเก็บ $3"],
  [new RegExp("^Profit and loss, " + MO + " so far \\(from your bank lines\\)$"), function(m){ return "งบกำไรขาดทุน เดือน" + mth(m[1]) + " ถึงตอนนี้ (จากรายการเดินบัญชี)"; }],
  [/^Kept (-?฿[\d,-]+), a (-?[\d.]+)% margin$/, "เหลือเก็บ $1 อัตรากำไร $2%"],
  [/^Profit (-?฿[\d,-]+), a (-?[\d.]+)% margin$/, "กำไร $1 อัตรากำไร $2%"],
  [/^Loss (-?฿[\d,-]+), a (-?[\d.]+)% margin$/, "ขาดทุน $1 อัตรากำไร $2%"],
  [/^Revenue (฿[\d,]+)$/, "รายได้ $1"], [/^Costs (฿[\d,]+)$/, "ค่าใช้จ่าย $1"],
  [/^Profit and loss, (.+) \(accrual basis\)$/, function(m){ return "กำไรขาดทุน " + T(m[1]) + " (เกณฑ์คงค้าง)"; }],
  [/^It is all on one page: revenue (฿[\d,]+), costs (฿[\d,]+), profit (-?฿[\d,-]+)\.$/, "ทุกอย่างอยู่ในหน้าเดียว: รายได้ $1 ค่าใช้จ่าย $2 กำไร $3"],
  [/^([A-Z][A-Za-z ,&]+?) (-?฿[\d,.-]+)$/, function(m){ var t = T(m[1]); return t === m[1] ? m[0] : t + " " + m[2]; }],
  [/^(\d[\d,]*) transactions read, (\d[\d,]*) payments? matched\.?$/, "อ่านไป $1 รายการ จับคู่การชำระเงินได้ $2 รายการ"],
  [/^Sample statement loaded\. (\d[\d,]*) transactions read\.$/, "โหลดรายการเดินบัญชีตัวอย่างแล้ว อ่านไป $1 รายการ"],
  [/^(\d+) smaller things? can wait$/, "อีก $1 เรื่องเล็ก ๆ รอได้"], [/^Show all (\d+)$/, "แสดงทั้งหมด $1"],
  [/^Add the payment slip from (.+)$/, "เพิ่มสลิปรับเงินจาก $1"], [/^Add the transfer slip for (.+)$/, "เพิ่มสลิปโอนเงินให้ $1"],
  [/^Marked paid (.+)$/, function(m){ return "จ่ายแล้วเมื่อ " + dates(m[1]); }],
  [/^You marked invoice (#?\S+) as paid\. A photo of the slip keeps the books audit-ready\.$/, "คุณทำเครื่องหมายว่าใบแจ้งหนี้ $1 จ่ายแล้ว ถ่ายรูปสลิปไว้ช่วยให้บัญชีพร้อมตรวจสอบ"],
  [/^You marked the (.+) bill as paid\. A photo of the slip keeps the books audit-ready\.$/, "คุณทำเครื่องหมายว่าบิล $1 จ่ายแล้ว ถ่ายรูปสลิปไว้ช่วยให้บัญชีพร้อมตรวจสอบ"],
  [/^From (.+), invoice (\S+)\. A photo or PDF of the slip or bank notification\.$/, "จาก $1 ใบแจ้งหนี้ $2 รูปหรือ PDF ของสลิปหรือข้อความแจ้งเตือนจากธนาคาร"],
  [/^To (.+)\. A photo or PDF of the slip or bank notification\.$/, "ถึง $1 รูปหรือ PDF ของสลิปหรือข้อความแจ้งเตือนจากธนาคาร"],
  [/^(.+) marked as paid\.?$/, "$1 จ่ายแล้ว"],
  [/^(\d+) payment reminders? sent this week$/, "ส่งข้อความทวงเงิน $1 ครั้งในสัปดาห์นี้"], [/^(\d+) payment slips? filed$/, "เก็บสลิป $1 ใบ"],
  [new RegExp("^Cash, costs and profit brought up to date for " + MO + "$"), function(m){ return "อัปเดตเงินสด ค่าใช้จ่าย และกำไรของเดือน" + mth(m[1]) + " แล้ว"; }],
  [new RegExp("^" + MO + " tax forms prepared and checked$"), function(m){ return "เตรียมและตรวจแบบภาษีเดือน" + mth(m[1]) + " แล้ว"; }],
  [/^Payment slip filed: (.+)\.$/, "เก็บสลิปแล้ว: $1"], [/^Transfer slip filed: (.+)\.$/, "เก็บสลิปแล้ว: $1"],
  [/^The (.+) bill is overdue$/, "บิล $1 เลยกำหนดแล้ว"], [/^(.+) is due (today|soon)$/, function(m){ return m[1] + (m[2] === "today" ? " ครบกำหนดวันนี้" : " ใกล้ครบกำหนด"); }],
  [/^(฿[\d,.]+), (.+)\. Scan the PromptPay code or mark it paid\.$/, function(m){ return m[1] + " " + T(cap(m[2])) + " สแกน QR พร้อมเพย์หรือทำเครื่องหมายว่าจ่ายแล้ว"; }],
  [/^Payroll is ready for your yes$/, "เงินเดือนพร้อมให้คุณอนุมัติ"],
  [/^(฿[\d,.]+) to (\d+) people on (.+), after SSO and tax\.$/, function(m){ return m[1] + " ให้ " + m[2] + " คน วันที่ " + dates(m[3]) + " หลังหักประกันสังคมและภาษี"; }],
  [/^(\d{1,2} [A-Z][a-z]+(?: \d{4})?) to (\d{1,2} [A-Z][a-z]+(?: \d{4})?)$/, function(m){ return dates(m[1]) + " ถึง " + dates(m[2]); }],
  [/^(-?[\d.]+)% of money in$/, "$1% ของเงินเข้า"],
  [/^Saved (\S+\.pdf)$/, "บันทึก $1 แล้ว"],
  [/^(\d+) customers? · (\d+) suppliers?$/, "ลูกค้า $1 ราย · ซัพพลายเออร์ $2 ราย"], [/^(Customers|Suppliers) (\d+)$/, function(m){ return (m[1] === "Customers" ? "ลูกค้า " : "ซัพพลายเออร์ ") + m[2]; }],
  [/^(\d+) (invoices?|bills?) · (฿[\d,.]+) in total$/, function(m){ return (/^i/.test(m[2]) ? "ใบแจ้งหนี้ " : "บิล ") + m[1] + " ใบ · รวม " + m[3]; }],
  [/^Paid (\d{1,2} [A-Z][a-z]{2} \d{4})$/, function(m){ return "จ่ายแล้ว " + dates(m[1]); }],
  [/^(\d+) customers?$/, "ลูกค้า $1 ราย"], [/^(\d+) suppliers?$/, "ซัพพลายเออร์ $1 ราย"], [/^(฿[\d,.]+) in total$/, "รวม $1"],
  [/^(\d+) things, most pressing first$/, "$1 เรื่อง เรียงจากเรื่องด่วนที่สุด"],
];
var TCACHE = {};
function T(s){
  if (s == null) return s; var k = String(s), t = k.replace(/\s+/g, " ").trim(); if (!t || !/[A-Za-z]/.test(t)) return k;
  if (TCACHE[t] != null) return TCACHE[t];
  var out = tr(t); TCACHE[t] = out; return out;
}
function tr(t){
  if (TH.hasOwnProperty(t)) return TH[t];
  var e = t.match(/^(.*?)\s*·$/); if (e) return T(e[1]) + " ·";
  e = t.match(/^·\s*(.*)$/); if (e && TH.hasOwnProperty(e[1])) return "· " + TH[e[1]];
  if (t.indexOf(" · ") > 0) return t.split(" · ").map(T).join(" · ");
  for (var i = 0; i < RULES.length; i++){ var m = t.match(RULES[i][0]); if (m) return typeof RULES[i][1] === "function" ? RULES[i][1](m) : t.replace(RULES[i][0], RULES[i][1]); }
  var parts = t.split(/(?<=[.?!])\s+(?=[A-Z฿0-9"“])/); if (parts.length > 1) return parts.map(T).join(" ");
  return t;
}

/* walk the page and swap text, keeping the English so it can switch back */
var I18N = new WeakMap(), I18NA = new WeakMap(), i18nBusy = false, ATTRS = ["placeholder", "aria-label", "title"];
function skipEl(e){ for (var n = e; n && n.nodeType === 1; n = n.parentNode){ if (/^(SCRIPT|STYLE|TEXTAREA|INPUT|svg)$/i.test(n.tagName) || n.hasAttribute("data-noi18n") || n.isContentEditable || n.id === "b-me" || n.id === "b-in") return true; } return false; }
function i18nNode(n, th){
  var rec = I18N.get(n), v = n.nodeValue;
  if (rec && (v === rec.th || v === rec.en)){ var want = th ? rec.th : rec.en; if (v !== want) n.nodeValue = want; return; }
  if (!th) return; if (!/[A-Za-z]{2}/.test(v)) return;
  var pe = n.parentElement; if (!pe || skipEl(pe)) return;
  var lead = v.match(/^\s*/)[0], trail = v.match(/\s*$/)[0], out = /\n/.test(v.trim()) ? v.trim().split("\n").map(function(x){ return x.trim() ? T(x) : x; }).join("\n") : T(v);
  if (out === v.replace(/\s+/g, " ").trim() || out === v.trim()) return;
  var nv = out ? lead + out + trail : (lead || trail ? " " : "");
  I18N.set(n, { en: v, th: nv }); n.nodeValue = nv;
}
function i18nAttrs(e, th){
  var rec = I18NA.get(e) || {};
  ATTRS.forEach(function(a){
    var v = e.getAttribute(a); if (v == null) return; var r = rec[a];
    if (r && (v === r.th || v === r.en)){ var w = th ? r.th : r.en; if (v !== w) e.setAttribute(a, w); return; }
    if (!th || !/[A-Za-z]{2}/.test(v) || e.hasAttribute("data-noi18n")) return;
    var o = T(v); if (o === v) return; rec[a] = { en: v, th: o }; e.setAttribute(a, o);
  });
  I18NA.set(e, rec);
}
function i18nTree(root, th){
  if (!root) return;
  if (root.nodeType === 3){ i18nNode(root, th); return; }
  if (root.nodeType !== 1) return;
  var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n; while ((n = w.nextNode())) i18nNode(n, th);
  if (root.matches && root.matches("[placeholder],[aria-label],[title]")) i18nAttrs(root, th);
  if (root.querySelectorAll) root.querySelectorAll("[placeholder],[aria-label],[title]").forEach(function(e){ i18nAttrs(e, th); });
}
function i18nAll(){ i18nBusy = true; var th = lang() === "th"; document.documentElement.lang = th ? "th" : "en"; i18nTree(document.body, th); i18nObs.takeRecords(); i18nBusy = false; }
var i18nQ = [], i18nT = 0;
var i18nObs = new MutationObserver(function(recs){
  if (i18nBusy || lang() !== "th") return;
  recs.forEach(function(r){ if (r.type === "childList") r.addedNodes.forEach(function(n){ i18nQ.push(n); }); else i18nQ.push(r.target); });
  if (!i18nT) i18nT = requestAnimationFrame(function(){ i18nT = 0; i18nBusy = true; var q = i18nQ; i18nQ = []; q.forEach(function(n){ if (n.isConnected) i18nTree(n, true); }); i18nObs.takeRecords(); i18nBusy = false; });
});
i18nObs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
// toasts appear right away
toastTr = function(s){ return lang() === "th" ? T(s) : s; };
document.documentElement.lang = lang();

/* Thai questions reach the same answers */
var THQ = [[/เงินสด|เงินในบัญชี|เงินเหลือ/, "How's my cash?"], [/เลยกำหนด|ค้างจ่าย|เกินกำหนด/, "What's overdue?"], [/ใครค้าง|ลูกหนี้|ยังไม่จ่าย/, "Who owes me money?"], [/เงินไปไหน|ใช้จ่าย|ค่าใช้จ่าย/, "Where did the money go?"],
  [/กำไรขาดทุน|งบกำไร|p&l/i, "Show the full P&L"], [/บิล|ต้องจ่าย/, "What bills do I have?"], [/vat|ภาษีมูลค่าเพิ่ม|ภาษี/i, "How much VAT should I set aside?"], [/เดือนนี้|เดือนที่แล้ว|เป็นยังไง/, "How was this month?"]];
brain = (function(orig){ return function(q){ if (/[\u0E00-\u0E7F]/.test(q)){ for (var i = 0; i < THQ.length; i++) if (THQ[i][0].test(q)) return orig(THQ[i][1]); } return orig(q); }; })(brain);
var TH_MON = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];
var THCAT = [[/ค่าจ้าง|เงินเดือน|พนักงาน/, "wages"], [/ค่าเช่า/, "rent"], [/การตลาด|โฆษณา/, "marketing"], [/ค่าน้ำ|ค่าไฟ|อินเทอร์เน็ต/, "utilities"], [/ค่าธรรมเนียม/, "fees"]];
function thWhen(q){
  if (/เดือนที่แล้ว|เดือนก่อน/.test(q)) return " last month";
  for (var i = 0; i < 12; i++) if (q.indexOf(TH_MON[i]) >= 0) return " in " + MONTH[i];
  return "";
}
brain = (function(orig){ return function(q){
  if (!/[\u0E00-\u0E7F]/.test(q)) return orig(q);
  var w = thWhen(q), cw = THCAT.filter(function(c){ return c[0].test(q); })[0];
  if (/ไตรมาส/.test(q)) return orig("How is this quarter?");
  if (/ปีนี้|ทั้งปี/.test(q) && !/ภาษี/.test(q)) return orig("How is this year?");
  if (/สต็อก|สินค้าคงเหลือ/.test(q)) return orig("How much stock" + w + "?");
  if (/รายได้|ยอดขาย/.test(q) && /มาจาก|จากไหน|ช่องทางไหน|อะไรบ้าง/.test(q)) return orig("Where does revenue come from" + w + "?");
  if (cw && !/กำไร|บิล|ต้องจ่าย/.test(q)) return orig("How much did I spend on " + cw[1] + w + "?");
  if (/งบกำไร|กำไรขาดทุน/.test(q)) return orig("Show the full P&L" + w);
  if (w && /กำไร|เป็นยังไง|เป็นไง|สรุป|ผล/.test(q)) return orig("How was" + w + "?");
  return orig(q);
}; })(brain);
if (lang() === "th") i18nAll();
window.__tgT = T;
/* ── profit and loss as a proper statement: print, PDF and share ──
   Layout follows the function-of-expense format used by TFRS for NPAEs (Thai DBD) and IFRS. */
function plModel(F){
  var u = me(), th = lang() === "th", c = u.company || {}, cats = F.cats || {};
  function g(k){ return cats[k] || 0; }
  function W(en, tl){ return th ? tl : en; }
  var otherInc = g("Interest") + g("Refunds") + g("Other income"), rev = Math.max(0, F.rev - otherInc);
  var cos = g("Cost of goods sold"), sell = g("Marketing"), fin = 0;
  var admin = Math.max(0, F.exp - cos - sell - fin);
  var adminLines = [["Wages", g("Wages")], ["Rent", g("Rent")], ["Utilities", g("Utilities")], ["Bank fees", g("Bank fees")], ["Other costs", g("Other costs")]].filter(function(x){ return x[1] > 0; });
  var gp = rev - cos, pbit = rev + otherInc - cos - sell - admin, pbt = pbit - fin, tax = pbt > 0 ? Math.max(0, F.tax[2] || 0) : 0, np = pbt - tax;
  var revLines = (F.revMix || []).filter(function(x){ return ["Interest", "Refunds", "Other income"].indexOf(x[0]) < 0; });
  var R = [];
  function row(kind, en, tl, amt, ind){ R.push({ k: kind, t: W(en, tl), a: amt, i: ind || 0 }); }
  function sub(name, amt){ R.push({ k: "r", t: th ? T(name) : name, a: amt, i: 2 }); }
  row("r", "Revenue from sales and services", "รายได้จากการขายหรือการให้บริการ", rev);
  revLines.forEach(function(x){ sub(x[0], x[1]); });
  row("r", "Cost of sales and services", "ต้นทุนขายหรือต้นทุนการให้บริการ", -cos);
  row("s", gp >= 0 ? "Gross profit" : "Gross loss", gp >= 0 ? "กำไรขั้นต้น" : "ขาดทุนขั้นต้น", gp);
  row("r", "Other income", "รายได้อื่น", otherInc);
  row("r", "Selling expenses", "ค่าใช้จ่ายในการขาย", -sell);
  row("r", "Administrative expenses", "ค่าใช้จ่ายในการบริหาร", -admin);
  adminLines.forEach(function(x){ sub(x[0], -x[1]); });
  row("s", pbit >= 0 ? "Operating profit" : "Operating loss", pbit >= 0 ? "กำไรจากการดำเนินงาน" : "ขาดทุนจากการดำเนินงาน", pbit);
  row("r", "Finance costs", "ต้นทุนทางการเงิน", -fin);
  row("s", pbt >= 0 ? "Profit before income tax" : "Loss before income tax", pbt >= 0 ? "กำไรก่อนภาษีเงินได้" : "ขาดทุนก่อนภาษีเงินได้", pbt);
  row("r", "Income tax expense (estimate)", "ภาษีเงินได้ (ประมาณการ)", -tax);
  row("g", np >= 0 ? "Net profit for the period" : "Net loss for the period", np >= 0 ? "กำไรสุทธิสำหรับงวด" : "ขาดทุนสุทธิสำหรับงวด", np);
  function dt(s){ var d = day(s); return th ? d.getDate() + " " + mth(MONTH[d.getMonth()]) + " " + (d.getFullYear() + 543) : d.getDate() + " " + MONTH[d.getMonth()] + " " + d.getFullYear(); }
  return {
    th: th, rows: R, np: np, margin: rev + otherInc ? np / (rev + otherInc) * 100 : 0,
    co: coName(u), taxid: c.taxid || "", addr: c.addr || "",
    title: W("Statement of profit or loss", "งบกำไรขาดทุน"),
    period: W("For the period " + dt(F.from) + " to " + dt(F.to), "สำหรับงวดตั้งแต่วันที่ " + dt(F.from) + " ถึงวันที่ " + dt(F.to)),
    unit: W("Amounts in Thai Baht", "หน่วย: บาท"),
    note: W("Prepared by ThuraGirl on an accrual basis from bank statements, invoices, bills and stock counts. Income tax is an estimate. Unaudited management accounts; your accountant finalises the annual financial statements under TFRS for NPAEs.",
      "จัดทำโดยธุระเกิร์ล ตามเกณฑ์คงค้าง จากรายการเดินบัญชี ใบแจ้งหนี้ บิล และการนับสต็อก ภาษีเงินได้เป็นตัวเลขประมาณการ เป็นงบภายในที่ยังไม่ผ่านการตรวจสอบ ผู้สอบบัญชีจะจัดทำงบการเงินประจำปีตามมาตรฐาน TFRS for NPAEs"),
    made: W("Prepared " + dt(today()), "จัดทำวันที่ " + dt(today())),
    file: "PL-" + (coName(u) || "company").replace(/[^\w฀-๿]+/g, "-").replace(/^-|-$/g, "") + "-" + F.from + "-to-" + F.to
  };
}
function plAmt(a){ if (!a) return "–"; var s = Math.abs(a).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); return a < 0 ? "(" + s + ")" : s; }

/* the printable page, with selectable text */
function plPrint(F){
  var M = F && F.isModel ? F : plModel(F), w = window.open("", "_blank");
  var rows = M.rows.map(function(r){ return '<tr class="' + r.k + " i" + r.i + '"><td>' + esc(r.t) + '</td><td class="r">' + (r.k === "h" ? "" : plAmt(r.a)) + "</td></tr>"; }).join("");
  var h = '<!doctype html><html lang="' + (M.th ? "th" : "en") + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(M.file) + "</title>" +
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@500;700;800&family=Anuphan:wght@400;600;700&family=Noto+Sans+Thai:wght@400;600;700&display=swap">' +
    "<style>@page{size:A4;margin:18mm 16mm}body{font:14px/1.5 Manrope,Anuphan,'Noto Sans Thai',system-ui,sans-serif;color:#0F1514;margin:0;background:#F4F5F5}" +
    "main{max-width:760px;margin:20px auto;background:#fff;border-radius:16px;padding:44px 48px}.hd{text-align:center;margin-bottom:26px}.hd b{display:block;font-size:17px}.hd h1{font-size:22px;margin:6px 0 2px;letter-spacing:-.01em}" +
    ".mute{color:#5A6462;font-size:12.5px}table{width:100%;border-collapse:collapse}td{padding:6px 4px;vertical-align:bottom}td.r{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums;width:150px}" +
    "tr.h td{font-weight:800;padding-top:16px}tr.i2 td{color:#5A6462;font-size:13px;padding-top:2px;padding-bottom:2px}tr.i2 td:first-child{padding-left:18px}tr.s td{padding-top:10px}" +
    "tr.s td,tr.m td{font-weight:700}tr.s td.r{border-top:1px solid #0F1514}tr.g td{font-weight:800;font-size:15px;padding-top:12px}tr.g td.r{border-top:1px solid #0F1514;border-bottom:3px double #0F1514}" +
    ".unit{text-align:right;margin-bottom:6px}.note{margin-top:30px;border-top:1px solid #E2E6E5;padding-top:12px}.bar{display:flex;gap:10px;justify-content:flex-end;max-width:760px;margin:20px auto 0}" +
    "button{border:0;border-radius:99px;padding:11px 18px;font:700 14px Manrope,system-ui;background:#0FBFB6;color:#0F1514;cursor:pointer}@media print{body{background:#fff}main{margin:0;padding:0;border-radius:0}.bar{display:none}}</style></head><body>" +
    '<div class="bar"><button onclick="print()">' + (M.th ? "พิมพ์หรือบันทึกเป็น PDF" : "Print or save as PDF") + "</button></div><main>" +
    '<div class="hd"><b>' + esc(M.co) + "</b>" + (M.taxid ? '<div class="mute">' + (M.th ? "เลขประจำตัวผู้เสียภาษี " : "Tax ID ") + esc(M.taxid) + "</div>" : "") + "<h1>" + esc(M.title) + '</h1><div class="mute">' + esc(M.period) + "</div></div>" +
    '<div class="unit mute">' + esc(M.unit) + "</div><table>" + rows + '</table><p class="note mute">' + esc(M.note) + "<br>" + esc(M.made) + "</p></main></body></html>";
  if (w){ w.document.open(); w.document.write(h); w.document.close();
    var goP = function(){ try { w.focus(); w.print(); } catch (e) {} }, fired = false, once = function(){ if (!fired){ fired = true; goP(); } };
    setTimeout(function(){ try { w.document.fonts.ready.then(function(){ setTimeout(once, 150); }); } catch (e) { once(); } }, 300);
    setTimeout(once, 3000); }
  else { var url = URL.createObjectURL(new Blob([h], { type: "text/html" })), a = document.createElement("a"); a.href = url; a.download = M.file + ".html"; document.body.appendChild(a); a.click(); a.remove(); }
}

/* an A4 PDF built in the browser: the statement drawn at print resolution, so Thai renders exactly */
function plCanvas(M){
  var S = 2, Wd = 595.28 * S, Ht = 841.89 * S, cv = document.createElement("canvas"); cv.width = Math.round(Wd * 1.25); cv.height = Math.round(Ht * 1.25);
  var x = cv.getContext("2d"), k = cv.width / 595.28, FONT = "Manrope, Anuphan, 'Noto Sans Thai', system-ui, sans-serif";
  x.fillStyle = "#fff"; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = "#0F1514"; x.textBaseline = "alphabetic";
  function f(w, s){ x.font = w + " " + (s * k) + "px " + FONT; }
  function txt(t, X, Y, al){ x.textAlign = al || "left"; x.fillText(t, X * k, Y * k); }
  function line(X1, X2, Y, w){ x.fillRect(X1 * k, Y * k, (X2 - X1) * k, (w || .7) * k); }
  var L = 56, Rt = 539, y = 70;
  f("800", 13); txt(M.co, 297.6, y, "center"); y += 15;
  if (M.taxid){ f("500", 8.5); x.fillStyle = "#5A6462"; txt((M.th ? "เลขประจำตัวผู้เสียภาษี " : "Tax ID ") + M.taxid, 297.6, y, "center"); x.fillStyle = "#0F1514"; y += 13; }
  f("800", 16); txt(M.title, 297.6, y + 8, "center"); y += 24;
  f("500", 9); x.fillStyle = "#5A6462"; txt(M.period, 297.6, y, "center"); y += 30;
  f("500", 8); txt(M.unit, Rt, y, "right"); x.fillStyle = "#0F1514"; y += 8;
  M.rows.forEach(function(r){
    var ind = [0, 0, 14][r.i], sz = r.i === 2 ? 8.5 : 9.5;
    y += r.i === 2 ? 13 : r.k === "g" ? 24 : r.k === "s" ? 20 : 17;
    if (r.k === "s" || r.k === "g") line(Rt - 110, Rt, y - 11.5);
    f(r.k === "r" ? (r.i === 2 ? "500" : "600") : "800", r.k === "g" ? 10.5 : sz); if (r.k === "s") y += 0;
    x.fillStyle = r.i === 2 ? "#5A6462" : "#0F1514";
    txt(r.t, L + ind, y); if (r.k !== "h") txt(plAmt(r.a), Rt, y, "right");
    x.fillStyle = "#0F1514";
    if (r.k === "g"){ line(Rt - 110, Rt, y + 4); line(Rt - 110, Rt, y + 6.2); }
  });
  y = Math.max(y + 40, 700); line(L, Rt, y, .5); y += 16;
  f("500", 7.8); x.fillStyle = "#5A6462";
  var words = M.note.split(M.th ? /(?<=\s)/ : / /), ln = "";
  words.forEach(function(wd){ var t = ln + (M.th ? wd : (ln ? " " : "") + wd); if (x.measureText(t).width > (Rt - L) * k && ln){ txt(ln.trim(), L, y); y += 11; ln = M.th ? wd : wd; } else ln = t; });
  if (ln) { txt(ln.trim(), L, y); y += 11; }
  txt(M.made, L, y + 3);
  return cv;
}
function plPdfBlob(M){
  return (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function(){
    var cv = plCanvas(M), b64 = cv.toDataURL("image/jpeg", 0.9).split(",")[1], bin = atob(b64), img = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) img[i] = bin.charCodeAt(i);
    var enc = new TextEncoder(), parts = [], len = 0, offs = [];
    function put(p){ var b = typeof p === "string" ? enc.encode(p) : p; parts.push(b); len += b.length; }
    function obj(n, body){ offs[n] = len; put(n + " 0 obj\n"); body(); put("\nendobj\n"); }
    function ascii(s){ return String(s).replace(/[^\x20-\x7E]/g, "").replace(/([()\\])/g, "\\$1"); }
    put("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
    obj(1, function(){ put("<< /Type /Catalog /Pages 2 0 R >>"); });
    obj(2, function(){ put("<< /Type /Pages /Kids [3 0 R] /Count 1 >>"); });
    obj(3, function(){ put("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>"); });
    obj(4, function(){ put("<< /Type /XObject /Subtype /Image /Width " + cv.width + " /Height " + cv.height + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + img.length + " >>\nstream\n"); put(img); put("\nendstream"); });
    var cs = "q 595.28 0 0 841.89 0 0 cm /Im0 Do Q";
    obj(5, function(){ put("<< /Length " + cs.length + " >>\nstream\n" + cs + "\nendstream"); });
    obj(6, function(){ put("<< /Title (" + ascii(M.file) + ") /Producer (ThuraGirl) /Creator (ThuraGirl) >>"); });
    var xref = len; put("xref\n0 7\n0000000000 65535 f \n");
    for (var n = 1; n <= 6; n++) put(("0000000000" + offs[n]).slice(-10) + " 00000 n \n");
    put("trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n" + xref + "\n%%EOF\n");
    return new Blob(parts, { type: "application/pdf" });
  });
}
function plDownload(F){
  var M = F && F.isModel ? F : plModel(F);
  plPdfBlob(M).then(function(b){ var url = URL.createObjectURL(b), a = document.createElement("a"); a.href = url; a.download = M.file + ".pdf"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(url); }, 60000); toast("Saved " + M.file + ".pdf"); });
}
function plShare(F){
  var M = F && F.isModel ? F : plModel(F);
  plPdfBlob(M).then(function(b){
    var file = null; try { file = new File([b], M.file + ".pdf", { type: "application/pdf" }); } catch (e) {}
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file], title: M.title, text: M.co + " · " + M.period }).catch(function(){});
    else { plDownload(F); toast("Sharing isn't available here, so I saved the PDF instead"); }
  });
}
function plActions(root, F){
  var a = el("div", "pl-acts");
  a.appendChild(btn("pill soft", "PDF", function(){ plDownload(F); }, "i-doc"));
  a.appendChild(btn("pill soft", L("Share", "แชร์"), function(){ plShare(F); }, "i-up"));
  a.appendChild(btn("pill soft", L("Print", "พิมพ์"), function(){ plPrint(F); }, "i-receipt"));
  root.appendChild(a);
  root.appendChild(el("p", "tnote", T_("A statement in the standard layout that accountants and banks use (TFRS for NPAEs): revenue, cost of sales, gross profit, expenses, tax and net profit.")));
}
/* ── get started: keep nudging new users to sync, because syncing is what fills the app ── */
var BOOKS_K = ["flow", "peak", "tgbooks"], SALES_K = ["loyverse", "ocha", "foodstory", "wongnai", "grab", "lineman", "shopee", "lazada", "tiktok"];
function syncSteps(u){
  var c = u.setup.conn || {}, has = function(ks){ return ks.some(function(k){ return !!c[k]; }); };
  return [
    { k: "bank", on: !!(u.banks || []).length, ic: "i-pay", t: L("Connect your bank", "เชื่อมต่อบัญชีธนาคาร"), m: L("So I can see money in and out", "ธุระเกิร์ลจะได้เห็นเงินเข้าและออก"), b: L("Connect", "เชื่อมต่อ"), fn: function(){ openUpload(); } },
    setupRow(u),
    booksRow(u, has(BOOKS_K)),
    migStep(u),
    { k: "sales", on: has(SALES_K), ic: "i-receipt", t: L("Add your sales apps", "เพิ่มแอปขาย"), m: L("Optional. POS and delivery apps", "ไม่บังคับ แอป POS และเดลิเวอรี"), b: L("Add", "เพิ่ม"), fn: function(){ openApps("sales"); } }
  ].filter(Boolean);
}
function syncDone(u){ return syncSteps(u).every(function(x){ return x.on || x.k === "sales"; }); }
function syncHead(u, nx){
  if (!nx || nx.k === "mig") return migHead(u);
  return nx.k === "bank" ? L("Connect your bank to get started", "เชื่อมต่อธนาคารเพื่อเริ่มต้น") : nx.k === "setup" ? L("Next: finish setting up your company", "ต่อไป: ตั้งค่าบริษัทให้เสร็จ") : nx.k === "books" ? L("Next: " + nx.t.charAt(0).toLowerCase() + nx.t.slice(1), "ต่อไป: " + nx.t) : L("Add your sales apps", "เพิ่มแอปขาย");
}
/* Finance and the Brief keep their own content on top: there the card is one line with the next step. The full card lives on Home. */
function syncMini(u){
  var S = syncSteps(u), n = S.filter(function(x){ return x.on; }).length, nx = S.filter(function(x){ return !x.on && x.k !== "sales"; })[0];
  var c = el("section", "gsB gsB-mini"), tx = el("div", "tx"); c.setAttribute("data-noi18n", "");
  tx.appendChild(el("span", "gsB-k", L("Get started · " + n + " of " + S.length, "เริ่มต้นใช้งาน · " + n + " จาก " + S.length)));
  tx.appendChild(el("b", "", syncHead(u, nx)));
  c.appendChild(tx); if (nx) c.appendChild(btn("pill acc act", nx.b, nx.fn));
  return c;
}
function syncCard(u){
  var S = syncSteps(u), n = S.filter(function(x){ return x.on; }).length, c = el("section", "gsB"); c.setAttribute("data-noi18n", "");
  var old = Date.now() - coBorn(u) > 864e5;
  var h = el("div", "gsB-h"), tx = el("div", "tx");
  tx.appendChild(el("span", "gsB-k", (old ? L("Reminder", "เตือนความจำ") + " · " : "") + L("Get started · " + n + " of " + S.length, "เริ่มต้นใช้งาน · " + n + " จาก " + S.length)));
  var nx = S.filter(function(x){ return !x.on && x.k !== "sales"; })[0];
  tx.appendChild(el("b", "", syncHead(u, nx)));
  tx.appendChild(el("span", "gsB-m", nx && nx.k === "mig" ? migSub(u) : L("This fills your dashboard, morning brief and taxes.", "ข้อมูลนี้ทำให้แดชบอร์ด สรุปเช้า และภาษีของคุณมีตัวเลข")));
  h.appendChild(tx); c.appendChild(h);
  var bar = el("div", "gsB-bar"), fill = el("i"); fill.style.width = Math.round(n / S.length * 100) + "%"; bar.appendChild(fill); c.appendChild(bar);
  var ul = el("div", "gsB-l");
  S.forEach(function(x, i){
    var r = el("div", "gsB-r" + (x.on ? " on" : "")); r.setAttribute("data-k", x.k);
    r.innerHTML = '<i class="gsB-n">' + (x.on ? '<svg class="i"><use href="#i-check"/></svg>' : '<svg class="i"><use href="#' + x.ic + '"/></svg>') + "</i>";
    var t = el("div", "tx"); t.appendChild(el("b", "", x.t)); t.appendChild(el("span", "", x.on ? (x.done || L("Done", "เรียบร้อย")) : x.m)); r.appendChild(t);
    if (x.wait) r.classList.add("wait");
    if (!x.on) r.appendChild(btn("pill " + (i === S.indexOf(S.filter(function(y){ return !y.on; })[0]) ? "acc" : "soft") + " act", x.b, x.fn));
    ul.appendChild(r);
  });
  c.appendChild(ul);
  if (!u.hasData && !u.sample){ var sm = el("button", "alt gsB-try", L("Just looking? Try it with sample data", "แค่อยากลองดู? ลองใช้ข้อมูลตัวอย่าง")); sm.type = "button"; sm.addEventListener("click", function(){ var x = $("#b-home .emptyB .js-sample") || $(".js-sample"); if (x) x.click(); }); c.appendChild(sm); }
  return c;
}
function paintSync(u){
  u = u || me(); if (!u) return;
  $$(".gsB").forEach(function(n){ n.remove(); });
  if (gated(u) || syncDone(u)) return;
  var home = $("#b-home"), wel = $("#b-wel");
  if (home) home.insertBefore(syncCard(u), wel ? wel.nextSibling : home.firstChild);
  ["#b-brief", "#b-money"].forEach(function(id){
    var pg = $(id); if (!pg) return;
    var ep = $(".emptyP", pg);
    // no data yet: the card sits inside the empty state, under its line, in place of the upload button
    if (!u.hasData && ep){ var pp = $("p", ep); ep.insertBefore(syncMini(u), pp ? pp.nextSibling : ep.firstChild); $$(".js-upload, .js-sample", ep).forEach(function(x){ x.hidden = true; }); }
    else pg.insertBefore(syncMini(u), pg.firstChild);
  });
  // a gentle reminder, once a day, from the day after sign-up
  var dk = iso(new Date());
  if (!(u.banks || []).length && Date.now() - coBorn(u) > 864e5 && u.syncNag !== dk){ u.syncNag = dk; save(); setTimeout(function(){ toast(L("Reminder: connect your bank and I can get started.", "เตือนความจำ: เชื่อมต่อธนาคาร แล้วธุระเกิร์ลจะเริ่มทำบัญชีให้")); }, 1200); }
}
/* ── sales by channel: one donut on Finance, custom charts from chat ── */
var CHANNELS = [
  [/GRAB/i, "GrabFood"], [/LINE ?MAN|WONGNAI/i, "LINE MAN"], [/SHOPEE/i, "Shopee"], [/LAZADA/i, "Lazada"], [/TIKTOK/i, "TikTok Shop"],
  [/FOODPANDA/i, "foodpanda"], [/ROBINHOOD/i, "Robinhood"],
  [/POS|EDC|CARD|SETTLE|MERCHANT/i, "In-store card"], [/QR|PROMPTPAY|พร้อมเพย์/i, "In-store QR"],
  [/TRF|TRANSFER|INWARD|โอน|DEPOSIT|ฝาก/i, "Invoices and transfers"]
];
var CH_TH = { "In-store card": "บัตรที่ร้าน", "In-store QR": "QR ที่ร้าน", "Invoices and transfers": "ใบแจ้งหนี้และโอนเงิน", "Other": "อื่น ๆ" };
function chName(n){ return L(n, CH_TH[n] || n); }
function chOf(x){
  if (!(x.a > 0) || /INTEREST|ดอกเบี้ย|REFUND|คืนเงิน/i.test(x.t)) return null;
  for (var i = 0; i < CHANNELS.length; i++) if (CHANNELS[i][0].test(x.t)) return CHANNELS[i][1];
  return "Other";
}
function chSum(u, a, b){
  var o = {}, tot = 0;
  (u.tx || []).forEach(function(x){ if (x.d < a || x.d > b) return; var c = chOf(x); if (!c) return; o[c] = (o[c] || 0) + x.a; tot += x.a; });
  var rows = Object.keys(o).map(function(k){ return [k, o[k]]; }).sort(function(p, q){ return q[1] - p[1]; });
  return { rows: rows, tot: tot };
}
function asOfOf(u){ return (u.tx || []).reduce(function(m, x){ return x.d > m ? x.d : m; }, "0000"); }
// one teal, stepped down for each slice, then greys: Option B allows a single accent
var CH_COL = ["var(--m-accent)", "color-mix(in srgb,var(--m-accent) 68%,var(--m-surface))", "color-mix(in srgb,var(--m-accent) 42%,var(--m-surface))", "color-mix(in srgb,var(--m-accent) 24%,var(--m-surface))", "color-mix(in srgb,var(--m-mute) 55%,var(--m-surface))", "color-mix(in srgb,var(--m-mute) 30%,var(--m-surface))"];
function donut(rows, tot, size){
  var R = 15.9155, sv = '<svg class="dn" viewBox="0 0 42 42" width="' + size + '" height="' + size + '" aria-hidden="true"><circle cx="21" cy="21" r="' + R + '" fill="none" stroke="var(--m-soft)" stroke-width="6"/>', at = 25;
  rows.forEach(function(r, i){
    var p = tot ? r[1] / tot * 100 : 0, gap = rows.length > 1 ? .6 : 0;
    sv += '<circle cx="21" cy="21" r="' + R + '" fill="none" stroke="' + CH_COL[Math.min(i, CH_COL.length - 1)] + '" stroke-width="6" stroke-dasharray="' + Math.max(0, p - gap).toFixed(2) + " " + (100 - Math.max(0, p - gap)).toFixed(2) + '" stroke-dashoffset="' + at.toFixed(2) + '"/>';
    at -= p;
  });
  return sv + "</svg>";
}
function topRows(rows, n){
  if (rows.length <= n) return rows;
  var keep = rows.slice(0, n - 1), rest = rows.slice(n - 1).reduce(function(s, r){ return s + r[1]; }, 0);
  return keep.concat([["Other", rest]]);
}
var chPer = "m";
function chCard(u){
  var old = $("#m-chan"); if (old) old.remove();
  if (!u.tx || !u.tx.length) return;
  var A = asOfOf(u), d = day(A), mS = iso(new Date(d.getFullYear(), d.getMonth(), 1)), yS = iso(new Date(d.getFullYear(), 0, 1));
  var S = chSum(u, chPer === "m" ? mS : yS, A), rows = topRows(S.rows, 6);
  var c = el("section", "card chanB"); c.id = "m-chan"; c.setAttribute("aria-label", L("Sales by channel", "ยอดขายตามช่องทาง")); c.setAttribute("data-noi18n", "");
  var h = el("div", "cardh"); h.appendChild(el("h2", "", L("Sales by channel", "ยอดขายตามช่องทาง")));
  var seg = el("div", "chseg"); [["m", L("Month", "เดือน")], ["y", L("Year", "ปี")]].forEach(function(o){ var b = el("button", "", o[1]); b.type = "button"; b.setAttribute("aria-pressed", String(chPer === o[0])); b.addEventListener("click", function(){ chPer = o[0]; chCard(me()); }); seg.appendChild(b); });
  h.appendChild(seg);
  var mT = lang() === "th" ? mth(MONTH[d.getMonth()]) : MONTH[d.getMonth()], yT = lang() === "th" ? String(d.getFullYear() + 543) : String(d.getFullYear());
  h.appendChild(el("div", "sub", L("Money received, VAT included · ", "เงินที่ได้รับ รวม VAT · ") + (chPer === "m" ? mT + " " + yT : yT) + L(" so far", " ถึงตอนนี้")));
  c.appendChild(h);
  if (!S.tot){ c.appendChild(el("p", "st-p", L("No sales in this period yet.", "ยังไม่มียอดขายในช่วงนี้"))); }
  else {
    var body = el("div", "chbody"), ring = el("div", "chring"); ring.innerHTML = donut(rows, S.tot, 168);
    var mid = el("div", "chmid"); mid.appendChild(el("b", "num", "฿" + (S.tot >= 1e6 ? (S.tot / 1e6).toFixed(2) + L("M", " ล้าน") : money(Math.round(S.tot))))); mid.appendChild(el("small", "", L("received", "ได้รับ"))); ring.appendChild(mid);
    body.appendChild(ring);
    var lg = el("div", "chleg");
    rows.forEach(function(r, i){
      var row = el("div", "chrow"), sw = el("i", "chsw"); sw.style.background = CH_COL[Math.min(i, CH_COL.length - 1)];
      row.appendChild(sw); row.appendChild(el("span", "chn", chName(r[0]))); var v = el("span", "chv"); v.appendChild(el("b", "num", baht(Math.round(r[1])))); v.appendChild(el("small", "", Math.round(r[1] / S.tot * 100) + "%")); row.appendChild(v);
      lg.appendChild(row);
    });
    body.appendChild(lg); c.appendChild(body);
    var top = rows[0]; c.appendChild(el("p", "chnote", L(chName(top[0]) + " brings in the most, " + Math.round(top[1] / S.tot * 100) + "% of money received. Revenue in the profit and loss counts sales when made, before VAT.", chName(top[0]) + " ทำยอดได้มากที่สุด " + Math.round(top[1] / S.tot * 100) + "% ของเงินที่ได้รับ รายได้ในงบกำไรขาดทุนนับเมื่อขาย ก่อน VAT")));
  }
  c.appendChild(btn("alt chask", L("Ask for a custom chart, like \"Compare GrabFood vs LINE MAN for 3 months\"", "ขอกราฟแบบอื่นได้ เช่น \"เทียบ GrabFood กับ LINE MAN 3 เดือน\""), function(){ fillAsk(L("Compare GrabFood vs LINE MAN for 3 months", "เทียบ GrabFood กับ LINE MAN 3 เดือน")); }));
  var flow = $("#b-money .flowB"); if (flow && flow.parentNode) flow.parentNode.insertBefore(c, flow.nextSibling);
  pinCards(u);
}

/* chat: "compare Shopee vs LINE MAN last 3 months", "sales by channel", "breakdown of grab" */
function chQuery(q){
  var t = q.toLowerCase();
  if (!/channel|compare|\bvs\.?\b|versus|breakdown|break down|split|ช่องทาง|เทียบ|แยก/.test(t)) return null;
  var u = me(); if (!u || !u.tx || !u.tx.length) return null;
  var names = [];
  CHANNELS.forEach(function(c){ var n = c[1]; if ((n === "GrabFood" && /grab|แกร็บ/.test(t)) || (n === "LINE MAN" && /line ?man|wongnai|ไลน์แมน/.test(t)) || (n === "Shopee" && /shopee|ช้อปปี้/.test(t)) || (n === "Lazada" && /lazada|ลาซาด้า/.test(t)) || (n === "TikTok Shop" && /tiktok/.test(t)) || (n === "foodpanda" && /panda/.test(t)) || (n === "Robinhood" && /robinhood/.test(t)) || (n === "In-store card" && /card|pos|บัตร/.test(t)) || (n === "In-store QR" && /\bqr\b|promptpay|พร้อมเพย์/.test(t)) || (n === "Invoices and transfers" && /invoice|transfer|catering|ใบแจ้งหนี้|โอน/.test(t))) names.push(n); });
  var m = t.match(/(\d+)\s*(month|mo|เดือน)/), n = m ? Math.min(12, Math.max(1, +m[1])) : /year|ปี/.test(t) ? 12 : 3;
  return { chs: names, n: n };
}
function chSeries(u, spec){
  var A = day(asOfOf(u)), out = [];
  for (var i = spec.n - 1; i >= 0; i--){
    var s = new Date(A.getFullYear(), A.getMonth() - i, 1), e = new Date(A.getFullYear(), A.getMonth() - i + 1, 0);
    var S = chSum(u, iso(s), iso(e) < iso(A) ? iso(e) : iso(A)), o = {}; S.rows.forEach(function(r){ o[r[0]] = r[1]; });
    out.push({ m: s.getMonth(), y: s.getFullYear(), v: o, tot: S.tot });
  }
  var chs = spec.chs.length ? spec.chs : (function(){ var all = {}; out.forEach(function(p){ Object.keys(p.v).forEach(function(k){ all[k] = (all[k] || 0) + p.v[k]; }); }); return Object.keys(all).sort(function(a, b){ return all[b] - all[a]; }).slice(0, 4); })();
  return { months: out, chs: chs };
}
function chChart(u, spec){
  var D = chSeries(u, spec), w = el("div", "chq"); w.setAttribute("data-noi18n", "");
  var max = 1; D.months.forEach(function(p){ D.chs.forEach(function(c){ max = Math.max(max, p.v[c] || 0); }); });
  var plot = el("div", "chq-plot");
  D.months.forEach(function(p){
    var g = el("div", "chq-g"), bars = el("div", "chq-b");
    D.chs.forEach(function(c, i){ var b = el("i"); b.style.height = Math.max(2, (p.v[c] || 0) / max * 100) + "%"; b.style.background = CH_COL[Math.min(i * (D.chs.length > 2 ? 1 : 2), CH_COL.length - 1)]; b.title = chName(c) + " " + baht(Math.round(p.v[c] || 0)); bars.appendChild(b); });
    g.appendChild(bars); g.appendChild(el("span", "", lang() === "th" ? ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."][p.m] : MONTH[p.m].slice(0, 3))); plot.appendChild(g);
  });
  w.appendChild(plot);
  var lg = el("div", "chq-l");
  D.chs.forEach(function(c, i){ var tot = D.months.reduce(function(s, p){ return s + (p.v[c] || 0); }, 0), r = el("span"); var sw = el("i", "chsw"); sw.style.background = CH_COL[Math.min(i * (D.chs.length > 2 ? 1 : 2), CH_COL.length - 1)]; r.appendChild(sw); r.appendChild(document.createTextNode(chName(c) + " ")); r.appendChild(el("b", "num", baht(Math.round(tot)))); lg.appendChild(r); });
  w.appendChild(lg);
  var sums = D.chs.map(function(c){ return [c, D.months.reduce(function(s, p){ return s + (p.v[c] || 0); }, 0)]; }).sort(function(a, b){ return b[1] - a[1]; });
  var txt;
  if (!sums.length || !sums[0][1]) txt = L("I don't see sales from " + (spec.chs.map(chName).join(" or ") || "those channels") + " in the last " + spec.n + " months.", "ไม่พบยอดขายจาก " + (spec.chs.map(chName).join(" หรือ ") || "ช่องทางนั้น") + " ใน " + spec.n + " เดือนที่ผ่านมา");
  else if (sums.length === 1) txt = L(chName(sums[0][0]) + " brought in " + baht(Math.round(sums[0][1])) + " over the last " + spec.n + " months.", chName(sums[0][0]) + " ทำยอดได้ " + baht(Math.round(sums[0][1])) + " ใน " + spec.n + " เดือนที่ผ่านมา");
  else txt = L(chName(sums[0][0]) + " leads with " + baht(Math.round(sums[0][1])) + " over the last " + spec.n + " months" + (sums[1][1] ? ", against " + baht(Math.round(sums[1][1])) + " from " + chName(sums[1][0]) : "") + ". Money received, VAT included.", chName(sums[0][0]) + " นำด้วย " + baht(Math.round(sums[0][1])) + " ใน " + spec.n + " เดือนที่ผ่านมา" + (sums[1][1] ? " เทียบกับ " + baht(Math.round(sums[1][1])) + " จาก " + chName(sums[1][0]) : "") + " เงินที่ได้รับ รวม VAT");
  return { el: w, txt: txt, title: (D.chs.map(chName).join(L(" vs ", " กับ "))) + L(", last " + spec.n + " months", " · " + spec.n + " เดือนล่าสุด"), chs: D.chs };
}
function chAnswer(q, spec){
  var u = me(), C = chChart(u, spec), r = $("#b-reply");
  r.textContent = C.txt; r.appendChild(C.el);
  var pinned = (u.pins || []).some(function(p){ return p.chs.join() === C.chs.join() && p.n === spec.n; });
  popOpts(pinned ? [] : [{ l: L("Pin to Finance", "ปักหมุดไว้ที่การเงิน"), acc: 1, fn: function(){
    u.pins = (u.pins || []).concat([{ chs: C.chs, n: spec.n, at: Date.now() }]).slice(-4); save(); popOpts([]); toast(L("Pinned. You'll find it on Finance.", "ปักหมุดแล้ว ดูได้ที่หน้าการเงิน")); if (tab === "money") chCard(u);
  } }]);
}
function pinCards(u){
  $$(".pinB").forEach(function(n){ n.remove(); });
  var after = $("#m-chan"); if (!after) return;
  (u.pins || []).slice().reverse().forEach(function(p, ri){
    var i = u.pins.length - 1 - ri, C = chChart(u, p), c = el("section", "card pinB"); c.setAttribute("data-noi18n", "");
    var h = el("div", "cardh"); h.appendChild(el("h2", "", C.title));
    var x = el("button", "cb-btn"); x.type = "button"; x.setAttribute("aria-label", L("Unpin", "เลิกปักหมุด")); x.innerHTML = '<svg class="i"><use href="#i-x"/></svg>';
    x.addEventListener("click", function(){ u.pins.splice(i, 1); save(); pinCards(u); }); h.appendChild(x);
    h.appendChild(el("div", "sub", L("Pinned from chat", "ปักหมุดจากแชท"))); c.appendChild(h);
    c.appendChild(el("p", "chnote", C.txt)); c.appendChild(C.el);
    after.parentNode.insertBefore(c, after.nextSibling);
  });
}

/* P&L drill-down: tap a line, see what is inside it */
function payee(t){
  var s = String(t).replace(/\b(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)\b/gi, "").replace(/\b\d+\s*STAFF\b/i, "").replace(/[#\d]+/g, "").replace(/\b(BATCH|PAYMENT|BILL|PAYOUT|RECEIVED|SETTLEMENT|INV)\b/gi, " $1").replace(/\s+/g, " ").trim();
  s = s.replace(/\s+(BATCH|INV)$/i, "");
  return s.toLowerCase().replace(/(^|\s)\S/g, function(m){ return m.toUpperCase(); }).replace(/\b(Ais|Mea|Mwa|Pea|Sso|Cp|Ptt|Lpg|Pos|Qr|Vat|Tisco)\b/g, function(m){ return m.toUpperCase(); });
}
function plTap(row, name, F, inc){
  row.classList.add("tap"); row.setAttribute("role", "button"); row.tabIndex = 0;
  row.appendChild(el("i", "pl-go")); row.lastChild.innerHTML = '<svg class="i"><use href="#i-chevr"/></svg>';
  var go = function(){ plDrill(name, F, inc); };
  row.addEventListener("click", go); row.addEventListener("keydown", function(e){ if (e.key === "Enter" || e.key === " "){ e.preventDefault(); go(); } });
}
function plDrill(name, F, inc){
  var u = me(), o = {}, tot = 0, n = 0;
  (u.tx || []).forEach(function(x){ if (x.d < F.from || x.d > F.to || (x.a > 0) !== inc) return; if ((x.c || cat(x.t, x.a)).toLowerCase() !== String(name).toLowerCase()) return; var p = payee(x.t) || x.t; o[p] = (o[p] || 0) + Math.abs(x.a); tot += Math.abs(x.a); n++; });
  var rows = topRows(Object.keys(o).map(function(k){ return [k, o[k]]; }).sort(function(p, q){ return q[1] - p[1]; }), 6);
  var b = openGS(inc ? L("Money in", "เงินเข้า") : L("Money out", "เงินออก"), T_(cap(name)), lang() === "th" ? day(F.from).getDate() + " " + mth(MONTH[day(F.from).getMonth()]) + " – " + day(F.to).getDate() + " " + mth(MONTH[day(F.to).getMonth()]) : nice(F.from) + " – " + nice(F.to));
  var w = el("div", "drill"); w.setAttribute("data-noi18n", "");
  var ring = el("div", "chring"); ring.innerHTML = donut(rows, tot, 150);
  var mid = el("div", "chmid"); mid.appendChild(el("b", "num", "฿" + (tot >= 1e6 ? (tot / 1e6).toFixed(2) + L("M", " ล้าน") : money(Math.round(tot))))); mid.appendChild(el("small", "", n + L(n === 1 ? " payment" : " payments", " รายการ"))); ring.appendChild(mid); w.appendChild(ring);
  var lg = el("div", "chleg");
  rows.forEach(function(r, i){ var row = el("div", "chrow"), sw = el("i", "chsw"); sw.style.background = CH_COL[Math.min(i, CH_COL.length - 1)]; row.appendChild(sw); row.appendChild(el("span", "chn", r[0] === "Other" ? L("Everything else", "อื่น ๆ") : r[0])); var v = el("span", "chv"); v.appendChild(el("b", "num", baht(Math.round(r[1])))); v.appendChild(el("small", "", (tot ? Math.round(r[1] / tot * 100) : 0) + "%")); row.appendChild(v); lg.appendChild(row); });
  w.appendChild(lg); b.appendChild(w);
  if (rows.length > 1) b.appendChild(el("p", "chnote", L(rows[0][0] + " is the biggest part, " + Math.round(rows[0][1] / tot * 100) + "% of this line.", rows[0][0] + " เป็นส่วนที่ใหญ่ที่สุด " + Math.round(rows[0][1] / tot * 100) + "% ของรายการนี้")));
  b.appendChild(foot(btn("pill soft", L("Ask about this", "ถามเรื่องนี้"), function(){ closeGS(); askAbout({ name: name, inc: inc, F: F, tot: tot, n: n, rows: rows }); }), btn("pill acc", L("Done", "เสร็จ"), closeGS)));
}
/* ── forgot password: ask for the email, send a link, set a new password ── */
function openForgot(prefill, onDone){
  var b = openGS(L("Password", "รหัสผ่าน"), L("Reset your password", "ตั้งรหัสผ่านใหม่"), L("I send a link to your email. It works for 30 minutes.", "จะส่งลิงก์ไปที่อีเมลของคุณ ใช้ได้ 30 นาที"));
  var st = { email: prefill || "" };
  var f = fld(L("Email", "อีเมล"), st.email, { type: "email", ph: "you@company.co.th", on: function(v){ st.email = v; go2.disabled = !/^\S+@\S+\.\S+$/.test(v.trim()); } });
  b.appendChild(f);
  var go2 = btn("pill acc", L("Send reset link", "ส่งลิงก์ตั้งรหัสใหม่"), function(){
    var email = st.email.trim().toLowerCase(), acc = db.users[email];
    b.textContent = "";
    var ok = el("div", "fp-ok"); ok.innerHTML = '<i class="mb-bi"><svg class="i"><use href="#i-check"/></svg></i>';
    var t = el("div"); t.appendChild(el("b", "", L("Check your email", "ตรวจสอบอีเมลของคุณ")));
    t.appendChild(el("p", "st-p", L("If " + email + " has an account, a reset link is on its way. Check spam if it isn't there in a few minutes.", "ถ้า " + email + " มีบัญชีอยู่ ลิงก์จะส่งไปเร็ว ๆ นี้ หากไม่เห็นภายในไม่กี่นาที ลองดูในโฟลเดอร์สแปม")));
    ok.appendChild(t); b.appendChild(ok);
    b.appendChild(el("p", "tnote", L("Test build: no email is sent. Open the link here instead.", "เวอร์ชันทดสอบ: ไม่มีการส่งอีเมล เปิดลิงก์ได้ที่นี่แทน")));
    b.appendChild(foot(btn("pill soft", L("Close", "ปิด"), closeGS), btn("pill acc", L("Open the reset link", "เปิดลิงก์ตั้งรหัสใหม่"), function(){
      if (!acc){ toast(L("No account with that email in this browser.", "ไม่พบบัญชีอีเมลนี้ในเบราว์เซอร์นี้")); return; }
      newPass(acc, onDone);
    })));
  });
  go2.disabled = !/^\S+@\S+\.\S+$/.test(st.email.trim());
  b.appendChild(foot(btn("pill soft", L("Cancel", "ยกเลิก"), closeGS), go2));
}
function newPass(acc, onDone){
  var b = openGS(L("Password", "รหัสผ่าน"), L("Choose a new password", "ตั้งรหัสผ่านใหม่"), acc.email);
  var v = { a: "", c: "" }, er = el("div", "ferrB");
  b.appendChild(fld(L("New password", "รหัสผ่านใหม่"), "", { type: "password", ph: L("At least 8 characters", "อย่างน้อย 8 ตัวอักษร"), on: function(x){ v.a = x; sync(); } }));
  b.appendChild(fld(L("Type it again", "พิมพ์อีกครั้ง"), "", { type: "password", on: function(x){ v.c = x; sync(); } }));
  b.appendChild(er);
  var save2 = btn("pill acc", L("Save new password", "บันทึกรหัสผ่านใหม่"), function(){
    var s = salt(); digest(s + v.a).then(function(h){
      acc.salt = s; acc.hash = h; save(); closeGS();
      toast(L("Password changed. Sign in with the new one.", "เปลี่ยนรหัสผ่านแล้ว เข้าสู่ระบบด้วยรหัสใหม่ได้เลย"));
      if (onDone) onDone(acc.email);
    });
  });
  function sync(){ er.textContent = v.c && v.a !== v.c ? L("The two passwords don't match.", "รหัสผ่านทั้งสองไม่ตรงกัน") : ""; save2.disabled = !(v.a.length >= 8 && v.a === v.c); }
  b.appendChild(foot(btn("pill soft", L("Cancel", "ยกเลิก"), closeGS), save2)); sync();
}

/* ── delete my account (PDPA right to erasure) ── */
function deleteCard(u, root){
  var c = card(L("Delete my account", "ลบบัญชีของฉัน"));
  c.appendChild(el("p", "st-p", L("This removes your sign-in, your companies' books, files and settings from ThuraGirl. Filed tax records we must keep by law are kept for 5 years, then deleted.", "ลบการเข้าสู่ระบบ บัญชี ไฟล์ และการตั้งค่าของบริษัทคุณออกจากธุระเกิร์ล เอกสารภาษีที่ยื่นแล้วซึ่งกฎหมายกำหนดให้เก็บ จะเก็บไว้ 5 ปีแล้วลบ")));
  c.appendChild(btn("pill soft danger-out", L("Delete my account", "ลบบัญชีของฉัน"), function(){ openDelete(u); }));
  root.appendChild(c);
}
function openDelete(u){
  var b = openGS(L("Account", "บัญชี"), L("Delete your account?", "ลบบัญชีของคุณ?"), L("This can't be undone.", "ย้อนกลับไม่ได้"));
  var ul = el("ul", "del-l");
  [L("Your sign-in, passkeys and two-step codes", "การเข้าสู่ระบบ พาสคีย์ และรหัสสองขั้นตอน"), L("Bank lines, invoices, bills and receipts", "รายการเดินบัญชี ใบแจ้งหนี้ บิล และใบเสร็จ"), L("Team, payroll and settings", "ทีม เงินเดือน และการตั้งค่า"), L("Any plan ends at once, with no further charge", "แพ็กเกจจะสิ้นสุดทันที ไม่มีการเรียกเก็บเงินเพิ่ม")].forEach(function(t){ ul.appendChild(el("li", "", t)); });
  b.appendChild(ul);
  b.appendChild(el("p", "st-p", L("Want a copy first? Use Download a copy in Settings, Files.", "ต้องการสำเนาก่อนไหม ใช้ปุ่มดาวน์โหลดสำเนาในการตั้งค่า หัวข้อไฟล์")));
  var typed = "", word = L("DELETE", "ลบ");
  var f = fld(L("Type " + word + " to confirm", "พิมพ์คำว่า " + word + " เพื่อยืนยัน"), "", { ph: word, on: function(v){ typed = v; del.disabled = typed.trim().toUpperCase() !== word; } });
  b.appendChild(f);
  var del = btn("pill inkb", L("Delete my account", "ลบบัญชีของฉัน"), function(){
    delete db.users[u.email]; db.session = ""; save(); closeGS();
    toast(L("Your account is deleted.", "ลบบัญชีของคุณแล้ว")); setTimeout(function(){ location.href = "../signup/"; }, 900);
  });
  del.disabled = true;
  b.appendChild(foot(btn("pill soft", L("Keep my account", "เก็บบัญชีไว้"), closeGS), del));
  b.appendChild(el("p", "tnote", L("Test build: this clears the account from this browser. The live app also deletes it from ThuraGirl's servers and emails you a confirmation.", "เวอร์ชันทดสอบ: ลบบัญชีออกจากเบราว์เซอร์นี้ ระบบจริงจะลบออกจากเซิร์ฟเวอร์ของธุระเกิร์ล และส่งอีเมลยืนยันให้")));
}

/* ── demo: /dashboard/#/demo opens a ready-made restaurant with sample books, no sign-up ── */
function startDemo(){
  var email = "demo@thuragirl.test", u = db.users[email];
  if (!u){
    u = db.users[email] = { name: "Demo Owner", nick: "Nok", email: email, salt: "", hash: "x", created: Date.now() - 3 * 864e5, onboarded: true, path: "have", demo: true,
      company: { taxid: "0105561023456", name: "Bangkok Bites Co., Ltd.", addr: "88/12 Sukhumvit Soi 31, Watthana, Bangkok 10110", type: "Restaurant" }, four: {},
      setup: { vat: "Yes", sso: "Yes", conn: { tgbooks: Date.now(), grab: Date.now(), lineman: Date.now() }, verify: null }, banks: [], hasData: false, done: {}, welcome: false, briefSeen: false, theme: db.theme || "auto", lang: db.lang, noConnAsk: true, reg: blankReg() };
    db.session = email;
    var p = readTable(splitCsv(sampleCsv())); addStatement(u, "K-Bank", "0483511234", p);
    /* a second bank, so the demo shows how several accounts look: a savings account that only earns interest */
    var sv = [], bal = 250000, end = addDays(today(), -1); for (var m = 5; m >= 0; m--){ var d = addDays(end, -30 * m - 2), i = Math.round(bal * 0.0045 / 12 * 100) / 100; bal = Math.round((bal + i) * 100) / 100; sv.push({ d: d, t: "INTEREST CREDIT SAVINGS", a: i, b: bal }); }
    addStatement(u, "SCB", "4072219908", { tx: sv });
    sampleBooks(u); u.sample = true;
  }
  if (u.company && u.company.type === "rest") u.company.type = "Restaurant";
  sampleStock(u); demoBriefs(u);
  db.session = email; u.justIn = false; save();
}
function demoBar(u){
  var bar = $("#demo-bar"); if (bar) bar.remove();
  if (!u || !u.demo){ topBan(); return; }
  bar = el("div", "demo-bar"); bar.id = "demo-bar"; bar.setAttribute("data-noi18n", "");
  bar.appendChild(el("span", "", L("Demo with a sample restaurant", "เดโมด้วยข้อมูลร้านอาหารตัวอย่าง")));
  var a = el("a", "", L("Create my account", "สร้างบัญชีของฉัน")); a.href = "../signup/"; a.addEventListener("click", function(){ db.session = ""; save(); });
  bar.appendChild(a); document.body.insertBefore(bar, document.body.firstChild);
  topBan(); if (window.ResizeObserver) new ResizeObserver(topBan).observe(bar);
}
/* a banner fixed at the top (the demo bar) pushes everything that sticks to the top down by its real height:
   section tabs, sheet cards, menus and jumps to a section all use --topban */
function topBan(){ var b = $("#demo-bar"), h = b && b.isConnected ? b.getBoundingClientRect().height : 0; document.documentElement.style.setProperty("--topban", Math.ceil(h) + "px"); }
window.addEventListener("resize", function(){ topBan(); });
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
    if (sum.total) bits.push(ph === "evening" ? (sum.done ? L(sum.done + " done today", "วันนี้เสร็จ " + sum.done + " เรื่อง") : L(sum.left + " for tomorrow", "ยกไปพรุ่งนี้ " + sum.left + " เรื่อง")) : sum.left ? L(sum.left + " still need you", "รอคุณอีก " + sum.left) : L("All done", "เรียบร้อยหมดแล้ว"));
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
  /* money in and money out lead, side by side, because that is what an owner looks for. Under them, one plain line says
     what that did to the cash. It is cash, never profit, and is worded that way */
  var io = el("div", "mw-io");
  [["in", L("Money in", "เงินเข้า"), f.inc, f.nin], ["out", L("Money out", "เงินออก"), f.out, f.nout]].forEach(function(x){
    var k = el("div", "mw-k " + x[0]); k.appendChild(el("small", "", x[1])); k.appendChild(el("b", "num", baht(x[2])));
    k.appendChild(el("span", "", L(x[3] + (x[3] === 1 ? " payment" : " payments"), x[3] + " รายการ"))); io.appendChild(k); });
  c.appendChild(io);
  var bar = el("div", "mw-bar"), bi = el("i"); bi.style.width = Math.max(4, Math.min(96, f.inc / (f.inc + f.out) * 100)).toFixed(1) + "%"; bar.appendChild(bi); bar.setAttribute("aria-hidden", "true"); c.appendChild(bar);
  var net = el("div", "mw-net " + (f.net >= 0 ? "up" : "dn")), a0 = Math.round(Math.abs(f.net));
  net.appendChild(el("span", "", !a0 ? L("Cash ended the day level", "เงินสดสิ้นวันเท่าเดิม") : f.net > 0 ? L("Cash went up on the day by", "เงินสดทั้งวันเพิ่มขึ้น") : L("Cash went down on the day by", "เงินสดทั้งวันลดลง")));
  if (a0) net.appendChild(el("b", "num", baht(a0)));
  c.appendChild(net);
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
  var f = dayFlow(u, d), a0 = Math.round(Math.abs(f.net)), when = d === t ? L("Today", "วันนี้") : d === addDays(t, -1) ? L("Yesterday", "เมื่อวาน") : L("On " + dLabel(d, false), "วันที่ " + dLabel(d, true));
  var say = !f.nin && !f.nout ? L(when === "Today" ? "No money has moved today." : when === "Yesterday" ? "No money moved yesterday." : "No money moved on " + dLabel(d, false) + ".", when + "ไม่มีเงินเข้าหรือออก")
    : !a0 ? L(when + ", cash ended the day level.", when + "เงินสดสิ้นวันเท่าเดิม")
    : f.net > 0 ? L(when + ", cash went up " + baht(a0) + ".", when + "เงินสดเพิ่มขึ้น " + baht(a0))
    : L(when + ", cash went down " + baht(a0) + ".", when + "เงินสดลดลง " + baht(a0));
  s.classList.add("lv-money");
  s.appendChild(secHead(say, d === t ? L("From your bank, as of this evening", "จากบัญชีธนาคาร ณ เย็นนี้") : L(dLabel(d, false, true) + ", the latest day in your bank statement", dLabel(d, true, true) + " วันล่าสุดในรายการเดินบัญชี")));
  var c = el("div", "mw-card"); c.appendChild(flowCard(u, B, d, { usual: true })); s.appendChild(c); wrap.appendChild(s);
}
/* the look ahead: the money that moves over the next seven days. In the evening it opens with what tomorrow starts with */
function wrapTomorrow(u, B, wrap, acts, top, eve){
  var th = lang() === "th", t0 = today(), t = eve ? t0 : addDays(t0, -1), end = addDays(t0, 7), ev = [], n = top.length, s = el("section", "mb-sec mw");
  function inTop(k){ return top.some(function(x){ return x.k === k; }); }
  (u.bills || []).forEach(function(v){ if (!v.paid && v.due > t && v.due <= end && !inTop("bill:" + v.id)) ev.push({ d: v.due, t: L("Pay " + v.to, "จ่าย " + T_(v.to)), a: v.amount, dir: "out", fn: function(){ openBill(v); } }); });
  (u.invoices || []).forEach(function(v){ if (!v.paid && v.due > t && v.due <= end) ev.push({ d: v.due, t: L(v.to + " is due to pay you", "ครบกำหนดที่ " + v.to + " ต้องจ่าย"), a: invTotal(v), dir: "in", fn: function(){ openInvoice(v); } }); });
  if ((u.team || []).length && hrPayConfirmed(u) && !u.done["pay:" + payKey()]){ var pd = payDay(), nP = u.team.length; if (pd > t && pd <= end) ev.push({ d: pd, t: L("Payroll for " + nP + (nP === 1 ? " person" : " people"), "จ่ายเงินเดือน " + nP + " คน"), a: payRun(u).net, dir: "out", fn: function(){ goSpot("team", ".hrpay"); } }); }
  var T = taxPack(u, B); if (T) T.forms.forEach(function(f){ if (f[3] > t && f[3] <= end && f[2] > 0) ev.push({ d: f[3], t: L(f[0] + " to the Revenue Department", "นำส่ง" + T_(f[0])), a: f[2], dir: "out", fn: openTax }); });
  ev.sort(function(a, z){ return a.d < z.d ? -1 : a.d > z.d ? 1 : z.a - a.a; });
  if (!eve && !ev.length) return;
  var inn = ev.reduce(function(m, x){ return m + (x.dir === "in" ? x.a : 0); }, 0);
  s.appendChild(eve ? secHead(n ? L(n === 1 ? "Tomorrow starts with this one." : "Tomorrow starts with these " + n + ".", "พรุ่งนี้เริ่มจาก " + n + " เรื่องนี้ก่อน") : L("Nothing is waiting for tomorrow.", "พรุ่งนี้ไม่มีอะไรรออยู่"), n ? L(n === 1 ? "One tap and it is done" : "One tap each", n === 1 ? "แตะครั้งเดียวจบ" : "เรื่องละแตะเดียว") : L("Enjoy the evening", "พักผ่อนให้สบายนะคะ"))
    : secHead((function(){ var o = ev.reduce(function(m, x){ return m + (x.dir === "out" ? x.a : 0); }, 0);
        return o && inn ? L(baht(o) + " goes out and " + baht(inn) + " comes in this week.", "สัปดาห์นี้มีเงินออก " + baht(o) + " และเงินเข้า " + baht(inn))
          : o ? L(baht(o) + " goes out this week.", "สัปดาห์นี้มีเงินออก " + baht(o)) : L(baht(inn) + " comes in this week.", "สัปดาห์นี้มีเงินเข้า " + baht(inn)); })(),
      L("What is due over the next 7 days", "รายการที่ครบกำหนดใน 7 วันข้างหน้า")));
  s.classList.add("lv-week"); if (!eve) s.classList.add("lv-said");
  if (acts) s.appendChild(acts);
  if (ev.length){
    var c = el("div", "mw-card"), h = el("div", "mw-ch"), out = ev.reduce(function(m, x){ return m + (x.dir === "out" ? x.a : 0); }, 0); h.setAttribute("data-noi18n", "");
    if (eve){ h.appendChild(el("b", "", L("Coming up in the next 7 days", "อีก 7 วันข้างหน้า"))); if (out) h.appendChild(el("small", "num", L(baht(out) + " going out", "เงินออกรวม " + baht(out)))); }
    else { h.appendChild(el("b", "num", out ? L(baht(out) + " going out", "เงินออกรวม " + baht(out)) : L(baht(inn) + " coming in", "เงินเข้ารวม " + baht(inn)))); if (out && inn) h.appendChild(el("small", "num", L(baht(inn) + " coming in", "เงินเข้ารวม " + baht(inn)))); }
    c.appendChild(h);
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
  sec.appendChild(secHead(L("Past briefs", "สรุปย้อนหลัง"), L("The last 7 days. Tap a day to open it", "7 วันที่ผ่านมา แตะวันที่เพื่อเปิดดู")));
  var dates = el("div", "mb-pdates"), panel = el("div", "mb-pday"); dates.setAttribute("role", "group"); dates.setAttribute("aria-label", L("Past briefs", "สรุปย้อนหลัง")); dates.style.setProperty("--n", days.length);
  /* nothing is open to begin with: the row itself is the summary. Tapping a day opens it, tapping it again closes it */
  var open = -1; panel.hidden = true;
  function show(ix){
    if (ix === open) ix = -1; open = ix;
    $$("button", dates).forEach(function(x, j){ x.setAttribute("aria-pressed", String(j === ix)); x.setAttribute("aria-expanded", String(j === ix)); });
    panel.hidden = ix < 0; if (ix < 0) return;
    var d = days[ix], b = saved[d], sm = b && b.sum; panel.textContent = "";
    var top = el("div", "mb-pdh"); top.appendChild(el("b", "", dLabel(d, th, true)));
    if (sm) top.appendChild(el("span", "mb-pst" + (sm && sm.total && sm.done === sm.total ? " ok" : ""), sm.total ? L(sm.done + " of " + sm.total + " done", "ทำแล้ว " + sm.done + " จาก " + sm.total) : L("Nothing needed you", "ไม่มีอะไรต้องทำ"))); panel.appendChild(top);
    panel.appendChild(flowCard(u, B, d, { close: true }));
    if (sm && (sm.items || []).length){
      var lst = el("div", "mb-pl"); lst.appendChild(el("small", "mb-plh", L("That morning's list", "รายการของเช้าวันนั้น")));
      sm.items.forEach(function(it){ var r = el("div", "mb-pit" + (it.d ? " d" : "")); r.innerHTML = '<svg class="i"><use href="#' + (it.d ? "i-check" : "i-clock") + '"/></svg>'; r.appendChild(el("span", "", T_(it.h))); r.appendChild(el("small", "", it.d ? L("Done", "เสร็จแล้ว") : L("Moved to the next day", "ยกไปวันถัดไป"))); lst.appendChild(r); });
      panel.appendChild(lst);
    }
  }
  days.forEach(function(d0, ix){
    /* the archive is a plain row of days: weekday and date, nothing to decode. The day's money is inside, one tap away */
    var d = day(d0), bt = el("button", "mb-pd"); bt.type = "button";
    bt.appendChild(el("small", "", th ? wdName(d, true) : wdName(d, false).toUpperCase()));
    bt.appendChild(el("b", "num", String(d.getDate())));
    bt.setAttribute("aria-label", dLabel(d0, th, true)); bt.addEventListener("click", function(){ show(ix); if (!calm){ panel.classList.remove("sw"); void panel.offsetWidth; panel.classList.add("sw"); } }); dates.appendChild(bt);
  });
  sec.appendChild(dates); sec.appendChild(panel);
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
/* ── Finance after the finance review: profit (accrual) and cash shown apart, a balance sheet,
   taxes with their status, paying known bills, what each bill is, the auditor, and chat history ── */
function NIx(e){ e.setAttribute("data-noi18n", ""); return e; }
function shortBaht(v){ var a = Math.abs(v), s = a >= 1e6 ? (a / 1e6).toFixed(2).replace(/\.?0+$/, "") + L("M", " ล้าน") : a >= 1e4 ? Math.round(a / 1e3) + L("K", " พัน") : money(a); return (v < 0 ? "−" : "") + "฿" + s; }
function dmy(s){ var d = day(s); return lang() === "th" ? d.getDate() + " " + mth(MONTH[d.getMonth()]) : d.getDate() + " " + MONTH[d.getMonth()].slice(0, 3); }
function monTx(m){ return lang() === "th" ? mth(m) : m; }

/* the profit comparison shows both numbers, never a bare multiple */
function cmpLine(F){
  if (F.prevKept == null) return L("From " + nice(F.from) + " to " + nice(F.to), "ตั้งแต่ " + dmy(F.from) + " ถึง " + dmy(F.to));
  var k = F.rev - F.exp, w = { mtd: L("the same days last month", "ช่วงเดียวกันของเดือนก่อน"), qtd: L("the same point last quarter", "ช่วงเดียวกันของไตรมาสก่อน"), ytd: L("the same point last year", "ช่วงเดียวกันของปีก่อน") }[per] || "";
  return (k >= F.prevKept ? L("Up from ", "เพิ่มจาก ") : L("Down from ", "ลดจาก ")) + baht(F.prevKept) + L(" on ", " ใน") + w;
}

/* Finance: profit card, then cash, then statements and taxes */
var _renderMoney = renderMoney;
renderMoney = function(){
  _renderMoney();
  var u = me(), B = books(u); if (!B) return; var F = B.fin[per];
  var dt = $("#m-dtxt"); dt.textContent = cmpLine(F); NIx(dt); dt.parentNode.classList.toggle("down", F.prevKept != null && F.rev - F.exp < F.prevKept);
  var mg = $("#m-mg"); mg.textContent = F.rev ? (((F.rev - F.exp) / F.rev) * 100).toFixed(1) + L("% of revenue", "% ของรายได้") : ""; NIx(mg);
  /* cash, labelled as cash */
  var fl = $("#b-money .flowB"); if (fl){
    var h2 = $(".cardh h2", fl); h2.textContent = L("Cash in and out", "เงินสดเข้าออก"); NIx(h2);
    $("#m-in").textContent = baht(F.cin); $("#m-out").textContent = baht(F.cout);
    var cn = $(".cashnote", fl); if (!cn){ cn = NIx(el("p", "cashnote")); fl.appendChild(cn); }
    cn.textContent = L("What went through your bank. This is cash, not profit: it includes VAT, money collected on older invoices and stock not used yet.", "เงินที่ผ่านบัญชีธนาคารของคุณ นี่คือเงินสด ไม่ใช่กำไร เพราะรวม VAT เงินที่เก็บได้จากใบแจ้งหนี้เก่า และสต็อกที่ยังไม่ได้ใช้");
  }
  bsCard(u, B); taxCard(u, B); foldNotes();
};
/* Finance stays visual: the "how this is counted" small print folds behind one quiet line per card */
function foldNotes(){
  var m = $("#b-money"); if (!m) return;
  function fold(card, notes){
    notes = notes.filter(Boolean); if (!card || !notes.length) return;
    var d = $(".fnote", card);
    if (!d){ d = el("details", "fnote"); var s = el("summary", "", L("How this is counted", "ตัวเลขนี้นับอย่างไร")); NIx(s); d.appendChild(s); notes[0].parentNode.insertBefore(d, notes[0]); }
    notes.forEach(function(p){ if (p.parentNode !== d) d.appendChild(p); });
  }
  var fl = $(".flowB", m); if (fl) fold(fl, [$(".cashnote", fl)]);
  var pl = $(".plB", m); if (pl) fold(pl, $$(".tnote", pl).filter(function(p){ return !p.closest(".fnote") || true; }));
  $$(".tnote", m).forEach(function(p){ if (p.closest(".fnote") || p.closest(".plB") || p.closest(".flowB")) return; var c = p.closest(".card") || p.parentNode; if (/Equipment and loans|อุปกรณ์และเงินกู้/.test(p.textContent)) fold(c, [p]); });
}
/* profit and loss on an accrual basis */
plCard = function(F){
  var root = $("#m-plc"); if (!root) return; root.textContent = ""; NIx(root.parentNode);
  var ph = $(".plB .cardh h2"); if (ph) ph.textContent = L("Profit and loss", "กำไรขาดทุน");
  $("#m-plp").textContent = L(nice(F.from) + " to " + nice(F.to), dmy(F.from) + " ถึง " + dmy(F.to));
  function block(title, rows, total, cls){
    var h = el("div", "pl-h " + cls); h.appendChild(el("span", "", title)); h.appendChild(el("b", "num", baht(total))); root.appendChild(h);
    var list = rows.slice(0, 6), rest = rows.slice(6).reduce(function(a, r){ return a + r[1]; }, 0);
    if (rest > 0) list = list.concat([["Everything else", rest]]);
    list.forEach(function(r){
      var d = el("div", "pl-r"); d.appendChild(el("span", "", T_(cap(r[0])))); d.appendChild(el("em", "num", total ? Math.round(r[1] / total * 100) + "%" : "")); d.appendChild(el("span", "num", baht(r[1])));
      if (r[0] === "Cost of goods sold") d.addEventListener("click", function(){ cogsSheet(F); }), d.classList.add("tap");
      else if (r[0] === "Invoiced sales") d.addEventListener("click", function(){ go("money"); var l = $("#b-money .listB"); if (l) l.scrollIntoView({ behavior: "smooth", block: "start" }); }), d.classList.add("tap");
      else if (r[0] !== "Everything else") plTap(d, r[0], F, cls === "in");
      root.appendChild(d);
    });
    if (!list.length) root.appendChild(el("div", "pl-r", L("Nothing yet", "ยังไม่มี")));
  }
  block(L("Revenue, before VAT", "รายได้ ก่อน VAT"), F.revMix, F.rev, "in");
  block(L("Costs", "ค่าใช้จ่าย"), F.expMix, F.exp, "out");
  var k = F.rev - F.exp, t = el("div", "pl-t" + (k < 0 ? " neg" : "")); t.appendChild(el("span", "", k < 0 ? L("Loss", "ขาดทุน") : L("Profit before tax", "กำไรก่อนภาษี")));
  var v = el("div", "pl-tv"); v.appendChild(el("b", "num", (k < 0 ? "−" : "") + baht(Math.abs(k)))); if (F.rev) v.appendChild(el("small", "num", (k / F.rev * 100).toFixed(1) + L("% of revenue", "% ของรายได้"))); t.appendChild(v); root.appendChild(t);
  root.appendChild(el("p", "tnote", L("Sales count when invoiced, even if unpaid, and stock counts when it is used, not when bought (accrual basis). VAT and withholding tax are owed to the Revenue Department, so they are not costs.", "นับยอดขายเมื่อออกใบแจ้งหนี้ แม้ยังไม่ได้รับเงิน และนับสต็อกเมื่อใช้ ไม่ใช่เมื่อซื้อ (เกณฑ์คงค้าง) VAT และภาษีหัก ณ ที่จ่ายเป็นเงินที่ต้องนำส่งกรมสรรพากร จึงไม่ใช่ค่าใช้จ่าย")));
  plActions(root, F);
};
function cogsSheet(F){
  var u = me(), b = openGS(L("Costs", "ค่าใช้จ่าย"), L("Cost of goods sold", "ต้นทุนขาย"), L(nice(F.from) + " to " + nice(F.to), dmy(F.from) + " ถึง " + dmy(F.to)));
  var ul = NIx(el("ul", "shB-l"));
  function li(a, v){ var x = el("li"); x.appendChild(el("span", "", a)); x.appendChild(el("b", "num", v)); ul.appendChild(x); }
  li(L("Stock bought, before VAT", "ซื้อสต็อก ก่อน VAT"), baht(F.buys));
  li(F.dStock >= 0 ? L("Less: more stock on hand than before", "หัก: สต็อกคงเหลือเพิ่มขึ้น") : L("Add: stock used from what you had", "บวก: ใช้สต็อกที่มีอยู่"), (F.dStock >= 0 ? "−" : "+") + baht(Math.abs(F.dStock || 0)));
  li(L("Cost of goods sold", "ต้นทุนขาย"), baht(F.cogs));
  b.appendChild(ul);
  var st = stockAt(u, F.to);
  b.appendChild(NIx(el("p", "tnote", st ? L("Stock on hand " + baht(st.v) + ", counted " + niceY(st.d) + ". Count it at each month end and I keep cost of sales exact.", "สต็อกคงเหลือ " + baht(st.v) + " นับเมื่อ " + dmy(st.d) + " นับทุกสิ้นเดือน ต้นทุนขายจะได้แม่นยำค่ะ")
    : L("No stock count yet, so all stock bought counts as used. Add a count at month end for an exact figure.", "ยังไม่มีการนับสต็อก จึงนับสต็อกที่ซื้อทั้งหมดเป็นของที่ใช้ไป นับสต็อกสิ้นเดือนเพื่อให้ได้ตัวเลขที่แม่นยำ"))));
  b.appendChild(btn("pill soft wide", L("Count stock now", "นับสต็อกตอนนี้"), function(){ closeGS(); stockSheet({ end: today(), month: MONTH[day(today()).getMonth()] }); }));
  var d = { v: "" };
  if (0) b.appendChild(fld(L("Stock on hand today (฿)", "สต็อกคงเหลือวันนี้ (บาท)"), "", { mode: "decimal", ph: st ? money(st.v) : "0", on: function(x, inp){ inp.value = x.replace(/[^\d.]/g, ""); d.v = inp.value; } }));
  b.appendChild(foot(btn("pill soft", L("Close", "ปิด"), closeGS))); if (0) b.appendChild(foot(btn("pill soft", L("Close", "ปิด"), closeGS), btn("pill acc", L("Save the count", "บันทึกการนับ"), function(){ if (!(num(d.v) >= 0) || d.v === "") return; u.stock = (u.stock || []).filter(function(s){ return s.d !== today(); }).concat([{ d: today(), v: num(d.v) }]); save(); refresh(); closeGS(); toast(L("Stock count saved", "บันทึกการนับสต็อกแล้ว")); })));
}

/* balance sheet: what the company has, what it owes */
function bsCard(u, B){
  var old = $("#m-bs"); if (old) old.remove();
  var S = bsheet(u, B), c = NIx(el("section", "card bsB")); c.id = "m-bs";
  /* folded to one line until asked for: most owners want it a few times a year, and the page stays short */
  var open = !!u.bsOpen, pl0 = $("#b-money .plB");
  var hb = el("button", "ct-head"); hb.type = "button"; hb.setAttribute("aria-expanded", String(open));
  var ht = el("div", "ct-ht"); ht.appendChild(el("h2", "", L("Balance sheet", "งบแสดงฐานะการเงิน")));
  ht.appendChild(el("div", "sub", open ? L("As of " + niceY(S.asOf), "ณ วันที่ " + dmy(S.asOf)) : L("The company has " + baht(S.tA) + " and owes " + baht(S.tL), "บริษัทมี " + baht(S.tA) + " และมีหนี้ " + baht(S.tL))));
  hb.appendChild(ht); hb.insertAdjacentHTML("beforeend", '<svg class="i ct-chev"><use href="#i-chev"/></svg>');
  hb.addEventListener("click", function(){ u.bsOpen = !open; save(); bsCard(u, B); });
  c.appendChild(hb); c.classList.toggle("open", open);
  if (!open){ if (pl0 && pl0.parentNode) pl0.parentNode.insertBefore(c, pl0.nextSibling); return; }
  /* one bar: what you own, split into what you owe and what is yours */
  var bar = el("div", "bs-bar"), tot = Math.max(1, S.tA), a = el("i", "owe"), e = el("i", "eq");
  a.style.width = Math.min(100, S.tL / tot * 100) + "%"; e.style.width = Math.max(0, 100 - S.tL / tot * 100) + "%"; bar.appendChild(a); bar.appendChild(e); c.appendChild(bar);
  var lg = el("div", "bs-lg"); lg.innerHTML = '<span><i class="owe"></i>' + esc(L("Owed to others", "หนี้สิน")) + '</span><span><i class="eq"></i>' + esc(L("Yours (equity)", "ส่วนของเจ้าของ")) + "</span>"; c.appendChild(lg);
  function grp(title, rows, total){
    var g = el("div", "bs-g"), gh = el("div", "pl-h"); gh.appendChild(el("span", "", title)); gh.appendChild(el("b", "num", baht(total))); g.appendChild(gh);
    rows.forEach(function(r){ var d = el("div", "pl-r"); d.appendChild(el("span", "", L(r[0], BS_TH[r[0]] || r[0]))); d.appendChild(el("span", "num", baht(r[1]))); g.appendChild(d); });
    c.appendChild(g);
  }
  grp(L("What the company has", "สินทรัพย์"), S.assets, S.tA);
  grp(L("What it owes", "หนี้สิน"), S.liabs, S.tL);
  var t = el("div", "pl-t" + (S.eq < 0 ? " neg" : "")); t.appendChild(el("span", "", L("Owner's equity", "ส่วนของเจ้าของ"))); var tv = el("div", "pl-tv"); tv.appendChild(el("b", "num", (S.eq < 0 ? "−" : "") + baht(Math.abs(S.eq)))); tv.appendChild(el("small", "", L("Share capital plus profits kept", "ทุนจดทะเบียนรวมกำไรสะสม"))); t.appendChild(tv); c.appendChild(t);
  c.appendChild(el("p", "tnote", L("Equipment and loans appear once you add them. Your auditor confirms the year-end balance sheet.", "อุปกรณ์และเงินกู้จะแสดงเมื่อคุณเพิ่มเข้ามา ผู้สอบบัญชีจะยืนยันงบแสดงฐานะการเงินสิ้นปี")));
  var acts = el("div", "pl-acts"); acts.appendChild(btn("pill soft", L("Print or PDF", "พิมพ์หรือ PDF"), function(){ bsPrint(S); }, "i-receipt")); c.appendChild(acts);
  var pl = $("#b-money .plB"); if (pl && pl.parentNode) pl.parentNode.insertBefore(c, pl.nextSibling);
}
var BS_TH = { "Cash at bank": "เงินฝากธนาคาร", "Owed to you (receivables)": "ลูกหนี้การค้า", "Stock on hand": "สินค้าคงเหลือ", "Equipment": "อุปกรณ์", "You owe suppliers (payables)": "เจ้าหนี้การค้า", "VAT to pay": "ภาษีมูลค่าเพิ่มค้างจ่าย", "Withholding tax and social security to pay": "ภาษีหัก ณ ที่จ่ายและประกันสังคมค้างจ่าย", "Company income tax so far (estimate)": "ภาษีเงินได้นิติบุคคลสะสมถึงวันนี้ (ประมาณการ)" };
function bsPrint(S){
  var u = me(), th = lang() === "th", rows = [];
  function r(k, en, tl, a, i){ rows.push({ k: k, t: th ? tl : en, a: a, i: i || 0 }); }
  r("h", "Assets", "สินทรัพย์"); S.assets.forEach(function(x){ r("r", x[0], BS_TH[x[0]] || x[0], x[1], 2); }); r("s", "Total assets", "รวมสินทรัพย์", S.tA);
  r("h", "Liabilities", "หนี้สิน"); S.liabs.forEach(function(x){ r("r", x[0], BS_TH[x[0]] || x[0], x[1], 2); }); r("s", "Total liabilities", "รวมหนี้สิน", S.tL);
  r("g", "Owner's equity", "ส่วนของผู้ถือหุ้น", S.eq);
  var M = { isModel: 1, th: th, rows: rows, co: coName(u), taxid: (u.company || {}).taxid || "", title: th ? "งบแสดงฐานะการเงิน" : "Statement of financial position", period: (th ? "ณ วันที่ " : "As of ") + niceY(S.asOf), unit: th ? "หน่วย: บาท" : "Amounts in Thai Baht",
    note: th ? "จัดทำโดยธุระเกิร์ล เป็นงบภายในที่ยังไม่ผ่านการตรวจสอบ ส่วนของผู้ถือหุ้นคำนวณจากสินทรัพย์หักหนี้สิน" : "Prepared by ThuraGirl. Unaudited management accounts; owner's equity is assets less liabilities.", made: (th ? "จัดทำวันที่ " : "Prepared ") + niceY(today()), file: "BS-" + S.asOf };
  plPrint(M);
}

/* taxes: every filing, its status and what is paid */
var FORM_TH = { "PP.30": "ภ.พ.30", "PND.3 / PND.53": "ภ.ง.ด.3 / ภ.ง.ด.53", "PND.1": "ภ.ง.ด.1", "SPS 1-10": "สปส.1-10", "PND.50": "ภ.ง.ด.50", "PND.51": "ภ.ง.ด.51" };
function formTx(f){ return L(f.form, FORM_TH[f.form] || f.form); }
function perTx(f){ return f.k === "pnd50" ? L(f.month, String(+f.month + 543)) : monTx(f.month); }
var TAX_TH = { "VAT": "ภาษีมูลค่าเพิ่ม", "Withholding tax on rent and services": "ภาษีหัก ณ ที่จ่าย ค่าเช่าและค่าบริการ", "Salary tax": "ภาษีเงินเดือน", "Social security": "ประกันสังคม", "Company income tax": "ภาษีเงินได้นิติบุคคล" };
var ST_L = { estimated: ["Estimated", "ประมาณการ"], confirmed: ["Confirmed", "ยืนยันแล้ว"], filed: ["Filed", "ยื่นแล้ว"], paid: ["Paid", "จ่ายแล้ว"] };
function stChip(st){ return el("span", "txs " + st, L(ST_L[st][0], ST_L[st][1])); }
/* a due date in another year says the year */
function dueTx(d){ var y = day(d).getFullYear(), other = y !== day(today()).getFullYear(); return lang() === "th" ? dmy(d) + (other ? " " + (y + 543) : "") : other ? niceY(d) : nice(d); }
function taxCard(u, B){
  var c = $("#b-money .taxB"); if (!c) return; NIx(c); c.textContent = "";
  var T = taxFilings(u, B), open = T.list.filter(function(f){ return f.st !== "paid" && f.liab; }), due = open.reduce(function(s, f){ return s + f.amt; }, 0);
  var h = el("div", "cardh"); h.appendChild(el("h2", "", L("Taxes", "ภาษี"))); var tt = el("span", "tot num", baht(due)); h.appendChild(tt);
  var later = T.list.some(function(f){ return f.st !== "paid" && !f.liab; });
  h.appendChild(el("div", "sub", later ? L("Still to pay in the coming weeks. Company income tax is a full-year estimate and is due later, so it is not in this total.", "ยอดที่ต้องจ่ายในช่วงนี้ ภาษีเงินได้นิติบุคคลเป็นประมาณการทั้งปีและครบกำหนดภายหลัง จึงยังไม่รวมในยอดนี้") : L("Still to pay, each tax below", "ยอดที่ยังต้องจ่าย แยกตามภาษีด้านล่าง"))); c.appendChild(h);
  var steps = el("div", "tx-steps"); ["estimated", "confirmed", "filed", "paid"].forEach(function(s, i){ steps.appendChild(stChip(s)); if (i < 3) steps.appendChild(el("i", "tx-ar")); }); c.appendChild(steps);
  var ul = el("ul", "txl"), _r = ul.setAttribute("role", "group"), paid = T.list.filter(function(f){ return f.st === "paid"; });
  function row(f){
    var li = el("li", "tap"); li.tabIndex = 0; li.setAttribute("role", "button");
    var tx = el("div"), nb = el("b", "", L(f.name, TAX_TH[f.name] || f.name)); nb.appendChild(el("span", "tech", " (" + formTx(f) + ")")); tx.appendChild(nb);
    tx.appendChild(el("small", "", perTx(f) + " · " + (f.st === "paid" ? L("paid " + nice(f.paidOn), "จ่ายแล้ว " + dmy(f.paidOn)) : L("due " + dueTx(f.due), "ครบกำหนด " + dueTx(f.due)))));
    li.appendChild(tx); var r = el("div", "txr"); r.appendChild(el("span", "num", baht(f.amt))); r.appendChild(stChip(f.st)); li.appendChild(r);
    var openIt = function(){ taxSheet(u, f); };
    li.addEventListener("click", openIt); li.addEventListener("keydown", function(e){ if (e.key === "Enter" || e.key === " "){ e.preventDefault(); openIt(); } });
    return li;
  }
  T.list.filter(function(f){ return f.st !== "paid"; }).forEach(function(f){ ul.appendChild(row(f)); });
  c.appendChild(ul);
  /* what is already paid folds away, one tap to see it */
  if (paid.length){
    var dl = el("details", "txpaid"), sm = el("summary"), pt = paid.reduce(function(s, f){ return s + f.amt; }, 0);
    sm.appendChild(el("span", "", L("Paid", "จ่ายแล้ว") + " · " + paid.length + L(paid.length === 1 ? " filing" : " filings", " แบบ"))); sm.appendChild(el("b", "num", baht(pt))); dl.appendChild(sm);
    var pu = el("ul", "txl"); pu.setAttribute("role", "group"); paid.forEach(function(f){ pu.appendChild(row(f)); }); dl.appendChild(pu); c.appendChild(dl);
  }
}
function taxSheet(u, f){
  var b = openGS(L("Taxes", "ภาษี"), L(f.name, TAX_TH[f.name] || f.name), perTx(f) + " · " + baht(f.amt)); gsTech(formTx(f)); NIx(b);
  var tl = el("div", "tx-tl"), order = ["estimated", "confirmed", "filed", "paid"], at = order.indexOf(f.st);
  var DESC = { estimated: L("Worked out from the books so far. It moves until the month closes.", "คำนวณจากบัญชีถึงตอนนี้ ตัวเลขยังเปลี่ยนได้จนกว่าจะปิดเดือน"), confirmed: L("Month closed. The figure is final and ready for you to approve.", "ปิดเดือนแล้ว ตัวเลขสุดท้ายพร้อมให้คุณอนุมัติ"), filed: L("Sent to the Revenue Department.", "ยื่นต่อกรมสรรพากรแล้ว"), paid: L("The payment is in your bank statement.", "พบรายการจ่ายในรายการเดินบัญชีแล้ว") };
  order.forEach(function(s, i){ var r = el("div", "tx-st" + (i <= at ? " on" : "")); r.appendChild(el("i")); var t = el("div"); t.appendChild(el("b", "", L(ST_L[s][0], ST_L[s][1]))); t.appendChild(el("small", "", DESC[s])); r.appendChild(t); tl.appendChild(r); });
  b.appendChild(tl);
  var ul = el("ul", "shB-l");
  function li(a, v){ var x = el("li"); x.appendChild(el("span", "", a)); x.appendChild(el("b", "num", v)); ul.appendChild(x); }
  if (f.k === "vat"){ li(L("VAT on your sales (output)", "ภาษีขาย"), baht(f.out)); li(L("VAT on your purchases (input)", "ภาษีซื้อ"), "−" + baht(f.in)); }
  li(L("Amount", "ยอดเงิน"), baht(f.amt)); li(f.st === "paid" ? L("Paid on", "จ่ายเมื่อ") : L("Due", "ครบกำหนด"), L(niceY(f.st === "paid" ? f.paidOn : f.due), dates(niceY(f.st === "paid" ? f.paidOn : f.due))));
  b.appendChild(ul);
  if (f.k === "pnd50") b.appendChild(el("p", "tnote", L("An estimate from this year's profit so far, at SME rates (0% on the first ฿300,000, then 15% up to ฿3M, 20% above). Half-year PND.51 is due in August.", "ประมาณการจากกำไรปีนี้ถึงตอนนี้ ตามอัตรา SME (0% สำหรับ 300,000 บาทแรก 15% ถึง 3 ล้านบาท และ 20% ส่วนที่เกิน) แบบ ภ.ง.ด.51 ครึ่งปีครบกำหนดเดือนสิงหาคม")));
  b.appendChild(foot(btn("pill soft", L("Close", "ปิด"), closeGS)));
}

/* Home: the profit tile shows last month's figure instead of a multiple */
var _paintHomeTiles = null;
function profitTileFix(){
  var B = books(me()); if (!B) return; var F = B.fin.mtd, t = $(".mini.t3 .d"); if (!t || F.prevKept == null) return;
  /* the tile keeps a plain percentage; both numbers are in its label and on Finance */
  t.parentNode.title = L("Profit " + baht(F.rev - F.exp) + ", against " + baht(F.prevKept) + " on the same days last month", "กำไร " + baht(F.rev - F.exp) + " เทียบกับ " + baht(F.prevKept) + " ช่วงเดียวกันเดือนก่อน");
}

/* Pay: pick a bill ThuraGirl already knows, or add a new one */
function payPick(){
  var u = me(), open = (u.bills || []).filter(function(v){ return !v.paid; }).sort(function(a, b){ return a.due < b.due ? -1 : 1; });
  if (!open.length){ startPayFlow(); return; }
  var b = openGS(L("Pay", "จ่าย"), L("Which bill?", "จ่ายบิลไหน"), L("Bills I already have. Tap one to pay it, so nothing is typed twice.", "บิลที่มีอยู่แล้ว แตะเพื่อจ่าย จะได้ไม่ต้องกรอกซ้ำ")); NIx(b);
  var list = el("div", "co-list");
  open.forEach(function(v){
    var late = v.due < today(), r = el("button", "co-row"); r.type = "button";
    var tx = el("span", "co-tx"); tx.appendChild(el("strong", "", L(v.to, T_(v.to)))); var sm = el("small", "", baht(v.amount) + " · "); var lt = el("span", late ? "bad" : "", L(lateTxt(v.due), T_(lateTxt(v.due)))); sm.appendChild(lt); sm.appendChild(document.createTextNode(" · " + kindName(billKind(v)))); tx.appendChild(sm); r.appendChild(tx);
    r.insertAdjacentHTML("beforeend", '<svg class="i"><use href="#i-chevr"/></svg>');
    r.addEventListener("click", function(){ openBill(v); }); list.appendChild(r);
  });
  b.appendChild(list);
  b.appendChild(foot(btn("pill soft", L("A new bill", "บิลใหม่"), function(){ closeGS(); startPayFlow(); }, "i-plus")));
}
function kindName(k){ return k === "stock" ? L("For resale (stock)", "ซื้อมาขาย (สต็อก)") : k === "asset" ? L("Equipment", "อุปกรณ์") : L("Business expense", "ค่าใช้จ่าย"); }
function serviceCo(u){ return /service|consult|agency|บริการ/i.test((u.company && u.company.type) || ""); }

/* a bill: what it is (stock, expense or equipment), and how it links to the bank */
var _openBill = openBill;
openBill = function(v){
  _openBill(v);
  var u = me(), b = $("#gs-b"); if (!b) return;
  var box = NIx(el("div", "bk-kind"));
  if (!serviceCo(u)){
    box.appendChild(el("b", "", L("What is it?", "บิลนี้คืออะไร")));
    var keys = ["stock", "expense", "asset"], labels = keys.map(kindName);
    var sg = seg(labels, kindName(billKind(v)), function(x){ v.kind = keys[labels.indexOf(x)]; save(); BK_CACHE.key = ""; refresh(); toast(L("Saved as ", "บันทึกเป็น ") + x); });
    $$("button", sg).forEach(function(x){ x.setAttribute("data-noi18n", ""); }); box.appendChild(sg);
    box.appendChild(el("small", "", billKind(v) === "stock" ? L("Goes to stock on hand, and into cost of goods sold as it is used.", "เข้าสต็อกคงเหลือ และเป็นต้นทุนขายเมื่อใช้ไป") : billKind(v) === "asset" ? L("Equipment is an asset. Your auditor spreads its cost over its life.", "อุปกรณ์เป็นสินทรัพย์ ผู้สอบบัญชีจะทยอยตัดค่าเสื่อมตามอายุการใช้งาน") : L("Counts as a cost in the month of the bill.", "นับเป็นค่าใช้จ่ายในเดือนของบิล")));
  }
  var lk = el("p", "st-p");
  lk.textContent = v.paid ? (v.tx ? L("Linked to the bank line on " + niceY(v.tx.split("|")[1]) + ". Counted once.", "จับคู่กับรายการธนาคารวันที่ " + dmy(v.tx.split("|")[1]) + " แล้ว นับครั้งเดียว") : L("When the payment shows up in your bank statement, I link it to this bill so it is counted once.", "เมื่อรายการจ่ายเงินขึ้นในรายการเดินบัญชี จะจับคู่กับบิลนี้ให้ จึงนับครั้งเดียว"))
    : L("Mark it paid after you transfer. The bank line is matched to this bill later, not counted twice.", "กดว่าจ่ายแล้วหลังโอน ภายหลังรายการธนาคารจะถูกจับคู่กับบิลนี้ ไม่นับซ้ำ");
  box.appendChild(lk);
  b.insertBefore(box, b.firstChild);
};

/* Company settings: the auditor ThuraGirl assigned */
var DEMO_AUD = { name: "Kanya Srisuk", firm: "ThuraGirl Audit Partners", cpa: "CPA 10482", email: "audit@thuragirl.com", phone: "02 026 1188" };
function auditorCard(u, root){
  var a = u.auditor && u.auditor.name ? u.auditor : u.demo || u.sample ? DEMO_AUD : null, c = card(L("Your auditor", "ผู้สอบบัญชีของคุณ")); NIx(c);
  if (!a){ c.appendChild(el("p", "st-p", L("Being assigned. You'll see their name, licence number and contact here within two working days.", "กำลังจัดผู้สอบบัญชีให้ คุณจะเห็นชื่อ เลขใบอนุญาต และช่องทางติดต่อที่นี่ภายในสองวันทำการ"))); root.appendChild(c); return; }
  var g = el("div", "aud-id"); g.appendChild(el("b", "co-av", initials(a.name)));
  var t = el("div"); t.appendChild(el("strong", "", a.name)); t.appendChild(el("small", "", (a.firm || DEMO_AUD.firm) + " · " + L("licence ", "ใบอนุญาต ") + (a.cpa || "—"))); g.appendChild(t); c.appendChild(g);
  var ul = el("ul", "shB-l");
  [[L("Email", "อีเมล"), a.email || DEMO_AUD.email], [L("Phone", "โทรศัพท์"), a.phone || DEMO_AUD.phone]].forEach(function(x){ var li = el("li"); li.appendChild(el("span", "", x[0])); li.appendChild(el("b", "", x[1])); ul.appendChild(li); });
  c.appendChild(ul);
  c.appendChild(el("p", "tnote", L("ThuraGirl assigns a licensed auditor (CPA) to every company. They review your months and sign the year-end statements. To ask for a change, write in the chat.", "ธุระเกิร์ลจัดผู้สอบบัญชีรับอนุญาต (CPA) ให้ทุกบริษัท ผู้สอบบัญชีตรวจบัญชีรายเดือนและลงนามงบการเงินสิ้นปี หากต้องการเปลี่ยน พิมพ์บอกในแชทได้")));
  root.appendChild(c);
}
var _renderSettings = renderSettings;
renderSettings = function(){ _renderSettings(); if (setTab === "company"){ var root = $("#b-settings"), sw = $(".set-sw", root); auditorCard(me(), root); if (sw) root.appendChild(sw); } };

/* chat keeps the conversation: earlier questions and answers stay above the latest one */
var chatTurn = 0;
function chatLog(){ var u = me(); if (!u) return []; u.chatLog = u.chatLog || []; return u.chatLog; }
function chatKeep(){
  var pop = $("#b-pop"), r = $("#b-reply"), m = $("#b-me"); if (!pop || !r || pop.hidden || $(".dotsT", r)) return;
  var a = r.textContent.trim(), q = m.hidden ? "" : m.textContent.trim(); if (!a) return;
  var log = chatLog(), last = log[log.length - 1]; if (last && last.q === q && last.a === a) return;
  /* one entry per turn: a reply that is re-rendered (translated, finished typing) replaces its own entry */
  if (last && last.turn === chatTurn){ last.a = a; last.q = q; save(); return; }
  log.push({ q: q, a: a, at: Date.now(), turn: chatTurn }); if (log.length > 40) log.splice(0, log.length - 40); save();
}
function chatHist(){
  var pop = $("#b-pop"); if (!pop) return; var h = $("#b-hist");
  if (!h){ h = el("div", "hist"); h.id = "b-hist"; var me2 = $("#b-me"); pop.insertBefore(h, me2); }
  var log = chatLog(), cur = { q: $("#b-me").hidden ? "" : $("#b-me").textContent.trim(), a: $("#b-reply").textContent.trim() };
  h.textContent = "";
  log.forEach(function(x, i){ if (i < (chat.histFloor || 0)) return; if (i === log.length - 1 && x.q === cur.q && x.a === cur.a) return; if (x.q) h.appendChild(el("div", "ch-q", x.q)); h.appendChild(el("div", "ch-a", x.a)); });
  h.hidden = !h.childNodes.length;
  if (!h.hidden) requestAnimationFrame(function(){ h.scrollTop = h.scrollHeight; });
}
["ask", "tgSays", "say"].forEach(function(n){
  var f = { ask: ask, tgSays: tgSays, say: say }[n];
  var w = function(){ chatKeep(); chatTurn = Date.now() + Math.random(); var r = f.apply(this, arguments); chatHist(); return r; };
  if (n === "ask") ask = w; else if (n === "tgSays") tgSays = w; else say = w;
});
/* the answer arrives a moment later; keep it once it lands */
(function(){ var r = $("#b-reply"); if (!r || !window.MutationObserver) return; new MutationObserver(function(){ if (!$(".dotsT", r)) chatKeep(); }).observe(r, { childList: true, characterData: true, subtree: true }); })();

/* month-end stock count: companies that sell goods count what is on the shelves at each month end */
function stockDue(u){
  if (!u.hasData || serviceCo(u)) return null;
  var t = today(), d = day(t), endThis = iso(new Date(d.getFullYear(), d.getMonth() + 1, 0)), endLast = iso(new Date(d.getFullYear(), d.getMonth(), 0));
  function has(end){ return (u.stock || []).some(function(s){ return s.d >= addDays(end, -3) && s.d <= addDays(end, 7); }); }
  if (diffDays(endThis, t) <= 3 && !has(endThis)) return { end: endThis, month: MONTH[day(endThis).getMonth()] };
  if (!has(endLast) && (u.stock || []).length) return { end: endLast, month: MONTH[day(endLast).getMonth()] };
  return null;
}
function stockSheet(SC){
  var u = me(), last = stockAt(u, today()), m = monTx(SC.month);
  var b = openGS(L("Stock count", "นับสต็อก"), L("Stock on hand, end of " + SC.month, "สต็อกคงเหลือ สิ้นเดือน" + m), L("Count what is on the shelves and in the storeroom, at cost before VAT.", "นับของบนชั้นและในห้องเก็บของ ตามราคาทุนก่อน VAT")); NIx(b);
  var d = { v: "" };
  b.appendChild(fld(L("Value at cost (฿)", "มูลค่าตามราคาทุน (บาท)"), "", { mode: "decimal", ph: last ? money(last.v) : "0", on: function(x, inp){ inp.value = x.replace(/[^\d.]/g, ""); d.v = inp.value; } }));
  if (last) b.appendChild(el("p", "tnote", L("Last count " + baht(last.v) + " on " + niceY(last.d) + ".", "นับครั้งล่าสุด " + baht(last.v) + " เมื่อ " + dmy(last.d))));
  b.appendChild(el("p", "tnote", L("Cost of goods sold = stock bought − the change in stock on hand. Without a count, everything bought counts as used.", "ต้นทุนขาย = สต็อกที่ซื้อ − ส่วนเปลี่ยนแปลงของสต็อกคงเหลือ ถ้าไม่นับ จะถือว่าของที่ซื้อทั้งหมดใช้ไปแล้ว")));
  b.appendChild(foot(btn("pill soft", L("Later", "ไว้ทีหลัง"), closeGS), btn("pill acc", L("Save the count", "บันทึกการนับ"), function(){
    if (d.v === "" || !(num(d.v) >= 0)) return;
    var when = SC.end < today() ? SC.end : today();
    u.stock = (u.stock || []).filter(function(s){ return s.d !== when; }).concat([{ d: when, v: num(d.v) }]); save(); BK_CACHE.key = ""; refresh(); closeGS(); toast(L("Stock count saved", "บันทึกการนับสต็อกแล้ว"));
  })));
}
/* the month close: the Review Pack asks for the month-end count when it is missing */
var _paintPack = paintPack;
paintPack = function(u){
  _paintPack(u);
  var old = $("#pk-stock"); if (old) old.remove();
  var B = books(u), p = B && B.pack; if (!p || serviceCo(u)) return;
  var has = (u.stock || []).some(function(s){ return s.d >= addDays(p.to, -3) && s.d <= addDays(p.to, 7); });
  var n = NIx(el("div", "bk-kind")); n.id = "pk-stock";
  n.appendChild(el("b", "", has ? L("Stock counted for " + p.name, "นับสต็อกเดือน" + monTx(p.name) + "แล้ว") : L("No stock count for " + p.name + " yet", "ยังไม่ได้นับสต็อกเดือน" + monTx(p.name))));
  n.appendChild(el("small", "", has ? L("Cost of goods sold uses your count of " + baht(stockAt(u, addDays(p.to, 7)).v) + ".", "ต้นทุนขายคำนวณจากสต็อกที่นับได้ " + baht(stockAt(u, addDays(p.to, 7)).v)) : L("Count it before you sign off, so cost of goods sold and profit are right.", "นับก่อนอนุมัติ เพื่อให้ต้นทุนขายและกำไรถูกต้อง")));
  if (!has) n.appendChild(btn("pill soft", L("Count stock", "นับสต็อก"), function(){ closeSheet(); stockSheet({ end: p.to, month: p.name }); }));
  var l = $("#b-sheet .shB-l"); if (l && l.parentNode) l.parentNode.insertBefore(n, l.nextSibling);
};

window.addEventListener("beforeprint", function(){ $$(".fnote").forEach(function(d){ d.open = true; }); });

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

/* ── Onboarding and migration (design: project files onboarding/ThuraGirl-Onboarding-Migration-Design.pdf, agreed by Chet 30 Nov 2026).
   1. Business profile: the kind of business sets a first guess, five quick taps correct it, and the first weeks of real bank lines keep correcting it.
      Every company keeps the same accounts. The profile only decides what is shown and what is switched on.
   2. Existing companies bring one set of starting figures from their current accountant or accounting firm ("Ask my accountant").
      Daily work runs from day one; the balance sheet waits until ThuraGirl's auditor has confirmed the figures.
   3. Moving from FlowAccount or PEAK to "ThuraGirl keeps your books" is a month-end switch with an archive first.
   Test build: nothing is really sent, and the auditor's check is simulated. ── */
(function(){
  var add = {
    "What kind of business?": "ธุรกิจของคุณเป็นแบบไหน",
    "I register one for you with DBD. Free on the annual plan.": "ธุระเกิร์ลจดทะเบียนกับกรมพัฒน์ฯ ให้ ฟรีเมื่อสมัครแบบรายปี",
    "If you already use one": "ถ้าใช้อยู่แล้ว", "ThuraGirl does your accounts": "ธุระเกิร์ลทำบัญชีให้คุณ", "No accounting app?": "ไม่มีโปรแกรมบัญชี?",
    "Nothing to connect. I do it for you.": "ไม่ต้องเชื่อมต่ออะไร ธุระเกิร์ลทำให้เอง", "Let ThuraGirl do your accounts instead": "ให้ธุระเกิร์ลทำบัญชีให้แทน",
    "So I know what to look out for. Pick the closest one.": "ธุระเกิร์ลจะได้รู้ว่าต้องดูแลเรื่องไหนบ้าง เลือกแบบที่ใกล้เคียงที่สุดได้เลยค่ะ"
  };
  for (var k in add) if (!TH[k]) TH[k] = add[k];
})();

var PF_WHERE = [["shop", "Shop or premises", "หน้าร้าน"], ["market", "Online marketplaces", "มาร์เก็ตเพลส"], ["delivery", "Delivery apps", "แอปเดลิเวอรี"], ["social", "Own website or social", "เว็บไซต์หรือโซเชียลของร้าน"], ["b2b", "Direct to businesses", "ขายให้ธุรกิจโดยตรง"]];
var PF_PAID = [["cash", "Cash", "เงินสด"], ["qr", "Transfer or QR", "โอนหรือสแกน QR"], ["card", "Card machine", "เครื่องรูดบัตร"], ["invoice", "Invoice, paid later", "วางบิล จ่ายทีหลัง"]];
var PF_STAFF = [["none", "No", "ไม่มี"], ["monthly", "Yes, paid monthly", "มี จ่ายรายเดือน"], ["daily", "Yes, paid daily or hourly", "มี จ่ายรายวันหรือรายชั่วโมง"]];
var PF_YN = [["yes", "Yes", "มี"], ["no", "No", "ไม่มี"]];
var PF_PRESET = {
  "Restaurant": { where: ["shop", "delivery"], paid: ["cash", "qr", "card"], stock: "yes", staff: "monthly", abroad: "no" },
  "Cafe / Bakery": { where: ["shop", "delivery"], paid: ["cash", "qr"], stock: "yes", staff: "monthly", abroad: "no" },
  "Retail / Shopfront": { where: ["shop"], paid: ["cash", "qr", "card"], stock: "yes", staff: "monthly", abroad: "no" },
  "Online / E-commerce": { where: ["market", "social"], paid: ["qr"], stock: "yes", staff: "none", abroad: "no" },
  "Beauty / Salon": { where: ["shop"], paid: ["cash", "qr", "card"], stock: "no", staff: "monthly", abroad: "no" },
  "Services / Agency": { where: ["b2b"], paid: ["invoice", "qr"], stock: "no", staff: "monthly", abroad: "no" },
  "Manufacturing": { where: ["b2b"], paid: ["invoice"], stock: "yes", staff: "daily", abroad: "no" },
  "Other": { where: [], paid: [], stock: "", staff: "", abroad: "" }
};
/* what each kind of business sees first. The accounts underneath are the same for everyone. */
var PF_LINES = {
  "Restaurant": [["Sales in store and by delivery app", "ยอดขายหน้าร้านและผ่านแอปเดลิเวอรี"], ["Food and drink cost", "ต้นทุนอาหารและเครื่องดื่ม"], ["Packaging", "บรรจุภัณฑ์"], ["Delivery app commission", "ค่าคอมมิชชันแอปเดลิเวอรี"]],
  "Cafe / Bakery": [["Sales in store and by delivery app", "ยอดขายหน้าร้านและผ่านแอปเดลิเวอรี"], ["Ingredients", "วัตถุดิบ"], ["Packaging", "บรรจุภัณฑ์"], ["Delivery app commission", "ค่าคอมมิชชันแอปเดลิเวอรี"]],
  "Retail / Shopfront": [["Shop sales", "ยอดขายหน้าร้าน"], ["Cost of goods sold", "ต้นทุนสินค้าที่ขาย"], ["Card and payment fees", "ค่าธรรมเนียมบัตรและการรับชำระ"], ["Rent", "ค่าเช่า"]],
  "Online / E-commerce": [["Sales by marketplace", "ยอดขายแยกตามมาร์เก็ตเพลส"], ["Cost of goods sold", "ต้นทุนสินค้าที่ขาย"], ["Marketplace fees", "ค่าธรรมเนียมมาร์เก็ตเพลส"], ["Shipping and packing", "ค่าส่งและค่าแพ็กสินค้า"]],
  "Beauty / Salon": [["Service sales", "รายได้ค่าบริการ"], ["Products used and sold", "ผลิตภัณฑ์ที่ใช้และขาย"], ["Staff and commission", "ค่าแรงและค่าคอมมิชชันพนักงาน"], ["Rent", "ค่าเช่า"]],
  "Services / Agency": [["Fees by client", "รายได้ค่าบริการแยกตามลูกค้า"], ["Freelancers and subcontractors", "ฟรีแลนซ์และผู้รับจ้างช่วง"], ["Software and subscriptions", "ซอฟต์แวร์และค่าบริการรายเดือน"], ["Travel and client entertainment", "ค่าเดินทางและค่ารับรองลูกค้า"]],
  "Manufacturing": [["Sales by customer", "ยอดขายแยกตามลูกค้า"], ["Materials", "วัตถุดิบ"], ["Production wages", "ค่าแรงฝ่ายผลิต"], ["Machines and repairs", "เครื่องจักรและค่าซ่อมบำรุง"]],
  "Other": [["Sales", "ยอดขาย"], ["Direct costs", "ต้นทุนทางตรง"], ["Staff", "พนักงาน"], ["Rent and running costs", "ค่าเช่าและค่าใช้จ่ายดำเนินงาน"]]
};
function typeTh(t){ return ({ "Restaurant": "ร้านอาหาร", "Cafe / Bakery": "คาเฟ่ / เบเกอรี", "Retail / Shopfront": "ร้านค้าปลีก / หน้าร้าน", "Online / E-commerce": "ขายออนไลน์ / อีคอมเมิร์ซ", "Beauty / Salon": "ความงาม / ซาลอน", "Services / Agency": "บริการ / เอเจนซี", "Manufacturing": "การผลิต", "Other": "อื่น ๆ" })[t] || t; }
function prof(u){
  var t = (u.company && u.company.type) || "";
  if (!u.prof || (u.prof.from !== t && !u.prof.touched)){
    var p = PF_PRESET[t] || PF_PRESET.Other;
    u.prof = { from: t, where: p.where.slice(), paid: p.paid.slice(), stock: p.stock, staff: p.staff, abroad: p.abroad, touched: false, seen: (u.prof && u.prof.seen) || {} };
  }
  if (!u.prof.seen) u.prof.seen = {};
  return u.prof;
}
function pfLabel(list, k){ for (var i = 0; i < list.length; i++) if (list[i][0] === k) return L(list[i][1], list[i][2]); return ""; }
/* one question: a label and a row of chips. multi = several can be on */
function pfQ(title, list, cur, multi, on){
  var w = el("div", "pfq"); w.setAttribute("data-noi18n", ""); w.appendChild(el("b", "", title));
  var g = el("div", "pfc"); g.setAttribute("role", "group"); g.setAttribute("aria-label", title);
  list.forEach(function(o){
    var isOn = multi ? cur.indexOf(o[0]) >= 0 : cur === o[0], b = el("button", "", L(o[1], o[2])); b.type = "button"; b.setAttribute("aria-pressed", String(isOn));
    b.addEventListener("click", function(){
      if (multi){ var i = cur.indexOf(o[0]); if (i >= 0) cur.splice(i, 1); else cur.push(o[0]); b.setAttribute("aria-pressed", String(i < 0)); on(cur); }
      else { cur = o[0]; $$("button", g).forEach(function(x){ x.setAttribute("aria-pressed", String(x === b)); }); on(o[0]); }
    });
    g.appendChild(b);
  });
  w.appendChild(g); return w;
}
function pfForm(u, changed){
  var p = prof(u), w = el("div", "pfs"), ch = function(){ p.touched = true; save(); if (changed) changed(); };
  w.appendChild(pfQ(L("Where do you sell?", "ขายที่ไหน"), PF_WHERE, p.where, true, ch));
  w.appendChild(pfQ(L("How do customers pay?", "ลูกค้าจ่ายเงินทางไหน"), PF_PAID, p.paid, true, ch));
  w.appendChild(pfQ(L("Do you keep stock?", "มีสต็อกสินค้าไหม"), PF_YN, p.stock, false, function(v){ p.stock = v; ch(); }));
  w.appendChild(pfQ(L("Do you have staff?", "มีพนักงานไหม"), PF_STAFF, p.staff, false, function(v){ p.staff = v; ch(); }));
  w.appendChild(pfQ(L("Do you buy or sell abroad?", "ซื้อหรือขายกับต่างประเทศไหม"), PF_YN, p.abroad, false, function(v){ p.abroad = v; ch(); }));
  return w;
}
function pfOk(u){ var p = prof(u); return !!(p.where.length && p.paid.length && p.stock && p.staff && p.abroad); }

/* the two sign-up steps added to renderAuth (app1). Returns the step's own "can continue" test */
function obStep(key, u, x){
  if (key === "vat") return vatStep(u, x);
  if (key === "how"){
    var t = u.company.type || "Other", guessed = t !== "Other";
    x.head(guessed ? L("Does this sound like you?", "แบบนี้ใช่ไหมคะ") : L("A few quick taps", "แตะสั้น ๆ ไม่กี่ข้อ"),
      guessed ? L("I filled it in for a typical " + t.toLowerCase().replace(" / ", " or ") + ". Tap anything that is different.", "ธุระเกิร์ลกรอกไว้ให้ตาม" + typeTh(t) + "ทั่วไป ตรงไหนไม่ใช่ แตะเปลี่ยนได้เลยค่ะ")
        : L("So I know how your business runs.", "ธุระเกิร์ลจะได้รู้ว่าธุรกิจของคุณเป็นแบบไหน"));
    x.form.appendChild(pfForm(u, x.check));
    var n = x.nextBtn(guessed ? L("Yes, that's me", "ใช่ ถูกต้อง") : L("Continue", "ต่อไป")); n.setAttribute("data-noi18n", ""); x.form.appendChild(n);
    var note = el("p", "tnote", L("You can change this later.", "เปลี่ยนทีหลังได้ค่ะ")); note.setAttribute("data-noi18n", ""); x.form.appendChild(note);
    $$("*", x.qt).forEach(function(e){ e.setAttribute("data-noi18n", ""); });
    return function(){ return pfOk(u); };
  }
  x.head(L("Last one. Who does your accounts now?", "ข้อสุดท้าย ตอนนี้ใครทำบัญชีให้บริษัท"), L("So I know where to get last year's numbers. Nothing to prepare.", "ธุระเกิร์ลจะได้รู้ว่าจะขอตัวเลขบัญชีปีที่แล้วจากที่ไหน ไม่ต้องเตรียมอะไรค่ะ"));
  [["firm", L("An accountant or accounting firm", "นักบัญชีหรือสำนักงานบัญชี"), L("Just give me their contact. I ask them for you.", "แค่ให้ช่องทางติดต่อ ธุระเกิร์ลขอจากเขาให้เอง")],
   ["flow", L("We use FlowAccount", "ใช้ FlowAccount"), L("I bring your numbers over from it.", "ธุระเกิร์ลย้ายตัวเลขมาจากที่นั่นให้")],
   ["peak", L("We use PEAK", "ใช้ PEAK"), L("I bring your numbers over from it.", "ธุระเกิร์ลย้ายตัวเลขมาจากที่นั่นให้")],
   ["other", L("Someone else, or not sure", "อย่างอื่น หรือไม่แน่ใจ"), L("That's fine. We sort it out later.", "ไม่เป็นไรค่ะ ค่อยจัดการทีหลังได้")]].forEach(function(o){
    var b = el("button", "su-choice"); b.type = "button"; b.setAttribute("data-noi18n", "");
    b.appendChild(el("b", "", o[1])); b.appendChild(el("span", "", o[2]));
    b.insertAdjacentHTML("beforeend", '<svg class="i su-chev"><use href="#i-chevr"/></svg>');
    b.addEventListener("click", function(){
      var c = u.setup.conn = u.setup.conn || {};
      mig(u).books = o[0];
      /* no accounting app of their own: ThuraGirl keeps the books by default (changeable in Settings), so the owner has one less choice to make */
      if ((o[0] === "firm" || o[0] === "other") && !c.flow && !c.peak){ c.tgbooks = c.tgbooks || Date.now(); mig(u).autoBooks = true; }
      else if (mig(u).autoBooks){ delete c.tgbooks; mig(u).autoBooks = false; }
      save(); x.next(); });
    x.form.appendChild(b);
  });
  $$("*", x.qt).forEach(function(e){ e.setAttribute("data-noi18n", ""); });
  return null;
}

/* VAT is asked once, here at sign-up, and never again on the setup card (Chet, 2 Dec 2026). Three answers, one tap each.
   "Not sure" never blocks. For a company that already exists ThuraGirl or the auditor finds out. For a new one ThuraGirl says the rule
   in two lines and offers two buttons.
   WORDING PENDING CPA REVIEW (thuragirl-backend issue #34): the ฿1.8 million line and the advice on who should register must be confirmed before this goes live.
   Backend: POST /companies takes vatRegistered true or false, or leaves it out for "not sure". Here: u.setup.vat "Yes" / "No" / "Check".
   u.setup.vatPlan ("register" / "wait") is kept for a company that is not registered yet, so the backend knows what the founder chose. */
var vatHelp = false;
function vatSet(u, v, plan){ u.setup.vat = v; if (plan) u.setup.vatPlan = plan; else delete u.setup.vatPlan; save(); }
function vatStep(u, x){
  var isNew = u.path === "new", cur = u.setup.vat, done = function(v, plan){ vatHelp = false; vatSet(u, v, plan); x.next(); };
  if (!isNew) vatHelp = false;
  if (vatHelp){
    x.head(L("You only have to register once sales pass ฿1.8 million a year.", "ต้องจด VAT ก็ต่อเมื่อยอด\u2060ขายเกิน 1.8 ล้านบาทต่อปีค่ะ"),
      L("Most new shops that sell to consumers wait. If your customers are companies that need tax invoices, register now.", "ร้านเปิดใหม่ที่ขายให้ลูกค้าทั่วไปส่วนใหญ่ยังไม่จด แต่ถ้าลูกค้าเป็นบริษัทที่ต้องใช้ใบกำกับภาษี แนะนำให้จดเลยค่ะ"));
    x.qt.classList.add("vat-say");
    var two = el("div", "vat-two"); two.setAttribute("data-noi18n", "");
    var w8 = el("button", "pill acc", L("Wait for now", "ยังไม่จดตอนนี้")); w8.type = "button"; w8.addEventListener("click", function(){ done("No", "wait"); });
    var rg = el("button", "pill soft", L("Register now", "จดเลย")); rg.type = "button"; rg.addEventListener("click", function(){ done("Yes", "register"); });
    two.appendChild(w8); two.appendChild(rg); x.form.appendChild(two);
    var cn = el("p", "tnote", L("Test build: this guidance is waiting for a CPA to confirm it.", "เวอร์ชันทดสอบ: คำแนะนำนี้รอผู้สอบบัญชีตรวจยืนยันอยู่ค่ะ")); cn.setAttribute("data-noi18n", ""); x.form.appendChild(cn);
    x.back(function(){ vatHelp = false; x.again(); return true; });
    $$("*", x.qt).forEach(function(e){ e.setAttribute("data-noi18n", ""); });
    return null;
  }
  if (isNew) x.head(L("Should the new company register for VAT?", "บริษัทใหม่จะจด\u2060ทะเบียน VAT เลยไหมคะ"), L("Registered companies add 7% VAT to their prices.", "บริษัทที่จด VAT ต้องบวก VAT 7% ในราคาขาย"));
  else x.head(L("Is the company registered for VAT?", "บริษัทจดทะเบียน VAT แล้วหรือยังคะ"), L("It is if your receipts show 7% VAT.", "ถ้าใบเสร็จของคุณมี VAT 7% แสดงว่าจดแล้วค่ะ"));
  (isNew ? [["Yes", L("Yes", "จดเลย"), L("Register from the start.", "จด VAT ตั้งแต่เริ่มต้น")],
            ["No", L("No", "ยังไม่จด"), L("Not for now.", "ไว้ก่อน ยังไม่จดตอนนี้")],
            ["Check", L("Not sure", "ไม่แน่ใจ"), L("I help you decide.", "ธุระเกิร์ลช่วยตัดสินใจให้ค่ะ")]]
         : [["Yes", L("Yes", "จดแล้ว"), L("You add 7% VAT to your sales.", "คิด VAT 7% กับลูกค้าอยู่")],
            ["No", L("No", "ยังไม่ได้จด"), L("No VAT on your sales.", "ไม่ได้คิด VAT กับลูกค้า")],
            ["Check", L("Not sure", "ไม่แน่ใจ"), L("That's fine. I find out for you.", "ไม่เป็นไรค่ะ ธุระเกิร์ลตรวจให้เอง")]]).forEach(function(o){
    var b = el("button", "su-choice"); b.type = "button"; b.setAttribute("data-noi18n", ""); b.setAttribute("data-vat", o[0]);
    if (cur && cur === o[0]) b.setAttribute("aria-pressed", "true");
    b.appendChild(el("b", "", o[1])); b.appendChild(el("span", "", o[2]));
    b.insertAdjacentHTML("beforeend", '<svg class="i su-chev"><use href="#i-chevr"/></svg>');
    b.addEventListener("click", function(){
      if (o[0] === "Check" && isNew){ vatHelp = true; x.again(); return; }
      done(o[0], isNew ? (o[0] === "Yes" ? "register" : "wait") : "");
    });
    x.form.appendChild(b);
  });
  $$("*", x.qt).forEach(function(e){ e.setAttribute("data-noi18n", ""); });
  return null;
}

/* ── starting figures ── */
var MIG_ITEMS = {
  firm: [["tb", "All account balances at year end, with the full list of entries (trial balance and general ledger)", "ยอดคงเหลือทุกบัญชี ณ วันปิดบัญชี พร้อมรายการทั้งหมด (งบทดลองและบัญชีแยกประเภท)"],
    ["fs", "Last year's financial statements and company tax return (audited statements, ภ.ง.ด.50)", "งบการเงินและแบบภาษีนิติบุคคลปีที่แล้ว (งบที่ตรวจสอบแล้ว, ภ.ง.ด.50)"],
    ["ar", "Customers who still owe you, invoice by invoice (accounts receivable)", "ลูกค้าที่ยังค้างจ่าย แยกตามใบแจ้งหนี้ (ลูกหนี้การค้า)"],
    ["ap", "Suppliers you still owe, bill by bill (accounts payable)", "ซัพพลายเออร์ที่ยังค้างจ่าย แยกตามบิล (เจ้าหนี้การค้า)"],
    ["fa", "Equipment the company owns, with cost and depreciation to date (fixed asset register)", "อุปกรณ์ที่บริษัทเป็นเจ้าของ พร้อมราคาทุนและค่าเสื่อม (ทะเบียนทรัพย์สิน)"],
    ["tax", "Latest VAT return, tax withheld from you, and past losses (ภ.พ.30, 50 ทวิ, losses carried forward)", "แบบ VAT ล่าสุด ภาษีที่ถูกหักไว้ และขาดทุนปีก่อน (ภ.พ.30, 50 ทวิ, ขาดทุนสะสมยกมา)"],
    ["pay", "Staff pay so far this year, and any loans between directors and the company (payroll totals, director loans)", "ยอดจ่ายพนักงานปีนี้ และเงินกู้ระหว่างกรรมการกับบริษัท (ยอดเงินเดือนสะสม, สัญญาเงินกู้กรรมการ)"]],
  flow: [["tb", "All account balances (Trial balance report)", "ยอดคงเหลือทุกบัญชี (รายงานงบทดลอง)"], ["gl", "Full list of entries (General ledger report)", "รายการทั้งหมด (รายงานบัญชีแยกประเภท)"], ["open", "Unpaid invoices and unpaid bills", "ใบแจ้งหนี้และบิลที่ยังไม่ได้ชำระ"], ["fa", "Equipment list (fixed assets)", "รายการอุปกรณ์ (ทะเบียนทรัพย์สิน)"]],
  filed: [["fs", "Financial statements you filed, or I use the copy held by the Department of Business Development (DBD)", "งบการเงินที่ยื่นแล้ว หรือใช้ฉบับจากกรมพัฒน์ฯ"], ["ar", "Your list of customers who still owe you", "รายการลูกค้าที่ยังค้างจ่าย"], ["ap", "Your list of suppliers you still owe", "รายการซัพพลายเออร์ที่ยังค้างจ่าย"]]
};
/* plain words first, the technical term after it as a small bracketed remark (Chet, 30 Nov 2026) */
function techSmall(root){
  $$("b", root).forEach(function(b){
    if (b.children.length) return; var m = /^(.*\S)\s*\(([^()]+)\)$/.exec(b.textContent || ""); if (!m) return;
    b.textContent = m[1] + " "; b.appendChild(el("small", "tkr", "(" + m[2] + ")"));
  });
  return root;
}
function mig(u){
  if (!u.mig) u.mig = { books: "", items: {}, name: "", contact: "", sentAt: 0, reminded: 0, filed: false, okAt: 0, redo: false };
  if (!u.mig.items) u.mig.items = {};
  return u.mig;
}
/* per company, so a second company added to the same sign-in starts clean and keeps its own answers */
["mig", "prof", "bkSwitch"].forEach(function(k){ if (COFIELDS.indexOf(k) < 0) COFIELDS.push(k); });
/* the ready-made demo company has nothing to bring over; a company added from the demo sign-in does */
function migOn(u){ return u.path === "have" && !(u.demo && u.sample); }
function migKind(u){ var m = mig(u), c = u.setup.conn || {}; return m.filed ? "filed" : (m.books === "peak" || (!m.books && c.peak)) ? "peak" : (m.books === "flow" || (!m.books && c.flow)) ? "flow" : "firm"; }
function migList(u){ var k = migKind(u), l = MIG_ITEMS[k === "peak" ? "flow" : k].slice(); if (k === "firm" && prof(u).stock === "yes") l.splice(5, 0, ["stock", "Stock on hand, with quantities and cost (inventory list)", "สินค้าคงเหลือ พร้อมจำนวนและราคาทุน (รายการสินค้าคงคลัง)"]); return l; }
function migGot(u){ var m = mig(u); return migList(u).filter(function(i){ return m.items[i[0]]; }).length; }
function migDone(u){ return !migOn(u) || !!mig(u).okAt; }
/* where ThuraGirl's books begin. Software books that are up to date: next month. Books closed once a year by a firm: this year if it is still early, next year if nine months have gone. */
function migStart(u){
  var m = mig(u), d = new Date(m.at || Date.now()), y = d.getFullYear(), mo = d.getMonth(), k = migKind(u);
  if (!m.at){ m.at = Date.now(); }
  if ((k === "flow" || k === "peak") && !m.filed) return { d: iso(new Date(y, mo + 1, 1)), kind: "soft", y: y };
  if (mo >= 9 && !m.redo) return { d: iso(new Date(y + 1, 0, 1)), kind: "late", y: y, months: mo };
  return { d: iso(new Date(y, 0, 1)), kind: "early", y: y, months: mo };
}
function dTh(s){ var d = day(s); return d.getDate() + " " + mth(MONTH[d.getMonth()]) + " " + (d.getFullYear() + 543); }
function migDate(s){ return L(niceY(s), dTh(s)); }
function whoTh(u){ var m = mig(u); return m.name ? " " + m.name + " " : "นักบัญชีคนปัจจุบันของคุณ"; }
function migWho(u){ var m = mig(u); return m.name || L("your current accountant", "นักบัญชีคนปัจจุบันของคุณ"); }
function migStep(u){
  if (!migOn(u)) return null;
  var m = mig(u), k = migKind(u), L2 = migList(u), got = migGot(u), all = got === L2.length;
  var soft = k === "flow" || k === "peak";
  var o = { k: "mig", on: !!m.okAt, ic: "i-doc", t: soft ? L("Bring over your numbers", "ย้ายตัวเลขบัญชีมา") : L("Get last year's numbers", "ขอตัวเลขบัญชีปีที่แล้ว"), done: L("Checked and confirmed", "ตรวจและยืนยันแล้ว"), fn: function(){ openMig(); } };
  if (all){ o.m = L("All in. Being checked, nothing for you to do", "ได้รับครบแล้ว กำลังตรวจ คุณไม่ต้องทำอะไรค่ะ"); o.b = L("View", "ดู"); o.wait = true; }
  else if (m.sentAt){ o.m = L("Asked " + migWho(u) + " · " + got + " of " + L2.length + " received", "ขอจาก" + whoTh(u) + "แล้ว · ได้รับ " + got + " จาก " + L2.length); o.b = L("View", "ดู"); o.wait = true; }
  else if (k === "peak"){ o.m = L("Straight from PEAK", "ดึงจาก PEAK ให้โดยตรง"); o.b = L("Start", "เริ่ม"); }
  else if (k === "flow"){ o.m = got ? L(got + " of " + L2.length + " reports added", "เพิ่มรายงานแล้ว " + got + " จาก " + L2.length) : L("4 reports from FlowAccount, about 5 minutes", "รายงาน 4 ไฟล์จาก FlowAccount ใช้เวลาราว 5 นาที"); o.b = L("Add", "เพิ่ม"); }
  else if (k === "filed"){ o.m = L(got + " of " + L2.length + " added", "เพิ่มแล้ว " + got + " จาก " + L2.length); o.b = L("Add", "เพิ่ม"); }
  else { o.m = L("Give me your accountant's contact and I ask them", "ให้ช่องทางติดต่อนักบัญชี แล้วธุระเกิร์ลขอให้เอง"); o.b = L("Add contact", "ใส่ข้อมูล"); }
  return o;
}
function migHead(u){
  var m = mig(u), all = migGot(u) === migList(u).length, k = migKind(u);
  return all ? L("Checking your numbers", "กำลังตรวจตัวเลขบัญชีของคุณ") : m.sentAt ? L("Waiting for your accountant", "กำลังรอนักบัญชีของคุณ")
    : k === "flow" || k === "peak" ? L("Last step: bring over your numbers", "ขั้นสุดท้าย: ย้ายตัวเลขบัญชีมา") : L("Last step: last year's numbers", "ขั้นสุดท้าย: ตัวเลขบัญชีปีที่แล้ว");
}
function migSub(u){
  var m = mig(u);
  return m.sentAt || migGot(u) === migList(u).length ? L("Everything else already works. Nothing for you to do.", "อย่างอื่นใช้ได้หมดแล้ว คุณไม่ต้องทำอะไรค่ะ")
    : L("So what the company owns and owes is right from day one.", "เพื่อให้ยอดทรัพย์สินและหนี้สินของบริษัทถูกต้องตั้งแต่วันแรก");
}
function migMsg(u, th){
  var s = migStart(u), co = (u.company && u.company.name) || "", list = migList(u).map(function(i, n){ return (n + 1) + ". " + (th ? i[2] : i[1]); }).join("\n");
  var asAt = iso(new Date(day(s.d).getTime() - 864e5)), wait = asAt > today();
  return th ? "เรียน " + (mig(u).name || "ท่านผู้ทำบัญชี") + "\n\n" + co + " จะเริ่มใช้ธุระเกิร์ลดูแลงานบัญชีตั้งแต่วันที่ " + dTh(s.d) + " จึงขอความอนุเคราะห์เอกสาร ณ วันที่ " + dTh(asAt) + " ดังนี้\n\n" + list + "\n\n" + (wait ? "ระหว่างที่ยังปิดบัญชีปีนี้ไม่เสร็จ รบกวนส่งชุดของปีที่ปิดล่าสุดมาก่อน เพื่อเริ่มงานได้ แล้วส่งตัวเลขปิดบัญชีปีนี้ตามมาเมื่อเรียบร้อย\n\n" : "") + "อัปโหลดได้ที่ลิงก์ปลอดภัยด้านล่าง หากรายการใดยังไม่พร้อม ส่งเท่าที่มีก่อนได้เลย\n\nขอบคุณมากค่ะ\n" + (u.name || "")
    : "Dear " + (mig(u).name || "accountant") + ",\n\n" + co + " starts keeping its books on ThuraGirl from " + niceY(s.d) + ". Could you share the following, as at " + niceY(asAt) + ":\n\n" + list + "\n\n" + (wait ? "While this year's closing is still in progress, please send the same items for the last closed year so we can begin, and the final figures once the year is closed.\n\n" : "") + "Please upload them through the secure link below. If something is not ready yet, send what you have.\n\nThank you,\n" + (u.name || "");
}
function migExplain(u){
  var s = migStart(u), box = el("div", "mgx"), y = s.y;
  box.appendChild(el("span", "mgx-k", L("ThuraGirl takes over from", "ธุระเกิร์ลเริ่มดูแลตั้งแต่")));
  box.appendChild(el("b", "", migDate(s.d)));
  var t = s.kind === "soft" ? L("Everything before that stays as it is.", "รายการก่อนหน้านั้นคงไว้ตามเดิม")
    : s.kind === "late" ? L("Your accountant finishes " + y + " as usual. From " + (y + 1) + ", ThuraGirl does it all, year-end included.", "นักบัญชีของคุณปิดบัญชีปี " + (y + 543) + " ตามเดิม ตั้งแต่ปี " + (y + 544) + " ธุระเกิร์ลดูแลทั้งหมด รวมถึงปิดบัญชีสิ้นปี")
    : s.months > 0 ? L("ThuraGirl also catches up the months of " + y + " so far. Nothing already filed is filed again.", "ธุระเกิร์ลทำเดือนที่ผ่านมาของปี " + (y + 543) + " ให้ด้วย แบบภาษีที่ยื่นไปแล้วไม่ต้องยื่นซ้ำ")
    : L("Nothing before that needs redoing.", "ไม่ต้องทำรายการก่อนหน้านั้นใหม่");
  box.appendChild(el("p", "", t));
  return box;
}
/* the choices most owners never need, kept out of the way */
function migMore(u, opts){
  var m = mig(u), s = migStart(u), y = s.y, k = migKind(u), det = el("details", "mgd mgMore"); det.appendChild(el("summary", "", L("More options", "ตัวเลือกเพิ่มเติม")));
  var w = el("div", "mgMore-b"); det.appendChild(w);
  if (opts.msg){
    var md = el("details", "mgd"); md.appendChild(el("summary", "", L("See the message I send", "ดูข้อความที่จะส่ง"))); var pre = el("pre", "", migMsg(u, lang() === "th")); md.appendChild(pre); w.appendChild(md);
    opts.pre && opts.pre(pre);
  }
  if (s.kind !== "soft" && (s.months >= 9 || m.redo)){
    w.appendChild(qrow(L("Have ThuraGirl redo all of " + y + " instead", "ให้ธุระเกิร์ลทำบัญชีปี " + (y + 543) + " ใหม่ทั้งปีแทน"), L("Free on the annual plan for up to six earlier months, then ฿800 per 200 documents.", "ฟรีสำหรับแพ็กเกจรายปี ย้อนหลังได้ไม่เกิน 6 เดือน จากนั้น ฿800 ต่อ 200 เอกสาร"), [L("No", "ไม่"), L("Yes", "ใช่")], m.redo ? L("Yes", "ใช่") : L("No", "ไม่"), function(v){ m.redo = v === L("Yes", "ใช่"); save(); openMig(true); }, " q"));
  } else if (s.kind === "early" && s.months > 0){
    w.appendChild(el("p", "tnote", L("Catching up earlier months is free on the annual plan for up to six months, otherwise ฿800 per 200 documents.", "การทำเดือนย้อนหลังฟรีสำหรับแพ็กเกจรายปีไม่เกิน 6 เดือน นอกนั้น ฿800 ต่อ 200 เอกสาร")));
  }
  if (opts.alt !== false) w.appendChild(migAlt(u));
  if (opts.open) det.open = true;
  return det;
}
/* a small progress bar: how many of the items have come in */
function migBar(u){
  var got = migGot(u), n = migList(u).length, w = el("div", "mgBar"); w.appendChild(el("b", "", L(got + " of " + n + " received", "ได้รับ " + got + " จาก " + n)));
  var bar = el("div", "gsB-bar"), f = el("i"); f.style.width = Math.round(got / n * 100) + "%"; bar.appendChild(f); w.appendChild(bar); return w;
}
function migReady(u){
  var w = el("div", "mgr"), bank = !!(u.banks || []).length, ok = !!mig(u).okAt;
  w.appendChild(el("span", "mgx-k mgr-k", L("What works now", "ใช้อะไรได้แล้วบ้าง")));
  [[L("Cash and bank", "เงินสดและธนาคาร"), bank, bank ? L("Ready", "พร้อมใช้") : L("Connect your bank", "เชื่อมต่อธนาคารก่อน")],
   [L("Bills and invoices", "บิลและใบแจ้งหนี้"), true, L("Ready", "พร้อมใช้")],
   [L("Monthly taxes (VAT, withholding tax)", "ภาษีรายเดือน (VAT, ภาษีหัก ณ ที่จ่าย)"), bank, bank ? L("Ready from the first full month", "พร้อมตั้งแต่เดือนแรกที่ครบเดือน") : L("Needs your bank", "ต้องเชื่อมต่อธนาคารก่อน")],
   [L("What you own and owe (balance sheet)", "ทรัพย์สินและหนี้สิน (งบแสดงฐานะการเงิน)"), ok, ok ? L("Ready", "พร้อมใช้") : L("After the check", "หลังตรวจเสร็จ")]].forEach(function(r){
    var d = el("div", "mgr-r" + (r[1] ? " on" : "")); d.innerHTML = '<i>' + (r[1] ? CHECK : "") + "</i>"; d.appendChild(el("b", "", r[0])); d.appendChild(el("span", "", r[2])); w.appendChild(d);
  });
  return techSmall(w);
}
function migItems(u, canAdd){
  var m = mig(u), w = el("div", "mgi");
  migList(u).forEach(function(i){
    var got = m.items[i[0]], r = el("div", "mgi-r" + (got ? " on" : ""));
    r.innerHTML = '<i>' + (got ? CHECK : "") + "</i>";
    var t = el("div", "tx"); t.appendChild(el("b", "", L(i[1], i[2]))); if (got) t.appendChild(el("span", "", got.n ? got.n : L("Received", "ได้รับแล้ว"))); r.appendChild(t);
    if (canAdd && !m.okAt){
      var f = el("input"); f.type = "file"; f.hidden = true; f.accept = ".pdf,.xlsx,.xls,.csv,image/*";
      f.addEventListener("change", function(){ var x = f.files && f.files[0]; if (!x) return; if (x.size > MAX){ toast(L("That file is " + size(x.size) + ". The limit is 10 MB.", "ไฟล์นี้ขนาด " + size(x.size) + " เกินขีดจำกัด 10 MB")); return; } m.items[i[0]] = { at: Date.now(), n: x.name }; save(); paintSync(u); migKeepOpen = true; openMig(); });
      r.appendChild(f); r.appendChild(btn("pill soft act", got ? L("Replace", "เปลี่ยน") : L("Add", "เพิ่ม"), function(){ f.click(); }));
    }
    w.appendChild(r);
  });
  return techSmall(w);
}
var migKeepOpen = false;
function openMig(moreOpen){
  var keep = migKeepOpen; migKeepOpen = false;
  var u = me(), m = mig(u), k = migKind(u), list = migList(u), got = migGot(u), all = got === list.length, s = migStart(u), soft = k === "flow" || k === "peak";
  var paintAll = function(){ paintSync(u); refresh(); };
  var b;
  if (m.okAt){
    b = openGS(L("Done", "เรียบร้อย"), L("Your numbers are confirmed", "ยืนยันตัวเลขบัญชีแล้ว"), L("Checked by ThuraGirl's auditor. Everything is on, from " + migDate(s.d) + ".", "ผู้สอบบัญชีของธุระเกิร์ลตรวจแล้ว ทุกอย่างเปิดใช้ได้ ตั้งแต่ " + migDate(s.d)));
    b.setAttribute("data-noi18n", ""); b.appendChild(migReady(u)); b.appendChild(foot(btn("pill acc", L("Done", "เสร็จ"), closeGS))); return;
  }
  if (all){
    b = openGS(L("Nothing for you to do", "คุณไม่ต้องทำอะไร"), L("Checking your numbers", "กำลังตรวจตัวเลขบัญชี"), L("Everything is in. ThuraGirl's auditor checks it, usually within 3 working days.", "ได้รับครบแล้ว ผู้สอบบัญชีของธุระเกิร์ลกำลังตรวจ ปกติไม่เกิน 3 วันทำการค่ะ"));
    b.setAttribute("data-noi18n", "");
    b.appendChild(migReady(u));
    var cd = el("details", "mgd"); cd.appendChild(el("summary", "", L("What gets checked", "ตรวจอะไรบ้าง")));
    var ck = el("div", "mgi");
    [L("The bank balance matches your bank statement", "ยอดเงินในบัญชีตรงกับสเตทเมนต์"), L("Each list adds up to its total", "รายการย่อยรวมแล้วตรงกับยอดรวม"), L("VAT and tax withheld match the last returns filed (ภ.พ.30, ภ.ง.ด.3, ภ.ง.ด.53)", "VAT และภาษีหัก ณ ที่จ่ายตรงกับแบบที่ยื่นล่าสุด (ภ.พ.30, ภ.ง.ด.3, ภ.ง.ด.53)"),
     L("Totals match what was filed with the Department of Business Development (DBD)", "ยอดรวมตรงกับงบที่ยื่นกรมพัฒน์ฯ"), L("Nothing is left unexplained", "ไม่มียอดที่อธิบายไม่ได้")].forEach(function(c){ var r = el("div", "mgi-r"); r.innerHTML = "<i></i>"; var t = el("div", "tx"); t.appendChild(el("b", "", c)); r.appendChild(t); ck.appendChild(r); });
    cd.appendChild(techSmall(ck)); b.appendChild(cd);
    b.appendChild(foot(btn("pill acc", L("Done", "เสร็จ"), closeGS)));
    var tb = el("button", "alt", L("Test build: show me the auditor confirming", "เวอร์ชันทดสอบ: ดูตอนผู้สอบบัญชียืนยันแล้ว")); tb.type = "button";
    tb.addEventListener("click", function(){ m.okAt = Date.now(); save(); paintAll(); openMig(); toast(L("Your numbers are confirmed. Everything is on.", "ยืนยันตัวเลขบัญชีแล้ว\nเปิดใช้ได้ครบทุกอย่างค่ะ")); });
    b.appendChild(tb); return;
  }
  if (k === "peak"){
    b = openGS(L("One-time step", "ทำครั้งเดียว"), L("Bring over your PEAK numbers", "ย้ายตัวเลขบัญชีจาก PEAK"), L("Connect PEAK and ThuraGirl reads them for you. No files, no accountant needed.", "เชื่อมต่อ PEAK แล้วธุระเกิร์ลอ่านตัวเลขให้เอง ไม่ต้องใช้ไฟล์ ไม่ต้องรบกวนนักบัญชีค่ะ"));
    b.setAttribute("data-noi18n", "");
    b.appendChild(foot(btn("pill soft", L("Not now", "ไว้ก่อน"), closeGS), btn("pill acc", u.setup.conn.peak ? L("Read from PEAK", "อ่านจาก PEAK") : L("Connect PEAK", "เชื่อมต่อ PEAK"), function(){
      u.setup.conn.peak = u.setup.conn.peak || Date.now(); delete u.setup.conn.tgbooks; list.forEach(function(i){ m.items[i[0]] = { at: Date.now(), n: "PEAK" }; }); save(); paintAll(); openMig();
      toast(L("Read from PEAK (test). ThuraGirl's auditor checks them next.", "อ่านจาก PEAK แล้ว (ทดสอบ)\nผู้สอบบัญชีของธุระเกิร์ลจะตรวจต่อค่ะ")); })));
    b.appendChild(migExplain(u));
    var pd = el("details", "mgd"); pd.appendChild(el("summary", "", L("What comes across", "ข้อมูลที่ย้ายมา"))); pd.appendChild(migItems(u, false)); b.appendChild(pd);
    b.appendChild(migMore(u, { open: moreOpen })); return;
  }
  if (k === "flow"){
    var asAt = migDate(iso(new Date(day(s.d).getTime() - 864e5)));
    b = openGS(L("One-time step", "ทำครั้งเดียว"), L("Bring over your FlowAccount numbers", "ย้ายตัวเลขบัญชีจาก FlowAccount"), L("4 reports, about 5 minutes. You, or whoever looks after your FlowAccount, can do it.", "รายงาน 4 ไฟล์ ใช้เวลาราว 5 นาที ทำเองหรือให้คนที่ดูแล FlowAccount ทำก็ได้ค่ะ"));
    b.setAttribute("data-noi18n", "");
    b.appendChild(el("p", "st-p", L("In FlowAccount, open Reports. Download each one below as at " + asAt + ", then add it here.", "ใน FlowAccount เปิดเมนูรายงาน ดาวน์โหลดแต่ละรายการด้านล่าง ณ วันที่ " + asAt + " แล้วเพิ่มที่นี่")));
    b.appendChild(migBar(u));
    b.appendChild(migItems(u, true));
    b.appendChild(foot(btn("pill acc", L("Done", "เสร็จ"), closeGS)));
    b.appendChild(migExplain(u));
    b.appendChild(migMore(u, { open: moreOpen })); return;
  }
  if (k === "filed"){
    b = openGS(L("One-time step", "ทำครั้งเดียว"), L("Use the statements you filed", "ใช้งบการเงินที่ยื่นแล้ว"), L("ThuraGirl's auditor fills in the rest from your documents. It takes a little longer.", "ผู้สอบบัญชีของธุระเกิร์ลจะทำส่วนที่เหลือจากเอกสารของคุณ ใช้เวลานานขึ้นเล็กน้อยค่ะ"));
    b.setAttribute("data-noi18n", "");
    b.appendChild(migBar(u)); b.appendChild(migItems(u, true));
    b.appendChild(foot(btn("pill acc", L("Done", "เสร็จ"), closeGS)));
    var back = el("button", "alt", L("Ask my accountant instead", "ขอจากนักบัญชีแทน")); back.type = "button"; back.addEventListener("click", function(){ m.filed = false; save(); paintAll(); openMig(); }); b.appendChild(back); return;
  }
  /* an accountant or accounting firm has them */
  if (!m.sentAt){
    b = openGS(L("One-time step", "ทำครั้งเดียว"), L("Let me ask your accountant", "ให้ธุระเกิร์ลขอจากนักบัญชีของคุณ"), L("ThuraGirl needs last year's numbers to show what the company owns and owes. Your accountant already has them. Just tell me who they are.", "ธุระเกิร์ลต้องใช้ตัวเลขบัญชีปีที่แล้ว เพื่อแสดงว่าบริษัทมีทรัพย์สินและหนี้สินเท่าไร นักบัญชีของคุณมีอยู่แล้ว แค่บอกว่าเป็นใครก็พอค่ะ"));
    b.setAttribute("data-noi18n", "");
    var pre = null, g = el("div", "fgrid"), ok = function(){ send.disabled = !(/\S+@\S+\.\S+/.test(m.contact) || m.contact.replace(/\D/g, "").length >= 9 || /^@?\w[\w.\-]{2,}$/.test(m.contact.trim())); };
    g.appendChild(fld(L("Accountant or firm name (optional)", "ชื่อนักบัญชีหรือสำนักงานบัญชี (ไม่บังคับ)"), m.name, { on: function(v){ m.name = v.trim(); save(); if (pre) pre.textContent = migMsg(u, lang() === "th"); } }));
    g.appendChild(fld(L("Their email, phone or LINE ID", "อีเมล เบอร์โทร หรือ LINE ID ของเขา"), m.contact, { on: function(v){ m.contact = v.trim(); save(); ok(); } }));
    b.appendChild(g);
    var send = btn("pill acc", L("Ask them for me", "ขอให้เลย"), function(){ m.sentAt = Date.now(); save(); paintAll(); openMig(); toast(L("Request ready for " + migWho(u) + " (test build: nothing is sent). I remind them on day 3 and day 7.", "เตรียมคำขอถึง" + whoTh(u) + "แล้ว (เวอร์ชันทดสอบ: ยังไม่ส่งจริง)\nธุระเกิร์ลจะเตือนให้ในวันที่ 3 และวันที่ 7 ค่ะ")); });
    b.appendChild(foot(btn("pill soft", L("Not now", "ไว้ก่อน"), closeGS), send)); ok();
    b.appendChild(el("p", "tnote", L("I send a short message with a secure upload link, and do the reminding. Nothing for you to prepare.", "ธุระเกิร์ลส่งข้อความสั้น ๆ พร้อมลิงก์อัปโหลดที่ปลอดภัย และติดตามให้เอง คุณไม่ต้องเตรียมอะไรค่ะ")));
    b.appendChild(migExplain(u));
    b.appendChild(migMore(u, { msg: true, pre: function(p){ pre = p; }, open: moreOpen })); return;
  }
  var days = Math.floor((Date.now() - m.sentAt) / 864e5);
  b = openGS(L("Nothing for you to do", "คุณไม่ต้องทำอะไร"), L("Waiting for " + migWho(u), "รอ" + whoTh(u).replace(/ $/, "")),
    L("Asked " + (days ? days + (days === 1 ? " day ago" : " days ago") : "today") + ". I remind them on day 3 and day 7, and tell you only if it gets stuck.", "ขอไป" + (days ? "เมื่อ " + days + " วันก่อน" : "วันนี้") + " ธุระเกิร์ลจะเตือนให้ในวันที่ 3 และวันที่ 7 และแจ้งคุณเฉพาะเมื่อเรื่องค้างนานค่ะ"));
  b.setAttribute("data-noi18n", "");
  b.appendChild(migBar(u));
  b.appendChild(migReady(u));
  var id = el("details", "mgd"); id.appendChild(el("summary", "", L("What they're sending", "รายการที่เขาจะส่งมา")));
  id.appendChild(el("p", "tnote", L("Already have some of these? Add them yourself.", "มีบางรายการอยู่แล้ว? เพิ่มเองได้เลยค่ะ"))); id.appendChild(migItems(u, true)); id.open = keep; b.appendChild(id);
  b.appendChild(foot(btn("pill soft", L("Remind them now", "เตือนตอนนี้"), function(){ m.reminded = Date.now(); save(); toast(L("Reminder ready for " + migWho(u) + " (test build: nothing is sent).", "เตรียมข้อความเตือนถึง" + whoTh(u) + "แล้ว (เวอร์ชันทดสอบ: ยังไม่ส่งจริง)")); }), btn("pill acc", L("Done", "เสร็จ"), closeGS)));
  b.appendChild(migMore(u, { open: moreOpen }));
  var tb2 = el("button", "alt", L("Test build: show me everything received", "เวอร์ชันทดสอบ: ดูตอนได้รับครบแล้ว")); tb2.type = "button";
  tb2.addEventListener("click", function(){ list.forEach(function(i){ if (!m.items[i[0]]) m.items[i[0]] = { at: Date.now(), n: "" }; }); save(); paintAll(); openMig(); });
  b.appendChild(tb2);
}
function migAlt(u){
  var m = mig(u), k = migKind(u), a = el("button", "alt"); a.type = "button";
  a.textContent = k === "firm" ? L("Accountant can't help? Use the statements I filed", "นักบัญชีช่วยไม่ได้? ใช้งบการเงินที่ยื่นแล้วแทน") : L("My accountant has them instead", "ตัวเลขอยู่กับนักบัญชีของฉันแทน");
  a.addEventListener("click", function(){ if (k === "firm"){ m.filed = true; m.sentAt = 0; } else { m.books = "firm"; } save(); paintSync(u); openMig(); });
  return a;
}

/* the balance sheet waits for confirmed starting figures, so nothing wrong is ever shown */
var bsCard0 = bsCard;
bsCard = function(u, B){
  if (migDone(u)) return bsCard0(u, B);
  var old = $("#m-bs"); if (old) old.remove();
  bsCard0(u, B);
  var c = $("#m-bs"); if (!c) return;
  var h = $(".cardh", c); c.textContent = ""; c.classList.add("bsWait"); c.setAttribute("data-noi18n", "");
  if (h){ var sub = $(".sub", h); if (sub) sub.textContent = L("Waiting for last year's numbers", "รอตัวเลขบัญชีปีที่แล้ว"); c.appendChild(h); }
  c.appendChild(el("p", "st-p", L("This shows what the company owns and owes, so it needs last year's numbers. It appears once they are checked, so you never see a wrong one. Everything else works now.", "ส่วนนี้แสดงทรัพย์สินและหนี้สินของบริษัท จึงต้องใช้ตัวเลขบัญชีปีที่แล้ว จะแสดงเมื่อตรวจเสร็จ เพื่อไม่ให้เห็นตัวเลขที่ผิด ส่วนอื่นใช้ได้หมดแล้วค่ะ")));
  var bt = btn("pill soft act", L("See progress", "ดูความคืบหน้า"), function(){ openMig(); }); bt.style.justifySelf = "start"; c.appendChild(bt);
};

/* the profile decides whether the month-end stock count is asked for */
var serviceCo0 = serviceCo;
serviceCo = function(u){ var p = u.prof; if (p && p.stock && (p.touched || p.from === (u.company && u.company.type))) return p.stock === "no"; return serviceCo0(u); };

/* ── what ThuraGirl noticed: the profile keeps learning from real bank lines ── */
function notices(u){
  var p = prof(u), out = [], tx = u.tx || [], seen = p.seen;
  function has(re, sign){ return tx.some(function(x){ return (sign > 0 ? x.a > 0 : x.a < 0) && re.test(x.t || ""); }); }
  if (!tx.length){
    if (u.path === "new" && u.reg && u.reg.submitted && !seen.preinc) out.push({ k: "preinc", t: L("Did anyone pay for things before the company existed?", "มีใครออกเงินไปก่อนที่บริษัทจะจดทะเบียนไหม"), m: L("A deposit, equipment or fees. The company owes that person, and I record it from day one.", "เช่น เงินมัดจำ อุปกรณ์ หรือค่าธรรมเนียม บริษัทเป็นหนี้คนนั้น ธุระเกิร์ลบันทึกให้ตั้งแต่วันแรก"), y: L("Yes", "มี"), n: L("No", "ไม่มี"), yes: function(){ openPreinc(); } });
    return out;
  }
  [["market", /SHOPEE|LAZADA|TIKTOK/i, "Shopee, Lazada or TikTok Shop", L("online marketplaces", "มาร์เก็ตเพลส")], ["delivery", /GRAB|LINE ?MAN|WONGNAI|FOODPANDA|ROBINHOOD/i, "a delivery app", L("delivery apps", "แอปเดลิเวอรี")]].forEach(function(c){
    if (p.where.indexOf(c[0]) < 0 && !seen[c[0]] && has(c[1], 1)) out.push({ k: c[0], t: L("Money came in from " + c[2] + ".", c[0] === "market" ? "มีเงินเข้าจาก Shopee, Lazada หรือ TikTok Shop" : "มีเงินเข้าจากแอปเดลิเวอรี"), m: L("Add " + c[3] + " as a sales channel? Their fees and payouts then get their own lines.", "เพิ่ม" + c[3] + "เป็นช่องทางขายไหม ค่าธรรมเนียมและยอดโอนจะแยกบรรทัดให้"), y: L("Add it", "เพิ่ม"), n: L("Not ours", "ไม่ใช่ของร้าน"), yes: function(){ p.where.push(c[0]); p.touched = true; } });
  });
  if (!seen.rent && !p.rent && has(/RENT|ค่าเช่า/i, -1)) out.push({ k: "rent", t: L("You pay rent every month.", "มีการจ่ายค่าเช่าทุกเดือน"), m: L("Want a reminder each month to deduct tax from it and send the landlord the certificate? (withholding tax, 50 ทวิ)", "ให้เตือนทุกเดือนเรื่องหักภาษีจากค่าเช่า และส่งหนังสือรับรองให้ผู้ให้เช่าไหม (ภาษีหัก ณ ที่จ่าย, 50 ทวิ)"), y: L("Remind me", "เตือนด้วย"), n: L("No need", "ไม่ต้อง"), yes: function(){ p.rent = true; } });
  if (!seen.staff && p.staff === "none" && has(/SALARY|PAYROLL|เงินเดือน/i, -1)) out.push({ k: "staff", t: L("It looks like you pay salaries.", "ดูเหมือนมีการจ่ายเงินเดือน"), m: L("Turn on payroll, so pay slips, tax and social security are worked out for you?", "เปิดใช้เงินเดือนไหม สลิป ภาษี และประกันสังคมจะคำนวณให้"), y: L("Turn on", "เปิดใช้"), n: L("Not yet", "ยังก่อน"), yes: function(){ p.staff = "monthly"; p.touched = true; } });
  return out;
}
function openPreinc(){
  var u = me(), p = prof(u), d = p.preinc || { who: "", amt: "" }, b = openGS(L("Before the company", "ก่อนจดทะเบียนบริษัท"), L("Paid before the company existed", "จ่ายไปก่อนมีบริษัท"), L("The company owes this back. Add the receipts later from Upload.", "บริษัทต้องคืนเงินส่วนนี้ ใบเสร็จเพิ่มทีหลังได้จากปุ่มอัปโหลด")); b.setAttribute("data-noi18n", "");
  var g = el("div", "fgrid");
  g.appendChild(fld(L("Who paid", "ใครเป็นคนจ่าย"), d.who, { on: function(v){ d.who = v.trim(); } }));
  g.appendChild(fld(L("About how much (฿)", "ประมาณเท่าไร (บาท)"), d.amt, { mode: "decimal", on: function(v, inp){ inp.value = v.replace(/[^\d.,]/g, ""); d.amt = inp.value; } }));
  b.appendChild(g);
  b.appendChild(foot(btn("pill soft", L("Cancel", "ยกเลิก"), closeGS), btn("pill acc", L("Save", "บันทึก"), function(){ if (!d.who || !(num(d.amt) > 0)){ toast(L("Add who paid and about how much.", "ใส่ชื่อคนจ่ายและยอดโดยประมาณก่อนนะคะ")); return; } p.preinc = d; p.seen.preinc = 1; save(); closeGS(); paintNotices(u); toast(L("Saved. The company owes " + d.who + " " + baht(num(d.amt)) + ".", "บันทึกแล้ว บริษัทเป็นหนี้ " + d.who + " " + baht(num(d.amt)))); })));
}
function paintNotices(u){
  u = u || me(); $$(".ntB").forEach(function(n){ n.remove(); }); if (!u || gated(u)) return;
  /* one thing at a time: while a get-started step is waiting on the owner, nothing else asks for a decision */
  var nx = syncSteps(u).filter(function(x){ return !x.on && x.k !== "sales"; })[0]; if (nx && !nx.wait) return;
  var N = notices(u).slice(0, 2), home = $("#b-home"); if (!N.length || !home) return;
  var c = el("section", "ntB"); c.setAttribute("data-noi18n", "");
  c.appendChild(el("span", "gsB-k", L("ThuraGirl noticed", "ธุระเกิร์ลสังเกตเห็น")));
  N.forEach(function(n){
    var r = el("div", "ntB-r"), t = el("div", "tx"); t.appendChild(el("b", "", n.t)); t.appendChild(el("span", "", n.m)); r.appendChild(t);
    var a = el("div", "ntB-a");
    a.appendChild(btn("pill soft", n.n, function(){ prof(u).seen[n.k] = 1; save(); paintNotices(u); }));
    a.appendChild(btn("pill acc", n.y, function(){ n.yes(); if (n.k !== "preinc"){ prof(u).seen[n.k] = 1; save(); paintNotices(u); toast(L("Done. Your profile is updated.", "เรียบร้อย อัปเดตโปรไฟล์ธุรกิจแล้วค่ะ")); } }));
    r.appendChild(a); c.appendChild(r);
  });
  var after = $(".gsB", home) || $("#b-wel");
  home.insertBefore(c, after ? after.nextSibling : home.firstChild);
}
var paintSync0 = paintSync;
paintSync = function(u){ paintSync0(u); try { paintNotices(u); } catch (e) {} };

/* ── Settings: the business profile, and how the books are kept ── */
function profCard(u, root){
  var c = card(L("About your business", "เกี่ยวกับธุรกิจของคุณ")); c.setAttribute("data-noi18n", "");
  c.appendChild(el("p", "st-p", L("Change anything that is different. Your past records stay as they are.", "ตรงไหนไม่ใช่ แตะเปลี่ยนได้เลย รายการที่บันทึกไปแล้วไม่เปลี่ยนตามค่ะ")));
  c.appendChild(pfForm(u, function(){ paintSync(u); paintLines(); }));
  var lw = el("div", "pfl"); c.appendChild(lw);
  /* only what was switched on from a "ThuraGirl noticed" card shows here: the rest is the answers above */
  function paintLines(){
    lw.textContent = ""; var p = prof(u);
    if (p.rent){ var ul = el("div", "pfl-l"); ul.appendChild(el("span", "on", L("Monthly rent tax reminder: on", "เตือนหักภาษีค่าเช่าทุกเดือน: เปิด"))); lw.appendChild(ul); }
    lw.hidden = !p.rent;
  }
  paintLines(); root.appendChild(c);
}
function booksCard(u, root){
  if (u.path !== "have") return;
  var c = card(L("Who does your accounts", "ใครทำบัญชีให้คุณ")), cn = u.setup.conn || {}, cur = cn.tgbooks ? "tg" : cn.flow ? "flow" : cn.peak ? "peak" : ""; c.setAttribute("data-noi18n", "");
  var name = cur === "flow" ? "FlowAccount" : cur === "peak" ? "PEAK" : "";
  var sw = u.bkSwitch;
  c.appendChild(el("p", "st-p", cur === "tg" ? L("ThuraGirl does them for you. Nothing to connect.", "ธุระเกิร์ลทำให้ทั้งหมด ไม่ต้องเชื่อมต่ออะไรค่ะ")
    : name ? L("Kept in your " + name + ". ThuraGirl adds everything there and checks it each night.", "เก็บใน " + name + " ของคุณ ธุระเกิร์ลบันทึกทุกรายการลงที่นั่นและตรวจทุกคืน")
    : L("Not chosen yet. ThuraGirl can do them, or connect FlowAccount or PEAK.", "ยังไม่ได้เลือก ให้ธุระเกิร์ลทำให้ หรือเชื่อมต่อ FlowAccount หรือ PEAK ก็ได้ค่ะ")));
  if (sw){
    var box = el("div", "mgx"); box.appendChild(el("span", "mgx-k", L("Switch in progress", "กำลังเปลี่ยน"))); box.appendChild(el("b", "", L("ThuraGirl keeps your books from " + migDate(sw.from), "ธุระเกิร์ลดูแลบัญชีตั้งแต่ " + migDate(sw.from))));
    box.appendChild(el("p", "", L("A full copy of your " + sw.name + " file is saved in your Files first. You can cancel " + sw.name + " any time after " + migDate(sw.end) + ". Not before.", "ธุระเกิร์ลจะเก็บสำเนาไฟล์ " + sw.name + " ทั้งหมดไว้ในเมนูไฟล์ก่อน ยกเลิก " + sw.name + " ได้ทุกเมื่อหลังวันที่ " + migDate(sw.end) + " อย่ายกเลิกก่อนนั้นนะคะ")));
    c.appendChild(box);
    var un = btn("pill soft act", L("Undo the switch", "ยกเลิกการเปลี่ยน"), function(){ delete u.bkSwitch; save(); renderSettings(); }); un.style.justifySelf = "start"; c.appendChild(un);
  } else if (name){
    var b1 = btn("pill soft act", L("Let ThuraGirl do them instead", "ให้ธุระเกิร์ลทำแทน"), function(){ openSwitch(name); }); b1.style.justifySelf = "start"; c.appendChild(b1);
  } else {
    var b2 = btn("pill soft act", cur === "tg" ? L("Use FlowAccount or PEAK instead", "ใช้ FlowAccount หรือ PEAK แทน") : L("Choose", "เลือก"), function(){ openConnect(false); }); b2.style.justifySelf = "start"; c.appendChild(b2);
  }
  root.appendChild(c);
}
function openSwitch(name){
  var u = me(), d = new Date(), end = iso(new Date(d.getFullYear(), d.getMonth() + 1, 0)), from = iso(new Date(d.getFullYear(), d.getMonth() + 1, 1));
  var b = openGS(L("Your books", "บัญชีของคุณ"), L("Move from " + name + " to ThuraGirl", "ย้ายจาก " + name + " มาให้ธุระเกิร์ลดูแล"), L("Your figures, tasks, taxes and Morning Brief stay exactly as they are.", "ตัวเลข งานที่ต้องทำ ภาษี และสรุปเช้า เหมือนเดิมทุกอย่าง")); b.setAttribute("data-noi18n", "");
  var w = el("div", "mgi");
  [[L("Switch date: " + migDate(from), "วันที่เปลี่ยน: " + migDate(from)), L("At a month end, after last night's figures matched " + name + ".", "เปลี่ยนตอนสิ้นเดือน หลังยอดของเมื่อคืนตรงกับ " + name)],
   [L("A full copy of your " + name + " file is saved first", "เก็บสำเนาไฟล์ " + name + " ทั้งหมดไว้ก่อน"), L("Ledger, reports and every document issued, kept in your Files. The law expects you to keep them for years.", "บัญชีแยกประเภท รายงาน และเอกสารที่ออกทุกฉบับ เก็บไว้ในเมนูไฟล์ กฎหมายกำหนดให้เก็บไว้หลายปี")],
   [L("Invoices and quotes are issued from ThuraGirl", "ออกใบแจ้งหนี้และใบเสนอราคาจากธุระเกิร์ล"), L("Numbering continues from your last number. Customers, products and your logo come across.", "เลขที่เอกสารต่อจากเลขล่าสุด รายชื่อลูกค้า สินค้า และโลโก้ย้ายมาด้วย")],
   [L("Cancel " + name + " any time after " + migDate(end), "ยกเลิก " + name + " ได้ทุกเมื่อหลังวันที่ " + migDate(end)), L("Not before. I tell you when it is safe.", "อย่ายกเลิกก่อนนั้น ธุระเกิร์ลจะแจ้งเมื่อปลอดภัยแล้วค่ะ")]].forEach(function(r, i){
    var x = el("div", "mgi-r num"); x.innerHTML = "<i>" + (i + 1) + "</i>"; var t = el("div", "tx"); t.appendChild(el("b", "", r[0])); t.appendChild(el("span", "", r[1])); x.appendChild(t); w.appendChild(x);
  });
  b.appendChild(w);
  b.appendChild(el("p", "tnote", L("Anything you use in " + name + " that ThuraGirl does not do yet is listed for you before the switch date, so nothing is found out afterwards.", "สิ่งที่ใช้ใน " + name + " แต่ธุระเกิร์ลยังทำไม่ได้ จะแจ้งให้ทราบก่อนวันเปลี่ยน จะได้ไม่มารู้ทีหลัง")));
  b.appendChild(foot(btn("pill soft", L("Not now", "ไว้ก่อน"), closeGS), btn("pill acc", L("Switch on " + migDate(from), "เปลี่ยนวันที่ " + migDate(from)), function(){
    u.bkSwitch = { name: name, from: from, end: end, at: Date.now() }; save(); closeGS(); if (tab === "settings") renderSettings();
    toast(L("Set. Keep " + name + " until " + migDate(end) + ".", "ตั้งค่าแล้ว ใช้ " + name + " ต่อไปจนถึง " + migDate(end) + " นะคะ")); })));
}
var companyCard0 = companyCard;
companyCard = function(u, root){ companyCard0(u, root); try { if (u.path === "have" || (u.company && u.company.type)) profCard(u, root); booksCard(u, root); } catch (e) {} };

/* ── the three screens behind the get-started card, made to be followed one small step at a time ── */
/* a company added later has its own age, so its card does not say "Reminder" on day one */
function coBorn(u){ var t = u.created || Date.now(), c = u.cur && /^c[0-9a-z]+$/.test(u.cur) ? parseInt(u.cur.slice(1), 36) : 0; return c > t && c <= Date.now() ? c : t; }

/* 1. Connect your bank: pick the bank, see where to get the file, add it */
var BANK_APP = { "K-Bank": "K PLUS, K BIZ", "SCB": "SCB EASY, SCB Business Anywhere", "Bangkok Bank": "Bualuang mBanking, Bualuang iBanking", "Krungsri": "KMA krungsri, Krungsri Biz Online", "Krungthai": "Krungthai NEXT, Krungthai Business", "ttb": "ttb touch, ttb business one" };
function upStep(n, t){ var h = el("div", "upS"); h.appendChild(el("i", "", String(n))); h.appendChild(el("b", "", t)); return h; }
var renderUpload0 = renderUpload;
renderUpload = function(){
  renderUpload0();
  var u = me(), body = $("#up-body"); if (!u || !body) return;
  var T = $("#up-t"), S = T && T.parentNode && $(".shB-sub", T.parentNode), K = T && T.parentNode && $(".shB-k", T.parentNode);
  [T, S, K].forEach(function(n){ if (n) n.setAttribute("data-noi18n", ""); });
  if (K) K.textContent = L("Your bank", "ธนาคารของคุณ");
  if (T) T.textContent = L("Connect your bank", "เชื่อมต่อบัญชีธนาคาร");
  if (S) S.textContent = L("ThuraGirl reads your bank statement to see money in and out. Three small steps.", "ธุระเกิร์ลอ่านสเตทเมนต์เพื่อดูเงินเข้าและออก ทำแค่ 3 ขั้นตอนสั้น ๆ ค่ะ");
  var drop = $(".drop", body), g = $(".fgrid", body), er = $(".ferrB", body), f = $(".shB-f", body), note = $(".tnote", body); if (!drop || !g || !f) return;
  var flds = [].slice.call(g.children), bankF = flds[0], acctF = flds[1], hasFile = !!up.file, picked = !!up.bank;
  body.textContent = ""; body.classList.add("upG");
  /* step 1 */
  body.appendChild(upStep(1, L("Which bank?", "ธนาคารไหน")));
  var chips = el("div", "pfc upBanks"); chips.setAttribute("role", "group"); chips.setAttribute("data-noi18n", "");
  BANKS.forEach(function(b){
    var c = el("button", "", b === "Other" ? L("Other", "อื่น ๆ") : b); c.type = "button"; c.setAttribute("aria-pressed", String(up.bank === b));
    c.addEventListener("click", function(){ up.bank = b; renderUpload(); }); chips.appendChild(c);
  });
  body.appendChild(chips);
  if (bankF) bankF.style.display = "none";
  if (picked || hasFile){
    /* step 2 */
    var s = migOn(u) ? migStart(u) : null, t = today(), from = s ? (s.d <= t ? s.d : t.slice(0, 8) + "01") : "";
    var s2 = upStep(2, L("Get the statement file", "ดาวน์โหลดไฟล์สเตทเมนต์")); s2.setAttribute("data-noi18n", ""); body.appendChild(s2);
    var app = BANK_APP[up.bank], how = el("div", "upH"); how.setAttribute("data-noi18n", "");
    how.appendChild(el("span", "", L("In your bank's app or business website" + (app ? " (" + app + ")" : "") + ", open Statement, choose " + (from ? migDate(from) + " to today" : "the dates you want") + ", and save it as Excel or CSV.",
      "ในแอปหรือเว็บไซต์ธุรกิจของธนาคาร" + (app ? " (" + app + ")" : "") + " เปิดเมนูรายการเดินบัญชี (Statement) เลือกช่วง" + (from ? "ตั้งแต่ " + migDate(from) + " ถึงวันนี้" : "วันที่ที่ต้องการ") + " แล้วบันทึกเป็นไฟล์ Excel หรือ CSV")));
    if (from) how.appendChild(el("small", "", L("Have the 12 months before too? Add them later and ThuraGirl learns your regular bills faster. Optional.", "มีย้อนหลังอีก 12 เดือนไหม เพิ่มทีหลังได้ ธุระเกิร์ลจะรู้จักบิลประจำของคุณเร็วขึ้น ไม่บังคับค่ะ")));
    body.appendChild(how);
    /* step 3 */
    var s3 = upStep(3, L("Add it here", "เพิ่มไฟล์ที่นี่")); s3.setAttribute("data-noi18n", ""); body.appendChild(s3);
    body.appendChild(drop);
    if (acctF && !up.parsed) acctF.style.display = "none";
    if (flds.length > 2 || up.parsed) body.appendChild(g); else { g.style.display = "none"; body.appendChild(g); }
    if (er) body.appendChild(er);
  }
  body.appendChild(f);
  var samp = $(".pill.soft", f), okb = $(".pill.acc", f);
  if (samp){ samp.setAttribute("data-noi18n", ""); samp.textContent = L("Try a sample file", "ลองใช้ไฟล์ตัวอย่าง"); }
  if (okb){ okb.setAttribute("data-noi18n", ""); okb.textContent = L("Done", "เสร็จ"); if (!picked && !hasFile) okb.style.display = "none"; }
  if (note){ note.setAttribute("data-noi18n", ""); note.textContent = L("Test build: the file is read in your browser and is not sent anywhere. PDF statements are not read yet.", "เวอร์ชันทดสอบ: ไฟล์ถูกอ่านในเบราว์เซอร์ของคุณ ไม่ได้ส่งไปที่ใด และยังอ่านสเตทเมนต์แบบ PDF ไม่ได้ค่ะ"); body.appendChild(note); }
};

/* 2. Company setup: one plain question and one photo. Connections are their own steps on the card.
   VAT is not asked here: it is asked once at sign-up (vatStep above), and an owner who was not sure is never asked again. */
var setupLeft0 = setupLeft;
setupLeft = function(u){ return u.path === "have" ? (u.setup.sso ? 0 : 1) + (u.setup.verify ? 0 : 1) : setupLeft0(u); };
/* ThuraGirl answers what she can herself: social security from what the owner said about staff */
var setupAsk = false, calmNote = true;
function setupGuess(u){ var st = prof(u).staff; return { sso: st === "none" ? "No" : st ? "Yes" : "" }; }
function vatRow(u, again){ return qrow(L("Is the company registered for VAT? (ภ.พ.20)", "บริษัทจดทะเบียน VAT แล้วใช่ไหม (ภ.พ.20)"), u.setup.vat === "Check" || !u.setup.vat ? L("ThuraGirl is checking this for you.", "ธุระเกิร์ลกำลังตรวจให้ค่ะ") : L("Yes if your receipts show 7% VAT.", "ถ้าใบเสร็จของคุณมี VAT 7% แสดงว่าจดแล้ว"), ["Yes", "No"], u.setup.vat, function(v){ u.setup.vat = v; delete u.setup.vatPlan; save(); again(); }); }
function ssoRow(u, again){ return qrow(L("Do you pay social security for staff? (SSO)", "จ่ายประกันสังคมให้พนักงานอยู่ใช่ไหม (สปส.)"), u.setup.sso === "Check" ? L("ThuraGirl is checking this for you.", "ธุระเกิร์ลกำลังตรวจให้ค่ะ") : L("Yes if you have staff on a salary.", "ถ้ามีพนักงานประจำ ปกติคือจ่ายอยู่"), ["Yes", "No"], u.setup.sso, function(v){ u.setup.sso = v; save(); again(); }); }
function setupRows(rows){ var r = el("div", "ob-rows"); rows.forEach(function(x){ r.appendChild(x); }); techSmall(r); $$(".tx", r).forEach(function(t){ t.setAttribute("data-noi18n", ""); }); return r; }
/* Settings keeps both answers, so the owner can correct one. Plain words, the official name in small brackets */
vatRows = function(u, again){ return setupRows([vatRow(u, again), ssoRow(u, again)]); };
var renderSetup0 = renderSetup;
renderSetup = function(){
  var u = me(); if (!u || u.path !== "have") return renderSetup0();
  var b = $("#st-body"), again = function(){ renderSetup(); paintSetup(); setCount(); paintSync(u); }; b.textContent = "";
  var n = setupLeft(u), sub = $("#st-sub"); sub.setAttribute("data-noi18n", "");
  var answered = !!u.setup.sso, g = setupGuess(u), found = !answered && g.sso && !setupAsk;
  sub.textContent = !n ? L("All done. You can change these in Settings.", "เรียบร้อยแล้ว เปลี่ยนได้ในการตั้งค่าค่ะ")
    : found ? L("I checked what I could. Confirm it and add your company certificate, then your company is set.", "ธุระเกิร์ลตรวจให้แล้วเท่าที่ทำได้ ยืนยันข้อมูล แล้วเพิ่มหนังสือรับรองบริษัท บริษัทของคุณก็พร้อมค่ะ")
    : n === 1 ? L("One quick thing, then your company is set.", "อีกแค่เรื่องเดียวสั้น ๆ บริษัทของคุณก็พร้อมค่ะ") : L("Two quick things, then your company is set.", "อีกแค่ 2 เรื่องสั้น ๆ บริษัทของคุณก็พร้อมค่ะ");
  var s1 = stSec(found ? L("What ThuraGirl found", "สิ่งที่ธุระเกิร์ลตรวจพบ") : L("Staff", "พนักงาน"), "", answered);
  if (found){
    var w = el("div", "mgi stF"); w.setAttribute("data-noi18n", "");
    [[g.sso === "Yes" ? L("You pay social security for your staff (SSO)", "บริษัทจ่ายประกันสังคมให้พนักงาน (สปส.)") : L("No social security to pay yet (SSO)", "ยังไม่ต้องจ่ายประกันสังคม (สปส.)"), g.sso === "Yes" ? L("Because you told me you have staff.", "เพราะคุณบอกว่ามีพนักงาน") : L("Because you told me you have no staff.", "เพราะคุณบอกว่าไม่มีพนักงาน")]].forEach(function(x){
      var r0 = el("div", "mgi-r num"); r0.innerHTML = '<i><svg class="i"><use href="#i-check"/></svg></i>'; var t = el("div", "tx"); t.appendChild(el("b", "", x[0])); t.appendChild(el("span", "", x[1])); r0.appendChild(t); w.appendChild(r0);
    });
    s1.appendChild(techSmall(w));
    var ok = btn("pill acc stF-ok", L("Yes, that's right", "ใช่ ถูกต้อง"), function(){ u.setup.sso = g.sso; save(); again(); });
    var no = el("button", "alt stF-no", L("Something is different", "มีบางอย่างไม่ตรง")); no.type = "button"; no.addEventListener("click", function(){ setupAsk = true; again(); });
    var acts = el("div", "stF-a"); acts.setAttribute("data-noi18n", ""); acts.appendChild(ok); acts.appendChild(no); s1.appendChild(acts);
  } else {
    s1.appendChild(setupRows([ssoRow(u, again)]));
    if (!answered){
      var ns = el("button", "alt stF-no", L("Not sure? Leave it to ThuraGirl. I check and tell you.", "ไม่แน่ใจใช่ไหม ปล่อยให้ธุระเกิร์ลตรวจให้ แล้วจะแจ้งผลค่ะ")); ns.type = "button"; ns.setAttribute("data-noi18n", "");
      ns.addEventListener("click", function(){ u.setup.sso = u.setup.sso || g.sso || "Check"; save(); again(); toast(L("Left with me. I check and tell you.", "ธุระเกิร์ลรับไปตรวจให้ แล้วจะแจ้งผลนะคะ")); });
      s1.appendChild(ns);
    }
  }
  b.appendChild(s1);
  /* Chet, 30 Nov: the original certificate wording was already good. Kept as it was. */
  var s3 = stSec("Verify your company", "", !!u.setup.verify), vb = verifyBlock(u, again);
  while (vb.firstChild) s3.appendChild(vb.firstChild);
  b.appendChild(s3);
};

/* 3. Apps: each step shows only the apps that belong to it */
var connFocus = null, connList0 = connList;
connList = function(u, again, compact){
  var w = connList0(u, again, compact); if (!connFocus) return w;
  var secs = $$(".apps-g", w), off = gated(u) ? 1 : 0;
  secs.forEach(function(s, i){ if (connFocus.indexOf(i + off) < 0) s.remove(); });
  return w;
};
function openApps(kind){
  var u = me(), k = u.mig && u.mig.books, nm = k === "flow" ? "FlowAccount" : k === "peak" ? "PEAK" : "", p = prof(u);
  var groups = kind === "books" ? [1] : (p.where.indexOf("shop") < 0 && (p.where.indexOf("delivery") >= 0 || p.where.indexOf("market") >= 0) ? [3] : p.where.length && p.where.indexOf("delivery") < 0 && p.where.indexOf("market") < 0 ? [2] : [2, 3]);
  var b = kind === "books"
    ? openGS(L("Your accounts", "บัญชีของคุณ"), nm ? L("Connect " + nm, "เชื่อมต่อ " + nm) : L("Who does your accounts?", "ใครทำบัญชีให้คุณ"), nm ? L("ThuraGirl adds everything to your " + nm + " for you.", "ธุระเกิร์ลบันทึกทุกรายการลง " + nm + " ของคุณให้เอง") : L("Let ThuraGirl do them, or connect the app you already use.", "ให้ธุระเกิร์ลทำให้ หรือเชื่อมต่อโปรแกรมที่ใช้อยู่"))
    : openGS(L("Optional", "ไม่บังคับ"), L("Add your sales apps", "เพิ่มแอปขาย"), L("Tap the ones you sell through. ThuraGirl reads your sales and their fees from them.", "แตะแอปที่คุณใช้ขาย ธุระเกิร์ลจะอ่านยอดขายและค่าธรรมเนียมจากแอปให้"));
  var holder = el("div"); b.appendChild(holder);
  var paint = function(){ holder.textContent = ""; connFocus = groups; try { holder.appendChild(connList(u, paint, true)); } finally { connFocus = null; } };
  paint();
  b.appendChild(foot(btn("pill acc", L("Done", "เสร็จ"), function(){ closeGS(); refresh(); })));
  var all = el("button", "alt", kind === "books" ? L("See every app", "ดูแอปทั้งหมด") : L("Mine is not here. See every app", "ไม่มีแอปของฉัน ดูแอปทั้งหมด")); all.type = "button"; all.setAttribute("data-noi18n", "");
  all.addEventListener("click", function(){ openConnect(false); }); b.appendChild(all);
}
/* the "Sync your books" step speaks to what the owner said at sign-up */
function booksHint(u){
  var k = u.mig && u.mig.books;
  return k === "flow" || k === "peak" ? L("So everything stays in step with it", "ให้ข้อมูลตรงกันตลอด")
    : L("ThuraGirl does it, or connect FlowAccount or PEAK", "ให้ธุระเกิร์ลทำให้ หรือเชื่อมต่อ FlowAccount หรือ PEAK");
}
/* the accounts row, named for what the owner said at sign-up. Hidden when ThuraGirl took it on by default. */
function booksRow(u, on){
  var k = u.mig && u.mig.books, nm = k === "flow" ? "FlowAccount" : k === "peak" ? "PEAK" : "";
  if (on && u.mig && u.mig.autoBooks) return null;
  return { k: "books", on: on, ic: "i-doc", t: nm ? L("Connect " + nm, "เชื่อมต่อ " + nm) : L("Choose who does your accounts", "เลือกว่าใครทำบัญชี"), m: booksHint(u), b: nm ? L("Connect", "เชื่อมต่อ") : L("Choose", "เลือก"), fn: function(){ openApps("books"); } };
}
/* company setup (VAT, social security, verification) is a step in the same card, so Home has one action card, not three */
function setupRow(u){
  if (u.path !== "have") return null;
  var n = setupLeft(u);
  return { k: "setup", on: n === 0, ic: "i-set", t: L("Finish setting up your company", "ตั้งค่าบริษัทให้เสร็จ"), m: n === 1 ? L("1 quick thing left", "เหลืออีก 1 เรื่องสั้น ๆ") : L(n + " quick things left", "เหลืออีก " + n + " เรื่องสั้น ๆ"), b: L("Set up", "ตั้งค่า"), fn: function(){ openSetup(); } };
}
function oneCard(u){ return !!u && !gated(u) && !syncDone(u); }
/* while the get-started card is on Home it is the only call to action: the welcome strip, the welcome block and the Needs you setup row all step aside */
var paintSetup0 = paintSetup;
paintSetup = function(){
  paintSetup0();
  var u = me(), on = oneCard(u), home = $("#b-home"); if (!home) return;
  home.classList.toggle("onecard", on); home.classList.toggle("onecard-empty", on && !u.hasData);
  if (gated(u)){ var wg = $("#b-wel-go"); if (wg) wg.hidden = true; }
  if (on){ var row = $("#b-setuprow"); if (row) row.hidden = true; $("#b-wel").hidden = true; if (u.welcome){ u.welcome = false; save(); } }
};
var paintSync1 = paintSync;
paintSync = function(u){ u = u || me(); paintSync1(u); if (!u) return; var was = $("#b-home") && $("#b-home").classList.contains("onecard"); paintSetup(); if (was !== oneCard(u)){ try { setCount(); } catch (e) {} } };
/* no pop-up right after sign-up while the get-started card is on Home: it asks the same thing */
var maybeConnect0 = maybeConnect;
maybeConnect = function(u){ if (u && u.justIn && !gated(u) && !syncDone(u)){ delete u.justIn; save(); return; } maybeConnect0(u); };

/* ── Settings > Company: long cards fold to one line that opens on tap ── */
var SETFOLD = {};
function foldCard(c, key, sub){
  var h = c.querySelector("h2"); if (!h) return;
  var open = !!SETFOLD[key], hb = el("button", "ct-head"), ht = el("div", "ct-ht"), body = el("div", "setfold");
  hb.type = "button"; hb.setAttribute("aria-expanded", String(open));
  while (h.nextSibling) body.appendChild(h.nextSibling);
  ht.appendChild(h); var sb = el("div", "sub", sub); sb.setAttribute("data-noi18n", ""); ht.appendChild(sb);
  hb.appendChild(ht); hb.insertAdjacentHTML("beforeend", '<svg class="i ct-chev"><use href="#i-chev"/></svg>');
  c.appendChild(hb); c.appendChild(body); c.classList.add("ctB", "setF"); c.classList.toggle("open", open); body.hidden = !open;
  hb.addEventListener("click", function(){ open = SETFOLD[key] = !open; hb.setAttribute("aria-expanded", String(open)); c.classList.toggle("open", open); body.hidden = !open; });
}
var profCard1 = profCard;
profCard = function(u, root){
  profCard1(u, root); var c = root.lastElementChild, p = prof(u);
  var w = PF_WHERE.filter(function(x){ return (p.where || []).indexOf(x[0]) >= 0; }).map(function(x){ return L(x[1], x[2]); });
  foldCard(c, "prof", w.length ? w.join(" · ") : L("Tap to see or change your answers", "แตะเพื่อดูหรือเปลี่ยนคำตอบ"));
};
var recordsCard0 = recordsCard;
recordsCard = function(u, root){
  recordsCard0(u, root); var c = root.lastElementChild, R = u.path === "new" ? null : u.records;
  /* stays open while there is something to do: nothing pulled yet, or lines still to confirm */
  if (c) dbdPlain(c);
  if (!c || !R || R.miss || !R.ok) return;
  var d = (R.directors || []).length, h = (R.holders || []).length;
  foldCard(c, "recs", L(d + (d === 1 ? " director" : " directors") + " · " + h + (h === 1 ? " shareholder" : " shareholders"), "กรรมการ " + d + " คน · ผู้ถือหุ้น " + h + " คน"));
};

/* English: owners see the department's name first, "DBD" after it in brackets. Buttons stay short. (Thai already says the department's Thai name.) */
function dbdPlain(root){
  if (L("e", "t") !== "e") return;
  var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, list = [];
  while ((n = w.nextNode())) if (/\bDBD\b/.test(n.nodeValue) && !/\(DBD\)/.test(n.nodeValue)) list.push(n);
  list.forEach(function(n){
    var inBtn = n.parentNode.closest && n.parentNode.closest("button");
    if (inBtn){ n.nodeValue = n.nodeValue.replace(/ from DBD\b/, ""); inBtn.setAttribute("data-noi18n", ""); return; }
    var p = n.parentNode; if (p && p.setAttribute) p.setAttribute("data-noi18n", "");
    n.nodeValue = n.nodeValue.replace(/\bDBD\b/, "the Department of Business Development (DBD)").replace(/^the D/, "The D");
  });
}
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
  TH["Connections"] = "การเชื่อมต่อ"; TH["Connect your apps"] = "เชื่อมต่อแอปของคุณ"; TH["Connected"] = "เชื่อมต่อแล้ว";
  TH["Directors, shareholders, capital and signing rules. I pull them from DBD with your tax ID, and you check them."] = "กรรมการ ผู้ถือหุ้น ทุนจดทะเบียน และอำนาจลงนาม ธุระเกิร์ลดึงจากกรมพัฒน์ฯ ด้วยเลขผู้เสียภาษี แล้วให้คุณตรวจค่ะ";
  TH["Pull my records from DBD"] = "ดึงข้อมูลจากกรมพัฒน์ฯ";
  TH["Test build: only the demo tax ID 0105561023456 returns records. The live app asks DBD for every company."] = "เวอร์ชันทดสอบ: มีข้อมูลเฉพาะเลขผู้เสียภาษีตัวอย่าง 0105561023456 แอปจริงจะดึงจากกรมพัฒน์ฯ ได้ทุกบริษัท";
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

/* Keyboard: Tab stays inside an open sheet instead of wandering to the page behind it */
document.addEventListener("keydown", function(e){
  if (e.key !== "Tab") return;
  var open = $$(".shB, .kyc").filter(function(d){ return !d.hidden && getComputedStyle(d).display !== "none"; });
  if (!open.length) return;
  var d = open[open.length - 1];
  var f = $$('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])', d).filter(function(x){ return x.offsetParent !== null; });
  if (!f.length) return;
  var first = f[0], last = f[f.length - 1], a = document.activeElement;
  if (!d.contains(a)){ e.preventDefault(); (e.shiftKey ? last : first).focus(); }
  else if (e.shiftKey && a === first){ e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && a === last){ e.preventDefault(); first.focus(); }
});

/* Each page names itself in the browser tab and to screen readers */
function pageTitle(){
  if (!/\/dashboard\//.test(location.pathname)) return;
  var h = (location.hash || "").replace(/^#\/?/, "").split("/")[0];
  var N = { "": ["Home", "หน้าหลัก"], money: ["Finance", "การเงิน"], brief: ["Morning Brief", "สรุปยามเช้า"], team: ["Team and payroll", "ทีมและเงินเดือน"], settings: ["Settings", "ตั้งค่า"], register: ["Register your company", "จดทะเบียนบริษัท"] }[h];
  if (N) document.title = L(N[0], N[1]) + " · ThuraGirl";
}
window.addEventListener("hashchange", function(){ setTimeout(pageTitle, 0); });
setTimeout(pageTitle, 0);

/* Chat: everyday owner questions the test build used to miss or answer with the wrong topic
   (VAT asked, bills answered; social security "not found"; "what is PND.1"; "what do I do today"). */
var GLOSS = [
  [/pnd\.? ?1\b|ภ\.?ง\.?ด\.? ?1(?!\d)|salary tax|ภาษีเงินเดือน/, "Salary tax (PND.1) is the income tax you hold back from staff pay each month and send to the Revenue Department by the 15th of the next month. I work it out in each pay run and your CPA partner files it.", "ภาษีเงินเดือน (ภ.ง.ด.1) คือภาษีเงินได้ที่บริษัทหักจากเงินเดือนพนักงานทุกเดือน แล้วนำส่งกรมสรรพากรภายในวันที่ 15 ของเดือนถัดไป ธุระเกิร์ลคำนวณให้ในรอบจ่ายเงินเดือน และผู้สอบบัญชียื่นให้ค่ะ"],
  [/pnd\.? ?(3|53)\b|ภ\.?ง\.?ด\.? ?(3|53)|withholding|หัก ณ ที่จ่าย/, "Withholding tax (PND.3 / PND.53) is a small part of a payment, such as 5% of rent or 3% of a service fee, that you keep back when you pay a supplier and send to the Revenue Department by the 15th of the next month. The supplier gets a certificate and uses it as tax already paid.", "ภาษีหัก ณ ที่จ่าย (ภ.ง.ด.3 / ภ.ง.ด.53) คือเงินส่วนหนึ่งที่บริษัทหักไว้เมื่อจ่ายค่าเช่าหรือค่าบริการ เช่น ค่าเช่า 5% ค่าบริการ 3% แล้วนำส่งกรมสรรพากรภายในวันที่ 15 ของเดือนถัดไป ผู้รับเงินได้หนังสือรับรองไว้ใช้เป็นภาษีที่จ่ายแล้วค่ะ"],
  [/pp\.? ?30|ภ\.?พ\.? ?30|\bvat\b|ภาษีมูลค่าเพิ่ม/, "VAT (PP.30) is the 7% you add to your sales, minus the 7% you paid on purchases with a full tax invoice. The difference goes to the Revenue Department each month, by the 23rd when filed online.", "ภาษีมูลค่าเพิ่ม (ภ.พ.30) คือ VAT 7% ที่เก็บจากยอดขาย หักด้วย VAT 7% ที่จ่ายไปตอนซื้อของซึ่งมีใบกำกับภาษีเต็มรูป ส่วนต่างนำส่งกรมสรรพากรทุกเดือน ภายในวันที่ 23 เมื่อยื่นออนไลน์ค่ะ"],
  [/social security|\bsso\b|ประกันสังคม/, "Social security is 5% of each employee's pay, up to a monthly cap, taken from their pay, and the company adds the same amount. Both parts go to the Social Security Office by the 15th of the next month.", "ประกันสังคมคือเงินสมทบ 5% ของค่าจ้างพนักงานแต่ละคน (มีเพดานต่อเดือน) หักจากเงินเดือน และบริษัทสมทบเพิ่มในจำนวนเท่ากัน นำส่งสำนักงานประกันสังคมภายในวันที่ 15 ของเดือนถัดไปค่ะ"],
  [/provident fund|กองทุนสำรองเลี้ยงชีพ/, "A provident fund is a savings plan for staff. The employee puts in part of their pay each month and the company adds its share. It is optional for the company.", "กองทุนสำรองเลี้ยงชีพคือเงินออมของพนักงาน พนักงานสะสมจากเงินเดือนทุกเดือน และบริษัทสมทบเพิ่มให้ บริษัทเลือกได้ว่าจะมีหรือไม่มีค่ะ"],
  [/pnd\.? ?5[01]|ภ\.?ง\.?ด\.? ?5[01]|company (income )?tax|corporate tax|ภาษีนิติบุคคล|ภาษีเงินได้นิติบุคคล/, "Company income tax (PND.50) is the yearly tax on the company's profit, due within 150 days after the year ends. A half-year estimate (PND.51) is due by the end of August. Your CPA partner prepares both.", "ภาษีเงินได้นิติบุคคล (ภ.ง.ด.50) คือภาษีประจำปีจากกำไรของบริษัท ยื่นภายใน 150 วันหลังสิ้นปีบัญชี และมีประมาณการครึ่งปี (ภ.ง.ด.51) ยื่นภายในสิ้นเดือนสิงหาคม ผู้สอบบัญชีจัดทำให้ทั้งสองแบบค่ะ"]
];
brain = (function(orig){
  function fl(u, k){ try { var B = books(u); return taxFilings(u, B).list.filter(function(f){ return f.k === k && f.st !== "paid"; })[0]; } catch (e) { return null; } }
  function dueTx(d){ return L(nice(d), dmy(d)); }
  function pre(q){
    var u = me(), t = q.toLowerCase(), B = books(u); if (!u) return null;
    var what = /what is|what's|what are|what does|explain|meaning of|คืออะไร|หมายถึง|อธิบาย|คือ(ภาษี)?อะไร/.test(t);
    if (what){ for (var i = 0; i < GLOSS.length; i++) if (GLOSS[i][0].test(t)) return L(GLOSS[i][1], GLOSS[i][2]); }
    if (!B) return null;
    var th = /[฀-๿]/.test(q);
    if (/ใครค้าง|ลูกค้าค้าง|ค้างรับ|ใครยังไม่จ่าย/.test(t)) return orig("who owes me");
    if (/(ต้นทุน|ค่าใช้จ่าย|รายจ่าย).*(สูง|มาก|เยอะ|ใหญ่)|เงินไปไหน|จ่ายอะไรไป/.test(t)) return orig("where did the money go");
    if (/\bvat\b|pp\.? ?30|ภาษีมูลค่าเพิ่ม|ภ\.?พ\.? ?30/.test(t) && !/set aside|กันเงิน/.test(t)){
      if (u.setup && u.setup.vat === "No") return L("Your company is not registered for VAT, so there is none to pay.", "บริษัทยังไม่ได้จดทะเบียน VAT จึงไม่มียอดต้องจ่ายค่ะ");
      var v = fl(u, "vat"); if (v) return L("VAT for " + v.month + " is " + baht(v.amt) + " so far: " + baht(v.out) + " on your sales minus " + baht(v.in) + " on your purchases. It is due on " + dueTx(v.due) + ". The figure moves until the month closes.",
        "VAT เดือน" + monTx(v.month) + " ถึงตอนนี้ " + baht(v.amt) + " มาจากภาษีขาย " + baht(v.out) + " หักภาษีซื้อ " + baht(v.in) + " ครบกำหนดจ่าย " + dueTx(v.due) + " ตัวเลขยังเปลี่ยนได้จนกว่าจะปิดเดือนค่ะ");
    }
    if (/social security|\bsso\b|ประกันสังคม/.test(t)){
      var s = fl(u, "sso"); if (s) return L("Social security for " + s.month + " is " + baht(s.amt) + ": half comes out of staff pay and the company adds the same. It is due on " + dueTx(s.due) + ".",
        "ประกันสังคมเดือน" + monTx(s.month) + " " + baht(s.amt) + " ครึ่งหนึ่งหักจากเงินเดือนพนักงาน อีกครึ่งบริษัทสมทบ ครบกำหนดจ่าย " + dueTx(s.due) + " ค่ะ");
    }
    if (/salary tax|pnd\.? ?1\b|ภาษีเงินเดือน|ภ\.?ง\.?ด\.? ?1(?!\d)/.test(t)){
      var p1 = fl(u, "pnd1"); if (p1) return L("Salary tax for " + p1.month + " is " + baht(p1.amt) + ", held back from staff pay. It is due on " + dueTx(p1.due) + ".", "ภาษีเงินเดือนเดือน" + monTx(p1.month) + " " + baht(p1.amt) + " หักจากเงินเดือนพนักงานแล้ว ครบกำหนดจ่าย " + dueTx(p1.due) + " ค่ะ");
    }
    if (/payroll|pay day|payday|when.*(pay|salar)|salar(y|ies).*(when|how much)|เงินเดือน.*(วันไหน|เมื่อไหร่|เท่าไหร่|เท่าไร)|วันจ่ายเงินเดือน|จ่ายเงินเดือน/.test(t) && (u.team || []).length){
      var R = payRun(u), A = day(today()), pd = hrPayDate(u, A.getFullYear(), A.getMonth()), n = R.rows.length;
      if (!hrPayConfirmed(u)) return hrPayLabel(u, pd);
      return hrPayLabel(u, pd) + L(". This month's payroll is " + baht(R.net) + " to " + n + (n === 1 ? " person" : " people") + ", after " + baht(R.sso) + " social security and " + baht(R.tax) + " salary tax. Total pay before deductions is " + baht(R.gross) + ". Open Team and payroll to review and approve it.",
        " เดือนนี้จ่ายสุทธิ " + baht(R.net) + " ให้พนักงาน " + n + " คน หลังหักประกันสังคม " + baht(R.sso) + " และภาษีเงินเดือน " + baht(R.tax) + " รวมค่าจ้างก่อนหัก " + baht(R.gross) + " ตรวจและอนุมัติได้ที่หน้าทีมและเงินเดือนค่ะ");
    }
    if (/to file|file anything|filing|deadline|due.*tax|tax.*due|ต้องยื่น|ยื่นภาษี|ยื่นอะไร|กำหนดยื่น|ภาษี.*ครบกำหนด/.test(t)){
      var fs = taxFilings(u, B).list.filter(function(f){ return f.st !== "paid" && f.k !== "pnd50"; }).sort(function(a, b){ return a.due < b.due ? -1 : 1; }).slice(0, 4);
      if (fs.length) return L("You do not file anything yourself. Your CPA partner files these for you, and I ask you to approve and pay: " + fs.map(function(f){ return f.name + " " + baht(f.amt) + " (due " + nice(f.due) + ")"; }).join(", ") + ". See each one under Taxes in Finance.",
        "ไม่ต้องยื่นเองค่ะ ผู้สอบบัญชียื่นให้ ธุระเกิร์ลจะแจ้งให้อนุมัติและจ่าย: " + fs.map(function(f){ return (TAX_TH[f.name] || f.name) + " " + baht(f.amt) + " (ครบกำหนด " + dmy(f.due) + ")"; }).join(", ") + " ดูแต่ละรายการได้ที่หัวข้อภาษีในหน้าการเงินค่ะ");
    }
    if (/what (should|do) i (need to )?do|to-?do|what needs|need(s)? me|anything (for me|i need)|ต้องทำอะไร|มีอะไรต้องทำ|มีอะไรรอ/.test(t)){
      var ts = tasks(u).slice(0, 3), all = tasks(u).length + laterBills(u).length + (B.pack && !(u.done || {})["rev:" + B.pack.key] ? 1 : 0);
      if (!ts.length) return L("Nothing needs you right now. Everything is up to date.", "ตอนนี้ไม่มีเรื่องที่ต้องทำค่ะ ทุกอย่างเรียบร้อย");
      return L((all === 1 ? "One thing needs you" : all + " things need you") + ". Start with: " + ts.map(function(x){ return x.t; }).join("; ") + ". They are all under Needs you on Home.",
        "มี " + all + " เรื่องที่รอคุณอยู่ เริ่มจาก: " + ts.map(function(x){ return T(x.t); }).join("; ") + " ดูทั้งหมดได้ที่หัวข้อ \"รอคุณอยู่\" ในหน้าหลักค่ะ");
    }
    var hire = /afford|can i hire|should i hire|จ้าง.*(ไหว|ได้ไหม|เพิ่ม)|ไหวไหม/.test(t), amt = (t.replace(/,/g, "").match(/(\d{4,7})/) || [])[1];
    if (hire && amt){
      amt = +amt; var sso = u.setup && u.setup.sso === "No" ? 0 : Math.min(Math.round(amt * 0.05), 875), cost = amt + sso, F = B.fin.mtd, kept = F.rev - F.exp, after = kept - cost, mo = F.exp ? B.cash / F.exp : 0;
      return L("A new hire at " + baht(amt) + " a month costs the company about " + baht(cost) + " with social security. Profit this month so far is " + baht(kept) + ", so it would be about " + baht(after) + " after that pay. " + (after > 0 ? "The business can carry it" : "It would turn this month into a loss") + ", and cash of " + baht(B.cash) + " covers about " + mo.toFixed(1) + " months of costs. This is a guide from this month's figures, not a forecast.",
        "จ้างเพิ่มที่เดือนละ " + baht(amt) + " บริษัทมีต้นทุนราว " + baht(cost) + " รวมประกันสังคมส่วนของบริษัท กำไรเดือนนี้ถึงตอนนี้ " + baht(kept) + " หลังจ่ายค่าจ้างนี้จะเหลือราว " + baht(after) + " " + (after > 0 ? "ธุรกิจรับไหว" : "เดือนนี้จะกลายเป็นขาดทุน") + " และเงินสด " + baht(B.cash) + " รองรับค่าใช้จ่ายได้ราว " + mo.toFixed(1) + " เดือน ตัวเลขนี้เป็นแนวทางจากเดือนนี้ ยังไม่ใช่ประมาณการล่วงหน้าค่ะ");
    }
    if (/why.*(profit|margin)|profit.*(down|up|drop|fell|lower|higher)|ทำไมกำไร|กำไร.*(ลด|เพิ่ม|ตก|น้อยลง)/.test(t)){
      var F2 = B.fin.mtd, A2 = day(B.asOf), pa = iso(new Date(A2.getFullYear(), A2.getMonth() - 1, 1)), pe = iso(new Date(A2.getFullYear(), A2.getMonth() - 1, A2.getDate()));
      var cur = span(u, F2.from, B.asOf), prv = span(u, pa, pe), keys = {}; Object.keys(cur.cats).concat(Object.keys(prv.cats)).forEach(function(c){ keys[c] = 1; });
      var ds = Object.keys(keys).map(function(c){ var d = (cur.cats[c] || 0) - (prv.cats[c] || 0); return { c: c, d: d, hit: isIncCat(c) ? d : -d }; }).filter(function(x){ return Math.abs(x.d) >= 1; });
      var dk = cur.kept - prv.kept, down = dk < 0; ds.sort(function(a, b){ return down ? a.hit - b.hit : b.hit - a.hit; }); ds = ds.filter(function(x){ return down ? x.hit < 0 : x.hit > 0; }).slice(0, 3);
      if (!prv.n) return null;
      return L("Profit is " + baht(cur.kept) + " this month so far, " + (down ? "down " : "up ") + baht(Math.abs(dk)) + " on the same days last month. The main reasons: " + ds.map(function(x){ return x.c.toLowerCase() + " " + (x.d > 0 ? "up " : "down ") + baht(Math.abs(x.d)); }).join(", ") + ".",
        "กำไรเดือนนี้ถึงตอนนี้ " + baht(cur.kept) + " " + (down ? "ลดลง " : "เพิ่มขึ้น ") + baht(Math.abs(dk)) + " เทียบกับช่วงวันเดียวกันของเดือนก่อน สาเหตุหลัก: " + ds.map(function(x){ return T(x.c) + " " + (x.d > 0 ? "เพิ่มขึ้น " : "ลดลง ") + baht(Math.abs(x.d)); }).join(", ") + " ค่ะ");
    }
    return null;
  }
  return function(q){ var a = null; try { a = pre(q); } catch (e) { a = null; } return a || orig(q); };
})(brain);

/* English: the department is named in full before its short form (Chet: plain words first, code in brackets) */
TH["I register one for you with the Department of Business Development (DBD). Free on the annual plan."] = "ธุระเกิร์ลจดทะเบียนกับกรมพัฒน์ฯ ให้ ฟรีเมื่อสมัครแบบรายปี";
TH["They tell me which papers the Department of Business Development (DBD) will ask for. You add the papers later, from inside the app."] = "คำตอบจะบอกว่า DBD ต้องใช้เอกสารอะไร คุณค่อยเพิ่มเอกสารภายหลังในแอปได้";
TH["Directors and shareholders from the Department of Business Development (DBD)"] = "กรรมการและผู้ถือหุ้นจากกรมพัฒน์ฯ";
TH["The Department of Business Development (DBD) didn't find them. Add them in Settings"] = "กรมพัฒน์ฯ ไม่พบข้อมูล เพิ่มเองได้ในตั้งค่า";
TH["I check everything and reserve the name with the Department of Business Development (DBD). A name holds for 30 days."] = "ธุระเกิร์ลตรวจทุกอย่างและจองชื่อกับ DBD ชื่อที่จองมีอายุ 30 วัน";
TH["Your application is in. In the real app I file it with the Department of Business Development (DBD) and keep you posted here. This test build sends nothing."] = "ส่งคำขอแล้วค่ะ ในแอปจริงธุระเกิร์ลจะยื่นกับกรมพัฒน์ฯ และแจ้งความคืบหน้าที่นี่ เวอร์ชันทดสอบนี้ยังไม่ส่งข้อมูลจริง";

/* The sample restaurant is rebuilt each day, so its figures always run up to yesterday and agree with each other.
   An older saved copy kept stale dates and totals. Language, theme and nickname are kept. */
startDemo = (function(orig){
  return function(){
    var email = "demo@thuragirl.test", u = db.users[email], keep = null;
    if (u && u.demo && u.sample && u.demoDay !== today() && !Object.keys(u.cos || {}).length){ keep = { lang: u.lang, theme: u.theme, nick: u.nick }; delete db.users[email]; }
    orig();
    u = db.users[email]; if (u){ if (keep){ if (keep.lang) u.lang = keep.lang; if (keep.theme) u.theme = keep.theme; if (keep.nick) u.nick = keep.nick; } if (u.sample && !u.demoDay) u.demoDay = today(); save(); }
  };
})(startDemo);
(function(){ try { var d = me(); if (d && d.demo && d.sample && d.demoDay !== today() && !Object.keys(d.cos || {}).length) startDemo(); } catch (e) {} })();
/* ── Simplicity: an owner should not need to know accounting to read a page.
   Each long card folds to one line that says, in plain words, what it would tell you. One tap opens the full detail.
   Nothing is taken away; what is open stays open for that person. ── */
function foldOn(k){ var u = me(); return !!(u && u.fold && u.fold[k]); }
function foldCard(c, key, title, sum){
  if (!c) return;
  var old = c.querySelector(":scope > .fold-h"); if (old) old.remove();
  var hb = el("button", "ct-head fold-h"); hb.type = "button"; hb.setAttribute("data-noi18n", "");
  var ht = el("div", "ct-ht"); ht.appendChild(el("h2", "", title)); ht.appendChild(el("div", "sub", sum || ""));
  hb.appendChild(ht); hb.insertAdjacentHTML("beforeend", '<svg class="i ct-chev"><use href="#i-chev"/></svg>');
  function set(o){ c.classList.toggle("open", o); hb.setAttribute("aria-expanded", String(o)); }
  hb.addEventListener("click", function(){
    var u = me(); u.fold = u.fold || {}; var o = !u.fold[key]; u.fold[key] = o ? 1 : 0; save(); set(o);
    if (o){ try { glSync(); } catch (e) {} }
  });
  c.insertBefore(hb, c.firstChild); c.classList.add("fcard"); set(foldOn(key));
}

/* Finance: profit, cash, who owes whom. Then the statements, each as one plain line */
function finFoldTax(){
  var u = me(), B = u && books(u), c = $("#b-money .taxB"); if (!B || !c) return;
  var open = []; try { open = taxFilings(u, B).list.filter(function(f){ return f.st !== "paid" && f.liab; }); } catch (e) {}
  var due = open.reduce(function(s, f){ return s + f.amt; }, 0), sum;
  if (!open.length) sum = L("Nothing to pay right now", "ตอนนี้ไม่มีภาษีที่ต้องจ่าย");
  else {
    var first = open.map(function(f){ return f.due; }).sort()[0], nx = open.filter(function(f){ return f.due === first; }).reduce(function(s, f){ return s + f.amt; }, 0);
    sum = L("Keep " + baht(due) + " aside. Next: " + baht(nx) + " by " + nice(first), "กันเงินไว้ " + baht(due) + " งวดถัดไป " + baht(nx) + " ภายใน " + dates(nice(first)));
  }
  foldCard(c, "tax", L("Taxes", "ภาษี"), sum);
}
function finFold(){
  var u = me(), B = u && u.hasData && books(u), pg = $("#b-money"); if (!B || !pg) return;
  var F = B.fin[per], pl = $(".plB", pg), ch = $("#m-chan"), profit = F.rev - F.exp;
  if (ch && pl && pl.parentNode && ch.nextElementSibling !== pl) pl.parentNode.insertBefore(ch, pl);
  if (ch){
    var top = $(".chrow .chn", ch), pc = $(".chrow .chv small", ch);
    foldCard(ch, "chan", L("Sales by channel", "ยอดขายตามช่องทาง"), top && pc ? L(top.textContent + " brings in the most, " + pc.textContent, top.textContent + " ทำยอดได้มากที่สุด " + pc.textContent) : L("No sales yet in this period", "ช่วงนี้ยังไม่มียอดขาย"));
  }
  if (pl) foldCard(pl, "pl", T_("Profit and loss"), profit >= 0
    ? L("Sales " + baht(F.rev) + ", costs " + baht(F.exp) + ", profit " + baht(profit), "ขาย " + baht(F.rev) + " ค่าใช้จ่าย " + baht(F.exp) + " กำไร " + baht(profit))
    : L("Sales " + baht(F.rev) + ", costs " + baht(F.exp) + ", loss " + baht(-profit), "ขาย " + baht(F.rev) + " ค่าใช้จ่าย " + baht(F.exp) + " ขาดทุน " + baht(-profit)));
  finFoldTax();
}
/* a page that redraws itself (See all, Show fewer, a fold, a saved change) stays where the person was reading */
function keepY(fn){ var y = window.scrollY || 0; fn(); if (y > 0 && Math.abs((window.scrollY || 0) - y) > 1) window.scrollTo(0, y); }
var _sRenderMoney = renderMoney; renderMoney = function(){ keepY(function(){ _sRenderMoney(); finFold(); }); };
var _sChCard = chCard; chCard = function(u){ _sChCard(u); if (tab === "money") finFold(); };
var _sTaxCard = taxCard; taxCard = function(u, B){ _sTaxCard(u, B); finFoldTax(); };

/* Team: the pay to approve first. People who still need something show; everyone else is one tap away */
var hrAdds = false, hrStaffAll = false;
function teamFold(){
  var u = me(), root = $("#b-team"); if (!u || !root || !u.team || !u.team.length) return;
  var pay = $(".hrpay", root), tl = pay && $(".hrtiles", pay);
  if (tl && !$(".hr-adds", pay)){
    var ab = el("button", "alt hr-adds", ""); ab.type = "button"; ab.setAttribute("data-noi18n", "");
    var paint = function(){ pay.classList.toggle("adds", hrAdds); ab.textContent = hrAdds ? L("Hide how it adds up", "ซ่อนที่มาของยอดนี้") : L("See how it adds up", "ดูที่มาของยอดนี้"); ab.setAttribute("aria-expanded", String(hrAdds)); };
    ab.addEventListener("click", function(){ hrAdds = !hrAdds; paint(); }); pay.insertBefore(ab, tl); paint();
  }
  var r0 = $(".ob-row.tm", root), sc = r0 && r0.closest(".setc");
  if (sc && !$(".hr-staffmore", sc)){
    var rows = $$(".ob-row.tm", sc), wp = L("Work permit", "ใบอนุญาตทำงาน");
    var need = rows.filter(function(r){ return $$(".hrtag", r).some(function(t){ return t.classList.contains("warn") || t.textContent !== wp; }); });
    /* five people show to begin with: those who still need something first, then the rest in list order. With five or
       fewer there is nothing to fold, so there is no button */
    if (rows.length > 5){
      var few = !hrStaffAll, rest = rows.filter(function(r){ return need.indexOf(r) < 0; }), show = need.concat(rest).slice(0, 5);
      var spaint = function(){ rows.forEach(function(r){ r.hidden = !hrStaffAll && show.indexOf(r) < 0; }); };
      spaint();
      var box = r0.parentNode, note = el("p", "st-p hr-staffnote", need.length === rows.length
        ? L("All " + rows.length + " people still need something from you.", "ทั้ง " + rows.length + " คนยังขาดข้อมูลบางอย่าง")
        : need.length
        ? L(need.length + (need.length === 1 ? " person still needs" : " people still need") + " something from you. The other " + (rows.length - need.length) + " are all set.", "มี " + need.length + " คนที่ยังขาดข้อมูล อีก " + (rows.length - need.length) + " คนเรียบร้อยแล้ว")
        : L("Everyone is all set.", "ทุกคนเรียบร้อยแล้ว")); note.setAttribute("data-noi18n", "");
      box.parentNode.insertBefore(note, box);
      var lab = function(){ return hrStaffAll ? L("Show fewer", "แสดงน้อยลง") : L("See all " + rows.length + " people", "ดูทั้งหมด " + rows.length + " คน"); };
      var mo = el("button", "alt hr-more hr-staffmore", lab()); mo.type = "button"; mo.setAttribute("data-noi18n", "");
      /* opens and closes in place: the page is not redrawn, so it does not move */
      mo.setAttribute("aria-expanded", String(!few));
      mo.addEventListener("click", function(){ var y = mo.getBoundingClientRect().top; hrStaffAll = !hrStaffAll; spaint(); mo.textContent = lab(); mo.setAttribute("aria-expanded", String(hrStaffAll)); if (!hrStaffAll) window.scrollBy(0, mo.getBoundingClientRect().top - y); }); box.parentNode.insertBefore(mo, box.nextSibling);
    }
  }
  $$(".setc", root).forEach(function(c){
    var h = c.querySelector(":scope > h2"); if (!h) return; var t = h.textContent.trim();
    if (t === L("Tax and social security on pay", "ภาษีและประกันสังคมจากเงินเดือน")){
      var un = []; try { un = hrTaxList(u).filter(function(f){ return f.st !== "paid"; }); } catch (e) {}
      var sum = L("All paid", "จ่ายครบแล้ว");
      if (un.length){ var first = un.map(function(f){ return f.due; }).sort()[0], amt = un.filter(function(f){ return f.due === first; }).reduce(function(s, f){ return s + f.amt; }, 0); sum = L("Next: " + baht(amt) + " by " + nice(first), "งวดถัดไป " + baht(amt) + " ภายใน " + dates(nice(first))); }
      foldCard(c, "paytax", t, sum);
    } else if (t === L("Past payroll", "เงินเดือนย้อนหลัง")){
      var r = $(".hrr", c); if (!r) return; var b = $("b", r), n = $(".num", r);
      foldCard(c, "payhist", t, (b ? b.textContent : "") + (n ? " · " + n.textContent : ""));
    }
  });
}
var _sRenderTeam = renderTeam; renderTeam = function(){ keepY(function(){ _sRenderTeam(); teamFold(); }); };
if (typeof renderSettings === "function"){ var _sRenderSettings = renderSettings; renderSettings = function(){ var a = arguments, t = this; keepY(function(){ _sRenderSettings.apply(t, a); }); }; }


/* the installed app (added to the home screen, or the iOS / Android shell) is marked so the phone logo can be the icon alone */
try { if (navigator.standalone === true || window.Capacitor || (window.matchMedia && matchMedia("(display-mode: standalone)").matches)) document.documentElement.classList.add("tg-app"); } catch (e) {}

/* ── Owners' money: loans between the company and its shareholders or directors, money the owner takes out, dividends.
   Plan approved by Chet on 8 Dec 2026 (thread "Plan shareholder loans and dividends", screen plan artifact "Owners' money").
   The rule: ThuraGirl spots it in the bank, prepares the papers and the tax, the owner taps once, the bank line confirms.
   Decisions: loans from owners are interest-free by default; money the owner owes the company carries interest at a market
   rate; the company pays the stamp duty on every loan agreement; dividends once a year in the pilot (no interim).
   Tax points (Logic Bible DL-001..014, SYS-003, DIV-001/002) are research status until the CPA answers on backend issue #34.
   Test build: money in, repayments and transfers are sample events, not read from the statement. ── */
var OM_RATE = 2.4;           /* market rate on money the owner owes the company, % a year (sample; backend uses the benchmark rule DL-012) */
var OM_TASK_AT = 100000;     /* above this, money owed by the owner becomes a Home task instead of a Brief line */
var OM_SIGN_NUDGE = 10;      /* days before an unsigned dividend vote comes to the owner */
var OM_BUFFER_MONTHS = 1;    /* months of running costs kept in the bank before a dividend (the plan said 3; see the PR) */

/* Thai sentences with an English name in them: keep a space between the name and the Thai words */
function omSp(s){ return String(s).replace(/([A-Za-z])([\u0E01-\u0E5B])/g, "$1 $2").replace(/([\u0E01-\u0E5B])([A-Za-z])/g, "$1 $2"); }
function LT(en, th){ return L(en, omSp(th)); }
function omStamp(a){ return Math.min(10000, Math.ceil(a / 2000)); }
function omIsCo(n){ return /co\.,? ?ltd|company|limited|บริษัท|จำกัด/i.test(n || ""); }
function omNm(n){ return String(n || "").split(/\s+/)[0]; }
function omHolders(u){
  var H = ((u.records || {}).holders || []).filter(function(h){ return h[1] > 0; }), tot = H.reduce(function(a, h){ return a + h[1]; }, 0) || 1;
  return H.map(function(h){ return { n: h[0], sh: h[1], pct: h[1] / tot }; });
}
function omYou(u){
  var R = u.records || {}, ds = R.directors || [], nm = String(u.name || "").trim().toLowerCase();
  for (var i = 0; i < ds.length; i++) if (ds[i].toLowerCase() === nm) return ds[i];
  return ds[0] || ((omHolders(u)[0] || {}).n) || "";
}
function omPct(u, n){ var h = omHolders(u).filter(function(x){ return x.n === n; })[0]; return h ? Math.round(h.pct * 1000) / 10 : 0; }
function omRole(u, n){
  var R = u.records || {}, d = (R.directors || []).indexOf(n) >= 0, p = omPct(u, n);
  return d && p ? LT("director with " + p + "% of the shares", "กรรมการ ถือหุ้น " + p + "%") : d ? LT("director", "กรรมการ") : LT("shareholder with " + p + "% of the shares", "ผู้ถือหุ้น " + p + "%");
}
function omEnsure(u){
  if (!u.om) u.om = { loans: [], draws: [], ins: [], divs: [], ye: {}, reserve: 0 };
  var O = u.om, B = u.hasData && books(u);
  /* sample events for the demo and sample data only, so the flows can be tried; real ones come from the bank lines */
  if (!O.seeded && u.sample && B && omYou(u)){
    var you = omYou(u), other = ((u.records.directors || []).filter(function(d){ return d !== you; })[0]) || ((omHolders(u).filter(function(h){ return h.n !== you; })[0] || {}).n);
    O.ins.push({ id: "in1", from: you, amt: 200000, d: B.asOf, bank: (u.banks[0] || {}).bank || "K-Bank" });
    if (other) O.loans.push({ id: "l0", who: other, amt: 100000, d: addDays(B.asOf, -75), stamp: omStamp(100000), signed: addDays(B.asOf, -74), pays: [{ d: addDays(B.asOf, -20), amt: 30000 }] });
    O.draws.push({ who: you, kind: "personal", amt: 36200, d: addDays(B.asOf, -40) }, { who: you, kind: "cash", amt: 12000, d: addDays(B.asOf, -12) });
    O.seeded = 1; save();
  }
  return O;
}
/* what one person and the company owe each other today */
function omLoanBal(l){ return l.amt - (l.pays || []).reduce(function(a, p){ return a + p.amt; }, 0); }
function omInt(dr, to){ var end = dr.cleared || to || today(); return Math.max(0, dr.amt * OM_RATE / 100 * Math.max(0, diffDays(end, dr.d)) / 365); }
function omOwed(u, who){
  var O = omEnsure(u), open = O.draws.filter(function(x){ return x.who === who && !x.cleared; });
  var per = open.filter(function(x){ return x.kind === "personal"; }).reduce(function(a, x){ return a + x.amt; }, 0),
      cash = open.filter(function(x){ return x.kind === "cash"; }).reduce(function(a, x){ return a + x.amt; }, 0),
      int = Math.round(open.reduce(function(a, x){ return a + omInt(x); }, 0));
  return { per: per, cash: cash, int: int, tot: per + cash + int, open: open };
}
function omOwes(u, who){ return omEnsure(u).loans.filter(function(l){ return l.who === who; }).reduce(function(a, l){ return a + omLoanBal(l); }, 0); }
function omPeople(u){
  var O = omEnsure(u), seen = {}, out = [];
  O.loans.forEach(function(l){ if (!seen[l.who]){ seen[l.who] = 1; out.push(l.who); } });
  O.draws.forEach(function(x){ if (!seen[x.who]){ seen[x.who] = 1; out.push(x.who); } });
  return out.filter(function(n){ return omOwes(u, n) > 0 || omOwed(u, n).tot > 0 || O.loans.some(function(l){ return l.who === n; }); });
}
function omDoc(u, name){ u.docs = u.docs || []; u.docs.push({ kind: "Owners' money", name: name, at: Date.now() }); }

/* ── 1. money in from a director or shareholder: one question ── */
function omInSheet(x){
  var u = me(), you = omYou(u), isYou = x.from === you;
  var b = openGS(LT("Money in", "เงินเข้า"), isYou ? LT("You sent the company " + baht(x.amt), "คุณโอนเข้าบริษัท " + baht(x.amt)) : LT(baht(x.amt) + " came in from " + x.from, x.from + " โอนเข้ามา " + baht(x.amt)),
    isYou ? LT("From your personal bank account into the company's " + x.bank + " account, " + nice(x.d) + ". What is this money?", "จากบัญชีส่วนตัวของคุณเข้าบัญชี " + x.bank + " ของบริษัท " + dmy(x.d) + " เงินก้อนนี้คืออะไรคะ")
      : LT(x.bank + ", " + nice(x.d) + ". " + omNm(x.from) + " is a " + omRole(u, x.from) + ". What is this money?", x.bank + " " + dmy(x.d) + " " + omNm(x.from) + "เป็น" + omRole(u, x.from) + " เงินก้อนนี้คืออะไรคะ"));
  NIx(b); NIx($("#gs-t")); NIx($("#gs-sub")); NIx($("#gs-k"));
  var opts = el("div", "om-opts");
  function opt(cls, t, small, fn){ var o = btn("pill " + cls + " om-opt", t, fn); if (small) o.appendChild(el("small", "", small)); opts.appendChild(o); }
  opt("acc", LT("A loan to the company", "ให้บริษัทยืม"), "", function(){
    var O = omEnsure(u), st = omStamp(x.amt), l = { id: "l" + Date.now(), who: x.from, amt: x.amt, d: x.d, stamp: st, signed: null, pays: [] };
    O.loans.push(l); O.ins = O.ins.filter(function(i){ return i.id !== x.id; }); x.done = "loan";
    omDoc(u, LT("Loan agreement, " + x.from + ", " + baht(x.amt), "สัญญากู้ยืมเงิน " + x.from + " " + baht(x.amt)));
    omDoc(u, LT("Stamp duty receipt, " + baht(st), "ใบเสร็จอากรแสตมป์ " + baht(st)));
    save(); closeGS(); refresh();
    toast(LT("Done. Loan agreement drafted and " + baht(st) + " stamp duty paid by the company. " + (isYou ? "It's waiting for your signature in Owners' money." : omNm(x.from) + " signs from LINE."),
      "เรียบร้อยค่ะ ร่างสัญญากู้ยืมแล้ว บริษัทจ่ายอากรแสตมป์ " + baht(st) + "\n" + (isYou ? "รอคุณเซ็นในเงินของเจ้าของนะคะ" : omNm(x.from) + "เซ็นผ่าน LINE ได้เลย")));
  });
  opt("soft", LT("Paying for new shares", "จ่ายค่าหุ้นเพิ่มทุน"), LT("needs a vote", "ต้องลงมติ"), function(){
    var O = omEnsure(u); O.ins = O.ins.filter(function(i){ return i.id !== x.id; }); save(); closeGS(); refresh();
    toast(LT("Noted as money for new shares. New shares need a shareholders' vote and a DBD filing, so your auditor takes it from here.", "บันทึกเป็นเงินค่าหุ้นเพิ่มทุนแล้วค่ะ\nการเพิ่มทุนต้องลงมติผู้ถือหุ้นและจดทะเบียนกับกรมพัฒน์ฯ ผู้สอบบัญชีจะดูแลต่อให้"));
  });
  opt("soft", LT("A customer paid through " + (isYou ? "me" : omNm(x.from)), "ลูกค้าจ่ายผ่าน" + (isYou ? "ฉัน" : omNm(x.from))), "", function(){
    var O = omEnsure(u); O.ins = O.ins.filter(function(i){ return i.id !== x.id; }); save(); closeGS(); refresh();
    toast(LT("Noted as a customer payment. I'll match it to the sale.", "บันทึกเป็นเงินจากลูกค้าแล้วค่ะ จะจับคู่กับยอดขายให้"));
  });
  b.appendChild(opts);
  b.appendChild(el("p", "tnote", LT("A loan from an owner is interest-free unless you tell me otherwise, so no tax is withheld. The company pays the stamp duty on the agreement.", "เงินกู้จากเจ้าของไม่คิดดอกเบี้ย เว้นแต่จะแจ้งเป็นอย่างอื่น จึงไม่มีภาษีหัก ณ ที่จ่าย บริษัทเป็นผู้จ่ายอากรแสตมป์ของสัญญา")));
}

/* ── 2. one person: what they and the company owe each other, from the bank lines ── */
function omPersonSheet(who){
  var u = me(), O = omEnsure(u), you = omYou(u), owes = omOwes(u, who), ow = omOwed(u, who);
  var b = openGS(LT("Owners' money", "เงินของเจ้าของ"), who, omRole(u, who)); NIx(b); NIx($("#gs-sub")); NIx($("#gs-k"));
  O.loans.filter(function(l){ return l.who === who; }).forEach(function(l){
    var bal = omLoanBal(l), c = el("div", "om-box");
    c.appendChild(el("span", "om-lab", LT("The company owes " + (who === you ? "you" : omNm(who)), "บริษัทค้างคืน" + (who === you ? "คุณ" : omNm(who)))));
    c.appendChild(el("b", "num om-big", baht(bal)));
    var m = el("div", "om-meter"), i = el("i"); i.style.width = Math.round((l.amt - bal) / l.amt * 100) + "%"; m.appendChild(i); c.appendChild(m);
    c.appendChild(el("span", "om-lab", bal === l.amt ? LT("Nothing paid back yet. Repay any time, no interest.", "ยังไม่ได้คืน คืนเมื่อไหร่ก็ได้ ไม่มีดอกเบี้ย") : LT(baht(l.amt - bal) + " of " + baht(l.amt) + " paid back", "คืนแล้ว " + baht(l.amt - bal) + " จาก " + baht(l.amt))));
    var rows = el("div", "om-rows");
    (l.pays || []).slice().reverse().forEach(function(p){ omRow(rows, LT("Repaid · " + nice(p.d), "คืนเงิน · " + dmy(p.d)), "−" + baht(p.amt)); });
    omRow(rows, LT("Loan in · " + nice(l.d), "รับเงินกู้ · " + dmy(l.d)), baht(l.amt));
    omRow(rows, LT("Stamp duty, paid by the company", "อากรแสตมป์ บริษัทจ่าย"), baht(l.stamp), "mute");
    omRow(rows, l.signed ? LT("Agreement signed " + nice(l.signed), "เซ็นสัญญาแล้ว " + dmy(l.signed)) : LT("Agreement waiting for a signature", "สัญญารอเซ็น"), l.signed ? "PDF" : "", "mute");
    c.appendChild(rows);
    if (!l.signed && who === you) c.appendChild(btn("pill acc om-wide", LT("Sign the agreement", "เซ็นสัญญา"), function(){ l.signed = today(); save(); omPersonSheet(who); refresh(); toast(LT("Signed. Filed in Documents.", "เซ็นแล้วค่ะ เก็บไว้ในเอกสารแล้ว")); }));
    else if (!l.signed) c.appendChild(el("p", "om-chip", LT("Sent to " + omNm(who) + " on LINE to sign", "ส่งให้" + omNm(who) + "เซ็นทาง LINE แล้ว")));
    b.appendChild(c);
  });
  if (ow.tot > 0) b.appendChild(omOwedBox(u, who, ow));
  if (!owes && !ow.tot) b.appendChild(el("p", "st-p", LT("Nothing owed either way.", "ไม่มียอดค้างกันค่ะ")));
  b.appendChild(el("p", "tnote", LT("A transfer out to " + omNm(who) + " is matched to what the company owes " + (who === you ? "you" : "them") + " first. I only ask if it is more than that.", "เงินที่โอนออกไปให้" + omNm(who) + "จะหักจากยอดที่บริษัทค้างอยู่ก่อน ถามเฉพาะเมื่อโอนเกินยอดนั้น")));
  b.appendChild(foot(btn("pill soft", LT("Close", "ปิด"), closeGS)));
}
function omRow(root, a, v, cls){ var r = el("div", "om-r" + (cls ? " " + cls : "")); r.appendChild(el("span", "", a)); r.appendChild(el("span", "num", v)); root.appendChild(r); }
function omOwedBox(u, who, ow){
  var you = omYou(u), c = el("div", "om-box");
  c.appendChild(el("span", "om-lab", who === you ? LT("You owe the company", "คุณค้างคืนบริษัท") : LT(omNm(who) + " owes the company", omNm(who) + "ค้างคืนบริษัท")));
  c.appendChild(el("b", "num om-big", baht(ow.tot)));
  var rows = el("div", "om-rows");
  if (ow.per) omRow(rows, LT("Personal costs paid by the company", "ค่าใช้จ่ายส่วนตัวที่บริษัทจ่ายแทน"), baht(ow.per), "mute");
  if (ow.cash) omRow(rows, LT("Cash taken out", "เบิกเงินสดไปใช้"), baht(ow.cash), "mute");
  omRow(rows, LT("Interest so far, " + OM_RATE + "% a year", "ดอกเบี้ยถึงวันนี้ ปีละ " + OM_RATE + "%"), baht(ow.int), "mute");
  c.appendChild(rows);
  return c;
}

/* ── 3. money the owner owes the company: a Brief line, a sheet with two ways to clear it ── */
function omOwedSheet(){
  var u = me(), O = omEnsure(u), you = omYou(u), ow = omOwed(u, you); if (!ow.tot) return;
  var b = openGS(LT("Owners' money", "เงินของเจ้าของ"), LT("You owe the company " + baht(ow.tot), "คุณค้างคืนบริษัท " + baht(ow.tot)), ""); NIx(b); NIx($("#gs-t")); NIx($("#gs-k"));
  b.appendChild(omOwedBox(u, you, ow));
  b.appendChild(el("p", "st-p", LT("The Revenue Department expects interest when a company lends to its director, so I charge it for you at a market rate. It stops the day the money is back.", "กรมสรรพากรกำหนดให้คิดดอกเบี้ยเมื่อบริษัทให้กรรมการยืม จึงคิดให้ตามอัตราตลาด ดอกเบี้ยหยุดในวันที่เงินกลับเข้าบริษัทค่ะ")));
  if (O.setoff) b.appendChild(el("p", "om-chip", LT("Clearing it from your next dividend", "จะหักจากเงินปันผลครั้งหน้า")));
  var acts = el("div", "om-opts");
  if (!O.setoff) acts.appendChild(btn("pill acc om-opt", LT("Clear it from my next dividend", "หักจากเงินปันผลครั้งหน้า"), function(){ O.setoff = 1; save(); closeGS(); refresh(); toast(LT("Done. It comes off your share of the next dividend.", "เรียบร้อยค่ะ จะหักจากส่วนแบ่งเงินปันผลครั้งหน้าของคุณ")); }));
  acts.appendChild(btn("pill " + (O.setoff ? "acc" : "soft") + " om-opt", LT("Pay it back by transfer", "โอนคืนบริษัท"), function(){ omPayBack(); }));
  b.appendChild(acts);
}
function omPayBack(){
  var u = me(), you = omYou(u), ow = omOwed(u, you), bk = (u.banks || [])[0] || { bank: "K-Bank", acct: "0000" };
  var b = openGS(LT("Owners' money", "เงินของเจ้าของ"), LT("Pay back " + baht(ow.tot), "โอนคืน " + baht(ow.tot)), ""); NIx(b); NIx($("#gs-t")); NIx($("#gs-k"));
  var c = el("div", "om-box"); c.appendChild(el("span", "om-lab", LT("Transfer to the company's account", "โอนเข้าบัญชีบริษัท")));
  c.appendChild(el("b", "om-acct", bk.bank + " ···· " + String(bk.acct).slice(-4))); c.appendChild(el("b", "num om-big", baht(ow.tot))); b.appendChild(c);
  b.appendChild(el("p", "st-p", LT("Use your own bank app. I'll see it arrive in the company's bank, stop the interest and close this. Nothing to upload.", "โอนจากแอปธนาคารของคุณได้เลย เมื่อเงินเข้าบัญชีบริษัท ธุระเกิร์ลจะหยุดดอกเบี้ยและปิดยอดให้ ไม่ต้องอัปโหลดอะไรค่ะ")));
  var sim = btn("linkb om-test", LT("Test build: show the transfer arriving", "เวอร์ชันทดสอบ: จำลองเงินเข้า"), function(){
    var t = today(); ow.open.forEach(function(x){ x.cleared = t; }); omEnsure(u).setoff = 0; save(); closeGS(); refresh();
    toast(LT(baht(ow.tot) + " received. You're square.", "ได้รับ " + baht(ow.tot) + " แล้ว ไม่มียอดค้างค่ะ"));
  });
  b.appendChild(sim); b.appendChild(foot(btn("pill soft", LT("Close", "ปิด"), closeGS)));
}

/* ── 4. dividends: the safe amount, the split, one approve tap ── */
function omSafe(u, B){
  var F = B.fin.ytd, pre = F.rev - F.exp, cit = Math.max(0, (F.tax && F.tax[2]) || 0), pat = pre - cit;
  var cap = ((u.records || {}).capital) || 0, O = omEnsure(u), roomR = Math.max(0, cap * 0.1 - (O.reserve || 0));
  var reserve = pat > 0 ? Math.min(Math.round(pat * 0.05), roomR) : 0;
  /* cash kept back: OM_BUFFER_MONTHS of running costs (this year's accrual costs per month; loan repayments and tax are not running costs)
     plus the bills still to pay */
  var mos = Math.max(1, diffDays(B.asOf, F.from) / 30.44), due = (u.bills || []).filter(function(v){ return !v.paid; }).reduce(function(a, v){ return a + (+v.amount || 0); }, 0);
  var buffer = Math.round(F.exp / mos * OM_BUFFER_MONTHS + due), byProfit = pat - reserve, byCash = B.cash - buffer;
  var max = Math.floor(Math.min(byProfit, byCash) / 10000) * 10000;
  return { year: day(B.asOf).getFullYear(), pre: pre, cit: cit, pat: pat, reserve: reserve, buffer: buffer, cash: B.cash, max: max, why: byProfit <= byCash ? "profit" : "cash" };
}
function omSplit(u, amt, setoff){
  var you = omYou(u), ow = omOwed(u, you);
  return omHolders(u).map(function(h){
    var g = Math.round(amt * h.pct), co = omIsCo(h.n), w = co ? 0 : Math.round(g * 0.1), so = setoff && h.n === you ? Math.min(ow.tot, g - w) : 0;
    return { n: h.n, pct: Math.round(h.pct * 1000) / 10, gross: g, wht: w, co: co, setoff: so, net: g - w - so, signed: h.n === you ? today() : null };
  });
}
function omDivOpen(u){ return (omEnsure(u).divs || []).filter(function(d){ return d.step < 4; })[0]; }
function omDivSheet(){
  var u = me(), B = books(u); if (!B) return;
  var cur = omDivOpen(u); if (cur) return omDivStatus(cur);
  var S = omSafe(u, B), O = omEnsure(u), you = omYou(u);
  var b = openGS(LT("Dividend", "เงินปันผล"), LT("Pay a dividend", "จ่ายเงินปันผล"), LT("From " + S.year + " profit, paid once the " + S.year + " accounts are signed", "จากกำไรปี " + (S.year + 543) + " จ่ายหลังงบปี " + (S.year + 543) + " ได้รับการรับรอง")); NIx(b); NIx($("#gs-t")); NIx($("#gs-sub")); NIx($("#gs-k"));
  if (!omHolders(u).length){ b.appendChild(el("p", "st-p", LT("I need your shareholders first. Check them in Company settings.", "ต้องมีรายชื่อผู้ถือหุ้นก่อนนะคะ ตรวจได้ที่ตั้งค่าบริษัท"))); b.appendChild(foot(btn("pill acc", LT("Open company settings", "เปิดตั้งค่าบริษัท"), function(){ closeGS(); setTab = "company"; go("settings"); }))); return; }
  if (S.max <= 0){
    b.appendChild(el("p", "om-chip warn", LT("Not this year", "ปีนี้ยังจ่ายไม่ได้")));
    b.appendChild(el("p", "st-p", S.pat <= 0 ? LT("The books show a " + baht(-S.pat) + " loss so far this year. A dividend can only come from profit.", "ปีนี้บัญชียังขาดทุน " + baht(-S.pat) + " เงินปันผลจ่ายได้จากกำไรเท่านั้นค่ะ")
      : LT("The profit is there, but paying it would leave less than a month of running costs and the bills due in the bank.", "มีกำไร แต่ถ้าจ่ายตอนนี้ เงินในบัญชีจะเหลือไม่พอค่าใช้จ่าย 1 เดือนและบิลที่ต้องจ่ายค่ะ")));
    b.appendChild(foot(btn("pill soft", LT("Close", "ปิด"), closeGS))); return;
  }
  var c = el("div", "om-box");
  c.appendChild(el("span", "om-lab", LT("Safe to pay, from " + S.year + " profit", "จ่ายได้อย่างปลอดภัย จากกำไรปี " + (S.year + 543))));
  c.appendChild(el("b", "num om-big", baht(S.max)));
  c.appendChild(el("span", "om-lab", S.why === "cash" ? LT("Keeps " + baht(S.buffer) + " in the bank for a month of running costs and the bills due, and " + baht(S.reserve) + " for the legal reserve.", "เก็บเงินไว้ในบัญชี " + baht(S.buffer) + " สำหรับค่าใช้จ่าย 1 เดือนและบิลที่ต้องจ่าย และกันทุนสำรองตามกฎหมาย " + baht(S.reserve) + " แล้ว")
    : LT("Profit after estimated tax, less " + baht(S.reserve) + " for the legal reserve.", "กำไรหลังหักภาษีโดยประมาณ หักทุนสำรองตามกฎหมาย " + baht(S.reserve) + " แล้ว")));
  b.appendChild(c);
  var amts = [S.max, Math.floor(S.max * 0.75 / 10000) * 10000, Math.floor(S.max * 0.5 / 10000) * 10000].filter(function(v, i, a){ return v > 0 && a.indexOf(v) === i; });
  var st = { amt: amts[amts.length > 1 ? 1 : 0], setoff: !!O.setoff || omOwed(u, you).tot > 0 };
  var ch = el("div", "om-amts"); ch.setAttribute("role", "group"); ch.setAttribute("aria-label", LT("Amount", "จำนวนเงิน"));
  amts.forEach(function(v){ var x = el("button", "num", baht(v)); x.type = "button"; x.addEventListener("click", function(){ st.amt = v; paint(); }); ch.appendChild(x); });
  b.appendChild(ch);
  var list = el("div", "om-box"); b.appendChild(list);
  var ow = omOwed(u, you), sw = null;
  if (ow.tot > 0){
    sw = el("label", "om-sw"); var cb = el("input"); cb.type = "checkbox"; cb.checked = st.setoff; sw.appendChild(cb);
    sw.appendChild(el("span", "", LT("Clear the " + baht(ow.tot) + " you owe from your share", "หักยอดค้าง " + baht(ow.tot) + " จากส่วนแบ่งของคุณ")));
    cb.addEventListener("change", function(){ st.setoff = cb.checked; paint(); }); b.appendChild(sw);
  }
  var go2 = btn("pill acc", LT("Approve and send for signatures", "อนุมัติและส่งให้ผู้ถือหุ้นเซ็น"), function(){
    var sp = omSplit(u, st.amt, st.setoff), d = { id: "d" + Date.now(), year: S.year, amt: st.amt, reserve: S.reserve, at: Date.now(), step: 0, vote: null, split: sp, setoff: st.setoff };
    O.divs.push(d); if (st.setoff) O.setoff = 1; save(); closeGS(); refresh();
    toast(LT("Approved. I'll set up the vote as soon as the " + S.year + " accounts are signed.", "อนุมัติแล้วค่ะ จะนัดลงมติทันทีที่งบปี " + (S.year + 543) + " ได้รับการรับรอง"));
  });
  function paint(){
    $$("button", ch).forEach(function(x, i){ x.setAttribute("aria-pressed", String(amts[i] === st.amt)); });
    list.textContent = ""; var sp = omSplit(u, st.amt, st.setoff), w = 0;
    var tr = el("div", "om-r tot"); tr.appendChild(el("span", "", LT("You chose", "ยอดที่เลือก"))); tr.appendChild(el("span", "num", baht(st.amt))); list.appendChild(tr);
    sp.forEach(function(p){
      w += p.wht; var r = el("div", "om-pp"); r.appendChild(el("span", "ob-av", initials(p.n)));
      var t = el("div", "om-ppt"); t.appendChild(el("b", "", omNm(p.n) + " " + p.pct + "%"));
      t.appendChild(el("span", "", p.co ? LT("company shareholder, tax handled by your auditor", "ผู้ถือหุ้นนิติบุคคล ผู้สอบบัญชีดูแลเรื่องภาษี") : p.setoff ? LT("after 10% tax and your " + baht(p.setoff), "หักภาษี 10% และยอดค้าง " + baht(p.setoff)) : LT("after 10% tax", "หักภาษี 10%")));
      r.appendChild(t); r.appendChild(el("b", "num", baht(p.net))); list.appendChild(r);
    });
    var n = el("p", "om-lab", LT("Tax withheld " + baht(w) + ", filed for you on PND 2. Legal reserve " + baht(S.reserve) + " set aside.", "ภาษีหัก ณ ที่จ่าย " + baht(w) + " ยื่น ภ.ง.ด.2 ให้ กันทุนสำรองตามกฎหมาย " + baht(S.reserve))); list.appendChild(n);
  }
  paint();
  b.appendChild(foot(btn("pill soft", LT("Not now", "ไว้ก่อน"), closeGS), go2));
  b.appendChild(el("p", "tnote", LT("Paid once a year after the accounts are signed. The other shareholders vote with one tap each, from LINE or email.", "จ่ายปีละครั้งหลังงบการเงินได้รับการรับรอง ผู้ถือหุ้นคนอื่นลงมติคนละหนึ่งแตะผ่าน LINE หรืออีเมล")));
}
/* ── 5. after the approve tap: vote, payment within one month, filing ── */
function omPayBy(d){ if (!d.vote) return ""; var x = day(d.vote); x.setMonth(x.getMonth() + 1); return iso(x); }
function omDivStatus(d){
  var u = me(), you = omYou(u), others = d.split.filter(function(p){ return p.n !== you; }), unsigned = others.filter(function(p){ return !p.signed; });
  var b = openGS(LT("Dividend", "เงินปันผล"), LT("Dividend for " + d.year + ", " + baht(d.amt), "เงินปันผลปี " + (d.year + 543) + " " + baht(d.amt)), ""); NIx(b); NIx($("#gs-t")); NIx($("#gs-k"));
  if (d.vote && d.step < 4) b.appendChild(el("p", "om-chip", LT("Pay by " + nice(omPayBy(d)) + " · 1 month from the vote", "จ่ายภายใน " + dmy(omPayBy(d)) + " · 1 เดือนนับจากวันลงมติ")));
  var tl = el("ol", "om-tl");
  function step(done, txt, n){ var li = el("li", done ? "y" : "n"); li.appendChild(el("i", "", done ? "✓" : String(n))); li.appendChild(el("span", "", txt)); tl.appendChild(li); }
  step(d.step >= 1, d.step >= 1 ? LT("The " + d.year + " accounts are signed", "งบปี " + (d.year + 543) + " ได้รับการรับรองแล้ว") : LT("Waiting for the " + d.year + " accounts to be signed, by April", "รองบปี " + (d.year + 543) + " ได้รับการรับรอง ภายในเมษายน"), 1);
  step(d.step >= 1, LT("Resolution, e-meeting notice and minutes drafted", "ร่างมติ หนังสือนัดประชุมออนไลน์ และรายงานการประชุมแล้ว"), 2);
  var sg = d.split.filter(function(p){ return p.signed; }), pc = sg.reduce(function(a, p){ return a + p.pct; }, 0);
  step(d.step >= 2, d.step >= 2 ? LT("Voted yes: " + sg.map(function(p){ return omNm(p.n); }).join(", ") + ", " + Math.round(pc) + "% of the shares", "ลงมติเห็นชอบ: " + sg.map(function(p){ return omNm(p.n); }).join(" ") + " " + Math.round(pc) + "% ของหุ้น")
    : d.step === 1 ? LT("Waiting for " + unsigned.map(function(p){ return omNm(p.n); }).join(", ") + " to sign on LINE", "รอ" + unsigned.map(function(p){ return omNm(p.n); }).join(" ") + "เซ็นทาง LINE") : LT("Shareholders vote, one tap each", "ผู้ถือหุ้นลงมติ คนละหนึ่งแตะ"), 3);
  var pay = d.split.filter(function(p){ return p.net > 0; });
  step(d.step >= 3, LT(pay.length + " transfers ready in your bank app", "รายการโอน " + pay.length + " รายการรอในแอปธนาคาร"), 4);
  step(d.step >= 4, LT("When the bank shows them: PND 2 filed, tax certificates sent, legal reserve set aside", "เมื่อธนาคารแสดงรายการ: ยื่น ภ.ง.ด.2 ส่งหนังสือรับรองหักภาษี และกันทุนสำรองตามกฎหมาย"), 5);
  b.appendChild(tl);
  if (d.step === 3){
    var c = el("div", "om-box"); c.appendChild(el("span", "om-lab", LT("Transfer from the company's account", "โอนจากบัญชีบริษัท")));
    pay.forEach(function(p){ omRow(c, p.n, baht(p.net)); }); b.appendChild(c);
    b.appendChild(el("p", "st-p", LT("They're set up in your bank app. Once the bank shows them, I file the tax and send each shareholder a tax certificate. Nothing to upload.", "รายการโอนตั้งไว้ในแอปธนาคารแล้ว เมื่อธนาคารแสดงรายการ ธุระเกิร์ลจะยื่นภาษีและส่งหนังสือรับรองให้ผู้ถือหุ้นทุกคน ไม่ต้องอัปโหลดอะไรค่ะ")));
  }
  if (d.step === 1 && unsigned.length){
    var a = el("div", "om-opts");
    a.appendChild(btn("pill soft om-opt", LT("Send a reminder", "ส่งเตือนอีกครั้ง"), function(){ d.nudged = today(); save(); toast(LT("Reminder sent on LINE", "ส่งเตือนทาง LINE แล้วค่ะ")); }));
    a.appendChild(btn("pill soft om-opt", LT("See what " + omNm(unsigned[0].n) + " gets", "ดูหน้าที่" + omNm(unsigned[0].n) + "ได้รับ"), function(){ omSignPreview(d, unsigned[0]); }));
    b.appendChild(a);
  }
  if (d.step >= 4) b.appendChild(el("p", "st-p", LT("Paid and filed. Tax withheld " + baht(d.split.reduce(function(s, p){ return s + p.wht; }, 0)) + ". Everything is in Documents.", "จ่ายและยื่นภาษีเรียบร้อยค่ะ ภาษีหัก ณ ที่จ่าย " + baht(d.split.reduce(function(s, p){ return s + p.wht; }, 0)) + " เอกสารทั้งหมดอยู่ในเอกสาร")));
  if (d.step < 4) b.appendChild(btn("linkb om-test", LT("Test build: show the next step", "เวอร์ชันทดสอบ: ดูขั้นต่อไป"), function(){ omDivNext(u, d); omDivStatus(d); refresh(); }));
  b.appendChild(foot(btn("pill soft", LT("Close", "ปิด"), closeGS)));
}
function omDivNext(u, d){
  var O = omEnsure(u), Y = d.year + 543;
  if (d.step === 0){ d.step = 1; d.vote = today(); omDoc(u, LT("Dividend resolution and e-meeting notice, " + d.year, "มติจ่ายเงินปันผลและหนังสือนัดประชุมออนไลน์ ปี " + Y)); }
  else if (d.step === 1){ d.split.forEach(function(p){ if (!p.signed) p.signed = today(); }); d.step = 2; omDoc(u, LT("Minutes of the shareholders' meeting, " + d.year, "รายงานการประชุมผู้ถือหุ้น ปี " + Y)); }
  else if (d.step === 2){ d.step = 3; }
  else if (d.step === 3){
    d.step = 4; d.paid = today(); O.reserve = (O.reserve || 0) + d.reserve;
    var you = omYou(u); if (d.setoff){ omOwed(u, you).open.forEach(function(x){ x.cleared = today(); }); O.setoff = 0; }
    d.split.forEach(function(p){ if (!p.co) omDoc(u, LT("Tax certificate (50 Tawi), dividend, " + p.n, "หนังสือรับรองการหักภาษี ณ ที่จ่าย เงินปันผล " + p.n)); });
    omDoc(u, LT("PND 2, dividend tax withheld", "ภ.ง.ด.2 ภาษีหัก ณ ที่จ่ายเงินปันผล"));
  }
  save();
}
/* what a shareholder who doesn't use ThuraGirl sees from the LINE or email link */
function omSignPreview(d, p){
  var u = me();
  var b = openGS(LT("Their signing page", "หน้าที่ผู้ถือหุ้นได้รับ"), LT("Dividend vote, " + coName(u), "ลงมติจ่ายเงินปันผล " + coName(u)), LT("Sent to " + p.n + " on LINE", "ส่งให้ " + p.n + " ทาง LINE")); NIx(b); NIx($("#gs-t")); NIx($("#gs-sub")); NIx($("#gs-k"));
  var c = el("div", "om-box");
  c.appendChild(el("span", "om-lab", LT("Proposed dividend for " + d.year, "เงินปันผลที่เสนอ ปี " + (d.year + 543))));
  c.appendChild(el("b", "num om-big", baht(d.amt)));
  omRow(c, LT("Your " + p.pct + "%", "ส่วนของคุณ " + p.pct + "%"), baht(p.gross));
  omRow(c, LT("Tax withheld, 10%", "ภาษีหัก ณ ที่จ่าย 10%"), "−" + baht(p.wht), "mute");
  omRow(c, LT("Paid to your account by " + nice(omPayBy(d)), "โอนเข้าบัญชีคุณภายใน " + dmy(omPayBy(d))), baht(p.net));
  b.appendChild(c);
  b.appendChild(el("p", "st-p", LT("Read the resolution, confirm it's you with your ID, then one tap to vote. You get a tax certificate when it's paid.", "อ่านมติ ยืนยันตัวตนด้วยบัตรประชาชน แล้วแตะครั้งเดียวเพื่อลงมติ เมื่อจ่ายแล้วจะได้รับหนังสือรับรองการหักภาษีค่ะ")));
  var ok = btn("pill acc", LT("Vote yes", "เห็นชอบ"), null); ok.disabled = true;
  b.appendChild(foot(btn("pill soft", LT("Back", "กลับ"), function(){ omDivStatus(d); }), ok));
  b.appendChild(el("p", "tnote", LT("Preview only. " + omNm(p.n) + " signs from their own phone.", "ตัวอย่างเท่านั้น " + omNm(p.n) + "เซ็นจากโทรศัพท์ของตัวเอง")));
}

/* ── 6. year end: each balance confirmed in writing, one tap ── */
function omYEKey(){ var t = day(today()); return t.getMonth() === 0 ? t.getFullYear() - 1 : t.getFullYear(); }
function omYEWindow(){ var t = day(today()); return (t.getMonth() === 11 && t.getDate() >= 26) || (t.getMonth() === 0); }
function omYESheet(){
  var u = me(), y = omYEKey(), you = omYou(u), ppl = omPeople(u);
  var b = openGS(LT("Year end", "สิ้นปี"), LT("Confirm what the company and its owners owe each other", "ยืนยันยอดค้างสิ้นปี"), LT("At 31 Dec " + y, "ณ 31 ธ.ค. " + (y + 543))); NIx(b); NIx($("#gs-t")); NIx($("#gs-sub")); NIx($("#gs-k"));
  var c = el("div", "om-box");
  ppl.forEach(function(n){
    var a = omOwes(u, n), o = omOwed(u, n).tot, nm = n === you ? LT("you", "คุณ") : omNm(n);
    if (a) omRow(c, LT("Company owes " + nm, "บริษัทค้าง" + nm), baht(a));
    if (o) omRow(c, n === you ? LT("You owe the company", "คุณค้างบริษัท") : LT(nm + " owes the company", nm + "ค้างบริษัท"), baht(o));
  });
  b.appendChild(c);
  b.appendChild(el("p", "st-p", LT("The auditor needs these in writing. I made one letter per person; your tap signs yours, the others sign from LINE.", "ผู้สอบบัญชีต้องมีหนังสือยืนยัน ธุระเกิร์ลทำไว้ให้คนละฉบับ แตะเพื่อเซ็นของคุณ คนอื่นเซ็นผ่าน LINE ค่ะ")));
  b.appendChild(foot(btn("pill acc", LT("Confirm balances", "ยืนยันยอด"), function(){
    var O = omEnsure(u); O.ye[y] = Date.now(); ppl.forEach(function(n){ omDoc(u, LT("Year-end balance letter " + y + ", " + n, "หนังสือยืนยันยอดสิ้นปี " + (y + 543) + " " + n)); });
    save(); closeGS(); refresh(); toast(LT("Confirmed. Filed in Documents.", "ยืนยันแล้วค่ะ เก็บไว้ในเอกสาร"));
  })));
}

/* ── Home tasks ── */
var _omMoreTasks = moreTasks;
moreTasks = function(u, B, out){
  _omMoreTasks(u, B, out);
  if (!u.hasData) return;
  var O = omEnsure(u), you = omYou(u), t = today();
  O.ins.forEach(function(x){
    out.push({ k: "om-in:" + x.id, ic: "i-pay", t: x.from === you ? LT("You sent the company " + baht(x.amt), "คุณโอนเข้าบริษัท " + baht(x.amt)) : LT(baht(x.amt) + " came in from " + omNm(x.from), omNm(x.from) + " โอนเข้ามา " + baht(x.amt)), m: x.bank, amt: x.amt,
      late: { txt: LT("Needs one answer", "ตอบคำถามเดียว"), cls: "warn" }, btn: LT("Answer", "ตอบ"), rank: 2, fn: function(){ omInSheet(x); },
      story: { h: x.from === you ? LT("You sent the company " + baht(x.amt), "คุณโอนเงินเข้าบริษัท " + baht(x.amt)) : LT(omNm(x.from) + " sent the company " + baht(x.amt), omNm(x.from) + "โอนเงินเข้าบริษัท " + baht(x.amt)), p: LT("Tell me what it is and I draft the papers.", "บอกว่าเป็นเงินอะไร แล้วธุระเกิร์ลเตรียมเอกสารให้ค่ะ") } });
  });
  var ow = omOwed(u, you);
  if (ow.tot > OM_TASK_AT && !O.setoff) out.push({ k: "om-owed", ic: "i-alert", t: LT("You owe the company " + baht(ow.tot), "คุณค้างคืนบริษัท " + baht(ow.tot)), m: LT("Interest " + OM_RATE + "% a year", "ดอกเบี้ยปีละ " + OM_RATE + "%"), amt: ow.tot,
    late: { txt: LT("Over " + baht(OM_TASK_AT), "เกิน " + baht(OM_TASK_AT)), cls: "warn" }, btn: LT("Clear", "ปิดยอด"), rank: 4, fn: omOwedSheet });
  var d = omDivOpen(u);
  if (d && d.step === 1 && d.vote && diffDays(t, d.nudged || d.vote) >= OM_SIGN_NUDGE){
    var un = d.split.filter(function(p){ return !p.signed; });
    if (un.length) out.push({ k: "om-sign:" + d.id, ic: "i-users", t: LT(un.map(function(p){ return omNm(p.n); }).join(", ") + " hasn't signed the dividend vote", un.map(function(p){ return omNm(p.n); }).join(" ") + "ยังไม่เซ็นมติปันผล"), m: LT("Pay by " + nice(omPayBy(d)), "จ่ายภายใน " + dmy(omPayBy(d))),
      late: { txt: LT("Sent " + nice(d.vote), "ส่งเมื่อ " + dmy(d.vote)), cls: "warn" }, btn: LT("See", "ดู"), rank: 3, fn: function(){ omDivStatus(d); } });
  }
  if (omYEWindow() && omPeople(u).length && !O.ye[omYEKey()]) out.push({ k: "om-ye:" + omYEKey(), ic: "i-doc", t: LT("Confirm what you and the company owe each other", "ยืนยันยอดค้างระหว่างคุณกับบริษัท"), m: LT("Year-end letter for the auditor", "หนังสือยืนยันยอดสำหรับผู้สอบบัญชี"),
    late: { txt: LT("Once a year", "ปีละครั้ง"), cls: "" }, btn: LT("Confirm", "ยืนยัน"), rank: 4, fn: omYESheet });
};

/* ── Morning Brief: one "worth knowing" card, tap for the details ── */
var _omInsights = insights;
insights = function(u, B){
  var out = _omInsights(u, B), you = omYou(u), ow = u.hasData ? omOwed(u, you) : { tot: 0 };
  if (ow.tot > 0 && ow.tot <= OM_TASK_AT) out.unshift({ k: LT("You owe the company", "คุณค้างคืนบริษัท"), fig: baht(ow.tot), t: LT("Personal costs and cash taken out, with interest at " + OM_RATE + "% a year. Tap to clear it.", "ค่าใช้จ่ายส่วนตัวและเงินที่เบิกไป รวมดอกเบี้ยปีละ " + OM_RATE + "% แตะเพื่อปิดยอด"), om: 1 });
  return out.slice(0, 5);
};
var _omRenderBrief = renderBrief;
renderBrief = function(){
  _omRenderBrief.apply(this, arguments);
  var lab = LT("You owe the company", "คุณค้างคืนบริษัท");
  $$("#b-brief .mb-ins").forEach(function(c){
    var k = $(".mb-ik", c); if (!k || k.textContent !== lab || c.getAttribute("data-om")) return;
    c.setAttribute("data-om", "1"); c.classList.add("om-tap"); c.setAttribute("role", "button"); c.tabIndex = 0;
    c.addEventListener("click", omOwedSheet); c.addEventListener("keydown", function(e){ if (e.key === "Enter" || e.key === " "){ e.preventDefault(); omOwedSheet(); } });
  });
};

/* ── Money: the Owners' money card, folded to one plain line like the others ── */
function omCard(u){
  var old = $("#m-om"); if (old) old.remove();
  if (!u || !u.hasData) return;
  var O = omEnsure(u), you = omYou(u), ppl = omPeople(u), B = books(u), d = omDivOpen(u);
  var c = NIx(el("section", "card omB")); c.id = "m-om";
  var lines = [];
  ppl.forEach(function(n){
    var a = omOwes(u, n), o = omOwed(u, n).tot, nm = n === you ? LT("you", "คุณ") : omNm(n);
    if (a) lines.push(LT("the company owes " + nm + " " + baht(a), "บริษัทค้าง" + nm + " " + baht(a)));
    if (o) lines.push(n === you ? LT("you owe it " + baht(o), "คุณค้างบริษัท " + baht(o)) : LT(nm + " owes it " + baht(o), nm + "ค้างบริษัท " + baht(o)));
  });
  var sum = lines.length ? lines.join(LT(", ", " · ")) : LT("Nothing owed either way", "ไม่มียอดค้างกัน");
  if (lines.length) sum = sum.charAt(0).toUpperCase() + sum.slice(1);
  var rows = el("div", "ob-rows");
  ppl.forEach(function(n){
    var a = omOwes(u, n), o = omOwed(u, n).tot, r = el("button", "ob-row om-person"); r.type = "button";
    r.appendChild(el("span", "ob-av", initials(n)));
    var t = el("div", "tx"); t.appendChild(el("b", "", n + (n === you ? LT(" (you)", " (คุณ)") : "")));
    var bits = []; if (a) bits.push(LT("company owes " + baht(a), "บริษัทค้าง " + baht(a))); if (o) bits.push(LT("owes the company " + baht(o), "ค้างบริษัท " + baht(o)));
    t.appendChild(el("span", "", bits.join(" · ") || LT("all square", "ไม่มียอดค้าง"))); r.appendChild(t);
    r.insertAdjacentHTML("beforeend", '<svg class="i om-chev"><use href="#i-chev"/></svg>');
    r.addEventListener("click", function(){ omPersonSheet(n); }); rows.appendChild(r);
  });
  if (!ppl.length) c.appendChild(el("p", "st-p", LT("When money moves between you and the company, a loan either way or money you take out, it shows here.", "เมื่อมีเงินเข้าออกระหว่างคุณกับบริษัท ไม่ว่าจะเป็นเงินกู้หรือเงินที่เบิกไปใช้ จะแสดงที่นี่ค่ะ")));
  else c.appendChild(rows);
  var dv = el("div", "om-div");
  if (d){
    var stx = [LT("Waiting for the " + d.year + " accounts to be signed", "รองบปี " + (d.year + 543) + " ได้รับการรับรอง"), LT("Waiting for the shareholders' vote", "รอผู้ถือหุ้นลงมติ"), LT("Voted. Transfers next", "ลงมติแล้ว ต่อไปคือการโอน"), LT("Transfers ready in your bank app", "รายการโอนรอในแอปธนาคาร")][d.step];
    var tx2 = el("div", "tx"); tx2.appendChild(el("b", "", LT("Dividend for " + d.year + ", " + baht(d.amt), "เงินปันผลปี " + (d.year + 543) + " " + baht(d.amt)))); tx2.appendChild(el("span", "", stx)); dv.appendChild(tx2);
    dv.appendChild(btn("pill soft act", LT("See", "ดู"), function(){ omDivStatus(d); }));
  } else {
    var tx3 = el("div", "tx"); tx3.appendChild(el("b", "", LT("Dividends", "เงินปันผล"))); tx3.appendChild(el("span", "", LT("I work out what's safe to pay and split it by shareholding", "ธุระเกิร์ลคำนวณยอดที่จ่ายได้อย่างปลอดภัย และแบ่งตามสัดส่วนหุ้นให้"))); dv.appendChild(tx3);
    dv.appendChild(btn("pill acc act", LT("Pay a dividend", "จ่ายเงินปันผล"), omDivSheet));
  }
  c.appendChild(dv);
  if (omYEWindow() && ppl.length && !O.ye[omYEKey()]) c.appendChild(btn("pill soft om-wide", LT("Confirm year-end balances", "ยืนยันยอดสิ้นปี"), omYESheet));
  else if (ppl.length) c.appendChild(el("p", "tnote", LT("On 31 Dec I ask each person to confirm these balances for the auditor, one tap each.", "วันที่ 31 ธ.ค. ธุระเกิร์ลจะขอให้แต่ละคนยืนยันยอดเหล่านี้สำหรับผู้สอบบัญชี คนละหนึ่งแตะ")));
  c.appendChild(el("p", "tnote", LT("Loans from owners are interest-free unless you say otherwise. The company pays the stamp duty on every loan agreement. Money an owner owes the company carries interest at a market rate, as the Revenue Department expects.", "เงินกู้จากเจ้าของไม่คิดดอกเบี้ย เว้นแต่จะแจ้งเป็นอย่างอื่น บริษัทจ่ายอากรแสตมป์ของสัญญากู้ทุกฉบับ ส่วนเงินที่เจ้าของค้างบริษัทคิดดอกเบี้ยตามอัตราตลาดตามที่กรมสรรพากรกำหนด")));
  var after = $("#m-bs") || $("#b-money .plB"); if (after && after.parentNode) after.parentNode.insertBefore(c, after.nextSibling); else return;
  foldCard(c, "om", LT("Owners' money", "เงินของเจ้าของ"), sum);
}
var _omRenderMoney = renderMoney;
renderMoney = function(){ _omRenderMoney.apply(this, arguments); try { omCard(me()); } catch (e) { if (window.console) console.warn(e); } };
TH["Owners' money"] = "เงินของเจ้าของ";

/* Current-company Morning Brief. Keep server figures out of saved demo profiles. */
var morningForSession = null;
function acceptMorningBrief(data){
  var u = me();
  morningForSession = u && u.cur && data && data.companyId === u.cur
    ? { user: u, day: today(), data: data } : null;
}
function briefFollowUps(u, currentTasks){
  var session = morningForSession;
  var data = session && session.user === u && session.day === today() && session.data.companyId === u.cur
    ? session.data : null;
  var company = u.cur, rows = [];
  function add(label, detail, open){
    rows.push({ label: label, detail: detail, open: function(){
      if (me() !== u || u.cur !== company || (data && (morningForSession !== session || session.day !== today()))) return;
      open();
    }});
  }
  if (data) {
    data.urgent.forEach(function(deadline){
      var task = currentTasks.find(function(item){ return item.k === deadline.id; });
      if (task) add(task.t, deadline.due, function(){
        var live = tasks(u).find(function(item){ return item.k === deadline.id; });
        if (live) live.fn();
      });
      else if (/^(?:\d{4}-\d{2}|FY\d{4})\/[a-f0-9-]{36}$/i.test(deadline.id)) {
        var period = deadline.id.split("/")[0];
        add(L("Filing due · ", "ครบกำหนดยื่นแบบ · ") + period, deadline.due, function(){
          var panel = openGS(period, L("Filing due", "ครบกำหนดยื่นแบบ"), L("Due ", "กำหนดส่ง ") + deadline.due);
          panel.appendChild(el("p", "tnote", L("Form ID ", "รหัสแบบ ") + deadline.id.split("/")[1]));
        });
      }
    });
  }
  var mode = u.mig && u.mig.books, owned = mode === "flow" || mode === "peak";
  var needsLink = owned && !(u.setup && u.setup.conn && u.setup.conn[mode]);
  if (data && data.sync) {
    var mismatch = data.sync.status === "mismatch";
    add(mismatch ? L("Check the balance difference", "ตรวจยอดบัญชีที่ไม่ตรงกัน") : L("Books awaiting reconciliation", "บัญชีรอตรวจยอด"),
      L("Month " + data.period + " · " + data.sync.queued + " queued", "งวด " + data.period + " · รอส่ง " + data.sync.queued + " รายการ"),
      function(){
        if (owned && needsLink) { openApps("books"); return; }
        openGS(data.period, mismatch ? L("Balance difference", "ยอดบัญชีไม่ตรงกัน") : L("Reconciliation pending", "รอตรวจยอด"),
          L(data.sync.queued + " queued. Sign-off waits for a matching report.", "รอส่ง " + data.sync.queued + " รายการ ผู้สอบจะลงนามได้เมื่อยอดตรงกัน"));
      });
  } else if (!data && needsLink) {
    add(L("Finish connecting your books", "เชื่อมต่อบัญชีให้เสร็จ"), mode === "peak" ? "PEAK" : "FlowAccount", function(){ openApps("books"); });
  }
  if (data ? data.payroll && data.payroll.kind === "preview" :
      (u.team || []).length && typeof hrPayConfirmed === "function" && !hrPayConfirmed(u)) {
    add(L("Confirm pay day", "ยืนยันวันจ่ายเงินเดือน"), L("Preview only", "ยังเป็นยอดประมาณการ"), function(){ goSpot("team", ".hrpay"); });
  }
  return rows;
}

var renderBriefBase = renderBrief;
renderBrief = function(){
  renderBriefBase.apply(this, arguments);
  var u = me(), wrap = $("#b-brief .mb");
  if (!u || !wrap) return;
  var old = $(".brief-followups", wrap); if (old) old.remove();
  var rows = briefFollowUps(u, tasks(u));
  if (!rows.length) return;
  var box = el("section", "mb-acts brief-followups");
  box.setAttribute("data-noi18n", "");
  box.setAttribute("aria-label", L("Follow up", "งานที่ต้องติดตาม"));
  rows.forEach(function(item){
    var row = el("article", "mb-act"), tx = el("div", "mb-tx");
    tx.appendChild(el("h3", "", item.label));
    tx.appendChild(el("span", "mb-as", item.detail));
    row.appendChild(tx);
    row.appendChild(btn("pill soft act", L("Review", "ตรวจสอบ"), item.open));
    box.appendChild(row);
  });
  wrap.insertBefore(box, wrap.children[1] || null);
};

/* ── start ── */
buildSpark();
route();
})();
