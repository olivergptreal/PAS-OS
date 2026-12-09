// OUS Notes: tabs, autosave, find, word count, and notes you can save to / open from Files.
export default {
  open(root, os, arg) {
    const fs = os.fs;
    let notes = os.storage.get("notes", []), cur = os.storage.get("cur", null);
    if (!notes.length) notes = [{ id: "n" + Date.now(), title: "Note 1", text: "", fid: null }];
    root.innerHTML = `<style>.nt{display:flex;flex-direction:column;height:100%;background:var(--el)}.nt .tb{display:flex;gap:4px;align-items:center;padding:6px 8px;border-bottom:1px solid var(--bd);flex-wrap:wrap}
.nt button{border:1px solid var(--bd);background:var(--card);border-radius:7px;padding:4px 10px;font-size:12px}.nt button:hover{background:var(--hover)}
.nt .tabs{display:flex;overflow-x:auto;border-bottom:1px solid var(--bd);background:var(--card)}.nt .tab{padding:7px 12px;font-size:12px;white-space:nowrap;border-right:1px solid var(--bd);display:flex;gap:8px;align-items:center}.nt .tab.on{background:var(--el);border-bottom:2px solid var(--ac)}.nt .tab b{opacity:.5;font-weight:400}.nt .tab b:hover{opacity:1;color:var(--danger)}
.nt textarea{flex:1;resize:none;border:0;outline:none;padding:14px;background:var(--el);color:var(--fg);font:14px/1.55 var(--font);user-select:text}.nt .find{display:none;gap:6px;padding:6px 8px;border-bottom:1px solid var(--bd)}.nt .find input{background:var(--card);border:1px solid var(--bd);border-radius:6px;padding:4px 8px;color:var(--fg);outline:none;width:150px}
.nt .st{padding:4px 12px;font-size:11px;color:var(--dim);border-top:1px solid var(--bd);display:flex;justify-content:space-between}</style>
<div class="nt"><div class="tb"><button data-a="new">＋ New</button><button data-a="open">Open from Files</button><button data-a="save">Save to Files</button><button data-a="find">Find</button><button data-a="ren">Rename</button></div>
<div class="tabs"></div><div class="find"><input class="fq" placeholder="Find"><input class="fr" placeholder="Replace with"><button data-a="next">Next</button><button data-a="all">Replace all</button></div>
<textarea spellcheck="false" placeholder="Start typing…"></textarea><div class="st"><span class="cnt"></span><span class="msg"></span></div></div>`;
    const q = s => root.querySelector(s), ta = q("textarea"), tabs = q(".tabs");
    const note = () => notes.find(n => n.id === cur) || notes[0];
    const save = () => os.storage.set("notes", notes.map(n => ({ ...n }))) && os.storage.set("cur", cur);
    const say = t => { q(".msg").textContent = t; setTimeout(() => { if (q(".msg").textContent === t) q(".msg").textContent = ""; }, 3000); };
    const count = () => { const t = ta.value.trim(); q(".cnt").textContent = (t ? t.split(/\s+/).length : 0) + " words · " + ta.value.length + " characters"; };
    function draw() {
      tabs.innerHTML = ""; if (!notes.find(n => n.id === cur)) cur = notes[0].id;
      for (const n of notes) { const d = document.createElement("div"); d.className = "tab" + (n.id === cur ? " on" : ""); d.innerHTML = `<span></span>${notes.length > 1 ? "<b>✕</b>" : ""}`; d.firstChild.textContent = (n.fid ? "📄 " : "") + n.title;
        d.onclick = e => { if (e.target.tagName === "B") { notes = notes.filter(x => x !== n); draw(); save(); return; } cur = n.id; draw(); }; tabs.append(d); }
      ta.value = note().text; count(); save(); os.setTitle(note().title + " - Notes");
    }
    ta.oninput = () => { const n = note(); n.text = ta.value; count(); save(); clearTimeout(ta.t); ta.t = setTimeout(async () => { if (n.fid && fs.get(n.fid)) await fs.overwrite(n.fid, n.text); }, 600); };
    async function openFile(id) {
      const f = fs.get(id); if (!f) return; const old = notes.find(n => n.fid === id);
      if (old) { cur = old.id; old.text = await fs.read(id); } else { const n = { id: "n" + Date.now(), title: f.name, text: await fs.read(id), fid: id }; notes.push(n); cur = n.id; }
      draw();
    }
    root.onclick = async e => {
      const a = e.target.dataset?.a; if (!a) return;
      if (a === "new") { const n = { id: "n" + Date.now(), title: "Note " + (notes.length + 1), text: "", fid: null }; notes.push(n); cur = n.id; draw(); ta.focus(); }
      if (a === "ren") { const v = prompt("Name for this note", note().title); if (v) { note().title = v; draw(); } }
      if (a === "save") { const n = note(); if (n.fid && fs.get(n.fid)) { await fs.overwrite(n.fid, n.text); say("Saved to " + fs.get(n.fid).name); } else { const f = await fs.write("documents", /\.\w+$/.test(n.title) ? n.title : n.title + ".txt", n.text); n.fid = f.id; n.title = f.name; draw(); say("Saved to Documents/" + f.name); } }
      if (a === "open") { const list = fs.all().filter(f => /^(text)$/.test(kind(f.name))); if (!list.length) return say("No text files in Files yet."); const pick = prompt("Type the number of the file to open:\n" + list.map((f, i) => (i + 1) + ". " + fs.path(f.parent) + "/" + f.name).join("\n")); const f = list[(+pick || 0) - 1]; if (f) openFile(f.id); }
      if (a === "find") { const f = q(".find"); f.style.display = f.style.display === "flex" ? "none" : "flex"; q(".fq").focus(); }
      if (a === "next") { const s = q(".fq").value; if (!s) return; let i = ta.value.toLowerCase().indexOf(s.toLowerCase(), ta.selectionEnd); if (i < 0) i = ta.value.toLowerCase().indexOf(s.toLowerCase()); if (i < 0) return say("Not found"); ta.focus(); ta.setSelectionRange(i, i + s.length); }
      if (a === "all") { const s = q(".fq").value; if (!s) return; const re = new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"); const c = (ta.value.match(re) || []).length; ta.value = ta.value.replace(re, () => q(".fr").value); ta.oninput(); say(c + " replaced"); }
    };
    const kind = n => /\.(txt|md|json|js|css|html|csv)$/i.test(n) ? "text" : "other";
    ta.onkeydown = e => { if ((e.ctrlKey || e.metaKey) && e.key === "f") { e.preventDefault(); root.querySelector('[data-a=find]').click(); } if ((e.ctrlKey || e.metaKey) && e.key === "s") { e.preventDefault(); root.querySelector('[data-a=save]').click(); } };
    draw(); if (arg && arg.file) openFile(arg.file);
  }
};
