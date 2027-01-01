"""GERAR Radar uses only the verified owner's records, preferences and chart controls."""
import os
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright,expect
URL=os.environ.get('PUSULA_TEST_URL','http://127.0.0.1:18973/')
assert urlsplit(URL).hostname in ('127.0.0.1','localhost','::1')
hook="""(()=>{
  window.__gerarOwner='gerar-test-a';let native, chartResult;
  Object.defineProperty(window,'__pcPaperContext',{configurable:true,set:fn=>native=fn,get:()=>()=>({...native?.(),owner:window.__gerarOwner,pending:false,mobile:false,workspace:true})});
  Object.defineProperty(window,'__pcResearchBotResult',{configurable:true,set:fn=>chartResult=fn,get:()=>chartResult?((key,r,...args)=>{if(key==='range')window.__qaGerarChart=(r?.ledger||[]).map(x=>x.id);return chartResult(key,r,...args);}):undefined});
  const a='gerar-test-a',b='gerar-test-b',now=Date.now()-86400000;
  localStorage.setItem('pusula_terminal_v5',JSON.stringify({symKey:'BTCUSDT.P',tfKey:'4s',favLists:[{id:'qa-a',name:'QA A',pairs:['BTCUSDT.P']},{id:'qa-b',name:'QA B',pairs:['ETHUSDT.P']}]}));
  window.__seeded={};for(const [owner,scope,symbol,frame,period,multiplier,cash,net]of [[a,'qa-a','BTCUSDT','4h',6,2,101,7],[b,'qa-b','ETHUSDT','12h',11,3.1,202,-11]]){
    const p={frame,period,multiplier,score:3.2,manual:true,eligible:true,net:7,history:[]};
    const id='BINANCE_USDM|'+scope+'|'+symbol,entryAt=now-86400000,exitAt=now;
    const trade={id:owner+'-trade',symbol,side:1,qty:1,initialQty:1,entry:100,entryAt,exitAt,exit:107,exitPrice:107,net,pnl:net,fees:.1,frame,tf:frame,sessionStart:entryAt,market:'BINANCE_USDM',sym:symbol+'.P',status:'closed',before:cash,cashAfter:cash+net,botTag:'GERAR-CZF',testExchange:'bnf',reason:'Ters sinyal'};
    const lane={id,scope,symbol,market:'BINANCE_USDM',profile:p,reference:3.2,initial:cash,cash:cash+net,sessionStart:entryAt,edge:exitAt,anchor:entryAt-72*86400000,blocked:false,position:null,ledger:[trade],version:1};
    const form={scope,pair:'all',symbols:[symbol],scopeValue:'fl:'+scope,cash,frame,period,multiplier,from:'2026-01-01',to:'2026-03-01'};
    const value={version:1,saved:{},lanes:{[id]:lane},archives:[],form};
    const key='pc-paper-device-v2:'+owner+':runtime:range',raw=JSON.stringify({version:2,owner,id:'range',stamp:owner+'-stamp',active:false,workspaceRequired:true,value});
    localStorage.setItem(key,raw);window.__seeded[key]=raw;
  }
})();"""
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
    pg=browser.new_page(viewport={'width':1366,'height':900},locale='tr-TR',service_workers='block')
    errors=[];writes=[];pg.on('pageerror',lambda e:errors.append(str(e)))
    def route(r):
        if r.request.url.startswith(URL) and r.request.method=='GET':r.continue_()
        else:
            if r.request.method!='GET':writes.append(r.request.url)
            r.abort()
    pg.route('**/*',route);pg.route_web_socket('**/*',lambda ws:None)
    pg.add_init_script(hook);pg.goto(URL+'?botCardV3=preview',wait_until='domcontentloaded')
    pg.wait_for_function("document.querySelectorAll('[data-unified-bot]').length===15")
    pg.locator('#workspaceRail [data-dock=scan]').click()
    def check(owner,cash,frame,period,multiplier,symbol,eye_visible,net):
        pg.wait_for_function("wanted=>window.__qaGerarChart?.length===1&&__qaGerarChart[0]===wanted",arg=owner+'-trade')
        card=pg.locator('#rangeBotCard');expect(card).to_be_visible()
        assert pg.evaluate("PusulaPaperRuntime.create('range').wasActive()") is False
        expect(card.locator('#rangeBadge')).to_have_text('Kapalı')
        expect(card.locator('[data-summary-action=eye]')).to_have_attribute('aria-pressed','true' if eye_visible else 'false')
        expect(card.locator('.pc-premium-closed .pc-premium-val')).to_contain_text(str(net).replace('.',','))
        gear=card.locator('#rangeSettings')
        if gear.get_attribute('aria-expanded')!='true':gear.click()
        panel=card.locator('[data-unified-bot=range]');expect(panel).to_be_visible()
        expect(panel.locator('[data-field=cash]')).to_have_value(str(cash));expect(panel.locator('[data-field=frame]')).to_have_value(frame)
        if not panel.locator('#gerarStrategyCard').is_visible():panel.locator('[data-field=strategy]').click()
        expect(panel.locator('#gerarPeriod')).to_have_value(str(period));expect(panel.locator('#gerarMultiplier')).to_have_value(str(multiplier))
        assert pg.evaluate("s=>Object.values(PusulaPaperRuntime.create('range').load().lanes)[0].symbol===s",symbol)
        assert pg.locator('#chartBotOrb-range').count()==1
    def switch(owner):
        pg.evaluate("o=>{window.__oldGerarCard=document.querySelector('#rangeBotCard');window.__gerarOwner=o;window.dispatchEvent(new Event('pusula-paper-account-ready'));}",owner)
        pg.wait_for_function("document.querySelector('#rangeBotCard')&&document.querySelector('#rangeBotCard')!==window.__oldGerarCard&&!document.querySelector('#rangeBotCard').hidden")
    check('gerar-test-a',101,'4h',6,2,'BTCUSDT',False,7)
    pg.locator('#rangeBotCard [data-summary-action=eye]').click()
    expect(pg.locator('#rangeBotCard [data-summary-action=eye]')).to_have_attribute('aria-pressed','true')
    expect(pg.locator('#chartBotOrb-range')).to_be_visible()
    switch('gerar-test-b');check('gerar-test-b',202,'12h',11,3.1,'ETHUSDT',False,-11)
    expect(pg.locator('#chartBotOrb-range')).to_be_hidden()
    switch('gerar-test-a');check('gerar-test-a',101,'4h',6,2,'BTCUSDT',True,7)
    expect(pg.locator('#chartBotOrb-range')).to_be_visible()
    assert pg.evaluate("Object.entries(__seeded).every(([k,v])=>localStorage.getItem(k)===v)")
    assert not any('/fapi/' in url and '/order' in url for url in writes),writes
    assert not errors,errors
    print('PASS A → B → A: distinct profiles, recorded chart rows and eye restored, no armed session or exchange order',flush=True)
    browser.close()
