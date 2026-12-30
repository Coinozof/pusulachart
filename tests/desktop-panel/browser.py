"""Serve the repo with python -m http.server 8000, then run this script with Playwright."""
import os
import shutil
from playwright.sync_api import sync_playwright, expect

URL = "http://127.0.0.1:" + os.getenv("PORT", "8000") + "/"


def check_layout(page, opened):
    toggle = page.locator("#sideToggle")
    expect(toggle).to_have_attribute("aria-expanded", str(opened).lower())
    edge = page.locator("#rightPanel" if opened else "#workspaceRail").bounding_box()
    assert edge["y"] == 0
    for selector in ("header.top", ".center"):
        rect = page.locator(selector).bounding_box()
        assert abs(rect["x"] + rect["width"] - edge["x"]) < 1
    rect = toggle.bounding_box()
    assert abs(rect["x"] + rect["width"] - edge["x"]) < 1
    actions = page.locator(".corner-actions").bounding_box()
    assert actions["y"] + actions["height"] == page.viewport_size["height"]
    assert actions["x"] + actions["width"] == page.viewport_size["width"]


def check_watch_header(page):
    toolbar = page.locator("header.top").bounding_box()
    style = "e => {const s=getComputedStyle(e);return [s.backgroundColor,s.border,s.borderRadius,s.height]}"
    assert page.locator("#symq").evaluate(style) == page.locator("#ctypeBtn").evaluate(style)
    for trigger, header in [("#btnNews", "#card-news .side-card-head"),
                            ("#btnCal", "#card-cal .side-card-head"),
                            ("#referenceShare", "#card-social .side-card-head"),
                            ("#btnObj", "#sideObjectHeader"),
                            ("#btnOrder", "#card-order .side-card-head"),
                            ("#btnWatch", "#card-watch .side-card-head")]:
        page.locator(trigger).evaluate("e => e.click()")
        rect = page.locator(header).bounding_box()
        assert rect["y"] == toolbar["y"] and rect["height"] == toolbar["height"], header

    panel = page.locator("#rightPanel")
    tabs = page.locator("#wlMarkets [data-watch-market]")
    settings = page.locator("#wlColsBtn")
    labels = ["KRİPTO", "EMTİA", "ABD", "ASYA", "AVRUPA", "FOREX", "ENDEKS", "MAKRO", "ETF"]
    def order():
        return tabs.evaluate_all("items=>items.map(b=>b.getAttribute('aria-label'))")
    assert order() == labels
    icons = page.locator("#wlMarkets button svg")
    expect(icons).to_have_count(10)
    assert icons.evaluate_all("""icons => icons.every(icon =>
        icon.getAttribute('stroke') === 'currentColor' && icon.getAttribute('fill') === 'none' &&
        getComputedStyle(icon).backgroundImage === 'none')""")
    for width in (240, 265, 266, 340, 280):
        panel.evaluate("e => e.style.width = '%dpx'" % width)
        assert page.locator("#wlMarkets").evaluate("e => e.scrollWidth <= e.clientWidth"), width
        assert page.locator("#wlMarkets button").evaluate_all("""items=>items.every(b=>
            Math.abs(b.offsetWidth-items[0].offsetWidth)<=1 && Math.abs(b.offsetWidth-b.offsetHeight)<=1)""")
        heading = page.locator("#wlBody .wl-symbol-header").first
        expect(heading.locator("#wlColsBtn")).to_have_count(1)
        label = heading.locator(".wl-symbol-title")
        rect, name = settings.bounding_box(), label.bounding_box()
        assert 4 <= name["x"] - rect["x"] - rect["width"] <= 6
        expect(label).to_have_css("font-size", "11px")
        plus = heading.locator(".wl-header-add")
        if plus.count():
            assert 7 <= plus.bounding_box()["x"] - name["x"] - name["width"] <= 9
    columns = page.locator("#wlBody tr:first-child th")
    column_labels = ["PARİTE", "Son", "Değişim%"]
    expect(columns).to_have_text(column_labels, use_inner_text=True)
    def header_bounds():
        return page.evaluate("() => document.querySelector('#wlBody th').getBoundingClientRect().toJSON()")
    initial = header_bounds()
    assert initial["height"] <= 19
    expect(columns.first).to_have_css("border-top-width", "0px")

    favorite = page.locator("#wlFavorites")
    expect(favorite).to_have_accessible_name("Favoriler")
    hint = page.locator("#watchMarketHint")
    for icon, text in [(favorite, "Favoriler"), (tabs.first, "Kripto"), (settings, "Liste ve Sütun Ayarları")]:
        icon.hover()
        expect(hint).to_be_visible()
        expect(hint).to_contain_text(text)
        bounds = hint.bounding_box()
        assert 0 <= bounds["x"] <= page.viewport_size["width"] - bounds["width"]
        page.keyboard.press("Escape")
        expect(hint).to_be_hidden()
    page.mouse.move(50, 50)
    favorite.focus()
    page.keyboard.press("Tab")
    expect(tabs.first).to_be_focused()
    expect(hint).to_have_text("Kripto")
    expect(hint).to_be_visible()

    def check_market_columns():
        expect(columns).to_have_text(column_labels, use_inner_text=True)
        categories, heading, row = page.evaluate("""() =>
            ['#wlCategories', '#wlBody th', '#wlBody tr:nth-child(2)'].map(selector =>
                document.querySelector(selector).getBoundingClientRect().toJSON())""")
        assert heading["height"] > 0 and categories["height"] > 0
        assert heading["top"] >= categories["bottom"] - 0.5
        assert row["top"] >= heading["bottom"] - 0.5

    for name in labels[1:] + ["ABD", "MAKRO"]:
        page.locator(f'#wlMarkets [aria-label="{name}"]').click()
        labels.remove(name)
        labels.insert(0, name)
        assert order() == labels
        expect(tabs.first).to_have_attribute("aria-pressed", "true")
        expect(page.locator("#wlCategories [data-group]").first).to_have_text("Tümü")
        check_market_columns()
        page.locator("#wlCategories [data-group]").nth(1).click()
        expect(page.locator("#wlBody .pair-row").first).to_be_visible()
        check_market_columns()

    def serve_market(route):
        rows = [dict(symbol=base+"USDT", baseAsset=base, quoteAsset="USDT", status="TRADING",
                     underlyingSubType=["Crypto", "Test"], contractType="PERPETUAL")
                for base in ("SOL", "LINK")]
        if "get-products" in route.request.url:
            data = {"data": [dict(s=row["symbol"], st="TRADING", b=row["baseAsset"], q="USDT", tags=[tag])
                             for row, tag in zip(rows, ("Solana", "RWA"))]}
        else:
            data = {"symbols": rows}
        route.fulfill(json=data, headers={"Access-Control-Allow-Origin": "*"})

    page.route("**/exchangeInfo*", serve_market)
    page.route("**/get-products*", serve_market)
    page.locator('[data-watch-market="kripto"]').click()
    expect(page.locator("#wlDD button")).to_have_text(["Spot", "Vadeli"])
    page.click('[data-watch-action="spot"]')
    groups = page.locator("#wlCategories [data-group]")
    expect(groups).to_have_count(18)
    check_market_columns()
    symbols = page.locator("#wlBody .pair-row")
    expect(symbols).to_have_attribute("data-wsym", "SOLUSDT")
    groups.filter(has_text="RWA").click()
    expect(symbols).to_have_attribute("data-wsym", "LINKUSDT")
    sequence = order()
    expect(favorite.locator("svg")).to_have_css("fill", "none")
    favorite.click()
    assert order() == sequence
    assert favorite.locator("svg").evaluate("""svg=>{
      const test=document.createElement('span');
      test.style.color='var(--active-button)';
      document.body.appendChild(test);
      const same=getComputedStyle(svg).fill===getComputedStyle(test).color;
      test.remove();return same;
    }""")
    page.click('[data-watch-action="save-group"]')
    expect(page.locator("#sideTitle-watch")).to_have_text("Spot · RWA")
    page.reload()
    assert order() == sequence
    expect(symbols).to_have_attribute("data-wsym", "LINKUSDT")
    page.locator('[data-watch-market="kripto"]').click()
    page.click('[data-watch-action="futures"]')
    groups.filter(has_text="Test").click()
    expect(symbols).to_have_count(2)
    expect(symbols.first).to_have_attribute("data-wsym", "LINKUSDT.P")
    settings.click()
    expect(page.locator("#wlDD [data-column-row]").first).to_be_visible()
    page.click('[data-watch-menu="lists"]')
    choices = page.locator('#wlDD [data-watch-action="pick"]')
    expect(choices.filter(has_text="ASYA")).to_have_count(0)
    choices.filter(has_text="BIST").click()
    expect(page.locator("#sideTitle-watch")).to_have_text("BIST")
    expect(page.locator("#wlCategories")).to_be_hidden()
    expect(columns.first).to_be_visible()
    assert abs(header_bounds()["y"] - initial["y"]) < 1



