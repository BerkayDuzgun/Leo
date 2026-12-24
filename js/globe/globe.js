'use strict';
/* 3B küre (Three.js) ve gerçek zamanlı yörünge yayılımı.
   - Kütüphaneler index.html'deki modül yükleyiciden gelir (window.THREE, window.OrbitControls, window.satellite);
     yüklenemezse eski Plotly görünümü (charts.js → plotOrbit) kullanılır.
   - Koordinatlar: SGP4 çıktısı TEME/ECI (km). Sahne birimi 1000 km; ECI (x,y,z) → sahne (x, z, −y).
     Dünya ECEF dokusuyla çizilir ve GMST açısı kadar döndürülür; gündüz/gece sınırı Güneş konumundan hesaplanır.
   - Popülasyon (≈19 bin nesne) bir Web Worker'da SGP4 ile yayılır; aradaki karelerde her nesne kendi yörünge
     düzleminde döndürülür (ucuz ve akıcı). Worker yoksa dairesel yörünge + J2 yaklaşımına düşülür. */

const GL={ready:false,failed:false,late:false,lang:null};
/* Serbest bakışta yaklaşma sınırı yüksekliktir: kamera yerden GROUND (5 km) yakına inmez (karolar 13. düzeyde ~8 m/piksel). OrbitControls'ün minDistance'ı
   hedefe uzaklıktır; imlece yaklaşırken hedef Dünya'nın merkezinden kayar. Eskiden 1,012 R idi: ortada en çok 76 km'ye, ekranın kenarındaki bir yere
   ise ancak ~860 km'ye inilebiliyordu. FREE_MIN yalnız hedefin içine girmeyi önler. */
const KM=1/1000, GROUND=.005, FREE_MIN=1e-4, SAT_URL='https://cdn.jsdelivr.net/npm/satellite.js@7.2.0/+esm';
const TEX='https://cdn.jsdelivr.net/npm/three-globe@2.31.0/example/img/';
const CLK={t:Date.now(),warp:1,play:true,last:0,live:true}; // live: saat gerçek zamanı izler (1×, oynuyor, zaman kaydırılmamış)
const POP={objs:[],P:null,Q:null,W:null,tw:0,busy:false,worker:null,ok:false,v:-1,cls:null,geo:{},pts:{}};
const POPC=['a','h','p','d']; // uydu, yüksek yörünge uydusu, roket gövdesi, enkaz
const popC=o=>o.hi&&o.cls==='a'?'h':o.cls;
const LAY={a:true,h:true,p:true,d:true,mine:true,st:true,coast:true,bord:false,cloud:true,aur:true,cons:false};
let G=null; // sahne nesneleri
// Logaritmik derinlik, uydu modeli ölçeğinde (1 m = 1e-6 birim) de ayrıntı ayırabilsin diye 1e6 kat ölçeklenir; yoksa birkaç santimetrelik parçalar titrer.
function patchDepth(){const c=THREE.ShaderChunk;if(c.leo)return;c.leo='';
  c.logdepthbuf_vertex=c.logdepthbuf_vertex.replace('1.0 + gl_Position.w','1.0 + gl_Position.w * 1.0e6');
  c.logdepthbuf_fragment=c.logdepthbuf_fragment.replace('log2( vFragDepth ) * logDepthBufFC * 0.5','log2( vFragDepth ) * 0.0313')}

const toS=(x,y,z,o)=>{o=o||new THREE.Vector3();return o.set(x*KM,z*KM,-y*KM)};
function gmstAt(t){try{if(window.satellite)return satellite.gstime(new Date(t))}catch(e){}const d=t/864e5+2440587.5-2451545;return((280.46061837+360.98564736629*d)%360+360)%360*D2R}
function sunEci(t){const n=t/864e5+2440587.5-2451545,L0=(280.46+0.9856474*n)*D2R,g=(357.528+0.9856003*n)*D2R,lam=L0+(1.915*Math.sin(g)+0.02*Math.sin(2*g))*D2R,eps=(23.439-4e-7*n)*D2R;
  return [Math.cos(lam),Math.cos(eps)*Math.sin(lam),Math.sin(eps)*Math.sin(lam)]}
function anaPV(o,t){ // dairesel yörünge + J2 düğüm kayması (worker yokken ve ilk karede)
  const a=RE+o.alt,n=Math.sqrt(MU/a**3),dt=(t-o.ep)/1000,i=o.inc*D2R,Om=o.raan*D2R-1.5*J2*(RE/a)**2*n*Math.cos(i)*dt,u=o.u0*D2R+n*dt;
  const cu=Math.cos(u),su=Math.sin(u),cO=Math.cos(Om),sO=Math.sin(Om),ci=Math.cos(i),si=Math.sin(i),v=a*n;
  return [a*(cu*cO-su*ci*sO),a*(cu*sO+su*ci*cO),a*su*si,v*(-su*cO-cu*ci*sO),v*(-su*sO+cu*ci*cO),v*cu*si]}
function circPV(a,inc,raan0,u0,t,t0){ // kendi takımuydumuz: dairesel yörünge, J2 düğüm kayması
  const n=Math.sqrt(MU/a**3),dt=(t-t0)/1000,i=inc*D2R,Om=raan0-1.5*J2*(RE/a)**2*n*Math.cos(i)*dt,u=u0+n*dt;
  const cu=Math.cos(u),su=Math.sin(u),cO=Math.cos(Om),sO=Math.sin(Om),ci=Math.cos(i),si=Math.sin(i);
  return [a*(cu*cO-su*ci*sO),a*(cu*sO+su*ci*cO),a*su*si]}
function ellPV(a,e,inc,raan0,u0,t,t0){ // eliptik yörünge: yerberi ekvator geçişinde tutulur, düğüm J2 ile kayar; e = 0 iken circPV ile aynıdır
  if(!e)return circPV(a,inc,raan0,u0,t,t0);const n=Math.sqrt(MU/a**3),dt=(t-t0)/1000,M=(u0+n*dt)%(2*Math.PI),E=keplerE(M,e),c=Math.cos(inc*D2R),s=Math.sin(inc*D2R),Om=raan0-1.5*J2*(RE/a/(1-e*e))**2*n*c*dt;
  const x=a*(Math.cos(E)-e),y=a*Math.sqrt(1-e*e)*Math.sin(E),cO=Math.cos(Om),sO=Math.sin(Om);return [x*cO-y*c*sO,x*sO+y*c*cO,y*s]}
const omm=o=>({OBJECT_NAME:o.n,OBJECT_ID:'',EPOCH:new Date(o.ep).toISOString().replace('Z',''),MEAN_MOTION:o.k[0],ECCENTRICITY:o.k[1],INCLINATION:o.k[2],RA_OF_ASC_NODE:o.k[3],ARG_OF_PERICENTER:o.k[4],MEAN_ANOMALY:o.k[5],
  EPHEMERIS_TYPE:0,CLASSIFICATION_TYPE:'U',NORAD_CAT_ID:parseInt(o.id)||0,ELEMENT_SET_NO:999,REV_AT_EPOCH:0,BSTAR:o.k[6],MEAN_MOTION_DOT:o.k[7],MEAN_MOTION_DDOT:o.k[8]});
const oK=o=>o.k||[o.mm,0,o.inc,o.raan,0,o.u0,0,0,0]; // eski kayıtlar için yaklaşık eleman

