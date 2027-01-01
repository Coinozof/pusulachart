"""Open Radar > RBB > Geçmiş İşl. on the real site with synthetic, read-only paper data."""
import os
import re
from urllib.parse import urlsplit
from xml.etree import ElementTree as ET
from zipfile import ZipFile

from playwright.sync_api import expect, sync_playwright
from history_contract import assert_history_cells

URL = os.getenv('PUSULA_TEST_URL', 'http://127.0.0.1:8789/')
assert urlsplit(URL).hostname in ('127.0.0.1', 'localhost', '::1')
FIXTURE = """()=>{
 const t=Date.UTC(2025,10,14,22,47),executed=Date.UTC(2025,10,15,7,0,6);
 const row={id:'fixture:1',status:'open',botTag:'REV-CZF',symbol:'BTCUSDT',frame:'30m',entry:240,entryAt:t,
   t,side:'LONG',initialQty:1,qty:.25,net:4.5,pnl:4.5,partial:true,tpAt:executed-6000,
   fills:[{kind:'TP1',at:executed,price:246.04,qty:.75,fee:.03,net:4.5}]};
 const session={market:'KRAKEN_SPOT_PAPER',state:'running',symbol:'BTCUSDT',frame:'30m',startedAt:t-60000,
   history:[row],cash:104.5,equity:107.68,unrealized:3.18,policy:{strategy:'rev75'}};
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
    # Tam Şeffaf used to replace the dark selected face with clear glass,
    # leaving white text over a light panel on phones.
    if width==390:
        page.evaluate("applyTheme('glass-neutral-clear',false)")
    history=card.get_by_role('button',name='GEÇMİŞ İŞL.')
    press(history)
    expect(history).to_have_attribute('aria-expanded','true')
    assert history.evaluate('''button=>{
        const s=getComputedStyle(button);
        const lum=rgb=>rgb.slice(4,-1).split(',').map(v=>Number(v)/255)
            .map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4)
            .reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
        const bg=s.backgroundColor,fg=s.webkitTextFillColor||s.color;
        if(!bg.startsWith('rgb(')||!fg.startsWith('rgb(')||s.backgroundImage!=='none')return false;
        const [lo,hi]=[lum(bg),lum(fg)].sort((a,b)=>a-b);
        return (hi+.05)/(lo+.05)>=4.5;
    }'''),(width,'selected history contrast')
    assert card.locator('.pc-unified-actions > button:not(.pc-resume-old)').evaluate_all('''buttons=>buttons.length===4 &&
        buttons.every(b=>b.scrollWidth<=b.clientWidth+1 && b.scrollHeight<=b.clientHeight+1)
    '''),(width,'bot section label overflow')
    detail=card.locator('.pc-unified-history-row')
    expect(detail).to_have_count(1)
    assert card.locator('div.pc-unified-history-summary').locator(':scope > span').all_inner_texts()==['Bot','Parite','Zaman','Yön','Giriş','TP','Çıkış','Kasa Bakiyesi','NET K/Z']
    summary=detail.locator('summary')
    assert_history_cells(summary,[['RBB-CZF','KRAKEN'],'BTCUSDT','30m','AL',['15.11-01:47','240,0 $'],['15.11-10:00','2,5% - 4,5 $'],['—','—'],'—'],(width,'Radar RBB row'))
    assert summary.locator('.pc-history-entry .pc-history-stamp').get_attribute('title').startswith('15.11.2025')
    expect(summary.locator('.pc-history-venue')).to_have_text('KRAKEN')
    # The three central merged fields are single, full-height cells. Split
    # rows align exactly, including the prior two NET K/Z lines.
    assert summary.evaluate('''s=>{
      const cells=[...s.children],top=cells[0].firstElementChild.getBoundingClientRect(),bottom=cells[0].lastElementChild.getBoundingClientRect();
      return [1,2,3,7].every(i=>cells[i].classList.contains('pc-history-merged')&&cells[i].children.length===0&&Math.abs(cells[i].getBoundingClientRect().height-cells[0].getBoundingClientRect().height)<1)
        &&[4,5,6,8].every(i=>Math.abs(cells[i].firstElementChild.getBoundingClientRect().top-top.top)<1&&Math.abs(cells[i].lastElementChild.getBoundingClientRect().top-bottom.top)<1);
    }'''),(width,'two-row cells do not align')
    last=summary.locator('.pc-history-last-pnl')
    total=summary.locator('.pc-history-total-pnl')
    def values(last_text,total_text,label='Son:'):
        expect(last.locator('.pc-history-pnl-label')).to_have_text(label)
        expect(total.locator('.pc-history-pnl-label')).to_have_text('Topl:')
        expect(last.locator('.pc-history-pnl-amount')).to_have_text(last_text)
        expect(total.locator('.pc-history-pnl-amount')).to_have_text(total_text)
    values('2,5% - 4,5 $','3,2% - 7,68 $')
    # All net values, labels and header fit their own grid cell. Very narrow
    # panels scroll the history region only, never the entire page.
    assert summary.locator('.pc-unified-net-pnl').evaluate('''e=>{
      const b=e.getBoundingClientRect(),lines=[...e.children];
      return lines.length===2&&lines.every(line=>[...line.children].every(child=>{
        const r=document.createRange();r.selectNodeContents(child);
        const t=r.getBoundingClientRect();
        return t.left>=b.left-.5&&t.right<=b.right+.5&&r.getClientRects().length===1;
      }))&&Math.abs(lines[0].firstChild.getBoundingClientRect().left-lines[1].firstChild.getBoundingClientRect().left)<.5;
    }'''), (width,'NET K/Z line overflow/align')
    assert card.evaluate('e=>e.scrollWidth<=e.clientWidth+1'),(width,'card overflow')
    assert summary.locator('.pc-history-parts').count()==0
    assert summary.locator(':scope > *').count()==9
    assert 'Kraken Spot' not in summary.inner_text()
    assert summary.evaluate('s=>[s,...s.children].every(el=>el.scrollWidth<=el.clientWidth+1)')
    assert summary.evaluate('''s=>[...s.querySelectorAll('.pc-history-stamp,.pc-history-symbol')].every(cell=>{
      const rc=cell.getBoundingClientRect(),range=document.createRange();
      range.selectNodeContents(cell);
      return Array.from(range.getClientRects()).every(v=>v.right<=rc.right+.5);
    })''')
    # The nine columns retain the full symbol and the date/time.
    assert summary.locator('.pc-history-symbol').evaluate('''e=>{
       const r=document.createRange();r.selectNodeContents(e);
       return r.getClientRects().length===1;
    }'''), (width,'abbreviated symbol wraps')
    assert card.locator('div.pc-unified-history-summary > span').evaluate_all('''cells=>cells.every(e=>{
      const b=e.getBoundingClientRect(),r=document.createRange();r.selectNodeContents(e);
      return Array.from(r.getClientRects()).every(x=>x.left>=b.left-.5&&x.right<=b.right+.5);
    })'''),(width,'column header overflow')
    press(summary)
    expect(detail).to_have_attribute('open','')
    expect(detail).to_contain_text('Yön: AL')
    expect(summary.locator('.pc-history-direction')).to_have_attribute('title','AL')
    expect(detail).to_contain_text('15.11.2025 10:00:06')
    expect(detail).to_contain_text('Gerçekleşen net K/Z: +4,50 $')
    expect(detail).to_contain_text('Giriş fiyatı: 240,0')
    expect(detail).to_contain_text('Çıkış fiyatı: —')
    expect(detail).to_contain_text('TP: TP1 246,0')
    expect(detail.locator('.pc-history-fill')).to_contain_text('Fiyat 246,0 · Miktar 0,75')
    expect(detail).to_contain_text('Kalan miktar: 0,25')
    expect(detail).to_contain_text('Açık K/Z: +3,18 $')
    expect(detail.locator('.pc-unified-history-detail')).to_contain_text('Kaynak: Kraken Spot')
    with page.expect_download() as dest:
        press(card.get_by_role('button',name='Excel İndir'))
    with ZipFile(dest.value.path()) as book:
        xml=ET.fromstring(book.read('xl/worksheets/sheet1.xml'))
        head,data=[[''.join(cell.itertext()) for cell in row] for row in xml.findall('.//{*}row')]
        exported=dict(zip(head,data))
        assert data[:4]==['RBB · Bulut','BTCUSDT','30d','AL']
        assert data[4].startswith('15.11.2025 01:47') and data[5]=='—'
        assert exported['Kaynak']=='Kraken Spot' and exported['Kapanış Sonrası Bakiye']==''
        assert [float(exported[k]) for k in ('Net K/Z','Gerçekleşen net K/Z','Açık K/Z','TP net (gerçekleşene dahil)','Kalan miktar')]==[7.68,4.5,3.18,4.5,.25]
        assert '15.11.2025 10:00:06' in exported['TP ayrıntıları (TSİ)']
        assert 'Fiyat 246,04' in exported['TP ayrıntıları (TSİ)'] and exported['TP gerçekleşmeleri']=='TP1 246,04'
        assert int(exported['TP gerçekleşme adedi'])==1
        assert '15.11.2025 10:00:06' in exported['TP son gerçekleşme (TSİ)']
        assert float(exported['TP toplam kapanan maliyet'])==180 and float(exported['TP toplam K/Z (%)'])==2.5
        assert [float(exported[k]) for k in ('Son kapanış net K/Z','Toplam net K/Z (açık dahil)','Son kapanış K/Z (%)','Toplam K/Z (%)')]==[4.5,7.68,2.5,3.2]
    assert page.evaluate('JSON.stringify(fixture.session)===fixture.before')
    # A later ADD (mirrored in two arrays) must neither replace the latest
    # actual closing fill nor apply the new blended cost to the earlier TP.
    page.evaluate("""()=>{
      const s=fixture.session,r=s.history[0],add={kind:'ADD',at:r.fills[0].at+1800000,price:260,qty:.75};
      r.partial=false;r.addFills=[add];r.fills.push({...add});r.reentryCycle=1;
      r.qty=1;r.basisEntry=255;s.unrealized=2;
      window.dispatchEvent(new Event('pusula-spot-paper-state'));
    }""")
    expect(detail).to_have_attribute('open','')
    values('2,5% - 4,5 $','1,49% - 6,5 $')
    expect(detail).to_contain_text('AL-EKLE')
    # Close a later quarter at its own blended cost 0.25*255, not 0.25*240.
    page.evaluate("""()=>{
      const s=fixture.session,r=s.history[0];
      r.fills.push({kind:'TP2',at:r.fills[0].at+3600000,price:265.28,qty:.25,fee:.02,net:2.55});
      r.qty=.75;r.pnl=r.net=7.05;s.unrealized=-2;
      // A later ENTRY is not a realization, even if it spuriously has a net.
      r.fills.push({kind:'ENTRY',at:r.fills[0].at+7200000,price:265,qty:.1,net:99});
      window.dispatchEvent(new Event('pusula-spot-paper-state'));
    }""")
    values('4% - 2,55 $','1,16% - 5,05 $')
    expect(summary.locator('.pc-history-tp-stamp')).to_have_text('2 TP · son 15.11-11:00')
    expect(summary.locator('.pc-history-tp-amount')).to_have_text('2,89% - 7,05 $')
    # Negative open mark can put the total below zero while latest TP is up.
    page.evaluate("""()=>{fixture.session.unrealized=-10;window.dispatchEvent(new Event('pusula-spot-paper-state'));}""")
    values('4% - 2,55 $','-0,68% - -2,95 $')
    expect(last).to_have_attribute('data-pnl-tone','profit')
    expect(total).to_have_attribute('data-pnl-tone','loss')
    # Latest net missing: never substitute the previous positive TP.
    page.evaluate("""()=>{
      const r=fixture.session.history[0];delete r.fills.find(f=>f.kind==='TP2').net;
      window.dispatchEvent(new Event('pusula-spot-paper-state'));
    }""")
    values('—','-0,68% - -2,95 $')
    expect(summary.locator('.pc-history-tp-stamp')).to_have_text('2 TP · son 15.11-11:00')
    expect(summary.locator('.pc-history-tp-amount')).to_have_text('—')
    # Zero is a real value if recorded.
    page.evaluate("""()=>{
      const s=fixture.session,r=s.history[0];r.fills.find(f=>f.kind==='TP2').net=0;r.net=r.pnl=4.5;s.unrealized=-4.5;
      window.dispatchEvent(new Event('pusula-spot-paper-state'));
    }""")
    values('0% - 0 $','0% - 0 $')
    # No denominator or live mark: retain known dollars, never invent a ratio.
    page.evaluate("""()=>{
      const s=fixture.session,r=s.history[0];delete r.fills[0].qty;delete r.initialQty;r.fills=r.fills.filter(f=>f.kind!=='ENTRY');delete s.unrealized;
      window.dispatchEvent(new Event('pusula-spot-paper-state'));
    }""")
    values('— - 0 $','—')
    # Pending target and an old partial flag are not a fill.
    page.evaluate("""()=>{
      const s=fixture.session,r=s.history[0];r.fills=[];r.partial=true;r.net=r.pnl=0;r.initialQty=1;r.target=300;delete r.addFills;delete r.reentryCycle;
      window.dispatchEvent(new Event('pusula-spot-paper-state'));
    }""")
    expect(summary.locator('.pc-history-tp-stamp')).to_have_text('—')
    expect(summary.locator('.pc-history-tp-amount')).to_have_text('—')
    values('—','—')
    expect(detail).to_contain_text('Açık K/Z: —')
    # Closed position: a profitable early TP and a worse last exit must be
    # separately shown, including their signs and own cost denominators.
    page.evaluate("""()=>{
      const s=fixture.session,r=s.history[0];
      r.status='closed';r.qty=0;r.exitAt=r.t=Date.UTC(2025,10,15,8,35);
      r.net=r.pnl=3.07;r.fills=[{kind:'TP1',at:r.exitAt-3600000,qty:.75,net:4.5}];
      window.dispatchEvent(new Event('pusula-spot-paper-state'));
    }""")
    values('—','1,28% - 3,07 $')
    page.evaluate("""()=>{
      const r=fixture.session.history[0];r.fills.push({kind:'STOP',at:r.exitAt,qty:.25,net:-1.43,cashAfter:103.07});
      window.dispatchEvent(new Event('pusula-spot-paper-state'));
    }""")
    values('-2,38% - -1,43 $','1,28% - 3,07 $','Stop:')
    expect(last).to_have_attribute('data-pnl-tone','loss')
    expect(total).to_have_attribute('data-pnl-tone','profit')
    expect(summary.locator('.pc-history-cash')).to_have_text('103,07 USDT')
    expect(detail).to_contain_text('Kapanış sonrası kasa: 103,07 USDT')
    expect(detail).to_contain_text('Kapalı')
    expect(summary.locator('.pc-history-parts')).to_have_count(0)
    expect(detail.locator('.pc-unified-history-detail')).to_contain_text('Kaynak: Kraken Spot')
    assert summary.locator('.pc-history-stamp').last.inner_text()=='15.11-11:35'
    # TP-free direct reversal: use the complete net even when a settled cost
    # such as funding makes that differ from the recorded final execution.
    page.evaluate("""()=>{
      const s=fixture.session,r=s.history[0];r.side='LONG';r.reason='REV_EXIT';
      r.fills=[{kind:'SHORT',at:r.exitAt,qty:1,price:243,net:3}];r.net=r.pnl=2.4;
      window.dispatchEvent(new Event('pusula-spot-paper-state'));
    }""")
    values('1% - 2,4 $','1% - 2,4 $')
    expect(detail.locator('.pc-history-fill')).to_contain_text(' · SAT · ')
    assert page.evaluate("fixture.session.history[0].fills[0].kind")=='SHORT'
    expect(last).to_have_attribute('data-pnl-tone','profit')
    # TP-free stop closes the whole original quantity, both rows repeat the
    # total and Stop remains red (even a profitable trailing stop).
    page.evaluate("""()=>{
      const r=fixture.session.history[0];r.reason='STOP';r.fills=[{kind:'STOP',at:r.exitAt,qty:1,price:236,net:-4}];r.net=r.pnl=-3.6;
      window.dispatchEvent(new Event('pusula-spot-paper-state'));
    }""")
    values('-1,5% - -3,6 $','-1,5% - -3,6 $','Stop:')
    expect(last).to_have_attribute('data-pnl-tone','loss')
    expect(total).to_have_attribute('data-pnl-tone','loss')
    # A generic actual exit still uses a reliable recorded stop reason.
    page.evaluate("""()=>{fixture.session.history[0].fills[0].kind='EXIT';window.dispatchEvent(new Event('pusula-spot-paper-state'));}""")
    values('-1,5% - -3,6 $','-1,5% - -3,6 $','Stop:')
    page.evaluate("""()=>{
      const r=fixture.session.history[0];r.fills[0].kind='STOP';r.fills[0].net=2;r.net=r.pnl=1.2;
      window.dispatchEvent(new Event('pusula-spot-paper-state'));
    }""")
    values('0,5% - 1,2 $','0,5% - 1,2 $','Stop:')
    expect(last).to_have_attribute('data-pnl-tone','loss')
    expect(total).to_have_attribute('data-pnl-tone','profit')
    # Old import with an explicit final stop reason and known total; no
    # partial records or flags. The total is known, not a guessed fill.
    page.evaluate("""()=>{
      const r=fixture.session.history[0];r.fills=[];r.reason='SL';r.net=r.pnl=-2.4;
      delete r.tpAt;delete r.partial;delete r.lastTpQty;
      window.dispatchEvent(new Event('pusula-spot-paper-state'));
    }""")
    values('-1% - -2,4 $','-1% - -2,4 $','Stop:')
    # A prior TP flag on an old stopped row means the final amount is not
    # recoverable from its total. Keep it unknown instead of fabricating.
    page.evaluate("""()=>{fixture.session.history[0].tp1Hit=true;window.dispatchEvent(new Event('pusula-spot-paper-state'));}""")
    values('—','-1% - -2,4 $','Stop:')
    with page.expect_download() as dest:
        press(card.get_by_role('button',name='Excel İndir'))
    with ZipFile(dest.value.path()) as book:
        xml=ET.fromstring(book.read('xl/worksheets/sheet1.xml'))
        h,data=[[''.join(cell.itertext()) for cell in row] for row in xml.findall('.//{*}row')]
        exported=dict(zip(h,data))
        assert len(h)==56 and exported['Son kapanış etiketi']=='Stop:' and exported['Son kapanış net K/Z'] in ('','—')
        assert float(exported['Toplam net K/Z (açık dahil)'])==-2.4
    # At typical dollar/percent sizes, both rows stay fully visible even at
    # 320px. Very long values enlarge the history's OWN scroll region.
    page.evaluate("""()=>{
      const s=fixture.session,r=s.history[0],open=structuredClone(r);
      r.net=r.pnl=-.43;r.entry=100;r.reason='STOP';r.fills=[{kind:'TP1',at:r.exitAt-3600000,qty:.75,net:1},{kind:'STOP',at:r.exitAt,qty:.25,net:-1.43}];
      open.id='fixture:2';open.status='open';open.entry=240;open.qty=.25;open.stop=250;open.reason='STOP';open.net=open.pnl=4.5;
      open.fills=[{kind:'TP1',at:open.entryAt+3600000,qty:.75,net:4.5}];s.history.push(open);s.unrealized=3.18;
      window.dispatchEvent(new Event('pusula-spot-paper-state'));
    }""")
    expect(card.locator('.pc-unified-history-row')).to_have_count(2)
    groups=card.locator('.pc-unified-history-row')
    # WebKit snaps even literal 2px/1px borders to device pixels at
    # fractional DPR (desktop 1.4). Compare to those exact CSS widths
    # rendered at the same scale, without relaxing the separator contract.
    thick,thin=page.evaluate("""()=>{
      const probe=document.createElement('div');
      probe.style.cssText='position:absolute;visibility:hidden;border-top:2px solid;border-bottom:1px solid';
      document.body.append(probe);
      const style=getComputedStyle(probe),widths=[style.borderTopWidth,style.borderBottomWidth];
      probe.remove();return widths;
    }""")
    assert float(thick.removesuffix('px'))>float(thin.removesuffix('px'))>0
    assert groups.first.evaluate('e=>getComputedStyle(e).borderBottomWidth')==thick
    assert groups.last.evaluate('e=>getComputedStyle(e).borderBottomWidth')==thin
    assert groups.first.locator('.pc-history-entry .pc-history-price').evaluate('e=>getComputedStyle(e).borderTopWidth')==thin
    scroll=card.locator('.pc-history-scroll')
    # Nine full-width fields may require the table (not the card/page)
    # to scroll on phones; the rightmost NET K/Z must be reachable.
    assert scroll.evaluate('''e=>{
      e.scrollLeft=e.scrollWidth;
      const b=e.getBoundingClientRect(),net=e.querySelector('.pc-unified-net-pnl').getBoundingClientRect();
      const reachable=net.right<=b.right+1;e.scrollLeft=0;return reachable;
    }'''),(width,'rightmost K/Z inaccessible')
    # Larger real ledger values never fragment the numeric line.
    page.evaluate("""()=>{
      const s=fixture.session,open=s.history[1];
      open.net=open.pnl=123456789.11;open.fills[0].net=open.net;
      window.dispatchEvent(new Event('pusula-spot-paper-state'));
    }""")
    assert card.locator('.pc-unified-net-pnl').last.evaluate('''e=>[...e.querySelectorAll('.pc-history-pnl-line .pc-history-pnl-amount')].every(x=>{
      const r=document.createRange();r.selectNodeContents(x);
      return r.getClientRects().length===1&&r.getBoundingClientRect().right<=e.getBoundingClientRect().right+.5;
    })'''),(width,'long amounts wrap')
    assert card.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
    # Both price cells and their titles use the same precision. Band
    # boundaries belong to the higher band; a tiny valid quote isn't zero.
    bands=[(.000001,'<0,0001'),(.00005,'0,0001'),(.25,'0,2500'),(.99996,'1,0000'),
           (1,'1,000'),(5.123456000000001,'5,123'),(9.9999,'10,000'),
           (10,'10,00'),(62.345,'62,35'),(99.999,'100,00'),
           (100,'100,0'),(375.86,'375,9'),(999.99,'1.000,0'),
           (1000,'1.000'),(49321.876540000005,'49.322'),(1234567.5,'1.234.568')]
    page.evaluate("""prices=>{
      const s=fixture.session,base=s.history[0];
      s.history=prices.map((entry,i)=>({...base,id:'band:'+i,entry,exitPrice:prices[prices.length-1-i],cashAfter:12345678.09+i,fills:[],
        stop:entry,mark:entry,target:entry,initStop:entry,tp1:entry,tp2:entry,tp3:entry,basisEntry:entry}));
      window.dispatchEvent(new Event('pusula-spot-paper-state'));
    }""",[x for x,_ in bands])
    expect(groups).to_have_count(len(bands))
    for col,cases in [('entry',bands),('exit',bands[::-1])]:
        prices=groups.locator('.pc-history-'+col+' .pc-history-price')
        actual=prices.evaluate_all("els=>els.map(e=>[e.textContent,e.title])")
        assert actual==[[p+' $',p+' USDT'] for _,p in cases],(width,col,actual)
    for label in ('Giriş fiyatı','Çıkış fiyatı','Stop','İzlenen son fiyat','Hedef fiyatı','İlk stop fiyatı',
                  'TP1 hedefi','TP2 hedefi','TP3 hedefi','Ağırlıklı kalan giriş fiyatı'):
        fields=groups.locator('.pc-unified-history-detail p').filter(has_text=re.compile('^'+label+': ')).locator('.pc-history-value')
        # For closed Kraken entries the journal marks at the exit price.
        cases=bands[::-1] if label in ('Çıkış fiyatı','İzlenen son fiyat') else bands
        assert fields.all_text_contents()==[p for _,p in cases],(width,label,fields.all_text_contents())
    with page.expect_download() as dest:
        press(card.get_by_role('button',name='Excel İndir'))
    with ZipFile(dest.value.path()) as book:
        xml=ET.fromstring(book.read('xl/worksheets/sheet1.xml'))
        h,*rows=[[''.join(cell.itertext()) for cell in row] for row in xml.findall('.//{*}row')]
        assert len(h)==56 and len(rows)==len(bands)
        assert [float(r[h.index('Kapanış Sonrası Bakiye')]) for r in rows]==[12345678.09+i for i in range(len(bands))]
        assert groups.locator('.pc-history-cash').first.inner_text()=='12.345.678,09 USDT'
        for label in ('Giriş fiyatı','Stop','Hedef fiyatı','İlk stop fiyatı','TP1 hedefi','TP2 hedefi','TP3 hedefi','Ağırlıklı kalan giriş fiyatı'):
            assert [float(row[h.index(label)]) for row in rows]==[x for x,_ in bands],label
        for label in ('Çıkış fiyatı','İzlenen son fiyat'):
            assert [float(row[h.index(label)]) for row in rows]==[x for x,_ in bands[::-1]],label
    assert not page.evaluate('fixture.commands') and not errors,errors
    print('PASS',width,'RBB - compact TSİ, Kraken, TP and open mark, XLSX, refresh',flush=True)
    page.close()

with sync_playwright() as pw:
    webkit=os.getenv('PUSULA_BROWSER_ENGINE')=='webkit'
    browser=pw.webkit.launch() if webkit else pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox','--disable-gpu','--disable-dev-shm-usage'])
    for w in map(int,os.getenv('PC_BOT_WIDTHS','1366 320 390 430').split()):
        check(browser,w)
    browser.close()
