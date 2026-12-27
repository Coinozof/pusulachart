"""ALFRED point-in-time macro-only experiment. No BTC/stablecoin as model inputs.
Each archived header must match the requested vintage; ALFRED otherwise silently
defaults later series to today's vintage. Never use later observation dates.
"""
import argparse,csv,io,json,math,subprocess,zipfile
from concurrent.futures import ThreadPoolExecutor
from datetime import date,datetime,timedelta,timezone
from pathlib import Path
from statistics import mean
from engine import Series,HORIZONS,RULES
from collect import fred_rows
D=timedelta(days=1)
GROUPS=[
 ('WALCL','WTREGEN','RRPONTSYD','M2SL','ECBASSETSW','JPNASSETS','DTWEXBGS','DFII10','VIXCLS','NASDAQCOM','UNRATE'),
 ('CPIAUCSL','INDPRO')
]
URL='https://alfred.stlouisfed.org/graph/alfredgraph.csv?id='
def parse_archive(raw,ids,vintage):
    out={};checked=set();suffix='_'+vintage.strftime('%Y%m%d')
    def ingest(content):
        reader=csv.DictReader(io.StringIO(content.decode('utf-8-sig')))
        fields=reader.fieldnames or []
        for field in fields:
            if field=='observation_date':continue
            key=field.removesuffix(suffix)
            if key not in ids or field!=key+suffix:raise ValueError('Unexpected archive header '+field)
            checked.add(key)
        for row in reader:
            day=date.fromisoformat(row['observation_date'])
            if day>vintage or day<date(2019,1,1):continue
            for key in ids:
                raw=row.get(key+suffix)
                if raw in ('','.','NA',None):continue
                try:
                    value=float(raw)
                    if math.isfinite(value):out.setdefault(key,[]).append((day.isoformat(),value))
                except ValueError:pass
    if raw.startswith(b'PK'):
        with zipfile.ZipFile(io.BytesIO(raw)) as z:
            for f in z.namelist():
                if f.endswith('.csv'):ingest(z.read(f))
    else:ingest(raw)
    if checked!=set(ids):raise ValueError('Missing vintage headers '+str(set(ids)-checked))
    return out

def get_archive(ids,vintage,cache):
    cache.mkdir(parents=True,exist_ok=True)
    path=cache/(vintage.isoformat()+'-'+ids[0]+'.raw')
    if path.exists():return parse_archive(path.read_bytes(),ids,vintage)
    vd=','.join([vintage.isoformat()]*len(ids))
    url=URL+','.join(ids)+'&cosd=2019-01-01&coed='+vintage.isoformat()+'&vintage_date='+vd
    # No API credentials; modest request concurrency. A failed vintage remains missing.
    raw=subprocess.check_output(['curl','-fsSL','--max-time','45',url],timeout=50)
    data=parse_archive(raw,ids,vintage)
    path.write_bytes(raw)
    return data

def macro_score(series,at,h):
    groups=[g for g in series.score(at,h)['groups'] if g['id']!='crypto']
    valid=[g for g in groups if g['score'] is not None]
    used=sum(g['coverage']*g['weight'] for g in valid)
    if used<.7*85 or not {'liquidity','conditions'}.issubset({g['id'] for g in valid}):return None
    score=sum(g['score']*g['coverage']*g['weight'] for g in valid)/used
    return round(score,1)

def row(at,h,cache,btc,latest):
    vintage=at-D;data={};err=[]
    for ids in GROUPS:
        try:data.update(get_archive(ids,vintage,cache))
        except Exception as e:err.append(str(e)[:120])
    if err:return {'date':at.isoformat(),'vintage':vintage.isoformat(),'error':err}
    a,b=btc.get('CBBTCUSD',at,False),btc.get('CBBTCUSD',at+h*D,False)
    ret=100*(b[0]/a[0]-1) if a and b and a[1]==at and b[1]==at+h*D and a[0]>0 else None
    return {'date':at.isoformat(),'vintage':vintage.isoformat(),'score':macro_score(Series(data),at,h),'latestVintageScore':macro_score(latest,at,h),'btcForwardReturn':round(ret,3) if ret is not None else None,'seriesCount':len(data)}
def stats(rows,key):
    valid=[(r[key],r['btcForwardReturn']) for r in rows if r.get(key) is not None and r.get('btcForwardReturn') is not None]
    on=[r for s,r in valid if s>=20];off=[r for s,r in valid if s<=-20];n=len(on)+len(off);pct=lambda a,b:round(100*a/b,1) if b else None
    return {'n':len(valid),'directional':n,'skipped':len(rows)-len(valid),'hitRate':pct(sum(x>0 for x in on)+sum(x<0 for x in off),n),'matchedAlwaysUp':pct(sum(x>0 for x in on+off),n),'riskOn':len(on),'riskOff':len(off),'avgOn':round(mean(on),2) if on else None,'avgOff':round(mean(off),2) if off else None}
if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('--source',type=Path,required=True);ap.add_argument('--cache',type=Path,required=True);ap.add_argument('--horizon',type=int,default=90,choices=HORIZONS);ap.add_argument('--output',type=Path,required=True);args=ap.parse_args()
    data={}
    for name in ('fred','extra'):fred_rows((args.source/(name+'.csv')).read_bytes(),data)
    data.pop('BAMLH0A0HYM2',None);latest=Series(data);today=datetime.now(timezone.utc).date()
    periods=[(date(2021,1,1),date(2022,12,31)),(date(2023,1,1),today-D)]
    periods_result=[]
    for start,end in periods:
        points=[];at=start
        while at+args.horizon*D<=end:points.append(at);at+=args.horizon*D
        rows=[]
        with ThreadPoolExecutor(max_workers=2) as pool:
            for r in pool.map(lambda at:row(at,args.horizon,args.cache,latest,latest),points):
                rows.append(r);print(r,flush=True)
        periods_result.append({'start':start.isoformat(),'end':end.isoformat(),'horizon':args.horizon,'pointInTimeMacro':stats(rows,'score'),'revisedMacroComparison':stats(rows,'latestVintageScore'),'rows':rows})
    result={'version':1,'mode':'ALFRED_VINTAGE_MACRO_ONLY','decisionVintage':'previous calendar day','modelFixed':True,'cryptoLiquidityExcluded':True,'iceHighYieldExcluded':True,'target':'Coinbase BTC/USD daily','periods':periods_result}
    args.output.write_text(json.dumps(result,ensure_ascii=False,indent=2));print(json.dumps(periods_result,ensure_ascii=False)[:3000])