/* ---------------- kurulum ---------------- */
function globeInit(){
  if(GL.ready||!window.THREE)return;
  // Çizici önce kurulur: WebGL yoksa sayfa boş bir kutuyla kalmaz, yedek görünüme düşer
  patchDepth();const cv=document.createElement('canvas');cv.id='glCanvas';let renderer;
  try{renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,logarithmicDepthBuffer:true,alpha:true})}catch(e){GL.failed=GL.nogl=true;if(LAST)plotOrbit(LAST);return}
  const host=$('#orbit3d');try{if(window.Plotly)Plotly.purge(host)}catch(e){}
  host.innerHTML=`<div class="gl-wrap" id="glWrap"><canvas id="glCanvas"></canvas>
   <div class="gl-tip" id="glTip" hidden></div>
   <div class="gl-top"><div class="gl-search"><input id="glSearch" autocomplete="off" spellcheck="false"><div id="glSug" class="gl-sug" hidden></div></div>
    <button class="gl-b" id="glLayersBtn" aria-expanded="false" aria-controls="glLayers">☰</button><button class="gl-b" id="glFull">⛶</button></div>
   <div class="gl-layers" id="glLayers" hidden></div>
   <div class="gl-info" id="glInfo" hidden></div>
   <div class="gl-hud" id="glHud" hidden></div>
   <div class="gl-bar"><div class="gl-hl" id="glHl" role="status" hidden></div><button class="gl-b" id="glNow"></button><button class="gl-b" id="glPlay">❚❚</button>
    <select id="glWarp" class="gl-b">${[1,10,60,300,1800,3600,21600].map(w=>`<option value="${w}">${w}×</option>`).join('')}</select>
    <button id="glClock" class="num"></button><input type="datetime-local" id="glDate" class="gl-b" step="1" hidden><span class="gl-sp"></span><button class="gl-b" id="glHome"></button><button class="gl-b" id="glMine"></button></div></div>`;
  $('#glCanvas').replaceWith(cv);const canvas=cv,wrap=$('#glWrap');
  renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(45,1,1e-7,4000);
  camera.position.set(14,9,16);
  scene.background=cTex(512,512,(g,w,h)=>{const q=g.createRadialGradient(w*.6,h*.4,0,w*.6,h*.4,w*.75);q.addColorStop(0,'#0c1630');q.addColorStop(1,'#03050b');g.fillStyle=q;g.fillRect(0,0,w,h)}); // opak zemin: toplamalı karışımlar doğru görünsün
  const controls=new OrbitControls(camera,canvas);
  Object.assign(controls,{enableDamping:true,dampingFactor:.09,zoomToCursor:true,minDistance:FREE_MIN,maxDistance:160,rotateSpeed:.6,zoomSpeed:1.15,panSpeed:.6});
  G={ice:[],snow:[],renderer,scene,camera,controls,canvas,wrap,follow:null,sel:null,fly:null,simAuto:true,proj:new THREE.Matrix4(),tmp:new THREE.Vector3(),lastW:0,lastH:0,visible:true};

  // Işık (3B modeller için)
  G.sunLight=new THREE.DirectionalLight(0xffffff,2.9);{const s=G.sunLight.shadow,z=Math.min(innerWidth,innerHeight)<700?1024:2048;G.sunLight.castShadow=true;s.mapSize.set(z,z);s.bias=-.0012;s.radius=1.6;s.intensity=0;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false} // gölgeyi yalnız uydu modelleri kullanır (bkz. mdlShadow)
  scene.add(G.sunLight,new THREE.AmbientLight(0x8899bb,.45));G.earthLight=new THREE.DirectionalLight(0xb4c6de,.7);G.camLight=new THREE.DirectionalLight(0xdfe8ff,0);scene.add(G.earthLight,G.camLight); // Dünya'dan yansıyan ışık

  // Dünya: gündüz/gece karışımı, su yansıması, atmosfer kenarı
  G.earth=new THREE.Group();scene.add(G.earth);
  const fb=landTexture();
  G.earthMat=new THREE.ShaderMaterial({uniforms:{dayT:{value:fb},nightT:{value:blankTex()},waterT:{value:blankTex()},sun:{value:new THREE.Vector3(1,0,0)},hasNight:{value:0},topoT:{value:blankTex()},relief:{value:0},iceA:{value:ICE0()},iceB:{value:ICE0()},snA:{value:ICE0()},snB:{value:ICE0()},iceCA:{value:new THREE.Vector3()},iceCB:{value:new THREE.Vector3()},iceF:{value:0},dGain:{value:GAIN1()}},
    vertexShader:EARTH_VERT,
    fragmentShader:`#include <logdepthbuf_pars_fragment>
uniform sampler2D dayT,nightT,waterT,topoT;uniform vec3 sun;uniform float hasNight,relief;varying vec2 vUv;varying vec3 vN;varying vec3 vW;
${EARTH_LIT}
${SEA_ICE}
void main(){
#include <logdepthbuf_fragment>
vec3 n=normalize(vN),v=normalize(cameraPosition-vW),s=normalize(sun),e=normalize(vec3(n.z,0.,-n.x)+1e-5),q=cross(n,e);vec2 p=vec2(1./2048.,1./1024.);
vec2 g=vec2(texture2D(topoT,vUv+vec2(p.x,0.)).r-texture2D(topoT,vUv-vec2(p.x,0.)).r,texture2D(topoT,vUv+vec2(0.,p.y)).r-texture2D(topoT,vUv-vec2(0.,p.y)).r); // dağların gölgeli yüzü
float rl=(dot(normalize(n-(e*g.x+q*g.y)*2.6*relief),s)-dot(n,s))*smoothstep(-.03,.05,dot(n,s)); // Güneş ufkun altındayken yamaç gölgesi yok: eskiden gece yüzünde de gündüzkü oranda (~%5) çiziliyordu
vec3 day=texture2D(dayT,vUv).rgb*(1.+clamp(rl*1.3,-.5,.6));
float w=texture2D(waterT,vUv).r;day=iceOn(snowOn(day,snowAt(vUv),w),seaIce(vUv),w);
gl_FragColor=vec4(earthLit(day,texture2D(nightT,vUv).rgb*3.2,hasNight,w,n,v,s,0.),1.);
#include <colorspace_fragment>
}`});
  G.earthMesh=new THREE.Mesh(new THREE.SphereGeometry(RE*KM,160,80),G.earthMat);G.earth.add(G.earthMesh);
  const tl=new THREE.TextureLoader();tl.setCrossOrigin('anonymous');
  // Telefonda 4096 piksellik dokular 2048'e indirilir: ekran kartında 45 yerine 11 MB tutar (bellek darlığında bağlam kaybı seyrekleşir), yaklaşınca zaten karolar devralır
  const half=im=>{const c=document.createElement('canvas');c.width=im.width/2;c.height=im.height/2;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(im,0,0,c.width,c.height);return c};
  const loadT=(f,cb)=>tl.load(TEX+f,t=>{if(Math.min(innerWidth,innerHeight)<700&&t.image?.width>2048){t.dispose();t=new THREE.CanvasTexture(half(t.image))}t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=renderer.capabilities.getMaxAnisotropy();cb(t)},undefined,()=>{});
  loadT('earth-blue-marble.jpg',t=>G.earthMat.uniforms.dayT.value=t);
  loadT('earth-night.jpg',t=>{G.earthMat.uniforms.nightT.value=t;G.earthMat.uniforms.hasNight.value=1});
  tl.load(TEX+'earth-water.png',t=>G.earthMat.uniforms.waterT.value=t,undefined,()=>{});
  new THREE.TextureLoader().load('data/desert-gain.png',t=>{G.earthMat.uniforms.dGain.value=t},undefined,()=>{}); // yakın görünümde çölün rengi (bkz. tiles.js fine)
  for(let k=0;k<4;k++)new THREE.TextureLoader().load('data/sea-ice-'+k+'.png',t=>{t.anisotropy=4;G.ice[k]=t;iceFrame(CLK.t,true)},undefined,()=>{}); // deniz buzu (bkz. SEA_ICE); gelmezse buz yok
  for(let k=0;k<4;k++)new THREE.TextureLoader().load('data/snow-'+k+'.png',t=>{t.anisotropy=4;G.snow[k]=t;iceFrame(CLK.t,true)},undefined,()=>{}); // mevsimlik kar (bkz. SEA_ICE); gelmezse kar yok
  G.atmo=new THREE.Mesh(new THREE.SphereGeometry(RE*KM*1.018,96,48),new THREE.ShaderMaterial({transparent:true,side:THREE.BackSide,blending:THREE.AdditiveBlending,depthWrite:false,
    uniforms:{sun:{value:new THREE.Vector3(1,0,0)}},
    vertexShader:`#include <common>
#include <logdepthbuf_pars_vertex>
varying vec3 vN;varying vec3 vW;void main(){vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;
#include <logdepthbuf_vertex>
}`,
    fragmentShader:`#include <logdepthbuf_pars_fragment>
uniform vec3 sun;varying vec3 vN;varying vec3 vW;void main(){
#include <logdepthbuf_fragment>
vec3 v=normalize(vW-cameraPosition),q=cameraPosition+v*max(-dot(cameraPosition,v),0.),s=normalize(sun); // q: ışının Dünya merkezine en yakın noktası (kameranın önünde)
// Havanın içindeyken (~115 km altı) yukarı bakan ışının en yakın noktası kameranın arkasında, yerin altında kalıyordu: gök yukarıda ufuk kadar parlak, ufkun hemen üstünde koyu bir kuşak çıkıyordu
float h=max(length(q)-${(RE*KM).toFixed(4)},0.)/${(RE*KM*.018).toFixed(5)},d=dot(normalize(q),s),th=asin(clamp(-d,0.,1.)); // h: 0 yer, 1 ≈ 115 km; d: teğet noktasında Güneş'in yüksekliği
// Güneş battıktan sonra Dünya'nın gölgesi havada yükselir (yükseklik ≈ R·θ²/2): alt katman kararır, üstteki mavi bir süre daha aydınlık kalır
float l=smoothstep(-.05,.05,h-27.7*th*th)*mix(.3,1.,smoothstep(-.06,.2,d))*(1.-smoothstep(.62,1.,h));
// Rayleigh: alttaki yoğun hava beyazımsı mavi, yukarı çıktıkça koyu maviye ve karaya söner. Gün batımı kuşağında ışık havada uzun yol alır,
// mavisi saçılıp gider; alt katman turuncu-kızıl kalır, üstü mavi. Mie: Güneş'e doğru bakınca kenar parlar
// Kızıl kuşak en çok Güneş'e doğru bakınca görünür (ileri saçılma). Güneş arkadayken (DSCOVR EPIC gibi tam aydınlık disk) kenarın her yeri gece-gündüz
// sınırındadır: eskiden turuncu alt katman ile mavi üst katman birleşip diskin çevresine mor bir çizgi çiziyordu; EPIC'te kenar ince, mavimsi beyazdır
// Havanın içinden (uçak, balon, U-2) gün batımı kuşağı yalnız ufkun üstündedir: ışın ufka paralel gidince havada uzun yol alır. Yukarı bakan ışının yolu kısadır, gök mavi kalır;
// eskiden 5 km'den bakınca bütün gök pembe-mordu. Uzaydan kenara bakan ışınlar hep aşağı doğrudur (çarpan 1): kenar görünümü değişmez.
// ci: kamera havanın içinde (~35 km altı). Ufuk kuşağında mavi saçılıp gitmiştir; turuncunun üstüne mavi binince kuşak pembe görünüyordu
float ci=1.-smoothstep(.3,.8,(length(cameraPosition)-${(RE*KM).toFixed(4)})/${(RE*KM*.018).toFixed(5)});
float lo=exp(-h*11.),hi=exp(-h*3.4),tw=smoothstep(-.24,.02,d)*(1.-smoothstep(.02,.36,d))*mix(.25,1.,smoothstep(-.6,.3,dot(v,s)))*smoothstep(.4,0.,dot(v,normalize(cameraPosition))),ph=1.+1.5*pow(max(dot(v,s),0.),6.);
vec3 A=(mix(vec3(.5,.78,1.),vec3(1.,.42,.12),tw*.9)*lo+mix(vec3(.08,.3,1.),vec3(.35,.3,.75),tw*.5)*hi*.6*(1.-.8*tw*ci))*l*ph;
A=1.-exp(-A*1.5); // yumuşak doyma: kenar beyaz bir çizgiye dönüşmez
A+=vec3(.25,.7,.38)*exp(-pow((h-.8)/.07,2.))*.05*(1.-smoothstep(-.12,.08,d)); // gece hava ışıması: ~95 km'de ince yeşil çizgi (oksijen, 557,7 nm)
gl_FragColor=vec4(A,1.);}`}));
  scene.add(G.atmo);
  G.coast=coastLines();G.earth.add(G.coast);spaceInit();
  G.stations=new THREE.Group();G.earth.add(G.stations);

  // Nesne katmanları
  const pm=(c,s,o=1)=>new THREE.PointsMaterial({color:c,size:s,sizeAttenuation:false,transparent:true,opacity:o,depthWrite:false});
  for(const c of POPC){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(3),3));POP.geo[c]=g;
    POP.pts[c]=new THREE.Points(g,pm(c==='a'?0x4dbccb:c==='h'?0xf2c14e:c==='p'?0xb7c0d0:0xff6b5a,c==='d'?2.2:2.6,.9));POP.pts[c].frustumCulled=false;scene.add(POP.pts[c])}
  G.mine=new THREE.Group();scene.add(G.mine);
  G.minePts=new THREE.Points(new THREE.BufferGeometry(),pm(0xff7a4d,7));G.minePts.frustumCulled=false;scene.add(G.minePts);
  G.selPt=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(3),3)),pm(0xffffff,10));G.selPt.visible=false;G.selPt.frustumCulled=false;scene.add(G.selPt);
  G.selLine=new THREE.Line(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.75}));G.selLine.visible=false;G.selLine.frustumCulled=false;scene.add(G.selLine);
  G.labels=document.createElement('div');G.labels.className='gl-labels';wrap.appendChild(G.labels);

  // Etkileşim
  let down=null;
  eyeInput();nearInput(canvas);touchInit(canvas);
  canvas.addEventListener('pointerdown',e=>{down=e.isPrimary?[e.clientX,e.clientY]:null});canvas.addEventListener('pointercancel',()=>{down=null});
  canvas.addEventListener('pointerup',e=>{if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<(G.touch?14:5)&&!(G.touch&&touchTap(e))){const h=pick(e,G.touch?2.2:1);if(h)select(h);else if(!GL.sim&&!G.insp)select(null)}down=null});
  canvas.addEventListener('dblclick',e=>{if(G.touch)return;const h=pick(e);if(h){select(h);followSel()}});
  canvas.addEventListener('pointermove',e=>{if(e.buttons)return;G.hoverEv=e});
  canvas.addEventListener('pointerleave',()=>{G.hoverEv=null;$('#glTip').hidden=true});
  controls.addEventListener('start',()=>{if(!flyHeld())G.fly=null;inspFlyEnd();if(GL.sim)G.simAuto=false});
  wrap.addEventListener('click',globeClick);
  $('#glSearch').addEventListener('input',searchSuggest);$('#glSearch').addEventListener('focus',searchSuggest);$('.gl-search').addEventListener('focusout',e=>{if(!e.currentTarget.contains(e.relatedTarget))$('#glSug').hidden=true});
  $('#glSearch').addEventListener('keydown',e=>{if(e.key==='Enter'){const f=$('#glSug button');if(f)f.click()}if(e.key==='Escape'){e.target.value='';$('#glSug').hidden=true}});
  $('#glWarp').addEventListener('change',e=>{CLK.warp=+e.target.value});
  $('#glDate').addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();clockSet(true)}else if(e.key==='Escape')clockSet(false)});$('#glDate').addEventListener('blur',()=>clockSet(true));
  document.addEventListener('keydown',e=>{if(!wrap.classList.contains('full')){if(e.key==='Escape'&&G.sel&&!e.target.closest?.('input,select,textarea,dialog')&&!document.querySelector('dialog[open]'))select(null);return}if(e.key==='Escape'){if(GL.sim)return;if(G.kess)return kessEnd();if(G.eye)return eyeEnd(true);if(G.quake)return quakeAct('x');if(G.insp)return inspEnd(true);toggleFull(false)}if(e.key===' '&&!e.target.closest?.('input,select,button,textarea')){e.preventDefault();CLK.play=!CLK.play}});
  new ResizeObserver(()=>{G.lastW=0}).observe(wrap);
  canvas.addEventListener('webglcontextrestored',glRestored);
  try{new IntersectionObserver(es=>{G.visible=es[0].isIntersecting}).observe(wrap)}catch(e){}

  GL.ready=true;GL.lang=null;
  startWorker();
  CLK.last=performance.now();requestAnimationFrame(loop);
  if(LAST)globeSync(LAST);
  (window.requestIdleCallback||(f=>setTimeout(f,3000)))(()=>setTimeout(()=>{if(!MDL)mdlInit();mdlWarm()},1500),{timeout:8000}); // dokular önceden hazırlansın, ilk yaklaşmada takılmasın
}
/* Ekran kartı sıfırlanınca (uyku, sürücü yenilenmesi, bellek darlığı) Three.js geometrileri ve resimli dokuları kendisi geri yükler.
   Kopyası sayfada kalmayanlar kaybolur: belleği hemen bırakılan karo ve bulut görüntüleri ile karta çizilmiş dokular. Bunlar yeniden hazırlanır. */
