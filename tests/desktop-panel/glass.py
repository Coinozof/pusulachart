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
            expect(page.locator('[data-studio-color="highlight"]')).to_have_value(accent.lower())
            rgb = ", ".join(str(v) for v in bytes.fromhex(accent[1:]))
            expect(page.locator("#replayBtn .icon-trace")).to_have_css("stroke", f"rgb({rgb})")
            ratios.extend(contrast(palette[a], palette[b]) for a,b in (
                ("accent", "accent-ink"), ("accent", "panel"), ("fg", "panel"), ("muted", "panel")))
            for selector in ("#btnWatch", "#tfs .on", "#chartSetDone"):
                el = page.locator(selector).first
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
    expect(page.locator("#replayBtn .icon-trace")).to_be_hidden()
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


def check_palette(page):
    palette = dict(outer="#171622", button="#323146", highlight="#ffcc34", activeBg="#9288fb",
                   inner="#0b0c11", text="#f9faff", up="#26ffa9", down="#ff5588")
    props = ["panel", "btn-bg", "button-mark", "active-button", "chart", "fg", "chart-up", "chart-down"]
    root = page.locator("html")

    def verify():
        values = root.evaluate("""(el, props) => {
            const style = getComputedStyle(el);
            return props.map(k=>style.getPropertyValue('--'+k).trim().toLowerCase());
        }""", props)
        assert values == list(palette.values()), values
        expect(page.locator("#tfs .on").first).to_have_css("background-color", "rgb(146, 136, 251)")
        expect(page.locator('#drawTools [data-ltg="lines"] circle').first).to_have_css("stroke", "rgb(255, 204, 52)")
        mark = "rgb(255, 204, 52)"
        for selector in ("#replayBtn .icon-trace", "#topAlarmBtn [data-icon-accent]", "#btnWatch [data-icon-accent]",
                         "#drawTools [data-ltg=text] [data-icon-accent]", "#chartSetTabs [data-cstab=themes] [data-icon-accent]",
                         "#workspaceRail [data-rtab=radar] [data-icon-accent]", "#ctypeBtn [data-icon-accent]"):
            expect(page.locator(selector).first).to_have_css("stroke", mark)
        expect(page.locator("#replayBtn .icon-trace")).to_have_attribute("d", "M11 19 2 12 11 5")
        expect(page.locator("#replayBtn polygon").last).not_to_have_css("stroke", mark)
        for button in ("#replayBtn", "#btnWatch", "#tfs .on", "#chartSetDone"):
            content = page.locator(button).first.evaluate("e=>getComputedStyle(e,'::before').content")
            assert content == "none", (button, content)

    page.evaluate("openChartSetModal('themes')")
    page.click('[data-theme-pick="glass-smoke-lime"]')
    expect(page.locator("[data-studio-color]")).to_have_count(8)
    expect(page.locator(".chip-name")).to_have_text([
        "Dış zemin", "Buton zemini", "Vurgu noktası", "Aktif buton", "Grafik", "Metin", "Yükseliş", "Düşüş"])
    expect(page.locator('[data-studio-color="highlight"]')).to_have_attribute("title", "Buton üstü vurgu rengi")
    for width in (768, 851, 1366):
        page.set_viewport_size({"width": width, "height": 768})
        assert page.locator(".chip-name").evaluate_all("""labels=>labels.every(label=>
            label.offsetHeight<=15 && label.offsetWidth<=label.parentElement.clientWidth-16)""")
    page.click('[data-studio-select="highlight"]')
    page.locator("#settingsColorPalette .color-hex").fill(palette["highlight"])
    page.click("#settingsColorPalette .color-add")
    expect(page.locator(".chip-sample .sample-icon path").first).to_have_css("stroke", "rgb(255, 204, 52)")
    for key, color in palette.items():
        if key != "highlight":
            page.locator(f'[data-studio-color="{key}"]').fill(color)
    verify()
    expect(page.locator("#symq")).to_have_css("background-color", "rgb(50, 49, 70)")
    page.click("#chartSetDone")
    page.reload()
    verify()
    page.evaluate("openChartSetModal('symbol')")
    expect(page.locator('[data-cs="upCol"]')).to_have_value(palette["up"])
    page.locator('[data-cs="wickUp"]').fill("#ffee11")
    palette.update(up="#29efbc", down="#fe4581")
    page.locator('[data-cs="upCol"]').fill(palette["up"])
    page.locator('[data-cs="dnCol"]').fill(palette["down"])
    expect(page.locator('[data-cs="bodyUp"]')).to_have_value(palette["up"])
    expect(page.locator('[data-cs="wickUp"]')).to_have_value("#ffee11")
    page.click('[data-cstab="themes"]')
    for key in ("up", "down"):
        expect(page.locator(f'[data-studio-color="{key}"]')).to_have_value(palette[key])
    page.click("#chartSetDone")
    page.reload()
    verify()
    page.evaluate("openChartSetModal('symbol')")
    expect(page.locator('[data-cs="wickUp"]')).to_have_value("#ffee11")
    page.click('[data-cstab="themes"]')
    page.click("[data-studio-reset]")
    page.click("#chartSetCancel")
    verify()
    page.evaluate("openChartSetModal('themes')")
    page.click('[data-theme-pick="glass-clear-blue"]')
    expect(page.locator('[data-studio-color="highlight"]')).not_to_have_value(palette["highlight"])
    page.click('[data-theme-pick="glass-smoke-lime"]')
    page.click("[data-studio-create-theme]")
    verify()
    page.click("[data-ct-edit]")
    expect(page.locator("#tdBody .td-cmeta code")).to_have_count(8)
    page.click("#tdSaveBtn")
    verify()
    page.click("#chartSetDone")
    page.reload()
    verify()
    page.evaluate("openChartSetModal('symbol')")
    expect(page.locator('[data-cs="wickUp"]')).to_have_value("#ffee11")
    page.click("#chartSetCancel")
    page.set_viewport_size({"width": 390, "height": 844})
    page.evaluate("openChartSetModal('themes')")
    expect(page.locator("[data-studio-color]")).to_have_count(5)
    print("PASS independent desktop palette, icon strokes, candle sync, save, copy, edit, cancel and mobile settings")


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
        page = browser.new_page(viewport={"width": 1366, "height": 768}, reduced_motion="reduce")
        check_glass(page)
        check_palette(page)
        browser.close()
