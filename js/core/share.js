'use strict';
/* Proje paylaşımı ve dışarıdan gelen projelerin temizlenmesi.
   Bağlantı: proje JSON → deflate → base64url → adresin # bölümü. Tarayıcı # bölümünü sunucuya göndermez; veri yalnızca bağlantının içindedir. */

// Dışarıdan gelen (JSON dosyası ya da bağlantı) projeyi bilinen alanlara ve sınırlara indirger.
function cleanProject(p){
  const d=defaults(),s=merge(defaults(),p&&typeof p==='object'?clone(p):{});
  const walk=o=>{for(const k in o){const v=o[k];if(typeof v==='string')o[k]=v.replace(/</g,'‹').replace(/>/g,'›').slice(0,k==='notes'?4000:1000);else if(typeof v==='number')o[k]=isFinite(v)?clamp(v,-1e9,1e9):null;else if(v&&typeof v==='object')walk(v)}};
  const cst=Array.isArray(s.eng.cst)?s.eng.cst:[],sc=Array.isArray(s.scenarios)?s.scenarios:[];s.scenarios=[];s.eng.cst=[];walk(s);
  // Tür denetimi: null yalnızca sayı alanlarında anlamlıdır (boş kutu)
  const fix=(o,b)=>{for(const k in b){if(Array.isArray(b[k]))continue;if(b[k]&&typeof b[k]==='object')o[k]&&typeof o[k]==='object'?fix(o[k],b[k]):o[k]=clone(b[k]);else if(typeof b[k]!=='number'&&typeof o[k]!==typeof b[k])o[k]=b[k]}};fix(s,d);
  const pick=(o,k,set,def)=>{if(!set.includes(o[k]))o[k]=def};
  pick(s,'lang',Object.keys(LANGS),'en');pick(s,'tab',['mission','engineering','sustainability','finance','compliance','risk','plan','results','compare'],'mission');
  pick(s.m,'type',Object.keys(TYPES),'eo');if(s.m.count!=null)s.m.count=clamp(Math.round(s.m.count),1,MAXN);pick(s.sus,'prop',Object.keys(PROP),'none');pick(s.fin,'cur',['USD','EUR','TRY'],'USD');pick(s.fin,'lclass',Object.keys(LCL),'ride');pick(s.eng,'point',Object.keys(ADC),'std');pick(s.eng,'coat',Object.keys(COAT),'white');pick(s.eng,'ltan',['',...LTANS],'');pick(s.reg,'band',['',...Object.keys(BANDS)],'');
  for(const k of ['growth','pgrow','cgrow'])if(s.fin[k]!=null)s.fin[k]=clamp(s.fin[k],-50,500);
  for(const k in s.fin.fx)if(!(s.fin.fx[k]>0))s.fin.fx[k]=d.fin.fx[k];
  s.env.sw=s.env.sw.replace(/[^a-z0-9]/gi,'')||'auto';if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(s.plan.launch))s.plan.launch='';
  s.eng.cst=cst.slice(0,12).map(cleanStation).filter(Boolean);
  const n=x=>typeof x==='number'&&isFinite(x)?x:null,t=x=>String(x??'').replace(/[<>]/g,'').slice(0,80);
  s.scenarios=sc.slice(-MAXSC).filter(x=>x&&x.state&&x.sum).map(x=>{const st=cleanProject({...x.state,scenarios:[]});delete st.scenarios;const q=x.sum;
    return {name:t(x.name),type:st.m.type,ts:t(x.ts),state:st,sum:{overall:n(q.overall)??0,sus:n(q.sus)??0,fin:n(q.fin)??0,reg:n(q.reg)??0,res:n(q.res)??0,cap:n(q.cap)??100,npv:n(q.npv),irr:n(q.irr),alt:n(q.alt)??0,inc:n(q.inc)??0}}});
  return s}
function cleanStation(c){
  if(!c||typeof c!=='object')return null;const lat=+c.lat,lon=+c.lon,n=String(c.n??'').replace(/[<>]/g,'').trim().slice(0,24),id=String(c.id??'').replace(/[^a-z0-9]/gi,'').slice(0,12);
  return n&&id&&Math.abs(lat)<=90&&Math.abs(lon)<=180?{id,n,lat:+lat.toFixed(3),lon:+lon.toFixed(3),on:c.on!==false}:null}

const lostTxt=n=>n?L(` Sınır ${MAXSC} kayıt olduğu için en eski ${n} kayıt düştü.`,Tx` The limit is ${MAXSC}, so the oldest ${n} were dropped.`):'';
let SHARED=false; // true iken görüntülenen proje, ziyaretçinin kendi kaydının üstüne yazılmaz
const b64u={enc:b=>{let s='';for(let i=0;i<b.length;i+=0x8000)s+=String.fromCharCode.apply(null,b.subarray(i,i+0x8000));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')},
  dec:s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))};
async function pipeBytes(bytes,T,max=1e6){ // açılan veri 1 MB'ı geçerse durur (kötü niyetli sıkıştırma)
  const rd=new Blob([bytes]).stream().pipeThrough(T).getReader(),out=[];let n=0;
  for(;;){const {done,value}=await rd.read();if(done)break;n+=value.length;if(n>max){rd.cancel();throw new Error('çok büyük')}out.push(value)}
  const r=new Uint8Array(n);let o=0;out.forEach(b=>{r.set(b,o);o+=b.length});return r}
