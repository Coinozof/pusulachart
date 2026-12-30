"""Touch-navigation regressions, using a local checkout and synthetic candles only.
Serve the repository on loopback: python -m http.server 8714 --bind 127.0.0.1
Run: python tests/mobile-design/trade.py [320 390 430]
No real account, submitted order, notification, export or destructive action.
"""
import os
import sys
from math import sin
from pathlib import Path
from time import time
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

BASE = os.getenv("PUSULA_TEST_URL", "http://127.0.0.1:8714/").rstrip("/") + "/"
if urlsplit(BASE).scheme != "http" or urlsplit(BASE).hostname not in ("127.0.0.1", "localhost", "::1"):
    raise ValueError("Only a local static checkout is supported.")
SCREEN = os.getenv("PUSULA_TRADE_SCREENSHOTS")
THEMES = os.getenv("PUSULA_TRADE_THEMES", "dark-basalt neo-white").split()
WIDTHS = list(map(int, sys.argv[1:])) or [320, 390, 430]


def fixture(browser, device, width):
    height = {320: 640, 390: 844, 430: 932}.get(width, 844)
    page = browser.new_page(**{**device, "device_scale_factor": 1,
                               "viewport": {"width": width, "height": height}},
                            service_workers="block", locale="tr-TR", reduced_motion=os.getenv("PUSULA_MOTION", "reduce"))
    page.set_default_timeout(15000)
    page.route("**/*", lambda route: route.continue_() if route.request.url.startswith(BASE)
               and route.request.method == "GET" else route.abort())
    page.route_web_socket("**/*", lambda socket: None)
    interval = 4 * 3600000
    end = int(time() * 1000) // interval * interval
    candles = []
    for i in range(180):
        t = end - (180-i) * interval
        opening = 49200 + 240 * sin(i / 6) + 47 * sin(i)
        close = 49200 + 240 * sin((i+1) / 6) + 47 * sin(i+1)
        prices = [f"{p:.2f}" for p in (opening, max(opening, close)+32, min(opening, close)-32, close)]
        candles.append([t, *prices, "100", t+interval-1, "10000", 20, "40", "4000", "0"])
    page.route("**/fapi/v1/klines?**", lambda route: route.fulfill(
        json=candles, headers={"access-control-allow-origin": "*"}))
    page.add_init_script("""localStorage.setItem("pusula_terminal_v5",
        JSON.stringify({symKey:"BTCUSDT.P",tfKey:"4s"}))""")
    page.goto(BASE+"?mobile-ring=1&botCardV3=preview", wait_until="domcontentloaded", timeout=60000)
    page.wait_for_selector("#revBotCard", state="attached", timeout=30000)
    assert page.evaluate("""Array.from(document.styleSheets).some(s=>
        s.href?.includes('mobile-trade.css') && s.cssRules.length)""")
    return page


