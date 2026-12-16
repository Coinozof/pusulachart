// Loopback-only account demo. No production credentials or persistent test users.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {Miniflare} from 'miniflare';

const port=Number(process.env.PORT||8789);
const origin='http://127.0.0.1:'+port;
const mf=new Miniflare({modules:true,scriptPath:fileURLToPath(new URL('./accounts.mjs',import.meta.url)),
  compatibilityDate:'2026-03-01',compatibilityFlags:['nodejs_compat'],bindings:{APP_ORIGIN:origin},
  durableObjects:{ACCOUNTS:{className:'AccountStore',useSQLite:true}}});
await mf.ready;
const server=createServer(async(req,res)=>{
  try {
    if(req.headers.host!==new URL(origin).host) return res.writeHead(403).end();
    if(['/v1/account','/v1/account/workspace'].includes(req.url) && req.method==='POST'){
      const response=await mf.dispatchFetch(origin+req.url,{method:'POST',body:req,duplex:'half',headers:{
        origin:req.headers.origin||'','content-type':req.headers['content-type']||'',
        authorization:req.headers.authorization||''
      }});
      res.writeHead(response.status,{'Content-Type':'application/json','Cache-Control':'no-store'});
      return res.end(await response.text());
    }
    const script=['/account-workspace.js','/avwap3x-sim.js','/avwap3x-panel.js','/avwap3x-universe.js'].find(path=>path===req.url.split('?')[0]);
    if(script && req.method==='GET'){
      const js=await readFile(new URL('..'+script,import.meta.url));
      return res.writeHead(200,{'Content-Type':'application/javascript; charset=utf-8'}).end(js);
    }
    if(req.url.split('?')[0]==='/' && req.method==='GET'){
      const html=await readFile(new URL('../index.html',import.meta.url));
      return res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(html);
    }
    res.writeHead(404).end();
  } catch { res.writeHead(500).end(); }
});
server.listen(port,'127.0.0.1',()=>console.log(origin));
for (const signal of ['SIGINT','SIGTERM']) process.once(signal,async()=>{server.close();await mf.dispose();});
