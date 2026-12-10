// Olive GPT Archive, built into OUS-OS. The archive's own files live in apps/archive/ and are
// opened here in a frame: the library, covers and every game work without the internet.
// Chat and accounts still need the internet; "Play without an account" skips them.
export default {
  async open(root, os) {
    let step = "starting";
    try { await this.run(root, os, n => { step = n; }); }
    catch (e) { // show exactly what went wrong, and offer the online copy
      console.error("Archive failed at", step, e);
      root.innerHTML = '<div style="padding:28px;line-height:1.6;user-select:text"><h3>The built-in archive couldn\'t open</h3><p style="color:var(--mute);margin:8px 0">Step: ' + step + '<br>Reason: ' + String(e && e.message || e).replace(/[<>&]/g, "") + '</p><button class="b pri" id="arch-web" style="padding:8px 16px;border-radius:8px;border:0;background:var(--ac);color:#fff">Open the online archive instead</button></div>';
      root.querySelector("#arch-web").onclick = () => window.open("https://olivergptreal.github.io/olive-gpt-archive/", "_blank", "noopener");
    }
  },
  async run(root, os, mark) {
    root.innerHTML = '<div class="msg">Opening the archive…</div>';
    mark("loading the archive files");
    const T = os.text, base = "apps/archive/", memo = new Map();
    const get = p => memo.has(p) ? memo.get(p) : (memo.set(p, T(p)), memo.get(p));
    const [html, appjs, css, themes] = await Promise.all(["index.html", "app.js", "style.css", "themes.js"].map(f => get(base + f)));
    mark("loading covers");
    // covers become small data links so the library shows pictures with no extra requests
    const ids = [...appjs.matchAll(/\{ id: '([a-z0-9-]+)'/g)].map(m => m[1]), covers = {};
    await Promise.all(ids.map(async id => { try { covers[id] = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(await get(base + "covers/" + id + ".svg")); } catch {} }));
    const safe = s => s.replace(/<\/script/gi, "<\\/script"), swap = (s, a, b) => s.split(a).join(b);

    mark("preparing the page");
    let code = appjs
      // chat and accounts need the Nostr library from the internet; without it the games still run
      .replace(/import \{[\s\S]*?\} from 'https:\/\/cdn\.jsdelivr\.net\/npm\/nostr-tools@[^']+';/,
        "const __nostr = await import('https://cdn.jsdelivr.net/npm/nostr-tools@2.7.2/+esm').catch(() => null);\n" +
        "const { SimplePool, generateSecretKey, getPublicKey, finalizeEvent } = __nostr || { SimplePool: class { subscribeMany() { return { close() {} }; } publish() { return []; } }, generateSecretKey: () => crypto.getRandomValues(new Uint8Array(32)), getPublicKey: () => '0'.repeat(64), finalizeEvent: e => e };")
      .replace("<img src=\"covers/${g.id}.svg\"", "<img src=\"${(window.COVERS || {})[g.id] || ''}\"")
      .replace("$('#player-frame').src = `games/${g.id}.html`;", "__askGame(g.id).then(h => { $('#player-frame').srcdoc = h; });")
      .replace("$('#player-frame').src = 'about:blank';", "$('#player-frame').removeAttribute('srcdoc'); $('#player-frame').src = 'about:blank';");
    code += `
/* OUS-OS: play without an account (library and games only) */
function __guest() { try { localStorage.setItem('oga:guest', '1'); } catch {} document.body.classList.add('guest'); $('#auth').hidden = true; $('#app').hidden = false; document.title = 'Olive GPT Archive'; renderLibrary(); }
document.getElementById('guest-btn').onclick = __guest;
document.getElementById('guest-login').onclick = () => { try { localStorage.removeItem('oga:guest'); } catch {} location.reload(); };
try { if (!getSaved() && localStorage.getItem('oga:guest') === '1') __guest(); } catch {}
`;
    const prelude = "window.COVERS=" + JSON.stringify(covers) + ";\n" +
      "for (const k of ['pushState','replaceState']) { const o = history[k].bind(history); history[k] = (...a) => { try { o(...a); } catch {} }; }\n" + // a frame can't change its address bar
      "window.__askGame = id => new Promise(ok => { const h = e => { if (e.data && e.data.t === 'ous-game' && e.data.id === id) { removeEventListener('message', h); ok(e.data.html); } }; addEventListener('message', h); parent.postMessage({ t: 'ous-get-game', id }, '*'); });";
    const extraCss = ".guest #chat,.guest #chat-toggle,.guest #me-btn,.guest #player-chat{display:none!important}#guest-login{display:none}.guest #guest-login{display:inline-flex}";
    let doc = html
      .replace(/<link[^>]*fonts\.(googleapis|gstatic)[^>]*>\s*/g, "")
      .replace(/<link rel="icon"[^>]*>\s*/, "")
      .replace(/<script src="themes\.js[^"]*"><\/script>/, () => "<script>" + safe(themes) + "</script>")
      .replace(/<link rel="stylesheet" href="style\.css[^"]*">/, () => "<style>" + css + extraCss + "</style>")
      .replace(/(<button class="theme-btn")/, '<button class="btn ghost" id="guest-login" type="button">Sign in</button>$1')
      .replace(/(<p class="auth-foot">)/, '<button class="btn ghost wide" id="guest-btn" type="button" style="margin-top:10px">Play the games without an account (works offline)</button>$1')
      .replace(/<script type="module" src="app\.js[^"]*"><\/script>/, () => "<script>" + safe(prelude) + "</script><script type=\"module\">" + safe(code) + "</script>");
    if (!doc.includes("guest-btn")) doc = doc.replace("</body>", "<button id=guest-btn hidden></button><button id=guest-login hidden></button></body>"); // keeps the script safe if the page layout changes

    mark("showing the archive");
    root.innerHTML = "";
    const f = document.createElement("iframe");
    f.setAttribute("sandbox", "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms allow-modals allow-downloads");
    f.allow = "fullscreen; autoplay; gamepad; microphone; clipboard-write"; f.allowFullscreen = true; f.style.cssText = "width:100%;height:100%;border:0;display:block";
    f.srcdoc = doc; root.append(f);
    const onMsg = async e => { // the archive asks for a game file when you press Play
      const d = e.data; if (e.source !== f.contentWindow || !d || d.t !== "ous-get-game" || !/^[a-z0-9-]+$/.test(String(d.id))) return;
      let h; try { h = await get(base + "games/" + d.id + ".html"); } catch { h = "<body style=\"background:#111;color:#eee;font:16px sans-serif;padding:30px\">Couldn't load this game. If you're using the multi-file version of OUS-OS, check your connection.</body>"; }
      f.contentWindow.postMessage({ t: "ous-game", id: d.id, html: h }, "*");
    };
    addEventListener("message", onMsg); os.onClose(() => removeEventListener("message", onMsg));
  }
};
