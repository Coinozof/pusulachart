/* Independent PHASE404-inspired research metrics. Closed candles only.
 * Bar volume distributed across high-low price bins: approximate PROFILE,
 * never represented as transaction-level price distribution or delta.
 */
(function(root,make){const a=make();if(typeof module==='object'&&module.exports)module.exports=a;else root.PusulaPhaseContext=a;})(globalThis,function(){'use strict';
function anchoredOTE(side,sweep,level){const span=side*(level-sweep);if(![1,-1].includes(side)||!Number.isFinite(span)||span<=0||!(sweep>0&&level>0))return null;const a=level-side*.618*span,b=level-side*.786*span;return {lo:Math.min(a,b),hi:Math.max(a,b),eq:level-side*.5*span};}
function overlap(a,b){if(!a||!b)return null;const lo=Math.max(a.lo,b.lo),hi=Math.min(a.hi,b.hi);return hi>lo?{lo,hi}:null;}
function profile(bars,sweepIndex,baseMs,{lookback=48,bins=24,valueArea=.7}={}){if(!Number.isInteger(sweepIndex)||sweepIndex<1||sweepIndex>=bars.length||!Number.isFinite(baseMs))return null;const end=bars[sweepIndex].t,start=end-lookback*3600000;const rows=bars.slice(Math.max(0,sweepIndex-Math.ceil(lookback*3600000/baseMs)-1),sweepIndex).flatMap(x=>x.rows||[]).filter(r=>r[0]>=start&&r[0]+baseMs<=end);if(rows.length!==lookback*3600000/baseMs||rows.some((r,i)=>r[0]!==start+i*baseMs||![r[2],r[3],r[5]].every(Number.isFinite)||r[2]<r[3]||r[3]<=0||r[5]<0))return null;const high=Math.max(...rows.map(x=>x[2])),low=Math.min(...rows.map(x=>x[3])),step=(high-low)/bins;if(!(step>0))return null;const v=Array(bins).fill(0);
 for(const r of rows){const h=r[2],l=r[3],vol=r[5];if(h===l){v[Math.max(0,Math.min(bins-1,Math.floor((l-low)/step)))]+=vol;continue;}for(let j=0;j<bins;j++){const width=Math.max(0,Math.min(h,low+(j+1)*step)-Math.max(l,low+j*step));v[j]+=vol*width/(h-l);}}
 const total=v.reduce((a,b)=>a+b,0);if(!(total>0))return null;const p=v.indexOf(Math.max(...v));let a=p,b=p,acc=v[p];while(acc<valueArea*total&&(a>0||b<bins-1)){const left=a>0?v[a-1]:-1,right=b<bins-1?v[b+1]:-1;if(left>=right){a--;acc+=v[a];}else{b++;acc+=v[b];}}
 return {poc:low+(p+.5)*step,val:low+a*step,vah:low+(b+1)*step,cutoff:end,total,coverage:acc/total,mode:'BAR_VOLUME_APPROX'};
}
function hasConfluence(v,zone,atr){return !!v&&!!zone&&atr>0&&[v.poc,v.val,v.vah].some(x=>x>=zone.lo-.1*atr&&x<=zone.hi+.1*atr);}
const ny=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'2-digit',hourCycle:'h23'});
function signalWindow(at){if(!Number.isFinite(at))return false;const h=Number(ny.format(at));return h>=2&&h<5||h>=7&&h<10;}
return {anchoredOTE,overlap,profile,hasConfluence,signalWindow};
});
