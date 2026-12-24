'use strict';
/* Yakından inceleme: seçili nesnenin gerçek ölçekli modeli tam ekranda.
   Parça etiketleri (tıklayınca görevi anlatılır), röntgen görünümü (iç donanım), gövde tipi seçimi, yavaş dönüş ve fotoğraf kaydı.
   mdlFrame() her karede çizimden hemen önce çağrılır: gölge kamerası ve etiketler. */
const INSP={lab:true,ray:false,spin:false,shot:false,dim:false};

// Modelin kurulum girdileri; aynı girdiyle kurulmuş model (ik) yeniden kurulmadan kullanılabilir
// Katalog nesnesinin adı yalnız çizimi ada göre değişen tiplere (NAME_KINDS: sürüm, boy, açıklık) verilir; öteki tiplerde ad gövdeye yazı olarak basılırdı
function inspArgs(h,force){const I=hInfo(h),R=LAST,mass=I.mine?R.mass:massOf(I.o),kind=force||(I.mine?ourKind(R):otherKind(I.o));
  return [kind,mass,parseInt(I.o?.id)||7,I.mine?S.m.name:NAME_KINDS.has(kind)?I.o?.n||'':'',I.mine?ourSpec():{}]}
function inspModel(h,force){const a=inspArgs(h,force),m=buildModel(...a);m.userData.ik=JSON.stringify(a);m.userData.nm=a[3];return m}
// Yaklaşınca çizilen model ile inceleme modeli aynıdır: biri ötekine devredilir (büyük modeli kurmak telefonda saniyeyi bulur)
const nearTake=h=>{const k=JSON.stringify(inspArgs(h)),i=NR.list.findIndex(e=>hKey(e.h)===hKey(h)&&e.m.userData.ik===k);if(i<0)return null;const m=NR.list.splice(i,1)[0].m;m.visible=true;return m};
function inspStart(){
  const h=G.sel;if(!h||GL.sim||G.kess)return;const m=nearTake(h)||inspModel(h);nearClear();
  G.insp={h,m,kind:m.userData.kind,a:.6,warp:CLK.warp,force:h.kind==='mine'?MYKIND:'',fly:null};G.scene.add(m);G.follow=h;G.fly=null;CLK.warp=1;$('#glWarp').value='1';CLK.t=Date.now();CLK.live=true;INSP.ray=INSP.spin=INSP.dim=false;INSP.lab=true;
  modelPose(m,h);G.selPt.visible=false;G.selLine.material.opacity=.25;toggleFull(true);inspCam(1700);inspUI()}
// Kameranın "yukarı"sı: incelemede yerel zenit (Dünya altta), çıkışta dünya ekseni
function camUp(v){const c=G.controls;G.camera.up.copy(v);if(c._quat){c._quat.setFromUnitVectors(v,new THREE.Vector3(0,1,0));c._quatInverse.copy(c._quat).invert()}}
function inspCam(ms){ // Güneş alan taraftan, önden ve hafif yukarıdan bakış; ms verilirse oraya uçulur
  if(G.insp.side)INSP.spin=false;const n=G.insp,m=n.m,p=m.position,up=p.clone().normalize(),fw=m.getWorldDirection(new THREE.Vector3()),side=new THREE.Vector3().crossVectors(up,fw).normalize(),sun=G.earthMat.uniforms.sun.value;if(side.dot(sun)<0)side.negate();if(fw.dot(sun)<-.2&&!m.userData.sail?.visible)fw.negate(); // açık yelken arkada kalsın
  mdlEnv(up);
  const ct=inspCtr(),to=n.side?sideDir():side.multiplyScalar(.5).addScaledVector(up,.16).addScaledVector(fw,.55).addScaledVector(sun,.6).normalize();if(!n.side)to.multiplyScalar(inspFit(m,to,up));G.controls.minDistance=modelMinDist(m);
  n.fly={t0:performance.now(),ms:calm()?1:ms||700,from:G.camera.position.clone().sub(p).sub(ct),to,tg:G.controls.target.clone().sub(p).sub(ct),up0:G.camera.up.clone(),up1:up}}
