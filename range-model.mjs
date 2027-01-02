// GERAR-CZF. Strategy logic only; no I/O, account access or orders.
// Range Filter: DonovanWall, guikroth, tvenn. No AVWAP or upper-timeframe filter.
export const FRAMES = Object.freeze(['2h','4h','6h','8h','12h']);
export const SETTINGS_PER_FRAME = 21 * 20;
export const GRID_SIZE = FRAMES.length * SETTINGS_PER_FRAME;
const HOUR=3600000, MINUTE=60000, MAX_GAP=8*HOUR+MINUTE;
const validPrice=p=>Number.isFinite(p)&&p>0;
const fail=s=>{ throw new Error('RANGE · '+s); };
const precise=x=>Math.round((x+Number.EPSILON)*100)/100;

function checkSettings(p,m){
  if(!Number.isSafeInteger(p)||p<1||!Number.isFinite(m)||!Number.isSafeInteger(m*10)||m<.1)
    fail('Dönem pozitif tam sayı, çarpan en az 0,1 ve 0,1 adımlı olmalı.');
}
// Two EMA passes. First change, not the first close, seeds both.
function smooth(c,p){
  const w=new Float64Array(c.length);
  const a=2/(p+1),b=1/p;
  let fast=0,slow=0;
  for(let i=1;i<c.length;i++){
    const diff=Math.abs(c[i]-c[i-1]);
    fast=i===1?diff:a*diff+(1-a)*fast;
    slow=i===1?fast:b*fast+(1-b)*slow;
    w[i]=slow;
  }
  return w;
}
function detect(c,w,m,out){
  out.fill(0);
  let prev=0,dir=0,last=0;
  for(let i=1;i<c.length;i++){
    const x=c[i], r=w[i]*m, f=x>prev?Math.max(prev,x-r):Math.min(prev,x+r);
    if(i>1)dir=f>prev?1:f<prev?-1:dir;
    if(x!==c[i-1]&&((x>f&&dir===1)||(x<f&&dir===-1))){
      if(last===-dir)out[i]=dir;
      last=dir;
    }
    prev=f;
  }
  return out;
}
// Index = signal bar, NOT its fill. Only callers supplying a closed tape may act.
export function rawSignals(bars,period,multiplier){
  checkSettings(period,multiplier);
  if(!Array.isArray(bars))fail('Mumlar alınamadı.');
  const cl=Float64Array.from(bars,r=>r.c);
  if(!cl.every(validPrice))fail('Kapanış fiyatı eksik.');
  const result=detect(cl,smooth(cl,period),multiplier,new Int8Array(cl.length));
  for(let i=0;i<result.length;i++){
    if(bars[i].confirmed===false||bars[i].closed===false||bars[i].v===0)result[i]=0;
  }
  return result;
}

