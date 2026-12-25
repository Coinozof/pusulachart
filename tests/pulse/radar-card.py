"""AI Modu through the actual Radar button; shared observed data, no new requests."""
import os,json,time,re
from urllib.parse import urlsplit,parse_qs
from playwright.sync_api import sync_playwright,expect

URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8789/')
ENGINE=os.getenv('PUSULA_BROWSER_ENGINE','chromium')
WIDTHS=[int(w) for w in os.getenv('PUSULA_TEST_WIDTHS','1366,390,320').split(',')]
with sync_playwright() as p:
  b=p.webkit.launch() if ENGINE=='webkit' else p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
  for w in WIDTHS:
    mobile=w<768
    page=b.new_page(viewport={'width':w,'height':850},is_mobile=mobile,has_touch=mobile,locale='tr-TR',service_workers='block')
    seen=[]
    allow_funding=os.getenv('PUSULA_TEST_NO_FUNDING')!='1'
    allow_candles=os.getenv('PUSULA_TEST_BTC_CANDLES')=='1'
    def route(r):
      u=r.request.url
      if u.startswith(URL):return r.continue_()
      path=urlsplit(u).path;t=int(time.time()*1000);data=None
      if allow_candles and path.endswith('/klines') and 'symbol=BTCUSDT&' in u:
        q=parse_qs(urlsplit(u).query);interval=q.get('interval',['1d'])[0];step=int(interval[:-1])*{'m':60000,'h':3600000,'d':86400000,'w':604800000,'M':2592000000}[interval[-1]]
        edge=int(q.get('endTime',[t])[0])//step*step
        data=[[edge-step*(32-i),str(100+i),str(103+i),str(99+i),str(102+i),'100',edge-step*(31-i)-1,'20000',10,'55','10000',0] for i in range(32)]
      elif 'pusula-veri.coinozof.workers.dev/quotes' in u:data={'quotes':[{'symbol':'^VIX','price':15.2,'time':t-3600000},{'symbol':'DX-Y.NYB','price':106,'time':t-3600000},{'symbol':'^TNX','price':4.2,'time':t-3600000},{'symbol':'GC=F','price':3000,'time':t-3600000}]}
      elif 'mempool.space/api/v1/fees/recommended' in u:data={'fastestFee':2}
      elif 'alternative.me' in u:data={'data':[{'timestamp':t//1000,'value':'50'}]}
      elif 'coingecko.com/api/v3/global' in u:data={'data':{'updated_at':t//1000,'market_cap_percentage':{'btc':55,'eth':12},'total_market_cap':{'usd':2000000000000}}}
      elif 'hyperliquid.xyz/info' in u:data=[{'universe':[{'name':'BTC'}]},[{'funding':'0.00005','openInterest':'200','markPx':'100','oraclePx':'99'}]]
      elif 'fapi.binance.com' in u:
        if path.endswith('/premiumIndex') and 'symbol=' in u:data={'symbol':'BTCUSDT','lastFundingRate':'0.0008','time':t}
        elif path.endswith('/premiumIndex') and allow_funding:data=[{'symbol':sym,'lastFundingRate':rate,'time':stamp,'markPrice':'100'} for sym,rate,stamp in [('BTCUSDT','0.0008',t),('ETHUSDT','-0.0008',t),('SOLUSDT','0',t),('STALEUSDT','0.1',t-180000)]]
        elif path.endswith('/fundingInfo'):data=[]
        elif path.endswith('globalLongShortAccountRatio'):data=[{'symbol':'BTCUSDT','longShortRatio':'0.9','timestamp':t}]
        elif path.endswith('topLongShortPositionRatio'):data=[{'symbol':'BTCUSDT','longShortRatio':'1.2','timestamp':t}]
        elif path.endswith('takerlongshortRatio'):data=[{'buyVol':'6','sellVol':'4','timestamp':t}]
        elif path.endswith('openInterestHist'):data=[{'symbol':'BTCUSDT','sumOpenInterest':'100','timestamp':t-86400000},{'symbol':'BTCUSDT','sumOpenInterest':'110','timestamp':t}]
      if data is not None:
        seen.append(u)
        return r.fulfill(status=200,content_type='application/json',headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'GET,POST,OPTIONS'},body=json.dumps(data))
      return r.abort()
    page.route('**/*',route)
    if ENGINE=='chromium':page.route_web_socket('**/*',lambda ws:None)
    page.goto(URL,wait_until='domcontentloaded')
    action=lambda e:e.tap() if mobile else e.click()
    radar=page.locator('#pcMobRadarBtn' if mobile else '#workspaceRail [data-dock=scan]')
    card=page.locator('#pcRadarAiCard');gear=card.locator('#pcRadarAiSettings');detail=card.locator('#pcRadarAiDetails');chart=card.locator('#pcRadarAiChart')
    action(radar);expect(card).to_be_visible()
    expect(gear).to_have_text('Ayarlar');expect(gear).to_have_attribute('aria-expanded','false');expect(detail).not_to_be_visible()
    def geometry():
      box=card.bounding_box();settings=gear.bounding_box();graph=chart.bounding_box()
      assert box['x']>=-1 and box['x']+box['width']<=w+1
      assert graph['x']<settings['x'] and settings['x']+settings['width']<=box['x']+box['width']+1
      assert box['height']<90,box
      assert card.evaluate('(e)=>e.scrollWidth<=e.clientWidth+1')
      assert page.locator('#scBotRows .pc-summary-card').count()==12
    geometry()
    if allow_funding:
      expect(chart).to_have_attribute('data-kind','funding',timeout=30000)
      expect(chart).to_have_attribute('aria-label',re.compile('3 parite'))
      assert chart.locator('span').count()==3
      assert all(abs(v-100/3)<0.01 for v in chart.locator('span').evaluate_all("els=>els.map(e=>parseFloat(e.style.width))"))
    elif allow_candles:
      expect(chart).to_have_attribute('data-kind','btc',timeout=30000)
      expect(chart).to_have_attribute('aria-label',re.compile('BTCUSDT.*24 kapanış'))
      assert len(chart.locator('polyline').get_attribute('points').split(' '))==24
    else:
      expect(chart).to_have_attribute('data-kind','waiting');expect(chart).to_have_text('Bekleniyor')
    assert not any('alternative.me' in x or 'coingecko.com/api/v3/global' in x for x in seen)
    initial=len(seen);action(gear);expect(detail).to_be_visible();expect(gear).to_have_attribute('aria-expanded','true')
    expect(detail.locator('h3')).to_have_text('Kurallar ve çalışma biçimi')
    expect(detail.locator('.pc-pulse-row')).to_have_count(19)
    expect(detail.locator('#pcRadarAiGlobal .pc-pulse-row').first).to_contain_text('ALTERNATIVE_ME')
    expect(detail.locator('#pcRadarAiGlobal .pc-pulse-row strong').first).to_have_text('—')
    assert len(seen)==initial
    action(gear);expect(detail).not_to_be_visible();assert len(seen)==initial
    geometry()
    # Explicit shortcut uses exactly the same Pulse panel and its refresh lifecycle.
    action(gear);action(detail.locator('#pcRadarAiOpenPulse'))
    panel=page.locator('#pcMarketAnalysisPanel');expect(panel).to_be_visible()
    expect(panel.locator('#pcPulseStatus')).to_contain_text('güncel ölçüm',timeout=30000)
    assert any('alternative.me' in x for x in seen)
    expect(detail.locator('#pcRadarAiGlobal .pc-pulse-row strong').first).to_have_text('50/100')
    expect(detail.locator('#pcRadarAiGlobal .pc-pulse-row').nth(1)).to_contain_text('55%')
    action(panel.locator('[data-pulse-tab=macro]'))
    expect(panel.locator('#pcPulseMacroStatus')).to_contain_text('5 güncel makro ölçüm',timeout=30000)
    expect(detail.locator('#pcRadarAiMacro .pc-pulse-row').first).to_contain_text('15,2')
    action(panel.locator('#pcMarketAnalysisClose'));expect(panel).not_to_be_visible()
    # The toolbar panel and existing theme controls are preserved.
    if not card.is_visible():action(radar)
    if detail.is_visible():action(gear)
    page.evaluate("openChartSetModal('themes')")
    action(page.get_by_role('button',name='Tam Şeffaf',exact=True))
    action(page.locator('#chartSetDone'))
    if not card.is_visible():action(radar)
    expect(card).to_be_visible();geometry();expect(page.locator('html')).to_have_attribute('data-pc-neutral','clear')
    action(gear);expect(detail).to_be_visible()
    assert detail.evaluate('(e)=>e.scrollWidth<=e.clientWidth+1')
    print('PASS AI Modu real Radar, chart, read-only settings, shared metrics and clear theme',ENGINE,w,flush=True)
    page.close()
  b.close()
