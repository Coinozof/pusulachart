/* Shared Radar/chart settings. Resets affect editable configuration only, never the paper ledger. */
(()=>{'use strict';
const q=(s,r=document)=>r.querySelector(s), $=id=>document.getElementById(id);
const RULES={
 alfa:['Seçili PA modelinin kapanış teyidini, üst zaman yönünü ve asgari sinyal puanını bekler. Piyasa girişinde gösterilen kapanış fiyatı referanstır; gerçek sanal giriş güncel kotasyondan hesaplanır.','Motorun sinyal kaydında belirlediği TP1 ve TP2 geçerlidir; TP1’de tanımlı miktar kapanır.','İlk stop, kalan miktarın stopu veya son hedef çıkışı belirler; kotasyon kesikken hayalî fiyatla işlem yazılmaz.'],
 ict:['Seçilen modelin likidite süpürmesi ve yapı teyidinden sonra belirlediği FVG, OB, Breaker veya OTE bölgesine dönüş aranır. Silver Bullet ayrıca New York seansını denetler.','Giriş bölge kenarı veya ortasıdır. Hedef ayara göre karşı likidite veya sabit risk/getiri katıdır. Kısmi TP etkinse ilgili miktar 1R seviyesinde alınır; kademeli çıkış seçimi bu planı değiştirir.','Stop süpürülen ucun ötesindedir. Dolmayan limit süre/geçersizlik koşulunda iptal olur; açık işlem stop, hedef veya modelin süre kuralıyla kapanır.'],
 avwap:['Üç Lowest AVWAP aynı yönde ve karşı Highest #3 yokken LONG; üç Highest ve karşı Lowest #3 yokken SHORT. AVWAP seviyeleri limit emir değildir.','Sanal pozisyon seçilen TP1 ve TP2 seviyelerini izler; ilk hedefte belirlenen kısmı kapatır.','Seçilen stop, varsa başabaş kuralı, son hedef veya karşı #3 sinyali pozisyonu kapatır.'],
 czf:['Seçilen gösterge, grafik ve üst zaman kuralları birlikte değerlendirilir. VWAP MTF modelinde yönü üst zaman #3, tetiklemeyi seçilen grafik sinyali belirler.','Hedefler seçili kâr alma planından gelir; kısmi hedef etkin değilse o kademede çıkış yapılmaz.','Seçilen gösterge çıkışı ve aktif stop kuralları izlenir. Kapanış referansı bekleyen limit olarak gösterilmez.'],
 hybrid:['Seçili Alfa ve ICT senaryoları aynı kasa üzerindeki risk, puan ve çakışma denetiminden geçer. Alfa teyit sonrası piyasa referansını, ICT ise teyitli bölgeye limit dönüşünü kullanır.','Hedef, kararı veren motorun kaydettiği TP seviyesidir; Alfa ve ICT hedefleri birbirinin yerine kullanılmaz.','Açık işlem stop, hedef veya geçerli süre kuralıyla kapanır. Dolmayan ICT limiti geçersizleşince kaldırılır.'],
 sniper:['Likidite süpürmesi, yapı kırılımı ve seçilen OB filtreleriyle tanımlanan bölgeye dönüş aranır; day ve swing öncelikleri motorun risk kurallarına tabidir.','Kabul edilen adayın risk/getiri şartını sağlayan hedef fiyat kullanılır.','İlk stop, hedef veya azami tutma süresi çıkış üretir; süresi dolan ve hedefe önce ulaşan dolmamış limit iptal olur.'],
 star:['Kapanmış mumlarda STAR piyasa senaryosu ve puanı hesaplanır. Üst zaman yönü veya güçlü ters senaryo onayı sonrasında planlanan limit beklenir.','Hedef, teyitli planın giriş-stop mesafesinin üç katıdır (3R).','Stop, hedef veya azami süreyle çıkılır. Geçersiz veya süre aşımındaki aday işleme alınmaz.'],
 bakome:['EMA34/EMA200 yönü, seans, likidite süpürmesi ve üç mumluk FVG şartları tamamlanınca FVG ortasına limit kurulur.','Standart hedef girişten 3 ATR uzaklıkta; ilk stop 2 ATR uzaklıktadır.','Stop, hedef veya süre dolumu çıkıştır. İz süren stop etkinse yeterli fiyat hareketinden sonra yalnız risk azaltan yöne taşınır.'],
 darula:['Hafta açılışı geri kazanımı, trend ve baskı filtrelerinden geçen kurulumda motor önceki mumun açılış seviyesine limit koyar.','Hareket bağlamına göre planlanan hedef 3R veya 4R’dir.','Stop fitilin dışına ATR tamponuyla konur; takip seçeneği etkinse 2R hareketten sonra 1R korunabilir. Hedef veya süre de işlemi kapatır.'],
 apex:['New York penceresinde seans süpürmesi veya üst zaman FVG teması, yön ve CISD/ters FVG teyidi gerekir. Teyit sonrası motorun limiti izlenir.','Hedef ayarlarda seçilen 2R, 3R veya 4R’dir.','Stop tetikleyici ucun dışındadır. 1,5R sonrası başabaş seçeneği, hedef veya seans sonu çıkışı uygulanır.'],
 fractal:['C2 süpürmesi, CISD, T‑Spot teması ve iç yapı onayı sonrasında bölgenin ortasına dönüş aranır. SMT veya örtüşme filtreleri açıksa onlar da gerekir.','Hedef, limit ile geçersizlik stopu arasındaki mesafenin seçilen R katsayısıdır.','Stop C2 ucunun dışında ATR tamponludur. Limitin süresi dolarsa iptal olur; stop, hedef veya azami sürede pozisyon kapanır.'],
 senior:['Seçili Senior ICT kurulumları kapanmış verilerden üretilir. Yön, puan ve aktif bağlam filtreleri ile ortak kasa/risk denetiminden geçen limitler beklenir.','Her kabul edilen plan kendi hedefini ve risk mesafesini taşır; gözlem puanı hedef fiyat değildir.','Stop, model hedefi veya azami tutma süresi çıkıştır. Çakışan, geçersizleşen veya süresi dolan bekleyen adaylar işleme alınmaz.']
};
const scope=(key)=>key==='ict'?[$('scIctBotPanel'),$('ictSettingsCard')]:key==='alfa'?[$('alfaPa2Root')]:key==='avwap'?[q('[data-radar-bot="AVWAP-3X"]')]:key==='czf'?[$('czfMtfRadarRow')]:[$(key+'Body')];
const fields=k=>[...new Set(scope(k).filter(Boolean).flatMap(el=>[...el.querySelectorAll('input,select')]))].filter(e=>e.id!=='ictOverlay'&&!e.matches('[type=file],[type=hidden]')&&!e.closest('.radar-bot-admin'));
function isLocked(k){if(k==='ict')return !!$('ictStop')&&!$('ictStop').disabled;const id=k==='alfa'?'alfaPa2List':k+'List';return !!$(id)?.disabled||(['avwap','czf'].includes(k)&&scope(k)[0]?.dataset.readonly==='true');}
const keyFor=k=>'pc-paper-next-defaults:'+k;
function remember(k,on){try{if(on)sessionStorage.setItem(keyFor(k),'1');else sessionStorage.removeItem(keyFor(k));}catch{}}
const templates=(el,k)=>{if(el.dataset.factoryValue!==undefined)return el.dataset.factoryValue;if(el.type==='checkbox'||el.type==='radio')return el.defaultChecked;
 if(el.tagName==='SELECT'){const opts=[...el.options];if(!opts.length)return null;return (opts.find(o=>o.defaultSelected)||opts[0]).value;}
 if(el.type==='date'&&!el.defaultValue){const offset=/From$/.test(el.id)?90:1;return new Date(Date.now()-offset*86400000).toISOString().slice(0,10);}
 return el.defaultValue;};
function reset(k,note){
 if(isLocked(k)){remember(k,true);note.textContent='Varsayılanlar sonraki yeni oturum için seçildi. Mevcut oturum ve kayıtlar değişmedi.';return;}
 const native=['czf','avwap'].includes(k)&&scope(k)[0]?.querySelector('.radar-bot-reset');if(native){if(native.disabled){note.textContent='Ayarlar bu cihazda düzenlenemiyor.';return;}native.click();}
 else{const touched=[];for(const el of fields(k)){const v=templates(el,k);if(v===null)continue;const check=el.type==='checkbox'||el.type==='radio';if(check?el.checked===v:window.PusulaBotTime.get(el)===String(v))continue;if(check)el.checked=v;else window.PusulaBotTime.set(el,v);touched.push(el);}
 // Field change handlers update form preferences; never invoke New, Clear, Start, Stop, or journal operations.
 for(const el of touched)el.dispatchEvent(new Event('change',{bubbles:true}));}
 remember(k,false);note.textContent=native?'Varsayılanlar formda; Kaydet ile saklayabilirsin. İşlem kayıtları değişmedi.':'Varsayılan ayarlar geri yüklendi. Sanal işlem kayıtları değişmedi.';
}
function install(k,host,mirror=false){if(!RULES[k]||!host||host.querySelector(':scope > [data-pc-rule-tools]'))return;
 const wrap=document.createElement('div');wrap.dataset.pcRuleTools=k;wrap.className='pc-rule-tools';
 const rules=document.createElement('button'),resetBtn=document.createElement('button'),body=document.createElement('ul'),hint=document.createElement('small');rules.type=resetBtn.type='button';rules.className=resetBtn.className='sc-ai-perf-btn';rules.textContent='Kurallar';resetBtn.textContent='Sıfırla';resetBtn.title='Yalnız bot ayarlarını varsayılana döndür';rules.setAttribute('aria-expanded','false');body.id=(mirror?'chart-rule-':'card-rule-')+k;body.hidden=true;rules.setAttribute('aria-controls',body.id);
 const query=(id)=>$(id)?.selectedOptions?.[0]?.textContent||$(id)?.value||null;
 function render(){const extra=[[],[],[]];const add=(i,title,id)=>{const x=query(id);if(x!==null)extra[i].push(title+': '+x);};
 if(k==='ict'){add(0,'Model','ictModel');add(0,'Giriş','ictEntry');add(1,'Hedef','ictTarget');add(1,'Asgari R:R','ictRR');add(1,'1R kısmi çıkış %','ictPartial');}
 if(k==='alfa'){add(0,'Model','alfaPa2Variant');add(0,'Asgari puan','alfaPa2Score');}
 if(['apex','sniper','fractal'].includes(k))add(1,'Seçili hedef',k+'RR');if(['star','sniper'].includes(k))add(0,'Asgari puan',k+'Score');
 if(k==='senior'||k==='hybrid')add(0,'Asgari puan',k+'MinScore');
 body.replaceChildren();RULES[k].forEach((s,i)=>{const item=document.createElement('li'),tag=document.createElement('strong');tag.textContent=['Giriş: ','Kâr alma: ','Çıkış: '][i];item.append(tag,document.createTextNode(s+(extra[i].length?' Form ayarı: '+extra[i].join(' · ')+'.':'')));body.append(item);});}
 render();rules.onclick=()=>{body.hidden=!body.hidden;if(!body.hidden)render();rules.setAttribute('aria-expanded',String(!body.hidden));};resetBtn.onclick=()=>{reset(k,hint);if(mirror)document.querySelectorAll('#chartBotCard-'+k+' [data-original-id]').forEach(cl=>{const orig=$(cl.dataset.originalId);if(orig){window.PusulaBotTime.set(cl,window.PusulaBotTime.get(orig));cl.checked=orig.checked;}});};hint.setAttribute('role','status');
 if(!mirror&&!['avwap','czf'].includes(k)){const alarm=document.createElement('button');alarm.type='button';alarm.className='sc-ai-perf-btn';alarm.textContent='Alarm';alarm.title='Bu botun alarm ayarları';alarm.onclick=()=>{const a=k==='ict'?$('ictChartAlarm'):q('#chartBotOrb-'+k+' .ict-drawer button:nth-child(2)');if(!a){hint.textContent='Alarm ayarları henüz hazır değil.';return;}
 const mobile=$('pcMobRadarBtn'),visible=host.getClientRects().length>0;
 if(visible&&mobile&&getComputedStyle(mobile).display!=='none'&&matchMedia('(max-width:767px)').matches)mobile.click();a.click();};wrap.append(alarm);}
 wrap.append(rules);const native=!mirror&&['avwap','czf'].includes(k)&&scope(k)[0]?.querySelector('.radar-bot-reset');
 if(native){native.textContent='Sıfırla';native.title='Yalnız bot ayarlarını varsayılana döndür';native.setAttribute('aria-label','Sıfırla');native.classList.add('pc-native-defaults');}
 else wrap.append(resetBtn);wrap.append(body,hint);host.append(wrap);
}
function boot(){const css=document.createElement('style');css.textContent='.pc-rule-tools{display:flex;flex-wrap:wrap;gap:6px;align-items:center;max-width:100%;min-width:0}.pc-rule-tools>ul{flex:1 1 100%;margin:3px 0;padding-inline-start:22px;white-space:normal;overflow-wrap:anywhere;color:inherit}.pc-rule-tools>ul[hidden]{display:none!important}.pc-rule-tools>li{display:list-item}.pc-rule-tools>small:not(:empty){flex-basis:100%;white-space:normal}#scAlfaOverlayBtn,#scAlfaSettingsBtn,#scAlfaBotPanel[data-alfa-main=legacy] #scAlfaResetBtn{display:none!important}.pc-native-defaults{width:auto!important;padding-inline:7px!important}';document.head.append(css);
 function ensure(){for(const k of Object.keys(RULES)){const el=scope(k)[0];if(!el)continue;let target=k==='ict'?el.querySelector('.alfa-scope-bar'):k==='alfa'?el:k==='avwap'||k==='czf'?q('.legacy-bot-detail-tools',el):el;if(target)install(k,target);}for(const name of ['alfaPa2Settings','scAlfaSettingsBox']){const pane=$(name);if(pane)pane.hidden=false;}}
 ensure();queueMicrotask(ensure);requestAnimationFrame(ensure);const rows=$('scBotRows');if(rows)new MutationObserver(ensure).observe(rows,{childList:true});
 // The outer Radar Ayarlar button owns the form. Preserve the hidden legacy bridge for chart mirrors.
 for(const k of ['alfaPa2Settings','scAlfaSettingsBox']){const e=$(k);if(e)e.hidden=false;}
 // An explicit "new session" button belongs to the user; apply queued defaults only after its own successful unlock.
 document.addEventListener('click',e=>{const id=e.target.closest?.('button')?.id||'';for(const k of Object.keys(RULES)){let queued=false;try{queued=sessionStorage.getItem(keyFor(k))==='1';}catch{}if(!queued)continue;
 if(id===k+'New'||k==='alfa'&&id==='alfaPa2New'||k==='ict'&&id==='ictStop')setTimeout(()=>{if(!isLocked(k))reset(k,q('[data-pc-rule-tools="'+k+'"] small')||document.createElement('small'));},0);}},true);
}
window.PusulaBotCards={install,reset};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
