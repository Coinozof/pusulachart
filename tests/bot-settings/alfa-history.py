"""Alfa mobile Radar and actual 540px desktop Radar: engine fills, history, XLSX, chart link."""
import json
import math
import os
from pathlib import Path
import subprocess
from time import time
from urllib.parse import urlsplit
from xml.etree import ElementTree as ET
from zipfile import ZipFile

from playwright.sync_api import sync_playwright, expect

URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8789/')
assert urlsplit(URL).hostname in ('127.0.0.1','localhost','::1')
H=3600000
end=int(time())//3600*H
CASES=json.loads(subprocess.check_output(['node',str(Path(__file__).with_name('alfa-history-fixture.mjs'))]))
# Keep all timestamps in the synthetic chart's closed price tape.
delta=end-12*H-max(c['row'].get('exitAt') or c['row']['entryAt'] for c in CASES)
for c in CASES:
    r=c['row']
    for k in ('entryAt','exitAt','t'):
        if r.get(k) is not None:r[k]+=delta
    for f in r['fills']:
        for k in ('at','exchangeAt','receivedAt'):
            if f.get(k) is not None:f[k]+=delta
kraken=[[t//1000,'64000','68000','60000','65000','64000','10',8] for t in range(end-300*H,end+1,H)]

def workbook(path):
    ns={'m':'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
    with ZipFile(path) as z:
        xml=ET.fromstring(z.read('xl/worksheets/sheet1.xml'))
    def val(cell):
        if cell.get('t')=='inlineStr':return ''.join(cell.itertext())
        v=cell.find('m:v',ns)
        return v.text if v is not None else ''
    records=[[val(c) for c in r] for r in xml.findall('.//m:row',ns)]
    return records[0],[dict(zip(records[0],r)) for r in records[1:]]

def check(browser,width):
    mobile=width<768
    page=browser.new_page(viewport={'width':width,'height':880 if mobile else 768},has_touch=mobile,is_mobile=mobile,locale='tr-TR',service_workers='block')
    page.set_default_timeout(18000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) and r.request.method=='GET' else r.abort())
    page.route_web_socket('**/*',lambda ws:None)
    page.route('https://api.kraken.com/0/public/OHLC?pair=XBTUSDT&interval=60',lambda r:r.fulfill(json={'error':[],'result':{'XBTUSDT':kraken}},headers={'access-control-allow-origin':'*'}))
    page.add_init_script("""(()=>{
      localStorage.setItem('pusula_terminal_v5',JSON.stringify({sideWidth:540,symKey:'BTCUSDT.P',tfKey:'1s'}));
      localStorage.setItem('pusula_chart_other_bots_v1',JSON.stringify({alfa:{attached:true,visible:true}}));
      let orig;
      Object.defineProperty(window,'__pcPaperContext',{configurable:true,set:fn=>{orig=fn},get:()=>()=>({...orig?.(),owner:'alfa-history-fixture',pending:false,workspace:true})});
    })()""")
    page.goto(URL+'?mobile-ring=1&botCardV3=preview',wait_until='domcontentloaded')
    page.wait_for_function("window.PusulaAccountWorkspace&&document.querySelector('[data-unified-bot=alfa]')")
    page.evaluate("""rows=>{
      applyTheme('glass-neutral-clear',false);
      const session={market:'KRAKEN_SPOT_PAPER',state:'paused',startedAt:1234,policy:{},history:rows,config:{symbols:[...new Set(rows.map(r=>r.sym))]},warmReady:true,cash:1000};
      window.fixture={session,before:JSON.stringify(session),commands:[]};
      PusulaAccountWorkspace.alfaCloudRead=()=>({loaded:true,busy:false,session,archives:[],checkedAt:Date.now()});
      PusulaAccountWorkspace.alfaCloudControl=async action=>{if(action!=='status')fixture.commands.push(action)};
      window.dispatchEvent(new Event('pusula-alfa-paper-state'));
    }""",[c['row'] for c in CASES])
    def press(el):
        if isinstance(el,str):el=page.locator(el)
        (el.tap if mobile else el.click)()
    if mobile:
        for sel in ('#pcMobRingLaunch','#pcMobRingDialog [data-ring-group=radar]','#pcMobRingDialog .ring-center'):press(sel)
    else:
        press('#workspaceRail [data-dock=scan]')
        assert abs(page.locator('#rightPanel').bounding_box()['width']-540)<2
    press('#scAlfaBotBtn')
    card=page.locator('[data-unified-bot=alfa]')
    press(card.get_by_role('button',name='GEÇMİŞ İŞL.'))
    rows=card.locator('summary.pc-unified-history-summary')
    expect(rows).to_have_count(len(CASES))
    assert card.locator('.pc-unified-history-row').first.evaluate('e=>getComputedStyle(e).borderBottomWidth')=='2px'
    assert card.locator('.pc-unified-history-row').last.evaluate('e=>getComputedStyle(e).borderBottomWidth')=='1px'
    assert card.locator('div.pc-unified-history-summary > span').all_inner_texts()==['Bot','Parite','Zaman','Yön','Giriş','TP','Çıkış','Kasa Bakiyesi','NET K/Z']
    for i,c in enumerate(CASES):
        row=rows.nth(i)
        expect(row.locator('.pc-history-bot')).to_have_text('ALFA BOT')
        expect(row.locator('.pc-history-venue')).to_have_text('KRAKEN')
        expect(row.locator('.pc-history-direction')).to_have_text('L' if c['row']['side']=='LONG' else 'S')
        expect(row.locator('.j-sym-link')).to_have_attribute('title',c['row']['symbol'])
        expect(row.locator('.pc-history-pnl-label')).to_have_text(['Stop:' if c['mode'] in ('stop','tp1exit') else 'Son:','Topl:'])
        expect(row.locator('.pc-history-parts')).to_have_count(0)
        assert row.locator(':scope > *').count()==9 and 'Kraken Spot' not in row.inner_text()
        assert row.locator('.pc-history-bot').evaluate('''e=>{
          const r=document.createRange();r.selectNodeContents(e);return r.getClientRects().length===1;
        }'''),(width,i,'bot name line break')
        for selector in ('.j-sym-link','.pc-history-tp-amount'):
            assert row.locator(selector).evaluate('''e=>{
                const r=document.createRange();r.selectNodeContents(e);
                const t=r.getBoundingClientRect(),b=e.getBoundingClientRect();
                return r.getClientRects().length===1&&t.left>=b.left-.5&&t.right<=b.right+.5;
            }'''),(width,i,selector,'caption wraps/clips')
        assert row.locator('.pc-unified-net-pnl').evaluate('''e=>[...e.querySelectorAll('.pc-history-pnl-amount')].every(x=>{
          const r=document.createRange();r.selectNodeContents(x);return r.getClientRects().length===1&&r.getBoundingClientRect().right<=e.getBoundingClientRect().right+.5;
        })'''),(width,i,'net line clips')
    assert card.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
    assert card.locator('.pc-history-scroll').evaluate('''e=>{
      e.scrollLeft=e.scrollWidth;const b=e.getBoundingClientRect(),k=e.querySelector('.pc-unified-net-pnl').getBoundingClientRect();const ok=k.right<=b.right+1;e.scrollLeft=0;return ok;
    }'''),(width,'NET K/Z inaccessible')
    with page.expect_download() as dest:press(card.get_by_role('button',name='Excel İndir'))
    head,records=workbook(dest.value.path())
    assert len(head)==len(set(head))==56 and len(records)==len(CASES)
    for c,r in zip(CASES,records):
        raw=c['row']
        assert r['Bot']=='ALFA BOT' and r['Parite']==raw['sym'] and r['Kaynak']=='Kraken Spot'
        assert r['Son kapanış etiketi']==('Stop:' if c['mode'] in ('stop','tp1exit') else 'Son:')
        for field,key in [('Net K/Z','total'),('Son kapanış net K/Z','last'),('Toplam net K/Z (açık dahil)','total'),('Son kapanış K/Z (%)','lastPct'),('Toplam K/Z (%)','totalPct')]:
            value=c[key]
            if value is None: assert r[field] in ('','—'),(field,c['mode'],r[field])
            else: assert math.isclose(float(r[field]),value,abs_tol=1e-8),(field,c['mode'],r[field],value)
        if c['mode'] in ('entry','stop'):assert r['TP net (gerçekleşene dahil)'] in ('','—')
        else:assert math.isclose(float(r['TP net (gerçekleşene dahil)']),c['tp'],abs_tol=1e-8)
        for field,key in [('Komisyon','fees'),('Fonlama','funding'),('Hedef fiyatı','target'),('İzlenen son fiyat','mark'),('İşlem risk tutarı','riskCash')]:
            assert math.isclose(float(r[field]),raw[key],abs_tol=1e-8),(field,r[field],raw[key])
        assert 'ENTRY' in r['Gerçekleşmeler (TSİ)'] and 'Komisyon' in r['Gerçekleşmeler (TSİ)']
        assert r['Ekleme ayrıntıları (TSİ)']==''
    assert page.evaluate('JSON.stringify(fixture.session)===fixture.before')
    # Inspect a real split TP row. Details, source and all execution costs stay visible.
    summary=rows.nth(1)
    press(summary.locator('.pc-history-bot'))
    expect(summary.locator('..')).to_have_attribute('open','')
    expect(summary.locator('..')).to_contain_text('Açık K/Z:')
    expect(summary.locator('..')).to_contain_text('Kaynak: Kraken Spot')
    expect(summary.locator('..')).to_contain_text('Komisyon')
    # Losing fee evidence in the UI fixture cannot fabricate a last or TP net.
    page.evaluate("""()=>{delete fixture.session.history[1].fills[0].fee;
      window.dispatchEvent(new Event('pusula-alfa-paper-state'));}""")
    # Reopen to refresh the shared history where an adapter does not actively refresh rows.
    press(card.get_by_role('button',name='GEÇMİŞ İŞL.'))
    press(card.get_by_role('button',name='GEÇMİŞ İŞL.'))
    expect(rows.nth(1).locator('.pc-history-last-pnl .pc-history-pnl-amount')).to_have_text('—')
    expect(rows.nth(1).locator('.pc-history-tp-amount')).to_have_text('—')
    # Symbol remains a real source/timeframe chart action, not a label only.
    press(rows.nth(1).locator('.j-sym-link'))
    page.wait_for_function("window.__pcAlfaHost().curSym.src==='kraken'&&window.__pcAlfaHost().curTf.k==='1s'&&window.__pcAlfaHost().bars.length>0")
    expect(page.locator('#pcOrdPlaceBtn')).to_be_disabled()
    assert not page.evaluate('fixture.commands') and not errors,errors
    print('PASS',width,'10 original Alfa LONG/SHORT cases, XLSX all fields, missing fees, Kraken chart link',flush=True)
    page.close()

with sync_playwright() as p:
    wk=os.getenv('PUSULA_BROWSER_ENGINE')=='webkit'
    browser=p.webkit.launch() if wk else p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox','--disable-gpu','--disable-dev-shm-usage'])
    for width in map(int,os.getenv('PC_BOT_WIDTHS','1366 390').split()):check(browser,width)
    browser.close()
