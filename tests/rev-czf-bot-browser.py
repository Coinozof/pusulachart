"""New independent REV-CZF motor and card; no remote traffic or real orders."""
import os
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8789/')
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for w in [1366,390]:
  page=browser.new_page(viewport={'width':w,'height':900},is_mobile=w<768,has_touch=w<768,locale='tr-TR',service_workers='block',accept_downloads=True); errors=[]
  page.on('pageerror',lambda e: errors.append(str(e)))
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith((URL,'blob:')) else r.abort());page.route_web_socket('**/*',lambda ws:None)
  page.add_init_script('Date.now=()=>Date.UTC(2026,5,1,12,1,1)')
  page.goto(URL+'?botCardV3=preview',wait_until='domcontentloaded')
  page.wait_for_function("document.querySelectorAll('#scBotRows .pc-premium-card').length===14",timeout=30000)
  page.evaluate("""()=>{const old=window.__pcIctHost;window.__pcIctHost=()=>({...old(),curSym:{s:'BTCUSDT.P'},syms:[{s:'BTCUSDT.P',ex:'bnf'}],favLists:[],request:async(route,q)=>{if(route==='/fundingRate'){await new Promise(r=>setTimeout(r,250));return [{symbol:q.symbol,fundingTime:q.startTime,fundingRate:'0.0001',markPrice:''}];}if(route==='/markPriceKlines'){const u=q.interval==='8h'?8*3600000:q.interval==='1m'?60000:window.PusulaBotScope.frameMs(q.interval);return [[q.startTime,100,101,99,100,0,q.startTime+u-1]];}if(route==='/klines'){const u=window.PusulaBotScope.frameMs(q.interval),n=Math.min(q.limit,Math.floor((q.endTime-q.startTime)/u)+1);return Array.from({length:n},(_,i)=>{const t=q.startTime+i*u,x=100+Math.sin(t/u/13)*4;return [t,x,x+1,x-1,x+.1,100,t+u-1,10000,10,50,5000,0]});}throw Error('Unexpected route '+route);}})}""")
  page.locator('#pcMobRadarBtn' if w<768 else '#workspaceRail [data-dock=scan]').click();page.locator('#revSettings').click()
  card=page.locator('[data-unified-bot=rev]');expect(card).to_be_visible()
  panel=page.locator('#revBotCard');expect(panel.locator('.radar-bot-name')).to_have_text('RBB Bot');expect(panel.locator('[data-summary-action=market-close]')).to_have_count(1)
  assert panel.locator('[data-summary-action=market-close]').evaluate("e=>e.nextElementSibling.dataset.summaryAction==='pairs'")
  page.wait_for_function("!!document.querySelector('#chartBotOrb-rev')")
  # The Radar alarm opens inside the mobile/desktop card without needing a visible chart orb.
  alarm=card.get_by_role('button',name='ALARM',exact=True)
  expect(alarm).to_be_enabled()
  alarm.click()
  prefs=card.locator('[data-research-alarm=rev]')
  expect(prefs).to_be_visible()
  enabled=prefs.locator('[data-alarm-option=enabled]')
  expect(enabled).not_to_be_checked()
  page.evaluate("window.__pcRelayResearchBotEvent=(e,c)=>{(window.revAlertEvents??=[]).push(e);};window.__pcIctHost=(()=>{const h=window.__pcIctHost;return ()=>({...h(),requestBotPermission:()=>{}})})()")
  enabled.check()
  expect(prefs.locator('[data-alarm-save]')).to_have_text('Alarm tercihleri kaydedildi.')
  assert page.evaluate("JSON.parse(localStorage.getItem('pusula_chart_other_bots_v1')).rev.alarmPrefs.enabled")
  page.evaluate("window.__pcResearchAlarmEvents('rev',[{id:'rev-alarm-fixture',kind:'entry',time:Date.now(),side:1,sym:'BTCUSDT.P',price:100,tf:'1G',bot:'REV-CZF'},{id:'old-rev-fixture',kind:'entry',time:Date.now()-7200000,side:1,sym:'BTCUSDT.P',price:100,tf:'1G',bot:'REV-CZF'}]);window.__pcResearchAlarmEvents('rev',[{id:'rev-alarm-fixture',kind:'entry',time:Date.now(),side:1,sym:'BTCUSDT.P',price:100,tf:'1G',bot:'REV-CZF'}])")
  assert page.evaluate("window.revAlertEvents.map(x=>x.id)")==['rev-alarm-fixture']
  assert page.evaluate("window.revAlertEvents[0].bot")=='RBB'
  page.evaluate("document.querySelector('#revChartAlarm').click()")
  chartprefs=page.locator('#chartBotCard-rev [data-research-alarm=rev]')
  expect(chartprefs.locator('[data-alarm-option=enabled]')).to_be_checked()
  page.evaluate("let c=document.querySelector('#chartBotCard-rev [data-alarm-option=sound]');c.checked=false;c.dispatchEvent(new Event('change'))")
  expect(prefs.locator('[data-alarm-option=sound]')).not_to_be_checked()
  page.evaluate("document.querySelector('#chartBotCard-rev').dispatchEvent(new Event('ict-close'))")
  alarm.click()
  expect(prefs).not_to_be_visible()
  alarm.click()
  expect(prefs.locator('[data-alarm-option=enabled]')).to_be_checked()
  alarm.click()
  # A user can see the same actual fill in the indicator view, the bot view, and combined view.
  overlay=page.evaluate("""()=>{const d=86400000,t=Date.UTC(2026,4,25),bars=Array.from({length:5},(_,i)=>({t:t+i*d,o:100,h:110,l:90,c:100,confirmed:true})),cv=document.createElement('canvas');cv.width=700;cv.height=500;const ctx=cv.getContext('2d'),labels=[];const f=ctx.fillText.bind(ctx);ctx.fillText=(s,...args)=>{labels.push(s);return f(s,...args)};
   const env={bars,curSym:{s:'BTCUSDT.P',src:'bnf'},curTf:{ms:d},i0:0,i1:4,pw:700,mainH:500,bw:20,xOf:i=>100+i*80,y:v=>250-v};
   const rev={plots:[{title:'REV gerçek giriş nedeni',v:[2]}],shapes:[{title:'REV GU LONG',i:0},{title:'REV NU SHORT',i:3}],alertConds:[]};
   window.__pcOtherBotBacktest('rev',[{sym:'BTCUSDT',tf:'1d',side:'LONG',entryAt:t+d,entry:100,initialQty:10,initialMargin:1000,cashAtEntry:1000,qty:10,status:'open',fills:[{kind:'TP1',at:t+2*d,price:105,qty:7.5,net:30}],addFills:[{kind:'ADD',at:t+3*d,price:102,qty:7.5,amount:765,margin:765,cashAtAdd:1530}]}]);
   const draw=on=>{labels.length=0;window.__pcPaintOtherBots(ctx,{...env,tradeSlots:new Map(),revIndicator:on?rev:null,revShared:rev});return [...labels]};
   const indicator=draw(true);const show=document.querySelector('#revBotCard [data-chart-bot=rev]');show.click();const bot=draw(false),both=draw(true);
   const remove=document.querySelector('#chartBotOrb-rev button[aria-label="RBB Bot grafik katmanını kaldır"]');remove.click();
   window.__pcOtherBotBacktest('rev',[]);return{indicator,bot,both};}""")
  for marks in overlay.values():
   assert marks.count('AL')==1 and marks.count('A-EK')==1 and marks.count('TP')==1,overlay
   assert '(1.000$)' in marks and '(750$)' in marks and '(765$)' in marks and '(%100)' in marks and '(%50)' in marks and 'GU' in marks and 'NU' in marks,overlay
  assert overlay['indicator']==overlay['bot']==overlay['both'],overlay
  assert all(not any(x in mark for x in ['≈','tem.','TP1','önizleme']) for mark in overlay['both'])
  # With no actual record, a clearly marked read-only engine preview can show size.
  preview=page.evaluate("""()=>{const d=86400000,t=Date.UTC(2026,4,25),bars=Array.from({length:5},(_,i)=>({t:t+i*d,o:100,h:110,l:90,c:100,confirmed:true})),cv=document.createElement('canvas');cv.width=700;cv.height=500;const ctx=cv.getContext('2d'),labels=[];ctx.fillText=(s)=>labels.push(s);
   const env={bars,curSym:{s:'BTCUSDT.P',src:'bnf'},curTf:{ms:d},i0:0,i1:4,pw:700,mainH:500,bw:20,xOf:i=>100+i*80,y:v=>250-v};const rev={plots:[{title:'REV gerçek giriş nedeni',v:[2]}],shapes:[{title:'REV GU LONG',i:0},{title:'REV NU SHORT',i:3}],alertConds:[]};
   const previous=window.__pcRevChartPreview;window.__pcRevChartPreview=()=>[{preview:true,sym:'BTCUSDT',tf:'1d',side:'SHORT',entryAt:t+d,entry:100,initialQty:10,initialMargin:1000,cashAtEntry:1000,qty:10,status:'open',fills:[{kind:'TP1',at:t+2*d,price:95,qty:7.5,net:30}],addFills:[{kind:'ADD',at:t+3*d,price:98,qty:7.5,amount:735,margin:735,cashAtAdd:1470}]}];
   const draw=on=>{labels.length=0;window.__pcPaintOtherBots(ctx,{...env,tradeSlots:new Map(),revIndicator:on?rev:null,revShared:rev});return [...labels]};
   const indicator=draw(true);document.querySelector('#revBotCard [data-chart-bot=rev]').click();const bot=draw(false),both=draw(true);document.querySelector('#chartBotOrb-rev button[aria-label="RBB Bot grafik katmanını kaldır"]').click();window.__pcRevChartPreview=previous;return{indicator,bot,both};}""")
  assert preview['indicator']==preview['bot']==preview['both'],preview
  for marks in preview.values():assert marks.count('S-EK')==1 and all(x in marks for x in ['SAT','TP','(1.000$)','(750$)','(735$)','(%100)','(%50)','GU','NU']),preview
  assert not ({'LO','SH','LONG','SHORT','L-EKLE','S-EKLE','AL-EKLE','SAT-EKLE'} & set(overlay['both'] + preview['both']))
  assert card.locator('[data-field=cash]').input_value()=='1000'
  assert card.locator('[data-field=strategy] option').evaluate_all('els=>els.map(x=>x.value)')==['rev25','rev50','rev75']
  for strategy in ['rev25','rev50','rev75']:
   card.locator('[data-field=strategy]').select_option(strategy)
   assert card.locator('[data-field=strategy]').input_value()==strategy
  card.get_by_role('button',name='BOTU BAŞLAT').click(force=True);expect(card.locator('.pc-unified-status')).to_contain_text('ÖNCE AYARLARI DÜZENLEYEREK KAYDETE BASINIZ')
  card.locator('[data-field=scope]').select_option('current')
  card.locator('[data-field=leverage]').select_option('1')
  card.locator('[data-field=allocation]').select_option('percent')
  card.locator('[data-field=amount]').fill('100')
  card.get_by_role('button',name='KAYDET',exact=True).click()
  expect(card.get_by_role('button',name='BOTU BAŞLAT')).to_have_attribute('aria-disabled','false')
  assert page.evaluate('window.__pcRevBotChartPolicy().tp1')==75
  assert page.evaluate('window.__pcRevBotChartPolicy().saved')==True
  # Bitcoin archive must be directly visible even on a broad BTC query.
  for query in ['BTC','BITSTAMP','BTCUSD-BITSTAMP']:
   card.locator('[data-field=scope]').select_option('__pair_search')
   card.locator('[data-bot-pair-search]').fill(query)
   archive=card.locator('.pc-bot-pair-results [data-symbol-option]').filter(has_text='BTCUSD-BITSTAMP')
   expect(archive).to_be_visible()
   expect(archive).to_be_enabled()
   assert card.locator('.pc-bot-pair-results [data-symbol-option]').first.inner_text().startswith('BTCUSD-BITSTAMP')
   if query=='BTCUSD-BITSTAMP':
    archive.click()
    expect(card.locator('[data-field=scope]')).to_have_value('history:BTCUSD-BITSTAMP')
    expect(card.get_by_role('button',name='BOTU BAŞLAT')).to_be_disabled()
    expect(alarm).to_be_enabled()
    alarm.click()
    expect(prefs).to_be_visible()
    expect(prefs.locator('[data-alarm-option=enabled]')).to_be_checked()
    expect(prefs).to_contain_text('Tarihsel test ve grafik önizlemesi alarm üretmez')
    alarm.click()
    card.locator('[data-field=scope]').select_option('current')
   else: card.locator('.pc-bot-pair-head button').click()
  # Historical index selection is separate from the saved USD-M bot scope.
  page.evaluate("""()=>{const d=86400000,t=Date.UTC(2026,0,1);window.__pcReadExperimentalBars=async(m,tf,before)=>{if(m.s!=='SPX'||tf!=='1d')throw Error('Tarihsel kaynak yanlış');return Array.from({length:140},(_,i)=>{const x=100+Math.sin(i/7)*10;return[t+i*d,x,x+1,x-1,x+.2,1000]}).filter(r=>r[0]<before)}}""")
  card.locator('[data-field=scope]').select_option('__pair_search')
  card.locator('[data-bot-pair-search]').fill('SPX')
  card.locator('.pc-bot-pair-results [data-symbol-option]').filter(has_text='SPX').first.click()
  expect(card.locator('[data-field=scope]')).to_have_value('history:SPX')
  expect(card.get_by_role('button',name='BOTU BAŞLAT')).to_be_disabled()
  card.locator('[data-field=from]').fill('2026-03-01')
  card.locator('[data-field=to]').fill('2026-05-01')
  card.locator('[data-field=test]').click()
  expect(card.locator('.pc-unified-status')).to_contain_text('maliyetsiz',timeout=30000)
  expect(card.locator('[data-field=excel]')).to_be_enabled()
  assert page.evaluate("!window.PusulaPaperRuntime.create('rev-czf').load()")
  assert page.evaluate('window.revAlertEvents.length')==1
  assert page.evaluate("window.__pcRevBotChartPolicy().saved")
  card.locator('[data-field=scope]').select_option('current')
  card.get_by_role('button',name='KAYDET',exact=True).click()
  card.locator('[data-field=from]').fill('2026-05-01');card.locator('[data-field=to]').fill('2026-05-31');card.locator('[data-field=test]').click()
  expect(card.locator('.pc-unified-status')).to_contain_text('Test başlatıldı')
  expect(card.locator('.pc-unified-status')).to_contain_text('BTCUSDT')
  expect(card.locator('[data-field=test]')).to_have_text('Durdur')
  expect(card.locator('[data-field=test]')).to_be_enabled()
  card.locator('[data-field=test]').click()
  expect(card.locator('.pc-unified-status')).to_contain_text('Geçmiş test durduruldu')
  card.locator('[data-field=test]').click()
  expect(card.locator('.pc-unified-status')).to_contain_text('Geçmiş test tamamlandı · %100',timeout=60000)
  expect(card.locator('[data-field=excel]')).to_be_enabled(timeout=60000)
  with page.expect_download() as d:card.locator('[data-field=excel]').click()
  assert d.value.suggested_filename.endswith('.xlsx')
  card.get_by_role('button',name='BOTU BAŞLAT').click();expect(card.get_by_role('button',name='BOTU DURDUR')).to_be_enabled(timeout=30000)
  assert page.evaluate("!!window.PusulaPaperRuntime.create('rev-czf').load()")
  assert not page.evaluate("window.PusulaPaperRuntime.create('czf').load()")
  page.on('dialog',lambda d:d.accept());panel.locator('[data-summary-action=market-close]').click()
  expect(card.get_by_role('button',name='BOTU BAŞLAT')).to_have_attribute('aria-disabled','true')
  assert page.evaluate("!window.PusulaPaperRuntime.create('rev-czf').wasActive()")
  stored=page.evaluate("JSON.parse(window.PusulaPaperRuntime.create('rev-czf').dataStorage.getItem('pc-rev-czf-backtest-v1'))")
  assert stored and isinstance(stored['rows'],list) and stored['message'].startswith('Geçmiş test tamamlandı')
  # The chart callback must receive the same fills after browser reload, not rerun or fabricate trades.
  page.add_init_script("""let value;Object.defineProperty(window,'__pcOtherBotBacktest',{configurable:true,get:()=>value,set:fn=>{value=(key,rows,...args)=>{if(key==='rev')window.__revRestoredRows=structuredClone(rows);return fn(key,rows,...args)}}});""")
  page.reload(wait_until='domcontentloaded')
  page.wait_for_function("Array.isArray(window.__revRestoredRows)",timeout=30000)
  assert page.evaluate("window.__revRestoredRows")==stored['rows']
  if not page.locator('#revSettings').is_visible():
   page.locator('#pcMobRadarBtn' if w<768 else '#workspaceRail [data-dock=scan]').click()
  if page.locator('#revBody').evaluate('e=>e.hidden'):
   page.locator('#revSettings').click()
  expect(page.locator('[data-unified-bot=rev] [data-field=excel]')).to_be_enabled()
  card=page.locator('[data-unified-bot=rev]')
  card.get_by_role('button',name='ALARM',exact=True).click()
  expect(card.locator('[data-research-alarm=rev] [data-alarm-option=enabled]')).to_be_checked()
  assert not errors,errors
  print(w,'RBB card, backtest, XLSX, independent lease, save/stop + market confirmation PASS',flush=True)
  page.close()
 browser.close()
