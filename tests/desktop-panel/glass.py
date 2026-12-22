"""Check the twelve desktop glass presets on a local HTTP server with Playwright."""
import os
import shutil

from playwright.sync_api import expect, sync_playwright

URL = "http://127.0.0.1:" + os.getenv("PORT", "8000") + "/"
PHONE_COLORS = dict(blue="#8CB9FF", lime="#D6EE8E", mint="#69E3C6",
                    violet="#C8ADFE", amber="#FFCB84", rose="#FFABC7")


def contrast(a, b):
    def luminance(rgb):
        channels = (v / 255 for v in bytes.fromhex(rgb.lstrip("#")))
        linear = (v / 12.92 if v <= 0.04045 else ((v + .055) / 1.055) ** 2.4 for v in channels)
        return sum(k * v for k, v in zip((.2126, .7152, .0722), linear))
    low, high = sorted((luminance(a), luminance(b)))
    return (high + .05) / (low + .05)


def check_glass(page):
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(URL) else r.abort())
    page.route_web_socket("**/*", lambda ws: None)
    page.goto(URL)
    page.click("#btnWatch")
    root = page.locator("html")
    page.evaluate("openChartSetModal('themes')")
    accents = set()
    ratios = []
    for kind in ("smoke", "clear"):
        for key in PHONE_COLORS:
            name = f"glass-{kind}-{key}"
            button = page.locator(f'[data-theme-pick="{name}"]')
            button.click()
            expect(button).to_have_attribute("aria-pressed", "true")
            expect(root).to_have_attribute("data-pc-liquid", "")
            expect(root).to_have_attribute("data-pc-glass", kind)
            palette = root.evaluate("""e => {
                const css=getComputedStyle(e);
                return Object.fromEntries(['accent','accent-ink','panel','fg','muted','chart'].map(k =>
                    [k,css.getPropertyValue('--'+k).trim()]));
            }""")
            assert palette["chart"] == ("#000000" if kind == "smoke" else "#101114")
            accent = palette["accent"]
            accents.add(accent)
            ratios.extend(contrast(palette[a], palette[b]) for a,b in (
                ("accent", "accent-ink"), ("accent", "panel"), ("fg", "panel"), ("muted", "panel")))
            for selector in ("#btnWatch", "#tfs .on", "#chartSetDone"):
                el = page.locator(selector).first
                rgb = ", ".join(str(v) for v in bytes.fromhex(accent[1:]))
                expect(el).to_have_css("background-color", f"rgb({rgb})")
                assert el.evaluate("e=>parseFloat(getComputedStyle(e).borderRadius)>=14")
            for selector in ("#rightPanel", "#chartSetModal"):
                assert page.locator(selector).evaluate("e=>getComputedStyle(e).getPropertyValue('--accent').trim()") == accent
            assert page.locator("#csScroller").evaluate("e=>e.scrollWidth<=e.clientWidth+1")
    assert len(accents) == 6 and min(ratios) >= 4.5
    print(f"PASS desktop glass colors, lowest palette contrast {min(ratios):.2f}:1")
    page.click("#chartSetDone")
    page.reload()
    expect(root).to_have_attribute("data-theme", "glass-clear-rose")
    page.evaluate("openChartSetModal('themes')")
    page.click('[data-theme-pick="glass-neutral-frost"]')
    expect(root).not_to_have_attribute("data-pc-liquid", "")
    page.click("#chartSetCancel")
    expect(root).to_have_attribute("data-theme", "glass-clear-rose")
    expect(root).to_have_attribute("data-pc-liquid", "")

    page.set_viewport_size({"width": 390, "height": 844})
    expect(root).not_to_have_attribute("data-pc-liquid", "")
    for kind in ("smoke", "clear"):
        for key, original in PHONE_COLORS.items():
            page.evaluate("name=>applyTheme(name,false)", f"glass-{kind}-{key}")
            assert root.evaluate("e=>getComputedStyle(e).getPropertyValue('--accent').trim()") == original
            assert root.evaluate("e=>getComputedStyle(e).getPropertyValue('--chart').trim()") == (
                "#0E1622" if kind == "smoke" else "#181D23")
    page.set_viewport_size({"width": 1366, "height": 768})
    expect(root).to_have_attribute("data-pc-liquid", "")
    assert not errors, errors
    print("PASS save, reload, cancel, mobile palettes and resize")


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
        check_glass(browser.new_page(viewport={"width": 1366, "height": 768}, reduced_motion="reduce"))
        browser.close()
