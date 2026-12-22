"""Two independent signed-in browser profiles, real alarm editor and cloud transfer."""
import os, re, secrets, sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'accounts'))
from browser import URL,authenticate,open_profile
HTML=(Path(__file__).resolve().parents[2]/'index.html').read_text()
HTML=HTML.replace('accountWorkspace.canApplyAutomatically(()=>','''window.relayFixture={state,openTvAlarmModal,checkPriceAlarms,fireTvAlarm,saveState,account:()=>accountWorkspace.signedWorkspace()};
accountWorkspace.canApplyAutomatically(()=>''')
HTML=HTML.replace('  function mountCzfMtfAlerts(row,button){','  window.relayCzf=notifyCzfMtfTrade;\n  function mountCzfMtfAlerts(row,button){')
HTML=HTML.replace('  function broadcastAllDevicesAlarm(', '  window.relayRadar=notifySavedRadarSettings;\n  function broadcastAllDevicesAlarm(')
def make(browser,opts):
    page=browser.new_page(**opts,locale='tr-TR');page.set_default_timeout(18000)
    page.add_init_script('''window.relaySounds=0;const C=window.AudioContext||window.webkitAudioContext;if(C){const orig=C.prototype.createOscillator;C.prototype.createOscillator=function(){const n=orig.call(this),f=n.start;n.start=function(...a){window.relaySounds++;return f.apply(this,a)};return n;};}''')
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
    page.route_web_socket('**/*',lambda ws:None)
    page.route(re.compile(r'^'+re.escape(URL)+r'(?:\?.*)?$'),lambda r:r.fulfill(status=200,content_type='text/html; charset=utf-8',body=HTML))
    return page

def front(p):
    p.bring_to_front();p.wait_for_function('!document.hidden');p.mouse.click(5,5)

def sync(p,predicate):
    p.wait_for_function(predicate,timeout=30000)
    p.wait_for_function('!accountWorkspace.dirty()',timeout=30000)

def alarm(p,sym):
    front(p)
    p.evaluate('''sym=>{relayFixture.openTvAlarmModal({sym,src:'price',op:'crossing_up',val1:100});
    document.querySelectorAll('#tvaTrigGrid .tva-trig-btn').forEach(x=>x.classList.toggle('on',x.dataset.tvatrig==='once'));
    document.querySelector('#tvaNotifSound').checked=true;document.querySelector('#tvaNotifHook').checked=false;document.querySelector('#tvaSoundDur').value='1';}''',sym)
    p.locator('#tvaSaveBtn').click(force=True)
    p.wait_for_function('sym=>relayFixture.state.alarms.some(a=>a.sym===sym&&a.status==="active")',arg=sym)
    sync(p,'true')

def trigger_and_receive(source,dest,sym):
    front(source)
    before=source.evaluate('relaySounds')
    remote=dest.evaluate('relaySounds')
    source.evaluate('sym=>{relayFixture.checkPriceAlarms(sym,90,95,"trade",true);relayFixture.checkPriceAlarms(sym,95,105,"trade",true);}',sym)
    source.wait_for_function('(n)=>relaySounds>n',arg=before,timeout=15000)
    sync(source,'true');front(dest)
    dest.wait_for_function('sym=>relayFixture.state.alarmHistory.some(a=>a.sym===sym&&a.price===105)',arg=sym,timeout=30000)
    dest.wait_for_function('(n)=>relaySounds>n',arg=remote,timeout=30000)
    print('PASS cross-device price alarm',sym,flush=True)

def bot_event(source,dest,key):
    front(source);n=dest.evaluate('relaySounds');local=source.evaluate('relaySounds')
    if key=='czf':
        source.evaluate('''()=>{relayFixture.state.czfMtfNotify={entry:true,exit:true,sound:true};relayFixture.saveState();relayCzf({id:'cross_czf',botTag:'CZF MTF',source:'ai_sim_mobile',status:'open',sym:'SOLUSDT.P',side:'LONG',entry:100,entryAt:Date.now(),tf:'4s',czfMtfEntryRule:'signal'},'entry')}''')
    else:
        source.evaluate('''()=>relayRadar({eventId:'cross_avwap_exit',simulated:true,sym:'LINKUSDT.P',title:'AVWAP-3XG Test Et',body:'Demo kapanış'}, {sound:true,pop:true,tone:'double',dur:1,routes:[]},'30d',105)''')
    source.wait_for_function('(n)=>relaySounds>n',arg=local);sync(source,'true');front(dest)
    dest.wait_for_function('(n)=>relaySounds>n',arg=n,timeout=30000)
    print('PASS cross-device bot alarm',key,flush=True)

def study_event(source,dest):
    front(source);n=dest.evaluate('relaySounds');local=source.evaluate('relaySounds')
    # Exercise the actual confirmed-study event delivery entry point after the separately tested signal evaluator.
    source.evaluate('''()=>{const a={id:'al_test_study',sym:'ADAUSDT.P',tf:'30d',src:'ind:rsi',srcLabel:'RSI',op:'crossing_up',status:'active',trigger:'once',name:'RSI test',val1:50,val2:50,message:'RSI kapanış',createdAt:Date.now(),openEnded:true,notify:{sound:true,pop:true,desktop:false,hook:false,tone:'double',dur:1}};relayFixture.state.alarms.push(a);relayFixture.fireTvAlarm(a,55,{deliveryPrice:105,eventId:'cross_rsi_close',eventTime:Date.now()});}''')
    source.wait_for_function('(n)=>relaySounds>n',arg=local);sync(source,'true');front(dest)
    dest.wait_for_function('(n)=>relaySounds>n',arg=n,timeout=30000)
    dest.wait_for_function("relayFixture.state.alarmHistory.some(a=>a.eventId==='cross_rsi_close')",timeout=30000)
    print('PASS cross-device confirmed indicator alarm',flush=True)

if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
        desktop=make(b,{'viewport':{'width':1366,'height':850}});desktop.goto(URL);open_profile(desktop)
        desktop.on('dialog',lambda d:d.accept());handle='alarm_'+secrets.token_hex(5);password=secrets.token_urlsafe(24)
        authenticate(desktop,handle,password,True)
        with desktop.expect_navigation(wait_until='domcontentloaded'):desktop.click('[data-cloud-sync=seed]')
        desktop.wait_for_function('relayFixture.account()')
        phone=make(b,pw.devices['iPhone 13']);phone.goto(URL+'?hesap=giris');phone.fill('[name=handle]',handle);phone.fill('#accountLoginPassword',password)
        with phone.expect_navigation(wait_until='domcontentloaded'):phone.tap('[data-account-form=login] button[type=submit]')
        phone.wait_for_function('relayFixture.account()')
        alarm(phone,'ETHUSDT.P');front(desktop);desktop.wait_for_function('relayFixture.state.alarms.some(a=>a.sym==="ETHUSDT.P")',timeout=30000);trigger_and_receive(desktop,phone,'ETHUSDT.P')
        alarm(desktop,'BTCUSDT.P');front(phone);phone.wait_for_function('relayFixture.state.alarms.some(a=>a.sym==="BTCUSDT.P")',timeout=30000);trigger_and_receive(phone,desktop,'BTCUSDT.P')
        study_event(phone,desktop)
        bot_event(phone,desktop,'czf');bot_event(desktop,phone,'avwap')
        for p in (desktop,phone):expect(p.locator('#scBotRows [data-radar-bot]')).to_have_count(2)
        b.close()
