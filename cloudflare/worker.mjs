import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import webPush from 'web-push';
import { normalizeRules, matchRule, ruleSignature } from './price-alerts.mjs';

const origin = 'https://coinozof.github.io';
const prefix = '/api/alert-push/';
const digest = value => createHash('sha256').update(value).digest();
const ok = data => Response.json(data);
const fail = (error, status) => Response.json({error}, {status});
const store = env => env.ALARMS.get(env.ALARMS.idFromName('pusulachart'));

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (!['config','sync','remove'].some(action => path === prefix + action)) return fail('Bulunamadı.',404);
    const client = request.headers.get('Origin');
    if (client !== origin && (client || request.method !== 'GET')) return fail('Geçersiz kaynak.',403);
    let response;
    if (request.method === 'OPTIONS') response = new Response(null,{status:204});
    else if (request.method !== (path === prefix+'config' ? 'GET' : 'POST')) response = fail('Geçersiz yöntem.',405);
    else response = await store(env).fetch(request);
    const headers = new Headers(response.headers);
    headers.set('Access-Control-Allow-Origin',origin);
    headers.set('Access-Control-Allow-Headers','Content-Type, Authorization, X-Pusula-Enrollment');
    headers.set('Access-Control-Allow-Methods','GET, POST, OPTIONS');
    headers.set('Cache-Control','no-store');
    return new Response(response.body,{status:response.status, headers});
  },
  async scheduled(controller,env) {
    const response = await store(env).fetch('https://internal/tick',{method:'POST'});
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
    const saved = [...this.sql.exec("SELECT value FROM settings WHERE id='vapid'")][0];
    this.keys = saved ? JSON.parse(saved.value) : webPush.generateVAPIDKeys();
    if (!saved) this.sql.exec("INSERT INTO settings VALUES ('vapid',?)",JSON.stringify(this.keys));
  }
  async fetch(req) {
    const path = new URL(req.url).pathname;
    if (path === '/tick') {
      this.running ||= this.tick().finally(() => { this.running = null; });
      await this.running;
      return ok({});
    }
    const health = [...this.sql.exec("SELECT value FROM settings WHERE id='tick'")][0];
    const feedOnline = Date.now() - Number(health?.value) < 150000;
    if (path.endsWith('/config')) return ok({publicKey:this.keys.publicKey,enrollmentRequired:true,feedOnline});
    const bearer = req.headers.get('Authorization');
    const token = bearer?.match(/^Bearer ([0-9a-f]{64})$/)?.[1];
    if (bearer && !token) return fail('Geçersiz cihaz anahtarı.',401);
    const id = digest(token || randomBytes(32)).toString('hex');
    if (path.endsWith('/remove')) {
      if (!token) return fail('Cihaz anahtarı gerekli.',401);
      this.sql.exec('DELETE FROM devices WHERE id=?',id);
      return ok({});
    }
    if (!token && (!this.env.DEVICE_ENROLLMENT_KEY || this.env.DEVICE_ENROLLMENT_KEY.length < 32 ||
      !timingSafeEqual(digest(req.headers.get('X-Pusula-Enrollment') || ''),digest(this.env.DEVICE_ENROLLMENT_KEY))))
      return fail('Cihaz kayıt kodu geçersiz.',401);
    let rules, sub;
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
      rules = normalizeRules(input.alarms);
      sub = JSON.stringify(subscription(input.subscription));
    } catch { return fail('Abonelik veya alarm geçersiz.',400); }
    const old = [...this.sql.exec('SELECT * FROM devices WHERE id=?',id)][0];
    if (token && !old) return fail('Aboneliği yeniden etkinleştir.',410);
    if (!old && [...this.sql.exec('SELECT count(*) AS n FROM devices')][0].n >= 50) return fail('Cihaz sınırı doldu.',429);
    const issued = token || randomBytes(32).toString('hex');
    const previous = JSON.parse(old?.state || '{}'), state = {};
    for (const r of rules) state[r.id] = previous[r.id]?.sig === ruleSignature(r) ? previous[r.id] : {sig:ruleSignature(r)};
    const serialized = JSON.stringify(rules);
    if (!old || old.sub !== sub || old.rules !== serialized)
      this.sql.exec('INSERT OR REPLACE INTO devices VALUES(?,?,?,?)',digest(issued).toString('hex'),sub,serialized,JSON.stringify(state));
    return ok({token:issued,count:rules.length,feedOnline,completed:rules.filter(r => r.trigger === 'once' && state[r.id].last).map(r => r.id)});
  }
  async tick() {
    const now = Date.now();
    const active = () => [...this.sql.exec('SELECT * FROM devices')].map(row => ({...row,rules:JSON.parse(row.rules),state:JSON.parse(row.state)}));
    const needed = (r,s) => (!r.expires || r.expires > now) && !(r.trigger === 'once' && s.last);
    const symbols = new Set(active().flatMap(d => d.rules.filter(r => needed(r,d.state[r.id])).map(r => r.symbol)));
    if (!symbols.size) return;
    const market = await fetch('https://data-api.binance.vision/api/v3/ticker/price',{signal:AbortSignal.timeout(10000)});
    if (!market.ok) throw Error('Binance HTTP '+market.status);
    const prices = new Map((await market.json()).filter(p => symbols.has(p.symbol)).map(p => [p.symbol,Number(p.price)]));
    if (!prices.size) throw Error('Fiyat verisi bulunamadı.');
    this.sql.exec("INSERT OR REPLACE INTO settings VALUES ('tick',?)",String(now));
    for (const d of active()) {
      let dirty = false;
      for (const r of d.rules) {
        const s = d.state[r.id], price = prices.get(r.symbol);
        if (!needed(r,s) || !Number.isFinite(price) || price <= 0) continue;
        if (!s.pending && now - s.sample < 150000 && matchRule(r,s.price,price,now,s.last)) s.pending = {price,time:now};
        s.price = price; s.sample = now; dirty = true;
      }
      if (dirty) this.sql.exec('UPDATE devices SET state=? WHERE id=?',JSON.stringify(d.state),d.id);
    }
    // Keep a durable pending event until the push provider accepts it.
    const pending = active().flatMap(d => d.rules.filter(r => d.state[r.id].pending && needed(r,d.state[r.id])).map(r => ({d,r})));
    pending.sort((a,b) => (a.d.state[a.r.id].attempt || 0) - (b.d.state[b.r.id].attempt || 0));
    for (const {d,r} of pending.slice(0,35)) {
      const current = () => [...this.sql.exec('SELECT state,sub FROM devices WHERE id=?',d.id)][0];
      const row = current(), state = JSON.parse(row?.state || '{}'), s = state[r.id];
      if (s?.sig !== ruleSignature(r) || !s.pending || row.sub !== d.sub) continue;
      const {price,time} = s.pending;
      s.attempt = now;
      this.sql.exec('UPDATE devices SET state=? WHERE id=?',JSON.stringify(state),d.id);
      let response;
      try {
        const details = webPush.generateRequestDetails(JSON.parse(row.sub),JSON.stringify({id:r.id,title:r.name,body:r.symbol+' · Fiyat '+price,symbol:r.symbol,price,sound:r.sound,once:r.trigger==='once'}),{TTL:60,urgency:'high',vapidDetails:{...this.keys,subject:'https://coinozof.github.io/pusulachart/'}});
        const headers = new Headers(details.headers);
        headers.delete('Content-Length');
        response = await fetch(details.endpoint,{method:'POST',headers,body:details.body,redirect:'manual',signal:AbortSignal.timeout(5000)});
      } catch (error) { console.error('Push isteği oluşturulamadı veya gönderilemedi.',error.name); continue; }
      const latest = current();
      if (!latest || latest.sub !== row.sub) continue;
      if ([404,410].includes(response.status)) { this.sql.exec('DELETE FROM devices WHERE id=?',d.id); continue; }
      const after = JSON.parse(latest.state);
      if (response.ok && after[r.id]?.sig === s.sig && after[r.id]?.pending?.time === time) {
        delete after[r.id].pending;
        after[r.id].last = time;
        this.sql.exec('UPDATE devices SET state=? WHERE id=?',JSON.stringify(after),d.id);
      }
    }
  }
}