def test_side_workspaces(page):
    page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(URL) else r.abort())
    page.route_web_socket("**/*", lambda ws: None)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(URL)
    dock = page.locator("#dock")
    side = page.locator("#sideWorkspace")
    panel = page.locator("#rightPanel")
    chart_height = page.locator("#chartViewport").bounding_box()["height"]

    def check_widths():
        for width in (240, 280, 460, 650, 920, 280):
            panel.evaluate("(el,w) => el.style.width=w+'px'", width)
            assert dock.evaluate("e => e.scrollWidth <= e.clientWidth+1"), width
            assert dock.evaluate("""e => [...e.querySelectorAll('button,select')].every(b=>{
                const r=b.getBoundingClientRect(),d=e.getBoundingClientRect();
                return !r.width || (r.left>=d.left-1 && r.right<=d.right+1);
            })"""), width

    for tab in ("scan", "journal", "strat"):
        trigger = page.locator(f'#workspaceRail [data-dock="{tab}"]')
        trigger.click()
        expect(trigger).to_have_attribute("aria-expanded", "true")
        expect(side.locator(f'#dock [data-panel="{tab}"]')).to_be_visible()
        expect(page.locator(".center > #dock")).to_have_count(0)
        check_layout(page, True)
        assert page.locator("#chartViewport").bounding_box()["height"] == chart_height
        assert dock.bounding_box()["y"] == page.locator("header.top").bounding_box()["height"]
        assert dock.bounding_box()["height"] + dock.bounding_box()["y"] == page.viewport_size["height"]
        check_widths()
        if tab == "scan":
            buttons = page.locator(".side-bot-toggle")
            expect(buttons.first).to_be_visible()
            buttons.first.click()
            expect(buttons.first).to_have_attribute("aria-expanded", "true")
            expect(page.locator(".side-bot-open .radar-bot-config")).to_be_visible()
            page.click("#sideScanFilters")
            page.click("#scRadarAdvanced")
            expect(page.locator("#sc-btn-data")).to_be_visible()
            check_widths()
            page.click("#sideScanFilters")
            buttons.first.click()
            expect(buttons.first).to_have_attribute("aria-expanded", "false")
        elif tab == "journal":
            expect(side.locator(".journal-calendar")).to_be_visible()
            for view in ("all", "projection", "indicator", "backtest", "archive", "risk", "dashboard"):
                side.locator(f'[data-j-view="{view}"]').click()
                check_widths()
        else:
            expect(side.locator("#bt-strategy")).to_be_visible()
            expect(side.locator("[data-bt-tab]")).to_have_count(3)
        trigger.click()
        check_layout(page, False)
        page.click("#sideToggle")
        expect(trigger).to_have_attribute("aria-expanded", "true")

    page.reload()
    expect(side.locator("#bt-strategy")).to_be_visible()
    page.click("#btnWatch")
    expect(side).to_be_hidden()
    expect(page.locator("#card-watch")).to_be_visible()
    page.click("#btnJournal")
    page.click("#sideWorkspaceClose")
    check_layout(page, False)
    page.click('[data-rtab="radar"]')
    page.set_viewport_size({"width": 390, "height": 844})
    expect(page.locator(".center > #dock.scan-open")).to_be_visible()
    expect(page.locator(".side-bot-toggle").first).to_be_hidden()
    expect(panel).to_be_hidden()
    page.set_viewport_size({"width": 1358, "height": 644})
    expect(side.locator("#dock.scan-open")).to_be_visible()
    assert not errors, errors



