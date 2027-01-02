// Loopback-only account demo. No production credentials or persistent test users.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {Miniflare} from 'miniflare';

const port=Number(process.env.PORT||8789);
const origin='http://127.0.0.1:'+port;
const mf=new Miniflare({modules:true,scriptPath:fileURLToPath(new URL('./accounts.mjs',import.meta.url)),
  compatibilityDate:'2026-03-01',compatibilityFlags:['nodejs_compat'],bindings:{APP_ORIGIN:origin,AVWAP_PILOT_HANDLE_HASH:'b3d735f951a43591210c758e2ad1918cdc620d6950b8a53abf74dc5e64e80d7c'},
  outboundService:async request=>{
    const url=new URL(request.url);
    if(url.href==='https://www.tradingview.com/watchlists/32145/')
      return new Response('<script type="application/prs.init-data+json">'+JSON.stringify({sharedWatchlist:{list:{id:32145,name:'Bağlantı testi',symbols:['###Vadeli','BINANCE:LITUSDT.P','BINANCE:SENTUSDT.P','INDEX:BTCUSD','###Spot','BINANCE:BTCUSDT']}}})+'</script>',{headers:{'Content-Type':'text/html'}});
    if (url.href!=='https://fapi.binance.com/fapi/v1/ticker/bookTicker' || request.method!=='GET')
      return new Response(null,{status:404});
    return Response.json([{symbol:'BTCUSDT',bidPrice:'103',askPrice:'103.1',time:Date.now()}]);
  },
  durableObjects:{ACCOUNTS:{className:'AccountStore',useSQLite:true}}});
