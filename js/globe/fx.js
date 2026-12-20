'use strict';
/* Çarpışma anı görselleri (conj.js → explode() çağırır).
   Olay sırası hiper hızlı çarpma fiziğini izler:
   1. Temas yüzünde parlama ve plazma; buharlaşan metal iki koni halinde saçılır.
   2. Yıkım cephesi gövdenin ön yüzünden arkasına ilerler (~bağıl hızın yarısı + malzemedeki ses hızı); parçalar sırayla kopar:
      kutu gövde yüz plakalarına ve iç donanıma, paneller hücre karolarına, silindirler kavisli kabuk plakalarına ayrılır.
   3. Her parçanın hızı = kendi ana gövdesinin hızı + NASA modelinden örneklenen Δv (hafif folyo hızlı, yoğun donanım yavaş).
   4. Kıvılcımlar beyazdan koyu kırmızıya soğur; folyo pulları Güneş ışığında yanıp söner.
   Bütün konumlar kütle merkezi çerçevesinde, simülasyon saniyesine göre hesaplanır (fxFrame durumsuzdur: zaman geri alınabilir). */

let _m4,_qq,_pp,_ss,_av;
const CHI_K={foilG:-.1,foilS:-.1,foilK:-.1,kapton:-.15,fabric:-.35,cell:-.55,back:-.6,arr:-.75,pcb:-.7,crumple:-.6,crumpleD:-.6}; // malzemeye göre tipik χ = log10(A/M)
const dblMat=k=>{MDL.dbl=MDL.dbl||{};if(!MDL.dbl[k]){const m=MDL.mat[k].clone();m.side=THREE.DoubleSide;m.userData={shared:true};mdlPatch(m);MDL.dbl[k]=m}return MDL.dbl[k]};
function shardGeo(seed=9,thick=.05){const r=mulberry(seed),pts=[];for(let i=0;i<7;i++){const a=i/7*2*Math.PI+r()*.6,q=.4+r()*.6;pts.push(new THREE.Vector2(Math.cos(a)*q,Math.sin(a)*q))}
  const g=new THREE.ExtrudeGeometry(new THREE.Shape(pts),{depth:thick,bevelEnabled:false});g.center();const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+.16*Math.sin(p.getX(i)*2.4+seed)*Math.cos(p.getY(i)*2));g.computeVertexNormals();return g}
function jagBox(w,h,d,r,ax){ // kenarları düzensiz kırılmış plaka; ax: ince eksen (0 x, 1 y, 2 z)
  const g=new THREE.BoxGeometry(w,h,d),p=g.attributes.position,J={},dim=[w,h,d];
  for(let i=0;i<p.count;i++){const v=[p.getX(i),p.getY(i),p.getZ(i)],u=[0,1,2].filter(k=>k!==ax),key=u.map(k=>v[k]>0?1:0).join();const j=J[key]=J[key]||[(r()-.5)*.5,(r()-.5)*.5];v[u[0]]+=j[0]*dim[u[0]]*.6;v[u[1]]+=j[1]*dim[u[1]]*.6;p.setXYZ(i,...v)}g.computeVertexNormals();return g}
