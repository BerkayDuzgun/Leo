'use strict';
/* Gerçek takip verisi.
   - Otomatik: CelesTrak GP servisinden OMM/CSV biçiminde çekilir (TLE biçimi 5 haneli katalog numarasıyla sınırlı;
     99999'u aşan nesneler yalnızca OMM'de var). CelesTrak verisi 2 saatte bir yeniler ve daha sık indireni engeller,
     bu yüzden her grup IndexedDB'de önbelleğe alınır, 2 saatten genç önbellek için istek atılmaz ve önce hazır kopya kullanılır.
   - Dosya: TLE / 3LE, OMM CSV ve OMM JSON okunur.
   - Yeterince büyük bir katalog yüklüyse nesne yoğunluğu (risk skoru, irtifa cetveli) gerçek veriden hesaplanır. */

let TLE=null,tleV=0,TDENS=null;
const TKEY='leo-tle-v1',TCFG='leo-tle-cfg-v1';
// Geliştirme sunucusu (tools/serve.mjs) önbellekli bir vekil sunar; yoksa doğrudan CelesTrak (CORS açık).
const CT_URL=g=>window.LEO_CT_PROXY?`${window.LEO_CT_PROXY}?GROUP=${encodeURIComponent(g)}`:`https://celestrak.org/NORAD/elements/gp.php?${g===CT_RB?'NAME=R/B':'GROUP='+encodeURIComponent(g)}&FORMAT=csv`;
const CT_RB='rocket-bodies'; // hazır grup değil, ada göre sorgu: katalogdaki bütün roket gövdeleri
const CT_MIN_AGE=2*3600e3, CT_CHECK=15*60e3, TDENS_MIN=3000;
const CT_GROUPS=[
 ['active','Aktif uydular','Active satellites','~17 bin','~17k'],
 ['fengyun-1c-debris','Fengyun-1C enkazı (2007 ASAT testi)','Fengyun-1C debris (2007 ASAT test)','~2 bin','~2k'],
 ['cosmos-2251-debris','Cosmos-2251 enkazı (2009 çarpışması)','Cosmos-2251 debris (2009 collision)','~600','~600'],
 ['iridium-33-debris','Iridium-33 enkazı (2009 çarpışması)','Iridium-33 debris (2009 collision)','~100','~100'],
 ['cosmos-1408-debris','Cosmos-1408 enkazı (2021 ASAT testi)','Cosmos-1408 debris (2021 ASAT test)','&lt;10','&lt;10'],
 [CT_RB,'Roket gövdeleri (yalnız kürede)','Rocket bodies (globe only)','~2,2 bin','~2.2k'],
 ['last-30-days','Son 30 günün fırlatmaları','Launched in the last 30 days','~150','~150'],
 ['stations','Uzay istasyonları','Space stations','~20','~20']
];
let tleCfg={mode:'auto',groups:['active','fengyun-1c-debris','cosmos-2251-debris','iridium-33-debris','cosmos-1408-debris',CT_RB],v:2};
const tleSt={busy:false,err:[],refused:[],fetched:null,oldest:null,timer:null};
// Ulaşılamayan grup (ağ hatası, zaman aşımı, 5xx) bir sonraki 15 dakikalık kontrole dek kendiliğinden yeniden sorulmaz (1 dk pay: kontrol zamanlayıcısı onu atlamasın). Eskiden sekmeye her dönüşte
// (visibilitychange) yeniden istenirdi: bağlantı yokken ya da CelesTrak çökükken sekme değiştiren biri dakikada birkaç istek gönderiyordu. Elle yenileme bekletilmez.
const tleErrT=new Map();
// CelesTrak reddettiğinde (403 / 429 / "zaten indirdiniz") o grup 2 saat boyunca hiç sorulmaz; sayfa yenilense de geçerlidir.
const TBACK='leo-tle-backoff-v1',backoff={get:g=>{try{return (JSON.parse(localStorage.getItem(TBACK)||'{}')[g])||0}catch(e){return 0}},set:g=>{try{const b=JSON.parse(localStorage.getItem(TBACK)||'{}');b[g]=Date.now()+CT_MIN_AGE;localStorage.setItem(TBACK,JSON.stringify(b))}catch(e){}}};

