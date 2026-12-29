// One SQLite Durable Object per canonical username. No account directory or client-supplied roles.
import {Buffer} from 'node:buffer';
import {routeWatchlistShare} from './watchlist-share.mjs';
import {PILOT_INTERVAL,PILOT_DURATION,seedPilotRows,pilotQuotes,observePilot,comparePilot} from './exit-pilot.mjs';
import {createHash, randomBytes, scrypt, timingSafeEqual} from 'node:crypto';

const lifetime = 7 * 24 * 60 * 60 * 1000;
const attemptWindow = 15 * 60 * 1000;
const random = bytes => randomBytes(bytes).toString('hex');
const digest = value => createHash('sha256').update(value).digest('hex');
const fail = (status, error) => Response.json({error}, {status});
// Keep normal login bodies small. Workspace snapshots are bounded before JSON parsing.
// The HTTP limit is independent of SQLite row limits in the deployed runtime.
const workspaceLimit = 4 * 1024 * 1024;
const workspaceInlineLimit = 1024 * 1024;
const workspaceChunksPrefix = '@pusula-workspace-chunks-v1:';
const workspaceChunkChars = 256 * 1024;
const botActions = new Set(['workspaceBotStatus','workspaceBotReport','workspaceBotStop','workspaceAvwapRuntime','workspaceRevRuntime']);
const archiveActions = new Set(['workspaceArchiveList','workspaceArchiveGet','workspaceArchivePut']);
const pilotActions = new Set(['workspacePilotStatus','workspacePilotStart','workspacePilotCompare','workspacePilotStop']);
const workspaceActions = new Set([...pilotActions,'workspaceGet','workspaceJournalGet','workspaceSave','workspaceHistory','workspaceRestore',...botActions,...archiveActions]);
const workspaceKeys = new Set([
  'pusula_terminal_v5','pusula.chart-autosave.v1','pusula.cloud-layouts.v1',
  'pusulachart_custom_colors','pusulachart-replay-v1','pusulachart_strat_prefs_v1',
  'pusulachart_scan_col_tfs_v1','pusulachart_radar_alarms_v3','pusulachart_scan_col_widths_v2'
]);
const isWorkspaceKey = key => workspaceKeys.has(key) ||
  (key.length <= 250 && key.startsWith('pusula.chart-preset.v1.'));
function validWorkspace(data) {
  if (!data || typeof data!=='object' || Array.isArray(data)) return false;
  const entries=Object.entries(data);
  return entries.length<=400 && entries.every(([key,value])=>{
    if (!isWorkspaceKey(key) || typeof value!=='string') return false;
    try {
      const decoded=JSON.parse(value, (name,val)=>{
        if (['__proto__','prototype','constructor','hookUrl','webhookUrl'].includes(name)) throw Error();
        return val;
      });
      return (decoded!==null && typeof decoded==='object') ||
        (decoded===null && key.startsWith('pusula.chart-preset.v1.'));
    } catch { return false; }
  });
}
const actions = new Set(['register','login','session','profile','password','revoke','logout','logoutAll','delete']);
const isPassword = value => typeof value==='string' && value.length<=128 && [...value].length>=15;
const text = (value,max) => typeof value==='string' && value.trim() && value.length<=max && !/[\u0000-\u001f\u007f]/u.test(value);
const validProfile = data => text(data.name,60) && typeof data.color==='string' && /^#[0-9a-f]{6}$/i.test(data.color);
const derive = (password,salt) => new Promise((resolve,reject)=>{
  scrypt(password,salt,32,{N:32768,r:8,p:3,maxmem:64*1024*1024},(err,bytes)=>err ? reject(err) : resolve(bytes));
});

async function readBody(request,limit=4096) {
  if (!request.body || Number(request.headers.get('Content-Length'))>limit) return null;
  const reader=request.body.getReader(), chunks=[];
  let length=0;
  for (;;) {
    const {done,value}=await reader.read();
    if (done) break;
    length+=value.length;
    if (length>limit) { await reader.cancel(); return null; }
    chunks.push(value);
  }
  const bytes=chunks.length===1 ? chunks[0] : new Uint8Array(length);
  if (chunks.length>1) {
    let offset=0;
    for (const chunk of chunks) { bytes.set(chunk,offset); offset+=chunk.length; }
  }
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
}

