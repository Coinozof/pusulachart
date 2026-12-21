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


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
        test_panel(browser.new_page(viewport={"width": 1358, "height": 644}))
        browser.close()
