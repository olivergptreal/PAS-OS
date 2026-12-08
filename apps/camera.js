// OUS-OS native app: Camera (photos and videos from your webcam, saved to Files).
// Contract: export default { open(root, os) }

export default {
  open(root, os) {
    root.innerHTML = `<style>
.cm{display:flex;flex-direction:column;height:100%;background:#000;color:#fff;font:13px 'Segoe UI',system-ui,sans-serif}
.cm-v{flex:1;position:relative;min-height:0;display:grid;place-items:center;overflow:hidden}
.cm-v video{max-width:100%;max-height:100%}
.cm-v video.mir{transform:scaleX(-1)}
.cm-msg{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:20px;color:#ccc}
.cm-rec{position:absolute;top:10px;left:10px;background:#e11d48;padding:3px 10px;border-radius:12px;font-weight:600;display:none}
.cm-flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;transition:opacity .25s}
.cm-bar{display:flex;align-items:center;justify-content:center;gap:14px;padding:10px;background:#111}
.cm-bar button{background:#222;border:1px solid #444;color:#fff;padding:7px 12px;cursor:pointer;font:inherit}
.cm-bar button:hover{border-color:#888}
.cm-shot{width:56px;height:56px;border-radius:50%!important;background:#fff!important;border:4px solid #888!important;padding:0!important}
.cm-shot.vid{background:#e11d48!important}
.cm-shot.recording{border-radius:12px!important}
.cm-thumb{width:48px;height:48px;object-fit:cover;border:2px solid #444;cursor:pointer;background:#222}
.cm-mode button.on{background:#fff;color:#000}
.cm select{background:#222;color:#fff;border:1px solid #444;padding:6px;font:inherit;max-width:150px}
</style>
<div class="cm">
  <div class="cm-v"><video playsinline muted autoplay class="mir"></video><div class="cm-rec">● REC 0:00</div><div class="cm-flash"></div><div class="cm-msg">Starting camera…</div></div>
  <div class="cm-bar">
    <span class="cm-mode"><button data-m="photo" class="on">Photo</button><button data-m="video">Video</button></span>
    <select title="Camera"></select>
    <button data-a="mirror" title="Mirror">⇋</button>
    <button class="cm-shot" title="Take photo"></button>
    <button data-a="timer" title="3-second timer">⏱ Off</button>
    <img class="cm-thumb" alt="" title="Last capture (click to download)">
  </div>
</div>`;
    const $ = s => root.querySelector(s), video = $("video");
    let stream = null, mode = "photo", rec = null, chunks = [], recStart = 0, recT = 0, timer = false, lastUrl = null, lastName = "";
    const msg = t => { $(".cm-msg").textContent = t; $(".cm-msg").style.display = t ? "grid" : "none"; };
    const stamp = () => { const d = new Date(), p = n => String(n).padStart(2, "0"); return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + "." + p(d.getMinutes()) + "." + p(d.getSeconds()); };
    async function start(deviceId) {
      stop();
      if (!navigator.mediaDevices?.getUserMedia) return msg("This browser can't use a camera.");
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: deviceId ? { deviceId: { exact: deviceId } } : { width: { ideal: 1280 }, height: { ideal: 720 } }, audio: mode === "video" });
        video.srcObject = stream; msg("");
        const cams = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === "videoinput");
        const cur = stream.getVideoTracks()[0]?.getSettings().deviceId;
        $("select").innerHTML = cams.map((c, i) => `<option value="${c.deviceId}">${(c.label || "Camera " + (i + 1)).replace(/</g, "")}</option>`).join("");
        if (cur) $("select").value = cur;
        $("select").style.display = cams.length > 1 ? "" : "none";
      } catch (e) { msg(e.name === "NotAllowedError" ? "Camera access was blocked. Allow it in your browser's address bar, then reopen Camera." : "No camera found, or it's being used by another app."); }
    }
    function stop() { if (rec && rec.state !== "inactive") rec.stop(); stream?.getTracks().forEach(t => t.stop()); stream = null; }
    const wait = ms => new Promise(r => setTimeout(r, ms));
    async function photo() {
      if (!stream) return;
      if (timer) for (let i = 3; i > 0; i--) { msg(String(i)); $(".cm-msg").style.fontSize = "80px"; await wait(1000); }
      msg(""); $(".cm-msg").style.fontSize = "";
      const c = document.createElement("canvas"); c.width = video.videoWidth; c.height = video.videoHeight; const x = c.getContext("2d");
      if (video.classList.contains("mir")) { x.translate(c.width, 0); x.scale(-1, 1); }
      x.drawImage(video, 0, 0);
      $(".cm-flash").style.opacity = 1; setTimeout(() => $(".cm-flash").style.opacity = 0, 120);
      const blob = await new Promise(r => c.toBlob(r, "image/jpeg", .92));
      keep(blob, "Photo " + stamp() + ".jpg");
    }
    function video_() {
      if (!stream) return;
      if (rec && rec.state === "recording") { rec.stop(); return; }
      chunks = []; const type = ["video/webm;codecs=vp9,opus", "video/webm", "video/mp4"].find(t => window.MediaRecorder?.isTypeSupported(t));
      try { rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined); } catch { return msg("This browser can't record video."); }
      rec.ondataavailable = e => e.data.size && chunks.push(e.data);
      rec.onstop = () => { clearInterval(recT); $(".cm-rec").style.display = "none"; $(".cm-shot").classList.remove("recording"); const ext = (rec.mimeType || "").includes("mp4") ? "mp4" : "webm"; keep(new Blob(chunks, { type: rec.mimeType }), "Video " + stamp() + "." + ext); };
      rec.start(500); recStart = Date.now(); $(".cm-rec").style.display = "block"; $(".cm-shot").classList.add("recording");
      recT = setInterval(() => { const s = Math.floor((Date.now() - recStart) / 1000); $(".cm-rec").textContent = "● REC " + Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }, 500);
    }
    async function keep(blob, name) {
      if (lastUrl) URL.revokeObjectURL(lastUrl);
      lastUrl = URL.createObjectURL(blob); lastName = name;
      if (blob.type.startsWith("image")) $(".cm-thumb").src = lastUrl; else $(".cm-thumb").src = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" fill="#333"/><path d="M9 7v10l8-5z" fill="#fff"/></svg>');
      try { await os.sys.write(name, blob); os.notify("Camera", "Saved " + name + " to Files"); } catch { os.notify("Camera", "Couldn't save to Files. Click the picture to download it."); }
    }
    $(".cm-shot").onclick = () => mode === "photo" ? photo() : video_();
    $(".cm-thumb").onclick = () => { if (!lastUrl) return; const a = document.createElement("a"); a.href = lastUrl; a.download = lastName; a.click(); };
    $("[data-a=mirror]").onclick = () => video.classList.toggle("mir");
    $("[data-a=timer]").onclick = e => { timer = !timer; e.target.textContent = "⏱ " + (timer ? "3s" : "Off"); };
    $("select").onchange = e => start(e.target.value);
    $(".cm-mode").onclick = e => {
      const m = e.target.dataset.m; if (!m || m === mode || (rec && rec.state === "recording")) return;
      mode = m; root.querySelectorAll("[data-m]").forEach(b => b.classList.toggle("on", b.dataset.m === m));
      $(".cm-shot").classList.toggle("vid", m === "video"); $(".cm-shot").title = m === "video" ? "Start / stop recording" : "Take photo";
      start($("select").value || undefined);
    };
    os.guard(() => { stop(); return true; });
    start();
  }
};
