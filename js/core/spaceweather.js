'use strict';
/* Uzay havası: güneş aktivitesi (F10.7 akısı) üst atmosfer yoğunluğunu, dolayısıyla sürüklemeyi ve yörünge ömrünü belirler.
   - NOAA SWPC'den günlük F10.7 ölçümü ve aylık güneş döngüsü tahmini çekilir (CORS açık, anahtar yok), 12 saat önbellekte tutulur.
   - "Otomatik" modda görev boyunca (fırlatma ayından tasarım ömrü sonuna) tahmini ortalama F10.7 kullanılır.
   - Ölçek: decayYears() ortalama aktivite (F10.7 ≈ 140) için verilir; yoğunluk ≈ (F/140)^(1 + h/350) ile ölçeklenir.
     Bu, 500 km'de güneş minimumu ile maksimumu arasında ~10 kat yoğunluk farkı verir (gözlenen mertebe). */

const SW_URL_OBS='https://services.swpc.noaa.gov/json/f107_cm_flux.json';
const SW_URL_PRED='https://services.swpc.noaa.gov/json/solar-cycle/predicted-solar-cycle.json';
const SWKEY='leo-sw-v1',SW_TTL=12*3600e3,F_MEAN=140,F_LONG=120;
let SW={cur:null,curT:null,pred:[],fetched:0,err:false},swV=0;
try{const c=JSON.parse(localStorage.getItem(SWKEY)||'null');if(c&&Array.isArray(c.pred))SW=Object.assign(SW,c,{err:false})}catch(e){}

const solarFactor=(F,h)=>Math.pow(clamp(F,60,320)/F_MEAN,1+clamp(h,160,2000)/350); // görece atmosfer yoğunluğu
function swMission(st){ // [ortalama F10.7, kaç ayı tahminden geldi]
  const m=/^(\d{4})-(0[1-9]|1[0-2])$/.exec(st.plan?.launch||''),life=clamp(Math.round(nz(st.m?.life))||5,1,30);
  if(!SW.pred.length)return [F_MEAN,0]; // tek günlük ölçüm görev ortalaması yerine geçmez
  const map=new Map(SW.pred.map(p=>[p.t,p.f]));let y=m?+m[1]:new Date().getFullYear(),mo=m?+m[2]:new Date().getMonth()+1,sum=0,hit=0;
  for(let i=0;i<life*12;i++){const k=`${y}-${String(mo).padStart(2,'0')}`,f=map.get(k);sum+=f??F_LONG;if(f!=null)hit++;if(++mo>12){mo=1;y++}}
  return [sum/(life*12),hit];
}
function solarFlux(st){const e=st.env||{};if(e.sw==='manual')return clamp(nz(e.f107)||F_MEAN,60,320);if(e.sw==='off')return F_MEAN;return swMission(st)[0]}

async function swFetch(force){
  if(!force&&Date.now()-SW.fetched<SW_TTL&&SW.pred.length)return;
  try{
    const [o,p]=await Promise.all([fetch(SW_URL_OBS,{cache:'no-store'}).then(r=>r.ok?r.json():null),fetch(SW_URL_PRED,{cache:'no-store'}).then(r=>r.ok?r.json():null)]);
    if(Array.isArray(o)&&o.length){const last=o.filter(x=>x.flux>0).sort((a,b)=>a.time_tag<b.time_tag?1:-1)[0];if(last){SW.cur=+last.flux;SW.curT=last.time_tag}}
    if(!Array.isArray(p))throw new Error('NOAA yanıt vermedi');
    SW.pred=p.map(x=>({t:x['time-tag'],f:+x['predicted_f10.7']})).filter(x=>/^\d{4}-\d{2}$/.test(x.t)&&isFinite(x.f));
    SW.fetched=Date.now();SW.err=false;try{localStorage.setItem(SWKEY,JSON.stringify(SW))}catch(e){}
  }catch(e){SW.err=true}
  swV++;if(typeof LAST!=='undefined'&&LAST)update();
}
function swInfoText(st,R){
  const e=st.env||{},F=R.F,fac=solarFactor(F,R.h);
  const eff=L(`Bu irtifada atmosfer yoğunluğu ortalamanın ${fmt(fac,2)} katı; yörünge ömrü buna göre ölçeklendi.`,Tx`At this altitude air density is ${fmt(fac,2)}× the average; orbit lifetime is scaled accordingly.`);
  if(e.sw==='manual')return L(`Elle girilen F10.7 = ${fmt(F,0)} sfu. `,Tx`Manual F10.7 = ${fmt(F,0)} sfu. `)+eff;
  if(e.sw==='off')return L('Ortalama güneş aktivitesi varsayıldı (F10.7 = 140 sfu).','Average solar activity assumed (F10.7 = 140 sfu).');
  const [,hit]=swMission(st),life=clamp(Math.round(nz(st.m.life))||5,1,30);
  const cur=SW.cur!=null?L(`Son ölçüm ${fmt(SW.cur,0)} sfu (${String(SW.curT).slice(0,10)}). `,Tx`Latest measurement ${fmt(SW.cur,0)} sfu (${String(SW.curT).slice(0,10)}). `):'';
  return (SW.pred.length?cur+L(`Görev boyunca beklenen ortalama F10.7 = ${fmt(F,0)} sfu (NOAA tahmini ${hit} ay, kalan ${life*12-hit} ay için uzun dönem ortalaması ${F_LONG}). `,Tx`Expected mean F10.7 over the mission = ${fmt(F,0)} sfu (NOAA forecast for ${hit} months, long-term mean ${F_LONG} for the other ${life*12-hit}). `)+eff
    :SW.err?L('NOAA verisine ulaşılamadı; ortalama aktivite (140 sfu) kullanılıyor.','Could not reach NOAA; average activity (140 sfu) is used.'):L('NOAA verisi yükleniyor…','Loading NOAA data…'));
}
