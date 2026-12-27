import unittest
from datetime import datetime,timezone,date
from release_calendar import parse
from bis_context import age_months
class ContextTests(unittest.TestCase):
 def test_calendar_uses_eastern_not_utc(self):
  raw='<tr class="release-list-even-row"><td>Wednesday, January 13, 2027</td><td>08:30 AM</td><td><strong>Consumer Price Index</strong> for December 2026</td></tr>'
  r=parse(raw,datetime(2026,12,27,tzinfo=timezone.utc),'source')
  self.assertEqual(r[0]['at'],'2027-01-13T13:30:00+00:00');self.assertIsNone(r[0]['consensus'])
 def test_stale_and_future_quarter(self):
  self.assertEqual(age_months('2026-Q2',date(2026,12,27)),6);self.assertLess(age_months('2027-Q1',date(2026,12,27)),0)
if __name__=='__main__':unittest.main()

class ArchiveTest(unittest.TestCase):
 def test_immutable_idempotent_archive(self):
  from tempfile import TemporaryDirectory
  from pathlib import Path
  import json
  from refresh import archive
  with TemporaryDirectory() as td:
   p=Path(td)/'snapshot.json';p.write_text(json.dumps({'generatedAt':'2025-01-01T00:00:00+00:00'}))
   target=archive(p,Path(td)/'history');self.assertEqual(target,archive(p,Path(td)/'history'));self.assertEqual(target.read_bytes(),p.read_bytes())