function glRestored(){tilesReset();spaceRestore();mdlRestore()}
// Deniz buzu: saat tarihindeki iki komşu ayın dokusu ve kanalı; ay ortaları arasında doğrusal geçiş. Dosya gelmemişse 1×1 boş doku (kalıcı, yer tutucu değil)
// Çöl kazancı (bkz. tiles.js fine): dosya gelmemişse 1×1 nötr doku (kazanç 1)
function GAIN1(){const t=new THREE.DataTexture(new Uint8Array([153,153,153,255]),1,1);t.needsUpdate=true;t.userData.fixed=true;return t}
function ICE0(){const t=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1);t.needsUpdate=true;t.userData.fixed=true;return t}
function iceFrame(t,force){const d=new Date(t),y=d.getUTCFullYear(),m=d.getUTCMonth(),dm=new Date(Date.UTC(y,m+1,0)).getUTCDate(),x=m+(d.getUTCDate()-1+d.getUTCHours()/24)/dm-.5,a=Math.floor(x),f=x-a,u=G.earthMat.uniforms;
  if(!force&&a===G.iceM&&Math.abs(f-u.iceF.value)<1e-4)return;G.iceM=a;const z=G.ice0||(G.ice0=ICE0()),set=(T,S,C,k)=>{k=(k+12)%12;T.value=G.ice[k/3|0]||z;S.value=G.snow[k/3|0]||z;C.value.set(0,0,0);C.value.setComponent(k%3,1)}; // kanal seçimi buz ve kar için ortak; doku yoksa siyah (0)
  set(u.iceA,u.snA,u.iceCA,a);set(u.iceB,u.snB,u.iceCB,a+1);u.iceF.value=f}
