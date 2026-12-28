"""Bounded public exchange collector. Persist checkpoints, stop on rate limit.
Run once/day after UTC midnight (04:00 Istanbul), do not expose API credentials.
"""
import argparse,json,pathlib,time,urllib.request,urllib.parse,urllib.error,os
from engine import catalog,DAY
BASE={'spot':'https://api.binance.com/api/v3','usdm':'https://fapi.binance.com/fapi/v1','coinm':'https://dapi.binance.com/dapi/v1'}

def atomic(path,data):
    tmp=path.with_suffix(path.suffix+'.tmp');tmp.write_text(json.dumps(data,separators=(',',':')));os.replace(tmp,path)

def fetch(url):
    try:
        with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'PusulaChart-Daily-Research/0.1'}),timeout=18) as r:
            data=json.load(r)
        return {'receivedAt':int(time.time()*1000),'url':url,'data':data}
    except urllib.error.HTTPError as e:
        if e.code in (418,429):raise RuntimeError('Exchange rate limit '+str(e.code)+'; Retry-After='+str(e.headers.get('Retry-After'))+'; stopped safely') from e
        raise

def load(p):
    try:return json.loads(p.read_text())
    except (OSError,ValueError):return None

def run(cache,limit,interval,now):
    cache.mkdir(parents=True,exist_ok=True);boundary=(now//DAY)*DAY;cats={};errors={}
    for venue,base in BASE.items():
        file=cache/(venue+'-exchangeInfo.json');prev=load(file)
        if prev and prev['receivedAt']>=boundary:cats[venue]=prev;continue
        try:
            packet=fetch(base+'/exchangeInfo');assert isinstance(packet['data'].get('symbols'),list);atomic(file,packet);cats[venue]=packet
        except RuntimeError:raise
        except Exception as ex:errors[venue]=str(ex);continue
        time.sleep(interval)
    rows=catalog(cats);todo=[];completed=0;blocked=set();consecutive={}
    for r in rows:
        file=cache/(r['venue']+'-'+r['symbol']+'-daily.json');p=load(file)
        if p and p.get('data') and any(int(x[6])+1==boundary for x in p['data'] if isinstance(x,list) and len(x)>6):completed+=1;continue
        todo.append((r,file))
    # First warm up the largest quote markets; no look at future returns.
    todo.sort(key=lambda x:(x[0]['quote']!='USDT',x[0]['venue']!='spot',x[0]['id']))
    for r,file in todo[:limit]:
        if r['venue'] in blocked:continue
        if time.time()*1000>=boundary+DAY:break # do not change snapshot cutoff mid-run
        u=BASE[r['venue']]+'/klines?'+urllib.parse.urlencode({'symbol':r['symbol'],'interval':'1d','limit':80,'endTime':boundary-1})
        try:
            packet=fetch(u)
            if not isinstance(packet['data'],list):raise ValueError('unexpected source schema')
            # Keep only fully closed days; source timestamp and receive time preserved.
            packet['data']=[x for x in packet['data'] if isinstance(x,list) and len(x)>=11 and int(x[6])+1<=boundary]
            atomic(file,packet);consecutive[r['venue']]=0
            if packet['data'] and int(packet['data'][-1][6])+1==boundary:completed+=1
            else:errors[r['id']]='Latest closed candle unavailable'
        except RuntimeError:raise
        except Exception as ex:
            errors[r['id']]=str(ex)
            venue=r['venue'];consecutive[venue]=consecutive.get(venue,0)+1
            if isinstance(ex,urllib.error.HTTPError) and ex.code in (403,451) or consecutive[venue]>=3:
                blocked.add(venue);errors[venue]='Source unavailable; remaining requests skipped for this run'
        time.sleep(interval)
    return {'mode':'RESEARCH_ONLY','cutoff':boundary,'universe':len(rows),'cachedLatest':completed,'remaining':len(rows)-completed,'errors':errors}

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--cache',required=True);p.add_argument('--limit',type=int,default=50);p.add_argument('--interval',type=float,default=3.0);a=p.parse_args()
    if not 1<=a.limit<=3000 or a.interval<2:raise SystemExit('Use bounded batch and minimum 2s between requests')
    summary=run(pathlib.Path(a.cache),a.limit,a.interval,int(time.time()*1000));print(json.dumps(summary,ensure_ascii=False));atomic(pathlib.Path(a.cache)/'collection-progress.json',summary)
