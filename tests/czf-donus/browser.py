"""30-minute chart indicator library and rendered confirmation test."""
import json
import os
from pathlib import Path
from time import time
from playwright.sync_api import expect, sync_playwright

URL = os.environ["PUSULA_TEST_URL"]
raw = json.loads((Path(__file__).resolve().parents[1] / "czf-btc-30m-dec20.json").read_text())
raw["bars"] = raw["bars"][:162]  # 18 Dec candidate at 157 and confirmation at 158, next to the latest candle
hour = 3600000
offset = (int(time()*1000) - raw["start"] - (len(raw["bars"])+2)*raw["step"]) // hour * hour
rows = []
for i, (o,h,l,c,v) in enumerate(raw["bars"]):
    t = raw["start"] + offset + i * raw["step"]
    rows.append([t,str(o),str(h),str(l),str(c),str(v),t+raw["step"]-1,str(c*v),42,"0","0","0"])

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM"), args=["--no-sandbox"])
    for width in (1366, 390):
        page = browser.new_page(viewport={"width":width, "height":850}, is_mobile=width<768,
                                has_touch=width<768, service_workers="block")
        page.add_init_script("""window.reversalDrawn=new Set();
          const fill=CanvasRenderingContext2D.prototype.fillText;
          CanvasRenderingContext2D.prototype.fillText=function(value,...args){
            if(['ADAY','LONG ONAY','SHORT ONAY'].includes(value))window.reversalDrawn.add(value);
            return fill.call(this,value,...args);
          };""")
        page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
        page.route("**/fapi/v1/klines?**",lambda r:r.fulfill(json=rows,headers={"access-control-allow-origin":"*"}))
        page.route_web_socket("**/*",lambda ws:None)
        page.goto(URL+"?symbol=BTCUSDT.P&tf=30d",wait_until="load")
        expect(page.locator("#cv")).to_be_visible()
        page.locator("#openIndModalBtn").evaluate("el=>el.click()")
        search=page.locator("#libQ")
        search.fill("CZF-LIQ")
        liq=page.locator('#libMain .lib-row[data-id="p_czf_liq"] .lib-nm')
        expect(liq).to_be_visible()
        liq.click()
        expect(liq).to_have_attribute("aria-pressed","true")
        search.fill("CZF Dönüş")
        entry=page.locator('#libMain .lib-row[data-id="p_czf_donus"] .lib-nm')
        expect(entry).to_be_visible()
        entry.click()
        expect(entry).to_have_attribute("aria-pressed","true")
        search.fill("CZF-LIQ")
        expect(liq).to_have_attribute("aria-pressed","true")
        # Check coexistence above; isolate the visual assertion from a second study.
        liq.click()
        expect(liq).to_have_attribute("aria-pressed","false")
        page.locator("#libClose").click()
        try:
            page.wait_for_function("reversalDrawn.has('ADAY') && (reversalDrawn.has('LONG ONAY') || reversalDrawn.has('SHORT ONAY'))")
        except Exception:
            print("CZF Dönüş paint diagnostic", width, page.evaluate("""() => ({
              labels:[...reversalDrawn], size:[document.querySelector('#cv').width,document.querySelector('#cv').height],
              orbs:[...document.querySelectorAll('.ind-orb')].map(x=>x.textContent),
              interval:[...document.querySelectorAll('.tf-btn.on')].map(x=>x.textContent)
            })"""), flush=True)
            raise
        print(f"CZF Dönüş: kütüphane, aday ve onay çizimi {width}px",flush=True)
        page.close()
