// OUS-OS native app: Weather (Open-Meteo: free, no API key). Search a city or use your location.
// Contract: export default { open(root, os) }

const CODES = { 0: ["Clear", "☀️"], 1: ["Mostly clear", "🌤️"], 2: ["Partly cloudy", "⛅"], 3: ["Cloudy", "☁️"], 45: ["Fog", "🌫️"], 48: ["Icy fog", "🌫️"],
  51: ["Light drizzle", "🌦️"], 53: ["Drizzle", "🌦️"], 55: ["Heavy drizzle", "🌧️"], 56: ["Freezing drizzle", "🌧️"], 57: ["Freezing drizzle", "🌧️"],
  61: ["Light rain", "🌦️"], 63: ["Rain", "🌧️"], 65: ["Heavy rain", "🌧️"], 66: ["Freezing rain", "🌧️"], 67: ["Freezing rain", "🌧️"],
  71: ["Light snow", "🌨️"], 73: ["Snow", "🌨️"], 75: ["Heavy snow", "❄️"], 77: ["Snow grains", "🌨️"], 80: ["Showers", "🌦️"], 81: ["Showers", "🌧️"], 82: ["Heavy showers", "⛈️"],
  85: ["Snow showers", "🌨️"], 86: ["Snow showers", "❄️"], 95: ["Thunderstorm", "⛈️"], 96: ["Thunderstorm, hail", "⛈️"], 99: ["Thunderstorm, hail", "⛈️"] };
const code = c => CODES[c] || ["—", "🌡️"];

