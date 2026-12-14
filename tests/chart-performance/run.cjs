const {spawn} = require('node:child_process');
const {mkdtempSync,rmSync,readFileSync} = require('node:fs');
const {tmpdir} = require('node:os');
const {createServer} = require('node:http');
const {resolve,join} = require('node:path');
const assert = require('node:assert/strict');
const profile=mkdtempSync(join(tmpdir(),'pusula-layout-'));
const chrome=spawn(process.env.CHROMIUM || 'chromium', [
  '--headless','--no-sandbox','--disable-gpu','--disable-background-networking','--no-first-run',
  '--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'
],{stdio:['ignore','ignore','pipe']});
const timeout=setTimeout(()=>{console.error('Chart benchmark timed out'); chrome.kill();process.exit(1);},240000);
const wake=ms=>new Promise(resolve=>setTimeout(resolve,ms));
(async()=>{
  const path=process.argv[2] ? resolve(process.argv[2]) : join(__dirname,'../../index.html');
  const seed=process.argv[4] ? readFileSync(resolve(process.argv[4]),'utf8')+'\n' : '';
  const mock=seed+readFileSync(join(__dirname,'feeds.js'),'utf8');
  const main=readFileSync(process.argv[3] ? resolve(process.argv[3]) : join(__dirname,'scenario.js'),'utf8');
  const source=readFileSync(path,'utf8');
  // Later builds append independent scripts after the chart's closure.
  const bridge=source.indexOf('window.__pcMobBridge = {');
  const end=bridge<0 ? source.indexOf('})();\n</script>\n</body>') : source.indexOf('\n})();',bridge);
  assert.ok(end>=0,'Chart scope missing. Cannot insert browser scenario.');
  const html=(source.slice(0,end)+'\n'+main+'\n'+source.slice(end))
    .replace('</head>',()=>'<script>'+mock+'</script></head>');
  const server=createServer((request,response)=>{
    if(!request.url.startsWith('/test?')) {response.writeHead(404).end();return;}
    response.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(html);
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let socket;
  try {
    const port=await new Promise(resolve=>{
      chrome.stderr.on('data',chunk=>{
        const address=String(chunk).match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/);
        if(address) resolve(address[1]);
      });
    });
    const targets=await fetch('http://127.0.0.1:'+port+'/json').then(response=>response.json());
    socket=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
    const pending = new Map();
    let id = 0;
    const cdp=(method,params={})=>new Promise((resolve,reject)=>{
      pending.set(++id,{resolve,reject});
      socket.send(JSON.stringify({id,method,params}));
    });
    socket.onmessage=event=>{
      const answer=JSON.parse(event.data);
      if(answer.method==='Runtime.exceptionThrown') console.error(answer.params.exceptionDetails.text,answer.params.exceptionDetails.exception?.description?.slice(0,300));
      const request=pending.get(answer.id);
      if(!request) return;
      pending.delete(answer.id);
      if(answer.error) request.reject(Error(answer.error.message));
      else request.resolve(answer.result);
    };
    await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
    await cdp('Network.enable');
    await cdp('Network.setBlockedURLs',{urls:['https://*']});
    await cdp('Runtime.enable');
    await cdp('Emulation.setCPUThrottlingRate',{rate:2});
    for(const [width,height] of (process.env.ONLY_320 ? [[320,640]] : [[1366,768],[390,844],[320,640]])){
      await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
      const url='http://127.0.0.1:'+server.address().port+'/test?width='+width+(process.env.FALLBACK ? '&fallback=1' : '');
      await cdp('Page.navigate',{url});
      let outcome;
      for(let tick=0;tick<600;tick++){
        await wake(100);
        try {
          const result=await cdp('Runtime.evaluate',{
            expression:'location.href==='+JSON.stringify(url)+' && document.documentElement?.dataset.perfResult',
            returnByValue:true
          });
          outcome=result.result.value;
          if(outcome) break;
        } catch (error) {
          if (!/navigated|context/i.test(error.message)) throw error;
        }
      }
      console.log(width,outcome);
      if(!outcome) console.log(await cdp('Runtime.evaluate',{expression:`[location.href,document.readyState,document.title,!!document.getElementById("indModal"),document.scripts.length,typeof testRows]`,returnByValue:true}));
      assert.match(outcome??'',/^PASS /);
    }
  } finally {
    clearTimeout(timeout);
    server.close();
    socket?.close();
    if (chrome.exitCode===null && chrome.signalCode===null) {
      chrome.kill();
      await new Promise(resolve=>chrome.once('exit',resolve));
    }
    rmSync(profile,{force:true,recursive:true,maxRetries:3,retryDelay:40});
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
