(function(root,factory){
  const api=factory(typeof module==='object'&&module.exports?require('./bot-journal-display.js'):root.PusulaBotJournalDisplay);
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.PusulaRadarTradeExport=api;
})(globalThis,function(journal){
  'use strict';
  const headings=['Bot','Kaynak','Parite','Zaman Dilimi','Yön','Açılış (UTC)','Kapanış (UTC)','Giriş Fiyatı',
    'Çıkış Fiyatı','Miktar','Net K/Z','Para Birimi','Komisyon','Fonlama','Kapanış Nedeni'];
  const number=x=>typeof x==='number'&&Number.isFinite(x)?x:null;
  function utc(x){
    if(typeof x!=='number'||!(x>0))return '';
    const d=new Date(x);
    return Number.isFinite(d.valueOf())?d.toISOString():'';
  }
  function cell(value){
    if(value==null)return '';
    if(typeof value==='number')return Number.isFinite(value)?String(value).replace('.',','):'';
    let s=String(value);
    if(/^[\s\uFEFF]*[=+@-]|^[\t\r\n]/u.test(s))s="'"+s;
    return '"'+s.replace(/"/g,'""')+'"';
  }
  const csv=rows=>'\uFEFF'+[rows[0]?.length===headings.length+1?[...headings,journal.closeCashLabel]:headings,...rows].map(row=>row.map(cell).join(';')).join('\r\n')+'\r\n';
  function isClosedBotRow(r){return Boolean(r?.sym&&r.status==='closed'&&['ai_sim','ai_sim_mobile'].includes(r.source));}
  function journalRows(rows,bot,tag){
    return (rows||[]).filter(r=>isClosedBotRow(r)&&tag(r)===bot)
      .sort((a,b)=>Number(b.t||0)-Number(a.t||0))
      .map(r=>[bot,r.source==='ai_sim_mobile'?'Test Et (telefon)':'Test Et (bilgisayar)',
        r.sym,r.tf,r.side,utc(r.entryAt),utc(r.bootstrapExitAt??r.t),number(r.entry),number(r.exit),number(r.qty),
        number(r.pnl),r.quote,number(r.fees),number(r.bootstrapFunding??r.funding),r.reasonDetail||r.reason,journal.closeCash(r)]);
  }
  function backtestRows(rows,{bot,pair,frame}){
    return [...rows].reverse().map(r=>[bot,'Backtest',r.sym||pair,frame,
      r.side===1?'LONG':r.side===-1?'SHORT':r.side,
      utc(r.entryTime??r.at),utc(r.exitTime??r.exitAt),number(r.entry??r.price),number(r.exit),number(r.qty),
      number(r.net),'USDT',number(r.fees),number(r.funding),r.reason]);
  }
  function download(rows,name){
    if(!rows.length)return false;
    const path=name.toLowerCase().replace(/[^a-z0-9_-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,145);
    const url=URL.createObjectURL(new Blob([csv(rows)],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a');
    a.href=url;
    a.download=(path||'pusulachart-islemler')+'.csv';
    a.hidden=true;
    document.body.appendChild(a);
    try{a.click();}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
    return true;
  }
  function reportButton(panel){
    const button=panel.querySelector('[data-radar-csv]');
    let rows=[],name='';
    button.onclick=()=>download(rows,name);
    return {
      reset(){rows=[];button.hidden=true;},
      show(trades,settings){
        rows=backtestRows(trades,settings);
        name=['pusulachart',settings.bot,settings.pair,'backtest',settings.from,settings.to].join('-');
        button.hidden=!rows.length;
      }
    };
  }
  return {csv,isClosedBotRow,journalRows,backtestRows,download,reportButton};
});
