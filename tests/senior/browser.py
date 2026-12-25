"""Synthetic UI/worker contract only. Real historical research metrics are static and labeled."""
import os
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8789/')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for w in (1366,390):
  page=b.new_page(viewport={'width':w,'height':850},is_mobile=w<768,has_touch=w<768,locale='tr-TR',service_workers='block')
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort());page.route_web_socket('**/*',lambda ws:None)
  page.add_init_script("""if(!sessionStorage.getItem('fixture-start')){localStorage.setItem('pc-ict-senior-paper-ICT-SENIOR-20261225-V1-settings',JSON.stringify({mode:'validated',minScore:0}));sessionStorage.setItem('fixture-start','1');}""")
  page.goto(URL,wait_until='domcontentloaded');expect(page.locator('#seniorBotCard')).to_have_count(1);expect(page.locator('#hybridBotCard')).to_have_count(1)
  page.locator('#pcMobRadarBtn' if w<768 else '#workspaceRail [data-dock=scan]').click()
  page.evaluate('''()=>{const old=window.__pcIctHost;window.__seniorRequests=[];window.__seniorClock=Date.UTC(2024,5,1,12,0);Date.now=()=>window.__seniorClock;window.__pcIctHost=()=>({...old(),request:async(route,p)=>{window.__seniorRequests.push(route);if(route==='/klines'){const M={'5m':300000,'15m':900000,'2h':7200000}[p.interval];if(!M)throw Error('wrong TF');const a=[];for(let t=p.startTime;t<=p.endTime&&a.length<p.limit;t+=M){const q=100+Math.sin(t/M/17)*10;a.push([t,q,q+2,q-2,q+.1,100,t+M-1,10000,10,50,5500,0]);}return a;}if(route==='/fundingRate')return[];throw Error('Unexpected '+route);}});}''')
  page.locator('#seniorSettings').click();expect(page.locator('#seniorBody')).to_be_visible();assert page.evaluate('window.__seniorRequests.length')==0
  assert page.locator('#seniorMode').evaluate('e=>PusulaBotTime.get(e)')=='validated';assert page.locator('#seniorMode option[value=validated]').count()==0;page.locator('#seniorCash').fill('1500');page.locator('#seniorRisk').fill('0.5');page.locator('#seniorReport').click();expect(page.locator('#seniorResults table')).to_be_visible();expect(page.locator('#seniorResearch')).to_contain_text('%2 hedefi karşılanmadı')
  page.locator('#seniorStart').click();expect(page.locator('#seniorBadge')).to_have_text('Açık');expect(page.locator('#seniorCash')).to_be_disabled()
  expect(page.locator('#seniorPulse')).to_contain_text('20/20',timeout=120000);expect(page.locator('#seniorWatch')).to_contain_text('12s')
  expect(page.locator('#seniorStatus')).to_contain_text('yeni işlem adayı',timeout=120000)
  assert '5dk' not in page.locator('#seniorWatch tr td:first-child').all_text_contents()
  page.locator('#seniorStop').click();expect(page.locator('#seniorBadge')).to_have_text('Kapalı')
  assert page.evaluate('JSON.parse(localStorage.getItem("pc-ict-senior-paper-ICT-SENIOR-20261225-V1")).state.settings.initial')==1500
  assert page.evaluate('window.__seniorRequests.length>0&&window.__seniorRequests.every(x=>["/klines","/fundingRate"].includes(x))')
  page.locator('#seniorNew').click();expect(page.locator('#seniorCash')).to_be_enabled()
  page.locator('#seniorMode').select_option('all');expect(page.locator('#seniorMinScore')).to_have_value('65')
  if w==1366:
   page.locator('#seniorStart').click();expect(page.locator('#seniorPulse')).to_contain_text('20/20',timeout=120000)
   expect(page.locator('#seniorWatch')).to_contain_text('20/20')
   expect(page.locator('#seniorStatus')).to_contain_text('yeni işlem adayı',timeout=120000)
   assert page.evaluate('JSON.parse(localStorage.getItem("pc-ict-senior-paper-ICT-SENIOR-20261225-V1")).state.settings.mode')=='all'
   page.locator('#seniorStop').click()
  print('PASS Senior paper card, actual worker, all tested source calls read-only',w,flush=True);page.close()
 b.close()
