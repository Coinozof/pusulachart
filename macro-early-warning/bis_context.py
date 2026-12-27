"""Source-attributed BIS context; no forecasts or inputs to existing score.
BIS datasets are public with citation requirements. Bulk archives streamed
without extracting/storing raw rows in the deployed repository.
"""
import argparse,csv,io,json,math,subprocess,zipfile
from datetime import date,datetime,timezone
from pathlib import Path
GLI='https://data.bis.org/static/bulk/WS_GLI_csv_flat.zip'
CBTA='https://data.bis.org/static/bulk/WS_CBTA_csv_flat.zip'
GLI_SOURCE='https://data.bis.org/topics/GLI/BIS%2CWS_GLI%2C1.0/Q.USD.3P.N.A.I.B.771'
CB_SOURCE='https://data.bis.org/topics/CBTA'
def archive_rows(path):
    with zipfile.ZipFile(path) as z:
        names=[i for i in z.infolist() if i.filename.endswith('.csv')]
        if len(names)!=1 or names[0].file_size>400_000_000:raise ValueError('Unexpected archive size/shape')
        with z.open(names[0]) as f:
            yield from csv.DictReader(io.TextIOWrapper(f,encoding='utf-8-sig'))
def code(row,k):
    return row[k].split(':',1)[0].strip()
def value(row):
    v=float(row['OBS_VALUE:Observation Value'])
    if not math.isfinite(v):raise ValueError('Invalid observation')
    return v
def age_months(period,today):
    if '-Q' in period:
        year,q=period.split('-Q');month=int(q)*3
    else:year,month=period.split('-');month=int(month)
    return (today.year-int(year))*12+today.month-month
def gli_context(path,today):
    points={}
    for r in archive_rows(path):
        if code(r,'FREQ:Frequency')!='Q' or code(r,"CURR_DENOM:Currency of denomination")!='USD' or code(r,"BORROWERS_CTY:Borrowers' country")!='3P' or code(r,"BORROWERS_SECTOR:Borrowers' sector")!='N' or code(r,'LENDERS_SECTOR:Lending sector')!='A' or code(r,'L_POS_TYPE:Position type')!='I' or code(r,'L_INSTR:Type of instruments')!='B':continue
        if code(r,'UNIT_MEASURE:Unit of measure') not in ('771','USD') or code(r,'OBS_CONF:Observation confidentiality')!='F':continue
        try:v=value(r)
        except (ValueError,TypeError):continue
        period=r['TIME_PERIOD:Time period or range'];points.setdefault(period,{})[code(r,'UNIT_MEASURE:Unit of measure')]=(v,code(r,'UNIT_MULT:Unit Multiplier'))
    complete={p:v for p,v in points.items() if '771' in v and 'USD' in v and v['USD'][1]=='6' and 0<=age_months(p,today)<=6}
    if not complete:return {'ready':False,'source':GLI_SOURCE}
    p=max(complete);v=complete[p]
    return {'ready':True,'period':p,'creditTrillionUSD':round(v['USD'][0]/1e6,3),'yoyPct':round(v['771'][0],2),'source':GLI_SOURCE,'label':'ABD dışındaki banka dışı kesime USD kredisi'}
def china_context(path,today):
    points={}
    for r in archive_rows(path):
        if code(r,'FREQ:Frequency')!='M' or code(r,'REF_AREA:Reference area')!='CN' or code(r,'COMP_METHOD:Compilation methodology')!='B' or code(r,'UNIT_MEASURE:Unit of measure')!='XDC' or code(r,'CURRENCY:Currency')!='CNY' or code(r,'TRANSFORMATION:Transformation')!='B' or code(r,'UNIT_MULT:Unit multiplier')!='9' or code(r,'CONF_STATUS:Confidentiality - status')!='F':continue
        try:v=value(r)
        except (ValueError,TypeError):continue
        period=r['TIME_PERIOD:Time period or range']
        if v>0:points[period]=v
    available={p:v for p,v in points.items() if 0<=age_months(p,today)<=4}
    if not available:return {'ready':False,'source':CB_SOURCE}
    p=max(available);yr,mo=p.split('-');prev=f'{int(yr)-1}-{mo}'
    yoy=100*(available[p]/points[prev]-1) if points.get(prev,0)>0 else None
    return {'ready':True,'period':p,'assetsTrillionCNY':round(available[p]/1000,3),'yoyPct':round(yoy,2) if yoy is not None else None,'source':CB_SOURCE,'label':'Çin merkez bankası toplam varlıkları (yerel para)'}
def download(url,path):
    if path.exists() and (datetime.now(timezone.utc).timestamp()-path.stat().st_mtime)<7*86400:return
    tmp=path.with_suffix('.tmp')
    subprocess.check_call(['curl','-fsSL','--max-time','60','--max-filesize','30000000',url,'-o',str(tmp)],timeout=65)
    tmp.replace(path)
if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('--cache',type=Path,required=True);ap.add_argument('--output',type=Path,default=Path(__file__).with_name('bis-context.json'));ap.add_argument('--local',action='store_true');args=ap.parse_args()
    args.cache.mkdir(parents=True,exist_ok=True)
    now=datetime.now(timezone.utc);out={'generatedAt':now.isoformat(),'mode':'BIS_CONTEXT_ONLY','sources':{}}
    for name,url,fn in [('gli',GLI,gli_context),('cb',CBTA,china_context)]:
        path=args.cache/('bis-'+name+'.zip')
        try:
            if not args.local:download(url,path)
            r=fn(path,now.date());r['retrievedAt']=datetime.fromtimestamp(path.stat().st_mtime,timezone.utc).isoformat();out['sources'][name]=r
        except Exception as e:
            print(name,'unavailable',str(e)[:120]);out['sources'][name]={'ready':False}
    args.output.write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n');print(json.dumps(out,ensure_ascii=False))
