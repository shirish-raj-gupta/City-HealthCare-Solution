"""Screenshot routes of the running app.

  python scripts/shots.py --out DIR home rent "owner:/owner"      WIDTHxHEIGHT, language and mode are options
  A target is a route, optionally with the mode (and crew member) to view it in: "owner:/owner/stock", "team@sunita:/team/duty".
"""
import argparse
import json
import re
import subprocess
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
# Text and buttons that stick out of the phone, apart from parts that scroll sideways on purpose.
OFF_SIDE = """() => { const f = document.querySelector('.phone').getBoundingClientRect(); return [...document.querySelectorAll('.phone main :is(h1,h2,h3,p,span,button,a)')].filter(e => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width && s.visibility !== 'hidden' && !e.closest('.scroll-x,.sr-only,[data-wide],[aria-hidden=true]') && (r.right > f.right + 1 || r.left < f.left - 1); }).slice(0, 4).map(e => e.textContent.trim().slice(0, 40)); }"""


def file_name(target, lang):
    return f"{re.sub(r'[^a-zA-Z0-9]+', '-', target.partition('@')[2] or target.rpartition(':')[2]).strip('-') or 'root'}{'-hi' if lang == 'hi' else ''}.png"


def serve(port):
    try:
        urllib.request.urlopen(f"http://localhost:{port}/", timeout=1)
        return None
    except OSError:
        pass
    p = subprocess.Popen(["node", "node_modules/vite/bin/vite.js", "--port", str(port), "--strictPort"], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(80):
        try:
            urllib.request.urlopen(f"http://localhost:{port}/", timeout=1)
            return p
        except OSError:
            time.sleep(0.2)
    p.kill()
    sys.exit("vite did not start")


def shoot(job):
    o, targets, worker = job
    w, h = map(int, o.size.split("x"))
    found = []
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--use-fake-ui-for-media-stream"])
        c = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=o.scale, has_touch=True, is_mobile=w < 700, reduced_motion="reduce" if o.still else "no-preference")
        page = c.new_page()
        page.set_default_timeout(8000)
        page.on("pageerror", lambda e: found.append(f"{page.url.split('#')[-1]}: {str(e)[:300]}"))
        page.on("console", lambda m: m.type == "error" and found.append(f"{page.url.split('#')[-1]}: {m.text[:300]}"))
        base = f"http://localhost:{o.port}/"
        page.goto(base)
        page.wait_for_function("localStorage.getItem('city-care-1') || document.querySelector('main')")
        for t in targets:
            mode, _, path = t.rpartition(":")
            mode, _, staff = mode.partition("@")
            route = path if path.startswith("/") else f"/{path}"
            page.evaluate("""([lang, mode, staff]) => { const k = 'city-care-1'; const v = JSON.parse(localStorage.getItem(k) ?? 'null'); if (v) { Object.assign(v.state, { lang, mode, started: true, ...(staff && { staff }) }); localStorage.setItem(k, JSON.stringify(v)); } else localStorage.setItem(k, JSON.stringify({ state: { lang, mode, started: true }, version: 1 })); }""", [o.lang, mode or "family", staff])
            page.goto("about:blank")
            page.goto(f"{base}#{route}")
            page.wait_for_selector("main", timeout=6000)
            page.wait_for_timeout(o.wait)
            page.evaluate("document.fonts.ready")
            file = o.out / file_name(t, o.lang)
            over = page.evaluate(OFF_SIDE)
            if over:
                found.append(f"{route}: runs off the side: {over}")
            if o.full:
                tall = page.evaluate("document.querySelector('main').scrollHeight + (innerHeight - document.querySelector('main').clientHeight)")
                page.set_viewport_size({"width": w, "height": min(tall, 5200)})
                page.wait_for_timeout(500)
            page.screenshot(path=file)
            if o.full:
                page.set_viewport_size({"width": w, "height": h})
        b.close()
    return found


def main():
    a = argparse.ArgumentParser()
    a.add_argument("targets", nargs="+")
    a.add_argument("--out", type=Path, required=True)
    a.add_argument("--size", default="360x780")
    a.add_argument("--scale", type=float, default=2)
    a.add_argument("--lang", default="en")
    a.add_argument("--port", type=int, default=5180)
    a.add_argument("--wait", type=int, default=900)
    a.add_argument("--full", action="store_true", help="whole page, not only the first screen")
    a.add_argument("--still", action="store_true", help="with animations off")
    a.add_argument("--sheet", type=Path, help="also join the pictures side by side")
    o = a.parse_args()
    o.out.mkdir(parents=True, exist_ok=True)
    server = serve(o.port)
    try:
        n = min(3, len(o.targets))
        with ThreadPoolExecutor(n) as pool:
            for found in pool.map(shoot, [(o, o.targets[i::n], i) for i in range(n)]):
                for f in found:
                    print("!", f)
        if o.sheet:
            files = [o.out / file_name(t, o.lang) for t in o.targets]
            ims = [Image.open(f).convert("RGB") for f in files]
            s = Image.new("RGB", (sum(i.width for i in ims) + 24 * (len(ims) - 1), max(i.height for i in ims)), "#8791b0")
            x = 0
            for i in ims:
                s.paste(i, (x, 0))
                x += i.width + 24
            s.save(o.sheet)
            print(s.size)
    finally:
        if server:
            server.kill()


if __name__ == "__main__":
    main()
