// OUS Calculator: standard and scientific, with history. Uses its own small expression parser (no eval).
export default {
  open(root, os) {
    root.innerHTML = `<style>.cl{display:flex;flex-direction:column;height:100%;background:var(--el);padding:10px;gap:8px}.cl .scr{background:var(--card);border-radius:10px;padding:10px 14px;text-align:right;min-height:84px;display:flex;flex-direction:column;justify-content:flex-end}.cl .ex{font-size:13px;color:var(--dim);min-height:18px;word-break:break-all}.cl .rs{font-size:34px;font-weight:300;word-break:break-all}
.cl .pad{flex:1;display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.cl .pad.sci{grid-template-columns:repeat(5,1fr)}.cl button{border:0;border-radius:9px;background:var(--card);font-size:17px}.cl button:hover{background:var(--hover)}.cl .op{background:color-mix(in srgb,var(--ac) 30%,var(--card))}.cl .eq{background:var(--ac);color:#fff}.cl .top{display:flex;justify-content:space-between;font-size:12px}.cl .top button{font-size:12px;padding:3px 10px}.cl .hist{font-size:12px;color:var(--mute);max-height:60px;overflow:auto;text-align:right}</style>
<div class="cl"><div class="top"><button class="m">Scientific</button><span class="rad" style="display:none"><button class="dg">DEG</button></span></div><div class="hist"></div><div class="scr"><div class="ex"></div><div class="rs">0</div></div><div class="pad"></div></div>`;
    const q = s => root.querySelector(s); let expr = "", sci = false, deg = true, fresh = false, hist = os.storage.get("hist", []);
    const std = ["C","⌫","%","÷","7","8","9","×","4","5","6","−","1","2","3","+","±","0",".","="];
    const sc = ["sin(","cos(","tan(","√(","^","ln(","log(","π","e","!","(",")","C","⌫","÷","7","8","9","×","4","5","6","−","1","2","3","+","±","0",".","="];
    function parse(src) { // shunting-yard: numbers, + - * / ^ %, unary minus, factorial, functions, constants
      const s = src.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-").replace(/π/g, "(" + Math.PI + ")"); let i = 0;
      const fn = { sin: x => Math.sin(deg ? x * Math.PI / 180 : x), cos: x => Math.cos(deg ? x * Math.PI / 180 : x), tan: x => Math.tan(deg ? x * Math.PI / 180 : x), "√": Math.sqrt, ln: Math.log, log: Math.log10 };
      const fact = n => { if (n < 0 || n !== Math.floor(n) || n > 170) return NaN; let r = 1; for (let k = 2; k <= n; k++) r *= k; return r; };
      function expr0() { let v = term(); while (s[i] === "+" || s[i] === "-") { const o = s[i++]; const r = term(); v = o === "+" ? v + r : v - r; } return v; }
      function term() { let v = pow(); while (s[i] === "*" || s[i] === "/") { const o = s[i++]; const r = pow(); v = o === "*" ? v * r : v / r; } return v; }
      function pow() { const b = unary(); if (s[i] === "^") { i++; return Math.pow(b, pow()); } return b; }
      function unary() { if (s[i] === "-") { i++; return -unary(); } if (s[i] === "+") { i++; return unary(); } return post(); }
      function post() { let v = atom(); for (;;) { if (s[i] === "!") { i++; v = fact(v); } else if (s[i] === "%") { i++; v /= 100; } else return v; } }
      function atom() {
        if (s[i] === "(") { i++; const v = expr0(); if (s[i] === ")") i++; return v; }
        const m = s.slice(i).match(/^(\d*\.?\d+(e[+-]?\d+)?|\d+\.)/i); if (m && !/^e$/i.test(m[0])) { i += m[0].length; return parseFloat(m[0]); }
        const w = s.slice(i).match(/^(sin|cos|tan|ln|log|√|e)/); if (w) { i += w[0].length; if (w[0] === "e") return Math.E; if (s[i] !== "(") throw 0; i++; const v = expr0(); if (s[i] === ")") i++; return fn[w[0]](v); }
        throw new Error("bad");
      }
      const v = expr0(); if (i < s.length) throw new Error("bad"); return v;
    }
    const show = r => { q(".ex").textContent = expr; q(".rs").textContent = r; };
    const fmt = v => !isFinite(v) ? "Error" : String(+v.toPrecision(12));
    function live() { try { show(expr ? fmt(parse(expr)) : "0"); } catch { show(expr ? "…" : "0"); } }
    function press(k) {
      if (k === "C") { expr = ""; fresh = false; return live(); }
      if (k === "⌫") { expr = expr.slice(0, -1); return live(); }
      if (k === "±") { expr = expr.startsWith("-(") ? expr.slice(2, -1) : expr ? "-(" + expr + ")" : ""; return live(); }
      if (k === "=") { if (!expr) return; try { const r = fmt(parse(expr)); hist.unshift(expr + " = " + r); hist = hist.slice(0, 30); os.storage.set("hist", hist); q(".hist").textContent = hist.slice(0, 3).join("   |   "); expr = r === "Error" ? "" : r; fresh = true; show(r); } catch { show("Error"); expr = ""; } return; }
      if (fresh && /[\d.π(]|[a-z√]/i.test(k)) expr = ""; fresh = false; expr += k; live();
    }
    function build() { const p = q(".pad"); p.className = "pad" + (sci ? " sci" : ""); p.innerHTML = ""; for (const k of sci ? sc : std) { const b = document.createElement("button"); b.textContent = k; if (/[÷×−+%^]/.test(k)) b.className = "op"; if (k === "=") b.className = "eq"; b.onclick = () => press(k); p.append(b); } q(".rad").style.display = sci ? "" : "none"; q(".m").textContent = sci ? "Standard" : "Scientific"; }
    q(".m").onclick = () => { sci = !sci; build(); }; q(".dg").onclick = e => { deg = !deg; e.target.textContent = deg ? "DEG" : "RAD"; live(); };
    root.tabIndex = 0; root.onkeydown = e => { const m = { "*": "×", "/": "÷", "-": "−" }[e.key] || e.key; if (/^[\d.+()%^!]$/.test(e.key) || m !== e.key) press(m); else if (e.key === "Enter" || e.key === "=") { e.preventDefault(); press("="); } else if (e.key === "Backspace") press("⌫"); else if (e.key === "Escape") press("C"); };
    q(".hist").textContent = hist.slice(0, 3).join("   |   "); build(); root.focus();
  }
};
