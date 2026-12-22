'use strict';
/* Yaşanmış parçalanma olayları: tek tıkla 3B yeniden canlandırma.
   Tarih, irtifa, eğim ve kütleler kamuya açık kaynaklardandır; olay noktası ve bilinmeyen değerler yaklaşık işaretlidir (~).
   Yörünge düzlemi, uydunun olay anında verilen enlem/boylamın üstünden geçmesi koşulundan çözülür.
   ASAT testlerinde önleyici yörüngede değildir: bilinen kapanma hızını verecek balistik yay kullanılır.
   obs: gerçekte kataloglanan parça sayısı ve [yıl, hâlâ yörüngedeki oran] — NASA modeliyle karşılaştırmak için. */
const EVENTS=[
 {id:'irid',t:Date.UTC(2009,1,10,16,56,0),h:789,lat:72.5,lon:97.9,vr:11.7,
  a:{n:'Iridium 33',m:560,i:86.4,k:'irid'},b:{n:'Cosmos 2251',m:950,i:74.0,k:'cylsat',cls:'a'},obs:{N:2296,left:[6.9,.655],F:110},
  tr:'Iridium 33 – Cosmos 2251',en:'Iridium 33 – Cosmos 2251',
  dtr:'İki bütün uydunun ilk kazara çarpışması. Çalışan bir haberleşme uydusu ile 1995’ten beri devre dışı bir Rus uydusu, Sibirya üzerinde neredeyse dik açıyla çarpıştı.',den:'The first accidental collision between two intact satellites: a working communications satellite and a Russian one out of service since 1995 met almost at right angles over Siberia.',
  src:[['Wikipedia','https://en.wikipedia.org/wiki/2009_satellite_collision'],['NASA','https://ntrs.nasa.gov/citations/20100008433']]},
 {id:'fy1c',t:Date.UTC(2007,0,11,22,26,0),h:865,lat:35,lon:100,vr:9,asat:2.6,
  a:{n:'Fengyun-1C',m:880,i:98.8,k:'wx',desc:true},b:{n:L0('Önleyici (SC-19)','Interceptor (SC-19)'),m:100,k:'kkv',cls:'a',approx:true},obs:{N:3438,left:[9.8,.834],F:110},
  tr:'Fengyun-1C ASAT testi',en:'Fengyun-1C ASAT test',
  dtr:'Çin, kendi hava durumu uydusunu yerden fırlatılan bir önleyiciyle vurdu. Tarihteki en büyük takip edilen enkaz bulutu; yüksek irtifa nedeniyle parçaların çoğu hâlâ yörüngede.',den:'China hit its own weather satellite with a ground-launched interceptor. It made the largest tracked debris cloud in history, and most pieces are still up because of the high altitude.',
  src:[['Wikipedia','https://en.wikipedia.org/wiki/2007_Chinese_anti-satellite_missile_test'],['NASA','https://ntrs.nasa.gov/api/citations/20070007324/downloads/20070007324.pdf']]},
 {id:'c1408',t:Date.UTC(2021,10,15,2,47,0),h:480,lat:68,lon:40,vr:5,vrA:true,asat:3,
  a:{n:'Cosmos 1408',m:1750,i:82.6,k:'cylsat'},b:{n:L0('Önleyici (Nudol)','Interceptor (Nudol)'),m:150,k:'kkv',cls:'a',approx:true},obs:{N:1805,left:[.75,.37],F:165},
  tr:'Cosmos 1408 ASAT testi',en:'Cosmos 1408 ASAT test',
  dtr:'Rusya, 1982’den kalma bir uydusunu vurdu; uzay istasyonundaki mürettebat sığınma araçlarına geçti. Alçak irtifa sayesinde parçaların çoğu birkaç yılda düştü. Çarpma hızı yayımlanmadı; analizler 6 km/s’nin altını gösteriyor.',den:'Russia hit one of its 1982 satellites and the space station crew sheltered in their capsules. Thanks to the low altitude most pieces fell within a few years. The impact speed was not published; analyses point to less than 6 km/s.',
  src:[['NASA ODQN','https://orbitaldebris.jsc.nasa.gov/quarterly-news/pdfs/ODQNv28i2.pdf'],['LeoLabs','https://leolabs-space.medium.com/analysis-of-the-cosmos-1408-breakup-71b32de5641f']]},
 {id:'usa193',t:Date.UTC(2008,1,21,3,26,0),h:247,lat:25,lon:-170,vr:9.8,asat:1.5,
  a:{n:'USA-193',m:2300,i:58.5,k:'sar'},b:{n:L0('Önleyici (SM-3)','Interceptor (SM-3)'),m:20,k:'kkv',cls:'a',approx:true},obs:{N:174,left:[1.7,0],F:72},
  tr:'USA-193’ün vurulması',en:'USA-193 intercept',
  dtr:'ABD, kontrolsüz düşen bir uydusunu 247 km’de vurdu. Çok alçak olduğu için parçalar aylar içinde atmosfere girdi; irtifanın ne kadar önemli olduğunu gösteren karşı örnek.',den:'The US hit a falling satellite at 247 km. Because it was so low, the pieces re-entered within months: the counter-example that shows how much altitude matters.',
  src:[['Wikipedia','https://en.wikipedia.org/wiki/Operation_Burnt_Frost']]}];
