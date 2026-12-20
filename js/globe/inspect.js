'use strict';
/* Yakından inceleme: seçili nesnenin gerçek ölçekli modeli tam ekranda.
   Parça etiketleri (tıklayınca görevi anlatılır), röntgen görünümü (iç donanım), gövde tipi seçimi, yavaş dönüş ve fotoğraf kaydı.
   mdlFrame() her karede çizimden hemen önce çağrılır: gölge kamerası ve etiketler. */
const INSP={lab:true,ray:false,spin:false,shot:false};

function inspModel(h,force){const I=hInfo(h),R=LAST,mass=I.mine?R.mass:massOf(I.o),kind=force||(I.mine?ourKind(R):otherKind(I.o));
  return buildModel(kind,mass,parseInt(I.o?.id)||7,I.mine?S.m.name:'',I.mine?ourSpec():{})}
function inspStart(){
  const h=G.sel;if(!h||GL.sim||G.kess)return;nearClear();const m=inspModel(h);
  G.insp={h,m,kind:m.userData.kind,a:.6,warp:CLK.warp,force:'',fly:null};G.scene.add(m);G.follow=h;G.fly=null;CLK.warp=1;$('#glWarp').value='1';CLK.t=Date.now();CLK.live=true;INSP.ray=INSP.spin=false;INSP.lab=true;
  modelPose(m,h);G.selPt.visible=false;G.selLine.material.opacity=.25;toggleFull(true);inspCam(1700);inspUI()}
// Kameranın "yukarı"sı: incelemede yerel zenit (Dünya altta), çıkışta dünya ekseni
function camUp(v){const c=G.controls;G.camera.up.copy(v);if(c._quat){c._quat.setFromUnitVectors(v,new THREE.Vector3(0,1,0));c._quatInverse.copy(c._quat).invert()}}
function inspCam(ms){ // Güneş alan taraftan, önden ve hafif yukarıdan bakış; ms verilirse oraya uçulur
  if(G.insp.side)INSP.spin=false;const n=G.insp,m=n.m,p=m.position,up=p.clone().normalize(),fw=m.getWorldDirection(new THREE.Vector3()),side=new THREE.Vector3().crossVectors(up,fw).normalize(),sun=G.earthMat.uniforms.sun.value;if(side.dot(sun)<0)side.negate();if(fw.dot(sun)<-.2)fw.negate();
  mdlEnv(up);const W=G.wrap.clientWidth,H=G.wrap.clientHeight,d=m.userData.len*MK*(m.userData.kind==='iss'||m.userData.kind==='css'?.95:.88)*Math.max(1,1.15*H/Math.max(1,W));
  const ct=inspCtr(),to=n.side?sideDir():side.multiplyScalar(.5).addScaledVector(up,.16).addScaledVector(fw,.55).addScaledVector(sun,.6).normalize().multiplyScalar(d);G.controls.minDistance=modelMinDist(m);
  n.fly={t0:performance.now(),ms:calm()?1:ms||700,from:G.camera.position.clone().sub(p).sub(ct),to,tg:G.controls.target.clone().sub(p).sub(ct),up0:G.camera.up.clone(),up1:up}}
// Uçuş nesneye göredir (uydu saniyede 7,5 km gider). Uzaklık logaritmik azalır: yaklaşma baştan sona aynı hızda hissedilir.
function inspFly(){const n=G.insp,f=n.fly,k=clamp((performance.now()-f.t0)/f.ms,0,1),e=k<.5?4*k**3:1-(-2*k+2)**3/2,a=f.from.clone().normalize(),b=f.to.clone().normalize(),q=new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(a,b),e),
  d=Math.exp(Math.log(Math.max(1e-7,f.from.length()))*(1-e)+Math.log(f.to.length())*e),p=n.m.position.clone().add(inspCtr());camUp(f.up0.clone().lerp(f.up1,Math.min(1,e*1.6)).normalize());
  G.controls.target.copy(p).addScaledVector(f.tg,(1-Math.min(1,k*2.2))**3);G.camera.position.copy(p).addScaledVector(a.applyQuaternion(q),d);if(k>=1)inspFlyEnd()}
function inspFlyEnd(){const n=G.insp,f=n?.fly;if(!f)return;n.fly=null;camUp(f.up1);G.controls.target.copy(n.m.position).add(inspCtr())}
function inspFrame(dtr){const n=G.insp;if(!modelPose(n.m,n.h))return;if(TUMBLE(n.kind)&&!n.side){n.a+=dtr*.12;n.m.rotateX(n.a)}else modelSun(n.m);
  if(n.fly)inspFly();G.selPt.visible=false;G.controls.autoRotate=INSP.spin&&!n.fly;G.controls.autoRotateSpeed=1.1}
function inspEnd(back){const n=G.insp;if(!n)return;sideDrop(n);G.insp=null;G.scene.remove(n.m);disposeTree(n.m);G.controls.autoRotate=false;camUp(new THREE.Vector3(0,1,0));G.wrap.querySelector('.gl-marks')?.remove();if(CLK.warp===1&&n.warp>1){CLK.warp=n.warp;$('#glWarp').value=String(n.warp)}
  G.selLine.material.opacity=.75;document.querySelector('.gl-info .insp')?.remove();inspBtn();G.controls.minDistance=.0003;if(back){G.selPt.visible=!!G.sel;followSel()}}