/* ---------- IndexedDB (önbellek) ---------- */
const idb=(()=>{let p=null;const mem=new Map(); // IndexedDB kapalı ya da doluysa veri bu oturum için bellekte tutulur
  const open=()=>p||(p=new Promise((res,rej)=>{setTimeout(rej,5000,new Error('idb')); // bazı tarayıcılarda açma isteği hiç yanıtlanmaz: beklemeden hazır kopya iner
    const r=indexedDB.open('leo-designer',1);r.onupgradeneeded=()=>r.result.createObjectStore('tle');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}));
  const tx=(mode,fn)=>open().then(db=>new Promise((res,rej)=>{const t=db.transaction('tle',mode),q=fn(t.objectStore('tle'));t.oncomplete=()=>res(q.result);t.onerror=t.onabort=()=>rej(t.error)}));
  return {get:k=>tx('readonly',s=>s.get(k)).catch(()=>null).then(v=>mem.get(k)??v??null),set:(k,v)=>tx('readwrite',s=>s.put(v,k)).then(()=>{mem.delete(k)},()=>{mem.set(k,v)}),del:k=>{mem.delete(k);return tx('readwrite',s=>s.delete(k)).catch(()=>null)}}})();

/* ---------- ayrıştırma ---------- */
// k: SGP4 için tam hassasiyetli ham elemanlar [mm, ecc, inc, raan, argp, ma, bstar, ndot, nddot]
function mkObj(name,id,ep,mm,ecc,inc,raan,argp,ma,bstar=0,nd=0,ndd=0){
  if(![ep,mm,ecc,inc,raan,argp,ma].every(isFinite)||mm<=0)return null;
  const n=mm*2*Math.PI/86400,sma=Math.cbrt(MU/(n*n)),per=sma*(1-ecc)-RE,apo=sma*(1+ecc)-RE;
  if(per<80)return 0;
  name=String(name||'NORAD '+id).trim().slice(0,40);
  return {n:name,id:String(id||'').trim(),alt:+(sma-RE).toFixed(1),inc:+inc.toFixed(2),raan:+raan.toFixed(2),u0:+((argp+ma)%360).toFixed(2),per:+per.toFixed(1),apo:+apo.toFixed(1),mm,ep,k:[mm,ecc,inc,raan,argp,ma,isFinite(bstar)?bstar:0,isFinite(nd)?nd:0,isFinite(ndd)?ndd:0],
    cls:/\bDEB\b|DEBRIS/i.test(name)?'d':/R\/B/i.test(name)?'p':'a',...(apo>2100||per<120?{hi:1}:{})}; // hi: LEO hesaplarına girmez, yalnız kürede görünür
}
function collect(rows){const objs=[],high=[];let skipped=0;for(const o of rows){if(o)(o.hi?high:objs).push(o);else skipped++;if(objs.length>=40000)break}return {objs,high,skipped}}
const tleExp=s=>{const m=/^\s*([+-]?)(\d+)([+-]\d)\s*$/.exec(s||'');return m?+(m[1]+'0.'+m[2]+'e'+m[3]):0}; // " 12345-3" → 0.12345e-3
function parseTLE(txt){ // 2 satırlı TLE ve isim satırlı 3LE
  const ls=txt.split(/\r?\n/).map(l=>l.replace(/\s+$/,'')),rows=[];
  for(let i=0;i<ls.length-1;i++){const a=ls[i],b=ls[i+1];
    if(!(a.startsWith('1 ')&&b.startsWith('2 ')&&a.length>=62&&b.length>=63))continue;
    const pv=i>0?ls[i-1]:'',id=a.substr(2,5).trim(),name=pv&&!/^[12] /.test(pv)?pv.replace(/^0 /,''):'NORAD '+id;
    const yy=+a.substr(18,2),doy=+a.substr(20,12);i++;
    rows.push(mkObj(name,id,Date.UTC(yy<57?2000+yy:1900+yy,0,1)+(doy-1)*864e5,+b.substr(52,11),+('0.'+b.substr(26,7).trim()),+b.substr(8,8),+b.substr(17,8),+b.substr(34,8),+b.substr(43,8),tleExp(a.substr(53,8)),+a.substr(33,10),tleExp(a.substr(44,8))))}
  return collect(rows);
}
const ommEpoch=s=>Date.parse(String(s).trim().replace(/(\.\d{3})\d+/,'$1')+(/[zZ]|[+-]\d\d:?\d\d$/.test(s)?'':'Z'));
const ommNum=v=>v==null||String(v).trim()===''?NaN:+v; // boş alan 0 sayılmaz: yarım satır atlanır
const ommObj=g=>mkObj(g('OBJECT_NAME'),g('NORAD_CAT_ID'),ommEpoch(g('EPOCH')),...['MEAN_MOTION','ECCENTRICITY','INCLINATION','RA_OF_ASC_NODE','ARG_OF_PERICENTER','MEAN_ANOMALY'].map(k=>ommNum(g(k))),+g('BSTAR'),+g('MEAN_MOTION_DOT'),+g('MEAN_MOTION_DDOT'));
function csvRow(l){const out=[];let cur='',q=false;for(let i=0;i<l.length;i++){const c=l[i];if(q){if(c==='"'){if(l[i+1]==='"'){cur+='"';i++}else q=false}else cur+=c}else if(c==='"')q=true;else if(c===','){out.push(cur);cur=''}else cur+=c}out.push(cur);return out}
function parseOMMcsv(txt){
  const ls=txt.split(/\r?\n/).filter(l=>l.trim());if(!ls.length)return {objs:[],high:[],skipped:0};
  const H=csvRow(ls[0]).map(s=>s.trim().toUpperCase()),ix={};H.forEach((h,i)=>ix[h]=i);
  if(!('MEAN_MOTION' in ix&&'EPOCH' in ix))return {objs:[],high:[],skipped:0};
  return collect(ls.slice(1).map(l=>{const c=csvRow(l);return ommObj(k=>c[ix[k]]??'')}));
}
function parseOMMjson(txt){let j;try{j=JSON.parse(txt)}catch(e){return {objs:[],high:[],skipped:0}}
  if(!Array.isArray(j))j=[j];return collect(j.map(r=>r&&typeof r==='object'?ommObj(k=>r[k]??''):null))}
