'use strict';
/* Yan yana: incelenen modelin yanına ikinci bir model ve 1,75 m boyunda bir insan silueti koyar.
   Üçü aynı ölçekte ve aynı taban çizgisindedir; ölçüler modellerin sınır kutusundan gelir (paneller ve antenler dahil). */
const cap1=t=>t.charAt(0).toLocaleUpperCase(S.lang)+t.slice(1); // cümle model adıyla başlasa da büyük harfle başlar
const SIDE_MAN=1.75,SIDE_TOP=['sput','slk2','tele','tk6a','iss','jwst','voyg','cube'];
// Sınır kutusu; açılmış yelken de içinde (yelken modelin XY düzleminde kare)
const bbOf=m=>{const u=m.userData,b=u.bb.clone();if(u.sail?.visible){m.updateMatrixWorld(true);const h=u.D.sail.side/2,c=m.worldToLocal(u.sail.getWorldPosition(new THREE.Vector3()));b.expandByPoint(new THREE.Vector3(c.x-h,c.y-h,c.z)).expandByPoint(new THREE.Vector3(c.x+h,c.y+h,c.z))}return b};
const bbSize=m=>bbOf(m).getSize(new THREE.Vector3()),sideMax=m=>{const s=bbSize(m);return Math.max(s.x,s.y,s.z)};

function manModel(){ // sade siluet: baş, gövde, kollar, bacaklar; ayaklar y=0'da
  const g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:0xffb08a,emissive:0xff7a4d,emissiveIntensity:.45,roughness:.8}),
    cap=(r,h,x,y,rz=0)=>{const q=new THREE.Mesh(new THREE.CapsuleGeometry(r,h,6,16),m);q.position.set(x,y,0);q.rotation.z=rz;g.add(q);return q};
  const head=new THREE.Mesh(new THREE.SphereGeometry(.115,24,16),m);head.position.y=1.63;head.scale.y=1.04;g.add(head);
  cap(.045,.06,0,1.49);const t=cap(.165,.3,0,1.17);t.scale.z=.68;const h=cap(.15,.04,0,.91);h.scale.z=.72;
  for(const s of [-1,1]){cap(.052,.5,s*.235,1.1,s*.09);cap(.074,.68,s*.092,.42)}
  return g}

function sideSet(k){ // k: model türü; boş bırakılırsa karşılaştırma kapanır
  const n=G.insp;if(!n)return;sideDrop(n);
  if(k){const m2=buildModel(k,KIND_M[k]||500,11,'',{}),man=manModel(),a=bbOf(n.m),b=m2.userData.bb,s1=bbSize(n.m),s2=bbSize(m2),gap=Math.max(.45,.05*Math.max(s1.x,s2.x));
    const xm=a.max.x+gap+.3,x2=xm+.3+gap-b.min.x,y0=a.min.y; // yan yana X ekseni boyunca; taban: ilk modelin en alt noktası
    n.side={k,m:m2,man,o2:new THREE.Vector3(x2,y0-b.min.y,(a.min.z+a.max.z-b.min.z-b.max.z)/2),om:new THREE.Vector3(xm,y0,a.max.z*.6),
      w:x2+b.max.x-a.min.x,h:Math.max(s1.y,s2.y),d:Math.max(s1.z,s2.z),y0,x0:a.min.x,a,c:new THREE.Vector3((a.min.x+x2+b.max.x)/2,y0+Math.max(s1.y,s2.y)/2,0)};
    if(!n.lab0)n.lab0=[INSP.lab,INSP.spin];INSP.lab=INSP.spin=false;if(INSP.ray)inspRay(false);G.scene.add(m2,man);
    const e=document.createElement('div');e.className='gl-side';e.innerHTML=[[nameOf(n),sideMax(n.m)],[L('insan','person'),SIDE_MAN],[KIND_N()[k],sideMax(m2)]].map(([t,v],i)=>`<span class="s${i}"><b>${esc(t)}</b>${fmt(v,v<10?2:0)} m</span>`).join('');G.wrap.appendChild(e);n.side.el=[...e.children]}
  else if(n.lab0){[INSP.lab,INSP.spin]=n.lab0;n.lab0=null} // karşılaştırma kapanınca parça adları ve dönüş eski hâline döner
  inspCam(900);inspUI()}
