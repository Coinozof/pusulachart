import unittest
from engine import *
N=200*DAY

def packet(venue='spot',end=N):
    rows=[]
    for i in range(56):
        close_at=end-(55-i)*DAY;c=100+i
        rows.append([close_at-DAY,c,c+2,c-2,c,1000,close_at-1,100000,10,510,51000])
    return {'receivedAt':N+1000,'data':rows}

def instrument(venue='spot',symbol='BTCUSDT',base='BTC'):
    return {'id':VENUES[venue]+':'+symbol,'venue':venue,'symbol':symbol,'base':base,'quote':'USDT','family':'crypto','assetResearchKey':'crypto:'+base}

class Tests(unittest.TestCase):
    def test_no_future_stale_or_missing(self):
        asof=N+2000;p=packet();self.assertEqual(len(candles(p,asof,'spot')),56)
        self.assertEqual(candles(p,N,'spot'),[]) # not yet received
        self.assertEqual(candles(p,asof+DAY,'spot'),[]) # missing today's close
        p['data'][20:21]=[];self.assertEqual(candles(p,asof,'spot'),[])
    def test_no_fake_final_score(self):
        r=score(instrument(),packet(),None,N+2000);self.assertGreater(r['preScore'],50);self.assertIsNone(r['score']);self.assertEqual(r['dataCoverage'],50);self.assertFalse(r['allowTradeOverride']);self.assertIn('fundamental',r['missing'])
        missing=score(instrument(),None,None,N+2000);self.assertIsNone(missing['preScore']);self.assertEqual(missing['status'],'DATA_MISSING')
    def test_queue_dedup_same_asset_not_same_contract(self):
        rows=[score(instrument('spot'),packet(),None,N+2000),score(instrument('usdm'),packet(),None,N+2000),score(instrument('spot','ETHUSDT','ETH'),packet(),None,N+2000)]
        self.assertEqual(len(research_queue(rows)),2);self.assertNotEqual(rows[0]['id'],rows[1]['id'])
    def test_catalog_status_and_venue(self):
        blob={'receivedAt':N,'data':{'symbols':[{'symbol':'BTCUSDT','baseAsset':'BTC','quoteAsset':'USDT','status':'TRADING','isSpotTradingAllowed':True},{'symbol':'OLDUSDT','baseAsset':'OLD','quoteAsset':'USDT','status':'BREAK'}]}}
        self.assertEqual(len(catalog({'spot':blob,'usdm':blob})),2)
    def test_risk_contraction_and_coinm(self):
        r=score(instrument('coinm','BTCUSD_PERP'),packet('coinm'),None,N+2000);self.assertEqual(r['agentResults']['risk']['volumeUnit'],'base');self.assertTrue(0<=r['preScore']<=100)
    def test_duplicate_close_fails(self):
        p=packet();p['data'].append(p['data'][-1]);self.assertEqual(candles(p,N+2000,'spot'),[])
if __name__=='__main__':unittest.main()
