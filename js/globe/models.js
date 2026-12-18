'use strict';
/* Çarpışma ve yakın inceleme sahneleri için ayrıntılı, gerçek ölçekli modeller (1 m = MK sahne birimi) ve prosedürel dokular.
   Eksenler (model içi): +Z uçuş yönü, +Y zenit (Dünya'dan dışarı), ±X yörünge normali (güneş panelleri bu eksende açılır).
   Tipler: eo (optik yer gözlem), sar (radar), com (haberleşme), flat (düz takımuydu uydusu), cube (CubeSat), srv (servis aracı),
           tele (uzay teleskobu), mod (basınçlı modül), irid (Iridium 1. nesil), cylsat (silindir gövde), wx (hava durumu uydusu),
           rb (roket üst kademesi), kkv (önleyici), deb (enkaz parçası).
   Her parça userData.k ile malzeme anahtarını taşır. userData.brk çarpışmada nasıl kırılacağını söyler:
   box → yüz plakaları + iç donanım, panel → hücre karoları, cyl → kavisli kabuk plakaları. */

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
const cellDraw=(g,w,h)=>{ // GaAs hücreler: köşesi kesik koyu mavi hücreler, ince gümüş parmaklar, bara şeritleri
  g.fillStyle='#b9bec8';g.fillRect(0,0,w,h);const nx=8,ny=12,cw=w/nx,ch=h/ny,r=mulberry(5);
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const x=i*cw+2.5,y=j*ch+2.5,a=cw-5,b=ch-5,c=a*.14;
    g.fillStyle=`hsl(${224+r()*10},${48+r()*14}%,${14+r()*9}%)`;g.beginPath();g.moveTo(x+c,y);g.lineTo(x+a-c,y);g.lineTo(x+a,y+c);g.lineTo(x+a,y+b-c);g.lineTo(x+a-c,y+b);g.lineTo(x+c,y+b);g.lineTo(x,y+b-c);g.lineTo(x,y+c);g.closePath();g.fill();
    g.strokeStyle='rgba(190,200,225,.28)';g.lineWidth=.7;for(let k=1;k<9;k++){g.beginPath();g.moveTo(x+3,y+k*b/9);g.lineTo(x+a-3,y+k*b/9);g.stroke()}
    g.fillStyle='rgba(225,230,240,.75)';g.fillRect(x+a*.5-1.2,y,2.4,b)}};
const radDraw=(g,w,h)=>{g.fillStyle='#d9dde4';g.fillRect(0,0,w,h);const r=mulberry(3),n=16,s=w/n;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const l=78+r()*14;g.fillStyle=`hsl(215,10%,${l}%)`;g.fillRect(i*s+1,j*s+1,s-2,s-2)}};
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
  const t=cTex(512,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#000');gr.addColorStop(.47,'#07090e');gr.addColorStop(.53,'#2c4f80');gr.addColorStop(.7,'#6c90bf');gr.addColorStop(1,'#b5c9e2');g.fillStyle=gr;g.fillRect(0,0,w,h);
    const s=g.createRadialGradient(w*.3,h*.28,0,w*.3,h*.28,26);s.addColorStop(0,'#fff');s.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=s;g.fillRect(0,0,w,h)});
  t.mapping=THREE.EquirectangularReflectionMapping;const pm=new THREE.PMREMGenerator(renderer),rt=pm.fromEquirectangular(t);pm.dispose();t.dispose();return rt.texture}
