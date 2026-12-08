// OUS-OS native app: System Info (about this computer: OS, browser, CPU, memory, screen, battery, network, storage).
// Contract: export default { open(root, os) }

export default {
  open(root, os) {
    root.innerHTML = `<style>
.si{height:100%;overflow:auto;background:var(--el);color:var(--fg);font:13px 'Segoe UI',system-ui,sans-serif}
.si-hero{display:flex;align-items:center;gap:16px;padding:20px;border-bottom:1px solid var(--bd)}
.si-logo{width:64px;height:64px;border-radius:14px;background:linear-gradient(135deg,var(--ac),#7c5cff);display:grid;place-items:center;font:800 20px 'Segoe UI',sans-serif;color:#fff;flex:none}
.si-hero h2{margin:0;font-size:22px}.si-hero div div{color:var(--dim)}
.si h3{margin:14px 20px 6px;font-size:12px;text-transform:uppercase;letter-spacing:.6px;color:var(--dim)}
.si-t{margin:0 20px;border:1px solid var(--bd)}
.si-r{display:flex;padding:7px 10px;border-bottom:1px solid rgba(128,128,128,.2)}
.si-r:last-child{border-bottom:0}
.si-r span{width:150px;flex:none;color:var(--dim)}.si-r b{font-weight:500;word-break:break-word}
.si-bar{height:8px;background:rgba(128,128,128,.25);margin-top:5px;width:220px}.si-bar i{display:block;height:100%;background:var(--ac)}
.si-foot{display:flex;gap:8px;padding:16px 20px}
.si-foot button{font:inherit;color:var(--fg);border:1px solid var(--bd);background:rgba(128,128,128,.12);padding:6px 12px;cursor:pointer}
.si-foot button:hover{border-color:var(--ac)}
</style><div class="si"></div>`;
    const box = root.querySelector(".si"), started = performance.timeOrigin;
    const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const sz = b => b > 1e9 ? (b / 1e9).toFixed(2) + " GB" : b > 1e6 ? (b / 1e6).toFixed(1) + " MB" : Math.round(b / 1e3) + " KB";
    function browser() {
      const u = navigator.userAgent, b = navigator.userAgentData?.brands?.filter(x => !/Not.?A.?Brand|Chromium/i.test(x.brand)) || [];
      if (b.length) return b.map(x => x.brand + " " + x.version).join(", ");
      const m = u.match(/(Edg|OPR|Firefox|Chrome|Version)\/([\d.]+)/); if (!m) return "Unknown";
      return ({ Edg: "Edge", OPR: "Opera", Version: "Safari" }[m[1]] || m[1]) + " " + m[2].split(".")[0];
    }
    function device() {
      const u = navigator.userAgent, p = navigator.userAgentData?.platform;
      if (p) return p; if (/CrOS/.test(u)) return "ChromeOS"; if (/Windows/.test(u)) return "Windows"; if (/Mac OS X/.test(u)) return /Mobile/.test(u) ? "iOS" : "macOS";
      if (/Android/.test(u)) return "Android"; if (/Linux/.test(u)) return "Linux"; return navigator.platform || "Unknown";
    }
    const up = () => { const s = Math.floor((Date.now() - started) / 1000); return Math.floor(s / 3600) + "h " + Math.floor(s % 3600 / 60) + "m " + (s % 60) + "s"; };
    async function draw() {
      if (!root.isConnected) return clearInterval(t);
      let ver = "—"; try { ver = os.sys.version(); } catch {}
      let st = null; try { st = await navigator.storage?.estimate(); } catch {}
      let bat = null; try { bat = await navigator.getBattery?.(); } catch {}
      const c = navigator.connection || {};
      const rows = (title, r) => `<h3>${title}</h3><div class="si-t">${r.filter(x => x[1] !== undefined && x[1] !== null && x[1] !== "").map(([k, v]) => `<div class="si-r"><span>${k}</span><b>${v}</b></div>`).join("")}</div>`;
      box.innerHTML = `<div class="si-hero"><div class="si-logo">OUS</div><div><h2>OUS-OS</h2><div>Version ${esc(ver)}</div><div>Signed in as ${esc(os.sys.user?.() || "User")}</div></div></div>` +
        rows("Device", [["Running on", esc(device())], ["Browser", esc(browser())], ["CPU threads", navigator.hardwareConcurrency], ["Memory (about)", navigator.deviceMemory ? navigator.deviceMemory + " GB or more" : ""], ["Language", esc(navigator.language)], ["Time zone", esc(Intl.DateTimeFormat().resolvedOptions().timeZone)], ["Touch screen", navigator.maxTouchPoints > 0 ? "Yes" : "No"]]) +
        rows("Display", [["Screen", screen.width + " × " + screen.height], ["Window", innerWidth + " × " + innerHeight], ["Pixel ratio", devicePixelRatio + "×"], ["Color depth", screen.colorDepth + "-bit"], ["Dark mode", matchMedia("(prefers-color-scheme: dark)").matches ? "On" : "Off"]]) +
        rows("Power & network", [["Battery", bat ? Math.round(bat.level * 100) + "%" + (bat.charging ? " (charging)" : "") + `<div class="si-bar"><i style="width:${bat.level * 100}%"></i></div>` : "Not available"], ["Online", navigator.onLine ? "Yes" : "No"], ["Connection", c.effectiveType ? c.effectiveType.toUpperCase() + (c.downlink ? " · about " + c.downlink + " Mbps" : "") : ""]]) +
        rows("Storage & session", [["Browser storage", st ? sz(st.usage || 0) + " used of " + sz(st.quota || 0) + `<div class="si-bar"><i style="width:${Math.min(100, (st.usage || 0) / (st.quota || 1) * 100)}%"></i></div>` : "Not available"], ["Open windows", (os.sys.windows?.() || []).length], ["Up time", up()]]) +
        `<div class="si-foot"><button data-a="copy">Copy info</button><button data-a="ref">Refresh</button></div>`;
      box.querySelector("[data-a=ref]").onclick = draw;
      box.querySelector("[data-a=copy]").onclick = e => { navigator.clipboard?.writeText(box.innerText.replace(/Copy info\s*Refresh/, "").trim()); e.target.textContent = "Copied ✓"; };
    }
    draw(); const t = setInterval(draw, 5000);
  }
};
