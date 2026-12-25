"""Separate Darula card and actual paper worker; synthetic fixture tests UI/data contract, not profits."""
import os
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8789/')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for w in (1366,390):
  page=b.new_page(viewport={'width':w,'height':850},is_mobile=w<768,has_touch=w<768,locale='tr-TR',service_workers='block')
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort());page.route_web_socket('**/*',lambda ws:None)
  page.goto(URL);expect(page.locator('#darulaBotCard')).to_have_count(1);expect(page.locator('#hybridBotCard')).to_have_count(1)
  page.locator('#pcMobRadarBtn' if w<768 else '#workspaceRail [data-dock=scan]').click();expect(page.locator('#darulaBody')).not_to_be_visible()
  page.evaluate('''()=>{const old=window.__pcIctHost;window.__darulaRequests=[];window.__pcIctHost=()=>({...old(),curSym:{s:'BTCUSDT.P'},request:async(route,p)=>{window.__darulaRequests.push(route);if(route==='/klines'){const M={'5m':300000,'15m':900000,'1h':3600000,'1d':86400000}[p.interval],a=[];if(!M)throw Error('wrong TF');for(let t=p.startTime;t<=p.endTime&&a.length<p.limit;t+=M){const q=100+Math.sin(t/M/17)*10;a.push([t,q,q+2,q-2,q+.1,100,t+M-1,10000,10,50,5500,0]);}return a;}if(route==='/fundingRate')return[{fundingTime:p.startTime,fundingRate:'0',markPrice:'100'}];throw Error('Unexpected route '+route);}});}''')
  page.locator('#darulaSettings').click();expect(page.locator('#darulaBody')).to_be_visible();assert page.evaluate('window.__darulaRequests.length')==0
  page.locator('#darulaFrom').fill('2024-06-01');page.locator('#darulaTo').fill('2024-06-02');page.locator('#darulaRun').click();expect(page.locator('#darulaResult table')).to_be_visible(timeout=30000);expect(page.locator('#darulaResult tr').first).to_be_visible();expect(page.locator('#darulaExport')).to_be_enabled();assert page.evaluate('window.__darulaRequests.every(x=>["/klines","/fundingRate"].includes(x))')
  page.evaluate("Date.now=()=>Date.UTC(2024,5,1,12,1);window.__darulaRequests=[]")
  page.locator('#darulaForward').click();expect(page.locator('#darulaBadge')).to_have_text('Açık');assert page.evaluate('window.__darulaRequests.length')==0
  page.locator('#darulaStop').click();expect(page.locator('#darulaForward')).to_have_text('Test Et · Devam');page.locator('#darulaForward').click();expect(page.locator('#darulaBadge')).to_have_text('Açık');page.locator('#darulaStop').click();assert page.evaluate('window.__darulaRequests.length')==0
  print('PASS separate Darula radar card, real worker, explicit forward pause',w,flush=True);page.close()
 b.close()