function glowTex(){return cTex(64,64,(g,w)=>{const gr=g.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.25,'rgba(255,255,255,.75)');gr.addColorStop(.6,'rgba(255,255,255,.18)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,w)},false)}

function mdlInit(){
  if(MDL)return MDL;
  const env=envTex(G.renderer),bump=cTex(512,512,foilDraw('#808080','#ffffff','#1a1a1a'),false);
  const M=o=>{const m=new THREE.MeshStandardMaterial({envMap:env,envMapIntensity:1.15,...o});m.userData.shared=true;return m};
  const P=o=>{const m=new THREE.MeshPhysicalMaterial({envMap:env,envMapIntensity:1.15,...o});m.userData.shared=true;return m};
  MDL={glow:glowTex(),ring:ringTex(),streak:streakTex(),puff:puffTex(),mat:{
    foilG:M({map:cTex(512,512,foilDraw('#c08a26','#ffe9a8','#5a3c0c')),bumpMap:bump,bumpScale:1.2,metalness:.9,roughness:.3}),
    foilS:M({map:cTex(512,512,foilDraw('#b6bcc6','#ffffff','#545b68',91)),bumpMap:bump,bumpScale:1.2,metalness:.9,roughness:.28}),
    foilK:M({map:cTex(512,512,foilDraw('#26282d','#6c7280','#08090b',33)),bumpMap:bump,bumpScale:1,metalness:.5,roughness:.45}),
    cell:P({map:cTex(512,768,cellDraw),metalness:.35,roughness:.3,clearcoat:1,clearcoatRoughness:.06,iridescence:.35,iridescenceIOR:1.6}), // kapak camı: parlak, hafif yanardöner
    arr:M({map:cTex(512,512,arrDraw),metalness:.35,roughness:.45}),pcb:M({map:cTex(256,256,pcbDraw),metalness:.2,roughness:.55}),kapton:M({map:cTex(256,256,blanketDraw),metalness:.45,roughness:.4}),
    tank:M({color:0x9c968c,metalness:.95,roughness:.24}),batt:M({color:0x2b4c8c,metalness:.3,roughness:.5}),red:M({color:0xb3261e,metalness:.1,roughness:.5}),olive:M({color:0x6f7562,metalness:.25,roughness:.6}),
    back:M({map:cTex(256,256,backDraw),metalness:.25,roughness:.7}),
    rad:M({map:cTex(256,256,radDraw),metalness:.7,roughness:.16}),
    alu:M({color:0xbfc3ca,metalness:.92,roughness:.32}),
    dark:M({color:0x17191d,metalness:.35,roughness:.6}),
    white:M({color:0xeceef0,metalness:.05,roughness:.55}),
    fabric:M({map:cTex(512,512,fabricDraw),metalness:.05,roughness:.8}),
    paint:M({map:cTex(1024,512,paintDraw),metalness:.15,roughness:.5}),
    nozzle:M({color:0x3b3733,metalness:.85,roughness:.42,side:THREE.DoubleSide}),
    copper:M({color:0xb8763c,metalness:.95,roughness:.3}),
    glass:M({color:0x0b1735,metalness:1,roughness:.04}),
    dish:M({color:0xf1f1ee,metalness:.08,roughness:.5,side:THREE.DoubleSide}),
    crumple:M({map:null,color:0xb48a3c,metalness:.85,roughness:.38,flatShading:true}),
    crumpleD:M({color:0xa9adb6,metalness:.9,roughness:.36,flatShading:true,side:THREE.DoubleSide})}};
  return MDL}

// yardımcılar
function part(g,geo,mk,x=0,y=0,z=0,rx=0,ry=0,rz=0){const m=new THREE.Mesh(geo,Array.isArray(mk)?mk.map(k=>MDL.mat[k]):MDL.mat[mk]);
  m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.userData.k=Array.isArray(mk)?mk.find(k=>k!=='alu'&&k!=='rad')||mk[0]:mk;g.add(m);return m}
const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d),cyl=(r1,r2,h,s=24,open=false)=>new THREE.CylinderGeometry(r1,r2,h,s,1,open);
function bell(r0,r1,len,s=32){const p=[];for(let i=0;i<=16;i++){const k=i/16;p.push(new THREE.Vector2(r0+(r1-r0)*Math.pow(k,.6),-k*len))}return new THREE.LatheGeometry(p,s)}
function paraboloid(R,depth,s=40){const p=[];for(let i=0;i<=14;i++){const r=R*i/14;p.push(new THREE.Vector2(r,depth*(r/R)**2))}return new THREE.LatheGeometry(p,s)}
const tagBrk=(m,o)=>(m.userData.brk=o,m);
// Gövde kutusu: yüzler + alüminyum köşe profilleri
function bodyBox(g,w,h,d,mk,x=0,y=0,z=0,rail=.022){const m=tagBrk(part(g,box(w,h,d),mk,x,y,z),{t:'box',w,h,d,mk});const t=Math.min(w,h,d)*rail*1.6,q=t*.35;
  for(const a of [-1,1])for(const b of [-1,1]){part(g,box(t,h+q,t),'alu',x+a*w/2,y,z+b*d/2);part(g,box(w+q,t,t),'alu',x,y+a*h/2,z+b*d/2);part(g,box(t,t,d+q),'alu',x+a*w/2,y+b*h/2,z)}return m}
function bodyCyl(g,r,len,mk,x=0,y=0,z=0,rx=0,ry=0,rz=0,s=48){return tagBrk(part(g,cyl(r,r,len,s),mk,x,y,z,rx,ry,rz),{t:'cyl',r,len,mk})}
function tube(g,pts,r,mk){const c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)));return part(g,new THREE.TubeGeometry(c,24,r,6),mk)}
function rod(g,a,b,r,mk='alu'){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A),m=part(g,cyl(r,r,d.length(),8),mk,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return m}
function wing(g,side,b,nP,pw,ph,y=0,z=0,back='back'){ // güneş paneli kanadı: V boyunduruk, menteşeler, kenar çerçevesi, arka kablo demeti
  const W=new THREE.Group();W.userData.wing=true;const x0=.5*b,gap=.05*b,yl=.35*b,th=.022*b;
  part(W,cyl(.045*b,.045*b,.07*b,20),'dark',side*(x0+.03*b),y,z,0,0,Math.PI/2); // tahrik (SADA)
  rod(W,[side*(x0+.06*b),y,z],[side*(x0+yl),y,z+ph*.36],.012*b);rod(W,[side*(x0+.06*b),y,z],[side*(x0+yl),y,z-ph*.36],.012*b);
  part(W,cyl(.012*b,.012*b,ph*.8,8),'alu',side*(x0+yl),y,z,Math.PI/2,0,0);
  for(let i=0;i<nP;i++){const cx=side*(x0+yl+gap+pw*(i+.5)+gap*i);
    tagBrk(part(W,box(pw,th,ph),['alu','alu','cell',back,'alu','alu'],cx,y,z),{t:'panel',w:pw,h:th,d:ph,mk:['alu','alu','cell',back,'alu','alu']});
    for(const s of [-1,1])part(W,box(pw,th*1.5,.018*b),'alu',cx,y,z+s*ph/2);
    part(W,box(.02*b,th*.5,ph*.92),'alu',cx-pw*.25,y-th*.8,z);part(W,box(.02*b,th*.5,ph*.92),'alu',cx+pw*.25,y-th*.8,z); // arka kirişler
    for(const s of [-1,0,1])part(W,box(gap*1.5,th*1.6,.05*b),'dark',cx-side*(pw/2+gap/2),y,z+s*ph*.34);
    part(W,cyl(.007*b,.007*b,pw,5),'copper',cx,y-th,z+ph*.1,0,0,Math.PI/2)}
  g.add(W);return W}
function thrusters(g,b,zb,n=4,r=.035){for(let i=0;i<n;i++){const a=i/n*2*Math.PI+Math.PI/4,x=Math.cos(a)*b*.36,y=Math.sin(a)*b*.36;part(g,box(r*b*2.2,r*b*2.2,r*b),'dark',x,y,zb-r*b*.2);part(g,bell(r*b*.3,r*b,r*b*2.4,18),'nozzle',x,y,zb-r*b*.6,Math.PI/2,0,0)}}
function starTracker(g,b,x,y,z,rx,rz){const st=new THREE.Group();st.position.set(x,y,z);st.rotation.set(rx,0,rz);part(st,box(.12*b,.1*b,.12*b),'dark',0,.02*b,0);part(st,cyl(.055*b,.055*b,.08*b,16),'dark',0,.1*b,0);
  part(st,cyl(.11*b,.06*b,.17*b,20,true),'white',0,.2*b,0);part(st,cyl(.104*b,.055*b,.165*b,20,true),'nozzle',0,.2*b,0);part(st,new THREE.CircleGeometry(.05*b,18),'glass',0,.135*b,0,-Math.PI/2,0,0);g.add(st)}
