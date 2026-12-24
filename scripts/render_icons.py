"""Render the 3D models in src/three to WebP stills in src/assets/3d.

  python scripts/render_icons.py --only icons                 every icon, final quality
  python scripts/render_icons.py --only room --port 5198      every room layer (can run alongside the first)
  python scripts/render_icons.py --draft --out x bed pump     quick look at some of them

Stills are trimmed to what is visible. For room layers the trimmed position is kept in room.json,
in percent of the empty room, with the spot where a label should point.

Needs: npm install, NumPy, Pillow, Playwright for Python with Chromium.
"""
import argparse
import base64
import io
import json
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
ICON, ROOM = 640, 1180


def serve(port):
    proc = subprocess.Popen(["node", "node_modules/vite/bin/vite.js", "--port", str(port), "--strictPort"], cwd=ROOT,
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(60):
        try:
            urllib.request.urlopen(f"http://localhost:{port}/render.html", timeout=1)
            return proc
        except OSError:
            time.sleep(0.25)
    proc.kill()
    sys.exit("vite did not start")


def trim(im):
    """Let the shadow die out before the frame, then cut away empty margins. Returns the picture and its box."""
    px = np.asarray(im).copy()
    h, w = px.shape[:2]
    y, x = np.ogrid[:h, :w]
    near = np.clip(np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y)) / (w * 0.075), 0, 1)
    a = px[..., 3]
    px[..., 3] = np.where(a < 225, a * near * near * (3 - 2 * near), a)
    im = Image.fromarray(px, "RGBA")
    box = im.getchannel("A").point(lambda a: 255 if a > 5 else 0).getbbox()
    return im.crop(box), box


def place(im, box):
    """Where a room layer sits, and the top middle of the solid object in it (not its shadow)."""
    w, h = im.size
    solid = im.getchannel("A").point(lambda a: 255 if a > 235 else 0).getbbox()
    pct = lambda n, of: round(100 * n / of, 2)
    return {"x": pct(box[0], w), "y": pct(box[1], h), "w": pct(box[2] - box[0], w), "h": pct(box[3] - box[1], h),
            "pin": [pct((solid[0] + solid[2]) / 2, w), pct(solid[1], h)]}


def sheet(shots, path, cols=6, cell=300):
    rows = -(-len(shots) // cols)
    im = Image.new("RGB", (cols * cell, rows * cell), "#E4EBFB")
    d = ImageDraw.Draw(im)
    for i, (name, shot) in enumerate(shots):
        t = shot.copy()
        t.thumbnail((cell - 20, cell - 30))
        x, y = (i % cols) * cell, (i // cols) * cell
        im.paste(t, (x + (cell - t.width) // 2, y + 8), t)
        d.text((x + 8, y + cell - 16), name, fill="#0B1F5C")
    im.save(path)


def main():
    a = argparse.ArgumentParser()
    a.add_argument("ids", nargs="*")
    a.add_argument("--draft", action="store_true")
    a.add_argument("--out", type=Path, default=ROOT / "src/assets/3d")
    a.add_argument("--sheet", type=Path)
    a.add_argument("--only", choices=["icons", "room"])
    a.add_argument("--port", type=int, default=5199)
    o = a.parse_args()
    o.out.mkdir(parents=True, exist_ok=True)
    server = serve(o.port)
    shots, places = [], {}
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
            page = b.new_page()
            page.on("pageerror", lambda e: print("page error:", e))
            page.on("console", lambda m: m.type == "error" and print("console:", m.text[:300]))
            page.goto(f"http://localhost:{o.port}/render.html")
            page.wait_for_function("window.ready", timeout=60000)
            ids = o.ids or (page.evaluate("window.icons") if o.only != "room" else []) + (
                page.evaluate("window.roomLayers.map(x => 'room-' + x)") if o.only != "icons" else [])
            for name in ids:
                room = name.startswith("room-")
                size = (ROOM if room else ICON) // (2 if o.draft else 1)
                t = time.time()
                url = page.evaluate("([i, s, n]) => window.still(i, s, n)", [name, size, 24 if o.draft else 110])
                im = Image.open(io.BytesIO(base64.b64decode(url.split(",")[1])))
                full = im
                if name != "room-base":
                    im, cut = trim(full)
                    if room:
                        places[name[5:]] = place(full, cut)
                im.save(o.out / f"{name}.webp", quality=86, method=6, alpha_quality=90)
                shots.append((name, im))
                print(f"{name:18} {im.width}x{im.height} {(o.out / f'{name}.webp').stat().st_size // 1024:4} KB {time.time() - t:.1f}s")
            b.close()
    finally:
        server.kill()
    if places:
        (o.out / "room.json").write_text(json.dumps(places, indent=1) + "\n")
    if o.sheet:
        sheet(shots, o.sheet)


if __name__ == "__main__":
    main()
