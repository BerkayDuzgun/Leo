'use strict';
/* Finans adımı: hedefe göre öneri ve fırlatma aracı karşılaştırması. */

/* ---------- hedef ---------- */
const GOAL={k:'irr',v:{irr:null,npv:20,pay:4},rows:null,sig:''};
// IRR hedefi elle değiştirilene kadar Varsayımlar kartındaki hedef getiridir (raporla aynı)
const goalV=()=>GOAL.v[GOAL.k]??(nz(S.fin.target)||20);
const GOAL_K=()=>({irr:[L('İç verim oranı (IRR) en az','Internal rate of return (IRR) at least'),'%'],npv:[L('Net bugünkü değer en az','Net present value at least'),'M$'],pay:[L('Geri dönüş en çok','Payback no longer than'),L('yıl','years')]});
// Uydu sayısı q kat, gelir fiyatı p kat olunca tutarların ölçeklenmesi (kaba ama açık varsayımlar; kartta yazılıdır)
const goalFin=(f,q,p)=>{const o={...f,launch:nz(f.launch)*q,dev:nz(f.dev)*(.5+.5*q**.85),opex:nz(f.opex)*q**.6,ins:nz(f.ins)*q};REVK.forEach(k=>o[k]=nz(f[k])*q**.7*p);return o};
// Tasarımı n uyduya ve p fiyat katına taşır. "Uydu sayısı maliyeti etkilesin" açıksa sayının etkisini kullanıcının kendi ayarları verir.
const goalTo=(c,n,q,p)=>{c.m.count=n;if(c.fin.cntc){c.fin={...c.fin};REVK.forEach(k=>c.fin[k]=nz(c.fin[k])*p)}else{c.fin=goalFin(c.fin,q,p);if(c.mkt.on)REVK.forEach(k=>c.mkt[k].n=custN(nz(c.mkt[k].n)*q**.7))}return c};
const custN=a=>a>0?Math.max(1,Math.round(a)):0; // müşteri sayısı tam sayıdır; öneri de uygulama da aynı yuvarlamayı kullanır
function scaleCount(q,p,n){const c=S.fin.cntc,f=c?null:goalFin(S.fin,q,p);if(c)for(const k of REVK)S.fin[k]=+(nz(S.fin[k])*p).toFixed(4);else for(const k of ['launch','dev','opex','ins',...REVK])S.fin[k]=+f[k].toFixed(4);
  if(S.mkt.on)for(const k of REVK){const x=S.mkt[k],a=nz(x.n)*(c?1:q**.7),m=custN(a);x.price=+(nz(x.price)*p*(m?a/m:1)).toPrecision(6);x.n=m}S.m.count=n} // müşteri yuvarlaması fiyata yansır
const goalOk=(b,k,v)=>k==='irr'?b.irr!=null&&b.irr*100>=v:k==='npv'?b.npv>=v:b.payback!=null&&b.payback<=v;
function goalSolve(st,k,v){
  const R=compute(st),T=R.T,out=[],counts=[...new Set([.33,.5,.75,1,1.5,2,3].map(q=>Math.max(1,Math.round(R.count*q))))];
  // İrtifa nakit akışını değil skoru ve riski etkiler: her uydu sayısı için önerilen aralıkta en yüksek genel skoru veren irtifa seçilir.
  const alts=[...new Set([R.h,...Array.from({length:9},(_,i)=>Math.round((T.r[0]+(T.r[1]-T.r[0])*i/8)/10)*10)])];
  for(const n of counts){const q=n/R.count,ok=p=>goalOk(cash(finFor(goalTo(clone(st),n,q,p),R.h,n,R.life),null,R.life),k,v);if(!ok(4)&&!ok(1))continue;
    let p=1;if(!(q===1&&ok(1))){let lo=.25,hi=4;if(ok(lo))hi=lo;else for(let i=0;i<22;i++){const m=(lo+hi)/2;ok(m)?hi=m:lo=m}p=Math.ceil(hi*100)/100}
    let best=null;for(const h of alts){const c=goalTo(setAlt(clone(st),h),n,q,p);const X=compute(c);if(st.fin.altc&&h!==R.h&&!goalOk(X.fin.base,k,v))continue;if(!best||X.overall>best.s+.01)best={s:X.overall,h,b:X.fin.base}}
    out.push({n,q,p,h:best.h,s:best.s,b:best.b})}
  return out.sort((a,b)=>Math.max(a.p,1)-Math.max(b.p,1)||b.s-a.s).slice(0,5)}
