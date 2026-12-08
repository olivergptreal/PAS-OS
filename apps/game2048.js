// OUS-OS native app: 2048. Arrow keys / WASD or swipe. Undo once per move, best score saved.
// Contract: export default { open(root, os) }

const TILE = { 2: ["#eee4da", "#776e65"], 4: ["#ede0c8", "#776e65"], 8: ["#f2b179", "#fff"], 16: ["#f59563", "#fff"], 32: ["#f67c5f", "#fff"], 64: ["#f65e3b", "#fff"], 128: ["#edcf72", "#fff"], 256: ["#edcc61", "#fff"], 512: ["#edc850", "#fff"], 1024: ["#edc53f", "#fff"], 2048: ["#edc22e", "#fff"] };

export default {
  open(root, os) {
    root.innerHTML = `<style>
.g2{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:#faf8ef;color:#776e65;font:600 14px 'Segoe UI',system-ui,sans-serif;outline:0;container-type:size}
.g2-top{display:flex;gap:8px;align-items:center;width:min(92cqw,72cqh,440px)}
.g2-top h1{margin:0;font-size:34px;flex:1}
.g2-s{background:#bbada0;color:#fff;padding:4px 12px;border-radius:5px;text-align:center;min-width:64px}
.g2-s small{display:block;font-size:10px;color:#eee4da;text-transform:uppercase}
.g2 button{font:inherit;background:#8f7a66;color:#fff;border:0;border-radius:5px;padding:7px 12px;cursor:pointer}
.g2-b{position:relative;width:min(92cqw,72cqh,440px);aspect-ratio:1;background:#bbada0;border-radius:8px;padding:2.5%;box-sizing:border-box;display:grid;grid-template-columns:repeat(4,1fr);gap:2.5%;touch-action:none}
.g2-b i{background:rgba(238,228,218,.35);border-radius:5px}
.g2-t{position:absolute;display:grid;place-items:center;border-radius:5px;font-weight:700;transition:left .1s,top .1s;width:21.25%;height:21.25%}
.g2-t.new{animation:pop .18s}
@keyframes pop{0%{transform:scale(0)}100%{transform:scale(1)}}
.g2-over{position:absolute;inset:0;background:rgba(238,228,218,.75);display:none;place-items:center;text-align:center;font-size:30px;border-radius:8px}
.g2-hint{font-weight:400;font-size:12px;opacity:.75}
</style>
<div class="g2" tabindex="0">
  <div class="g2-top"><h1>2048</h1><div class="g2-s"><small>Score</small><span class="sc">0</span></div><div class="g2-s"><small>Best</small><span class="bs">0</span></div></div>
  <div class="g2-top" style="justify-content:flex-end"><span class="g2-hint" style="flex:1">Join the tiles, get to 2048!</span><button data-a="undo">Undo</button><button data-a="new">New game</button></div>
  <div class="g2-b"></div>
  <div class="g2-hint">Arrow keys, WASD, or swipe</div>
</div>`;
    const $ = s => root.querySelector(s), board = $(".g2-b"), wrap = $(".g2");
    let g, score, best = os.storage.get("best", 0), prev = null, won = false, id = 0;
    const saved = os.storage.get("game", null);
    function fresh() { g = Array.from({ length: 4 }, () => Array(4).fill(null)); score = 0; prev = null; won = false; add(); add(); draw(true); }
    function add() { const e = []; g.forEach((r, y) => r.forEach((c, x) => { if (!c) e.push([x, y]); })); if (!e.length) return; const [x, y] = e[Math.floor(Math.random() * e.length)]; g[y][x] = { v: Math.random() < .9 ? 2 : 4, id: ++id, isNew: true }; }
    function draw(all) {
      board.querySelectorAll(".g2-t,.g2-over").forEach(n => n.remove());
      if (!board.querySelector("i")) board.innerHTML = "<i></i>".repeat(16);
      g.forEach((r, y) => r.forEach((c, x) => {
        if (!c) return; const t = document.createElement("div"), [bg, fg] = TILE[c.v] || ["#3c3a32", "#fff"];
        t.className = "g2-t" + (c.isNew ? " new" : ""); c.isNew = false;
        Object.assign(t.style, { left: 2.5 + x * 23.75 + "%", top: 2.5 + y * 23.75 + "%", background: bg, color: fg, fontSize: `calc(min(92cqw,72cqh,440px) * ${c.v < 100 ? .11 : c.v < 1000 ? .09 : .07})` });
        t.textContent = c.v; board.appendChild(t);
      }));
      $(".sc").textContent = score; if (score > best) { best = score; os.storage.set("best", best); } $(".bs").textContent = best;
      os.storage.set("game", { g, score, won });
      if (!canMove()) { const o = document.createElement("div"); o.className = "g2-over"; o.style.display = "grid"; o.innerHTML = 'Game over!<br><button data-a="new" style="font-size:15px;margin-top:8px">Try again</button>'; board.appendChild(o); }
    }
    function canMove() { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const c = g[y][x]; if (!c) return true; if (x < 3 && g[y][x + 1]?.v === c.v) return true; if (y < 3 && g[y + 1][x]?.v === c.v) return true; } return false; }
    function move(dir) { // 0 left 1 up 2 right 3 down
      const before = JSON.stringify(g.map(r => r.map(c => c && c.v))), old = { g: JSON.parse(JSON.stringify(g)), score };
      for (let i = 0; i < 4; i++) {
        let line = [0, 1, 2, 3].map(j => dir === 0 ? g[i][j] : dir === 2 ? g[i][3 - j] : dir === 1 ? g[j][i] : g[3 - j][i]).filter(Boolean), out = [];
        while (line.length) { const a = line.shift(); if (line[0] && line[0].v === a.v) { line.shift(); const v = a.v * 2; score += v; out.push({ v, id: ++id }); if (v === 2048 && !won) { won = true; setTimeout(() => os.notify("2048", "You made 2048! Keep going for a higher score."), 150); } } else out.push(a); }
        while (out.length < 4) out.push(null);
        out.forEach((c, j) => { if (dir === 0) g[i][j] = c; else if (dir === 2) g[i][3 - j] = c; else if (dir === 1) g[j][i] = c; else g[3 - j][i] = c; });
      }
      if (JSON.stringify(g.map(r => r.map(c => c && c.v))) === before) return;
      prev = old; add(); draw();
    }
    const KEYS = { ArrowLeft: 0, a: 0, ArrowUp: 1, w: 1, ArrowRight: 2, d: 2, ArrowDown: 3, s: 3 };
    wrap.addEventListener("keydown", e => { const k = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (k !== undefined) { e.preventDefault(); move(k); } });
    let sx, sy; board.onpointerdown = e => { sx = e.clientX; sy = e.clientY; };
    board.onpointerup = e => { if (sx == null) return; const dx = e.clientX - sx, dy = e.clientY - sy; sx = null; if (Math.max(Math.abs(dx), Math.abs(dy)) < 25) return; move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 2 : 0) : (dy > 0 ? 3 : 1)); };
    wrap.addEventListener("click", e => { const a = e.target.dataset.a; if (a === "new") { fresh(); wrap.focus(); } if (a === "undo" && prev) { g = prev.g; score = prev.score; prev = null; draw(); wrap.focus(); } });
    if (saved && Array.isArray(saved.g)) { g = saved.g; score = saved.score || 0; won = !!saved.won; g.forEach(r => r.forEach(c => { if (c) { c.id = ++id; c.isNew = false; } })); draw(); } else fresh();
    setTimeout(() => wrap.focus(), 50);
  }
};
