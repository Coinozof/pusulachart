"""Black-box mobile navigation audit. Run against a local static checkout only.

python -m http.server 8717 --bind 127.0.0.1
python tests/mobile-design/menu-links.py [390 320 430]

Real touch events only. Never starts a bot, sends orders, signs in, or contacts a
remote service. The synthetic series lets Replay & drawing history work offline.
"""
import os
import sys
from time import time
from urllib.parse import urlsplit

from playwright.sync_api import TimeoutError as BrowserTimeout, sync_playwright

BASE = os.getenv("PUSULA_TEST_URL", "http://127.0.0.1:8717/").rstrip("/") + "/"
origin = urlsplit(BASE)
if origin.scheme != "http" or origin.hostname not in {"127.0.0.1", "localhost", "::1"}:
    raise ValueError("Supply a loopback HTTP URL")
LAUNCH = "#pcMobRingLaunch"
DIALOG = "#pcMobRingDialog"
ACTION = DIALOG + ' [data-ring-action="{}"]'
GROUP = DIALOG + ' [data-ring-group="{}"]'
CARD = "#scBotRows .radar-bot"
# Each value is a destination, not the button used to open it.
PANELS = {
    "tools": {
        "indicator": "#libModal #libQ",
        "metrics": "#referenceMetrics[open] #referenceMetricsRows",
        "data": "#chartSetModal[open] #csVenuePane",
        "library": "#libModal #libMain",
        "test": "#dock.backtest-open #backtest",
        "journal": "#dock.journal-test-mode #j-list",
    },
    "trade": {
        "trade-open": "#pcMobTradeDrawer.open #mtdEntry",
        "trade-journal": "#dock.journal-test-mode #j-list",
    },
    "flow": {
        "news": "#rightPanel #card-news",
        "calendar": "#rightPanel #card-cal",
        "social": "#rightPanel #card-social",
        "pulse": "#pcMarketAnalysisPanel #pcPulseGlobal",
        "agents": "#pcIntel-agents[open] .id-body",
        "world": "#pcIntel-world[open] .id-body",
        "watchlist": "#pcMobHome.open #pcMobHomeBody",
    },
    "settings": {
        "chart-settings": "#chartSetModal[open] #chartSetBody",
        "themes": "#chartSetModal[open] #chartSetBody",
        "save": "#chartPresetDialog[open] #chartPresetForm",
        "profile": "#chartSetModal[open] #profStudioRoot",
        "split": "#splitMenu .split-choices",
        "ctype": "#ctypePop",
        "alerts": "#alarmCenter[open] #alPaneAlarms",
        "replay": "#replayBar #rpDateBtn",
        "layers": "#rightPanel #card-obj",
        "pine": "#dock.pine-open #pineSourceArea",
    },
    "scale": {
        "log": None,
        "normal": None,
        "scale-settings": "#scaleMenu",
    },
}
TABS = {"chart-settings": "symbol", "themes": "themes", "data": "venues", "profile": "profile"}
CLOSE = {
    **dict.fromkeys(TABS, "#chartSetClose"),
    "metrics": "#referenceMetricsClose",
    "save": "#chartPresetClose",
    "alerts": "#alarmCenterClose",
    "replay": "#rpExitBtn",
    "watchlist": "#pcMobMiniBar",
    "agents": "#pcIntel-agents .id-return",
    "world": "#pcIntel-world .id-return",
    "pulse": "#pcMarketAnalysisClose",
}

# A node with a non-empty bounding box might be translated off-screen,
# clipped under its scroll parent or covered by another panel. Hit-test it.
HIT = """selector => [...document.querySelectorAll(selector)].some(el => {
    const r=el.getBoundingClientRect(), top=Math.max(0,r.top), left=Math.max(0,r.left);
    const h=Math.min(innerHeight,r.bottom)-top,w=Math.min(innerWidth,r.right)-left;
    if (h<5 || w<5 || el.closest('[inert]') || getComputedStyle(el).visibility!=='visible') return false;
    for(let e=el; e; e=e.parentElement) if (+getComputedStyle(e).opacity===0) return false;
    return [.5,.15,.85].some(y => [.5,.2,.8].some(x =>
        el.contains(document.elementFromPoint(left+x*w,top+y*h))));
})"""


