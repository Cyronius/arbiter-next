# Download the latin subset of each theme font, so the app makes no outside request (2026-12-25)
import re, pathlib, urllib.request
from concurrent.futures import ThreadPoolExecutor
F = ["Onest:wght@400..800", "Overpass:wght@400..900", "Overpass+Mono:wght@400..700", "Rubik:wght@400..800", "Reddit+Sans:wght@400..800",
     "Hanken+Grotesk:wght@400..700", "Grenze+Gotisch:wght@500..700", "Grenze:wght@400;600;700", "Pixelify+Sans:wght@400..700", "VT323",
     "Albert+Sans:wght@400..700", "Bitter:wght@400..700", "Karla:wght@400..700", "Atkinson+Hyperlegible:wght@400;700"]
H = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0 Safari/537.36"}
get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers=H), timeout=30).read()
here = pathlib.Path(__file__).parent
def one(f):
    css = get(f"https://fonts.googleapis.com/css2?family={f}&display=swap").decode()
    out = ""
    for block in re.findall(r"/\* latin \*/\s*(@font-face \{.*?\})", css, re.S):
        url = re.search(r"url\((.*?)\)", block)[1]
        w = re.search(r"font-weight: ([\d ]+)", block)[1].replace(" ", "-")
        name = f"{f.split(':')[0].replace('+', '-').lower()}-{w}.woff2"
        (here / name).write_bytes(get(url)); out += block.replace(url, name) + "\n"
    assert out, f
    return out
with ThreadPoolExecutor(7) as ex: (here / "fonts.css").write_text("".join(ex.map(one, F)), encoding="utf-8", newline="\n")
