// OUS-OS native app: Solitaire (Klondike, draw 1 or 3). Click a card to pick it up, click where it goes.
// Double-click sends a card to the foundations. Undo, auto-finish, moves and time.
// Contract: export default { open(root, os) }

const SUITS = ["♠", "♥", "♦", "♣"], RED = s => s === 1 || s === 2, RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];

export default {
  open(root, os) {
    root.innerHTML = `<style>
.so{height:100%;display:flex;flex-direction:column;background:radial-gradient(circle at 50% 30%,#1f7a3f,#0b4a24);color:#fff;font:13px 'Segoe UI',system-ui,sans-serif;user-select:none}
.so-top{display:flex;gap:8px;align-items:center;padding:8px 10px;background:rgba(0,0,0,.25)}
.so-top button,.so-top select{font:inherit;color:#fff;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.1);padding:4px 10px;cursor:pointer}
.so-top select option{color:#000}
.so-top span{opacity:.85}
.so-b{flex:1;overflow:auto;padding:12px;--cw:min(86px,calc((100cqw - 24px - 60px) / 7));container-type:inline-size}
.so-row{display:grid;grid-template-columns:repeat(7,var(--cw));gap:10px;justify-content:center;margin-bottom:14px}
.so-slot{width:var(--cw);aspect-ratio:5/7;border:2px dashed rgba(255,255,255,.25);border-radius:7px;position:relative;cursor:pointer}
.so-col{position:relative;width:var(--cw);min-height:calc(var(--cw)*1.4)}
.so-c{position:absolute;left:0;width:var(--cw);aspect-ratio:5/7;border-radius:7px;background:#fff;color:#111;box-shadow:0 1px 3px rgba(0,0,0,.45);cursor:pointer;font:600 calc(var(--cw)*.2) 'Segoe UI',sans-serif;padding:3px 5px;box-sizing:border-box;line-height:1.05}
.so-c.r{color:#d11d2e}
.so-c b{position:absolute;right:6px;bottom:2px;font-size:calc(var(--cw)*.42);font-weight:400}
.so-c.down{background:repeating-linear-gradient(45deg,#3b5bdb 0 6px,#2f4bc4 6px 12px);border:3px solid #fff}
.so-c.sel{outline:3px solid #fde047;outline-offset:-1px;transform:translateY(-3px)}
.so-win{position:absolute;inset:0;display:none;place-items:center;background:rgba(0,0,0,.5);font-size:26px;font-weight:700;text-align:center}
.so-win button{font-size:15px;margin-top:12px;padding:8px 18px;border:0;background:#fde047;cursor:pointer}
</style>
<div class="so" style="position:relative">
  <div class="so-top"><button data-a="new">New game</button><select><option value="1">Draw 1</option><option value="3">Draw 3</option></select><button data-a="undo">↶ Undo</button><button data-a="auto">Auto finish</button><span style="flex:1"></span><span class="so-stat"></span></div>
  <div class="so-b"><div class="so-row so-up"></div><div class="so-row so-tab"></div></div>
  <div class="so-win"><div>🎉 You won!<br><span class="so-ws" style="font-size:15px;font-weight:400"></span><br><button data-a="new">Play again</button></div></div>
</div>`;
    const $ = s => root.querySelector(s);
    let draw = +os.storage.get("draw", 1), S, hist, sel = null, moves = 0, t0 = 0, timer;
    $("select").value = String(draw);
    const clone = o => JSON.parse(JSON.stringify(o));
    function deal() {
      const deck = []; for (let s = 0; s < 4; s++) for (let r = 0; r < 13; r++) deck.push({ s, r, up: false });
      for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
      S = { stock: [], waste: [], found: [[], [], [], []], tab: [[], [], [], [], [], [], []] };
      for (let c = 0; c < 7; c++) for (let k = 0; k <= c; k++) { const card = deck.pop(); card.up = k === c; S.tab[c].push(card); }
      S.stock = deck; hist = []; sel = null; moves = 0; t0 = 0; clearInterval(timer); $(".so-win").style.display = "none"; render();
    }
    const push = () => { hist.push(clone(S)); if (hist.length > 200) hist.shift(); moves++; if (!t0) { t0 = Date.now(); timer = setInterval(stat, 1000); } };
    const stat = () => { const s = t0 ? Math.floor((Date.now() - t0) / 1000) : 0; $(".so-stat").textContent = "Moves " + moves + " · " + Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
    const canFound = (card, f) => f.length ? f[f.length - 1].s === card.s && f[f.length - 1].r === card.r - 1 : card.r === 0;
    const canTab = (card, col) => col.length ? (col[col.length - 1].up && RED(col[col.length - 1].s) !== RED(card.s) && col[col.length - 1].r === card.r + 1) : card.r === 12;
    function cardsAt(p) { // p = {src:'waste'|'tab'|'found', i, k}
      if (p.src === "waste") return S.waste.slice(-1);
      if (p.src === "found") return S.found[p.i].slice(-1);
      return S.tab[p.i].slice(p.k);
    }
    function take(p) { if (p.src === "waste") S.waste.pop(); else if (p.src === "found") S.found[p.i].pop(); else { S.tab[p.i].splice(p.k); const c = S.tab[p.i]; if (c.length && !c[c.length - 1].up) c[c.length - 1].up = true; } }
    function moveTo(p, dst) { // dst = {to:'tab'|'found', i}
      const cs = cardsAt(p); if (!cs.length) return false;
      if (dst.to === "found") { if (cs.length !== 1 || !canFound(cs[0], S.found[dst.i])) return false; push(); take(p); S.found[dst.i].push(cs[0]); }
      else { if (p.src === "tab" && p.i === dst.i) return false; if (!canTab(cs[0], S.tab[dst.i])) return false; push(); take(p); S.tab[dst.i].push(...cs); }
      return true;
    }
    function toFound(p) { const cs = cardsAt(p); if (cs.length !== 1) return false; for (let i = 0; i < 4; i++) if (canFound(cs[0], S.found[i])) return moveTo(p, { to: "found", i }); return false; }
    function stockClick() {
      push();
      if (!S.stock.length) { S.stock = S.waste.reverse().map(c => ({ ...c, up: false })); S.waste = []; }
      else for (let n = 0; n < draw && S.stock.length; n++) { const c = S.stock.pop(); c.up = true; S.waste.push(c); }
      sel = null; render();
    }
    const cardHTML = (c, extra = "") => c.up ? `<div class="so-c${RED(c.s) ? " r" : ""}${extra}">${RANKS[c.r]}${SUITS[c.s]}<b>${SUITS[c.s]}</b></div>` : `<div class="so-c down${extra}"></div>`;
    const isSel = (src, i, k) => sel && sel.src === src && sel.i === i && (src !== "tab" || k >= sel.k);
    function render() {
      const up = $(".so-up"); up.innerHTML = "";
      const stock = document.createElement("div"); stock.className = "so-slot"; stock.title = "Draw";
      if (S.stock.length) stock.innerHTML = cardHTML({ up: false }).replace('class="so-c', 'style="top:0" class="so-c');
      else stock.innerHTML = '<div style="position:absolute;inset:0;display:grid;place-items:center;font-size:28px;opacity:.6">↻</div>';
      stock.onclick = stockClick; up.appendChild(stock);
      const waste = document.createElement("div"); waste.className = "so-slot"; waste.style.borderColor = "transparent";
      const vis = S.waste.slice(-Math.min(3, draw === 3 ? 3 : 1));
      waste.innerHTML = vis.map((c, j) => cardHTML(c, j === vis.length - 1 && isSel("waste") ? " sel" : "").replace('class="so-c', `style="top:0;left:${j * 18}%" class="so-c`)).join("");
      waste.onclick = () => { if (!S.waste.length) return; pick({ src: "waste" }); };
      waste.ondblclick = () => { if (toFound({ src: "waste" })) { sel = null; render(); } };
      up.appendChild(waste); up.appendChild(document.createElement("div"));
      S.found.forEach((f, i) => {
        const d = document.createElement("div"); d.className = "so-slot";
        d.innerHTML = f.length ? cardHTML(f[f.length - 1], isSel("found", i) ? " sel" : "").replace('class="so-c', 'style="top:0" class="so-c') : `<div style="position:absolute;inset:0;display:grid;place-items:center;font-size:30px;opacity:.35">${SUITS[i]}</div>`;
        d.onclick = () => { if (sel) { if (moveTo(sel, { to: "found", i })) { sel = null; return render(); } sel = null; return render(); } if (f.length) pick({ src: "found", i }); };
        up.appendChild(d);
      });
      const tab = $(".so-tab"); tab.innerHTML = "";
      S.tab.forEach((col, i) => {
        const d = document.createElement("div"); d.className = "so-col";
        let y = 0; const parts = [];
        col.forEach((c, k) => { parts.push(cardHTML(c, isSel("tab", i, k) ? " sel" : "").replace('class="so-c', `data-k="${k}" style="top:${y}px" class="so-c`)); y += c.up ? 26 : 10; });
        d.innerHTML = parts.join("") || '<div class="so-slot" style="border-style:solid;opacity:.4"></div>';
        d.style.height = `calc(${y}px + var(--cw) * 1.4)`;
        d.onclick = e => {
          const k = e.target.closest("[data-k]") ? +e.target.closest("[data-k]").dataset.k : null;
          if (sel) { const ok = moveTo(sel, { to: "tab", i }); const was = sel; sel = null; if (!ok && k !== null && col[k].up && !(was.src === "tab" && was.i === i)) sel = { src: "tab", i, k }; return render(); }
          if (k === null) return;
          if (!col[k].up) { if (k === col.length - 1) { push(); col[k].up = true; render(); } return; }
          pick({ src: "tab", i, k });
        };
        d.ondblclick = e => { const el = e.target.closest("[data-k]"); if (!el || +el.dataset.k !== col.length - 1) return; sel = null; if (toFound({ src: "tab", i, k: col.length - 1 })) render(); };
        tab.appendChild(d);
      });
      stat();
      if (S.found.every(f => f.length === 13)) { clearInterval(timer); const s = Math.floor((Date.now() - t0) / 1000); $(".so-ws").textContent = moves + " moves in " + Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); $(".so-win").style.display = "grid"; const w = os.storage.get("wins", 0) + 1; os.storage.set("wins", w); os.notify("Solitaire", "You won! Total wins: " + w); }
    }
    function pick(p) { sel = sel && sel.src === p.src && sel.i === p.i && sel.k === p.k ? null : p; render(); }
    function autoFinish() {
      if (S.stock.length || S.waste.length || S.tab.some(c => c.some(x => !x.up))) { os.notify("Solitaire", "Auto finish works once every card is face up and the draw pile is empty."); return; }
      const step = () => { for (let i = 0; i < 7; i++) { const c = S.tab[i]; if (c.length && toFound({ src: "tab", i, k: c.length - 1 })) { render(); return setTimeout(step, 70); } } };
      step();
    }
    root.querySelector(".so").addEventListener("click", e => {
      const a = e.target.dataset.a; if (!a) return;
      if (a === "new") deal();
      if (a === "undo" && hist.length) { S = hist.pop(); moves = Math.max(0, moves - 1); sel = null; render(); }
      if (a === "auto") autoFinish();
    });
    $("select").onchange = e => { draw = +e.target.value; os.storage.set("draw", draw); deal(); };
    deal();
  }
};
