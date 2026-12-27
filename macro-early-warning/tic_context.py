"""Official Treasury International Capital monthly releases, descriptive only."""
import argparse,re,json,subprocess,html
from datetime import date,datetime,timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin,urlparse
INDEX='https://home.treasury.gov/data/treasury-international-capital-tic-system/tic-press-releases-by-topic/'
MONTHS='January February March April May June July August September October November December'.split()
class Paragraphs(HTMLParser):
    def __init__(self):super().__init__();self.current=None;self.data=[]
    def handle_starttag(self,tag,attrs):
        if tag=='p':self.current=[]
    def handle_data(self,text):
        if self.current is not None:self.current.append(text)
    def handle_endtag(self,tag):
        if tag=='p' and self.current is not None:
            self.data.append(' '.join(''.join(self.current).split()));self.current=None

def index_release(raw,now):
    pat=r'<a\b[^>]*href=["\']?(/news/press-releases/[a-z0-9-]+)["\']?[^>]*>\s*(\d{1,2}/\d{1,2}/\d{4})\s*</a>\s*TIC Data for\s+([A-Za-z]+)\s+(\d{4})'
    rows=[]
    for path,stamp,month,year in re.findall(pat,raw,re.I):
        if month.title() not in MONTHS:continue
        release=datetime.strptime(stamp,'%m/%d/%Y').date();period=f'{year}-{MONTHS.index(month.title())+1:02}'
        if release<=now.date():rows.append((release,period,urljoin(INDEX,path)))
    if not rows:raise ValueError('Latest official TIC release not found')
    row=max(rows)
    if (now.date()-row[0]).days>75:raise ValueError('Stale TIC release')
    return row

def parse(raw,release,period,source,now):
    if urlparse(source).netloc!='home.treasury.gov':raise ValueError('Unexpected source')
    p=Paragraphs();p.feed(raw);text=' '.join(p.data)
    y,m=period.split('-');month=MONTHS[int(m)-1]
    if not re.search(r'Treasury International Capital \(TIC\) data for '+month+' '+y+r'\b',text,re.I):raise ValueError('Report period mismatch')
    def signed(pattern,mandatory=True):
        match=re.search(pattern,text,re.I)
        if not match:
            if mandatory:raise ValueError('Missing confirmed TIC value')
            return None
        direction,value=match.groups();return round(float(value.replace(',',''))*(-1 if direction.lower().startswith(('out','sale')) else 1),2)
    total=signed(r'net TIC (inflow|outflow) of \$([\d,.]+) billion')
    private=signed(r'net foreign private (inflows|outflows) were \$([\d,.]+) billion',False)
    official=signed(r'net foreign official (inflows|outflows) were \$([\d,.]+) billion',False)
    adjusted=signed(r'overall net foreign (purchases|sales) of long-term securities are estimated to have been \$([\d,.]+) billion',False)
    if private is not None and official is not None and abs(total-private-official)>.2:raise ValueError('TIC component mismatch')
    return {'version':1,'mode':'TIC_FLOW_CONTEXT_ONLY','generatedAt':now.isoformat(),'source':source,'period':period,'releaseDate':release.isoformat(),'netTicUSD_billion':total,'privateUSD_billion':private,'officialUSD_billion':official,'adjustedLongTermUSD_billion':adjusted}
def main(output):
    get=lambda u:subprocess.check_output(['curl','-fsSL','--max-time','25',u],timeout=30).decode('utf-8')
    now=datetime.now(timezone.utc);release,period,source=index_release(get(INDEX),now)
    d=parse(get(source),release,period,source,now);output.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--output',type=Path,required=True);main(p.parse_args().output)
