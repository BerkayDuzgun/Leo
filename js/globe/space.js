'use strict';
/* Uzay arka planı ve Dünya'nın canlı katmanları. Hepsi sade tutulur: uydular ve yörüngeler önde kalmalı.
   Gerçek olanlar: 5044 yıldızın yeri, parlaklığı ve rengi (Hipparcos), Güneş ve Ay'ın o anki yönü, Ay'ın uzaklığı ve boyu, bulutlar (NASA VIIRS, son tam gün).
   Temsilî olanlar: Samanyolu'nun dokusu ve kutup ışıkları (yeri manyetik kutba göre doğru, biçimi değil).
   Veri js/data/stars.js içindedir (tools/gokyuzu.mjs üretir). */
const SPC={cloud:null,day:'',t0:0},SPC_NOISE=`float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=0.,w=.5;for(int i=0;i<5;i++){a+=w*vn(p);p=p*2.03+17.1;w*=.5;}return a;}`;
const MOON_TEX='https://cdn.jsdelivr.net/gh/mrdoob/three.js@r170/examples/textures/planets/moon_1024.jpg';
const skyDir=(lo,la,r)=>{const a=lo*D2R,b=la*D2R;return [r*Math.cos(b)*Math.cos(a),r*Math.sin(b),-r*Math.cos(b)*Math.sin(a)]}; // sağ açıklık/dik açıklık → sahne
const DEPTH_V='#include <logdepthbuf_pars_vertex>',DEPTH_F='#include <logdepthbuf_pars_fragment>';

function starField(){
  const b=atob(SKY_DATA.s),n=b.length/6,P=new Float32Array(n*3),C=new Float32Array(n*3),Z=new Float32Array(n),i16=k=>{const v=b.charCodeAt(k)|b.charCodeAt(k+1)<<8;return v>32767?v-65536:v},i8=k=>{const v=b.charCodeAt(k);return v>127?v-256:v};
  for(let i=0;i<n;i++){const k=i*6,m=i8(k+4)/20,c=clamp(i8(k+5)/50,-.3,1.8);P.set(skyDir(i16(k)/80,i16(k+2)/80,1800),3*i);Z[i]=clamp(4.6-.72*m,1.15,5.6);
    const a=clamp(1.12-.15*m,.22,1),w=c<.4?(c+.3)/.7:1,q=c>.4?(c-.4)/1.4:0;C.set([a*(.68+.32*w),a*(.8+.18*w-.28*q),a*(1-.55*q)],3*i)} // mavi → beyaz → turuncu
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('sz',new THREE.BufferAttribute(Z,1));
  return new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{px:{value:G.renderer.getPixelRatio()},ex:{value:1}},
    vertexShader:`#include <common>
${DEPTH_V}
attribute float sz;attribute vec3 color;uniform float px;varying vec3 vC;void main(){vC=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=sz*px;
#include <logdepthbuf_vertex>
}`,fragmentShader:`${DEPTH_F}
uniform float ex;varying vec3 vC;void main(){
#include <logdepthbuf_fragment>
float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*ex*smoothstep(1.,.15,r),1.);}`}))}