// Use returns, not P/L in dollars: two differently sized accounts are comparable.
// Do not mix the open trade, partial closes or a historical optimization trial into the forward score.
function fromSamples(returns){
  let positive=0,sum=0,wins=0;
  for(const r of returns){sum+=Math.abs(r);if(r>0){positive+=r;wins++;}}
  const count=returns.length,eligible=count>=5&&sum>0;
  return {count,eligible,score:eligible?precise(2.5*(wins/count+positive/sum)):null};
}
export function stability({closed=[],cash=100,from=-Infinity,until=Infinity}={}){
  if(!Array.isArray(closed)||!validPrice(cash))return fromSamples([]);
  const values=[];
  let balance=cash,last=-Infinity;
  for(const row of closed){
    if(!row||row.status==='open'||row.status==='OPEN'||row.exitAt===null||row.partial===true)continue;
    const at=row.exitAt;
    if(!Number.isSafeInteger(at)||!Number.isFinite(row.net)||at<last)return fromSamples([]);
    if(at<from||at>=until)continue;
    const start=row.before??balance;
    if(!validPrice(start))return fromSamples([]);
    values.push(row.net/start);
    balance=start+row.net;
    last=at;
  }
  return fromSamples(values.slice(-20));
}
export function scoreChange(reference,current){
  if(![reference,current].every(v=>Number.isFinite(v)&&v>=0&&v<=5))
    return {points:null,percent:null,tone:'neutral'};
  const points=precise(current-reference);
  return {points,percent:reference>0?precise(points*100/reference):null,
    tone:points>0?'up':points<0?'down':'neutral'};
}
function settlements(funding,from,until){
  if(!Array.isArray(funding))fail('Fonlama verisi eksik.');
  const events=[];
  let prev=null;
  for(const r of funding){
    if(!r||[r.fundingTime,r.markPrice,r.fundingRate].some(x=>x==null||String(x).trim()===''))fail('Eksik fonlama kaydı.');
    const t=Math.round(Number(r.fundingTime)/MINUTE)*MINUTE;
    const mark=Number(r.markPrice),rate=Number(r.fundingRate);
    if(!Number.isSafeInteger(t)||!validPrice(mark)||!Number.isFinite(rate)||Math.abs(rate)>=1)fail('Geçersiz fonlama değeri.');
    if(t<from||t>=until)continue;
    if(t-(prev??from)>MAX_GAP||(prev!==null&&prev>=t))fail('Fonlama sırası veya kapsamı eksik.');
    prev=t;events.push({t,amount:-rate*mark});
  }
  if(until-(prev??from)>MAX_GAP||!events.length&&until-from>=8*HOUR)fail('Fonlama dönemi doğrulanamadı.');
  return events;
}
function prepare(frame,bars,from,until,events){
  const step=Number.parseInt(frame,10)*HOUR;
  if(!Array.isArray(bars)||!bars.length)fail(frame+': mum bulunamadı.');
  const n=bars.length,cl=new Float64Array(n),fund=new Float64Array(n),op=new Float64Array(n);
  let start=-1,j=0,sum=0,end=0;
  for(let i=0;i<n;i++){
    const x=bars[i];
    if(!Number.isSafeInteger(x.t)||x.t%step!==0||i&&x.t!==bars[i-1].t+step)fail(frame+': mum sırası eksik.');
    if(x.t>=until)break;
    if(!validPrice(x.o)||!Number.isFinite(x.v)||x.v<0)fail(frame+': fiyat veya hacim eksik.');
    const closed=x.t+step<=until;
    if(closed&&(!validPrice(x.c)||!validPrice(x.l)||!validPrice(x.h)||x.l>Math.min(x.o,x.c)||x.h<Math.max(x.o,x.c)||x.confirmed===false||x.closed===false))fail(frame+': kapanmamış mum.');
    if(start<0&&x.t>=from)start=i;
    while(j<events.length&&events[j].t<=x.t)sum+=events[j++].amount;
    fund[i]=sum;op[i]=x.o;cl[i]=closed?x.c:x.o;
    end=i+1;
  }
  if(start<0||end-start<2||bars[start].t!==Math.ceil(from/step)*step||bars[end-1].t+step<Math.floor(until/step)*step)
    fail(frame+': dönem eksik.');
  if(start<Math.min(144,Math.floor(72*24*HOUR/step)))fail(frame+': ön geçmiş eksik.');
  const last=end-1,at=Math.min(until,bars[last].t+step);
  while(j<events.length&&events[j].t<at)sum+=events[j++].amount;
  return {frame,step,cl:cl.subarray(0,end),op,fund,bars,start,end,mark:validPrice(bars[last].c)?bars[last].c:op[last],finalFunding:sum};
}
function run(tape,raw,period,multiplier,cash,fee,slip,details=false){
  const {bars,start,end,op,fund,mark,finalFunding,frame}=tape;
  let equity=cash,entry=-1,side=0,basis=0,qty=0,closed=0,openNet=0,peak=cash,dd=0;
  const tail=new Array(20);
  let risk=false;
  function value(price,accrued){
    const exit=price*(1-slip*side);
    return qty*(side*(exit-basis+accrued-fund[entry])-fee*(basis+exit));
  }
  for(let i=start+1;i<end;i++){
    // A short cannot survive an adverse excursion that consumes the whole
    // wallet merely because the next close recovers. Keep its raw result for
    // audit, but do not offer that setting for paper installation.
    if(side&&!risk){
      const prev=bars[i-1], extreme=side===1?prev.l:prev.h;
      if(equity+qty*(side*(extreme-basis+fund[i-1]-fund[entry])-fee*basis)<=0)risk=true;
    }
    const next=raw[i-1];
    if(!next||next===side||bars[i-1].v===0||bars[i].v===0)continue;
    if(side){
      const net=value(op[i],fund[i]);
      tail[closed%20]=details?{net,before:equity,entryAt:bars[entry].t,exitAt:bars[i].t}:net/equity;
      closed++;equity+=net;
      if(!Number.isFinite(equity))fail('Sanal kasa hesaplanamadı.');
      peak=Math.max(peak,equity);dd=Math.max(dd,1-equity/peak);
      if(equity<=0){side=0;break;}
    }
    side=next;entry=i;basis=op[i]*(1+slip*side);qty=equity/basis; // 100% of current equity. Fees are booked separately in value().
  }
  if(side){
    const last=bars[end-1],extreme=side===1?last.l:last.h;
    if(validPrice(extreme)&&equity+qty*(side*(extreme-basis+fund[end-1]-fund[entry])-fee*basis)<=0)risk=true;
    openNet=value(mark,finalFunding);
  }
  const history=closed>20?tail.slice(closed%20).concat(tail.slice(0,closed%20)):tail.slice(0,closed);
  const {score,eligible}=details?stability({closed:history,cash}):fromSamples(history);
  const net=equity-cash,total=net+openNet;
  if(!Number.isFinite(total))fail('Değerleme geçersiz.');
  return {frame,period,multiplier,score,closed,net,openNet,total,dd,
    exhausted:equity<=0,risk,eligible:!risk&&eligible&&net>0&&total>0&&score>0&&equity>0,...(details?{history}:{})};
}
// Null means automatic. Invalid manual input must not broaden the search.
function selection({frames=FRAMES,period=null,multiplier=null}={}){
  if(!Array.isArray(frames)||!frames.length||new Set(frames).size!==frames.length||
     !Array.from(frames).every(f=>FRAMES.includes(f)))fail('Geçersiz zaman dilimi seçimi.');
  checkSettings(period??1,multiplier??.5);
  const periods=period==null?Array.from({length:21},(_,i)=>i+1):[period];
  const multipliers=multiplier==null?Array.from({length:20},(_,i)=>(i+1)/2):[multiplier];
  const combinations=frames.length*periods.length*multipliers.length;
  return {selected:[...frames],periods,multipliers,combinations,manual:combinations===1};
}
export const computeGridSize=options=>selection(options).combinations;
// Run in bounded slices so that cancel, list removal and the rest of the chart can respond.
export async function optimize({barsByFrame,funding,from,until,frames=FRAMES,period=null,multiplier=null,cash=100,fee=.0007,slip=.0005,signal,onProgress}){
  if(!Number.isSafeInteger(from)||!Number.isSafeInteger(until)||from>=until||!validPrice(cash)
     ||![fee,slip].every(v=>Number.isFinite(v)&&v>=0&&v<.25))fail('Test koşulları geçersiz.');
  signal?.throwIfAborted();
  // A user-selected timeframe is a constraint, not a ranking preference.
  // Snapshot before the first yield so a selection change cannot expand the scan.
  const {selected,periods,multipliers,combinations,manual}=selection({frames,period,multiplier});
  // A fully specified selection is a paper test, not an automatic recommendation.
  // Insufficient data, insolvency or an exhausted account still block installation.
  const evaluate=(tape,signals,per,mult,details=false)=>{
    const row=run(tape,signals,per,mult,cash,fee,slip,details);
    if(manual){
      row.manual=true;
      row.eligible=!row.risk&&row.closed>=5&&row.score!=null&&cash+row.net>0&&cash+row.total>0;
    }
    return row;
  };
  const events=settlements(funding,from,until),rows=[],tapes=new Map();
  let last=performance.now();
  for(const frame of selected){
    const data=barsByFrame instanceof Map?barsByFrame.get(frame):barsByFrame?.[frame];
    const tape=prepare(frame,data,from,until,events);tapes.set(frame,tape);
    const out=new Int8Array(tape.end);
    for(const p of periods){
      const width=smooth(tape.cl,p);
      for(const m of multipliers){
        signal?.throwIfAborted();
        detect(tape.cl,width,m,out);
        rows.push(evaluate(tape,out,p,m));
        if(performance.now()-last>=20){
          onProgress?.(rows.length/combinations);
          await new Promise(r=>setTimeout(r,0));last=performance.now();
        }
      }
    }
  }
  signal?.throwIfAborted();
  rows.sort((a,b)=>b.net-a.net||b.total-a.total||a.dd-b.dd||b.closed-a.closed);
  const win=rows.find(r=>r.eligible);
  let best=null;
  if(win){
    const tape=tapes.get(win.frame);
    const raw=detect(tape.cl,smooth(tape.cl,win.period),win.multiplier,new Int8Array(tape.end));
    best=evaluate(tape,raw,win.period,win.multiplier,true);
    if(win.score!==best.score||win.net!==best.net)fail('Referans puanı eşleşmedi.');
  }
  onProgress?.(1);signal?.throwIfAborted();
  return {best,rows};
}
