"""Synthetic Kraken paper closures; no accounts, real orders or remote endpoints."""
import os
import sys
import zipfile
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

URL = os.getenv('PUSULA_TEST_URL', 'http://127.0.0.1:8789/')
assert urlsplit(URL).hostname in ('localhost', '127.0.0.1', '::1')
DAY = '[data-j-day="2026-12-30"]'

fixture = """shared=>{
 const t=Date.UTC(2026,11,29,21,10),entryAt=t-3600000,market='KRAKEN_SPOT_PAPER';
 const base={market,source:'ai_sim',cloudPaper:true,testExchange:'kraken',quote:'USDT',sym:'BTCUSDT',
   symbol:'BTCUSDT',tf:'1h',frame:'1h',status:'closed',side:'LONG',entry:100,entryAt,t,exitAt:t,
   qty:1,value:100,exit:105,mark:105,pnl:5};
 const alfa={...base,id:'a',botTag:'ALFA BOT',pnl:-2.25,exit:97.75,mark:97.75,note:'ALFA BOT · Kraken Spot Bulut (sanal)'};
 const pending={...alfa,id:'pending',status:'open',t:null,exitAt:null,pnl:999,remainingQty:.5};
 const avwap={...base,id:'a',botTag:'AVWAP-3XG',sym:'BTCUSDT.P',qty:0,initialQty:1,pnl:1.5,net:1.5,note:'AVWAP-3XG · Kraken Spot Bulut (sanal)'};
 const rbb={id:'rev:1',market,botTag:'REV-CZF',side:'SHORT',symbol:'BTCUSDT',frame:'30m',
   entryAt,entry:100,exitAt:t,t,exitPrice:91.75,status:'closed',qty:0,initialQty:1,pnl:8.25,net:8.25};
 const snapshot=(history,archive=[])=>({loaded:true,busy:false,checkedAt:Date.now(),session:{
   market,state:'paused',history,startedAt:1,policy:{},symbol:'BTCUSDT',config:{symbols:['BTCUSDT']}},
   archives:[{history:archive}]});
 const data={alfa:snapshot([pending,alfa],[alfa,{...alfa,id:'nov',entryAt:Date.UTC(2026,10,5),
   exitAt:Date.UTC(2026,10,6),t:Date.UTC(2026,10,6),pnl:-133}]),
   avwap:snapshot([avwap],[{...avwap,id:'tomorrow',t:t+86400000,exitAt:t+86400000,pnl:9}]),
   spot:snapshot([rbb,{...rbb,status:'open',exitAt:null,pnl:100}])};
 const device={source:'ai_sim',botTag:'ICT BOT',sym:'BTCUSDT.P',entryAt,t,tf:'1h',quote:'USDT',
   entry:100,side:'LONG',status:'closed',id:'desktop',runDevice:'desktop',pnl:-.75};
 const rows=[device,{...device,source:'ai_sim_mobile',runDevice:'mobile',id:'mobile',pnl:1.25},
   {...device,id:'legacy',runDevice:null,pnl:.50},{...device,id:'history',note:'ALFA BOT [Backtest]',pnl:444},
   {source:'manual',t,sym:'BTCUSDT',pnl:100},{...alfa,pnl:-991}];
 const api=PusulaAccountWorkspace;
 window.__journalFixture={data,rows,commands:[],shared};
 window.__journalBefore=JSON.stringify({data,rows});
 api.active=()=>shared;
 api.readJournalReport=()=>shared?{rows,timezone:'Europe/Istanbul'}:null;
 api.readTestJournal=()=>shared?rows.filter(r=>r.source==='ai_sim'||r.source==='ai_sim_mobile'):null;
 api.alfaCloudRead=()=>data.alfa;api.avwapCloudRead=()=>data.avwap;api.readSpotState=()=>data.spot;
 api.spotControl=api.alfaCloudControl=api.avwapCloudControl=api.removeJournalRows=async command=>{
   if(command!=='status')__journalFixture.commands.push(command);
 };
 if(!shared)window.__journalLocal(rows);
}"""

