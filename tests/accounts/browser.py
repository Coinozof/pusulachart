"""Run against npm run dev:accounts with Python Playwright and Chromium."""
import os
import secrets
import shutil
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:8789/"


def open_profile(page):
    if page.viewport_size["width"] < 768:
        page.click("#pcMobSettingsBtn")
        page.click("[data-mact=profile]")
    else:
        page.click("#studioProfile")
        page.click("[data-pqm=profileSettings]")
    page.wait_for_selector("#profStudioRoot")


def check_fit(page):
    assert page.evaluate("""() => {
      const pane = document.querySelector('#csScroller');
      return pane.scrollWidth <= pane.clientWidth + 1;
    }""")


def authenticate(page, handle, password, register=False):
    page.wait_for_selector("[data-account-tab=register]")
    if register:
        page.click("[data-account-tab=register]")
        page.fill("[data-account-form] [name=name]", "Deniz")
        page.fill("[data-account-form] [name=confirm]", password)
    page.fill("[data-account-form] [name=handle]", handle)
    page.fill("[data-account-form] [name=password]", password)
    check_fit(page)
    page.click("[data-account-form] button[type=submit]")
    page.wait_for_selector("#accountDevices")
    check_fit(page)
    assert not page.evaluate("""() => localStorage.getItem('pusula_account_session_v1')
        || localStorage.getItem('pusulachart_accounts_v1')""")


def device(browser, width):
    page = browser.new_page(viewport={"width": width, "height": 820}, locale="tr-TR")
    page.set_default_timeout(10000)
    page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(URL) else r.abort())
    page.route_web_socket("**/*", lambda ws: None)
    page.goto(URL)
    open_profile(page)
    return page


def run(browser):
    handle, password = "test_" + secrets.token_hex(5), secrets.token_urlsafe(18)
    desktop = device(browser, 1366)
    authenticate(desktop, handle, password, register=True)
    desktop.fill("[data-account-form=profile] [name=name]", "Ada Deniz")
    desktop.click("[data-account-form=profile] button")
    desktop.wait_for_selector('#profStudioRoot .prof-hero-name:has-text("Ada Deniz")')
    phone = device(browser, 390)
    authenticate(phone, handle, password)
    assert phone.inner_text("#profStudioRoot .prof-hero-name") == "Ada Deniz"
    assert phone.locator("#accountDevices .account-device").count() == 2
    phone.set_viewport_size({"width": 320, "height": 640})
    phone.reload()
    open_profile(phone)
    phone.wait_for_selector("#accountDevices")
    check_fit(phone)
    phone.click("[data-revoke]")
    phone.wait_for_selector("[data-revoke]", state="hidden")
    desktop.click("[data-account=session]")
    desktop.wait_for_selector("[data-account-tab=login]")
    assert "Oturum" in desktop.inner_text("#accountStatus")
    phone.click("[data-account=logout]")
    phone.wait_for_selector("[data-account-tab=login]")
    phone.click("[data-account-tab=legacy]")
    phone.wait_for_selector("#profLoginForm")
    phone.click("[data-account-tab=login]")
    phone.wait_for_selector("[data-account-form=login]")
    # A service outage must never fall back to creating a local account.
    phone.route(URL + "v1/account", lambda r: r.abort())
    phone.click("[data-account-tab=register]")
    phone.fill("[data-account-form] [name=handle]", handle)
    phone.fill("[data-account-form] [name=name]", "Deniz")
    phone.fill("[data-account-form] [name=password]", password)
    phone.fill("[data-account-form] [name=confirm]", password)
    phone.click("[data-account-form] button[type=submit]")
    phone.wait_for_selector('#accountStatus:has-text("ulaşılamadı")')
    assert not phone.evaluate("()=>localStorage.getItem('pusulachart_accounts_v1')")
    print("PASS account registration, profile, phone login, session restore, revocation, local profiles and offline handling")


if __name__ == "__main__":
    with sync_playwright() as playwright:
        chromium = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM") or shutil.which("chromium"))
        try:
            run(chromium)
        finally:
            chromium.close()