function parseAny(txt){const t=txt.replace(/^\uFEFF/,'').trimStart();
  return t[0]==='['||t[0]==='{'?parseOMMjson(t):(h=>/MEAN_MOTION/i.test(h)&&/EPOCH/i.test(h))(t.split(/\r?\n/,1)[0])?parseOMMcsv(t):parseTLE(t)}

/* ---------- veri kümesi kurma ---------- */
function tleSet(objs,meta){
  if(!objs||!objs.length){TLE=null}else TLE=Object.assign({objs,skipped:0},meta);
  TDENS=null;
  if(TLE&&TLE.objs.length>=TDENS_MIN){ // 10 km'lik kabuklar, ±25 km pencere; logaritmik ölçek, en kalabalık kabuk 100
    // (doğrusal ölçekte tek bir mega takımuydu kabuğu diğer tüm irtifaları sıfıra yakın gösterir)
    const c=new Float64Array(185);TLE.objs.forEach(o=>{const b0=Math.max(0,Math.ceil((o.alt-25-160)/10)),b1=Math.min(184,Math.floor((o.alt+25-160)/10));for(let b=b0;b<=b1;b++)c[b]++});
    const lm=Math.log1p(Math.max(...c,1));TDENS=Array.from(c,v=>Math.min(100,3+97*Math.log1p(v)/lm))}
  if(TLE){ // veri kümesine bağlı, irtifadan bağımsız değerler bir kez hesaplanır
    const eps=TLE.objs.map(o=>o.ep).sort((a,b)=>a-b),bins=Array(92).fill(0);TLE.objs.forEach(q=>{const bi=Math.floor((q.alt-160)/20);if(bi>=0&&bi<92)bins[bi]++});
    const mx=Math.max(...bins,1);TLE.epMed=eps[eps.length>>1];TLE.hist=bins.map((v,i)=>[170+i*20,v/mx*100])}
  tleV++;
}
// Küre ve arama: LEO nesneleri + yalnızca gösterilenler (yüksek yörünge uyduları, roket gövdeleri).
// Roket gövdeleri risk hesabına katılmaz: zincir modeli terk edilmiş gövdeleri toplam sayısıyla zaten içerir (kessler.js).
const tleAll=()=>!TLE?[]:TLE.extra?.length?TLE.all||(TLE.all=TLE.objs.concat(TLE.extra)):TLE.objs;
const tleDens=h=>{if(!TDENS)return null;const x=(clamp(h,160,2000)-160)/10,i=Math.min(183,Math.floor(x)),t=x-i;return TDENS[i]*(1-t)+TDENS[i+1]*t};
async function tleAssemble(){ // seçili grupların önbelleğini birleştir (NORAD numarasına göre tekilleştir)
  const map=new Map(),ex=new Map();let skipped=0,oldest=null,newest=null;const have=[];
  for(const g of tleCfg.groups){const rec=await idb.get('g3:'+g);if(!rec)continue;have.push(g);skipped+=rec.skipped||0;
    oldest=oldest==null?rec.t:Math.min(oldest,rec.t);newest=newest==null?rec.t:Math.max(newest,rec.t);if(g!==CT_RB)rec.objs.forEach(o=>map.set(o.id||o.n,o));else rec.objs.forEach(o=>ex.set(o.id||o.n,o));(rec.high||[]).forEach(o=>ex.set(o.id||o.n,o))}
  map.forEach((_,k)=>ex.delete(k));
  if(tleCfg.mode!=='auto')return; // okurken kaynak değiştirildi
  tleSt.oldest=oldest;tleSt.fetched=newest;
  tleSet([...map.values()],{skipped,extra:[...ex.values()],src:'auto',groups:have,t:newest});
}

