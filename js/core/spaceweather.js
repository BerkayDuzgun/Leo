'use strict';
/* Uzay havası: güneş aktivitesi (F10.7 akısı) üst atmosfer yoğunluğunu, dolayısıyla sürüklemeyi ve yörünge ömrünü belirler.
   - NOAA SWPC'den günlük F10.7 ölçümü ve aylık güneş döngüsü tahmini çekilir (CORS açık, anahtar yok), 12 saat önbellekte tutulur.
   - "Otomatik" modda görev boyunca (fırlatma ayından tasarım ömrü sonuna) tahmini ortalama F10.7 kullanılır.
   - "Ay ay" modda ömür, akının aydan aya değişimiyle toplanır (swDecay); tahminin bittiği yerden sonra 11 yıl önceki değer yinelenir.
   - Ölçek: decayYears() ortalama aktivite (F10.7 ≈ 140) için verilir; yoğunluk ≈ (F/140)^(1 + h/350) ile ölçeklenir.
     Bu, 500 km'de güneş minimumu ile maksimumu arasında ~10 kat yoğunluk farkı verir (gözlenen mertebe). */

const SW_URL_OBS='https://services.swpc.noaa.gov/json/f107_cm_flux.json';
const SW_URL_PRED='https://services.swpc.noaa.gov/json/solar-cycle/predicted-solar-cycle.json';
const SWKEY='leo-sw-v1',SW_TTL=12*3600e3,F_MEAN=140,F_LONG=120;
let SW={cur:null,curT:null,pred:[],fetched:0,err:false},swV=0;
try{const c=JSON.parse(localStorage.getItem(SWKEY)||'null');if(c&&Array.isArray(c.pred))SW=Object.assign(SW,c,{err:false})}catch(e){}

// Gözlenen aylık ortalama F10.7 (sfu), Ocak 2007'den: services.swpc.noaa.gov/json/solar-cycle/observed-solar-cycle-indices.json
const OBS_Y0=2007,OBS_F=[84,78,72,72,74,74,71,69,67,68,69,78,74,71,73,70,68,66,66,66,67,68,69,69,70,70,69,70,70,69,68,67,70,72,74,77,81,85,83,76,74,72,80,79,81,81,83,84,83,95,124,113,96,96,94,102,135,137,154,141,135,107,116,113,121,120,138,116,123,123,121,108,127,104,111,125,131,111,116,115,103,133,149,148,163,170,151,144,130,122,138,125,147,155,156,159,142,129,127,129,120,129,107,106,102,104,110,113,104,104,91,93,93,82,86,85,87,86,79,75,77,77,75,81,74,75,78,78,95,76,72,72,70,72,68,70,71,73,70,69,68,70,69,70,72,71,72,72,71,68,67,67,68,67,70,71,72,71,70,70,69,70,69,72,71,75,90,87,76,74,75,75,76,80,81,78,87,90,87,103,104,109,118,131,134,116,126,118,135,133,124,148,182,172,158,146,156,162,178,154,156,142,154,159,164,173,155,162,188,185,199,246,197,223,200,197,189,184,164,162,135,131,138,156,154,140,142,160,151,136,131,120,126,138,136,116,105,108,110];
const CYC=132; // bir güneş döngüsü: 11 yıl
let fxP=null,fxM=null;
const moIdx=(y,m)=>(y-OBS_Y0)*12+m-1; // ay sırası (Ocak 2007 = 0)
function fluxAt(i){ // bir ayın akısı: önce ölçüm, sonra NOAA tahmini, ikisi de yoksa bir döngü önceki ay
  if(fxP!==SW.pred){fxP=SW.pred;fxM=new Map(SW.pred.map(p=>[moIdx(+p.t.slice(0,4),+p.t.slice(5)),p.f]))}
  while(i<0)i+=CYC;for(;;){const f=OBS_F[i]??fxM.get(i);if(f!=null)return f;i-=CYC;if(i<0)return F_LONG}}
const launchIdx=st=>{const m=/^(\d{4})-(0[1-9]|1[0-2])$/.exec(st.plan?.launch||''),d=new Date();return m?moIdx(+m[1],+m[2]):moIdx(d.getFullYear(),d.getMonth()+1)};
// Akı işlevi: t yıl sonraki değer. 30. yıldan sonra uzun dönem ortalaması (parça ömrü hesabı hızlı kalsın diye)
const fluxFn=i0=>Object.assign(t=>t<30?fluxAt(i0+Math.floor(t*12)):F_LONG,{end:30});
function swDecay(h,i0){ // yaşam payı: her ay ömrün o ayki yoğunlukla orantılı bir bölümü harcanır. Sabit akıda decayYears/solarFactor ile aynıdır.
  const D=decayYears(h);let s=0;for(let i=0;i<4*CYC;i++){const q=solarFactor(fluxAt(i0+i),h)/12;if(s+q>=D)return (i+(D-s)/q)/12;s+=q}return 4*CYC/12*(D/s)}
function swRange(st,F){ // görev boyunca akının düşük ve yüksek sınırı (NOAA tahmin bandı; yoksa ±%20)
  if(SW.pred.some(p=>p.hi>0)&&st.env?.sw!=='manual'&&st.env?.sw!=='off'){const q=SW.pred.filter(p=>p.hi>0&&p.lo>0),a=k=>q.reduce((s,p)=>s+p[k]/p.f,0)/q.length;return [F*Math.min(.9,a('lo')),F*Math.max(1.1,a('hi'))]}
  return [F*.8,F*1.2]}