function adapterRing(g,b,z,r=.34){part(g,new THREE.TorusGeometry(r*b,.018*b,10,48),'alu',0,0,z);part(g,cyl(r*b*.97,r*b*.97,.05*b,40,true),'alu',0,0,z+.02*b,Math.PI/2,0,0)}
function sensors(g,b,top){ // GPS yamaları, kaba güneş algılayıcıları, test konektörleri
  for(const [x,z] of [[-.3,.3],[.32,-.34]])part(g,box(.13*b,.02*b,.13*b),'white',x*b,top,z*b);
  for(const [x,z] of [[-.42,-.42],[.42,.42],[.42,-.1]]){part(g,cyl(.02*b,.024*b,.03*b,12),'alu',x*b,top,z*b);part(g,new THREE.SphereGeometry(.016*b,10,6),'glass',x*b,top+.018*b,z*b)}
  part(g,box(.1*b,.05*b,.07*b),'dark',-.1*b,top,-.38*b)}
function decal(g,text,w,h,x,y,z,ry){ // gövdeye işlenmiş ad ve şerit
  const t=cTex(512,Math.round(512*h/w),(c,W,H)=>{c.fillStyle='#eef0f3';c.fillRect(0,0,W,H);c.fillStyle='#e4572e';c.fillRect(0,H*.84,W,H*.07);c.fillStyle='#15223b';let z=H*.5;c.font=`700 ${z}px "Saira Semi Condensed",sans-serif`;while(c.measureText(text).width>W*.88&&z>8){z*=.9;c.font=`700 ${z}px "Saira Semi Condensed",sans-serif`}c.textAlign='center';c.textBaseline='middle';c.fillText(text,W/2,H*.45)});
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:t,roughness:.55,metalness:.05,envMap:MDL.mat.white.envMap,envMapIntensity:.6}));m.position.set(x,y,z);m.rotation.y=ry;m.userData.k='white';g.add(m);return m}

