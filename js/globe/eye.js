'use strict';
/* Uydunun gözünden: kamera uydunun yerine geçer, aşağıya bakar. Görülen alan köşedeki dünya haritasında işaretlenir.
   Sürüklemek bakışı çevirir (tam aşağı … ufuk), tekerlek ve +/− görüş açısını değiştirir.
   Ayrıca seçili nesnenin ufka kadar görebildiği alan, normal görünümde kürenin üstünde ince bir çemberle gösterilir. */
// En dar görüş: yerde yaklaşık 1 km (Esri) ya da 20 km (Sentinel-2)
const eyeMin=()=>clamp((TL.esri?1:20)/Math.max(200,G.camera.position.length()/KM-RE)/D2R,TL.esri?.02:.5,4);
/* Noktaya kilitlenme: gerçek gözlem uyduları gibi, uydu ilerlerken bakış aynı yerde kalır. Dar açıda kendiliğinden açılır;
   nokta ufka 10°'den fazla yaklaşınca bırakılır. Nokta ve görüntünün "yukarı"sı Dünya ile birlikte dönen eksende saklanır. */
function eyeGround(x=0,y=0){const c=G.camera,v=new THREE.Vector3(x,y,.5).unproject(c).sub(c.position).normalize(),b=c.position.dot(v),s=b*b-(c.position.lengthSq()-(RE*KM)**2);return b<0&&s>0?c.position.clone().addScaledVector(v,-b-Math.sqrt(s)):null}
const eyeTurn=(v,s)=>v.applyAxisAngle(new THREE.Vector3(0,1,0),s*G.earth.rotation.y);
function eyeLock(on){const y=G.eye;if(!on){y.lock=null;eyeBtn();return}const p=eyeGround();if(!p)return;y.to=null;y.lock=eyeTurn(p,-1);y.up=eyeTurn(G.camera.up.clone(),-1);eyeBtn()}
function eyeBtn(){const b=G.eye?.el.querySelector('[data-gl="e:lock"]');if(b){b.classList.toggle('on',!!G.eye.lock);b.setAttribute('aria-pressed',!!G.eye.lock)}}let eyeMask=null;
function eyeStart(h){if(!h||GL.sim||G.kess||!objPos(h))return;
  if(G.insp)inspEnd();G.sel=h;G.follow=G.fly=null;$('#glInfo').hidden=true;$('#glTip').hidden=true;$('#glLayers').hidden=true;toggleFull(true);
  G.eye={h,fov:60,tilt:0,yaw:0,o:new THREE.Object3D(),n:0};G.controls.enabled=false;G.camera.fov=60;G.camera.updateProjectionMatrix();
  if(CLK.warp>60){CLK.warp=10;$('#glWarp').value='10'}
  const I=hInfo(h),e=document.createElement('div');e.className='gl-pan gl-eye';e.innerHTML=`<b>${esc(I.name)}</b><canvas width="560" height="280" role="img" aria-label="${L('Görülen alanın dünya haritasındaki yeri','Where the visible area is on the world map')}"></canvas><dl aria-live="off"></dl>
   <div class="row"><button class="gl-b" data-gl="e:down">${L('Tam aşağı','Straight down')}</button><button class="gl-b" data-gl="e:hor">${L('Ufka bak','Look at horizon')}</button><button class="gl-b" data-gl="e:lock" aria-pressed="false">${L('Noktayı izle','Track this spot')}</button><button class="gl-b" data-gl="e:in" aria-label="${L('Yaklaş','Zoom in')}">+</button><button class="gl-b" data-gl="e:out" aria-label="${L('Uzaklaş','Zoom out')}">−</button><button class="gl-b pri" data-gl="e:x">${L('Çık','Exit')}</button></div>`;
  G.wrap.appendChild(e);G.eye.el=e;G.eye.cv=e.querySelector('canvas');G.wrap.classList.add('eye')}
function eyeEnd(back){const y=G?.eye;if(!y)return;G.eye=null;y.el.remove();G.wrap.classList.remove('eye');G.controls.enabled=true;G.camera.fov=45;G.camera.updateProjectionMatrix();camUp(new THREE.Vector3(0,1,0));applyLayers();
  const p=toS(...(objPos(y.h)||[RE+500,0,0]));G.controls.target.set(0,0,0);G.camera.position.copy(p).setLength(Math.max(p.length()*1.6,16));G.controls.minDistance=RE*KM*1.012;
  if(back)select(y.h);else{G.sel=null;G.selLine.visible=G.selPt.visible=false}}
