'use strict';
/* Çarpışma simülatörü.
   İstatistik (Risk adımındaki kart):
   - Uzaysal yoğunluk ρ: yörüngenizin ±25 km kabuğundaki nesne sayısı / kabuk hacmi (TLE yoksa temsili modelden).
   - Ortalama bağıl hız: komşu nesnelerin eğimleri ve rastgele düğüm farkı (ΔΩ) için kesişme hızı 2v·sin(α/2).
   - Akı F = ρ·v_rel → yılda d mesafeden yakın geçiş sayısı F·πd²·yıl; ömür boyu çarpışma olasılığı 1−exp(−F·A·T) (kinetik gaz modeli).
   - Tek karşılaşma için çarpışma olasılığı Pc ≈ R²/(2σ²)·exp(−d²/2σ²) (2B Gauss, R ≪ σ); manevra eşiği 1e−4.
   - Sonuç: NASA standart kırılma modeli. EMR = ½·m_küçük·v²/m_büyük ≥ 40 J/g ise katastrofik;
     parça sayısı N(≥Lc) = 0,1·M^0,75·Lc^−1,71 (M: katastrofikte toplam kütle, değilse m_küçük·v²[km/s]).
   Animasyon (3B küre): iki yörünge düzlemi kesişim doğrusunda aynı anda buluşacak şekilde kurulur;
   çarpışma anında parçalar Δv alır ve Kepler + J2 seküler kaymasıyla yayılır (halka, sonra kabuk oluşumu). */

const CJ={sel:null,mode:'hit',dO:90,m2:null,seed:1};
const YR=365.25*86400,SIG=.1,PC_TH=1e-4,CLS_M={a:500,p:1500,d:2};
const sizeOf=m=>Math.max(.1,.22*Math.cbrt(Math.max(.01,m))); // m → karakteristik boyut (m)
const vCirc=h=>Math.sqrt(MU/(RE+h));
const crossAng=(i1,i2,dO)=>Math.acos(clamp(Math.cos(i1*D2R)*Math.cos(i2*D2R)+Math.sin(i1*D2R)*Math.sin(i2*D2R)*Math.cos(dO*D2R),-1,1)); // düzlemler arası açı = kesişmede hız vektörleri arası açı
const pcOf=(d,R)=>Math.min(1,R*R/(2*SIG*SIG)*Math.exp(-d*d/(2*SIG*SIG)));

function conjStats(R){
  const h=R.h,r=RE+h,V=4*Math.PI*r*r*50;let N,src,sample=[];
  if(TLE&&TLE.objs.length){N=0;TLE.objs.forEach(o=>{if(Math.abs(o.alt-h)<=25){N++;if(sample.length<600)sample.push(o.inc)}});src='tle'}
  else{N=Math.exp((dens(h)-3)/97*Math.log(8001))-1;CAT.forEach(c=>{if(Math.abs(c[1]-h)<=150)sample.push(c[2])});src='model'} // log yoğunluk ölçeğinin tersi
  if(!sample.length)sample=[R.inc,98,53];
  const v=vCirc(h);let s=0,k=0;sample.forEach(i2=>{for(let j=0;j<12;j++){s+=2*v*Math.sin(crossAng(R.inc,i2,(j+.5)*15)/2);k++}});const vr=s/k;
  const rho=N/V,F=rho*vr,Rhb=(sizeOf(R.mass)/2+.5)/1000; // F: km⁻²s⁻¹, Rhb: km
  const c1=F*Math.PI*YR,c02=F*Math.PI*.04*YR,lam=F*Math.PI*Rhb*Rhb*YR,pmax=Rhb*Rhb/(2*SIG*SIG);
  const dStar=pmax>PC_TH?SIG*Math.sqrt(2*Math.log(pmax/PC_TH)):0,man=F*Math.PI*dStar*dStar*YR;
  return {N,rho,vr,F,Rhb,c1,c02,lam,man,dStar,pmax,src,pLife:1-Math.exp(-lam*R.life*R.count),pYearFleet:1-Math.exp(-lam*R.count)};
}
function conjObjs(R){ // seçilebilir karşı nesneler
  return (R.near||[]).map((c,i)=>c.o?{n:c.o.n,id:c.o.id,alt:c.o.alt,inc:c.o.inc,raan:c.o.raan,cls:c.o.cls,o:c.o}:{n:c.n,id:'',alt:c.alt,inc:c.inc,raan:(i*47)%360,cls:c.cls==='a'?'a':c.cls==='p'?'a':'d'})}