function milkyTex(){ // bir kez küçük bir dokuya çizilir, sonra yalnız okunur
  const rt=new THREE.WebGLRenderTarget(1024,512,{type:THREE.HalfFloatType,depthBuffer:false}),q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({depthTest:false,depthWrite:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 u;${SPC_NOISE}
float n3(vec3 p,float s){vec3 w=abs(p);w/=w.x+w.y+w.z;return fbm(p.yz*s)*w.x+fbm(p.zx*s+9.)*w.y+fbm(p.xy*s+23.)*w.z;}
void main(){float a=u.x*6.2831853+3.14159265,d=(u.y-.5)*3.14159265;vec3 p=vec3(cos(d)*cos(a),cos(d)*sin(a),sin(d));
float sb=dot(p,vec3(-.8676,-.1981,.4560)),cl=dot(p,vec3(-.0549,-.8734,-.4838)); // gökada kutbu ve merkezi
float n=n3(p,3.2),f=n3(p,9.),w=.13+.07*smoothstep(.2,1.,cl),b=exp(-pow((sb+(n-.5)*.09)/w,2.));
float rift=smoothstep(.1,.0,abs(sb-.012+(f-.5)*.1))*smoothstep(-.1,.75,cl)*smoothstep(.36,.6,n);
float g=b*(.4+.75*smoothstep(-.3,1.,cl))*(.35+1.1*f)*(1.-.78*rift)+exp(-pow(sb/.16,2.))*pow(max(cl,0.),14.)*.5;
gl_FragColor=vec4(mix(vec3(.46,.6,1.),vec3(1.,.88,.74),smoothstep(.5,1.,cl)*b)*g*.07,1.);}`}));
  const s=new THREE.Scene();s.add(q);const r=G.renderer;r.setRenderTarget(rt);r.render(s,new THREE.Camera());r.setRenderTarget(null);q.geometry.dispose();q.material.dispose();return rt.texture}
function milkyWay(){
  const m=new THREE.Mesh(new THREE.SphereGeometry(1900,48,24),new THREE.ShaderMaterial({side:THREE.BackSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:{value:milkyTex()},ex:{value:1}},
    vertexShader:`#include <common>
${DEPTH_V}
varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
#include <logdepthbuf_vertex>
}`,fragmentShader:`${DEPTH_F}
uniform sampler2D t;uniform float ex;varying vec2 u;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){
#include <logdepthbuf_fragment>
gl_FragColor=vec4(max(texture2D(t,u).rgb,0.),1.);
#include <colorspace_fragment>
gl_FragColor.rgb=max(gl_FragColor.rgb*.55*ex+(h(gl_FragCoord.xy)-.5)/160.,0.);}`}));m.renderOrder=-9;return m}

const skyLines=(list,k,r,f)=>{const p=[];for(const l of list){let x=0,y=0,a=null;for(let i=0;i<l.length;i+=2){x+=l[i];y+=l[i+1];const X=x/k,Y=y/k;if(a){let dx=X-a[0];if(dx>180)dx-=360;if(dx<-180)dx+=360;const n=Math.max(1,Math.ceil(Math.hypot(dx,Y-a[1])));for(let j=0;j<n;j++)p.push(...f(a[0]+dx*j/n,a[1]+(Y-a[1])*j/n,r),...f(a[0]+dx*(j+1)/n,a[1]+(Y-a[1])*(j+1)/n,r))}a=[X,Y]}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));return g};

/* ---- bulutlar: gerçek uydu görüntüsünden ayıklanır. Parlak ve renksiz pikseller buluttur; kar ve çöl, bulutsuz haritayla karşılaştırılıp elenir. ---- */
const CLOUD_FRAG=`${DEPTH_F}
uniform sampler2D cT,dayT,vT;uniform vec3 sunL,camL;uniform float op,near;uniform vec2 res;varying vec2 vUv;varying vec3 vP;
${SPC_NOISE}
${SUN_T}
vec2 GX,GY; // uv türevleri dalın dışında bulunur: dikişteki ikinci örnek dalın içindedir, orada örtük türev tanımsızdır
float mn(vec3 c){return min(c.r,min(c.g,c.b));}
vec3 soft(vec2 u){vec2 p=u*res-.5,f=fract(p);p-=f;vec2 f2=f*f,f3=f2*f,a=(1.-f)*(1.-f)*(1.-f)/6.,b=(4.-6.*f2+3.*f3)/6.,c=(1.+3.*f+3.*f2-3.*f3)/6.,d=f3/6.,g=a+b,h=c+d,q=(p-.5+b/g)/res,r=(p+1.5+d/h)/res;
return (textureGrad(cT,q,GX,GY).rgb*g.x+textureGrad(cT,vec2(r.x,q.y),GX,GY).rgb*h.x)*g.y+(textureGrad(cT,vec2(q.x,r.y),GX,GY).rgb*g.x+textureGrad(cT,r,GX,GY).rgb*h.x)*h.y;} // kübik örnekleme: yakında kare kare görünmesin
float vl(vec2 u){vec2 q=textureGrad(vT,u,GX,GY).rg;if(q.g>.99)return q.r;return q.r*smoothstep(.5,.95,q.g+(vn(u*vec2(36.,18.))-.5)*.35+(vn(u*vec2(150.,75.))-.5)*.2);} // vT: soluk örtü ve veri maskesi (cloudVeil)
float dens(vec2 u,out float m){vec3 c=near>0.?soft(u):textureGrad(cT,u,GX,GY).rgb;m=mn(c);return smoothstep(.13,.78,m-.62*mn(textureGrad(dayT,u,GX,GY).rgb))*vl(u);}
/* Günlük görüntü 180. meridyende başlar ve biter: iki yanı 24 saat arayla çekilmiştir, bulutlar birbirini tutmaz. Eskiden şerit boyunca bulut
   siliniyordu; kutba yakın bakınca bu, düz kenarlı bulutsuz bir kama gibi görünüyordu. Şimdi doğu yanı ~5° boyunca batı yanının aynadaki
   görüntüsünden kendi görüntüsüne geçer: dikiş sürekli kalır, boşluk açılmaz. */
float dw(vec2 u,out float m){float x=fract(u.x),t=x>.02?1.:smoothstep(0.,.014,x+.004*(vn(u*vec2(1.,70.))-.5)),m2,a=dens(vec2(x,u.y),m);
if(t<1.){float b=dens(vec2(1.-x,u.y),m2);a=mix(b,a,t);m=mix(m2,m,t);}return a;}
void main(){
#include <logdepthbuf_fragment>
vec3 n=normalize(vP),s=normalize(sunL),v=normalize(camL-vP);float d=dot(n,s),cl=max(sqrt(1.-n.y*n.y),.08);
vec3 e=normalize(vec3(n.z,0.,-n.x)),no=cross(n,e);float h=.0035/max(d,.25);vec2 off=vec2(dot(s,e)*h/(cl*6.2832),dot(s,no)*h/3.1416);
GX=dFdx(vUv);GY=dFdy(vUv);float ma,mb,a=dw(vUv,ma),b=dw(vUv+off,mb);
if(near>0.){vec2 w=vUv*vec2(2.,1.)*380.;float f=fbm(w+2.2*fbm(w*.6))*.6+fbm(w*7.)*.4-.48;a=clamp(a+f*near*2.8*a*(1.2-a),0.,1.);}
/* Bulut tepesi yerden ~10 km yüksektir: Güneş'i yerden ~3° daha uzun görür (dc). Ama ışığı yere gelenle aynı yoldan, havayı yalayarak gelir:
   rengi Güneş'in gerçek yüksekliğine göre kızarır (sunT(d)). Eskiden renk de dc'den alınıyordu; gün batımında bulutlar yerden beyaz kalıyordu.
   Gölge yalnız Güneş yönündeki komşu buradan kalınsa düşer (b > a); eskiden düz, kalın örtü de kendi gölgesinde sayılıp %25 sönük çıkıyordu. */
float dc=d+.045,k=smoothstep(-.12,.06,d),nv=clamp(dot(n,v),0.,1.);
vec3 c=(1.05*pow(max(dc,0.),.75)*sunT(d)+vec3(.55,.7,1.)*.08*smoothstep(-.2,.3,d))*(1.-.38*clamp(b-a,0.,1.));c=mix(vec3(.012,.016,.028),c,k); // yerle aynı ışık (tiles.js → EARTH_LIT)
// Kalın bulut örtüsünde yoğunluk doyar ve tek renk düz bir yama görünür; görüntünün kendi parlaklığı örtünün dokusunu, Güneş yönündeki komşuyla farkı
// kabarıklığın gölgesini verir (alçak Güneş'te belirginleşir)
c*=mix(.74,1.,smoothstep(.42,.92,ma))*(1.-clamp((mb-ma)*1.8,-.08,.3)*k);
// Ufka doğru bulutlar da yer gibi hava pusunun ardında kalır (EARTH_LIT ile aynı pus). Eskiden pus yerine silinip kenardan ~%3 içeride
// kayboluyorlardı; 400 km'den ufka bakınca bulutsuz bir kuşak görünüyordu.
float hz=pow(1.-nv,4.5),fs=smoothstep(-.6,.3,-dot(v,s));c=mix(c,mix(vec3(.42,.66,1.),vec3(.95,.5,.28),smoothstep(-.16,0.,d)*(1.-smoothstep(.04,.24,d))*.55*mix(.25,1.,fs))*(.01+.99*smoothstep(-.12,.18,d)*mix(mix(.35,1.,fs),1.,smoothstep(.05,.25,d))),hz*.8); // fs: tiles.js EARTH_LIT
float A=a*mix(.45,.94,k),sh=b*.42*k*(1.-A),o=A+sh;
gl_FragColor=vec4(c*A/max(o,.001),o*op*smoothstep(0.,.05,nv));
#include <colorspace_fragment>
}`;
/* Günlük görüntünün iki kusuru maskelenir (cloudVeil, görüntü başına bir kez, 512 × 256'ya küçültülmüş kopyada; birkaç parçada, her biri 4 kat yavaş işlemcide ~150 ms'yi geçmez):
   r: bulut olmayan soluk örtüler: denizde uydunun kendi güneş parıltısı (geçiş boyunca düz kenarlı şeritler), kara üstünde pus, iki geçişin
      birleştiği yerde parlaklık sıçraması. Bunlar orta parlaklıkta ve dokusuzdur; gerçek bulut ya dokuludur (kümülüs, cephe kenarı) ya da çok
      parlaktır (kalın örtü). Her pikselin çevresindeki ~230 km'de parlaklığın ortalaması ve sapması bulunur; düz ve orta parlak yerler silinir,
      maske kenar çizgisi kalmasın diye genişletilip yumuşatılır.
   g: verinin olduğu yer. Kışın kutup gecesinde ve geçişlerin arasında görüntü siyahtır; bulutlar orada kesilir ve basamaklı düz bir kenar
      bırakır. Bulutlar kenara ~1000 km kala, gölgelendiricide düzensiz biçimde söner.
   Maske hazır olana dek (ve hesap olmazsa) maskesiz doku (SPC.vt1) kullanılır. */
function cloudVeil(b,tex){
  const W=512,H=256,N=W*H;
  const idle=()=>new Promise(r=>setTimeout(r)); // ara verilir: sayfa takılmasın
  createImageBitmap(b,{resizeWidth:W,resizeHeight:H,resizeQuality:'medium'}).then(async s=>{
    const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(s,0,0);s.close?.();const p=g.getImageData(0,0,W,H).data;
    const m=new Float32Array(N),m2=new Float32Array(N),h=new Float32Array(N);for(let i=0;i<N;i++){const r=p[4*i],gg=p[4*i+1],bb=p[4*i+2],v=Math.min(r,gg,bb)/255;m[i]=v;m2[i]=v*v;h[i]=Math.max(r,gg,bb)>12?1:0}
    const box=(a,r)=>{const t=new Float32Array(N),o=new Float32Array(N),k=1/(2*r+1);for(let y=0;y<H;y++){const R=y*W;let v=0;for(let j=-r;j<=r;j++)v+=a[R+(j+W)%W];for(let x=0;x<W;x++){t[R+x]=v*k;v+=a[R+(x+r+1)%W]-a[R+(x-r+W)%W]}}
      for(let x=0;x<W;x++){let v=0;for(let j=-r;j<=r;j++)v+=t[Math.max(0,j)*W+x];for(let y=0;y<H;y++){o[y*W+x]=v*k;v+=t[Math.min(H-1,y+r+1)*W+x]-t[Math.max(0,y-r)*W+x]}}return o}; // kayan toplamla kutu ortalaması; boylam sarılır
    const ero=(a,r)=>{const t=new Float32Array(N),o=new Float32Array(N);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let v=1;for(let j=-r;j<=r;j++)v=Math.min(v,a[y*W+(x+j+W)%W]);t[y*W+x]=v}
      for(let y=0;y<H;y++)for(let x=0;x<W;x++){let v=1;for(let j=-r;j<=r;j++)v=Math.min(v,t[Math.min(H-1,Math.max(0,y+j))*W+x]);o[y*W+x]=v}return o}; // en küçük değer
    await idle();const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},A=box(m,1),Q=box(m2,1),k=new Float32Array(N);
    for(let i=0;i<N;i++){const sd=Math.sqrt(Math.max(Q[i]-A[i]*A[i],0));k[i]=1-(1-ss(.025,.06,sd))*(1-ss(.62,.78,A[i]))*ss(.12,.2,A[i])}
    await idle();const f=box(ero(k,2),1);await idle();const d=box(box(h,6),6),u=new Uint8Array(N*2);for(let i=0;i<N;i++){u[2*i]=f[i]*255;u[2*i+1]=d[i]*255}
    const U=SPC.cloud.material.uniforms;if(U.cT.value!==tex)return; // bu arada başka görüntü geldi
    const t=new THREE.DataTexture(u,W,H,THREE.RGFormat);t.wrapS=THREE.RepeatWrapping;t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;if(U.vT.value!==SPC.vt1)U.vT.value.dispose();U.vT.value=t}).catch(()=>{})}
function cloudLoad(back=1){ // son tam gün; görüntü işlenmemişse bir önceki
  const day=new Date(Date.now()-(6+24*back)*36e5).toISOString().slice(0,10),w=Math.min(innerWidth,innerHeight)<700?2048:4096;SPC.day='…';
  const l=new THREE.ImageBitmapLoader();l.setOptions({imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'});l.setCrossOrigin('anonymous');
  l.load(`https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&SRS=EPSG:4326&BBOX=-180,-90,180,90&FORMAT=image/jpeg&STYLES=&LAYERS=VIIRS_NOAA20_CorrectedReflectance_TrueColor&TIME=${day}&WIDTH=${w}&HEIGHT=${w/2}`,
    b=>{const c=document.createElement('canvas');c.width=64;c.height=32;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(b,0,0,64,32);const p=g.getImageData(0,0,64,32).data;let dark=0;for(let i=0;i<p.length;i+=4)dark+=p[i]+p[i+1]+p[i+2]<24;
      if(dark>64*32*.3){b.close?.();return back<3?cloudLoad(back+1):cloudFail()} // gün henüz tamamlanmamış
      const t=new THREE.Texture(b);t.colorSpace=THREE.SRGBColorSpace;t.flipY=false;t.wrapS=THREE.RepeatWrapping;t.anisotropy=Math.min(8,G.renderer.capabilities.getMaxAnisotropy());t.onUpdate=()=>{b.close?.();t.onUpdate=null};t.needsUpdate=true;const U=SPC.cloud.material.uniforms;if(U.vT.value!==SPC.vt1)U.vT.value.dispose();U.vT.value=SPC.vt1;cloudVeil(b,t);U.cT.value=t;SPC.cloud.material.uniforms.res.value.set(w,w/2);SPC.day=day;SPC.t0=performance.now();if(!$('#glLayers').hidden)layersUI()},
    undefined,()=>back<3?cloudLoad(back+1):cloudFail())}
const cloudFail=()=>{SPC.day='';if(!$('#glLayers').hidden)layersUI()};
const cloudNote=()=>/^\d/.test(SPC.day)?` <small>NASA, ${new Date(SPC.day+'T12:00Z').toLocaleDateString(dLoc(),{day:'numeric',month:'short',timeZone:'UTC'})}</small>`:'';

/* Kp: NOAA'nın üç saatlik gezegensel indeksi (son 7 gün). Küre saati bu aralıktaysa halkanın yeri ve parlaklığı o anki Kp'ye göredir;
   veri yoksa ya da saat aralığın dışındaysa orta düzey (Kp ≈ 3) temsilî halka çizilir. Fırtına gösterimi (storm.js) ikisinin de önüne geçer. */
const KP_URL='https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json';
function kpLoad(){fetch(KP_URL,{credentials:'omit'}).then(r=>r.ok?r.json():null).then(j=>{const a=(Array.isArray(j)?j:[]).map(o=>[Date.parse((o.time_tag||'')+'Z'),+o.Kp]).filter(([t,k])=>isFinite(t)&&k>=0&&k<=9);if(a.length){SPC.kp=a;if(!$('#glLayers').hidden)layersUI()}}).catch(()=>{})}
const kpAt=t=>{if(!SPC.kp)return null;let b=null;for(const q of SPC.kp)if(q[0]<=t)b=q;return b&&t-b[0]<6*36e5?b[1]:null}; // indeks, başlangıç anından sonraki üç saati anlatır; içinde bulunulan aralık henüz yayımlanmamışsa bir öncekiyle sürer
const aurNote=()=>{const k=kpAt(CLK.t);return k==null||STM.show?'':` <small>Kp ${fmt(k,1)}</small>`};
function aurora(){ // manyetik kutupların çevresindeki halka, yalnız gece tarafında. Kp 9'da bile halka coğrafi 32°'nin altına inmez: yalnız iki kutup kapağı çizilir
  const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{sunL:{value:new THREE.Vector3(1,0,0)},camL:{value:new THREE.Vector3(1,0,0)},t:{value:0},op:{value:1},sh:{value:0}},
    vertexShader:`#include <common>
${DEPTH_V}
varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
#include <logdepthbuf_vertex>
}`,fragmentShader:`${DEPTH_F}
uniform vec3 sunL,camL;uniform float t,op,sh;varying vec3 vP;
${SPC_NOISE}
void main(){
#include <logdepthbuf_fragment>
/* m: yer manyetik (dipol) kuzey kutbu, 80,6° K 72,7° B (IGRF). Halka manyetik kutbun çevresindedir ama gece yanına kaymıştır: gece yarısı
   yanında ~67°, öğlen yanında ~76° manyetik enlemde (Feldstein; Kp 3). Bu kayma Güneş'in manyetik kutba göre yönüyle (manyetik yerel saat) bulunur;
   eskiden coğrafi Güneş yüksekliğiyle bulunuyordu ve halka kışın bütünüyle güneye, yazın kuzeye kayıyordu.
   Renk: perdelerin alt kısmı (~110 km) oksijenin yeşil ışığıdır (557,7 nm); üstü (~200–300 km) seyrek havada kırmızıdır (630 nm), daha sönük ve yaygındır.
   İki kabuk çizilir: üsttekinden (hi) yandan bakınca yeşilin üstünde kırmızı bir saçak görünür. Eskiden halkanın kutup yanı mora boyanıyordu. */
vec3 n=normalize(vP),m=vec3(.0481,.9868,.1543),x=normalize(cross(m,vec3(1.,0.,0.))),y=cross(m,x),s=normalize(sunL);float hi=step(${(RE*KM*1.028).toFixed(3)},length(vP));
float ml=degrees(asin(clamp(abs(dot(n,m)),0.,1.)));if(ml<55.-sh)discard;float a=atan(dot(n,y),dot(n,x)),d=dot(n,s),cs=dot(n-m*dot(n,m),s-m*dot(s,m))/max(length(n-m*dot(n,m)),1e-3); // cs: öğlen +, gece yarısı −
float w=fbm(vec2(a*3.,t*.04))*5.-2.5,c=71.5-sh+4.5*cs+w+hi*.8,q=(ml-c)/(2.2+sh*.12+hi*1.6),b=exp(-q*q)*(q>0.?1.:.75);
float r=.45+.55*fbm(vec2(a*34.,t*.12+ml*.12));b*=r*r*1.7*smoothstep(.06,-.28,d);
float lim=1./max(.28,abs(dot(n,normalize(camL-vP))));gl_FragColor=vec4(mix(mix(vec3(.1,.9,.45),vec3(.3,1.,.28),smoothstep(.75,1.,r)),vec3(.95,.13,.16)*.2,hi)*b*lim*max(.17+sh*.012,.07)*op,1.);}`}),g=new THREE.Group(),T=1.08;
  for(const r of [RE*KM*1.0172,RE*KM*1.039])for(const t0 of [0,Math.PI-T]){const m=new THREE.Mesh(new THREE.SphereGeometry(r,128,36,0,2*Math.PI,t0,T),mat);m.renderOrder=-1;g.add(m)} // 110 km yeşil, 250 km kırmızı
  g.userData.mat=mat;return g}

function spaceInit(){
  SPC.sky=new THREE.Group();SPC.sky.add(SPC.milky=milkyWay());SPC.stars=starField();SPC.stars.renderOrder=-8;G.scene.add(SPC.sky,SPC.stars);
  SPC.cons=new THREE.LineSegments(skyLines(SKY_DATA.c,10,1790,skyDir),new THREE.LineBasicMaterial({color:0x7f9ad0,transparent:true,opacity:.26,depthWrite:false}));SPC.cons.renderOrder=-7;SPC.sky.add(SPC.cons);
  // Güneş: gerçek boyunda disk (0,53°) ve yumuşak parıltı
  const glow=cTex(256,256,(g,w)=>{const q=g.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);for(const [k,a] of [[0,1],[.045,1],[.07,.62],[.13,.3],[.26,.12],[.5,.035],[1,0]])q.addColorStop(k,`rgba(255,${Math.round(246-k*40)},${Math.round(226-k*90)},${a})`);g.fillStyle=q;g.fillRect(0,0,w,w)});
  SPC.sun=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));SPC.sun.scale.setScalar(300);SPC.sun.renderOrder=-6;SPC.sky.add(SPC.sun);
  // Ay: gerçek uzaklık ve boy; hep aynı yüzü Dünya'ya dönük. Işık Dünya'yla aynı Güneş yönündendir.
  // Ay'ın yansıtma oranı ~%12'dir (Dünya'daki koyu kara kadar; çölün üçte biri): doku ortalaması %28 olduğundan 0,45 ile çarpılır. Önceki ayar Ay'ı Sahra kadar parlak gösteriyordu.
  // Toz yüzey Lommel–Seeliger yasasıyla saçar: dolunay kenara doğru kararmaz, düz bir disk gibidir. Gece yüzünü Dünya ışığı aydınlatır: Ay'dan bakınca Dünya'nın
  // aydınlık payıyla (hilalde en çok) ve Dünya'ya bakan yüzde; eskiden her yer aynı sabit ışıktaydı.
  SPC.moon=new THREE.Mesh(new THREE.SphereGeometry(1737.4*KM,48,24),new THREE.ShaderMaterial({uniforms:{t:{value:blankTex()},sun:G.earthMat.uniforms.sun,has:{value:0}},vertexShader:EARTH_VERT,fragmentShader:`${DEPTH_F}
