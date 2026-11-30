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
    if (rows.length > 5){
      var few = !hrStaffAll, show = need.length ? need : rows.slice(0, 3);
      var spaint = function(){ rows.forEach(function(r){ r.hidden = !hrStaffAll && show.indexOf(r) < 0; }); };
      spaint();
      var box = r0.parentNode, note = el("p", "st-p hr-staffnote", need.length
        ? L(need.length + (need.length === 1 ? " person still needs" : " people still need") + " something from you. The other " + (rows.length - need.length) + " are all set.", "มี " + need.length + " คนที่ยังขาดข้อมูล อีก " + (rows.length - need.length) + " คนเรียบร้อยแล้ว")
        : L("Everyone is all set.", "ทุกคนเรียบร้อยแล้ว")); note.setAttribute("data-noi18n", "");
      box.parentNode.insertBefore(note, box);
      var mo = el("button", "alt hr-more hr-staffmore", few ? L("See all " + rows.length + " people", "ดูทั้งหมด " + rows.length + " คน") : L("Show fewer", "แสดงน้อยลง")); mo.type = "button"; mo.setAttribute("data-noi18n", "");
      /* opens and closes in place: the page is not redrawn, so it does not move */
      mo.setAttribute("aria-expanded", String(!few));
      mo.addEventListener("click", function(){ var y = mo.getBoundingClientRect().top; hrStaffAll = !hrStaffAll; spaint(); mo.textContent = hrStaffAll ? L("Show fewer", "แสดงน้อยลง") : L("See all " + rows.length + " people", "ดูทั้งหมด " + rows.length + " คน"); mo.setAttribute("aria-expanded", String(hrStaffAll)); if (!hrStaffAll) window.scrollBy(0, mo.getBoundingClientRect().top - y); }); box.parentNode.insertBefore(mo, box.nextSibling);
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
