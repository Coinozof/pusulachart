"""Open Radar > RBB > Geçmiş İşl. on the real site with synthetic, read-only paper data."""
import os
from urllib.parse import urlsplit
from xml.etree import ElementTree as ET
from zipfile import ZipFile

from playwright.sync_api import expect, sync_playwright

URL = os.getenv('PUSULA_TEST_URL', 'http://127.0.0.1:8789/')
assert urlsplit(URL).hostname in ('127.0.0.1', 'localhost', '::1')
FIXTURE = """()=>{
 const t=Date.UTC(2025,10,14,22,47),executed=Date.UTC(2025,10,15,7,0,6);
 const row={id:'fixture:1',status:'open',botTag:'REV-CZF',symbol:'BTCUSDT',frame:'30m',entry:100,entryAt:t,
   t,side:'LONG',initialQty:1,qty:.25,net:1,pnl:1,partial:true,tpAt:executed-6000,
   fills:[{kind:'TP1',at:executed,price:101.36,qty:.75,fee:.02,net:1}]};
 const session={market:'KRAKEN_SPOT_PAPER',state:'running',symbol:'BTCUSDT',frame:'30m',startedAt:t-60000,
   history:[row],cash:101,equity:103.25,unrealized:2.25,policy:{strategy:'rev75'}};
 window.fixture={session,before:JSON.stringify(session),commands:[]};
 const api=PusulaAccountWorkspace;
 api.readSpotState=()=>({loaded:true,checkedAt:Date.now(),session});
 api.spotControl=async action=>{if(action!=='status')fixture.commands.push(action)};
 window.dispatchEvent(new Event('pusula-spot-paper-state'));
}"""

