import unittest, json
from nowcast_history import observations, evaluate, NAMES
def chart(period='2023-1'):
    def record(day,v):return {'value':v,'tooltext':'x{br}'+day+'{br}'+str(v)}
    return {'chart':{'subcaption':period,'_comment':'2026-12-24'},'dataset':[
      {'seriesname':n,'data':[record('02/01','0.2'),record('02/08','0.4'),record('02/09','99')]} for n in NAMES]+[
      {'seriesname':'Actual '+n,'data':[record('02/01',''),record('02/08',''),record('02/09','0.3')]} for n in NAMES]}
class History(unittest.TestCase):
    def test_no_release_day_leakage(self):
        one=observations([chart()],1);seven=observations([chart()],7)
        self.assertEqual(len(one),4);self.assertEqual(one[0]['forecast'],.4);self.assertEqual(seven[0]['forecast'],.2)
    def test_unknown_actual_rejected(self):
        c=chart();c['dataset'][4]['data'][0]['value']='0.2'
        with self.assertRaises(ValueError):observations([c],1)
    def test_no_october_shutdown(self):
        self.assertEqual(observations([chart('2025-10')],1),[])
    def test_archive_summary(self):
        result=evaluate(json.dumps([chart()]).encode());self.assertEqual(result['windows'][0]['periods'][2]['metrics'][NAMES[0]]['mae'],.1)
if __name__=='__main__':unittest.main()
