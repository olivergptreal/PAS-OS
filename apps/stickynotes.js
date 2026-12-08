// OUS-OS native app: Sticky Notes (colored notes that save as you type; drag to reorder).
// Contract: export default { open(root, os) }

const COLORS = { yellow: "#fff59d", pink: "#f8bbd0", green: "#c5e1a5", blue: "#b3e5fc", purple: "#d1c4e9", orange: "#ffcc80" };

export default {
  open(root, os) {
    root.innerHTML = `<style>
.sn{display:flex;flex-direction:column;height:100%;background:var(--el);color:var(--fg);font:13px 'Segoe UI',system-ui,sans-serif}
.sn-top{display:flex;gap:6px;padding:8px 10px;border-bottom:1px solid var(--bd);align-items:center}
.sn-top button{font:inherit;color:var(--fg);border:1px solid var(--bd);background:rgba(128,128,128,.12);padding:5px 11px;cursor:pointer}
.sn-top button:hover{border-color:var(--ac)}
.sn-top input{flex:1;font:inherit;color:var(--fg);border:1px solid var(--bd);background:transparent;padding:5px 8px;outline:0}
.sn-g{flex:1;overflow:auto;padding:12px;display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:12px;align-content:start}
.sn-n{position:relative;min-height:170px;display:flex;flex-direction:column;box-shadow:0 3px 10px rgba(0,0,0,.25);color:#222;transform:rotate(var(--r));transition:transform .15s}
.sn-n:hover{transform:rotate(0) scale(1.02);z-index:1}
.sn-n.drag{opacity:.4}
.sn-h{display:flex;gap:4px;padding:4px 6px;cursor:grab;background:rgba(0,0,0,.06)}
.sn-h i{width:12px;height:12px;border-radius:50%;cursor:pointer;border:1px solid rgba(0,0,0,.2)}
.sn-h span{flex:1}
.sn-h button{border:0;background:none;cursor:pointer;color:#555;font-size:13px;padding:0 3px}
.sn-n textarea{flex:1;border:0;background:transparent;resize:none;outline:0;padding:8px 10px;font:14px/1.45 'Segoe Print','Comic Sans MS','Segoe UI',sans-serif;color:#222}
.sn-d{font-size:10px;color:#666;padding:0 10px 5px}
.sn-e{color:var(--dim);grid-column:1/-1;text-align:center;padding:40px}
</style>
<div class="sn"><div class="sn-top"><button data-a="add">＋ New note</button><input placeholder="Search notes…"></div><div class="sn-g"></div></div>`;
    const $ = s => root.querySelector(s);
    let notes = os.storage.get("notes", null);
    if (!Array.isArray(notes)) notes = [{ id: "n1", text: "Welcome to Sticky Notes!\n\nType here. Notes save automatically.", color: "yellow", t: Date.now() }];
    const save = () => os.storage.set("notes", notes);
    let dragId = null;
    function draw() {
      const q = $("input").value.toLowerCase(), g = $(".sn-g");
      const show = notes.filter(n => !q || n.text.toLowerCase().includes(q));
      g.innerHTML = show.length ? "" : `<div class="sn-e">${q ? "No notes match." : "No notes. Press ＋ New note."}</div>`;
      show.forEach(n => {
        const d = document.createElement("div"); d.className = "sn-n"; d.style.background = COLORS[n.color] || COLORS.yellow;
        d.style.setProperty("--r", ((n.id.charCodeAt(n.id.length - 1) % 5) - 2) * .6 + "deg");
        d.innerHTML = `<div class="sn-h" draggable="true">${Object.entries(COLORS).map(([k, c]) => `<i style="background:${c}" data-c="${k}" title="${k}"></i>`).join("")}<span></span><button data-x title="Delete">🗑</button></div><textarea spellcheck="false"></textarea><div class="sn-d"></div>`;
        const ta = d.querySelector("textarea"); ta.value = n.text;
        const stamp = () => d.querySelector(".sn-d").textContent = new Date(n.t).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
        stamp();
        ta.oninput = () => { n.text = ta.value; n.t = Date.now(); stamp(); save(); };
        d.querySelector(".sn-h").onclick = e => {
          if (e.target.dataset.c) { n.color = e.target.dataset.c; d.style.background = COLORS[n.color]; save(); }
          if (e.target.hasAttribute("data-x") && (!n.text.trim() || confirm("Delete this note?"))) { notes = notes.filter(x => x !== n); save(); draw(); }
        };
        const h = d.querySelector(".sn-h");
        h.ondragstart = e => { dragId = n.id; d.classList.add("drag"); e.dataTransfer.effectAllowed = "move"; };
        h.ondragend = () => { d.classList.remove("drag"); dragId = null; };
        d.ondragover = e => { if (dragId && dragId !== n.id) e.preventDefault(); };
        d.ondrop = e => { e.preventDefault(); const from = notes.findIndex(x => x.id === dragId), to = notes.indexOf(n); if (from < 0) return; const [m] = notes.splice(from, 1); notes.splice(to, 0, m); save(); draw(); };
        g.appendChild(d);
      });
    }
    $("[data-a=add]").onclick = () => { const colors = Object.keys(COLORS); notes.unshift({ id: "n" + Date.now().toString(36), text: "", color: colors[notes.length % colors.length], t: Date.now() }); save(); $("input").value = ""; draw(); root.querySelector(".sn-n textarea")?.focus(); };
    $("input").oninput = draw;
    draw();
  }
};
