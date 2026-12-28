import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import webPush from 'web-push';
import { normalizeRules, matchPriceSample, ruleSignature } from './price-alerts.mjs';
import { SharedAlarms } from './shared-alarms.mjs';
import { closedCandles } from './indicator-alarms.mjs';
import { revCzfSignals,REV_VERSION } from './rev-czf-generated.mjs';
import { LiquidationMaps } from './liquidation-map.mjs';
import { WorldNews } from './world-news.mjs';

const origin = 'https://coinozof.github.io';
const prefix = '/api/alert-push/';
const newsPath='/api/world-news';
const liquidationMapPath = '/api/market/liquidation-map';
const digest = value => createHash('sha256').update(value).digest();
const ok = data => Response.json(data);
const fail = (error, status) => Response.json({error}, {status});
const store = env => env.ALARMS.get(env.ALARMS.idFromName('pusulachart'));
const actions = ['config','sync','remove','channels','telegram-link','test','deliver',
  'news-preferences','shared-list','shared-start','shared-invite','shared-join','shared-save','shared-leave'];
const discordHook = /^https:\/\/(?:discord|discordapp)\.com\/api\/webhooks\/\d{15,25}\/[A-Za-z0-9_-]{20,120}$/;
const stamp = time => new Date(time).toLocaleTimeString('tr-TR',{timeZone:'Europe/Istanbul',hour:'2-digit',minute:'2-digit'});
const post = (url, body) => fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),redirect:'manual',signal:AbortSignal.timeout(5000)});
const chat = m => '🔔 ' + m.title + '\n' + m.body + '\n' + stamp(m.t ?? m.time ?? m.eventTime ?? Date.now()) + ' (TSİ)';
const channelList = (sub, ch, env) => ({push:!!sub, telegram:!!(ch.tg && env.TELEGRAM_BOT_TOKEN), discord:!!ch.dc});
// A trusted profile session can enroll a device without sharing the administrator code.
 // Credentials are validated only by the existing account Worker through a fixed service binding.
async function verifiedAlarmAccount(env,proof) {
  if (!env.ACCOUNT_AUTH || typeof proof?.handle!=='string' || !/^[a-z][a-z0-9_]{3,29}$/.test(proof.handle) ||
      typeof proof?.token!=='string' || !/^[0-9a-f]{64}$/.test(proof.token)) return null;
  try {
    const response=await env.ACCOUNT_AUTH.fetch('https://pusula-hesap.coinozof.workers.dev/v1/account',{
      method:'POST',headers:{'Content-Type':'application/json',Origin:origin,Authorization:'Bearer '+proof.token},
      body:JSON.stringify({action:'session',handle:proof.handle}),signal:AbortSignal.timeout(8000)});
    if(!response.ok)return null;
    const data=await response.json();
    return data.account?.handle===proof.handle && /^[0-9a-f]{32}$/.test(data.account.id)
      ? digest('pusula-alarm-account:'+data.account.id).toString('hex') : null;
  }catch{return null;}
}
const configuredAlarmEmail = env => Boolean(env.RESEND_API_KEY && /^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/.test(env.ALARM_EMAIL_FROM || '') && /^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/.test(env.ALARM_EMAIL_TO || ''));
const spotPriceEndpoints = [
  'https://data-api.binance.vision/api/v3/ticker/price',
  'https://api-gcp.binance.com/api/v3/ticker/price'
];