function conjPair(R,ob){
  const m1=R.mass,m2=CJ.m2??CLS_M[ob.cls]??500,h=ob.alt,v=vCirc(h),a=crossAng(R.inc,ob.inc,CJ.dO),vr=Math.max(.01,2*v*Math.sin(a/2));
  const ms=Math.min(m1,m2),mb=Math.max(m1,m2),emr=.5*ms*(vr*1e3)**2/mb/1000,cat=emr>=40,Me=cat?m1+m2:ms*vr*vr;
  const N10=.1*Me**.75*.1**-1.71,N1=.1*Me**.75*.01**-1.71,ke=.5*ms*(vr*1e3)**2/1e6,Rhb=(sizeOf(m1)+sizeOf(m2))/2/1000;
  const rnd=mulberry(CJ.seed*7919+(parseInt(ob.id)||ob.n.length)*31+Math.round(CJ.dO));rnd();
  const miss=CJ.mode==='hit'?0:Math.sqrt(rnd())*1.0; // yakın geçişte ıska mesafesi 1 km'lik tarama diskinde düzgün dağılır
  return {ob,m1,m2,h,v,a,vr,emr,cat,Me,N10,N1,ke,Rhb,miss,pc:pcOf(miss,Rhb),dh:h-R.h,life:decayYears(h)/solarFactor(R.F,h)};
}
const SUP={'-':'⁻','0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹'};
const sci=x=>{if(x>=.01)return fmt(x*100,x>=.1?1:2)+'%';if(!(x>0))return '0';const [m,e]=x.toExponential(1).split('e');return fmt(+m,1)+'×10'+String(+e).replace(/./g,c=>SUP[c]||'')};
function outConj(R){
  const box=$('#conjBox');if(!box)return;
  const st=conjStats(R),list=conjObjs(R);
  if(CJ.sel&&!list.some(o=>o.n===CJ.sel.n))list.unshift(CJ.sel);
  const ob=CJ.sel||list[0];
  const P=ob?conjPair(R,ob):null,cn={a:L('uydu','payload'),p:L('roket gövdesi','rocket body'),d:L('enkaz','debris')};
  box.innerHTML=`<div class="card"><h3>${L('Çarpışma istatistiği ve simülatörü','Collision statistics and simulator')}</h3>
   <p class="lead">${L(`Yörüngenizin ±25 km kabuğunda ${fmt(st.N,0)} nesne var (${st.src==='tle'?'güncel takip verisi':'temsili model'}). Kinetik gaz modeliyle uydu başına beklenen değerler:`,`Your ±25 km shell holds ${fmt(st.N,0)} objects (${st.src==='tle'?'current tracking data':'illustrative model'}). Expected values per satellite from the kinetic gas model:`)}</p>
   <div class="kpis">${kpi(L('Ortalama bağıl hız','Mean relative speed'),fmt(st.vr,1),'km/s')}${kpi(L('Yakın geçiş < 1 km','Close approaches < 1 km'),fmt(st.c1,st.c1<10?1:0),L('/yıl','/yr'))}${kpi(L('Yakın geçiş < 200 m','Close approaches < 200 m'),fmt(st.c02,st.c02<10?2:0),L('/yıl','/yr'))}
    ${kpi(L('Kaçınma manevrası (Pc>10⁻⁴)','Avoidance manoeuvres (Pc>10⁻⁴)'),st.pmax<=PC_TH?'0':st.man<.01?sci(st.man):fmt(st.man,st.man<10?2:0),L('/yıl','/yr'))}${kpi(L(`Ömür boyu çarpışma (${R.count} uydu)`,`Lifetime collision (${R.count} sats)`),sci(st.pLife),'')}</div>
   ${st.pmax<=PC_TH?`<p class="muted small">${L(`Kaçınma manevrası neden 0: bu gövde boyutu ve σ = ${SIG*1000} m belirsizlikle tek bir geçişte ulaşılabilecek en yüksek olasılık Pc = R²/2σ² ≈ ${sci(st.pmax)}; bu, 10⁻⁴ manevra eşiğinin altında kalır. Daha büyük gövde, daha kötü yörünge bilgisi (σ büyük) ya da düşük eşik manevra gerektirebilir.`,`Why zero avoidance manoeuvres: with this body size and σ = ${SIG*1000} m, the highest probability one pass can reach is Pc = R²/2σ² ≈ ${sci(st.pmax)}, below the 10⁻⁴ manoeuvre threshold. A larger body, poorer orbit knowledge (larger σ) or a lower threshold may require manoeuvres.`)}</p>`:''}
   <p class="muted small">${L(`Varsayımlar: sert gövde yarıçapı ${fmt(st.Rhb*1000,1)} m, konum belirsizliği σ = ${SIG*1000} m, ${R.life} yıl. Manevrasız uçuşta çarpışma olasılığı bu değerdir; COLA ile manevra yapılan yakın geçişler çarpışmaya dönüşmez.`,`Assumptions: hard-body radius ${fmt(st.Rhb*1000,1)} m, position uncertainty σ = ${SIG*1000} m, ${R.life} years. This is the probability without manoeuvres; close approaches handled by COLA do not become collisions.`)}</p>
   ${ob?`<h3 style="margin-top:16px">${L('Tek karşılaşma senaryosu','Single encounter scenario')}</h3>
   <div class="grid" style="margin-top:8px">
    <div class="fld"><label for="cjObj">${L('Karşı nesne','Other object')}</label><div class="inp"><select id="cjObj" data-cj="obj">${list.map((o,i)=>`<option value="${i}" ${o.n===ob.n?'selected':''}>${esc(o.n)} · ${fmt(o.alt,0)} km · ${fmt(o.inc,1)}°</option>`).join('')}</select></div><small>${L('Listede yörüngenize ±50 km yaklaşan nesneler var. 3B kürede bir nesneye tıklayıp da seçebilirsiniz.','Objects that come within ±50 km of your orbit. You can also pick one by clicking it on the 3D globe.')}</small></div>
    <div class="fld"><label>${L('Senaryo','Scenario')}</label><div class="seg">${[['hit',L('Doğrudan çarpışma','Direct hit')],['miss',L('İstatistiksel yakın geçiş','Statistical close approach')]].map(([k,n])=>`<label><input type="radio" name="cjmode" data-cj="mode" value="${k}" ${CJ.mode===k?'checked':''}><span>${n}</span></label>`).join('')}</div></div>
    <div class="fld"><label for="cjDO">${L('Düğüm farkı ΔΩ (karşılaşma açısı)','Node difference ΔΩ (encounter angle)')}</label><div class="rng"><input type="range" id="cjDO" data-cj="dO" min="0" max="180" step="1" value="${CJ.dO}"><output id="cjDOo">${CJ.dO}°</output></div><small>${L('Düzlemleriniz arasındaki açıyı belirler; 0° neredeyse aynı yönde, 180° karşı karşıya.','Sets the angle between the planes; 0° is nearly co-moving, 180° is head-on.')}</small></div>
    <div class="fld"><label for="cjM2">${L('Karşı nesnenin kütlesi','Mass of the other object')}</label><div class="inp"><input type="number" id="cjM2" data-cj="m2" min="0.01" step="1" value="${P.m2}"><span class="unit">kg</span></div><small>${L(`Varsayılan: ${cn[ob.cls]} için ${CLS_M[ob.cls]} kg.`,`Default: ${CLS_M[ob.cls]} kg for a ${cn[ob.cls]}.`)}</small></div>
   </div>
   <div class="kpis" style="margin-top:12px">${kpi(L('Karşılaşma açısı','Encounter angle'),fmt(P.a/D2R,0),'°')}${kpi(L('Bağıl hız','Relative speed'),fmt(P.vr,2),'km/s')}${kpi(L('Çarpma enerjisi','Impact energy'),fmt(P.ke,P.ke<10?2:0),'MJ')}${kpi('EMR',fmt(P.emr,0),'J/g')}
    ${CJ.mode==='miss'?kpi(L('Örneklenen ıska','Sampled miss'),fmt(P.miss*1000,0),'m')+kpi('Pc',sci(P.pc),P.pc>=PC_TH?L('manevra!','manoeuvre!'):''):kpi(L('İzlenebilir parça ≥10 cm','Trackable fragments ≥10 cm'),fmt(P.N10,0),'')+kpi(L('Öldürücü parça ≥1 cm','Lethal fragments ≥1 cm'),fmt(P.N1,0),'')}</div>
   <ul class="notes">${CJ.mode==='hit'?li(P.cat?'t-bad':'t-warn',P.cat?L('Katastrofik çarpışma: iki nesne de tamamen parçalanır.','Catastrophic collision: both objects break up completely.'):L('Katastrofik olmayan çarpışma: küçük nesne parçalanır, büyük nesne hasarla devam eder.','Non-catastrophic collision: the smaller object breaks up, the larger one continues damaged.'),L(`EMR ${fmt(P.emr,0)} J/g (eşik 40). Parçalar bu irtifada yaklaşık ${fmtLife(P.life)} yörüngede kalır ve ±50 km kabuğunuza ~${fmt(P.N10,0)} izlenebilir nesne ekler (bugünkü ${fmt(st.N,0)} nesnenin %${fmt(P.N10/Math.max(1,st.N)*100,0)}'i).`,`EMR ${fmt(P.emr,0)} J/g (threshold 40). Fragments stay in orbit about ${fmtLife(P.life)} at this altitude and add ~${fmt(P.N10,0)} trackable objects to your ±50 km shell (${fmt(P.N10/Math.max(1,st.N)*100,0)}% of today's ${fmt(st.N,0)}).`))
     :li(P.pc>=PC_TH?'t-bad':'t-good',P.pc>=PC_TH?L('Bu yakın geçiş kaçınma manevrası gerektirir.','This close approach requires an avoidance manoeuvre.'):L('Bu yakın geçiş manevra eşiğinin altında.','This close approach is below the manoeuvre threshold.'),L(`1 km'lik tarama hacmine giren bir karşılaşmada ıska mesafesi rastgele örneklendi. Bu kabukta yılda ~${fmt(st.c1,1)} böyle karşılaşma beklenir.`,`Miss distance sampled at random for an encounter inside the 1 km screening volume. About ${fmt(st.c1,1)} such encounters a year are expected in this shell.`))}
     ${Math.abs(P.dh)>.5?li('',L(`Karşılaşma irtifası ${fmt(P.h,0)} km (tasarımınızdan ${fmt(P.dh,0)} km farklı). Simülasyonda uydunuz bu irtifadan geçerken gösterilir.`,`Encounter altitude ${fmt(P.h,0)} km (${fmt(P.dh,0)} km from your design). The simulation shows your satellite passing through this altitude.`)):''}</ul>
   <div class="row" style="margin-top:12px"><button class="btn pri" id="btnConj">${L('Simülasyonu 3B izle','Watch the simulation in 3D')}</button>${CJ.mode==='miss'?`<button class="btn" id="btnConjSeed">${L('Yeni örnek','New sample')}</button>`:''}<span class="muted small">${GL.ready?'':L('3B görünüm yükleniyor…','3D view loading…')}</span></div>`
   :`<ul class="notes">${li('t-good',L('Yörüngenize ±50 km yaklaşan nesne yok.','No object comes within ±50 km of your orbit.'))}</ul>`}</div>`;
  CJ.cur=P;CJ.list=list;
}
document.addEventListener('input',e=>{if(e.target.dataset?.cj==='dO')$('#cjDOo').textContent=e.target.value+'°'});
document.addEventListener('change',e=>{const k=e.target.dataset?.cj;if(!k||!LAST)return;const v=e.target.value;
  if(k==='obj'){CJ.sel=CJ.list[+v];CJ.m2=null}else if(k==='mode')CJ.mode=v;else if(k==='dO')CJ.dO=+v;else if(k==='m2')CJ.m2=+v>0?+v:null;outConj(LAST)});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.id==='btnConjSeed'){CJ.seed++;outConj(LAST)}
  if(b.id==='btnConj'){if(!GL.ready){toast(L('3B görünüm yüklenemedi (çevrimdışı olabilirsiniz).','The 3D view could not load (you may be offline).'));return}simStart(CJ.cur)}});
