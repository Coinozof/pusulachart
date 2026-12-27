"""Batch archived vintages per series (12 columns per request), reusing exact
quarterly cache. Uses published series only; no credentials. Fixed weights."""
import argparse,csv,io,json,math,subprocess,zipfile
from concurrent.futures import ThreadPoolExecutor
from datetime import date,datetime,timezone,timedelta
from pathlib import Path
from vintage import D,GROUPS,URL,parse_archive,macro_score,stats
from engine import Series
from collect import fred_rows

def parse_many(raw,key,vintages):
    expected={key+'_'+d.strftime('%Y%m%d'):d for d in vintages};out={d:[] for d in vintages};seen=set()
    def ingest(content):
        reader=csv.DictReader(io.StringIO(content.decode('utf-8-sig')))
        fields=reader.fieldnames or []
        for field in fields:
            if field=='observation_date':continue
            if field not in expected:raise ValueError('Invalid vintage column '+field)
            seen.add(field)
        for r in reader:
            day=date.fromisoformat(r['observation_date'])
            if day<date(2019,1,1):continue
            for col,vintage in expected.items():
                if day>vintage:continue
                x=r.get(col)
                if x in (None,'','.','NA'):continue
                try:
                    v=float(x)
                    if math.isfinite(v):out[vintage].append((day.isoformat(),v))
                except ValueError:pass
    if raw.startswith(b'PK'):
        with zipfile.ZipFile(io.BytesIO(raw)) as z:
            for f in z.namelist():
                if f.endswith('.csv'):ingest(z.read(f))
    else:ingest(raw)
    if seen!=set(expected):raise ValueError('Missing exact archive vintage')
    return out

def fetch_many(key,dates,cache):
    cache.mkdir(parents=True,exist_ok=True)
    p=cache/(key+'-'+dates[0].isoformat()+'-'+dates[-1].isoformat()+'.raw')
    if p.exists():return parse_many(p.read_bytes(),key,dates)
    url=URL+','.join([key]*len(dates))+'&cosd=2019-01-01&coed='+dates[-1].isoformat()+'&vintage_date='+','.join(d.isoformat() for d in dates)
    raw=subprocess.check_output(['curl','-fsSL','--max-time','45',url],timeout=50)
    result=parse_many(raw,key,dates);p.write_bytes(raw);return result
def main(args):
    data={}
    for name in ('fred','extra'):fred_rows((args.source/(name+'.csv')).read_bytes(),data)
    data.pop('BAMLH0A0HYM2',None);latest=Series(data);today=datetime.now(timezone.utc).date()
    eras=[(date(2021,1,1),date(2022,12,31)),(date(2023,1,1),today-D)]
    dates_by_era=[]
    for start,end in eras:
        at=start;points=[]
        while at+args.horizon*D<=end:points.append(at);at+=args.horizon*D
        dates_by_era.append(points)
    dates=[d-D for points in dates_by_era for d in points]; vintages={d:{} for d in dates}
    for d in dates:
        for ids in GROUPS:
            p=args.quarter_cache/(d.isoformat()+'-'+ids[0]+'.raw')
            if p.exists():
                try:vintages[d].update(parse_archive(p.read_bytes(),ids,d))
                except ValueError:pass
    jobs=[]
    for key in [k for group in GROUPS for k in group]:
        missing=[d for d in dates if key not in vintages[d]]
        for i in range(0,len(missing),12):jobs.append((key,missing[i:i+12]))
    def task(x):
        key,dates=x
        try:return key,fetch_many(key,dates,args.cache),None
        except Exception as e:return key,{},str(e)[:160]
    with ThreadPoolExecutor(max_workers=2) as pool:
        for key,result,error in pool.map(task,jobs):
            for d,rows in result.items():vintages[d][key]=rows
            print(key,'vintages',len(result),'failure',error,flush=True)
    results=[]
    for (start,end),points in zip(eras,dates_by_era):
        rows=[]
        for at in points:
            vt=at-D;vs=vintages[vt];a,b=latest.get('CBBTCUSD',at,False),latest.get('CBBTCUSD',at+args.horizon*D,False)
            ret=100*(b[0]/a[0]-1) if a and b and a[1]==at and b[1]==at+args.horizon*D and a[0]>0 else None
            # Require every predeclared archive series available for equivalent comparison.
            complete=all(k in vs and vs[k] for g in GROUPS for k in g)
            rows.append({'date':at.isoformat(),'vintage':vt.isoformat(),'score':macro_score(Series(vs),at,args.horizon) if complete else None,'latestVintageScore':macro_score(latest,at,args.horizon) if complete else None,'btcForwardReturn':round(ret,3) if ret is not None else None,'seriesCount':sum(bool(vs.get(k)) for g in GROUPS for k in g)})
        results.append({'start':start.isoformat(),'end':end.isoformat(),'horizon':args.horizon,'pointInTimeMacro':stats(rows,'score'),'revisedMacroComparison':stats(rows,'latestVintageScore'),'rows':rows})
    out={'version':1,'mode':'ALFRED_VINTAGE_MACRO_ONLY','decisionVintage':'previous calendar day','modelFixed':True,'cryptoLiquidityExcluded':True,'iceHighYieldExcluded':True,'target':'Coinbase BTC/USD daily','periods':results}
    args.output.write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n');print([{'start':x['start'],'pointInTimeMacro':x['pointInTimeMacro'],'revisedMacroComparison':x['revisedMacroComparison']} for x in results],flush=True)
if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('--source',type=Path,required=True);ap.add_argument('--cache',type=Path,required=True);ap.add_argument('--quarter-cache',type=Path,required=True);ap.add_argument('--horizon',type=int,choices=[7,30,90],default=30);ap.add_argument('--output',type=Path,required=True);main(ap.parse_args())