const MODEL_BUILD={
  eo(g,b,seed,nm){ // optik yer gözlem uydusu
    const H=1.1*b;bodyBox(g,b,H,b,['rad','rad','foilG','foilG','foilG','foilG']);
    part(g,box(b*1.06,.045*b,b*1.06),'alu',0,-.57*b,0);
    const ty=-.57*b-.36*b;bodyCyl(g,.33*b,.72*b,'foilS',0,ty,0).geometry=cyl(.33*b,.33*b,.72*b,48,true);
    part(g,cyl(.31*b,.31*b,.7*b,48,true),'nozzle',0,ty,0);
    for(const q of [-.2,0,.2])part(g,new THREE.TorusGeometry(.305*b,.008*b,6,48),'dark',0,ty+q*b,0,Math.PI/2,0,0); // iç perdeler
    part(g,new THREE.SphereGeometry(.6*b,40,10,0,Math.PI*2,0,.5),'glass',0,ty+.2*b-.6*b*1.0+.02*b+.28*b,0); // birincil ayna
    part(g,cyl(.075*b,.075*b,.05*b,24),'dark',0,ty-.28*b,0);for(let i=0;i<4;i++){const a=i*Math.PI/2+.4;rod(g,[Math.cos(a)*.07*b,ty-.28*b,Math.sin(a)*.07*b],[Math.cos(a)*.31*b,ty-.28*b,Math.sin(a)*.31*b],.007*b,'dark')} // ikincil ayna ve örümcek
    part(g,new THREE.TorusGeometry(.333*b,.014*b,8,48),'alu',0,ty-.36*b,0,Math.PI/2,0,0);
    const dr=new THREE.Group();dr.position.set(0,ty-.36*b,-.34*b);dr.rotation.set(-1.95,0,0);part(dr,cyl(.34*b,.34*b,.02*b,40),'foilS',0,0,-.34*b);g.add(dr); // açık teleskop kapağı
    for(const s of [-1,1])starTracker(g,b,s*.26*b,.58*b,-.26*b,-.5,s*.45);
    sensors(g,b,.56*b);part(g,cyl(.018*b,.018*b,.8*b,10),'alu',.46*b,.5*b,0,Math.PI/2,0,0); // manyetik tork çubuğu
    const xb=new THREE.Group();xb.position.set(.3*b,-.63*b,.36*b);part(xb,cyl(.03*b,.03*b,.1*b,12),'dark');part(xb,paraboloid(.13*b,.04*b,28),'dish',0,-.1*b,0,Math.PI,0,0);part(xb,cyl(.008*b,.012*b,.09*b,8),'copper',0,-.14*b,0);g.add(xb); // X-bant anten
    for(let i=0;i<7;i++)part(g,box(.006*b,H*.86,.02*b),'alu',.502*b,0,(-.39+i*.13)*b); // ısı boruları
    wing(g,1,b,2,.9*b,1.15*b,.15*b);wing(g,-1,b,2,.9*b,1.15*b,.15*b);thrusters(g,b,-.5*b);adapterRing(g,b,-.52*b,.22);
    if(nm){decal(g,nm,.62*b,.24*b,0,.22*b,.506*b,0)}
  },
  sar(g,b){ // radar uydusu: uzun düz faz dizisi, sırtta paneller
    bodyBox(g,.75*b,.75*b,1.1*b,['rad','rad','foilK','foilG','foilG','foilG']);
    for(let i=-2;i<=2;i++){if(i){tagBrk(part(g,box(.8*b,.05*b,.9*b),['alu','alu','foilS','arr','alu','alu'],0,-.52*b,i*.95*b),{t:'panel',w:.8*b,h:.05*b,d:.9*b,mk:['alu','alu','foilS','arr','alu','alu']})}else tagBrk(part(g,box(.8*b,.05*b,.9*b),['alu','alu','foilS','arr','alu','alu'],0,-.52*b,0),{t:'panel',w:.8*b,h:.05*b,d:.9*b,mk:['alu','alu','foilS','arr','alu','alu']})}
    for(const s of [-1,1])for(const q of [-1,1]){rod(g,[q*.3*b,-.2*b,s*.5*b],[q*.3*b,-.49*b,s*1.5*b],.012*b);rod(g,[q*.3*b,-.49*b,s*.5*b],[q*.3*b,-.49*b,s*2.3*b],.01*b)}
    for(const s of [-1,1])starTracker(g,b,s*.22*b,.4*b,.3*b,.4,s*.5);sensors(g,b*.75,.385*b);
    wing(g,1,b*.75,3,.7*b,.95*b,.2*b);wing(g,-1,b*.75,3,.7*b,.95*b,.2*b);thrusters(g,b*.8,-.56*b);
  },
  com(g,b,seed,nm){ // haberleşme uydusu: çanak antenler, üç panelli kanatlar
    bodyBox(g,b,1.2*b,b,['rad','rad','foilG','foilG','foilG','foilG']);
    const d=new THREE.Group();d.position.set(0,-.62*b,.15*b);d.rotation.set(Math.PI+.35,0,0);
    part(d,paraboloid(.58*b,.2*b,56),'dish');part(d,new THREE.TorusGeometry(.58*b,.01*b,8,56),'alu',0,.2*b,0,Math.PI/2,0,0);
    for(let i=0;i<8;i++){const a=i/8*2*Math.PI;rod(d,[Math.cos(a)*.08*b,-.015*b,Math.sin(a)*.08*b],[Math.cos(a)*.55*b,.165*b,Math.sin(a)*.55*b],.008*b,'alu')} // arka kaburgalar
    part(d,cyl(.03*b,.06*b,.18*b,18),'foilG',0,.55*b,0);part(d,cyl(.035*b,.035*b,.03*b,16),'copper',0,.45*b,0);
    for(let i=0;i<3;i++){const a=i/3*2*Math.PI;rod(d,[Math.cos(a)*.52*b,.16*b,Math.sin(a)*.52*b],[Math.cos(a)*.03*b,.56*b,Math.sin(a)*.03*b],.008*b,'dark')}
    part(d,cyl(.06*b,.06*b,.1*b,14),'dark',0,-.05*b,0);g.add(d);
    for(const [x,y] of [[-.24,.25],[.24,.25],[0,-.18]]){const d2=new THREE.Group();d2.position.set(x*b,y*b,.53*b);d2.rotation.set(Math.PI/2,0,0);part(d2,paraboloid(.19*b,.05*b,32),'dish');part(d2,cyl(.016*b,.024*b,.09*b,10),'dark',0,.15*b,0);for(let i=0;i<3;i++){const a=i*2.094;rod(d2,[Math.cos(a)*.17*b,.04*b,Math.sin(a)*.17*b],[0,.16*b,0],.004*b,'alu')}g.add(d2)}
    for(const s of [-1,1]){part(g,cyl(.012*b,.012*b,.5*b,8),'alu',s*.3*b,.85*b,-.3*b);for(let k=0;k<5;k++)part(g,new THREE.TorusGeometry(.03*b,.005*b,5,16),'copper',s*.3*b,(.68+k*.085)*b,-.3*b,Math.PI/2,0,0)} // sarmal antenler
    for(let i=0;i<7;i++)for(const s of [-1,1])part(g,box(.006*b,1.05*b,.02*b),'alu',s*.503*b,0,(-.39+i*.13)*b);
    starTracker(g,b,.3*b,.63*b,.2*b,.5,-.4);sensors(g,b,.61*b);
    wing(g,1,b,3,.85*b,1.25*b);wing(g,-1,b,3,.85*b,1.25*b);thrusters(g,b,-.5*b);adapterRing(g,b,-.52*b,.22);
    if(nm)decal(g,nm,.5*b,.2*b,0,.47*b,.507*b,0);
  },
  flat(g,b,seed,nm){ // düz takımuydu uydusu: yassı gövde, nadirde faz dizili antenler, tek uzun katlamalı panel, optik bağlantı başlıkları
    bodyBox(g,1.6*b,.2*b,.9*b,['alu','alu','foilS','dark','foilS','foilS'],0,0,0,.05);
    for(let i=0;i<4;i++)tagBrk(part(g,box(.34*b,.025*b,.34*b),['alu','alu','alu','arr','alu','alu'],(-.54+i*.36)*b,-.112*b,.14*b),{t:'panel',w:.34*b,h:.025*b,d:.34*b,mk:['alu','alu','alu','arr','alu','alu']});
    for(const x of [-.6,.6]){const d=new THREE.Group();d.position.set(x*b,-.14*b,-.27*b);d.rotation.x=Math.PI;part(d,paraboloid(.13*b,.04*b,28),'dish');part(d,cyl(.01*b,.016*b,.08*b,8),'dark',0,.08*b,0);g.add(d)} // ağ geçidi çanakları
    for(const s of [-1,1]){part(g,cyl(.06*b,.06*b,.1*b,18),'dark',s*.72*b,.02*b,.49*b,Math.PI/2,0,0);part(g,new THREE.CircleGeometry(.045*b,18),'glass',s*.72*b,.02*b,.543*b)} // lazer bağlantı
    for(let i=0;i<6;i++)part(g,box(.2*b,.012*b,.6*b),i%2?'foilK':'foilS',(-.62+i*.25)*b,.106*b,.05*b);
    starTracker(g,b*.7,.55*b,.1*b,-.28*b,-.4,-.3);starTracker(g,b*.7,.25*b,.1*b,-.3*b,-.4,.3);
    part(g,cyl(.045*b,.045*b,.12*b,14),'dark',0,.15*b,-.3*b);rod(g,[0,.2*b,-.3*b],[0,.62*b,-.2*b],.028*b);
    const W=new THREE.Group();W.userData.wing=true;W.position.set(0,.66*b,-.2*b);const n=8,pw=4.2*b/n;
    for(let i=0;i<n;i++){const mk=['alu','alu','cell','kapton','alu','alu'];tagBrk(part(W,box(pw*.97,.014*b,1.25*b),mk,(i-(n-1)/2)*pw,0,0),{t:'panel',w:pw*.97,h:.014*b,d:1.25*b,mk});if(i)part(W,cyl(.01*b,.01*b,1.2*b,6),'alu',(i-n/2)*pw,-.008*b,0,Math.PI/2,0,0)}
    for(const s of [-1,1])part(W,box(4.2*b,.01*b,.012*b),'alu',0,-.012*b,s*.5*b);g.add(W);
    part(g,cyl(.07*b,.07*b,.05*b,20),'dark',0,0,-.47*b,Math.PI/2,0,0);part(g,new THREE.TorusGeometry(.045*b,.012*b,8,24),'copper',0,0,-.497*b); // Hall iticisi
    if(nm)decal(g,nm,.5*b,.13*b,0,.02*b,.457*b,0);
  },
  cube(g,b,seed,nm){ // küp uydu (3U): raylar, gövde hücreleri, açılır kanatlar, şerit antenler
    const w=.5*b,h=1.5*b,mk=['cell','cell','foilK','foilK','cell','cell'];tagBrk(part(g,box(w,w,h),['cell','cell','cell','dark','alu','alu']),{t:'box',w,h:w,d:h,mk:['cell','cell','cell','dark','alu','alu']});
    for(const a of [-1,1])for(const c of [-1,1])part(g,box(.05*b,.05*b,h*1.03),'alu',a*w/2,c*w/2,0);
    for(const z of [-.5,-.167,.167,.5])for(const a of [-1,1]){part(g,box(w,.03*b,.03*b),'alu',0,a*w/2,z*h);part(g,box(.03*b,w,.03*b),'alu',a*w/2,0,z*h)}
    part(g,cyl(.16*b,.16*b,.06*b,28),'dark',0,-w/2,.35*b);part(g,new THREE.CircleGeometry(.13*b,28),'glass',0,-w/2-.032*b,.35*b,Math.PI/2,0,0);
    for(const s of [-1,1]){const W=new THREE.Group();W.userData.wing=true;for(let i=0;i<2;i++){const m=['alu','alu','cell','pcb','alu','alu'];tagBrk(part(W,box(w*.98,.018*b,h*.96),m,s*(w*1.02+i*w*1.04),w/2,0),{t:'panel',w:w*.98,h:.018*b,d:h*.96,mk:m});for(const q of [-1,1])part(W,box(.04*b,.03*b,.08*b),'alu',s*(w*.5+i*w*1.04),w/2,q*h*.3)}g.add(W)}
    for(const a of [-1,1])for(const c of [-1,1])rod(g,[a*.1*b,c*.1*b,-h/2],[a*.75*b,c*.75*b,-h/2-.25*b],.008*b,'copper');
    part(g,box(.14*b,.14*b,.02*b),'white',0,0,h/2+.01*b);if(nm)decal(g,nm,.34*b,.14*b,0,-.13*b,h/2+.012*b,0);
  },
  srv(g,b,seed,nm){ // servis / enkaz temizleme aracı: robot kol, yakalama halkası, kameralar
    bodyBox(g,b,.95*b,1.1*b,['rad','rad','foilG','foilK','foilG','foilG']);
    part(g,cyl(.3*b,.36*b,.16*b,40,true),'dark',0,0,.63*b,Math.PI/2,0,0);part(g,new THREE.TorusGeometry(.3*b,.025*b,10,48),'alu',0,0,.71*b);for(let i=0;i<3;i++){const a=i*2.094+.5;part(g,box(.07*b,.07*b,.12*b),'copper',Math.cos(a)*.3*b,Math.sin(a)*.3*b,.76*b)}
    const J=[[.3*b,.5*b,.4*b],[.42*b,1.0*b,.62*b],[.25*b,1.15*b,1.25*b],[.08*b,.8*b,1.6*b]];for(let i=0;i<3;i++){rod(g,J[i],J[i+1],.035*b,'white');part(g,new THREE.SphereGeometry(.06*b,20,12),'dark',...J[i+1])}part(g,cyl(.07*b,.07*b,.1*b,18),'alu',...J[0]);
    for(const s of [-1,1])part(g,box(.03*b,.16*b,.05*b),'copper',J[3][0]+s*.05*b,J[3][1]-.1*b,J[3][2]+.03*b,.5,0,0); // kıskaç
    for(const x of [-.35,.35]){part(g,cyl(.05*b,.05*b,.12*b,16),'dark',x*b,-.32*b,.6*b,Math.PI/2,0,0);part(g,new THREE.CircleGeometry(.04*b,16),'glass',x*b,-.32*b,.662*b)}
    starTracker(g,b,-.28*b,.5*b,-.3*b,-.5,.45);sensors(g,b,.485*b);wing(g,1,b,2,.95*b,1.1*b);wing(g,-1,b,2,.95*b,1.1*b);thrusters(g,b,-.55*b);part(g,bell(.04*b,.14*b,.24*b,28),'nozzle',0,0,-.58*b,Math.PI/2,0,0);
    if(nm)decal(g,nm,.5*b,.18*b,-.1*b,-.18*b,.557*b,0);
  },
  tele(g,b){ // uzay teleskobu: uzun folyo kaplı tüp, kapak, iki kanat, yüksek kazançlı antenler
    const r=.42*b;bodyCyl(g,r,2.1*b,'foilS',0,0,.5*b,Math.PI/2,0,0);bodyCyl(g,r*1.4,1*b,'foilS',0,0,-.95*b,Math.PI/2,0,0);
    for(const z of [-1.43,-.46,.1,.6,1.1])part(g,new THREE.TorusGeometry((z<-.4?r*1.4:r)*1.01,.014*b,8,56),'alu',0,0,z*b);part(g,cyl(r*.95,r*.95,.4*b,48,true),'nozzle',0,0,1.4*b,Math.PI/2,0,0);part(g,new THREE.CircleGeometry(r*.94,48),'dark',0,0,1.5*b);
    part(g,cyl(r*1.02,r*1.02,.03*b,48),'foilS',0,r*1.15,1.95*b,.35,0,0);for(const s of [-1,1]){const d=new THREE.Group();d.position.set(0,s*1.0*b,.2*b);part(d,paraboloid(.22*b,.06*b,32),'dish',0,0,0,s>0?0:Math.PI,0,0);g.add(d);rod(g,[0,s*r,-.3*b],[0,s*1.0*b,.2*b],.014*b)}
    for(let i=0;i<10;i++){const a=i/10*6.283;part(g,box(.22*b,.02*b,.4*b),i%3?'foilS':'rad',Math.cos(a)*r*1.41,Math.sin(a)*r*1.41,-.95*b,0,0,a-Math.PI/2)}
    wing(g,1,b*.9,1,1.0*b,2.3*b);wing(g,-1,b*.9,1,1.0*b,2.3*b);
  },
  mod(g,b,seed,nm){ // basınçlı modül / istasyon: mikrometeorit kalkan panelleri, pencereler, yanaşma kapısı, radyatörler
    const r=.45*b,len=2.2*b;bodyCyl(g,r,len,'fabric',0,0,0,Math.PI/2,0,0);
    for(let k=0;k<4;k++)for(let i=0;i<12;i++){const a=i/12*6.283+.13,z=(-.82+k*.55)*b;part(g,box(.2*b,.012*b,.5*b),(i+k)%5?'white':'rad',Math.cos(a)*r*1.018,Math.sin(a)*r*1.018,z,0,0,a-Math.PI/2)}
    for(const z of [-len/2,len/2])part(g,new THREE.SphereGeometry(r,40,16,0,Math.PI*2,0,Math.PI/2),'fabric',0,0,z,z>0?Math.PI/2:-Math.PI/2,0,0);
    part(g,cyl(r*.46,r*.5,.16*b,40),'alu',0,0,len/2+r*.92,Math.PI/2,0,0);part(g,new THREE.TorusGeometry(r*.42,.03*b,10,40),'dark',0,0,len/2+r*1.12);part(g,new THREE.CircleGeometry(r*.34,32),'white',0,0,len/2+r*1.13);for(let i=0;i<3;i++){const a=i*2.094;part(g,box(.05*b,.02*b,.1*b),'alu',Math.cos(a)*r*.42,Math.sin(a)*r*.42,len/2+r*1.2,0,0,a)}
    for(const z of [-len*.28,len*.28,0])part(g,new THREE.TorusGeometry(r*1.04,.012*b,8,56),'alu',0,0,z);
    for(const [a,z] of [[-1.2,.45],[-1.9,.45],[-1.55,-.35]]){const x=Math.cos(a)*r*1.03,y=Math.sin(a)*r*1.03;part(g,cyl(.08*b,.08*b,.03*b,24),'alu',x,y,z*b,0,0,a-Math.PI/2);part(g,cyl(.06*b,.06*b,.036*b,24),'glass',x*1.005,y*1.005,z*b,0,0,a-Math.PI/2)} // pencereler
    for(const z of [-.75,.75])rod(g,[.15*b,r*1.05,z*b],[.15*b,r*1.05,(z>0?z-.5:z+.5)*b],.01*b,'copper'); // tutamaklar
    for(const s of [-1,1])for(const z of [-.6*b,.6*b])wing(g,s,b*.9,2,1.1*b,.9*b,0,z,'kapton');
    for(const s of [-1,1])tagBrk(part(g,box(.03*b,.9*b,.55*b),'rad',s*.18*b,.95*b,-.35*b,0,0,-s*.15),{t:'panel',w:.03*b,h:.9*b,d:.55*b,mk:'rad'});rod(g,[0,r,-.35*b],[0,.95*b,-.35*b],.02*b);
    if(nm)decal(g,nm,.5*b,.2*b,r*1.04,0,.0*b,Math.PI/2);
  },
  irid(g,b){ // Iridium 1. nesil: üçgen prizma gövde, aynalı üç ana görev anteni, iki panel
    const R=.5*b,H=1.9*b;tagBrk(part(g,new THREE.CylinderGeometry(R,R,H,3),'foilG',0,0,0,0,Math.PI,0),{t:'box',w:R*1.3,h:H,d:R*1.1,mk:['foilG','foilG','alu','alu','foilG','foilG']});
    for(let i=0;i<3;i++){const a=i*2.0944+Math.PI/2+Math.PI/3;const A=new THREE.Group();A.position.set(Math.cos(a)*R*.95,-H*.45,-Math.sin(a)*R*.95);A.rotation.order='YXZ';A.rotation.set(-.66,a+Math.PI/2,0,'YXZ');const mk=['alu','alu','alu','alu','arr','rad'];tagBrk(part(A,box(.5*b,1.1*b,.03*b),mk),{t:'panel',w:.5*b,h:1.1*b,d:.03*b,mk});for(const s of [-1,1])part(A,box(.02*b,1.1*b,.05*b),'alu',s*.25*b,0,0);g.add(A)} // parlama yapan ayna gibi antenler
    for(let k=0;k<3;k++)part(g,new THREE.CylinderGeometry(R*1.03,R*1.03,.03*b,3),'alu',0,(-.4+k*.4)*H,0,0,Math.PI,0);
    for(const x of [-.2,.2,0])part(g,cyl(.05*b,.09*b,.16*b,18),'copper',x*b,-H*.5-.06*b,x?0:.15*b);
    wing(g,1,b*.8,2,.75*b,1.05*b,.55*b);wing(g,-1,b*.8,2,.75*b,1.05*b,.55*b);thrusters(g,b*.5,-.35*b,3);
  },
  cylsat(g,b){ // Strela/Tselina benzeri: gövdesi hücre kaplı silindir, ısı kontrol panjurları, kütle çekim çubuğu, kamçı antenler
    const r=.5*b,H=1.5*b;bodyCyl(g,r,H*.62,'cell',0,-.1*H,0);bodyCyl(g,r*.96,H*.2,'olive',0,.31*H,0);part(g,new THREE.SphereGeometry(r*.96,40,12,0,Math.PI*2,0,Math.PI/2),'olive',0,.41*H,0).scale.y=.35;part(g,cyl(r*.7,r*.96,.12*b,40),'alu',0,-.45*H,0);
    for(let i=0;i<16;i++){const a=i/16*6.283;part(g,box(.012*b,H*.62,.03*b),'alu',Math.cos(a)*r*1.005,-.1*H,Math.sin(a)*r*1.005,0,-a,0)}for(const y of [-.41,-.2,.0,.21])part(g,new THREE.TorusGeometry(r*1.01,.012*b,8,48),'alu',0,y*H,0,Math.PI/2,0,0);
    for(let i=0;i<10;i++){const a=i/10*6.283;part(g,box(.16*b,.15*b,.01*b),i%2?'rad':'white',Math.cos(a)*r*.975,.31*H,Math.sin(a)*r*.975,0,Math.PI/2-a,0)}
    rod(g,[0,.5*H,0],[0,2.6*b,0],.016*b);part(g,new THREE.SphereGeometry(.09*b,20,12),'alu',0,2.6*b,0);
    for(let i=0;i<4;i++){const a=i*Math.PI/2+.4;rod(g,[Math.cos(a)*r*.6,-.48*H,Math.sin(a)*r*.6],[Math.cos(a)*r*1.5,-.95*H,Math.sin(a)*r*1.5],.011*b,'copper')}part(g,cyl(.1*b,.16*b,.14*b,20),'dark',0,-.54*H,0);
  },
  wx(g,b){ // hava durumu uydusu: kutu gövde, tarayıcı radyometreler, iki kanat
    bodyBox(g,.95*b,.85*b,1.15*b,['foilG','foilG','foilG','foilK','foilG','foilG']);for(const [x,z,r] of [[-.25,.3,.12],[.22,.25,.15],[0,-.25,.1]]){part(g,cyl(r*b,r*b,.22*b,28),'white',x*b,-.52*b,z*b);part(g,new THREE.CircleGeometry(r*.8*b,24),'glass',x*b,-.632*b,z*b,Math.PI/2,0,0)}
    part(g,cyl(.16*b,.16*b,.26*b,28),'foilS',-.1*b,-.2*b,.68*b,0,0,Math.PI/2);part(g,box(.25*b,.25*b,.1*b),'rad',.3*b,.15*b,.6*b);const d=new THREE.Group();d.position.set(.32*b,-.55*b,-.42*b);d.rotation.set(Math.PI-.2,0,0);part(d,paraboloid(.2*b,.06*b,32),'dish');part(d,cyl(.01*b,.018*b,.12*b,8),'copper',0,.12*b,0);g.add(d);
    starTracker(g,b,.25*b,.45*b,.2*b,.4,-.4);sensors(g,b,.435*b);wing(g,1,b*.95,3,.75*b,1.2*b);wing(g,-1,b*.95,3,.75*b,1.2*b);thrusters(g,b,-.57*b);adapterRing(g,b,-.6*b,.25);
  },
  kkv(g,b){ // kinetik önleyici: arayıcı başlık, yan itki iticileri, motor
    const r=.28*b;bodyCyl(g,r,1.1*b,'white',0,0,0,Math.PI/2,0,0,36);part(g,cyl(r*.55,r,.35*b,36),'dark',0,0,.72*b,Math.PI/2,0,0);part(g,new THREE.SphereGeometry(r*.55,28,12,0,Math.PI*2,0,Math.PI/2),'glass',0,0,.89*b,Math.PI/2,0,0);
    for(const z of [-.4,-.05,.3])part(g,cyl(r*1.02,r*1.02,.05*b,36,true),z?'alu':'red',0,0,z*b,Math.PI/2,0,0);for(let i=0;i<4;i++){const a=i*Math.PI/2;const q=new THREE.Group();q.position.set(Math.cos(a)*r,Math.sin(a)*r,-.2*b);q.rotation.z=a-Math.PI/2+Math.PI;part(q,bell(.03*b,.09*b,.14*b,20),'nozzle');g.add(q)}
    for(let i=0;i<8;i++){const a=i/8*6.283;part(g,cyl(.02*b,.02*b,.06*b,10),'copper',Math.cos(a)*r*.8,Math.sin(a)*r*.8,-.58*b,Math.PI/2,0,0)}part(g,bell(.06*b,.2*b,.3*b,30),'nozzle',0,0,-.55*b,Math.PI/2,0,0);
  },
  rb(g,b){ // roket üst kademesi: boyalı tank, ara kademe, motor, borular, basınç küreleri
    const r=.45*b,H=3.3*b;bodyCyl(g,r,H*.62,'paint',0,0,0,Math.PI/2,0,0);
    part(g,cyl(r*.55,r,H*.13,48),'alu',0,0,H*.375,Math.PI/2,0,0);part(g,cyl(r*.55,r*.55,H*.03,40),'dark',0,0,H*.455,Math.PI/2,0,0);
    tagBrk(part(g,cyl(r,r,H*.13,48,true),'foilK',0,0,-H*.375,Math.PI/2,0,0),{t:'cyl',r,len:H*.13,mk:'foilK'});for(let i=0;i<18;i++){const a=i/18*6.283;part(g,box(.02*b,.02*b,H*.13),'alu',Math.cos(a)*r*1.01,Math.sin(a)*r*1.01,-H*.375,0,0,a)}
    part(g,new THREE.SphereGeometry(r*.96,32,12,0,Math.PI*2,0,Math.PI/2),'alu',0,0,-H*.31,-Math.PI/2,0,0);
    part(g,cyl(r*.18,r*.22,H*.08,24),'copper',0,0,-H*.42,Math.PI/2,0,0);part(g,bell(r*.2,r*.66,H*.26,48),'nozzle',0,0,-H*.46,Math.PI/2,0,0);for(let k=1;k<5;k++)part(g,new THREE.TorusGeometry(r*(.2+.46*(k/5)**.6)*1.02,.008*b,6,40),'dark',0,0,-H*(.46+.26*k/5));
    for(let i=0;i<4;i++){const a=i*Math.PI/2+.5;part(g,new THREE.SphereGeometry(r*.2,20,14),i%2?'tank':'copper',Math.cos(a)*r*.62,Math.sin(a)*r*.62,-H*.4)}
    tube(g,[[r*.1,r*.15,-H*.4],[r*.5,r*.2,-H*.43],[r*.45,r*.5,-H*.36]],.03*b,'alu');tube(g,[[-r*.1,-r*.1,-H*.41],[-r*.45,-r*.3,-H*.44],[-r*.5,-r*.45,-H*.36]],.024*b,'copper');
    part(g,box(.09*b,.07*b,H*.6),'white',0,r*1.04,0);part(g,box(.05*b,.05*b,H*.6),'dark',r*.74,-r*.74,0,0,0,Math.PI/4); // kablo kanalları
    for(const s of [-1,1]){part(g,box(.14*b,.14*b,.26*b),'dark',s*r*1.06,0,H*.2);part(g,bell(.012*b,.035*b,.06*b,12),'nozzle',s*r*1.2,0,H*.2,0,0,s*Math.PI/2)}
    for(const z of [-H*.31,H*.31,0])part(g,new THREE.TorusGeometry(r*1.005,.012*b,6,56),'alu',0,0,z);
  },
  deb(g,b,seed){ // enkaz parçası: yırtık bal peteği panel, buruşmuş sac, folyo ve sarkan kablo
    const r=mulberry(seed||1),geo=new THREE.PlaneGeometry(1.1*b,.8*b,18,14),p=geo.attributes.position;
    for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),e=Math.max(Math.abs(x)/(.55*b),Math.abs(y)/(.4*b));p.setXYZ(i,x*(1-.22*r()*(e>.9)),y*(1-.25*r()*(e>.9)),b*(.16*Math.sin(x/b*3.2+1)+.1*Math.cos(y/b*5+x/b*2))+(r()-.5)*.05*b*(1+e*2))}geo.computeVertexNormals();
    const m=part(g,geo,'crumple',0,0,0,.5,.2,0);m.material=MDL.mat.crumpleD;
    for(let i=0;i<4;i++){const mk=['alu','alu',r()<.6?'cell':'foilS','back','alu','alu'];part(g,box((.25+.3*r())*b,.02*b,(.2+.25*r())*b),mk,(r()-.5)*.8*b,(r()-.5)*.35*b,(r()-.5)*.5*b,r()*3,r()*3,r()*3)}
    rod(g,[-.5*b,-.1*b,0],[.35*b,.12*b,.2*b],.02*b);for(let i=0;i<3;i++)tube(g,[[(r()-.5)*.5*b,0,0],[(r()-.5)*b,(r()-.5)*.6*b,(r()-.5)*.6*b],[(r()-.5)*1.4*b,(r()-.5)*b,(r()-.5)*b]],.008*b,i?'copper':'dark');
    part(g,new THREE.IcosahedronGeometry(.16*b,1),'foilG',.2*b,-.12*b,-.15*b);
  }};