function conjStartFromGlobe(o){CJ.sel={n:o.n,id:o.id,alt:o.alt,inc:o.inc,raan:o.raan,cls:o.cls,o};CJ.m2=null;outConj(LAST);simStart(CJ.cur)}

/* ---------------- 3B animasyon ---------------- */
/* Zaman: çarpışmaya τ saniye kala zaman ölçeği ~τ'ya iner (en az 1/5000×). Gövdeler birbirine ~10 km/s ile yaklaştığı için
   son metreler saniyelerce sürer; temas anından sonra aynı eğri tersine işler ve bulut üstel hızla açılır ("ağır çekim").
   Temas: gövde merkezleri yaklaşık (bA+bB)/2 mesafeye indiğinde. Parçalar ortak kütle merkezi çerçevesinde doğrusal,
   yörünge parçaları (fragFrame) Kepler + J2 ile ilerler. */
const nrm=(i,O)=>[Math.sin(i)*Math.sin(O),-Math.sin(i)*Math.cos(O),Math.cos(i)]; // yörünge düzlemi normali (ECI)
const crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
  unit=a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l)},add=(a,b,k=1)=>a.map((x,i)=>x+k*b[i]),scl=(a,k)=>a.map(x=>x*k);
const WARP_MIN=2e-4;
function simStart(P){
  if(!P||!GL.ready)return;if(GL.sim)simEnd(true);
  const R=LAST,ob=P.ob,r=RE+P.h,w=Math.sqrt(MU/r**3),t0=Date.now()+8*60e3;
  const n1=nrm(ob.inc*D2R,ob.raan*D2R),n2=nrm(R.inc*D2R,(ob.raan+CJ.dO)*D2R);
  let u=crs(n1,n2);if(Math.hypot(...u)<1e-6)u=unit(crs(n1,[0,0,1]));u=unit(u);
  const s=sunEci(t0);if(dot(u,s)<0)u=scl(u,-1); // karşılaşma gündüz tarafında olsun
  const v1=crs(n1,u),v2=crs(n2,u),vrel=add(v2,v1,-1);
  let mv=[0,0,0];if(P.miss>0){const e1=unit(crs(vrel,u)),b=mulberry(CJ.seed+3)()*2*Math.PI;mv=scl(add(scl(e1,Math.cos(b)),scl(u,Math.sin(b))),P.miss)}
  const rnd=mulberry(31+(parseInt(ob.id)||ob.n.length)),ax=new THREE.Vector3(rnd()-.5,rnd()-.5,rnd()-.5).normalize();
  const sim=GL.sim={P,r,w,TCA:t0,n1,n2,u,v1,v2,mv,mode:P.miss>0?'miss':'hit',done:false,hold:0,frags:null,fx:null,hudT:0,
    tax:ax,tq:new THREE.Quaternion(),twB:ob.cls==='a'?0:.35+rnd()*.5,twA:0,shk:new THREE.Vector3()};
  const g=sim.group=new THREE.Group();G.scene.add(g);
  sim.kA=ourKind(R);sim.kB=otherKind(ob);
  sim.mA=buildModel(sim.kA,P.m1);sim.mB=buildModel(sim.kB,P.m2,parseInt(ob.id)||7);g.add(sim.mA,sim.mB);
  const lA=sim.mA.userData.len,lB=sim.mB.userData.len;
  sim.dmin=Math.max(lA,lB)*2.3/1000; // km: yakın planda kamera uzaklığı
  sim.Timp=t0-((sim.mA.userData.b+sim.mB.userData.b)*.5/1000)/P.vr*1000; // temas anı (ms)
  sim.dots=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(6),3)),new THREE.PointsMaterial({vertexColors:true,size:9,sizeAttenuation:false,depthWrite:false}));
  sim.dots.geometry.setAttribute('color',new THREE.BufferAttribute(new Float32Array([1,.48,.3,1,1,1]),3));sim.dots.frustumCulled=false;g.add(sim.dots);
  sim.lA=new THREE.Line(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0xff7a4d}));sim.lB=new THREE.Line(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.8}));
  sim.lA.frustumCulled=sim.lB.frustumCulled=false;g.add(sim.lA,sim.lB);
  for(const c of ['a','p','d'])POP.pts[c].material.opacity=.35;G.mine.visible=G.minePts.visible=false;
  select(null);G.follow=null;G.simAuto=true;G.controls.minDistance=1e-7;
  CLK.t=t0-8*60e3;CLK.play=true;CLK.warp=60;$('#glWarp').value='60';
  toggleFull(true);$('#glHud').hidden=false;simHud(true);
}
function simPos(which,t){ // which 0: bizim uydu, 1: karşı nesne (dairesel, kesişim noktasında TCA'da buluşur)
  const s=GL.sim,n=which?s.n1:s.n2,ph=s.w*(t-s.TCA)/1000,p=add(scl(s.u,Math.cos(ph)),scl(crs(n,s.u),Math.sin(ph)));
  return which?scl(p,s.r):add(scl(p,s.r),s.mv)}