const goalSig=()=>JSON.stringify([S.m,S.fin,S.reg,S.sus,S.mkt,S.eng,S.env,S.plan.launch,tleV,swV]); // compute() bunları okur; biri değişince bulunan seçenekler eskir
// Bugünkü tasarım için bulunan fırlatma bedelini, girdinin dayandığı irtifa ve uydu sayısına çevirir
const launchIn=(v,d)=>+(v/cntFin(finAt({...S.fin,launch:1},LAST.h),LAST.count).launch).toFixed(d);
function outGoal(force){
  const el=$('#goalBox');if(!el)return;const K=GOAL_K();if(GOAL.sig!==goalSig())GOAL.rows=null;const met=goalOk(LAST.fin.base,GOAL.k,goalV());
  if(!force&&document.activeElement?.id==='goalV')return;
  el.innerHTML=`<div class="card"><h3>${L('Hedefe göre öneri','Suggestion for a goal')}</h3><p class="lead">${L('Bir hedef seçin; hangi uydu sayısı, irtifa ve fiyatla ulaşılacağını görün.','Pick a goal and see which satellite count, altitude and price reach it.')}</p>
   <div class="goalf"><div class="inp"><select id="goalK" aria-label="${L('Hedef','Goal')}">${Object.entries(K).map(([k,[n]])=>`<option value="${k}" ${GOAL.k===k?'selected':''}>${n}</option>`).join('')}</select></div><div class="inp"><input type="number" id="goalV" value="${goalV()}" step="1" min="0" aria-label="${L('Hedef değer','Goal value')}"><span class="unit">${K[GOAL.k][1]}</span></div><button class="btn pri" id="goalRun">${L('Yolları bul','Find ways')}</button></div>
   <p class="muted small">${met?L('Şu anki tasarım bu hedefi zaten tutturuyor.','The current design already meets this goal.'):L('Şu anki tasarım bu hedefin altında.','The current design is below this goal.')}</p>
   ${!GOAL.rows?'':GOAL.rows.length?`<div class="tbl"><table><thead><tr><th>${L('Seçenek','Option')}</th><th>${L('İrtifa','Altitude')}</th><th>${L('Gelir fiyatı','Price')}</th><th>${L('Yatırım','Investment')}</th><th>IRR</th><th>NPV</th><th>${L('Geri dönüş','Payback')}</th><th>${L('Skor','Score')}</th><th><span class="sr">${L('İşlem','Action')}</span></th></tr></thead><tbody>${GOAL.rows.map((r,i)=>`<tr><td><b>${L(`${r.n} uydu`,Tx`${r.n} satellite${r.n>1?'s':''}`)}</b>${r.q===1?` <span class="muted small">${L('(şimdiki)','(current)')}</span>`:''}</td><td class="n">${fmt(r.h,0)} km</td><td class="n ${r.p>1.5?'t-bad':r.p>1.1?'t-warn':'t-good'}"><b style="color:var(--tone)">${r.p===1?L('değişmez','unchanged'):(r.p>1?'+':'−')+pctS(Math.abs(r.p-1))}</b></td><td class="n">${cm(r.b.capex)}</td><td class="n">${r.b.irr==null?'–':pctS(r.b.irr)}</td><td class="n">${cm(r.b.npv)}</td><td class="n">${r.b.payback==null?'–':fmt(r.b.payback,1)+' '+L('yıl','yrs')}</td><td class="n">${fmt(r.s,0)}</td><td><button class="btn sm" data-goal="${i}">${L('Uygula','Apply')}</button></td></tr>`).join('')}</tbody></table></div>
     <p class="muted small">${S.fin.cntc?L(`Tutarlar ${cu()}. Uydu sayısının etkisi, Varsayımlar kartındaki ayarlarınızdan alınır.`,Tx`Amounts in ${cu()}. The effect of the satellite count comes from your settings in the Assumptions card.`):L(`Tutarlar ${cu()}. Varsayımlar: fırlatma ve sigorta uydu sayısıyla doğru orantılı, geliştirmenin yarısı sabit; operasyon gideri sayının 0,6, gelir 0,7 kuvvetiyle büyür. İrtifa, önerilen aralıkta en yüksek genel skoru veren değerdir.`,Tx`Amounts in ${cu()}. Assumptions: launch and insurance scale with the satellite count and half of development is fixed; operations grow with count^0.6 and revenue with count^0.7. The altitude is the one with the highest overall score in the recommended range.`)}</p>`
    :`<ul class="notes">${li('t-bad',L('Bu hedefe ulaşan bir seçenek bulunamadı.','No option reaches this goal.'),L('Fiyat dört katına çıksa bile yetmiyor. Hedefi düşürün ya da yatırımı azaltın.','Even four times the price is not enough. Lower the goal or cut the investment.'))}</ul>`}</div>`}
