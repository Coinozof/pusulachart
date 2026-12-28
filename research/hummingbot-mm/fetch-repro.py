import argparse, json, time, urllib.request
from pathlib import Path
from datetime import datetime, timezone
parser=argparse.ArgumentParser(description='Download public Krakens BTC/USDT trade tape, no authentication')
parser.add_argument('--start',type=int,required=True,help='UTC unix seconds inclusive')
parser.add_argument('--end',type=int,required=True,help='UTC unix seconds exclusive')
parser.add_argument('--out',default='kraken-trades.jsonl')
args=parser.parse_args();pair='XBTUSDT';start=args.start;end=args.end;dst=args.out
if start>=end or end>int(time.time()):raise ValueError('Invalid date range')
def iso(t):return datetime.fromtimestamp(t,timezone.utc).isoformat()
cursor=str(start*10**9); n=0; prev=None; last=None
with open(dst,'w') as f:
 for page in range(250):
  url=f'https://api.kraken.com/0/public/Trades?pair={pair}&since={cursor}'
  for attempt in range(4):
   try:
    d=json.load(urllib.request.urlopen(url,timeout=25))
    if d['error']:raise ValueError(d['error'])
    break
   except Exception as e:
    print(f'api held: {e}',flush=True);time.sleep(4*(attempt+1))
  else:raise RuntimeError('Kraken unavailable; no fabricated data')
  rows=d['result'][pair]
  if not rows:break
  for row in rows:
   ts=float(row[2]);tradeid=int(row[6])
   if ts>=end:break
   if prev is not None:
    if tradeid<=prev:continue
    if tradeid!=prev+1:raise RuntimeError(f'gap: {prev} {tradeid}')
   prev=tradeid;last=ts
   f.write(json.dumps({'ts':ts,'id':tradeid,'price':float(row[0]),'qty':float(row[1]),'side':row[3]},separators=(',',':'))+'\n');n+=1
  f.flush()
  if page%10==0: print(f'{page+1} pages {n} trades {iso(last)}',flush=True)
  if float(rows[-1][2])>=end or len(rows)<1000:break
  nxt=d['result']['last']
  if nxt==cursor:raise RuntimeError('cursor stalled')
  cursor=nxt;time.sleep(1.5)
 print('DONE',n,iso(start),iso(last),'target',iso(end),flush=True)
 json.dump({'start':start,'requestedEnd':end,'last':last,'count':n,'complete':last and end-last<120},open(str(Path(dst).with_suffix('.meta.json')),'w'))