async function route(request,env) {
  const path=new URL(request.url).pathname;
  if(path==='/v1/public/watchlist')return routeWatchlistShare(request,env);
  const workspace=path==='/v1/account/workspace';
  if (!workspace && path!=='/v1/account') return fail(404,'not_found');
  if (request.method==='OPTIONS') return new Response(null,{status:204});
  if (request.method!=='POST') return fail(405,'method');
  if (request.headers.get('Content-Type')?.split(';')[0].trim()!=='application/json') return fail(415,'content_type');
  if (workspace && !/^Bearer [0-9a-f]{64}$/.test(request.headers.get('Authorization')||'')) return fail(401,'expired');
  let data;
  try { data=await readBody(request,workspace ? workspaceLimit : 4096); } catch { return fail(400,'invalid'); }
  if (workspace && data===null) return fail(413,'workspace_size');
  if (!data || !(workspace ? workspaceActions : actions).has(data.action) || typeof data.handle!=='string') return fail(400,'invalid');
  const handle=data.handle.trim().toLowerCase();
  if (!/^[a-z][a-z0-9_]{3,29}$/.test(handle)) return fail(400,'handle');
  const {action}=data;
  if (action==='register' || action==='login') {
    const limiter=action==='register' ? env.SIGN_UP_LIMIT : env.SIGN_IN_LIMIT;
    if (limiter && !(await limiter.limit({key:request.headers.get('CF-Connecting-IP') || 'local'})).success)
      return fail(429,'slow_down');
  } else if (!/^Bearer [0-9a-f]{64}$/.test(request.headers.get('Authorization')||'')) {
    return fail(401,'expired');
  }
  const object=env.ACCOUNTS.get(env.ACCOUNTS.idFromName(digest(handle)));
  return object.fetch('https://account.internal/',{
    method:'POST',headers:{Authorization:request.headers.get('Authorization')||''},
    body:JSON.stringify({...data,handle})
  });
}

export default {
  async fetch(request,env) {
    const origin=request.headers.get('Origin');
    if (!origin || origin!==env.APP_ORIGIN) return fail(403,'origin');
    let response;
    try { response=await route(request,env); } catch { response=fail(503,'unavailable'); }
    const headers=new Headers(response.headers);
    headers.set('Access-Control-Allow-Origin',origin);
    headers.set('Access-Control-Allow-Headers','Content-Type, Authorization');
    headers.set('Access-Control-Allow-Methods','POST, OPTIONS');
    headers.set('Cache-Control','private, no-store');
    headers.set('Vary','Origin');
    headers.set('X-Content-Type-Options','nosniff');
    return new Response(response.body,{status:response.status,headers});
  }
};