async function readMarketPrices(symbols) {
  const spot=new Set([...symbols].filter(s=>!s.endsWith('.P')));
  const futures=new Set([...symbols].filter(s=>s.endsWith('.P')));
  const prices=new Map();
  const groups=[[spot,spotPriceEndpoints,false],[futures,['https://fapi.binance.com/fapi/v1/ticker/price','https://www.binance.com/fapi/v1/ticker/price'],true]];
  await Promise.all(groups.map(async ([wanted,endpoints,usdm])=>{
    if(!wanted.size)return;
  const failures = [];
  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint,{signal:AbortSignal.timeout(5000)});
      if (!response.ok) { failures.push('HTTP '+response.status); if(usdm&&response.status<500)break;continue; }
      const rows = await response.json();
      if (!Array.isArray(rows)) { failures.push('geçersiz yanıt'); continue; }
      let found=0;
      for (const row of rows) {
        const price = Number(row?.price), symbol=row?.symbol+(usdm?'.P':'');
        if (wanted.has(symbol) && Number.isFinite(price) && price > 0) {prices.set(symbol,price);found++;}
      }
      if(found) return;
      failures.push('sembol fiyatı yok');
    } catch (error) { failures.push(error.name); }
  }
  }));
  if(!prices.size)throw Error('Binance fiyat kontrolü başarısız.');
  return prices;
}

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    const liquidationMap=path===liquidationMapPath,news=path===newsPath;
    if (!liquidationMap && !news && !actions.some(action => path === prefix + action)) return fail('Bulunamadı.',404);
    const client = request.headers.get('Origin');
    if (client !== origin && (client || request.method !== 'GET')) return fail('Geçersiz kaynak.',403);
    let response;
    if (request.method === 'OPTIONS') response = new Response(null,{status:204});
    else if (request.method !== (liquidationMap || news || path === prefix+'config' ? 'GET' : 'POST')) response = fail('Geçersiz yöntem.',405);
    else response = await store(env).fetch(request);
    const headers = new Headers(response.headers);
    headers.set('Access-Control-Allow-Origin',origin);
    headers.set('Access-Control-Allow-Headers','Content-Type, Authorization, X-Pusula-Enrollment');
    headers.set('Access-Control-Allow-Methods','GET, POST, OPTIONS');
    headers.set('Cache-Control','no-store');
    return new Response(response.body,{status:response.status, headers});
  },
  async scheduled(controller,env) {
    const time=Number.isSafeInteger(controller.scheduledTime)?controller.scheduledTime:Date.now();
    const [response]=await Promise.all([store(env).fetch('https://internal/tick?time='+time,{method:'POST'}),
      store(env).fetch('https://internal/news-tick?time='+time,{method:'POST'}).catch(e=>console.error('News tick',e.name))]);
    if (!response.ok) throw new Error('Alarm denetimi başarısız.');
  }
};

function subscription(value) {
  const url = new URL(value.endpoint);
  if (url.protocol !== 'https:' || url.port || url.username || url.password || url.hash ||
      !/^(?:fcm\.googleapis\.com|(?:[a-z0-9-]+\.)*push\.services\.mozilla\.com|(?:[a-z0-9-]+\.)*push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com)$/.test(url.hostname) ||
      url.href.length > 2000 || !/^[A-Za-z0-9_-]{87}$/.test(value.keys?.p256dh) ||
      !/^[A-Za-z0-9_-]{22}$/.test(value.keys?.auth)) throw Error();
  return {endpoint:url.href, keys:{auth:value.keys.auth,p256dh:value.keys.p256dh}};
}

