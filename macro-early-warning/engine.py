"""Read-only macro regime research. Calendar lag is an approximation, NOT an ALFRED vintage."""
from bisect import bisect_right
from datetime import date, timedelta
from math import isfinite
from statistics import mean

D = timedelta(days=1)
HORIZONS = (7, 30, 90)
# Conservative calendar-day publication delays; stale maximum age relative to observation.
RULES = {
 'WALCL':(3,17),'WTREGEN':(3,17),'RRPONTSYD':(2,9),
 'M2SL':(65,105),'ECBASSETSW':(8,25),'JPNASSETS':(65,110),
 'DTWEXBGS':(8,22),'DFII10':(2,10),'DGS10':(2,10),'VIXCLS':(2,10),
 'NASDAQCOM':(2,10),'BAMLH0A0HYM2':(2,10),'DFF':(2,10),
 'UNRATE':(45,85),'CPIAUCSL':(50,95),'INDPRO':(55,100),
 'STABLE_USD':(2,9),'CBBTCUSD':(1,5)
}
# Fixed, predeclared scales are not fitted or probabilistic.
PILLARS = {
 'liquidity':('Parasal likidite',35,[
  ('netliq','Fed net likidite vekili',.45,1,4,'pct'),
  ('M2SL','ABD M2',.25,1,1.5,'pct'),
  ('ECBASSETSW','ECB bilançosu',.15,1,4,'pct'),
  ('JPNASSETS','BoJ bilançosu',.15,1,4,'pct')]),
 'conditions':('Finansal koşullar',25,[
  ('DTWEXBGS','Geniş dolar endeksi',.30,-1,3,'pct'),
  ('DFII10','ABD 10Y reel faiz',.25,-1,.5,'pp'),
  ('BAMLH0A0HYM2','Yüksek getirili kredi spreadi',.25,-1,1,'pp'),
  ('VIXCLS','VIX',.20,-1,25,'pct')]),
 'appetite':('Risk iştahı',15,[('NASDAQCOM','Nasdaq Composite',1,1,7,'pct')]),
 'crypto':('Kripto likidite vekili',15,[('STABLE_USD','USD stablecoin dolaşım arzı',1,1,5,'pct')]),
 'economy':('Ekonomik faaliyet',10,[
  ('UNRATE','ABD işsizlik oranı',.4,-1,.5,'pp'),
  ('INDPRO','ABD sanayi üretimi',.4,1,2,'pct'),
  ('inflation','ABD TÜFE yıllık hızındaki değişim',.2,-1,1,'pp')])
}
def dateof(v):
    return date.fromisoformat(v) if isinstance(v,str) else v

class Series:
    def __init__(self, data):
        self.data={}
        for key, rows in data.items():
            clean={}
            for day,v in rows:
                if isinstance(v,(float,int)) and isfinite(v):
                    clean[dateof(day)]=float(v)
            dates=sorted(clean)
            self.data[key]=(dates,[clean[d] for d in dates])
    def get(self,key,at,lagged=True):
        dates,vals=self.data.get(key,([],[]))
        lag,age=RULES[key]; limit=at-lag*D if lagged else at
        i=bisect_right(dates,limit)-1
        if i<0 or (at-dates[i]).days>age:return None
        return vals[i], dates[i]
    def derived(self,key,at):
        if key=='netliq':
            parts=[self.get(k,at) for k in ('WALCL','WTREGEN','RRPONTSYD')]
            if not all(x is not None for x in parts):return None
            return parts[0][0]-parts[1][0]-parts[2][0]*1000,min(x[1] for x in parts)
        if key=='inflation':
            now=self.get('CPIAUCSL',at);old=self.get('CPIAUCSL',at-365*D)
            if now is None or old is None or old[0]<=0:return None
            return 100*(now[0]/old[0]-1),now[1]
        return self.get(key,at)
    def metric(self,key,at,h,sign,scale,kind):
        lookback=max(h,30 if key in ('M2SL','JPNASSETS','UNRATE','INDPRO','inflation') else 14 if key in ('netliq','ECBASSETSW') else h)
        cur,prev=self.derived(key,at),self.derived(key,at-lookback*D)
        if cur is None or prev is None or cur[1]<=prev[1] or (kind=='pct' and prev[0]<=0):
            return {'id':key,'value':None,'score':None,'date':None,'days':lookback,'unit':kind}
        value=100*(cur[0]/prev[0]-1) if kind=='pct' else cur[0]-prev[0]
        # Scale roughly with sqrt horizon: a 90-day change does not automatically dominate.
        scaled=max(-100,min(100,100*sign*value/(scale*(lookback/30)**.5)))
        return {'id':key,'value':round(value,3),'score':round(scaled,1),'date':cur[1].isoformat(),'days':lookback,'unit':kind}
    def score(self,at,h):
        at=dateof(at);groups=[];total=0;used=0
        for pid,(label,weight,metrics) in PILLARS.items():
            rows=[];raw=avail=0
            for key,name,w,sign,scale,kind in metrics:
                m=self.metric(key,at,h,sign,scale,kind);m.update(name=name,weight=w)
                rows.append(m)
                if m['score'] is not None:raw+=m['score']*w;avail+=w
            val=raw/avail if avail>=.5 else None
            # Missing weight dilutes score; no artificial bullish/bearish zero observations.
            if val is not None:total+=raw*weight;used+=avail*weight
            groups.append({'id':pid,'name':label,'score':round(val,1) if val is not None else None,'coverage':round(avail,3),'weight':weight,'metrics':rows})
        v=round(total/used,1) if used>=70 and all(g['score'] is not None for g in groups if g['id'] in ('liquidity','conditions','crypto')) else None
        regime='VERI_YOK' if v is None else 'RISK_ON' if v>=20 else 'RISK_OFF' if v<=-20 else 'KARISIK'
        return {'horizon':h,'date':at.isoformat(),'score':v,'coverage':round(used,1),'regime':regime,'groups':groups}
    def validate(self,start,end,h):
        """Non-overlapping forward return windows. BTC outcome only, never model input."""
        start,end=dateof(start),dateof(end);at=start
        samples=[];skipped=0;neutral=0
        while at+h*D<=end:
            score=self.score(at,h)
            # The decision date is prior to the same-date BTC close, not after it.
            a,b=self.get('CBBTCUSD',at,False),self.get('CBBTCUSD',at+h*D,False)
            if a is None or b is None or a[1]!=at or b[1]!=at+h*D or a[0]<=0 or score['score'] is None:skipped+=1
            else:
                ret=100*(b[0]/a[0]-1);s=score['score']
                samples.append((s,ret))
                if abs(s)<20:neutral+=1
            at+=h*D
        on=[r for s,r in samples if s>=20];off=[r for s,r in samples if s<=-20]
        n=len(on)+len(off)
        up=sum(r>0 for _,r in samples)
        wins=sum(r>0 for r in on)+sum(r<0 for r in off)
        pct=lambda a,b:round(100*a/b,1) if b else None
        return {'start':start.isoformat(),'end':end.isoformat(),'horizon':h,
            'n':len(samples),'skipped':skipped,'neutral':neutral,'directional':n,
            'hitRate':pct(wins,n),'alwaysUp':pct(up,len(samples)),
            'matchedAlwaysUp':pct(sum(r>0 for r in on+off),n),
            'riskOn':len(on),'riskOff':len(off),
            'avgOn':round(mean(on),2) if on else None,'avgOff':round(mean(off),2) if off else None,
            'onHit':pct(sum(r>0 for r in on),len(on)),'offHit':pct(sum(r<0 for r in off),len(off))}