// Kameranın uzaklığı: modelin kutusunun sekiz köşesi ekranın orta bölümüne sığar; yanlarda etiketlere yer kalır. Bir küp uydu da yüz metrelik istasyon da ekranı aynı oranda doldurur,
// uzun kanatlı modelde kanat ucu kameraya yaklaşıp ekrandan taşmaz. dir: modelden kameraya birim yön; dönüş sahne birimidir.
function inspFit(m,dir,up){const c=G.camera,W=Math.max(1,G.wrap.clientWidth),H=Math.max(1,G.wrap.clientHeight),tv=Math.tan(c.fov*PI/360),ta=tv*W/H,u0=m.userData,P=u0.pts,v=new THREE.Vector3(),
    f=dir.clone().negate(),r=new THREE.Vector3().crossVectors(f,up).normalize(),u=new THREE.Vector3().crossVectors(r,f),kx=W<760?.86:.74,ky=W<760?.52:.78,fit=()=>{const z=v.applyQuaternion(m.quaternion).multiplyScalar(MK).dot(f);d=Math.max(d,Math.abs(v.dot(r))/(kx*ta)-z,Math.abs(v.dot(u))/(ky*tv)-z)};let d=0;
  for(let i=0;i<P.length;i+=3){v.set(P[i],P[i+1],P[i+2]);fit()}
  if(u0.sail?.visible){const h=u0.D.sail.side/2,s=u0.sail.getWorldPosition(new THREE.Vector3()).sub(m.position).applyQuaternion(m.quaternion.clone().invert()).divideScalar(m.scale.x);for(let i=0;i<4;i++){v.set(s.x+(i&1?h:-h),s.y+(i&2?h:-h),s.z);fit()}}
  return Math.max(d,modelMinDist(m)*1.5)}
// Uçuş nesneye göredir (uydu saniyede 7,5 km gider). Uzaklık logaritmik azalır: yaklaşma baştan sona aynı hızda hissedilir.
function inspFly(){const n=G.insp,f=n.fly,k=clamp((performance.now()-f.t0)/f.ms,0,1),e=k<.5?4*k**3:1-(-2*k+2)**3/2,a=f.from.clone().normalize(),b=f.to.clone().normalize(),q=new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(a,b),e),
  d=Math.exp(Math.log(Math.max(1e-7,f.from.length()))*(1-e)+Math.log(f.to.length())*e),p=n.m.position.clone().add(inspCtr());camUp(f.up0.clone().lerp(f.up1,Math.min(1,e*1.6)).normalize());
  G.controls.target.copy(p).addScaledVector(f.tg,(1-Math.min(1,k*2.2))**3);G.camera.position.copy(p).addScaledVector(a.applyQuaternion(q),d);if(k>=1)inspFlyEnd()}
function inspFlyEnd(){const n=G.insp,f=n?.fly;if(!f)return;n.fly=null;camUp(f.up1);G.controls.target.copy(n.m.position).add(inspCtr())}
function inspFrame(dtr){const n=G.insp;if(!modelPose(n.m,n.h))return;if(TUMBLE(n.kind)&&!n.side){n.a+=dtr*.12;n.m.rotateX(n.a)}else modelSun(n.m);
  if(n.fly)inspFly();G.selPt.visible=false;G.controls.autoRotate=INSP.spin&&!n.fly;G.controls.autoRotateSpeed=1.1}
function inspEnd(back){const n=G.insp;if(!n)return;sideDrop(n);if(INSP.ray)inspRay(false);const u=n.m.userData;if(u.sail?.visible){u.sail.visible=false;if(u.len0)u.len=u.len0}G.insp=null;
  if(u.ik===JSON.stringify(inspArgs(n.h)))NR.list.push({h:n.h,m:n.m,t0:performance.now()-1e3,a:hKey(n.h).length*.7+n.h.i%7}); // yaklaşma görünümü aynı modeli kullanır; istenmezse kendisi bırakır
  else{G.scene.remove(n.m);disposeTree(n.m)}G.controls.autoRotate=false;camUp(new THREE.Vector3(0,1,0));G.wrap.querySelector('.gl-marks')?.remove();G.wrap.querySelector('.gl-dims')?.remove();G.camera.clearViewOffset();if(CLK.warp===1&&n.warp>1){CLK.warp=n.warp;$('#glWarp').value=String(n.warp)}
  G.selLine.material.opacity=.75;document.querySelector('.gl-info .insp')?.remove();inspBtn();G.controls.minDistance=.0003;if(back){G.selPt.visible=!!G.sel;followSel()}}
