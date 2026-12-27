import unittest,json,pathlib
from refresh import parse_wb,parse_gdelt,parse_fed,build_map
from agent_adapter import parse_output,brief,run_cli
ROOT=pathlib.Path(__file__).parent
class TestIntelligence(unittest.TestCase):
 def test_wb_none_no_fabrication(self):
  data=[{'pages':1},[{'countryiso3code':'TUR','date':'2026','value':None},{'countryiso3code':'TUR','date':'2025','value':3.1},{'countryiso3code':'TUR','date':'2024','value':4.1}]]
  self.assertEqual(parse_wb(json.dumps(data))['TUR'],{'year':2025,'value':3.1})
 def test_gdelt_future_excluded(self):
  x={'articles':[{'seendate':'20300101T000000Z','url':'https://example.com/x','title':'future'}]}
  self.assertEqual(parse_gdelt(json.dumps(x),1798403600000),[])
 def test_cli_rejects_capped_or_unsourced(self):
  e=json.dumps({'event':{'type':'turn.completed','answer':'Test','sources':[{'id':'1'}]}})
  self.assertEqual(parse_output(e,3)['status'],'UNAVAILABLE')
  self.assertEqual(parse_output(e,0)['status'],'RESEARCH_REPORT')
  self.assertEqual(parse_output(json.dumps({'event':{'type':'turn.completed','answer':'No source'}}),0)['status'],'UNAVAILABLE')
 def test_actual_public_snapshot(self):
  v=json.loads((ROOT/'snapshot.json').read_text())
  self.assertEqual(v['market']['universeCount'],len(v['pairs']))
  self.assertEqual(v['market']['preScoreCount'],sum(x['preScore'] is not None for x in v['pairs']))
  self.assertEqual(v['market']['finalScoreCount'],0)
  self.assertFalse(v['allowTradeOverride']);self.assertEqual(v['agentProvider']['status'],'NOT_CONFIGURED')
  self.assertTrue(all(r['score'] is None for r in v['pairs']))
  self.assertIn('TUR',v['world']['countries']);self.assertTrue(v['world']['news'])
  self.assertGreater(len(json.loads((ROOT/'world-map.json').read_text())),150)
  r=next(x for x in v['pairs'] if x['preScore'] is not None)
  self.assertIn(r['assetResearchKey'],brief(v,r['assetResearchKey']))
  with self.assertRaises(ValueError):run_cli('/not-real',v,r['assetResearchKey'],False)
if __name__=='__main__':unittest.main()
