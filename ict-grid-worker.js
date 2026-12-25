/* Data-only worker. The panel owns the authenticated read-only USD-M input. */
'use strict';
importScripts('sniper-model.js','star-model.js','session-ifvg.js','bakome-model.js','darula-model.js','phase-context.js','fib-evidence.js','myict-context.js','brooks-context.js','rejection-context.js','ict-model.js?v=202612251259','ict-portfolio.js?v=202612251259');
self.onmessage=({data:{data,btc,cfg,shared}})=>{try{if(!cfg?.gridV2||!(data instanceof Map))throw Error('Geçersiz ICT veri paketi');self.postMessage({ok:true,value:self.PusulaICTPortfolio[shared?'run':'fixedGrid'](data,btc,cfg)});}catch(e){self.postMessage({ok:false,error:e.message||String(e)});}};
