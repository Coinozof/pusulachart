"""Piyasa Nabzı actual top toolbar entry, mobile close-switch and opt-in source access."""
import os,json,time
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8789/')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for w in (1366,390,320):
  page=b.new_page(viewport={'width':w,'height':850},is_mobile=w<768,has_touch=w<768,locale='tr-TR',service_workers='block')
  seen=[]
  def route(r):
   u=r.request.url
   if u.startswith(URL):return r.continue_()
   path=urlsplit(u).path; t=int(time.time()*1000); data=None
   if 'pusula-veri.coinozof.workers.dev/quotes' in u:data={'quotes':[{'symbol':'^VIX','price':15.2,'time':t-3600000},{'symbol':'DX-Y.NYB','price':106,'time':t-3600000},{'symbol':'^TNX','price':4.2,'time':t-3600000},{'symbol':'GC=F','price':3000,'time':t-3600000}]}
   elif 'mempool.space/api/v1/fees/recommended' in u:data={'fastestFee':2}
   elif 'alternative.me' in u:data={'data':[{'timestamp':t//1000,'value':'50'}]}
   elif 'coingecko.com/api/v3/global' in u:data={'data':{'updated_at':t//1000,'market_cap_percentage':{'btc':55,'eth':12},'total_market_cap':{'usd':2000000000000}}}
   elif 'hyperliquid.xyz/info' in u:data=[{'universe':[{'name':'BTC'}]},[{'funding':'0.00005','openInterest':'200','markPx':'100','oraclePx':'99'}]]
   elif 'fapi.binance.com' in u:
    if path.endswith('/premiumIndex') and 'symbol=' in u:data={'symbol':'BTCUSDT','lastFundingRate':'0.0008','time':t}
    elif path.endswith('/fundingInfo'):data=[]
    elif path.endswith('globalLongShortAccountRatio'):data=[{'symbol':'BTCUSDT','longShortRatio':'0.9','timestamp':t}]
    elif path.endswith('topLongShortPositionRatio'):data=[{'symbol':'BTCUSDT','longShortRatio':'1.2','timestamp':t}]
    elif path.endswith('takerlongshortRatio'):data=[{'buyVol':'6','sellVol':'4','timestamp':t}]
    elif path.endswith('openInterestHist'):data=[{'symbol':'BTCUSDT','sumOpenInterest':'100','timestamp':t-86400000},{'symbol':'BTCUSDT','sumOpenInterest':'110','timestamp':t}]
   if data is not None:
    seen.append(u);return r.fulfill(status=200,content_type='application/json',headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'GET,POST,OPTIONS'},body=json.dumps(data))
   return r.abort()
  page.route('**/*',route);page.route_web_socket('**/*',lambda ws:None)
  page.goto(URL);owner='#pcMobTopRight' if w<768 else 'header.top .top-l'
  icon=page.locator(owner+' #pcMarketAnalysisBtn');expect(icon).to_be_visible();expect(icon).to_have_text('')
  panel=page.locator('#pcMarketAnalysisPanel');expect(panel).not_to_be_visible()
  assert not any('alternative.me' in x or 'coingecko.com/api/v3/global' in x for x in seen);seen.clear();icon.click();expect(panel).to_be_visible();expect(panel.locator('#pcPulseStatus')).to_contain_text('güncel ölçüm',timeout=30000);assert any('alternative.me' in x for x in seen);assert any('coingecko.com/api/v3/global' in x for x in seen)
  box=panel.bounding_box();assert box['x']>=0 and box['x']+box['width']<=w+1
  initial=len(seen);panel.locator('#pcPulseRefresh').click();expect(panel.locator('#pcPulseStatus')).to_contain_text('güncel ölçüm',timeout=30000);expect(panel.locator('#pcPulseGlobal')).to_contain_text('Korku / açgözlülük');expect(panel.locator('#pcPulseChangeNote')).to_contain_text('anlamlı değişim yok');assert len(seen)==initial
  panel.locator('[data-pulse-tab="flow"]').click();expect(panel.locator('#pcPulseFlow')).to_contain_text('Taker alış payı')
  assert page.evaluate("typeof window.PusulaFibEvidence==='object'")
  panel.locator('[data-pulse-tab="evidence"]').click();expect(panel.locator('#pcFibEvidenceRun')).to_be_visible()
  initial=len(seen);panel.locator('#pcFibEvidenceRun').click();expect(panel.locator('#pcFibEvidenceStatus')).not_to_have_text('Hesaplanmadı.');assert len(seen)==initial
  panel.locator('[data-pulse-tab="macro"]').click();expect(panel.locator("#pcPulseMacroStatus")).to_contain_text("5 güncel makro ölçüm",timeout=30000);expect(panel.locator("#pcPulseMacro")).to_contain_text("PUSULA_VERI_YAHOO");assert any("pusula-veri.coinozof.workers.dev/quotes" in x for x in seen)
  initial=len(seen);panel.locator('[data-pulse-tab="sources"]').click();expect(panel.locator('[data-pulse-pane="sources"]')).to_contain_text('TradeBobby');expect(panel.locator('#pcPulseHealth')).to_contain_text('pusula-veri.coinozof.workers.dev/quotes');expect(panel.locator('#pcPulseHealth')).to_contain_text('Son istek:');assert len(seen)==initial
  panel.locator('#pcMarketAnalysisClose').click();expect(panel).not_to_be_visible()
  icon.click();expect(panel).to_be_visible();icon.click();expect(panel).not_to_be_visible()
  if w<768:
   icon.click();expect(panel).to_be_visible();page.locator('#pcMobNewsHubBtn').click();expect(panel).not_to_be_visible()
  print('PASS pulse top toolbar, explicit data refresh, tabs and close',w,flush=True);page.close()
 b.close()