/* ---------- CelesTrak'ten çekme ---------- */
/* Verinin hazır kopyası. CelesTrak aynı ağa her grubu 2 saatte bir verdiği için site önce kopyaya bakar:
   1. GitHub'daki "data" dalı: .github/workflows/veri.yml 6 saatte bir yeniler.
   2. Siteyle gelen data/ klasörü: ilk açılışta hemen görünür, CelesTrak ve GitHub yanıt vermese de çalışır.
   Kopya 12 saatten eskiyse ya da "Şimdi güncelle"ye basılırsa doğrudan CelesTrak'e gidilir. */
const COPY_URL='https://raw.githubusercontent.com/BerkayDuzgun/Leo/data/',COPY_MAX=12*3600e3;
const gunzip=async r=>{const b=await r.arrayBuffer(),h=new Uint8Array(b,0,2);return h[0]===0x1f&&h[1]===0x8b?new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text():new TextDecoder().decode(b)}; // sunucu dosyayı kendisi açtıysa metin gelir
let copyMan=null,copyT=0; // bildirim dosyası 15 dakikada bir yeniden okunur
async function copyFetch(base,path){const c=new AbortController(),to=setTimeout(()=>c.abort(),8000);try{const r=await fetch(base+path,{signal:c.signal,cache:'no-cache'});return r.ok?r:null}catch(e){return null}finally{clearTimeout(to)}}
async function copyGroup(base,man,g){const m=man&&man.groups&&man.groups[g];if(!m||!/^[a-z0-9-]+\.csv\.gz$/.test(m.file))return null;
  try{const r=await copyFetch(base,m.file);if(!r)return null;const p=parseOMMcsv(await gunzip(r));return p.objs.length||!m.n?{t:Math.min(+m.t||0,Date.now()),objs:p.objs,high:p.high,skipped:+m.skipped||0}:null}catch(e){return null}}
let manP=null; // süren istek paylaşılır: yanıt gecikince kopya yok sanılıp CelesTrak'e gidilmesin
function remoteMan(){
  if(window.LEO_CT_PROXY||!window.DecompressionStream)return Promise.resolve(null);if(manP)return manP;if(Date.now()-copyT<CT_CHECK)return Promise.resolve(copyMan);copyT=Date.now();
  return manP=(async()=>{try{const r=await copyFetch(COPY_URL,'manifest.json');copyMan=r?await r.json():null;if(!(copyMan?.v>=2))copyMan=null}catch(e){copyMan=null}manP=null;return copyMan})()}
