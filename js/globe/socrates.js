'use strict';
/* Gerçek yakın geçişler: CelesTrak SOCRATES listesinin kısaltılmış hâli (data/yakin.csv, tools/veri.mjs hazırlar).
   SOCRATES önümüzdeki 7 günde bütün katalogun yaklaşmalarını hesaplar. Site CelesTrak'e bu liste için hiç gitmez;
   önce GitHub'daki güncel kopya, olmazsa siteyle gelen dosya okunur.
   3B gösterim: iki nesnenin yörünge düzlemi ve konumu SGP4 ile en yakın an (TCA) için hesaplanır, ıska mesafesi SOCRATES'ten gelir. */
const SOC={rows:null,t:0,of:0,busy:false,asked:0,all:false,tr:false};
const SOC_TR=/^(GOKTURK|IMECE|RASAT|BILSAT|CONNECTA|TURKSAT|UBAKUSAT|ASELSAT|FGN)/;
function socParse(txt){const ls=txt.split(/\r?\n/).filter(Boolean);if(!/^id1,ad1,id2,ad2,tca,km,kms,olasilik/.test(ls[0]||''))return [];
  return ls.slice(1).map(l=>{const c=l.split(','),t=Date.parse(c[4]?.trim().replace(' ','T')+'Z');return c.length===8&&isFinite(t)&&+c[5]>=0&&+c[6]>0?{a:{id:c[0],n:c[1]},b:{id:c[2],n:c[3]},t,km:+c[5],v:+c[6],p:+c[7]}:null}).filter(Boolean)}
async function socFrom(base,man){const m=man&&man.socrates;if(!m||m.file!=='yakin.csv')return null;const r=await copyFetch(base,m.file);if(!r)return null;const rows=socParse(await r.text());return rows.length?{rows,t:+m.t||0,of:+m.of||0}:null}
async function socLoad(){
  if(SOC.busy||Date.now()-SOC.asked<30*60e3)return;SOC.busy=true;SOC.asked=Date.now();let d=null;
  try{const keep=await idb.get('soc');if(keep?.rows?.length&&!SOC.rows)Object.assign(SOC,{rows:keep.rows,t:keep.t,of:keep.of}); // çevrimdışıyken son liste
    if(location.protocol!=='file:'){const r=await copyFetch('data/','manifest.json'),b=r&&await socFrom('data/',await r.json().catch(()=>null));if(b&&b.t>SOC.t)d=b}
    const man=await remoteMan();if(man?.socrates&&+man.socrates.t>Math.max(SOC.t,d?.t||0)){const g=await socFrom(COPY_URL,man);if(g)d=g}
    if(d){Object.assign(SOC,d);idb.set('soc',{rows:d.rows,t:d.t,of:d.of})}}catch(e){}
  SOC.busy=false;outSoc()}
const socObj=id=>TLE?tleAll().find(o=>o.id===id):null;
function socRow(r){const i=r.i??(r.i=SOC.rows.indexOf(r));return i}
function outSoc(){
  const el=$('#socBox');if(!el||!LAST)return;if(S.tab!=='risk'){SOC.dirty=true;return}SOC.dirty=false;if(!SOC.rows)socLoad();
  const now=Date.now(),up=(SOC.rows||[]).filter(r=>r.t>now-10*60e3),tr=up.filter(r=>SOC_TR.test(r.a.n)||SOC_TR.test(r.b.n)),list=(SOC.tr?tr:[...up].sort((a,b)=>b.p-a.p).slice(0,SOC.all?80:10)).sort((a,b)=>a.t-b.t);
  const dt=t=>new Date(t).toLocaleString(S.lang==='en'?'en-GB':'tr-TR',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}),dist=k=>k<1?fmt(k*1000,0)+' m':fmt(k,2)+' km';
  el.innerHTML=`<div class="card"><h3>${L('Bu haftanın gerçek yakın geçişleri','Real close approaches this week')}</h3>
   <p class="lead">${L('Şu anda yörüngedeki uydular ve enkaz arasında beklenen en riskli karşılaşmalar. “3B izle” iki nesneyi gerçek yörüngeleriyle o ana götürür.','The riskiest encounters expected between satellites and debris in orbit right now. “Watch in 3D” takes both objects to that moment on their real orbits.')}</p>
   ${!SOC.rows?`<p class="muted">${SOC.busy?L('Liste yükleniyor…','Loading the list…'):L('Liste şu anda alınamıyor.','The list is not available right now.')}</p>`:!up.length?`<ul class="notes">${li('',L('Elimizdeki liste eskidi.','The list we have is out of date.'),L('Yenisi gün içinde kendiliğinden gelir.','A new one arrives by itself during the day.'))}</ul>`
   :`<div class="row" style="margin:8px 0 10px"><div class="seg" role="radiogroup" aria-label="${L('Liste','List')}">${[[0,L('En riskli','Riskiest')],[1,L(`Türk uyduları (${tr.length})`,`Turkish satellites (${tr.length})`)]].map(([v,n])=>`<label><input type="radio" name="soctr" value="${v}" ${+SOC.tr===v?'checked':''}><span>${n}</span></label>`).join('')}</div></div>
   ${list.length?`<div class="tbl"><table class="soc lst"><thead><tr><th>${L('Zaman','Time')}</th><th>${L('Nesneler','Objects')}</th><th>${L('Mesafe','Distance')}</th><th>${L('Bağıl hız','Relative speed')}</th><th>${L('En yüksek olasılık','Max probability')}</th><th><span class="sr">${L('İşlem','Action')}</span></th></tr></thead><tbody>${list.map(r=>`<tr><td>${dt(r.t)}</td><td><b>${esc(r.a.n)}</b><br>${esc(r.b.n)}</td><td class="n">${dist(r.km)}</td><td class="n">${fmt(r.v,1)} km/s</td><td class="n" data-l="${L('En çok olasılık','Max probability')}: "><b class="${r.p>=1e-2?'t-bad':r.p>=1e-4?'t-warn':'t-good'}" style="color:var(--tone)">${sci(r.p)}</b></td><td><button class="btn sm" data-soc="${socRow(r)}" aria-label="${L('3B izle','Watch in 3D')}: ${esc(r.a.n)} – ${esc(r.b.n)}">${L('3B izle','Watch in 3D')}</button></td></tr>`).join('')}</tbody></table></div>`:`<p class="muted">${L('Önümüzdeki günlerde listede Türk uydusu yok.','No Turkish satellite is on the list for the coming days.')}</p>`}
   ${!SOC.tr&&up.length>10?`<p style="margin-top:8px"><button class="btn sm" id="btnSocAll">${SOC.all?L('Kısalt','Show fewer'):L(`Hepsini göster (${up.length})`,`Show all (${up.length})`)}</button></p>`:''}
   <p class="muted small">${L(`Kaynak: <a href="https://celestrak.org/SOCRATES/" target="_blank" rel="noopener">CelesTrak SOCRATES</a>, ${hm(SOC.t)}. Haftalık ${fmt(SOC.of,0)} karşılaşma içinden seçildi. Olasılık en kötü konum belirsizliği varsayılarak verilir, gerçek risk genellikle daha düşüktür. Aynı filodaki uydular (ör. Starlink) manevralarını kendi aralarında ayarlar.`,`Source: <a href="https://celestrak.org/SOCRATES/" target="_blank" rel="noopener">CelesTrak SOCRATES</a>, ${hm(SOC.t)}. Picked from ${fmt(SOC.of,0)} encounters this week. The probability assumes the worst position uncertainty, so the real risk is usually lower. Satellites of one fleet (such as Starlink) coordinate their own manoeuvres.`)}</p>`}</div>`}

