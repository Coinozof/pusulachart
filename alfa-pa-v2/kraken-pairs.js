// Cloud paper cards use Kraken Spot. The chart and each venue have distinct keys;
// only the worker resolves the final pair id and validates it again on Start.
(function(root,make){
 const api=make();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.PusulaAlfaKrakenPairs=api;
})(globalThis,()=>{
 'use strict';
 const pattern=/^[A-Z0-9]{2,25}USDT$/;
 const name=item=>typeof item==='string'?item:item?.s||item?.sym||item?.symbol||item?.id||'';
 function symbol(item){
   const s=String(name(item)).trim().toUpperCase().replace(/^(BINANCE|KRAKEN):/,'').replace(/(\.P|-KRAKEN)$/,'').replace('/','');
   return pattern.test(s)?(s==='XBTUSDT'?'BTCUSDT':s):null;
 }
 const label=s=>s.slice(0,-4)+'/USDT';
 function online(payload){
   if(!Array.isArray(payload?.error)||payload.error.length||!payload.result||typeof payload.result!=='object'||Array.isArray(payload.result))throw Error('Kraken parite listesi alınamadı.');
   const counts=new Map();
   for(const row of Object.values(payload.result)){
     if(row?.status!=='online')continue;
     const ws=typeof row.wsname==='string'?row.wsname.replace('/',''):null;
     for(const name of new Set([row.altname,ws])){
       if(typeof name!=='string'||!pattern.test(name)||name==='BTCUSDT')continue;
       counts.set(name,(counts.get(name)||0)+1);
     }
   }
   return [...counts].filter(([,n])=>n===1).map(([s])=>symbol(s)).sort();
 }
 let validUntil=0,cache=null,pending=null;
 async function load(){
   if(cache&&Date.now()<validUntil)return cache;
   if(!pending)pending=(async()=>{
     const res=await fetch('https://api.kraken.com/0/public/AssetPairs',{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8000)});
     if(!res.ok)throw Error('Kraken HTTP '+res.status);
     const list=online(await res.json());
     if(!list.length)throw Error('Kraken USDT listesi boş.');
     cache=list;validUntil=Date.now()+60000;return list;
   })().finally(()=>{pending=null;});
   return pending;
 }
 function members(h,scope,radar=''){
   const lists=h?.favLists||[],items=l=>l?.pairs||l?.syms||l?.items||[];
   const all=()=>lists.flatMap(items).concat(Array.isArray(h?.favs)?h.favs:[]);
   let raw=[];
   if(/^(?:kraken|pair):[A-Z0-9]{2,25}USDT$/.test(scope))raw=[scope.split(':')[1]];
   else if(scope==='current')raw=[h?.curSym];
   else if(scope==='all_favs')raw=all();
   else if(scope?.startsWith('fl:'))raw=items(lists.find(l=>'fl:'+l.id===scope));
   else if(scope==='radar_auto'||scope==='radar'){
     const list=lists.find(l=>String(l.id)===radar||l.name===radar);
     raw=list?items(list):scope==='radar_auto'?all():[];
   }
   return raw;
 }
 function explicitSpot(h,scope,radar){
   return scope?.startsWith('kraken:')||members(h,scope,radar).some(m=>m?.src==='kraken'||/^kraken:|-kraken$/i.test(name(m)));
 }
 function symbols(h,scope,radar){
   const pairs=[...new Set(members(h,scope,radar).map(symbol).filter(Boolean))];
   if(!pairs.length||pairs.length>20)throw Error('Kraken Bulut Botu için 1–20 USDT paritesi seçiniz.');
   return pairs;
 }
 // A paper venue is not an alternative feed for a historical strategy run.
 // Never convert an explicit spot selection into a USDT perpetual or vice versa.
 const supports=(key,s)=>pattern.test(s)&&(key==='rev'?s==='BTCUSDT':key==='avwap'?s.length<=20:key==='alfa');
 function cloudCard(state,cloud,h,radar){
   const scope=state.values?.scope||'',testing=scope.startsWith('test:'),spot=scope.startsWith('kraken:');
   if(!cloud&&!testing&&!spot)return state;
   const scopes=state.scopes.filter(([id])=>!id.startsWith('pair:'));
   if(cloud)scopes.unshift(['__pair_search','Kraken Spot · Parite seç']);
   const direct=/^(kraken|test|pair):/.test(scope),sym=direct?symbol(scope.split(':')[1]):scope==='current'?symbol(h?.curSym):null;
   if(direct&&sym)scopes.push([scope,testing?sym+'.P · Binance test':label(sym)+' · Kraken Spot']);
   const cloudOnly=spot||cloud&&(direct&&!testing||scope==='current')||explicitSpot(h,scope,radar);
   return {...state,scopes,krakenPairs:cloud?api:null,
     market:(sym?label(sym)+' · ':'')+(testing?'Binance USD-M · Geçmiş test':!cloud?'Kraken Spot · Bulut oturumu gerekli':cloudOnly?'Kraken Spot · Sanal':'Bulut: Kraken Spot · Test: Binance USD-M'),
     canStart:state.canStart&&!testing&&(cloud||!spot),canBacktest:state.canBacktest&&!cloudOnly};
 }
 function testScope(h,scope,radar,cloud){
   if(explicitSpot(h,scope,radar)||cloud&&(scope==='current'||scope?.startsWith('pair:')))throw Error('Kraken Spot seçili. Geçmiş test için Binance USD-M seçin.');
   return scope.replace(/^test:/,'pair:');
 }
 const api=Object.freeze({symbol,label,online,load,symbols,explicitSpot,supports,cloudCard,testScope});
 return api;
});
