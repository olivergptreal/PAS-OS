// OUS-OS native app: Minesweeper (3 levels, flags, chording, timer, best times).
// Left-click opens, right-click (or long-press) flags, click a number to open around it when its flags are set.
// Contract: export default { open(root, os) }

const LEVELS = { easy: [9, 9, 10], medium: [16, 16, 40], hard: [30, 16, 99] };
const NUM = ["", "#1e66f5", "#40a02b", "#d20f39", "#7c3aed", "#b45309", "#0891b2", "#111", "#666"];

export default {
  open(root, os) {
    root.innerHTML = `<style>
.ms{height:100%;display:flex;flex-direction:column;align-items:center;background:var(--el);color:var(--fg);font:13px 'Segoe UI',system-ui,sans-serif;overflow:auto}
.ms-top{display:flex;gap:8px;align-items:center;padding:10px}
.ms-top button,.ms-top select{font:inherit;color:var(--fg);border:1px solid var(--bd);background:rgba(128,128,128,.12);padding:5px 10px;cursor:pointer}
.ms select option{background:var(--el)}
.ms-led{font:700 20px Consolas,monospace;background:#111;color:#f43f5e;padding:2px 8px;min-width:54px;text-align:center}
.ms-face{font-size:22px!important;padding:2px 8px!important}
.ms-g{display:grid;gap:2px;padding:6px;background:rgba(128,128,128,.25);user-select:none;margin-bottom:12px}
.ms-c{width:26px;height:26px;display:grid;place-items:center;font:700 15px 'Segoe UI',sans-serif;cursor:pointer;background:linear-gradient(145deg,#cfd6e0,#9aa5b5);border-radius:3px}
.ms-c:hover{filter:brightness(1.08)}
.ms-c.o{background:#e8ecf1;cursor:default}
.ms-c.boom{background:#ef4444}
.ms-msg{min-height:18px;color:var(--dim)}
</style>
<div class="ms"><div class="ms-top"><select><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select><span class="ms-led ms-left">010</span><button class="ms-face" title="New game">🙂</button><span class="ms-led ms-time">000</span></div><div class="ms-g"></div><div class="ms-msg"></div></div>`;
    const $ = s => root.querySelector(s);
    let level = os.storage.get("level", "easy"), W, H, M, cells, opened, flags, over, started, timer, t0;
    $("select").value = level;
    const led = n => String(Math.max(-99, Math.min(999, n))).padStart(3, "0");
    const best = () => os.storage.get("best", {});
    function newGame() {
      [W, H, M] = LEVELS[level]; clearInterval(timer); over = false; started = false; opened = 0; flags = 0;
      cells = Array.from({ length: W * H }, () => ({ mine: false, n: 0, open: false, flag: false }));
      const g = $(".ms-g"); g.style.gridTemplateColumns = `repeat(${W},26px)`; g.innerHTML = "";
      cells.forEach((c, i) => { const d = document.createElement("div"); d.className = "ms-c"; d.dataset.i = i; c.el = d; g.appendChild(d); });
      $(".ms-face").textContent = "🙂"; $(".ms-left").textContent = led(M); $(".ms-time").textContent = "000";
      const b = best()[level]; $(".ms-msg").textContent = b ? "Best time: " + b + "s" : "";
    }
    const around = i => { const x = i % W, y = Math.floor(i / W), r = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < W && ny < H) r.push(ny * W + nx); } return r; };
    function plant(safe) { // the first click and its neighbours are never mines
      const no = new Set([safe, ...around(safe)]); let left = M;
      while (left) { const i = Math.floor(Math.random() * W * H); if (cells[i].mine || no.has(i)) continue; cells[i].mine = true; left--; }
      cells.forEach((c, i) => c.n = around(i).filter(j => cells[j].mine).length);
      started = true; t0 = Date.now(); timer = setInterval(() => $(".ms-time").textContent = led(Math.floor((Date.now() - t0) / 1000)), 250);
    }
    function open(i) {
      const st = [i];
      while (st.length) {
        const k = st.pop(), c = cells[k]; if (c.open || c.flag) continue;
        c.open = true; opened++; c.el.classList.add("o");
        if (c.mine) return lose(k);
        if (c.n) { c.el.textContent = c.n; c.el.style.color = NUM[c.n]; } else around(k).forEach(j => st.push(j));
      }
      if (opened === W * H - M) win();
    }
    function lose(k) {
      over = true; clearInterval(timer); $(".ms-face").textContent = "😵"; cells[k].el.classList.add("boom");
      cells.forEach(c => { if (c.mine && !c.flag) { c.el.textContent = "💣"; c.el.classList.add("o"); } else if (!c.mine && c.flag) c.el.textContent = "❌"; });
      $(".ms-msg").textContent = "Boom! Press 🙂 to try again.";
    }
    function win() {
      over = true; clearInterval(timer); $(".ms-face").textContent = "😎"; const s = Math.floor((Date.now() - t0) / 1000);
      cells.forEach(c => { if (c.mine && !c.flag) c.el.textContent = "🚩"; }); $(".ms-left").textContent = "000";
      const b = best(); const rec = !b[level] || s < b[level]; if (rec) { b[level] = s; os.storage.set("best", b); }
      $(".ms-msg").textContent = "You win in " + s + "s!" + (rec ? " New best time!" : "");
      os.notify("Minesweeper", "You won " + level + " in " + s + " seconds!");
    }
    function flag(i) { const c = cells[i]; if (c.open || over) return; c.flag = !c.flag; flags += c.flag ? 1 : -1; c.el.textContent = c.flag ? "🚩" : ""; $(".ms-left").textContent = led(M - flags); }
    function click(i) {
      if (over) return; const c = cells[i];
      if (!started) plant(i);
      if (c.open && c.n) { const ar = around(i); if (ar.filter(j => cells[j].flag).length === c.n) ar.forEach(j => !cells[j].open && !cells[j].flag && !over && open(j)); return; }
      open(i);
    }
    const g = $(".ms-g");
    g.onclick = e => { const i = e.target.dataset.i; if (i !== undefined) click(+i); };
    g.oncontextmenu = e => { e.preventDefault(); const i = e.target.dataset.i; if (i !== undefined) flag(+i); };
    let press; g.onpointerdown = e => { if (!over && e.button === 0) $(".ms-face").textContent = "😮"; if (e.pointerType === "touch") { const i = e.target.dataset.i; press = setTimeout(() => { press = "done"; flag(+i); }, 450); } };
    g.onpointerup = () => { if (!over) $(".ms-face").textContent = "🙂"; if (press && press !== "done") clearTimeout(press); };
    g.addEventListener("click", e => { if (press === "done") { e.stopImmediatePropagation(); press = null; } }, true);
    $(".ms-face").onclick = newGame;
    $("select").onchange = e => { level = e.target.value; os.storage.set("level", level); newGame(); };
    newGame();
  }
};
