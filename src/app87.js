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
