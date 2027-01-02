"""GERAR style via the visible indicator, chart animation, independent layouts and quota. Local fixtures only."""
import os,math,re
from datetime import datetime,timezone
from urllib.parse import parse_qs,urlsplit
from playwright.sync_api import sync_playwright,expect
url=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:19407/')
assert urlsplit(url).hostname in ('127.0.0.1','localhost','::1')
now=int(datetime(2026,6,1,12,1,tzinfo=timezone.utc).timestamp()*1000)
H=3600000
frames={'30m':H//2,'1h':H,'2h':2*H,'4h':4*H,'6h':6*H,'8h':8*H,'12h':12*H,'1d':24*H}
def tape(t,step):
 x=100+math.sin(t/(4*H)/7)*2;y=100+math.sin((t+step)/(4*H)/7)*2
 return [t,x,max(x,y)+.4,min(x,y)-.4,y,10,t+step-1,1000,20,5,500,0]
with sync_playwright() as pw:
 engine=os.environ.get('PUSULA_BROWSER_ENGINE','chromium')
 browser=pw.webkit.launch() if engine=='webkit' else pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for width in map(int,os.environ.get('PUSULA_BOT_WIDTHS','1366').split()):
  for mode in os.getenv('MODES','user').split():
   print(engine,width,mode,flush=True)
   page=browser.new_page(viewport={'width':width,'height':768},locale='tr-TR',is_mobile=width<768,has_touch=width<768,service_workers='block')
   page.set_default_timeout(12000)
   errors=[];writes=[];page.on('pageerror',lambda e:errors.append(str(e)))
   def route(r):
    req=r.request;u=urlsplit(req.url);q={k:v[0] for k,v in parse_qs(u.query).items()}
    if req.method!='GET':
     if req.url==url+'v1/account':
      return r.fulfill(json={'account':{'handle':'pusulatest','id':'a'*32,'name':'Test'},'devices':[{'current':True,'expires':now+30000}]})
     if not req.url.startswith(url):writes.append(req.url)
     return r.abort()
    if req.url.startswith(url):
     if req.resource_type=='document':
      res=r.fetch();body=res.text()
      body=body.replace('accountWorkspace.canApplyAutomatically(()=>','window.testView=()=>({curTf,curSym,bars,state,appStorage,accountWorkspace,saveState,readLayoutStore,openIndicatorSettings,libItems,nativeChartIndicators,MOD_DEFAULTS});window.getIndSession=()=>indicatorSession;accountWorkspace.canApplyAutomatically(()=>');return r.fulfill(response=res,body=body)
     return r.continue_()
    if not re.match(r'^/(?:fapi/v1|api/v3)/',u.path):return r.abort()
    def send(x):return r.fulfill(json=x,headers={'Access-Control-Allow-Origin':'*'})
    if u.path.endswith('/ticker/24hr'):
     rows=[{'symbol':s+'USDT','lastPrice':'100','priceChangePercent':'0','volume':'20','quoteVolume':'2000'} for s in ['BTC','ETH','FET']]
     return send(next((r for r in rows if r['symbol']==q.get('symbol')),rows))
    if u.path.endswith('/exchangeInfo'):
     return send({'symbols':[{'symbol':s+'USDT','baseAsset':s,'quoteAsset':'USDT','status':'TRADING','contractType':'PERPETUAL','pricePrecision':2} for s in ['BTC','ETH','FET']]})
    if u.path.endswith('/klines') and q.get('symbol') in ['BTCUSDT','ETHUSDT','FETUSDT'] and q.get('interval') in frames:
     step=frames[q['interval']];hi=min(now,int(q.get('endTime',now)));n=int(q.get('limit',500));lo=int(q.get('startTime',(hi//step-min(n,200)+1)*step));return send([tape(t,step) for t in range(lo,min(hi+1,lo+n*step),step)])
    return r.abort()
   page.route('**/*',route);page.route_web_socket('**/*',lambda ws:None)
   page.clock.install(time=datetime.fromtimestamp(now/1000,tz=timezone.utc))
   # Listen only to the synthetic localhost account, including across reloads.
   # Avoid aborting an in-flight WebKit POST when this test reloads the page.
   page.add_init_script("""(()=>{
    const origFetch=window.fetch;
    window.fetch=async function(path,options){
      if(path!=='/v1/account/workspace')return origFetch.call(this,path,options);
      const args=JSON.parse(options.body), cloud=JSON.parse(localStorage.qaCloud||'{"revision":1}');
      if(args.action==='workspaceSave'){
        if(args.revision!==cloud.revision)return new Response('{}',{status:409});
        cloud.revision++; cloud.data=args.data; cloud.at=Date.now();
        localStorage.qaCloud=JSON.stringify(cloud);
      }
      return new Response(JSON.stringify(cloud),{headers:{'Content-Type':'application/json'}});
    }
    if(sessionStorage.seeded)return;sessionStorage.seeded='1';
    let key='pusula_terminal_v5',chart=JSON.stringify({symKey:'FETUSDT.P',tfKey:'1G',ind:{czf:false,arsiMtf:false},lib:{act:[{uid:'qa1',id:'s_gerar_range',inputs:{}}]},favLists:[{id:'gerar-qa',name:'GERAR QA',pairs:['FETUSDT.P','BTCUSDT.P','ETHUSDT.P']}],watchActiveId:'gerar-qa',mobileWatchFavoriteId:'gerar-qa'});
    if('MODE'.startsWith('user')){
      sessionStorage.setItem('pusula_account_workspace_v1',JSON.stringify({id:'a'.repeat(32),handle:'pusulatest',revision:1,data:{[key]:chart}}));
      sessionStorage.setItem('pusula_account_session_v1',JSON.stringify({handle:'pusulatest',token:'b'.repeat(64)}));
    }else localStorage.setItem(key,chart);
   })()""".replace('MODE',mode))
   page.goto(url,wait_until='domcontentloaded',timeout=30000)
   page.wait_for_function("""window.testView && document.querySelector('[data-indicator-settings="pine:qa1"]') && testView().bars.length>25""",timeout=30000)
   page.wait_for_timeout(500)
   page.wait_for_function("testView().accountWorkspace.paperOwner() || !testView().accountWorkspace.active()",timeout=20000)
   items=page.evaluate('''()=>{const {libItems,nativeChartIndicators,state}=testView();
     state.lib.act=[];state.lib.user.push(
       {id:'qa-personal-ind',name:'QA personal overlay',group:'benim',code:'//@version=5\\nindicator("QA personal overlay",overlay=true)\\nn=input.int(12,"Period",minval=1)\\nplot(ta.sma(close,n),color=color.red)'},
       {id:'qa-personal-stg',name:'QA personal strategy',group:'benim',code:'//@version=5\\nstrategy("QA personal strategy",overlay=true)\\nn=input.int(10,"Length",minval=1)\\nline=ta.sma(close,n)\\nplot(line)\\nif ta.crossover(close,line)\\n    strategy.entry("L",strategy.long)'}
     );
     state.hideInd=true;state.pine=[];state.lib.lists=[{id:'qa-list',name:'Örnek göstergeler',items:['qa-personal-ind']}];
     return [...nativeChartIndicators.map(x=>({id:x.key,kind:'native'})),{id:'legacy:0',kind:'legacy'},{id:'legacy:1',kind:'legacy'},...libItems().filter(item=>!item.native).map(item=>({id:item.id,kind:item.id.startsWith('qa-personal')?'user':'pine',title:item.shortName,group:item.group}))];
   }''')
   print('INVENTORY',len(items),'native',sum(i['kind']=='native' for i in items),'legacy',sum(i['kind']=='legacy' for i in items),'pine',sum(i['kind']=='pine' for i in items),flush=True)
   def prepare(item,i):
    return page.evaluate('''({item,i})=>{const {openIndicatorSettings,state}=testView();
      for(const key of Object.keys(state.ind))state.ind[key]=false;
      state.set.vol=false;state.lib.act=[];state.pine=[];
      const key=item.kind==='native' || item.kind==='legacy'?item.id:'pine:qa-'+i;
      if(item.kind==='native'){if(key==='volume')state.set.vol=true;else state.ind[key]=true;}
      else if(item.kind==='legacy'){
        const idx=Number(key.slice(7));state.pine=Array.from({length:idx+1},(_,j)=>({name:'QA '+j,kind:j===0?'ema':'sma',n:20,color:'#ff2233'}));
      }else state.lib.act=[{uid:'qa-'+i,id:item.id,inputs:{}}];
      openIndicatorSettings(key);
      const session=getIndSession();
      if(!session||!document.getElementById('indModal').open)throw Error('settings form missing: '+item.id);
      return {key,engineError:session.out?.err||null,inputs:session.inputs.length};
    }''',{'item':item,'i':i})
   def modify():
    return page.evaluate('''()=>{const s=getIndSession(),mod=[];
      function choose(sel){
        const elements=document.querySelectorAll(sel+' [data-ind-field]:not([disabled])');
        for(const el of elements){
          const field=s.fields[Number(el.dataset.indField)];
          const initial=JSON.stringify([s.config,s.appearance]);
          if(el.type==='checkbox')el.click();
          else if(el.tagName==='SELECT'){
            const option=[...el.options].find(o=>o.value!==el.value && !o.disabled);if(!option)continue;el.value=option.value;
          }else if(el.type==='number'){
            const old=el.valueAsNumber;if(!Number.isFinite(old))continue;
            const step=Number(el.step)||1, min=el.min!==''?Number(el.min):-Infinity,max=el.max!==''?Number(el.max):Infinity;
            const next=old+step<=max?old+step:old-step>=min?old-step:old;
            el.value=String(Number(next.toFixed(7)));
          }else if(el.type==='color'){el.value=el.value.toLowerCase()==='#3a92b1'?'#a92f62':'#3a92b1';}
          else if(field.type==='timeframe'){el.value=el.value==='60'?'240':'60';}
          else if(el.type==='text'){el.value=el.value==='QA local'?'QA other':'QA local';}
          else continue;
          if(el.type!=='checkbox')el.dispatchEvent(new Event('change',{bubbles:true}));
          if(initial!==JSON.stringify([s.config,s.appearance])){
            mod.push({section:sel,title:field.title,path:field.path});return true;
          }
        }return false;
      }
      choose('#indPanelInputs');
      document.getElementById('indTabStyle').click();choose('#indPanelStyle');
      document.getElementById('indTabVisibility').click();choose('#indPanelVisibility');
      if(!mod.some(x=>x.section==='#indPanelStyle')||!mod.some(x=>x.section==='#indPanelVisibility'))throw Error('incomplete edit');
      document.querySelector('#indForm .indicator-confirm').click();
      return {mod,failed:document.getElementById('indModal').open,msg:document.getElementById('indSaveError').textContent};
    }''')
   def read_actual(item,status):
    return page.evaluate('''({item,key})=>{const {state,appStorage,MOD_DEFAULTS}=testView();
      function get(st){
        if(item.kind==='native')return {config:(Object.hasOwn(MOD_DEFAULTS,key)?st.modCfg:st.indCfg)[key],appearance:st.indAppearance[key],...(key==='spotTaker'?{flowVenues:st.flowVenues}:{})};
        if(item.kind==='legacy')return st.pine[Number(key.slice(7))];
        return {...st.lib.act.find(x=>x.uid===key.slice(5)),defaults:st.indicatorDefaults[item.id]};
      }
      const result=get(state),stored=get(JSON.parse(appStorage.getItem('pusula_terminal_v5')));
      if(JSON.stringify(result)!==JSON.stringify(stored))throw Error('storage mismatch: '+item.id);
      return result;
    }''',{'item':item,'key':status['key']})
   seen=[];fail=[];gaps=[];edits={};records=[]
   for i,item in enumerate(items):
    try:
     status=prepare(item,i)
     outcome=modify()
     if outcome['failed']:raise AssertionError(outcome['msg'])
     page.wait_for_function('getIndSession()===null')
     a=read_actual(item,status)
     if status['engineError']:gaps.append((item['id'],status['engineError']))
     sections=[m['section'] for m in outcome['mod']]
     for section in sections:edits[section]=edits.get(section,0)+1
     if status['inputs'] and '#indPanelInputs' not in sections:gaps.append((item['id'],'all inputs locked or no changeable field'))
     records.append({'item':item,'key':status['key'],'value':a})
     seen.append(item['id']);print('OK',i+1,item['id'],','.join(s.replace('#indPanel','') for s in sections),'FORM ERROR' if status['engineError'] else '',flush=True)
    except Exception as e:
     fail.append((item['id'],str(e)));print('FAIL',item['id'],str(e),flush=True)
     page.evaluate("()=>{if(document.getElementById('indModal').open)document.getElementById('indCancelBtn').click()}")
   print('SUMMARY',len(seen),'edits',edits,'gaps',gaps,'fails',fail,flush=True)
   assert not fail,fail
   page.evaluate('''records=>{const {state,saveState}=testView();
     state.lib.act=records.filter(r=>r.key.startsWith('pine:')).map(r=>{const {defaults,...value}=r.value;return value;});
     state.pine=records.filter(r=>r.key.startsWith('legacy:')).map(r=>r.value);
     for(const r of records.filter(r=>r.item.kind==='native')){
       if(r.item.id==='volume')state.set.vol=true;
       else state.ind[r.item.id]=true;
     }
     state.hideInd=true;
     if(!saveState())throw Error('aggregate save failed');
   }''',records)
   page.locator('#studioProfile').click()
   page.locator('[data-pqm="save"]').click()
   page.wait_for_function("!testView().accountWorkspace.dirty()",timeout=30000)
   if mode=='user':
    page.evaluate("""()=>{sessionStorage.setItem('pusula_account_workspace_v1',JSON.stringify({id:'a'.repeat(32),handle:'pusulatest',...JSON.parse(localStorage.qaCloud)}))}""")
   page.reload(wait_until='domcontentloaded',timeout=45000)
   page.wait_for_function("window.testView && testView().state.lib.act.length>20",timeout=45000)
   # Both the active profile and the named layout must retain all entries.
   results=page.evaluate('''records=>{const {state,readLayoutStore,MOD_DEFAULTS}=testView(),holder=readLayoutStore().holder,profile=holder.layouts.find(x=>x.id===holder.activeLayoutId).snapshot.state;
     function get(st,r){
       const {item,key}=r;
       if(item.kind==='native')return {config:(Object.hasOwn(MOD_DEFAULTS,key)?st.modCfg:st.indCfg)[key],appearance:st.indAppearance[key],...(key==='spotTaker'?{flowVenues:st.flowVenues}:{})};
       if(item.kind==='legacy')return st.pine[Number(key.slice(7))];
       return {...st.lib.act.find(x=>x.uid===key.slice(5)),defaults:st.indicatorDefaults[item.id]};
     }
     const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
     return records.filter(r=>!equal(get(state,r),r.value)||!equal(get(profile,r),r.value)).map(r=>({key:r.key,id:r.item.id,loaded:equal(get(state,r),r.value),named:equal(get(profile,r),r.value)}));
   }''',records)
   print('RELOADED',len(records),'mismatch',results,flush=True)
   assert not results,results
   assert page.evaluate("testView().state.lib.lists[0].items[0]==='qa-personal-ind'")
   assert not writes,writes
   page.close()