async function copyFirst(){ // önbellek boşsa: her grup için GitHub kopyası ile siteyle gelen kopyadan yenisi iner; o inmezse öteki. GitHub 2,5 saniyede yanıt vermezse beklenmez.
  if(!window.DecompressionStream||location.protocol==='file:')return false;
  try{const [far,near]=await Promise.all([Promise.race([remoteMan(),new Promise(r=>setTimeout(r,2500,null))]),copyFetch('data/','manifest.json').then(r=>r&&r.json()).catch(()=>null)]);
    const got=await Promise.all(tleCfg.groups.map(async g=>{if(await idb.get('g3:'+g))return false;const t=m=>+m?.groups?.[g]?.t||0,src=[[COPY_URL,far],['data/',near]].filter(x=>t(x[1])).sort((a,b)=>t(b[1])-t(a[1]));
      for(const [base,man] of src){const d=await copyGroup(base,man,g);if(d){await idb.set('g3:'+g,d);return true}}return false}));return got.includes(true)}catch(e){return false}}
async function tleRefresh(manual){
  if(tleCfg.mode!=='auto'||tleSt.busy)return;
  if(!tleCfg.groups.length){if(manual)toast(L('Önce en az bir grup seçin.','Pick at least one group first.'));return}
  tleSt.busy=true;tleSt.err=[];tleSt.refused=[];tleInfo();
  const gk=tleCfg.groups.join();let fetched=0,fresh=0;const man=manual?null:await remoteMan();
  for(const g of [...tleCfg.groups]){if(tleCfg.mode!=='auto')break;
    const rec=await idb.get('g3:'+g);
    if(rec&&Date.now()-rec.t<CT_MIN_AGE){fresh++;continue}
    const mt=man&&man.groups&&man.groups[g]&&+man.groups[g].t; // hazır kopya yeterince yeniyse CelesTrak'e gidilmez
    if(mt&&Date.now()-mt<COPY_MAX){if(rec&&rec.t>=mt){fresh++;continue}const d=await copyGroup(COPY_URL,man,g);if(d){await idb.set('g3:'+g,d);fetched++;continue}}
    if(backoff.get(g)>Date.now()){tleSt.refused.push(g);continue}
    if(!manual&&Date.now()-(tleErrT.get(g)||0)<CT_CHECK-60e3){tleSt.err.push(g);continue}
    const ac=new AbortController(),to=setTimeout(()=>ac.abort(),60000);try{const r=await fetch(CT_URL(g),{cache:'no-store',signal:ac.signal});
      if(r.status===403||r.status===429){backoff.set(g);tleSt.refused.push(g);continue}
      const txt=await r.text();if(!r.ok)throw new Error('HTTP '+r.status);
      if(!/^OBJECT_NAME/.test(txt.trimStart())){backoff.set(g);tleSt.refused.push(g);continue} // CelesTrak "zaten indirdiniz" metni
      const p=parseOMMcsv(txt);if(!p.objs.length&&!p.high.length&&!/^OBJECT_NAME[^\n]*\n\s*$/.test(txt))throw new Error('parse');
      const ft=+r.headers.get('X-Fetched-At')||Date.now();await idb.set('g3:'+g,{t:Math.min(ft,Date.now()),objs:p.objs,high:p.high,skipped:p.skipped});fetched++;tleErrT.delete(g)}
    catch(e){tleSt.err.push(g);tleErrT.set(g,Date.now())}finally{clearTimeout(to)}}
  if(tleCfg.mode!=='auto'){tleSt.busy=false;tleInfo();return} // indirme sürerken kaynak değiştirildi
  if(fetched||!TLE){await tleAssemble();tleSt.busy=false;if(LAST)update()}else{tleSt.busy=false;tleInfo()} // yeni veri yoksa küre ve seçim bozulmaz
  if(tleCfg.groups.join()!==gk&&!manual)return tleRefresh(false); // bu arada eklenen grup
  if(manual){
    if(fetched)toast(L(`CelesTrak'ten ${fetched} grup güncellendi: ${fmt(TLE?TLE.objs.length:0,0)} LEO nesnesi.`,Tx`Updated ${fetched} group(s) from CelesTrak: ${fmt(TLE?TLE.objs.length:0,0)} LEO objects.`));
    else if(tleSt.err.length)toast(L('CelesTrak\'e ulaşılamadı. Önbellekteki veri kullanılıyor.','Could not reach CelesTrak. Using cached data.'));
    else if(fresh)toast(L('Veri zaten güncel. CelesTrak 2 saatte bir yeniler; sonraki güncelleme otomatik yapılacak.','Data is already current. CelesTrak refreshes every 2 hours; the next update runs automatically.'));
  }
}
function tleSchedule(){clearInterval(tleSt.timer);tleSt.timer=null;if(tleCfg.mode==='auto')tleSt.timer=setInterval(()=>{if(!document.hidden)tleRefresh(false)},CT_CHECK)}
function tleSaveCfg(){try{localStorage.setItem(TCFG,JSON.stringify(tleCfg))}catch(e){}}