const inspBtn=()=>{const b=$('#glInfo [data-gl="insp"]');if(b){b.textContent=G.insp?L('İncelemeden çık','Leave inspection'):L('Yakından incele','Inspect');b.classList.toggle('on',!!G.insp)}};
function inspSwap(k){const n=G.insp;if(!n)return;const sk=n.side?.k;sideDrop(n);n.force=k;if(n.h.kind==='mine')MYKIND=k;G.scene.remove(n.m);disposeTree(n.m);n.m=inspModel(n.h,k);n.kind=n.m.userData.kind;n.a=.6;INSP.ray=false;G.scene.add(n.m);modelPose(n.m,n.h);if(sk)return sideSet(sk);inspCam(700);inspUI()}

/* ---- röntgen görünümü ---- */
const inWing=(o,r)=>{for(let p=o;p&&p!==r;p=p.parent)if(p.userData.wing||p.userData.inner)return true;return false};
const hasInner=m=>m.children.some(c=>c.userData.inner);
function inspRay(on){const m=G.insp.m;INSP.ray=on;m.traverse(o=>{if(o.userData.inner)o.visible=on;if(!o.isMesh||inWing(o,m))return;if(o.userData.keep){o.visible=!on;return}
  if(on){o.userData.m0=o.material;o.material=MDL.mat.ghost;o.userData.cs=o.castShadow;o.castShadow=false}else if(o.userData.m0){o.material=o.userData.m0;o.castShadow=o.userData.cs;delete o.userData.m0}});marksBuild()}

/* ---- panel ---- */
function inspUI(){const n=G.insp,box=$('#glInfo'),K=KIND_N(),u=n.m.userData;let c=0;n.m.traverse(o=>{if(o.isMesh)c+=o.userData.sub?o.userData.sub.length:1});box.querySelector('.insp')?.remove();
  const b=(a,t,on)=>`<button class="gl-b ${on?'on':''}" data-gl="i:${a}" aria-pressed="${!!on}">${t}</button>`;
  box.insertAdjacentHTML('beforeend',`<div class="insp"><label>${L('Model','Model')} <select class="gl-b" id="glKind"><option value="">${L('Otomatik','Automatic')}</option>${FLEET_G().map(([t,ks])=>`<optgroup label="${t}">${ks.map(k=>`<option value="${k}" ${n.force===k?'selected':''}>${K[k]}</option>`).join('')}</optgroup>`).join('')}</select></label>${sideUI()}
   <div class="row">${b('lab',L('Parça adları','Part names'),INSP.lab)}${hasInner(n.m)?b('ray',L('İçini göster','Show inside'),INSP.ray):''}${b('spin',L('Döndür','Rotate'),INSP.spin)}${b('shot',L('Fotoğraf','Photo'))}</div>
   <div id="glPart" aria-live="polite"></div>
   <small>${K[n.kind]} · ${fmt(c,0)} ${L('parça','parts')} · ≈ ${fmt(u.len,1)} m · ${L('temsili model, gerçek ölçek','illustrative model, real scale')}</small></div>`);
  inspBtn();$('#glKind').onchange=e=>inspSwap(e.target.value);$('#glSide').onchange=e=>sideSet(e.target.value);marksBuild()}
function inspAct(a){if(!G.insp)return;if(a==='lab')INSP.lab=!INSP.lab;else if(a==='ray')inspRay(!INSP.ray);else if(a==='spin')INSP.spin=!INSP.spin;else if(a==='shot')INSP.shot=true;else if(a[0]==='m')return markShow(+a.slice(1));inspUI()}

/* ---- parça etiketleri ---- */
function marksBuild(){const n=G.insp;G.wrap.querySelector('.gl-marks')?.remove();n.pick=null;const p=$('#glPart');if(p)p.innerHTML='';if(!INSP.lab)return n.marks=null;
  n.marks=n.m.userData.marks.filter(k=>!!k.o.userData.inner===INSP.ray);const e=document.createElement('div');e.className='gl-marks';
  e.innerHTML=`<svg aria-hidden="true">${n.marks.map(()=>'<polyline/>').join('')}</svg>${n.marks.map((k,i)=>`<i></i><button data-gl="i:m${i}">${L(k.tr,k.en)}</button>`).join('')}`;G.wrap.appendChild(e);
  n.mEl={e,l:[...e.querySelectorAll('polyline')],d:[...e.querySelectorAll('i')],b:[...e.querySelectorAll('button')]};n.marks.forEach((k,i)=>k.w=n.mEl.b[i].offsetWidth||120)}