// Yalnızca varsayılandan farklı alanlar yazılır: bağlantı kısa kalır.
function diffObj(a,b){const o={};for(const k in a){if(a[k]&&typeof a[k]==='object'&&!Array.isArray(a[k])){const d=diffObj(a[k],b?.[k]||{});if(Object.keys(d).length)o[k]=d}else if(JSON.stringify(a[k])!==JSON.stringify(b?.[k]))o[k]=a[k]}return o}
async function shareEncode(st){
  const p=clone(st);delete p.scenarios;delete p.tab;delete p.lang;delete p.example;const d=diffObj(p,defaults());d.v=2;const j=new TextEncoder().encode(JSON.stringify(d));
  return window.CompressionStream?'1'+b64u.enc(await pipeBytes(j,new CompressionStream('deflate-raw'))):'0'+b64u.enc(j)}
async function shareDecode(s){
  if(s.length>60000)throw new Error('çok uzun');if(s[0]==='1'&&typeof DecompressionStream!=='function')throw new Error('eski tarayıcı');const b=b64u.dec(s.slice(1)),j=s[0]==='1'?await pipeBytes(b,new DecompressionStream('deflate-raw')):b;
  return cleanProject({...JSON.parse(new TextDecoder().decode(j)),scenarios:[]})}
const SITE='https://leo-pied-delta.vercel.app/';
async function shareLink(){
  const web=/^https?:$/.test(location.protocol)&&!/^(localhost|127\.)/.test(location.hostname),p=shareEncode(S).then(h=>(web?location.origin+location.pathname:SITE)+'#p='+h),cp=clipLater(p),box=$('#shareOut');cp.catch(()=>{});const url=await p;
  if(box){box.hidden=false;$('#shareUrl').value=url;$('#btnShareSys').hidden=!navigator.share}
  try{await cp;toast(L('Bağlantı kopyalandı.','Link copied.'))}catch(e){toast(L('Bağlantı hazır; kutudan kopyalayın.','The link is ready; copy it from the box.'));$('#shareUrl')?.select()}}
// Safari panoya yazmayı yalnız tıklama anında başlarsa kabul eder: metin hazırlanırken söz (ClipboardItem) verilir, olmazsa düz yazılır
const clipLater=p=>{try{if(window.ClipboardItem&&navigator.clipboard?.write)return navigator.clipboard.write([new ClipboardItem({'text/plain':p.then(t=>new Blob([t],{type:'text/plain'}))})]).catch(()=>p.then(t=>navigator.clipboard.writeText(t)))}catch(e){}return p.then(t=>navigator.clipboard.writeText(t))};
function shareBar(){
  let b=$('#shareBar');if(!SHARED){b?.remove();return}if(!b){b=document.createElement('div');b.id='shareBar';b.className='sharebar';document.body.prepend(b)}
  b.innerHTML=`<div class="wrap"><span><b>${L('Paylaşılan bir projeye bakıyorsunuz','You are viewing a shared project')}:</b> ${esc(S.m.name||L('Adsız proje','Untitled project'))}. ${L('Değişiklikler kaydedilmez.','Changes are not saved.')}</span><button class="btn sm pri" id="shKeep">${L('Kendi projem yap','Make it my project')}</button><button class="btn sm" id="shBack">${L('Kendi projeme dön','Back to my project')}</button></div>`}
// Kayıt listelerini birleştirir: adı ve içeriği aynı kayıt bir kez tutulur, sınırı aşan en eski kayıtlar düşer.
function mergeScenarios(...lists){const seen=new Set(),all=lists.flat().filter(x=>{const {tab,lang,example,...d}=x.state,k=JSON.stringify([x.name,d]);return !seen.has(k)&&seen.add(k)});return {list:all.slice(-MAXSC),lost:Math.max(0,all.length-MAXSC)}}
// Paylaşılan projeye bakarken tarayıcıdaki kendi projeyi, üstüne yazılmadan önce senaryo olarak saklar.
function keepOwn(){const own=loadLocal();if(!own||!own.m)return {list:[],kept:false};const c=cleanProject(own);return {list:[...c.scenarios,scenarioOf(c,compute(c),(c.m.name||L('Adsız','Untitled'))+L(' (önceki)',' (previous)'))],kept:true}}
function leaveShared(){SHARED=false;shareBar();try{history.replaceState(null,'','#'+S.tab)}catch(_){}}
const scenarioOf=(st,R,name)=>{const c=clone(st);delete c.scenarios;return {name,type:c.m.type,ts:new Date().toLocaleString(dLoc(),{dateStyle:'short',timeStyle:'short'}),state:c,sum:{overall:R.overall,sus:R.sus.score,fin:R.fin.score,reg:R.reg.score,res:R.risk.res,cap:R.gate.cap,npv:R.fin.base.npv,irr:R.fin.base.irr,alt:Math.round(R.h),inc:R.inc}}};
document.addEventListener('click',e=>{const id=e.target.closest('button')?.id;
  if(id==='btnShare')shareLink();
  else if(id==='btnShareSys')navigator.share?.({title:S.m.name||'Low Earth Orbit İ.M.T.',url:$('#shareUrl').value}).catch(()=>{});
  else if(id==='shBack'){history.replaceState(null,'',location.pathname+location.search);location.reload()}
  else if(id==='shKeep'){const o=keepOwn(),m=mergeScenarios(o.list,S.scenarios);S.scenarios=m.list;leaveShared();update();
    toast((o.kept?L('Proje sizin oldu. Önceki projeniz Karşılaştır adımında duruyor.','The project is now yours. Your previous one is kept in the Compare step.'):L('Proje sizin oldu.','The project is now yours.'))+lostTxt(m.lost))}});