export default {
  open(root, os) {
    root.innerHTML = `<style>
.wx{height:100%;overflow:auto;background:linear-gradient(180deg,#1e3a8a,#0f172a);color:#fff;font:13px 'Segoe UI',system-ui,sans-serif}
.wx button,.wx input{font:inherit}
.wx-top{display:flex;gap:6px;padding:10px 12px;position:sticky;top:0;background:rgba(15,23,42,.6);backdrop-filter:blur(8px);z-index:2}
.wx-top input{flex:1;padding:7px 10px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.1);color:#fff;outline:0}
.wx-top button{padding:6px 11px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.12);color:#fff;cursor:pointer}
.wx-top button:hover{background:rgba(255,255,255,.22)}
.wx-res{padding:0 12px}
.wx-res div{padding:8px 10px;background:rgba(255,255,255,.08);margin-top:4px;cursor:pointer}
.wx-res div:hover{background:rgba(255,255,255,.18)}
.wx-now{text-align:center;padding:18px 12px 8px}
.wx-place{font-size:20px;font-weight:600}
.wx-big{font:200 72px 'Segoe UI',system-ui,sans-serif;line-height:1.1}
.wx-ic{font-size:46px}
.wx-sub{opacity:.8}
.wx-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;padding:10px 12px}
.wx-card{background:rgba(255,255,255,.09);padding:10px;border-radius:4px}
.wx-card small{display:block;opacity:.7;font-size:11px;text-transform:uppercase;letter-spacing:.5px}
.wx-card b{font-size:17px;font-weight:500}
.wx-h{display:flex;gap:6px;overflow-x:auto;padding:4px 12px 10px}
.wx-h div{flex:none;width:62px;text-align:center;background:rgba(255,255,255,.08);padding:8px 2px;border-radius:4px}
.wx-h span{display:block;font-size:20px}
.wx-d{padding:0 12px 14px}
.wx-d div{display:grid;grid-template-columns:90px 34px 1fr 90px;align-items:center;gap:8px;padding:7px 4px;border-bottom:1px solid rgba(255,255,255,.12)}
.wx-d .bar{height:5px;background:rgba(255,255,255,.15);border-radius:3px;position:relative}
.wx-d .bar i{position:absolute;top:0;bottom:0;border-radius:3px;background:linear-gradient(90deg,#60a5fa,#fbbf24,#f87171)}
.wx h3{margin:8px 12px 4px;font-size:12px;text-transform:uppercase;letter-spacing:.6px;opacity:.75;font-weight:600}
.wx-msg{text-align:center;padding:40px 20px;opacity:.85}
</style>
<div class="wx">
  <div class="wx-top"><input placeholder="Search a city…"><button data-a="find">Search</button><button data-a="here" title="Use my location">📍</button><button data-a="unit" title="Switch °C / °F"></button></div>
  <div class="wx-res"></div>
  <div class="wx-body"><div class="wx-msg">Search for a city, or press 📍 to use your location.</div></div>
</div>`;
    const $ = s => root.querySelector(s);
    let unit = os.storage.get("unit", (navigator.language || "").endsWith("US") ? "f" : "c");
    let place = os.storage.get("place", null);
    const setUnitBtn = () => $("[data-a=unit]").textContent = unit === "f" ? "°F" : "°C";
    setUnitBtn();

    async function search() {
      const q = $("input").value.trim(); if (!q) return;
      $(".wx-res").innerHTML = "<div>Searching…</div>";
      try {
        const r = await fetch("https://geocoding-api.open-meteo.com/v1/search?count=6&language=en&name=" + encodeURIComponent(q));
        const j = await r.json(); const list = j.results || [];
        if (!list.length) { $(".wx-res").innerHTML = "<div>No places found.</div>"; return; }
        $(".wx-res").innerHTML = list.map((p, i) => `<div data-i="${i}">${esc(p.name)}<span style="opacity:.7">, ${esc([p.admin1, p.country].filter(Boolean).join(", "))}</span></div>`).join("");
        $(".wx-res").onclick = e => { const d = e.target.closest("[data-i]"); if (!d) return; const p = list[d.dataset.i]; choose({ name: p.name, area: [p.admin1, p.country].filter(Boolean).join(", "), lat: p.latitude, lon: p.longitude }); };
      } catch { $(".wx-res").innerHTML = "<div>Couldn't search. Check your internet.</div>"; }
    }
    const esc = s => String(s || "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    function choose(p) { place = p; os.storage.set("place", p); $(".wx-res").innerHTML = ""; $("input").value = ""; load(); }
    function here() {
      if (!navigator.geolocation) return msg("Your browser can't share its location.");
      msg("Finding you…");
      navigator.geolocation.getCurrentPosition(p => choose({ name: "My location", area: p.coords.latitude.toFixed(2) + ", " + p.coords.longitude.toFixed(2), lat: p.coords.latitude, lon: p.coords.longitude }),
        () => msg("Location was blocked. Search for a city instead."), { timeout: 10000 });
    }
    const msg = t => $(".wx-body").innerHTML = `<div class="wx-msg">${esc(t)}</div>`;
    async function load() {
      if (!place) return;
      msg("Loading weather…");
      const u = unit === "f" ? "&temperature_unit=fahrenheit&wind_speed_unit=mph&precipitation_unit=inch" : "";
      try {
        const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${place.lat}&longitude=${place.lon}&timezone=auto&forecast_days=7${u}` +
          "&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day,precipitation" +
          "&hourly=temperature_2m,weather_code,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,uv_index_max");
        if (!r.ok) throw 0;
        draw(await r.json());
      } catch { msg("Couldn't load the weather. Check your internet and try again."); }
    }
    function draw(d) {
      const c = d.current, [desc, ic] = code(c.weather_code), deg = "°", ws = unit === "f" ? " mph" : " km/h";
      const nowIdx = Math.max(0, d.hourly.time.findIndex(t => t >= c.time.slice(0, 13)));
      const hours = d.hourly.time.slice(nowIdx, nowIdx + 24).map((t, i) => { const k = nowIdx + i; return `<div>${i ? new Date(t).toLocaleTimeString([], { hour: "numeric" }) : "Now"}<span>${code(d.hourly.weather_code[k])[1]}</span><b>${Math.round(d.hourly.temperature_2m[k])}${deg}</b><br><small style="opacity:.7">💧${d.hourly.precipitation_probability[k] ?? 0}%</small></div>`; }).join("");
      const lo = Math.min(...d.daily.temperature_2m_min), hi = Math.max(...d.daily.temperature_2m_max), span = Math.max(1, hi - lo);
      const days = d.daily.time.map((t, i) => { const a = d.daily.temperature_2m_min[i], b = d.daily.temperature_2m_max[i];
        return `<div><span>${i ? new Date(t + "T12:00").toLocaleDateString([], { weekday: "long" }) : "Today"}</span><span style="font-size:20px">${code(d.daily.weather_code[i])[1]}</span><span class="bar"><i style="left:${(a - lo) / span * 100}%;right:${100 - (b - lo) / span * 100}%"></i></span><span style="text-align:right">${Math.round(a)}${deg} / <b>${Math.round(b)}${deg}</b></span></div>`; }).join("");
      const tm = s => new Date(s).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
      $(".wx-body").innerHTML = `
        <div class="wx-now"><div class="wx-place">${esc(place.name)}</div><div class="wx-sub">${esc(place.area)}</div>
          <div class="wx-ic">${ic}</div><div class="wx-big">${Math.round(c.temperature_2m)}${deg}</div>
          <div>${desc} · H ${Math.round(d.daily.temperature_2m_max[0])}${deg} L ${Math.round(d.daily.temperature_2m_min[0])}${deg}</div></div>
        <div class="wx-grid">
          <div class="wx-card"><small>Feels like</small><b>${Math.round(c.apparent_temperature)}${deg}</b></div>
          <div class="wx-card"><small>Humidity</small><b>${c.relative_humidity_2m}%</b></div>
          <div class="wx-card"><small>Wind</small><b>${Math.round(c.wind_speed_10m)}${ws}</b></div>
          <div class="wx-card"><small>Rain chance</small><b>${d.daily.precipitation_probability_max[0] ?? 0}%</b></div>
          <div class="wx-card"><small>UV index</small><b>${Math.round(d.daily.uv_index_max[0] ?? 0)}</b></div>
          <div class="wx-card"><small>Sunrise / sunset</small><b>${tm(d.daily.sunrise[0])} · ${tm(d.daily.sunset[0])}</b></div>
        </div>
        <h3>Next 24 hours</h3><div class="wx-h">${hours}</div>
        <h3>7 days</h3><div class="wx-d">${days}</div>
        <div style="text-align:center;opacity:.5;font-size:11px;padding:0 0 12px">Weather data by Open-Meteo.com</div>`;
      os.setTitle("Weather - " + place.name);
    }
    $("[data-a=find]").onclick = search;
    $("input").onkeydown = e => { if (e.key === "Enter") search(); };
    $("[data-a=here]").onclick = here;
    $("[data-a=unit]").onclick = () => { unit = unit === "f" ? "c" : "f"; os.storage.set("unit", unit); setUnitBtn(); load(); };
    if (place) load();
    const t = setInterval(() => { if (!root.isConnected) return clearInterval(t); load(); }, 15 * 60 * 1000);
  }
};