def check(browser,width):
    mobile=width<768
    page=browser.new_page(viewport={'width':width,'height':880},has_touch=mobile,is_mobile=mobile,
                          locale='tr-TR',timezone_id='UTC',service_workers='block',device_scale_factor=2 if mobile else 1.4)
    page.set_default_timeout(15000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) and r.request.method=='GET' else r.abort())
    page.route_web_socket('**/*',lambda ws:None)
    page.add_init_script("""(()=>{
      let orig;
      Object.defineProperty(window,'__pcPaperContext',{configurable:true,set:fn=>{orig=fn},
        get:()=>()=>({...orig?.(),owner:'history-test-fixture',pending:false,workspace:true})});
    })()""")
    page.goto(URL+'?mobile-ring=1&botCardV3=preview',wait_until='domcontentloaded')
    page.wait_for_function("window.PusulaAccountWorkspace&&document.querySelector('[data-unified-bot=rev]')")
    page.evaluate(FIXTURE)
    def press(el):
        (el.tap if mobile else el.click)()
    if mobile:
        press(page.locator('#pcMobRingLaunch'))
        press(page.locator('#pcMobRingDialog [data-ring-group=radar]'))
        press(page.locator('#pcMobRingDialog .ring-center'))
    else:
        press(page.locator('#workspaceRail [data-dock=scan]'))
    press(page.locator('#revSettings'))
    card=page.locator('[data-unified-bot=rev]')
    press(card.get_by_role('button',name='GEÇMİŞ İŞL.'))
    detail=card.locator('.pc-unified-history-row')
    expect(detail).to_have_count(1)
    summary=detail.locator('summary')
    assert summary.locator(':scope > span').all_inner_texts()==['RBB','BTCUSD..','30d','15-11\n01:47','—','3,25 $']
    assert summary.locator('.pc-history-parts span').all_inner_texts()==['Kraken Spot','TP %75 net +1,00 $','Açık +2,25 $']
    assert summary.evaluate('s=>[s,...s.children].every(el=>el.scrollWidth<=el.clientWidth+1)')
    assert summary.evaluate('''s=>[...s.querySelectorAll('.pc-history-stamp,.pc-history-symbol')].every(cell=>{
      const rc=cell.getBoundingClientRect(),range=document.createRange();
      range.selectNodeContents(cell);
      return Array.from(range.getClientRects()).every(v=>v.right<=rc.right+.5);
    })''')
    press(summary)
    expect(detail).to_contain_text('15.11.2025 10:00:06')
    expect(detail).to_contain_text('Gerçekleşen net K/Z: +1,00 $')
    expect(detail).to_contain_text('Kalan miktar: 0,25')
    with page.expect_download() as dest:
        press(card.get_by_role('button',name='Excel İndir'))
    with ZipFile(dest.value.path()) as book:
        xml=ET.fromstring(book.read('xl/worksheets/sheet1.xml'))
        head,data=[[''.join(cell.itertext()) for cell in row] for row in xml.findall('.//{*}row')]
        exported=dict(zip(head,data))
        assert data[:3]==['RBB · Bulut','BTCUSDT','30d']
        assert data[4].startswith('15.11.2025 01:47') and data[5]=='—'
        assert exported['Kaynak']=='Kraken Spot'
        assert [float(exported[k]) for k in ('Net K/Z','Gerçekleşen net K/Z','Açık K/Z','TP net (gerçekleşene dahil)','Kalan miktar')]==[3.25,1,2.25,1,.25]
        assert '15.11.2025 10:00:06' in exported['TP ayrıntıları (TSİ)']
    assert page.evaluate('JSON.stringify(fixture.session)===fixture.before')
    # A re-entry may reset partial. Repeated TPs stay in one row. Existing net is not increased.
    page.evaluate("""()=>{
      const s=fixture.session,r=s.history[0];
      r.partial=false;r.fills.push({...r.fills[0],at:r.fills[0].at+1800000,net:.5});
      r.pnl=r.net=1.5;s.unrealized=-2;
      window.dispatchEvent(new Event('pusula-spot-paper-state'));
    }""")
    expect(detail).to_have_attribute('open','')
    expect(summary.locator('.pc-unified-net-pnl')).to_have_text('-0,50 $')
    expect(summary).to_contain_text('TP net +1,50 $')
    # A chart signal or a stale partial flag is not a fill.
    page.evaluate("""()=>{
      const s=fixture.session,r=s.history[0];
      r.fills=[];r.partial=true;r.net=r.pnl=0;delete s.unrealized;
      window.dispatchEvent(new Event('pusula-spot-paper-state'));
    }""")
    expect(summary).to_contain_text('TP kaydı yok')
    expect(summary).to_contain_text('Açık —')
    expect(summary.locator('.pc-unified-net-pnl')).to_have_text('—')
    page.evaluate("""()=>{
      const s=fixture.session,r=s.history[0];
      r.status='closed';r.qty=0;r.exitAt=r.t=Date.UTC(2025,10,15,8,35);
      r.net=r.pnl=.0025;r.fills=[{kind:'STOP',at:r.exitAt,net:r.net}];
      window.dispatchEvent(new Event('pusula-spot-paper-state'));
    }""")
    expect(summary.locator('.pc-unified-net-pnl')).to_have_text('0,0025 $')
    expect(detail).to_contain_text('Kapalı')
    expect(summary.locator('.pc-history-parts')).to_have_text('Kraken Spot')
    assert summary.locator('.pc-history-stamp').last.inner_text()=='15-11\n11:35'
    assert not page.evaluate('fixture.commands') and not errors,errors
    print('PASS',width,'RBB - compact TSİ, Kraken, TP and open mark, XLSX, refresh',flush=True)
    page.close()

with sync_playwright() as pw:
    webkit=os.getenv('PUSULA_BROWSER_ENGINE')=='webkit'
    browser=pw.webkit.launch() if webkit else pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox','--disable-gpu','--disable-dev-shm-usage'])
    for w in map(int,os.getenv('PC_BOT_WIDTHS','1366 320 390 430').split()):
        check(browser,w)
    browser.close()
