import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createECDH,randomBytes} from 'node:crypto';
import {Miniflare} from 'miniflare';
import {parseNews,NEWS_SOURCES,normalizeNewsPrefs,dailyNewsSlot} from './world-news.mjs';
const now=Date.now(), fed=NEWS_SOURCES[0];
const rss=(rows)=>'<rss><channel>'+rows.map(([title,url,t])=>'<item><title>'+title+'</title><link>'+url+'</link><pubDate>'+new Date(t).toUTCString()+'</pubDate></item>').join('')+'</channel></rss>';
test('official source parser rejects untrusted links and invalid/future timestamps',()=>{
 const a=parseNews(rss([['FOMC statement &amp; decision','https://www.federalreserve.gov/news/a',now],['fake','https://example.com/a',now],['future','https://www.federalreserve.gov/news/f',now+120000]]),fed,now);
 assert.equal(a.length,1);assert.equal(a[0].important,true);assert.match(a[0].title,/&/);
 assert.throws(()=>normalizeNewsPrefs({enabled:true,regions:['FAKE']}));
 assert.deepEqual(normalizeNewsPrefs({enabled:true,regions:['USA','EUR','GBR','JPN','GLOBAL']}),{enabled:true,regions:['USA','EUR','GBR','JPN','GLOBAL']});
});
test('daily news at 03:30 Istanbul, seed silent, region opt-in, dedup and failure retention',async()=>{
 const now=Date.UTC(2026,11,28,0,30),day=86400000;
 const code=randomBytes(32).toString('hex');let stage=0,fail=false, sent=[],sourceCalls=0;
 const mf=new Miniflare({modules:true,scriptPath:'dist/worker.js',compatibilityDate:'2026-03-01',compatibilityFlags:['nodejs_compat'],durableObjects:{ALARMS:{className:'AlarmStore',useSQLite:true}},bindings:{DEVICE_ENROLLMENT_KEY:code},outboundService:async req=>{
  const u=new URL(req.url);
  if(u.hostname==='fcm.googleapis.com'){sent.push(u.pathname.split('/').at(-1));return new Response(null,{status:201});}
  if(u.hostname==='www.federalreserve.gov'){
   sourceCalls++;if(fail)return new Response('',{status:503});
   return new Response(rss([['FOMC statement at startup','https://www.federalreserve.gov/news/old',now-1000],...(stage?[['FOMC statement new','https://www.federalreserve.gov/news/new',now+day]]:[])]));
  }
  return new Response('',{status:503});
 }});
 try{
  const {origin}=await mf.ready, worker=await mf.getWorker();
  const post=async(action,body,headers={},status=200)=>{const r=await fetch(origin+'/api/alert-push/'+action,{method:'POST',headers:{Origin:'https://coinozof.github.io','Content-Type':'application/json',...headers},body:JSON.stringify(body)});assert.equal(r.status,status);return r.json()};
  const enroll=async name=>{const e=createECDH('prime256v1'),sub={endpoint:'https://fcm.googleapis.com/fcm/send/'+name,keys:{p256dh:e.generateKeys().toString('base64url'),auth:randomBytes(16).toString('base64url')}};const x=await post('sync',{alarms:[],subscription:sub},{'X-Pusula-Enrollment':code});return {Authorization:'Bearer '+x.token}};
  const phone=await enroll('phone'),other=await enroll('other'),optout=await enroll('optout');
  await post('news-preferences',{enabled:true,regions:['USA']},phone);await post('news-preferences',{enabled:true,regions:['JPN']},other);await post('news-preferences',{enabled:false,regions:[]},optout);
  await post('news-preferences',{read:true},{},401);
  await worker.scheduled({scheduledTime:now});
  const get=async()=> (await fetch(origin+'/api/world-news')).json();
  assert.equal((await get()).articles.length,1);assert.equal((await get()).intervalSeconds,86400);assert.deepEqual(sent,[]);
  stage=1;await worker.scheduled({scheduledTime:now+180001});assert.equal(sourceCalls,1);assert.deepEqual(sent,[]);
  await worker.scheduled({scheduledTime:now+day-1000});assert.equal(sourceCalls,1);
  await worker.scheduled({scheduledTime:now+day+1000});
  assert.deepEqual(sent,['phone']);assert.equal((await get()).articles.length,2);
  await worker.scheduled({scheduledTime:now+day+360002});assert.deepEqual(sent,['phone']);assert.equal(sourceCalls,2);
  fail=true;await worker.scheduled({scheduledTime:now+day*2+1000});const x=await get();assert.equal(x.articles.length,2);assert.equal(x.sources.find(s=>s.id==='fed').status,'UNAVAILABLE');
  await post('news-preferences',{enabled:false,regions:[]},phone);
  assert.equal((await post('news-preferences',{read:true},phone)).enabled,false);
 }finally{await mf.dispose()}
});

test('03:30 TSİ slot starts at 00:30 UTC',()=>{const t=Date.UTC(2026,11,28,0,30);assert.equal(dailyNewsSlot(t),dailyNewsSlot(t-1)+1);assert.equal(dailyNewsSlot(t),dailyNewsSlot(t+86399999));});
