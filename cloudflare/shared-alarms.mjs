import { createHash, randomBytes } from 'node:crypto';
import { normalizeRules, matchPriceSample, ruleSignature } from './price-alerts.mjs';
import { IndicatorAlarms, indicatorRuleSignature, isIndicatorRule, normalizeIndicatorRule } from './indicator-alarms.mjs';

const signature = rule => isIndicatorRule(rule) ? indicatorRuleSignature(rule) : ruleSignature(rule);

const hash = value => createHash('sha256').update(value).digest('hex');
const ok = data => Response.json(data);
const fail = (error, status) => Response.json({error}, {status});
const validId = id => typeof id === 'string' && /^al_[a-z0-9_]{1,60}$/i.test(id);
const alarmLimit = 60;
const eventLimit = 80;
const inviteLifetime = 5 * 60_000;
const deliveryLifetime = 60 * 60_000;
const tones = new Set(['ding','siren','beep','double','chime','sentinel','pulse','priority']);

async function readBody(request) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error('İstek gövdesi gerekli.');
  const parts = [];
  let size = 0;
  for (;;) {
    const {value,done} = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 40_000) { await reader.cancel(); throw new Error('İstek çok büyük.'); }
    parts.push(value);
  }
  const body = JSON.parse(Buffer.concat(parts).toString());
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('İstek geçersiz.');
  return body;
}

export class SharedAlarms {
  constructor(storage) {
    this.storage = storage;
    this.sql = storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS alarm_members (device TEXT PRIMARY KEY, group_id TEXT NOT NULL)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS alarm_account_groups (account_key TEXT PRIMARY KEY, group_id TEXT NOT NULL UNIQUE)');
    this.sql.exec('CREATE INDEX IF NOT EXISTS alarm_members_group ON alarm_members(group_id)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS alarm_invites (code TEXT PRIMARY KEY, device TEXT NOT NULL UNIQUE, group_id TEXT NOT NULL, expires INTEGER NOT NULL)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS alarm_shared (group_id TEXT NOT NULL, id TEXT NOT NULL, rule TEXT NOT NULL, status TEXT NOT NULL, rev INTEGER NOT NULL, state TEXT NOT NULL, PRIMARY KEY(group_id,id))');
    this.sql.exec('CREATE TABLE IF NOT EXISTS alarm_events (group_id TEXT NOT NULL, id TEXT NOT NULL, time INTEGER NOT NULL, message TEXT NOT NULL, PRIMARY KEY(group_id,id))');
    this.sql.exec('CREATE TABLE IF NOT EXISTS alarm_delivery (device TEXT NOT NULL, event TEXT NOT NULL, time INTEGER NOT NULL, next_at INTEGER NOT NULL, message TEXT NOT NULL, PRIMARY KEY(device,event))');
    this.sql.exec('CREATE INDEX IF NOT EXISTS alarm_delivery_due ON alarm_delivery(next_at)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS alarm_delivery_status (scope TEXT NOT NULL,event TEXT NOT NULL,device TEXT NOT NULL,channel TEXT NOT NULL,status TEXT NOT NULL,time INTEGER NOT NULL,attempts INTEGER NOT NULL,PRIMARY KEY(scope,event,device,channel))');
    this.indicators = new IndicatorAlarms(this);
  }

