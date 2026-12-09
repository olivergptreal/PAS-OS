// OUS Gallery: every picture, video and song in Files, with a viewer.
export default {
  open(root, os, arg) {
    const fs = os.fs; let filter = "all", place = "", cur = null, urls = [];
    const kind = n => /\.(png|jpe?g|gif|webp|svg)$/i.test(n) ? "image" : /\.(mp4|webm|mov)$/i.test(n) ? "video" : /\.(mp3|wav|ogg|m4a)$/i.test(n) ? "audio" : null;
    root.innerHTML = `<style>.gl{display:flex;flex-direction:column;height:100%;background:var(--el)}.gl .tb{display:flex;gap:6px;padding:8px;border-bottom:1px solid var(--bd);align-items:center}.gl button,.gl select{border:1px solid var(--bd);background:var(--card);color:var(--fg);border-radius:7px;padding:5px 11px;font-size:12px}.gl button.on{background:var(--ac);border-color:var(--ac);color:#fff}
.gl .grid{flex:1;overflow:auto;padding:10px;display:grid;grid-template-columns:repeat(auto-fill,150px);gap:8px;align-content:start}.gl .th{height:130px;border-radius:10px;background:var(--card);overflow:hidden;position:relative;display:flex;align-items:center;justify-content:center;font-size:38px}.gl .th:hover{outline:2px solid var(--ac)}.gl .th img,.gl .th video{width:100%;height:100%;object-fit:cover}.gl .th span{position:absolute;left:0;right:0;bottom:0;background:rgba(0,0,0,.6);color:#fff;font-size:11px;padding:3px 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gl .view{position:absolute;inset:0;background:rgba(0,0,0,.92);display:none;flex-direction:column;align-items:center;justify-content:center;gap:10px;z-index:3;color:#fff}.gl .view .box{max-width:92%;max-height:76%;display:flex}.gl .view img,.gl .view video{max-width:100%;max-height:100%}.gl .view .row{display:flex;gap:8px}.gl .empty{padding:40px;color:var(--dim);text-align:center;grid-column:1/-1}</style>
<div class="gl"><div class="tb"><button data-f="all" class="on">All</button><button data-f="image">Pictures</button><button data-f="video">Videos</button><button data-f="audio">Music</button><select class="pl"></select></div><div class="grid"></div><div class="view"><div class="box"></div><div class="nm"></div><div class="row"><button data-v="prev">← Prev</button><button data-v="bg">Set as wallpaper</button><button data-v="next">Next →</button><button data-v="x">Close</button></div></div></div>`;
    const q = s => root.querySelector(s); let list = [];
    const clean = () => { urls.forEach(u => URL.revokeObjectURL(u)); urls = []; };
    function draw() {
      clean(); const places = [...new Set(fs.all().filter(f => kind(f.name)).map(f => f.parent))];
      q(".pl").innerHTML = `<option value="">All folders</option>` + places.map(p => `<option value="${p}" ${p === place ? "selected" : ""}>${fs.path(p)}</option>`).join("");
      list = fs.all().filter(f => kind(f.name) && (filter === "all" || kind(f.name) === filter) && (!place || f.parent === place)).sort((a, b) => b.t - a.t);
      const g = q(".grid"); g.innerHTML = list.length ? "" : '<div class="empty">Nothing here yet. Add pictures, videos or music in Files (or take a photo with Camera) and they show up here.</div>';
      list.forEach((f, i) => { const d = document.createElement("div"); d.className = "th"; const k = kind(f.name);
        if (k === "image") { const u = fs.url(f.id); urls.push(u); d.innerHTML = `<img src="${u}">`; } else d.textContent = k === "video" ? "🎬" : "🎵";
        const s = document.createElement("span"); s.textContent = f.name; d.append(s); d.onclick = () => show(i); g.append(d); });
      root.querySelectorAll(".tb [data-f]").forEach(b => b.classList.toggle("on", b.dataset.f === filter));
    }
    let vu = null;
    function show(i) {
      if (!list[i]) return; cur = i; const f = list[i], k = kind(f.name); if (vu) URL.revokeObjectURL(vu); vu = fs.url(f.id);
      q(".box").innerHTML = k === "image" ? `<img src="${vu}">` : k === "video" ? `<video src="${vu}" controls autoplay></video>` : `<audio src="${vu}" controls autoplay></audio>`;
      q(".nm").textContent = f.name + " · " + fs.path(f.parent); q(".view").style.display = "flex"; q("[data-v=bg]").style.display = k === "image" ? "" : "none";
    }
    const hide = () => { q(".view").style.display = "none"; q(".box").innerHTML = ""; };
    root.onclick = e => { const t = e.target; if (t.dataset.f) { filter = t.dataset.f; draw(); } if (t.dataset.v === "x") hide(); if (t.dataset.v === "next") show((cur + 1) % list.length); if (t.dataset.v === "prev") show((cur - 1 + list.length) % list.length); if (t.dataset.v === "bg") { os.sys.setBackground(list[cur].id); os.notify("Wallpaper", list[cur].name); } };
    q(".pl").onchange = e => { place = e.target.value; draw(); };
    root.tabIndex = 0; root.onkeydown = e => { if (q(".view").style.display !== "flex") return; if (e.key === "Escape") hide(); if (e.key === "ArrowRight") show((cur + 1) % list.length); if (e.key === "ArrowLeft") show((cur - 1 + list.length) % list.length); };
    os.onClose(() => { clean(); if (vu) URL.revokeObjectURL(vu); os.fs && off(); }); const off = fs.on(draw);
    draw(); if (arg && arg.file) { const i = list.findIndex(f => f.id === arg.file); if (i >= 0) show(i); }
  }
};
