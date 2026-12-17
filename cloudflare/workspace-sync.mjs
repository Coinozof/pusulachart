import {isSiteOrigin} from './site-origin.mjs';
const origin = 'https://coinozof.github.io';
const roomPath = /^\/v1\/workspace\/([a-f0-9]{32})$/;
const deviceKey = /^[a-f0-9]{64}$/;
const limit = 1024 * 1024;
const historyLimit = 8;
const inviteDuration = 300_000;
const cryptoHex = size => [...crypto.getRandomValues(new Uint8Array(size))].map(byte=>byte.toString(16).padStart(2,'0')).join('');
const hash = async value => {
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
  return [...new Uint8Array(bytes)].map(byte=>byte.toString(16).padStart(2,'0')).join('');
};

const reply=(data,status=200)=>Response.json(data,{status});
const error=(message,status)=>reply({error:message},status);

export default {
  async fetch(request,env) {
    const path=new URL(request.url).pathname;
    if(path==='/v1/config' && request.method==='GET') return reply({workspaceSync:1,historyLimit});
    const match=roomPath.exec(path);
    if(!match) return error('Bulunamadı.',404);
    const client=request.headers.get('Origin');
    if(!isSiteOrigin(client,origin,env.APP_EXTRA_ORIGIN)) return error('Geçersiz kaynak.',403);
    const response=request.method==='OPTIONS' ? new Response(null,{status:204})
      : request.method==='POST' ? await env.WORKSPACES.get(env.WORKSPACES.idFromName(match[1])).fetch(request)
      : error('Geçersiz yöntem.',405);
    const headers=new Headers(response.headers);
    headers.set('Access-Control-Allow-Origin',client);
    headers.set('Vary','Origin');
    headers.set('Access-Control-Allow-Headers','Content-Type, Authorization');
    headers.set('Access-Control-Allow-Methods','POST, OPTIONS');
    headers.set('Cache-Control','no-store');
    return new Response(response.body,{status:response.status,headers});
  }
};

const object=value=>value && typeof value==='object' && !Array.isArray(value);
const label=(value,size)=>typeof value==='string' && value.length<=size && value.trim().length>0;
const key=(value,size)=>label(value,size) && !/[\u0000-\u001F\u007F]/u.test(value)
  && !['__proto__','constructor','prototype'].includes(value);

function validWorkspace(data) {
  if(!object(data) || !Array.isArray(data.layouts) || data.layouts.length>160
      || !Array.isArray(data.lists) || data.lists.length>10 || !Array.isArray(data.spot) || data.spot.length>250) return false;
  const layouts=new Set(), lists=new Set();
  for(const record of data.layouts) {
    if(!object(record) || !label(record.name,80) || !object(record.snapshot)
        || (record.drawings!==undefined && !object(record.drawings))) return false;
    if(layouts.has(record.name)) return false;
    layouts.add(record.name);
  }
  for(const list of data.lists) {
    if(!object(list) || !key(list.id,80) || !label(list.name,48) || lists.has(list.id)
        || !Array.isArray(list.pairs) || list.pairs.length>25 || !list.pairs.every(value=>key(value,80))
        || new Set(list.pairs).size!==list.pairs.length) return false;
    lists.add(list.id);
  }
  return data.spot.every(value=>key(value,80));
}

async function readInput(request) {
  if(Number(request.headers.get('Content-Length'))>limit) return null;
  const reader=request.body?.getReader();
  if(!reader) return null;
  const parts=[];
  let size=0;
  for(;;) {
    const {done,value}=await reader.read();
    if(done) break;
    size+=value.byteLength;
    if(size>limit) {await reader.cancel();return null;}
    parts.push(value);
  }
  const bytes=new Uint8Array(size);
  let offset=0;
  for(const part of parts) {bytes.set(part,offset);offset+=part.byteLength;}
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes), (key,value)=>{
    if(key==='__proto__') throw Error('Geçersiz alan.');
    return value;
  });
}

export class WorkspaceStore {
  constructor(context) {
    this.storage=context.storage;
    this.sql=context.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS devices (id TEXT PRIMARY KEY)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS invites (issuer TEXT PRIMARY KEY, code TEXT UNIQUE, expires INTEGER)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS versions (revision INTEGER PRIMARY KEY, at INTEGER, data TEXT)');
  }