def reachable(page, selector):
    try:
        page.wait_for_function(HIT, arg=selector, timeout=7000)
    except BrowserTimeout as exc:
        bounds = page.locator(selector).evaluate_all(
            "els=>els.map(el=>el.getBoundingClientRect().toJSON())")
        raise AssertionError(f"Obscured or absent: {selector} {bounds}") from exc


def tap(page, selector):
    # Touch the visible key, not a bridge or an element.click() handler.
    # A rotated label may have a larger axis-aligned box than the key itself.
    if selector.startswith("#pcMobRing"):
        point = page.evaluate("""s => {
            const el=document.querySelector(s);
            if(!el || el.disabled)return null;
            const r=el.getBoundingClientRect(), x=r.left+r.width/2, y=r.top+r.height/2;
            if(el.contains(document.elementFromPoint(x,y)))return [x,y];
        }""", selector)
        if point:
            page.touchscreen.tap(*point)
            return
    page.locator(selector).tap()


def enter(page, group):
    tap(page, LAUNCH)
    assert not page.is_visible("#libModal"), "Indicator library overlays the next route"
    tap(page, GROUP.format(group))


def fixture(browser, device, width, errors, candles=True):
    page = browser.new_page(**{**device, "device_scale_factor": 1, "viewport": {"width": width, "height": 844}},
                            locale="tr-TR", reduced_motion="reduce", service_workers="block")
    page.set_default_timeout(12000)
    page.on("pageerror", lambda error: errors.append((width, "pageerror", str(error))))
    page.route("**/*", lambda route: route.continue_()
               if route.request.url.startswith(BASE) and route.request.method == "GET"
               else route.abort())
    page.route_web_socket("**/*", lambda socket: None)
    if candles:
        step = 4 * 3600000
        end = int(time() * 1000) // step * step
        bars = [[t, "101", "103", "99", "100", "100", t + step - 1,
                 "10000", 20, "40", "4000", "0"] for t in range(end - 180 * step, end, step)]
        page.route("**/fapi/v1/klines?**", lambda route: route.fulfill(
            json=bars, headers={"access-control-allow-origin": "*"}))
    page.add_init_script("""localStorage.setItem('pusula_terminal_v5',
        JSON.stringify({symKey:'BTCUSDT.P',tfKey:'4s'}))""")
    page.goto(BASE + "?mobile-ring=1&botCardV3=preview", wait_until="domcontentloaded", timeout=60000)
    page.wait_for_selector("#revBotCard", state="attached", timeout=30000)
    reachable(page, LAUNCH)
    return page


def check_panels(page, width, group):
    for index, (key, target) in enumerate(PANELS[group].items()):
        print(width, group, key, target, flush=True)
        enter(page, group)
        if index == 0:
            actual = page.locator(DIALOG + " [data-ring-action]").evaluate_all(
                "els=>els.map(e=>e.dataset.ringAction)")
            assert sorted(actual) == sorted(PANELS[group]), actual
        tap(page, ACTION.format(key))
        page.wait_for_selector(DIALOG, state="hidden")
        if target:
            reachable(page, target)
        else:
            assert page.locator(f"#pcScaleModeBtns [data-smode={key}].on").count() == 1, key
        if key in TABS:
            assert page.locator(f"#chartSetTabs [data-cstab={TABS[key]}].on").count() == 1, key
        if key in CLOSE:
            tap(page, CLOSE[key])
            page.wait_for_selector(target, state="hidden")


def check_radar(page, width):
    tap(page, LAUNCH)
    top = page.locator(DIALOG + " [data-ring-group]").evaluate_all(
        "els=>els.map(e=>e.dataset.ringGroup)")
    assert sorted(top) == sorted(["draw", "radar", *PANELS]), top
    tap(page, GROUP.format("radar"))
    sectors = page.locator(DIALOG + " [data-ring-action^=radar-bot-]")
    items = sectors.evaluate_all("els=>els.map(e=>[e.dataset.ringAction,e.getAttribute('aria-label')])")
    assert len(items) == len(set(name for _, name in items)) == 15, items
    assert any(name == "OBV-X Bot" for _, name in items), items
    assert any(name == "GERAR-CZF Bot" for _, name in items), items
    tap(page, DIALOG + " .ring-center")
    reachable(page, "#dock.scan-open #scanProWrap")
    for key, name in items:
        print(width, "radar", key, name, flush=True)
        enter(page, "radar")
        tap(page, ACTION.format(key))
        page.wait_for_selector(DIALOG, state="hidden")
        reachable(page, "#dock.scan-open #scanProWrap")
        card = page.locator(CARD).filter(has=page.get_by_text(name, exact=True))
        assert card.count() == 1, name
        gear = card.locator(".research-bot-settings").first
        page.wait_for_function("e=>e.getAttribute('aria-expanded')==='true'", arg=gear.element_handle())
        panel = card.locator("[data-unified-bot]")
        assert panel.count() == 1, name
        selector = f'[data-unified-bot="{panel.get_attribute("data-unified-bot")}"]'
        reachable(page, selector)
        # A visible settings panel and a working, independent native gear.
        tap(page, CARD + ":has(" + selector + ") .research-bot-settings")
        panel.wait_for(state="hidden")


