"""Run against a local static server. All market data and browser state are synthetic."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

URL = os.getenv("PUSULA_TEST_URL", "http://127.0.0.1:18973/")
assert urlsplit(URL).hostname in ("localhost", "127.0.0.1", "::1")
FEEDS = Path(__file__).with_name("chart-performance").joinpath("feeds.js").read_text()
BRIDGE = """
// One synthetic slow paint delays real presentation, not the feed clock.
// The normal test remains unchanged in its intermediate-frame assertions.
let motionTestPaintCost=0;
const motionTestOriginalPresented=chartMotionFramePresented;
chartMotionFramePresented=(began,finished)=>{
  if(motionTestPaintCost){
    const until=performance.now()+motionTestPaintCost;motionTestPaintCost=0;
    while(performance.now()<until) { /* Deliberately slow this single real frame. */ }
  }
  motionTestOriginalPresented(began,finished??performance.now());
};
window.motionQA = {
  ready:()=>!isLoading && bars.length>100 && openingChart!==loadSeq && scale.hiPad>0,
  info:()=>({enabled:state.set.smoothZoomScroll,hi:scale.hiPad,lo:scale.loPad,
    off:view.off,x:xOf(bars.length-1),bw:paintView.bw,goal:view.bw,manual:view.manual,active:!!chartMotion,
    tweening:chartMotion?.time?.start!=null||chartMotion?.price?.start!=null,paintCost:chartPaintCost,clock:performance.now()}),
  zoom:()=>zoomAt(1.25,L.pw*.7),
  manual:()=>{ensureManual();sched()},
  past:()=>{view.off=-12;sched()},
  feed:(append)=>{
    const b=bars.at(-1), next={...b, h:b.h+9000};
    if(append) {
      bars[bars.length-1]={...b,confirmed:true};
      if(!acceptSpotBar({...next,t:pineBarCloseTime(b,curTf),closeTime:0,confirmed:false})) throw Error('Fixture skipped');
    } else bars[bars.length-1]=next;
    sched();
  },
  slowFeed:()=>{motionTestPaintCost=200;motionQA.feed(true)},
  samples:async fn=>{
    const samples=[motionQA.info()];
    const start=performance.now();fn();
    do {
      await new Promise(requestAnimationFrame);samples.push(motionQA.info());
      const elapsed=performance.now()-start;
      if(elapsed>=490&&!samples.at(-1).tweening&&!pendingDraw)break;
    } while(performance.now()-start<2500);
    // Don't mistake a frame with an unfinished tween for its target.
    if(samples.at(-1).tweening)throw Error('Animation did not settle within observation budget');
    return samples;
  }
};
"""
def run(browser, width):
    mobile = width < 768
    page = browser.new_page(viewport=dict(width=width,height=844), locale="tr-TR",
                            is_mobile=mobile,has_touch=mobile,service_workers="block",reduced_motion="no-preference")
    page.set_default_timeout(10000)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("console",lambda m:errors.append(m.text) if "PusulaChart draw" in m.text else None)
    def route(r):
        if not r.request.url.startswith(URL) or r.request.method!="GET":
            return r.abort()
        if r.request.resource_type=="document":
            response=r.fetch()
            body=response.text()
            key="accountWorkspace.canApplyAutomatically(()=>"
            assert body.count(key)==1
            return r.fulfill(response=response,body=body.replace(key,BRIDGE+key))
        return r.continue_()
    page.route("**/*",route)
    page.route_web_socket("**/*",lambda ws:None)
    seed = "" if width in (1366,390) else """
if(!localStorage.getItem('pusula_terminal_v5'))
 localStorage.setItem('pusula_terminal_v5',JSON.stringify({tfKey:'4s',set:{grid:false},ind:{czf:false,arsiMtf:false}}));"""
    page.add_init_script("window.seedBenchmarkState=false;"+seed+"\n(()=>{"+FEEDS+"\n})();")
    page.goto(URL,wait_until="domcontentloaded")
    def ready():
        page.wait_for_function("window.motionQA && motionQA.ready()")
    def hit(sel):
        t=page.locator(sel)
        t.tap() if mobile else t.click()
    def settings():
        if mobile:
            hit("#pcMobSettingsBtn")
            hit("[data-mobile-themes]")
        else:
            hit("#chartSetBtn")
        hit('[data-cstab="scales"]')
        expect(page.get_by_text("Animasyonlar",exact=True)).to_be_visible()
        expect(page.get_by_text("Yumuşak yakınlaştırma ve kaydırma",exact=True)).to_be_visible()
        assert page.locator("#csScroller").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
        return page.locator('[data-cs="smoothZoomScroll"]')
    def toggle():
        hit('label:has([data-cs="smoothZoomScroll"]) span')
    ready()
    control=settings()
    assert control.is_checked()==(width in (1366,390))
    if control.is_checked():
        toggle()
    hit("#chartSetDone")
    page.reload(wait_until="domcontentloaded")
    ready()
    assert not settings().is_checked()
    toggle()
    hit("#chartSetDone")
    page.reload(wait_until="domcontentloaded")
    ready()
    assert settings().is_checked()
    hit("#chartSetCancel")
    page.wait_for_function("motionQA.info().active")
    def samples(fn):
        return page.evaluate("motionQA.samples(()=>"+fn+")")
    bars=samples("motionQA.feed(true)")
    first,last=bars[0],bars[-1]
    assert last["hi"]>first["hi"] and last["off"]==first["off"]
    assert abs(first["x"]-last["x"])<.01
    inter=[a for a in bars if first["hi"]<a["hi"]<last["hi"]]
    assert inter and any(first["x"]+.001<a["x"]<last["x"]+last["bw"]-.001 for a in bars),bars
    ticks=samples("motionQA.feed(false)")
    assert all(abs(row["x"]-last["x"])<.01 for row in ticks)
    # An isolated slow paint must still display a genuine intermediate
    # horizontal and price coordinate (not just eventually reach the target).
    slow=samples("motionQA.slowFeed()")
    sa,sb=slow[0],slow[-1]
    assert sb["hi"]>sa["hi"] and sa["off"]==sb["off"] and abs(sa["x"]-sb["x"])<.01,slow
    assert any(sa["hi"]<x["hi"]<sb["hi"] for x in slow),slow
    assert any(sa["x"]+.001<x["x"]<sb["x"]+sb["bw"]-.001 for x in slow),slow
    zoom=samples("motionQA.zoom()")
    assert any(zoom[0]["bw"]<x["bw"]<zoom[-1]["bw"] for x in zoom),zoom
    page.evaluate("motionQA.manual()")
    man=samples("motionQA.feed(true)")
    assert all(row["hi"]==man[0]["hi"] and row["lo"]==man[0]["lo"] for row in man)
    past=samples("motionQA.past()")
    assert past[-1]["off"]==-12
    hist=samples("motionQA.feed(true)")
    assert hist[-1]["off"]==-13,hist
    assert not errors,errors
    print(width,"PASS",len(inter),"intermediate price frames; heavy paint, on/off, reload, live, intrabar, zoom, manual, history",flush=True)
    page.close()

with sync_playwright() as pw:
    engine=os.getenv("PUSULA_BROWSER_ENGINE","chromium")
    browser=pw.webkit.launch() if engine=="webkit" else pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or None,args=["--no-sandbox"])
    for width in map(int,os.getenv("PUSULA_WIDTHS","1366 390 320 430").split()):
        run(browser,width)
    browser.close()
