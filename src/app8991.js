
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
