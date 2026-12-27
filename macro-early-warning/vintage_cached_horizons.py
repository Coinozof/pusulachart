"""Measure additional horizons on the exact predeclared 30-day anchor grid.
No network calls, no parameter fitting. Missing archive is skipped, not imputed.
"""
import argparse,json
from datetime import date
from pathlib import Path
from vintage import D,GROUPS,parse_archive,macro_score,stats
from vintage_batch import parse_many
from engine import Series
from collect import fred_rows

def study(anchors,source,quarter_cache,batch_cache,horizon=7):
    data={}
    for name in ('fred','extra'):fred_rows((source/(name+'.csv')).read_bytes(),data)
    data.pop('BAMLH0A0HYM2',None);latest=Series(data)
    periods=[p for p in anchors['periods'] if p['horizon']==30]
    dates_by_era=[[date.fromisoformat(r['date']) for r in p['rows']] for p in periods]
    dates=[d-D for points in dates_by_era for d in points];vintages={d:{} for d in dates}
    for d in dates:
        for ids in GROUPS:
            p=quarter_cache/(d.isoformat()+'-'+ids[0]+'.raw')
            if p.exists():vintages[d].update(parse_archive(p.read_bytes(),ids,d))
    for key in (k for group in GROUPS for k in group):
        missing=[d for d in dates if key not in vintages[d]]
        for i in range(0,len(missing),12):
            chunk=missing[i:i+12]
            p=batch_cache/(key+'-'+chunk[0].isoformat()+'-'+chunk[-1].isoformat()+'.raw')
            if not p.exists():continue
            for d,rows in parse_many(p.read_bytes(),key,chunk).items():vintages[d][key]=rows
    result=[]
    for period,points in zip(periods,dates_by_era):
        rows=[]
        for at in points:
            vt=at-D;vs=vintages[vt];future=at+horizon*D
            a,b=latest.get('CBBTCUSD',at,False),latest.get('CBBTCUSD',future,False)
            ret=100*(b[0]/a[0]-1) if a and b and a[1]==at and b[1]==future and a[0]>0 else None
            complete=all(vs.get(k) for g in GROUPS for k in g)
            rows.append({'date':at.isoformat(),'vintage':vt.isoformat(),'score':macro_score(Series(vs),at,horizon) if complete else None,'latestVintageScore':macro_score(latest,at,horizon) if complete else None,'btcForwardReturn':round(ret,3) if ret is not None else None,'seriesCount':sum(bool(vs.get(k)) for g in GROUPS for k in g)})
        result.append({'start':period['start'],'end':period['end'],'horizon':horizon,'anchorDays':30,'pointInTimeMacro':stats(rows,'score'),'revisedMacroComparison':stats(rows,'latestVintageScore'),'rows':rows})
    return result

if __name__=='__main__':
    p=argparse.ArgumentParser()
    for name in ('anchors','source','quarter-cache','batch-cache','output'):p.add_argument('--'+name,type=Path,required=True)
    a=p.parse_args();d=json.loads(a.anchors.read_text());d['periods']=[p for p in d['periods'] if p['horizon']!=7]+study(d,a.source,a.quarter_cache,a.batch_cache)
    a.output.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
    print(json.dumps([{k:v for k,v in p.items() if k!='rows'} for p in d['periods'] if p['horizon']==7],ensure_ascii=False))