def drag_watch_pair(page, source, target, selector=".wl-pair-code", cancel=False):
    rows = page.locator("#wlBody .pair-row")
    before = rows.evaluate_all("rows => rows.map(row => row.dataset.wpair)")
    rows.nth(source).locator(selector).hover()
    # Read both locations together since live updates can replace the rows.
    start, end = rows.evaluate_all("""(rows, [i, j, selector]) =>
        [rows[i].querySelector(selector), rows[j]].map(el => {
            const rect = el.getBoundingClientRect()
            return [rect.left + rect.width / 2, rect.top + rect.height / 2]
        })""", [source, target, selector])
    page.mouse.move(*start)
    page.mouse.down()
    try:
        page.mouse.move(*end, steps=6)
        marker = ".wl-drop-after" if target > source else ".wl-drop-before"
        expect(page.locator("#wlBody " + marker)).to_have_attribute("data-wpair", before[target])
        if cancel:
            page.keyboard.press("Escape")
    finally:
        page.mouse.up()
    if not cancel:
        before.insert(target, before.pop(source))
    assert rows.evaluate_all("rows => rows.map(row => row.dataset.wpair)") == before


def check_personal_favorites(page):
    menu = page.locator("#wlDD")
    favorites = page.locator("#wlFavorites")
    choices = menu.locator('[data-watch-action="pick"]')
    rows = page.locator("#wlBody .pair-row")
    def action(name):
        menu.locator(f'[data-watch-action="{name}"]').click()
    def quick_add(symbol):
        header = page.locator("#wlBody th.sym-th")
        header.locator(".wl-header-add").click()
        search = menu.locator("#wlRefSearch")
        expect(search).to_be_focused()
        expect(menu.locator("#wlRefTarget")).to_be_disabled()
        expect(menu.locator("#wlNewListToggleBtn")).to_be_hidden()
        search.fill(symbol)
        search.press("Enter")
        expect(menu).to_be_hidden()
        expect(rows.last).to_have_attribute("data-wsym", symbol)
        expect(rows.last).to_be_in_viewport()
        expect(header).to_have_text("PARİTE", use_inner_text=True)

    def open_pair():
        rows.first.click(button="right")
        expect(menu).to_have_attribute("data-watch-card", "pair")
    def create(name):
        menu.locator("#wlPairName").fill(name)
        menu.locator("#wlPairCreate button").click()
        expect(menu).to_be_hidden()

    favorites.click()
    expect(choices).to_have_count(0)
    page.keyboard.press("Escape")
    page.locator('[data-watch-market="abd"]').click()
    original = rows.evaluate_all("rows => rows.map(row => row.dataset.wsym)")
    open_pair()
    create("Birinci")
    open_pair()
    create("İkinci")
    expect(rows).to_have_count(len(original))
    favorites.click()
    expect(choices).to_have_text(["Birinci", "İkinci"])
    choices.first.click()
    expect(rows).to_have_attribute("data-wsym", original[0])
    open_pair()
    expect(menu.locator("#wlPairTarget")).to_have_count(0)
    page.keyboard.press("Escape")

    page.locator('[data-watch-market="abd"]').click()
    rows.nth(1).click(button="right")
    action("pair-add")
    favorites.click()
    choices.first.click()
    expect(rows).to_have_count(2)
    rows.nth(1).click(button="right")
    action("pair-move")
    expect(rows).to_have_count(1)
    favorites.click()
    choices.last.click()
    expect(rows).to_have_count(2)
    expect(rows.nth(1)).to_have_attribute("data-wsym", original[1])
    selected = page.locator("#symq").input_value()
    first_favorite = original[1]
    drag_watch_pair(page, 0, 1)
    expect(page.locator("#symq")).to_have_value(selected)
    quick_add("ASELS.IS")
    expect(rows).to_have_count(3)
    page.locator('[data-watch-market="abd"]').click()
    drag_watch_pair(page, 0, 2, cancel=True)
    page.locator("[data-market-add]").click()
    expect(menu.locator("#wlRefTarget")).to_have_value("")
    page.keyboard.press("Escape")
    page.locator("#wlBody .wl-symbol-title").click()
    quick_add("THYAO.IS")
    expect(rows).to_have_count(len(original)+1)
    expect(rows.last).to_have_attribute("data-wsym", "THYAO.IS")
    drag_watch_pair(page, len(original), 0, ".wl-grip")
    drag_watch_pair(page, 1, 3, "td.wl-price")
    original.insert(2, original.pop(0))
    page.locator("#wlCategories [data-group]").nth(1).click()
    drag_watch_pair(page, 0, 1)
    page.reload()
    if not page.locator("#card-watch").is_visible():
        page.locator("#sideToggle").click()
    favorites.click()
    expect(choices).to_have_text(["Birinci", "İkinci"])
    choices.last.click()
    expect(rows.first).to_have_attribute("data-wsym", first_favorite)
    expect(rows.last).to_have_attribute("data-wsym", "ASELS.IS")
    page.locator('[data-watch-market="abd"]').click()
    expect(rows.first).to_have_attribute("data-wsym", "THYAO.IS")
    rows.first.click(button="right")
    action("pair-remove-extra")
    assert rows.evaluate_all("rows => rows.map(row => row.dataset.wsym)") == original


