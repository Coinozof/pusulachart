import { findIndicatorStudy } from './indicator-library.mjs';

const frames = new Map([
  ['1d',['1m',60_000]],['3d',['3m',180_000]],['5d',['5m',300_000]],['15d',['15m',900_000]],['30d',['30m',1_800_000]],
  ['1s',['1h',3_600_000]],['2s',['2h',7_200_000]],['4s',['4h',14_400_000]],['6s',['6h',21_600_000]],['8s',['8h',28_800_000]],['12s',['12h',43_200_000]],['1G',['1d',86_400_000]],['1H',['1w',604_800_000]]
]);
const deliveryChannels = ['push','phone','desktop','telegram','discord','email'];
const endpoints = ['https://data-api.binance.vision','https://api-gcp.binance.com'];
const futuresEndpoints=['https://fapi.binance.com','https://www.binance.com'];
export const isIndicatorRule = rule => rule.kind === 'indicator';

export function normalizeIndicatorRule(raw,device) {
  const settings = findIndicatorStudy(raw.study)?.normalize(raw);
  if (!settings || raw.exchange!=='BINANCE' || !['spot','usdm'].includes(raw.market) ||
      !(raw.market==='spot'?/^[A-Z0-9]{3,20}$/:/^[A-Z0-9]{3,20}\.P$/).test(raw.symbol || '') || !frames.has(raw.tf) ||
      !['bar_close','once'].includes(raw.trigger) || !Number.isSafeInteger(raw.expires) || raw.expires<0 ||
      !Array.isArray(raw.channels) || raw.channels.length>6 || raw.channels.some(key=>!deliveryChannels.includes(key))) {
    throw new Error('Geçersiz gösterge alarmı.');
  }
  const channels=deliveryChannels.filter(key=>raw.channels.includes(key));
  return { id:raw.id,kind:'indicator',exchange:'BINANCE',market:raw.market,symbol:raw.symbol,tf:raw.tf,
    ...settings,trigger:raw.trigger,expires:raw.expires,
    channels,channelOwner:device,name:String(raw.name || raw.symbol).slice(0,100),sound:raw.sound!==false };
}

export function indicatorRuleSignature(rule) {
  const conditions = findIndicatorStudy(rule.study)?.conditionKey(rule) ?? [rule.op, rule.level];
  return JSON.stringify([rule.kind,rule.symbol,rule.tf,rule.study,...conditions,rule.trigger,rule.expires]);
}

function contiguous(candles,step) {
  let start=candles.length-1;
  while (start>0 && candles[start].openTime-candles[start-1].openTime===step) start--;
  return candles.slice(start);
}

export async function closedCandles(symbol,frame,now,market) {
  const [interval,step]=frames.get(frame);
  for (const host of market==='usdm'?futuresEndpoints:endpoints) {
    try {
      const response=await fetch(host+(market==='usdm'?'/fapi/v1/klines?':'/api/v3/klines?')+new URLSearchParams({symbol:symbol.replace(/\.P$/,''),interval,limit:'1000',endTime:String(now-1)}),{signal:AbortSignal.timeout(5000)});
      if(!response.ok) {if(market==='usdm'&&response.status<500)return [];continue;}
      const rows=await response.json();
      if(!Array.isArray(rows)) continue;
      const candles=rows.filter(row=>Array.isArray(row)&&Number.isSafeInteger(row[0])&&Number.isSafeInteger(row[6])&&
        row[6]+1-row[0]===step && row[6]+1<=now && [1,2,3,4].every(index=>Number(row[index])>0&&Number.isFinite(Number(row[index]))))
        .map(row=>({openTime:row[0],closeTime:row[6]+1,open:+row[1],high:+row[2],low:+row[3],close:+row[4],volume:+row[5]}))
        .sort((a,b)=>a.openTime-b.openTime);
      if(candles.length) return contiguous([...new Map(candles.map(bar=>[bar.openTime,bar])).values()],step);
    } catch { /* Try the next market data endpoint. */ }
  }
  return [];
}

// Translate generated RBB notifications only, after matching. The engine's
// masks, raw signal, saved templates, signature and event IDs stay unchanged.
function notificationCopy(rule,study,fields){
  const rbb=rule.study.id==='rev-czf';
  const word=token=>/^LO(?:NG)?$/i.test(token)?'AL':/^SH(?:ORT)?$/i.test(token)?'SAT':token;
  const title=rbb&&/^(?:(?:RBB|(?:REV|RBB)-CZF) )?(?:LONG|SHORT|LO|SH)(?:(?: veya |\/)(?:LONG|SHORT|LO|SH)(?: \(tek alarm\))?)?$/i.test(rule.name)
    ? rule.name.replace(/\b(?:LONG|SHORT|LO|SH)\b/gi,word) : rule.name;
  const values=rbb?{...fields,signal:word(fields.signal)}:fields;
  const template=rbb&&rule.message?rule.message.replace(/^(?:LONG|SHORT|LO|SH)(?= \| \{\{ticker\}\} \| \{\{interval\}\} \| Kapanış: \{\{close\}\}$)/i,word):rule.message;
  const body=template?template.replace(/\{\{(\w+)\}\}/g,(token,key)=>Object.hasOwn(values,key)?values[key]:token)
    :study.defaultMessage(rule.symbol,values);
  return {title,body};
}