def check(page, width, theme):
    print(width, theme, flush=True)
    expect.set_options(timeout=12000)
    page.evaluate("theme => window.applyTheme(theme, false)", theme)
    loc = page.locator
    expect(loc("html")).to_have_attribute("data-theme", theme)

    def shot(name):
        if SCREEN and (width == 390 or name in ("ticket", "editor")):
            path = Path(SCREEN) / f"trade-{width}-{theme}-{name}.png"
            path.parent.mkdir(exist_ok=True, parents=True)
            page.screenshot(path=str(path), animations="disabled")

    def tap(selector):
        loc(selector).tap()

    def ring(group, action):
        tap("#pcMobRingLaunch")
        tap(f'#pcMobRingDialog [data-ring-group="{group}"]')
        tap(f'#pcMobRingDialog [data-ring-action="{action}"]')

    def hit(selector):
        # Verify the centre of *each* control is visible, unclipped and hittable
        # without relying on Playwright auto-scrolling it into the viewport.
        page.wait_for_function("""s => {
            const els = [...document.querySelectorAll(s)];
            return els.length && els.every(el => {
                const r = el.getBoundingClientRect();
                return r.width >= 22 && r.height >= 22 && r.x >= -0.5
                    && r.right <= innerWidth+0.5 && r.y >= -0.5 && r.bottom <= innerHeight+0.5
                    && el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
            })}""", arg=selector)

    ring("trade", "trade-open")
    expect(loc("#pcMobTradeDrawer.open")).to_be_visible()
    hit("#pcMobTradeDrawer button,#pcMobTradeDrawer input")
    entry = loc("#mtdEntry")
    entry.fill("27182.81")
    tap('[data-mtdmode="market"]')
    expect(entry).to_have_js_property("readOnly", True)
    expect(loc('[data-mtdmode="market"]')).to_have_attribute("aria-pressed", "true")
    assert abs(float(entry.input_value()) - page.evaluate("window.__pcMobBridge.getCurrent().rawPrice")) < 0.01
    tap('[data-mtdmode="limit"]')
    expect(entry).to_have_js_property("readOnly", False)
    expect(entry).to_have_value("27182.81")
    for side in ("sell", "buy"):
        selector = f'[data-mtdside="{side}"]'
        tap(selector)
        expect(loc(selector+".on")).to_be_visible()
    # These buttons only display guide lines. Never tap the chart or submit.
    for guide in ("Entry", "Tp", "Sl"):
        tap("#mtdBtn"+guide)
    loc("#mtdPlaceBtn").tap(trial=True)
    expect(loc("#mtdPlaceBtn")).to_contain_text("LONG")
    shot("ticket")
    tap("#mtdCloseBtn")
    expect(loc("#pcMobTradeDrawer.open")).to_have_count(0)
    ring("trade", "trade-open")
    tap("#mtdJournalBtn")
    expect(loc("#dock.journal-open")).to_be_visible()
    hit("#dockJournalTabs button,#dockToggle")
    for view, destination in [
        ("dashboard", "#j-period"), ("all", "#j-manual"), ("projection", "#j-status-bar"),
        ("indicator", "#j-indicator"), ("archive", "#j-bt-refresh"),
        ("risk", "#r-bal"), ("backtest", "#j-test-device")
    ]:
        tab = f'[data-j-view="{view}"]'
        print("  ", view, flush=True)
        tap(tab)
        expect(loc(tab)).to_have_attribute("aria-pressed", "true")
        expect(loc(destination)).to_be_visible()
        if view == "dashboard":
            for layout in ("periods", "calendar"):
                selector = f'[data-j-layout="{layout}"]'
                tap(selector)
                expect(loc(selector)).to_have_attribute("aria-pressed", "true")
            shot("calendar")
            loc("#j-list td[data-j-day]").first.tap()
            expect(loc("#jMobDayCard")).to_be_visible()
            tap("#jMobDayCard .j-day-pop-close")
            expect(loc("#jMobDayCard")).to_have_count(0)
            expect(loc("#dock.journal-open")).to_be_visible()
        if view == "all":
            tap("#j-manual summary")
            expect(loc("#j-side")).to_be_visible()
            tap("#j-manual summary")
        if view == "archive":
            tap("#j-bt-refresh")
        if view == "risk":
            loc("#r-bal").fill("1500")
            loc("#r-risk").fill("2")
            expect(loc("#rtiles")).to_contain_text("30")
        if view == "backtest":
            loc("#j-test-device").select_option("mobile")
            expect(loc("#j-test-device")).to_have_value("mobile")
            hit("#dockJournalTabs button,#jDockMinBtn,#dockToggle")
            shot("history")
    tap("#jDockMinBtn")
    expect(loc("#dock.collapsed")).to_be_attached()
    ring("trade", "trade-journal")
    expect(loc("#dock.journal-test-mode #j-test-device")).to_be_visible()
    tap("#dockToggle")
    expect(loc("#dock.collapsed")).to_be_attached()
    print("  ticket, journal and history passed", flush=True)

    ring("settings", "alerts")
    for tab, pane in (("history", "#alPaneLogs"), ("settings", "#alPaneSettings"), ("alarms", "#alPaneAlarms")):
        tap(f'[data-alarm-center-tab="{tab}"]')
        expect(loc(pane)).to_be_visible()
        if tab == "settings":
            for details in ("#pushConnection", "#pushChannels"):
                tap(details+" summary")
                expect(loc(details+"[open]")).to_be_visible()
                tap(details+" summary")
    hit("#alCreateTopBtn,#alarmCenterClose,#alSearchIn,#alGroupSel,#alStatusSel,#alSortSel")
    loc("#alGroupSel").select_option("bot")
    expect(loc("#alGroupSel")).to_have_value("bot")
    shot("alarms")
    tap("#alCreateTopBtn")
    expect(loc("#alarmCenter #tvAlarmModal")).to_be_visible()
    hit("#tvaTabs button,#tvaCloseBtn,#tvaCancelBtn,#tvaSaveBtn")
    shot("editor")
    for mode in ("custom", "builtin"):
        selector = f'[data-alarm-study-mode="{mode}"]'
        tap(selector)
        expect(loc(selector)).to_have_attribute("aria-pressed", "true")
    for tab in ("message", "notify", "settings"):
        tap(f'[data-tvatab="{tab}"]')
        expect(loc("#tvaPane-"+tab)).to_be_visible()
    tap("#tvaNotifyShortcut")
    expect(loc("#tvaPane-notify")).to_be_visible()
    shot("notifications")
    # Open connection settings without enabling a channel or sending data.
    tap('[data-channel-connect="discord"]')
    tap("#tvaOpenChannels")
    expect(loc("#alPaneSettings")).to_be_visible()
    tap("#tvaReturnFromConnections")
    expect(loc("#tvaPane-notify")).to_be_visible()
    hit("#tvaTabs button,#tvaCloseBtn,#tvaCancelBtn,#tvaSaveBtn")
    tap("#tvaCancelBtn")
    tap("#alTabAlarmsBtn")
    tap("#alCreateTopBtn")
    tap("#tvaCloseBtn")
    tap("#alarmCenterClose")
    expect(loc("#alarmCenter")).not_to_be_visible()
    print("  alarm center, editor, channels and return paths passed", flush=True)


if __name__ == "__main__":
    with sync_playwright() as engine:
        browser = engine.chromium.launch(executable_path=os.getenv("CHROMIUM") or None)
        for width in WIDTHS:
            page = fixture(browser, engine.devices["iPhone 13"], width)
            errors = []
            page.on("pageerror", lambda err: errors.append(str(err)))
            try:
                for theme in THEMES:
                    check(page, width, theme)
                assert not errors, errors[:3]
            except Exception:
                if SCREEN:
                    page.screenshot(path=str(Path(SCREEN) / f"failed-{width}.png"))
                raise
            finally:
                page.close()
        browser.close()
