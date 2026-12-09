// OUS Clock: world clocks, stopwatch, timer and alarms. Timer and alarms only ring while this window is open.
export default {
  open(root, os) {
    root.innerHTML = `<style>.ck{display:flex;flex-direction:column;height:100%;background:var(--el)}.ck .tabs{display:flex;border-bottom:1px solid var(--bd)}.ck .tabs button{flex:1;padding:10px;border:0;background:transparent;border-bottom:2px solid transparent;font-size:13px}.ck .tabs button.on{border-bottom-color:var(--ac);background:var(--card)}
.ck .pg{flex:1;overflow:auto;padding:18px;text-align:center}.ck .big{font-size:54px;font-weight:200;font-variant-numeric:tabular-nums;margin:14px 0}.ck button.b{border:1px solid var(--bd);background:var(--card);border-radius:8px;padding:7px 16px;margin:3px}.ck button.b:hover{background:var(--hover)}.ck .pri{background:var(--ac)!important;color:#fff;border-color:var(--ac)!important}
.ck .row{display:flex;justify-content:space-between;align-items:center;padding:9px 12px;border:1px solid var(--bd);border-radius:10px;margin:6px 0;text-align:left}.ck input,.ck select{background:var(--card);border:1px solid var(--bd);border-radius:7px;padding:6px 8px;color:var(--fg);outline:none}.ck .lap{font:13px var(--mono);color:var(--mute);margin-top:6px}</style>
<div class="ck"><div class="tabs"><button data-t="w">World</button><button data-t="s">Stopwatch</button><button data-t="t">Timer</button><button data-t="a">Alarms</button></div><div class="pg"></div></div>`;
    const pg = root.querySelector(".pg"); let tab = "w", sw = os.storage.get("sw", { run: false, at: 0, acc: 0, laps: [] }), tm = os.storage.get("tm", { end: 0, left: 0, total: 300 }), alarms = os.storage.get("al", []), zones = os.storage.get("zones", ["America/New_York", "Europe/London", "Asia/Tokyo"]), fired = new Set();
    const p2 = n => String(n).padStart(2, "0"), hms = s => p2(Math.floor(s / 3600)) + ":" + p2(Math.floor(s % 3600 / 60)) + ":" + p2(Math.floor(s % 60));
    const swMs = () => sw.acc + (sw.run ? Date.now() - sw.at : 0), tmLeft = () => tm.end ? Math.max(0, Math.ceil((tm.end - Date.now()) / 1000)) : tm.left;
    function draw() {
      root.querySelectorAll(".tabs button").forEach(b => b.classList.toggle("on", b.dataset.t === tab));
      if (tab === "w") { pg.innerHTML = `<div class="big" id="lt"></div><div id="zl"></div><select id="zs">${(Intl.supportedValuesOf ? Intl.supportedValuesOf("timeZone") : ["UTC"]).map(z => `<option>${z}</option>`).join("")}</select> <button class="b" id="za">Add clock</button>`;
        pg.querySelector("#za").onclick = () => { const z = pg.querySelector("#zs").value; if (!zones.includes(z)) { zones.push(z); os.storage.set("zones", zones); draw(); } }; upd(); }
      if (tab === "s") { pg.innerHTML = `<div class="big" id="sd"></div><button class="b pri" id="ss"></button><button class="b" id="sl">Lap</button><button class="b" id="sr">Reset</button><div class="lap" id="ll"></div>`;
        const ss = pg.querySelector("#ss"); ss.onclick = () => { if (sw.run) { sw.acc = swMs(); sw.run = false; } else { sw.at = Date.now(); sw.run = true; } os.storage.set("sw", sw); draw(); };
        pg.querySelector("#sl").onclick = () => { if (sw.run) { sw.laps.unshift(swMs()); os.storage.set("sw", sw); draw(); } }; pg.querySelector("#sr").onclick = () => { sw = { run: false, at: 0, acc: 0, laps: [] }; os.storage.set("sw", sw); draw(); }; upd(); }
      if (tab === "t") { pg.innerHTML = `<div class="big" id="td"></div><div id="tin"><input id="tmn" type="number" min="0" value="5" style="width:70px"> min <input id="tsc" type="number" min="0" max="59" value="0" style="width:70px"> sec</div><br><button class="b pri" id="tg"></button><button class="b" id="tr">Reset</button>`;
        pg.querySelector("#tg").onclick = () => { if (tm.end) { tm.left = tmLeft(); tm.end = 0; } else { if (!tm.left) tm.left = tm.total = (+pg.querySelector("#tmn").value * 60 + +pg.querySelector("#tsc").value) || 0; if (!tm.left) return; tm.end = Date.now() + tm.left * 1000; } os.storage.set("tm", tm); draw(); };
        pg.querySelector("#tr").onclick = () => { tm = { end: 0, left: 0, total: 300 }; os.storage.set("tm", tm); draw(); }; upd(); }
      if (tab === "a") { pg.innerHTML = `<div><input id="at" type="time" value="07:00"> <input id="an" placeholder="Label" style="width:140px"> <button class="b pri" id="aa">Add alarm</button></div><div id="al"></div>`;
        pg.querySelector("#aa").onclick = () => { alarms.push({ id: Date.now(), time: pg.querySelector("#at").value, label: pg.querySelector("#an").value || "Alarm", on: true }); os.storage.set("al", alarms); draw(); };
        const box = pg.querySelector("#al"); alarms.forEach(a => { const r = document.createElement("div"); r.className = "row"; r.innerHTML = `<span><b>${a.time}</b> ${a.label.replace(/</g, "&lt;")}</span><span><input type="checkbox" ${a.on ? "checked" : ""}> <button class="b">✕</button></span>`;
          r.querySelector("input").onchange = e => { a.on = e.target.checked; os.storage.set("al", alarms); }; r.querySelector("button").onclick = () => { alarms = alarms.filter(x => x !== a); os.storage.set("al", alarms); draw(); }; box.append(r); }); }
    }
    function upd() {
      const now = new Date();
      if (tab === "w") { pg.querySelector("#lt").textContent = now.toLocaleTimeString(); const zl = pg.querySelector("#zl"); zl.innerHTML = ""; zones.forEach(z => { const r = document.createElement("div"); r.className = "row"; let t = ""; try { t = now.toLocaleTimeString([], { timeZone: z, hour: "numeric", minute: "2-digit" }) + " · " + now.toLocaleDateString([], { timeZone: z, weekday: "short" }); } catch {} r.innerHTML = `<span>${z.replace(/_/g, " ")}</span><span>${t} <button class="b">✕</button></span>`; r.querySelector("button").onclick = () => { zones = zones.filter(x => x !== z); os.storage.set("zones", zones); draw(); }; zl.append(r); }); }
      if (tab === "s") { const ms = swMs(); pg.querySelector("#sd").textContent = hms(ms / 1000) + "." + p2(Math.floor(ms % 1000 / 10)); pg.querySelector("#ss").textContent = sw.run ? "Stop" : "Start"; pg.querySelector("#ll").innerHTML = sw.laps.map((l, i) => `Lap ${sw.laps.length - i}: ${hms(l / 1000)}.${p2(Math.floor(l % 1000 / 10))}`).join("<br>"); }
      if (tab === "t") { pg.querySelector("#td").textContent = hms(tmLeft()); pg.querySelector("#tg").textContent = tm.end ? "Pause" : "Start"; pg.querySelector("#tin").style.display = tm.end || tm.left ? "none" : ""; }
    }
    const loop = setInterval(() => {
      if (tm.end && Date.now() >= tm.end) { tm = { end: 0, left: 0, total: 300 }; os.storage.set("tm", tm); os.notify("⏲ Timer finished", "Your timer is done."); try { new Audio("data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=").play(); } catch {} if (tab === "t") draw(); }
      const hm = new Date().toTimeString().slice(0, 5); alarms.forEach(a => { const k = a.id + hm; if (a.on && a.time === hm && !fired.has(k)) { fired.add(k); os.notify("⏰ " + a.label, "It's " + a.time); } });
      upd();
    }, 250);
    root.querySelector(".tabs").onclick = e => { if (e.target.dataset.t) { tab = e.target.dataset.t; draw(); } };
    os.onClose(() => clearInterval(loop)); draw();
  }
};