document.addEventListener('change',e=>{if(e.target.id==='goalK'){GOAL.k=e.target.value;GOAL.rows=null;outGoal()}else if(e.target.id==='goalV'){GOAL.v[GOAL.k]=Math.max(0,+e.target.value||0);GOAL.rows=null}});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.id==='goalRun'){GOAL.v[GOAL.k]=Math.max(0,+$('#goalV').value||0);GOAL.sig=goalSig();GOAL.rows=goalSolve(S,GOAL.k,goalV());outGoal(true)}
  else if(b.dataset.goal){const r=GOAL.rows[+b.dataset.goal];scaleCount(r.q,r.p,r.n);setAlt(S,r.h);S.example=false;GOAL.rows=null;renderForms();update();toast(L('Seçenek projeye uygulandı.','The option was applied to your project.'))}
  else if(b.dataset.lv){const x=lvList(LAST)[+b.dataset.lv];S.fin.launch=launchIn(x.cost,2);S.fin.ppk=Math.round(x.kg/10)*10;S.fin.lclass=x.v.share?'ride':x.v.sso<900?'small':'heavy';S.example=false;renderForms();update();toast(L(`Fırlatma maliyeti güncellendi: ${x.v.n}.`,Tx`Launch cost updated: ${x.v.n}.`))}});

/* ---------- fırlatma araçları ----------
   Kapasite (kg) ve fiyat (milyon USD) kamuya açık kaynaklardan, Aralık 2026 itibarıyla yaklaşık değerlerdir; gerçek teklif göreve göre değişir.
   leo: alçak eğimli LEO, sso: kutupsal/güneş eşzamanlı. share: paylaşımlı fırlatma (kg başına fiyat, en az bedel). */
const WIKI='https://en.wikipedia.org/wiki/',LVS='https://spaceinsider.tech/2026/12/03/how-much-does-it-cost-to-launch-a-satellite-2026/';
const LV=[
 {n:'Falcon 9 Transporter',c:'SpaceX',share:true,leo:800,sso:800,min:.35,ppk:7000,src:LVS},
 {n:'Electron',c:'Rocket Lab',leo:300,sso:200,p:8.7,src:LVS},
 {n:'Firefly Alpha',c:'Firefly Aerospace',leo:1170,sso:745,p:17.6,src:WIKI+'Firefly_Alpha'},
 {n:'PSLV-XL',c:'ISRO / NSIL',leo:3800,sso:1750,p:26,src:WIKI+'Polar_Satellite_Launch_Vehicle'},
 {n:'Vega C',c:'Avio',leo:2300,sso:2300,p:52,src:WIKI+'Vega_C'},
 {n:'Falcon 9',c:'SpaceX',leo:17500,sso:11000,p:74,src:WIKI+'Falcon_9_Block_5'},
 {n:'Ariane 62',c:'Arianespace',leo:10350,sso:7200,p:94,src:WIKI+'Ariane_6'}];
