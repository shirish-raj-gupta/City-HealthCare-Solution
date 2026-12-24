"""Walk the app the way a demo runs, in a real browser, and stop at the first thing that is wrong.

  python scripts/flow.py                 everything below, side by side (about half a minute)
  python scripts/flow.py --shots DIR     also keep a picture of every step
  python scripts/flow.py rental --size 412x915

rental:    a family books a wheelchair, the owner gives it to Rakesh, he delivers it, the family keeps it longer.
ambulance: a family sends for the ambulance, the driver takes the patient to hospital, the fare reaches the owner.
english, hindi: every screen in src/main.tsx opens, has a heading, fits the width and shows no broken value.
"""
import argparse
import re
import sys
import traceback
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from playwright.sync_api import TimeoutError, expect, sync_playwright

from shots import OFF_SIDE, ROOT, serve


class Walk:
    def __init__(self, page, shots, name):
        self.page, self.shots, self.name, self.n = page, shots, name, 0

    def tap(self, name, role="button"):
        self.page.get_by_role(role, name=name).first.click()

    def see(self, text):
        expect(self.page.get_by_text(text).first).to_be_visible()

    def snap(self, what):
        self.n += 1
        if self.shots:
            self.page.wait_for_timeout(700)
            self.page.screenshot(path=self.shots / f"{self.name}-{self.n:02}-{what}.png")

    def become(self, who):
        self.tap("You, language and settings")
        self.page.get_by_role("button", name=re.compile(f"^{who}")).click()

    def open(self, path):
        """Tap the link that leads there. Setting the address by hand in the middle of a screen change gets lost."""
        self.page.locator(f'a[href="#{path}"]').first.click()

    def store(self, expr):
        return self.page.evaluate(f"(() => {{ const s = JSON.parse(localStorage.getItem('city-care-1')).state; return {expr}; }})()")


def rental(w):
    p = w.page
    w.snap("welcome")
    w.tap("Start")
    p.get_by_label("Mobile number").fill("9812345670")
    w.tap("Continue")
    w.tap("My father")
    w.see("Bed")
    w.snap("home")
    w.tap("Equipment", "link")
    w.tap(re.compile("^Wheelchair"), "link")
    w.snap("wheelchair")
    w.tap("Book")
    p.get_by_label("House and street").fill("")
    w.tap("Continue")
    w.see("Write the house number and street.")
    p.get_by_label("House and street").fill("12 Shanti Kunj")
    w.snap("when-where")
    w.tap("Continue")
    w.tap("No camera now? Use a sample")
    w.tap("Type my name instead")
    w.snap("papers")
    w.tap("Continue")
    w.snap("pay")
    w.tap("Pay by UPI")
    w.snap("upi")
    w.tap(re.compile("^Pay ₹"))
    expect(p.get_by_role("heading", name="Booked")).to_be_visible(timeout=6000)
    p.wait_for_timeout(1200)
    w.snap("booked")

    w.tap("See it as the shop")
    w.see("Needs a machine")
    w.snap("owner-rental")
    w.tap("Choose machine and person")
    w.tap(re.compile("^Rakesh"), "radio")
    w.snap("give")
    w.tap("Give to Rakesh")
    w.see("Goes out")
    unit = w.store("s.rentals.find((r) => r.mine && r.kind === 'wheelchair').unit")
    assert unit, "the wheelchair has no number"

    w.tap("Back")
    w.become("Team")
    w.snap("team")
    w.open("/team/job/" + w.store("s.rentals.find((r) => r.mine && r.kind === 'wheelchair').id"))
    p.get_by_label("Or type the number on it").fill("99")
    w.tap("Check")
    w.see("That is not one of our stickers")
    p.get_by_label("Or type the number on it").fill("1")
    w.tap("Check")
    w.see("This is wheelchair no. 1")
    w.snap("wrong-machine")
    p.get_by_label("Or type the number on it").fill(unit.split("-")[1])
    w.tap("Check")
    w.tap("Start now")
    p.wait_for_timeout(1500)
    w.snap("drive")
    w.tap("I am at the door")
    w.tap("No camera now? Use a sample")
    w.see("Show how it runs")
    w.snap("teach")
    w.tap("They did it once themselves")
    w.snap("all-done")
    w.tap("Finish the delivery")
    w.see("Done today")
    w.snap("team-after")

    w.become("Family")
    w.snap("home-after")
    w.tap("Rentals", "link")
    w.tap(re.compile("^Wheelchair"), "link")
    w.see("30 days left")
    w.snap("my-rental")
    w.tap("Keep longer")
    w.snap("keep-longer")
    w.tap(re.compile("^Pay ₹"))
    w.see("60 days left")

    w.tap("Back")
    w.become("Shop owner")
    w.snap("owner-after")
    assert w.store("s.dues.filter((d) => d.what[0].startsWith('Wheelchair') && d.who[0] === 'Neha Verma' && d.paid === 0).length") == 2, "both payments should reach the owner"


