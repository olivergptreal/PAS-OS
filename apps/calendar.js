// OUS-OS native app: Calendar (month view, events with times and colors, reminders while OUS-OS is open).
// Contract: export default { open(root, os) }

const pad = n => String(n).padStart(2, "0");
const ymd = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const COLORS = ["#3b82f6", "#22c55e", "#f59e0b", "#ef4444", "#a855f7", "#06b6d4"];

export default {
  open(root, os) {
    root.innerHTML = `<style>
.cal{display:flex;height:100%;background:var(--el);color:var(--fg);font:13px 'Segoe UI',system-ui,sans-serif}
.cal button,.cal input,.cal select{font:inherit;color:var(--fg)}
.cal button{border:1px solid var(--bd);background:rgba(128,128,128,.12);padding:5px 11px;cursor:pointer}
.cal button:hover{border-color:var(--ac)}
.cal button.go{background:var(--ac);border-color:var(--ac);color:#fff}
.cal-m{flex:1;display:flex;flex-direction:column;min-width:0}
.cal-top{display:flex;align-items:center;gap:6px;padding:8px 10px;border-bottom:1px solid var(--bd)}
.cal-top h2{flex:1;margin:0;font-size:17px;font-weight:600}
.cal-wd{display:grid;grid-template-columns:repeat(7,1fr);color:var(--dim);font-size:11px;text-transform:uppercase;padding:4px 0;text-align:center;border-bottom:1px solid var(--bd)}
.cal-g{flex:1;display:grid;grid-template-columns:repeat(7,1fr);grid-auto-rows:1fr;min-height:0}
.cal-c{border-right:1px solid rgba(128,128,128,.2);border-bottom:1px solid rgba(128,128,128,.2);padding:3px 4px;overflow:hidden;cursor:pointer;min-height:0}
.cal-c:hover{background:rgba(128,128,128,.1)}
.cal-c.out{opacity:.4}
.cal-c.sel{background:rgba(128,128,128,.18);box-shadow:inset 0 0 0 2px var(--ac)}
.cal-n{font-size:12px;display:inline-block;min-width:22px;height:22px;line-height:22px;text-align:center;border-radius:50%}
.cal-c.today .cal-n{background:var(--ac);color:#fff;font-weight:600}
.cal-e{font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:1px 4px;margin-top:2px;color:#fff;border-radius:2px}
.cal-s{width:270px;flex:none;border-left:1px solid var(--bd);display:flex;flex-direction:column}
.cal-s h3{margin:0;padding:12px 12px 4px;font-size:15px}
.cal-s .sub{padding:0 12px 8px;color:var(--dim);font-size:12px}
.cal-list{flex:1;overflow:auto;padding:0 8px}
.cal-it{display:flex;gap:8px;padding:8px 6px;border-bottom:1px solid rgba(128,128,128,.2);align-items:flex-start}
.cal-it i{width:4px;align-self:stretch;border-radius:2px;flex:none}
.cal-it div{flex:1;min-width:0}.cal-it small{color:var(--dim);display:block}
.cal-it button{padding:1px 7px;font-size:12px}
.cal-form{padding:10px 12px;border-top:1px solid var(--bd);display:grid;gap:6px}
.cal-form input,.cal-form select{width:100%;box-sizing:border-box;padding:6px 8px;border:1px solid var(--bd);background:transparent;outline:0}
.cal-form input:focus{border-color:var(--ac)}
.cal-form .row{display:flex;gap:6px}
.cal-dots{display:flex;gap:5px}.cal-dots b{width:18px;height:18px;border-radius:50%;cursor:pointer;border:2px solid transparent}.cal-dots b.on{border-color:var(--fg)}
.cal select option{background:var(--el)}
</style>
<div class="cal">
  <div class="cal-m">
    <div class="cal-top"><button data-a="prev">‹</button><button data-a="next">›</button><h2></h2><button data-a="today">Today</button></div>
    <div class="cal-wd"><span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span></div>
    <div class="cal-g"></div>
  </div>
  <div class="cal-s">
    <h3 class="cal-day"></h3><div class="sub cal-cnt"></div>
    <div class="cal-list"></div>
    <div class="cal-form">
      <input class="f-t" placeholder="New event title">
      <div class="row"><input class="f-time" type="time" title="Time (leave empty for all day)"><select class="f-rem" title="Reminder"><option value="">No reminder</option><option value="0">At start</option><option value="5">5 min before</option><option value="15">15 min before</option><option value="60">1 hour before</option></select></div>
      <div class="row" style="align-items:center"><div class="cal-dots"></div><span style="flex:1"></span><button class="go" data-a="add">Add</button></div>
    </div>
  </div>
</div>`;
    const $ = s => root.querySelector(s);
    let events = os.storage.get("events", []); if (!Array.isArray(events)) events = [];
    const today = new Date(); let view = new Date(today.getFullYear(), today.getMonth(), 1), sel = ymd(today), pick = COLORS[0];
    const saveEv = () => os.storage.set("events", events);
    const on = day => events.filter(e => e.date === day).sort((a, b) => (a.time || "").localeCompare(b.time || ""));
    $(".cal-dots").innerHTML = COLORS.map(c => `<b style="background:${c}" data-c="${c}"></b>`).join("");
    const markDot = () => root.querySelectorAll(".cal-dots b").forEach(b => b.classList.toggle("on", b.dataset.c === pick));
    $(".cal-dots").onclick = e => { if (e.target.dataset.c) { pick = e.target.dataset.c; markDot(); } };
    markDot();
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const fmtTime = t => { if (!t) return "All day"; const [h, m] = t.split(":"); const d = new Date(); d.setHours(+h, +m); return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); };

    function drawMonth() {
      $("h2").textContent = view.toLocaleDateString([], { month: "long", year: "numeric" });
      const first = new Date(view), startDay = new Date(first); startDay.setDate(1 - first.getDay());
      const g = $(".cal-g"); g.innerHTML = "";
      const rows = Math.ceil((first.getDay() + new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate()) / 7);
      g.style.gridTemplateRows = `repeat(${rows},1fr)`;
      for (let i = 0; i < rows * 7; i++) {
        const d = new Date(startDay); d.setDate(startDay.getDate() + i); const k = ymd(d);
        const c = document.createElement("div");
        c.className = "cal-c" + (d.getMonth() !== view.getMonth() ? " out" : "") + (k === ymd(today) ? " today" : "") + (k === sel ? " sel" : "");
        const ev = on(k);
        c.innerHTML = `<span class="cal-n">${d.getDate()}</span>` + ev.slice(0, 3).map(e => `<div class="cal-e" style="background:${e.color}">${esc(e.title)}</div>`).join("") + (ev.length > 3 ? `<div style="font-size:11px;color:var(--dim)">+${ev.length - 3} more</div>` : "");
        c.onclick = () => { sel = k; if (d.getMonth() !== view.getMonth()) view = new Date(d.getFullYear(), d.getMonth(), 1); drawAll(); };
        g.appendChild(c);
      }
    }
    function drawSide() {
      const d = new Date(sel + "T12:00");
      $(".cal-day").textContent = d.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });
      const ev = on(sel); $(".cal-cnt").textContent = ev.length ? ev.length + " event" + (ev.length > 1 ? "s" : "") : "No events";
      $(".cal-list").innerHTML = ev.map(e => `<div class="cal-it"><i style="background:${e.color}"></i><div><b>${esc(e.title)}</b><small>${fmtTime(e.time)}${e.rem !== "" && e.rem != null && e.time ? " · 🔔" : ""}</small></div><button data-del="${e.id}" title="Delete">✕</button></div>`).join("");
    }
    const drawAll = () => { drawMonth(); drawSide(); };
    $(".cal-list").onclick = e => { const id = e.target.dataset.del; if (!id) return; events = events.filter(x => x.id !== id); saveEv(); drawAll(); };
    function add() {
      const t = $(".f-t").value.trim(); if (!t) return $(".f-t").focus();
      events.push({ id: Date.now().toString(36), date: sel, title: t, time: $(".f-time").value, rem: $(".f-rem").value, color: pick });
      saveEv(); $(".f-t").value = ""; drawAll();
    }
    $("[data-a=add]").onclick = add; $(".f-t").onkeydown = e => { if (e.key === "Enter") add(); };
    $("[data-a=prev]").onclick = () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); drawMonth(); };
    $("[data-a=next]").onclick = () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); drawMonth(); };
    $("[data-a=today]").onclick = () => { view = new Date(today.getFullYear(), today.getMonth(), 1); sel = ymd(today); drawAll(); };
    drawAll();
    // reminders: checked every 20 seconds while the Calendar window is open
    const fired = new Set(os.storage.get("fired", []));
    const tick = () => {
      if (!root.isConnected) return clearInterval(timer);
      const now = Date.now();
      events.forEach(e => {
        if (!e.time || e.rem === "" || e.rem == null || fired.has(e.id)) return;
        const at = new Date(e.date + "T" + e.time).getTime() - (+e.rem) * 60000;
        if (now >= at && now - at < 10 * 60000) { fired.add(e.id); os.storage.set("fired", [...fired].slice(-200)); os.notify("📅 " + e.title, fmtTime(e.time) + (+e.rem ? " (in " + e.rem + " min)" : " (now)")); }
      });
    };
    const timer = setInterval(tick, 20000); tick();
    const todays = on(ymd(today));
    if (todays.length) os.notify("Today's calendar", todays.map(e => fmtTime(e.time) + " " + e.title).join(", ").slice(0, 140));
  }
};
