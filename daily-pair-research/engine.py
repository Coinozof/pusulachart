"""Daily market research pre-score, no model calls/orders. All timestamps UTC ms.
Missing or stale evidence is unknown, not a neutral/optimistic input.
"""
from math import isfinite, sqrt
from statistics import mean, median, pstdev
import datetime as dt
DAY=86_400_000
WEIGHTS={'technical':30,'macro':25,'fundamental':25,'risk':20}
VENUES={'spot':'BINANCE_SPOT','usdm':'BINANCE_USDM','coinm':'BINANCE_COINM'}

def num(x):
    try:
        if isinstance(x,bool):return None
        n=float(x);return n if isfinite(n) else None
    except (ValueError,TypeError):return None

def clip(x,lo=-1,hi=1):return min(hi,max(lo,x))
def catalog(payloads):
    out=[];seen=set()
    for venue,p in payloads.items():
        if venue not in VENUES:continue
        for s in p.get('data',{}).get('symbols',[]):
            if s.get('status',s.get('contractStatus'))!='TRADING' or not s.get('isSpotTradingAllowed',True):continue
            sym,base,quote=(s.get(k) for k in ('symbol','baseAsset','quoteAsset'))
            if not all(isinstance(k,str) and k for k in (sym,base,quote)):continue
            key=VENUES[venue]+':'+sym
            if key in seen:raise ValueError('duplicate exchange instrument '+key)
            seen.add(key)
            # Never merge token names, 1000-unit contracts, or TradFi tickers on guessed aliases.
            family='tradfi' if s.get('contractType')=='TRADIFI_PERPETUAL' else 'crypto'
            out.append({'id':key,'venue':venue,'symbol':sym,'base':base,'quote':quote,'contract':s.get('contractType') or 'SPOT','family':family,'assetResearchKey':family+':'+base,'catalogReceivedAt':p['receivedAt']})
    return sorted(out,key=lambda r:r['id'])

def candles(payload,as_of,venue):
    if not payload or payload.get('receivedAt',as_of+1)>as_of:return []
    rows={};duplicate=set();cutoff=(as_of//DAY)*DAY
    for r in payload.get('data',[]):
        if not isinstance(r,list) or len(r)<11:continue
        v=[num(r[i]) for i in (0,1,2,3,4,5,6,7,9,10)]
        if any(x is None for x in v):continue
        t,o,h,l,c,vol,end,q,buy,buyq=v;end=int(end+1)
        if end!=t+DAY or int(t)%DAY or end>cutoff or end>payload['receivedAt'] or l<=0 or l>min(o,c) or h<max(o,c) or vol<0 or q<0:continue
        if venue=='coinm':flow=buyq/q if q>0 else None # both same base units for COIN-M
        else:flow=buyq/q if q>0 else None
        if flow is not None and not 0<=flow<=1:continue
        if end in rows:duplicate.add(end);continue
        rows[end]={'closeAt':end,'close':c,'high':h,'low':l,'volume':q,'flow':flow}
    if any(t>=cutoff-55*DAY for t in duplicate):return []
    # No substituting older last bar for a missing daily close.
    result=[rows.get(cutoff-i*DAY) for i in range(55,-1,-1)]
    return result if all(r is not None for r in result) else []

def technical(rows):
    if not rows:return None
    c=[r['close'] for r in rows];lo=min(r['low'] for r in rows[-21:-1]);hi=max(r['high'] for r in rows[-21:-1]);last=c[-1]
    factors={'momentum7':clip((last/c[-8]-1)/.10),'momentum30':clip((last/c[-31]-1)/.25),'trend20_55':clip((mean(c[-20:])/mean(c[-55:])-1)/.12),'channel20':clip((2*(last-lo)/(hi-lo)-1)) if hi>lo else 0}
    if all(r['flow'] is not None for r in rows[-7:]):
        q=sum(r['volume'] for r in rows[-7:]);factors['takerFlow7']=clip((sum(r['flow']*r['volume'] for r in rows[-7:])/q-.5)/.10) if q>0 else 0
    return {'direction':mean(factors.values()),'features':factors,'source':'EXCHANGE_CLOSED_DAILY','closeAt':rows[-1]['closeAt'],'price':last}

def risk(rows,venue):
    if not rows:return None
    c=[r['close'] for r in rows[-31:]];daily=[c[i]/c[i-1]-1 for i in range(1,len(c))]
    vol=pstdev(daily)*sqrt(365);peak=max(c);dd=1-c[-1]/peak
    # Risk contracts directional conviction, never fabricates a buy/sell prediction.
    vol_quality=clip(1-vol/2.0,0,1);dd_quality=clip(1-dd/.5,0,1)
    volume_ratio=rows[-1]['volume']/median(r['volume'] for r in rows[-21:-1]) if median(r['volume'] for r in rows[-21:-1])>0 else None
    q=(vol_quality+dd_quality)/2
    return {'quality':q,'annualizedVolatility':vol,'drawdown30':dd,'volumeRatio20':volume_ratio,'volumeUnit':'base' if venue=='coinm' else 'quote','source':'EXCHANGE_CLOSED_DAILY','closeAt':rows[-1]['closeAt']}

def macro_context(snapshot,as_of,family):
    if not snapshot or family!='crypto':return None # unvalidated market cross-application prohibited
    try:
        generated=int(dt.datetime.fromisoformat(snapshot['generatedAt']).timestamp()*1000)
        if generated>as_of or as_of-generated>2*DAY:return None
        h=next(k for k in snapshot['horizons'] if k['horizon']==30)
        if h['coverage']<70 or not isinstance(h['score'],(int,float)):return None
        return {'direction':clip(h['score']/100),'coverage':h['coverage'],'asOf':generated,'source':'PUSULACHART_MACRO_RESEARCH','validatedPredictor':False}
    except (ValueError,KeyError,TypeError,StopIteration):return None

def score(instrument,payload,macro,as_of):
    # Only a measured pre-score. Agent-generated fundamental judgments are not fabricated.
    rows=candles(payload,as_of,instrument['venue']);t=technical(rows);r=risk(rows,instrument['venue']);m=macro_context(macro,as_of,instrument['family'])
    agents={'technical':t,'macro':m,'fundamental':None,'risk':r};coverage=sum(WEIGHTS[k] for k,v in agents.items() if v is not None)
    direction=None
    if t and r:
        votes=[(WEIGHTS[k],v['direction']) for k,v in [('technical',t),('macro',m)] if v]
        raw=sum(w*d for w,d in votes)/sum(w for w,d in votes)
        direction=round(50+50*raw*(.6+.4*r['quality']),1)
    return {**instrument,'asOf':as_of,'closedAt':rows[-1]['closeAt'] if rows else None,'mode':'RESEARCH_ONLY','score':None,'preScore':direction,'dataCoverage':coverage,'status':'PRELIMINARY' if direction is not None else 'DATA_MISSING','agentResults':agents,'missing':[k for k,v in agents.items() if v is None],'allowTradeOverride':False}

def rank(rows,limit=50):
    return sorted([x for x in rows if x['preScore'] is not None],key=lambda x:(-abs(x['preScore']-50),-x['dataCoverage'],x['id']))[:limit]

def research_queue(rows,limit=50):
    result=[];seen=set()
    for row in rank(rows,len(rows)):
        k=row['assetResearchKey']
        if k not in seen:result.append({'assetResearchKey':k,'reason':'directional divergence from neutral','representative':row['id'],'score':row['preScore']});seen.add(k)
        if len(result)>=limit:break
    return result
