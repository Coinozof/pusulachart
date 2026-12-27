import unittest
from datetime import date
from vintage import parse_archive,macro_score,stats
from engine import Series
class VintageTest(unittest.TestCase):
 def test_reject_silent_latest(self):
  with self.assertRaises(ValueError):parse_archive(b'observation_date,M2SL_20230101,UNRATE_20261227\n2022-11-01,21000,3.7\n',('M2SL','UNRATE'),date(2023,1,1))
 def test_exact_vintage_no_future(self):
  r=parse_archive(b'observation_date,M2SL_20230101\n2022-11-01,21000\n2023-02-01,99999\n',('M2SL',),date(2023,1,1))
  self.assertEqual(r,{'M2SL':[('2022-11-01',21000.)]})
 def test_missing_core_is_not_a_signal(self):
  self.assertIsNone(macro_score(Series({}),date(2023,1,1),90))
 def test_stats_excludes_neutral_and_missing(self):
  x=stats([{'score':50,'btcForwardReturn':1},{'score':0,'btcForwardReturn':-2},{'score':None,'btcForwardReturn':50}],'score')
  self.assertEqual(x['directional'],1);self.assertEqual(x['skipped'],1)
if __name__=='__main__':unittest.main()

class BatchVintageTest(unittest.TestCase):
 def test_exact_repeated_series_vintages(self):
  from vintage_batch import parse_many
  d1,d2=date(2023,1,1),date(2023,2,1)
  out=parse_many(b'observation_date,M2SL_20230101,M2SL_20230201\n2022-11-01,100,110\n2023-01-15,999,200\n','M2SL',[d1,d2])
  self.assertEqual(out[d1],[('2022-11-01',100.)]);self.assertEqual(out[d2][-1],('2023-01-15',200.))
 def test_latest_fallback_column_rejected(self):
  from vintage_batch import parse_many
  with self.assertRaises(ValueError):parse_many(b'observation_date,M2SL_20261227\n2022-11-01,100\n','M2SL',[date(2023,1,1)])
