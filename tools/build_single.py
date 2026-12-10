#!/usr/bin/env python3
"""Builds OUS-OS.html: the whole OS in ONE file.

index.html normally downloads its built-in apps, languages and the app catalog from
GitHub while it runs. This script packs those files into the page and adds a tiny
fetch() wrapper that serves them from inside the file, so the single file works on
its own (catalog apps hosted elsewhere still need the internet).

Run from the repo root:  python3 tools/build_single.py
"""
import json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
html = (ROOT / "index.html").read_text(encoding="utf-8")
base = re.search(r'const OS_REPO\s*=\s*"([^"]+)"', html).group(1)

files = {}
for pat in ["apps/*.js", "apps/*.html", "apps/archive/*", "apps/archive/covers/*", "apps/archive/games/*", "upd.txt"]:
    for p in sorted(ROOT.glob(pat)):
        if p.is_file():
            files[p.relative_to(ROOT).as_posix()] = p.read_text(encoding="utf-8")

def js(v):  # JSON that is safe inside a <script> tag
    return json.dumps(v, ensure_ascii=False).replace("</", "<\\/").replace("<!--", "<\\!--")

shim = ("<script>/* OUS-OS single file: built-in files are packed below and served to fetch() */\n"
        "(function(){var B=" + js(base) + ",E=" + js(files) + ",H=Object.prototype.hasOwnProperty,F=window.fetch.bind(window);\n"
        "window.__OUS_SINGLE=true;\n"
        "window.fetch=function(u,o){try{var s=typeof u==='string'?u:(u&&u.url)||String(u);var k=s.split(/[?#]/)[0];"
        "if(k.indexOf(B)===0){var p=decodeURIComponent(k.slice(B.length));if(H.call(E,p))return Promise.resolve(new Response(E[p],{status:200,headers:{'content-type':/\\.json$/.test(p)?'application/json':'text/plain; charset=utf-8'}}));}}catch(e){}"
        "return F(u,o);};})();</script>\n")

m = re.search(r"<head[^>]*>", html, re.I)
out = html[:m.end()] + "\n" + shim + html[m.end():]
(ROOT / "OUS-OS.html").write_text(out, encoding="utf-8")
print(f"OUS-OS.html: {len(out)/1e6:.2f} MB, {len(files)} files packed")
