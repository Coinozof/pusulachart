// One SQLite Durable Object per canonical username. No account directory or client-supplied roles.
import {Buffer} from 'node:buffer';
import {createHash, randomBytes, scrypt, timingSafeEqual} from 'node:crypto';

const lifetime = 7 * 24 * 60 * 60 * 1000;
const attemptWindow = 15 * 60 * 1000;
const random = bytes => randomBytes(bytes).toString('hex');
const digest = value => createHash('sha256').update(value).digest('hex');
const fail = (status, error) => Response.json({error}, {status});
const actions = new Set(['register','login','session','profile','password','revoke','logout','logoutAll','delete']);
const isPassword = value => typeof value==='string' && value.length<=128 && [...value].length>=15;
const text = (value,max) => typeof value==='string' && value.trim() && value.length<=max && !/[\u0000-\u001f\u007f]/u.test(value);
const validProfile = data => text(data.name,60) && typeof data.color==='string' && /^#[0-9a-f]{6}$/i.test(data.color);
const derive = (password,salt) => new Promise((resolve,reject)=>{
  scrypt(password,salt,32,{N:32768,r:8,p:3,maxmem:64*1024*1024},(err,bytes)=>err ? reject(err) : resolve(bytes));
});

async function readBody(request) {
  if (!request.body || Number(request.headers.get('Content-Length'))>4096) return null;
  const reader=request.body.getReader(), bytes=new Uint8Array(4096);
  let length=0;
  for (;;) {
    const {done,value}=await reader.read();
    if (done) break;
    if (length+value.length>bytes.length) { await reader.cancel(); return null; }
    bytes.set(value,length);
    length+=value.length;
  }
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,length)));
}

async function route(request,env) {
  if (new URL(request.url).pathname!=='/v1/account') return fail(404,'not_found');
  if (request.method==='OPTIONS') return new Response(null,{status:204});
  if (request.method!=='POST') return fail(405,'method');
  if (request.headers.get('Content-Type')?.split(';')[0].trim()!=='application/json') return fail(415,'content_type');
  let data;
  try { data=await readBody(request); } catch { return fail(400,'invalid'); }
  if (!data || !actions.has(data.action) || typeof data.handle!=='string') return fail(400,'invalid');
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
  constructor(ctx) {
    this.ctx=ctx;
    this.sql=ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS account (id TEXT PRIMARY KEY, name TEXT, color TEXT, created INTEGER, salt TEXT, verifier TEXT)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, hash TEXT UNIQUE, device TEXT, created INTEGER, expires INTEGER)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS attempts (at INTEGER)');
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
      sql.exec('DELETE FROM sessions');
      sql.exec('DELETE FROM account');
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
    return Response.json({account:{...account,handle},devices,token});
  }
}