  one(query, ...args) { return [...this.sql.exec(query,...args)][0]; }
  group(device) { return this.one('SELECT group_id FROM alarm_members WHERE device=?',device)?.group_id; }
  privateScope(device) { return 'device:'+device; }
  members(group) {
    return [...this.sql.exec('SELECT d.id,d.sub FROM alarm_members m JOIN devices d ON d.id=m.device WHERE m.group_id=?',group)];
  }
  snapshot(device) {
    const group = this.group(device);
    const now = Date.now();
    const lastSchedule = Number(this.one("SELECT value FROM settings WHERE id='alarm-cron'")?.value);
    const lastPriceCheck = Number(this.one("SELECT value FROM settings WHERE id='tick'")?.value);
    const lastCandleCheck = Number(this.one("SELECT value FROM settings WHERE id='candle-tick'")?.value);
    const cronOnline = Number.isFinite(lastSchedule) && now-lastSchedule<150_000;
    const feedOnline = Number.isFinite(lastPriceCheck) && now-lastPriceCheck<150_000;
    const candleOnline=Number.isFinite(lastCandleCheck) && now-lastCandleCheck<150_000;
    const scope=this.privateScope(device);
    const alarms = group ? [...this.sql.exec("SELECT rule,status,rev,state FROM alarm_shared WHERE group_id=? AND status<>'deleted'",group)] : [];
    const events = [...this.sql.exec('SELECT message FROM alarm_events WHERE group_id IN (?,?) ORDER BY time DESC,id DESC LIMIT ?',group||'',scope,eventLimit)];
    const deliveries=new Map();
    for (const row of this.sql.exec('SELECT event,channel,status,count(*) AS count,sum(attempts) AS attempts FROM alarm_delivery_status WHERE scope IN (?,?) GROUP BY event,channel,status',group||'',scope)) {
      if (!deliveries.has(row.event)) deliveries.set(row.event,[]);
      deliveries.get(row.event).push({channel:row.channel,status:row.status,count:row.count,attempts:row.attempts});
    }
    return {group:group||null,devices:group?this.members(group).length:0,cronOnline,feedOnline,candleOnline,
      alarms:alarms.map(row=>{
        const rule = JSON.parse(row.rule), progress = JSON.parse(row.state);
        return {...rule,status:row.status,rev:row.rev,lastTriggeredAt:progress.last || 0,fireCount:progress.count || 0};
      }),
      events:events.map(row=>{
        const event=JSON.parse(row.message);
        return {...event,deliveries:deliveries.get(event.eventId)||[]};
      })};
  }

  excludeLegacy(device,rules) {
    const group = this.group(device);
    if (!group) return rules;
    const ids = new Set([...this.sql.exec('SELECT id FROM alarm_shared WHERE group_id=?',group)].map(row=>row.id));
    return rules.filter(rule=>!ids.has(rule.id));
  }

  removeLegacy(device) {
    const legacy = this.one('SELECT rules,state FROM devices WHERE id=?',device);
    if (!legacy) return;
    const previous = JSON.parse(legacy.rules);
    const rules = this.excludeLegacy(device,previous);
    if (rules.length === previous.length) return;
    const state = JSON.parse(legacy.state);
    const keep = new Set(rules.map(rule=>rule.id));
    const next = Object.fromEntries(Object.entries(state).filter(([id])=>keep.has(id)));
    this.sql.exec('UPDATE devices SET rules=?,state=? WHERE id=?',JSON.stringify(rules),JSON.stringify(next),device);
  }

  archiveGroup(group) {
    if (!group || this.members(group).length || this.one('SELECT account_key FROM alarm_account_groups WHERE group_id=?',group)) return;
    this.sql.exec('DELETE FROM alarm_shared WHERE group_id=?',group);
    this.sql.exec('DELETE FROM alarm_events WHERE group_id=?',group);
    this.sql.exec('DELETE FROM alarm_delivery_status WHERE scope=?',group);
    this.sql.exec('DELETE FROM alarm_invites WHERE group_id=?',group);
  }

  leave(device) {
    const group = this.group(device);
    const detached = group && this.members(group).length === 1 && !this.one('SELECT account_key FROM alarm_account_groups WHERE group_id=?',group) ? this.snapshot(device).alarms : [];
    this.sql.exec('DELETE FROM alarm_invites WHERE device=?',device);
    this.sql.exec('DELETE FROM alarm_delivery WHERE device=?',device);
    this.sql.exec("DELETE FROM alarm_indicator_delivery WHERE device=? AND event NOT LIKE 'lock-test:%'",device);
    if (group) this.sql.exec("UPDATE alarm_delivery_status SET status='unavailable',time=? WHERE scope=? AND device=? AND status IN ('pending','retry')",Date.now(),group,device);
    this.sql.exec('DELETE FROM alarm_members WHERE device=?',device);
    this.archiveGroup(group);
    return detached;
  }

