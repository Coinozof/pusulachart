"""Test Et on an anonymous local page, with synthetic journal and Kraken snapshots only."""
import os
from urllib.parse import urlsplit
from xml.etree import ElementTree as ET
from zipfile import ZipFile
from playwright.sync_api import expect, sync_playwright

URL = os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8789/')
assert urlsplit(URL).hostname in ('localhost','127.0.0.1','::1')
FIXTURE="""()=>{
 const t=Date.UTC(2026,11,31),base={source:'ai_sim',sym:'BTCUSDT',side:'LONG',tf:'30m',
   entryAt:t,entry:100,value:100,qty:1,quote:'USDT',status:'closed',t:t+60,exitAt:t+60,exit:110,pnl:10};
 const local=[{...base,id:'loc1',botTag:'ICT BOT',sym:'SOLUSDT.P',researchPaper:true,account:750,cashAfter:754.88,quote:'USD'},
   {...base,id:'loc2',botTag:'CZF MTF',sym:'XRPUSDT.P',account:900}];
 localStorage.setItem('pusula_terminal_v5',JSON.stringify({journal:local,symKey:'BTCUSDT.P',tfKey:'1G',ind:{czf:false,arsiMtf:false},lib:{act:[]}}));
 const market='KRAKEN_SPOT_PAPER';
 const rbb={market,symbol:'BTCUSDT',frame:'30m',history:[
   {...base,id:'rbb1',botTag:'REV-CZF',cashAfter:510.25},
   {...base,id:'rbb2',botTag:'REV-CZF',status:'open',sym:'BTCUSDT',cashAfter:530.5,entryAt:t+100,t:null,exitAt:null,exit:null,net:5,pnl:5}
 ]};
 const av={...base,market,cloudPaper:true,testExchange:'kraken',botTag:'AVWAP-3XG',funding:0,fees:.1,symbol:'DOGEUSDT',sym:'DOGEUSDT.P',qty:0};
 const entry={kind:'ENTRY',price:100,qty:1,at:t};
 const avwap={market,strategy:'AVWAP-3XG',config:{policy:{cash:1000}},cash:1008.8,fees:.2,history:[
   {...av,id:'av1',exitAt:t+100,t:t+100,pnl:9.9,net:9.9,fills:[entry,{kind:'TARGET',at:t+100,price:110,qty:1,net:9.9,fee:.1}]},
   {...av,id:'av2',sym:'ETHUSDT.P',symbol:'ETHUSDT',exitAt:t+200,t:t+200,exit:99,net:-1.1,pnl:-1.1,fills:[entry,{kind:'STOP',at:t+200,price:99,qty:1,net:-1.1,fee:.1}]}
 ]};
 window.installCash=()=>{
 const api=PusulaAccountWorkspace;
 api.readSpotState=()=>({session:rbb,loaded:true,checkedAt:Date.now()});
 api.avwapCloudRead=()=>({session:avwap,loaded:true,checkedAt:Date.now(),archives:[]});
 const snapshot=()=>JSON.stringify([JSON.parse(localStorage.getItem('pusula_terminal_v5')).journal,rbb,avwap]);
 const original=snapshot();window.cashUnchanged=()=>snapshot()===original;};
}"""

def xlsx(download):
    with ZipFile(download.path()) as book:
        doc=ET.fromstring(book.read('xl/worksheets/sheet1.xml'))
    header,*rows=doc.findall('.//{*}row')
    col=[''.join(c.itertext()) for c in header].index('Kapanış Sonrası Bakiye')
    values=[]
    for row in rows:
        assert len(row)==len(header)
        value=row[col].find('{*}v')
        if value is None:assert ''.join(row[col].itertext())==''
        else:assert row[col].get('t') in (None,'n')
        values.append(None if value is None else round(float(value.text),4))
    return values

def check(browser,w):
    mobile=w<768
    page=browser.new_page(viewport={'width':w,'height':850},is_mobile=mobile,has_touch=mobile,accept_downloads=True,service_workers='block',locale='tr-TR')
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith((URL,'blob:'+URL)) and r.request.method=='GET' else r.abort())
    page.route_web_socket('**/*',lambda ws:None)
    page.set_default_timeout(30000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.add_init_script('('+FIXTURE+')()')
    page.goto(URL+'?mobile-ring=1&botCardV3=preview',wait_until='domcontentloaded')
    page.wait_for_function('!!window.PusulaAccountWorkspace&&!!window.PusulaBotJournalDisplay')
    page.evaluate('installCash()')
    if mobile:
        for selector in ('#pcMobRingLaunch','#pcMobRingDialog [data-ring-group=trade]','#pcMobRingDialog [data-ring-action=trade-journal]'):
            page.locator(selector).tap()
    else:
        page.locator('#btnJournal').click()
        page.locator('[data-j-view=backtest]').click()
    cash=page.locator('#j-list .j-close-cash')
    expect(cash).to_have_count(6)
    header=page.locator('#j-list th').filter(has_text='Kasa Bakiyesi')
    expect(header).to_have_count(1)
    assert 'tamamen kapandığında' in header.locator('span').get_attribute('title')
    assert sorted(cash.all_text_contents())==sorted(['—','—','510,25 USDT','754,88 USD','1.009,90 USDT','1.008,80 USDT'])
    assert page.evaluate('document.documentElement.scrollWidth')<=w
    expect(page.locator('#j-list th:last-child')).to_have_text('Kasa Bakiyesi')
    page.locator('#j-list .journal-table').evaluate("box=>box.scrollLeft=box.scrollWidth")
    page.wait_for_function("""()=>{
      const box=document.querySelector('#j-list .journal-table'),b=box.getBoundingClientRect();
      const header=box.querySelector('thead th:last-child'),cells=[header,...box.querySelectorAll('.j-close-cash')];
      return cells.every(e=>{
        const a=e.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(e);
        const text=range.getBoundingClientRect();
        if(text.left<b.left||text.right>b.right||a.left<b.left-1||a.right>b.right+1)return false;
        if(a.bottom>b.bottom||a.top<b.top)return true;
        return [text.left+1,text.right-1].every(x=>document.elementFromPoint(x,(a.top+a.bottom)/2)?.closest('td,th')===e);
      })
    }""")
    if os.getenv('PC_CASH_SHOTS'):
        page.screenshot(path=os.path.join(os.getenv('PC_CASH_SHOTS'),str(w)+'-cash.png'))
    page.locator('#j-list .journal-table').evaluate("box=>box.scrollLeft=0")
    with page.expect_download() as d:page.locator('#j-export-xlsx').click()
    values=xlsx(d.value)
    assert values.count(None)==2 and sorted(v for v in values if v is not None)==[510.25,754.88,1008.8,1009.9],values
    page.locator('#j-test-device').select_option('cloud')
    expect(cash).to_have_count(4)
    page.locator('#j-list [data-jflt=sym]').select_option('ETHUSDT.P')
    expect(cash).to_have_text('1.008,80 USDT')
    with page.expect_download() as d:page.locator('#j-export-xlsx').click()
    assert xlsx(d.value)==[1008.8]
    assert page.evaluate('cashUnchanged()') and not errors,errors
    print('PASS',w,'Test Et, all rows, filtered Kraken wallet, numeric XLSX, no mutation',flush=True)
    page.close()

with sync_playwright() as pw:
    wk=os.getenv('PUSULA_BROWSER_ENGINE')=='webkit'
    browser=pw.webkit.launch() if wk else pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
    for size in map(int,os.getenv('PC_BOT_WIDTHS','1366 320 390 430').split()):check(browser,size)
    browser.close()
