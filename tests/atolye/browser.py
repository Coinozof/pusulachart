"""Run with Python Playwright and Chromium. Serves the local workshop only."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2] / "atolye"
handler = partial(SimpleHTTPRequestHandler, directory=str(root))
with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as p:
    Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}/"
    browser = p.chromium.launch(executable_path=which("chromium"))
    try:
        for width in [320, 390, 850, 1024, 1366]:
            page = browser.new_page(viewport={"width":width,"height":820},locale="tr-TR")
            page.set_default_timeout(4000)
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.route("**/*", lambda route: route.continue_() if route.request.url.startswith(url) else route.abort())
            page.goto(url)
            page.wait_for_selector("#chart canvas")
            assert page.evaluate("document.body.scrollWidth <= innerWidth")
            assert page.inner_text("#length") == "48"
            page.press("#period", "Home")
            page.press("#amplitude", "End")
            assert page.inner_text("#length") == "16" and page.inner_text("#height") == "10"
            page.click("#bars")
            page.click("#next")
            code = page.text_content("#code")
            assert "input.int(16," in code and "input.int(10," in code and "plotcandle(" in code
            assert page.evaluate("document.body.scrollWidth <= innerWidth")
            with page.expect_download() as event:
                page.click("#download")
            assert event.value.path().read_text() == code
            page.click("#copy")
            page.wait_for_selector("#result:not(:empty)")
            page.click("#back")
            page.click("#fit")
            page.click("#reset")
            assert page.inner_text("#height") == "6" and page.inner_text("#length") == "48"
            assert page.get_attribute("#line","aria-pressed") == "true"
            page.click("#second")
            assert "plot(wave(" in page.text_content("#code")
            assert not errors, errors
            page.close()
            print(f"PASS {width}px")
    finally:
        browser.close()
        server.shutdown()