/* ---------- açılış ---------- */
async function tleBoot(){
  try{const c=JSON.parse(localStorage.getItem(TCFG)||'null');if(c&&['auto','file','off'].includes(c.mode)&&Array.isArray(c.groups)){tleCfg={mode:c.mode,groups:c.groups.filter(g=>CT_GROUPS.some(x=>x[0]===g)),v:2};if(!(c.v>=2)&&c.groups.length)tleCfg.groups.push(CT_RB)}}catch(e){} // eski ayara roket gövdeleri eklenir
  for(const[g]of CT_GROUPS)idb.del('g2:'+g); // yüksek yörüngesi atılmış eski önbellek
  try{const old=JSON.parse(localStorage.getItem(TKEY)||'null'); // eski sürümün localStorage kaydını IndexedDB'ye taşı
    if(old&&Array.isArray(old.objs)&&old.objs.length){await idb.set('file2',{t:Date.now(),name:'TLE',objs:old.objs,skipped:old.skipped||0});if(!localStorage.getItem(TCFG))tleCfg.mode='file'}
    localStorage.removeItem(TKEY)}catch(e){}
  renderTleCtl();
  if(tleCfg.mode==='file'){const f=await idb.get('file2');if(f)tleSet(f.objs,{extra:f.high,skipped:f.skipped,src:'file',name:f.name,t:f.t})}
  else if(tleCfg.mode==='auto'){await tleAssemble();if(!TLE&&await copyFirst())await tleAssemble()}
  if(LAST)update();
  tleSchedule();
  if(tleCfg.mode==='auto')tleRefresh(false);
}