def ambulance(w):
    p = w.page
    w.tap("I am on the team")
    w.become("Family")
    w.tap("Ambulance", "link")
    w.snap("ambulance")
    p.get_by_label("House and street").fill("12 Shanti Kunj")
    w.tap("Trouble breathing")
    hold = p.get_by_role("button", name="Hold to send the ambulance")
    hold.scroll_into_view_if_needed()
    w.snap("form")
    box = hold.bounding_box()
    p.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    p.mouse.down()
    p.wait_for_timeout(400)
    p.mouse.up()
    assert "/ambulance/" not in p.url, "a short touch must not send a van"
    p.mouse.down()
    p.wait_for_timeout(1300)
    p.mouse.up()
    w.see("Finding the nearest van")
    w.snap("finding")
    expect(p.get_by_text(re.compile(r"away$|is starting now")).first).to_be_visible(timeout=15000)
    p.wait_for_timeout(1500)
    w.snap("coming")

    trip, driver = w.store("(() => { const t = s.trips.find((t) => t.mine); return [t.id, { v1: 'Imran', v2: 'Suresh', v3: 'Imran' }[t.vehicle]]; })()")
    w.tap("Back")
    w.see("For a second van, call the shop.")
    assert not p.get_by_role("button", name="Hold to send the ambulance").count(), "one emergency must not send two vans"
    w.tap("Home", "link")
    w.see("See your ambulance")
    w.snap("home-while-coming")
    w.become("Team")
    w.tap("You, language and settings")
    w.tap(driver)
    p.keyboard.press("Escape")
    w.snap("driver-day")
    w.open(f"/team/trip/{trip}")
    p.wait_for_timeout(1200)
    for b in ("Start driving", "I am at the door", "Patient is in the van", "We have reached"):
        if p.get_by_role("button", name=b).count():
            w.snap(b.lower().replace(" ", "-"))
            w.tap(b)
    w.tap(re.compile("^Got ₹"))
    w.become("Shop owner")
    w.tap("Dispatch", "link")
    w.snap("dispatch")
    assert w.store("s.trips.find((t) => t.mine).status") == "reached"


def screens(lang):
    def loop(w):
        p, base, bad = w.page, w.page.url, []
        w.tap("I am on the team")
        one = lambda test: w.store(f"s.rentals.find((r) => {test}).id")
        ids = {
            "rent/:kind": "bipap", "care/:service": "nurse", "ambulance/:id": "t-1", "team/trip/:id": "t-1", "team/unit/:id": "bed-1", "owner/unit/:id": "bed-1",
            "rentals/:id": one("r.mine && r.status === 'here'"), "track/:id": one("r.mine && r.status === 'onway'"), "team/job/:id": one("r.status === 'ready' && r.unit"), "owner/rentals/:id": one("r.status === 'here'"),
        }
        paths = re.findall(r"at\('([^']+)'", (ROOT / "src/main.tsx").read_text(encoding="utf-8")) + ["notes"]
        for mode in ("family", "team", "owner"):
            p.evaluate("([lang, mode]) => { const k = 'city-care-1', v = JSON.parse(localStorage.getItem(k)); Object.assign(v.state, { lang, mode }); localStorage.setItem(k, JSON.stringify(v)); }", [lang, mode])
            p.goto("about:blank")
            p.goto(base)
            p.wait_for_selector("main")
            for path in paths:
                first = path.split("/")[0]
                if path != "notes" and (first if first in ("team", "owner") else "family") != mode:
                    continue
                route = re.sub(r":\w+", lambda _: ids[path], path)
                p.evaluate("(to) => { if (location.hash === '#' + to) return; document.querySelector('main').dataset.old = 1; location.hash = to; }", f"/{route}")
                try:
                    p.wait_for_function("(() => { const m = document.querySelector('main'); return m && !m.dataset.old && document.querySelector('.phone h1')?.checkVisibility(); })()")
                except TimeoutError:
                    bad.append(f"{route}: did not open")
                    continue
                p.wait_for_timeout(150)
                text = p.evaluate("document.querySelector('.phone').innerText")
                bad += [f"{route}: shows {x}" for x in ("undefined", "NaN", "[object", "Invalid Date") if x in text]
                bad += [f"{route}: runs off the side: {x}" for x in p.evaluate(OFF_SIDE)]
                if lang == "hi" and not re.search("[\u0900-\u097f]", p.evaluate("document.querySelector('.phone h1').textContent")):
                    bad.append(f"{route}: the heading is not in Hindi")
        assert not bad, "; ".join(bad)

    return loop


LOOPS = {"rental": rental, "ambulance": ambulance, "english": screens("en"), "hindi": screens("hi")}


def walk(job):
    o, name = job
    w, h = map(int, o.size.split("x"))
    bad = []
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-angle=d3d11" if sys.platform == "win32" else "--use-angle=swiftshader", "--enable-gpu", "--ignore-gpu-blocklist"])
        page = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=2, has_touch=True, is_mobile=True).new_page()
        page.set_default_timeout(8000)
        page.on("pageerror", lambda e: bad.append(f"page error: {str(e)[:300]}"))
        page.goto(f"http://localhost:{o.port}/")
        try:
            LOOPS[name](Walk(page, o.shots, name))
        except Exception:
            bad.append(traceback.format_exc(limit=-3)[-900:])
            if o.shots:
                page.screenshot(path=o.shots / f"{name}-stopped.png")
        b.close()
    return name, bad


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("loops", nargs="*", default=list(LOOPS))
    a.add_argument("--shots", type=Path)
    a.add_argument("--size", default="360x780")
    a.add_argument("--port", type=int, default=5180)
    o = a.parse_args()
    if o.shots:
        o.shots.mkdir(parents=True, exist_ok=True)
    server = serve(o.port)
    try:
        with ThreadPoolExecutor(4) as pool:
            done = list(pool.map(walk, [(o, n) for n in o.loops]))
    finally:
        if server:
            server.kill()
    for name, bad in done:
        print(f"{name}: {'ok' if not bad else 'STOPPED'}", *bad, sep="\n  ")
    sys.exit(any(bad for _, bad in done))


if __name__ == "__main__":
    main()
