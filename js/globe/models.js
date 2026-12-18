'use strict';
/* Çarpışma sahnesi için ayrıntılı, gerçek ölçekli modeller (1 m = MK sahne birimi) ve prosedürel dokular.
   Eksenler (model içi): +Z uçuş yönü, +Y zenit (Dünya'dan dışarı), ±X yörünge normali (güneş panelleri bu eksende açılır).
   Tipler: eo (yer gözlem: teleskop), com (haberleşme: çanak anten), flat (düz takımuydu uydusu, tek uzun panel),
           mod (basınçlı modül / istasyon), rb (roket üst kademesi), deb (buruşmuş enkaz parçası).
   Her parça userData.k ile malzeme anahtarını taşır; çarpışmada parçalar ve kırıklar bu malzemelerle üretilir. */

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

function envTex(renderer){ // yansımalar için basit ortam: siyah gök, alt yarıda mavi-beyaz Dünya parıltısı
  const t=cTex(512,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#000');gr.addColorStop(.47,'#07090e');gr.addColorStop(.53,'#2c4f80');gr.addColorStop(.7,'#6c90bf');gr.addColorStop(1,'#b5c9e2');g.fillStyle=gr;g.fillRect(0,0,w,h);
    const s=g.createRadialGradient(w*.3,h*.28,0,w*.3,h*.28,26);s.addColorStop(0,'#fff');s.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=s;g.fillRect(0,0,w,h)});
  t.mapping=THREE.EquirectangularReflectionMapping;const pm=new THREE.PMREMGenerator(renderer),rt=pm.fromEquirectangular(t);pm.dispose();t.dispose();return rt.texture}
