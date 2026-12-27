import unittest
from datetime import datetime,timezone
from cftc_context import parse
class Context(unittest.TestCase):
    def row(self,day='2026-12-21'):
        return {'cftc_contract_market_code':'133741','futonly_or_combined':'FutOnly','contract_units':'(5 Bitcoins)','report_date_as_yyyy_mm_dd':day,'open_interest_all':'100','asset_mgr_positions_long':'30','asset_mgr_positions_short':'20','lev_money_positions_long':'12','lev_money_positions_short':'35'}
    def test_position(self):
        d=parse([self.row(),self.row('2026-11-23')],datetime(2026,12,27,tzinfo=timezone.utc));self.assertEqual(d['current']['assetManagerNetOI_pct'],10);self.assertEqual(d['current']['leveragedMoneyNetOI_pct'],-23);self.assertEqual(d['current']['assetManager4wChangeOI_pp'],0)
    def test_expired(self):
        with self.assertRaises(ValueError):parse([self.row('2026-12-01')],datetime(2026,12,27,tzinfo=timezone.utc))
    def test_reject_other_contract(self):
        r=self.row();r['contract_units']='(0.1 Bitcoins)'
        with self.assertRaises(ValueError):parse([r],datetime(2026,12,27,tzinfo=timezone.utc))