def check_watch_settings_header(page):
    page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(URL) else r.abort())
    page.route_web_socket("**/*", lambda ws: None)
    page.add_init_script("""localStorage.setItem('pusula_terminal_v5',
        JSON.stringify({symKey:'BTCUSDT.P',theme:'glass-neutral-clear'}))""")
    page.goto(URL)
    page.locator("#sideToggle").click()
    panel = page.locator("#rightPanel")
    label = page.locator("#wlBody .wl-symbol-title").first
    add = page.locator("#wlBody .wl-header-add").first
    settings = page.locator("#wlColsBtn")
    menu = page.locator("#wlDD")
    page.evaluate("window.__settingsNode = document.querySelector('#wlColsBtn')")

    def placement():
        expect(page.locator("#wlColsBtn")).to_have_count(1)
        expect(page.locator("#wlBody .wl-symbol-header #wlColsBtn")).to_have_count(1)
        assert page.evaluate("window.__settingsNode === document.querySelector('#wlColsBtn')")
        expect(label).to_have_css("font-size", "11px")
        expect(label).to_be_visible()
        expect(settings).to_be_visible()
        gap, plus_gap, overflow = page.evaluate("""() => {
            const r = document.querySelector('#wlBody .wl-symbol-title').getBoundingClientRect();
            const q = document.querySelector('#wlColsBtn').getBoundingClientRect();
            const plus = document.querySelector('#wlBody .wl-header-add')?.getBoundingClientRect();
            const scroll = document.querySelector('#card-watch .side-scroll');
            return [r.left-q.right, plus?plus.left-r.right:null, scroll.scrollWidth-scroll.clientWidth]
        }""")
        assert 4 <= gap <= 6
        if plus_gap is not None:
            assert 7 <= plus_gap <= 9
        assert overflow <= 1

    for width in (240, 265, 280, 340):
        panel.evaluate("e => e.style.width = '%dpx'" % width)
        placement()
    settings.focus()
    settings.press("Enter")
    expect(menu).to_have_attribute("data-watch-card", "columns")
    expect(settings).to_have_attribute("aria-expanded", "true")
    expect(settings).to_be_focused()
    a = label.inner_text()
    volume = menu.locator('[data-ref-col="volume"]')
    checked = volume.is_checked()
    volume.set_checked(not checked)
    expect(menu).to_be_visible()
    expect(settings).to_have_attribute("aria-expanded", "true")
    assert page.evaluate("window.__settingsNode === document.querySelector('#wlColsBtn')")
    volume.set_checked(checked)
    page.keyboard.press("Escape")
    expect(menu).to_be_hidden()
    expect(settings).to_be_focused()
    assert label.inner_text() == a
    label.click()
    expect(label).to_have_text("PARİTE ▲", use_inner_text=True)
    placement()
    add.focus()
    add.press("Enter")
    expect(menu).to_have_attribute("data-watch-card", "add")
    expect(menu.locator("#wlRefSearch")).to_be_focused()
    # Escape in the symbol picker dismisses suggestions; the menu's Escape
    # handler applies from other controls.
    menu.locator('[data-watch-action="close"]').focus()
    page.keyboard.press("Escape")
    expect(menu).to_be_hidden()
    expect(add).to_be_focused()
    expect(label).to_have_text("PARİTE ▲", use_inner_text=True)
    label.click()
    expect(label).to_have_text("PARİTE ▼", use_inner_text=True)
    placement()
    page.locator("#wlFavorites").click()
    menu.locator('[data-watch-action="create"]').click()
    menu.locator("#wlRefName").fill("Boş başlık testi")
    menu.locator("#wlRefEdit button[type=submit]").click()
    page.keyboard.press("Escape")
    expect(page.locator("#wlBody .wl-empty")).to_contain_text("Bu liste şu an boş")
    placement()
    settings.click()
    expect(menu).to_have_attribute("data-watch-card", "columns")
    page.keyboard.press("Escape")
    catalog = [dict(symbol=f"PCFIX{i:02d}USDT", baseAsset=f"PCFIX{i:02d}", quoteAsset="USDT", status="TRADING", isSpotTradingAllowed=True) for i in range(60)]
    page.route("**/exchangeInfo*", lambda r:r.fulfill(json={"symbols":catalog},headers={"Access-Control-Allow-Origin":"*"}))
    page.route("**/get-products*", lambda r:r.fulfill(json={"data":[dict(s=m["symbol"],b=m["baseAsset"],q="USDT",an=m["baseAsset"],st="TRADING",tags=["solana"]) for m in catalog]},headers={"Access-Control-Allow-Origin":"*"}))
    page.locator('[data-watch-market="kripto"]').click()
    menu.locator('[data-watch-action="spot"]').click()
    expect(page.locator("#wlCategories")).to_be_visible()
    expect(page.locator("#wlBody .pair-row")).to_have_count(50)
    placement()
    # Use the real catalog/renderer with mocked public market rows, not isolated
    # DOM fixtures: the sticky heading and moved button travel together.
    scroll=page.locator("#card-watch .side-scroll")
    page.wait_for_function("""() => {
        const e=document.querySelector('#card-watch .side-scroll');
        return e.scrollHeight > e.clientHeight + 100
    }""")
    y0=settings.bounding_box()["y"]
    scroll.hover()
    page.mouse.wheel(0, 240)
    page.wait_for_function("document.querySelector('#card-watch .side-scroll').scrollTop > 100")
    assert abs(settings.bounding_box()["y"] - y0) <= 3
    assert abs(label.bounding_box()["y"] - y0) <= 10
    placement()
    settings.click()
    expect(menu).to_have_attribute("data-watch-card", "columns")
    page.keyboard.press("Escape")
    page.locator("#sideToggle").click()
    page.set_viewport_size({"width":390,"height":844})
    expect(page.locator("#card-watch #hdr-watch #wlColsBtn")).to_have_count(1)
    expect(page.locator("#wlBody #wlColsBtn")).to_have_count(0)
    page.locator("#pcMobSymBtn").click()
    expect(page.locator("#pcMobHome")).to_be_visible()
    expect(page.locator("#pcMobHome .watch-left #wlColsBtn")).to_have_count(1)
    expect(page.locator("#pcMobHome #wlMarkets")).to_be_visible()
    expect(page.locator("#wlBody #wlColsBtn")).to_have_count(0)
    assert page.evaluate("window.__settingsNode === document.querySelector('#wlColsBtn')")
    page.set_viewport_size({"width":1366,"height":820})
    if not settings.is_visible():
        page.locator("#sideToggle").click()
    placement()
    settings.click()
    expect(menu).to_have_attribute("data-watch-card", "columns")



