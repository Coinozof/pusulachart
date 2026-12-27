"""CFTC TFF futures-only positioning context, not cash/ETF flow or trade signal."""
import argparse,json,math,subprocess
from datetime import date,datetime,timezone
from pathlib import Path
from urllib.parse import urlencode
SOURCE='https://publicreporting.cftc.gov/Commitments-of-Traders/TFF-Futures-Only/gpe5-46if/about_data'
API='https://publicreporting.cftc.gov/resource/gpe5-46if.json?'
CODE='133741'
def parse(rows,now):
    clean={}
    for r in rows:
        if r.get('cftc_contract_market_code')!=CODE or r.get('futonly_or_combined')!='FutOnly' or r.get('contract_units')!='(5 Bitcoins)':raise ValueError('Unexpected contract')
        day=date.fromisoformat(r['report_date_as_yyyy_mm_dd'][:10])
        if day>now.date() or day in clean:raise ValueError('Invalid report date')
        oi=int(r['open_interest_all'])
        if oi<=0:raise ValueError('Invalid open interest')
        def net(prefix):
            l,s=(int(r[prefix+x]) for x in ('_long','_short'))
            if min(l,s)<0 or max(l,s)>oi:raise ValueError('Invalid positioning')
            return l-s
        a=net('asset_mgr_positions');m=net('lev_money_positions')
        clean[day]={'reportDate':day.isoformat(),'openInterestContracts':oi,'assetManagerNetContracts':a,'leveragedMoneyNetContracts':m,'assetManagerNetOI_pct':round(100*a/oi,2),'leveragedMoneyNetOI_pct':round(100*m/oi,2)}
    days=sorted(clean,reverse=True)
    if not days or (now.date()-days[0]).days>14:raise ValueError('Missing or stale CFTC report')
    current=clean[days[0]]
    previous=min((d for d in days[1:] if 23<=(days[0]-d).days<=35),key=lambda d:abs((days[0]-d).days-28),default=None)
    current['assetManager4wChangeOI_pp']=round(current['assetManagerNetOI_pct']-clean[previous]['assetManagerNetOI_pct'],2) if previous else None
    current['leveragedMoney4wChangeOI_pp']=round(current['leveragedMoneyNetOI_pct']-clean[previous]['leveragedMoneyNetOI_pct'],2) if previous else None
    return {'version':1,'mode':'CFTC_POSITIONING_ONLY','generatedAt':now.isoformat(),'source':SOURCE,'contract':'CME Bitcoin standard futures (5 BTC/contract)','contractCode':CODE,'current':current,'priorReportDate':previous.isoformat() if previous else None}
def main(output):
    q=urlencode({'$where':"cftc_contract_market_code='133741'",'$order':'report_date_as_yyyy_mm_dd DESC','$limit':12})
    rows=json.loads(subprocess.check_output(['curl','-fsSL','--max-time','25',API+q],timeout=30))
    d=parse(rows,datetime.now(timezone.utc));output.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--output',type=Path,required=True);main(p.parse_args().output)
