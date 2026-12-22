"""Real alarm editor, validated futures trades, history and audio on two layouts."""
import os, re, time, json
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8894/')
html=(Path(__file__).resolve().parents[2]/'index.html').read_text()
marker='accountWorkspace.canApplyAutomatically(()=>'
assert html.count(marker)==1
html=html.replace(marker,"""
window.alarmFixture={
 state,openTvAlarmModal,closeSidePanel,
 alarms:()=>state.alarms.map(a=>({id:a.id,sym:a.sym,status:a.status,trigger:a.trigger,fireCount:a.fireCount})),
 history:()=>state.alarmHistory.map(a=>({sym:a.sym,price:a.price,title:a.title})),
 prices:()=>T['BTCUSDT.P']?.price,
 subscribed:()=>[...watchTradeConnections.values()].flatMap(x=>[...x.ids]),
 audio:()=>tvaAudioCtx?.state,
 quote:(sym,price,live)=>{const m=resolveSym(sym);curSym=m;isLoading=false;marketFeedOnline=true;
 const b={o:price,h:price,l:price,c:price,t:Date.now()-1000};updateMarketQuote(m,{bars:[b],price,feed:'bnf'},live);},
 closePrice:(sym)=>{const m=resolveSym(sym),a=state.alarms.find(x=>x.sym===sym&&x.status==='active'),f=ALL_TFS.find(x=>x.k===a.tf),now=Date.now();
 const end=now-100, then=end-f.ms; a.createdAt=then-2000;a.monitorFrom=then-2000;pineAlarmResumeAt=then-3000;
 const row=(t,c,confirmed)=>({t,o:c,h:c,l:c,c,v:1,closeTime:t+f.ms,confirmed});
 runIndicatorAlarms(m,f,[row(then-f.ms,90,true),row(then,110,true),row(end,130,false)]);},
};
"""+marker)
def run(browser,width):
 page=browser.new_page(viewport={'width':width,'height':850},has_touch=width<768,is_mobile=width<768)
 page.add_init_script("""window.fixtureNotes=0;const C=window.AudioContext||window.webkitAudioContext;
 if(C){const old=C.prototype.createOscillator;C.prototype.createOscillator=function(){const node=old.call(this),start=node.start;node.start=function(...args){window.fixtureNotes++;return start.apply(this,args)};return node;};}""")
 errors=[]
 page.on('pageerror',lambda err:errors.append(str(err)))
 page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
 page.route(re.compile('^'+re.escape(URL)+r'(?:\?.*)?$'),lambda r:r.fulfill(status=200,content_type='text/html; charset=utf-8',body=html))
 sockets={}
 def route(ws):
  topic=ws.url.partition('?streams=')[2]
  for name in topic.split('/'):
   if re.fullmatch(r'[a-z_0-9]+@(aggTrade|trade)',name):sockets.setdefault(name,[]).append(ws)
 page.route_web_socket('**/*',route)
 page.goto(URL,wait_until='domcontentloaded')
 page.wait_for_function('!!window.alarmFixture')
 page.evaluate("""()=>{alarmFixture.state.alarms=[];alarmFixture.state.alarmHistory=[];alarmFixture.state.set.alarmSound=true;alarmFixture.closeSidePanel();}""")
 def save(sym,trigger='once'):
  page.evaluate("""({sym,trigger})=>{alarmFixture.openTvAlarmModal({sym,src:'price',op:'crossing_up',val1:100});
   document.querySelectorAll('#tvaTrigGrid .tva-trig-btn').forEach(x=>x.classList.toggle('on',x.dataset.tvatrig===trigger));
   document.querySelector('#tvaNotifSound').checked=true; document.querySelector('#tvaNotifHook').checked=false;
   document.querySelector('#tvaSoundDur').value='1';}""",{'sym':sym,'trigger':trigger})
  page.locator('#tvaSaveBtn').click(force=True)
  page.wait_for_function('(sym)=>alarmFixture.alarms().some(a=>a.sym===sym)',arg=sym)
  page.wait_for_function("alarmFixture.audio()==='running'")
 def send(topic,price,seq,venue,age=0):
  symbol,kind=topic.split('@')
  sockets[topic][-1].send(json.dumps({'stream':topic,'data':{'s':symbol.upper(),'e':kind,'p':str(price),'T':int(time.time()*1000)-age,'t' if kind=='trade' else 'a':seq,'st':venue}}))
 # A futures alarm outside the watchlist subscribes even when the panel is closed.
 save('BTCUSDT.P')
 page.wait_for_function("alarmFixture.subscribed().includes('BTCUSDT')")
 base=page.evaluate('alarmFixture.prices()')
 send('btcusdt@aggTrade',95,10,1);page.wait_for_timeout(150)
 send('btcusdt@aggTrade',105,11,2);page.wait_for_timeout(150) # wrong venue
 send('btcusdt@aggTrade',105,9,1);page.wait_for_timeout(150) # stale sequence
 assert len(page.evaluate('alarmFixture.history()'))==0
 send('btcusdt@aggTrade',105,11,1)
 page.wait_for_function("alarmFixture.history().some(x=>x.sym==='BTCUSDT.P'&&x.price===105)")
 page.wait_for_function('window.fixtureNotes>0')
 assert page.evaluate('alarmFixture.alarms()[0].status')=='done'
 assert page.evaluate('alarmFixture.prices()')==base # no display candle/T contamination
 notes=page.evaluate('window.fixtureNotes')
 # Fallback fresh chart quotes are also evaluated when there are no trade messages.
 save('ETHUSDT.P')
 page.evaluate("alarmFixture.quote('ETHUSDT.P',90,false)")
 page.evaluate("alarmFixture.quote('ETHUSDT.P',99.8,true)")
 page.evaluate("alarmFixture.quote('ETHUSDT.P',100.2,true)")
 page.wait_for_function("alarmFixture.history().some(x=>x.sym==='ETHUSDT.P'&&x.price===100.2)")
 page.wait_for_function('(n)=>window.fixtureNotes>n',arg=notes)
 # Local close-only price alarm uses the configured candle close, not the open bar.
 save('SOLUSDT.P','bar_close')
 page.evaluate("alarmFixture.closePrice('SOLUSDT.P')")
 page.wait_for_function("alarmFixture.history().some(x=>x.sym==='SOLUSDT.P'&&x.price===110)")
 assert all(a['status']=='done' if a['sym']!='SOLUSDT.P' else a['fireCount']==1 for a in page.evaluate('alarmFixture.alarms()'))
 assert not any('watchAlarm' in e or 'priceCloseMonitor' in e or 'checkPriceAlarms' in e for e in errors),errors
 print(f'{width}px alarm creation → live trade/quote/close → history + WebAudio verified')
 page.close()
if __name__=='__main__':
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
  for w in (1366,390):run(b,w)
