"""Read saved authorized public exchange responses; do not send API keys or place orders."""
import argparse,json,time,pathlib
from engine import catalog,score,research_queue
p=argparse.ArgumentParser();p.add_argument('--cache',required=True);p.add_argument('--macro');p.add_argument('--output',required=True);a=p.parse_args();cache=pathlib.Path(a.cache);load=lambda p:json.loads(pathlib.Path(p).read_text())
cats={v:load(cache/(v+'-exchangeInfo.json')) for v in ('spot','usdm','coinm') if (cache/(v+'-exchangeInfo.json')).exists()};universe=catalog(cats);macro=load(a.macro) if a.macro else None;as_of=int(time.time()*1000)
rows=[]
for r in universe:
    path=cache/(r['venue']+'-'+r['symbol']+'-daily.json');rows.append(score(r,load(path) if path.exists() else None,macro,as_of))
result={'mode':'RESEARCH_ONLY','asOf':as_of,'universeCount':len(rows),'preScoreCount':sum(x['preScore'] is not None for x in rows),'finalScoreCount':0,'rows':rows,'deepQueue':research_queue(rows)}
pathlib.Path(a.output).write_text(json.dumps(result,ensure_ascii=False,separators=(',',':')))
print({k:v for k,v in result.items() if k not in ('rows','deepQueue')});print([(r['id'],r['preScore'],r['dataCoverage']) for r in rows if r['preScore'] is not None]);print('dedup depth',len(result['deepQueue']))