  validatedRule(raw,device) {
    if (!validId(raw?.id)) throw new Error('Geçersiz alarm kuralı.');
    const rule = isIndicatorRule(raw) ? normalizeIndicatorRule(raw,device) : normalizeRules([raw])[0];
    if (!['active','paused','done'].includes(raw.status)) throw new Error('Alarm durumu geçersiz.');
    const tf = typeof raw.tf === 'string' && /^\d{1,3}[dsGHA]$/u.test(raw.tf) ? raw.tf : '';
    const createdAt = Number.isSafeInteger(raw.createdAt) && raw.createdAt > 0 ? Math.min(raw.createdAt,Date.now()) : Date.now();
    const message = typeof raw.message === 'string' ? raw.message.slice(0,300) : '';
    const channels=Array.isArray(raw.channels)?raw.channels.filter(x=>['push','phone','desktop','telegram','discord','email'].includes(x)):null;
    return {...rule,tf,createdAt,message,...(!isIndicatorRule(rule)&&channels?{channels,channelOwner:device}:{}),
      tone:tones.has(raw.tone) ? raw.tone : 'double',
      duration:[1,5,10].includes(raw.duration) ? raw.duration : 10,
      pop:raw.pop !== false};
  }

  put(group, raw, previous = null, migrated = null, device) {
    const old = previous && JSON.parse(previous.rule);
    const retainedOwner=old?.channelOwner && this.group(old.channelOwner)===group ? old.channelOwner : device;
    const rule = this.validatedRule(raw,retainedOwner);
    const progress = previous ? JSON.parse(previous.state) : migrated || {};
    const unchanged = old && signature(old) === signature(rule);
    const state = unchanged && previous.status === raw.status ? progress : {
      last:previous?.status === 'done' && raw.status === 'active' ? 0 : progress.last || 0,
      count:progress.count || 0
    };
    if (!previous && migrated) Object.assign(state,{price:migrated.price,sample:migrated.sample});
    if (isIndicatorRule(rule) && (!unchanged || previous.status !== raw.status)) state.start=Date.now();
    const revision = (previous?.rev || 0) + 1;
    this.sql.exec('INSERT OR REPLACE INTO alarm_shared VALUES(?,?,?,?,?,?)',
      group,rule.id,JSON.stringify(rule),raw.status,revision,JSON.stringify(state));
  }

