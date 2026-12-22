'use strict';
/* 3B uydu modellerinin prosedürel dokuları ve malzemeleri (dış dosya yok). mdlInit() bir kez kurar, MDL.mat anahtarla verir.
   mdlPatch: gölge koordinatını kamera uzayından hesaplar (model ölçeği 1e-6 olduğu için dünya koordinatı GPU'da yetersiz kalır)
   ve yalnızca modellere sinema tonlaması uygular. */

const MK=1e-6;
let MDL=null;

function cTex(w,h,draw,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
const foilDraw=(base,hi,lo,seed=77)=>(g,w,h)=>{ // buruşuk çok katmanlı yalıtım (MLI): faset üçgenleri, kırışık çizgileri, bant dikişleri
  const r=mulberry(seed);g.fillStyle=base;g.fillRect(0,0,w,h);
  for(let i=0;i<1100;i++){const x=r()*w,y=r()*h,s=8+r()*46;g.beginPath();g.moveTo(x,y);for(let k=0;k<3;k++)g.lineTo(x+(r()-.5)*s*2,y+(r()-.5)*s*2);g.closePath();g.fillStyle=r()<.5?hi:lo;g.globalAlpha=.06+r()*.24;g.fill()}
  g.lineWidth=1;for(let i=0;i<220;i++){const x=r()*w,y=r()*h,a=r()*Math.PI,l=10+r()*70;g.globalAlpha=.25+r()*.45;g.strokeStyle=r()<.6?hi:lo;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(a+.6)*l*.5,y+Math.sin(a+.6)*l*.5,x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}
  g.globalAlpha=.4;g.strokeStyle=lo;g.lineWidth=3;for(let x=w/3;x<w;x+=w/3){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke()}
  g.globalAlpha=1};
const cellPath=(g,x,y,a,b,c)=>{g.beginPath();g.moveTo(x+c,y);g.lineTo(x+a-c,y);g.lineTo(x+a,y+c);g.lineTo(x+a,y+b);g.lineTo(x,y+b);g.lineTo(x,y+c);g.closePath()};
const cellDraw=(g,w,h)=>{ // üç eklemli GaAs hücreler: iki köşesi kesik, ince gümüş parmaklar, bara, köprü diyotu, hücreler arası bağlantı
  g.fillStyle='#8d7b52';g.fillRect(0,0,w,h);const nx=6,ny=10,cw=w/nx,ch=h/ny,r=mulberry(5);
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const x=i*cw+3,y=j*ch+3,a=cw-6,b=ch-6,c=b*.22,H=222+r()*12,l=11+r()*6,gr=g.createLinearGradient(x,y,x+a,y+b);
    gr.addColorStop(0,`hsl(${H},58%,${l+5}%)`);gr.addColorStop(.55,`hsl(${H+6},52%,${l}%)`);gr.addColorStop(1,`hsl(${H+16},46%,${l+3}%)`);g.fillStyle=gr;cellPath(g,x,y,a,b,c);g.fill();
    g.strokeStyle='rgba(188,200,228,.34)';g.lineWidth=.8;for(let k=1;k<22;k++){const q=x+k*a/22;g.beginPath();g.moveTo(q,y+(k<4||k>18?c:2));g.lineTo(q,y+b-6);g.stroke()}
    g.fillStyle='rgba(214,220,232,.9)';g.fillRect(x+4,y+b-6,a-8,3.5);
    g.fillStyle='#2b2d33';g.beginPath();g.moveTo(x-1,y-1);g.lineTo(x+c*.8,y-1);g.lineTo(x-1,y+c*.8);g.fill(); // köprü diyotu
    g.fillStyle='#cfd3da';for(const q of [.22,.5,.78])g.fillRect(x+a*q-3,y+b-1,6,7)}};
const cellBump=(g,w,h)=>{g.fillStyle='#333';g.fillRect(0,0,w,h);const nx=6,ny=10,cw=w/nx,ch=h/ny;for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const x=i*cw+3,y=j*ch+3,b=ch-6;g.fillStyle='#bbb';cellPath(g,x,y,cw-6,b,b*.22);g.fill()}};
const radDraw=(g,w,h)=>{ // optik güneş yansıtıcı (OSR) aynaları
  g.fillStyle='#4d535d';g.fillRect(0,0,w,h);const r=mulberry(3),n=16,s=w/n;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const l=56+r()*16;g.fillStyle=`hsl(${212+r()*10},${8+r()*8}%,${l}%)`;g.fillRect(i*s+1.2,j*s+1.2,s-2.4,s-2.4);g.fillStyle='rgba(255,255,255,.1)';g.fillRect(i*s+1.2,j*s+1.2,s-2.4,2)}};
