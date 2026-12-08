// OUS-OS native app: Voice Recorder (records your microphone, plays it back, saves to Files).
// Contract: export default { open(root, os) }

export default {
  open(root, os) {
    root.innerHTML = `<style>
.vr{display:flex;flex-direction:column;height:100%;background:var(--el);color:var(--fg);font:13px 'Segoe UI',system-ui,sans-serif}
.vr button{font:inherit;color:var(--fg);border:1px solid var(--bd);background:rgba(128,128,128,.12);padding:4px 10px;cursor:pointer}
.vr button:hover{border-color:var(--ac)}
.vr-top{display:flex;flex-direction:column;align-items:center;gap:10px;padding:18px 12px;border-bottom:1px solid var(--bd)}
.vr canvas{width:100%;max-width:440px;height:70px}
.vr-time{font:200 40px 'Segoe UI',system-ui,sans-serif}
.vr-btn{width:64px;height:64px;border-radius:50%!important;background:#e11d48!important;border:4px solid rgba(128,128,128,.4)!important;color:#fff!important;font-size:22px!important;padding:0!important}
.vr-btn.on{border-radius:14px!important}
.vr-list{flex:1;overflow:auto}
.vr-it{display:flex;align-items:center;gap:8px;padding:8px 12px;border-bottom:1px solid rgba(128,128,128,.2)}
.vr-it div{flex:1;min-width:0}.vr-it small{color:var(--dim);display:block}
.vr-it audio{height:32px;max-width:220px}
.vr-empty{color:var(--dim);text-align:center;padding:24px}
</style>
<div class="vr">
  <div class="vr-top"><canvas width="880" height="140"></canvas><div class="vr-time">0:00</div><button class="vr-btn" title="Record">●</button><div class="vr-note" style="color:var(--dim);font-size:12px">Recordings stay here until you close the window. Press Save to keep one in Files.</div></div>
  <div class="vr-list"><div class="vr-empty">No recordings yet.</div></div>
</div>`;
    const $ = s => root.querySelector(s), cv = $("canvas"), g = cv.getContext("2d");
    let stream, rec, chunks = [], start = 0, ti = 0, actx, an, raf, n = 0;
    const list = [];
    const fmt = ms => { const s = Math.floor(ms / 1000); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
    function wave() {
      if (!an) return; const d = new Uint8Array(an.fftSize); an.getByteTimeDomainData(d);
      g.clearRect(0, 0, cv.width, cv.height); g.strokeStyle = getComputedStyle(root).getPropertyValue("--ac") || "#4ade80"; g.lineWidth = 3; g.beginPath();
      d.forEach((v, i) => { const x = i / d.length * cv.width, y = v / 255 * cv.height; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
      raf = requestAnimationFrame(wave);
    }
    async function toggle() {
      if (rec && rec.state === "recording") { rec.stop(); return; }
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
      catch (e) { $(".vr-note").textContent = e.name === "NotAllowedError" ? "Microphone access was blocked. Allow it in the address bar, then try again." : "No microphone found."; return; }
      try { actx = new AudioContext(); an = actx.createAnalyser(); an.fftSize = 1024; actx.createMediaStreamSource(stream).connect(an); wave(); } catch {}
      chunks = []; const type = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"].find(t => MediaRecorder.isTypeSupported(t));
      rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
      rec.ondataavailable = e => e.data.size && chunks.push(e.data);
      rec.onstop = () => {
        clearInterval(ti); cancelAnimationFrame(raf); g.clearRect(0, 0, cv.width, cv.height); stream.getTracks().forEach(t => t.stop()); try { actx.close(); } catch {} an = null;
        $(".vr-btn").classList.remove("on"); $(".vr-btn").textContent = "●";
        const blob = new Blob(chunks, { type: rec.mimeType }), ext = rec.mimeType.includes("mp4") ? "m4a" : rec.mimeType.includes("ogg") ? "ogg" : "webm";
        list.unshift({ name: "Recording " + (++n) + " (" + new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) + ")." + ext, blob, url: URL.createObjectURL(blob), len: Date.now() - start });
        draw();
      };
      rec.start(250); start = Date.now(); $(".vr-btn").classList.add("on"); $(".vr-btn").textContent = "■";
      ti = setInterval(() => $(".vr-time").textContent = fmt(Date.now() - start), 250);
    }
    function draw() {
      const box = $(".vr-list");
      if (!list.length) { box.innerHTML = '<div class="vr-empty">No recordings yet.</div>'; return; }
      box.innerHTML = list.map((r, i) => `<div class="vr-it"><div><b>${r.name.replace(/\.\w+$/, "")}</b><small>${fmt(r.len)}</small></div><audio controls src="${r.url}"></audio><button data-s="${i}">Save</button><button data-d="${i}" title="Delete">✕</button></div>`).join("");
    }
    $(".vr-list").onclick = async e => {
      const s = e.target.dataset.s, d = e.target.dataset.d;
      if (s !== undefined) { const r = list[s]; try { await os.sys.write(r.name, r.blob); e.target.textContent = "Saved ✓"; e.target.disabled = true; os.notify("Voice Recorder", "Saved " + r.name + " to Files"); } catch { alert("Couldn't save. Storage may be full."); } }
      if (d !== undefined) { URL.revokeObjectURL(list[d].url); list.splice(d, 1); draw(); }
    };
    $(".vr-btn").onclick = toggle;
    os.guard(() => { if (rec && rec.state === "recording") rec.stop(); return true; });
  }
};
