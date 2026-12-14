const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {gunzipSync}=require('node:zlib');
const {BASE_BAR,RULES,aggregate,trendByClose,findSignals,runBacktest,summarize}=require('./strategy.cjs');

const DATA=path.join(__dirname,'data');
const OUTPUT=path.join(__dirname,'../../outputs');
const SYMBOLS=['BTCUSDT','ETHUSDT','SOLUSDT'];
const DAY=86400000;
const windows=JSON.parse(fs.readFileSync(path.join(DATA,'windows.json'),'utf8'));
const csvFields=['period','symbol','minutes','scenario','side','signalAt','pivotAt','pivotConfirmedAt','pivot','sweep','takerShare',
  'entryAt','entry','qty','stop','initialTarget','target','initialRisk','exitAt','exit','reason','gross','fee','funding','net','netR'];
const csv=[csvFields.join(',')];
const report={
  sources:['GET /fapi/v1/klines','GET /fapi/v1/fundingRate','GET /fapi/v1/exchangeInfo'],
  methodology:{
    ...RULES,
    trend:'Closed 4h EMA20 vs EMA50, EMA20 slope and closing price aligned',
    pivot:'Most recent unbroken 2-left / 2-right pivot confirmed before sweep bar closes',
    sweep:'At least one tick beyond the pivot and same-bar close back through the pivot',
    flow:'Native Binance taker buy quote volume / total quote volume, or complementary taker sell share',
    fill:'Next open, processed at 5m resolution. Adverse market slippage at least one tick. Stop first on ambiguous bars. Target requires trade one tick through.',
    target:'Initial 1.5R net after fees and modeled stop/entry costs. Ratcheted for adverse realized funding.',
    boundary:'A running position is closed at the period end with fees and adverse slippage. Daily positions are carried.',
    accounting:'One position per symbol and timeframe, fixed 100 USDT, arithmetic net PnL. Drawdown from closed-trade equity.',
    periods:{
      independent120d:'Ends at the first warmup bar used in the prior VWAP experiment, with no overlapping test candles',
      recent120d:'Recent dates overlap the earlier VWAP research. Rules here were fixed without inspecting these outcomes.',
      forward:'After the preceding study cutoff. A short forward sample, shown separately.',
    },
  },
  data:{},
  results:{},
};

const iso=time=>new Date(time).toISOString();
for(const window of windows) {
  const {id,from,to}=window;
  report.data[id]={from:iso(from),to:iso(to),markets:{}};
  report.results[id]={};
  for(const symbol of SYMBOLS) {
    const file=path.join(DATA,id+'-'+symbol+'.json.gz');
    const market=JSON.parse(gunzipSync(fs.readFileSync(file)));
    assert.deepEqual(market.window,window);
    const {rows,tick,funding}=market;
    const observed=rows.filter(bar=>bar.t>=from);
    assert.equal(observed.length,(to-from)/BASE_BAR);
    const offGridBars=observed.filter(bar=>[bar.o,bar.h,bar.l,bar.c].some(price=>Math.abs(price/tick-Math.round(price/tick))>1e-5));
    report.data[id].markets[symbol]={candles:observed.length,warmupCandles:rows.length-observed.length,
      nonzeroQuoteCandles:observed.filter(bar=>bar.quote>0).length,fundingEvents:funding.length,tick,
      offGridBars:offGridBars.map(bar=>iso(bar.t))};
    const trend=trendByClose(rows);
    const results=report.results[id][symbol]={};
    for(const minutes of [15,30]) {
      const {signals}=findSignals(aggregate(rows,minutes*60000),trend,tick);
      const pair=results[minutes]={};
      for(const [scenario,slippage] of [['base',RULES.slippage],['stress',RULES.stressSlippage]]) {
        const {trades,skippedGap,skippedOpen,signals:count}=runBacktest(market,signals,{...RULES,slippage});
        assert.equal(count,trades.length+skippedGap+skippedOpen);
        const stats=summarize(trades);
        const blocks=[];
        for(let start=from;start<to;start+=30*DAY) {
          const end=Math.min(start+30*DAY,to);
          const closed=trades.filter(trade=>trade.exitAt>start && trade.exitAt<=end);
          blocks.push({from:iso(start),to:iso(end),count:closed.length,net:summarize(closed).net});
        }
        assert.equal(blocks.reduce((sum,block)=>sum+block.count,0),stats.count);
        assert(Math.abs(stats.net-(stats.gross-stats.fee+stats.funding))<1e-8);
        pair[scenario]={...stats,signals:count,skippedGap,skippedOpen,blocks,
          long:summarize(trades.filter(trade=>trade.side===1)),
          short:summarize(trades.filter(trade=>trade.side===-1)),
          minTargetNetR:stats.targets?Math.min(...trades.filter(trade=>trade.reason==='target').map(trade=>trade.netR)):null};
        for(const trade of trades) {
          const record={...trade,period:id,symbol,minutes,scenario,side:trade.side===1?'long':'short'};
          for(const field of ['signalAt','pivotAt','pivotConfirmedAt','entryAt','exitAt']) record[field]=iso(record[field]);
          csv.push(csvFields.map(field=>record[field]).join(','));
        }
      }
    }
  }
}

fs.mkdirSync(OUTPUT,{recursive:true});
fs.writeFileSync(path.join(OUTPUT,'Likidite_Supurmesi_Test_Raporu.json'),JSON.stringify(report,null,2)+'\n');
fs.writeFileSync(path.join(OUTPUT,'Likidite_Supurmesi_Islemler.csv'),csv.join('\n')+'\n');
const nr=value=>value===null?'—':value.toFixed(2);
for(const [period,markets] of Object.entries(report.results)) {
  console.log(period,report.data[period].from,report.data[period].to);
  console.table(Object.entries(markets).flatMap(([symbol,timeframes])=>Object.entries(timeframes).map(([tf,{base,stress}])=>({
    symbol,tf,trades:base.count,win:nr(base.winRate===null?null:base.winRate*100),net:nr(base.net),
    fee:nr(base.fee),funding:base.funding.toFixed(3),dd:nr(base.maxDrawdown),pf:nr(base.profitFactor),
    netR:nr(base.averageNetR),stress:nr(stress.net),positiveBlocks:base.blocks.filter(block=>block.net>0).length,
  }))));
}