export class AccountStore {
  constructor(ctx,env) {
    this.ctx=ctx;
    this.env=env;
    this.sql=ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS account (id TEXT PRIMARY KEY, name TEXT, color TEXT, created INTEGER, salt TEXT, verifier TEXT)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, hash TEXT UNIQUE, device TEXT, created INTEGER, expires INTEGER)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS attempts (at INTEGER)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS account_workspace (revision INTEGER PRIMARY KEY, at INTEGER NOT NULL, data TEXT NOT NULL)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS account_workspace_chunks (revision INTEGER NOT NULL, part INTEGER NOT NULL, data TEXT NOT NULL, PRIMARY KEY (revision,part))');
    this.sql.exec('CREATE TABLE IF NOT EXISTS account_bot_status (id INTEGER PRIMARY KEY CHECK (id=1), publisher TEXT NOT NULL, at INTEGER NOT NULL, report TEXT NOT NULL)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS account_rev_runtime (kind TEXT PRIMARY KEY, publisher TEXT NOT NULL, at INTEGER NOT NULL, report TEXT NOT NULL)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS account_avwap_runtime (kind TEXT PRIMARY KEY, publisher TEXT NOT NULL, at INTEGER NOT NULL, phase TEXT NOT NULL)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS exit_pilot (id INTEGER PRIMARY KEY CHECK (id=1), info TEXT NOT NULL)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS account_reports (id TEXT PRIMARY KEY, at INTEGER NOT NULL, summary TEXT NOT NULL, gzip TEXT NOT NULL)');
  }
  one(query,...args) {return this.sql.exec(query,...args).toArray()[0];}
  async fetch(request) {
    const data=await request.json();
    const key=digest((request.headers.get('Authorization')||'').slice(7));
    // Serialize the verification and write, including across asynchronous scrypt calls.
    return this.ctx.blockConcurrencyWhile(()=>this.run(data,key));
  }

  async run(data,key) {
    const {action,password,handle}=data;
    const now=Date.now(), sql=this.sql;
    if (workspaceActions.has(action)) {
      const authorized=this.one('SELECT id FROM sessions WHERE hash=? AND expires>?',key,now);
      if (!authorized) return fail(401,'expired');
      if (botActions.has(action)) return this.botStatus(data,authorized.id,now);
      if (archiveActions.has(action)) return this.reportArchive(data,now);
      if (pilotActions.has(action)) return this.exitPilot(action,handle,now);
      return this.workspace(data,now);
    }
    sql.exec('DELETE FROM sessions WHERE expires<=?',now);
    sql.exec('DELETE FROM attempts WHERE at<=?',now-attemptWindow);
    const existing=this.one('SELECT * FROM account');
    const session=this.one('SELECT id FROM sessions WHERE hash=?',key);
    const creating=action==='register', entering=action==='login' || creating;
    if (!entering && (!existing || !session)) return fail(401,'expired');
    if (creating && existing) return fail(409,'taken');
    if ((creating || action==='profile') && !validProfile(data)) return fail(400,'profile');
    if (creating && !isPassword(password)) return fail(400,'password');
    if (action==='password' && !isPassword(data.nextPassword)) return fail(400,'password');
    if (entering && !text(data.device,80)) return fail(400,'invalid');

    if (['login','password','delete'].includes(action)) {
      if (!isPassword(password)) return fail(403,'credentials');
      if (!existing) return fail(403,'credentials');
      if (this.one('SELECT count(*) AS n FROM attempts').n>=8) return fail(429,'slow_down');
      const calculated=await derive(password,existing.salt);
      if (!timingSafeEqual(calculated,Buffer.from(existing.verifier,'hex'))) {
        sql.exec('INSERT INTO attempts VALUES (?)',now);
        return fail(403,'credentials');
      }
      sql.exec('DELETE FROM attempts');
    }

    if (creating || action==='password') {
      const salt=random(16);
      const verifier=(await derive(creating ? password : data.nextPassword,salt)).toString('hex');
      if (creating) {
        sql.exec('INSERT INTO account VALUES (?,?,?,?,?,?)',random(16),data.name.trim(),data.color,now,salt,verifier);
      } else {
        sql.exec('UPDATE account SET salt=?, verifier=?',salt,verifier);
        sql.exec('DELETE FROM sessions');
        return Response.json({signedOut:true});
      }
    }
    if (action==='delete') {
      this.ctx.storage.transactionSync(()=>{
        sql.exec('DELETE FROM sessions');
        sql.exec('DELETE FROM account_workspace');
        sql.exec('DELETE FROM account_workspace_chunks');
        sql.exec('DELETE FROM account_bot_status');
        sql.exec('DELETE FROM account_avwap_runtime');
        sql.exec('DELETE FROM account_rev_runtime');
        sql.exec('DELETE FROM account_reports');
        sql.exec('DELETE FROM exit_pilot');
        sql.exec('DELETE FROM account');
      });
      await this.ctx.storage.deleteAlarm().catch(()=>{});
      return Response.json({signedOut:true});
    }
    if (action==='logout' || action==='logoutAll') {
      if (action==='logoutAll') sql.exec('DELETE FROM sessions');
      else sql.exec('DELETE FROM sessions WHERE hash=?',key);
      return Response.json({signedOut:true});
    }
    if (action==='revoke') {
      if (typeof data.id!=='string' || session.id===data.id) return fail(400,'invalid');
      sql.exec('DELETE FROM sessions WHERE id=?',data.id);
    }
    if (action==='profile') sql.exec('UPDATE account SET name=?, color=?',data.name.trim(),data.color);
    let token;
    if (entering) {
      token=random(32);
      key=digest(token);
      sql.exec('INSERT INTO sessions VALUES (?,?,?,?,?)',random(16),key,data.device,now,now+lifetime);
      sql.exec('DELETE FROM sessions WHERE rowid NOT IN (SELECT rowid FROM sessions ORDER BY rowid DESC LIMIT 32)');
    }
    const account=this.one('SELECT id,name,color,created AS createdAt FROM account');
    const devices=sql.exec('SELECT id,device,created,expires,hash=? AS current FROM sessions ORDER BY created DESC',key).toArray();
    return Response.json({account:{...account,handle,...(this.pilotAllowed(handle)?{exitPilot:true}:{})},devices,token});
  }
  pilotRecord() {
    const row=this.one('SELECT info FROM exit_pilot WHERE id=1');
    return row?JSON.parse(row.info):null;
  }
  storePilot(pilot) {
    this.sql.exec('INSERT OR REPLACE INTO exit_pilot VALUES (1,?)',JSON.stringify(pilot));
  }
  pilotJournal() {
    const head=this.one('SELECT revision,at FROM account_workspace ORDER BY revision DESC LIMIT 1');
    if (!head) return {revision:0,at:null,journal:[]};
    const raw=JSON.parse(this.workspaceValue(head.revision));
    const chart=JSON.parse(raw.pusula_terminal_v5||'{}');
    return {...head,journal:chart.journal};
  }
  pilotAllowed(handle) { return this.env.AVWAP_PILOT_HANDLE_HASH===digest(handle); }
  async exitPilot(action,handle,now) {
    // A single configured private account bounds cloud and market-feed usage.
    if (!this.pilotAllowed(handle)) return fail(403,'pilot_unavailable');
    let pilot=this.pilotRecord();
    if (pilot?.state==='running' && now>=pilot.until) {
      pilot={...pilot,state:'complete',endedAt:pilot.until};
      this.storePilot(pilot);
      await this.ctx.storage.deleteAlarm();
    }
    if (action==='workspacePilotStart') {
      if (pilot?.state==='running') return Response.json({pilot});
      if (pilot && now<pilot.until) return fail(409,'pilot_window');
      const head=this.pilotJournal(), rows=seedPilotRows(head.journal);
      if (!rows.length) return fail(409,'pilot_no_rows');
      // Fixed cohort and levels. No mutable workspace pointer is consulted by the alarm.
      pilot={state:'running',revision:head.revision,snapshotAt:head.at,startedAt:now,until:now+PILOT_DURATION,
        rows,polls:0,lastPollAt:null,lastValidAt:null,lastStatus:null};
      await this.ctx.storage.setAlarm(now+100);
      this.storePilot(pilot);
    } else if (action==='workspacePilotStop' && pilot?.state==='running') {
      pilot={...pilot,state:'stopped',endedAt:now};
      this.storePilot(pilot);
      await this.ctx.storage.deleteAlarm();
    } else if (action==='workspacePilotCompare' && pilot) {
      const {revision,at,journal}=this.pilotJournal();
      return Response.json({pilot:{...pilot,rows:comparePilot(pilot,journal)},comparison:{revision,at}});
    }
    return Response.json({pilot});
  }
  async alarm() {
    // Protect only local scheduling; the network read must not hold the account lock.
    const started=await this.ctx.blockConcurrencyWhile(async()=>{
      const current=this.pilotRecord(), now=Date.now();
      if (!current || current.state!=='running') return null;
      if (now>=current.until) {
        this.storePilot({...current,state:'complete',endedAt:current.until});
        return null;
      }
      const liveSlot=await this.ctx.storage.getAlarm();
      if (liveSlot && liveSlot>now+1000) return null;
      await this.ctx.storage.setAlarm(Math.min(current.until,now+PILOT_INTERVAL));
      return current.startedAt;
    });
    if (started===null) return;
    const result=await pilotQuotes();
    const latest=this.pilotRecord(), now=Date.now();
    if (!latest || latest.startedAt!==started || latest.state!=='running' || now>=latest.until) return;
    const seen=observePilot(latest,result,now);
    this.storePilot(seen);
    if (seen.state!=='running') await this.ctx.storage.deleteAlarm();
  }
  botStatus(data,publisher,now) {
    // This is a private, per-device, read-only REV-CZF execution summary.
    // It cannot execute/stop an engine or mutate the shared chart workspace.
    if(data.action==='workspaceRevRuntime'){
      if(data.kind!==undefined){
        const q=data.report,count=n=>Number.isSafeInteger(n)&&n>=0&&n<=100000,
          money=n=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<=1e12;
        if(!['desktop','mobile'].includes(data.kind)||!q||typeof q!=='object'||Array.isArray(q)||
          !['running','waiting','stopped'].includes(q.phase)||
          !Number.isSafeInteger(q.sessionStart)||q.sessionStart<=0||q.sessionStart>now+300000||
          !Array.isArray(q.symbols)||q.symbols.length>20||!q.symbols.every(v=>typeof v==='string'&&/^[A-Z0-9]{2,25}USDT$/.test(v))||
          !['15m','30m','1h','2h','4h','6h','12h','1d','all'].includes(q.frame)||
          !['rev25','rev50','rev75'].includes(q.strategy)||
          ![q.open,q.closed,q.long,q.short].every(count)||q.long+q.short!==q.open||
          ![q.net,q.cash,q.initialCash].every(money)||q.initialCash<=0||(q.leverage!==undefined&&(!Number.isInteger(q.leverage)||q.leverage<1||q.leverage>10))||(q.allocation!==undefined&&!['fixed','percent'].includes(q.allocation))||(q.amount!==undefined&&(!money(q.amount)||q.amount<=0||q.allocation==='percent'&&q.amount>100))) return fail(400,'rev_runtime');
        const old=this.one('SELECT publisher,at,report FROM account_rev_runtime WHERE kind=?',data.kind);
        const prior=old?JSON.parse(old.report):null;
        // An idle tab with no ownership must not replace a newer running session.
        if(old&&old.publisher!==publisher&&q.phase!=='running'&&prior?.sessionStart!==q.sessionStart&&now-old.at<45000)
          return fail(409,'rev_publisher');
        if(!prior||q.sessionStart>=prior.sessionStart||old.publisher===publisher){
          const {phase,sessionStart,symbols,frame,strategy,open,closed,long,short,net,cash,initialCash,leverage,allocation,amount}=q;
          this.sql.exec('INSERT OR REPLACE INTO account_rev_runtime VALUES (?,?,?,?)',data.kind,publisher,now,JSON.stringify({phase,sessionStart,symbols,frame,strategy,open,closed,long,short,net,cash,initialCash,leverage,allocation,amount}));
        }
      }
      const states={};
      for(const kind of ['desktop','mobile']){
        const row=this.one('SELECT publisher,at,report FROM account_rev_runtime WHERE kind=?',kind);
        if(!row){states[kind]=null;continue;}
        const report=JSON.parse(row.report);
        const fresh=Boolean(this.one('SELECT id FROM sessions WHERE id=? AND expires>?',row.publisher,now))&&now-row.at<45000;
        states[kind]={...report,phase:report.phase==='stopped'?'stopped':fresh?report.phase:'stale',at:row.at,fresh};
      }
      return Response.json({states});
    }

    if (data.action==='workspaceAvwapRuntime') {
      // Keep the independent, compact runtime state outside workspace revisions.
      if (data.kind!==undefined) {
        if (!['desktop','mobile'].includes(data.kind) || !['running','scanning','stopped','blocked'].includes(data.phase))
          return fail(400,'bot_runtime');
        const old=this.one('SELECT publisher,at FROM account_avwap_runtime WHERE kind=?',data.kind);
        if (data.phase!=='stopped' || !old || old.publisher===publisher)
          this.sql.exec('INSERT OR REPLACE INTO account_avwap_runtime VALUES (?,?,?,?)',data.kind,publisher,now,data.phase);
      }
      const states={};
      for (const kind of ['desktop','mobile']) {
        const row=this.one('SELECT publisher,at,phase FROM account_avwap_runtime WHERE kind=?',kind);
        if (!row) { states[kind]={phase:'unknown',at:null}; continue; }
        const authorized=this.one('SELECT id FROM sessions WHERE id=? AND expires>?',row.publisher,now);
        const phase=!authorized || (row.phase!=='stopped' && now-row.at>=45000) ? 'stale' : row.phase;
        states[kind]={phase,at:row.at};
      }
      return Response.json({states});
    }
    const row=this.one('SELECT publisher,at,report FROM account_bot_status WHERE id=1');
    const live=row && now-row.at<120_000 && this.one('SELECT id FROM sessions WHERE id=? AND expires>?',row.publisher,now);
    if (data.action==='workspaceBotStatus') {
      const saved=row?JSON.parse(row.report):[];
      // Older publishers stored just the bot array and remain compatible.
      const {bots,health}=Array.isArray(saved)?{bots:saved}:saved;
      return Response.json({at:row?.at||null,fresh:Boolean(live),bots,...(health?{health}:{})});
    }
    if (data.action==='workspaceBotStop') {
      this.sql.exec('DELETE FROM account_bot_status WHERE id=1 AND publisher=?',publisher);
      return Response.json({ok:true});
    }
    if (live && row.publisher!==publisher) return fail(409,'bot_publisher');
    if (!Array.isArray(data.bots) || data.bots.length>60) return fail(400,'bot_report');
    const ids=new Set(), summary=[];
    for (const bot of data.bots) {
      if (!bot || typeof bot!=='object' || !text(bot.id,64) || ids.has(bot.id) || !text(bot.name,80) ||
          !text(bot.type,60) || !['active','paused','expired'].includes(bot.status) ||
          (bot.lastCheckAt!==null && (!Number.isSafeInteger(bot.lastCheckAt) || bot.lastCheckAt<0 ||
            bot.lastCheckAt>now+300_000)) ||
          !Number.isSafeInteger(bot.matches) || bot.matches<0 || bot.matches>10000 ||
          !Array.isArray(bot.symbols) || bot.symbols.length>6 || !bot.symbols.every(sym=>text(sym,40))) {
        return fail(400,'bot_report');
      }
      ids.add(bot.id);
      const {id,name,type,status,lastCheckAt,matches,symbols}=bot;
      summary.push({id,name,type,status,lastCheckAt,matches,symbols});
    }
    let health;
    if (data.health!==undefined) {
      const h=data.health;
      const count=n=>Number.isSafeInteger(n) && n>=0 && n<=10000;
      const stamp=n=>Number.isSafeInteger(n) && n>0 && n<=now+300000;
      if (!h || typeof h!=='object' || Array.isArray(h) || !stamp(h.asOf) ||
          !count(h.total) || !count(h.fresh) || !count(h.missing) || h.fresh+h.missing>h.total ||
          !(h.lastAt===null || stamp(h.lastAt) && h.lastAt<=h.asOf) || (h.fresh>0 && h.lastAt===null)) return fail(400,'bot_health');
      const {asOf,total,fresh,missing,lastAt}=h;
      health={asOf,total,fresh,missing,lastAt};
    }
    this.sql.exec('INSERT OR REPLACE INTO account_bot_status VALUES (1,?,?,?)',publisher,now,JSON.stringify(health?{bots:summary,health}:summary));
    return Response.json({at:now});
  }

  reportArchive(data,now) {
    const sql=this.sql;
    if (data.action==='workspaceArchiveList') {
      return Response.json({reports:sql.exec('SELECT at,summary FROM account_reports ORDER BY at DESC').toArray()
        .map(row=>({...JSON.parse(row.summary),savedAt:row.at}))});
    }
    if (typeof data.id!=='string' || !/^[a-f0-9]{64}$/.test(data.id)) return fail(400,'report_id');
    if (data.action==='workspaceArchiveGet') {
      const row=this.one('SELECT gzip FROM account_reports WHERE id=?',data.id);
      return row?Response.json({gzip:row.gzip}):fail(404,'report_not_found');
    }
    const s=data.summary;
    if (typeof data.gzip!=='string' || data.gzip.length<28 || data.gzip.length>512*1024 ||
        !/^H4sI[A-Za-z0-9+/]*={0,2}$/.test(data.gzip) || data.gzip.length%4!==0 ||
        !s || !text(s.name,120) || !text(s.symbol,60) || !text(s.label,60) ||
        !Number.isSafeInteger(s.from) || !Number.isSafeInteger(s.to) ||
        s.from>s.to || Math.max(Math.abs(s.from),Math.abs(s.to))>8.64e15 ||
        !Number.isSafeInteger(s.count) || s.count<0 || s.count>100000) return fail(400,'report_data');
    return this.ctx.storage.transactionSync(()=>{
      if (this.one('SELECT id FROM account_reports WHERE id=?',data.id)) return Response.json({saved:true});
      if (this.one('SELECT COUNT(*) AS n FROM account_reports').n>=60) return fail(409,'report_quota');
      const summary={runId:data.id,name:s.name,symbol:s.symbol,label:s.label,from:s.from,to:s.to,count:s.count};
      sql.exec('INSERT INTO account_reports VALUES (?,?,?,?)',data.id,now,JSON.stringify(summary),data.gzip);
      return Response.json({saved:true});
    });
  }

  workspaceValue(revision) {
    const row=this.one('SELECT data FROM account_workspace WHERE revision=?',revision);
    if (!row) return null;
    if (!row.data.startsWith(workspaceChunksPrefix)) return row.data;
    const expected=Number(row.data.slice(workspaceChunksPrefix.length));
    const chunks=this.sql.exec('SELECT part,data FROM account_workspace_chunks WHERE revision=? ORDER BY part',revision).toArray();
    if (!Number.isSafeInteger(expected) || expected<1 || chunks.length!==expected || chunks.some((chunk,index)=>chunk.part!==index))
      throw Error('Workspace revision incomplete');
    return chunks.map(chunk=>chunk.data).join('');
  }

  insertWorkspace(revision,now,value) {
    const sql=this.sql;
    if (Buffer.byteLength(value,'utf8')<=workspaceInlineLimit) {
      sql.exec('INSERT INTO account_workspace VALUES (?,?,?)',revision,now,value);
      return;
    }
    let part=0;
    for (let start=0; start<value.length;) {
      let end=Math.min(start+workspaceChunkChars,value.length);
      const next=value.charCodeAt(end);
      // Keep both UTF-16 units of a supplementary character in the same SQL value.
      if (next>=0xDC00 && next<=0xDFFF) end--;
      sql.exec('INSERT INTO account_workspace_chunks VALUES (?,?,?)',revision,part++,value.slice(start,end));
      start=end;
    }
    sql.exec('INSERT INTO account_workspace VALUES (?,?,?)',revision,now,workspaceChunksPrefix+part);
  }

  workspace(data,now) {
    const sql=this.sql;
    const head=this.one('SELECT revision,at FROM account_workspace ORDER BY revision DESC LIMIT 1');
    const revision=head?.revision||0;
    const snapshot=(known)=>Response.json({revision,at:head?.at||null,
      ...(known!==revision ? {data:revision ? JSON.parse(this.workspaceValue(revision)) : null} : {})});
    if (data.action==='workspaceGet') return snapshot(data.revision);
    if (data.action==='workspaceJournalGet') {
      if(data.revision===revision)return Response.json({revision,at:head?.at||null});
      const workspace=revision?JSON.parse(this.workspaceValue(revision)):{};
      const chart=JSON.parse(workspace.pusula_terminal_v5||'{}');
      return Response.json({revision,at:head?.at||null,journal:Array.isArray(chart.journal)?chart.journal:[],timezone:typeof chart.set?.tz==='string'?chart.set.tz:'Europe/Istanbul'});
    }
    if (data.action==='workspaceHistory') {
      return Response.json({versions:sql.exec('SELECT revision,at FROM account_workspace ORDER BY revision DESC').toArray()});
    }
    if (data.revision!==revision) return fail(409,'workspace_conflict');
    let stored;
    if (data.action==='workspaceRestore') {
      if (!Number.isSafeInteger(data.version)) return fail(400,'invalid');
      stored=this.workspaceValue(data.version);
      if (stored===null) return fail(404,'not_found');
    } else {
      if (!validWorkspace(data.data)) return fail(400,'workspace_data');
      stored=JSON.stringify(data.data);
    }
    const current=revision ? this.workspaceValue(revision) : null;
    if (stored===current) return Response.json({revision,at:head.at});
    this.ctx.storage.transactionSync(()=>{
      this.insertWorkspace(revision+1,now,stored);
      sql.exec('DELETE FROM account_workspace_chunks WHERE revision<=?',revision+1-8);
      sql.exec('DELETE FROM account_workspace WHERE revision<=?',revision+1-8);
    });
    return Response.json({revision:revision+1,at:now});
  }
}
