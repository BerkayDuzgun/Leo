'use strict';
/* Yaklaştıkça beliren modeller: kamera bir nesneye yaklaşınca nokta yerine 3B modeli çizilir.
   Gerçek ölçekte birkaç metrelik uydu ancak birkaç kilometreden seçilebilir; bu yüzden uzaktan bakarken model
   okunur boyda (büyütülmüş) gösterilir, yaklaştıkça büyütme azalır ve son yüz metrede gerçek ölçeğe iner.
   Takip edilen/seçili nesneye öncelik verilir, kalan yerler kameraya en yakın nesnelere gider. */
const NR={list:[],pool:[],scan:0,build:0,objs:null,def:null,spec:''},NEAR_MAX=5,NEAR_R=.7,NEAR_SEL=1.6; // uzaklıklar sahne birimi (1 = 1000 km)

// Modelin konumu ve yönü: +Z uçuş yönü, +Y zenit
function modelPose(m,h){const q=objPos(h);if(!q)return false;const p=toS(...q,m.position);m.up.copy(p).normalize();let v=null;
  if(h.kind==='pop'&&POP.P){const i=h.i,a=POP.W[i]*(CLK.t-POP.tw)/1000,s=Math.sin(a),c=Math.cos(a),{P,Q}=POP;v=toS(Q[3*i]*c-P[3*i]*s,Q[3*i+1]*c-P[3*i+1]*s,Q[3*i+2]*c-P[3*i+2]*s)}
  else{const q2=objPos(h,CLK.t+1000);if(q2)v=toS(...q2).sub(p)}
  if(v)m.lookAt(p.clone().add(v));return true}
const pxPer=d=>G.wrap.clientHeight/(.8284*Math.max(d,1e-9)); // d uzaklığındaki bir sahne biriminin piksel karşılığı (45° görüş)
// Ekranda en az bu kadar piksel: uzakta küçük simge, yaklaştıkça büyür
const pxMin=d=>20+125*clamp(Math.log10(NEAR_R/Math.max(d,1e-7))/3.4,0,1)**1.15;
function modelScale(m,k=1){const d=G.camera.position.distanceTo(m.position),real=m.userData.len*MK*pxPer(d),x=Math.max(1,pxMin(d)/real)*k;m.scale.setScalar(Math.max(1e-4,x)*MK);m.userData.px=real*x;m.userData.x=x;return d}
const modelMinDist=m=>Math.max(m.userData.len*.12,.3)*MK;

const hKey=h=>h.kind+h.i;
function nearDrop(e,keep=true){G.scene.remove(e.m);if(keep&&e.h.kind==='pop'){NR.pool.push(e.m);if(NR.pool.length>6)disposeTree(NR.pool.shift())}else disposeTree(e.m)}
function nearClear(){if(NR.list.length){NR.list.forEach(e=>nearDrop(e));NR.list=[]}NR.scan=0}
function nearScan(){
  const C=G.camera.position,cand=[],add=(h,d)=>{if(!cand.some(c=>hKey(c.h)===hKey(h)))cand.push({h,d})},dist=h=>{const q=objPos(h);return q?toS(...q).distanceTo(C):1/0};
  for(const h of [G.follow,G.sel])if(h){const d=dist(h);if(d<NEAR_SEL)add(h,d-10)}
  const best=[],put=(h,d)=>{if(best.length<NEAR_MAX||d<best[best.length-1].d){best.push({h,d});best.sort((a,b)=>a.d-b.d);if(best.length>NEAR_MAX)best.pop()}},R2=NEAR_R*NEAR_R;
  if(LAY.mine&&G.mineDef)for(let i=0;i<G.mineDef.sats.length&&i<600;i++){const d=dist({kind:'mine',i});if(d<NEAR_R)put({kind:'mine',i},d)}
  for(const c of POPC){if(!POP.pts[c].visible)continue;const idx=POP.cls?.[c]||[],a=POP.geo[c].attributes.position.array;for(let j=0;j<idx.length;j++){const x=a[3*j]-C.x,y=a[3*j+1]-C.y,z=a[3*j+2]-C.z,q=x*x+y*y+z*z;if(q<R2)put({kind:'pop',i:idx[j]},Math.sqrt(q))}}
  for(const b of best)add(b.h,b.d);return cand.slice(0,NEAR_MAX)}
