"""Check the shared desktop and mobile glass presets on a local HTTP server with Playwright."""
import os
import shutil

from playwright.sync_api import expect, sync_playwright

URL = "http://127.0.0.1:" + os.getenv("PORT", "8000") + "/"
GLASS_COLORS = dict(blue="#66B5FF", lime="#C0E600", mint="#44EDB5",
                    violet="#BE9BFF", amber="#FFBB48", rose="#FF86B1")


def contrast(a, b):
    def luminance(rgb):
        channels = (v / 255 for v in bytes.fromhex(rgb.lstrip("#")))
        linear = (v / 12.92 if v <= 0.04045 else ((v + .055) / 1.055) ** 2.4 for v in channels)
        return sum(k * v for k, v in zip((.2126, .7152, .0722), linear))
    low, high = sorted((luminance(a), luminance(b)))
    return (high + .05) / (low + .05)


def load_local(page):
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(URL) else r.abort())
    page.route_web_socket("**/*", lambda ws: None)
    page.goto(URL)
    return errors


def check_glass(page):
    errors = load_local(page)
    page.click("#btnWatch")
    root = page.locator("html")
    page.evaluate("openChartSetModal('themes')")
    accents = set()
    ratios = []
    for kind in ("smoke", "clear"):
        for key in GLASS_COLORS:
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
            assert accent == GLASS_COLORS[key]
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
    expect(root).to_have_attribute("data-pc-liquid", "")
    expect(page.locator("#pcMobTfBtn")).to_be_visible()
    for kind in ("smoke", "clear"):
        for key, original in GLASS_COLORS.items():
            page.evaluate("name=>applyTheme(name,false)", f"glass-{kind}-{key}")
            assert root.evaluate("e=>getComputedStyle(e).getPropertyValue('--accent').trim()") == original
            rgb = ", ".join(str(v) for v in bytes.fromhex(original[1:]))
            expect(page.locator("#pcMobRadarBtn [data-icon-accent]").first).to_have_css("stroke", f"rgb({rgb})")
            expect(page.locator("#pcMobTfBtn")).to_have_css("background-color", f"rgb({rgb})")
            assert root.evaluate("e=>getComputedStyle(e).getPropertyValue('--chart').trim()") == (
                "#000000" if kind == "smoke" else "#101114")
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
    expect(page.locator("[data-studio-color]")).to_have_count(8)
    for key, color in palette.items():
        expect(page.locator(f'[data-studio-color="{key}"]')).to_have_value(color)
    expect(page.locator("#pcMobTfBtn")).to_have_css("background-color", "rgb(146, 136, 251)")
    expect(page.locator("#pcMobSettingsBtn [data-icon-accent]")).to_have_css("stroke", "rgb(255, 204, 52)")
    print("PASS independent desktop palette, icon strokes, candle sync, save, copy, edit, cancel and mobile settings")


def check_mobile(browser, desktop):
    desktop.click("#chartSetCancel")
    desktop.set_viewport_size({"width": 1366, "height": 768})
    desktop.evaluate("openChartSetModal('social')")
    with desktop.expect_download() as backup:
        desktop.click("#csSyncExportBtn")
    theme = desktop.locator("html").get_attribute("data-theme")
    phone = browser.new_page(viewport={"width": 390, "height": 844}, reduced_motion="reduce",
                             is_mobile=True, has_touch=True, locale="tr-TR")
    phone.set_default_timeout(7500)
    errors = load_local(phone)
    phone.tap("#pcMobSettingsBtn")
    phone.tap("[data-mobile-themes]")
    phone.tap('[data-cstab="social"]')
    phone.locator("#csSyncFileIn").set_input_files(backup.value.path())
    expect(phone.locator("html")).to_have_attribute("data-theme", theme)
    phone.tap("#chartSetDone")
    phone.reload()
    expect(phone.locator("html")).to_have_attribute("data-theme", theme)
    expect(phone.locator("#pcMobTfBtn")).to_have_css("background-color", "rgb(146, 136, 251)")
    phone.tap("#pcMobSettingsBtn")
    phone.tap("[data-mobile-themes]")
    phone.tap('[data-theme-pick="glass-smoke-lime"]')
    expect(phone.locator('[data-studio-color="highlight"]')).to_have_value("#ffcc34")
    expect(phone.locator('[data-studio-color="up"]')).to_have_value("#29efbc")
    print("PASS desktop backup restores custom themes and preset overrides on a separate phone")
    phone.tap('[data-studio-select="highlight"]')
    phone.locator("#settingsColorPalette .color-hex").fill("#42eac7")
    phone.tap("#settingsColorPalette .color-add")
    for width in (320, 360, 390, 430, 844, 390):
        phone.set_viewport_size({"width": width, "height": 390 if width == 844 else 844})
        expect(phone.locator('[data-studio-color="highlight"]')).to_have_value("#42eac7")
        assert phone.locator("#csScroller").evaluate("e=>e.scrollWidth<=e.clientWidth+1"), width
        assert phone.locator(".chip-name").evaluate_all("""labels=>labels.length===8 &&
            labels.every(e=>e.scrollWidth<=e.clientWidth+1)"""), width
    phone.tap("#chartSetDone")
    phone.reload()
    phone.tap("#pcMobSettingsBtn")
    mark = "rgb(66, 234, 199)"
    replay = phone.locator('[data-mact="replay"]')
    expect(replay.locator(".icon-trace")).to_have_attribute("d", "M11 19 2 12 11 5")
    expect(replay.locator(".icon-trace")).to_have_css("stroke", mark)
    expect(replay.locator("polygon").last).not_to_have_css("stroke", mark)
    expect(phone.locator("#pcMobRadarBtn [data-icon-accent]").first).to_have_css("stroke", mark)
    phone.tap("[data-mobile-themes]")
    phone.tap('[data-cstab="symbol"]')
    phone.locator('[data-cs="upCol"]').fill("#2699bc")
    phone.tap('[data-cstab="themes"]')
    expect(phone.locator('[data-studio-color="up"]')).to_have_value("#2699bc")
    phone.tap("#chartSetCancel")
    phone.tap("#pcMobSettingsBtn")
    phone.tap("[data-mobile-themes]")
    expect(phone.locator('[data-studio-color="up"]')).to_have_value("#29efbc")
    phone.tap('[data-cstab="social"]')
    phone.tap("#csSyncCopyBtn")
    code = phone.locator("#csSyncCodeIn")
    expect(code).not_to_have_value("")
    desktop.locator("#csSyncCodeIn").fill(code.input_value())
    desktop.click("#csSyncApplyBtn")
    desktop.click("#chartSetDone")
    desktop.reload()
    expect(desktop.locator("#replayBtn .icon-trace")).to_have_css("stroke", mark)
    expect(desktop.locator("#tfs .on").first).to_have_css("background-color", "rgb(146, 136, 251)")
    print("PASS phone sync code restores independent icon and active colors on desktop")
    phone.tap('[data-cstab="themes"]')
    phone.tap("#openThemeDesignerBtn")
    expect(phone.locator("#tdBody .td-cmeta code")).to_have_count(8)
    assert not errors, errors
    print("PASS mobile touch, draft across rotation, save, reload, replay accent, candle cancel and designer")


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
        page = browser.new_page(viewport={"width": 1366, "height": 768}, reduced_motion="reduce")
        check_glass(page)
        check_palette(page)
        check_mobile(browser, page)
        browser.close()
