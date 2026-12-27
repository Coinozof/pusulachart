"""Fetch public inputs, publish only derived signals/statistics, not third-party archives."""
import argparse,csv,io,json,subprocess,zipfile
from datetime import date,datetime,timezone,timedelta
from pathlib import Path
from engine import Series,HORIZONS,RULES

FRED='https://fred.stlouisfed.org/graph/fredgraph.csv?id='
SOURCES=[
 ('fred','WALCL,WTREGEN,RRPONTSYD,M2SL,DTWEXBGS,DGS10,DFII10,VIXCLS,NASDAQCOM,BAMLH0A0HYM2,UNRATE,CPIAUCSL'),
 ('extra','CBBTCUSD,DFF,INDPRO,ECBASSETSW,JPNASSETS')
]
STABLE='https://stablecoins.llama.fi/stablecoincharts/all'
def fetch(url):
    return subprocess.check_output(['curl','-fsSL','--retry','2','--max-time','90',url],timeout=220)
def fred_rows(raw,data):
    if raw.startswith(b'PK'):
        with zipfile.ZipFile(io.BytesIO(raw)) as z:
            for name in z.namelist():
                if name.endswith('.csv'):fred_rows(z.read(name),data)
        return
    for row in csv.DictReader(io.StringIO(raw.decode('utf-8-sig'))):
        day=row.get('observation_date') or row.get('DATE')
        if not day or day<'2020-01-01':continue
        for k,v in row.items():
            if k not in RULES or v in ('','.','NA',None):continue
            try:data.setdefault(k,[]).append((day,float(v)))
            except ValueError:pass
def collect(local=None):
    data={};health={}
    for name,ids in SOURCES:
        try:
            raw=(local/(name+'.csv')).read_bytes() if local else fetch(FRED+ids+'&cosd=2020-01-01')
            fred_rows(raw,data);health[name]='received'
        except Exception as exc:health[name]='unavailable';print(name,str(exc)[:160])
    try:
        raw=(local/'stable.json').read_bytes() if local else fetch(STABLE)
        for row in json.loads(raw):
            value=row.get('totalCirculating',{}).get('peggedUSD')
            day=datetime.fromtimestamp(int(row['date']),timezone.utc).date().isoformat()
            if day>='2020-01-01' and isinstance(value,(int,float)) and value>0:
                data.setdefault('STABLE_USD',[]).append((day,value))
        health['stable']='received'
    except Exception as exc:health['stable']='unavailable';print('stable',str(exc)[:160])
    return data,health
def create(data,health,now):
    today=now.date();series=Series(data)
    snapshots=[series.score(today,h) for h in HORIZONS]
    history=[]
    for i in range(119,-1,-1):
        d=today-timedelta(days=i);history.append({'date':d.isoformat(),**{str(h):series.score(d,h)['score'] for h in HORIZONS}})
    # Different market regimes, non-overlapping per horizon and era.
    windows=[]
    for start,end in [('2021-01-01','2022-12-31'),('2023-01-01',(today-timedelta(days=1)).isoformat())]:
        for h in HORIZONS:windows.append(series.validate(start,end,h))
    # Presence of raw data does not imply freshness or coverage.
    latest={k:max(d for d,_ in v) for k,v in data.items() if v}
    return {'version':1,'generatedAt':now.isoformat(),'asOf':today.isoformat(),'health':health,
            'horizons':snapshots,'history':history,'validation':windows,'sourceDates':latest,
            'mode':'SHADOW_RESEARCH','pointInTime':False,'method':'fixed_weights_delayed_latest_vintage'}
if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('--local',type=Path);ap.add_argument('--output',type=Path,default=Path(__file__).with_name('snapshot.json'));args=ap.parse_args()
    data,health=collect(args.local);s=create(data,health,datetime.now(timezone.utc))
    # Preserve earlier snapshot on total failure, and make stale status visible on client.
    if not any(x['score'] is not None for x in s['horizons']):raise SystemExit('Data insufficient; refusing to publish a fabricated score.')
    tmp=args.output.with_suffix('.tmp');tmp.write_text(json.dumps(s,ensure_ascii=False,separators=(',',':'),allow_nan=False)+'\n');tmp.replace(args.output)
    print('Snapshot',s['asOf'],[(x['horizon'],x['score'],x['coverage']) for x in s['horizons']])
    for x in s['validation']:print(x)