/* ---------- arayüz ---------- */
function renderTleCtl(){
  const box=$('#tleCtl');if(!box)return;const m=tleCfg.mode;
  const md=[['auto',L('Otomatik (CelesTrak)','Automatic (CelesTrak)')],['file',L('Dosyadan','From a file')],['off',L('Kapalı (temsili katalog)','Off (illustrative catalogue)')]];
  box.innerHTML=`<div class="seg" role="radiogroup" aria-label="${L('Veri kaynağı','Data source')}">${md.map(([k,n])=>`<label><input type="radio" name="tlemode" data-tm="${k}" ${m===k?'checked':''}><span>${n}</span></label>`).join('')}</div>
   ${m==='auto'?`<div class="types" style="margin-top:12px">${CT_GROUPS.map(([k,tr,en,ntr,nen])=>`<label class="chk"><input type="checkbox" data-tg="${k}" ${tleCfg.groups.includes(k)?'checked':''}><span><b>${L(tr,en)}</b><small>${L(ntr,nen)} ${L('nesne','objects')} · <code>${k}</code></small></span></label>`).join('')}</div>`:''}
   <div class="row" style="margin-top:12px">
    ${m==='auto'?`<button class="btn pri" id="btnTleFetch" ${tleSt.busy?'disabled':''}>${tleSt.busy?L('İndiriliyor…','Downloading…'):L('Şimdi güncelle','Update now')}</button>`:''}
    ${m==='file'?`<button class="btn pri" data-pick="tleIn">${L('Dosya yükle (TLE / OMM)','Load file (TLE / OMM)')}</button>`:''}
    ${TLE?`<button class="btn" id="btnTleClear">${L('Önbelleği temizle','Clear cache')}</button>`:''}
    <a href="https://celestrak.org/NORAD/elements/" target="_blank" rel="noopener" class="small">celestrak.org</a></div>`;
}
const tleSrc=en=>TLE&&TLE.src==='auto'?(en?Tx('from CelesTrak'):'CelesTrak verisinden'):(en?Tx('from your file'):'dosyanızdan');
const hm=t=>new Date(t).toLocaleString(dLoc(),{dateStyle:'short',timeStyle:'short'});
function tleInfo(R){
  R=R||LAST;const el=$('#tleInfo');if(!el)return;renderTleCtl();
  const p=[];
  if(tleSt.busy)p.push(L('CelesTrak\'ten indiriliyor…','Downloading from CelesTrak…'));
  if(TLE){
    p.push(L(`${fmt(TLE.objs.length,0)} LEO nesnesi yüklü`,Tx`${fmt(TLE.objs.length,0)} LEO objects loaded`)+(TLE.skipped?L(` (${fmt(TLE.skipped,0)} kayıt okunamadı)`,Tx` (${fmt(TLE.skipped,0)} unreadable records)`):'')+'.');
    if(TLE.extra?.length)p.push(L(`Kürede ayrıca ${fmt(TLE.extra.length,0)} nesne görünür: GPS ve TÜRKSAT gibi yüksek yörünge uyduları ile roket gövdeleri. Bunlar LEO hesaplarına katılmaz.`,Tx`The globe also shows ${fmt(TLE.extra.length,0)} objects: high-orbit satellites such as GPS and TÜRKSAT, plus rocket bodies. These do not enter the LEO calculations.`));
    if(TLE.src==='auto'&&tleSt.fetched)p.push(L(`Verinin tarihi ${hm(tleSt.fetched)}; sonraki kontrol ${hm(Math.max(Date.now(),(tleSt.oldest||tleSt.fetched)+CT_MIN_AGE))} civarı.`,Tx`Data from ${hm(tleSt.fetched)}; next check around ${hm(Math.max(Date.now(),(tleSt.oldest||tleSt.fetched)+CT_MIN_AGE))}.`));
    if(TLE.src==='file')p.push(L(`Kaynak: yüklenen dosya (${hm(TLE.t)}).`,Tx`Source: uploaded file (${hm(TLE.t)}).`));
    if(R&&R.tle)p.push(L(`Elemanların ortanca yaşı ~${fmt(R.tle.age,1)} gün.`,Tx`Median element age ~${fmt(R.tle.age,1)} days.`));
    p.push(TDENS?L('Nesne yoğunluğu ve enkaz riski bu veriden hesaplanıyor.','Object density and debris risk are computed from this data.'):L(`Yoğunluk için en az ${fmt(TDENS_MIN,0)} nesne gerekir; temsili model kullanılıyor.`,Tx`Density needs at least ${fmt(TDENS_MIN,0)} objects; the illustrative model is used.`));
  }else if(!tleSt.busy)p.push(tleCfg.mode==='auto'?L('Henüz veri yok. İndirme otomatik başlar.','No data yet. The download starts automatically.'):tleCfg.mode==='file'?L('CelesTrak\'ten indirdiğiniz TLE, 3LE, OMM CSV ya da OMM JSON dosyasını yükleyin. Veri tarayıcınızda kalır.','Load a TLE, 3LE, OMM CSV or OMM JSON file downloaded from CelesTrak. The data stays in your browser.'):L('Temsili katalog kullanılıyor.','The illustrative catalogue is in use.'));
  if(tleSt.err.length)p.push(L(`Ulaşılamayan gruplar: ${tleSt.err.join(', ')} (çevrimdışı olabilirsiniz).`,Tx`Unreachable groups: ${tleSt.err.join(', ')} (you may be offline).`));
  if(tleSt.refused.length)p.push(L(`CelesTrak şu grupları şimdilik vermiyor (aynı veri son 2 saatte bu ağdan indirilmiş): ${tleSt.refused.join(', ')}. ${hm(Math.max(...tleSt.refused.map(backoff.get)))} sonrası yeniden denenecek; varsa önbellek kullanılıyor.`,Tx`CelesTrak is withholding these groups for now (already downloaded from this network in the last 2 hours): ${tleSt.refused.join(', ')}. Retrying after ${hm(Math.max(...tleSt.refused.map(backoff.get)))}; the cache is used if present.`));
  el.textContent=p.join(' ');
}
function tleApply(R){
  const h=R.h,lo=R.o.per,hi=R.o.apo,o=TLE.objs,near=[];let c10=0,c25=0,c50=0;
  o.forEach(q=>{const d=hi<q.per?q.per-hi:lo>q.apo?lo-q.apo:0;if(d<=50){c50++;if(d<=25)c25++;if(d<=10)c10++;near.push({n:q.n,alt:q.alt,inc:q.inc,cls:q.cls,d,di:Math.abs(q.inc-R.inc),o:q})}});
  near.sort((a,b)=>a.d-b.d||Math.abs(a.alt-h)-Math.abs(b.alt-h));
  const age=(Date.now()-TLE.epMed)/864e5;
  R.nearN=c50;R.near=near.slice(0,25);R.tleHist=TDENS?null:TLE.hist;R.tle={c10,c25,c50,age};
  if(age>14)R.flags.push({t:'warn',tab:'risk',tr:`TLE verisi yaklaşık ${fmt(age,0)} günlük. İki haftadan eski veride konumlar güvenilmezdir; ${tleCfg.mode==='auto'?'bağlantınızı kontrol edin':'yeni dosya indirin'}.`,en:Tx`The TLE data is about ${fmt(age,0)} days old. Positions are unreliable beyond two weeks; ${tleCfg.mode==='auto'?Tx('check your connection'):Tx('download a fresh file')}.`});
}

