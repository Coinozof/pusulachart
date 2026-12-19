(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PusulaWatchlistImport=api;
})(globalThis,function(){
 'use strict';
 const limit=250000, heading=['symbol','ticker','sembol','parite'], us=new Set(['NASDAQ','NYSE','AMEX','NYSEARCA','NYSEAMERICAN','ARCA','CBOE','BATS']);
 const trim=s=>String(s??'').trim();
 const nameKey=s=>trim(s).toLocaleLowerCase('tr-TR');
 function tradingViewId(raw){
  let url;try{url=new URL(trim(raw));}catch{return null;}
  if(url.protocol!=='https:'||url.username||url.password||url.port||
     !/^(?:www\.|tr\.|(?:[a-z]{2}|[a-z]{2}-[a-z]{2})\.)?tradingview\.com$/i.test(url.hostname))return null;
  return url.pathname.match(/^\/watchlists\/(\d{1,12})\/?$/)?.[1]||null;
 }
 function symbol(raw,exchange=''){
  const text=trim(raw).toUpperCase(), parts=text.split(':');
  if(parts.length>2)return null;
  const venue=parts.length===2?parts[0]:trim(exchange).toUpperCase(), code=parts.at(-1);
  if(!/^[A-Z0-9][A-Z0-9.^=_-]{0,39}$/.test(code))return null;
  if(venue==='BINANCE'){
   if(!/^[A-Z0-9]{2,24}(?:\.P|_PERP|_\d{6})?$/.test(code))return null;
   if(!/(?:USDT|USDC|FDUSD|BUSD|USD|BTC|ETH|BNB|TRY|EUR)(?:\.P|_PERP|_\d{6})?$/.test(code))return null;
   if(/USD\.P$/.test(code))return code.replace(/\.P$/,'_PERP');
   return code;
  }
  if(venue==='BIST')return /^[A-Z]{1,12}(?:\.IS)?$/.test(code)?code.replace(/\.IS$/,'')+'.IS':null;
  if(us.has(venue))return /^[A-Z]{1,8}(?:[.-][A-Z])?$/.test(code)?code.replace('.','-'):null;
  return venue?null:code;
 }
 function csv(text,delim){
  const rows=[];let r=[],field='',quoted=false;
  for(let i=0;i<text.length;i++){
   const c=text[i];
   if(c==='"'){
    if(quoted&&text[i+1]==='"'){field+='"';i++;}
    else if(quoted||!field.trim())quoted=!quoted;
    else field+=c;
   }else if(!quoted&&c===delim){r.push(trim(field));field='';}
   else if(!quoted&&(c==='\n'||c==='\r')){r.push(trim(field));if(r.some(Boolean))rows.push(r);r=[];field='';if(c==='\r'&&text[i+1]==='\n')i++;}
   else field+=c;
  }
  if(quoted)throw Error('Dosyada kapanmamış tırnak var.');
  r.push(trim(field));if(r.some(Boolean))rows.push(r);
  return rows;
 }
 function parse(raw){
  const text=String(raw??'').replace(/^\uFEFF/,'').trim();
  if(!text)throw Error('Dosya seç veya sembolleri yapıştır.');
  if(text.length>limit)throw Error('Liste dosyası çok büyük (en fazla 250 KB).');
  if(/^https?:\/\//i.test(text))throw Error('Bu bağlantıdan sembol alınmadı. Kaynak listenin TXT/CSV dışa aktarımını kullan.');
  const first=text.split(/\r?\n/,1)[0], delimiters=[',',';','\t'];
  let rows,cfg;
  for(const d of delimiters){const header=csv(first,d)[0]?.map(v=>v.toLowerCase())||[];
   const at=header.findIndex(x=>heading.includes(x));
   if(at!==-1){
    cfg={at,x:header.findIndex(n=>['exchange','borsa','market'].includes(n)),g:header.findIndex(n=>['section','bölüm','group','grup'].includes(n))};
    rows=csv(text,d).slice(1);break;
   }
  }
  const pairs=[],sections=[],unsupported=[];const seen=new Set();let duplicates=0,currentSection=null,staged=null;
  function section(rawName){const name=trim(rawName).slice(0,32);if(!name||name===currentSection)return;currentSection=name;staged=name;}
  function add(rawSymbol,venue){
   const token=trim(rawSymbol);if(!token)return;
   if(/^###/.test(token)){section(token.slice(3));return;}
   const key=symbol(token,venue);
   if(!key){unsupported.push(venue&&!token.includes(':')?venue+':'+token:token);return;}
   if(seen.has(key)){duplicates++;return;}
   seen.add(key);
   if(staged){sections.push({name:staged,offset:pairs.length});staged=null;}
   pairs.push(key);
  }
  if(rows)for(const r of rows){if(cfg.g>=0)section(r[cfg.g]);add(r[cfg.at],cfg.x>=0?r[cfg.x]:'');}
  else for(const row of csv(text,','))for(const token of row)for(const value of token.split(/[;\t]+/))add(value);
  return {pairs,sections,unsupported,duplicates};
 }
 function plan(parsed,rawName,{names=[],maxPairs=25,maxLists=10,split=false}={}){
  if(parsed.unsupported.length)throw Error('Desteklenmeyen sembolleri düzeltmeden liste alınmadı.');
  const name=trim(rawName).slice(0,32);if(!name)throw Error('Yeni listeye bir ad ver.');
  if(!parsed.pairs.length)throw Error('Aktarılabilir sembol bulunamadı.');
  const count=Math.ceil(parsed.pairs.length/maxPairs);
  if(count>1&&!split)throw Error('Tek listeye en fazla '+maxPairs+' parite sığar. Hiçbirini atlamadan bölmek için seçeneği işaretle.');
  if(count>maxLists-names.length)throw Error(count+' yeni liste gerekiyor; yeterli boş liste yeri yok. Hiçbir kayıt değiştirilmedi.');
  const taken=new Set(names.map(nameKey));
  const getName=label=>{for(let i=1;;i++){const suffix=i>1?' ('+i+')':'';const val=label.slice(0,32-suffix.length)+suffix;if(!taken.has(nameKey(val))){taken.add(nameKey(val));return val}}};
  return Array.from({length:count},(_,i)=>{
   const start=i*maxPairs,end=start+maxPairs, slice=parsed.sections.filter(s=>s.offset>=start&&s.offset<end).map(x=>({...x,offset:x.offset-start}));
   const prior=[...parsed.sections].reverse().find(s=>s.offset<start);
   if(prior&&slice[0]?.offset!==0)slice.unshift({name:prior.name,offset:0});
   const suffix=count>1?' '+(i+1)+'/'+count:'';
   return {name:getName(name.slice(0,32-suffix.length)+suffix),pairs:parsed.pairs.slice(start,end),sections:slice};
  });
 }
 return {parse,plan,symbol,tradingViewId,limit};
});