export class IndicatorAlarms {
  constructor(shared) {
    this.shared=shared;
    this.sql=shared.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS alarm_indicator_delivery (device TEXT NOT NULL,event TEXT NOT NULL,channel TEXT NOT NULL,time INTEGER NOT NULL,next_at INTEGER NOT NULL,message TEXT NOT NULL,PRIMARY KEY(device,event,channel))');
    this.sql.exec('CREATE INDEX IF NOT EXISTS alarm_indicator_delivery_due ON alarm_indicator_delivery(next_at)');
  }

  async sample(now) {
    const groups=new Map();
    for (const row of this.sql.exec("SELECT group_id,id,rule,rev,state FROM alarm_shared WHERE status='active'")) {
      const rule=JSON.parse(row.rule);
      if(!isIndicatorRule(rule) || rule.expires && rule.expires<=now) continue;
      const study = findIndicatorStudy(rule.study);
      if (!study) continue;
      const state=JSON.parse(row.state), step=frames.get(rule.tf)[1];
      // Binance weekly candles start on Monday UTC.
      const offset=rule.tf==='1H'?345_600_000:0;
      const due=Math.floor((now-offset)/step)*step+offset;
      if(due<=Math.max(state.bar || 0,state.start || rule.createdAt)) continue;
      const key=rule.symbol+'|'+rule.tf;
      const group=groups.get(key)||{symbol:rule.symbol,tf:rule.tf,market:rule.market,rules:[]};
      group.rules.push({...row,rule,study});
      groups.set(key,group);
    }
    const batch=groups.size<=6 ? [...groups.values()] : this.rotate([...groups.values()],6);
    await Promise.all(batch.map(async group=>{
      const candles=await closedCandles(group.symbol,group.tf,now,group.market);
      if(!candles.length) return;
      const last=candles.at(-1);
      const health=this.shared.one("SELECT value FROM settings WHERE id='candle-tick'");
      if (now-last.closeTime<=frames.get(group.tf)[1]+60_000 && (!health || Number(health.value)<now))
        this.sql.exec("INSERT OR REPLACE INTO settings VALUES ('candle-tick',?)",String(now));
      const calculated = new Map();
      for (const row of group.rules) {
        const key = JSON.stringify(row.rule.study);
        if (!calculated.has(key)) {
          try{calculated.set(key, row.study.calculate(candles, row.rule.study.input,row.rule));}catch(error){console.error('Gösterge hesaplanamadı',row.rule.study.id,error.name);calculated.set(key,null);}
        }
        const values = calculated.get(key);
        if (values) this.apply(row,candles,values,now);
      }
    }));
  }

  rotate(groups,limit) {
    const previous=Number(this.shared.one("SELECT value FROM settings WHERE id='indicator-cursor'")?.value || 0);
    const start=previous%groups.length;
    this.sql.exec("INSERT OR REPLACE INTO settings VALUES ('indicator-cursor',?)",String((start+limit)%groups.length));
    return groups.slice(start,start+limit).concat(groups.slice(0,Math.max(0,start+limit-groups.length)));
  }

