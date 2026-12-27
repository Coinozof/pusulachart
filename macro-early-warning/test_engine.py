import unittest
from datetime import date, timedelta, datetime, timezone
from engine import Series,RULES,HORIZONS
from collect import create
class TestEngine(unittest.TestCase):
 def test_source_lag_and_stale(self):
  s=Series({'WALCL':[('2026-01-01',100),('2026-01-10',999)]})
  self.assertEqual(s.get('WALCL',date(2026,1,11))[0],100)
  self.assertEqual(s.get('WALCL',date(2026,1,13))[0],999)
  self.assertIsNone(s.get('WALCL',date(2026,2,1)))
 def test_future_never_changes_score(self):
  at=date(2026,1,1)
  x={k:[((at-timedelta(days=i)).isoformat(),100+max(0,100-i)) for i in range(120)] for k in RULES}
  s=Series(x);a=s.score(at,30);x['STABLE_USD'].append(('2026-02-01',10000000))
  self.assertEqual(a,Series(x).score(at,30))
 def test_missing_data_not_neutral(self):
  s=Series({});r=s.score(date(2026,1,1),30)
  self.assertIsNone(r['score']);self.assertEqual(r['regime'],'VERI_YOK')
  self.assertEqual(r['coverage'],0)
 def test_btc_not_input(self):
  at=date(2026,1,1)
  x={k:[((at-timedelta(days=i)).isoformat(),100+max(0,100-i)) for i in range(400)] for k in RULES}
  x['WALCL']=[(d,v*10000) for d,v in x['WALCL']]
  a=Series(x).score(at,30);x['CBBTCUSD']=[(d,v*100) for d,v in x['CBBTCUSD']]
  self.assertEqual(a,Series(x).score(at,30));self.assertIsNotNone(a['score'])
 def test_unchanged_monthly_date_not_direction(self):
  s=Series({'M2SL':[('2025-10-01',100)]})
  self.assertIsNone(s.metric('M2SL',date(2025,12,20),7,1,1,'pct')['score'])
 def test_backward_windows_nonoverlap(self):
  s=Series({});r=s.validate('2021-01-01','2021-02-01',7)
  self.assertEqual(r['skipped'],4);self.assertIsNone(r['hitRate'])
if __name__=='__main__':unittest.main()
