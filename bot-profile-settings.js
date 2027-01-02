/* The chart profile is a form preset, never a paper engine or an authorization.
 * Only successful card saves update it. No ledger, test evidence, alarms, wallet
 * state, connection details, order controls or start flags enter a snapshot. */
(function (root) {
 'use strict';
 const keys=['avwap','czf','alfa','ict','senior','hybrid','sniper','star','bakome','darula','apex','fractal','rev','obvx','range'];
 const alias={rev:['rbb','rev-czf','rbb-czf'],range:['gerar','gerar-czf'],alfa:['alfa-v2']};
 const frames=['2h','4h','6h','8h','12h'];
 const policy=root.PusulaBotSettingsPolicy;
 const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 const validScope=s=>typeof s==='string'&&s.length<=320&&/^(?:(?:fl|one):[^\s<>@]+|(?:pair|test|kraken):[A-Za-z0-9_.-]+|current|radar|radar_auto|validated|all_favs|all)$/.test(s);
 const period=n=>Number.isSafeInteger(n)&&n>=1;
 const factor=n=>Number.isFinite(n)&&n>=.1&&Math.abs(n*10-Math.round(n*10))<1e-7;
 const date=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))?s:'';
 function rangePart(x){
     if(!object(x))return;
     const from=date(x.from),to=date(x.to);
     const {scope,frame,cash}=x;
     if(!validScope(scope)||!['all',...frames].includes(frame)||!Number.isFinite(cash)||cash<=0||
       !from||!to||from>to||x.period!=null&&!period(x.period)||x.multiplier!=null&&!factor(x.multiplier))return;
     const parameters=[];
     for(const p of Array.isArray(x.parameters)?x.parameters:[]){
       if(!p||typeof p.symbol!=='string'||!/^[A-Z0-9]{1,25}USDT$/.test(p.symbol)||
          !frames.includes(p.frame)||!period(p.period)||!factor(p.multiplier))continue;
       parameters.push({symbol:p.symbol,frame:p.frame,period:p.period,multiplier:p.multiplier});
     }
     return {scope,frame,cash,from,to,period:x.period??null,multiplier:x.multiplier??null,parameters};
 }
 function clean(key,x){
   if(!object(x))return;
   if(key==='range'){
     const part=rangePart(x);
     if(!part)return;
     const groups=Array.isArray(x.groups)?x.groups.map(rangePart).filter(g=>g?.parameters.length):[];
     return {...part,groups};
   }
   const from=date(x.from),to=date(x.to);
   if(!object(x.values)||!validScope(x.values.scope)||typeof x.values.strategy!=='string'||
      !/^[a-zA-Z0-9._:+-]{1,100}$/.test(x.values.strategy))return;
   // Normalize projects only the card's declared fields. cash / available are
   // the configured inputs from KAYDET, never a lane's remaining balance.
   let values;
   try{values=policy.normalize(x.values);}catch{return;}
   if(!values.frame||!(values.cash>0))return;
   return {values,from,to};
 }
 function owner(){
   const c=root.__pcPaperContext?.();
   if(!c||c.pending&&!c.owner)return undefined;
   return c.owner||null; // Opaque workspace ID, not an e-mail or login handle.
 }
 const mounted=new Map();
 let identity,selected={},saved={},layers={};
 function current(){
   const id=owner();
   if(identity!==id){identity=id;selected={};saved={};layers={};}
   return id!==undefined;
 }
 function valid(s){const id=owner();return id!==undefined&&object(s)&&s.version===1&&s.owner===id&&object(s.cards);}
 function parse(s){
   const result={};
   if(valid(s))for(const key of keys){
     const v=clean(key,s.cards[key]??alias[key]?.map(k=>s.cards[k]).find(object));
     if(v)result[key]=v;
   }
   return result;
 }
 // Chart visibility is not a trade control. Do not read any alarm state
 // sharing the old device-only visibility records.
 function layerData(raw){
   const out={};
   for(const k of keys){
     const l=raw?.[k];
     if(typeof l?.attached==='boolean'&&typeof l.visible==='boolean')out[k]={attached:l.attached,visible:l.visible};
   }
   return out;
 }
 function saveLayer(key,attached,visible){
   if(!current()||!keys.includes(key))return;
   layers[key]={attached:!!attached,visible:!!visible};
   root.dispatchEvent(new Event('pusula-bot-settings-saved'));
 }
 function layer(key){if(current()&&keys.includes(key)&&layers[key])return {...layers[key]};}
 function sanitize(snapshot){
   if(!valid(snapshot))return;
   return {version:1,owner:snapshot.owner,cards:parse(snapshot),layers:layerData(snapshot.layers)};
 }
 const usable=entry=>entry&&entry.owner===identity&&entry.bound()&&mounted.get(entry.key)===entry;
 function inspect(entry,previous){
   try{return clean(entry.key,entry.read(previous));}catch{return undefined;}
 }
 function capture(previous){
   if(!current())return;
   const cards=parse(previous);
   for(const key of keys){
     const entry=mounted.get(key);
     // Keep an unmounted / protected card's own preference, never replace it
     // with defaults from an engine that is still booting on another device.
     if(saved[key]===null){delete cards[key];continue;}
     const item=saved[key]??cards[key]??selected[key]??(usable(entry)?inspect(entry):null);
     if(item)cards[key]=clean(key,item);
   }
   if(!selected.range&&cards.range)selected.range=clean('range',cards.range);
   const display=layerData({...(valid(previous)?previous.layers:null),...layers});
   return saved.range===null||Object.keys(cards).length||Object.keys(display).length?{version:1,owner:identity,cards,layers:display}:undefined;
 }
 function apply(entry){
   if(!usable(entry)||!selected[entry.key])return true;
   try{
     // A running/test/busy card explicitly declines hydration; it is never
     // given a delayed callback that could apply once that run has stopped.
     entry.restore(selected[entry.key]);
     return true;
   }catch{return false;}
 }
 function restore(snapshot){
   if(!current()||!valid(snapshot))return false;
   selected=parse(snapshot);saved={};layers=layerData(snapshot.layers);
   if(Object.keys(layers).length)root.dispatchEvent(new Event('pusula-bot-layer-settings'));
   let ok=true;
   for(const entry of mounted.values())if(!apply(entry))ok=false;
   return ok;
 }
 function register(key,view){
   if(!keys.includes(key))return;
   current();
   const entry={key,owner:identity,...view};
   mounted.set(key,entry);
   // GERAR builds its parameter controls immediately after shared mount().
   queueMicrotask(()=>{if(current())apply(entry);});
   function commit(dates){
     if(!current()||!usable(entry))return;
     const previous=saved[key]??selected[key];
     const item=dates&&previous?clean(key,{...previous,...dates}):inspect(entry,previous);
     if(!item)return;
     selected[key]=saved[key]=item;
     root.dispatchEvent(new Event('pusula-bot-settings-saved'));
   }
   return {
     saved:()=>commit(),
     prune(){
       if(!current()||!usable(entry)||key!=='range'||!selected[key]||!entry.retain)return;
       const prior=selected[key],retained=entry.retain(prior);
       const item=retained===null?null:clean(key,retained);
       if(item===undefined||JSON.stringify(item)===JSON.stringify(prior))return;
       selected[key]=saved[key]=item;
       root.dispatchEvent(new Event('pusula-bot-settings-saved'));
     },
     dates:d=>{if(key!=='range')commit(d);},
     rebind(){if(!current()||mounted.get(key)!==entry)return;entry.owner=identity;apply(entry);}
   };
 }
 root.PusulaBotProfileSettings=Object.freeze({capture,restore,register,sanitize,saveLayer,layer});
})(globalThis);