await mf.ready;
const server=createServer(async(req,res)=>{
  try {
    if(req.headers.host!==new URL(origin).host) return res.writeHead(403).end();
    if(['/v1/account','/v1/account/workspace','/v1/public/watchlist'].includes(req.url) && req.method==='POST'){
      const response=await mf.dispatchFetch(origin+req.url,{method:'POST',body:req,duplex:'half',headers:{
        origin:req.headers.origin||'','content-type':req.headers['content-type']||'',
        authorization:req.headers.authorization||''
      }});
      res.writeHead(response.status,{'Content-Type':'application/json','Cache-Control':'no-store'});
      return res.end(await response.text());
    }
    const script=['/market-venues.js','/venue-search.js','/bot-journal-display.js','/bot-premium-summary.js','/bot-wheel-pnl.js','/bot-settings-native.js','/bot-settings-avwap.js','/native-card-worker.js','/ict-card-execution.js','/hybrid-bot/card-engine.js','/bot-settings-policy.js','/bot-settings-structure.js','/bot-settings-market.js','/bot-profile-settings.js','/bot-settings-view.js','/bot-settings-events.js','/bot-settings-adapters.js','/futures-data-engine.js','/bot-time-select.js','/bot-card-rules.js','/bot-setup-view.js','/bot-runtime-state.js','/alfa-pa-v2/chart.js','/alfa-pa-v2/kraken-pairs.js','/alfa-pa-v2/legacy-journal.js','/alfa-pa-v2/pa-context.js','/alfa-pa-v2/paper-session.js','/alfa-pa-v2/mtf.js','/alfa-pa-v2/candidates.js','/alfa-pa-v2/worker.js','/alfa-pa-v2/card-backtest.js','/alfa-pa-v2/research.js','/alfa-pa-v2/panel.js','/fractal-model.js','/fractal-panel.js','/fractal-worker.js','/bot-scope.js','/research-journal.js','/us-stock-summary.js','/ict-senior/portfolio.js','/ict-senior/forward.js','/ict-senior/worker.js','/ict-senior/sniper-model.js','/ict-senior/session-ifvg.js','/ict-senior/core.js','/ict-senior/panel.js','/ict-senior/myict-context.js','/ict-senior/ict-model.js','/ict-senior/brooks-context.js','/ict-senior/rejection-context.js','/ict-senior/bakome-model.js','/ict-senior/phase-context.js','/ict-senior/darula-model.js','/ict-senior/fib-evidence.js','/ict-senior/star-model.js','/ict-senior/manifest.js','/hybrid-bot/market-pulse-engine.js','/watch-macro-quotes.js','/apex-context.js','/apex-model.js','/apex-panel.js','/apex-worker.js','/brooks-context.js','/rejection-context.js','/myict-context.js','/fib-evidence.js','/phase-context.js','/market-pulse/orderflow-context.js','/market-pulse/meaningful-change.js','/market-pulse/browser-context.js','/market-pulse/financial-review.js','/darula-model.js','/darula-panel.js','/darula-worker.js','/bakome-model.js','/bakome-panel.js','/bakome-worker.js','/session-ifvg.js','/star-model.js','/star-panel.js','/star-worker.js','/sniper-model.js','/sniper-panel.js','/sniper-worker.js','/hybrid-bot/panel.js','/hybrid-bot/worker.js','/ict-grid-worker.js','/ict-model.js','/ict-portfolio.js','/ict-panel.js','/bot-chart-tools.js','/radar-bot-summary.js','/pusula-analytics.js','/vendor/echarts-6.1.0.min.js','/binance-depth-heatmap.js','/account-workspace.js','/avwap3x-sim.js','/avwap3x-panel.js','/avwap3x-universe.js','/radar-backtest.js','/czf-mtf-backtest.js','/czf-mtf-row.js','/czf-rule-matrix.js','/czf-rule-builder.js','/radar-trade-export.js','/watchlist-import.js','/watch-pair-news.js'].find(path=>path===req.url.split('?')[0]);
    // Serve actual mobile ring assets in the local Chromium account fixture.
    const ringPath=req.url.split('?')[0];
    if(req.method==='GET'&&['/mobile-ring-menu.js','/mobile-ring-menu.css'].includes(ringPath)){
      const contents=await readFile(new URL('..'+ringPath,import.meta.url));
      return res.writeHead(200,{'Content-Type':ringPath.endsWith('.css')?'text/css; charset=utf-8':'application/javascript; charset=utf-8','Cache-Control':'no-store'}).end(contents);
    }
    // Serve only the actual GERAR, REV and OBV-X ES modules on the loopback account fixture.
    const revAssets=['/range-bot-panel.mjs','/range-model.mjs','/range-session.mjs','/range-data.mjs',
      '/obvx-bot-panel.mjs','/obvx-chart.mjs','/obvx-bot-engine.mjs','/obvx-runner.mjs','/obvx-signals.mjs','/don-czf-data.mjs',
      '/experimental-ohlc.mjs','/rev-czf-bot-panel.mjs','/rev-chart-preview.mjs','/rev-czf-backtest-store.mjs','/cloudflare/rev-czf-generated.mjs','/rev-czf-bot-engine.mjs','/rev-czf-funding.mjs','/paper-market-close-data.js'];
    const revPath=req.url.split('?')[0];
    if(req.method==='GET'&&revAssets.includes(revPath)){
      const contents=await readFile(new URL('..'+revPath,import.meta.url));
      return res.writeHead(200,{'Content-Type':'application/javascript; charset=utf-8','Cache-Control':'no-store'}).end(contents);
    }
    const intelType=new Map([['/intelligence/dashboard.js','application/javascript; charset=utf-8'],['/intelligence/dashboard.css','text/css; charset=utf-8'],['/intelligence/news-sentiment.js','application/javascript; charset=utf-8'],['/intelligence/news-sentiment.css','text/css; charset=utf-8'],['/intelligence/snapshot.json','application/json; charset=utf-8'],['/intelligence/world-map.json','application/json; charset=utf-8']]).get(req.url.split('?')[0]);
    if(intelType && req.method==='GET'){
      const contents=await readFile(new URL('..'+req.url.split('?')[0],import.meta.url));
      return res.writeHead(200,{'Content-Type':intelType,'Cache-Control':'no-store'}).end(contents);
    }
    if(script && req.method==='GET'){
      const js=await readFile(new URL('..'+script,import.meta.url));
      return res.writeHead(200,{'Content-Type':'application/javascript; charset=utf-8'}).end(js);
    }
    if(req.url.split('?')[0]==='/' && req.method==='GET'){
      const html=await readFile(new URL('../index.html',import.meta.url));
      return res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(html);
    }
    res.writeHead(404).end();
  } catch { res.writeHead(500).end(); }
});
server.listen(port,'127.0.0.1',()=>console.log(origin));
for (const signal of ['SIGINT','SIGTERM']) process.once(signal,async()=>{server.close();await mf.dispose();});