function simVel(which,t){const s=GL.sim,n=which?s.n1:s.n2,ph=s.w*(t-s.TCA)/1000,v=s.r*s.w;return scl(add(scl(s.u,-Math.sin(ph)),scl(crs(n,s.u),Math.cos(ph))),v)}
function comPos(t){const s=GL.sim,k=s.P.m2/(s.P.m1+s.P.m2),a=simPos(0,t);return add(a,add(simPos(1,t),a,-1),k)}
function simWarp(user){
  const s=GL.sim;if(s.hold>performance.now())return 0;
  const tau=Math.abs(CLK.t-s.TCA)/1000;if(tau>900)return user;
  return s.mode==='hit'?Math.min(user,Math.max(WARP_MIN,tau*.9)):Math.min(user,Math.max(.01,tau/3))}
function simFrame(dtr=1/60){
  const s=GL.sim,t=CLK.t,lk=1-Math.pow(.92,dtr*60),lf=1-Math.pow(.94,dtr*60); // kare hızından bağımsız yumuşatma
  if(!s.done&&t>=(s.mode==='hit'?s.Timp:s.TCA)){s.done=true;if(s.mode==='hit')explode();else{CLK.t=s.TCA;s.hold=performance.now()+700;missMark()}}
  const age=(CLK.t-s.TCA)/1000,after=s.done&&s.mode==='hit',pA=simPos(0,CLK.t),pB=simPos(1,CLK.t),sep=Math.hypot(...add(pA,pB,-1));
  const keepA=!after||!s.P.cat&&s.P.m1>=s.P.m2,keepB=!after||!s.P.cat&&s.P.m2>s.P.m1;
  // modeller: konum, uçuş yönü (+Z) ve zenit (+Y); roket gövdesi/enkaz yavaşça takla atar, hasarlı gövde hızlanır
  [[s.mA,pA,0,keepA],[s.mB,pB,1,keepB]].forEach(([m,p,w,keep])=>{m.visible=keep;if(!keep)return;toS(p[0],p[1],p[2],m.position);const v=simVel(w,CLK.t);
    m.up.set(p[0],p[2],-p[1]).normalize();m.lookAt(toS(p[0]+v[0],p[1]+v[1],p[2]+v[2]));
    const tw=w?s.twB:s.twA;if(tw){s.tq.setFromAxisAngle(s.tax,tw*(CLK.t-s.TCA+6e5)/1000);m.quaternion.multiply(s.tq)}});
  const camD=G.camera.position.distanceTo(G.controls.target)/KM; // km
  const da=s.dots.geometry.attributes.position.array;da.set([pA[0]*KM,pA[2]*KM,-pA[1]*KM,pB[0]*KM,pB[2]*KM,-pB[1]*KM]);s.dots.geometry.attributes.position.needsUpdate=true;
  // işaret noktaları: model piksel boyutunun altındayken görünür (bizimki uzak planda, karşı nesne uzaktayken)
  const dA=keepA&&camD>2.5,dB=keepB&&(camD>2.5||sep>.35);s.dots.geometry.setDrawRange(dA?0:1,(dA?1:0)+(dB?1:0));s.dots.visible=dA||dB;
  // son 3 dakikanın izi (yakın planda gizli: uzayda iz bırakılmaz, yalnızca yörüngeyi göstermek için)
  const arc=(w,keep)=>{const pts=[];if(keep)for(let k=0;k<=40;k++){const q=simPos(w,CLK.t-180e3*(1-k/40));pts.push(toS(q[0],q[1],q[2]))}return new THREE.BufferGeometry().setFromPoints(pts)};
  s.lA.geometry.dispose();s.lA.geometry=arc(0,keepA);s.lB.geometry.dispose();s.lB.geometry=arc(1,keepB);s.lA.visible=camD>.6;s.lB.visible=camD>.6||sep>1;
  if(s.frags){fragFrame();s.frags.pts.visible=age>.25}
  if(s.fx)fxFrame();
  // otomatik kamera
  G.camera.position.sub(s.shk);s.shk.set(0,0,0);
  let dist=0;
  if(G.simAuto){
    const far=after&&s.frags&&age>.25&&s.spread>400;
    if(far){ // bulut yörünge boyunca yayıldı: Dünya merkezine bak, kamerayı bulunduğu yönde radyal olarak dışarı çek (Dünya'nın içinden geçmez)
      const want=Math.max(s.spread*1.7,RE*2.7)*KM;G.controls.target.lerp(new THREE.Vector3(),lf);G.camera.position.lerp(G.camera.position.clone().normalize().multiplyScalar(want),lf);
    }else{
      let tgt,kc=1; // kc: 1 = yan çekim (iki gövde), 0 = takip çekimi (bizim uydunun arkasından karşı nesneye bakış)
      if(!after){kc=clamp(1-sep/(s.dmin*8),0,1);tgt=add(pA,add(pB,pA,-1),.5*kc);dist=Math.max(s.dmin*(.72+.28*kc),sep*.9*kc);if(s.done)dist=Math.max(dist,.06)}
      else if(age<.25||!s.frags){tgt=comPos(CLK.t);dist=Math.max(s.dmin,(s.fx?s.fx.spread:0)*2.2)}
      else{tgt=s.cent;dist=clamp(s.spread*2.4,.06,1200)}
      dist=Math.min(dist,6000);
      const vA=unit(simVel(0,CLK.t)),rh=unit(tgt),side=unit(add(add(scl(vA,-.55),scl(rh,.42)),scl(s.n2,.7))),
        dB=unit(add(pB,pA,-1)),chase=unit(add(add(scl(dB,-1),scl(rh,.38)),scl(s.n2,.22))),
        off=unit(add(scl(chase,1-kc),scl(side,kc))),T=toS(tgt[0],tgt[1],tgt[2]),C=toS(tgt[0]+off[0]*dist,tgt[1]+off[1]*dist,tgt[2]+off[2]*dist);
      const d=T.clone().sub(G.controls.target);G.controls.target.add(d);G.camera.position.add(d);G.camera.position.lerp(C,lk);
    }
  }else{const T=after?toS(...comPos(CLK.t)):toS(pA[0],pA[1],pA[2]);if(!after||age<20){const d=T.sub(G.controls.target);G.controls.target.add(d);G.camera.position.add(d)}}
  if(s.fx){const a=(performance.now()-s.fx.w0)/1000,amp=(dist||camD)*KM*.045*Math.exp(-a*2.4);if(amp>1e-12){s.shk.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(amp);G.camera.position.add(s.shk)}}
  s.lab={pA,pB,keepA,keepB};
  if(performance.now()-s.hudT>120)simHud();
}
// etiketler: kamera son konumunu aldıktan sonra (render'dan hemen önce) yansıtılır
function simLabels(){const s=GL.sim;if(!s||!s.lab)return;const {pA,pB,keepA,keepB}=s.lab;
  G.camera.updateMatrixWorld();const lab=[];const put=(p,txt,cls)=>{G.proj.multiplyMatrices(G.camera.projectionMatrix,G.camera.matrixWorldInverse);const v=toS(p[0],p[1],p[2]).applyMatrix4(G.proj);if(v.z<1&&Math.abs(v.x)<1.1&&Math.abs(v.y)<1.1)lab.push(`<span class="${cls}" style="left:${(v.x+1)/2*100}%;top:${(1-v.y)/2*100}%">${esc(txt)}</span>`)};
  if(keepA)put(pA,S.m.name||L('Uydunuz','Your satellite'),'la');if(keepB)put(pB,s.P.ob.n,'lb');
  if(s.mark&&Math.abs(CLK.t-s.TCA)<60e3)put(scl(add(pA,pB),.5),`Δ ${fmt(s.P.miss*1000,0)} m · Pc ${sci(s.P.pc)}`,'lm');
  G.labels.innerHTML=lab.join('');
}
function missMark(){const s=GL.sim;s.mark=true;const pA=simPos(0,s.TCA),pB=simPos(1,s.TCA);
  s.missLine=new THREE.Line(new THREE.BufferGeometry().setFromPoints([toS(...pA),toS(...pB)]),new THREE.LineBasicMaterial({color:0xffe08a}));s.missLine.frustumCulled=false;s.group.add(s.missLine)}
