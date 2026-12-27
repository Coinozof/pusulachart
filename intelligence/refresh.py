"""Public-source financial intelligence snapshot. No WorldMonitor code/API, credentials or orders."""
import argparse, json, pathlib, time, urllib.request, urllib.error, xml.etree.ElementTree as ET, email.utils, datetime as dt, math, os
URLS={'gdp':'https://api.worldbank.org/v2/country/all/indicator/NY.GDP.MKTP.KD.ZG?format=json&date=2023:2026&per_page=2000','inflation':'https://api.worldbank.org/v2/country/all/indicator/FP.CPI.TOTL.ZG?format=json&date=2023:2026&per_page=2000','fed':'https://www.federalreserve.gov/feeds/press_all.xml','ecb':'https://www.ecb.europa.eu/rss/press.html','boj':'https://www.boj.or.jp/en/rss/whatsnew.xml','gdelt':'https://api.gdeltproject.org/api/v2/doc/doc?query=%28oil%20OR%20shipping%20OR%20sanctions%29%20sourcelang%3Aenglish&mode=artlist&maxrecords=30&format=json&timespan=24h&sort=DateDesc'}
def millis(): return int(time.time()*1000)
def atomic(p,data):
    p.parent.mkdir(parents=True,exist_ok=True); tmp=p.with_suffix(p.suffix+'.tmp');tmp.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')));os.replace(tmp,p)
def read(p):return json.loads(pathlib.Path(p).read_text())
def fetch(url):
    with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'PusulaChart/1.0 public research'}),timeout=25) as r:
        data=r.read(8_000_000)
        if len(data)>=8_000_000:raise ValueError('response size limit')
        return data
def parse_wb(raw):
    p=json.loads(raw); assert isinstance(p,list) and len(p)==2 and int(p[0]['pages'])==1
    result={}
    for r in p[1]:
        v=r.get('value');c=r.get('countryiso3code');year=int(r['date'])
        if not c or len(c)!=3 or isinstance(v,bool) or not isinstance(v,(float,int)) or not math.isfinite(v):continue
        if c not in result or year>result[c]['year']:result[c]={'value':round(v,2),'year':year}
    return result
def parse_rss(raw,asof,host,source,region):
    items=[]
    for i in ET.fromstring(raw).findall('./channel/item'):
        url=i.findtext('link','');title=i.findtext('title','');date=i.findtext('pubDate','')
        try:at=int(email.utils.parsedate_to_datetime(date).timestamp()*1000)
        except (TypeError,ValueError):continue
        if url.startswith('http://'+host+'/'):url='https://'+url[7:]
        if not url.startswith('https://'+host+'/') or not title or at>asof:continue
        items.append({'title':title[:300],'url':url,'at':at,'source':source,'region':region,'kind':'official'})
    return items[:20]
def parse_fed(raw,asof):return parse_rss(raw,asof,'www.federalreserve.gov','Federal Reserve','USA')
def parse_gdelt(raw,asof):
    result=[]
    for r in json.loads(raw).get('articles',[]):
        try:at=int(dt.datetime.strptime(r['seendate'],'%Y%m%dT%H%M%SZ').replace(tzinfo=dt.timezone.utc).timestamp()*1000)
        except (KeyError,TypeError,ValueError):continue
        if at>asof or asof-at>2*86400000 or not str(r.get('url','')).startswith('https://') or not r.get('title'):continue
        result.append({'title':str(r['title'])[:300],'url':r['url'],'at':at,'source':str(r.get('domain','GDELT'))[:100],'kind':'media','region':None})
    return result[:30]
