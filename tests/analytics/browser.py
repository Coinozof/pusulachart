from playwright.sync_api import sync_playwright
import os
URL=os.environ.get('PUSULA_TEST_URL','http://127.0.0.1:8789/')
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    for width in (1366,390):
        page=browser.new_page(viewport={'width':width,'height':820},locale='tr-TR')
        page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
        page.route_web_socket('**/*',lambda ws:None)
        page.goto(URL,wait_until='load')
        page.wait_for_function('typeof PusulaAnalytics!=="undefined"')
        # Exercise the actual metrics dialog, adding deterministic bars only through the renderer's test input.
        page.evaluate("document.querySelector('#studioMetrics').click()")
        page.wait_for_selector('#referenceMetrics[open]')
        page.evaluate("""PusulaAnalytics.mount(document.querySelector('#referenceMetricsChart'),{kind:'market',rows:[{t:1,c:100,v:4},{t:2,c:105,v:5}],timezone:'UTC'})""")
        page.wait_for_function("typeof echarts!=='undefined' && echarts.getInstanceByDom(document.querySelector('#referenceMetricsChart'))?.getOption().series[0].data[1]===105")
        assert page.locator('#referenceMetricsRows').count()==1
        assert page.locator('#referenceMetricsChart').evaluate('e=>e.clientWidth>0&&e.clientWidth<=window.innerWidth')
        page.locator('#referenceMetricsClose').click()
        # Exercise the actual AVWAP bot history panel with a deterministic simulated result.
        page.evaluate("""()=>{const e=document.createElement('section');e.id='analytics-fixture';e.dataset.radarBot='AVWAP-3X';e.style.cssText='position:fixed;left:5px;top:60px;width:280px;max-height:700px;overflow:auto;z-index:99999;background:#222';e.innerHTML='<div class="radar-bot-head"><button class="radar-bot-backtest" type="button">Backtest</button><select class="radar-row-tf"><option value="30d">30m</option></select></div>';document.body.append(e);PusulaRadarBacktest.mount(e,async()=>({rows:[{side:'LONG',entryTime:1,exitTime:2,entry:100,exit:103,net:3},{side:'SHORT',entryTime:3,exitTime:4,entry:100,exit:101,net:-1}],frame:'30m',wins:1,net:2,drawdown:1,long:{n:1,net:3},short:{n:1,net:-1},note:'Simülasyon'}));e.querySelector('.radar-bot-backtest').click();e.querySelector('form').requestSubmit();}""")
        page.wait_for_function("echarts.getInstanceByDom(document.querySelector('#analytics-fixture [data-pc-radar-analytics]'))?.getOption().series[0].data[1]===2")
        page.evaluate("document.querySelector('#analytics-fixture').remove()")
        print('PASS ECharts metric dialog and bot P/L renderer',width)
        page.context.close()
    browser.close()