function buildModel(kind,mass,seed,name){
  mdlInit();const b=sizeOf(mass),g=new THREE.Group();(MODEL_BUILD[kind]||MODEL_BUILD.com)(g,b,seed,name);
  const bb=new THREE.Box3().setFromObject(g),len=bb.getSize(new THREE.Vector3()).length();
  g.scale.setScalar(MK);g.userData={kind,len,b};return g}
function ourKind(R){const t=S.m.type,m=R.mass;
  if(S.m.crewed||m>3000||(['tourism','lab','manufacturing','mining','depot'].includes(t)&&m>1500))return 'mod';
  if(m<=25)return 'cube';if(t==='servicing'||t==='debris')return 'srv';
  if(t==='internet')return R.count>=60?'flat':'com';if(t==='eo')return 'eo';return 'com'}
function otherKind(ob){if(ob.kind)return ob.kind;if(ob.cls==='p')return 'rb';if(ob.cls==='d')return 'deb';const n=(ob.n||'').toUpperCase();
  if(/STARLINK|ONEWEB|KUIPER|QIANFAN|GUOWANG|HULIANWANG/.test(n))return 'flat';if(/^ISS|CSS|TIANHE|ZARYA|WENTIAN|MENGTIAN|TIANGONG/.test(n))return 'mod';
  if(/LEMUR|FLOCK|DOVE|CUBE|SAT-?3U|SWARM|SPACEBEE|ASTROCAST/.test(n))return 'cube';
  if(/HUBBLE|HST|XUNTIAN|SWIFT|CHEOPS/.test(n))return 'tele';
  if(/ICEYE|CAPELLA|RADARSAT|SENTINEL-1|TERRASAR|TANDEM|COSMO-SKYMED|SAOCOM|KOMPSAT-5|UMBRA|STRIX|PAZ/.test(n))return 'sar';
  if(/NOAA|METOP|SUOMI|JPSS|FENGYUN|METEOR|TERRA|AQUA|ENVISAT/.test(n))return 'wx';
  if(/IRIDIUM 1?\d{1,2}$/.test(n))return 'irid';if(/COSMOS|STRELA|GONETS|TSELINA|PARUS/.test(n))return 'cylsat';
  if(/SENTINEL|LANDSAT|WORLDVIEW|PLEIADES|SPOT|GAOFEN|YAOGAN|JILIN|SKYSAT|GOKTURK|GÖKTÜRK|RASAT|IMECE|KOMPSAT|CARTOSAT|RESURS|KANOPUS|SUPERVIEW/.test(n))return 'eo';
  if(/IRIDIUM|GLOBALSTAR|ORBCOMM|LYNK|AST |BLUEBIRD|TURKSAT/.test(n))return 'com';
  return [...(ob.id||n)].reduce((a,c)=>a+c.charCodeAt(0),0)%2?'eo':'com'}
const KIND_N=()=>({eo:L('optik yer gözlem uydusu','optical Earth-observation satellite'),sar:L('radar uydusu','radar satellite'),com:L('haberleşme uydusu','communications satellite'),flat:L('düz gövdeli takımuydu uydusu','flat-panel constellation satellite'),cube:L('küp uydu','CubeSat'),srv:L('servis uydusu','servicing satellite'),tele:L('uzay teleskobu','space telescope'),mod:L('basınçlı modül','pressurised module'),
  irid:L('Iridium (1. nesil)','Iridium (first generation)'),cylsat:L('silindir gövdeli uydu','cylindrical satellite'),wx:L('hava durumu uydusu','weather satellite'),rb:L('roket üst kademesi','rocket upper stage'),kkv:L('önleyici (kinetik)','kinetic interceptor'),deb:L('enkaz parçası','debris fragment')});
