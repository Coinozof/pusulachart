(function(root,make){const a=make();if(typeof module==='object'&&module.exports)module.exports=a;else root.PusulaCzfRuleMatrix=a})(globalThis,function(){
'use strict';
const fixed={
 p_czf_liq:'liq',p_czf_liq_next:'liq',s_czf_makine_sta:'makine',p_czf_vwap_mtf:'czf',p_czf_makine_rbb_vwap:'czf',p_czf_vwap_fib:'czf',p_sqzmom_lb:'zero',
 t_alphatrend:'alpha',p_rsi_pro:'rsi',p_rsi_pro_arsi_mtf:'arsi',n_arsi:'arsiSade',n_czf:'nativeCzf',s_czf_makine_rbb_vwap:'czfStrategy'
};
const catalog={
 makine:{entry:[['signal','AL / SAT']],exit:[['opposite','Ters AL / SAT']],upper:[['sign','Son kapanan AL / SAT yönü'],['signal','Son kapanışta AL / SAT']]},
 czf:{entry:[['signal','AL / SAT'],['birth1','#1 AVWAP doğuşu'],['birth2','#2 AVWAP doğuşu'],['birth3','#3 AVWAP doğuşu'],['both1','AL/SAT veya #1 doğuş'],['both2','AL/SAT veya #2 doğuş'],['both3','AL/SAT veya #3 doğuş']],exit:[['linked','Girişe göre'],['opposite','Ters AL / SAT'],['off1','#1 AVWAP kayboluşu'],['off2','#2 AVWAP kayboluşu'],['off3','#3 AVWAP kayboluşu']],upper:[['signal','Son kapanan AL / SAT'],['visible1','#1 AVWAP görünür'],['visible2','#2 AVWAP görünür'],['visible3','#3 AVWAP görünür'],['birth1','#1 AVWAP doğuşu'],['birth2','#2 AVWAP doğuşu'],['birth3','#3 AVWAP doğuşu']]},
 zero:{entry:[['signal','Sıfır kesişimi']],exit:[['opposite','Ters sıfır kesişimi']],upper:[['sign','Histogram sıfırın yönünde'],['signal','Son kapanan sıfır kesişimi']]},
 alpha:{entry:[['signal','AL / SAT']],exit:[['opposite','Ters AL / SAT']],upper:[['signal','Son kapanan AL / SAT']]},
 rsi:{entry:[['signal','RSI / ortalama kesişimi']],exit:[['opposite','Ters RSI kesişimi']],upper:[['sign','RSI ortalamanın yönünde'],['signal','Son kapanan RSI kesişimi']]},
 arsi:{entry:[['signal','ARSI / ortalama kesişimi']],exit:[['opposite','Ters ARSI kesişimi']],upper:[['sign','ARSI ortalamanın yönünde'],['signal','Son kapanan ARSI kesişimi']]}
};
catalog.arsiSade=catalog.arsi;
catalog.liq={entry:[['signal','Long / Short (açık dönüş kuralları)']],exit:[['opposite','Ters Long / Short']],upper:[['sign','Son kapanan Long / Short yönü'],['signal','Son kapanışta Long / Short']]};
const liqInputKeys=['Çift Tepe/Dip + 3 Mum','Çift Tepe/Dip + Boyun Kırılımı','Çift Tepe/Dip + Yutan Mum','Sert Fitil Reddi','Trend Değişimi · Kırılım ve Onay','Günlük MTF Çizgi ve Blok Dönüşü','2 Saat · Hacimli Dip/Tepe Dönüşü','OI Uyumsuzluğu Puanı','CVD Uyumsuzluğu Puanı','MACD Histogram Uyumsuzluğu Puanı','Hacim-Fiyat Desteği','Üst Zaman Dilimi Desteği','Gerçekleşmiş Tasfiye Desteği','4 Saat Kapanış Teyidi','Dönüş Etiketinde Yıldızlar','Teyitleri Dönüş Bölgesinden Topla','Haftalık MTF Takip Çizgisi'];
function liqInputs(input={}){
 const result=Object.fromEntries(liqInputKeys.map(k=>[k,input[k]===true||(input['Tüm Dönüşleri İzle']===true&&k!=='2 Saat · Hacimli Dip/Tepe Dönüşü')]));
 return result;
}
function liqRuleWarnings(input,minutes){const x=liqInputs(input),warnings=[];
 if(x['2 Saat · Hacimli Dip/Tepe Dönüşü']&&minutes!==120)warnings.push('Hacimli dönüş yalnız 2 saatlikte çalışır.');
 if(x['Trend Değişimi · Kırılım ve Onay']&&![15,30,60].includes(minutes))warnings.push('Trend kırılımı onayı yalnız 15/30/60 dakikada çalışır.');
 if(x['Günlük MTF Çizgi ve Blok Dönüşü']&&![30,60].includes(minutes))warnings.push('Günlük çizgi görünür; blok dönüş sinyali yalnız 30/60 dakikada çalışır.');
 return warnings;
}
const liqAlert=/^(Long|Short)(?: · (?:Çift Dip \+ 3 Mum|Çift Tepe \+ 3 Mum|Boyun Kırılımı|Boğa Yutan Mum|Ayı Yutan Mum|Sert Fitil Reddi|Trend Değişimi|Günlük MTF Blok Dönüşü|2S Hacimli Dönüş))?$/;

catalog.nativeCzf=catalog.makine;
catalog.czfStrategy={...catalog.czf,upper:[...catalog.czf.upper,['sign','Son kapanan AL / SAT yönü']]};
function kind(id){return Object.hasOwn(fixed,id)?fixed[id]:null}
const hasAvwap=id=>['czf','czfStrategy'].includes(kind(id));
function options(id,role){const k=kind(id);return k&&Object.hasOwn(catalog[k],role)?catalog[k][role]:[]}
function optionCatalog(id,role){
 const labels={entry:{signal:'Gösterge sinyali'},exit:{opposite:'Ters gösterge sinyali'},upper:{signal:'Son kapanıştaki sinyal',sign:'Yön uyumu'}};
 const merged=new Map();
 for(const c of Object.values(catalog))for(const [key,name] of c[role]||[])if(!merged.has(key))merged.set(key,labels[role]?.[key]||name);
 for(const [key,name] of options(id,role))merged.set(key,name);
 return [...merged];
}
// RANGE-CZF is a standalone daily indicator, not a CZF rule for bots.
const family=item=>item?.id!=='p_range_daily'&&/czf|mtf/i.test([item?.id,item?.name,item?.shortName].join(' '));
function adapter(item){
 if(kind(item?.id))return item.id;
 if(!family(item)||typeof item?.code!=='string')return null;
 const plots=/#1 Lowest AVWAP/.test(item.code)&&/#1 Highest AVWAP/.test(item.code);
 if(/^\s*strategy\s*\(/m.test(item.code))return plots?'s_czf_makine_rbb_vwap':'s_czf_makine_sta';
 if(plots&&/Ek gösterge · Long flip işareti/.test(item.code)&&/Ek gösterge · Short flip işareti/.test(item.code))return 'p_czf_makine_rbb_vwap';
 if(/Grafik ARSI/.test(item.code)&&/Grafik ARSI ortalaması/.test(item.code))return /ARSI ↗ MA Kesişimi/.test(item.code)?'p_rsi_pro_arsi_mtf':'n_arsi';
 return null;
}
function validRate(x){return Number.isSafeInteger(x)&&x>=1&&x<=24*60}
function times(values){return [...new Set((values||[]).map(Number).filter(validRate))].sort((a,b)=>a-b)}
function valid(p,rows,favorites){
 const ids=new Map(rows.map(x=>[x.key,x.id])),t=new Set(times(favorites));
 const id=ids.get(p?.study),up=ids.get(p?.upperStudy);
 const has=(id,k,v)=>options(id,k).some(x=>x[0]===v);
 return Boolean(t.has(p?.chart)&&kind(id)&&(p.entry==='none'||has(id,'entry',p.entry))&&(p.exit==='none'||has(id,'exit',p.exit))&&
  (!p.upperStudy?(p.upper===null&&p.condition==='none'):
    t.has(p.upper)&&p.upper>p.chart&&p.upper%p.chart===0&&kind(up)&&(p.condition==='none'||has(up,'upper',p.condition))));
}
function* plans(rows,favorites){
 const supported=rows.filter(x=>kind(x.id)),t=times(favorites);
 for(const c of t)for(const a of supported)for(const [entry]of options(a.id,'entry'))for(const [exit]of options(a.id,'exit')){
  yield {study:a.key,chart:c,entry,exit,upperStudy:'',upper:null,condition:'none'};
  for(const u of t)if(u>c&&u%c===0)for(const b of supported)for(const [condition]of options(b.id,'upper'))
   yield {study:a.key,chart:c,entry,exit,upperStudy:b.key,upper:u,condition};
 }
}
function entry(prev,now,p){
 if(!prev||!now)return null;
 const m=p.entry,ln=Number(m.at(-1)),show=(f,s,l)=>Boolean((s===1?f?.low:f?.high)?.[l-1]);
 const birth=s=>ln&&show(now,s,ln)&&!show(prev,s,ln);
 const event=s=>s===1?now.buy:now.sell;
 const found=[1,-1].flatMap(s=>{
  if(now.upperOk?.[s]===false)return [];
  if((m==='signal'||m.startsWith('both'))&&event(s))return [{side:s,via:'signal',line:ln||null}];
  return (m.startsWith('birth')||m.startsWith('both'))&&birth(s)?[{side:s,via:'line',line:ln}]:[];
 });
 return found.length===1?found[0]:null;
}
function exit(prev,now,pos,mode){
 if(!prev||!now||!pos)return null;
 const ln=Number(mode.at(-1)),side=pos.side;
 if(mode==='opposite'||(mode==='linked'&&pos.via==='signal'))return (side===1?now.sell:now.buy)?'Ters sinyal':null;
 const n=mode==='linked'?pos.line:ln;
 if(!n)return null;
 const k=side===1?'low':'high';
 return prev[k]?.[n-1]&&!now[k]?.[n-1]?'#'+n+' AVWAP kayboldu':null;
}

const M=60000;
function source(minutes){
 const m=[60,30,15,5,1].find(n=>minutes.every(x=>x%n===0));
 return {step:m*M,interval:m===60?'1h':m+'m'};
}
function aggregate(raw,n){
 const step=n*M, basic=raw.length>1?raw[1][0]-raw[0][0]:step, result=[];let b;
 for(const row of raw){
  const [t,o,h,l,c,v,,q,buyQ,buyV]=row;
  const origin=n>=10080&&n%10080===0?Date.UTC(1970,0,5):0;const t0=Math.floor((t-origin)/step)*step+origin;
  if(!b||t0!==b.t){if(b&&b.first===b.t&&b.last+basic===b.closeTime)result.push(b);b={t:t0,closeTime:t0+step,first:t,last:t,basic:0,o,h,l,c,v,q:q??null,buyQ:buyQ??null,buyV:buyV??null,confirmed:true};}
  else{b.basic=t-b.last;b.last=t;b.h=Math.max(b.h,h);b.l=Math.min(b.l,l);b.c=c;b.v+=v;b.q=b.q!=null&&q!=null?b.q+q:null;b.buyQ=b.buyQ!=null&&buyQ!=null?b.buyQ+buyQ:null;b.buyV=b.buyV!=null&&buyV!=null?b.buyV+buyV:null;}
 }
 if(b&&b.first===b.t&&b.last+basic===b.closeTime)result.push(b);
 return result;
}
function checked(raw,begin,end,step){
 if(!Array.isArray(raw)||raw.length!==((end-begin)/step))throw Error('Kesintisiz Binance mum geçmişi alınamadı.');
 return raw.map((r,i)=>{
  const v=r.slice(0,7).map(Number);
  if(v.length!==7||!v.every(Number.isFinite)||v[0]!==begin+i*step||v[6]!==v[0]+step-1||!(v[3]>0&&v[3]<=Math.min(v[1],v[4])&&v[2]>=Math.max(v[1],v[4])&&v[5]>=0))throw Error('Binance mumlarında boşluk veya geçersiz fiyat var.');
  const volumeAt=i=>{
   const x=r[i];if(x==null||String(x).trim()==='')return null;
   const n=Number(x);return Number.isFinite(n)&&n>=0?n:null;
  };
  return [...v,volumeAt(7),volumeAt(10),volumeAt(9)];
 });
}
function classify(out,id,b){
 const k=kind(id);
 const plot=(title)=>out.plots?.find(p=>p.title===title)?.v;
 const get=(title)=>{const v=plot(title);if(!v)throw Error('Gösterge çıktısı bulunamadı: '+title);return v};
 const seq=Array.from({length:b.length},(_,i)=>({at:b[i].closeTime,buy:false,sell:false,low:[],high:[],dir:0}));
 if(k==='makine'||k==='czfStrategy'){
  if(!out.strat||!Array.isArray(out.sigs))throw Error('Pine strateji işlemleri okunamadı.');
  const marks=new Map((k==='makine'&&out.makineSignals?out.makineSignals:out.sigs.filter(s=>s.k==='entry')).map(s=>[s.i,s.dir]));
  let dir=0;
  for(let i=0;i<b.length;i++){
   const a=marks.get(i);if(a===1||a===-1)dir=a;
   seq[i].buy=a===1;seq[i].sell=a===-1;seq[i].dir=dir;
  }
  if(k==='makine')return seq;
 }
 if(k==='czf'||k==='czfStrategy'){
  const low=[1,2,3].map(n=>get('#'+n+' Lowest AVWAP')),high=[1,2,3].map(n=>get('#'+n+' Highest AVWAP'));
  for(let i=0;i<b.length;i++){seq[i].low=low.map(v=>Number.isFinite(v[i]));seq[i].high=high.map(v=>Number.isFinite(v[i]));seq[i].stopLo=low[0][i];seq[i].stopHi=high[0][i];}
  for(const shape of k==='czf'?(out.shapes||[]):[]){
   if(!Number.isInteger(shape.barIndex)||!seq[shape.barIndex])continue;
   if(shape.title==='Ek gösterge · Long flip işareti'&&shape.text==='AL')seq[shape.barIndex].buy=true;
   if(shape.title==='Ek gösterge · Short flip işareti'&&shape.text==='SAT')seq[shape.barIndex].sell=true;
  }
  return seq;
 }
 if(k==='liq'){
  if(!out.alertConds?.some(x=>x.title==='Long')||!out.alertConds?.some(x=>x.title==='Short'))throw Error('LIQ-CZF Long/Short çıkışı yok.');
  for(const event of out.alertConds){const match=liqAlert.exec(event.title);if(!match||!Array.isArray(event.bars))continue;
   for(const i of event.bars)if(Number.isInteger(i)&&seq[i])seq[i][match[1]==='Long'?'buy':'sell']=true;
  }
  if(id==='p_czf_liq_next'){const sell=plot('REV trend başlangıcı long')||plot('Tepe dönüşü izleme'),buy=plot('REV trend başlangıcı short')||plot('Dip dönüşü izleme'),trendLow=plot('REV iki mum altı'),trendHigh=plot('REV iki mum üstü'),hh=plot('REV teyitli HH'),ll=plot('REV teyitli LL'),momentum=plot('REV momentum güven puanı');if(!sell||!buy)throw Error('RBB izleme çizgileri yok.');for(let i=0;i<seq.length;i++){seq[i].sellWatch=Number.isFinite(sell[i])?sell[i]:null;seq[i].buyWatch=Number.isFinite(buy[i])?buy[i]:null;seq[i].revHH=Number.isFinite(hh?.[i])?hh[i]:null;seq[i].revLL=Number.isFinite(ll?.[i])?ll[i]:null;seq[i].revMomentumScore=Number.isFinite(momentum?.[i])?momentum[i]:null;seq[i].signalLow=b[i].l;seq[i].signalHigh=b[i].h;seq[i].trendLow=Number.isFinite(trendLow?.[i])?trendLow[i]:null;seq[i].trendHigh=Number.isFinite(trendHigh?.[i])?trendHigh[i]:null;}}
  let dir=0;
  for(const v of seq){if(v.buy&&v.sell){v.buy=false;v.sell=false;}if(v.buy!==v.sell)dir=v.buy?1:-1;v.dir=dir;}
  return seq;
 }
 if(k==='arsiSade'){
  const a=get('Grafik ARSI'),avg=get('Grafik ARSI ortalaması');
  for(let i=0;i<b.length;i++){
   if(!Number.isFinite(a[i])||!Number.isFinite(avg[i]))continue;
   const x=seq[i];x.dir=Math.sign(a[i]-avg[i]);
   if(i&&Number.isFinite(a[i-1])&&Number.isFinite(avg[i-1])){
    x.buy=x.dir>0&&a[i-1]<=avg[i-1];x.sell=x.dir<0&&a[i-1]>=avg[i-1];
   }
  }
 }else if(k==='zero'){
  const osc=out.plots?.[0]?.v;
  if(!osc)throw Error('Squeeze histogramı alınamadı.');
  for(let i=0;i<b.length;i++){
   const x=osc[i],p=osc[i-1];
   if(Number.isFinite(x)){seq[i].dir=Math.sign(x);seq[i].buy=Number.isFinite(p)&&x>0&&p<=0;seq[i].sell=Number.isFinite(p)&&x<0&&p>=0;}
  }
 }else{
  const names=k==='czf'?['Ek gösterge · Al sinyali','Ek gösterge · Sat sinyali']:
    k==='alpha'?['Potential AL Alarm','Potential SAT Alarm']:
    (k==='arsi'?['ARSI ↗ MA Kesişimi','ARSI ↘ MA Kesişimi']:['RSI ↗ MA Kesişimi','RSI ↘ MA Kesişimi']);
  names.forEach((n,j)=>{
   const a=out.alertConds?.find(c=>c.title===n);
   if(!a||!Array.isArray(a.bars))throw Error('Gösterge sinyali bulunamadı: '+n);
   for(const i of a.bars)if(Number.isInteger(i)&&seq[i])seq[i][j===0?'buy':'sell']=true;
  });
  if(k==='rsi'||k==='arsi'){
   const x=plot(k==='arsi'?'Grafik ARSI':'RSI'),q=plot(k==='arsi'?'Grafik ARSI Ortalaması':'Sinyal MA');
   if(x&&q)for(let i=0;i<b.length;i++)if(Number.isFinite(x[i])&&Number.isFinite(q[i]))seq[i].dir=Math.sign(x[i]-q[i]);
  }
 }
 return seq;
}
async function study(raw,info,minutes,pine,pair,cache){
 const barsFor=n=>{if(!cache.has(n))cache.set(n,aggregate(raw,n));return cache.get(n);};
 const b=barsFor(minutes),sym='BINANCE:'+pair+'.P';
 if(kind(info.id)==='nativeCzf'){
  if(typeof info.compute!=='function')throw Error('Yerleşik CZF hesabı bağlı değil.');
  const data=info.compute(b,info.inputs),actions=new Map(data.signals.map(x=>[x.i,x.type]));
  return b.map((bar,i)=>({at:bar.closeTime,buy:actions.get(i)==='LONG',sell:actions.get(i)==='SHORT',dir:data.pos[i]||0,low:[],high:[]}));
 }
 const tf=n=>n>=1440&&n%1440===0?(n%10080===0?(n/10080)+'W':(n/1440)+'D'):String(n);
 const out=await(pine.runPaced||pine.run)(info.code,b,{tf:tf(minutes),sym,lastConfirmed:true,compatV6:info.compatV6,inputs:info.id==='p_czf_liq'?liqInputs(info.inputs):info.inputs,
  ext:(ticker,m)=>{
   if(kind(info.id)==='liq'&&ticker==='PUSULA:LIQ_WEEK')return info.aux?.liqBars?.(b)||[];
   if(kind(info.id)==='liq'&&['PUSULA:LIQ_OI','PUSULA:LIQ_CVD'].includes(ticker)){
    const oi=ticker.endsWith('_OI'),data=new Map((info.aux?.oi||[]).filter(r=>r.symbol===pair&&Number(r.sumOpenInterest)>0).map(r=>[Number(r.timestamp),Number(r.sumOpenInterest)]));
    let segment=0,total=0,prevEnd=0;
    return b.map(bar=>{const x=oi?data.get(bar.closeTime):bar.buyV!=null?2*bar.buyV-bar.v:NaN;
     const ok=Number.isFinite(x)&&(oi?x>0:bar.v>0&&Math.abs(x)<=bar.v);
     if(!ok||prevEnd!==bar.t)total=0;
     if(ok&&prevEnd!==bar.t)segment++;
     prevEnd=ok?bar.closeTime:0;if(ok&&!oi)total+=x;
     const value=ok?(oi?x:total):NaN;
     return {t:bar.t,closeTime:bar.closeTime,o:ok?segment:0,h:value,l:value,c:value,v:0,confirmed:ok};
    });
   }
   if(ticker!==sym)return [];const k=String(m).toUpperCase(),a=parseInt(k,10)||1;
   const n=k.endsWith('D')?a*1440:k.endsWith('W')?a*10080:Number(k);
   if(!Number.isFinite(n)||n<minutes||(kind(info.id)!=='liq'&&n%minutes!==0))return [];
   const rows=barsFor(n);
   if(kind(info.id)==='liq'&&n>minutes&&rows.length&&rows.at(-1).closeTime<=b.at(-1)?.t){const t=rows.at(-1).closeTime;return [...rows,{t,closeTime:t+n*M,o:NaN,h:NaN,l:NaN,c:NaN,v:NaN,confirmed:false}];}
   return rows;}});
 if(out?.err)throw Error(info.name+': '+out.err);
 return classify(out,info.id,b);
}
function okUpper(v,i,mode,side){
 if(mode==='none')return true;
 const cur=v[i],prev=v[i-1];if(!cur)return false;
 const key=side===1?'low':'high',j=Number(mode.at(-1))-1;
 if(mode==='sign')return cur.dir===side;
 if(mode==='signal')return Boolean(side===1?cur.buy:cur.sell);
 if(mode.startsWith('visible'))return Boolean(cur[key]?.[j]);
 if(mode.startsWith('birth'))return Boolean(cur[key]?.[j]&&!prev?.[key]?.[j]);
 return false;
}
function group(t){
 return {n:t.length,net:t.reduce((r,x)=>r+x.net,0),wins:t.filter(x=>x.net>0).length};
}
function replay(selections,p,{from,to,size=100,fee=.001,positionLimit=50,policy=null,risk=null}){
 const opens=new Map(),events=new Map(),latest=new Map(),trades=[],riskSeries=new Map();
 let net=0,peak=0,drawdown=0,mark=0,maxOpen=0;
 for(const set of selections){
  const ch=set.series.get(p.study+'|'+p.chart),up=p.upperStudy?set.series.get(p.upperStudy+'|'+p.upper):null;
  const px=set.bars.get(p.chart);
  if(!ch||!px||(p.upperStudy&&!up))continue;
  if(risk&&set.stopBars?.length){
   const bars=set.stopBars,step=set.stopStep||bars[1]?.t-bars[0].t||p.chart*60000;
   riskSeries.set(set.pair,{bars,step,first:bars[0].t});
  }
  let k=-1;
  for(let i=1;i<ch.length-1;i++){
   const cur=ch[i],q=px[i+1];
   if(cur.at<from||cur.at>=to||q.t!==cur.at)continue;
   while(up&&k+1<up.length&&up[k+1].at<=cur.at)k++;
   const now={...cur,...set.market?.get(cur.at),...(p.upperStudy?{upperOk:{1:okUpper(up,k,p.condition,1),'-1':okUpper(up,k,p.condition,-1)}}:{})};
   if(risk){
   now.c=px[i].c;
   now.upperClosed=up?.[k]?.at===cur.at;
   if(now.upperClosed){now.stopUpperLo=up[k].stopLo;now.stopUpperHi=up[k].stopHi;}
  }
  const list=events.get(cur.at)||[];list.push({pair:set.pair,prev:ch[i-1],now,price:q.o});events.set(cur.at,list);
  }
  const last=px.findLast(q=>q.closeTime<=to);
  if(last)latest.set(set.pair,last.c);
 }
 const pnl=(p,x)=>risk?(p.partial?.net||0)+risk.pnl(p,x,size,fee,p.remaining):size*(p.side*(x/p.price-1)-fee*(1+x/p.price));
 const lastPrice=new Map();
 function close(pair,q,price,at,reason){
  const n=pnl(q,price),{remaining,peak:best,riskIndex,...details}=q;
  const fraction=(q.partial?.pct||0)/100;
  const fees=fee*size*(1+fraction*(q.partial?.price||0)/q.price+(1-fraction)*price/q.price);
  trades.push({...details,sym:pair,exitAt:at,exit:price,reason:q.partial?'%2 kârda %'+q.partial.pct+' kapandı · '+reason:reason,net:n,fees});
  net+=n;opens.delete(pair);
 }
 function advance(until){
  if(!risk)return;
  const stopped=[];
  for(const [pair,q] of opens){
   const series=riskSeries.get(pair);if(!series)continue;
   const {bars,step,first}=series;
   let i=Math.max(0,Math.ceil((q.at-first)/step),q.riskIndex||0);
   for(;i<bars.length&&bars[i].t+step<=until;i++){
    const b=bars[i];lastPrice.set(pair,b.c);
    const next=bars[i+1],hit=risk.check(q,risk.stop?.adaptiveStop&&next?{...b,nextOpen:next.o}:b,risk.stop,size,fee,step);
    if(hit){stopped.push({pair,q,...hit});break;}
   }
   q.riskIndex=i;
  }
  for(const h of stopped.sort((a,b)=>a.at-b.at||a.pair.localeCompare(b.pair)))close(h.pair,h.q,h.price,h.at,h.reason);
 }
 for(const [at,list]of [...events].sort((x,y)=>x[0]-y[0])){
  advance(at);
  list.sort((a,b)=>a.pair.localeCompare(b.pair));
  for(const r of list){
   lastPrice.set(r.pair,r.price);
   const q=opens.get(r.pair),reason=exit(r.prev,r.now,q,p.exit)||(q&&risk?.avwap(q,r.now,risk.stop));
   if(reason)close(r.pair,q,r.price,at,reason);
  }
  const eligible=policy?.gate?policy.rank(list.map(r=>({...r,score:r.now.scanScore}))):list;
  const candidates=eligible.flatMap(r=>{
   if(opens.has(r.pair))return [];
   const q=entry(r.prev,r.now,p);if(!q)return [];
   const score=policy?.score(r.now,q.side)??75;
   return score>=(policy?.threshold??0)?[{r,q,score}]:[];
  }).sort((a,b)=>b.score-a.score||a.r.pair.localeCompare(b.r.pair));
  for(const {r,q,score} of candidates){
   if(opens.size>=positionLimit)break;
   const series=riskSeries.get(r.pair),anchor=risk?.stop?.adaptiveStop&&series?risk.anchor(series.bars,(at-series.first)/series.step,q.side,series.step):null;
   if(risk?.stop?.adaptiveStop&&!anchor)continue;
   opens.set(r.pair,{...q,rule:q.via,at,price:r.price,qualityScore:score,...(risk?{remaining:1,peak:0}:{}),...(anchor?{adaptiveAnchor:anchor}:{})});
  }
  maxOpen=Math.max(maxOpen,opens.size);mark=net;
  for(const [s,q]of opens)mark+=pnl(q,lastPrice.get(s)??q.price);
  peak=Math.max(mark,peak);drawdown=Math.max(drawdown,peak-mark);
 }
 advance(to);
 trades.sort((a,b)=>a.exitAt-b.exitAt||a.sym.localeCompare(b.sym));
 const openTrades=[...opens].map(([sym,q])=>{
  const markPrice=latest.get(sym)??q.price;
  return {...q,sym,markPrice,unrealized:pnl(q,markPrice)};
 });
 mark=net+openTrades.reduce((sum,t)=>sum+t.unrealized,0);
 drawdown=Math.max(drawdown,peak-mark);
 return {...group(trades),trades,openTrades,openCount:opens.size,maxOpen,unrealized:mark-net,drawdown,long:group(trades.filter(x=>x.side===1)),short:group(trades.filter(x=>x.side===-1)),byRule:{signal:group(trades.filter(x=>x.rule==='signal')),line:group(trades.filter(x=>x.rule==='line'))}};
}
function tradeReport(out){
 const data=[...out.trades.map(t=>({...t,status:'Kapandı'})),...(out.openTrades||[]).map(t=>({...t,status:'Açık'}))];
 return data.sort((a,b)=>a.at-b.at||a.sym.localeCompare(b.sym)||((a.exitAt||0)-(b.exitAt||0)));
}
function csvReport(headers,rows){
 const cell=x=>{
  if(x==null)return '';
  if(typeof x==='number')return Number.isFinite(x)?String(x).replace('.',','):'';
  let s=String(x);if(/^[\s\uFEFF]*[=+@-]|^[\t\r\n]/u.test(s))s="'"+s;
  return '"'+s.replace(/"/g,'""')+'"';
 };
 return '\uFEFF'+[headers,...rows].map(r=>r.map(cell).join(';')).join('\r\n')+'\r\n';
}
return {liqInputKeys,liqInputs,liqRuleWarnings,kind,hasAvwap,adapter,family,options,optionCatalog,times,plans,valid,entry,exit,source,aggregate,checked,classify,study,replay,tradeReport,csvReport};

});
