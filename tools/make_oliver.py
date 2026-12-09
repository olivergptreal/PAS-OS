#!/usr/bin/env python3
"""Builds apps/oliver-gpt.html: fills tools/oliver-template.html with a 120,000-word list.
The words come from the `wordfreq` package (pip install wordfreq), most common first, cleaned of junk."""
import re, pathlib
from wordfreq import top_n_list
ROOT = pathlib.Path(__file__).resolve().parent.parent
def ok(w):
    if w in ("a", "i"): return True
    return len(w) >= 2 and re.search(r"[aeiouy]", w) and not re.search(r"(.)\1\1", w) and not re.search(r"[^aeiouy]{6}", w)
words = []
for w in top_n_list("en", 400000):
    if re.fullmatch(r"[a-z]{1,20}", w) and ok(w): words.append(w)
    if len(words) == 120000: break
t = (ROOT / "tools/oliver-template.html").read_text(encoding="utf-8").replace("__WORDS__", " ".join(words))
(ROOT / "apps/oliver-gpt.html").write_text(t, encoding="utf-8")
print(len(words), "words,", round(len(t) / 1e6, 2), "MB")