export class AlarmStore {
  constructor(ctx, env) {
    this.env = env;
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS devices (id TEXT PRIMARY KEY, sub TEXT, rules TEXT, state TEXT)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS settings (id TEXT PRIMARY KEY, value TEXT)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS links (code TEXT PRIMARY KEY, device TEXT, expires INTEGER)');
    try { this.sql.exec('ALTER TABLE devices ADD COLUMN ch TEXT'); } catch { /* column exists */ }
    const saved = [...this.sql.exec("SELECT value FROM settings WHERE id='vapid'")][0];
    this.keys = saved ? JSON.parse(saved.value) : webPush.generateVAPIDKeys();
    if (!saved) this.sql.exec("INSERT INTO settings VALUES ('vapid',?)",JSON.stringify(this.keys));
    this.shared = new SharedAlarms(ctx.storage);
    this.liquidationMaps = new LiquidationMaps(ctx.storage,env);
    this.worldNews=new WorldNews(this.sql);
  }
  async fetch(req) {
    const url=new URL(req.url);
    const path=url.pathname;
    if(path===newsPath)return ok(this.worldNews.snapshot());
    if(path==='/news-tick'){
      const time=Number(url.searchParams.get('time'))||Date.now();
      this.newsRunning ||= (async()=>{await this.worldNews.refresh(time);await this.worldNews.deliver(time,(...args)=>this.send(...args));})().finally(()=>{this.newsRunning=null;});
      await this.newsRunning;return ok({});
    }
    if (path===liquidationMapPath) return this.liquidationMaps.get(url.searchParams.get('coin'));
    if (path === '/tick') {
      const time=Number(url.searchParams.get('time'))||Date.now();
      this.running ||= this.tick(time).finally(() => { this.running = null; });
      await this.running;
      return ok({});
    }
    const health = [...this.sql.exec("SELECT value FROM settings WHERE id='tick'")][0];
    const feedOnline = Date.now() - Number(health?.value) < 150000;
    if (path.endsWith('/config') && ['rev-spot','rev-usdm'].includes(url.searchParams.get('probe'))) {
      // Fixed, public market probe, no account data and at most one run per five minutes.
      const market=url.searchParams.get('probe')==='rev-spot'?'spot':'usdm', symbol=market==='spot'?'BTCUSDT':'BTCUSDT.P', cacheKey='rev-'+market+'-health';
      const cached=[...this.sql.exec('SELECT value FROM settings WHERE id=?',cacheKey)][0];
      const previous=cached?JSON.parse(cached.value):null;
      if(previous && Date.now()-previous.at<300_000)return ok(previous);
      this.revProbes ||= {};
      this.revProbes[market] ||= (async()=>{
        const now=Date.now();
        const result={at:now,version:REV_VERSION,priceAvailable:false,candleCount:0,calculated:false};
        try{const prices=await readMarketPrices(new Set([symbol]));result.priceAvailable=prices.has(symbol);}catch{}
        try{
          const candles=await closedCandles(symbol,'30d',now,market);
          result.candleCount=candles.length;
          result.lastCloseTime=candles.at(-1)?.closeTime||null;
          if(candles.length>=500&&now-result.lastCloseTime<=1800000+60000){
            const signals=revCzfSignals(candles,{},'30',symbol);result.calculated=signals.length===candles.length;
          }
        }catch{}
        this.sql.exec("INSERT OR REPLACE INTO settings VALUES (?,?)",cacheKey,JSON.stringify(result));
        return result;
      })().finally(()=>{delete this.revProbes[market];});
      return ok(await this.revProbes[market]);
    }
    if (path.endsWith('/config')) return ok({publicKey:this.keys.publicKey,enrollmentRequired:true,accountEnrollment:!!this.env.ACCOUNT_AUTH,feedOnline,telegram:!!this.env.TELEGRAM_BOT_TOKEN,
      sharedAlarms:true,routedAlarms:true,serverIndicatorAlarms:true,serverRevCzfAlarms:REV_VERSION,serverUsdmAlarms:true,serverPriceCloseAlarms:true,deliveryHistory:true,lockScreenTest:true});
    const bearer = req.headers.get('Authorization');
    const token = bearer?.match(/^Bearer ([0-9a-f]{64})$/)?.[1];
    if (bearer && !token) return fail('Geçersiz cihaz anahtarı.',401);
    const id = digest(token || randomBytes(32)).toString('hex');
    const action = path.slice(prefix.length);
    if(action==='news-preferences'){
      const device=token&&[...this.sql.exec('SELECT sub FROM devices WHERE id=?',id)][0];
      if(!device)return fail('Önce cihaz bildirimini bağla.',401);
      try{
        const rd=req.body?.getReader();if(!rd)return fail('Haber tercihi gerekli.',400);let size=0;const chunks=[];for(;;){const {value,done}=await rd.read();if(done)break;size+=value.length;if(size>1024){await rd.cancel();return fail('İstek çok büyük.',413)}chunks.push(value)}
        const input=JSON.parse(Buffer.concat(chunks).toString());
        if(input?.enabled&&!device.sub)return fail('Bu cihazın push bildirimi bağlı değil.',409);
        return ok(this.worldNews.preferences(id,input?.read===true?null:input));
      }catch{return fail('Haber tercihi geçersiz.',400);}
    }
    if (action.startsWith('shared-')) {
      if (!token) return fail('Cihaz anahtarı gerekli.',401);
      return this.shared.route(action,id,req);
    }
    if (path.endsWith('/remove')) {
      if (!token) return fail('Cihaz anahtarı gerekli.',401);
      const detached = this.shared.storage.transactionSync(()=>{
        const alarms = this.shared.leave(id);
        this.worldNews.remove(id);
        this.sql.exec('DELETE FROM devices WHERE id=?',id);
        this.sql.exec('DELETE FROM alarm_indicator_delivery WHERE device=?',id);
        this.sql.exec('DELETE FROM settings WHERE id=?','relay:'+id);
        this.sql.exec('DELETE FROM alarm_events WHERE group_id=?',this.shared.privateScope(id));
        this.sql.exec('DELETE FROM alarm_delivery_status WHERE scope=?',this.shared.privateScope(id));
        return alarms;
      });
      return ok({detached});
    }
    if (/\/(channels|telegram-link|test|deliver)$/.test(path)) return this.channelAction(path.split('/').pop(), token, id, req);
    const old = [...this.sql.exec('SELECT * FROM devices WHERE id=?',id)][0];
    let rules, sub, deviceKind, accountProof;
    try {
      const reader = req.body.getReader(), chunks = [];
      let size = 0;
      for (;;) {
        const {value,done} = await reader.read();
        if (done) break;
        if ((size += value.length) > 40000) { await reader.cancel(); return fail('İstek çok büyük.',413); }
        chunks.push(value);
      }
      const input = JSON.parse(Buffer.concat(chunks).toString());
      accountProof=input.account;
      deviceKind = ['phone','desktop'].includes(input.deviceKind) ? input.deviceKind : null;
      rules = this.shared.excludeLegacy(id,normalizeRules(input.alarms));
      sub = input.subscription ? JSON.stringify(subscription(input.subscription)) : old?.sub || '';
    } catch { return fail('Abonelik veya alarm geçersiz.',400); }
    if (token && !old) return fail('Aboneliği yeniden etkinleştir.',410);
    const accountKey=accountProof ? await verifiedAlarmAccount(this.env,accountProof) : null;
    if(accountProof&&!accountKey)return fail('Profil oturumu doğrulanamadı. Yeniden giriş yap.',401);
    if (!token && !accountKey && (!this.env.DEVICE_ENROLLMENT_KEY || this.env.DEVICE_ENROLLMENT_KEY.length < 32 ||
      !timingSafeEqual(digest(req.headers.get('X-Pusula-Enrollment') || ''),digest(this.env.DEVICE_ENROLLMENT_KEY))))
      return fail('Cihaz kayıt kodu geçersiz.',401);
    if (!old && [...this.sql.exec('SELECT count(*) AS n FROM devices')][0].n >= 50) return fail('Cihaz sınırı doldu.',429);
    const issued = token || randomBytes(32).toString('hex');
    const previous = JSON.parse(old?.state || '{}'), state = {};
    for (const r of rules) state[r.id] = previous[r.id]?.sig === ruleSignature(r) ? previous[r.id] : {sig:ruleSignature(r)};
    const serialized = JSON.stringify(rules);
    const deviceId=digest(issued).toString('hex');
    const ch=JSON.parse(old?.ch || '{}');
    const kindChanged=Boolean(deviceKind && ch.deviceKind!==deviceKind);
    if (kindChanged) ch.deviceKind=deviceKind;
    // Validate membership before persisting any device; never merge unrelated legacy groups.
    let accountGroup=null;
    if(accountKey) {
      const existingGroup=this.shared.group(deviceId), mapped=this.shared.one('SELECT group_id FROM alarm_account_groups WHERE account_key=?',accountKey)?.group_id;
      const owner=existingGroup&&this.shared.one('SELECT account_key FROM alarm_account_groups WHERE group_id=?',existingGroup)?.account_key;
      if(owner&&owner!==accountKey || existingGroup&&mapped&&existingGroup!==mapped)
        return fail('Bu cihaz farklı bir alarm grubuna bağlı. Alarm Merkezi’nde mevcut bağlantıyı kontrol et.',409);
      accountGroup=mapped||existingGroup||randomBytes(16).toString('hex');
      if(!existingGroup&&this.shared.members(accountGroup).length>=8)return fail('Profilde en fazla 8 alarm cihazı bağlanabilir.',409);
    }
    this.shared.storage.transactionSync(()=>{
      if (!old || old.sub !== sub || old.rules !== serialized || kindChanged)
        this.sql.exec('INSERT OR REPLACE INTO devices (id,sub,rules,state,ch) VALUES(?,?,?,?,?)',deviceId,sub,serialized,JSON.stringify(state),JSON.stringify(ch));
      if(accountGroup) {
        this.sql.exec('INSERT OR IGNORE INTO alarm_account_groups VALUES(?,?)',accountKey,accountGroup);
        this.sql.exec('INSERT OR IGNORE INTO alarm_members VALUES(?,?)',deviceId,accountGroup);
        this.shared.removeLegacy(deviceId);
      }
    });
    return ok({token:issued,count:rules.length,feedOnline,accountLinked:!!accountGroup,group:this.shared.group(deviceId)||null,channels:this.deviceChannels({id:deviceId,sub},ch),completed:rules.filter(r => r.trigger === 'once' && state[r.id].last).map(r => r.id)});
  }
  kinds(sub, ch) { return [sub && 'push', ch.tg && this.env.TELEGRAM_BOT_TOKEN && 'tg', ch.dc && 'dc'].filter(Boolean); }
  send(kind, sub, ch, m) {
    if (kind === 'push') {
      const payload = {id:m.id,title:m.title,body:m.body,symbol:m.symbol,price:m.price,sound:m.sound,once:m.once,
        eventId:m.eventId,eventTime:m.eventTime,t:m.t,mode:m.mode,tf:m.tf,shared:m.shared,tone:m.tone,duration:m.duration,pop:m.pop,group:m.group,newsUrl:m.newsUrl};
      const details = webPush.generateRequestDetails(JSON.parse(sub),JSON.stringify(payload),{TTL:3600,urgency:'high',vapidDetails:{...this.keys,subject:'https://coinozof.github.io/pusulachart/'}});
      const headers = new Headers(details.headers);
      headers.delete('Content-Length');
      return fetch(details.endpoint,{method:'POST',headers,body:details.body,redirect:'manual',signal:AbortSignal.timeout(5000)});
    }
    if (kind === 'tg') return this.env.TELEGRAM_BOT_TOKEN
      ? post('https://api.telegram.org/bot'+this.env.TELEGRAM_BOT_TOKEN+'/sendMessage',{chat_id:ch.tg,text:chat(m),disable_notification:m.sound === false})
      : Promise.resolve(new Response(null,{status:422}));
    if (kind==='email') return configuredAlarmEmail(this.env)
      ? fetch('https://api.resend.com/emails',{method:'POST',redirect:'error',signal:AbortSignal.timeout(5000),
        headers:{'Content-Type':'application/json',Authorization:'Bearer '+this.env.RESEND_API_KEY},
        body:JSON.stringify({from:this.env.ALARM_EMAIL_FROM,to:[this.env.ALARM_EMAIL_TO],subject:m.title,text:chat(m)})})
      : Promise.resolve(new Response(null,{status:422}));
    return post(ch.dc,{content:chat(m)});
  }
  deviceChannels(dev,ch) {
    const existing = channelList(dev.sub,ch,this.env);
    const email = configuredAlarmEmail(this.env);
    if (!ch.deviceKind && !email) return existing;
    const group = this.shared.group(dev.id);
    const members = group ? this.shared.members(group) : [dev];
    const types = new Set(members.filter(member=>member.sub).map(member=>{
      if (member.id===dev.id) return ch.deviceKind;
      const row=[...this.sql.exec('SELECT ch FROM devices WHERE id=?',member.id)][0];
      return JSON.parse(row?.ch || '{}').deviceKind;
    }));
    return {...existing,phone:types.has('phone'),desktop:types.has('desktop'),email};
  }
  async routeIndicatorDelivery(dev,ch,req) {
    let payload;
    try {
      const reader=req.body.getReader(), chunks=[];
      let size=0;
      for (;;) {
        const {done,value}=await reader.read();
        if (done) break;
        size+=value.length;
        if (size>7500) {await reader.cancel();return fail('Bildirim isteği çok büyük.',413);}
        chunks.push(value);
      }
      payload=JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch { return fail('Bildirim verisi geçersiz.',400); }
    const {alarmId,title,body,symbol,tf,channels,eventTime} = payload ?? {};
    const now=Date.now();
    if (!/^al_[a-z0-9_]{1,60}$/i.test(alarmId || '') || typeof title!=='string' || !title.trim() || title.length>100 ||
        typeof body!=='string' || !body.trim() || body.length>1250 || !/^[A-Z0-9._=^:/-]{1,35}$/i.test(symbol || '') ||
        typeof tf!=='string' || !/^\d{1,2}[dsGHA]$/.test(tf) || !Number.isFinite(eventTime) || Math.abs(now-eventTime)>120000 ||
        !Array.isArray(channels) || !channels.length || channels.length>5 ||
        channels.some(channel=>!['phone','desktop','telegram','discord','email'].includes(channel))) return fail('Bildirim verisi geçersiz.',400);
    const requested=new Set(channels), deliveries=[];
    if (requested.has('telegram') && ch.tg && this.env.TELEGRAM_BOT_TOKEN) deliveries.push({kind:'tg',sub:null,ch});
    if (requested.has('discord') && ch.dc) deliveries.push({kind:'dc',sub:null,ch});
    if (requested.has('email') && configuredAlarmEmail(this.env)) deliveries.push({kind:'email',sub:null,ch});
    const group=this.shared.group(dev.id);
    if (group && (requested.has('phone') || requested.has('desktop'))) {
      for (const member of this.shared.members(group)) {
        if (member.id===dev.id || !member.sub) continue;
        const row=[...this.sql.exec('SELECT ch FROM devices WHERE id=?',member.id)][0];
        const linked=JSON.parse(row?.ch || '{}');
        if (requested.has(linked.deviceKind)) deliveries.push({kind:'push',sub:member.sub,ch:linked});
      }
    }
    if (!deliveries.length) return fail('Seçilen bildirim kanalı bağlı değil.',409);
    const relayKey='relay:'+dev.id, minute=Math.floor(now/60000);
    const recent=JSON.parse([...this.sql.exec('SELECT value FROM settings WHERE id=?',relayKey)][0]?.value || '{}');
    const events=recent.minute===minute ? recent.events || [] : [];
    const eventId=typeof payload.eventId==='string'&&payload.eventId.length>0&&payload.eventId.length<=512?payload.eventId:alarmId+':'+eventTime;
    const groupName=['price','drawing','indicator','bot','radar'].includes(payload.group)?payload.group:(alarmId.startsWith('al_radar_')?'bot':'indicator');
    if (events.includes(eventId)) return ok({sent:0,failed:0,duplicate:true});
    if (events.length>=12) return fail('Bildirim gönderim sınırına ulaşıldı.',429);
    this.sql.exec('INSERT OR REPLACE INTO settings VALUES (?,?)',relayKey,JSON.stringify({minute,events:[...events,eventId]}));
    const message={id:alarmId,title,body,symbol,price:Number.isFinite(payload.price)?payload.price:0,
      sound:payload.sound===true,once:false,time:eventTime,eventTime,tf,eventId,group:groupName};
    const results=await Promise.allSettled(deliveries.map(delivery=>this.send(delivery.kind,delivery.sub,delivery.ch,message)));
    const sent=results.filter(result=>result.status==='fulfilled' && result.value.ok).length;
    return ok({sent,failed:results.length-sent});
  }

  async channelAction(action, token, id, req) {
    if (!token) return fail('Cihaz anahtarı gerekli.',401);
    const dev = [...this.sql.exec('SELECT * FROM devices WHERE id=?',id)][0];
    if (!dev) return fail('Aboneliği yeniden etkinleştir.',410);
    const ch = JSON.parse(dev.ch || '{}');
    if (action === 'deliver') return this.routeIndicatorDelivery(dev,ch,req);
    if (action === 'test') {
      const input=await req.json().catch(()=>null);
      if (input?.lockScreen===true) return this.scheduleLockTest(dev);
      const kinds = this.kinds(dev.sub,ch);
      if (!kinds.length) return fail('Bildirim kanalı bağlı değil.',409);
      const m = {id:'test',title:'PusulaChart test',body:'Alarm sunucusu bu cihaza ulaşabiliyor.',symbol:'',price:0,sound:true,once:false,time:Date.now()};
      const results = await Promise.all(kinds.map(kind => this.send(kind,dev.sub,ch,m).then(res => [kind,res.ok], () => [kind,false])));
      return ok({results:Object.fromEntries(results)});
    }
    if (action === 'telegram-link') {
      if (!this.env.TELEGRAM_BOT_TOKEN) return fail('Alarm sunucusunda Telegram botu kurulu değil.',501);
      const saved = [...this.sql.exec("SELECT value FROM settings WHERE id='tgbot'")][0];
      let bot = saved?.value;
      if (!bot) {
        bot = (await (await fetch('https://api.telegram.org/bot'+this.env.TELEGRAM_BOT_TOKEN+'/getMe',{signal:AbortSignal.timeout(5000)})).json().catch(() => ({}))).result?.username;
        if (!bot) return fail('Telegram botuna ulaşılamadı.',502);
        this.sql.exec("INSERT OR REPLACE INTO settings VALUES ('tgbot',?)",bot);
      }
      const code = randomBytes(12).toString('hex');
      this.sql.exec('DELETE FROM links WHERE device=?',id);
      this.sql.exec('INSERT INTO links VALUES(?,?,?)',code,id,Date.now() + 600000);
      return ok({url:'https://t.me/' + bot + '?start=' + code});
    }
    let input = {};
    try { input = await req.json(); } catch { return fail('İstek geçersiz.',400); }
    if (input.telegram === false) delete ch.tg;
    if ('discord' in input) {
      if (!input.discord) delete ch.dc;
      else if (typeof input.discord === 'string' && discordHook.test(input.discord)) ch.dc = input.discord;
      else return fail('Geçersiz Discord webhook adresi.',400);
    }
    this.sql.exec('UPDATE devices SET ch=? WHERE id=?',JSON.stringify(ch),id);
    return ok({channels:this.deviceChannels(dev,ch)});
  }
  async telegramPoll() {
    const bot = this.env.TELEGRAM_BOT_TOKEN, now = Date.now();
    if (!bot) return;
    this.sql.exec('DELETE FROM links WHERE expires < ?',now);
    if (![...this.sql.exec('SELECT 1 FROM links LIMIT 1')].length) return;
    const offset = Number([...this.sql.exec("SELECT value FROM settings WHERE id='tgoffset'")][0]?.value || 0);
    const response = await fetch('https://api.telegram.org/bot' + bot + '/getUpdates?timeout=0&limit=50' + (offset ? '&offset=' + offset : ''),{signal:AbortSignal.timeout(8000)});
    if (!response.ok) return;
    for (const update of (await response.json()).result || []) {
      this.sql.exec("INSERT OR REPLACE INTO settings VALUES ('tgoffset',?)",String(update.update_id + 1));
      const message = update.message, code = message?.text?.match(/^\/start ([A-Za-z0-9]{10,32})$/)?.[1];
      if (!code || message.chat?.type !== 'private') continue;
      const link = [...this.sql.exec('SELECT device FROM links WHERE code=? AND expires>=?',code,now)][0];
      const dev = link && [...this.sql.exec('SELECT ch FROM devices WHERE id=?',link.device)][0];
      if (!dev) continue;
      this.sql.exec('UPDATE devices SET ch=? WHERE id=?',JSON.stringify({...JSON.parse(dev.ch || '{}'),tg:message.chat.id}),link.device);
      this.sql.exec('DELETE FROM links WHERE code=?',code);
      await post('https://api.telegram.org/bot' + bot + '/sendMessage',{chat_id:message.chat.id,text:'✅ PusulaChart alarmları bu sohbete gelecek.'}).catch(() => {});
    }
  }
  scheduleLockTest(device) {
    if (!device.sub) return fail('Bu cihazda önce arka plan bildirimini aç.',409);
    const now=Date.now(), due=now+45_000, scope=this.shared.privateScope(device.id);
    return this.shared.storage.transactionSync(()=>{
      const pending=this.shared.one("SELECT next_at FROM alarm_indicator_delivery WHERE device=? AND event LIKE 'lock-test:%' LIMIT 1",device.id);
      if (pending) return ok({scheduledAt:pending.next_at});
      const eventId='lock-test:'+now;
      const message={id:'lock-test',eventId,eventTime:due,t:now,time:due,title:'PusulaChart kilit ekranı testi',
        body:'Bu bildirim sunucudan gönderildi.',symbol:'',sym:'',sound:true,once:false,shared:false,mode:'test'};
      this.shared.recordEvent(scope,eventId,now,JSON.stringify(message));
      this.shared.indicators.queue(scope,device.id,'push',message,now,due);
      return ok({scheduledAt:due});
    });
  }
  async tick(now) {
    const indicators=this.shared.indicators;
    try {
      await this.tickPrices(now);
    } finally {
      try { await indicators.sample(now); }
      finally { await indicators.deliver((channel,sub,ch,message)=>this.send(channel,sub,ch,message),now); }
    }
  }
  async tickPrices(now) {
    this.sql.exec("INSERT OR REPLACE INTO settings VALUES ('alarm-cron',?)",String(now));
    await this.telegramPoll().catch(error => console.error('Telegram bağlantı denetimi başarısız.',error.name));
    const sendShared = (sub,message)=>this.send('push',sub,{},message);
    const active = () => [...this.sql.exec('SELECT * FROM devices')].map(row => ({...row,rules:JSON.parse(row.rules),state:JSON.parse(row.state)}));
    const needed = (r,s) => (!r.expires || r.expires > now) && !(r.trigger === 'once' && s?.last);
    const symbols = new Set(active().flatMap(d => d.rules.filter(r => needed(r,d.state[r.id])).map(r => r.symbol)));
    for (const symbol of this.shared.symbols(now)) symbols.add(symbol);
    if (!symbols.size) return this.shared.deliver(sendShared,now);
    let prices;
    try {
      prices = await readMarketPrices(symbols);
    } catch (error) {
      await this.shared.deliver(sendShared,now);
      throw error;
    }
    this.sql.exec("INSERT OR REPLACE INTO settings VALUES ('tick',?)",String(now));
    this.shared.sample(prices,now);
    await this.shared.deliver(sendShared,now);
    for (const d of active()) {
      let dirty = false;
      for (const r of d.rules) {
        const s = d.state[r.id] ||= {sig:ruleSignature(r)};
        const price = prices.get(r.symbol);
        if (!needed(r,s) || !Number.isFinite(price) || price <= 0) continue;
        if (s.pending && s.pending.time+3_600_000<=now) {
          const eventId=r.id+':'+s.pending.time;
          for (const kind of this.kinds(d.sub,JSON.parse(d.ch || '{}')).filter(kind=>!s.sent?.[kind]))
            this.shared.trackDelivery(this.shared.privateScope(d.id),d.id,eventId,kind,'expired',now);
          s.last=s.pending.time;
          delete s.pending; delete s.sent;
        }
        if (!s.pending && matchPriceSample(r,s,price,now)) s.pending = {price,time:now};
        s.price = price; s.sample = now; dirty = true;
      }
      if (dirty) this.sql.exec('UPDATE devices SET state=? WHERE id=?',JSON.stringify(d.state),d.id);
    }
    // Keep a durable pending event until the push provider accepts it.
    const pending = active().flatMap(d => d.rules.filter(r => d.state[r.id]?.pending && needed(r,d.state[r.id])).map(r => ({d,r})));
    pending.sort((a,b) => (a.d.state[a.r.id].attempt || 0) - (b.d.state[b.r.id].attempt || 0));
    for (const {d,r} of pending.slice(0,35)) {
      const current = () => [...this.sql.exec('SELECT state,sub,ch FROM devices WHERE id=?',d.id)][0];
      const row = current(), state = JSON.parse(row?.state || '{}'), s = state[r.id];
      if (s?.sig !== ruleSignature(r) || !s.pending || row.sub !== d.sub) continue;
      const {price,time} = s.pending, ch = JSON.parse(row.ch || '{}');
      const kinds = this.kinds(row.sub,ch).filter(kind => !s.sent?.[kind]);
      s.attempt = now;
      this.sql.exec('UPDATE devices SET state=? WHERE id=?',JSON.stringify(state),d.id);
      const scope=this.shared.privateScope(d.id), eventId=r.id+':'+time;
      const message = {id:r.id,eventId,eventTime:time,t:time,title:r.name,body:r.symbol+' · Fiyat '+price+' · '+stamp(time),
        symbol:r.symbol,sym:r.symbol,price,sound:r.sound,once:r.trigger==='once',time,mode:'sample'};
      this.shared.recordEvent(scope,eventId,time,JSON.stringify(message));
      for (const kind of kinds) this.shared.trackDelivery(scope,d.id,eventId,kind,'pending',now,true);
      const results = await Promise.all(kinds.map(kind => this.send(kind,row.sub,ch,message).then(res => [kind,res.status], error => { console.error('Bildirim gönderilemedi.',kind,error.name); return [kind,0]; })));
      const latest = current();
      if (!latest || latest.sub !== row.sub) continue;
      const after = JSON.parse(latest.state), mine = after[r.id];
      if (mine?.sig !== s.sig || mine?.pending?.time !== time) continue;
      let sub = latest.sub;
      const channels = JSON.parse(latest.ch || '{}');
      mine.sent = {...mine.sent};
      for (const [kind,status] of results) {
        const accepted=status>=200&&status<300, terminal=[400,401,403,404,410,422].includes(status);
        this.shared.trackDelivery(scope,d.id,eventId,kind,accepted?'accepted':terminal?'failed':'retry',now);
        if (accepted || terminal) mine.sent[kind] = 1;
        if (kind === 'push' && [404,410].includes(status)) sub = '';
        if (kind === 'tg' && [400,403].includes(status)) delete channels.tg;
        if (kind === 'dc' && [401,403,404].includes(status)) delete channels.dc;
      }
      if (!sub && !channels.tg && !channels.dc && !this.shared.group(d.id)) { this.sql.exec('DELETE FROM devices WHERE id=?',d.id); continue; }
      if (this.kinds(sub,channels).every(kind => mine.sent[kind])) { delete mine.pending; delete mine.sent; mine.last = time; }
      this.sql.exec('UPDATE devices SET state=?,sub=?,ch=? WHERE id=?',JSON.stringify(after),sub,JSON.stringify(channels),d.id);
    }
  }
}