function explode(){
  const s=GL.sim,P=s.P,p0=simPos(1,s.TCA),vA=simVel(0,s.TCA),vB=simVel(1,s.TCA);
  // Yörünge parçaları: NASA kırılma modelinde olduğu gibi her parça kendi ana nesnesinin hızına bir Δv eklenerek doğar
  // (Iridium-33/Cosmos-2251'de iki ayrı bulut oluştu). Parçalar ana nesnelere kütle oranında, ama her birine en az %25 olacak şekilde dağıtılır.
  const fA=clamp(P.m1/(P.m1+P.m2),.25,.75);
  const n=clamp(Math.round(P.N10),40,2500),rnd=mulberry(4242+CJ.seed),gs=()=>{let u=0;while(!u)u=rnd();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*rnd())};
  const med=P.cat?.12:.06,el=new Float64Array(n*10); // km/s
  for(let i=0;i<n;i++){const dv=med*Math.exp(.6*gs()),z=rnd()*2-1,ph=rnd()*2*Math.PI,d=[Math.sqrt(1-z*z)*Math.cos(ph),Math.sqrt(1-z*z)*Math.sin(ph),z];
    coe(p0,add(rnd()<fA?vA:vB,scl(d,dv)),el,i*10)}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));
  s.frags={n,el,pts:new THREE.Points(geo,new THREE.PointsMaterial({color:0xffd27a,size:3,sizeAttenuation:false,transparent:true,depthWrite:false})),alive:n};s.frags.pts.frustumCulled=false;s.frags.pts.visible=false;s.group.add(s.frags.pts);
  s.cent=p0;s.spread=0;
  fxStart();
}
function shardGeo(){const r=mulberry(9),pts=[];for(let i=0;i<7;i++){const a=i/7*2*Math.PI+r()*.6,q=.45+r()*.55;pts.push(new THREE.Vector2(Math.cos(a)*q,Math.sin(a)*q))}
  const g=new THREE.ExtrudeGeometry(new THREE.Shape(pts),{depth:.05,bevelEnabled:false});g.center();return g}
