"""Native settings + pinned pair plus per-timeframe paper scheduler execution. No external orders/data."""
import os,re
from urllib.parse import urlsplit,unquote
from pathlib import Path
from playwright.sync_api import sync_playwright
url=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8789/')
path=Path(__file__).resolve().parents[1]/'index.html'
marker='  const botNotices = new Map();'
src=path.read_text();assert src.count(marker)==1
hook="""
  window.__radarNativeSmoke=async(kind,mode)=>{
    const H=3600000,D=H*24,at=Date.UTC(2026,11,21),sym='BTCUSDT.P',log=[],wk=[];
    const keep={now:Date.now,univ:czfUniverse,pub:binanceUsdMPublic,signal:PusulaCzfMtf.signal12,book:avwap3xgBookJson,
      series:loadMarketSeriesCached,core:runAvwap3xCore,week:czfWeeklyContext,journal:state.journal,alarms:radarAlarms,run:state.avwap3xgRun,markets:radarMarkets};
    Date.now=()=>at+11000;czfMtfEventData.clear();czfClosedHistory=null;
    const al={id:'frame-fixture-'+kind+'-'+mode,name:'fixture',bot:kind,runDevice:'desktop',active:true,exchange:'bnf',quote:'USDT',createdAt:at-D,openEnded:true,listId:'pair:BTCUSDT.P',hits:[],notify:{}};
    radarAlarms=[al];state.journal=[];state.avwap3xgRun=true;
    avwap3xgBookJson=async()=>[{symbol:'BTCUSDT',bidPrice:'100',askPrice:'101',time:Date.now()}];
    try{
     if(kind==='CZF MTF'){
      al.botSetupStrategy={timeMode:mode,chart:4,upper:12,indicator:'p_czf_vwap_mtf',pair:sym,positionLimit:10,filters:{}};
      czfUniverse=async config=>{if(config.pair!==sym)throw Error('pair mismatch');return [sym]};
      czfWeeklyContext=async()=>null;
      binanceUsdMPublic=async path=>{const q=new URLSearchParams(path.split('?')[1]),unit=({'5m':300000,'1d':D,'1h':H,'15m':900000,'30m':1800000})[q.get('interval')];if(!unit)throw Error('bad interval');const first=+q.get('startTime');log.push(q.get('interval'));return Array.from({length:+q.get('limit')},(_,i)=>[first+i*unit,100,101,99,100.5,10,first+(i+1)*unit-1,1000,1,5,500]);};
      PusulaCzfMtf.signal12=async(_,t,{rules})=>{wk.push([rules.chart,rules.upper]);return {side:1,rule:'signal',line:null,qualityScore:100,entryWhy:'',signalAt:t,fourHistory:[{t:t-H,c:100},{t,c:100}]};};
      await scanCzfMtfPaper(al);await scanCzfMtfPaper(al);
     }else{
      al.botSetupRisk={...avwap3xgConfig({}),frames:mode};al.avwap3xCfg={len1:17,len2:50,len3:100,feePct:.1,tpMode:'pure'};
      const catalog=await radarMarkets(scannerMarkets.find(x=>x[0]==='bnf'),al.listId);
      if(catalog.markets.length!==1||catalog.markets[0].s!==sym)throw Error('Pinned symbol failed: '+JSON.stringify(catalog));
      loadMarketSeriesCached=async(m,frame,n)=>{log.push(frame.bi);const end=PusulaCzfMtf.closingAt(at,frame.ms);return {bars:Array.from({length:n},(_,i)=>({t:end-(n-i)*frame.ms,closeTime:end-(n-i-1)*frame.ms,o:100,h:101,l:99,c:100,v:100,confirmed:true,takerNet:10}))};};
      runAvwap3xCore=()=>({lastEval:{longReady:true,shortReady:false,lCnt:3,hCnt:0,l3Val:100,h3Val:null,l3Vis:true,h3Vis:false,price:100}});
      await evaluateRadarAlarm(al);await evaluateRadarAlarm(al);
     }
     return {log,wk,hits:al.hits?.map(h=>[h.sym,h.autoTfK]),notice:document.getElementById('scAvwap3xgScanStatus')?.textContent, trades:state.journal.map(r=>[r.sym,r.tf,r.entry,r.status])};
    }finally{al.active=false;Date.now=keep.now;czfUniverse=keep.univ;binanceUsdMPublic=keep.pub;PusulaCzfMtf.signal12=keep.signal;avwap3xgBookJson=keep.book;loadMarketSeriesCached=keep.series;runAvwap3xCore=keep.core;czfWeeklyContext=keep.week;state.journal=keep.journal;radarAlarms=keep.alarms;state.avwap3xgRun=keep.run;radarMarkets=keep.markets;}
  };
"""
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for width in [1366,390]:
  page=b.new_page(viewport={'width':width,'height':850},is_mobile=width<768,has_touch=width<768,locale='tr-TR',service_workers='block')
  def asset(r):
   if not r.request.url.startswith(url):return r.abort()
   f=(path.parent/unquote(urlsplit(r.request.url).path).lstrip('/')).resolve()
   return r.fulfill(path=f) if path.parent in f.parents and f.is_file() else r.abort()
  page.route('**/*',asset);page.route_web_socket('**/*',lambda w:None)
  page.on('pageerror',lambda e:print('pageerror:',e,flush=True))
  page.route(re.compile('^'+re.escape(url)+'(?:\\?.*)?$'),lambda r:r.fulfill(body=src.replace(marker,marker+'\n'+hook),content_type='text/html; charset=utf-8'))
  page.goto(url);page.wait_for_function("typeof window.__radarNativeSmoke==='function' && document.getElementById('czfMultiWatchMode')")
  page.locator('#pcMobRadarBtn' if width<768 else '#workspaceRail [data-dock=scan]').click()
  for field in ['scAvwap3xgFrames','czfMultiWatchMode']:
   expected=['all','15m','30m','1h','2h','4h','6h','1d','1w']
   assert page.locator('#'+field).evaluate("e=>Array.from(e.options).map(o=>o.value)")==expected
   assert page.locator('#'+field).input_value()=='all'
  assert page.locator('#czfMtfRuleMode').input_value()=='both'
  if width>768:
   for kind in ['CZF MTF','AVWAP-3X']:
    for mode,key,interval in [('15m','15d','15m'),('1w','1H','1d' if kind=='CZF MTF' else '1w')]:
     v=page.evaluate("([bot,mode])=>__radarNativeSmoke(bot,mode)",[kind,mode])
     assert [v['trades'],interval in v['log']]==[[['BTCUSDT.P',key,101,'open']],True],v
     print(kind,mode,'PASS',v,flush=True)
   for kind in ['CZF MTF','AVWAP-3X']:
    retired=page.evaluate("bot=>__radarNativeSmoke(bot,'5m')",kind)
    assert not retired['trades'],retired
    v=page.evaluate("bot=>__radarNativeSmoke(bot,'all')",kind)
    assert len(v['trades'])==1,v
    if kind=='CZF MTF':assert sorted(set(round(c*60) for c,u in v['wk']))==[15,30,60,120,240,360,1440,10080],v
    else:assert sorted(set(v['log']))==sorted(['15m','30m','1h','2h','4h','6h','1d','1w']),v
    print(kind,'all eight dispatch PASS',flush=True)
  print('Native form and defaults:',width,'PASS',flush=True);page.close()
 b.close()