uniform sampler2D t;uniform vec3 sun;uniform float has;varying vec2 vUv;varying vec3 vN;varying vec3 vW;void main(){
#include <logdepthbuf_fragment>
vec3 n=normalize(vN),s=normalize(sun),e=-normalize(vW);float i=max(dot(n,s),0.),u=max(dot(n,normalize(cameraPosition-vW)),0.),z=max(dot(vW,-s),0.),r=length(vW+s*z),a=${(RE*KM*1.02).toFixed(3)}-.0047*z;
vec3 sh=mix(vec3(.05,.014,.005),vec3(1.),smoothstep(a,max(${(RE*KM).toFixed(3)}+.0047*z,a+.1),r)); // Dünya'nın gölgesi: tam gölgede (ay tutulması) Ay koyu kızıl
gl_FragColor=vec4(mix(vec3(.3),texture2D(t,vUv).rgb,has)*(.45*2.*i/(i+u+.02)*sh+.016*(.5-.5*dot(e,s))*max(dot(n,e),0.)),1.);
#include <colorspace_fragment>
}`}));G.scene.add(SPC.moon);
  const tl=new THREE.TextureLoader();tl.setCrossOrigin('anonymous');tl.load(MOON_TEX,t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;const u=SPC.moon.material.uniforms;u.t.value=t;u.has.value=1},undefined,()=>{});
  tl.load(TEX+'earth-topology.png',t=>{t.wrapS=THREE.RepeatWrapping;const u=G.earthMat.uniforms;u.topoT.value=t;u.relief.value=1},undefined,()=>{});
  // Dünya katmanları
  SPC.vt1=new THREE.DataTexture(new Uint8Array([255,255]),1,1,THREE.RGFormat);SPC.vt1.needsUpdate=true;SPC.vt1.userData.fixed=true; // kalıcı 'maske yok' dokusu: yer tutucu değil, bir şey gelmesi beklenmez
  SPC.cloud=new THREE.Mesh(new THREE.SphereGeometry(RE*KM*1.0018,192,96),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{cT:{value:null},vT:{value:SPC.vt1},dayT:G.earthMat.uniforms.dayT,sunL:{value:new THREE.Vector3(1,0,0)},camL:{value:new THREE.Vector3(1,0,0)},op:{value:0},near:{value:0},res:{value:new THREE.Vector2(4096,2048)}},
    vertexShader:`#include <common>
