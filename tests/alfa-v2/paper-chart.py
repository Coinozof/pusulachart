"""Alfa forward chart: actual journal clicks and filled marker positions, no orders or remote APIs."""
import os
import sys
from time import time
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:9281/')
assert urlsplit(URL).hostname in ('localhost','127.0.0.1','::1')
H=3600000
end=int(time())//3600*H
kraken=[[t//1000,'100','104','96','100','100','10',8] for t in range(end-300*H,end+1,H)]
usdm=[[t,'100','104','96','100','10',t+H-1,'1000',8,'5','500','0'] for t in range(end-300*H,end+1,H)]
fixture="""end=>{
 const H=3600000,base={market:'KRAKEN_SPOT_PAPER',cloudPaper:true,testExchange:'kraken',
 botTag:'ALFA BOT',source:'ai_sim',quote:'USDT',sym:'BTCUSDT',symbol:'BTCUSDT',tf:'1h',
 status:'open',side:'LONG',entry:100.25,entryAt:end-3*H+21000,stop:97,target:103,qty:1,mark:100,pnl:-.25};
 const history=[{...base,id:'open'},
 {...base,id:'closed',status:'closed',side:'SHORT',entryAt:end-200*H+5000,entry:99,
 exitAt:end-196*H+19000,t:end-196*H+19000,exit:99.96,pnl:-.96,reason:'SL'},
 {...base,id:'other-frame',tf:'4h',entry:101,entryAt:end-2*H},
 {...base,id:'other-symbol',sym:'ETHUSDT',symbol:'ETHUSDT',entry:101}];
 const session={state:'paused',startedAt:1234,policy:{},history,config:{symbols:['BTCUSDT','ETHUSDT']},warmReady:true};
 PusulaAccountWorkspace.alfaCloudRead=()=>({loaded:true,busy:false,session,archives:[{history:[history[1]]}],checkedAt:Date.now()});
 PusulaAccountWorkspace.alfaCloudControl=async action=>{if(action!=='status')throw Error('paper session modified!')};
 window.__before=JSON.stringify(history);
 const paint=window.__pcPaintOtherBots;
 window.__pcPaintOtherBots=(ctx,e)=>{
   const labels=[],triangles=[],text=ctx.fillText,move=ctx.moveTo;
   ctx.fillText=function(s,x,y,...a){labels.push([s,x]);return text.call(this,s,x,y,...a);};
   ctx.moveTo=function(x,y){if(this.fillStyle==='#ff7900')triangles.push([x,y]);return move.call(this,x,y);};
   try{paint(ctx,e);}finally{ctx.fillText=text;ctx.moveTo=move;}
   const check=(t,p)=>{const i=e.bars.findIndex(b=>t>=b.t&&t<b.t+e.curTf.ms);
     return triangles.some(([x,y])=>Math.abs(x-e.xOf(i)-Math.max(3,e.bw*.38))<.01&&Math.abs(y-e.y(p))<.01);};
   window.__probe={key:e.curSym.s,tf:e.curTf.k,labels:labels.map(l=>l[0]),count:triangles.length,
      entry:check(history[1].entryAt,history[1].entry),exit:check(history[1].exitAt,history[1].exit),
      open:check(history[0].entryAt,history[0].entry)};
 };
}"""
def check(page,width):
    mobile=width<768
    def hit(selector):
        button=page.locator(selector)
        (button.tap if mobile else button.click)()
    def journal():
        if mobile:
            hit('#pcMobRingLaunch')
            hit('#pcMobRingDialog [data-ring-group=trade]')
            hit('#pcMobRingDialog [data-ring-action=trade-journal]')
        else:
            hit('#btnJournal')
            hit('[data-j-view=backtest]')
        page.locator('#j-test-device').select_option('cloud')
        expect(page.locator('#j-list [data-jsym=BTCUSDT][data-jtf="1h"]')).to_have_count(2)
    def select(index):
        button=page.locator('#j-list [data-jsym=BTCUSDT][data-jtf="1h"]').nth(index)
        (button.tap if mobile else button.click)()
    page.set_default_timeout(14000)
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
    page.route_web_socket('**/*',lambda ws:None)
    page.route('https://api.kraken.com/0/public/OHLC?pair=XBTUSDT&interval=60',
        lambda r:r.fulfill(json={'error':[],'result':{'XBTUSDT':kraken}},headers={'access-control-allow-origin':'*'}))
    page.route('**/fapi/v1/klines?**',lambda r:r.fulfill(json=usdm,headers={'access-control-allow-origin':'*'}))
    page.add_init_script("""if(!localStorage.getItem('pusula_terminal_v5')){
        localStorage.setItem('pusula_terminal_v5',JSON.stringify({symKey:'BTCUSDT.P',tfKey:'1s'}));
        localStorage.setItem('pusula_chart_other_bots_v1',JSON.stringify({alfa:{attached:true,visible:true}}));}""")
    page.goto(URL+'?mobile-ring=1&botCardV3=preview',wait_until='domcontentloaded')
    page.wait_for_function('window.PusulaAlfaPaperChart && window.__pcPaintOtherBots && !!document.querySelector("#chartBotOrb-alfa")')
    assert page.evaluate("__pcAlfaHost().curTf.k")=='1s'
    page.evaluate(fixture,end)
    journal()
    select(1)
    page.wait_for_function("window.__probe?.key==='BTCUSDT-KRAKEN'&&__probe.entry&&__probe.exit")
    out=page.evaluate("__probe")
    assert out['tf']=='1s' and out['count']==2 and 'SHORT' in out['labels'] and '(-0,96$)' in out['labels'],out
    expect(page.locator('#alfaChartNotice')).to_contain_text('1 sa')
    expect(page.locator('#pcOrdPlaceBtn')).to_be_disabled()
    expect(page.locator('#mtdPlaceBtn')).to_be_disabled()
    print('PASS',width,'Kraken 1h closed row focus, exact markers, archived duplicate skipped',flush=True)
    journal()
    select(0)
    page.wait_for_function("window.__probe?.open&&__probe?.key==='BTCUSDT-KRAKEN'")
    assert not page.evaluate("__probe.entry")
    assert page.evaluate("JSON.stringify(PusulaAccountWorkspace.alfaCloudRead().session.history)===__before")
    page.evaluate("()=>document.querySelector('#chartBotOrb-alfa .ict-drawer [aria-pressed]').click()")
    page.wait_for_function("!__probe.open&&__probe.count===0")
    page.evaluate("()=>document.querySelector('#chartBotOrb-alfa .ict-drawer [aria-pressed]').click()")
    page.wait_for_function("__probe.open")
    print('PASS',width,'same pair, open row and eye, no ledger write',flush=True)
    if width in (1366,390):
        if mobile:
            hit('#pcMobRingLaunch')
            hit('#pcMobRingDialog [data-ring-group=radar]')
            hit('#pcMobRingDialog .ring-center')
        else:
            hit('#workspaceRail [data-dock=scan]')
        hit('#scAlfaBotBtn')
        history=page.locator('[data-unified-bot=alfa]').get_by_text('GEÇMİŞ İŞL.',exact=True)
        (history.tap if mobile else history.click)()
        row=page.locator('[data-unified-bot=alfa] .pc-unified-history-row button.j-sym-link').nth(1)
        (row.tap if mobile else row.click)()
        page.wait_for_function("__probe.exit&&__probe.entry")
        print('PASS',width,'Alfa > Geçmiş İşl. > BTCUSDT (closed)',flush=True)
    if width==1366:
        page.evaluate("""end=>{
          const h=__pcAlfaHost(),p={id:'pa2-loc',mode:'PAPER',sym:'BTCUSDT',direction:'SHORT',tf:'1h',status:'CLOSED',
            entryTs:end-8*3600000+1000,entry:101,exitTs:end-5*3600000+5000,exitPrice:99,
            qty:1,sl:105,tp1:100,tp2:99,realizedPnl:2,confidence:90,closeReason:'TP2_TARGET'};
          if(h.syncAlfaJournal([p],{initialEquity:1000},false)!==1)throw Error('fixture rejected');
        }""",end)
        journal()
        page.locator('#j-test-device').select_option('legacy')
        select(0)
        page.wait_for_function("window.__probe?.key==='BTCUSDT.P'&&__probe.count===2&&__probe.labels.includes('SHORT')")
        assert page.evaluate("!__probe.labels.includes('LONG')&&__pcAlfaHost().curSym.id==='BTCUSDT'")
        expect(page.locator('#pcOrdPlaceBtn')).to_be_enabled()
        page.evaluate("()=>document.querySelector('#chartBotOrb-alfa .ict-drawer [aria-pressed]').click()")
        page.evaluate("()=>document.querySelector('#chartBotOrb-alfa .ict-drawer [aria-pressed]').click()")
        expect(page.locator('#alfaChartNotice button')).to_be_visible()
        assert page.evaluate("__pcAlfaHost().curSym.src==='bnf'")
        hit('#alfaChartNotice button')
        page.wait_for_function("__probe.key==='BTCUSDT-KRAKEN'&&__probe.open")
        print('PASS',width,'legacy local journal → Binance USD-M, then explicit Kraken shortcut',flush=True)
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function("__pcAlfaHost().curSym.src==='kraken'&&__pcAlfaHost().bars.length>0")
    expect(page.locator('#pcOrdPlaceBtn')).to_be_disabled()
    print('PASS',width,'Kraken preserved on reload, read-only',flush=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
    for width in map(int,sys.argv[1:] or [1366,390,320,430]):
        page=browser.new_page(viewport={'width':width,'height':850},is_mobile=width<768,has_touch=width<768,locale='tr-TR',service_workers='block')
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        try:
            check(page,width)
            assert not errors,errors
        except Exception:
            print('Diagnostics:',errors,page.evaluate('({probe:window.__probe,notice:document.querySelector("#alfaChartNotice")?.textContent})'),flush=True)
            raise
        finally:
            page.close()
    browser.close()