def check_mobile_watch_settings(page):
    page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(URL) else r.abort())
    page.route_web_socket("**/*", lambda ws: None)
    page.goto(URL)
    page.locator("#pcMobSymBtn").tap()
    home = page.locator("#pcMobHome")
    expect(home).to_be_visible()
    bar = home.locator(".watch-left")
    gear, picker, plus = bar.locator("#wlColsBtn"), bar.locator("#wlBtnLists"), bar.locator("#wlAddBtn")
    menu = page.locator("#wlDD")
    picks = menu.locator('[data-watch-action="pick"]')
    expect(gear).to_be_visible()
    assert page.locator("#wlColsBtn").count() == 1
    assert page.evaluate("""() => {
        const q=s=>document.querySelector(s).getBoundingClientRect();
        const [market,picker,plus,gear]=['#pcMobHome #wlMarkets','#wlBtnLists','#wlAddBtn','#wlColsBtn'].map(q);
        return market.bottom<=picker.top+2 && picker.right<=plus.left && plus.right<=gear.left && gear.right<=innerWidth
    }""")
    page.evaluate("window.__mobileSettingNode=document.querySelector('#wlColsBtn')")
    for selector in ("#wlFavorites", "#wlBtnLists"):
        page.locator(selector).tap()
        expect(menu).to_have_attribute("data-watch-card", "mobile-favorite-picker")
        expect(menu).to_contain_text("Henüz favori listeniz yok")
        expect(menu.locator('#wlMobileFontValue,[data-watch-action=create],[data-watch-action=import],[data-watch-menu=columns]')).to_have_count(0)
        menu.locator('[data-watch-action="close"]').tap()
    gear.tap()
    expect(menu).to_contain_text("Liste Ayarları")
    for selector in ("#wlMobileFontValue","#wlMobileRowHeightValue","#wlMobileTrendToggle",
                     '[data-watch-action="create"]','[data-watch-action="import"]','[data-watch-menu="columns"]'):
        expect(menu.locator(selector)).to_be_visible()
    for name in ("İlk 10", "Favori 2"):
        menu.locator('[data-watch-action="create"]').tap()
        menu.locator("#wlRefName").fill(name)
        menu.locator("#wlRefEdit button[type=submit]").tap()
        expect(page.locator("#sideTitle-watch")).to_have_text(name)
    for action in ("alarm","rename","section","delete","bulk-delete"):
        expect(menu.locator(f'[data-watch-action="{action}"]').first).to_be_visible()
    menu.locator('[data-watch-menu="columns"]').tap()
    expect(menu.locator('[data-column-row="sym"]')).to_be_visible()
    menu.locator('[data-watch-action="close"]').tap()
    star=page.locator("#wlFavorites")
    # Lower picker binds by ID. The star is now a shortcut instead of a second
    # copy of the list picker, and remains bound while browsing a market.
    assigned_ids=[]
    for name in ("İlk 10","Favori 2"):
        picker.tap()
        expect(menu).to_have_attribute("data-watch-card", "mobile-favorite-picker")
        expect(picks).to_have_text(["İlk 10","Favori 2"])
        expect(menu.locator('button:not([data-watch-action="pick"],[data-watch-action="close"])')).to_have_count(0)
        choice=picks.filter(has_text=name)
        assigned_ids.append(choice.get_attribute("data-watch-id"))
        choice.tap()
        expect(page.locator("#sideTitle-watch")).to_have_text(name)
        expect(star).to_have_attribute("data-bound-favorite",assigned_ids[-1])
        page.locator('[data-watch-market="forex"]').tap()
        expect(page.locator("#wlCategories")).to_be_visible()
        star.tap()
        expect(menu).to_be_hidden()
        expect(page.locator("#sideTitle-watch")).to_have_text(name)
    assert assigned_ids[0]!=assigned_ids[1]
    gear.tap()
    menu.locator('[data-watch-action="rename"][data-watch-id="'+assigned_ids[1]+'"]').tap()
    menu.locator("#wlRefName").fill("Yeni Favori 2")
    menu.locator("#wlRefEdit button[type=submit]").tap()
    menu.locator('[data-watch-action="close"]').tap()
    expect(star).to_have_attribute("data-bound-favorite",assigned_ids[1])
    expect(star).to_have_attribute("title","Favoriler · Yeni Favori 2")
    page.reload()
    page.locator("#pcMobSymBtn").tap()
    expect(star).to_have_attribute("data-bound-favorite",assigned_ids[1])
    page.locator('[data-watch-market="forex"]').tap()
    expect(page.locator("#wlCategories")).to_be_visible()
    star.tap()
    expect(menu).to_be_hidden()
    expect(page.locator("#sideTitle-watch")).to_have_text("Yeni Favori 2")
    # Deleting the assigned ID is not a silent switch to another list.
    gear.tap()
    menu.locator('[data-watch-action="delete"][data-watch-id="'+assigned_ids[1]+'"]').tap()
    menu.locator('#wlDeletePopup [data-watch-action="confirm"]').tap()
    menu.locator('[data-watch-action="close"]').tap()
    expect(star).not_to_have_attribute("data-bound-favorite",assigned_ids[1])
    star.tap()
    expect(menu).to_have_attribute("data-watch-card","mobile-favorite-picker")
    expect(picks).to_have_text(["İlk 10"])
    picks.first.tap()
    expect(star).to_have_attribute("data-bound-favorite",assigned_ids[0])
    expect(page.locator("#sideTitle-watch")).to_have_text("İlk 10")
    page.evaluate("window.__mobileSettingNode=document.querySelector('#wlColsBtn')")
    plus.tap()
    expect(menu).to_have_attribute("data-watch-card", "add")
    menu.locator('[data-watch-action="quick"][data-watch-symbol="AVAXUSDT"]').tap()
    expect(home.locator('.mh-row[data-mhsym="AVAXUSDT"]')).to_be_visible()
    menu.locator('[data-watch-action="close"]').tap()
    gear.tap()
    expect(menu.locator('#wlMobileFontValue')).to_be_visible()
    menu.locator('[data-watch-menu="lists"]').tap()
    expect(picks.filter(has_text="KRİPTO")).to_be_visible()
    picks.filter(has_text="KRİPTO").tap()
    expect(page.locator("#sideTitle-watch")).to_have_text("KRİPTO")
    expect(star).to_have_attribute("data-bound-favorite",assigned_ids[0])
    star.tap()
    expect(menu).to_be_hidden()
    expect(page.locator("#sideTitle-watch")).to_have_text("İlk 10")
    page.locator("#pcMobMiniBar").tap()
    expect(home).not_to_be_visible()
    expect(page.locator("#hdr-watch #wlColsBtn")).to_have_count(1)
    assert page.evaluate("window.__mobileSettingNode===document.querySelector('#wlColsBtn')")
    page.locator("#pcMobSymBtn").tap()
    expect(gear).to_be_visible()
    print("PASS mobile watch settings/picker", page.viewport_size["width"], flush=True)


