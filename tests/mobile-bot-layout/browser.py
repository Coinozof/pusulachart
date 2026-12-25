"""Real Radar geometry on iPhone WebKit, including readonly native bot cards."""
import os
from playwright.sync_api import sync_playwright, expect

URL = os.getenv("PUSULA_TEST_URL", "http://127.0.0.1:8789/")
ENGINE = os.getenv("PUSULA_BROWSER_ENGINE", "chromium")
FRAME_IDS = ("starHours", "sniperMode", "bakomeFrame", "fractalFrame",
             "darulaFrame", "apexFrame", "alfaPa2Frame", "ictTf",
             "hybridAlphaFrame", "seniorMode", "scAvwap3xgFrames", "czfMultiWatchMode")
FRAME_VALUES = ["all", "5m", "15m", "30m", "1h", "2h", "4h", "6h", "1d", "1w"]

GEOMETRY = """r => {
  const head = r.querySelector('.radar-bot-head');
  const title = r.querySelector('.radar-bot-titleline');
  const name = title.querySelector('.radar-bot-name');
  const gear = title.querySelector('.research-bot-settings');
  const box = e => e.getBoundingClientRect();
  const h = box(head), t = box(title), n = box(name), g = box(gear);
  const textRect = document.createRange();
  textRect.selectNodeContents(name);
  const lines = [...textRect.getClientRects()].filter(x => x.width > 0).length;
  const controls = [...head.querySelectorAll('button, select, .pc-bot-summary')].filter(e => {
    const b = box(e); return b.width>0 && b.height>0;
  });
  const overflow = controls.filter(e => {
    const b=box(e); return b.left<h.left-2 || b.right>h.right+2;
  }).map(e => e.id || e.className || e.textContent);
  return { head: h.width, title: t.width, name: n.width, lines,
    nameText: name.textContent.trim(), gear: g.width,
    nameRight: n.right, gearLeft: g.left, nameTop: n.top, gearTop: g.top,
    overflow };
}"""

with sync_playwright() as p:
    browser_type = getattr(p, ENGINE)
    browser = browser_type.launch(**(
        {"executable_path": os.getenv("CHROMIUM") or None, "args": ["--no-sandbox"]}
        if ENGINE == "chromium" else {}
    ))
    for width in (320, 390, 430):
        device = dict(p.devices["iPhone 15"])
        device.pop("default_browser_type", None)
        device["viewport"] = {"width": width, "height": 850}
        page = browser.new_page(**device, locale="tr-TR", service_workers="block")
        page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(URL) else r.abort())
        page.route_web_socket("**/*", lambda ws: None)
        page.goto(URL)
        page.wait_for_function("document.querySelectorAll('#scBotRows .radar-bot .research-bot-settings').length === 12")
        # The reported iPhone screenshot uses the light green-accent glass skin.
        if width == 390:
            page.evaluate("applyTheme('glass-neutral-clear')")
            expect(page.locator("html")).to_have_attribute("data-theme", "glass-neutral-clear")
        page.locator("#pcMobRadarBtn").click()
        avwap = page.locator('[data-radar-bot="AVWAP-3X"]')
        # An unconnected phone may view desktop paper runs but must not modify them.
        page.evaluate("window.pcSyncDesktopBotRows()")
        expect(avwap).to_have_attribute("data-readonly", "true")
        expect(avwap.locator(".radar-bot-kur")).to_be_disabled()
        cards = page.locator("#scBotRows .radar-bot")
        expect(cards).to_have_count(12)
        # iOS native select ignores option[hidden]. Assert the raw native list,
        # not an approximation obtained by filtering invisible HTML options.
        for frame_id in FRAME_IDS:
            picker = page.locator("#"+frame_id)
            assert picker.evaluate("e=>[...e.options].map(o=>o.value)") == FRAME_VALUES, (ENGINE, width, frame_id)
        checked = cards.all() if width == 390 else [avwap, page.locator("#czfMtfRadarRow")]
        for card in checked:
            gear = card.locator(".radar-bot-titleline .research-bot-settings")
            before = card.evaluate(GEOMETRY)
            assert before["title"] >= before["head"] * .86, (ENGINE, width, before)
            assert before["lines"] <= 2 and before["name"] > 24, (ENGINE, width, before)
            gear.click()
            expect(gear).to_have_attribute("aria-expanded", "true")
            after = card.evaluate(GEOMETRY)
            assert after["title"] >= after["head"] * .86, (ENGINE, width, after)
            assert after["lines"] <= 2 and after["name"] > 24, (ENGINE, width, after)
            assert not after["overflow"], (ENGINE, width, after)
            if after["nameText"] == "AVWAP-3XG":
                assert after["lines"] == 1, (ENGINE, width, after)
                assert after["gearLeft"] >= after["nameRight"]-1, (ENGINE, width, after)
                assert card.locator(".pc-bot-summary").bounding_box()["width"] > after["head"]*.85
                expect(card.locator(".radar-bot-backtest")).to_be_visible()
                expect(card.locator(".radar-bot-kur")).to_be_disabled()
            gear.click()
            expect(gear).to_have_attribute("aria-expanded", "false")
        print("PASS", ENGINE, width, len(checked), "Radar cards with readable title and contained controls", flush=True)
        page.close()
    browser.close()