function blankTex(){const c=document.createElement('canvas');c.width=c.height=2;c.getContext('2d').fillRect(0,0,2,2);return new THREE.CanvasTexture(c)}
function landTexture(){ // çevrimdışı yedek: kıyı verisinden boyanmış doku
  const W=2048,H=1024,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
  const sea=g.createLinearGradient(0,0,0,H);sea.addColorStop(0,'#0d2c52');sea.addColorStop(.5,'#1b4f86');sea.addColorStop(1,'#0d2c52');g.fillStyle=sea;g.fillRect(0,0,W,H);
  g.fillStyle='#4c7a4a';landPath(g,lo=>(lo+180)/360*W,la=>(90-la)/180*H);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.userData.fallback=true;return t; // fallback: Blue Marble henüz gelmedi (sınamalar bunu bekler)
}
function coastLines(){
  const p=[],r=RE*1.0006;
  LAND.forEach(poly=>poly.forEach(q=>{let prev=null;for(let i=0;i<=q.length;i+=2){const k=i%q.length,la=q[k+1]/10*D2R,lo=q[k]/10*D2R,x=r*Math.cos(la)*Math.cos(lo),y=r*Math.cos(la)*Math.sin(lo),z=r*Math.sin(la);
    if(prev)p.push(prev[0],prev[1],prev[2],x*KM,z*KM,-y*KM);prev=[x*KM,z*KM,-y*KM]}}));
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  return new THREE.LineSegments(g,edgeMat(0xffffff,.22));
}
/* Kıyı ve ülke sınırı çizgileri: gündüz okunur; gece yüzünde yer karanlık olduğundan aynı parlaklıkta göze batarlar, o yüzden alacakaranlıkla
   üçte bire söner. Saydamlık eski çizgi malzemesindeki gibi .opacity ile ayarlanır. */
function edgeMat(c,o){
  const u={c:{value:new THREE.Color(c)},op:{value:o},sun:G.earthMat.uniforms.sun},m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,
    vertexShader:`#include <common>
#include <logdepthbuf_pars_vertex>
uniform vec3 sun;varying float vL;void main(){vL=mix(.3,1.,smoothstep(-.12,.06,dot(normalize(mat3(modelMatrix)*position),sun)));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
#include <logdepthbuf_vertex>
}`,fragmentShader:`#include <logdepthbuf_pars_fragment>
uniform vec3 c;uniform float op;varying float vL;void main(){
#include <logdepthbuf_fragment>
gl_FragColor=vec4(c,op*vL);
#include <colorspace_fragment>
}`});
  Object.defineProperty(m,'opacity',{get:()=>u.op.value,set:v=>{u.op.value=v},configurable:true});return m}

/* ---------------- popülasyon: SGP4 worker ---------------- */
// Kütüphanenin sonundaki export{a as b} listesi nesneye çevrilir; betik worker'ın içine gömülebilir
const satInline=t=>{const m=/export\{([^{}]*)\};?[^{}]*$/.exec(t);return m?`const sat=(()=>{${t.slice(0,m.index)}\nreturn {${m[1].split(',').map(x=>{const[a,b]=x.trim().split(/\s+as\s+/);return (b||a)+':'+a}).join(',')}}})();`:null};
function startWorker(lib){
  const code=`${lib||`import * as sat from '${SAT_URL}';`}let R=[];
onmessage=e=>{const d=e.data;
 if(d.type==='load'){R=d.els.map(k=>{try{return sat.json2satrec(k)}catch(_){return null}});postMessage({type:'loaded',bad:R.filter(r=>!r).length,v:d.v});return}
 if(d.type==='prop'){const t=new Date(d.t),n=R.length,P=new Float32Array(n*3),V=new Float32Array(n*3);
  for(let i=0;i<n;i++){let pv=null;const r=R[i];if(r){try{pv=sat.propagate(r,t)}catch(_){}}
   if(pv&&pv.position&&typeof pv.position==='object'&&pv.velocity){P[3*i]=pv.position.x;P[3*i+1]=pv.position.y;P[3*i+2]=pv.position.z;V[3*i]=pv.velocity.x;V[3*i+1]=pv.velocity.y;V[3*i+2]=pv.velocity.z}else P[3*i]=NaN}
  postMessage({type:'pos',t:d.t,P,V,v:d.v},[P.buffer,V.buffer])}};`;
  try{const w=new Worker(URL.createObjectURL(new Blob([code],{type:'text/javascript'})),{type:'module'});
    w.onmessage=e=>{const d=e.data;if(d.v!==POP.v)return;if(d.type==='loaded'){POP.ok=true;POP.busy=false;requestProp()}else if(d.type==='pos'){POP.busy=false;setSamples(d.P,d.V,d.t)}};
    w.onerror=()=>{POP.worker=null;POP.ok=POP.busy=false;if(!lib)fetch(SAT_URL).then(r=>r.text()).then(t=>{const s=satInline(t);if(s){startWorker(s);POP.worker&&popLoad()}}).catch(()=>{})}; // çevrimdışı: worker kendi başına kütüphaneyi indiremez, sayfanın sakladığı kopya gömülür
    POP.worker=w}catch(e){POP.worker=null}
}
// Veri yenilenince seçili, takip edilen ve incelenen nesne NORAD numarasıyla yeni listede bulunur; bakış bozulmaz
function popKeep(){const hs=[...new Set([G.sel,G.follow,G.insp?.h,G.eye?.h])].filter(h=>h?.kind==='pop'),ids=hs.map(h=>POP.objs[h.i]?.id);popLoad();let lost=false;
  hs.forEach((h,k)=>{const i=ids[k]?POP.objs.findIndex(o=>o.id===ids[k]):-1;if(i<0)lost=true;h.i=i});if(!lost){G.selT=0;return}
  if(G.eye?.h.i===-1){eyeEnd();toast(L('Bu nesne yeni veride yok; uydunun gözünden bakış kapatıldı.','This object is not in the new data, so the satellite’s view was closed.'))}select(null)}