/* ---------- olaylar ---------- */
document.addEventListener('change',async e=>{
  const t=e.target;
  if(t.dataset?.tm){tleCfg.mode=t.dataset.tm;tleSaveCfg();TLE=null;tleSet(null);
    if(tleCfg.mode==='auto'){await tleAssemble();tleRefresh(false)}
    else if(tleCfg.mode==='file'){const f=await idb.get('file2');if(f&&tleCfg.mode==='file')tleSet(f.objs,{extra:f.high,skipped:f.skipped,src:'file',name:f.name,t:f.t})}
    tleSchedule();update();return}
  if(t.dataset?.tg){const g=t.dataset.tg;tleCfg.groups=t.checked?[...new Set([...tleCfg.groups,g])]:tleCfg.groups.filter(x=>x!==g);tleSaveCfg();await tleAssemble();update();if(t.checked)tleRefresh(false);return}
  if(t.id==='tleIn'){const f=t.files[0];if(!f)return;const txt=await f.text();t.value='';const p=parseAny(txt);
    if(!p.objs.length){toast(L('Bu dosyada LEO için okunabilir TLE/OMM kaydı bulunamadı.','No readable LEO TLE/OMM records were found in this file.'));return}
    await idb.set('file2',{t:Date.now(),name:f.name,objs:p.objs,high:p.high,skipped:p.skipped});tleSet(p.objs,{extra:p.high,skipped:p.skipped,src:'file',name:f.name,t:Date.now()});update();
    toast(L(`${fmt(p.objs.length,0)} nesne yüklendi.`,Tx`${fmt(p.objs.length,0)} objects loaded.`))}
});
document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.id==='btnTleFetch')tleRefresh(true);
  if(b.id==='btnTleClear'){if(tleCfg.mode==='file')await idb.del('file2');else for(const[g]of CT_GROUPS)await idb.del('g3:'+g);
    tleSt.fetched=tleSt.oldest=null;tleSet(null);update();toast(L('Önbellek temizlendi. CelesTrak verisi bir sonraki kontrolde 2 saatlik sınıra uyarak yeniden indirilir.','Cache cleared. CelesTrak data is downloaded again at the next check, within the 2-hour limit.'))}
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&tleCfg.mode==='auto')tleRefresh(false)});