const inspBtn=()=>{const b=$('#glInfo [data-gl="insp"]');if(b){b.textContent=G.insp?L('İncelemeden çık','Leave inspection'):L('Yakından incele','Inspect');b.classList.toggle('on',!!G.insp)}};
function inspSwap(k){const n=G.insp;if(!n)return;const sk=n.side?.k;sideDrop(n);n.force=k;if(n.h.kind==='mine')MYKIND=k;G.scene.remove(n.m);disposeTree(n.m);n.m=inspModel(n.h,k);n.kind=n.m.userData.kind;n.a=.6;INSP.ray=false;G.scene.add(n.m);modelPose(n.m,n.h);if(sk)return sideSet(sk);inspCam(700);inspUI()}

/* ---- röntgen görünümü ---- */
const inWing=(o,r)=>{for(let p=o;p&&p!==r;p=p.parent)if(p.userData.wing||p.userData.inner)return true;return false};
const hasInner=m=>m.children.some(c=>c.userData.inner);
function inspRay(on){const m=G.insp.m;INSP.ray=on;m.traverse(o=>{if(o.userData.inner)o.visible=on;if(!o.isMesh||inWing(o,m))return;if(o.userData.keep){o.visible=!on;return}
  if(on){o.userData.m0=o.material;o.material=MDL.mat.ghost;o.userData.cs=o.castShadow;o.castShadow=false}else if(o.userData.m0){o.material=o.userData.m0;o.castShadow=o.userData.cs;delete o.userData.m0}});marksBuild()}