const nameOf=n=>n.force||n.h.kind==='mine'&&!S.m.name?KIND_N()[n.kind]:n.h.kind==='mine'?S.m.name:KIND_N()[n.kind];
function sideDrop(n){const s=n?.side;if(!s)return;G.scene.remove(s.m,s.man);disposeTree(s.m);disposeTree(s.man);G.wrap.querySelector('.gl-side')?.remove();n.side=null;G.selLine.visible=!!G.sel;applyLayers()}

// Bakışın ortası: tek modelde modelin kendisi, karşılaştırmada ikisinin ortası (sahne birimi, dünya eksenlerinde)
const inspCtr=()=>{const n=G.insp;return n.side?n.side.c.clone().multiplyScalar(MK).applyQuaternion(n.m.quaternion):new THREE.Vector3()};
function sideDir(d){ // karşılaştırmada önden, hafif yukarıdan bakılır; Güneş arkada kalmasın diye yön seçilir
  const n=G.insp,s=n.side,W=G.wrap.clientWidth,H=G.wrap.clientHeight,up=n.m.position.clone().normalize(),fw=n.m.getWorldDirection(new THREE.Vector3());if(fw.dot(G.earthMat.uniforms.sun.value)<-.05)fw.negate();
  return fw.addScaledVector(up,.2).normalize().multiplyScalar((Math.max(s.h*1.35/.8284,s.w*1.16/(.8284*W/Math.max(1,H)))+s.d*.6)*MK)}

function sideFrame(){ // ölçek belirlendikten sonra, çizimden hemen önce
  const n=G.insp,s=n.side,m=n.m,k=m.scale.x,q=m.quaternion;G.selLine.visible=G.mine.visible=false; // yörünge çizgisi modellerin içinden geçmesin
  for(const [o,v] of [[s.m,s.o2],[s.man,s.om]]){o.scale.setScalar(k);o.quaternion.copy(q);o.position.copy(v).multiplyScalar(k).applyQuaternion(q).add(m.position)}
  modelSun(s.m);s.m.updateMatrixWorld(true);s.man.updateMatrixWorld(true);
  const W=G.wrap.clientWidth,H=G.wrap.clientHeight,v=G.tmp,b2=s.m.userData.bb,pj=(x,y,z)=>{v.set(x,y,z).applyMatrix4(m.matrixWorld).project(G.camera);return [(v.x+1)/2*W,(1-v.y)/2*H,v.z<1]},
    P=[pj((s.a.min.x+s.a.max.x)/2,s.y0,(s.a.min.z+s.a.max.z)/2),pj(s.om.x,s.y0+SIDE_MAN+.15,s.om.z),pj(s.o2.x+(b2.min.x+b2.max.x)/2,s.y0,s.o2.z+(b2.min.z+b2.max.z)/2)],ft=pj(s.om.x,s.y0,s.om.z);
  s.w3=s.w3||s.el.map(e=>e.offsetWidth);s.h3=s.h3||s.el.map(e=>e.offsetHeight);
  // telefonda yakınlaştırma düğmelerinin altına girmez
  const z=G.wrap.querySelector('.gl-zoom'),zr=z?.offsetWidth?z.getBoundingClientRect():null,wr=G.wrap.getBoundingClientRect(),
    pos=(i,x,y)=>{const w=s.w3[i],h=s.h3[i];x=clamp(x,6,Math.max(6,W-w-6));y=clamp(y,50,Math.max(50,H-62));
      if(zr&&y<zr.bottom-wr.top&&y+h>zr.top-wr.top&&x+w>zr.left-wr.left-6)x=Math.max(6,zr.left-wr.left-w-8);return [x,y,x+w,y+h]},
    put=(i,r)=>{s.el[i].style.transform=`translate(${r[0]}px,${r[1]}px)`;return r},
    box=(bb,o)=>{const r=[1e9,1e9,-1e9,-1e9];for(let j=0;j<8;j++){const p=pj(o.x+(j&1?bb.max.x:bb.min.x),o.y+(j&2?bb.max.y:bb.min.y),o.z+(j&4?bb.max.z:bb.min.z));r[0]=Math.min(r[0],p[0]);r[1]=Math.min(r[1],p[1]);r[2]=Math.max(r[2],p[0]);r[3]=Math.max(r[3],p[1])}return r},
    hit=(r,q)=>r[0]<q[2]&&r[2]>q[0]&&r[1]<q[3]&&r[3]>q[1];
  P.forEach((p,i)=>s.el[i].style.display=p[2]?'':'none');
  const y0=Math.max(P[0][1],P[2][1],ft[1])+12,A=put(0,pos(0,P[0][0]-s.w3[0]/2,y0));let B=pos(2,P[2][0]-s.w3[2]/2,y0);
  if(hit(A,B))B=pos(2,B[0],y0-s.h3[2]-8);put(2,B); // dar ekranda iki uzun ad üst üste binmesin
  // insanın yazısı: başının üstünde; orada bir modeli ya da bir adı örterse adların sırasında, o da olmazsa altında
  const R=[box(s.a,{x:0,y:0,z:0}),box(b2,s.o2),A,B],x1=P[1][0]-s.w3[1]/2,C=[pos(1,x1,P[1][1]-s.h3[1]-4),pos(1,x1,y0),pos(1,x1,Math.max(A[3],B[3])+6)];
  put(1,C.find(c=>!R.some(r=>hit(c,r)))||C[0])}

