"""Read-only demo collector. One process serves all bots. No orders, keys or external writes."""
import json,urllib.request,urllib.parse,time,concurrent.futures,datetime,os
from pathlib import Path
ROOT=Path(__file__).parent
COINS={'BTCUSDT':'bitcoin','ETHUSDT':'ethereum','BNBUSDT':'binancecoin','SOLUSDT':'solana','XRPUSDT':'ripple','ADAUSDT':'cardano','DOGEUSDT':'dogecoin','AVAXUSDT':'avalanche-2','LINKUSDT':'chainlink','DOTUSDT':'polkadot','AAVEUSDT':'aave','ATOMUSDT':'cosmos','BCHUSDT':'bitcoin-cash','ETCUSDT':'ethereum-classic','FILUSDT':'filecoin','LTCUSDT':'litecoin','NEARUSDT':'near','TRXUSDT':'tron','UNIUSDT':'uniswap','XLMUSDT':'stellar'}
SYMBOLS=sorted(COINS)
BASE='https://fapi.binance.com/fapi/v1'; frame=14_400_000
now=lambda:int(time.time()*1000)
def fetch(url):
 try:
  r=urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'PusulaChart-Pulse-Research/0.1'}),timeout=12);d=json.load(r);return d,now(),None
 except Exception as e:return None,now(),type(e).__name__+': '+str(e)[:120]
def quote(s):
 d,t,err=fetch(BASE+'/klines?'+urllib.parse.urlencode({'symbol':s,'interval':'4h','limit':80}));return s,d,t,err

def main():
 metrics=[];errors={};bars={};start=now()
 with concurrent.futures.ThreadPoolExecutor(max_workers=5) as ex:
  for s,d,t,e in ex.map(quote,SYMBOLS):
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
 out={'source':'public read-only APIs','synthetic':False,'startAt':start,'asOf':now(),'universe':SYMBOLS,'rawBars':bars,'observations':metrics,'errors':errors};tmp=ROOT/'live-raw.tmp';tmp.write_text(json.dumps(out));os.replace(tmp,ROOT/'live-raw.json');print('bars',len(bars),'observations',len(metrics),'errors',len(errors),'seconds',(now()-start)/1000,flush=True);print(errors,flush=True)
if __name__=='__main__':main()