function popLoad(){ // TLE değiştiğinde
  const objs=tleAll();POP.objs=objs;POP.v++;POP.ok=false;POP.busy=false;
  const n=objs.length;POP.cls={};for(const c of POPC)POP.cls[c]=[];
  objs.forEach((o,i)=>POP.cls[popC(o)].push(i));
  for(const c of POPC){POP.geo[c].setAttribute('position',new THREE.BufferAttribute(new Float32Array(Math.max(1,POP.cls[c].length)*3),3));POP.geo[c].setDrawRange(0,POP.cls[c].length)}
  const P=new Float32Array(n*3),V=new Float32Array(n*3);objs.forEach((o,i)=>{const s=anaPV(o,CLK.t);P.set(s.slice(0,3),3*i);V.set(s.slice(3),3*i)});setSamples(P,V,CLK.t);
  if(POP.worker&&n){POP.busy=true;POP.worker.postMessage({type:'load',v:POP.v,els:objs.map(o=>omm({...o,k:oK(o)}))})}
}
function requestProp(){if(!POP.worker||!POP.ok||POP.busy||!POP.objs.length)return;POP.busy=true;POP.worker.postMessage({type:'prop',t:CLK.t+CLK.warp*120*(CLK.play?1:0),v:POP.v})}
function setSamples(P,V,t){ // p' = p cosθ + q sinθ, q = ĥ×p, θ = ω·dt (yörünge düzleminde dönüş)
  const n=P.length/3,Q=new Float32Array(n*3),W=new Float32Array(n);
  for(let i=0;i<n;i++){const x=P[3*i],y=P[3*i+1],z=P[3*i+2],vx=V[3*i],vy=V[3*i+1],vz=V[3*i+2];if(!(x===x)){W[i]=NaN;continue}
    const hx=y*vz-z*vy,hy=z*vx-x*vz,hz=x*vy-y*vx,h=Math.hypot(hx,hy,hz),r2=x*x+y*y+z*z;W[i]=h/r2;Q[3*i]=(hy*z-hz*y)/h;Q[3*i+1]=(hz*x-hx*z)/h;Q[3*i+2]=(hx*y-hy*x)/h}
  POP.P=P;POP.Q=Q;POP.W=W;POP.tw=t;
}
function popFrame(){
  if(!POP.P||!POP.objs.length)return;
  const dt=(CLK.t-POP.tw)/1000,{P,Q,W}=POP,vis=POPC.reduce((m,c,k)=>m|(POP.pts[c].visible?1<<k:0),0);
  if(Math.abs(CLK.t-POP.tw)>Math.max(1500,Math.min(CLK.warp*400,240e3)))requestProp();
  if(CLK.t===POP.ft&&P===POP.fp&&vis===POP.fv)return; // saat durmuşsa konumlar aynıdır: yeniden hesaplanmaz
  POP.ft=CLK.t;POP.fp=P;POP.fv=vis;
  for(const c of POPC){const idx=POP.cls[c],arr=POP.geo[c].attributes.position.array;if(!POP.pts[c].visible)continue;
    for(let j=0;j<idx.length;j++){const i=idx[j],w=W[i];if(!(w===w)){arr[3*j]=arr[3*j+1]=arr[3*j+2]=1e5;continue}
      const a=w*dt,ca=Math.cos(a),sa=Math.sin(a),x=P[3*i]*ca+Q[3*i]*sa,y=P[3*i+1]*ca+Q[3*i+1]*sa,z=P[3*i+2]*ca+Q[3*i+2]*sa;
      arr[3*j]=x*KM;arr[3*j+1]=z*KM;arr[3*j+2]=-y*KM}
    POP.geo[c].attributes.position.needsUpdate=true}
}
function popPos(i){const w=POP.W[i];if(!(w===w)||w==null)return null;const a=w*(CLK.t-POP.tw)/1000,ca=Math.cos(a),sa=Math.sin(a),{P,Q}=POP;return [P[3*i]*ca+Q[3*i]*sa,P[3*i+1]*ca+Q[3*i+1]*sa,P[3*i+2]*ca+Q[3*i+2]*sa]}

/* Sahneden çıkan nesnelerin ekran kartı belleğini bırakır (paylaşılan malzemeler hariç) */
function disposeTree(g){g.traverse(o=>{o.geometry?.dispose?.();if(o.isInstancedMesh)o.dispose();(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{if(m&&!m.userData?.shared){m.map?.dispose?.();m.dispose?.()}})})}

/* ---------------- kendi takımuydumuz ---------------- */
// Tasarlanan uyduların başlangıç anı sabittir (ekinoks, Görüntüleme hesabıyla aynı): aynı proje her açılışta aynı yerde ve aynı sonuçla çalışır
const MINE_T0=Date.UTC(2026,2,20),MINE_N=600;
function mineSats(R){ // takımuydunun dizilişi; afet senaryosu da aynı tanımı kullanır
  const planes=R.count>1?clamp(R.eng?R.eng.con.planes:1,1,R.count):1,big=R.count>MINE_N,nP=big?Math.min(planes,MINE_N):planes,spp=big?Math.min(Math.ceil(R.count/planes),Math.floor(MINE_N/nP)):Math.ceil(R.count/planes),n=Math.min(R.count,MINE_N),half=R.inc>80&&R.inc<100?2:1,rn=raan0(S,R),out=[]; // büyük filoda her düzlemden eşit örnek alınır
  for(let j=0,p=0;j<nP;j++,p=Math.floor(j*planes/nP))for(let s=0;s<spp&&out.length<n;s++)out.push({raan:(rn+p*360/planes/half)*D2R,u0:(s/spp*2*Math.PI)+p*.37,p});return {planes,half,sats:out}}
function mineBuild(R){
  disposeTree(G.mine);G.mine.clear();const {planes,half,sats}=mineSats(R),a=RE+R.h;
  G.mineDef={a,e:R.o.e,inc:R.inc,t0:GL.t0??=MINE_T0,sats:sats.map((s,i)=>({...s,name:`${S.m.name||L('Uydu','Sat')}-${i+1}`}))};
  for(let p=0;p<planes;p++){const raan=(raan0(S,R)+p*360/planes/half)*D2R,pts=[];
    for(let k=0;k<=180;k++){const q=ellPV(a,R.o.e,R.inc,raan,k/180*2*Math.PI,GL.t0,GL.t0);toS(q[0],q[1],q[2],G.tmp);pts.push(G.tmp.clone())}
    if(p<16)G.mine.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0xff7a4d,transparent:true,opacity:p?.45:.9})))}
  G.minePts.geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(G.mineDef.sats.length*3),3));
}
function minePos(s,t){const d=G.mineDef;return ellPV(d.a,d.e,d.inc,s.raan,s.u0,t,d.t0)}
function mineFrame(){if(!G.mineDef)return;const d=G.mineDef;G.mine.rotation.y=-1.5*J2*(RE/d.a/(1-d.e*d.e))**2*Math.sqrt(MU/d.a**3)*Math.cos(d.inc*D2R)*(CLK.t-d.t0)/1000%(2*Math.PI); // çizgiler uydularla birlikte kayar (J2)
  const arr=G.minePts.geometry.attributes.position.array;G.mineDef.sats.forEach((s,i)=>{const q=minePos(s,CLK.t);arr[3*i]=q[0]*KM;arr[3*i+1]=q[2]*KM;arr[3*i+2]=-q[1]*KM});G.minePts.geometry.attributes.position.needsUpdate=true}
function stationsBuild(){disposeTree(G.stations);G.stations.clear();const r=RE*1.002,m=new THREE.PointsMaterial({color:0xffffff,size:6,sizeAttenuation:false}),p=[];
  Object.keys(ST).filter(k=>S.eng.st[k]).forEach(k=>{const la=ST[k][1]*D2R,lo=ST[k][2]*D2R;p.push(r*Math.cos(la)*Math.cos(lo)*KM,r*Math.sin(la)*KM,-r*Math.cos(la)*Math.sin(lo)*KM)});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));G.stations.add(new THREE.Points(g,m))}

/* ---------------- seçim, arama, takip ---------------- */
function objPos(h,t=CLK.t){ // h: {kind:'pop',i} | {kind:'mine',i}
  if(h.kind==='mine'){const s=G.mineDef.sats[h.i];return s?minePos(s,t):null}
  if(h.kind==='pop'){if(t===CLK.t&&POP.P)return popPos(h.i);return anaPV(POP.objs[h.i],t).slice(0,3)}
  return null}
