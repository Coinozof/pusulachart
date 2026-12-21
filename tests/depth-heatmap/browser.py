"""Exercise the live-depth layer with deterministic Binance snapshots on both layouts."""
import json
import os
from time import time
from playwright.sync_api import sync_playwright, expect

URL=os.environ['PUSULA_TEST_URL']
step=60000
epoch=int(time()*1000)//step*step
bars=[[epoch-i*step,'1000','1005','995','1000','100',epoch-i*step+step-1,'100000',42,'50','50000','0']
      for i in range(179,-1,-1)]
snapshot={"lastUpdateId":10,"bids":[[1000-i*.01,10] for i in range(1000)],
          "asks":[[1000.01+i*.01,15] for i in range(1000)]}

def check(browser,width):
    page=browser.new_page(viewport={"width":width,"height":850},is_mobile=width<768,
                          has_touch=width<768,service_workers="block")
    page.add_init_script("""window.depthColors = new Set(); window.depthPositions=[]; window.liveDepthBars=[]; window.bandColors=new Set();
      const text=CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText=function(label,...args){
        if(String(label).startsWith('* $')&&['#3898ff','#a859f6'].includes(this.fillStyle))window.bandColors.add(this.fillStyle);
        return text.call(this,label,...args);
      };
      const fill=CanvasRenderingContext2D.prototype.fillRect;
      CanvasRenderingContext2D.prototype.fillRect=function(...args){
        if(['#3898ff','#a859f6'].includes(this.fillStyle) && (args[3]===3||args[3]===5)){
          window.depthColors.add(this.fillStyle);
          const transform=this.getTransform();
          window.depthPositions.push((transform.e+args[0]*transform.a)/this.canvas.width);
          if(window.depthPositions.length>100)window.depthPositions.shift();
          if(args[2]>=14&&!window.liveDepthBars.includes(this.fillStyle))window.liveDepthBars.push(this.fillStyle);
        }
        return fill.apply(this,args);
      };""")
    page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
    page.route("**/fapi/v1/klines?**",lambda r:r.fulfill(json=bars,headers={"access-control-allow-origin":"*"}))
    page.route("**/fapi/v1/depth?**",lambda r:r.fulfill(json=snapshot,headers={"access-control-allow-origin":"*"}))
    page.route_web_socket("**/*",lambda ws:None)
    def depth(ws):
        now=int(time()*1000)
        ws.send(json.dumps({"e":"depthUpdate","s":"BTCUSDT","T":now,"U":9,"u":11,"pu":8,
                            "b":[["1000","20"]],"a":[["1000.01","20"]]}))
    # The application uses a raw stream where the stream name includes the symbol.
    page.route_web_socket("**/btcusdt@depth@500ms",depth)
    js_errors=[]
    page.on("pageerror",lambda error:js_errors.append(str(error)))
    page.on("console",lambda msg:js_errors.append(msg.text) if msg.type=="error" and "[PusulaChart draw]" in msg.text else None)
    page.goto(URL+"?symbol=BTCUSDT.P&tf=1d&indicator=n_depth_heatmap",wait_until="load")
    expect(page.locator('#cv')).to_be_visible()
    layer=page.locator('[data-chart-indicator="depthHeatmap"]')
    status=layer.locator(".ind-value")
    def settings():
        toggle=page.locator("#chartIndicatorToggle")
        if toggle.count() and toggle.is_visible() and toggle.get_attribute("aria-expanded")=="false":
            toggle.click()
        layer.locator(".ind-orb-ball").click()
        layer.locator('[data-indicator-settings="depthHeatmap"]').click()
        return page.locator('#indPanelInputs select').filter(has=page.locator('option[value="500"]'))
    try:
        expect(status).to_contain_text("Canlı",timeout=28000)
        page.wait_for_function("window.depthColors.size===2")
        assert page.evaluate("window.depthPositions.every(x=>x>.65&&x<1)")
        page.wait_for_function("window.bandColors.size===2")
        # A staged frame can draw the histogram into a scratch canvas and still
        # fail before posting the frame to the real canvas. Check without a tap.
        page.wait_for_function("""()=>{
          const c=document.querySelector('#cv'),p=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
          for(let i=0,n=0;i<p.length;i+=4)if(p[i]+p[i+1]+p[i+2]>105&&++n>250)return true;
          return false;
        }""")
        assert not [e for e in js_errors if 'reading' in e and "'x'" in e],js_errors
        select=settings()
        expect(select).to_have_value("1000")
        page.locator("#indPanelInputs select").filter(has=page.locator('option[value="bands"]')).select_option("levels")
        select.select_option("500")
        page.locator(".indicator-confirm").click()
        page.reload()
        expect(status).to_contain_text("Canlı",timeout=28000)
        page.wait_for_function("new Set(window.liveDepthBars).size===2")
        expect(settings()).to_have_value("500")
    except Exception:
        print("Depth diagnostics:",page.evaluate("""() => ({
            version:document.querySelector('meta[name=pusula-release]')?.content,
            module:!!window.PusulaBinanceDepthHeatmap,
            layer:document.querySelector('[data-chart-indicator=depthHeatmap]')?.textContent,
            colors:[...window.depthColors]
        })"""),"Errors:",js_errors,flush=True)
        raise
    page.close()

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM"),args=["--no-sandbox"])
    for width in (1366,390):
        check(browser,width)
        print("OK:",width,flush=True)