const combDraw=(g,w,h)=>{ // petekli karbon panel: köşegen dokuma ve ek parça izleri
  g.fillStyle='#2a2c31';g.fillRect(0,0,w,h);const n=32,c=w/n;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const q=(i+j)%4;g.fillStyle=q<2?'rgba(120,126,138,.2)':'rgba(0,0,0,.22)';g.fillRect(i*c,j*c,c,c)}
  g.fillStyle='rgba(190,196,206,.55)';for(let i=0;i<6;i++)for(let j=0;j<6;j++){g.beginPath();g.arc((i+.5)*w/6,(j+.5)*h/6,3,0,7);g.fill()}};
const wipDraw=(g,w,h)=>{ // mikrometeorit kalkanı: perçinli, hafif bombeli alüminyum plakalar
  g.fillStyle='#a9aeb6';g.fillRect(0,0,w,h);const r=mulberry(17),nx=8,ny=4,cw=w/nx,ch=h/ny;for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const x=i*cw,y=j*ch;g.fillStyle=`hsl(${210+r()*20},${4+r()*5}%,${64+r()*12}%)`;g.fillRect(x+2,y+2,cw-4,ch-4);
    g.strokeStyle='rgba(70,76,88,.35)';g.lineWidth=1;for(let k=1;k<4;k++){g.beginPath();g.moveTo(x+6,y+k*ch/4);g.lineTo(x+cw-6,y+k*ch/4);g.stroke()}
    g.fillStyle='rgba(60,66,78,.7)';for(let k=0;k<7;k++){for(const q of [7,ch-7]){g.beginPath();g.arc(x+8+k*(cw-16)/6,y+q,1.7,0,7);g.fill()}}}
  for(let i=0;i<30;i++){g.fillStyle='rgba(90,80,60,.06)';g.fillRect(r()*w,r()*h,20+r()*90,8+r()*40)}};
const labDraw=(g,w,h)=>{ // uyarı ve seri numarası etiketleri (4×4 atlas)
  g.fillStyle='#e9ebee';g.fillRect(0,0,w,h);const r=mulberry(29),c=w/4,T=['J1-PWR','J2-TTC','GND','S/N 007','LIFT','NO STEP','+Y PNL','ARM/SAFE','TP-04','RF ON','VENT','HTR-2','FILL','CAM-1','GPS-A','P/N 41-2'];
  T.forEach((t,i)=>{const x=i%4*c,y=(i>>2)*c,warn=/STEP|ARM|RF/.test(t);g.fillStyle=warn?'#e0a81c':i%3?'#eef0f2':'#20242c';g.fillRect(x+3,y+c*.2,c-6,c*.6);g.fillStyle=warn||i%3?'#14171d':'#eef0f2';g.font=`700 ${c*.21}px Arial,sans-serif`;g.textAlign='center';g.fillText(t,x+c/2,y+c*.5);g.font=`${c*.09}px Arial,sans-serif`;for(let k=0;k<2;k++)g.fillText('•• '+Math.floor(r()*9e5+1e5)+' ••',x+c/2,y+c*(.62+k*.1))})};