function pick(e,tol=1){
  const rect=G.canvas.getBoundingClientRect(),mx=e.clientX-rect.left,my=e.clientY-rect.top,W=rect.width,H=rect.height;if(G.insp)return null;
  const nh=!GL.sim&&!G.kess&&nearPick(mx,my);if(nh)return nh;
  G.proj.multiplyMatrices(G.camera.projectionMatrix,G.camera.matrixWorldInverse);const m=G.proj.elements,C=G.camera.position,cand=[];
  const test=(x,y,z,h,rad)=>{const w=m[3]*x+m[7]*y+m[11]*z+m[15];if(w<=0)return;const px=((m[0]*x+m[4]*y+m[8]*z+m[12])/w+1)/2*W,py=(1-(m[1]*x+m[5]*y+m[9]*z+m[13])/w)/2*H,d=Math.hypot(px-mx,py-my);if(d<rad*tol)cand.push([d,h,x,y,z])};
  if(LAY.mine&&G.mineDef)G.mineDef.sats.forEach((s,i)=>{const q=minePos(s,CLK.t);test(q[0]*KM,q[2]*KM,-q[1]*KM,{kind:'mine',i},12)});
  for(const c of POPC){if(!POP.pts[c].visible)continue;const idx=POP.cls[c]||[],arr=POP.geo[c].attributes.position.array;for(let j=0;j<idx.length;j++)test(arr[3*j],arr[3*j+1],arr[3*j+2],{kind:'pop',i:idx[j]},9)}
  cand.sort((a,b)=>a[0]-b[0]);
  for(const [,h,x,y,z] of cand.slice(0,200)){ // Dünya'nın arkasında kalanı atla
    const dx=x-C.x,dy=y-C.y,dz=z-C.z,t=clamp(-(C.x*dx+C.y*dy+C.z*dz)/(dx*dx+dy*dy+dz*dz),0,1);if(Math.hypot(C.x+t*dx,C.y+t*dy,C.z+t*dz)>RE*KM*.999)return h}
  return null}
function hInfo(h){
  if(h.kind==='mine'){const s=G.mineDef.sats[h.i];return {name:s.name,sub:`${Math.round(G.mineDef.a-RE)} km · ${fmt(G.mineDef.inc,1)}° · ${L('sizin tasarımınız','your design')}`,mine:true}}
  const o=POP.objs[h.i],cn={a:L('uydu','payload'),p:L('roket gövdesi','rocket body'),d:L('enkaz','debris')}[o.cls];
  return {name:o.n,sub:`NORAD ${o.id||'–'} · ${cn} · ${fmt(o.per,0)}–${fmt(o.apo,0)} km · ${fmt(o.inc,1)}°`,o}}
function select(h){
  if(G.insp)inspEnd();G.sel=h;G.selLine.visible=G.selPt.visible=!!h;const box=$('#glInfo');if(!h){box.hidden=true;if(!GL.sim)G.follow=null;return}
  const I=hInfo(h);selLine(h,I);
  const near=I.o&&LAST?.near?.find(c=>c.o===I.o);
  box.innerHTML=`<b>${esc(I.name)}</b><small>${esc(I.sub)}</small>${near?`<small>${L('Yörüngenize uzaklık','Distance to your orbit')}: ${fmt(near.d,0)} km · Δi ${fmt(near.di,1)}°</small>`:''}
   <div class="row" style="margin-top:6px;gap:6px"><button class="gl-b" data-gl="follow">${L('Takip et','Follow')}</button>${I.o&&!I.o.hi?`<button class="gl-b pri" data-gl="sim">${L('Çarpışmayı simüle et','Simulate collision')}</button>`:''}<button class="gl-b" data-gl="insp">${L('Yakından incele','Inspect')}</button><button class="gl-b" data-gl="eye">${L('Uydunun gözünden','Satellite’s view')}</button>${I.o&&!I.o.hi?`<button class="gl-b" data-gl="pass">${L('Ne zaman geçer?','When does it pass?')}</button>`:''}<button class="gl-b" data-gl="close" aria-label="${L('Kapat','Close')}">✕</button></div>`;
  box.hidden=false;
}
function selLine(h,I){ // seçili nesnenin yörüngesi: bir periyot boyunca SGP4 (yoksa dairesel)
  G.selT=CLK.t;const pts=[],T=I.o?86400/I.o.mm*1000:2*Math.PI*Math.sqrt(G.mineDef.a**3/MU)*1000;let rec=null;
  if(I.o&&window.satellite){try{rec=satellite.json2satrec(omm({...I.o,k:oK(I.o)}))}catch(e){}}
  for(let k=0;k<=200;k++){const t=CLK.t+k/200*T;let q=null;if(rec){try{const pv=satellite.propagate(rec,new Date(t));if(pv&&pv.position&&typeof pv.position==='object')q=[pv.position.x,pv.position.y,pv.position.z]}catch(e){}}
    q=q||objPos(h,t);if(q)pts.push(toS(q[0],q[1],q[2]))}
  G.selLine.geometry.dispose();G.selLine.geometry=new THREE.BufferGeometry().setFromPoints(pts);G.selLine.material.color.set(I.mine?0xff7a4d:0xffffff);
}
function followSel(){if(G.insp)return inspEnd(true);if(!G.sel)return;G.follow=G.sel;G.grab=false;const q=objPos(G.sel);if(!q)return;const p=toS(q[0],q[1],q[2]);
  const back=p.clone().normalize().multiplyScalar(.11).add(p.clone().cross(new THREE.Vector3(0,1,0)).normalize().multiplyScalar(.09));
  flyTo(p,p.clone().add(back));G.controls.minDistance=.0003}
function flyTo(target,camPos,ms=1100){G.fly={t0:performance.now(),ms,fromT:G.controls.target.clone(),toT:target.clone(),fromC:G.camera.position.clone(),toC:camPos.clone()}}
function homeView(){if(G.insp)inspEnd();G.follow=null;G.controls.minDistance=FREE_MIN;flyTo(new THREE.Vector3(),fitV(14,9,16))}
const litSat=()=>{const s=G.earthMat.uniforms.sun.value;let b=0,m=-2;G.mineDef.sats.forEach((x,i)=>{const d=toS(...minePos(x,CLK.t)).normalize().dot(s);if(d>m){m=d;b=i}});return {kind:'mine',i:b}}; // gündüz tarafındaki uydu
function mineView(){if(!G.mineDef)return;select({kind:'mine',i:0});followSel()}
const fold=s=>s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i'); // "türksat" → TURKSAT, "İMECE" → IMECE
function searchSuggest(){
  const q=fold($('#glSearch').value.trim()),box=$('#glSug');if(q.length<2){const f=q?[]:famousList();box.innerHTML=`<b>${L('Öne çıkanlar','Highlights')}</b><div class="fam">${f.map(([i,n])=>`<button data-gk="pop" data-gi="${i}" data-ins="1" title="${esc(POP.objs[i].n)}">${esc(n)}</button>`).join('')}</div>`;box.hidden=!f.length;return}
  const res=[];if(G.mineDef&&fold(S.m.name||'').includes(q))res.push(['mine',0,G.mineDef.sats[0].name]);
  for(let i=0;i<POP.objs.length&&res.length<8;i++){const o=POP.objs[i];if(fold(o.n).includes(q)||o.id===q)res.push(['pop',i,`${o.n} · ${fmt(o.alt,0)} km`])}
  box.innerHTML=res.length?res.map(([k,i,n])=>`<button data-gk="${k}" data-gi="${i}">${esc(n)}</button>`).join(''):`<span>${L('Bulunamadı','No match')}</span>`;box.hidden=false;
}
function globeClick(e){
  const b=e.target.closest('button,[data-gk]');if(!b)return;
  // Düğmeyi yeniden çizen eylemlerden sonra klavye odağı aynı düğmeye döner
  const fk=b.dataset.gl;if(fk&&document.activeElement===b)queueMicrotask(()=>{if(!b.isConnected)G.wrap.querySelector(`[data-gl="${fk}"]`)?.focus({preventScroll:true})});
  if(b.dataset.gk){select({kind:b.dataset.gk,i:+b.dataset.gi});followSel();$('#glSug').hidden=true;$('#glSearch').value='';if(b.dataset.ins)inspStart();return}
  const a=b.dataset.gl;
  if(a==='follow')followSel();else if(a==='eye')eyeStart(G.sel);else if(a&&a.startsWith('e:'))eyeAct(a.slice(2));else if(a&&a.startsWith('q:'))quakeAct(a.slice(2));else if(a==='insp'){G.insp?inspEnd(true):inspStart()}else if(a==='pass')passFromGlobe(POP.objs[G.sel.i]);else if(a==='close')select(null);else if(a==='sim'&&G.sel?.kind==='pop')conjStartFromGlobe(POP.objs[G.sel.i]);
  else if(a==='hl:')hlSet('');else if(a&&a.startsWith('lay:')){LAY[a.slice(4)]=!LAY[a.slice(4)];applyLayers();layersUI()}
  else if(a&&a.startsWith('i:'))inspAct(a.slice(2));
  else if(a&&GL.sim)simAction(a);
  switch(b.id){case 'glFull':toggleFull();break;case 'glLayersBtn':$('#glLayers').hidden=!$('#glLayers').hidden;b.setAttribute('aria-expanded',!$('#glLayers').hidden);layersUI();break;
    case 'glNow':if(!GL.sim&&!G.kess){CLK.t=Date.now();CLK.live=CLK.play=true;CLK.warp=1;$('#glWarp').value='1';requestProp()}break;case 'glClock':clockOpen();break;case 'glPlay':CLK.play=!CLK.play;break;case 'glHome':homeView();break;case 'glMine':mineView();break}
}
/* Küre saatini elle ayarlama: saate basınca kutu açılır (UTC). Konumlar yörünge kaydından uzaklaştıkça bozulur;
   bu yüzden seçim verinin tarihinden en çok 60 gün uzağa gider, 14 günden sonrası için uyarı çıkar. */