  async route(action, device, request) {
    let input;
    try { input = await readBody(request); } catch (error) { return fail(error.message,400); }
    if (!this.one('SELECT id FROM devices WHERE id=?',device)) return fail('Aboneliği yeniden etkinleştir.',410);
    try {
      return this.storage.transactionSync(()=>{
        const group = this.group(device);
        const now = Date.now();
        if (action === 'shared-list') return ok(this.snapshot(device));
        if (action === 'shared-start') {
          if (!group) this.sql.exec('INSERT INTO alarm_members VALUES(?,?)',device,randomBytes(16).toString('hex'));
          return ok(this.snapshot(device));
        }
        if (action === 'shared-leave') {
          if (input.group !== group) return fail('Eşleştirme değişti. Listeyi yenile.',409);
          const detached = this.leave(device);
          return ok({...this.snapshot(device),detached});
        }
        if (action === 'shared-invite') {
          const seed = group ? [] : input.alarms || [];
          if (!Array.isArray(seed) || seed.length > alarmLimit) return fail('En fazla 60 alarm aktarılabilir.',400);
          for (const raw of seed) this.validatedRule(raw,device);
          const groupId = group || randomBytes(16).toString('hex');
          if (!group) {
            this.sql.exec('INSERT INTO alarm_members VALUES(?,?)',device,groupId);
            const row = this.one('SELECT state FROM devices WHERE id=?',device);
            const state = JSON.parse(row.state);
            for (const raw of seed) {
              const progress = state[raw.id];
              const matched = progress?.sig === ruleSignature(raw) ? progress : null;
              this.put(groupId,{...raw,status:raw.trigger==='once' && matched?.last ? 'done' : raw.status},null,matched,device);
            }
            this.removeLegacy(device);
          }
          const code = randomBytes(12).toString('base64url');
          this.sql.exec('DELETE FROM alarm_invites WHERE expires<=? OR device=?',now,device);
          this.sql.exec('INSERT INTO alarm_invites VALUES(?,?,?,?)',hash(code),device,groupId,now+inviteLifetime);
          return ok({...this.snapshot(device),code,expires:now+inviteLifetime});
        }
        if (action === 'shared-join') {
          if (typeof input.code !== 'string' || !/^[A-Za-z0-9_-]{16}$/.test(input.code)) return fail('Eşleştirme kodu geçersiz.',400);
          const key = hash(input.code);
          const invite = this.one('SELECT device,group_id FROM alarm_invites WHERE code=? AND expires>?',key,now);
          if (!invite || this.group(invite.device) !== invite.group_id) return fail('Kod kullanılmış veya süresi dolmuş.',404);
          if (invite.device === device || group) return fail('Bu cihaz zaten eşleştirilmiş.',409);
          if (this.members(invite.group_id).length >= 8) return fail('En fazla 8 cihaz eşleştirilebilir.',409);
          this.sql.exec('INSERT INTO alarm_members VALUES(?,?)',device,invite.group_id);
          this.sql.exec('DELETE FROM alarm_invites WHERE code=?',key);
          this.removeLegacy(device);
          return ok(this.snapshot(device));
        }
        if (!group || group !== input.group) return fail('Eşleştirme değişti. Listeyi yenile.',409);
        if (!Array.isArray(input.changes) || !input.changes.length || input.changes.length > alarmLimit) return fail('Alarm değişikliği geçersiz.',400);
        const distinct = new Set();
        const rows = [];
        let count = this.one("SELECT count(*) AS n FROM alarm_shared WHERE group_id=? AND status<>'deleted'",group).n;
        for (const change of input.changes) {
          if (!validId(change?.id) || distinct.has(change.id)) return fail('Alarm kimliği geçersiz.',400);
          distinct.add(change.id);
          const previous = this.one('SELECT rule,status,rev,state FROM alarm_shared WHERE group_id=? AND id=?',group,change.id);
          if ((previous?.rev || 0) !== change.rev || previous?.status === 'deleted')
            return fail('Alarm başka bir cihazda değişti. Listeyi yenileyip tekrar dene.',409);
          if (change.rule === null) {
            if (!previous) return fail('Alarm bulunamadı.',404);
            count--;
          } else {
            if (change.rule?.id !== change.id) return fail('Alarm kimliği uyuşmuyor.',400);
            this.validatedRule(change.rule,device);
            if (!previous) count++;
          }
          rows.push({change,previous});
        }
        if (count > alarmLimit) return fail('En fazla 60 ortak alarm kaydedilebilir.',409);
        for (const {change,previous} of rows) {
          if (change.rule === null) this.sql.exec("UPDATE alarm_shared SET status='deleted',rev=rev+1 WHERE group_id=? AND id=?",group,change.id);
          else {
            const priorState=!previous&&!isIndicatorRule(change.rule)?JSON.parse(this.one('SELECT state FROM devices WHERE id=?',device)?.state||'{}')[change.id]:null;
            const matched=priorState?.sig===ruleSignature(change.rule)?priorState:null;
            const rule=matched?.last&&change.rule.trigger==='once'?{...change.rule,status:'done'}:change.rule;
            this.put(group,rule,previous,matched,device);
          }
        }
        for (const member of this.members(group)) this.removeLegacy(member.id);
        return ok(this.snapshot(device));
      });
    } catch (error) {
      if (['Geçersiz alarm kuralı.','Geçersiz gösterge alarmı.','Alarm durumu geçersiz.'].includes(error.message))
        return fail(error.message,400);
      console.error('Ortak alarm işlemi başarısız.',action,error.name);
      return fail('Ortak alarm işlemi tamamlanamadı.',500);
    }
  }

  symbols(now) {
    return [...this.sql.exec("SELECT rule FROM alarm_shared WHERE status='active'")]
      .map(row=>JSON.parse(row.rule)).filter(rule=>!isIndicatorRule(rule) && (!rule.expires || rule.expires>now)).map(rule=>rule.symbol);
  }

  recordEvent(group,eventId,time,message) {
    this.sql.exec('INSERT OR IGNORE INTO alarm_events VALUES(?,?,?,?)',group,eventId,time,message);
    this.sql.exec('DELETE FROM alarm_events WHERE group_id=? AND id NOT IN (SELECT id FROM alarm_events WHERE group_id=? ORDER BY time DESC,id DESC LIMIT ?)',group,group,eventLimit);
    this.sql.exec('DELETE FROM alarm_delivery_status WHERE scope=? AND event NOT IN (SELECT id FROM alarm_events WHERE group_id=?)',group,group);
  }

