'use strict';
/* Telefon ve tablette küre kontrolü. Fareyle kullanım değişmez; buradaki ayarlar son dokunuş parmakla yapıldıysa geçerlidir.
   - Tek parmak döndürür, iki parmak yaklaştırır ve döndürür. Kaydırma (pan) yoktur: Dünya ekranın ortasından kaçmaz.
   - Sayfa içindeyken yukarı-aşağı kaydırma sayfaya aittir; küre tam ekranda her yöne döner.
   - Dönüş ve yakınlaşma hızı yüzeye uzaklıkla azalır; yakında da parmağı izler. */
const COARSE=matchMedia('(pointer:coarse)').matches;
const TCH={zq:0,hold:0,tap:0,tx:0,ty:0};

// Dik ekranda kürenin yanları kesilmesin: genel bakış uzaklığı en-boy oranına göre artar (yatay ekranda 1)
function fitK(){const w=G.wrap.clientWidth,h=Math.max(1,G.wrap.clientHeight);return Math.max(1,7.9/Math.sin(Math.atan(.4142*w/h))/23.1)}
const fitV=(x,y,z)=>new THREE.Vector3(x,y,z).multiplyScalar(G.fitK=fitK()); // fitK saklanır: fitResize aynı oranı ikinci kez uygulamasın
// Boyut değişince (tam ekran, telefonu yan çevirme) Dünya ekranda aynı oranda yer kaplasın
function fitResize(){const k=fitK(),r=k/(G.fitK||1);G.fitK=k;if(Math.abs(r-1)<.01||G.follow||G.insp||GL.sim)return;
  if(G.fly){if(G.fly.toT.lengthSq()<1e-6)G.fly.toC.multiplyScalar(r)}
  else if(G.controls.target.lengthSq()<1e-6)G.camera.position.setLength(clamp(G.camera.position.length()*r,G.controls.minDistance,G.controls.maxDistance))}

function touchInit(canvas){
  const c=G.controls;G.touch=COARSE;c.touches={ONE:THREE.TOUCH.ROTATE,TWO:THREE.TOUCH.DOLLY_ROTATE};
  canvas.style.touchAction=''; // OrbitControls 'none' yazar; kural css'te: sayfada pan-y, tam ekranda none
  G.wrap.addEventListener('pointerdown',e=>{G.touch=e.pointerType==='touch'},true);
  canvas.addEventListener('touchstart',e=>{if(e.touches.length>1&&e.cancelable)e.preventDefault()},{passive:false}); // iki parmak sayfayı kaydırmasın
  const z=document.createElement('div');z.className='gl-zoom';z.innerHTML='<button class="gl-b" data-z="1">+</button><button class="gl-b" data-z="-1">−</button>';G.wrap.appendChild(z);
  const stop=()=>{TCH.hold=0};
  z.addEventListener('pointerdown',e=>{const d=+e.target.dataset.z;if(!d)return;e.target.setPointerCapture?.(e.pointerId);zoomBy(d*.35);TCH.hold=d});
  for(const t of ['pointerup','pointercancel','lostpointercapture'])z.addEventListener(t,stop);
  z.addEventListener('contextmenu',e=>e.preventDefault());
  z.addEventListener('click',e=>{if(!e.detail&&e.target.dataset.z)zoomBy(+e.target.dataset.z*.5)}); // klavye
}
// Yakınlaştırma kuyruğa yazılır, ana döngü yumuşakça uygular (artı: yaklaş)
function zoomBy(q){if(flyHeld())return;G.fly=null;inspFlyEnd();if(GL.sim)G.simAuto=false;if(q<0&&nearRelease())return;TCH.zq=clamp(TCH.zq+q,-2.5,2.5)}

// Çift dokunuş: nesneyse seç ve takip et, boşluksa yaklaş
function touchTap(e){const n=performance.now(),two=n-TCH.tap<340&&Math.hypot(e.clientX-TCH.tx,e.clientY-TCH.ty)<34;TCH.tap=two?0:n;TCH.tx=e.clientX;TCH.ty=e.clientY;
  if(!two||G.insp||GL.sim||G.kess)return false;
  if(!G.follow){const h=pick(e,2.2);if(h){select(h);followSel();return true}}
  zoomBy(.8);return true}

function touchFrame(dt){const c=G.controls,cam=G.camera.position,free=!G.follow&&!G.insp&&!GL.sim&&c.target.lengthSq()<1e-6;
  if(TCH.hold)zoomBy(TCH.hold*dt*1.6);
  if(TCH.zq){const s=Math.abs(TCH.zq)<.004?TCH.zq:TCH.zq*(1-Math.exp(-dt*11));TCH.zq-=s;
    if(free){const R=RE*KM,alt=Math.max(1e-3,cam.length()-R)*Math.exp(-s);cam.setLength(clamp(R+alt,c.minDistance,c.maxDistance))}
    else{const v=cam.clone().sub(c.target),d=v.length();cam.copy(c.target).add(v.setLength(clamp(d*Math.exp(-s*1.6),c.minDistance,c.maxDistance)))}}
  if(!G.touch)return;
  const len=cam.length(),alt=Math.max(0,len-RE*KM);c.zoomToCursor=false;
  if(free){c.rotateSpeed=clamp(.16*alt/(RE*KM),.003,.6);c.zoomSpeed=clamp(1.3*alt/len,.02,1.2)}else c.zoomSpeed=Math.min(c.zoomSpeed,2.2)}