def check(page, width):
    mobile = width < 768
    shared = width != 320
    def hit(selector):
        el = page.locator(selector)
        (el.tap if mobile else el.click)()

    page.set_default_timeout(10000)
    page.route('**/*', lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
    page.route_web_socket('**/*', lambda ws:None)
    if not shared:
        def instrument(route):
            response = route.fetch()
            source = response.text()
            marker = "accountWorkspace.canApplyAutomatically(()=>"
            assert marker in source
            source = source.replace(marker, "window.__journalLocal=rows=>{state.journal=rows;state.set.tz='Europe/Istanbul';};"+marker, 1)
            route.fulfill(response=response,body=source)
        page.route(URL+'?mobile-ring=1&botCardV3=preview', instrument)
    page.goto(URL+'?mobile-ring=1&botCardV3=preview',wait_until='domcontentloaded')
    page.wait_for_function("window.PusulaAccountWorkspace && window.__pcAlfaHost")
    page.evaluate(fixture,shared)
    if mobile:
        hit('#pcMobRingLaunch')
        hit('#pcMobRingDialog [data-ring-group=trade]')
        hit('#pcMobRingDialog [data-ring-action=trade-journal]')
    else:
        hit('#btnJournal')
        hit('[data-j-view=backtest]')
    page.select_option('#j-test-device', 'cloud')
    expect(page.locator('#j-list tbody tr')).to_have_count(6)
    hit('[data-j-view=dashboard]')
    page.select_option('#j-month','2026-12')
    day = page.locator(DAY)
    print(width, 'shared' if shared else 'local', 'Test Et: 6 Kraken rows, Panel:',
          day.get_attribute('title'), page.input_value('#j-unit'), flush=True)
    expect(day).to_have_attribute('data-j-count','6')
    expect(day).to_have_attribute('data-j-net','+8,50')
    expect(page.locator('#j-unit')).to_have_value('USDT')
    page.select_option('#j-unit','USD')
    expect(day).to_have_attribute('data-j-net','+100,00')
    page.select_option('#j-dash-source','backtest-cloud')
    expect(day).to_have_attribute('data-j-net','+7,50')
    expect(day).to_have_attribute('data-j-count','3')
    expect(page.locator('[data-j-day="2026-12-29"]')).to_have_attribute('data-j-count','0')
    expect(page.locator('[data-j-day="2026-12-31"]')).to_have_attribute('data-j-net','+9,00')
    expect(page.locator('#j-clear-all-btn')).to_be_hidden()
    if mobile:
        hit(DAY)
        expect(page.locator('#jMobDayCard')).to_contain_text('30.12.2026')
        expect(page.locator('#jMobDayCard .j-day-pop-net')).to_contain_text('+7,50')
        hit('.j-day-pop-close')
    else:
        with page.expect_download() as download:
            hit('#j-export-xlsx')
        with zipfile.ZipFile(download.value.path()) as sheet:
            xml=sheet.read('xl/worksheets/sheet1.xml').decode()
            assert xml.count('Bulut Botu')==4 and '999' not in xml and '-133' not in xml and '-991' not in xml,xml
    for key,value in [('backtest-mobile','+1,25'),('backtest-desktop','-0,75'),('backtest','+8,50')]:
        page.select_option('#j-dash-source',key)
        expect(day).to_have_attribute('data-j-net',value)
    hit('#j-clear-all-btn')
    expect(page.locator('#jClearConfirmDesc')).to_contain_text('3 işlem silinecek')
    hit('#jClearCancelBtn')
    assert page.evaluate("JSON.stringify({data:__journalFixture.data,rows:__journalFixture.rows})===__journalBefore")
    page.evaluate("""()=>{
      window.pcUpdateAiSimTrades=()=>__journalFixture.commands.push('local-execution');
      const x=__journalFixture.data.alfa.session.history[0];
      Object.assign(x,{status:'closed',exitAt:Date.UTC(2026,11,30,13),t:Date.UTC(2026,11,30,13),pnl:-2});
      dispatchEvent(new Event('pusula-alfa-paper-state'));
    }""")
    expect(day).to_have_attribute('data-j-net','+6,50')
    expect(day).to_have_attribute('data-j-count','7')
    assert not page.evaluate('__journalFixture.commands.length')
    print('PASS',width,'Kraken closures, devices, day boundary, safe clear, refresh',flush=True)

with sync_playwright() as p:
    browser = p.webkit.launch(executable_path=os.environ['WEBKIT']) if os.getenv('WEBKIT') else p.chromium.launch(
        executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
    for width in map(int,sys.argv[1:] or (1366,390,320,430)):
        page = browser.new_page(viewport={'width':width,'height':850},is_mobile=width<768,
            has_touch=width<768,locale='tr-TR',timezone_id='UTC',service_workers='block')
        errors = []
        page.on('pageerror',lambda e:errors.append(str(e)))
        try:
            check(page,width)
            assert not errors,errors
        finally:
            if errors:
                print('Errors',errors,flush=True)
            page.close()
    browser.close()
