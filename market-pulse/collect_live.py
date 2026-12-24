"""Read-only demo collector. One process serves all bots. No orders, keys or external writes."""
import json,urllib.request,urllib.parse,time,concurrent.futures,datetime,os
from pathlib import Path
ROOT=Path(__file__).parent
COINS={'BTCUSDT':'bitcoin','ETHUSDT':'ethereum','BNBUSDT':'binancecoin','SOLUSDT':'solana','XRPUSDT':'ripple','ADAUSDT':'cardano','DOGEUSDT':'dogecoin','AVAXUSDT':'avalanche-2','LINKUSDT':'chainlink','DOTUSDT':'polkadot','AAVEUSDT':'aave','ATOMUSDT':'cosmos','BCHUSDT':'bitcoin-cash','ETCUSDT':'ethereum-classic','FILUSDT':'filecoin','LTCUSDT':'litecoin','NEARUSDT':'near','TRXUSDT':'tron','UNIUSDT':'uniswap','XLMUSDT':'stellar'}
SYMBOLS=sorted(COINS)
BASE='https://fapi.binance.com/fapi/v1'; frame=14_400_000
now=lambda:int(time.time()*1000)
def fetch(url,body=None):
 try:
  r=urllib.request.urlopen(urllib.request.Request(url,data=json.dumps(body).encode() if body else None,headers={'User-Agent':'PusulaChart-Pulse-Research/0.2','Content-Type':'application/json'} if body else {'User-Agent':'PusulaChart-Pulse-Research/0.2'}),timeout=12);d=json.load(r);return d,now(),None
 except Exception as e:return None,now(),type(e).__name__+': '+str(e)[:120]
def quote(s):
 d,t,err=fetch(BASE+'/klines?'+urllib.parse.urlencode({'symbol':s,'interval':'4h','limit':80}));return s,d,t,err