function sideUI(){const n=G.insp,K=KIND_N(),s=n.side,opt=k=>`<option value="${k}" ${s?.k===k?'selected':''}>${K[k]}</option>`;let t='';
  if(s){const a=sideMax(n.m),b=sideMax(s.m),m1=n.force?KIND_M[n.kind]||500:n.h.kind==='mine'?LAST.mass:massOf(POP.objs[n.h.i]),m2=KIND_M[s.k]||500,r=(x,y)=>x>=y?x/y:y/x,big=b>=a;
    const eq=r(a,b)<1.05;t=`<small>${cap1(L(`${eq?'İkisi hemen hemen aynı uzunlukta.':`${esc(big?K[s.k]:nameOf(n))} diğerinin ${fmt(r(a,b),1)} katı uzunlukta.`} Kütleler: ${esc(nameOf(n))} ${fmt(m1,0)} kg, ${K[s.k]} ${fmt(m2,m2<10?1:0)} kg.`,Tx`${eq?Tx('They are about the same length.'):Tx`${esc(big?K[s.k]:nameOf(n))} is ${fmt(r(a,b),1)} times as long as the other.`} Masses: ${esc(nameOf(n))} ${fmt(m1,0)} kg, ${K[s.k]} ${fmt(m2,m2<10?1:0)} kg.`))}</small>`}
  return `<label>${L('Yanına koy','Put beside')} ${selBox('glSide',s?K[s.k]:L('Yok','None'),`<option value="">${L('Yok','None')}</option><optgroup label="${L('Öne çıkanlar','Highlights')}">${SIDE_TOP.map(opt).join('')}</optgroup>${FLEET_G().map(([t,ks])=>`<optgroup label="${t}">${ks.filter(k=>!SIDE_TOP.includes(k)).map(opt).join('')}</optgroup>`).join('')}`)}</label>${t}`}
function sideShow(){whenGlobe(()=>{if(GL.sim){recAbort();simEnd()}if(G.kess)kessEnd();eyeEnd();select(litSat());inspStart();inspSwap('sput');sideSet('slk2')})} // hazır örnek: ilk uydu ile bugünün uydusu
