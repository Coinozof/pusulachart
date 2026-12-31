"""Radar → Alfa on a Kraken chart, isolated with public market and paper-session fixtures."""
import os
from time import time
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright,expect

URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8789/')
assert urlsplit(URL).hostname in ('localhost','127.0.0.1','::1')
H=3600000
end=int(time())//3600*H
kraken=[[t//1000,'100','104','96','100','100','10',8] for t in range(end-300*H,end+1,H)]
markets={'XBTUSDT':{'status':'online','altname':'XBTUSDT','wsname':'XBT/USDT'},
         'CCUSDT':{'status':'online','wsname':'CC/USDT'},
         'BS':{'status':'cancel_only','altname':'BNBUSDT'},'USD':{'status':'online','altname':'BTCUSD'}}
fixture="""()=>{
 const h=window.__pcIctHost;
 window.__pcIctHost=()=>({...h(),syms:[],favs:[],favLists:[],request:()=>{throw Error('USD-M not permitted')}});
 window.__alfaFixture={session:null,starts:[],get saved(){return JSON.parse(PusulaPaperRuntime.create('alfa-v2').dataStorage.getItem('pc-unified-card-v3:alfa'))}};
 const f=__alfaFixture;
 PusulaAccountWorkspace.alfaCloudRead=()=>({loaded:true,busy:false,session:f.session,archives:[],checkedAt:Date.now()});
 PusulaAccountWorkspace.alfaCloudControl=async(action,config)=>{
   if(action==='status')return true;
   if(action!=='start')throw Error('Unexpected action '+action);
   f.starts.push(config);f.session={startedAt:1234,market:'KRAKEN_SPOT_PAPER',warmReady:true,history:[],config,state:'running',policy:config.wallet.cardPolicy};
   window.dispatchEvent(new Event('pusula-alfa-paper-state'));return true;
 };
 window.dispatchEvent(new Event('pusula-alfa-paper-state'));
}"""

def check(browser,width,theme):
    phone=width<768
    pg=browser.new_page(viewport={'width':width,'height':880},has_touch=phone,is_mobile=phone,locale='tr-TR',service_workers='block')
    pg.set_default_timeout(14000)
    errors=[]
    pg.on('pageerror',lambda e:errors.append(str(e)))
    pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
    pg.route_web_socket('**/*',lambda ws:None)
    pg.route('https://api.kraken.com/0/public/OHLC?**',lambda r:r.fulfill(json={'error':[],'result':{'XBTUSDT':kraken}},headers={'access-control-allow-origin':'*'}))
    def assets(r):
        assert r.request.method=='GET' and 'authorization' not in r.request.headers
        if width==320 and not failed:
            failed.append(True)
            r.fulfill(status=503,body='error',headers={'access-control-allow-origin':'*'})
        else:
            r.fulfill(json={'error':[],'result':markets},headers={'access-control-allow-origin':'*'})
    failed=[]
    pg.route('https://api.kraken.com/0/public/AssetPairs',assets)
    pg.add_init_script("if(!localStorage.getItem('pusula_terminal_v5'))localStorage.setItem('pusula_terminal_v5',JSON.stringify({symKey:'BTCUSDT-KRAKEN',tfKey:'1s',theme:'"+theme+"'}))")
    def hit(loc):
        if phone: loc.tap()
        else: loc.click()
    def radar():
        pg.wait_for_function('window.PusulaAccountWorkspace && !!document.getElementById("scAlfaBotBtn")')
        pg.evaluate(fixture)
        assert pg.evaluate("__pcIctHost().curSym.s")== 'BTCUSDT-KRAKEN'
        if phone:
            hit(pg.locator('#pcMobRingLaunch'))
            hit(pg.locator('#pcMobRingDialog [data-ring-group=radar]'))
            hit(pg.locator('#pcMobRingDialog').get_by_role('button',name='Alfa Bot',exact=True))
        else:
            if not pg.locator('#scAlfaBotBtn').is_visible():
                hit(pg.locator('#workspaceRail [data-dock=scan]'))
            if not card.is_visible():
                hit(pg.locator('#scAlfaBotBtn'))
        expect(card).to_be_visible()
        expect(scope.locator('option[value=__pair_search]')).to_contain_text('Kraken Spot')
    card=pg.locator('[data-unified-bot=alfa]')
    scope=card.locator('[data-field=scope]')
    test=card.locator('[data-field=test]')
    picker=card.locator('.pc-bot-pair-picker')
    pg.goto(URL+'?botCardV3=preview&mobile-ring=1',wait_until='domcontentloaded')
    radar()
    expect(pg.locator('html')).to_have_attribute('data-theme',theme)
    if width==320:
        scope.select_option('__pair_search')
        expect(picker).to_contain_text('listesi alınamadı')
        expect(picker.locator('button.symbol-result')).to_have_count(0)
        hit(picker.get_by_role('button',name='İptal',exact=True))
    if width==430:
        scope.select_option('current')
    else:
        scope.select_option('__pair_search')
        expect(picker.locator('[data-kraken-symbol]')).to_have_count(2)
        assert picker.evaluate('(el)=>el.scrollWidth<=el.clientWidth+1')
        assert not any(x in picker.inner_text() for x in ('.P','Yahoo','Binance','BNB','Bitstamp'))
        picker.locator('input').fill('xbt' if phone else 'BTC/USDT')
        expect(picker.locator('button.symbol-result')).to_have_count(1)
        if os.getenv('PAIR_CAPTURE'):pg.screenshot(path=os.path.join(os.environ['PAIR_CAPTURE'],'kraken-'+str(width)+'.png'))
        hit(picker.locator('[data-kraken-symbol=BTCUSDT]'))
        expect(scope).to_have_value('kraken:BTCUSDT')
    for key,val in [('frame','1h'),('strategy','all'),('leverage','1'),('allocation','percent')]:
        card.locator('[data-field='+key+']').select_option(val)
    for key,val in [('cash','1000'),('available','1000'),('amount','10')]:
        card.locator('[data-field='+key+']').fill(val)
    hit(card.get_by_role('button',name='KAYDET',exact=True))
    expect(scope).to_have_value('kraken:BTCUSDT')
    expect(test).to_be_disabled()
    assert pg.evaluate("__alfaFixture.saved.scope==='kraken:BTCUSDT' && __alfaFixture.saved._saved && !__alfaFixture.starts.length")
    if width==1366:
        pg.reload(wait_until='domcontentloaded')
        radar()
        expect(scope).to_have_value('kraken:BTCUSDT')
        expect(test).to_be_disabled()
        assert not pg.evaluate('__alfaFixture.starts.length')
    hit(card.get_by_role('button',name='BOTU BAŞLAT'))
    expect(scope).to_be_disabled()
    expect(card.get_by_role('button',name='BOTU DURDUR')).to_be_enabled()
    starts=pg.evaluate('__alfaFixture.starts')
    assert len(starts)==1 and starts[0]['symbols']==['BTCUSDT'] and starts[0]['scope']=='kraken:BTCUSDT' and starts[0]['frame']=='1h'
    assert not errors,errors
    print('PASS',width,theme,'Kraken-only, correct scope, explicit start, no USD-M fallback',flush=True)
    pg.close()

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
    for width,theme in [(320,'neo-white'),(390,'neo-black'),(430,'neo-white'),(1366,'dark-basalt')]:
        check(browser,width,theme)
    browser.close()