/* ---- panel ---- */
function inspUI(){const n=G.insp,box=$('#glInfo'),K=KIND_N(),u=n.m.userData,w=ourWarn(u.D,u.kind);let c=0;n.m.traverse(o=>{if(o.isMesh)c+=o.userData.sub?o.userData.sub.length:1});box.querySelector('.insp')?.remove();
  const b=(a,t,on)=>`<button class="gl-b ${on?'on':''}" data-gl="i:${a}"${on==null?'':` aria-pressed="${!!on}"`}>${t}</button>`,wo=box.querySelector('.insp-w')?.open; // Fotoğraf bir eylemdir, aç-kapa değil; uyarıların açık/kapalı hali yeniden çizimde korunur
  box.insertAdjacentHTML('beforeend',`<div class="insp"><label>${L('Model','Model')} ${selBox('glKind',n.force?K[n.force]:L('Otomatik','Automatic'),`<option value="">${L('Otomatik','Automatic')}</option>${FLEET_G().map(([t,ks])=>`<optgroup label="${t}">${ks.map(k=>`<option value="${k}" ${n.force===k?'selected':''}>${K[k]}</option>`).join('')}</optgroup>`).join('')}`)}</label>${sideUI()}
   <div class="row">${b('lab',L('Parça adları','Part names'),INSP.lab)}${hasInner(n.m)?b('ray',L('İçini göster','Show inside'),INSP.ray):''}${n.side?'':b('dim',L('Ölçüler','Dimensions'),INSP.dim)}${u.sail?b('sail',L('Yelkeni aç','Open the sail'),u.sail.visible):''}${b('spin',L('Döndür','Rotate'),INSP.spin)}${b('shot',L('Fotoğraf','Photo'),null)}</div>
   <div id="glPart" aria-live="polite"></div>${w.length?`<details class="insp-w" ${wo??G.wrap.clientWidth>=760?'open':''}><summary>${L('Tasarım uyarıları','Design warnings')} (${w.length})</summary><ul>${w.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></details>`:''}
   <small>${kindTxt(u,K)} · ${fmt(c,0)} ${L('parça','parts')} · ${dimTxt(u)} · ${u.D?L('ölçüler tasarımınızdan','sized from your design'):L('temsili model, gerçek ölçek','illustrative model, real scale')}</small></div>`);
  inspBtn();$('#glKind').onchange=e=>{selShow(e.target);inspSwap(e.target.value)};$('#glSide').onchange=e=>{selShow(e.target);sideSet(e.target.value)};marksBuild()}
/* Uzun model adları ("3U küp uydu, açılır kanatlı …", Almanca ve Fince bileşik sözcükler) seçim kutusuna sığmaz, kesilir. Seçili ad kutunun yerinde
   satır kırarak yazılır; asıl seçim kutusu görünmez biçimde onun üstündedir: dokununca ya da klavyeyle açılan liste aynıdır. */
const selBox=(id,t,opts)=>`<span class="gl-sel"><span class="gl-b gl-selv" aria-hidden="true">${esc(t)}</span><select class="gl-b" id="${id}" title="${esc(t)}">${opts}</select></span>`,
  selShow=s=>{const t=s.selectedOptions[0]?.text||'';s.title=t;s.previousElementSibling.textContent=t};
function inspAct(a){if(!G.insp)return;if(a==='lab')INSP.lab=!INSP.lab;else if(a==='ray')inspRay(!INSP.ray);else if(a==='spin')INSP.spin=!INSP.spin;else if(a==='shot')INSP.shot=true;else if(a==='dim')INSP.dim=!INSP.dim;else if(a==='sail')inspSail();else if(a[0]==='m')return markShow(+a.slice(1));inspUI()}

/* ---- parça etiketleri ---- */
// Açılmış yelkenin etiketi "katlı" demez; değer açık yelkenin alanıdır
const sailOpen=k=>k.en==='Drag sail (stowed)'&&!!G.insp?.m.userData.sail?.visible,mkT=k=>sailOpen(k)?L('Sürükleme yelkeni (açık)','Drag sail (open)'):L(k.tr,k.en),
  mkV=k=>{if(!sailOpen(k))return k.q?.();const a=G.insp.m.userData.D.sail.a;return `${fmt(a,a<10?1:0)} m²`};
function marksBuild(){const n=G.insp;G.wrap.querySelector('.gl-marks')?.remove();n.pick=null;const p=$('#glPart');if(p)p.innerHTML='';if(!INSP.lab)return n.marks=null;
  n.marks=n.m.userData.marks.filter(k=>!!k.o.userData.inner===INSP.ray);const e=document.createElement('div');e.className='gl-marks';
  e.innerHTML=`<svg aria-hidden="true">${n.marks.map(()=>'<polyline/>').join('')}</svg>${n.marks.map((k,i)=>{const v=mkV(k);return `<i></i><button data-gl="i:m${i}" aria-pressed="false">${mkT(k)}${v?` <b>${v}</b>`:''}</button>`}).join('')}`;G.wrap.appendChild(e);
  n.mEl={e,l:[...e.querySelectorAll('polyline')],d:[...e.querySelectorAll('i')],b:[...e.querySelectorAll('button')]};n.marks.forEach((k,i)=>k.w=n.mEl.b[i].offsetWidth||120)}
function markShow(i){const n=G.insp,k=n.marks?.[i];if(!k)return;n.pick=n.pick===i?null:i;const v=mkV(k);$('#glPart').innerHTML=n.pick==null?'':`<b>${mkT(k)}${v?' · '+v:''}</b><span>${L(k.dtr,k.den)}</span>`;n.mEl.b.forEach((b,j)=>{b.classList.toggle('on',j===n.pick);b.setAttribute('aria-pressed',j===n.pick)})}
function marksFrame(){const n=G.insp;if(!n?.marks||!n.mEl)return;const show=n.m.userData.px>170&&!(n.fly&&performance.now()-n.fly.t0<n.fly.ms*.82);n.mEl.e.classList.toggle('on',show);if(!show)return;const W=G.wrap.clientWidth,H=G.wrap.clientHeight,cam=G.camera,v=G.tmp,small=W<760;G.proj.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
  const cd=cam.position.distanceTo(n.m.position),P=n.marks.map((k,i)=>{v.copy(k.v).applyMatrix4(k.o.matrixWorld);const far=cam.position.distanceTo(v)>cd*1.02;v.applyMatrix4(cam.matrixWorldInverse);const z=v.z;v.applyMatrix4(cam.projectionMatrix);return {i,x:(v.x+1)/2*W,y:(1-v.y)/2*H,ok:z<0&&Math.abs(v.x)<1&&Math.abs(v.y)<1,far,w:k.w,z}});
  for(const p of P)if(p.ok&&P.some(q=>q!==p&&q.ok&&n.marks[q.i].tr===n.marks[p.i].tr&&(q.z>p.z||q.z===p.z&&q.i<p.i)))p.ok=false; // iki yüzde de olan parça bir kez yazılır: kameraya yakın olan
  const ib=$('#glInfo'),top=ib.hidden?50:ib.offsetTop+ib.offsetHeight+12,vis=P.filter(p=>p.ok);let lo=W/2,hi=W/2;for(const p of vis){lo=Math.min(lo,p.x);hi=Math.max(hi,p.x)}
  const put=(L0,left)=>{L0.sort((a,b)=>a.y-b.y);const gap=26,y0=left?top:50,y1=H-70;let y=y0;for(const p of L0){p.ly=Math.max(p.y,y);y=p.ly+gap}let over=y-gap-y1;if(over>0)for(let i=L0.length-1,m=y1;i>=0;i--){L0[i].ly=Math.min(L0[i].ly,m);m=L0[i].ly-gap}
    for(const p of L0)p.lx=left?clamp(lo-50,p.w+12,W/2-40):clamp(hi+50,W/2+40,W-p.w-12)};
  const mid=(lo+hi)/2,a=vis.filter(p=>p.x<mid),b=vis.filter(p=>p.x>=mid);put(a,true);put(b,false);const E=n.mEl;
  if(small){const R=vis.map(p=>[p.x-6,p.y-6,12,12]);for(const p of [...vis].sort((a,b)=>a.y-b.y))for(const dx of [10,-10-p.w]){const x=p.x+dx,y=p.y-10; // telefonda yazı, sığdığı yerde noktanın yanına
    if(x<4||x+p.w>W-4||y<top||y+20>H-56||R.some(q=>x<q[0]+q[2]+3&&x+p.w+3>q[0]&&y<q[1]+q[3]&&y+20>q[1]))continue;R.push([x,y,p.w,20]);p.sx=x;p.sy=y;break}}
  for(const p of P){const i=p.i,on=p.ok,sel=n.pick===i;E.d[i].style.display=on?'':'none';E.b[i].style.display=on?'':'none';E.l[i].style.display=on&&!small?'':'none';if(!on)continue;const left=p.x<mid;
    E.d[i].style.transform=`translate(${p.x}px,${p.y}px)`;E.d[i].className=(p.far?'far ':'')+(sel?'on':'');
    if(small){const s=p.sx!=null;E.b[i].style.transform=s?`translate(${p.sx}px,${p.sy}px)`:`translate(${p.x}px,${p.y}px)`;E.b[i].classList.toggle('dot',!s)}else{E.b[i].classList.remove('dot');E.b[i].style.transform=`translate(${left?p.lx-p.w:p.lx}px,${p.ly-11}px)`;
      E.l[i].setAttribute('points',`${p.x},${p.y} ${left?p.lx+14:p.lx-14},${p.ly} ${p.lx},${p.ly}`);E.l[i].setAttribute('class',(p.far?'far ':'')+(sel?'on':''))}}}

/* ---- her kare ---- */
function mdlFrame(){
  if(G.eye){if(NR.list.length)nearClear();return mdlShadow(null,0,false)}
  if(G.insp){inspShift();const m=G.insp.m,s=G.insp.side;modelScale(m);if(s){m.scale.setScalar(MK);m.userData.x=1}m.updateMatrixWorld(true);G.camera.updateMatrixWorld();if(s){sideFrame();mdlShadow(G.tmp.copy(s.c).applyMatrix4(m.matrixWorld),Math.hypot(s.w,s.h,s.d)*.56*m.userData.x)}else mdlShadow(m.position,m.userData.len*.56*m.userData.x);marksFrame();dimsFrame();return} // matrisler etiketlerden önce: uydu bir karede yüz metre yol alır
  if(!GL.sim&&!G.kess)return nearFrame(performance.now());if(NR.list.length)nearClear();
  const s=GL.sim;if(s&&!s.fx&&s.mA.visible&&s.mB.visible){const a=s.mA,b=s.mB,r=Math.max(a.userData.len,b.userData.len),d=a.position.distanceTo(b.position)/MK,t=G.controls.target,near=a.position.distanceTo(t)<b.position.distanceTo(t)?a:b;
    if(G.camera.position.distanceTo(near.position)<r*40*MK){const j=d<r*1.6;mdlShadow(j?G.tmp.copy(a.position).add(b.position).multiplyScalar(.5):near.position,j?r*.6+d/2:near.userData.len*.56);return}}
  mdlShadow(null,0,false)}
/* ---- ölçüler: gövdenin altında açıklık (X) ve boy (Z) çizgileri; yazılar kesişme noktasından uzakta ---- */
const dimTxt=u=>{const s=u.bb.getSize(new THREE.Vector3()),f=v=>fmt(v,v<10?1:0);return L(`açıklık ${f(s.x)} m · boy ${f(s.z)} m · yükseklik ${f(s.y)} m`,Tx`span ${f(s.x)} m · length ${f(s.z)} m · height ${f(s.y)} m`)};
// Ölçü yazısı ekranın içinde, kartın, alt çubuğun ve yakınlaştırma düğmelerinin dışında kalır
const dimBars=()=>{const w=G.wrap.getBoundingClientRect();return ['#glInfo','.gl-zoom','.gl-bar'].map(s=>G.wrap.querySelector(s)).filter(e=>e&&!e.hidden&&e.offsetWidth).map(e=>{const r=e.getBoundingClientRect();return [r.left-w.left-30,r.top-w.top-12,r.right-w.left+30,r.bottom-w.top+12]})},
  dimOk=(x,y,W,H,R)=>x>30&&x<W-30&&y>20&&y<H-20&&!R.some(r=>x>r[0]&&x<r[2]&&y>r[1]&&y<r[3]);
function dimsFrame(){const n=G.insp;let e=G.wrap.querySelector('.gl-dims');if(!INSP.dim||!n||n.fly||n.side){if(e)e.hidden=true;return}
  if(!e){e=document.createElement('div');e.className='gl-dims';e.innerHTML=`<svg aria-hidden="true">${'<g><line/><line/><line/><text/></g>'.repeat(2)}</svg>`;G.wrap.appendChild(e)}e.hidden=false;
  const m=n.m,bb=m.userData.bb,W=G.wrap.clientWidth,H=G.wrap.clientHeight,bars=dimBars(),at0=[-1e9,-1e9],y=bb.min.y,G2=e.querySelectorAll('g'),v=new THREE.Vector3(),pj=p=>{v.set(...p).applyMatrix4(m.matrixWorld).project(G.camera);return [(v.x+1)/2*W,(1-v.y)/2*H,v.z<1]},
    at=(l,a,b)=>{l.setAttribute('x1',a[0]);l.setAttribute('y1',a[1]);l.setAttribute('x2',b[0]);l.setAttribute('y2',b[1])};
  [[[bb.min.x,y,0],[bb.max.x,y,0],bb.max.x-bb.min.x],[[0,y,bb.min.z],[0,y,bb.max.z],bb.max.z-bb.min.z]].forEach(([a,b,len],i)=>{const g=G2[i],[l,c1,c2]=g.querySelectorAll('line'),A=pj(a),B=pj(b),dx=B[0]-A[0],dy=B[1]-A[1],d=Math.hypot(dx,dy)||1,nx=-dy/d*7,ny=dx/d*7,t=g.querySelector('text');
    g.style.display=A[2]&&B[2]&&d>30?'':'none';at(l,A,B);at(c1,[A[0]-nx,A[1]-ny],[A[0]+nx,A[1]+ny]);at(c2,[B[0]-nx,B[1]-ny],[B[0]+nx,B[1]+ny]);const k=(i?[.25,.4,.15,.6,.75]:[.75,.6,.85,.4,.25]).find(k=>dimOk(A[0]+dx*k+nx*2.2,A[1]+dy*k+ny*2.2,W,H,bars)),k0=k??(i?.25:.75);let tx=A[0]+dx*k0+nx*2.2,ty=A[1]+dy*k0+ny*2.2;
    if(k==null){tx=clamp(tx,30,W-30);for(let j=0;j<4;j++){const r=bars.find(r=>tx>r[0]&&tx<r[2]&&ty>r[1]&&ty<r[3])||(i&&Math.abs(tx-at0[0])<44&&Math.abs(ty-at0[1])<16?[0,at0[1]-18]:null);if(!r)break;ty=r[1]}ty=clamp(ty,20,H-20)} // çizgi baştan sona kartın ya da alt çubuğun altındaysa yazı hemen üstüne çıkar
    if(!i){at0[0]=tx;at0[1]=ty}t.setAttribute('x',tx);t.setAttribute('y',ty);t.textContent=`${fmt(len,len<10?1:0)} m`})}
// Telefonda inceleme kartı ekranın üst yarısını kaplar: görüntü kartın altındaki boş alana kaydırılır (izdüşüm kayar, kamera yerinde kalır)
function inspShift(){const n=G.insp,c=G.camera,W=G.wrap.clientWidth,H=G.wrap.clientHeight,ib=$('#glInfo');let dy=0;
  if(W<760&&ib&&!ib.hidden){const b=ib.offsetTop+ib.offsetHeight;if(b>H*.3)dy=Math.round(clamp((b+H-110)/2-H/2,0,H*.3))}
  const k=`${W}x${H}:${dy}`;if(n.vk===k)return;n.vk=k;if(dy)c.setViewOffset(W,H,0,-dy,W,H);else c.clearViewOffset()}
// Açılmış yelken: kamera yelkeni de sığdıracak kadar uzaklaşır
function inspSail(){const u=G.insp.m.userData,s=u.sail;if(!s)return;s.visible=!s.visible;if(!s.visible){if(u.len0)u.len=u.len0}else{u.len0=u.len;const h=u.D.sail.side/2,b=u.bb;u.len=Math.hypot(Math.max(b.max.x,h)-Math.min(b.min.x,-h),Math.max(b.max.y,h)-Math.min(b.min.y,-h),b.max.z-b.min.z)}if(G.insp.side)sideSet(G.insp.side.k);else inspCam(700)}
// Fotoğraf: çizimin hemen ardından kopyalanır; altına ad, tip ve ölçüler yazılır
function inspShot(){INSP.shot=false;const n=G.insp,src=G.canvas,c=document.createElement('canvas'),x=c.getContext('2d');let cv=src;
  if(n&&x){const W=c.width=src.width,H=c.height=src.height,s=Math.max(1,W/1200),h=36*s,t=[hInfo(n.h).name,kindTxt(n.m.userData),dimTxt(n.m.userData)].join(' · ');x.drawImage(src,0,0);
    const gr=x.createLinearGradient(0,H-h*1.8,0,H);gr.addColorStop(0,'rgba(6,10,18,0)');gr.addColorStop(1,'rgba(6,10,18,.85)');x.fillStyle=gr;x.fillRect(0,H-h*1.8,W,h*1.8);
    let z=15*s;const fnt=()=>x.font=`600 ${z}px "Saira Semi Condensed",sans-serif`;fnt();while(x.measureText(t).width>W*.78&&z>8){z*=.92;fnt()}
    x.textBaseline='middle';x.fillStyle='#e7ecf5';x.fillText(t,14*s,H-h/2);x.textAlign='right';x.fillStyle='#9be4ee';x.fillText('LEO İ.M.T.',W-14*s,H-h/2);cv=c}
  cv.toBlob(b=>{if(!b)return;const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`leo-imt-model-${G.insp?.kind||fileW('uydu','satellite')}.png`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4e4)},'image/png')}
