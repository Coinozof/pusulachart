"""Official BLS release schedule. No fabricated consensus/actual/surprise."""
import argparse,json,subprocess
from datetime import datetime,timedelta,timezone
from html.parser import HTMLParser
from pathlib import Path
from zoneinfo import ZoneInfo
BLS='https://www.bls.gov/schedule/{year}/home.htm'
NY=ZoneInfo('America/New_York')
NAMES={'Consumer Price Index':'ABD TÜFE (CPI)','Employment Situation':'ABD istihdam (NFP, işsizlik)','Producer Price Index':'ABD ÜFE (PPI)','Job Openings and Labor Turnover Survey':'ABD açık iş sayısı (JOLTS)','Employment Cost Index':'ABD istihdam maliyeti'}
class Table(HTMLParser):
    def __init__(self):super().__init__();self.active=False;self.cells=[];self.cell=None;self.rows=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='tr' and 'release-list-' in a.get('class',''):self.active=True;self.cells=[];self.cell=None
        elif self.active and tag=='td':self.cell=[]
    def handle_data(self,d):
        if self.active and self.cell is not None:self.cell.append(d)
    def handle_endtag(self,tag):
        if self.active and tag=='td' and self.cell is not None:self.cells.append(' '.join(''.join(self.cell).split()));self.cell=None
        if self.active and tag=='tr':self.rows.append(self.cells);self.active=False;self.cell=None
def parse(text,now,source):
    p=Table();p.feed(text);out=[]
    for row in p.rows:
        if len(row)!=3:continue
        name=next((n for n in NAMES if row[2].startswith(n+' for ') or row[2]==n),None)
        if not name:continue
        try:at=datetime.strptime(row[0]+' '+row[1],'%A, %B %d, %Y %I:%M %p').replace(tzinfo=NY).astimezone(timezone.utc)
        except ValueError:continue
        if now<=at<=now+timedelta(days=60):out.append({'title':NAMES[name],'at':at.isoformat(),'reference':row[2][len(name):].strip(),'source':source,'status':'SCHEDULED','consensus':None})
    return out
if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('--local',type=Path);ap.add_argument('--output',type=Path,default=Path(__file__).with_name('release-calendar.json'));args=ap.parse_args();now=datetime.now(timezone.utc)
    events=[];health={}
    for year in sorted({now.year,(now+timedelta(days=60)).year}):
        source=BLS.format(year=year)
        try:
            raw=(args.local/f'bls{year}.html').read_text() if args.local else subprocess.check_output(['curl','-fsSL','--max-time','25',source],timeout=30).decode('utf8')
            events.extend(parse(raw,now,source));health[str(year)]='received'
        except Exception as e:health[str(year)]='unavailable';print(year,str(e)[:150])
    out={'generatedAt':now.isoformat(),'mode':'SCHEDULE_ONLY','events':sorted(events,key=lambda e:e['at']),'health':health,'fedSource':'https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm'}
    args.output.write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n');print(json.dumps(out,ensure_ascii=False)[:3500])