function socState(o,t){ // SGP4: konum ve hız (km, km/s)
  const rec=satellite.json2satrec(omm({...o,k:oK(o)})),pv=satellite.propagate(rec,new Date(t)),a=pv&&pv.position,b=pv&&pv.velocity;return a&&b&&typeof a==='object'&&isFinite(a.x)?{r:[a.x,a.y,a.z],v:[b.x,b.y,b.z]}:null}
function socPair(row,hit){
  const oa=socObj(row.a.id),ob=socObj(row.b.id);if(!oa||!ob||!window.satellite)return null;const A=socState(oa,row.t),B=socState(ob,row.t);if(!A||!B)return null;
  const r=Math.hypot(...A.r),h=r-RE,v=Math.sqrt(MU/r),u=unit(A.r),n2=unit(crs(A.r,A.v)),n1=unit(crs(B.r,B.v)),w=Math.hypot(...add(B.v,A.v,-1)),a=Math.acos(clamp(dot(unit(A.v),unit(B.v)),-1,1));
  const m1=massOf(oa),m2=massOf(ob),ms=Math.min(m1,m2),mb=Math.max(m1,m2),emr=.5*ms*(w*1e3)**2/mb/1000,cat=emr>=40,Me=cat?m1+m2:ms*w*w,nm=`${oa.n} – ${ob.n}`;
  return {row,ev:{now:true,t:row.t,tr:nm,en:nm,a:{n:oa.n,k:otherKind(oa),m:m1},b:{n:ob.n},obs:{F:LAST.F}},g:{u,r,v,n1,n2},ob:{n:ob.n,id:ob.id,alt:h,inc:ob.inc,raan:ob.raan,cls:ob.cls,kind:otherKind(ob)},dO:0,m1,m2,h,v,a,vr:w,emr,cat,Me,N10:sbmN(Me,.1),N1:sbmN(Me,.01),ke:.5*ms*(w*1e3)**2/1e6,
    Rhb:(sizeOf(m1)+sizeOf(m2))/2000,miss:hit?0:Math.max(.001,row.km),pc:hit?1:row.p,dh:0,life:decayYears(clamp(h,160,2000))/solarFactor(LAST.F,h),own:Math.hypot(...add(A.r,B.r,-1))}}
function socRun(i){const r=SOC.rows?.[i];if(!r)return;whenGlobe(()=>{const P=socPair(r);if(!P)return toast(L('Bu iki nesneden birinin yörünge verisi yüklü değil.','Orbit data for one of these objects is not loaded.'));simStart(P)})}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.soc!=null)socRun(+b.dataset.soc);else if(b.id==='btnSocAll'){SOC.all=!SOC.all;outSoc()}});
document.addEventListener('change',e=>{if(e.target.name==='soctr'){SOC.tr=e.target.value==='1';outSoc()}});