const solarFactor=(F,h)=>Math.pow(clamp(F,60,320)/F_MEAN,1+clamp(h,160,2000)/350); // görece atmosfer yoğunluğu
function swMission(st){ // [ortalama F10.7, kaç ayı tahminden geldi]
  const m=/^(\d{4})-(0[1-9]|1[0-2])$/.exec(st.plan?.launch||''),life=clamp(Math.round(nz(st.m?.life))||5,1,30);
  if(!SW.pred.length)return [F_MEAN,0]; // tek günlük ölçüm görev ortalaması yerine geçmez
  const map=new Map(SW.pred.map(p=>[p.t,p.f]));let y=m?+m[1]:new Date().getFullYear(),mo=m?+m[2]:new Date().getMonth()+1,sum=0,hit=0;
  for(let i=0;i<life*12;i++){const k=`${y}-${String(mo).padStart(2,'0')}`,f=map.get(k);sum+=f??F_LONG;if(f!=null)hit++;if(++mo>12){mo=1;y++}}
  return [sum/(life*12),hit];
}
function solarFlux(st){const e=st.env||{};if(e.sw==='manual')return clamp(nz(e.f107)||F_MEAN,60,320);if(e.sw==='off')return F_MEAN;
  if(e.sw==='month'){const n=clamp(Math.round(nz(st.m?.life))||5,1,30)*12,i0=launchIdx(st);let s=0;for(let i=0;i<n;i++)s+=fluxAt(i0+i);return s/n}
  return swMission(st)[0]}

async function swFetch(force){
  if(!force&&Date.now()-SW.fetched<SW_TTL&&SW.pred.length)return;
  const p0=SW.pred;
  try{
    const [o,p]=await Promise.all([fetch(SW_URL_OBS,{cache:'no-store'}).then(r=>r.ok?r.json():null),fetch(SW_URL_PRED,{cache:'no-store'}).then(r=>r.ok?r.json():null)]);
    if(Array.isArray(o)&&o.length){const last=o.filter(x=>x.flux>0).sort((a,b)=>a.time_tag<b.time_tag?1:-1)[0];if(last){SW.cur=+last.flux;SW.curT=last.time_tag}}
    if(!Array.isArray(p))throw new Error('NOAA yanıt vermedi');
    SW.pred=p.map(x=>({t:x['time-tag'],f:+x['predicted_f10.7'],lo:+x['low_f10.7']||0,hi:+x['high_f10.7']||0})).filter(x=>/^\d{4}-\d{2}$/.test(x.t)&&isFinite(x.f));
    SW.fetched=Date.now();SW.err=false;try{localStorage.setItem(SWKEY,JSON.stringify(SW))}catch(e){}
  }catch(e){SW.err=true}
  if(SW.pred!==p0)swV++; // hesap yalnız tahmini okur: veri gelmediyse önbellekteki irtifa taraması geçerli kalır, yalnız yazı yenilenir
  if(typeof LAST!=='undefined'&&LAST)update();
}
function swInfoText(st,R){
  const e=st.env||{},F=R.F,fac=solarFactor(F,R.h);
  const eff=L(`Bu irtifada atmosfer yoğunluğu ortalamanın ${fmt(fac,2)} katı; yörünge ömrü buna göre ölçeklendi.`,Tx`At this altitude air density is ${fmt(fac,2)}× the average; orbit lifetime is scaled accordingly.`);
  if(e.sw==='manual')return L(`Elle girilen F10.7 = ${fmt(F,0)} sfu. `,Tx`Manual F10.7 = ${fmt(F,0)} sfu. `)+eff;
  if(e.sw==='off')return L('Ortalama güneş aktivitesi varsayıldı (F10.7 = 140 sfu).','Average solar activity assumed (F10.7 = 140 sfu).');
  if(e.sw==='month')return L(`Ömür, akının aydan aya değişimiyle hesaplandı; görev boyunca ortalama F10.7 = ${fmt(F,0)} sfu. Geçmiş aylarda ölçüm, sonrasında NOAA tahmini kullanılır; tahminin bittiği yerden sonra 11 yıl önceki ay yinelenir. `,Tx`Lifetime is worked out with the flux changing month by month; the mission mean F10.7 is ${fmt(F,0)} sfu. Past months use measurements, later ones the NOAA forecast; after the forecast ends, the month 11 years earlier is repeated. `)+(SW.pred.length?'':L('NOAA tahmini henüz yok; yalnızca geçmiş döngü kullanılıyor.','No NOAA forecast yet; only the past cycle is used.'));
  const [,hit]=swMission(st),life=clamp(Math.round(nz(st.m.life))||5,1,30);
  const cur=SW.cur!=null?L(`Son ölçüm ${fmt(SW.cur,0)} sfu (${String(SW.curT).slice(0,10)}). `,Tx`Latest measurement ${fmt(SW.cur,0)} sfu (${String(SW.curT).slice(0,10)}). `):'';
  return (SW.pred.length?cur+L(`Görev boyunca beklenen ortalama F10.7 = ${fmt(F,0)} sfu (NOAA tahmini ${hit} ay, kalan ${life*12-hit} ay için uzun dönem ortalaması ${F_LONG}). `,Tx`Expected mean F10.7 over the mission = ${fmt(F,0)} sfu (NOAA forecast for ${hit} months, long-term mean ${F_LONG} for the other ${life*12-hit}). `)+eff
    :SW.err?L('NOAA verisine ulaşılamadı; ortalama aktivite (140 sfu) kullanılıyor.','Could not reach NOAA; average activity (140 sfu) is used.'):L('NOAA verisi yükleniyor…','Loading NOAA data…'));
}