def build_map(raw):
    output=[]
    for r in json.loads(raw)['features']:
        p=r['properties'];g=r['geometry'];code=p.get('ISO_A3_EH') or p.get('ADM0_A3')
        if code in ('-99',None):code=p.get('ADM0_A3')
        polys=g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']] if g['type']=='Polygon' else []
        if not polys or code=='ATA':continue
        def pt(v):return f'{(v[0]+180)*2:.1f},{(84-v[1])*2:.1f}'
        d=' '.join('M'+' L'.join(pt(v) for v in ring)+' Z' for poly in polys for ring in poly if len(ring)>2)
        if d:output.append({'code':code,'name':p.get('NAME_EN') or p.get('NAME'),'region':p.get('CONTINENT'),'d':d})
    return output
def build(cache,macro_path,pair_path,out,offline=False,reports_dir=None):
    now=millis();country={};news=[];health={}
    for key,fn in [('gdp',parse_wb),('inflation',parse_wb),('fed',lambda b:parse_fed(b,now)),('ecb',lambda b:parse_rss(b,now,'www.ecb.europa.eu','ECB','EUR')),('boj',lambda b:parse_rss(b,now,'www.boj.or.jp','Bank of Japan','JPN')),('gdelt',lambda b:parse_gdelt(b,now))]:
        try:
            src=cache/(key+'-source')
            if offline:
                if not src.exists():raise ValueError('source not received')
                raw=src.read_bytes();received=int(src.stat().st_mtime*1000)
            else:
                raw=fetch(URLS[key]);received=millis();src.write_bytes(raw)
            value=fn(raw)
            if key in ('gdp','inflation'):
                for c,k in value.items():country.setdefault(c,{})[key]=k
            else:news.extend(value)
            health[key]={'status':'RECEIVED','receivedAt':received,'count':len(value),'url':URLS[key]}
        except Exception as e:health[key]={'status':'UNAVAILABLE','receivedAt':None,'url':URLS[key],'error':str(e)[:140]}
    pairs=read(pair_path);macro=read(macro_path) if macro_path else None
    # One common macro snapshot for both research desks. Risk/event context is qualitative only.
    rows=[]
    for r in pairs['rows']:
        row={k:r[k] for k in ('id','venue','symbol','base','quote','contract','family','assetResearchKey','preScore','score','dataCoverage','status','closedAt')}
        if r['preScore'] is not None:row['agentResults']=r['agentResults']
        rows.append(row)
    payload={'version':1,'mode':'RESEARCH_ONLY','generatedAt':now,'market':{k:pairs[k] for k in ('asOf','universeCount','preScoreCount','finalScoreCount','deepQueue')},'pairs':rows,'world':{'countries':country,'news':sorted(news,key=lambda x:-x['at']),'health':health,'macro':macro,'disclaimer':'Yıllık göstergeler güncel ülke riski değildir; haberler yön tahmini olarak kullanılmaz.'},'agentProvider':{'status':'NOT_CONFIGURED','upstream':'https://github.com/TauricResearch/TradingAgents','modelCalls':0},'allowTradeOverride':False}
    reports={}
    if reports_dir:
        keys={r['assetResearchKey'] for r in rows}
        for f in pathlib.Path(reports_dir).glob('*.json'):
            try:
                q=read(f);k=q['assetResearchKey']
                if k not in keys or q['status']!='RESEARCH_REPORT' or q['snapshotAsOf']!=pairs['asOf'] or q['at']>now or not q.get('answer') or not q.get('sources'):continue
                reports[k]=q
            except (ValueError,KeyError,TypeError):continue
    payload['reports']=reports;payload['agentProvider']['reportCount']=len(reports)
    if reports:payload['agentProvider']['status']='REPORTS_AVAILABLE'
    atomic(out,payload)
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('--cache',required=True);a.add_argument('--macro');a.add_argument('--pairs',required=True);a.add_argument('--output',required=True);a.add_argument('--offline',action='store_true');a.add_argument('--map');a.add_argument('--reports');args=a.parse_args()
    cache=pathlib.Path(args.cache);cache.mkdir(exist_ok=True,parents=True)
    if args.map:atomic(pathlib.Path(args.map),build_map((cache/'map-source').read_bytes()))
    build(cache,args.macro,args.pairs,pathlib.Path(args.output),args.offline,args.reports)
