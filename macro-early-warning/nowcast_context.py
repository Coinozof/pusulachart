"""Cleveland Fed official inflation nowcast; not market consensus or actual CPI."""
import argparse,json,math,subprocess
from datetime import date,datetime,timezone
from html.parser import HTMLParser
from pathlib import Path
SOURCE='https://www.clevelandfed.org/indicators-and-data/inflation-nowcasting'
MONTHS='January February March April May June July August September October November December'.split()
COLUMNS=['CPI','Core CPI','PCE','Core PCE']
CAPTIONS={'Inflation, month-over-month percent change':'mom','Inflation, year-over-year percent change':'yoy'}
class Tables(HTMLParser):
    def __init__(self):super().__init__();self.table=None;self.row=None;self.cell=None;self.caption=None;self.tables=[]
    def handle_starttag(self,tag,attrs):
        if tag=='table':self.table={'caption':'','rows':[]}
        if self.table is None:return
        if tag=='caption':self.caption=[]
        if tag=='tr':self.row=[]
        if tag in ('td','th'):self.cell=[]
    def handle_data(self,text):
        if self.cell is not None:self.cell.append(text)
        if self.caption is not None:self.caption.append(text)
    def handle_endtag(self,tag):
        if self.table is None:return
        if tag=='caption' and self.caption is not None:self.table['caption']=' '.join(''.join(self.caption).split());self.caption=None
        if tag in ('td','th') and self.cell is not None and self.row is not None:self.row.append(' '.join(''.join(self.cell).split()));self.cell=None
        if tag=='tr' and self.row is not None:self.table['rows'].append(self.row);self.row=None
        if tag=='table':self.tables.append(self.table);self.table=None
def as_of(raw,now):
    m,d=(int(v) for v in raw.split('/'))
    candidates=[]
    for y in (now.year,now.year-1):
        try:
            dt=date(y,m,d)
            if dt<=now.date():candidates.append(dt)
        except ValueError:pass
    if not candidates or (now.date()-max(candidates)).days>7:raise ValueError('Stale or unknown nowcast date')
    return max(candidates)
def parse(raw,now):
    p=Tables();p.feed(raw);found={}
    for t in p.tables:
        kind=CAPTIONS.get(t['caption'])
        if kind is None:continue
        if kind in found or not t['rows'] or t['rows'][0]!=['Month',*COLUMNS,'Updated']:raise ValueError('Unexpected official table schema')
        periods={}
        for row in t['rows'][1:]:
            if len(row)!=6:continue
            mon,year=row[0].split()
            if mon not in MONTHS:raise ValueError('Unknown month')
            period=f'{int(year):04}-{MONTHS.index(mon)+1:02}'
            dt=as_of(row[-1],now)
            month_age=(now.year-int(year))*12+now.month-(MONTHS.index(mon)+1)
            if not -1<=month_age<=3 or period in periods:raise ValueError('Unexpected nowcast period')
            vals={}
            for k,v in zip(COLUMNS,row[1:5]):
                if v.strip()=='' or v in ('—','-'):vals[k]=None;continue
                n=float(v)
                if not math.isfinite(n) or abs(n)>100:raise ValueError('Invalid nowcast')
                vals[k]=n
            if any(v is not None for v in vals.values()):periods[period]={'updated':dt.isoformat(),'values':vals}
        found[kind]=periods
    if set(found)!=set(CAPTIONS.values()) or not any(found.values()):raise ValueError('Incomplete official nowcast data')
    common=sorted(set(found['mom'])|set(found['yoy']))
    return {'version':1,'mode':'CLEVELAND_NOWCAST_CONTEXT_ONLY','generatedAt':now.isoformat(),'source':SOURCE,'periods':[{'period':per,'mom':found['mom'].get(per),'yoy':found['yoy'].get(per)} for per in common],'consensus':None}
def main(output):
    raw=subprocess.check_output(['curl','-fsSL','--max-time','25',SOURCE],timeout=30).decode('utf-8')
    d=parse(raw,datetime.now(timezone.utc));output.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--output',type=Path,required=True);main(p.parse_args().output)
