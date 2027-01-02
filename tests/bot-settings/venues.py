"""Radar > Liste seç > Parite seç, with isolated account/catalogue fixtures."""
import os
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

URL = os.getenv('PUSULA_TEST_URL', 'http://127.0.0.1:8789/')
assert urlsplit(URL).hostname in ('127.0.0.1','localhost','::1')
GEARS = {'alfa':'#scAlfaBotBtn','rev':'#revSettings','avwap':'#scAvwap3xPerfBtn',
         'czf':'#scCzfMtfPerfBtn','ict':'#scIctBotBtn',
         **{k:'#'+k+'Settings' for k in ('senior','hybrid','sniper','star','bakome','darula','apex','fractal','obvx','range')}}
CLOUD = ('alfa','rev','avwap')
MARKETS = {'XBTUSDT':{'status':'online','altname':'XBTUSDT','wsname':'XBT/USDT'},
           'ETHUSDT':{'status':'online','altname':'ETHUSDT','wsname':'ETH/USDT'}}
MOCK = """()=>{
  const venues=window.PCVenues;
  window.PCVenues={...venues,
    venues:()=>['kraken','coinbase','okx','binance'].map(id=>({id,spot:true,futures:id==='okx'||id==='binance'})),
    catalog:async(venue,kind)=>{
      const src=venue==='binance'?(kind==='spot'?'bn':'bnf'):venue==='kraken'?'kraken':'venue';
      if(venue==='okx')await new Promise(resolve=>setTimeout(resolve,150));
      return ['BTC','ETH'].map(base=>{
        const quote='USDT',s=src==='kraken'?base+quote+'-KRAKEN':src==='venue'?base+'-'+quote+'-'+venue.toUpperCase()+'-'+(kind==='futures'?'F':'S'):base+quote+(kind==='spot'?'':'.P');
        return Object.freeze({base,quote,venue,kind,s,id:s,n:base,src,c:'kripto',d:2});
      });
    }
  };
  const empty=()=>({loaded:true,busy:false,session:null,archives:[],checkedAt:Date.now()});
  const api=PusulaAccountWorkspace;
  api.alfaCloudRead=api.readSpotState=api.avwapCloudRead=empty;
  for(const name of ['alfa-paper-state','spot-paper-state','avwap-paper-state']){
    window.dispatchEvent(new Event('pusula-'+name));
  }
}"""

def check(browser,width):
    phone=width<768
    pg=browser.new_page(viewport={'width':width,'height':880},has_touch=phone,is_mobile=phone,locale='tr-TR',service_workers='block')
    pg.set_default_timeout(30000)
    errors=[]
    pg.on('pageerror',lambda e:errors.append(str(e)))
    pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) and r.request.method=='GET' else r.abort())
    pg.route_web_socket('**/*',lambda ws:None)
    pg.route('https://api.kraken.com/0/public/AssetPairs',lambda r:r.fulfill(json={'error':[],'result':MARKETS},headers={'access-control-allow-origin':'*'}))
    info={'symbols':[{'symbol':'BTCUSDT','baseAsset':'BTC','quoteAsset':'USDT','status':'TRADING','contractType':'PERPETUAL','pricePrecision':2}]}
    pg.route('https://fapi.binance.com/fapi/v1/exchangeInfo',lambda r:r.fulfill(json=info,headers={'Access-Control-Allow-Origin':'*'}))
    pg.add_init_script("""(()=>{
      let original;
      Object.defineProperty(window,'__pcPaperContext',{
        configurable:true,set:fn=>{original=fn},
        get:()=>()=>({...original?.(),owner:'test-fixture',pending:false,workspace:true})
      });
    })()""")
    pg.goto(URL+'?botCardV3=preview&avwapCloudV1=preview',wait_until='domcontentloaded')
    pg.wait_for_function("window.PCVenueSearch&&window.PCVenues&&document.querySelectorAll('[data-unified-bot]').length===15")
    pg.evaluate(MOCK)
    pg.evaluate("""()=>{const old=window.__pcIctHost;window.__pcIctHost=()=>{const h=old();return {...h,favLists:[...(h.favLists||[]),{id:'range-fixture',name:'GERAR test listesi',pairs:['BTCUSDT.P']}]};};}""")
    print('Loaded',width,flush=True)
    pg.wait_for_function("document.querySelector('[data-unified-bot=rev] [data-field=scope] option[value=__binance_test]')")
    pg.locator('#pcMobRadarBtn' if phone else '#workspaceRail [data-dock=scan]').click()
    for key in (('rev','avwap','alfa','ict','obvx','range') if phone else GEARS):
        card=pg.locator('[data-unified-bot='+key+']')
        if not card.is_visible():
            pg.locator(GEARS[key]).click()
        expect(card).to_be_visible()
        scope=card.locator('[data-field=scope]')
        menu=card.locator('.pc-bot-pair-picker')
        q=menu.locator('input')
        scope.select_option('__pair_search')
        q.fill('BT')
        expect(menu.locator('[data-bot-market],[data-venue]')).to_have_count(0)
        q.fill('ETH')
        if key in CLOUD:
            other=menu.locator('[data-bot-market="ETH-USDT-COINBASE-S"]')
            expect(other).to_be_visible()
            expect(other).to_have_attribute('aria-disabled','true')
            expect(other.locator('svg')).to_have_count(1)
            if key=='rev':
                expect(menu.locator('[data-kraken-symbol]')).to_have_count(0)
                expect(menu.locator('[data-bot-market="ETHUSDT-KRAKEN"]')).to_be_visible()
            q.fill('BTC')
            expect(menu.locator('[data-bot-market="BTC-USDT-OKX-F"]')).to_be_visible()
            expect(menu.locator('[data-bot-market^=ETH]')).to_have_count(0)
            expect(menu.locator('[data-kraken-symbol]')).to_have_count(1)
            assert menu.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
            menu.locator('[data-kraken-symbol=BTCUSDT]').click()
            expect(scope).to_have_value('kraken:BTCUSDT')
            expect(card.locator('[data-field=test]')).to_be_disabled()
            scope.select_option('__binance_test')
            q.fill('BTC')
        other=menu.locator('button[data-venue=coinbase]')
        expect(other.first).to_be_visible()
        expect(other.first).to_be_disabled()
        expect(other.first.locator('svg')).to_have_count(1)
        expect(menu.locator('button[data-venue=okx][data-kind=futures]').first).to_be_disabled()
        q.fill('BTCUSDT')
        usd=menu.locator('button[data-venue=binance][data-kind=futures]').filter(has_text='BTCUSDT.P').first
        expect(usd).to_be_enabled()
        assert menu.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        usd.click()
        expect(scope).to_have_value(('test:' if key in CLOUD else 'pair:')+'BTCUSDT')
        print('PASS',width,key,flush=True)
    assert not errors,errors[:4]
    pg.close()

with sync_playwright() as p:
    engine=os.getenv('PUSULA_BROWSER_ENGINE','chromium')
    browser=p.webkit.launch() if engine=='webkit' else p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox','--disable-gpu','--disable-dev-shm-usage'])
    for w in map(int,os.getenv('PC_BOT_WIDTHS','1366 320 390 430').split()):
        check(browser,w)
    browser.close()