function eyeAct(a){const y=G.eye;if(!y)return;y.yaw=((y.yaw+180)%360+360)%360-180;if(a==='x')eyeEnd(true);else if(a==='lock'){y.free=!!y.lock;eyeLock(!y.lock)}else if(a==='down'){eyeLock(false);y.to=[0,0]}else if(a==='hor'){eyeLock(false);if(y.fov<30)y.fov=60;const r=toS(...objPos(y.h)).length();y.to=[Math.asin(RE*KM/r)/D2R-Math.min(6,y.fov*.12),0]}else eyeZoom(a==='in'?.75:1/.75)}
const eyeZoom=k=>{const y=G.eye;y.fov=clamp(y.fov*k,eyeMin(),75)};

function eyeInput(){ // OrbitControls'tan önce (yakalama aşamasında) çalışır; yalnız bu kipte olayları tutar
  const w=G.wrap,P=new Map();let pd=0;
  const end=e=>{P.delete(e.pointerId);pd=0};
  w.addEventListener('pointerdown',e=>{if(!G.eye||e.target!==G.canvas)return;e.stopPropagation();P.set(e.pointerId,[e.clientX,e.clientY]);pd=0;try{G.canvas.setPointerCapture(e.pointerId)}catch(_){}},true);
  w.addEventListener('pointermove',e=>{const p=P.get(e.pointerId);if(!G.eye||!p)return;e.stopPropagation();const y=G.eye,k=y.fov/G.wrap.clientHeight,dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;
    if(P.size>1){const [a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pd)eyeZoom(pd/Math.max(1,d));pd=d;return}
    if(y.lock){const p=eyeGround(-2*dx/G.wrap.clientWidth,2*dy/G.wrap.clientHeight);if(p){y.lock=eyeTurn(p,-1);G.camera.lookAt(p);G.camera.updateMatrixWorld()}return}
    y.to=null;y.tilt=clamp(y.tilt+dy*k,0,88);y.yaw+=dx*k},true);
  for(const t of ['pointerup','pointercancel'])w.addEventListener(t,e=>{if(P.has(e.pointerId)){end(e);e.stopPropagation()}},true);
  w.addEventListener('wheel',e=>{if(!G.eye||e.target!==G.canvas)return;e.preventDefault();e.stopPropagation();eyeZoom(Math.exp(e.deltaY*.0012))},{capture:true,passive:false});
  w.addEventListener('dblclick',e=>{if(G.eye)e.stopPropagation()},true)}

function eyeFrame(){
  const y=G.eye;if(GL.sim||G.kess||G.insp||SHOW.on||G.quake||!G.wrap.classList.contains('full'))return eyeEnd();
  if(!modelPose(y.o,y.h))return eyeEnd();const q=y.o.quaternion,X=new THREE.Vector3(1,0,0).applyQuaternion(q),Y=new THREE.Vector3(0,1,0).applyQuaternion(q),Z=new THREE.Vector3(0,0,1).applyQuaternion(q);
  if(y.to){const s=calm()?1:.12;y.tilt+=(y.to[0]-y.tilt)*s;y.yaw+=(y.to[1]-y.yaw)*s;if(Math.abs(y.to[0]-y.tilt)<Math.min(.05,y.fov*.01))y.to=null}
  const low=y.o.position.length()/KM-RE<3000;if(!y.lock&&!y.free&&!y.to&&low&&y.fov<10)eyeLock(true);if(y.fov>14&&y.free)y.free=false;
  if(y.lock){const p=eyeTurn(y.lock.clone(),1),d=p.clone().sub(y.o.position),e=-d.dot(p)/d.length()/p.length();
    if(e<.17){eyeLock(false);y.fov=60;y.to=[0,0];if(typeof toast==='function')toast(L('Nokta ufka yaklaştı, uydu artık onu göremiyor.','The spot is near the horizon; the satellite can no longer see it.'))}
    else{y.tilt=Math.acos(clamp(-d.dot(Y)/d.length(),-1,1))/D2R;y.yaw=Math.atan2(d.dot(X),d.dot(Z))/D2R}}
  const c=G.camera,t=y.tilt*D2R,a=y.yaw*D2R,f=Z.clone().multiplyScalar(Math.cos(a)).addScaledVector(X,Math.sin(a));
  c.position.copy(y.o.position);c.up.copy(Y).multiplyScalar(Math.sin(t)).addScaledVector(f,Math.cos(t));c.lookAt(G.tmp.copy(c.position).addScaledVector(Y,-Math.cos(t)).addScaledVector(f,Math.sin(t)));
  if(y.lock){c.up.copy(eyeTurn(y.up.clone(),1));c.lookAt(eyeTurn(y.lock.clone(),1))}
  if(c.fov!==y.fov){c.fov=Math.abs(c.fov-y.fov)<y.fov*.01?y.fov:c.fov*Math.pow(y.fov/c.fov,calm()?1:1-Math.exp(-Math.min(.1,(performance.now()-(y.lt||0))/1000)*6));c.updateProjectionMatrix()}y.lt=performance.now();c.updateMatrixWorld();
  G.selPt.visible=G.selLine.visible=G.mine.visible=false;if(y.n++%6===0)eyeMap(X,Y,Z)}

