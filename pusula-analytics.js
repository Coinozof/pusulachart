/* Local Apache ECharts visualizations; never fetch or mutate market/account data. */
(function(root,factory){ const api=factory(root); if(typeof module==='object'&&module.exports)module.exports=api;else root.PusulaAnalytics=api; })(typeof globalThis!=='undefined'?globalThis:this,function(root){
 'use strict';
 const valid=n=>typeof n==='number'&&Number.isFinite(n), records=new Map();
 const format=n=>valid(n)?n.toLocaleString('tr-TR',{maximumFractionDigits:4}):'—';
 function marketData(bars){return (Array.isArray(bars)?bars:[]).filter(b=>valid(b.t)&&valid(b.c)&&b.c>0).slice(-120).map(b=>({t:b.t,close:b.c,volume:valid(b.v)&&b.v>=0?b.v:null}));}
 function performanceData(rows){
  const merged=new Map();
  for(const r of Array.isArray(rows)?rows:[]){const stamp=r?.t??r?.exitTime??r?.exitAt??r?.key;const net=r?.net??r?.pnl;if(!valid(net)||!(valid(stamp)||typeof stamp==='string'&&stamp.length>0))continue;
   const key=String(stamp), old=merged.get(key);merged.set(key,{t:stamp,net:(old?.net||0)+net});}
  let sum=0;return [...merged.values()].sort((a,b)=>typeof a.t==='number'&&typeof b.t==='number'?a.t-b.t:String(a.t).localeCompare(String(b.t))).map(r=>({...r,cumulative:sum+=r.net}));
 }
 const stamp=(t,tz)=>{if(typeof t==='string')return t;try{return new Intl.DateTimeFormat('tr-TR',{timeZone:tz||'UTC',month:'short',day:'2-digit',hour:'2-digit',minute:'2-digit'}).format(t)}catch{return new Date(t).toISOString().slice(0,16).replace('T',' ');}};
 function option(payload,theme){
  const d=payload.data, market=payload.kind==='market', names=d.map(p=>stamp(p.t,payload.timezone));
  const line=theme.line||'#77828e',accent=theme.accent||'#2563eb',up=theme.up||'#089981',down=theme.down||'#e45756',fg=theme.fg||'#ddd',muted=theme.muted||'#999';
  const labels={color:muted,fontSize:10,hideOverlap:true,formatter:format};
  return {animation:false,textStyle:{color:fg,fontFamily:'system-ui'},aria:{enabled:true,description:market?'Son '+d.length+' mumun kapanış fiyatı ve hacmi':'Kapanan işlemlerin net ve birikimli kâr/zararı, '+payload.unit},
   tooltip:{trigger:'axis',renderMode:'richText',confine:true,axisPointer:{type:'cross'},valueFormatter:format},legend:{top:2,textStyle:{color:fg,fontSize:10}},grid:{left:7,right:8,top:32,bottom:33,containLabel:true},
   xAxis:{type:'category',data:names,axisLabel:{color:muted,fontSize:9,hideOverlap:true},axisTick:{show:false},axisLine:{lineStyle:{color:line}}},
   yAxis:[{type:'value',scale:market,position:'left',axisLabel:labels,splitLine:{lineStyle:{color:line,opacity:.3}}},{type:'value',position:'right',scale:market,axisLabel:labels,splitLine:{show:false}}],
   dataZoom:[{type:'inside',zoomOnMouseWheel:'ctrl',moveOnMouseMove:false,preventDefaultMouseMove:false},{type:'slider',height:13,bottom:2,showDetail:false,brushSelect:false,textStyle:{color:muted}}],
   series:market?[{name:'Kapanış',type:'line',data:d.map(p=>p.close),showSymbol:false,lineStyle:{color:accent,width:2},itemStyle:{color:accent}},{name:'Hacim',type:'bar',yAxisIndex:1,data:d.map(p=>p.volume),itemStyle:{color:muted,opacity:.45}}]:[{name:'Birikimli K/Z ('+payload.unit+')',type:'line',data:d.map(p=>p.cumulative),showSymbol:false,lineStyle:{color:accent,width:2},itemStyle:{color:accent}},{name:'Net K/Z ('+payload.unit+')',type:'bar',yAxisIndex:1,data:d.map(p=>({value:p.net,itemStyle:{color:p.net<0?down:up,opacity:.7}}))}]};
 }
 let loading=null;
 function load(){if(root.echarts?.version==='6.1.0')return Promise.resolve(root.echarts);if(loading)return loading;loading=new Promise((resolve,reject)=>{const script=root.document.createElement('script');script.src='./vendor/echarts-6.1.0.min.js';script.async=true;script.onload=()=>root.echarts?.version==='6.1.0'?resolve(root.echarts):reject(Error('ECharts sürümü uyuşmuyor'));script.onerror=()=>reject(Error('Grafik yüklenemedi'));root.document.head.append(script);}).catch(e=>{loading=null;throw e;});return loading;}
 function themeFor(el){const style=root.getComputedStyle(el);return Object.fromEntries(['line','accent','up','down','fg','muted'].map(k=>[k,style.getPropertyValue('--'+k).trim()]));}
 function destroy(el){const state=records.get(el);if(!state)return;state.observer?.disconnect();state.chart?.dispose();records.delete(el);}
 function refresh(el){const state=records.get(el);if(!state)return;if(!el.isConnected){destroy(el);return;}if(!el.clientWidth||!el.clientHeight||!state.payload.data.length||state.busy)return;
  const signature=JSON.stringify(themeFor(el));if(state.chart){state.chart.resize();if(state.theme===signature&&!state.dirty)return;state.theme=signature;state.dirty=false;state.chart.setOption(option(state.payload,JSON.parse(signature)),{notMerge:true});return;}
  state.busy=true;load().then(lib=>{if(records.get(el)!==state||!el.isConnected)return;state.busy=false;if(!el.clientWidth||!el.clientHeight)return;el.textContent='';state.chart=lib.init(el,null,{renderer:'canvas'});refresh(el);}).catch(()=>{if(records.get(el)===state){state.busy=false;el.textContent='ECharts yüklenemedi. Aşağıdaki/üstteki veriler kullanılabilir.';}});
 }
 function mount(el,payload){if(!el)return;const data=payload.kind==='market'?marketData(payload.rows):performanceData(payload.rows);if(!data.length){destroy(el);el.textContent='Grafik için kayıt yok.';return;}const value={kind:payload.kind,unit:payload.unit||'USDT',timezone:payload.timezone||'UTC',data};let state=records.get(el);if(state){if(JSON.stringify(state.payload)===JSON.stringify(value)){refresh(el);return;}state.payload=value;state.dirty=true;}else{state={payload:value,dirty:true,busy:false,theme:''};records.set(el,state);el.textContent='Grafik hazırlanıyor…';if(root.ResizeObserver){state.observer=new root.ResizeObserver(()=>refresh(el));state.observer.observe(el);}}refresh(el);}
 if(root.document&&root.MutationObserver){const observer=new root.MutationObserver(()=>{for(const el of records.keys()){if(!el.isConnected)destroy(el);}});observer.observe(root.document.documentElement,{childList:true,subtree:true});const themeObserver=new root.MutationObserver(()=>{for(const el of records.keys())refresh(el);});themeObserver.observe(root.document.documentElement,{attributes:true,attributeFilter:['class','style','data-theme','data-pc-liquid']});}
 return {marketData,performanceData,option,mount,destroy};
});
