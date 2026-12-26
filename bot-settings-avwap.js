/* Exact AVWAP 3/3 visibility math shared with the original radar signal. */
(function(root){'use strict';
  function avwap3xCalcAll6(barsArr, len1 = 17, len2 = 50, len3 = 100) {
    const n = barsArr.length;
    const highs = barsArr.map(b => Number(b.h));
    const lows = barsArr.map(b => Number(b.l));
    const vols = barsArr.map(b => { const v = Number(b.v); return Number.isFinite(v) && v > 0 ? v : 1; });

    function calcPair(length) {
      const topH = new Array(n).fill(NaN);
      const botL = new Array(n).fill(NaN);
      for (let i = 0; i < n; i++) {
        const start = Math.max(0, i - length + 1);
        let maxH = -Infinity, maxIdx = i;
        let minL = Infinity, minIdx = i;
        for (let j = i; j >= start; j--) {
          if (highs[j] > maxH) { maxH = highs[j]; maxIdx = j; }
          if (lows[j] < minL) { minL = lows[j]; minIdx = j; }
        }
        const hb = i - maxIdx; // ta.highestbars(len) * -1
        const lb = i - minIdx; // ta.lowestbars(len) * -1
        if (hb > 0) {
          const ml = Math.min(hb, 150);
          let uv = 0, uw = 0;
          for (let k = 0; k < ml && (i - k) >= 0; k++) {
            const vv = vols[i - k];
            uv += vv; uw += vv * highs[i - k];
          }
          if (uv !== 0) topH[i] = uw / uv;
        }
        if (lb > 0) {
          const ml = Math.min(lb, 150);
          let uv = 0, uw = 0;
          for (let k = 0; k < ml && (i - k) >= 0; k++) {
            const vv = vols[i - k];
            uv += vv; uw += vv * lows[i - k];
          }
          if (uv !== 0) botL[i] = uw / uv;
        }
      }
      return { topH, botL };
    }

    const m1 = calcPair(len1);
    const m2 = calcPair(len2);
    const m3 = calcPair(len3);

    const h1Vis = new Array(n).fill(false), h2Vis = new Array(n).fill(false), h3Vis = new Array(n).fill(false);
    const l1Vis = new Array(n).fill(false), l2Vis = new Array(n).fill(false), l3Vis = new Array(n).fill(false);

    for (let i = 0; i < n; i++) {
      const h1 = m1.topH[i], h2 = m2.topH[i], h3 = m3.topH[i];
      const l1 = m1.botL[i], l2 = m2.botL[i], l3 = m3.botL[i];
      h1Vis[i] = Number.isFinite(h1) && h1 > lows[i];
      h2Vis[i] = Number.isFinite(h2) && (!Number.isFinite(h1) || h1 < h2) && h2 > lows[i];
      h3Vis[i] = Number.isFinite(h3) && (!Number.isFinite(h2) || h2 < h3) && h3 > lows[i];

      l1Vis[i] = Number.isFinite(l1) && l1 < highs[i];
      l2Vis[i] = Number.isFinite(l2) && (!Number.isFinite(l1) || l1 > l2) && l2 < highs[i];
      l3Vis[i] = Number.isFinite(l3) && (!Number.isFinite(l2) || l2 > l3) && l3 < highs[i];
    }

    return { m1, m2, m3, h1Vis, h2Vis, h3Vis, l1Vis, l2Vis, l3Vis };
  }


const H=3600000,D=24*H;
function aggregate(raw,unit,period){const groups=new Map();for(const r of raw){const t=+r[0],a=Math.floor(t/period)*period;if(!groups.has(a))groups.set(a,[]);groups.get(a).push(r);}
 return [...groups.entries()].sort((a,b)=>a[0]-b[0]).flatMap(([t,a])=>a.length===period/unit&&a.every((r,i)=>+r[0]===t+i*unit)?[{t,o:+a[0][1],h:Math.max(...a.map(r=>+r[2])),l:Math.min(...a.map(r=>+r[3])),c:+a.at(-1)[4],v:a.reduce((s,r)=>s+Number(r[5]),0)}]:[]);}
function events(raw,seeds,symbol,frames,cfg,start,end,unit){const out=[];for(const frame of frames){const p=({'15m':15/60,'30m':.5,'1h':1,'2h':2,'4h':4,'6h':6,'12h':12,'1d':24})[frame]*H;
 const src=p>=D&&seeds?.days?.length?seeds.days:p>=H&&seeds?.hours?.length?seeds.hours:raw,base=src===seeds?.days?D:src===seeds?.hours?H:unit;
 const a=aggregate(src,base,p),v=avwap3xCalcAll6(a,cfg.len1,cfg.len2,cfg.len3),need=Math.max(24,cfg.len1,cfg.len2,cfg.len3);
 for(let i=need-1;i<a.length;i++){const b=a[i],t=b.t+p;if(t<start||t>=end||a[i-need+1].t!==b.t-(need-1)*p)continue;
 const h=v.h1Vis[i]&&v.h2Vis[i]&&v.h3Vis[i],l=v.l1Vis[i]&&v.l2Vis[i]&&v.l3Vis[i],side=l&&!h?1:h&&!l?-1:0;out.push({symbol,frame,frameMs:p,at:t,decisionAt:t,side:side===0?0:side,line:side===1?v.m3.botL[i]:v.m3.topH[i],h3:v.h3Vis[i],l3:v.l3Vis[i],nativeTrail:cfg.tpMode==='protected'});}}
 return out;}
function replay(x){const cfg=root.PusulaAvwap3xSim.strategy(x.strategy),p=x.policy,frames=p.frame==='all'?['15m','30m','1h','2h','4h','6h','12h','1d']:[p.frame];let plans=Object.entries(x.raw).flatMap(([s,r])=>events(r,x.seeds[s],s,frames,cfg,x.start,x.end,x.unit));
 plans=root.PusulaBotSettingsMarket.attachScores(plans,{config:{cardPolicy:p},pulseBars:x.pulseBars,pulseUniverse:x.pulseUniverse});const nativePlan=(e,entry)=>{const q=root.PusulaAvwap3xSim.planAt(entry,e.side===1?'LONG':'SHORT',{avwapTpMode:cfg.tpMode,avwapFeeFrac:cfg.feePct/100});if(!q)return null;const partial=cfg.tpMode==='protected'||cfg.tpMode==='tp1_1_pure';return {stop:q.stop,target:partial?q.tp2:q.tp1,tp1:partial?q.tp1:null,partial};};
 return root.PusulaNativeCard.replay({...x,events:plans,nativePlan,nativeExit:(p,e)=>p.side===1?e.h3:e.l3,fee:p=>p.entry*cfg.feePct/100,partialProtect:cfg.tpMode==='protected'});}
root.PusulaAvwapCard={signalMath:avwap3xCalcAll6,events,replay};
})(globalThis);