function glowTex(){return cTex(64,64,(g,w)=>{const gr=g.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.25,'rgba(255,255,255,.75)');gr.addColorStop(.6,'rgba(255,255,255,.18)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,w)},false)}

function mdlInit(){
  if(MDL)return MDL;
  const env=envTex(G.renderer),bump=cTex(512,512,foilDraw('#808080','#ffffff','#1a1a1a'),false);
  const M=o=>{const m=new THREE.MeshStandardMaterial({envMap:env,envMapIntensity:.75,...o});m.userData.shared=true;return m};
  MDL={glow:glowTex(),mat:{
    foilG:M({map:cTex(512,512,foilDraw('#c08a26','#ffe9a8','#5a3c0c')),bumpMap:bump,bumpScale:1.2,metalness:.9,roughness:.3}),
    foilS:M({map:cTex(512,512,foilDraw('#b6bcc6','#ffffff','#545b68',91)),bumpMap:bump,bumpScale:1.2,metalness:.9,roughness:.28}),
    foilK:M({map:cTex(512,512,foilDraw('#26282d','#6c7280','#08090b',33)),bumpMap:bump,bumpScale:1,metalness:.5,roughness:.45}),
    cell:M({map:cTex(512,768,cellDraw),metalness:.4,roughness:.22}),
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
    crumple:M({map:null,color:0xb48a3c,metalness:.85,roughness:.38,flatShading:true})}};
  return MDL}

// yardımcılar
function part(g,geo,mk,x=0,y=0,z=0,rx=0,ry=0,rz=0){const m=new THREE.Mesh(geo,Array.isArray(mk)?mk.map(k=>MDL.mat[k]):MDL.mat[mk]);
  m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.userData.k=Array.isArray(mk)?mk.find(k=>k!=='alu'&&k!=='rad')||mk[0]:mk;g.add(m);return m}
const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d),cyl=(r1,r2,h,s=24,open=false)=>new THREE.CylinderGeometry(r1,r2,h,s,1,open);
function bell(r0,r1,len,s=32){const p=[];for(let i=0;i<=16;i++){const k=i/16;p.push(new THREE.Vector2(r0+(r1-r0)*Math.pow(k,.6),-k*len))}return new THREE.LatheGeometry(p,s)}
function paraboloid(R,depth,s=40){const p=[];for(let i=0;i<=14;i++){const r=R*i/14;p.push(new THREE.Vector2(r,depth*(r/R)**2))}return new THREE.LatheGeometry(p,s)}
function wing(g,side,b,nP,pw,ph,y=0,z=0){ // güneş paneli kanadı: boyunduruk + menteşeli paneller (ön yüz hücre, arka yüz alt tabaka)
  const W=new THREE.Group();W.userData.wing=true;const x0=.5*b,gap=.04*b,yl=.35*b;
  const yk=part(W,cyl(.018*b,.018*b,yl,8),'alu',side*(x0+yl/2),y,z,0,0,Math.PI/2);
  part(W,cyl(.012*b,.012*b,ph*.8,6),'alu',side*(x0+yl),y,z,Math.PI/2,0,0);
  for(let i=0;i<nP;i++){const cx=side*(x0+yl+gap+pw*(i+.5)+gap*i);
    part(W,box(pw,.022*b,ph),['alu','alu','cell','back','alu','alu'],cx,y,z);
    if(i)part(W,cyl(.01*b,.01*b,ph*.9,6),'alu',side*(x0+yl+gap*i+pw*i+gap*.5*(i>0)),y,z,Math.PI/2,0,0)}
  g.add(W);return W}
function thrusters(g,b,zb,n=4,r=.035){for(let i=0;i<n;i++){const a=i/n*2*Math.PI+Math.PI/4;part(g,bell(r*b*.3,r*b,r*b*2.4,14),'nozzle',Math.cos(a)*b*.36,Math.sin(a)*b*.36,zb,Math.PI/2,0,0)}}

const MODEL_BUILD={
  eo(g,b){ // yer gözlem uydusu
    part(g,box(b,1.1*b,b),['rad','rad','foilG','foilG','foilG','foilG']);
    part(g,box(b*1.02,.04*b,b*1.02),'alu',0,-.57*b,0);
    const ty=-.57*b-.36*b;part(g,cyl(.33*b,.33*b,.72*b,40,true),'foilS',0,ty,0);
    part(g,cyl(.31*b,.31*b,.7*b,40,true),'dark',0,ty,0);
    part(g,new THREE.CircleGeometry(.29*b,40),'glass',0,ty+.2*b,0,Math.PI/2,0,0);
    part(g,cyl(.335*b,.335*b,.03*b,40,true),'alu',0,ty-.36*b,0);
    for(const s of [-1,1]){const st=new THREE.Group();st.position.set(s*.28*b,.6*b,-.25*b);st.rotation.set(-.5,0,s*.45);
      part(st,cyl(.055*b,.055*b,.12*b,16),'dark');part(st,cyl(.11*b,.06*b,.16*b,18,true),'alu',0,.14*b,0);g.add(st)}
    part(g,new THREE.SphereGeometry(.07*b,16,8,0,Math.PI*2,0,Math.PI/2),'white',.25*b,.55*b,.3*b);
    part(g,box(.16*b,.02*b,.16*b),'white',-.25*b,.56*b,.3*b);
    part(g,cyl(.02*b,.02*b,.8*b,8),'alu',.45*b,.48*b,0,Math.PI/2,0,0);
    wing(g,1,b,2,.9*b,1.15*b,.15*b);wing(g,-1,b,2,.9*b,1.15*b,.15*b);thrusters(g,b,-.5*b);
  },
  com(g,b){ // haberleşme uydusu: çanak anten, üç panelli kanatlar
    part(g,box(b,1.2*b,b),['rad','rad','foilG','foilG','foilG','foilG']);
    const d=new THREE.Group();d.position.set(0,-.62*b,.15*b);d.rotation.set(Math.PI+.35,0,0);
    part(d,paraboloid(.58*b,.2*b),'dish');part(d,cyl(.03*b,.05*b,.18*b,12),'foilG',0,.55*b,0);
    for(let i=0;i<3;i++){const a=i/3*2*Math.PI;const st=part(d,cyl(.008*b,.008*b,.62*b,6),'alu',Math.cos(a)*.27*b,.28*b,Math.sin(a)*.27*b);st.lookAt(0,.55*b,0);st.rotateX(Math.PI/2)}
    part(d,cyl(.045*b,.045*b,.12*b,10),'alu',0,-.04*b,0);g.add(d);
    const d2=new THREE.Group();d2.position.set(0,.2*b,.52*b);d2.rotation.set(Math.PI/2,0,0);part(d2,paraboloid(.26*b,.07*b),'dish');part(d2,cyl(.02*b,.03*b,.1*b,10),'dark',0,.22*b,0);g.add(d2);
    for(const s of [-1,1])part(g,cyl(.012*b,.012*b,.5*b,6),'alu',s*.3*b,.85*b,-.3*b);
    wing(g,1,b,3,.85*b,1.25*b);wing(g,-1,b,3,.85*b,1.25*b);thrusters(g,b,-.5*b);
  },
  flat(g,b){ // düz takımuydu uydusu: yassı gövde, nadir yüzünde faz dizili antenler, tek uzun panel
    part(g,box(1.6*b,.2*b,.9*b),['alu','alu','foilS','dark','foilS','foilS']);
    for(let i=0;i<4;i++)part(g,box(.32*b,.015*b,.32*b),'foilK',(-.54+i*.36)*b,-.11*b,0);
    part(g,cyl(.04*b,.04*b,.55*b,10),'alu',0,.38*b,-.2*b);
    const W=new THREE.Group();W.userData.wing=true;W.position.set(0,.66*b,-.2*b);
    part(W,box(4.2*b,.02*b,1.25*b),['alu','alu','cell','back','alu','alu'],0,0,0);g.add(W);
    part(g,bell(.02*b,.06*b,.12*b,14),'nozzle',0,0,-.46*b,Math.PI/2,0,0);
  },
  mod(g,b){ // basınçlı modül / istasyon
    const r=.45*b,len=2.2*b;part(g,cyl(r,r,len,48),'fabric',0,0,0,Math.PI/2,0,0);
    for(const z of [-len/2,len/2])part(g,new THREE.SphereGeometry(r,40,16,0,Math.PI*2,0,Math.PI/2),'fabric',0,0,z,z>0?Math.PI/2:-Math.PI/2,0,0);
    part(g,new THREE.TorusGeometry(r*.42,.04*b,10,40),'alu',0,0,len/2+r*.92);
    for(const z of [-len*.28,len*.28])part(g,new THREE.TorusGeometry(r*1.01,.015*b,6,48),'alu',0,0,z);
    for(const s of [-1,1])for(const z of [-.6*b,.6*b])wing(g,s,b*.9,2,1.1*b,.9*b,0,z);
    part(g,box(.05*b,.9*b,.7*b),'white',0,.95*b,-.2*b);part(g,cyl(.02*b,.02*b,.5*b,6),'alu',0,.55*b,-.2*b);
  },
  rb(g,b){ // roket üst kademesi: boyalı tank, ara kademe eteği, motor çanı, tutum iticileri
    const r=.45*b,L=3.3*b;
    part(g,cyl(r,r,L*.62,48),'paint',0,0,0,Math.PI/2,0,0);
    part(g,cyl(r*.55,r,L*.13,40),'alu',0,0,L*.375,Math.PI/2,0,0);
    part(g,cyl(r*.55,r*.55,L*.03,40),'dark',0,0,L*.455,Math.PI/2,0,0);
    part(g,cyl(r,r,L*.13,48,true),'foilK',0,0,-L*.375,Math.PI/2,0,0);
    part(g,new THREE.SphereGeometry(r*.96,32,12,0,Math.PI*2,0,Math.PI/2),'alu',0,0,-L*.31,-Math.PI/2,0,0);
    part(g,cyl(r*.18,r*.22,L*.08,24),'copper',0,0,-L*.42,Math.PI/2,0,0);
    part(g,bell(r*.2,r*.62,L*.24,36),'nozzle',0,0,-L*.46,Math.PI/2,0,0);
    for(const s of [-1,1]){part(g,box(.14*b,.14*b,.26*b),'dark',s*r*1.04,0,L*.2);part(g,bell(.012*b,.035*b,.06*b,10),'nozzle',s*r*1.12,0,L*.2,0,0,s*Math.PI/2)}
    for(const z of [-L*.31,L*.31,0])part(g,new THREE.TorusGeometry(r*1.005,.012*b,6,48),'alu',0,0,z);
  },
  deb(g,b,seed){ // buruşmuş enkaz: bozulmuş çokyüzlü + kopmuş panel parçası + sarkan kablo
    const r=mulberry(seed||1),geo=new THREE.IcosahedronGeometry(.5*b,1),p=geo.attributes.position;
    for(let i=0;i<p.count;i++){const k=.55+r()*.6;p.setXYZ(i,p.getX(i)*k,p.getY(i)*k*.45,p.getZ(i)*k*.85)}geo.computeVertexNormals();
    const m=part(g,geo,'crumple');m.material=MDL.mat.crumple;
    part(g,box(.7*b,.02*b,.45*b),['alu','alu','cell','back','alu','alu'],.45*b,.05*b,.1*b,.3,.6,.5);
    part(g,cyl(.008*b,.008*b,.6*b,5),'copper',-.3*b,-.1*b,.2*b,.9,.2,.4);
  }};
function buildModel(kind,mass,seed){
  mdlInit();const b=sizeOf(mass),g=new THREE.Group();(MODEL_BUILD[kind]||MODEL_BUILD.com)(g,b,seed);
  const bb=new THREE.Box3().setFromObject(g),len=bb.getSize(new THREE.Vector3()).length();
  g.scale.setScalar(MK);g.userData={kind,len,b};return g}
function ourKind(R){const t=S.m.type,m=R.mass;
  if(S.m.crewed||m>3000||(['tourism','lab','manufacturing','mining','depot'].includes(t)&&m>1500))return 'mod';
  if(t==='internet')return R.count>=60?'flat':'com';if(t==='eo')return 'eo';return 'com'}
function otherKind(ob){if(ob.cls==='p')return 'rb';if(ob.cls==='d')return 'deb';const n=(ob.n||'').toUpperCase();
  if(/STARLINK|ONEWEB|KUIPER|QIANFAN|GUOWANG|LEMUR|FLOCK/.test(n))return 'flat';if(/^ISS|CSS|TIANHE|ZARYA|WENTIAN|MENGTIAN/.test(n))return 'mod';
  if(/HUBBLE|HST|SENTINEL|LANDSAT|WORLDVIEW|PLEIADES|SPOT|GAOFEN|YAOGAN|JILIN|SKYSAT|ICEYE|CAPELLA|RADARSAT|TERRA|AQUA|NOAA|METOP|GOKTURK|GÖKTÜRK|RASAT|IMECE|KOMPSAT|CARTOSAT|RESURS|KANOPUS|SUPERVIEW|DOVE/.test(n))return 'eo';
  if(/IRIDIUM|GLOBALSTAR|ORBCOMM|GONETS|SWARM|LYNK|AST |BLUEBIRD|TURKSAT/.test(n))return 'com';
  return [...(ob.id||n)].reduce((a,c)=>a+c.charCodeAt(0),0)%2?'eo':'com'}
const KIND_N=()=>({eo:L('yer gözlem uydusu','Earth-observation satellite'),com:L('haberleşme uydusu','communications satellite'),flat:L('düz gövdeli takımuydu uydusu','flat-panel constellation satellite'),mod:L('basınçlı modül','pressurised module'),rb:L('roket üst kademesi','rocket upper stage'),deb:L('enkaz parçası','debris fragment')});
