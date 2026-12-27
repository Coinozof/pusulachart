import unittest
from datetime import datetime,timezone,date
from tic_context import index_release,parse
class TestTic(unittest.TestCase):
    now=datetime(2026,12,27,tzinfo=timezone.utc)
    def test_release_period_and_components(self):
        r=index_release('<a href=/news/press-releases/sb0712>12/15/2026</a> TIC Data for October 2026',self.now)
        self.assertEqual(r[:2],(date(2026,12,15),'2026-10'))
        d=parse('<p>Treasury International Capital (TIC) data for October 2026.</p><p>net TIC inflow of $19.1 billion. net foreign private inflows were $38.6 billion, and net foreign official outflows were $19.5 billion.</p><p>overall net foreign sales of long-term securities are estimated to have been $13.7 billion</p>',*r,self.now)
        self.assertEqual(d['netTicUSD_billion'],19.1);self.assertEqual(d['officialUSD_billion'],-19.5);self.assertEqual(d['adjustedLongTermUSD_billion'],-13.7)
    def test_stale_and_future_index_rejected(self):
        for stamp in ['1/15/2026','12/28/2026']:
            with self.assertRaises(ValueError):index_release('<a href=/news/press-releases/sb0712>'+stamp+'</a> TIC Data for October 2026',self.now)
    def test_period_mismatch(self):
        with self.assertRaises(ValueError):parse('<p>Treasury International Capital (TIC) data for September 2026. net TIC inflow of $19.1 billion.</p>',date(2026,12,15),'2026-10','https://home.treasury.gov/news/press-releases/sb0712',self.now)