  one(query,...args) { return this.sql.exec(query,...args).toArray()[0]; }
  devices() {return this.one('SELECT count(*) AS count FROM devices').count;}
  member(id) {return this.one('SELECT id FROM devices WHERE id=?',id);}
  head() {return this.one('SELECT revision,at FROM versions ORDER BY revision DESC LIMIT 1');}
  data(revision) {return this.one('SELECT data FROM versions WHERE revision=?',revision);}
  snapshot(known) {
    const head=this.head();
    return {...head,devices:this.devices(),...(known!==head.revision?{data:JSON.parse(this.data(head.revision).data)}:{})};
  }
  write(revision,data) {
    this.sql.exec('INSERT INTO versions VALUES(?,?,?)',revision,Date.now(),data);
    this.sql.exec('DELETE FROM versions WHERE revision<=?',revision-historyLimit);
    return this.snapshot(revision);
  }

  async fetch(request) {
    const token=request.headers.get('Authorization')?.slice(7);
    if(!request.headers.get('Authorization')?.startsWith('Bearer ') || !deviceKey.test(token || '')) {
      return error('Cihaz anahtarı geçersiz.',401);
    }
    let input;
    try {input=await readInput(request);}
    catch {return error('Eşitleme isteği geçersiz.',400);}
    if(input===null) return error('Eşitleme isteği çok büyük veya boş.',413);
    if(!object(input)) return error('Eşitleme isteği geçersiz.',400);
    const id=await hash(token);
    const action=input.action;
    // Hash before the transaction; membership, invite use and version writes share one transaction.
    const invite=action==='invite' ? cryptoHex(24) : '';
    const inviteKey=invite ? await hash(invite)
      : action==='join' && typeof input.code==='string' && /^[a-f0-9]{48}$/.test(input.code) ? await hash(input.code) : '';
    return this.storage.transactionSync(()=>{
      const member=this.member(id);
      const head=this.head();
      if(action==='create') {
        if(member) return reply(this.snapshot());
        if(head) return error('Eşitleme alanı zaten var.',409);
        if(!validWorkspace(input.data)) return error('Düzen veya izleme listesi geçersiz.',400);
        this.sql.exec('INSERT INTO devices VALUES(?)',id);
        this.write(1,JSON.stringify(input.data));
        return reply(this.snapshot());
      }
      if(action==='join') {
        if(member) return reply(this.snapshot());
        const row=inviteKey && this.one('SELECT issuer FROM invites WHERE code=? AND expires>?',inviteKey,Date.now());
        if(!row || !this.member(row.issuer)) return error('Kod kullanılmış veya süresi dolmuş.',404);
        if(this.devices()>=8) return error('En fazla 8 cihaz bağlanabilir.',409);
        this.sql.exec('INSERT INTO devices VALUES(?)',id);
        this.sql.exec('DELETE FROM invites WHERE issuer=?',row.issuer);
        return reply(this.snapshot());
      }
      if(!member) return error('Bu cihaz eşitleme alanına bağlı değil.',401);
      if(action==='get') return reply(this.snapshot(input.revision));
      if(action==='invite') {
        const expires=Date.now()+inviteDuration;
        this.sql.exec('DELETE FROM invites WHERE expires<=?',Date.now());
        this.sql.exec('INSERT OR REPLACE INTO invites VALUES(?,?,?)',id,inviteKey,expires);
        return reply({code:invite,expires});
      }
      if(action==='history') {
        return reply({versions:this.sql.exec('SELECT revision,at FROM versions ORDER BY revision DESC').toArray()});
      }
      if(action==='leave') {
        this.sql.exec('DELETE FROM invites WHERE issuer=?',id);
        this.sql.exec('DELETE FROM devices WHERE id=?',id);
        if(!this.devices()) {
          this.sql.exec('DELETE FROM invites');
          this.sql.exec('DELETE FROM versions');
        }
        return reply({ok:true});
      }
      if(action!=='save' && action!=='restore') return error('İşlem bulunamadı.',404);
      if(input.revision!==head.revision) return error('Başka bir cihaz yeni bir sürüm kaydetti.',409);
      if(action==='save') {
        if(!validWorkspace(input.data)) return error('Düzen veya izleme listesi sınırı aşıldı.',400);
        const data=JSON.stringify(input.data);
        if(data===this.data(head.revision).data) return reply(this.snapshot(head.revision));
        return reply(this.write(head.revision+1,data));
      }
      const saved=Number.isSafeInteger(input.version) && this.data(input.version);
      if(!saved) return error('Sürüm geçmişte bulunamadı.',404);
      if(input.version!==head.revision) this.write(head.revision+1,saved.data);
      return reply(this.snapshot());
    });
  }
}
