"""RBB display: actual Radar, Test Et, Excel, alarm editor/history. Local synthetic records only."""
import os, re, sys
from urllib.parse import urlsplit
from zipfile import ZipFile
from xml.etree import ElementTree as ET
from playwright.sync_api import sync_playwright, expect
url=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8789/')
assert urlsplit(url).hostname in ('127.0.0.1','localhost','::1')
old=re.compile(r'\b(?:LONG|SHORT|LO|SH|L-EKLE|S-EKLE)\b',re.I)
fixture="""window.rbbFixture={state,openTvAlarmModal,renderAlarmHistory,renderAlarms,
 prepare(){
  const t=Date.now()-600000;
  const seed={source:'ai_sim',runDevice:'desktop',researchPaper:true,sym:'BTCUSDT.P',tf:'30d',quote:'USDT',entryAt:t-600000,
   t,exitAt:t,status:'closed',entry:100,exit:101,qty:1,value:100,reason:'closed',pnl:1,initialQty:1};
  state.journal=[['REV-CZF','LONG'],['RBB-CZF','SHORT'],['ICT BOT','LONG'],['RBB · VWAP','SHORT']].map(([botTag,side],i)=>
    ({...seed,id:'old:'+i,botTag,side,reasonDetail:side+' sinyali',note:i?'':'Özel LONG notu'}));
  return JSON.stringify(state.journal);
 },
 oldNotices(){
  state.alarms=[{id:'old',src:'pine_sig:detached:either',serverStudy:{id:'rev-czf'},message:'{{signal}} | {{ticker}}',name:'LONG veya SHORT (tek alarm)',srcLabel:'LONG veya SHORT (tek alarm)'}];
  const seed={sym:'BTCUSDT.P',tf:'30d',t:Date.now(),price:100};
  state.alarmHistory=[{...seed,eventId:'old:1:99',group:'indicator',title:'LONG veya SHORT (tek alarm)',msg:'SHORT | BTCUSDT.P'},
   {...seed,eventId:'research:rev:legacy',group:'bot',title:'REV-CZF · İşlem açıldı',msg:'BTCUSDT.P LONG · L-EKLE'},
   {...seed,eventId:'other',group:'bot',title:'RBB · VWAP',msg:'SHORT'},
   {...seed,eventId:'mine',group:'price',title:'LONG',msg:'Özel LONG'}];
  renderAlarmHistory();
  return state.alarmHistory[0].msg;
 }
};
"""
def check(browser,w):
 mobile=w<768
 page=browser.new_page(viewport={'width':w,'height':880},has_touch=mobile,is_mobile=mobile,locale='tr-TR',service_workers='block')
 page.set_default_timeout(20000)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 def route(req):
  if not req.request.url.startswith(url) or req.request.method!='GET':return req.abort()
  if req.request.resource_type=='document':
   res=req.fetch()
   marker='accountWorkspace.canApplyAutomatically(()=>'
   assert res.text().count(marker)==1
   return req.fulfill(response=res,body=res.text().replace(marker,fixture+marker))
  req.continue_()
 page.route('**/*',route);page.route_web_socket('**/*',lambda ws:None)
 page.goto(url+'?mobile-ring=1&botCardV3=preview',wait_until='domcontentloaded')
 page.wait_for_function("window.rbbFixture&&document.querySelector('#revBotCard .pc-premium-metrics')")
 def hit(el):
  if isinstance(el,str):el=page.locator(el)
  (el.tap if mobile else el.click)()
 def wheel(name,button):
  hit('#pcMobRingLaunch')
  hit('#pcMobRingDialog [data-ring-group='+name+']')
  hit('#pcMobRingDialog '+button)
 before=page.evaluate('rbbFixture.prepare()')
 if mobile:wheel('trade','[data-ring-action=trade-journal]')
 else:hit('#btnJournal');hit('[data-j-view=backtest]')
 rows=page.locator('#j-list tbody tr')
 expect(rows).to_have_count(4)
 def cells():
  return rows.evaluate_all("es=>es.map(r=>[r.cells[0].textContent.trim(),r.cells[3].textContent.trim()])")
 assert cells()==[['RBB','AL'],['RBB','SAT'],['ICT BOT','LONG'],['RBB · VWAP','SHORT']],cells()
 direction=page.locator('#j-list [data-jflt=side]')
 scan=page.locator('#j-list [data-jflt=scan]')
 direction.select_option(label='AL')
 expect(rows).to_have_count(2)
 assert cells()==[['RBB','AL'],['ICT BOT','LONG']]
 scan.select_option('ICT BOT')
 expect(rows).to_have_count(1)
 expect(direction.locator('option:checked')).to_have_text('LONG')
 scan.select_option('RBB')
 expect(direction.locator('option:checked')).to_have_text('AL')
 expect(rows.first.locator('td').nth(4)).to_have_attribute('title','AL sinyali')
 expect(rows.first).to_contain_text('Özel LONG notu')
 direction.select_option(label='SAT')
 expect(rows).to_have_count(1);assert cells()==[['RBB','SAT']]
 with page.expect_download() as dl:hit('#j-export-xlsx')
 with ZipFile(dl.value.path()) as book:
  sheet=ET.fromstring(book.read('xl/worksheets/sheet1.xml'))
  h,d=[[''.join(c.itertext()) for c in r] for r in sheet.findall('.//{*}row')]
  assert d[h.index('Yön')]=='SAT'
 assert page.evaluate('JSON.stringify(rbbFixture.state.journal)')==before
 if mobile:wheel('radar','.ring-center')
 else:hit('#workspaceRail [data-dock=scan]')
 hit('#revSettings')
 card=page.locator('#revBotCard')
 hit(card.get_by_role('button',name='KURALLAR',exact=True))
 expect(card).to_contain_text('AL GİRİŞ 1');expect(card).to_contain_text('SAT GİRİŞ 1')
 assert not old.search(card.inner_text()),card.inner_text()
 for cls,side in [('long','AL'),('short','SAT')]:
  metric=card.locator('.pc-premium-'+cls)
  expect(metric.locator('.pc-premium-label')).to_have_text('AÇIK '+side)
  measured=metric.evaluate("""e=>[e,...e.querySelectorAll('.pc-premium-label,.pc-premium-val')].map(x=>[x.textContent,x.clientWidth,x.scrollWidth])""")
  print('metric',w,measured,flush=True)
  assert all(a>=b-1 for _,a,b in measured),measured
 raw=page.evaluate('rbbFixture.oldNotices()')
 assert raw=='SHORT | BTCUSDT.P'
 assert page.locator('#alarmCenterHistory .tva-log-msg').all_text_contents()==['SAT | BTCUSDT.P','BTCUSDT.P AL · AL-EKLE','SHORT','Özel LONG']
 assert 'AL veya SAT' in page.locator('#alarmCenterHistory .tva-log-row').first.get_attribute('title')
 page.evaluate("""()=>{rbbFixture.state.alarms=[];rbbFixture.openTvAlarmModal({src:'pine_sig:lib@p_czf_liq_next:either',sym:'BTCUSDT'})}""")
 src=page.locator('#tvaSrcSel')
 expect(src.locator('option:checked')).to_have_text('AL veya SAT (tek alarm)')
 assert not old.search(src.text_content())
 for key,side in [('buy','AL'),('sell','SAT')]:
  src.select_option('pine_sig:lib@p_czf_liq_next:'+key)
  expect(src.locator('option:checked')).to_have_text(side)
  expect(page.locator('#tvaDescIn')).to_have_value(side+' | {{ticker}} | {{interval}} | Kapanış: {{close}}')
 assert not errors,errors
 print('PASS',w,'mixed Test Et, filter, notes, XLSX, card rules, direction headers, legacy notifications and alarm editor',flush=True)
 page.close()
with sync_playwright() as pw:
 b=pw.webkit.launch() if os.getenv('PUSULA_BROWSER_ENGINE')=='webkit' else pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for w in map(int,sys.argv[1:] or (1366,320,390,430)):check(b,w)
 b.close()