  trackDelivery(scope,device,event,channel,status,time,attempt=false) {
    if (!scope) return;
    this.sql.exec('INSERT INTO alarm_delivery_status VALUES(?,?,?,?,?,?,?) ON CONFLICT(scope,event,device,channel) DO UPDATE SET status=excluded.status,time=excluded.time,attempts=alarm_delivery_status.attempts+excluded.attempts',
      scope,event,device,channel,status,time,attempt?1:0);
  }

  expireDeliveries(now) {
    this.sql.exec("UPDATE alarm_delivery_status SET status='expired',time=? WHERE status IN ('pending','retry') AND time<=?",now,now-deliveryLifetime);
    this.sql.exec("UPDATE alarm_delivery_status SET status='expired',time=? WHERE status IN ('pending','retry') AND EXISTS (SELECT 1 FROM alarm_indicator_delivery q WHERE q.device=alarm_delivery_status.device AND q.event=alarm_delivery_status.event AND q.channel=alarm_delivery_status.channel AND q.time<=?)",now,now-deliveryLifetime);
  }

  sample(prices,now) {
    const active = [...this.sql.exec("SELECT * FROM alarm_shared WHERE status='active'")];
    this.storage.transactionSync(()=>{
      for (const row of active) {
        const rule = JSON.parse(row.rule);
        if (isIndicatorRule(rule)) continue;
        const price = prices.get(rule.symbol);
        if (!Number.isFinite(price) || price <= 0 || (rule.expires && rule.expires <= now)) continue;
        const state = JSON.parse(row.state);
        if (state.sample>=now) continue;
        let status = 'active';
        if (matchPriceSample(rule,state,price,now)) {
          const eventId = rule.id+':'+row.rev+':'+now;
          const fields = {ticker:rule.symbol,interval:rule.tf,close:price,time:new Date(now).toISOString()};
          const body = rule.message ? rule.message.replace(/\{\{(ticker|interval|close|time)\}\}/g,(_,field)=>fields[field])
            : rule.symbol+' · Fiyat '+price;
          const message = {id:rule.id,eventId,eventTime:now,t:now,tf:rule.tf,title:rule.name,
            symbol:rule.symbol,sym:rule.symbol,price,sound:rule.sound,tone:rule.tone,duration:rule.duration,
            pop:rule.pop!==false,once:rule.trigger==='once',
            body,shared:true,mode:'sample'};
          const serialized = JSON.stringify(message);
          this.recordEvent(row.group_id,eventId,now,serialized);
          this.indicators.enqueue(row.group_id,rule,message,now);
          state.last = now;
          state.count = (state.count || 0) + 1;
          if (message.once) status = 'done';
        }
        state.price = price; state.sample = now;
        this.sql.exec('UPDATE alarm_shared SET state=?,status=?,rev=rev+? WHERE group_id=? AND id=?',
          JSON.stringify(state),status,status==='done'?1:0,row.group_id,row.id);
      }
    });
  }

  async deliver(send, now) {
    this.sql.exec('DELETE FROM alarm_invites WHERE expires<=?',now);
    this.sql.exec('DELETE FROM alarm_delivery WHERE time<?',now-deliveryLifetime);
    const deliveries = [...this.sql.exec('SELECT * FROM alarm_delivery WHERE next_at<=? ORDER BY next_at LIMIT 35',now)];
    for (const entry of deliveries) {
      if (!this.one('SELECT event FROM alarm_delivery WHERE device=? AND event=?',entry.device,entry.event)) continue;
      const sub = this.one('SELECT sub FROM devices WHERE id=?',entry.device)?.sub;
      if (!sub) {
        this.sql.exec('DELETE FROM alarm_delivery WHERE device=? AND event=?',entry.device,entry.event);
        continue;
      }
      this.sql.exec('UPDATE alarm_delivery SET next_at=? WHERE device=? AND event=?',now+60_000,entry.device,entry.event);
      const response = await send(sub,JSON.parse(entry.message)).catch(()=>null);
      if (response?.ok || [404,410].includes(response?.status))
        this.sql.exec('DELETE FROM alarm_delivery WHERE device=? AND event=?',entry.device,entry.event);
      if ([404,410].includes(response?.status))
        this.sql.exec("UPDATE devices SET sub='' WHERE id=? AND sub=?",entry.device,sub);
    }
  }
}
