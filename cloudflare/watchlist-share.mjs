const maxBytes=900*1024;
const types=/^text\/html(?:;|$)/i;
const publicUrl=id=>'https://www.tradingview.com/watchlists/'+id+'/';

export function parseTradingViewPage(html,id){
 const script=/<script\b[^>]*type=["']application\/prs\.init-data\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
 for(const m of html.matchAll(script)){
  let obj;try{obj=JSON.parse(m[1]);}catch{continue;}
  const list=obj?.sharedWatchlist?.list;
  if(String(list?.id)!==id||typeof list.name!=='string'||!Array.isArray(list.symbols))continue;
  if(list.symbols.length>1000||!list.symbols.every(x=>typeof x==='string'&&x.length<=150&&!/[\u0000-\u001f\u007f]/.test(x)))return null;
  const name=list.name.trim().replace(/[\u0000-\u001f\u007f]/g,' ').slice(0,48);
  return {name:name||'TradingView listesi',symbols:list.symbols};
 }
 return null;
}
const fail=(status,error)=>Response.json({error},{status});
async function cappedText(response){
 const reader=response.body?.getReader();
 if(!reader)return null;
 let count=0,text='';const decoder=new TextDecoder();
 while(true){
  const {done,value}=await reader.read();
  if(done)return text+decoder.decode();
  count+=value.length;
  if(count>maxBytes){await reader.cancel();return null;}
  text+=decoder.decode(value,{stream:true});
 }
}
export async function routeWatchlistShare(request,env,load=fetch){
 if(request.method==='OPTIONS')return new Response(null,{status:204});
 if(request.method!=='POST')return fail(405,'method');
 if(request.headers.get('Content-Type')?.split(';')[0].trim()!=='application/json')return fail(415,'content_type');
 const reader=request.body?.getReader(),decoder=new TextDecoder();let body='',size=0;
 if(!reader)return fail(400,'watchlist_id');
 for(;;){
  const {done,value}=await reader.read();if(done)break;
  size+=value.length;if(size>256){await reader.cancel();return fail(400,'watchlist_id');}
  body+=decoder.decode(value,{stream:true});
 }
 let raw;try{raw=JSON.parse(body+decoder.decode());}catch{return fail(400,'watchlist_id');}
 const id=raw?.id;
 // Accept only a bounded numeric list ID. There is no user-supplied upstream
 // host, path, header, redirect, account credential or exchange data.
 if(typeof id!=='string'||!/^\d{1,12}$/.test(id))return fail(400,'watchlist_id');
 if(env.WATCH_IMPORT_LIMIT && !(await env.WATCH_IMPORT_LIMIT.limit({key:request.headers.get('CF-Connecting-IP')||'local'})).success)
  return fail(429,'slow_down');
 try{
  const upstream=await load(publicUrl(id),{redirect:'manual',signal:AbortSignal.timeout(10000),headers:{Accept:'text/html'}});
  if(upstream.status===404||upstream.status===403)return fail(404,'watchlist_not_public');
  if(!upstream.ok||!types.test(upstream.headers.get('content-type')||''))return fail(502,'watchlist_unavailable');
  const html=await cappedText(upstream);
  if(!html)return fail(502,'watchlist_unavailable');
  const data=parseTradingViewPage(html,id);
  return data?Response.json(data):fail(404,'watchlist_not_public');
 }catch{return fail(502,'watchlist_unavailable');}
}