function lvList(R){
  const pol=R.inc>=80,m=R.mass*1.12; // %12: ayırma sistemi ve taşıyıcı payı
  return LV.map(v=>{const cap=(pol?v.sso:v.leo)*altCap(R.h);
    if(v.share){if(!(R.h>=450&&R.h<=650&&Math.abs(R.inc-orbitCalc(R.h,R.inc).sso)<=2))return {v,no:L('yalnızca 450–650 km güneş eşzamanlı yörüngeye gider','only flies to 450–650 km sun-synchronous orbits')};if(m>cap)return {v,no:L('uydu, paylaşımlı fırlatma için ağır','too heavy for rideshare')};const one=Math.max(v.min,R.mass*v.ppk/1e6);return {v,cap,n:null,cost:one*R.count,kg:one*1e6/R.mass,fill:null}}
    const per=Math.floor(cap/m);if(!per)return {v,no:L('tek uyduyu bile taşıyamaz','cannot carry even one satellite')};
    const n=Math.ceil(R.count/per),cost=n*v.p;return {v,cap,per,n,cost,kg:cost*1e6/(R.count*R.mass),fill:R.count*m/(n*cap)}})}
function outLaunch(R){
  const el=$('#lvBox');if(!el)return;const X=lvList(R),min=Math.min(...X.filter(x=>!x.no).map(x=>x.cost)),pol=R.inc>=80;
  el.innerHTML=`<div class="card"><h3>${L('Hangi roketle fırlatılır?','Which rocket could launch it?')}</h3><p class="lead">${L(`${fmt(R.count,0)} uydu (${fmt(R.mass,0)} kg), ${altS(R)} km ${pol?'kutupsal':'alçak eğimli'} yörünge için yaklaşık maliyet.`,Tx`Approximate cost for ${fmt(R.count,0)} satellite${R.count>1?'s':''} (${fmt(R.mass,0)} kg) to a ${altS(R)} km ${pol?Tx('polar'):Tx('low-inclination')} orbit.`)}</p>
   <div class="tbl"><table><thead><tr><th>${L('Araç','Vehicle')}</th><th>${L('Kapasite','Capacity')}</th><th>${L('Fırlatma','Launches')}</th><th>${L('Doluluk','Fill')}</th><th>${L('Toplam','Total')} (${cu()})</th><th>$/kg</th><th><span class="sr">${L('İşlem','Action')}</span></th></tr></thead><tbody>${X.map((x,i)=>`<tr><td><b>${x.v.n}</b>${!x.no&&x.cost===min?` <span class="tag req">${L('en ucuz','cheapest')}</span>`:''}<br><span class="muted small">${x.v.c} · <a href="${x.v.src}" target="_blank" rel="noopener">${L('kaynak','source')}</a></span></td>${x.no?`<td colspan="6" class="muted">${x.no}</td>`:`<td class="n">${x.v.share?L('paylaşımlı','shared'):'~'+fmt(x.cap,0)+' kg'}</td><td class="n">${x.n??'–'}</td><td class="n">${x.fill==null?'–':pctS(x.fill)}</td><td class="n"><b>${cm(x.cost)}</b></td><td class="n">${fmt(x.kg,0)}</td><td><button class="btn sm" data-lv="${i}">${L('Uygula','Apply')}</button></td>`}</tr>`).join('')}</tbody></table></div>
   <p class="muted small">${L('Değerler Aralık 2026 itibarıyla liste fiyatı, kamu sözleşmesi ya da ortalama satıştan alınmış kaba rakamlardır. Özel fırlatmada aracın tamamı ödenir.','Rough figures as of December 2026 from list prices, public contracts or average sales. A dedicated launch pays for the whole vehicle.')}${R.eng.con.planes>1?' '+L(`Uydular ${R.eng.con.planes} düzleme dağıldığı için daha fazla fırlatma gerekebilir.`,Tx`With ${R.eng.con.planes} orbital planes, more launches may be needed.`):''}</p></div>`}