def check_draw(page, width):
    def pick(*keys):
        print(width, "draw", *keys, flush=True)
        enter(page, "draw")
        outer = page.locator(DIALOG + " .ring-satellite").evaluate_all(
            "els=>els.map(e=>e.dataset.ringAction)")
        assert sorted(outer) == sorted([
            "drawing", "drawing-favorites", "undo", "redo", "magnet", "visibility", "measure"
        ]), outer
        for index, key in enumerate(keys):
            if index:
                assert page.locator(DIALOG + " .ring-satellite").count() == 0, key
            tap(page, ACTION.format(key))
        page.wait_for_selector(DIALOG, state="hidden")
    pick("drawing", "draw-group-lines", "draw-tool-hline")
    assert page.evaluate("window.__pcMobBridge.getDrawState().tool") == "hline"
    assert page.evaluate("x=>document.elementFromPoint(x,305)?.id", width // 2) == "cv"
    page.touchscreen.tap(width // 2, 305)
    page.wait_for_function("()=>window.__pcMobBridge.getCurrent().canUndo && !document.getElementById('pcMobUndoBtn').disabled")
    pick("undo")
    page.wait_for_function("()=>window.__pcMobBridge.getCurrent().canRedo && !document.getElementById('pcMobRedoBtn').disabled")
    pick("redo")
    page.wait_for_function("()=>!window.__pcMobBridge.getCurrent().canRedo && window.__pcMobBridge.getCurrent().canUndo")
    for strength in ("strong", "weak"):
        pick("magnet", "magnet-" + strength)
        assert page.evaluate("window.__pcMobBridge.getDrawState().magnetMode") == strength
    for option in ("draw", "ind", "all"):
        state = "window.__pcMobBridge.getDrawState()"
        old = page.evaluate(state)
        pick("visibility", "visibility-" + option)
        new = page.evaluate(state)
        for field in ({"draw": ["showDraw"], "ind": ["hideInd"], "all": ["showDraw", "hideInd"]}[option]):
            assert old[field] != new[field], (field, option)
    for keys, tool in [(("drawing-favorites", "draw-tool-trendline"), "trendline"), (("measure",), "measure")]:
        pick(*keys)
        assert page.evaluate("window.__pcMobBridge.getDrawState().tool") == tool
        tap(page, "#pcMobActiveToolExit")


def run(browser, device, width):
    errors = []
    page = fixture(browser, device, width, errors)
    for group in ["radar", "draw", *PANELS]:
        try:
            if group == "radar":
                check_radar(page, width)
            elif group == "draw":
                check_draw(page, width)
            else:
                check_panels(page, width, group)
        except Exception as error:
            print("FAIL", width, group, str(error)[:1300], flush=True)
            errors.append((width, group, str(error)[:1300]))
            page.close()
            page = fixture(browser, device, width, errors)
    page.close()
    page = fixture(browser, device, width, errors, candles=False)
    enter(page, "settings")
    tap(page, ACTION.format("replay"))
    page.wait_for_selector("#pcMobReplayStatus:not([hidden])")
    assert "mum" in page.inner_text("#pcMobReplayStatus").lower()
    page.close()
    return errors


if __name__ == "__main__":
    with sync_playwright() as pw:
        engine = os.getenv("PUSULA_BROWSER_ENGINE", "chromium")
        browser = getattr(pw, engine).launch(executable_path=os.getenv("CHROMIUM") or None)
        failures = []
        for width in map(int, sys.argv[1:] or [390, 320, 430]):
            failures.extend(run(browser, pw.devices["iPhone 13"], width))
        browser.close()
        assert not failures, failures
        print("Mobile ring, card settings and destinations verified")