function markShow(i){const n=G.insp,k=n.marks?.[i];if(!k)return;n.pick=n.pick===i?null:i;$('#glPart').innerHTML=n.pick==null?'':`<b>${L(k.tr,k.en)}</b><span>${L(k.dtr,k.den)}</span>`;n.mEl.b.forEach((b,j)=>b.classList.toggle('on',j===n.pick))}
function marksFrame(){const n=G.insp;if(!n?.marks||!n.mEl)return;const show=n.m.userData.px>170&&!(n.fly&&performance.now()-n.fly.t0<n.fly.ms*.82);n.mEl.e.classList.toggle('on',show);if(!show)return;const W=G.wrap.clientWidth,H=G.wrap.clientHeight,cam=G.camera,v=G.tmp,small=W<760;G.proj.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
  const cd=cam.position.distanceTo(n.m.position),P=n.marks.map((k,i)=>{v.copy(k.v).applyMatrix4(k.o.matrixWorld);const far=cam.position.distanceTo(v)>cd*1.02;v.applyMatrix4(cam.matrixWorldInverse);const z=v.z;v.applyMatrix4(cam.projectionMatrix);return {i,x:(v.x+1)/2*W,y:(1-v.y)/2*H,ok:z<0&&Math.abs(v.x)<1&&Math.abs(v.y)<1,far,w:k.w,z}});
  for(const p of P)if(p.ok&&P.some(q=>q!==p&&q.ok&&n.marks[q.i].tr===n.marks[p.i].tr&&(q.z>p.z||q.z===p.z&&q.i<p.i)))p.ok=false; // iki yüzde de olan parça bir kez yazılır: kameraya yakın olan
  const ib=$('#glInfo'),top=ib.hidden?50:ib.offsetTop+ib.offsetHeight+12,vis=P.filter(p=>p.ok);let lo=W/2,hi=W/2;for(const p of vis){lo=Math.min(lo,p.x);hi=Math.max(hi,p.x)}
  const put=(L0,left)=>{L0.sort((a,b)=>a.y-b.y);const gap=26,y0=left?top:50,y1=H-70;let y=y0;for(const p of L0){p.ly=Math.max(p.y,y);y=p.ly+gap}let over=y-gap-y1;if(over>0)for(let i=L0.length-1,m=y1;i>=0;i--){L0[i].ly=Math.min(L0[i].ly,m);m=L0[i].ly-gap}
    for(const p of L0)p.lx=left?clamp(lo-50,p.w+12,W/2-40):clamp(hi+50,W/2+40,W-p.w-12)};
  const mid=(lo+hi)/2,a=vis.filter(p=>p.x<mid),b=vis.filter(p=>p.x>=mid);put(a,true);put(b,false);const E=n.mEl;
  for(const p of P){const i=p.i,on=p.ok,sel=n.pick===i;E.d[i].style.display=on?'':'none';E.b[i].style.display=on?'':'none';E.l[i].style.display=on&&!small?'':'none';if(!on)continue;const left=p.x<mid;
    E.d[i].style.transform=`translate(${p.x}px,${p.y}px)`;E.d[i].className=(p.far?'far ':'')+(sel?'on':'');
    if(small){E.b[i].style.transform=`translate(${p.x}px,${p.y}px)`;E.b[i].classList.add('dot')}else{E.b[i].classList.remove('dot');E.b[i].style.transform=`translate(${left?p.lx-p.w:p.lx}px,${p.ly-11}px)`;
      E.l[i].setAttribute('points',`${p.x},${p.y} ${left?p.lx+14:p.lx-14},${p.ly} ${p.lx},${p.ly}`);E.l[i].setAttribute('class',(p.far?'far ':'')+(sel?'on':''))}}}

/* ---- her kare ---- */
function mdlFrame(){
  if(G.eye){if(NR.list.length)nearClear();return mdlShadow(null,0,false)}
  if(G.insp){const m=G.insp.m,s=G.insp.side;modelScale(m);if(s){m.scale.setScalar(MK);m.userData.x=1}m.updateMatrixWorld(true);G.camera.updateMatrixWorld();if(s){sideFrame();mdlShadow(G.tmp.copy(s.c).applyMatrix4(m.matrixWorld),Math.hypot(s.w,s.h,s.d)*.56*m.userData.x)}else mdlShadow(m.position,m.userData.len*.56*m.userData.x);marksFrame();return} // matrisler etiketlerden önce: uydu bir karede yüz metre yol alır
  if(!GL.sim&&!G.kess)return nearFrame(performance.now());if(NR.list.length)nearClear();
  const s=GL.sim;if(s&&!s.fx&&s.mA.visible&&s.mB.visible){const a=s.mA,b=s.mB,r=Math.max(a.userData.len,b.userData.len),d=a.position.distanceTo(b.position)/MK,t=G.controls.target,near=a.position.distanceTo(t)<b.position.distanceTo(t)?a:b;
    if(G.camera.position.distanceTo(near.position)<r*40*MK){const j=d<r*1.6;mdlShadow(j?G.tmp.copy(a.position).add(b.position).multiplyScalar(.5):near.position,j?r*.6+d/2:near.userData.len*.56);return}}
  mdlShadow(null,0,false)}
function inspShot(){INSP.shot=false;G.canvas.toBlob(b=>{if(!b)return;const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`leo-imt-model-${G.insp?.kind||fileW('uydu','satellite')}.png`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5e3)},'image/png')}
