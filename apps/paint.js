// OUS-OS native app: Paint (brush, eraser, shapes, fill, text, undo/redo, save to Files).
// Contract: export default { open(root, os) } — root is the window body, os has storage/setTitle/notify/sys.

const PALETTE = ["#000000", "#ffffff", "#7f7f7f", "#c3c3c3", "#880015", "#b97a57", "#ed1c24", "#ffaec9", "#ff7f27", "#ffc90e", "#fff200", "#efe4b0", "#22b14c", "#b5e61d", "#00a2e8", "#99d9ea", "#3f48cc", "#7092be", "#a349a4", "#c8bfe7"];
const TOOLS = [["brush", "✏️", "Brush (B)"], ["eraser", "🧽", "Eraser (E)"], ["line", "╱", "Line (L)"], ["rect", "▭", "Rectangle (R)"], ["ellipse", "◯", "Ellipse (O)"], ["fill", "🪣", "Fill (F)"], ["text", "T", "Text (T)"], ["pick", "💧", "Color picker (I)"]];

export default {
  open(root, os) {
    root.innerHTML = `<style>
.pt{display:flex;flex-direction:column;height:100%;background:var(--el);color:var(--fg);font:13px 'Segoe UI',system-ui,sans-serif}
.pt button,.pt input,.pt select{font:inherit;color:var(--fg)}
.pt-bar{display:flex;align-items:center;gap:6px;padding:6px 8px;border-bottom:1px solid var(--bd);flex-wrap:wrap}
.pt-bar button{border:1px solid var(--bd);background:rgba(128,128,128,.12);padding:4px 9px;cursor:pointer;min-width:30px}
.pt-bar button:hover{border-color:var(--ac)}
.pt-bar button.on{background:var(--ac);border-color:var(--ac);color:#fff}
.pt-sep{width:1px;height:24px;background:var(--bd);margin:0 2px}
.pt-pal{display:grid;grid-template-columns:repeat(10,16px);gap:2px}
.pt-pal i{width:16px;height:16px;border:1px solid rgba(128,128,128,.5);cursor:pointer;display:block}
.pt-cur{width:30px;height:30px;border:2px solid var(--bd);padding:0;cursor:pointer;background:none}
.pt-area{flex:1;overflow:auto;background:rgba(128,128,128,.18);padding:12px;min-height:0}
.pt-area canvas{background:#fff;box-shadow:0 2px 10px rgba(0,0,0,.25);cursor:crosshair;display:block;touch-action:none}
.pt-st{display:flex;gap:16px;padding:3px 10px;border-top:1px solid var(--bd);color:var(--dim);font-size:12px}
.pt label{display:flex;align-items:center;gap:5px}
.pt input[type=range]{width:80px}
.pt select{background:var(--el);border:1px solid var(--bd);padding:3px}
</style>
<div class="pt">
  <div class="pt-bar">
    <button data-a="new" title="New picture">New</button>
    <button data-a="open" title="Open an image from your computer">Open</button>
    <button data-a="save" title="Save to Files (Pictures)">Save</button>
    <button data-a="dl" title="Download as PNG">⬇</button>
    <span class="pt-sep"></span>
    <button data-a="undo" title="Undo (Ctrl+Z)">↶</button><button data-a="redo" title="Redo (Ctrl+Y)">↷</button>
    <span class="pt-sep"></span>
    <span class="pt-tools"></span>
    <span class="pt-sep"></span>
    <label title="Size">Size <input type="range" min="1" max="60" value="4" data-k="size"><span class="pt-sz">4</span></label>
    <label title="Fill shapes"><input type="checkbox" data-k="filled"> Filled</label>
    <span class="pt-sep"></span>
    <input type="color" class="pt-cur" value="#000000" title="Pick any color">
    <div class="pt-pal"></div>
  </div>
  <div class="pt-area"><canvas></canvas></div>
  <div class="pt-st"><span class="pt-pos"></span><span class="pt-dim"></span><span class="pt-hint">Right-click draws with white.</span></div>
  <input type="file" accept="image/*" hidden>
</div>`;
    const $ = s => root.querySelector(s);
    const cv = $("canvas"), cx = cv.getContext("2d", { willReadFrequently: true });
    let tool = "brush", color = "#000000", size = 4, filled = false, W = 900, H = 560, name = "Untitled";
    const undo = [], redo = [];
    const snap = () => { undo.push(cx.getImageData(0, 0, cv.width, cv.height)); if (undo.length > 40) undo.shift(); redo.length = 0; };
    function setup(w, h) { W = w; H = h; cv.width = w; cv.height = h; cx.fillStyle = "#fff"; cx.fillRect(0, 0, w, h); undo.length = redo.length = 0; $(".pt-dim").textContent = w + " × " + h + " px"; }
    setup(W, H);
    // restore last drawing
    const last = os.storage.get("last", null);
    if (last) { const im = new Image(); im.onload = () => { setup(im.width, im.height); cx.drawImage(im, 0, 0); }; im.src = last; }
    const keep = () => { try { os.storage.set("last", cv.toDataURL("image/png")); } catch {} };

    $(".pt-tools").innerHTML = TOOLS.map(([k, ic, t]) => `<button data-t="${k}" title="${t}">${ic}</button>`).join("");
    const markTool = () => root.querySelectorAll("[data-t]").forEach(b => b.classList.toggle("on", b.dataset.t === tool));
    markTool();
    $(".pt-pal").innerHTML = PALETTE.map(c => `<i style="background:${c}" data-c="${c}"></i>`).join("");
    const setColor = c => { color = c; $(".pt-cur").value = c; };
    $(".pt-pal").onclick = e => { if (e.target.dataset.c) setColor(e.target.dataset.c); };
    $(".pt-cur").oninput = e => color = e.target.value;
    root.querySelector("[data-k=size]").oninput = e => { size = +e.target.value; $(".pt-sz").textContent = size; };
    root.querySelector("[data-k=filled]").onchange = e => filled = e.target.checked;

    const pos = e => { const r = cv.getBoundingClientRect(); return [Math.round((e.clientX - r.left) * cv.width / r.width), Math.round((e.clientY - r.top) * cv.height / r.height)]; };
    let drawing = false, start = null, base = null, useColor = color;
    function shape(x0, y0, x1, y1) {
      cx.putImageData(base, 0, 0);
      cx.strokeStyle = cx.fillStyle = useColor; cx.lineWidth = size; cx.lineCap = cx.lineJoin = "round";
      cx.beginPath();
      if (tool === "line") { cx.moveTo(x0, y0); cx.lineTo(x1, y1); cx.stroke(); return; }
      if (tool === "rect") cx.rect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0));
      if (tool === "ellipse") cx.ellipse((x0 + x1) / 2, (y0 + y1) / 2, Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2, 0, 0, Math.PI * 2);
      filled ? cx.fill() : cx.stroke();
    }
    function flood(x, y, hex) {
      const img = cx.getImageData(0, 0, cv.width, cv.height), d = img.data, w = cv.width, h = cv.height;
      const i0 = (y * w + x) * 4, t = [d[i0], d[i0 + 1], d[i0 + 2], d[i0 + 3]];
      const n = parseInt(hex.slice(1), 16), c = [n >> 16 & 255, n >> 8 & 255, n & 255, 255];
      if (t.every((v, i) => Math.abs(v - c[i]) < 2)) return;
      const same = i => Math.abs(d[i] - t[0]) < 30 && Math.abs(d[i + 1] - t[1]) < 30 && Math.abs(d[i + 2] - t[2]) < 30 && Math.abs(d[i + 3] - t[3]) < 30;
      const st = [[x, y]];
      while (st.length) {
        let [px, py] = st.pop(); let i = (py * w + px) * 4;
        while (px >= 0 && same(i)) { px--; i -= 4; }
        px++; i += 4; let up = false, dn = false;
        while (px < w && same(i)) {
          d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
          if (py > 0) { const u = same(i - w * 4); if (u && !up) { st.push([px, py - 1]); up = true; } else if (!u) up = false; }
          if (py < h - 1) { const b = same(i + w * 4); if (b && !dn) { st.push([px, py + 1]); dn = true; } else if (!b) dn = false; }
          px++; i += 4;
        }
      }
      cx.putImageData(img, 0, 0);
    }
    cv.oncontextmenu = e => e.preventDefault();
    cv.onpointerdown = e => {
      const [x, y] = pos(e); useColor = e.button === 2 ? "#ffffff" : color;
      if (tool === "pick") { const p = cx.getImageData(x, y, 1, 1).data; setColor("#" + [p[0], p[1], p[2]].map(v => v.toString(16).padStart(2, "0")).join("")); tool = "brush"; markTool(); return; }
      if (tool === "fill") { snap(); flood(x, y, useColor); keep(); return; }
      if (tool === "text") {
        const t = prompt("Text to add:"); if (!t) return; snap();
        cx.fillStyle = useColor; cx.font = Math.max(12, size * 4) + "px 'Segoe UI', sans-serif"; cx.textBaseline = "top"; cx.fillText(t, x, y); keep(); return;
      }
      snap(); drawing = true; start = [x, y]; cv.setPointerCapture(e.pointerId);
      if (tool === "brush" || tool === "eraser") { cx.strokeStyle = tool === "eraser" ? "#ffffff" : useColor; cx.lineWidth = tool === "eraser" ? size * 3 : size; cx.lineCap = cx.lineJoin = "round"; cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x + .1, y); cx.stroke(); }
      else base = cx.getImageData(0, 0, cv.width, cv.height);
    };
    cv.onpointermove = e => {
      const [x, y] = pos(e); $(".pt-pos").textContent = x + ", " + y + " px";
      if (!drawing) return;
      if (tool === "brush" || tool === "eraser") { cx.lineTo(x, y); cx.stroke(); }
      else shape(start[0], start[1], x, y);
    };
    cv.onpointerup = () => { if (drawing) { drawing = false; keep(); } };

    function doUndo() { if (!undo.length) return; redo.push(cx.getImageData(0, 0, cv.width, cv.height)); const im = undo.pop(); if (im.width !== cv.width || im.height !== cv.height) { cv.width = im.width; cv.height = im.height; } cx.putImageData(im, 0, 0); keep(); }
    function doRedo() { if (!redo.length) return; undo.push(cx.getImageData(0, 0, cv.width, cv.height)); cx.putImageData(redo.pop(), 0, 0); keep(); }
    const blob = () => new Promise(r => cv.toBlob(r, "image/png"));
    root.querySelector(".pt-bar").onclick = async e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.t) { tool = b.dataset.t; markTool(); return; }
      const a = b.dataset.a;
      if (a === "undo") doUndo();
      if (a === "redo") doRedo();
      if (a === "new") { const s = prompt("Picture size (width x height):", W + "x" + H); if (!s) return; const m = s.match(/(\d+)\s*[x×*, ]\s*(\d+)/); if (!m) return; setup(Math.min(4000, +m[1]), Math.min(4000, +m[2])); name = "Untitled"; os.setTitle("Paint"); keep(); }
      if (a === "open") $("input[type=file]").click();
      if (a === "dl") { const u = URL.createObjectURL(await blob()); const l = document.createElement("a"); l.href = u; l.download = name + ".png"; l.click(); setTimeout(() => URL.revokeObjectURL(u), 3000); }
      if (a === "save") {
        const n = prompt("Save to Files as:", name); if (!n) return; name = n.replace(/\.png$/i, "");
        try { await os.sys.write(name + ".png", await blob()); os.notify("Paint", "Saved " + name + ".png to Files"); os.setTitle("Paint - " + name); } catch { alert("Couldn't save. Your storage may be full."); }
      }
    };
    $("input[type=file]").onchange = e => {
      const f = e.target.files[0]; if (!f) return; const im = new Image();
      im.onload = () => { setup(Math.min(4000, im.width), Math.min(4000, im.height)); cx.drawImage(im, 0, 0); name = f.name.replace(/\.\w+$/, ""); os.setTitle("Paint - " + name); keep(); URL.revokeObjectURL(im.src); };
      im.src = URL.createObjectURL(f); e.target.value = "";
    };
    const keys = { b: "brush", e: "eraser", l: "line", r: "rect", o: "ellipse", f: "fill", t: "text", i: "pick" };
    root.tabIndex = 0;
    root.addEventListener("keydown", e => {
      if (e.target.tagName === "INPUT") return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); doUndo(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") { e.preventDefault(); doRedo(); }
      else if (!e.ctrlKey && keys[e.key.toLowerCase()]) { tool = keys[e.key.toLowerCase()]; markTool(); }
    });
  }
};
