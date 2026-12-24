/* Watchlist news: reuse the existing news feed, with no additional network requests. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.PusulaPairNews=factory();})(globalThis,function(){
'use strict';
const KNOWN={BTC:'Bitcoin',ETH:'Ethereum',SOL:'Solana',XRP:'Ripple',DOGE:'Dogecoin',ADA:'Cardano',AVAX:'Avalanche',LINK:'Chainlink',DOT:'Polkadot',LTC:'Litecoin',BCH:'Bitcoin Cash',AAVE:'Aave',ATOM:'Cosmos',BNB:'BNB',NEAR:'NEAR Protocol',TRX:'Tron',UNI:'Uniswap',XLM:'Stellar',FIL:'Filecoin',ETC:'Ethereum Classic',SUI:'Sui'};
const AMBIGUOUS=new Set(['SOL','LINK','NEAR','ONE','DOT','ATOM','GAS','HOT','FLOW','ARB','OP','INJ','SUI','TON','ETC','TRX','UNI','FIL','WIF','WLD','AI','X','ON','IT','ALL','FOR','BAT','APE','ICP','MASK','MEME','MANA','SAND','NOT','PEPE']);
const CONTEXT=/\b(?:crypto|kripto|coin|token|blockchain|binance|borsa|market|piyasa|hisse|stock|share|nasdaq|finans|forex|trade|trading|rally|price|fiyat|yatırım|etf|funding|spot|usd|exchange|earnings|kazanç|dolar|euro)\b/iu;
const safeStr=v=>String(v??'').trim().slice(0,300);
function escapeRe(s){return s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');}
function has(text,term,caseSensitive=false){if(!term)return false;return new RegExp('(?:^|[^\\p{L}\\p{N}])'+escapeRe(term)+'(?=$|[^\\p{L}\\p{N}])',caseSensitive?'u':'iu').test(text);}
function asset(m,name){
 const symbol=safeStr(m?.s),crypto=m?.c==='kripto',id=safeStr(m?.id||symbol).replace(/\.P$|_PERP$|_\d{6}$/gi,'');
 const base=safeStr(m?.base||(crypto?id.replace(/(?:USDT|USDC|FDUSD|BUSD|TRY|USD|EUR|BTC|ETH)$/i,''):id)).toUpperCase();
 const valid=/^[A-Z0-9]{2,24}$/.test(base)&&!/^ALPHA_/.test(id);
 const verifiedName=safeStr(name||'').replace(/\s*\(Binance\)$/i,'').trim();
 let names=[verifiedName,crypto?KNOWN[base]:''].filter(x=>x&&x.length>=3&&x.toUpperCase()!==base&&x.toUpperCase()!==symbol.toUpperCase()&&!/^ALPHA_/.test(x));
 // Bitcoin Cash is not Bitcoin: suppress substring-only matching for BTC.
 names=[...new Set(names)];
 return {symbol,base:valid?base:'',id,crypto,names,key:(crypto?'crypto':'market')+':'+(valid?base:id),queryable:crypto?valid:!!(valid||names.length)};
}
function related(item,a){
 const t=safeStr(item?.orig||item?.title);
 if(!t||!a)return false;
 if(a.id&&a.id!==a.base&&has(t,a.id))return true;
 const context=CONTEXT.test(t);
 const codes=(a.base&&has(t,a.base,true)&&(!AMBIGUOUS.has(a.base)||context||t.includes('$'+a.base)));
 const names=a.names.some(n=>{
   if(a.base==='BTC'&&n.toLowerCase()==='bitcoin'&&has(t,'Bitcoin Cash')&&!has(t,'BTC',true)&&!has(t,'Bitcoin ETF'))return false;
   if(['apple','near','link','sol','sui','ton','cosmos','stellar','avalanche','tron','ripple'].includes(n.toLowerCase()))return has(t,n)&&context;
   return has(t,n);
 });
 return !!(codes||names);
}
function safeUrl(raw){try{const u=new URL(raw);return u.protocol==='https:'||u.protocol==='http:'?u.href:null;}catch{return null;}}
function dedupTitle(t){return t.toLocaleLowerCase('tr-TR').normalize('NFKC').replace(/[^\p{L}\p{N}]+/gu,' ').trim();}
function select(items,a,now=Date.now()){
 const sorted=items.filter(x=>related(x,a)&&safeUrl(x.url)&&Number.isFinite(x.ts)&&x.ts>0&&x.ts<=now+300000).sort((x,y)=>y.ts-x.ts);
 const seenUrl=new Set(),seenTitle=new Set(),out=[];
 for(const it of sorted){const url=safeUrl(it.url),title=dedupTitle(safeStr(it.orig));if(seenUrl.has(url)||seenTitle.has(title))continue;seenUrl.add(url);seenTitle.add(title);out.push({...it,url});if(out.length===5)break;}
 return out;
}
return Object.freeze({asset,related,safeUrl,select});
});