const meshDraw=(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='#d8b25a';g.lineWidth=2;for(let i=0;i<=32;i++){const q=i*w/32;g.beginPath();g.moveTo(q,0);g.lineTo(q,h);g.moveTo(0,q);g.lineTo(w,q);g.stroke()}};
const finDraw=(g,w,h)=>{g.fillStyle='#50555e';g.fillRect(0,0,w,h);for(let i=0;i<16;i++){const gr=g.createLinearGradient(0,i*h/16,0,(i+1)*h/16);gr.addColorStop(0,'#d7dbe2');gr.addColorStop(.6,'#7b818c');gr.addColorStop(1,'#1e2127');g.fillStyle=gr;g.fillRect(6,i*h/16,w-12,h/16-2)}};
const backDraw=(g,w,h)=>{g.fillStyle='#6f747c';g.fillRect(0,0,w,h);g.strokeStyle='#4b5058';g.lineWidth=2;for(let x=0;x<=w;x+=w/6){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke()}for(let y=0;y<=h;y+=h/6){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke()}};
const paintDraw=(g,w,h)=>{ // roket kademesi: beyaz boya, koyu bantlar, rulo deseni, kaynak dikişleri, yanık izleri
  g.fillStyle='#eceef0';g.fillRect(0,0,w,h);const r=mulberry(11);
  g.fillStyle='#24272c';g.fillRect(0,h*.06,w,h*.05);g.fillRect(0,h*.86,w,h*.08);
  for(let q=0;q<4;q++){g.fillStyle=q%2?'#24272c':'#eceef0';g.fillRect(q*w/4,h*.13,w/4,h*.1)}
  g.strokeStyle='rgba(120,125,135,.55)';g.lineWidth=2;for(let y=h*.3;y<h*.85;y+=h*.14){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke()}
  for(let x=0;x<w;x+=w/8){g.beginPath();g.moveTo(x,h*.25);g.lineTo(x,h*.85);g.stroke()}
  for(let i=0;i<70;i++){const x=r()*w,y=h*(.55+r()*.35),s=10+r()*60;const gr=g.createRadialGradient(x,y,0,x,y,s);gr.addColorStop(0,'rgba(70,55,40,.22)');gr.addColorStop(1,'rgba(70,55,40,0)');g.fillStyle=gr;g.fillRect(x-s,y-s,2*s,2*s)}};
const fabricDraw=(g,w,h)=>{g.fillStyle='#e6e4dd';g.fillRect(0,0,w,h);const r=mulberry(21);g.strokeStyle='rgba(150,145,135,.35)';g.lineWidth=1;
  for(let y=0;y<h;y+=h/24){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke()}for(let i=0;i<400;i++){g.fillStyle=`rgba(${r()<.5?255:120},${r()<.5?255:115},${r()<.5?250:110},.08)`;g.fillRect(r()*w,r()*h,4+r()*20,2+r()*6)}};

const arrDraw=(g,w,h)=>{ // faz dizili anten: yama elemanları
  g.fillStyle='#d8dade';g.fillRect(0,0,w,h);const n=16,c=w/n;for(let i=0;i<n;i++)for(let j=0;j<n;j++){g.fillStyle='#a9adb5';g.fillRect(i*c+3,j*c+3,c-6,c-6);g.fillStyle='#c8a24a';g.fillRect(i*c+c*.3,j*c+c*.3,c*.4,c*.4)}g.strokeStyle='#7d828c';g.lineWidth=3;for(let k=0;k<=4;k++){g.beginPath();g.moveTo(k*w/4,0);g.lineTo(k*w/4,h);g.moveTo(0,k*h/4);g.lineTo(w,k*h/4);g.stroke()}};
