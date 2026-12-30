"""Mobile account, search and home routes. Local server only; never uses real accounts.

python -m http.server 8715 --bind 127.0.0.1
python tests/mobile-design/account.py [390 320 430]
"""
import json
import os
import sys
from pathlib import Path
import time
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

BASE = os.getenv("PUSULA_TEST_URL", "http://127.0.0.1:8715/").rstrip("/") + "/"
origin = urlsplit(BASE)
if origin.scheme != "http" or origin.hostname not in {"127.0.0.1", "localhost", "::1"}:
    raise ValueError("Supply a loopback HTTP URL")
SHOTS = os.getenv("PUSULA_CAPTURE_DIR") or os.getenv("PUSULA_SCREENSHOTS")
if SHOTS:
    Path(SHOTS).mkdir(parents=True, exist_ok=True)


def shot(page, name):
    if SHOTS:
        page.screenshot(path=Path(SHOTS) / f"pc-{page.viewport_size['width']}-{name}.png",
                        animations="disabled")


def offline(route):
    req = route.request
    # No requests outside this disposable fixture. Check the credential-error
    # route, then let a local stub unlock the signed-in panel, not the server.
    if req.url == BASE + "v1/account" and req.method == "POST":
        entry = req.post_data_json
        if entry["action"] == "login" and entry["handle"] == "test_profile":
            now = int(time.time() * 1000)
            route.fulfill(json={
                "account": {"name": "Demo Profil", "handle": "test_profile",
                            "id": "local-example", "color": "#146e72"},
                "devices": [{"device": "Mobil tarayıcı", "current": True,
                             "created": now, "expires": now + 3600000}],
                "token": "a" * 64,
            })
        else:
            route.fulfill(status=401, json={"error": "credentials"})
    elif req.url.startswith(BASE) and req.method == "GET":
        route.continue_()
    else:
        route.abort()


def open_page(browser, pw, width, height, theme, errors):
    page = browser.new_page(
        viewport={"width": width, "height": height}, locale="tr-TR", is_mobile=True,
        has_touch=True, user_agent=pw.devices["iPhone 13"]["user_agent"],
        service_workers="block", reduced_motion="reduce",
    )
    page.set_default_timeout(30000)
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.route("**/*", offline)
    page.route_web_socket("**/*", lambda ws: None)
    page.add_init_script("localStorage.setItem('pusula_terminal_v5',JSON.stringify({theme:"
                         + json.dumps(theme) + "}))")
    return page


def fit(page, *selectors):
    for selector in selectors:
        err = page.locator(selector).evaluate("""el => {
          let {left,right}=el.getBoundingClientRect();
          if (left < -1 || right > innerWidth+1 || el.scrollWidth > el.clientWidth+1)
            return {left,right, w:innerWidth, content:el.scrollWidth, box:el.clientWidth};
        }""")
        assert not err, (selector, err)


def check_account(page):
    page.goto(BASE + "?hesap=giris&mobile-ring=1&botCardV3=preview", wait_until="domcontentloaded")
    page.wait_for_selector(".pc-liquid-auth")
    assert page.locator("html[data-mobile-ring]").count()
    form = page.locator("[data-account-form=login]")
    expect(form).to_be_visible()
    fit(page, "#csScroller", ".pc-liquid-auth", ".pc-liquid-form")
    shot(page, "login")
    password = form.locator("[name=password]")
    form.locator("[name=handle]").fill("invalid_fixture")
    password.fill("dummy-not-a-password")
    for kind in ("text", "password"):
        form.locator("[data-password-toggle]").tap()
        expect(password).to_have_attribute("type", kind)
    form.locator("[type=submit]").tap()
    expect(page.locator("#accountStatus")).to_contain_text("doğrulanamadı")
    fit(page, "#csScroller", "#accountStatus")
    page.tap("[data-account-tab=register]")
    reg = page.locator("[data-account-form=register]")
    expect(reg.locator("[name=confirm]")).to_be_visible()
    fit(page, "#csScroller", ".pc-liquid-form")
    shot(page, "register")
    reg.locator("[type=submit]").tap()
    assert reg.evaluate("f=>!f.checkValidity()")
    page.tap("[data-account-tab=legacy]")
    expect(page.locator("#profLoginForm")).to_be_visible()
    fit(page, "#csScroller", "#profStudioRoot", "#profLoginForm")
    shot(page, "legacy")
    page.tap("#profLoginApply")
    expect(page.locator("#profLoginApply")).not_to_be_checked()
    page.tap("[data-account-tab=login]")
    expect(password).to_have_value("")
    form.locator("[name=handle]").fill("test_profile")
    password.fill("local-fixture-only")
    form.locator("[type=submit]").tap()
    expect(page.locator("#accountDevices")).to_contain_text("Mobil tarayıcı")
    fit(page, "#csScroller", "#profStudioRoot", "#accountWorkspaceCard")
    shot(page, "profile")
    for panel in ("password", "delete"):
        detail = page.locator(f"details:has([data-account-form={panel}])")
        detail.locator("summary").tap()
        expect(detail.locator("form")).to_be_visible()
        fit(page, "#csScroller", f"[data-account-form={panel}]")
        detail.locator("summary").tap()
    page.tap("#chartSetClose")
    expect(page.locator("#chartSetModal")).to_be_hidden()