const CLK_MAX=60*864e5,clockFix=(v,ep)=>{if(!v)return null;const t=Date.parse(v+(/:\d\d:\d\d/.test(v)?'':':00')+'Z');return isFinite(t)?clamp(t,ep-CLK_MAX,ep+CLK_MAX):null};
function clockOpen(){if(GL.sim||G.kess)return;const d=$('#glDate');d.value=d.dataset.v=new Date(CLK.t).toISOString().slice(0,19);d.hidden=false;$('#glClock').hidden=true;d.focus()}
function clockSet(ok){const d=$('#glDate');if(d.hidden)return;const f=document.activeElement===d;d.hidden=true;$('#glClock').hidden=false;if(f)$('#glClock').focus({preventScroll:true});if(!ok||d.value===d.dataset.v||GL.sim||G.kess)return;const ep=TLE?TLE.epMed:Date.now(),t=clockFix(d.value,ep);if(t==null)return;
  CLK.t=t;CLK.live=false;CLK.warp=1;$('#glWarp').value='1';requestProp();if(Math.abs(t-ep)>14*864e5)toast(L('Takip verisinin tarihinden iki haftadan uzak bir an seçtiniz; konumlar yalnız yaklaşıktır.','This moment is more than two weeks from the tracking data; positions are only approximate.'))}
function layersUI(){const n={a:L('Uydular','Payloads'),h:L('Yüksek yörünge (GPS, TÜRKSAT…)','High orbit (GPS, GEO…)'),p:L('Roket gövdeleri','Rocket bodies'),d:L('Enkaz','Debris'),mine:L('Sizin yörüngeniz','Your orbit'),st:L('Yer istasyonları','Ground stations'),coast:L('Kıyı çizgileri','Coastlines'),bord:L('Ülke sınırları','Country borders'),cloud:L('Bulutlar','Clouds')+cloudNote(),aur:L('Kutup ışıkları','Aurora')+aurNote(),cons:L('Takımyıldızlar','Constellations')};
  $('#glLayers').innerHTML=Object.keys(n).map(k=>`<button class="gl-chk ${LAY[k]?'on':''}" data-gl="lay:${k}" aria-pressed="${!!LAY[k]}"><i></i>${n[k]}</button>`).join('')+hlSelect()}
function applyLayers(){const s=GL.sim,k=G.kess;for(const c of POPC)POP.pts[c].visible=LAY[c]&&!(s&&s.P.ev&&!s.P.ev.now)&&!(k&&(k.all||c==='d'));G.mine.visible=G.minePts.visible=LAY.mine&&!s&&!k?.all;G.stations.visible=LAY.st;G.coast.visible=LAY.coast}
// Yan panel position:sticky olduğu için kendi katman bağlamını oluşturur; tam ekranda küre <body>'ye taşınır ki skor şeridinin üstünde kalsın.
function toggleFull(on){const w=G.wrap,f=on??!w.classList.contains('full');if(f&&w.parentElement!==document.body)document.body.appendChild(w);else if(!f&&w.parentElement!==$('#orbit3d'))$('#orbit3d').appendChild(w);w.classList.toggle('full',f);document.body.classList.toggle('gl-lock',f);fullBtn();G.lastW=0}
function fullBtn(){const f=G.wrap.classList.contains('full');$('#glFull').textContent=f?'✕':COARSE?'⛶ '+L('Tam ekran','Full screen'):'⛶';$('#glFull').title=f?L('Tam ekrandan çık','Exit full screen'):L('Tam ekran','Full screen');$('#glFull').setAttribute('aria-label',$('#glFull').title)}

/* ---------------- ana döngü ---------------- */
function loop(now){
  requestAnimationFrame(loop);
  const dtr=Math.min(.25,(now-CLK.last)/1000);CLK.last=now;
  if(!G.visible&&!G.wrap.classList.contains('full'))return;
  let warp=CLK.warp;if(GL.sim)warp=simWarp(warp);
  if(!CLK.play||warp!==1||GL.sim||G.kess)CLK.live=false;
  if(CLK.live)CLK.t=Date.now();else if(CLK.play)CLK.t+=dtr*1000*warp;
  // boyut
  const W=G.wrap.clientWidth,H=G.wrap.clientHeight;if(W!==G.lastW||H!==G.lastH){G.lastW=W;G.lastH=H;G.renderer.setSize(W,H,false);G.camera.aspect=W/Math.max(1,H);G.camera.updateProjectionMatrix();fitResize();
    const k=Math.max(.72,Math.min(1,Math.min(W,H*1.4)/900));for(const c of POPC){const m=POP.pts[c]&&POP.pts[c].material;if(m)m.size=(c==='d'?2.2:2.6)*k}if(G.minePts)G.minePts.material.size=7*Math.max(.7,k)}
  // simülasyonda bilgi paneli solda durur: sahnenin merkezi biraz sağa kaydırılır (video kaydında değil)
  const off=GL.sim&&!REC.on&&W>900?-Math.round(W*.11):0;const offY=SHOW.on&&!SHOW.list[SHOW.i]?.end?Math.round(H*.1):G.insp?.side&&W<600?-Math.round(H*.2):0; // sunumda altyazı altta: sahne yukarı kayar; telefonda karşılaştırma, bilgi kutusunun altına iner
  if(off!==G.off||offY!==G.offY||W!==G.offW||H!==G.offH){G.off=off;G.offY=offY;G.offW=W;G.offH=H;off||offY?G.camera.setViewOffset(W,H,off,offY,W,H):G.camera.clearViewOffset()}
  if(DP.on)return deepFrame(dtr);
  if(G.quake)quakeFrame(dtr);
  // Dünya dönüşü ve Güneş
  G.earth.rotation.y=gmstAt(CLK.t);const s=sunEci(CLK.t),sv=toS(s[0],s[1],s[2]).normalize();
  G.earthMat.uniforms.sun.value.copy(sv);iceFrame(CLK.t);G.atmo.material.uniforms.sun.value.copy(sv);G.sunLight.position.copy(sv).multiplyScalar(100);G.sunLight.target.position.set(0,0,0);G.sunLight.target.updateMatrixWorld();G.earthLight.position.copy(G.controls.target).multiplyScalar(-1);G.earthLight.intensity=.75*clamp(.35+G.controls.target.clone().normalize().dot(sv),0,1);
  G.camLight.position.copy(G.camera.position).sub(G.controls.target);G.camLight.intensity=GL.sim||G.kess?0:1.1; // gölgedeki yüzü de seçilsin
  spaceFrame(now,sv);popFrame();hlFrame();mineFrame();linksFrame(now);
  if(G.kess)kessFrame(dtr);else if(GL.sim)simFrame(dtr);else if(G.insp)inspFrame(dtr);
  // seçili nesne ve takip
  if(G.sel&&Math.abs(CLK.t-G.selT)>Math.max(20e3,CLK.warp*1500))selLine(G.sel,hInfo(G.sel));
  if(G.sel){const q=objPos(G.sel);if(q){toS(q[0],q[1],q[2],G.tmp);G.selPt.geometry.attributes.position.array.set([G.tmp.x,G.tmp.y,G.tmp.z]);G.selPt.geometry.attributes.position.needsUpdate=true}}
  if(G.follow&&!G.fly&&!G.insp?.fly){const q=objPos(G.follow);if(q){const p=toS(q[0],q[1],q[2]);if(G.insp?.side)p.add(inspCtr());const d=p.clone().sub(G.controls.target);G.controls.target.add(d);G.camera.position.add(d)}}
  if(G.fly&&G.follow&&!GL.sim){const q=objPos(G.follow);if(q){const d=toS(...q).sub(G.fly.toT);G.fly.toT.add(d);G.fly.toC.add(d)}} // uçuş sürerken uydu da ilerler
  if(G.fly){const k=clamp((now-G.fly.t0)/G.fly.ms,0,1),e=k<.5?2*k*k:1-(-2*k+2)**2/2;G.controls.target.lerpVectors(G.fly.fromT,G.fly.toT,e);G.camera.position.lerpVectors(G.fly.fromC,G.fly.toC,e);if(k>=1)G.fly=null}
  // yüzeye yaklaştıkça döndürme yavaşlar (yere yakın sürüklemede yer imleçle gitsin, kaçmasın); kamera Dünya'nın içine giremez
  const alt=G.camera.position.length()-RE*KM;G.controls.rotateSpeed=G.follow||GL.sim?.5:clamp(alt/RE/KM*1.2,.003,.6);
  // takipte imlece değil nesneye yaklaşılır; uzaktayken tekerlek hızlı, yakında ince.
  // Serbest bakışta tekerlek uzaklığı (hedefe) ölçekler; yere yakınken bir çentik yüzlerce km demekti ve kamera yere çarpıyordu.
  // Yakında bir çentik yüksekliğin ~%22'sidir (dokuz çentikte on kat), uzakta eskisi gibi 1,15.
  wheelSpeed();
  touchFrame(dtr);G.controls.update();
  const cr=G.camera.position.length(),minR=RE*KM+GROUND;if(cr<minR)G.camera.position.multiplyScalar(minR/cr);
  if(G.eye)eyeFrame();footFrame();
  if(G.hoverEv&&!G.eye){const h=pick(G.hoverEv),tip=$('#glTip');if(h){const I=hInfo(h),r=G.canvas.getBoundingClientRect();tip.innerHTML=`<b>${esc(I.name)}</b><br>${esc(I.sub)}`;tip.style.left=(G.hoverEv.clientX-r.left+12)+'px';tip.style.top=(G.hoverEv.clientY-r.top+12)+'px';tip.hidden=false;G.canvas.style.cursor='pointer'}else{tip.hidden=true;G.canvas.style.cursor=''}G.hoverEv=null}
  {const c=new Date(CLK.t).toISOString().replace('T',' ').slice(0,19)+' UTC'+(Math.abs(CLK.t-Date.now())>5e3?' *':''),p=CLK.play?'❚❚':'▶'; // yazı değişmedikçe sayfaya dokunulmaz: her karede yeniden yerleşim hesaplanmasın
    if(c!==G.clkTxt)$('#glClock').textContent=G.clkTxt=c;if(p!==G.playTxt)$('#glPlay').textContent=G.playTxt=p}
  if(GL.sim)simLabels();
  tilesFrame(now);mdlFrame();G.renderer.render(G.scene,G.camera);if(INSP.shot)inspShot();
  if(REC.on)recFrame();
}