def main():
 metrics=[];errors={};bars={};start=now()
 try:prev=json.loads((ROOT/'live-raw.json').read_text())
 except Exception:prev={}
 # Reuse only complete current 4h bars and original receive time.
 expected=(start//frame)*frame
 for sym,x in prev.get('rawBars',{}).items():
  if sym in SYMBOLS and x.get('rows') and int(x['rows'][-1][6])+1==expected:bars[sym]=x
 with concurrent.futures.ThreadPoolExecutor(max_workers=5) as ex:
  for s,d,t,e in ex.map(quote,[s for s in SYMBOLS if s not in bars]):
   if not isinstance(d,list):s,d,t,e=quote(s)
   if not isinstance(d,list):errors[s]=e or 'unexpected schema';continue
   # Receiver timestamps mark when available; forming candles excluded before JS validation.
   bars[s]={'receivedAt':t,'rows':[r for r in d if isinstance(r,list) and len(r)>=11 and int(r[6])+1<=t],'source':'BINANCE_USDM'}
 def obs(k,scope,unit,source,v,event,received):
  try:
   v=float(v);event=int(event);received=int(received);assert event<=received
   if not (float('-inf')<v<float('inf')):return
   metrics.append(dict(key=k,scope=scope,unit=unit,source=source,value=v,eventAt=event,availableAt=received))
  except (TypeError,ValueError,AssertionError):pass
 # Optional metrics are display-only and never backfill retrospectively from these current values.
 d,t,e=fetch('https://api.alternative.me/fng/?limit=1');
 if isinstance(d,dict) and d.get('data'):
  f=d['data'][0];obs('fearGreed','GLOBAL','index_0_100','ALTERNATIVE_ME',f['value'],int(f['timestamp'])*1000,t)
 else:errors['fearGreed']=e or 'unavailable'
 d,t,e=fetch('https://stablecoins.llama.fi/stablecoincharts/all');
 if isinstance(d,list) and len(d)>8:
  d=sorted(d,key=lambda x:int(x['date']));x=d[-1];event=int(x['date'])*1000;value=x.get('totalCirculating',{}).get('peggedUSD');prior=d[-8].get('totalCirculating',{}).get('peggedUSD');obs('stableSupplyUsdUnits','GLOBAL','pegged_usd_units','DEFILLAMA',value,event,t)
  if prior and value:obs('stableSupplyGrowth7d','GLOBAL','fraction','DEFILLAMA',value/prior-1,event,t)
 else:errors['stablecoins']=e or 'unavailable'
 d,t,e=fetch('https://api.coingecko.com/api/v3/global');total=None;global_event=None
 if isinstance(d,dict) and d.get('data'):
  g=d['data'];global_event=int(g['updated_at'])*1000;total=g['total_market_cap']['usd'];btc=g['market_cap_percentage'].get('btc');obs('btcDominance','GLOBAL','fraction','COINGECKO',btc/100,global_event,t)
  # Not a claim of non-stable dominance: Coingecko headline percentage is BTC share; remainder includes stablecoins.
  obs('nonBtcDominance','GLOBAL','fraction','COINGECKO',1-btc/100,global_event,t)
  obs('ethDominance','GLOBAL','fraction','COINGECKO',g['market_cap_percentage'].get('eth',0)/100 if g['market_cap_percentage'].get('eth') is not None else None,global_event,t)
  obs('globalMcap','GLOBAL','usd','COINGECKO',total,global_event,t)
 else:errors['dominance']=e or 'unavailable'
 if total:
  d,t,e=fetch('https://api.coingecko.com/api/v3/coins/markets?'+urllib.parse.urlencode({'vs_currency':'usd','ids':','.join(COINS.values()),'per_page':100,'page':1,'sparkline':'false'}))
  if isinstance(d,list):
   rev={v:k for k,v in COINS.items()}
   for r in d:
    s=rev.get(r.get('id'));mc=r.get('market_cap');ts=r.get('last_updated')
    if s and mc and ts:
     try:coin_at=int(datetime.datetime.fromisoformat(ts.replace('Z','+00:00')).timestamp()*1000)
     except ValueError:continue
     if abs(coin_at-global_event)<=60*60*1000:obs('pairDominance',s,'fraction','COINGECKO',mc/total,min(coin_at,global_event),t)
  else:errors['pairDominance']=e or 'unavailable'
 d,t,e=fetch(BASE+'/premiumIndex')
 if isinstance(d,list):
  for r in d:
   if r.get('symbol') in SYMBOLS:obs('fundingRate',r['symbol'],'fraction','BINANCE_USDM',r.get('lastFundingRate'),int(r.get('time',t)),t)
 else:errors['funding']=e or 'unavailable'
 def oi(s):
  d,t,e=fetch(BASE+'/openInterest?'+urllib.parse.urlencode({'symbol':s}));return s,d,t,e
 with concurrent.futures.ThreadPoolExecutor(max_workers=5) as ex:
  for s,d,t,e in ex.map(oi,SYMBOLS):
   if isinstance(d,dict) and d.get('symbol')==s:obs('openInterest',s,'contracts_or_base_quantity','BINANCE_USDM',d.get('openInterest'),d.get('time'),t)
   else:errors['OI_'+s]=e or 'unavailable'
 # Shared 8-pair research snapshot, no per-user requests. We do not infer total liquidations.
 core=['BTCUSDT','ETHUSDT','SOLUSDT','BNBUSDT','XRPUSDT','DOGEUSDT','ADAUSDT','AVAXUSDT']
 intervals,it,ie=fetch(BASE+'/fundingInfo')
 interval_map={}
 if isinstance(intervals,list):
  interval_map={x.get('symbol'):x.get('fundingIntervalHours') for x in intervals}
  # Official fundingInfo response contains adjusted symbols; default 8h if absent.
  for r in metrics[:]:
   if r['key']=='fundingRate' and r['scope'] in core and abs(it-r['eventAt'])<300000:
    try:
     h=float(interval_map.get(r['scope'],8))
     if 0<h<=12:obs('binanceFundingHourly',r['scope'],'fraction_per_hour','BINANCE_USDM',r['value']/h,r['eventAt'],max(it,r['availableAt']))
    except (TypeError,ValueError):pass
 else:errors['fundingIntervals']=ie or 'unavailable'
 def extra(sym):
  result={}
  for key,path,args in [('accounts','globalLongShortAccountRatio',{'period':'5m','limit':2}),('positions','topLongShortPositionRatio',{'period':'5m','limit':2}),('taker','takerlongshortRatio',{'period':'5m','limit':2}),('oiHistory','openInterestHist',{'period':'1h','limit':25})]:
   result[key]=fetch('https://fapi.binance.com/futures/data/'+path+'?'+urllib.parse.urlencode({'symbol':sym,**args}))
  return sym,result
 with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
  for sym,result in ex.map(extra,core):
   for key,(rows,t,e) in result.items():
    if not isinstance(rows,list) or not rows:errors[key+'_'+sym]=e or 'unavailable';continue
    # Only source timestamps available now; 5m interval aligned to latest closed boundary.
    try:
     rows=sorted([x for x in rows if int(x['timestamp'])<=t],key=lambda x:int(x['timestamp']))
     if not rows:continue
     r=rows[-1];event=int(r['timestamp'])
     if key=='accounts':obs('globalAccountRatio',sym,'long_short_ratio','BINANCE_USDM',r['longShortRatio'],event,t)
     elif key=='positions':obs('topPositionRatio',sym,'long_short_ratio','BINANCE_USDM',r['longShortRatio'],event,t)
     elif key=='taker':
      buy=float(r['buyVol']);sell=float(r['sellVol'])
      if buy>=0 and sell>=0 and buy+sell>0:obs('takerBuyShare',sym,'fraction','BINANCE_USDM',buy/(buy+sell),event,t)
     elif len(rows)>=25:
      a,b=float(rows[-25]['sumOpenInterest']),float(r['sumOpenInterest'])
      if a>0 and b>0 and event-int(rows[-25]['timestamp'])==24*3600000:obs('openInterestChange',sym,'fraction','BINANCE_USDM',b/a-1,event,t)
    except (KeyError,ValueError,TypeError):errors[key+'_'+sym]='invalid schema'
 h,t,e=fetch('https://api.hyperliquid.xyz/info',{'type':'metaAndAssetCtxs'})
 if isinstance(h,list) and len(h)==2 and isinstance(h[0],dict) and isinstance(h[1],list):
  # Response has no exchange event timestamp: mark receipt-time observation, never use historical backfill.
  for asset,ctx in zip(h[0].get('universe',[]),h[1]):
   sym=str(asset.get('name',''))+'USDT'
   if sym not in core:continue
   obs('hyperFundingHourly',sym,'fraction_per_hour','HYPERLIQUID',ctx.get('funding'),t,t)
   obs('hyperOpenInterest',sym,'base_quantity','HYPERLIQUID',ctx.get('openInterest'),t,t)
   try:
    mark=float(ctx['markPx']);oracle=float(ctx['oraclePx'])
    if mark>0 and oracle>0:obs('hyperOracleBasis',sym,'fraction','HYPERLIQUID',mark/oracle-1,t,t)
   except (ValueError,TypeError,KeyError):pass
 else:errors['hyperliquid']=e or 'unavailable'
 # Slow macro observations, no inferred risk-on/off when absent.
 def macro(k,ticker):
  a,t,e=fetch('https://query1.finance.yahoo.com/v8/finance/chart/'+urllib.parse.quote(ticker,safe='')+'?range=5d&interval=1d')
  return k,ticker,a,t,e
 specs=[('vix','^VIX'),('dxy','DX-Y.NYB'),('us10y','^TNX'),('gold','GC=F')]
 with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
  for k,ticker,a,t,e in ex.map(lambda x:macro(*x),specs):
   try:
    m=a['chart']['result'][0]['meta']
    if m['symbol']==ticker:obs(k,'GLOBAL','index_or_usd' if k!='us10y' else 'percent','YAHOO_FINANCE',m['regularMarketPrice'],int(m['regularMarketTime'])*1000,t)
   except (KeyError,IndexError,TypeError,ValueError):errors[k]=e or 'unavailable'
 fees,t,e=fetch('https://mempool.space/api/v1/fees/recommended')
 if isinstance(fees,dict):obs('btcFee','GLOBAL','sat_per_vbyte','MEMPOOL_SPACE',fees.get('fastestFee'),t,t)
 else:errors['btcFee']=e or 'unavailable'
 # Preserve previous optional observations at original receipt/event time when a source temporarily fails.
 # Do not replace missing metrics with zero; the engine will mark expired observations stale.
 seen={(x['key'],x['scope'],x['source']) for x in metrics}
 for x in prev.get('observations',[]):
  k=(x.get('key'),x.get('scope'),x.get('source'))
  if k not in seen and start-int(x.get('availableAt',0))<2*86400000:metrics.append(x)
 out={'source':'public read-only APIs','synthetic':False,'startAt':start,'asOf':now(),'universe':SYMBOLS,'rawBars':bars,'observations':metrics,'errors':errors};tmp=ROOT/'live-raw.tmp';tmp.write_text(json.dumps(out));os.replace(tmp,ROOT/'live-raw.json');print('bars',len(bars),'observations',len(metrics),'errors',len(errors),'seconds',(now()-start)/1000,flush=True);print(errors,flush=True)
if __name__=='__main__':main()
