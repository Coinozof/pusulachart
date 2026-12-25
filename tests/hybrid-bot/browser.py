"""Radar integration: real worker, controlled synthetic fixture only for UI and data-contract tests."""
import os
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8789/')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for w in (1366,390):
  page=b.new_page(viewport={'width':w,'height':850},is_mobile=w<768,has_touch=w<768,locale='tr-TR',service_workers='block')
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
  page.route_web_socket('**/*',lambda ws:None)
  page.goto(URL);expect(page.locator('#hybridBotCard')).to_have_count(1)
  page.locator('#pcMobRadarBtn' if w<768 else '#workspaceRail [data-dock=scan]').click()
  expect(page.locator('#hybridBody')).not_to_be_visible()
  page.evaluate('''()=>{const original=window.__pcIctHost;window.__hybridRequests=[];window.__pcIctHost=()=>({...original(),curSym:{s:'BTCUSDT.P'},request:async(route,p)=>{window.__hybridRequests.push(route);if(route==='/klines'){const H=({'5m':300000,'15m':900000,'30m':1800000,'1h':3600000,'1d':86400000})[p.interval],a=[];for(let t=p.startTime;t<=p.endTime&&a.length<p.limit;t+=H){const q=100+Math.sin(t/H/15)*10;a.push([t,q,q+2,q-2,q+.1,100,t+H-1,10000,10,50,5500,0]);}return a;}if(route==='/fundingRate')return[{fundingTime:p.startTime,fundingRate:'0',markPrice:'100'}];throw Error('Unexpected route '+route);}});}''')
  page.locator('#hybridSettings').click();expect(page.locator('#hybridBody')).to_be_visible();assert page.evaluate('window.__hybridRequests.length')==0
  page.locator('#hybridAlphaFrame').select_option('2h');page.locator('#hybridFrom').fill('2024-06-01');page.locator('#hybridTo').fill('2024-06-02');page.locator('#hybridBody details summary').click();
  for id in ['hybridYnNested','hybridYnAtr','hybridYnAdx','hybridYnStage','hybridYnSpread','hybridSnPerfect']:expect(page.locator('#'+id)).not_to_be_checked()
  page.locator('#hybridYnSpread').check();page.locator('#hybridRun').click();expect(page.locator('#hybridStatus')).to_contain_text('Gerçek tarihsel kotasyon yok');assert page.evaluate('window.__hybridRequests.length')==0;page.locator('#hybridYnSpread').uncheck();page.locator('#hybridYnAtr').check();page.locator('#hybridYnStage').check();page.locator('#hybridSnPerfect').check();
  page.locator('#hybridRun').click();expect(page.locator('#hybridResult table')).to_be_visible(timeout=30000);expect(page.locator('#hybridResult tr')).to_have_count(5);expect(page.locator('#hybridExport')).to_be_enabled();assert page.evaluate('window.__hybridRequests.every(x=>["/klines","/fundingRate"].includes(x))')
  # Exercise both independent engines across the new native 5-minute through weekly grid.
  assert page.locator('#hybridAlphaFrame option').evaluate_all("a=>a.map(x=>x.value)")==['all','5m','15m','30m','1h','2h','4h','6h','1d','1w']
  page.locator('#hybridAlphaFrame').select_option('all');page.locator('#hybridICTModel').select_option('all');page.locator('#hybridRun').click()
  expect(page.locator('#hybridStatus')).to_contain_text('aday',timeout=120000);expect(page.locator('#hybridResult tr')).to_have_count(5)
  page.evaluate("Date.now=()=>Date.UTC(2024,5,1,12,1);window.__hybridRequests=[]")
  page.locator('#hybridForward').click();expect(page.locator('#hybridBadge')).to_have_text('Açık');assert page.evaluate('window.__hybridRequests.length')==0
  page.locator('#hybridStop').click();expect(page.locator('#hybridBadge')).to_have_text('Duraklatıldı');expect(page.locator('#hybridForward')).to_have_text('Test Et · Devam');expect(page.locator('#hybridExport')).to_be_enabled()
  page.locator('#hybridForward').click();expect(page.locator('#hybridBadge')).to_have_text('Açık');page.locator('#hybridStop').click();expect(page.locator('#hybridBadge')).to_have_text('Duraklatıldı');assert page.evaluate('window.__hybridRequests.length')==0
  page.locator('#hybridSettings').click();expect(page.locator('#hybridBody')).not_to_be_visible();print('PASS hybrid independent Radar card, worker, no background requests',w,flush=True);page.close()
 b.close()
