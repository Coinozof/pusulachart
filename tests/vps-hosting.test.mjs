import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,readdir,rm} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {stageSite,publicFiles} from '../ops/vps/stage-site.mjs';
import {probeQuotes} from '../ops/vps/quote-preflight.mjs';
import {isSiteOrigin} from '../cloudflare/site-origin.mjs';
import account from '../cloudflare/accounts.mjs';
import workspace from '../cloudflare/workspace-sync.mjs';

const original='https://coinozof.github.io', next='https://pusula-stage.example.net';

test('origin change accepts only the existing origin and one exact HTTPS domain',async()=>{
  assert.equal(isSiteOrigin(original,original,next),true);
  assert.equal(isSiteOrigin(next,original,next),true);
  for(const wrong of [null,'*','null','http://pusula-stage.example.net',next+'/',
    next+'.attacker.example',next+'@attacker.example','https://1.2.3.4','https://site.example:444']){
    assert.equal(isSiteOrigin(wrong,original,next),false);
    if(wrong!==next+'.attacker.example') assert.equal(isSiteOrigin(wrong,original,wrong),false);
  }
  const vars={APP_ORIGIN:original,APP_EXTRA_ORIGIN:next};
  const a='https://account.example/v1/account/workspace';
  const w='https://workspace.example/v1/workspace/'+'a'.repeat(32);
  for (const [worker,url] of [[account,a],[workspace,w]]) {
    for (const origin of [original,next]){
      const r=await worker.fetch(new Request(url,{method:'OPTIONS',headers:{Origin:origin}}),vars);
      assert.equal(r.status,204);
      assert.equal(r.headers.get('Access-Control-Allow-Origin'),origin);
      assert.equal(r.headers.get('Vary'),'Origin');
    }
    assert.equal((await worker.fetch(new Request(url,{method:'OPTIONS',headers:{Origin:next+'.invalid'}}),vars)).status,403);
  }
  const r=await account.fetch(new Request(a,{method:'POST',headers:{Origin:next,'Content-Type':'application/json'},
    body:JSON.stringify({action:'workspaceGet',handle:'fixture'})}),vars);
  assert.equal(r.status,401);
});

test('VPS package includes only public runtime and PWA icons, without rewriting production HTML',async t=>{
  const temp=await mkdtemp(join(tmpdir(),'pusula-vps-'));
  t.after(()=>rm(temp,{recursive:true}));
  const root=fileURLToPath(new URL('../',import.meta.url)),out=join(temp,'public');
  const original=await readFile(join(root,'index.html'),'utf8');
  const {receipt}=await stageSite(root,out,next);
  const deployed=await readFile(join(out,'index.html'),'utf8');
  assert.equal(deployed.replace('\n<meta name="pusula-host-origin" content="'+next+'">',''),original);
  const icons=['icon-192.png','icon-512.png'];
  assert.deepEqual((await readdir(out)).sort(),[...publicFiles,...icons].sort());
  const hashes=JSON.parse(await readFile(receipt,'utf8'));
  for(const item of icons){
    const png=await readFile(join(out,item));const size=Number(item.match(/\d+/)[0]);
    assert.equal(png.readUInt32BE(16),size);assert.equal(png.readUInt32BE(20),size);
    assert.equal(createHash('sha256').update(png).digest('hex'),hashes[item]);
  }
  await assert.rejects(stageSite(root,out,next),{code:'EEXIST'});
  await assert.rejects(stageSite(root,join(temp,'unsafe'),'https://valid.example/"'),/exact HTTPS/);
});

test('quote preflight rejects old, missing or crossed USD-M quotes and stops after access denial',async()=>{
  let now=1_800_000_000_000, reads=0;
  const pause=async ms=>{now+=ms;};
  const quotes=()=>new Map(['BTCUSDT','ETHUSDT'].map(x=>[x,{bid:100,ask:101,t:now-20}]));
  const report=await probeQuotes({samples:3,read:async()=>({status:200,quotes:quotes()}),pause,clock:()=>now});
  assert.equal(report.ok,true);assert.equal(report.valid,3);
  const fail=await probeQuotes({samples:4,read:async()=>{++reads;return {status:403,quotes:new Map()};},pause,clock:()=>now});
  assert.equal(reads,1);assert.equal(fail.stop,'HTTP 403');assert.equal(fail.ok,false);
  const partial=await probeQuotes({samples:2,read:async()=>({status:200,quotes:new Map([
    ['BTCUSDT',{bid:101,ask:100,t:now-20}],['ETHUSDT',{bid:100,ask:101,t:now-5001}]
  ])}),pause,clock:()=>now});
  assert.equal(partial.valid,0);assert.equal(partial.ok,false);
});

test('isolated VPS run retains its first observation, has a hard deadline and does not retry a denial',async()=>{
  const {newRun,stepRun}=await import('../ops/vps/shadow-runner.mjs');
  const t=1_800_000_000_000;
  const row={id:'fixture',source:'ai_sim',status:'open',botTag:'AVWAP-3X',
    sym:'BTCUSDT.P',side:'SHORT',stop:102,target:93,recordSecret:'excluded'};
  const run=newRun([row],t);
  assert.equal(run.rows[0].recordSecret,undefined);
  assert.equal(stepRun(run,{status:403,quotes:new Map()},t+100).state,'source-denied');
  assert.equal(stepRun(run,null,run.until).state,'complete');
  const open=stepRun(run,{status:200,quotes:new Map([['BTCUSDT',{t:t+100,bid:99,ask:100}]])},t+100);
  const ended=stepRun(open,{status:200,quotes:new Map([['BTCUSDT',{t:t+46000,bid:102,ask:103}]])},t+46000);
  assert.equal(ended.state,'observed');
  assert.equal(ended.rows[0].first.quality,'gap');
  assert.equal(ended.rows[0].first.observed,103);
  assert.equal(row.status,'open');
});
