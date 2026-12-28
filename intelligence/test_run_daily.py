import json, pathlib, tempfile, unittest
from run_daily import daily_pairs, DAY
class DailyTest(unittest.TestCase):
 def test_same_day_closed_data_and_missing_venue(self):
    cutoff=1798416000000
    cutoff=cutoff//DAY*DAY
    now=cutoff+1800000
    prior={'market':{'asOf':cutoff-DAY,'universeCount':1,'preScoreCount':1,'finalScoreCount':0,'deepQueue':[]},
      'pairs':[{'id':'BINANCE_USDM:BTCUSDT','venue':'usdm','symbol':'BTCUSDT','base':'BTC','quote':'USDT','contract':'PERPETUAL','family':'crypto','assetResearchKey':'crypto:BTC','preScore':99,'score':None,'dataCoverage':50,'status':'PRELIMINARY','closedAt':cutoff-DAY}],
      'world':{}}
    with tempfile.TemporaryDirectory() as temp:
      cache=pathlib.Path(temp)
      cat={'receivedAt':now-1000,'data':{'symbols':[{'symbol':'BTCUSDT','baseAsset':'BTC','quoteAsset':'USDT','status':'TRADING'}]}}
      (cache/'spot-exchangeInfo.json').write_text(json.dumps(cat))
      # 56 complete candles and a future/in-progress candle with extreme high.
      candles=[]
      for i in range(56):
        t=cutoff-(56-i)*DAY
        candles.append([t,100,110,90,100,1,t+DAY-1,100,1,1,50,0])
      candles.append([cutoff,100,9999999,1,9999999,1,cutoff+DAY-1,100,1,1,50,0])
      (cache/'spot-BTCUSDT-daily.json').write_text(json.dumps({'receivedAt':now-1000,'data':candles}))
      pair=daily_pairs(cache,prior,{'cutoff':cutoff},now)
      self.assertEqual(pair['preScoreCount'],1)
      spot=next(r for r in pair['rows'] if r['venue']=='spot')
      self.assertEqual(spot['closedAt'],cutoff)
      self.assertEqual(spot['preScore'],50)
      self.assertIsNone(next(r for r in pair['rows'] if r['venue']=='usdm')['preScore'])
 def test_empty_catalog_preserves_old_asof_and_never_creates_current_scores(self):
    with tempfile.TemporaryDirectory() as temp:
      prev={'market':{'asOf':123,'universeCount':1,'preScoreCount':1,'finalScoreCount':0,'deepQueue':[]},'pairs':[{'id':'old','preScore':85}]}
      result=daily_pairs(pathlib.Path(temp),prev,{'cutoff':DAY},DAY+1800000)
      self.assertEqual(result['asOf'],123)
      self.assertEqual(result['rows'],prev['pairs'])
      with self.assertRaises(ValueError):daily_pairs(pathlib.Path(temp),prev,{'cutoff':DAY},DAY*2)