// Bir gövde parçasını kırık listesine çevirir: [geometri, malzeme anahtarı/dizisi, yerel konum, yerel dönüş, iç donanım mı]
function shatter(o,r,b){
  const B=o.userData.brk,out=[];
  if(B.t==='box'){const {w,h,d}=B,mk=Array.isArray(B.mk)?B.mk:Array(6).fill(B.mk),t=.018*b,F=[[0,w/2,h,d],[0,-w/2,h,d],[1,h/2,w,d],[1,-h/2,w,d],[2,d/2,w,h],[2,-d/2,w,h]];
    F.forEach(([ax,off,a,c],f)=>{const n=a>.6*b?3:2,m=c>.6*b?3:2;for(let i=0;i<n;i++)for(let j=0;j<m;j++){const pa=(i+.5)/n*a-a/2,pc=(j+.5)/m*c-c/2,sa=a/n,sc=c/m,
      dim=ax===0?[t,sa,sc]:ax===1?[sa,t,sc]:[sa,sc,t],pos=ax===0?[off,pa,pc]:ax===1?[pa,off,pc]:[pa,pc,off];out.push([jagBox(...dim,r,ax),mk[f],pos,null,0])}});
    const q=Math.min(w,h,d),P=k=>(r()-.5)*k*.6; // iç donanım: yakıt tankı, bataryalar, kartlar, tepki tekerleri, kablolar
    out.push([new THREE.SphereGeometry(q*.2,24,16),'tank',[0,0,-d*.1],null,1]);
    for(let i=0;i<3;i++)out.push([box(q*.3,q*.16,q*.22),'batt',[P(w),P(h),P(d)],null,1]);
    for(let i=0;i<6;i++)out.push([box(q*.34,q*.012,q*.26),'pcb',[P(w),P(h),P(d)],null,1]);
    for(let i=0;i<4;i++)out.push([cyl(q*.1,q*.1,q*.07,20),'dark',[P(w),P(h),P(d)],null,1]);
    for(let i=0;i<6;i++){const c=new THREE.CatmullRomCurve3([0,1,2,3].map(()=>new THREE.Vector3(P(w),P(h),P(d))));out.push([new THREE.TubeGeometry(c,16,q*.008,5),i%2?'copper':'dark',[0,0,0],null,1])}
    for(let i=0;i<5;i++)out.push([jagBox(q*.4,q*.02,q*.3,r,1),'alu',[P(w),P(h),P(d)],null,1])}
  else if(B.t==='panel'){const d=[B.w,B.h,B.d],ax=d.indexOf(Math.min(...d)),u=[0,1,2].filter(k=>k!==ax),n=clamp(Math.round(d[u[0]]/(.28*b)),2,4),m=clamp(Math.round(d[u[1]]/(.28*b)),2,4);
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){const s=[0,0,0],p=[0,0,0];s[ax]=d[ax];s[u[0]]=d[u[0]]/n;s[u[1]]=d[u[1]]/m;p[u[0]]=((i+.5)/n-.5)*d[u[0]];p[u[1]]=((j+.5)/m-.5)*d[u[1]];out.push([jagBox(...s,r,ax),B.mk,p,null,0])}}
  else{const {r:R,len}=B,nA=8,nL=clamp(Math.round(len/(R*1.1)),1,4);
    for(let i=0;i<nA;i++)for(let j=0;j<nL;j++){const a0=(i+(r()-.5)*.25)/nA*2*Math.PI,g=new THREE.CylinderGeometry(R,R,len/nL,6,1,true,a0,2*Math.PI/nA),am=a0+Math.PI/nA,c=[Math.sin(am)*R*.97,((j+.5)/nL-.5)*len,Math.cos(am)*R*.97];
      g.translate(-c[0],0,-c[2]);const p=g.attributes.position;for(let k=0;k<p.count;k++)p.setY(k,p.getY(k)*(.82+.3*r()));g.computeVertexNormals();out.push([g,'~'+B.mk,c,null,0])}
    for(let i=0;i<5;i++)out.push([i?cyl(R*.16,R*.16,R*.5,18):new THREE.SphereGeometry(R*.4,24,16),i?'tank':'copper',[(r()-.5)*R,(r()-.5)*len*.7,(r()-.5)*R],null,1])}
  return out}

