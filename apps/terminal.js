// OUS Terminal: a small command line for the OUS-OS files. Type "help".
export default {
  open(root, os) {
    const fs = os.fs; let cwd = "desktop", history = os.storage.get("hist", []), hi = history.length;
    root.innerHTML = `<style>.tm{height:100%;background:#0c110d;color:#d6e6c9;font:13px/1.45 var(--mono);padding:10px;overflow:auto;user-select:text;cursor:text}.tm .o{white-space:pre-wrap;word-break:break-word}.tm .e{color:#ff8a8a}.tm .p{color:#c3e86b}.tm input{background:transparent;border:0;outline:0;color:inherit;font:inherit;flex:1;user-select:text}.tm .in{display:flex;gap:8px}</style><div class="tm"><div class="out"></div><div class="in"><span class="p"></span><input spellcheck="false" autocomplete="off"></div></div>`;
    const box = root.querySelector(".tm"), out = box.querySelector(".out"), inp = box.querySelector("input"), ps = box.querySelector(".p");
    const print = (t, c = "") => { const d = document.createElement("div"); d.className = "o " + c; d.textContent = t; out.append(d); box.scrollTop = box.scrollHeight; };
    const pwd = () => fs.path(cwd), prompt_ = () => { ps.textContent = os.sys.user().toLowerCase() + "@ous:" + pwd() + "$"; };
    const find = p => fs.resolve(p, cwd), apps = () => ["files", "settings", "notes", "calculator", "clock", "calendar", "weather", "gallery", "paint", "camera", "recorder", "sticky", "sysinfo", "mines", "solitaire", "g2048", "ai", "code", "archive", "trash"];
    const C = {
      help: () => print("Commands:\n  ls [dir]        list files\n  cd <dir>        change folder (cd .. goes up)\n  pwd             show where you are\n  cat <file>      show a text file\n  echo <text> [> file]   print text or write it to a file\n  mkdir <name>    new folder\n  touch <name>    new empty file\n  rm <name>       move to the Recycle Bin\n  mv <from> <to>  move or rename\n  cp <from> <to>  copy a file or folder\n  open <app|file> open an app or a file\n  apps            list app names for open\n  theme dark|light   switch theme\n  calc <math>     quick math\n  date, whoami, uname, history, clear"),
      ls: a => { const d = find(a[0] || "."); if (!d || !d.dir) return print("ls: no such folder", "e"); print(fs.list(d.id).map(n => (n.dir ? n.name + "/" : n.name)).join("  ") || "(empty)"); },
      cd: a => { const d = find(a[0] || "/"); if (!d || !d.dir) return print("cd: no such folder", "e"); cwd = d.id; prompt_(); },
      pwd: () => print(pwd()),
      cat: async a => { const f = find(a[0] || ""); if (!f || f.dir) return print("cat: no such file", "e"); print(await fs.read(f.id)); },
      echo: async a => { const i = a.indexOf(">"); if (i < 0) return print(a.join(" ")); const text = a.slice(0, i).join(" "), name = a[i + 1]; if (!name) return print("echo: missing file name", "e"); const f = find(name); if (f && !f.dir) await fs.overwrite(f.id, text + "\n"); else await fs.write(cwd, name, text + "\n"); },
      mkdir: async a => { if (!a[0]) return print("mkdir: missing name", "e"); await fs.mkdir(cwd, a[0]); },
      touch: async a => { if (!a[0]) return print("touch: missing name", "e"); if (!find(a[0])) await fs.write(cwd, a[0], ""); },
      rm: async a => { const f = find(a[0] || ""); if (!f || f.id === "root") return print("rm: no such file", "e"); await fs.trash(f.id); print("Moved to the Recycle Bin: " + f.name); },
      mv: async a => { const f = find(a[0] || ""), d = find(a[1] || ""); if (!f) return print("mv: no such file", "e"); if (d && d.dir) await fs.move(f.id, d.id); else if (a[1]) await fs.rename(f.id, a[1]); else print("mv: missing target", "e"); },
      cp: async a => { const f = find(a[0] || ""), d = find(a[1] || ""); if (!f) return print("cp: no such file", "e"); if (d && d.dir) await fs.copy(f.id, d.id); else await fs.copy(f.id, f.parent); },
      open: a => { const n = (a[0] || "").toLowerCase(); if (apps().includes(n)) return os.openApp(n); const f = find(a[0] || ""); if (!f) return print("open: no app or file called " + a[0], "e"); if (f.dir) os.openApp("files", f.id); else if (/\.(png|jpe?g|gif|webp|mp4|webm|mp3|wav|ogg)$/i.test(f.name)) os.openApp("gallery", { file: f.id }); else os.openApp("notes", { file: f.id }); },
      apps: () => print(apps().join("  ")),
      theme: () => print("Use Settings > Personalize to change the theme."),
      calc: a => { const s = a.join(" "); if (!/^[\d\s+\-*/().%^]+$/.test(s)) return print("calc: numbers and + - * / ( ) % ^ only", "e"); try { print(String(Function("return (" + s.replace(/\^/g, "**") + ")")())); } catch { print("calc: couldn't work that out", "e"); } },
      date: () => print(new Date().toString()), whoami: () => print(os.sys.user()), uname: () => print("OUS-OS " + os.sys.version()),
      history: () => print(history.map((h, i) => (i + 1) + "  " + h).join("\n")), clear: () => { out.innerHTML = ""; }
    };
    C.theme = a => { print(a[0] === "light" || a[0] === "dark" ? "Open Settings > Personalize to switch to " + a[0] + "." : "usage: theme dark|light"); };
    async function run(line) {
      print(ps.textContent + " " + line, "p"); const parts = (line.match(/"[^"]*"|\S+/g) || []).map(s => s.replace(/^"|"$/g, "")); if (!parts.length) return;
      const f = C[parts[0].toLowerCase()]; if (!f) return print(parts[0] + ": command not found. Type help.", "e");
      try { await f(parts.slice(1)); } catch (e) { print(String(e.message || e), "e"); }
    }
    inp.onkeydown = e => {
      if (e.key === "Enter") { const v = inp.value; inp.value = ""; if (v.trim()) { history.push(v); history = history.slice(-100); os.storage.set("hist", history); } hi = history.length; run(v); }
      if (e.key === "ArrowUp") { e.preventDefault(); if (hi > 0) inp.value = history[--hi]; }
      if (e.key === "ArrowDown") { e.preventDefault(); inp.value = hi < history.length - 1 ? history[++hi] : (hi = history.length, ""); }
      if (e.key === "Tab") { e.preventDefault(); const w = inp.value.split(" "), last = w.pop(), dir = last.includes("/") ? last.slice(0, last.lastIndexOf("/") + 1) : "", part = last.slice(dir.length).toLowerCase(), d = find(dir || "."); const hit = d && d.dir ? fs.list(d.id).find(n => n.name.toLowerCase().startsWith(part)) : null; if (hit) inp.value = [...w, dir + hit.name + (hit.dir ? "/" : "")].join(" "); }
    };
    box.onclick = () => { if (!getSelection().toString()) inp.focus(); };
    print("OUS-OS Terminal. Type help to see what you can do."); prompt_(); inp.focus();
  }
};