def home(page):
    page.tap("#pcMobSymBtn")
    expect(page.locator("#pcMobHome")).to_be_visible()
    expect(page.locator("#pcMobChartBar")).to_be_hidden()


def check_watch(page):
    page.goto(BASE + "?mobile-ring=1&botCardV3=preview", wait_until="domcontentloaded")
    home(page)
    rows = page.locator("#pcMobHomeBody [data-mhsym]")
    expect(rows.first).to_be_visible()
    fit(page, "#pcMobHome", "#pcMobHomeNav", "#pcMobHomeBody", "#pcMobMiniBar")
    shot(page, "watch")
    page.tap("#wlBtnLists")
    page.wait_for_selector("#wlDD #wlMobileTrendToggle")
    fit(page, "#wlDD")
    # On clear glass the app overrides button faces, so labels may not
    # inherit the opaque dark button's white ink.
    if page.locator('html[data-pc-neutral="clear"]').count():
        ink = page.locator("#pcMobHome").evaluate("el=>getComputedStyle(el).color")
        for button in ("#wlBtnLists", "#pcMobHomeNav .on"):
            expect(page.locator(button)).to_have_css("color", ink)
    shot(page, "lists")
    trend = page.locator("#wlMobileTrendToggle")
    trend.tap()
    expect(rows.first.locator(".mh-daytrend")).to_be_hidden()
    trend.tap()
    expect(rows.first.locator(".mh-daytrend")).to_be_visible()
    page.tap("#wlDD [data-watch-action=create]")
    page.fill("#wlRefName", "Deneme")
    page.tap("#wlRefEdit [type=submit]")
    expect(page.locator("#sideTitle-watch")).to_have_text("Deneme")
    page.tap("#wlAddBtn")
    expect(page.locator("#wlRefSearch")).to_be_visible()
    fit(page, "#wlDD")
    shot(page, "add")
    page.tap("#wlDD [data-watch-action=close]")
    page.tap("#pcMobAllRailBtn")
    fit(page, "#pcMobMktFilterPop")
    shot(page, "markets")
    page.tap("[data-mmkt=bist]")
    expect(page.locator("#pcMobAllRailBtn")).to_have_attribute("title", "BIST")
    page.tap("#pcMobAllRailBtn")
    page.tap("[data-mmkt=kripto]")
    page.tap("#pcMobSearchLeadBtn")
    expect(page.locator("#pcMobHomeSearch")).to_be_focused()
    page.fill("#pcMobHomeSearch", "BTC")
    btc = page.locator(".mh-search-result").filter(has=page.get_by_text("BTCUSDT", exact=True))
    expect(btc).to_be_visible()
    fit(page, "#pcMobSymbolSearchResults")
    shot(page, "search")
    add = btc.locator(".mh-search-add")
    add.tap()
    expect(add).to_be_disabled()
    btc.locator("[data-symbol-option]").tap()
    expect(page.locator("#pcMobHome")).to_be_hidden()
    expect(page.locator("#pcMobSymBtn")).to_contain_text("BTCUSDT")
    home(page)
    expect(rows.first).to_have_attribute("data-mhsym", "BTCUSDT")
    page.tap("[data-mhtab=menu]")
    shot(page, "menu")
    page.tap("[data-mhtab=watch]")
    expect(rows.first).to_be_visible()
    page.tap("#pcMobMiniBar")
    expect(page.locator("#pcMobHome")).to_be_hidden()


def check_shortcuts(page):
    for tab, action, target in [
        ("explore", "news", "#card-news"),
        ("explore", "cal", "#card-cal"),
        ("explore", "radar", "#dock.scan-open"),
        ("alerts", "alarm", "#alarmCenter"),
        ("menu", "settings", "#chartSetModal"),
        ("menu", "strat", "#dock.backtest-open"),
        ("menu", "journal", "#dock.journal-open"),
    ]:
        home(page)
        page.tap("[data-mhtab=" + tab + "]")
        page.tap("[data-mhact=" + action + "]")
        expect(page.locator("#pcMobHome")).to_be_hidden()
        expect(page.locator(target)).to_be_visible()
        if action == "settings":
            page.tap("[data-cstab=profile]")
            expect(page.locator(".pc-liquid-auth")).to_be_visible()
        if action in ("settings", "alarm"):
            page.tap("#chartSetClose" if action == "settings" else "#alarmCenterClose")
        else:
            # News and calendar share a combined mobile drawer. The symbol
            # button dismisses it and returns the user to their original list.
            home(page)
            page.tap("#pcMobMiniBar")
        expect(page.locator(target)).to_be_hidden()


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM") or None,
                                     args=["--no-sandbox"])
        profiles = {390: (844, "neo-white"), 320: (650, "dark-basalt"),
                    430: (932, "glass-neutral-clear")}
        widths = list(map(int, sys.argv[1:])) or list(profiles)
        for w in widths:
            h, theme = profiles[w]
            errors = []
            pg = open_page(browser, pw, w, h, theme, errors)
            check_account(pg)
            print(w, theme, "login / error / registration / local / profile PASS", flush=True)
            pg.context.close()
            pg = open_page(browser, pw, w, h, theme, errors)
            check_watch(pg)
            print(w, theme, "watch / favorites / markets / search / chart PASS", flush=True)
            check_shortcuts(pg)
            print(w, theme, "all seven home actions PASS", flush=True)
            assert not errors, errors
            pg.context.close()
        browser.close()
