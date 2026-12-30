"""Daily public-data research: fixed UTC midnight cutoff; never place orders."""
import argparse, json, pathlib, sys, tempfile, time
from refresh import build, atomic, read
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/'daily-pair-research'))
from collect import run,load
from engine import catalog, score, research_queue, DAY

def daily_pairs(cache, previous, summary, now):
    cutoff=summary['cutoff']
    if now//DAY*DAY!=cutoff:raise ValueError('daily cutoff changed during collection')
    cats={v:load(cache/(v+'-exchangeInfo.json')) for v in ('spot','usdm','coinm')}
    cats={v:p for v,p in cats.items() if p and p.get('receivedAt',0)>=cutoff}
    macro=previous.get('world',{}).get('macro')
    rows=[score(r,load(cache/(r['venue']+'-'+r['symbol']+'-daily.json')),macro,now) for r in catalog(cats)]
    if not cats:
        # No current catalog at all: keep the previous dated snapshot, never
        # present old scores as forecasts for the next candle.
        return {**previous['market'],'rows':previous['pairs'],'collection':summary}
    # A blocked venue's known instruments are still visible, without a score.
    for r in previous.get('pairs',[]):
        if r['venue'] not in cats:
            rows.append({**r,'preScore':None,'score':None,'dataCoverage':0,'closedAt':None,'status':'DATA_MISSING'})
    rows.sort(key=lambda r:r['id'])
    return {'mode':'RESEARCH_ONLY','asOf':now,'universeCount':len(rows),'preScoreCount':sum(r['preScore'] is not None for r in rows),
            'finalScoreCount':0,'rows':rows,'deepQueue':research_queue(rows),'collection':summary}

def attempt_status(summary, rows, cutoff):
    fresh=sum(r.get('preScore') is not None and r.get('closedAt')==cutoff for r in rows) if summary.get('universe',0)>0 else 0
    final=sum(r.get('score') is not None and r.get('closedAt')==cutoff for r in rows) if summary.get('universe',0)>0 else 0
    complete=bool(fresh and summary.get('universe',0)>0 and summary.get('remaining')==0
                  and not summary.get('errors') and not summary.get('rateLimited'))
    return ('COMPLETED' if complete else 'PARTIAL' if fresh else 'FAILED'),fresh,final

def main(previous_path,output,limit=3000,interval=3,retry_incomplete=False):
    previous=read(previous_path); start=int(time.time()*1000); cutoff=start//DAY*DAY
    prior=previous.get('dailyRun',{});same=prior.get('cutoff')==cutoff
    previous_collection=previous.get('market',{}).get('collection',{})
    prior_status=prior.get('status') or attempt_status(previous_collection,previous.get('pairs',[]),cutoff)[0]
    attempts=prior.get('attemptCount',1) if same else 0
    if same and (prior_status=='COMPLETED' or not retry_incomplete or attempts>=2 or previous_collection.get('rateLimited')):
        print('Daily research already completed for this candle.' if prior_status=='COMPLETED'
              else 'Daily research already attempted; incomplete, no automatic retry.')
        return False
    with tempfile.TemporaryDirectory(prefix='pusula-daily-') as tmp:
        cache=pathlib.Path(tmp)
        try:summary=run(cache,limit,interval,start)
        except RuntimeError as e:
            summary={'mode':'RESEARCH_ONLY','cutoff':cutoff,'errors':{'collector':str(e)},'rateLimited':True}
        pairs=daily_pairs(cache,previous,summary,int(time.time()*1000))
        # Preserve the exact prior market timestamp if all catalog endpoints failed.
        pairfile=cache/'pairs.json';atomic(pairfile,pairs)
        macro=previous.get('world',{}).get('macro')
        macrofile=cache/'macro.json' if macro else None
        if macrofile:atomic(macrofile,macro)
        draft=cache/'snapshot.json';build(cache,macrofile,pairfile,draft)
        result=read(draft)
        result['market']['collection']=summary
        state,fresh,final=attempt_status(summary,result['pairs'],cutoff)
        completed=prior.get('completedCutoff')
        if completed is None and prior.get('cutoff') is not None and (prior.get('status')=='COMPLETED' or
            attempt_status(previous_collection,previous.get('pairs',[]),prior['cutoff'])[0]=='COMPLETED'):
            completed=prior['cutoff']
        result['dailyRun']={'cutoff':cutoff,'startedAt':start,'finishedAt':int(time.time()*1000),'scheduledTime':'03:30 Europe/Istanbul',
                            'mode':'RESEARCH_ONLY','source':'Daily closed UTC candles','status':state,
                            'completedCutoff':cutoff if state=='COMPLETED' else completed,
                            'attemptCount':attempts+1,'freshPreScoreCount':fresh,'freshFinalScoreCount':final}
        if pairs['asOf']<cutoff:
            # Source outage: the old dated pre-scores are explicitly stale.
            result['market']['asOf']=pairs['asOf']
        for field,healthkey in [('gdp','gdp'),('inflation','inflation')]:
            if result['world']['health'].get(healthkey,{}).get('status')!='RECEIVED':
                for country,values in previous.get('world',{}).get('countries',{}).items():
                    if field in values:result['world']['countries'].setdefault(country,{})[field]=values[field]
        atomic(output,result)
        print(json.dumps({'cutoff':cutoff,'catalog':result['market']['universeCount'],'status':state,'freshPreScores':fresh,'freshFinalScores':final,'storedPreScores':result['market']['preScoreCount'],'collection':summary},ensure_ascii=False))
        return True

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--previous',required=True);p.add_argument('--output',required=True);p.add_argument('--limit',type=int,default=3000);p.add_argument('--interval',type=float,default=3);p.add_argument('--retry-incomplete',action='store_true',help='One manual retry after authorized source access is restored; never retries rate limits.')
    args=p.parse_args()
    if not 1<=args.limit<=3000 or args.interval<2:raise SystemExit('Bounded collection only.')
    main(pathlib.Path(args.previous),pathlib.Path(args.output),args.limit,args.interval,args.retry_incomplete)