const gcKm=(a,b,c,d)=>{const p=a*D2R,q=c*D2R;return 2*RE*Math.asin(Math.sqrt(Math.sin((q-p)/2)**2+Math.cos(p)*Math.cos(q)*Math.sin((d-b)*D2R/2)**2))};
function eyeLL(v){const g=gmstAt(CLK.t),r=v.length();return [Math.asin(clamp(v.y/r,-1,1))/D2R,((Math.atan2(-v.z,v.x)-g)/D2R%360+540)%360-180]} // sahne → enlem, boylam
function eyeRing(){ // görüş çerçevesinin yere düşen sınırı; Dünya'yı ıskalayan ışınlar ufka çekilir
  const c=G.camera,C=c.position,R=RE*KM,d=C.length(),u=C.clone().divideScalar(d),hor=Math.acos(R/d),out=[],v=new THREE.Vector3();let miss=0;
  const cast=(x,y)=>{v.set(x,y,.5).unproject(c).sub(C).normalize();const b=C.dot(v),q=b*b-(d*d-R*R);if(b<0&&q>0)return C.clone().addScaledVector(v,-b-Math.sqrt(q));miss++;const t=v.clone().addScaledVector(u,-v.dot(u)).normalize();return u.clone().multiplyScalar(Math.cos(hor)*R).addScaledVector(t,Math.sin(hor)*R)};
  for(const [a,b,e,f] of [[-1,1,1,1],[1,1,1,-1],[1,-1,-1,-1],[-1,-1,-1,1]])for(let k=0;k<10;k++)out.push(cast(a+(e-a)*k/10,b+(f-b)*k/10));return {P:out,all:miss===out.length}}