def test_panel(page):
    page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(URL) else r.abort())
    page.route_web_socket("**/*", lambda ws: None)
    page.goto(URL)
    expect(page.locator("#referenceSearch")).to_have_count(0)
    toggle = page.locator("#sideToggle")
    check_layout(page, False)
    assert abs(page.locator("#symq").bounding_box()["width"] - 84 * 1.2) < 1
    for button in ("#topAlarmBtn", "#replayBtn"):
        expect(page.locator(button + " > span:not(.rbadge)")).to_be_hidden()
        assert page.locator(button + " svg").bounding_box()["width"] >= 22
    toggle.click()
    expect(page.locator("#card-watch")).to_be_visible()
    check_watch_header(page)
    for width in (768, 1024, 1358):
        page.set_viewport_size({"width": width, "height": 644})
        check_layout(page, True)
        expect(page.locator("#tfs button:visible")).to_have_count(4)
        expect(page.locator("#tfs button").nth(3)).to_have_attribute("aria-controls", "tfPop")
        assert page.locator(".top-l").evaluate("el => el.scrollWidth <= el.clientWidth")

    trigger = page.locator("#tfs button").nth(3)
    trigger.click()
    expect(page.locator("#tfAllList [data-tf-pick]")).to_have_count(9)
    form = page.locator("#tfCustomWrap")
    assert form.bounding_box()["y"] >= page.locator("#tfAllList").evaluate("e=>e.getBoundingClientRect().bottom")
    page.fill("#tfCustomVal", "7")
    page.select_option("#tfCustomUnit", "s")
    page.click("#tfCustomAddBtn")
    expect(page.locator("#tfCustomAddBtn")).to_be_disabled()
    page.click('[data-tf-pick="7s"]')
    expect(trigger).to_have_text("7s")
    page.reload()
    expect(trigger).to_have_text("7s")
    trigger.click()
    expect(page.locator('[data-tf-pick="7s"]')).to_be_visible()
    page.fill("#tfCustomVal", "7")
    page.select_option("#tfCustomUnit", "s")
    page.click("#tfCustomRemoveBtn")
    trigger.click()
    expect(page.locator('[data-tf-pick="7s"]')).to_have_count(0)
    trigger.click()

    # Resize on the newly extended segment, then reopen the last selected panel.
    panel = page.locator("#rightPanel").bounding_box()
    page.mouse.move(panel["x"] + 1, 15)
    page.mouse.down()
    page.mouse.move(panel["x"] - 80, 15, steps=6)
    page.mouse.up()
    assert page.locator("#rightPanel").bounding_box()["width"] == panel["width"] + 80
    check_layout(page, True)
    page.click("#btnNews")
    toggle.press("Enter")
    check_layout(page, False)
    toggle.press("Space")
    expect(page.locator("#card-news")).to_be_visible()
    check_layout(page, True)
    page.click("#btnNews")
    check_layout(page, False)

    for button, popup in (("#studioProfile", "#profQuickMenu"), ("#splitBtn", "#splitMenu"),
                          ("#chartSetBtn", "#chartSetModal")):
        page.click(("header.top " if button == "#splitBtn" else ".corner-actions ") + button)
        menu = page.locator(popup)
        expect(menu).to_be_visible()
        rect = menu.bounding_box()
        assert 0 <= rect["y"] <= 644 - rect["height"]
        page.keyboard.press("Escape")
        expect(menu).to_be_hidden()
    page.keyboard.press("Control+f")
    expect(page.locator("#pcSearchModal")).to_be_visible()
    page.fill("#pcSearchIn", "Ekonomik Takvim")
    page.keyboard.press("Enter")
    expect(page.locator("#card-cal")).to_be_visible()
    toggle.click()
    page.set_viewport_size({"width": 390, "height": 844})
    expect(toggle).to_be_hidden()
    expect(page.locator(".corner-actions")).to_be_hidden()
    expect(page.locator("#pcMobChartBar")).to_be_visible()
    page.locator("#btnWatch").evaluate("e => e.click()")
    expect(page.locator("#wlMarkets")).to_be_hidden()
    expect(page.locator("#wlBtnLists")).to_be_visible()
    expect(page.locator("#wlAddBtn")).to_be_visible()


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
        page = browser.new_page(viewport={"width": 1358, "height": 644})
        page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(URL) else r.abort())
        page.route_web_socket("**/*", lambda ws: None)
        page.goto(URL)
        page.locator("#sideToggle").click()
        check_personal_favorites(page)
        page.close()
        check_watch_settings_header(browser.new_page(viewport={"width": 1366, "height": 820}))
        for width in (320,390,430):
            check_mobile_watch_settings(browser.new_page(**{**pw.devices["iPhone 13"],"viewport":{"width":width,"height":844}}))
        test_panel(browser.new_page(viewport={"width": 1358, "height": 644}))
        test_side_workspaces(browser.new_page(viewport={"width": 1358, "height": 644}))
        browser.close()
