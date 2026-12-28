// Original public-source news collector; no WorldMonitor code, account data or trading decisions.
import {createHash} from 'node:crypto';
export const NEWS_SOURCES=[
 ['fed','Federal Reserve','USA','https://www.federalreserve.gov/feeds/press_all.xml','www.federalreserve.gov'],
 ['ecb','Avrupa Merkez Bankası','EUR','https://www.ecb.europa.eu/rss/press.html','www.ecb.europa.eu'],
 ['boj','Japonya Merkez Bankası','JPN','https://www.boj.or.jp/en/rss/whatsnew.xml','www.boj.or.jp'],
 ['boe','İngiltere Merkez Bankası','GBR','https://www.bankofengland.co.uk/rss/news','www.bankofengland.co.uk'],
 ['un','Birleşmiş Milletler','GLOBAL','https://press.un.org/en/rss.xml','www.un.org|press.un.org'],
 ['tcmb','Türkiye Cumhuriyet Merkez Bankası','TUR','https://tcmb.gov.tr/wps/wcm/connect/EN/TCMB%2BEN/Bottom%2BMenu/Other/RSS/Press%2BReleases','tcmb.gov.tr|www.tcmb.gov.tr'],
 ['fcdo','Birleşik Krallık Dışişleri','GBR','https://www.gov.uk/government/organisations/foreign-commonwealth-development-office.atom','www.gov.uk']
].map(([id,name,region,url,hosts])=>({id,name,region,url,hosts:hosts.split('|')}));
const clean=s=>String(s||'').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/&(?:amp|lt|gt|quot|apos|#\d+|#x[\da-f]+);/gi,e=>{const n=e[1]==='#'?(e[2].toLowerCase()==='x'?parseInt(e.slice(3,-1),16):Number(e.slice(2,-1))):null;return n!==null&&n>0&&n<=0x10ffff?String.fromCodePoint(n):({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'"})[e]||e}).replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim();
const val=(s,t)=>s.match(new RegExp('<'+t+'(?:\\s[^>]*)?>([\\s\\S]*?)<\\/'+t+'>','i'))?.[1]||'';
const critical=t=>/\b(?:monetary policy (?:decision|statement)|interest rate (?:decision|cut|increase|rise|hike)|fomc statement|bank rate|emergency (?:meeting|statement|measures)|ceasefire|cease-fire|sanctions|earthquake|tsunami)\b/i.test(t);
export function parseNews(xml,src,now){
 if(!/<(?:rss|feed)(?:\s|>)/i.test(xml))throw Error('RSS/Atom değil');
 const out=[];
 for(const match of xml.matchAll(/<(item|entry)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/gi)){
  const block=match[2],title=clean(val(block,'title')).slice(0,280);
  const raw=clean(val(block,'link')||block.match(/<link\b[^>]*?href=["']([^"']+)["']/i)?.[1]);
  const pub=clean(val(block,'pubDate')||val(block,'published')),stamp=src.id==='tcmb'?(clean(val(block,'updated'))||pub):(pub||clean(val(block,'updated')));
  const at=Date.parse(src.id==='tcmb'&&!/Z$|GMT|[+-]\d{2}:?\d{2}$/.test(stamp)?stamp+' GMT+0300':stamp);
  let url;try{url=new URL(raw);if(url.protocol==='http:')url.protocol='https:';if(url.protocol!=='https:'||url.username||url.password||!src.hosts.includes(url.hostname))continue;}catch{continue}
  if(!title||!Number.isFinite(at)||at>now+60000||url.href.length>1000)continue;
  const id=createHash('sha256').update(src.id+'\0'+url.href).digest('hex').slice(0,32);
  out.push({id,title,url:url.href,source:src.name,sourceId:src.id,region:src.region,at,timeKind:pub&&src.id!=='tcmb'?'published':'updated',important:critical(title),kind:'official'});
  if(out.length>=25)break;
 }
 if(!out.length)throw Error('Geçerli haber bulunamadı');
 return out;
}
async function boundedText(r){
 if(!r.body)throw Error('Boş kaynak');const rd=r.body.getReader(),chunks=[];let n=0;
 try{for(;;){const {value,done}=await rd.read();if(done)break;n+=value.length;if(n>500000)throw Error('Kaynak boyutu sınırı');chunks.push(value)}}finally{await rd.cancel().catch(()=>{})}
 return Buffer.concat(chunks).toString('utf8');
}
const regions=[...new Set(NEWS_SOURCES.map(x=>x.region))];
// One scheduled collection slot per day, 03:30 Europe/Istanbul (00:30 UTC).
const DAY=86400000,SLOT=30*60000;
export const dailyNewsSlot=now=>Math.floor((now-SLOT)/DAY);
export function normalizeNewsPrefs(x){if(!x||typeof x.enabled!=='boolean'||!Array.isArray(x.regions)||x.regions.some(r=>!regions.includes(r)))throw Error('Geçersiz haber tercihi');return {enabled:x.enabled,regions:[...new Set(x.regions)]};}
export class WorldNews{
 constructor(sql){this.sql=sql;this.sql.exec('CREATE TABLE IF NOT EXISTS world_news_pref (device TEXT PRIMARY KEY, prefs TEXT)');this.sql.exec('CREATE TABLE IF NOT EXISTS world_news_state (id TEXT PRIMARY KEY, data TEXT)');this.sql.exec('CREATE TABLE IF NOT EXISTS world_news_queue (id TEXT PRIMARY KEY, device TEXT, data TEXT, created INTEGER)')}
 one(q,...v){return [...this.sql.exec(q,...v)][0]}
 read(id){try{return JSON.parse(this.one('SELECT data FROM world_news_state WHERE id=?',id)?.data||'null')}catch{return null}}
 write(id,value){this.sql.exec('INSERT OR REPLACE INTO world_news_state VALUES (?,?)',id,JSON.stringify(value))}
 preferences(device,input){if(input){const pref=normalizeNewsPrefs(input);this.sql.exec('INSERT OR REPLACE INTO world_news_pref VALUES (?,?)',device,JSON.stringify(pref));if(!pref.enabled)this.sql.exec('DELETE FROM world_news_queue WHERE device=?',device);return pref;}return JSON.parse(this.one('SELECT prefs FROM world_news_pref WHERE device=?',device)?.prefs||'{"enabled":false,"regions":[]}')}
 remove(device){this.sql.exec('DELETE FROM world_news_pref WHERE device=?',device);this.sql.exec('DELETE FROM world_news_queue WHERE device=?',device)}
 snapshot(){const states=NEWS_SOURCES.map(s=>({s,state:this.read(s.id)||{}}));return {version:1,checkedAt:this.read('checked')||null,intervalSeconds:86400,articles:states.flatMap(({state})=>state.articles||[]).sort((a,b)=>b.at-a.at).slice(0,120),sources:states.map(({s,state})=>({id:s.id,name:s.name,region:s.region,url:s.url,status:state.status||'WAITING',checkedAt:state.checkedAt||null,receivedAt:state.receivedAt||null,error:state.error||null})),regions};}
 async refresh(now,fetcher=fetch){
  const checked=this.read('checked');
  if(checked&&dailyNewsSlot(now)<=dailyNewsSlot(checked))return;
  this.write('checked',now);
  const devices=[...this.sql.exec('SELECT p.device,p.prefs FROM world_news_pref p JOIN devices d ON d.id=p.device WHERE d.sub IS NOT NULL AND d.sub<>\'\'')].map(d=>({...d,prefs:JSON.parse(d.prefs)})).filter(d=>d.prefs.enabled);
  await Promise.all(NEWS_SOURCES.map(async s=>{
   const old=this.read(s.id)||{};let articles;
   try{const r=await fetcher(s.url,{redirect:'manual',headers:{'User-Agent':'PusulaChart public news research'},signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error('HTTP '+r.status);articles=parseNews(await boundedText(r),s,now)}
   catch(e){this.write(s.id,{...old,status:'UNAVAILABLE',checkedAt:now,error:String(e.message).slice(0,80)});return}
   const seen=new Set(old.seen||[]), fresh=articles.filter(a=>!seen.has(a.id));articles.forEach(a=>seen.add(a.id));
   // First successful fetch seeds quietly; no old headlines turned into push notifications.
   this.write(s.id,{articles,seen:[...seen].slice(-300),status:'RECEIVED',checkedAt:now,receivedAt:now});
   if(!old.receivedAt)return;
   for(const a of fresh.filter(a=>a.important&&now-a.at<=15*60000&&a.at<=now).slice(0,5)){
    for(const d of devices){if(d.prefs.regions.length&&!d.prefs.regions.includes(a.region))continue;
     this.sql.exec('INSERT OR IGNORE INTO world_news_queue VALUES (?,?,?,?)',a.id+':'+d.device,d.device,JSON.stringify(a),now);
    }
   }
  }));
 }
 async deliver(now,send){
  this.sql.exec('DELETE FROM world_news_queue WHERE created<?',now-15*60000);
  const rows=[...this.sql.exec('SELECT q.id,q.device,q.data,d.sub,p.prefs FROM world_news_queue q JOIN devices d ON d.id=q.device JOIN world_news_pref p ON p.device=q.device ORDER BY q.created LIMIT 15')];
  for(const row of rows){const a=JSON.parse(row.data),pref=JSON.parse(row.prefs);
   if(!pref.enabled||(pref.regions.length&&!pref.regions.includes(a.region))||!row.sub){this.sql.exec('DELETE FROM world_news_queue WHERE id=?',row.id);continue}
   try{const res=await send('push',row.sub,{}, {id:'news-'+a.id,eventId:'news-'+a.id,t:now,eventTime:now,mode:'news',title:'Son dakika · '+a.source,body:a.title,sound:true,newsUrl:a.url});
     if(res.ok||[400,404,410].includes(res.status))this.sql.exec('DELETE FROM world_news_queue WHERE id=?',row.id);
   }catch{}
  }
 }
}