function fxStart(){
  const s=GL.sim,P=s.P,M=P.m1+P.m2,t=CLK.t,vA=simVel(0,t),vB=simVel(1,t),vc=add(scl(vA,P.m1/M),scl(vB,P.m2/M)),relA=add(vA,vc,-1),relB=add(vB,vc,-1),vr=P.vr;
  const rnd=mulberry(9001+CJ.seed),gs=()=>sbmGauss(rnd),rdir=()=>{const z=rnd()*2-1,a=rnd()*2*Math.PI,q=Math.sqrt(1-z*z);return [q*Math.cos(a),q*Math.sin(a),z]};
  const bA=s.mA.userData.b,bB=s.mB.userData.b,bmax=Math.max(bA,bB),vf=vr*.5+5; // vf: yıkım cephesi (km/s)
  const fx=s.fx={w0:performance.now(),t0:t,group:new THREE.Group(),pieces:[],shards:[],heat:[],spread:0,bmax};
  s.group.add(fx.group);toS(...comPos(t),fx.group.position);fx.group.updateMatrixWorld(true);
  const keysA=[],keysB=[],pos=new THREE.Vector3(),q=new THREE.Quaternion(),sc=new THREE.Vector3(),loc=new THREE.Vector3(),mat=k=>Array.isArray(k)?k.map(x=>MDL.mat[x]):k[0]==='~'?dblMat(k.slice(1)):MDL.mat[k],
    k0=k=>Array.isArray(k)?(k.find(x=>x!=='alu')||k[0]):k.replace('~','');
  // Δv (km/s): boyut ve malzemeden NASA modeli; temas bölgesine yakın parçalar belirgin biçimde daha hızlı
  const kick=(key,Lc,near)=>{const chi=(CHI_K[key]??-1.15)+.22*gs();return Math.min(vr*.4,10**(.9*chi+2.9+.35*gs())/1000*(1+2.2*near)+vr*.012*rnd()*(1+3*near))};
  const breakUp=(m,rel,full,keys,b)=>{
    for(const c of [...m.children])if(c.userData.inner){disposeTree(c);m.remove(c)} // iç donanımı shatter() kendisi üretir
    m.updateMatrixWorld(true);const meshes=[],C=m.position.clone(),dir=toS(...unit(rel)).normalize();let lead=-1e9;
    if(full)m.traverse(o=>{if(o.isMesh)meshes.push(o)});else{const ws=[];m.traverse(o=>{if(o.userData.wing)ws.push(o)});const W=ws[Math.floor(rnd()*ws.length)];if(W)W.traverse(o=>{if(o.isMesh)meshes.push(o)})}
    const wp=new THREE.Vector3();meshes.forEach(o=>{o.getWorldPosition(wp);lead=Math.max(lead,wp.sub(C).dot(dir))});lead=Math.max(lead,b*.5*MK);
    const push=(o,key,Lc,inner)=>{ // o: dünya konumunda mesh → grup yerel konumu, kopma anı ve hız
      const d=loc.copy(o.position).sub(C),along=d.dot(dir),lat=Math.sqrt(Math.max(0,d.lengthSq()-along*along)),near=Math.exp(-(((lat/MK)/(b*.8))**2)),tr=Math.max(0,(lead-along)/KM/vf)*(.8+.4*rnd())+(inner?.00002:0);
      const out=d.clone().normalize(),rd=rdir(),u=toS(...rd).normalize().multiplyScalar(.75).add(out.multiplyScalar(.6)).normalize(),dv=kick(key,Lc,full?near:.3);
      const R=toS(...rel),keep=full?.93+.07*rnd():.995;o.position.sub(fx.group.position);
      fx.pieces.push({o,p0:o.position.clone(),r:R,v:R.clone().multiplyScalar(keep).addScaledVector(u,dv*KM),tr,q0:o.quaternion.clone(),ax:new THREE.Vector3(...rdir()),w:(inner?3:6)+rnd()*(full?120:20)*Math.min(1,.3*b/Math.max(Lc,.02)),inner});if(inner)o.visible=false;fx.group.add(o)};
    meshes.forEach(o=>{const key=o.userData.k;keys.push(key);o.matrixWorld.decompose(pos,q,sc);
      if(o.userData.brk){shatter(o,rnd,b).forEach(([g,mk,p,,inner])=>{const n=new THREE.Mesh(g,mat(mk));n.position.set(...p).applyMatrix4(o.matrixWorld);n.quaternion.copy(q);n.scale.copy(sc);keys.push(k0(mk));g.computeBoundingSphere();push(n,k0(mk),g.boundingSphere.radius*2,inner)});o.geometry.dispose();o.parent.remove(o)}
      else if(o.userData.sub){splitBaked(o).forEach(([g,c])=>{const n=new THREE.Mesh(g,o.material);n.position.set(...c).applyMatrix4(o.matrixWorld);n.quaternion.copy(q);n.scale.copy(sc);g.computeBoundingSphere();push(n,key,g.boundingSphere.radius*2,0)});o.geometry.dispose();o.parent.remove(o)}
      else{o.geometry.computeBoundingSphere();const L0=o.geometry.boundingSphere.radius*2;o.parent.remove(o);o.position.copy(pos);o.quaternion.copy(q);o.scale.copy(sc);push(o,key,L0,0)}});
    if(!full)m.traverse(o=>{if(o.isMesh)keys.push(o.userData.k)});return {lead:lead/KM/vf,C:C.clone().sub(fx.group.position),dir}};
  const big=P.m1>=P.m2,fA=P.cat||!big,fB=P.cat||big;
  const iA=breakUp(s.mA,relA,fA,keysA,bA),iB=breakUp(s.mB,relB,fB,keysB,bB);
  if(!P.cat){if(big)s.twA=1.2+rnd();else s.twB=Math.max(s.twB,1.2+rnd())}

  // Kırık bulutu: boyutlar güç yasasından (N ∝ Lc^−1,71), malzeme gövdeden, hız NASA modelinden. Malzeme başına tek InstancedMesh.
  const SG=[shardGeo(9),shardGeo(23,.16)];
  const spawn=(keys,n,rel,b,full,I)=>{const byK={},R=toS(...rel);for(let i=0;i<n;i++){const k=keys[Math.floor(rnd()*keys.length)]||'alu';(byK[k]=byK[k]||[]).push(i)}
    Object.entries(byK).forEach(([k,arr],ki)=>{const mt=MDL.mat[k].clone();mt.userData={};mdlPatch(mt);mt.side=THREE.DoubleSide;mt.emissive=new THREE.Color(0xff4a10);mt.emissiveIntensity=1.6;mt.metalness*=.6;if(mt.clearcoat)mt.clearcoat=.4;mt.roughness=Math.min(1,mt.roughness+.12);fx.heat.push(mt);
      const im=new THREE.InstancedMesh(SG[ki%2],mt,arr.length),D=new Float32Array(arr.length*14);im.frustumCulled=false;
      arr.forEach((_,j)=>{const d=rdir(),sz=sbmLc(rnd(),Math.max(.018,.022*b),.5*b),near=rnd()**2,dv=kick(k,sz,near)*(full?1.5:1),v=R.clone().multiplyScalar(full?.7+.33*rnd()**.5:.92+.08*rnd()).addScaledVector(toS(...d),dv),a=rdir(),o=j*14,l=(rnd()-.5)*b,lt=b*.55;
        const p=I.C.clone().addScaledVector(I.dir,l*MK);p.x+=(rnd()-.5)*lt*MK;p.y+=(rnd()-.5)*lt*MK;p.z+=(rnd()-.5)*lt*MK;
        D.set([v.x,v.y,v.z,a[0],a[1],a[2],10+rnd()*260,sz*.5*MK,rnd()*6.28,p.x,p.y,p.z,Math.max(0,(b*.5-l)/1000/vf),.35+.65*rnd()],o)});
      fx.group.add(im);fx.shards.push({im,D,R,n:arr.length})})};
  const nF=b=>clamp(Math.round(420+260*b),420,1300);
  spawn(keysA,fA?nF(bA):90,relA,bA,fA,iA);spawn(keysB,fB?nF(bB):90,relB,bB,fB,iB);

  // Kıvılcımlar: buharlaşan/eriyen metal; hareket yönünde uzayan izler (çizgi) ve uçlarında noktalar
  const NS=1700,sv=new Float32Array(NS*3),sl=new Float32Array(NS);
  for(let i=0;i<NS;i++){const rel=i%2?relA:relB,v=toS(...add(scl(rel,rnd()*1.05),scl(rdir(),vr*(.03+.36*rnd()**1.7))));sv.set([v.x,v.y,v.z],3*i);sl[i]=.0012+.04*rnd()**2}
  const sg=new THREE.BufferGeometry(),lg=new THREE.BufferGeometry();
  sg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(NS*3),3));sg.setAttribute('col',new THREE.BufferAttribute(new Float32Array(NS*3),3));
  lg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(NS*6),3));lg.setAttribute('color',new THREE.BufferAttribute(new Float32Array(NS*6),3));
  fx.sparks={pts:new THREE.Points(sg,fxPoints(.5)),lines:new THREE.LineSegments(lg,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})),sv,sl,n:NS};
  fx.sparks.pts.frustumCulled=fx.sparks.lines.frustumCulled=false;fx.group.add(fx.sparks.lines,fx.sparks.pts);
  // Folyo pulları: dönerken Güneş'i yansıtıp yanıp söner
  const NF=650,fv=new Float32Array(NF*3),fp=new Float32Array(NF*4),fg=new THREE.BufferGeometry();
  for(let i=0;i<NF;i++){const rel=i%2?relA:relB,v=toS(...add(scl(rel,.75+.27*rnd()),scl(rdir(),kick('foilG',.05,rnd())*1.8)));fv.set([v.x,v.y,v.z],3*i);const gold=rnd()<.55;fp.set([rnd()*6.28,2+rnd()*9,gold?1:0,.5+rnd()],4*i)}
  fg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(NF*3),3));fg.setAttribute('col',new THREE.BufferAttribute(new Float32Array(NF*3),3));
  fx.flakes={pts:new THREE.Points(fg,fxPoints(.16)),fv,fp,n:NF};fx.flakes.pts.frustumCulled=false;fx.group.add(fx.flakes.pts);
  // Plazma ve buhar: iki gövdenin yönünde genişleyen yumuşak bulutlar
  const spr=(map,c,o=1)=>{const m=new THREE.Sprite(new THREE.SpriteMaterial({map,color:c,opacity:o,transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending}));m.renderOrder=9;fx.group.add(m);return m};
  fx.puffs=[];for(let i=0;i<46;i++){const rel=i%2?relA:relB,v=toS(...add(scl(rel,.12+.8*rnd()),scl(rdir(),vr*(.04+.16*rnd())))),m=spr(MDL.puff,0xffffff);m.material.rotation=rnd()*6.28;m.renderOrder=7;fx.puffs.push({m,v,s:.5+rnd(),k:rnd(),w:(rnd()-.5)*.5})}
  fx.core=spr(MDL.glow,0xffffff);fx.halo=spr(MDL.glow,0xffb070);fx.ring=spr(MDL.ring,0xffd9b0);fx.streak=spr(MDL.streak,0xbfd8ff);
  fx.pops=[];for(let i=0;i<9;i++){const p=fx.pieces[Math.floor(rnd()*fx.pieces.length)];if(p)fx.pops.push({m:spr(MDL.glow,i%3?0xffc27a:0xcfe2ff),p,a:.25+rnd()*1.5})} // geciken parlamalar (tank, batarya)
  fx.light=new THREE.PointLight(0xffc27a,0,0,0);fx.group.add(fx.light);
  fx.shock=new THREE.Mesh(new THREE.SphereGeometry(1,64,32),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{o:{value:1}},
    vertexShader:`#include <common>
#include <logdepthbuf_pars_vertex>
varying vec3 vN;varying vec3 vE;void main(){vN=normalize(normalMatrix*normal);vec4 e=modelViewMatrix*vec4(position,1.);vE=normalize(-e.xyz);gl_Position=projectionMatrix*e;
#include <logdepthbuf_vertex>
}`,fragmentShader:`#include <logdepthbuf_pars_fragment>
uniform float o;varying vec3 vN;varying vec3 vE;void main(){
#include <logdepthbuf_fragment>
float f=pow(max(1.-abs(dot(normalize(vN),normalize(vE))),0.),3.);gl_FragColor=vec4(mix(vec3(1.,.5,.2),vec3(.9,.95,1.),f)*f*o,f*o);}`}));
  fx.group.add(fx.shock);
  const wr=G.wrap,ov=c=>{let e=wr.querySelector('.'+c);if(!e){e=document.createElement('div');e.className=c;wr.appendChild(e)}e.classList.remove('go');void e.offsetWidth;e.classList.add('go');return e};
  ov('gl-flash');
  ov('gl-impact').innerHTML=`<b>${L('ÇARPIŞMA','IMPACT')}</b><span>${fmt(vr,2)} km/s · ${fmt(P.ke/1000,P.ke<1e4?2:1)} GJ ≈ ${fmt(P.ke/4184,P.ke<4184?2:1)} ${L('ton TNT','t TNT')}</span><small>${P.cat?L('Katastrofik parçalanma: iki gövde de dağılıyor','Catastrophic break-up: both bodies disintegrate'):L('Katastrofik olmayan çarpışma: büyük gövde hasarla yoluna devam ediyor','Non-catastrophic: the larger body continues, damaged')}</small>`;
}
const fxPoints=sz=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{sz:{value:sz*MK},H:{value:G.renderer.domElement.height/2}},vertexShader:`#include <common>
#include <logdepthbuf_pars_vertex>
attribute vec3 col;uniform float sz,H;varying vec3 vC;void main(){vC=col;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(sz*H/-mv.z,1.6,8.);
#include <logdepthbuf_vertex>
}`,fragmentShader:`#include <logdepthbuf_pars_fragment>
varying vec3 vC;void main(){
#include <logdepthbuf_fragment>
float r=length(gl_PointCoord-.5),a=smoothstep(.5,0.,r);a*=a;gl_FragColor=vec4(vC*a*1.6,a);}`});