/* ---------------- update() ile eşitleme ---------------- */
let glKey='',glPopV=-1;
function globeSync(R){
  if(!GL.ready)return;
  if(GL.lang!==S.lang){GL.lang=S.lang;const sq=$('#glSearch');sq.placeholder=L('Nesne ara: ad ya da NORAD','Search: name or NORAD');sq.setAttribute('aria-label',sq.placeholder);$('#glWarp').setAttribute('aria-label',L('Zaman hızı','Time speed'));$('#glPlay').setAttribute('aria-label',L('Duraklat / sürdür','Pause / resume'));$('#glNow').textContent=L('Şimdi','Now');$('#glClock').title=L('Tarih ve saat seç (UTC)','Choose a date and time (UTC)');$('#glDate').setAttribute('aria-label',$('#glClock').title);$('#glHome').textContent=L('Sıfırla','Reset');$('#glMine').textContent=L('Uydum','My sat');
    G.canvas.setAttribute('aria-label',L('3B küre. Ok tuşları döndürür, artı ve eksi yaklaştırır, 0 genel görünüme döner, Enter ortadaki nesneyi seçer.','3D globe. Arrow keys turn it, plus and minus zoom, 0 returns to the overview, Enter selects the object in the centre.'));fullBtn();$$('.gl-zoom button').forEach(b=>b.setAttribute('aria-label',+b.dataset.z>0?L('Yaklaş','Zoom in'):L('Uzaklaş','Zoom out')));$('#glLayersBtn').title=L('Katmanlar','Layers');$('#glLayersBtn').setAttribute('aria-label',L('Katmanlar','Layers'));layersUI()}
  if(glPopV!==tleV){glPopV=tleV;popKeep()}
  const key=[R.h,R.o.e,R.inc,R.count,S.eng.planes,S.eng.ltan,S.eng.isl,S.eng.elev,S.m.name,Object.keys(ST).filter(k=>S.eng.st[k]).join(',')].join('|');
  if(key!==glKey){glKey=key;mineBuild(R);linksBuild(R);stationsBuild();applyLayers();const gone=h=>h?.kind==='mine'&&h.i>=G.mineDef.sats.length;if(gone(G.follow))G.follow=null;if(gone(G.sel)||gone(G.insp?.h))select(null)}
  if(COARSE)$('#orbitLede').textContent=L('Yana kaydırınca döner, iki parmakla yaklaşırsınız. Rahat gezmek için tam ekranı açın; bir nesneye dokununca bilgisi çıkar.','Swipe sideways to rotate, pinch to zoom. Open full screen to explore freely; tap an object for details.')+' '+(TLE?L(`${fmt(tleAll().length,0)} nesne ${tleSrc()}.`,Tx`${fmt(tleAll().length,0)} objects ${tleSrc(1)}.`):L('Gerçek nesneler için Risk adımında takip verisini açın.','Turn on tracking data in the Risk step for real objects.'));
  else $('#orbitLede').textContent=TLE?L(`Sürükleyerek döndürün, tekerlekle imlecin olduğu yere yaklaşın. Bir nesneye tıklayın; çift tıklarsanız takip edilir. ${fmt(tleAll().length,0)} nesne ${tleSrc()}, SGP4 ile gerçek zamanlı yayılıyor.`,Tx`Drag to rotate, scroll to zoom where the cursor points. Click an object; double-click to follow it. ${fmt(tleAll().length,0)} objects ${tleSrc(1)}, propagated in real time with SGP4.`)
    :L('Sürükleyerek döndürün, tekerlekle yaklaşın. Gerçek nesneler için Risk adımında takip verisini açın.','Drag to rotate, scroll to zoom. Turn on tracking data in the Risk step for real objects.');
  $('#legend').innerHTML=[['#4dbccb',L('Uydu','Payload')],['#b7c0d0',L('Roket gövdesi','Rocket body')],['#ff6b5a',L('Enkaz','Debris')],['#f2c14e',L('Yüksek yörünge','High orbit')],['#ff7a4d',S.m.name||L('Sizin yörüngeniz','Your orbit')],...(LNK.on?[['#7be0d6',L('Uydular arası bağlantı','Inter-satellite links')],['#ffd166',L('Verinin yere iniş yolu','Data path to the ground')]]:[])].map(([c,n])=>`<span><i style="background:${c}"></i>${esc(n)}</span>`).join('');
}
// Dar ekranda küre sayfanın altındadır: açılışı bekletmesin diye görünmeye yaklaşınca ya da sayfa boştayken kurulur
// yavaş bağlantı: kütüphaneler 15 sn'den geç geldiyse yedek görünüm, küre gerçekten kurulana dek (telefonda görünür olunca) çizilmeye devam eder
const glStart=()=>{if(GL.failed&&!GL.nogl)GL.failed=GL.late=false;globeInit()};
addEventListener('libs-ready',()=>{
  if(!innerWidth||innerWidth>1020)return glStart();let io,done=false;const go=()=>{if(done)return;done=true;io?.disconnect();glStart()};try{io=new IntersectionObserver(e=>{if(e[0].isIntersecting)go()},{rootMargin:'500px'});io.observe($('#side'))}catch(e){return go()}
  SPLASH.done.then(()=>setTimeout(()=>window.requestIdleCallback?requestIdleCallback(go,{timeout:4000}):go(),1200))});
addEventListener('libs-failed',e=>{GL.failed=true;GL.late=!!e.detail?.slow;if(LAST)plotOrbit(LAST)}); // late: hâlâ bekleniyor, yedek görünümde not çıkar
