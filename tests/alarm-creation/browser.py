"""Real REV-CZF modal, no linked device, profile enrollment, feedback and server save."""
import os, json
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8894/')
raw=(Path(__file__).resolve().parents[2]/'index.html').read_text()
marker='accountWorkspace.canApplyAutomatically(()=>'
assert raw.count(marker)==1
instrument=raw.replace(marker,"""
window.alarmCreateFixture={
 setup:()=>{pushOrigin='https://pusula-alarm.coinozof.workers.dev';pushConfig={publicKey:'test',enrollmentRequired:true,accountEnrollment:true,serverRevCzfAlarms:revServerVersion,serverPriceCloseAlarms:true,serverIndicatorAlarms:true,sharedAlarms:true};pushTokenSave('');pushChannels={};alarmProfileLinked=false;sharedGroup=null;state.alarms=[];accountSession=null;accountProfile=null;},
 login:()=>{accountSession={handle:'test_alpha',token:'a'.repeat(64)};accountProfile={id:'a'.repeat(32),handle:'test_alpha'};},
 open:(src)=>openTvAlarmModal({src,sym:'BTCUSDT'}),
 uid:()=>state.lib.act.find(x=>x.id==='p_czf_liq_next')?.uid,
 rules:()=>state.alarms,
};
accountWorkspace.canApplyAutomatically(()=>""",1)
def run(browser,width):
 page=browser.new_page(viewport={"width":width,"height":850},is_mobile=width<768,has_touch=width<768,locale="tr-TR",service_workers="block",
  user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 Safari/605.1.15" if width<768 else None)
 # Explicitly deny native permission; account enrollment must still permit durable server save.
 page.add_init_script("Object.defineProperty(Notification,'permission',{get:()=> 'denied'});Notification.requestPermission=()=>Promise.resolve('denied');")
 remote=[]; calls=[]; group='testgroup'; device='a'*64
 def route(r):
  u=r.request.url
  if u.startswith('https://pusula-alarm.coinozof.workers.dev/api/alert-push/'):
   name=u.split('/')[-1]; data=r.request.post_data_json if r.request.method=='POST' else {}
   if r.request.method=='OPTIONS':return r.fulfill(status=204,headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST, GET, OPTIONS'})
   if name.startswith('config'):return r.fulfill(json={'publicKey':'test','enrollmentRequired':True,'accountEnrollment':True,'serverRevCzfAlarms':202612261728,'serverPriceCloseAlarms':True,'serverIndicatorAlarms':True,'sharedAlarms':True},headers={'access-control-allow-origin':'*'})
   if name=='sync':
    calls.append(name)
    assert data.get('account',{}).get('handle')=='test_alpha' or r.request.headers.get('authorization')
    return r.fulfill(json={'token':device,'group':group,'accountLinked':True,'channels':{'push':False,'phone':False},'feedOnline':True,'count':0,'completed':[]},headers={'access-control-allow-origin':'*'})
   if name=='shared-save':
    calls.append(name)
    for x in data['changes']:remote.append({**x['rule'],'rev':1,'fireCount':0,'lastTriggeredAt':0})
   return r.fulfill(json={'group':group,'devices':1,'alarms':remote,'events':[],'cronOnline':True,'feedOnline':True},headers={'access-control-allow-origin':'*'})
  if u==URL:return r.fulfill(body=instrument,content_type='text/html')
  if u.startswith(URL):return r.continue_()
  return r.abort()
 page.route('**/*',route);page.route_web_socket('**/*',lambda ws:None);page.goto(URL)
 page.wait_for_function('!!window.alarmCreateFixture')
 # Choose same built-in as user.
 if width<768:
  page.locator('#pcMobToolsMidBtn').click();page.locator('[data-mtool5="ind"]').click()
 else:page.locator('#openIndModalBtn').click()
 entry=page.locator('#libMain [data-id="p_czf_liq_next"] .lib-nm')
 for label in ('RBB','RBB-CZF','REV-CZF'):
  page.locator('#libQ').fill(label)
  expect(entry).to_have_count(1);expect(entry).to_have_text('RBB')
 entry.click();page.locator('#libClose').click()
 src=page.evaluate("()=>{alarmCreateFixture.setup();return 'pine_sig:'+alarmCreateFixture.uid()+':either'}")
 page.evaluate('(src)=>alarmCreateFixture.open(src)',src)
 expect(page.locator('#tvaSrcSel')).to_have_value(src)
 page.locator('#tvaServerEnabled').check()
 expect(page.locator('#tvaServerWatch')).not_to_be_visible()
 page.locator('#tvaSaveBtn').click()
 expect(page.locator('#tvaSaveFeedback')).to_contain_text('Bulut profiline giriş yap')
 expect(page.locator('#tvAlarmModal')).to_be_visible()
 assert not remote
 page.evaluate('alarmCreateFixture.login()')
 page.locator('#tvaSaveBtn').click()
 expect(page.locator('#tvAlarmModal')).not_to_be_visible()
 expect(page.locator('#alarmSavedFeedback')).to_contain_text('Alarm sunucuya kaydedildi.')
 expect(page.locator('#alarmSavedFeedback')).to_contain_text('Telefon bildirimi henüz bağlı değil')
 assert len(remote)==1 and remote[0]['study']['id']=='rev-czf' and remote[0]['study']['input']['direction']=='either'
 assert 'phone' in remote[0]['channels'] and calls.count('shared-save')==1
 print(f'PASS RBB {width}px: missing profile feedback, hidden irrelevant scope, profile server save and honest unlinked phone status',flush=True)
 page.close()
if __name__=='__main__':
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
  for width in (1366,390):run(browser,width)
  browser.close()