// Havuzdan aynı tipte bir model alır; çizimi ada göre değişen tiplerde (NAME_KINDS) yalnız aynı adla kurulmuş olanı
function nearPoolTake(o){const kind=otherKind(o),j=NR.pool.findIndex(m=>m.userData.kind===kind&&(!NAME_KINDS.has(kind)||m.userData.nm===(o.n||'')));return j>=0?NR.pool.splice(j,1)[0]:null}
function nearFrame(now){
  const spec=G.mineDef?S.m.name+S.m.type+S.sus.prop+S.sus.brightness+MYKIND+LAST?.mass:'';
  if(NR.objs!==POP.objs||NR.def!==G.mineDef||NR.spec!==spec){nearClear();NR.objs=POP.objs;NR.def=G.mineDef;NR.spec=spec}
  if(CLK.warp>60&&CLK.play){nearClear();return} // hızlandırılmış zamanda nesneler ekrandan akıp gider
  if(now-NR.scan>220){NR.scan=now;NR.want=nearScan();const keys=new Set(NR.want.map(w=>hKey(w.h)));NR.list=NR.list.filter(e=>keys.has(hKey(e.h))||(nearDrop(e),false))}
  if(now-NR.build>110){const w=(NR.want||[]).find(w=>!NR.list.some(e=>hKey(e.h)===hKey(w.h)));if(w){NR.build=now;const o=w.h.kind==='pop'?POP.objs[w.h.i]:null,m=(o&&nearPoolTake(o))||inspModel(w.h);G.scene.add(m);NR.list.push({h:w.h,m,t0:now,a:hKey(w.h).length*.7+w.h.i%7})}}
  let main=null;const fk=G.follow&&hKey(G.follow);
  for(const e of NR.list){const m=e.m;m.visible=modelPose(m,e.h);if(!m.visible)continue;const k=1-(1-Math.min(1,(now-e.t0)/450))**3;modelScale(m,k);const kd=m.userData.kind;if(TUMBLE(kd))m.rotateX(e.a+now*.00012);else modelSun(m);if(hKey(e.h)===fk)main=e}
  if(main&&!G.fly)G.controls.minDistance=modelMinDist(main.m);
  const s=main||NR.list[0];if(s?.m.visible&&s.m.userData.px>30)mdlShadow(s.m.position,s.m.userData.len*.56*s.m.userData.x);else mdlShadow(null,0,false);
  if(G.sel){const e=NR.list.find(e=>hKey(e.h)===hKey(G.sel));G.selPt.visible=!(e&&e.m.visible)}}
// Tıklama: büyük görünen modelin herhangi bir yeri nesneyi seçer
function nearPick(mx,my){let b=null;const v=new THREE.Vector3(),W=G.wrap.clientWidth,H=G.wrap.clientHeight;for(const e of NR.list){if(!e.m.visible)continue;v.copy(e.m.position).project(G.camera);if(v.z>1)continue;const d=Math.hypot((v.x+1)/2*W-mx,(1-v.y)/2*H-my);if(d<Math.max(G.touch?24:12,e.m.userData.px*.42)&&(!b||d<b.d))b={h:e.h,d}}return b?.h||null}

/* Serbest yaklaşmada kilitlenme: uydular saniyede ~7,5 km gider ve yakınlaştırma Dünya'ya doğrudur; kilit olmazsa
   kamera uydunun yanından geçip yüzeye iner. İmleçteki uydu yakınsa hedef o olur, iyice uzaklaşınca bırakılır. */
function nearGrab(x,y,tol=2.2,max=1){if(!GL.ready||G.follow||G.insp||G.fly||GL.sim||G.kess||(CLK.warp>60&&CLK.play))return false;
  const h=pick({clientX:x,clientY:y},tol),q=h&&objPos(h);if(!q)return false;
  const p=toS(...q),d=p.distanceTo(G.camera.position);if(d>max)return false;
  select(h);G.follow=h;G.grab=true;G.controls.minDistance=.0003;flyTo(p,p.clone().add(G.camera.position.clone().sub(p).multiplyScalar(.6)),600);return true}
const flyHeld=()=>!!G.fly&&(!!G.follow||!!G.fly.hold); // uyduya giden ya da ondan ayrılan uçuş yarıda kesilirse bakış sıçrar
function nearRelease(){if(!G.grab)return false;if(!G.follow||G.insp){G.grab=false;return false}
  if(G.fly||G.camera.position.distanceTo(G.controls.target)<1.8)return false;
  G.grab=false;select(null);G.controls.minDistance=FREE_MIN;flyTo(new THREE.Vector3(),G.camera.position.clone().setLength(Math.max(G.camera.position.length(),RE*KM*1.25)),700);G.fly.hold=true;return true}
function nearInput(el){let pd=0;
  G.wrap.addEventListener('wheel',e=>{if(e.target!==el)return;if(!flyHeld()&&(e.deltaY<0?!nearGrab(e.clientX,e.clientY):!nearRelease()))return;e.preventDefault();e.stopPropagation()},{capture:true,passive:false});
  el.addEventListener('touchstart',()=>{pd=0},{passive:true});
  el.addEventListener('touchmove',e=>{if(e.touches.length!==2)return;const [a,b]=e.touches,d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);if(!pd){pd=d;return}
    if(d>pd*1.06){pd=d;nearGrab((a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2,2.8,1.5)}else if(d<pd*.94){pd=d;nearRelease()}},{passive:true})}
