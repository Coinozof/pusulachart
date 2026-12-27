"""Daily read-only collection, archival of point-in-time derived snapshots.
Never edits trading configuration, never uploads third-party raw datasets.
Deploying refreshed output is a separate authorized release step.
"""
import argparse,hashlib,json,subprocess,sys
from datetime import datetime,timezone
from pathlib import Path
def archive(path,root):
    raw=path.read_bytes();d=json.loads(raw);at=datetime.fromisoformat(d['generatedAt'])
    if at.tzinfo is None or at>datetime.now(timezone.utc):raise ValueError('Invalid snapshot timestamp')
    stamp=at.astimezone(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ')
    digest=hashlib.sha256(raw).hexdigest()
    folder=root/at.date().isoformat();folder.mkdir(parents=True,exist_ok=True)
    target=folder/(path.stem+'-'+stamp+'-'+digest[:12]+'.json')
    try:
        with target.open('xb') as f:f.write(raw)
    except FileExistsError:
        if target.read_bytes()!=raw:raise
    return target
if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('--output-dir',type=Path,required=True);ap.add_argument('--archive-dir',type=Path,required=True);ap.add_argument('--cache',type=Path,required=True);args=ap.parse_args()
    args.output_dir.mkdir(parents=True,exist_ok=True);here=Path(__file__).parent
    for script,filename,extra in [('collect.py','snapshot.json',[]),('bis_context.py','bis-context.json',['--cache',str(args.cache)]),('release_calendar.py','release-calendar.json',[]),('cftc_context.py','cftc-context.json',[]),('tic_context.py','tic-context.json',[]),('nowcast_context.py','nowcast-context.json',[])]:
        p=args.output_dir/filename
        try:
            subprocess.check_call([sys.executable,str(here/script),'--output',str(p),*extra],timeout=480)
            print('Archived',archive(p,args.archive_dir))
        except Exception as e:print(script,'failed; stale output is not represented as current:',str(e)[:160])