  apply(row,candles,values,now) {
    const {rule,study}=row;
    this.shared.storage.transactionSync(()=>{
      const current=this.shared.one('SELECT rev,status,state FROM alarm_shared WHERE group_id=? AND id=?',row.group_id,row.id);
      if(current?.rev!==row.rev || current.status!=='active') return;
      const state=JSON.parse(current.state);
      const after=Math.max(state.bar || 0,state.start || rule.createdAt);
      const last=candles.at(-1);
      if(last.closeTime<=after) return;
      const step=frames.get(rule.tf)[1];
      // Wait for a recent missing boundary before advancing a rule's checkpoint.
      if (last.closeTime-after<999*step && candles[0].closeTime>after) return;
      let status='active';
      for(let i=1;i<candles.length;i++) {
        const candle=candles[i];
        if(candle.closeTime<=after || rule.expires && candle.closeTime>=rule.expires || !study.matches(rule,values[i-1],values[i])) continue;
        const eventId=rule.id+':'+row.rev+':'+candle.closeTime;
        const fields={ticker:rule.symbol,interval:rule.tf,close:candle.close,open:candle.open,high:candle.high,low:candle.low,
          volume:candle.volume,exchange:rule.exchange,time:new Date(candle.closeTime).toISOString(),...study.fields(values[i],rule)};
        const {title,body}=notificationCopy(rule,study,fields);
        const message={id:rule.id,eventId,eventTime:now,t:candle.closeTime,tf:rule.tf,title,
          symbol:rule.symbol,sym:rule.symbol,price:candle.close,sound:rule.sound,tone:rule.tone,duration:rule.duration,
          pop:rule.pop,once:rule.trigger==='once',body,shared:true,mode:'candle'};
        this.shared.recordEvent(row.group_id,eventId,candle.closeTime,JSON.stringify(message));
        this.enqueue(row.group_id,rule,message,now);
        state.last=now;
        state.count=(state.count||0)+1;
        if(message.once) {status='done';break;}
      }
      state.bar=last.closeTime;
      this.sql.exec('UPDATE alarm_shared SET state=?,status=?,rev=rev+? WHERE group_id=? AND id=?',
        JSON.stringify(state),status,status==='done'?1:0,row.group_id,row.id);
    });
  }

  enqueue(group,rule,message,now) {
    const routes=new Set(rule.channels || ['push']), members=this.shared.members(group);
    for(const member of members) {
      const row=this.shared.one('SELECT ch FROM devices WHERE id=?',member.id);
      const ch=JSON.parse(row?.ch || '{}');
      const channels=[];
      if(member.sub && (routes.has('push') || routes.has(ch.deviceKind))) channels.push('push');
      if(member.id===rule.channelOwner) {
        if(routes.has('telegram') && ch.tg) channels.push('tg');
        if(routes.has('discord') && ch.dc) channels.push('dc');
        if(routes.has('email')) channels.push('email');
      }
      for(const channel of channels) this.queue(group,member.id,channel,message,now);
    }
  }

  queue(group,device,channel,message,now,due=now) {
    this.sql.exec('INSERT OR IGNORE INTO alarm_indicator_delivery VALUES(?,?,?,?,?,?)',
      device,message.eventId,channel,now,due,JSON.stringify(message));
    this.shared.trackDelivery(group,device,message.eventId,channel,'pending',now);
  }

  async deliver(send,now) {
    this.shared.expireDeliveries(now);
    this.sql.exec('DELETE FROM alarm_indicator_delivery WHERE time<=?',now-3_600_000);
    const pending=[...this.sql.exec('SELECT * FROM alarm_indicator_delivery WHERE next_at<=? ORDER BY next_at LIMIT 12',now)];
    for(const entry of pending) {
      const key=[entry.device,entry.event,entry.channel];
      const device=this.shared.one('SELECT sub,ch FROM devices WHERE id=?',entry.device);
      const message=JSON.parse(entry.message);
      const group=message.shared ? this.shared.group(entry.device) : this.shared.privateScope(entry.device);
      if (!this.shared.one('SELECT event FROM alarm_indicator_delivery WHERE device=? AND event=? AND channel=?',...key)) continue;
      const ch=JSON.parse(device?.ch || '{}');
      if(!device || (entry.channel==='push' && !device.sub) || (entry.channel==='tg' && !ch.tg) || (entry.channel==='dc' && !ch.dc)) {
        this.sql.exec('DELETE FROM alarm_indicator_delivery WHERE device=? AND event=? AND channel=?',...key);
        if(group) this.shared.trackDelivery(group,entry.device,entry.event,entry.channel,'unavailable',now);
        continue;
      }
      this.sql.exec('UPDATE alarm_indicator_delivery SET next_at=? WHERE device=? AND event=? AND channel=?',now+60_000,...key);
      this.shared.trackDelivery(group,entry.device,entry.event,entry.channel,'pending',now,true);
      const response=await send(entry.channel,device.sub,ch,message).catch(()=>null);
      const terminal=[400,401,403,404,410,422].includes(response?.status);
      if (!this.shared.one('SELECT event FROM alarm_indicator_delivery WHERE device=? AND event=? AND channel=?',...key)) continue;
      if (group) this.shared.trackDelivery(group,entry.device,entry.event,entry.channel,response?.ok?'accepted':terminal?'failed':'retry',now);
      if(response?.ok || terminal)
        this.sql.exec('DELETE FROM alarm_indicator_delivery WHERE device=? AND event=? AND channel=?',...key);
      if (entry.channel==='push' && [404,410].includes(response?.status))
        this.sql.exec("UPDATE devices SET sub='' WHERE id=? AND sub=?",entry.device,device.sub);
    }
  }
}