function eyeMap(X,Y,Z){
  const y=G.eye,cv=y.cv,W=cv.width,H=cv.height,g=cv.getContext('2d'),sx=lo=>(lo+180)/360*W,sy=la=>(90-la)/180*H;
  if(!eyeMask){eyeMask=document.createElement('canvas');eyeMask.width=W;eyeMask.height=H;const m=eyeMask.getContext('2d',{willReadFrequently:true});m.fillStyle='#17345c';m.fillRect(0,0,W,H);m.fillStyle='#5f8a63';landPath(m,sx,sy);eyeMask.px=m.getImageData(0,0,W,H).data}
  const im=G.earthMat.uniforms.dayT.value?.image;if(im?.width>1000){if(eyeMask.im!==im){const b=eyeMask.bg=document.createElement('canvas');b.width=W;b.height=H;const q=b.getContext('2d');q.imageSmoothingQuality='high';q.filter='brightness(1.35)';q.drawImage(im,0,0,W,H);eyeMask.im=im}}g.drawImage(eyeMask.bg||eyeMask,0,0);const [la,lo]=eyeLL(G.camera.position),R=eyeRing(),pts=[];let pl=lo;
  for(const v of [...R.P,R.P[0]]){const [a,o]=eyeLL(v);let b=o;while(b-pl>180)b-=360;while(b-pl<-180)b+=360;pl=b;pts.push([b,a])}
  if(Math.abs(pts.at(-1)[0]-pts[0][0])>300){const s=la>0?90:-90;pts.push([pts.at(-1)[0],s],[pts[0][0],s])} // kutbu içine alan alan
  g.fillStyle='rgba(255,122,77,.42)';g.strokeStyle='#ffb08a';g.lineWidth=2.5;for(const sh of [-360,0,360]){g.beginPath();pts.forEach(([o,a],i)=>i?g.lineTo(sx(o+sh),sy(a)):g.moveTo(sx(o+sh),sy(a)));g.closePath();g.fill();g.stroke()}
  // görülen alan haritada nokta kadarsa yeri halkayla, uyduya bağı çizgiyle gösterilir
  const gp=eyeGround();if(gp&&y.fov<14){const [ga,go]=eyeLL(gp);let o=go;while(o-lo>180)o-=360;while(o-lo<-180)o+=360;for(const sh of [-360,0,360]){g.strokeStyle='#ff7a4d';g.lineWidth=3;g.beginPath();g.moveTo(sx(lo+sh),sy(la));g.lineTo(sx(o+sh),sy(ga));g.stroke();g.beginPath();g.arc(sx(o+sh),sy(ga),9,0,7);g.stroke()}}
  g.fillStyle='#fff';g.strokeStyle='#0b1220';g.lineWidth=3;g.beginPath();g.arc(sx(lo),sy(la),7,0,7);g.stroke();g.fill();
  const alt=G.camera.position.length()/KM-RE,ps=eyeMask.px,k=(clamp(Math.round(sy(la)),0,H-1)*W+clamp(Math.round(sx(lo)),0,W-1))*4,land=ps[k+1]>ps[k+2]-10,near=CITIES.map(c=>[c[0],gcKm(la,lo,c[1],c[2])]).sort((a,b)=>a[1]-b[1])[0],
    sun=G.camera.position.clone().normalize().dot(G.earthMat.uniforms.sun.value),c=G.camera,ray=q=>{const v=new THREE.Vector3(q,0,.5).unproject(c).sub(c.position).normalize(),b=c.position.dot(v),s=b*b-(c.position.lengthSq()-(RE*KM)**2);return b<0&&s>0?eyeLL(c.position.clone().addScaledVector(v,-b-Math.sqrt(s))):null},a1=ray(-1),a2=ray(1),vg=Math.sqrt(MU/(RE+alt))*RE/(RE+alt);
  const deg=(v,p,n)=>fmt(Math.abs(v),1)+'° '+(v>=0?p:n);
  y.el.querySelector('dl').innerHTML=[[L('Altındaki nokta','Point below'),`${deg(la,L('K','N'),L('G','S'))} ${deg(lo,L('D','E'),L('B','W'))}`],[L('Orada','There'),`${land?L('kara','land'):L('deniz','sea')}, ${sun>0?L('gündüz','day'):L('gece','night')}${sun<0&&TL.nx.value>.5?L(' (görüntü aydınlatıldı)',' (view brightened)'):''}`],...(near[1]<3000?[[L('En yakın şehir','Nearest city'),`${near[0]}, ${fmt(near[1],0)} km`]]:[]),[L('Yükseklik','Altitude'),fmt(alt,0)+' km'],[L('Yerdeki hız','Speed over ground'),alt>30000?L('neredeyse sabit','almost fixed'):fmt(vg,1)+' km/s'],[L('Görülen genişlik','Width in view'),a1&&a2?(w=>w<10?fmt(w,1):fmt(w,0))(gcKm(a1[0],a1[1],a2[0],a2[1]))+' km':L('ufuktan ufka','horizon to horizon')]].map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('')}

/* Seçili nesnenin ufka kadar gördüğü alan: küre üstünde çember */
function footFrame(){const on=!!G.sel&&!G.insp&&!G.eye&&!G.quake&&!GL.sim&&!G.kess&&!SHOW.on;if(!on){if(G.foot)G.foot.visible=false;return}
  if(!G.foot){G.foot=new THREE.LineLoop(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(120*3),3)),new THREE.LineBasicMaterial({color:0xffd36b,transparent:true,opacity:.75,depthWrite:false}));G.foot.frustumCulled=false;G.scene.add(G.foot)}
  const q=objPos(G.sel);G.foot.visible=!!q;if(!q)return;const p=toS(...q),d=p.length();ringPts(G.foot.geometry.attributes.position,p.divideScalar(d),Math.acos(Math.min(1,RE*KM/d)))}
function ringPts(at,u,lam,r=RE*KM*1.004){const a=new THREE.Vector3(0,1,0).cross(u);if(a.lengthSq()<1e-6)a.set(1,0,0);a.normalize();const b=u.clone().cross(a),n=at.count,c=Math.cos(lam)*r,s=Math.sin(lam)*r;
  for(let i=0;i<n;i++){const w=i/n*2*Math.PI,x=Math.cos(w)*s,y=Math.sin(w)*s;at.array[3*i]=u.x*c+a.x*x+b.x*y;at.array[3*i+1]=u.y*c+a.y*x+b.y*y;at.array[3*i+2]=u.z*c+a.z*x+b.z*y}at.needsUpdate=true}
function eyeShow(){whenGlobe(()=>{if(GL.sim){recAbort();simEnd()}if(G.kess)kessEnd();eyeStart(G.sel||litSat())})}