function fxStart(){ // çarpışma anı: gövdeler parçalanır, kırıklar ve erimiş metal kıvılcımları saçılır, plazma parlaması ve şok küresi
  const s=GL.sim,P=s.P,M=P.m1+P.m2,t=CLK.t,vA=simVel(0,t),vB=simVel(1,t),vc=add(scl(vA,P.m1/M),scl(vB,P.m2/M)),relA=add(vA,vc,-1),relB=add(vB,vc,-1),vr=P.vr;
  const rnd=mulberry(9001+CJ.seed),gs=()=>{let u=0;while(!u)u=rnd();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*rnd())},rdir=()=>{const z=rnd()*2-1,a=rnd()*2*Math.PI,q=Math.sqrt(1-z*z);return [q*Math.cos(a),q*Math.sin(a),z]};
  const bA=s.mA.userData.b,bB=s.mB.userData.b,bmax=Math.max(bA,bB);
  const fx=s.fx={w0:performance.now(),t0:t,group:new THREE.Group(),pieces:[],shards:[],heat:[],spread:0,bmax};
  s.group.add(fx.group);toS(...comPos(t),fx.group.position);fx.group.updateMatrixWorld(true);
  const keysA=[],keysB=[],pos=new THREE.Vector3(),q=new THREE.Quaternion(),sc=new THREE.Vector3();
  const breakUp=(m,rel,full,keys)=>{ // tam parçalanma: her parça ayrı uçar; kısmi: büyük gövde bir kanadını kaybeder ve takla atmaya başlar
    m.updateMatrixWorld(true);const meshes=[];
    if(full)m.traverse(o=>{if(o.isMesh)meshes.push(o)});else{const ws=[];m.traverse(o=>{if(o.userData.wing)ws.push(o)});const W=ws[Math.floor(rnd()*ws.length)];if(W)W.traverse(o=>{if(o.isMesh)meshes.push(o)})}
    meshes.forEach(o=>{keys.push(o.userData.k);o.matrixWorld.decompose(pos,q,sc);o.parent.remove(o);fx.group.add(o);o.position.copy(pos).sub(fx.group.position);o.quaternion.copy(q);o.scale.copy(sc);
      const d=rdir(),v=add(scl(rel,full?.72+.3*rnd():.97+.03*rnd()),scl(d,vr*(full?.015+.06*rnd():.004+.01*rnd())));
      fx.pieces.push({o,p0:o.position.clone(),v:toS(...v),q0:q.clone(),ax:new THREE.Vector3(...rdir()),w:(full?4+rnd()*45:2+rnd()*8)})});
    if(!full)m.traverse(o=>{if(o.isMesh)keys.push(o.userData.k)})};
  const big=P.m1>=P.m2;
  breakUp(s.mA,relA,P.cat||!big,keysA);breakUp(s.mB,relB,P.cat||big,keysB);
  if(!P.cat){if(big)s.twA=1.2+rnd();else s.twB=Math.max(s.twB,1.2+rnd())}
  // kırıklar (InstancedMesh, malzeme başına bir tane): ana gövdenin hızında, geniş bir saçılma konisiyle
  const SG=shardGeo();
  const spawn=(keys,n,rel,b,lo,hi)=>{const byK={};for(let i=0;i<n;i++){const k=keys[Math.floor(rnd()*keys.length)]||'alu';(byK[k]=byK[k]||[]).push(i)}
    Object.entries(byK).forEach(([k,arr])=>{const mat=MDL.mat[k].clone();mat.userData={};mat.side=THREE.DoubleSide;mat.emissive=new THREE.Color(0xff4a10);mat.emissiveIntensity=1.6;mat.metalness*=.55;mat.roughness=Math.min(1,mat.roughness+.2);fx.heat.push(mat);
      const im=new THREE.InstancedMesh(SG,mat,arr.length),D=new Float32Array(arr.length*13);im.frustumCulled=false;
      arr.forEach((_,j)=>{const d=rdir(),sz=clamp(b*.11*Math.exp(.75*gs()),.015,b*.55),v=toS(...add(scl(rel,lo+(hi-lo)*rnd()),scl(d,vr*(.02+.2*rnd()**2)))),a=rdir(),o=j*13;
        D.set([v.x,v.y,v.z,a[0],a[1],a[2],8+rnd()*160,sz*MK,sz*MK*(.3+.7*rnd()),rnd()*6.28,(rnd()-.5)*b*.6*MK,(rnd()-.5)*b*.6*MK,(rnd()-.5)*b*.6*MK],o)});
      fx.group.add(im);fx.shards.push({im,D,n:arr.length})})};
  const nFull=b=>clamp(Math.round(160+90*b),160,520);
  spawn(keysA,P.cat||!big?nFull(bA):40,relA,bA,P.cat||!big?.45:.9,P.cat||!big?1.05:1);
  spawn(keysB,P.cat||big?nFull(bB):40,relB,bB,P.cat||big?.45:.9,P.cat||big?1.05:1);
  // kıvılcımlar: buharlaşan/eriyen metal; hız ~bağıl hızın yarısına kadar, sıcaklık beyazdan koyu kırmızıya soğur
  const NS=1400,sv=new Float32Array(NS*3),sl=new Float32Array(NS),sg=new THREE.BufferGeometry();
  for(let i=0;i<NS;i++){const rel=i%2?relA:relB,v=toS(...add(scl(rel,rnd()*1.05),scl(rdir(),vr*(.04+.5*rnd()**1.6))));sv.set([v.x,v.y,v.z],3*i);sl[i]=.0012+.035*rnd()**2} // ömür: simülasyon saniyesi
  sg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(NS*3),3));sg.setAttribute('col',new THREE.BufferAttribute(new Float32Array(NS*3),3));
  fx.sparks={pts:new THREE.Points(sg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{sz:{value:.55*MK},H:{value:G.renderer.domElement.height/2}},vertexShader:`#include <common>
#include <logdepthbuf_pars_vertex>
attribute vec3 col;uniform float sz,H;varying vec3 vC;void main(){vC=col;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(sz*H/-mv.z,1.5,7.);
#include <logdepthbuf_vertex>
}`,fragmentShader:`#include <logdepthbuf_pars_fragment>
varying vec3 vC;void main(){
#include <logdepthbuf_fragment>
float r=length(gl_PointCoord-.5),a=smoothstep(.5,0.,r);a*=a;gl_FragColor=vec4(vC*a*1.6,a);}`})),sv,sl,n:NS};
  fx.sparks.pts.frustumCulled=false;fx.group.add(fx.sparks.pts);
  // parlama, ışık, şok küresi
  const spr=c=>{const m=new THREE.Sprite(new THREE.SpriteMaterial({map:MDL.glow,color:c,transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending}));m.renderOrder=9;fx.group.add(m);return m};
  fx.core=spr(0xffffff);fx.halo=spr(0xffc08a);
  fx.light=new THREE.PointLight(0xffc27a,0,0,0);fx.group.add(fx.light);
  fx.shock=new THREE.Mesh(new THREE.SphereGeometry(1,48,24),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{o:{value:1}},
    vertexShader:`#include <common>
#include <logdepthbuf_pars_vertex>
varying vec3 vN;varying vec3 vW;void main(){vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;
#include <logdepthbuf_vertex>
}`,fragmentShader:`#include <logdepthbuf_pars_fragment>
uniform float o;varying vec3 vN;varying vec3 vW;void main(){
#include <logdepthbuf_fragment>
float f=pow(1.-abs(dot(normalize(vN),normalize(cameraPosition-vW))),2.5);gl_FragColor=vec4(mix(vec3(1.,.55,.2),vec3(1.,.95,.85),f)*f*o,f*o);}`}));
  fx.group.add(fx.shock);
  // ekran parlaması ve başlık
  const wr=G.wrap,ov=(c)=>{let e=wr.querySelector('.'+c);if(!e){e=document.createElement('div');e.className=c;wr.appendChild(e)}e.classList.remove('go');void e.offsetWidth;e.classList.add('go');return e};
  ov('gl-flash');
  ov('gl-impact').innerHTML=`<b>${L('ÇARPIŞMA','IMPACT')}</b><span>${fmt(vr,2)} km/s · ${fmt(P.ke/1000,P.ke<1e4?2:1)} GJ ≈ ${fmt(P.ke/4184,P.ke<4184?2:1)} ${L('ton TNT','t TNT')}</span><small>${P.cat?L('Katastrofik parçalanma: iki gövde de dağılıyor','Catastrophic break-up: both bodies disintegrate'):L('Katastrofik olmayan çarpışma: büyük gövde hasarla yoluna devam ediyor','Non-catastrophic: the larger body continues, damaged')}</small>`;
}
let _m4,_qq,_pp,_ss,_av;
function fxFrame(){
  if(!_m4){_m4=new THREE.Matrix4();_qq=new THREE.Quaternion();_pp=new THREE.Vector3();_ss=new THREE.Vector3();_av=new THREE.Vector3()}
  const s=GL.sim,fx=s.fx,age=(CLK.t-fx.t0)/1000,a=(performance.now()-fx.w0)/1000;
  if(age>45||age<0){fx.group.visible=false;return}fx.group.visible=true;
  toS(...comPos(CLK.t),fx.group.position);
  let sp=0;
  fx.pieces.forEach(p=>{p.o.position.copy(p.v).multiplyScalar(age).add(p.p0);_qq.setFromAxisAngle(p.ax,p.w*age);p.o.quaternion.multiplyQuaternions(_qq,p.q0);sp+=p.o.position.lengthSq()});
  fx.spread=fx.pieces.length?Math.sqrt(sp/fx.pieces.length)/KM:0;
  for(const S of fx.shards){const D=S.D;for(let j=0;j<S.n;j++){const o=j*13;
    _pp.set(D[o+10]+D[o]*age,D[o+11]+D[o+1]*age,D[o+12]+D[o+2]*age);_av.set(D[o+3],D[o+4],D[o+5]);_qq.setFromAxisAngle(_av,D[o+9]+D[o+6]*age);_ss.set(D[o+7],D[o+8],D[o+7]);
    S.im.setMatrixAt(j,_m4.compose(_pp,_qq,_ss))}S.im.instanceMatrix.needsUpdate=true}
  const hk=1.6*Math.exp(-age/.005-a*.35);fx.heat.forEach(m=>m.emissiveIntensity=hk);
  const SP=fx.sparks,pa=SP.pts.geometry.attributes.position.array,ca=SP.pts.geometry.attributes.col.array;SP.pts.material.uniforms.H.value=G.renderer.domElement.height/2;
  for(let i=0;i<SP.n;i++){pa[3*i]=SP.sv[3*i]*age;pa[3*i+1]=SP.sv[3*i+1]*age;pa[3*i+2]=SP.sv[3*i+2]*age;const k=age/SP.sl[i];
    if(k>=1){ca[3*i]=ca[3*i+1]=ca[3*i+2]=0;continue}const T=1-k,br=Math.pow(T,1.4)*1.3;ca[3*i]=br;ca[3*i+1]=br*clamp(T*1.25,0,1)*.92;ca[3*i+2]=br*clamp(T*2-1,0,1)*.85}
  SP.pts.geometry.attributes.position.needsUpdate=SP.pts.geometry.attributes.col.needsUpdate=true;
  const b=fx.bmax*MK;
  fx.core.scale.setScalar(b*(5+15*(1-Math.exp(-a*6))));fx.core.material.opacity=Math.min(1,Math.exp(-a*2.6)*1.2);
  fx.halo.scale.setScalar(b*(10+45*(1-Math.exp(-a*3))));fx.halo.material.opacity=.6*Math.exp(-a*2.2);
  fx.light.intensity=28*Math.exp(-a*3.5);
  fx.shock.scale.setScalar(Math.max(b*.8,s.P.vr*.32*age*KM));fx.shock.material.uniforms.o.value=.9*Math.exp(-a*1.1);
}
function coe(r,v,out,o){ // durum vektörü → yörünge elemanları (+J2 seküler hızlar)
  const rm=Math.hypot(...r),v2=dot(v,v),h=crs(r,v),hm=Math.hypot(...h),nv=[-h[1],h[0],0],nm=Math.hypot(...nv)||1e-12;
  const ev=scl(add(scl(r,v2-MU/rm),v,-dot(r,v)),1/MU),e=Math.hypot(...ev),a=1/(2/rm-v2/MU),i=Math.acos(clamp(h[2]/hm,-1,1));
  let O=Math.atan2(h[0],-h[1]),w=Math.acos(clamp(dot(nv,ev)/(nm*Math.max(e,1e-12)),-1,1));if(ev[2]<0)w=2*Math.PI-w;
  let nu=Math.acos(clamp(dot(ev,r)/(Math.max(e,1e-12)*rm),-1,1));if(dot(r,v)<0)nu=2*Math.PI-nu;
  const E=2*Math.atan(Math.sqrt((1-e)/(1+e))*Math.tan(nu/2)),M=E-e*Math.sin(E),n=Math.sqrt(MU/Math.abs(a)**3),p=a*(1-e*e),k=J2*(RE/p)**2*n;
  out.set([a,e,i,O,w,M,n,-1.5*k*Math.cos(i),.75*k*(5*Math.cos(i)**2-1),a*(1-e)-RE],o)}