function fxFrame(){
  if(!_m4){_m4=new THREE.Matrix4();_qq=new THREE.Quaternion();_pp=new THREE.Vector3();_ss=new THREE.Vector3();_av=new THREE.Vector3()}
  const s=GL.sim,fx=s.fx,age=(CLK.t-fx.t0)/1000,a=(performance.now()-fx.w0)/1000;
  if(age>45||age<0){fx.group.visible=false;return}fx.group.visible=true;toS(...comPos(CLK.t),fx.group.position);
  let sp=0;
  for(const p of fx.pieces){const t1=Math.min(age,p.tr),t2=Math.max(0,age-p.tr);p.o.position.copy(p.p0).addScaledVector(p.r,t1).addScaledVector(p.v,t2);
    if(p.inner)p.o.visible=t2>0;if(t2>0){_qq.setFromAxisAngle(p.ax,p.w*t2);p.o.quaternion.multiplyQuaternions(_qq,p.q0)}else p.o.quaternion.copy(p.q0);sp+=p.o.position.lengthSq()}
  fx.spread=fx.pieces.length?Math.sqrt(sp/fx.pieces.length)/KM:0;
  for(const Z of fx.shards){const D=Z.D,R=Z.R;for(let j=0;j<Z.n;j++){const o=j*14,tr=D[o+12],t1=Math.min(age,tr),t2=Math.max(0,age-tr),z=t2>0?D[o+7]:0;
    _pp.set(D[o+9]+R.x*t1+D[o]*t2,D[o+10]+R.y*t1+D[o+1]*t2,D[o+11]+R.z*t1+D[o+2]*t2);_av.set(D[o+3],D[o+4],D[o+5]);_qq.setFromAxisAngle(_av,D[o+8]+D[o+6]*t2);_ss.set(z,z*D[o+13],z);
    Z.im.setMatrixAt(j,_m4.compose(_pp,_qq,_ss))}Z.im.instanceMatrix.needsUpdate=true}
  const hk=1.5*Math.exp(-age/.006-a*.35);fx.heat.forEach(m=>m.emissiveIntensity=hk);
  const SP=fx.sparks,pa=SP.pts.geometry.attributes.position.array,ca=SP.pts.geometry.attributes.col.array,la=SP.lines.geometry.attributes.position.array,lc=SP.lines.geometry.attributes.color.array,H=G.renderer.domElement.height/2;SP.pts.material.uniforms.H.value=fx.flakes.pts.material.uniforms.H.value=H;
  for(let i=0;i<SP.n;i++){const i3=3*i,i6=6*i,x=SP.sv[i3]*age,y=SP.sv[i3+1]*age,z=SP.sv[i3+2]*age;pa[i3]=x;pa[i3+1]=y;pa[i3+2]=z;const k=age/SP.sl[i],T=Math.max(0,1-k),br=Math.pow(T,1.4)*1.3,r=br,g=br*clamp(T*1.12-.05,0,1)*.86,b=br*clamp(T*2.4-1.45,0,1)*.85;
    ca[i3]=r;ca[i3+1]=g;ca[i3+2]=b;la[i6]=x;la[i6+1]=y;la[i6+2]=z;la[i6+3]=x*.8;la[i6+4]=y*.8;la[i6+5]=z*.8;lc[i6]=r*.7;lc[i6+1]=g*.6;lc[i6+2]=b*.6;lc[i6+3]=lc[i6+4]=lc[i6+5]=0}
  for(const g of [SP.pts.geometry.attributes.position,SP.pts.geometry.attributes.col,SP.lines.geometry.attributes.position,SP.lines.geometry.attributes.color])g.needsUpdate=true;
  const F=fx.flakes,qa=F.pts.geometry.attributes.position.array,qc=F.pts.geometry.attributes.col.array,ff=Math.min(1,a*1.2)*(age>20?Math.max(0,1-(age-20)/25):1);
  for(let i=0;i<F.n;i++){const i3=3*i,o=4*i;qa[i3]=F.fv[i3]*age;qa[i3+1]=F.fv[i3+1]*age;qa[i3+2]=F.fv[i3+2]*age;const tw=Math.max(0,Math.sin(F.fp[o]+a*F.fp[o+1]))**10*ff*F.fp[o+3]+.05*ff,gd=F.fp[o+2];qc[i3]=tw;qc[i3+1]=tw*(gd?.82:.97);qc[i3+2]=tw*(gd?.5:1)}
  F.pts.geometry.attributes.position.needsUpdate=F.pts.geometry.attributes.col.needsUpdate=true;
  const b=fx.bmax*MK;
  for(const p of fx.puffs){p.m.position.copy(p.v).multiplyScalar(age);const z=b*(.5+.8*(1-Math.exp(-a*5)))*p.s*1.6+s.P.vr*.2*age*KM*p.s;p.m.scale.setScalar(z);p.m.material.rotation+=p.w*.01;
    const T=Math.exp(-a*(.9+p.k));p.m.material.color.setRGB(Math.min(1,.35+T),.22+.7*T*T,.16+.95*T**4);p.m.material.opacity=.55*T*Math.min(1,a*12)}
  fx.core.scale.setScalar(b*(4+13*(1-Math.exp(-a*7))));fx.core.material.opacity=Math.min(1,Math.exp(-a*3)*1.2);
  fx.halo.scale.setScalar(b*(9+42*(1-Math.exp(-a*3))));fx.halo.material.opacity=.5*Math.exp(-a*2.4);
  fx.ring.scale.setScalar(b*2+b*26*(1-Math.exp(-a*1.6))+s.P.vr*.5*age*KM);fx.ring.material.opacity=.75*Math.exp(-a*2.1);
  fx.streak.scale.set(b*(90*Math.exp(-a*1.2)+20),b*(2.6*Math.exp(-a*2)+.2),1);fx.streak.material.opacity=Math.exp(-a*2.2);
  for(const p of fx.pops){const q=a-p.a;p.m.visible=q>0&&q<.7;if(p.m.visible){p.m.position.copy(p.p.o.position);p.m.scale.setScalar(b*(.5+3*q));p.m.material.opacity=Math.exp(-q*6)}}
  fx.light.intensity=26*Math.exp(-a*3.2)+5*Math.exp(-a*.9);
  fx.shock.scale.setScalar(Math.max(b*.7,s.P.vr*.32*age*KM+b*3*(1-Math.exp(-a*2))));fx.shock.material.uniforms.o.value=.8*Math.exp(-a*1.5);
}