${DEPTH_V}
varying vec2 vUv;varying vec3 vP;void main(){vUv=uv;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
#include <logdepthbuf_vertex>
}`,fragmentShader:CLOUD_FRAG}));SPC.cloud.renderOrder=-2;SPC.cloud.visible=false;
  SPC.aur=aurora();SPC.bord=new THREE.LineSegments(skyLines(SKY_DATA.b,20,RE*KM*1.0007,skyDir),edgeMat(0xffe9b8,.4));
  G.earth.add(SPC.cloud,SPC.aur,SPC.bord);(window.requestIdleCallback||(f=>setTimeout(f,1500)))(()=>{cloudLoad();kpLoad()},{timeout:5000});setInterval(kpLoad,3*36e5)}

/* Güneş diski havanın içinden ya da kenarından bakınca kızarır: ışık havada uzun yol alır, mavisi saçılır (Rayleigh + pus). Yol, ışının en alçak noktasının
   yüksekliğiyle (ölçek yüksekliği 8 km) ve Güneş'in açısıyla (hava kütlesi; ufukta ~38) büyür. Eskiden disk 5 km'de ufuk üstünde de bembeyazdı.
   Etkin sönüm katsayıları ufuk Güneş'ini turuncu-kızıl (≈ 255,120,30), 10° yükseklikte soluk sarı yapar; uzaydan (hava yolu yok) beyaz kalır. */
function sunTint(C,sv){const R=RE*KM,L=C.length(),e=C.dot(sv)/L,h=(L-R)/KM;let m;if(e>=0)m=Math.exp(-h/8)/(e+.025);else{const t=(L*Math.sqrt(1-e*e)-R)/KM;m=t<0?0:38*Math.exp(-t/8)}
  const r=Math.exp(-.02*m),g=Math.exp(-.04*m),b=Math.exp(-.075*m),k=(.6+.4*r)/r;SPC.sun.material.color.setRGB(r*k,g*k,b*k)}

function spaceRestore(){SPC.milky.material.uniforms.t.value=milkyTex();const c=SPC.cloud.material.uniforms.cT;if(c.value){c.value.dispose();c.value=null;cloudLoad()}} // bkz. globe.js → glRestored
let _spi,_spc;
function spaceFrame(now,sv){ // sv: Güneş yönü (sahne)
  _spi=_spi||new THREE.Quaternion();_spc=_spc||new THREE.Vector3();const C=G.camera.position,alt=C.length()-RE*KM,e=moonEci(CLK.t),d=CLK.t/864e5+2440587.5-2451545,M=(134.963+13.064993*d)*D2R,D=(297.85+12.190749*d)*D2R,km=385001-20905*Math.cos(M)-3699*Math.cos(2*D-M)-2956*Math.cos(2*D);
  SPC.sun.position.copy(sv).multiplyScalar(1500);sunTint(C,sv);toS(e[0]*km,e[1]*km,e[2]*km,SPC.moon.position);
  {const x=SPC.moon.position.clone().normalize().negate(),y=new THREE.Vector3(0,1,0).addScaledVector(x,-x.y).normalize(),z=new THREE.Vector3().crossVectors(x,y);SPC.moon.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z))}
  /* Yıldızlar, Samanyolu ve Güneş sonsuz uzaktadır: kamerayla birlikte taşınır (yoksa uzaklaşınca yerleri 5°'ye dek kayıyordu).
     Pozlama: güneşli Dünya ya da Güneş görüntüdeyken gerçek bir fotoğrafta sönük yıldızlar çıkmaz; yıldızlar ve Samanyolu kısılır. */
  SPC.sky.position.copy(C);SPC.stars.position.copy(C);
  {const R=RE*KM,L=C.length(),a=Math.asin(Math.min(1,R/L)),h=G.camera.fov*D2R/2,f=G.camera.getWorldDirection(_spc),o=Math.acos(clamp(-f.dot(C)/L,-1,1)),cs=C.dot(sv)/L,
    see=clamp(1-(o-a)/(h*1.4),0,1)*Math.min(1,a/h)*smooth01((cs+.3)/.9),hid=cs*L<0&&L*L*(1-cs*cs)<R*R,sun=hid?0:clamp(1-(Math.acos(clamp(f.dot(sv),-1,1))-h)/(h*.6),0,1),k=1-Math.max(.75*see,.5*sun);
    SPC.ex=SPC.ex==null?k:SPC.ex+(k-SPC.ex)*.15;SPC.stars.material.uniforms.ex.value=SPC.milky.material.uniforms.ex.value=SPC.ex}
  _spi.setFromAxisAngle(_spc.set(0,1,0),-G.earth.rotation.y);const cl=_spc.copy(C).applyQuaternion(_spi);
  const c=SPC.cloud,u=c.material.uniforms,on=LAY.cloud&&!!u.cT.value;c.visible=on;if(on){u.sunL.value.copy(sv).applyQuaternion(_spi);u.camL.value.copy(cl);u.near.value=1-clamp((alt-1.5)/4,0,1);const lo=clamp(.12+(alt-.15)/1.1,.12,1)*clamp((alt-.0115)/.0135,0,1);u.op.value=clamp((now-SPC.t0)/900,0,1)*(G.eye?Math.max(lo,.9)*clamp((G.eye.fov-10)/40,0,1):lo)} // alçaktan bakınca yeryüzü görünsün; uydunun gözünden geniş açıda bulutlar fotoğraftaki gibi örter, yaklaştırınca açılır
  SPC.aur.visible=LAY.aur;if(LAY.aur){const a=SPC.aur.userData.mat.uniforms,k=STM.show?STM_KP[STM.lv]:kpAt(CLK.t);a.sunL.value.copy(sv).applyQuaternion(_spi);a.camL.value.copy(cl);a.t.value=now/1000%5000;a.sh.value+=((k==null?0:k*2.35-7.5)-a.sh.value)*.04}
  SPC.cons.visible=LAY.cons;SPC.bord.visible=LAY.bord;SPC.bord.material.opacity=.42*clamp((alt+.6)/2,.35,1)}