function L0(tr,en){return {tr,en}}
// Olayın ardından gözlenen aylık güneş akısı (spaceweather.js); şimdiki karşılaşmalarda tek değer
const evF=ev=>{if(ev.now)return ev.obs.F;const d=new Date(ev.t);return ev.Fn??=fluxFn(moIdx(d.getUTCFullYear(),d.getUTCMonth()+1))};
const evN=n=>typeof n==='string'?n:L(n.tr,n.en);

// Uydunun (φ,λ) üstünden i eğimiyle geçtiği düzlemler: yükselen ve alçalan geçiş
function evPlanes(i,u){const de=Math.asin(u[2]),al=Math.atan2(u[1],u[0]),x=Math.asin(clamp(Math.tan(de)/Math.tan(i*D2R),-1,1));return [al-x,al-Math.PI+x].map(O=>({O,n:nrm(i*D2R,O)}))}
function evGeom(ev){
  const g=gmstAt(ev.t),la=ev.lat*D2R,lo=ev.lon*D2R+g,u=[Math.cos(la)*Math.cos(lo),Math.cos(la)*Math.sin(lo),Math.sin(la)],v=vCirc(ev.h),r=RE+ev.h;
  if(ev.asat){const n2=evPlanes(ev.a.i,u)[ev.a.desc?1:0].n,vs=scl(crs(n2,u),v),h=Math.sqrt(Math.max(0,ev.vr**2-ev.asat**2))-v; // yatay bileşen uyduya karşı (+) ya da onunla (−)
    const vi=add(scl(u,ev.asat),scl(unit(vs),-h));return {u,r,v,n2,n1:n2,bal:vi,vr:ev.vr,ang:Math.acos(clamp(dot(unit(vs),unit(vi)),-1,1))}}
  let best=null;for(const A of evPlanes(ev.a.i,u))for(const B of evPlanes(ev.b.i,u)){const w=Math.hypot(...add(crs(A.n,u),crs(B.n,u),-1))*v,e=Math.abs(w-ev.vr);if(!best||e<best.e)best={e,n2:A.n,n1:B.n,vr:w,O:B.O}}
  return {u,r,v,n1:best.n1,n2:best.n2,vr:best.vr,O:best.O,ang:2*Math.asin(best.vr/2/v)}}
function evPair(ev){const g=evGeom(ev),m1=ev.a.m,m2=ev.b.m,vr=g.vr,ms=Math.min(m1,m2),mb=Math.max(m1,m2),emr=.5*ms*(vr*1e3)**2/mb/1000,cat=emr>=40,Me=cat?m1+m2:ms*vr*vr;
  return {ev,g,ob:{n:evN(ev.b.n),id:'',alt:ev.h,inc:ev.b.i||0,raan:0,cls:ev.b.cls,kind:ev.b.k},m1,m2,h:ev.h,v:g.v,a:g.ang,vr,emr,cat,Me,N10:sbmN(Me,.1),N1:sbmN(Me,.01),ke:.5*ms*(vr*1e3)**2/1e6,Rhb:(colSize(m1)+colSize(m2))/2000,miss:0,pc:1,dh:0,life:decayYears(ev.h)/solarFactor(ev.obs.F,ev.h)}}

function outEvents(){
  const el=$('#evBox');if(!el)return;const d=t=>new Date(t).toLocaleDateString(dLoc(),{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'});
  el.innerHTML=`<div class="card"><h3>${L('Yaşanmış olaylar','Events that really happened')}</h3><p class="lead">${L('Gerçek çarpışma ve uydu vurma olaylarını 3B izleyin. Parçalar NASA modeliyle üretilir; kataloglanan gerçek sayılarla karşılaştırma simülasyonun altındaki çözümlemede görünür.','Watch real collisions and satellite intercepts in 3D. Fragments come from the NASA model; the analysis below the simulator compares them with the numbers actually catalogued.')}</p>
   <div class="evs">${EVENTS.map(e=>`<article class="ev"><small>${d(e.t)} · ${e.h} km</small><h4>${esc(L(e.tr,e.en))}</h4><p>${esc(L(e.dtr,e.den))}</p>
     <dl><dt>${L('Çarpma hızı','Impact speed')}</dt><dd>${e.vrA?'~':''}${fmt(e.vr,1)} km/s</dd><dt>${L('Kataloglanan parça','Catalogued pieces')}</dt><dd>${fmt(e.obs.N,0)}</dd></dl>
     <div class="row"><button class="btn pri" data-ev="${e.id}">${L('3B izle','Watch in 3D')}</button><button class="btn" data-eva="${e.id}">${L('Çözümle','Analyse')}</button></div>
     <small class="src">${L('Kaynak','Source')}: ${e.src.map(([n,u])=>`<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join(', ')}</small></article>`).join('')}</div></div>`}
function evRun(id){const e=EVENTS.find(x=>x.id===id);if(!e)return;if(!GL.ready){toast(L('3B görünüm yüklenemedi (çevrimdışı olabilirsiniz).','The 3D view could not load (you may be offline).'));return}const P=evPair(e);AN.ev=e.id;outAnalysis();simStart(P)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-ev],[data-eva]');if(!b)return;if(b.dataset.ev)evRun(b.dataset.ev);else{AN.ev=b.dataset.eva;outAnalysis();foldOpen($('#anBox .card'));$('#anBox')?.scrollIntoView({behavior:'smooth',block:'start'})}});