function kep(el,o,dt,out,oi){
  const [a,e,i,O0,w0,M0,n,Od,wd]=el.subarray(o,o+9),O=O0+Od*dt,w=w0+wd*dt;let M=(M0+n*dt)%(2*Math.PI),E=M;
  for(let k=0;k<6;k++)E-=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));
  const x=a*(Math.cos(E)-e),y=a*Math.sqrt(1-e*e)*Math.sin(E),cO=Math.cos(O),sO=Math.sin(O),cw=Math.cos(w),sw=Math.sin(w),ci=Math.cos(i),si=Math.sin(i);
  out[oi]=(cO*cw-sO*sw*ci)*x+(-cO*sw-sO*cw*ci)*y;out[oi+1]=(sO*cw+cO*sw*ci)*x+(-sO*sw+cO*cw*ci)*y;out[oi+2]=sw*si*x+cw*si*y}
function fragFrame(){
  const s=GL.sim,F=s.frags,dt=(CLK.t-s.TCA)/1000,arr=F.pts.geometry.attributes.position.array,q=[0,0,0];let cx=0,cy=0,cz=0,m=0,alive=0;
  for(let i=0;i<F.n;i++){const per=F.el[i*10+9];if(per<120&&dt>2*Math.PI/F.el[i*10+6]){arr[3*i]=arr[3*i+1]=arr[3*i+2]=1e5;continue} // atmosfere girdi
    kep(F.el,i*10,dt,q,0);arr[3*i]=q[0]*KM;arr[3*i+1]=q[2]*KM;arr[3*i+2]=-q[1]*KM;alive++;if(i%4===0){cx+=q[0];cy+=q[1];cz+=q[2];m++}}
  F.pts.geometry.attributes.position.needsUpdate=true;F.alive=alive;
  const c=[cx/m,cy/m,cz/m],cl=Math.hypot(...c);s.cent=cl>RE?c:simPos(1,CLK.t);
  let sp=0,k=0;for(let i=0;i<F.n;i+=8){const x=arr[3*i]/KM,z=arr[3*i+1]/KM,y=-arr[3*i+2]/KM;if(x>1e7)continue;sp+=(x-s.cent[0])**2+(y-s.cent[1])**2+(z-s.cent[2])**2;k++}s.spread=Math.sqrt(sp/Math.max(1,k));
  const age=(CLK.t-s.TCA)/1000;F.pts.material.color.setHSL(.11-.06*Math.min(1,age/600),1,.75-.2*Math.min(1,age/600));
}
const tfmt=ms=>{const s=Math.abs(ms)/1000;if(s<1)return (ms<0?'T−':'T+')+fmt(s*1000,s<.01?2:s<.1?1:0)+' ms';const d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60),x=s%60;return (ms<0?'T−':'T+')+(d?`${d}${L('g','d')} `:'')+`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${x.toFixed(s<60?1:0).padStart(s<60?4:2,'0')}`};
function simHud(force){
  const s=GL.sim;if(!s)return;s.hudT=performance.now();const P=s.P,dt=CLK.t-s.TCA,pA=simPos(0,CLK.t),pB=simPos(1,CLK.t),sep=Math.hypot(...add(pA,pB,-1));
  const age=dt/1000,wn=simWarp(CLK.warp),phase=!s.done?(sep<.2?L('Son metreler: ağır çekim','Final metres: slow motion'):L('Yaklaşma','Approach')):s.mode==='miss'?L('Yakın geçiş tamamlandı; iki nesne yoluna devam ediyor','Close approach complete; both objects continue'):
    age<.02?L('Temas: gövdeler birbirinin içinden geçerken parçalanıyor','Contact: the bodies shred as they pass through each other'):age<3?L('Kırıklar ve erimiş metal saçılıyor; iki bulut kendi yönünde ayrılıyor','Shards and molten metal spray out; the two clouds separate along their own paths'):age<1800?L('Parçalanma: iki enkaz bulutu genişliyor (her biri kendi ana nesnesinin yörüngesinde)','Break-up: two debris clouds expanding (each on its parent object\'s orbit)'):
    age<2*86400?L('Parçalar farklı hızlarla yörünge boyunca yayılıyor','Fragments spread along the orbit at different speeds'):
    age<120*86400?L('Enkaz iki yörüngeyi saran halkalara dönüştü','The debris has turned into rings around both orbits'):
    L('J2 etkisiyle halkaların düğümleri farklı hızlarda kayıyor: enkaz bir kabuğa yayılıyor','J2 makes the ring nodes drift at different rates: the debris spreads into a shell');
  $('#glHud').innerHTML=`<b>${esc(S.m.name||L('Uydunuz','Your satellite'))} ↔ ${esc(P.ob.n)}</b>
   <div class="gl-big num">${tfmt(dt)}</div><small>${phase}</small>
   <dl>${!s.done||s.mode==='miss'?`<dt>${L('Mesafe','Separation')}</dt><dd>${sep<10?fmt(sep*1000,0)+' m':fmt(sep,0)+' km'}</dd>`:''}
    <dt>${L('Zaman ölçeği','Time scale')}</dt><dd>${!CLK.play?L('duraklatıldı','paused'):wn>=1?fmt(wn,0)+'×':'1/'+fmt(1/Math.max(wn,1e-9),0)+'×'}</dd><dt>${L('Karşı nesne','Other object')}</dt><dd>${KIND_N()[s.kB]} · ${fmt(P.m2,P.m2<10?1:0)} kg</dd><dt>${L('Bağıl hız','Relative speed')}</dt><dd>${fmt(P.vr,2)} km/s</dd><dt>${L('Açı','Angle')}</dt><dd>${fmt(P.a/D2R,0)}°</dd><dt>${L('İrtifa','Altitude')}</dt><dd>${fmt(P.h,0)} km</dd>
    ${s.mode==='hit'?`<dt>${L('Enerji','Energy')}</dt><dd>${fmt(P.ke/1000,P.ke<1e4?2:1)} GJ ≈ ${fmt(P.ke/4184,P.ke<4184?2:1)} ${L('t TNT','t TNT')}</dd><dt>EMR</dt><dd>${fmt(P.emr,0)} J/g ${P.cat?L('(katastrofik)','(catastrophic)'):''}</dd><dt>${L('Parça ≥10 cm','Fragments ≥10 cm')}</dt><dd>${fmt(P.N10,0)}${s.frags?` · ${L('yörüngede','in orbit')} ${fmt(s.frags.alive/s.frags.n*100,0)}%`:''}</dd>${s.frags?`<dt>${L('Bulut genişliği','Cloud size')}</dt><dd>${s.spread<1?fmt(s.spread*1000,0)+' m':fmt(s.spread,0)+' km'}</dd>`:''}`
    :`<dt>${L('Iska','Miss')}</dt><dd>${fmt(P.miss*1000,0)} m</dd><dt>Pc</dt><dd>${sci(P.pc)}</dd>`}</dl>
   <div class="row" style="gap:5px;margin-top:6px">${s.done?`<button class="gl-b" data-gl="sim:h">+1 ${L('sa','h')}</button><button class="gl-b" data-gl="sim:d">+1 ${L('gün','d')}</button><button class="gl-b" data-gl="sim:m">+30 ${L('gün','d')}</button><button class="gl-b" data-gl="sim:y">+1 ${L('yıl','yr')}</button>`:''}
    <button class="gl-b" data-gl="sim:replay">${L('Baştan','Replay')}</button>${G.simAuto?'':`<button class="gl-b" data-gl="sim:auto">${L('Oto kamera','Auto camera')}</button>`}<button class="gl-b pri" data-gl="sim:exit">${L('Çık','Exit')}</button></div>`;
}
function simAction(a){const s=GL.sim;if(!s)return;
  if(a==='sim:h')CLK.t+=3600e3;else if(a==='sim:d')CLK.t+=86400e3;else if(a==='sim:m')CLK.t+=30*86400e3;else if(a==='sim:y')CLK.t+=365*86400e3;
  else if(a==='sim:replay')simStart(s.P);else if(a==='sim:auto')G.simAuto=true;else if(a==='sim:exit')simEnd();
  if(['sim:h','sim:d','sim:m','sim:y'].includes(a)){CLK.warp=Math.max(CLK.warp,a==='sim:h'?300:3600);$('#glWarp').value=String([1,10,60,300,1800,3600,21600].find(w=>w>=CLK.warp)||21600);G.simAuto=true;requestProp()}
  simHud()}
function simEnd(keep){const s=GL.sim;if(!s)return;G.scene.remove(s.group);s.group.traverse(o=>{o.geometry?.dispose?.();(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{if(m&&!m.userData?.shared)m.dispose?.()})});G.wrap.querySelectorAll('.gl-flash,.gl-impact').forEach(e=>e.remove());GL.sim=null;G.labels.innerHTML='';$('#glHud').hidden=true;
  for(const c of ['a','p','d'])POP.pts[c].material.opacity=.9;G.mine.visible=G.minePts.visible=LAY.mine;if(keep)return;CLK.t=Date.now();CLK.warp=1;$('#glWarp').value='1';requestProp();homeView();toggleFull(false)}
