import unittest
from datetime import datetime,timezone
from nowcast_context import parse
class TestNowcast(unittest.TestCase):
    now=datetime(2026,12,27,tzinfo=timezone.utc)
    def report(self,updated='12/24',vals=('0.02','0.24','','0.28')):
        row='<tr>'+''.join('<td>'+x+'</td>' for x in ('December 2026',*vals,updated))+'</tr>'
        head='<tr>'+''.join('<th>'+x+'</th>' for x in ('Month','CPI','Core CPI','PCE','Core PCE','Updated'))+'</tr>'
        return ''.join('<table><caption>Inflation, '+s+' percent change</caption>'+head+row+'</table>' for s in ('month-over-month','year-over-year'))
    def test_blank_is_null_and_precision(self):
        d=parse(self.report(),self.now);self.assertIsNone(d['consensus']);self.assertEqual(d['periods'][0]['mom']['values']['CPI'],0.02);self.assertIsNone(d['periods'][0]['mom']['values']['PCE'])
    def test_stale_and_future(self):
        for day in ('12/01','12/28'):
            with self.assertRaises(ValueError):parse(self.report(day),self.now)
    def test_invalid_value(self):
        with self.assertRaises(ValueError):parse(self.report(vals=('nan','0.24','','0.28')),self.now)