const pcbDraw=(g,w,h)=>{g.fillStyle='#14532d';g.fillRect(0,0,w,h);const r=mulberry(8);g.strokeStyle='#3f9d5c';for(let i=0;i<60;i++){g.beginPath();const x=r()*w,y=r()*h;g.moveTo(x,y);g.lineTo(x+(r()-.5)*90,y);g.lineTo(x+(r()-.5)*90,y+(r()-.5)*90);g.stroke()}for(let i=0;i<26;i++){g.fillStyle=r()<.7?'#15171a':'#c9ccd2';g.fillRect(r()*w,r()*h,12+r()*34,10+r()*26)}};
const blanketDraw=(g,w,h)=>{g.fillStyle='#c9803a';g.fillRect(0,0,w,h);const r=mulberry(14);for(let i=0;i<500;i++){g.fillStyle=r()<.5?'#e2a45c':'#8e5420';g.globalAlpha=.12;g.fillRect(r()*w,r()*h,6+r()*50,2+r()*8)}g.globalAlpha=1;g.strokeStyle='#7a4a1c';g.lineWidth=2;for(let y=0;y<h;y+=h/8){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke()}};
function ringTex(){return cTex(256,256,(g,w)=>{const c=w/2,gr=g.createRadialGradient(c,c,0,c,c,c);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.7,'rgba(255,255,255,.04)');gr.addColorStop(.88,'rgba(255,255,255,.95)');gr.addColorStop(.94,'rgba(255,255,255,.3)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,w)},false)}
function streakTex(){return cTex(512,32,(g,w,h)=>{const im=g.createImageData(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const u=(x/w-.5)*2,v=(y/h-.5)*2,a=Math.exp(-u*u*9)*Math.exp(-v*v*14/(1.02-Math.abs(u)))*255,i=4*(y*w+x);im.data[i]=im.data[i+1]=im.data[i+2]=255;im.data[i+3]=a}g.putImageData(im,0,0)},false)}
function puffTex(){return cTex(256,256,(g,w)=>{const r=mulberry(55);for(let i=0;i<90;i++){const a=r()*6.283,d=r()**.7*w*.3,x=w/2+Math.cos(a)*d,y=w/2+Math.sin(a)*d,s=w*(.05+.15*r()),gr=g.createRadialGradient(x,y,0,x,y,s);gr.addColorStop(0,'rgba(255,255,255,.16)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,w)}},false)}

function envTex(renderer){ // yansımalar için basit ortam: siyah gök, alt yarıda mavi-beyaz Dünya parıltısı
  const t=cTex(512,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#000');gr.addColorStop(.47,'#07090e');gr.addColorStop(.53,'#3d5574');gr.addColorStop(.7,'#8c9fb8');gr.addColorStop(1,'#cfd8e3');g.fillStyle=gr;g.fillRect(0,0,w,h);
    const s=g.createRadialGradient(w*.3,h*.28,0,w*.3,h*.28,26);s.addColorStop(0,'#fff');s.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=s;g.fillRect(0,0,w,h)});
  t.mapping=THREE.EquirectangularReflectionMapping;const pm=new THREE.PMREMGenerator(renderer),rt=pm.fromEquirectangular(t);pm.dispose();t.dispose();return rt.texture}
function glowTex(){return cTex(64,64,(g,w)=>{const gr=g.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.25,'rgba(255,255,255,.75)');gr.addColorStop(.6,'rgba(255,255,255,.18)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,w)},false)}

// Gölge haritası matrisi: kamera uzayı → gölge uzayı (her karede çift duyarlıkla hesaplanır, bkz. mdlShadow)
const MDL_SH={value:null};
function mdlPatch(m){m.onBeforeCompile=mdlShader;m.customProgramCacheKey=()=>'leo-mdl';return m}
function mdlShader(sh){
  sh.uniforms.mdlSh=MDL_SH;
  sh.vertexShader='uniform mat4 mdlSh;\n'+sh.vertexShader.replace('#include <shadowmap_vertex>',`#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
  vDirectionalShadowCoord[0]=mdlSh*vec4(mvPosition.xyz,1.);
#endif`);
  sh.fragmentShader=sh.fragmentShader.replace('#include <tonemapping_fragment>',`{vec3 c=gl_FragColor.rgb*.82;gl_FragColor.rgb=clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);}`)}
function mdlRestore(){if(!MDL)return;const env=envTex(G.renderer);for(const m of Object.values(MDL.mat))if(m.envMap){m.envMap.dispose();m.envMap=env}}
// Model malzemelerinin gölgelendiricileri boşta, arka planda derlenir: ilk yaklaşmada sayfa saniyelerce donmasın (telefonda derleme uzun sürer)
function mdlWarm(){if(!MDL||MDL.warm||!G.renderer.compileAsync)return;MDL.warm=true;const g=new THREE.Group(),geo=new THREE.BoxGeometry(1,1,1);
  for(const k in MDL.mat){const m=new THREE.Mesh(geo,MDL.mat[k]);m.castShadow=m.receiveShadow=true;g.add(m)}
  MDL.warmP=G.renderer.compileAsync(g,G.camera,G.scene).catch(()=>{}).finally(()=>{geo.dispose();for(const t of mdlTex())G.renderer.initTexture(t)})} // dokular da önceden yüklenir: ilk kullanımda yüklenmez, takılma olmaz
function mdlTex(){const s=new Set();for(const v of Object.values(MDL))if(v?.isTexture)s.add(v);for(const m of Object.values(MDL.mat))for(const k in m)if(m[k]?.isTexture)s.add(m[k]);return [...s]}
function mdlInit(){
  if(MDL)return MDL;MDL_SH.value=new THREE.Matrix4();
  const env=envTex(G.renderer),bump=cTex(512,512,foilDraw('#808080','#ffffff','#1a1a1a'),false);
  const M=o=>{const m=new THREE.MeshStandardMaterial({envMap:env,envMapIntensity:1,...o});m.userData.shared=true;return mdlPatch(m)};
  const P=o=>{const m=new THREE.MeshPhysicalMaterial({envMap:env,envMapIntensity:1,...o});m.userData.shared=true;return mdlPatch(m)};
  MDL={glow:glowTex(),ring:ringTex(),streak:streakTex(),puff:puffTex(),mat:{
    foilG:M({map:cTex(512,512,foilDraw('#b57c1e','#f7cf7a','#4e330a')),bumpMap:bump,bumpScale:1.2,metalness:.9,roughness:.3}),
    foilS:M({map:cTex(512,512,foilDraw('#b6bcc6','#ffffff','#545b68',91)),bumpMap:bump,bumpScale:1.2,metalness:.9,roughness:.28}),
    foilK:M({map:cTex(512,512,foilDraw('#26282d','#6c7280','#08090b',33)),bumpMap:bump,bumpScale:1,metalness:.5,roughness:.45}),
    cell:P({map:cTex(768,1024,cellDraw),bumpMap:cTex(384,512,cellBump,false),bumpScale:.6,metalness:.35,roughness:.28,clearcoat:1,clearcoatRoughness:.06,iridescence:.35,iridescenceIOR:1.6}), // kapak camı: parlak, hafif yanardöner
    arr:M({map:cTex(512,512,arrDraw),metalness:.35,roughness:.45}),pcb:M({map:cTex(256,256,pcbDraw),metalness:.2,roughness:.55}),kapton:M({map:cTex(256,256,blanketDraw),metalness:.45,roughness:.4}),
    tank:M({color:0x9c968c,metalness:.95,roughness:.24}),batt:M({color:0x2b4c8c,metalness:.3,roughness:.5}),red:M({color:0xb3261e,metalness:.1,roughness:.5}),olive:M({color:0x6f7562,metalness:.25,roughness:.6}),
    back:M({map:cTex(256,256,backDraw),metalness:.25,roughness:.7}),
    rad:M({map:cTex(512,512,radDraw),metalness:.75,roughness:.14}),
    alu:M({color:0xa4a9b2,metalness:.92,roughness:.32}),
    dark:M({color:0x17191d,metalness:.35,roughness:.6}),
    white:M({color:0xd3d6da,metalness:.05,roughness:.55}),
    fabric:M({map:cTex(512,512,fabricDraw),metalness:.05,roughness:.8}),
    paint:M({map:cTex(1024,512,paintDraw),metalness:.15,roughness:.5}),
    nozzle:M({color:0x3b3733,metalness:.85,roughness:.42,side:THREE.DoubleSide}),
    copper:M({color:0xb8763c,metalness:.95,roughness:.3}),
    glass:M({color:0x0b1735,metalness:1,roughness:.04}),
    dish:M({color:0xf1f1ee,metalness:.08,roughness:.5,side:THREE.DoubleSide}),
    cfrp:M({map:cTex(256,256,combDraw),metalness:.25,roughness:.42}),whip:M({map:cTex(1024,512,wipDraw),metalness:.45,roughness:.48}),
    lab:M({map:cTex(512,512,labDraw),metalness:0,roughness:.6}),mesh:M({map:cTex(256,256,meshDraw),metalness:.9,roughness:.35,transparent:true,alphaTest:.25,side:THREE.DoubleSide}),
    fin:M({map:cTex(128,256,finDraw),metalness:.8,roughness:.3}),blk:M({color:0x0c0d10,metalness:.1,roughness:.85,side:THREE.DoubleSide}),gold:M({color:0xd9a441,metalness:1,roughness:.22}),
    ti:M({color:0x8a8580,metalness:.9,roughness:.35}),blue:M({color:0x2a5db0,metalness:.2,roughness:.45}),green:M({color:0x2f7d4a,metalness:.2,roughness:.5}),
    lens:P({color:0x1a1440,metalness:.6,roughness:.03,clearcoat:1,iridescence:1,iridescenceIOR:1.9}),mirror:M({color:0xe8ecf2,metalness:1,roughness:.02}),
    glow:M({color:0x1b4d78,emissive:0x5fb6ff,emissiveIntensity:1.6,roughness:.5}),lamp:M({color:0x442211,emissive:0xff5a2a,emissiveIntensity:2,roughness:.5}),
    ghost:M({color:0x6fb7ff,metalness:0,roughness:.6,transparent:true,opacity:.09,depthWrite:false,side:THREE.DoubleSide}),
    crumple:M({map:null,color:0xb48a3c,metalness:.85,roughness:.38,flatShading:true}),
    crumpleD:M({color:0xa9adb6,metalness:.9,roughness:.36,flatShading:true,side:THREE.DoubleSide})}};
  return MDL}

