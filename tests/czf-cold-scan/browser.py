"""Actual CZF scheduler/quote/journal integration, with deterministic 100-symbol delayed candle data."""
import os, re
from pathlib import Path
from playwright.sync_api import sync_playwright
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8789/')
source=(Path(__file__).resolve().parents[2]/'index.html').read_text()
marker='  const botNotices = new Map();'
assert source.count(marker)==1
hook=r"""
  window.__czfColdScanFixture=async()=>{
    const event=Date.UTC(2026,11,25),H=3600000,M=60000,syms=Array.from({length:100},(_,i)=>'COIN'+i+'USDT.P');
    let calls=0,clock=event+10000,historyHits=[],plans=[],seen15=[],weeks=new Map();
    const realNow=Date.now,origQuote=avwap3xgBookJson,origSignal=PusulaCzfMtf.signal12,origExit=PusulaCzfMtf.pendingExit,origUniverse=czfUniverse,origWeek=czfWeeklyContext,origPublic=binanceUsdMPublic,origWatch=window.__pcResearchWatch;
    Date.now=()=>clock+Math.floor(calls/4)*2000;
    czfUniverse=async()=>syms;
    czfWeeklyContext=async(sym,at)=>{if(!weeks.has(sym)){calls++;const D=86400000,W=7*D,close=Math.floor((at+3*D)/W)*W-3*D;weeks.set(sym,{start:close-W,end:close,open:100,high:101,low:99,close:100.5,direction:1});}return weeks.get(sym);};
    binanceUsdMPublic=async path=>{
      if(!path.startsWith('/klines?'))return [];
      const q=new URLSearchParams(path.split('?')[1]),step=q.get('interval')==='15m'?15*M:q.get('interval')==='30m'?30*M:H,
        start=+q.get('startTime'),n=+q.get('limit');calls++;historyHits.push({symbol:q.get('symbol'),interval:q.get('interval'),n});
      return Array.from({length:n},(_,i)=>[start+i*step,100,101,99,100.5,10,start+(i+1)*step-1,1000,1,5,500]);
    };
    // The trading rule is fixture-controlled, not a claimed real-market setup.
    PusulaCzfMtf.signal12=async(_raw,at,{pair,rules})=>{const side=pair==='COIN99USDT'&&[.25,.5].includes(rules.chart)?1:0;
      return {side,rule:side?'signal':null,line:null,qualityScore:side?100:null,entryWhy:'',signalAt:at,fourHistory:[{t:at-H,c:100},{t:at,c:100}]};};
    PusulaCzfMtf.pendingExit=()=>null;
    avwap3xgBookJson=async()=>syms.map(s=>({symbol:s.replace(/\.P$/,''),bidPrice:'100',askPrice:'101',time:Date.now()}));
    window.__pcResearchWatch=(key,value)=>{if(key==='czf'){plans=value.plans||[];for(const p of plans)if(p.symbol===syms.at(-1)&&p.tf==='15d'&&p.expiry>Date.now())seen15.push({symbol:p.symbol,tf:p.tf,lag:Date.now()-event});}};
    const al={id:'cold-fixture',name:'Fixture CZF',bot:'CZF MTF',runDevice:'desktop',active:true,exchange:'bnf',createdAt:event-H*48,openEnded:true,listId:'fake-list',botSetupStrategy:{all8:true,chart:4,upper:12,indicator:'p_czf_vwap_mtf',positionLimit:10,scanLimit:100,filters:{}}};
    const old={id:'old-czf',source:'ai_sim',runDevice:'desktop',botTag:'CZF MTF',testExchange:'bnf',radarAlarmId:al.id,sym:syms[0],side:'LONG',tf:'4s',status:'open',entry:100,entryAt:event-H*8,czfMtfSignalAt:event-H*8,qty:1,value:100,pnl:0};
    radarAlarms.push(al);state.journal=[old];
    try{
      await scanCzfMtfPaper(al);
      const first=state.journal.find(r=>r.sym===syms.at(-1)),firstCount=state.journal.filter(r=>r.sym===syms.at(-1)).length,
        firstCalls=calls,firstPlans=seen15.slice();
      clock=event+15*M+10000;calls=0;historyHits=[];
      await scanCzfMtfPaper(al);
      return {first: first?{tf:first.tf,entry:first.entry,lag:first.entryAt-event,status:first.status}:null,firstCount,firstCalls,
        firstPlans,warmCalls:calls,oldPreserved:state.journal.some(r=>r.id===old.id&&r.status==='open'&&r.entry===100),
        duplicateCount:state.journal.filter(r=>r.sym===syms.at(-1)).length,warm15:historyHits.some(x=>x.interval==='15m')&&historyHits.filter(x=>x.interval==='15m').every(x=>x.n===1)};
    }finally{al.active=false;radarAlarms=radarAlarms.filter(x=>x!==al);Date.now=realNow;avwap3xgBookJson=origQuote;PusulaCzfMtf.signal12=origSignal;PusulaCzfMtf.pendingExit=origExit;czfUniverse=origUniverse;czfWeeklyContext=origWeek;binanceUsdMPublic=origPublic;window.__pcResearchWatch=origWatch;}
  };
"""
html=source.replace(marker,marker+'\n'+hook)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 page=b.new_page(viewport={'width':1366,'height':850},locale='tr-TR',service_workers='block')
 page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
 page.route_web_socket('**/*',lambda ws:None)
 page.route(re.compile(r'^'+re.escape(URL)+r'(?:\?.*)?$'),lambda r:r.fulfill(status=200,content_type='text/html; charset=utf-8',body=html))
 page.goto(URL)
 page.wait_for_function("typeof window.__czfColdScanFixture==='function' && typeof window.PusulaCzfMtf?.signal12==='function'")
 result=page.evaluate('()=>window.__czfColdScanFixture()')
 assert result['first'] and result['first']['tf']=='15d' and result['first']['entry']==101 and result['first']['lag']<=900000,result
 assert result['firstCount']==1 and result['duplicateCount']==1 and result['oldPreserved'],result
 assert any(p['symbol']=='COIN99USDT.P' and p['tf']=='15d' and p['lag']<=900000 for p in result['firstPlans']),result
 assert result['warm15'] and result['warmCalls']<=110,result
 print('PASS CZF cold 100-symbol short-frame deadline, old paper position, no duplicate, warm closed history',result,flush=True)
 page.close();b.close()
