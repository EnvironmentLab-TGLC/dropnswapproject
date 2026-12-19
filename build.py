#!/usr/bin/env python3
"""Builds every page from src/pages/*.html with the shared header and footer.
Run: python3 build.py   (writes the .html files at the project root, which Vercel serves)."""
import pathlib, re

ROOT = pathlib.Path(__file__).parent
SRC = ROOT / "src"
head = (SRC / "partials" / "head.html").read_text()
header = (SRC / "partials" / "header.html").read_text()
footer = (SRC / "partials" / "footer.html").read_text()

for page in sorted((SRC / "pages").glob("*.html")):
    raw = page.read_text()
    meta = dict(re.findall(r"<!--\s*(\w+):\s*(.*?)\s*-->", raw.split("\n\n", 1)[0]))
    body = re.sub(r"^(<!--.*?-->\s*)+", "", raw, flags=re.S)
    title = meta.get("title", "Drop & Swap Ghana")
    full_title = title if page.stem == "index" else f"{title} · Drop & Swap Ghana"
    script = meta.get("script")
    out = (head.replace("{{title}}", full_title).replace("{{desc}}", meta.get("desc", ""))
           + header + body + footer
           + (f'<script type="module" src="assets/js/pages/{script}.js"></script>\n' if script else "")
           + "</body>\n</html>\n")
    (ROOT / page.name).write_text(out)
    print("built", page.name)
