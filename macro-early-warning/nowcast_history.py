"""Historical uncertainty of official Cleveland Fed monthly nowcasts.
Uses actual dots from the source's archive (not independently vintage-verified).
No BTC outcome, market consensus, or trading signal is inferred.
"""
import argparse, json, math, re, statistics as st, hashlib
from datetime import date,timedelta
from pathlib import Path

SOURCE='https://www.clevelandfed.org/-/media/files/webcharts/inflationnowcasting/nowcast_month.json?sc_lang=en'
NAMES=('CPI Inflation','Core CPI Inflation','PCE Inflation','Core PCE Inflation')
PERIODS=(('2013-07','2020-12'),('2021-01','2022-12'),('2023-01','2026-12'))
def read_date(x,y,m):
    label=x['tooltext'].split('{br}')[1]
    mon,day=map(int,label.split('/'))
    yr=min((y-1,y,y+1),key=lambda v:abs((v-y)*12+mon-m))
    d=date(yr,mon,day)
    if abs((d.year-y)*12+d.month-m)>3:raise ValueError('Unexpected chart date')
    return d
def observations(charts,lead):
    result=[]
    for chart in charts:
        y,m=map(int,chart['chart']['subcaption'].split('-'));period=f'{y:04}-{m:02}'
        # No BLS October 2025 actual; skip all metrics conservatively.
        if period=='2025-10':continue
        ds={s['seriesname']:s['data'] for s in chart['dataset']}
        for name in NAMES:
            actual=ds['Actual '+name]; forecasts=ds[name]
            if len(actual)!=len(forecasts):raise ValueError('Misaligned chart')
            anchors=[i for i,x in enumerate(actual) if x['value']!='']
            if not anchors:continue
            if len(anchors)!=1:raise ValueError('Ambiguous actual release marker')
            i=anchors[0];release=read_date(actual[i],y,m)
            if release<date(y,m,1):raise ValueError('Impossible release')
            target=release-timedelta(days=lead)
            candidates=[(read_date(x,y,m),float(x['value'])) for x in forecasts[:i] if x['value']!='' and read_date(x,y,m)<=target]
            if not candidates:continue
            observed,pred=max(candidates)
            if (target-observed).days>6:continue
            value=float(actual[i]['value'])
            if not all(map(math.isfinite,(value,pred))):raise ValueError('Nonfinite values')
            result.append(dict(period=period,metric=name,release=release,forecastDate=observed,forecast=pred,actual=value,error=value-pred))
    return result
def summary(rows,lo,hi,name):
    subset=[x for x in rows if x['metric']==name and lo<=x['period']<=hi]
    if not subset:return {'n':0}
    e=[x['error'] for x in subset];a=sorted(map(abs,e))
    # Persistence: most recently published prior period's actual visible when forecast was made.
    paired=[]
    for row in subset:
        past=[x for x in rows if x['metric']==name and x['period']<row['period'] and x['release']<row['forecastDate']]
        if past:paired.append((abs(row['error']),abs(row['actual']-max(past,key=lambda x:x['release'])['actual'])))
    return dict(n=len(e),mae=round(st.mean(a),4),rmse=round(math.sqrt(st.mean(x*x for x in e)),4),bias=round(st.mean(e),4),absErrorP90=round(a[math.ceil(.9*len(a))-1],4),withinPoint1=round(st.mean(x<=.1 for x in a),4),baselineN=len(paired),pairedModelMAE=round(st.mean(x[0] for x in paired),4) if paired else None,persistenceMAE=round(st.mean(x[1] for x in paired),4) if paired else None)
def evaluate(raw):
    charts=json.loads(raw)
    if not isinstance(charts,list) or len({x['chart']['subcaption'] for x in charts})!=len(charts):raise ValueError('Invalid chart archive')
    return {'version':1,'mode':'RESEARCH_ONLY_CHART_ARCHIVE','source':SOURCE,'sha256':hashlib.sha256(raw).hexdigest(),'months':len(charts),'latestSourceUpdate':charts[-1]['chart']['_comment'],'unit':'percentage points, monthly inflation','limitations':'Actual chart points not independently verified as first publication vintage. Excludes October 2025. Empirical error quantiles are retrospective, not a calibrated forward confidence interval or market consensus.','windows':[{'leadCalendarDays':lead,'periods':[{'start':lo,'end':hi,'metrics':{k:summary(rows,lo,hi,k) for k in NAMES}} for lo,hi in PERIODS]} for lead in (1,7) for rows in [observations(charts,lead)]]}
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('input',type=Path);p.add_argument('output',type=Path);a=p.parse_args()
    a.output.write_text(json.dumps(evaluate(a.input.read_bytes()),indent=2)+'\n')
