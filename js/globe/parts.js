'use strict';
/* 3B uydu modellerinin parça kütüphanesi. Ölçüler metredir (b = gövdenin karakteristik boyutu, bkz. sizeOf).
   Kurulum: modeller part() ile yüzlerce küçük parça ekler; bakeModel() sonunda aynı malzemeden olanları tek geometriye birleştirir
   (çizim çağrısı az kalsın diye). Birleştirilmiş geometri parça sınırlarını userData.sub içinde saklar, çarpışmada splitBaked() ile öbeklere ayrılır.
   userData.brk taşıyan ana parçalar (gövde, panel, kabuk) birleştirilmez: fx.js onları plakalara böler.
   Alt gruplar: userData.wing (kanat; sun:true ise Güneş'e döner), userData.inner (iç donanım; yalnız röntgen görünümünde çizilir). */

function part(g,geo,mk,x=0,y=0,z=0,rx=0,ry=0,rz=0){const m=new THREE.Mesh(geo,Array.isArray(mk)?mk.map(k=>MDL.mat[k]):MDL.mat[mk]);
  m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.userData.mk=mk;m.userData.k=Array.isArray(mk)?mk.find(k=>k!=='alu'&&k!=='rad')||mk[0]:mk;g.add(m);return m}
const PI=Math.PI,HP=PI/2,box=(w,h,d)=>new THREE.BoxGeometry(w,h,d),cyl=(r1,r2,h,s=24,open=false)=>new THREE.CylinderGeometry(r1,r2,h,s,1,open),
  ball=(r,s=20,a=PI)=>new THREE.SphereGeometry(r,s,Math.max(6,s>>1),0,2*PI,0,a),tor=(r,t,s=40,q=8)=>new THREE.TorusGeometry(r,t,q,s),disc=(r,s=24)=>new THREE.CircleGeometry(r,s);
const tagBrk=(m,o)=>(m.userData.brk=o,m);
const grp=(g,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const q=new THREE.Group();q.position.set(x,y,z);q.rotation.set(rx,ry,rz);g.add(q);return q};
const around=(n,f,a0=0)=>{for(let i=0;i<n;i++){const a=a0+i/n*2*PI;f(Math.cos(a),Math.sin(a),a,i)}};
// Etiket: inceleme ekranında gösterilen parça adı ve görevi
const mark=(o,x,y,z,tr,en,dtr,den)=>{(o.userData.mk0=o.userData.mk0||[]).push({p:[x,y,z],tr,en,dtr,den})};

/* ---- geometriler ---- */
function bell(r0,r1,len,s=32){const p=[];for(let i=0;i<=18;i++){const k=i/18;p.push(new THREE.Vector2(r0+(r1-r0)*Math.pow(k,.6),-k*len))}return new THREE.LatheGeometry(p,s)}
function paraboloid(R,depth,s=40){const p=[];for(let i=0;i<=14;i++){const r=R*i/14;p.push(new THREE.Vector2(r,depth*(r/R)**2))}return new THREE.LatheGeometry(p,s)}
// Pahlı kutu. Kesit üçgenlemesi pahalıdır ve aynı ölçüler bir modelde onlarca kez geçer: hazırlanan geometri saklanır, her çağrı kopyasını alır
const CBOX=new Map();
function cbox(w,h,d,c){const k=w+'|'+h+'|'+d+'|'+c;let g=CBOX.get(k);if(!g){g=cbox0(w,h,d,c);if(CBOX.size>800)CBOX.clear();CBOX.set(k,g)}return new THREE.BufferGeometry().copy(g)}
function cbox0(w,h,d,c){
  c=Math.min(c??Math.min(w,h,d)*.12,Math.min(w,h,d)*.45);const a=w/2-c,e=h/2-c,s=new THREE.Shape([[-a-c,-e],[-a,-e-c],[a,-e-c],[a+c,-e],[a+c,e],[a,e+c],[-a,e+c],[-a-c,e]].map(q=>new THREE.Vector2(...q)));
  const g=new THREE.ExtrudeGeometry(s,{depth:Math.max(1e-6,d-2*c),bevelEnabled:true,bevelThickness:c,bevelSize:c*.7,bevelOffset:-c*.7,bevelSegments:1,curveSegments:1});g.translate(0,0,-(d-2*c)/2);return g}
function quiltGeo(w,h,t,seed=1,n=14){ // yalıtım battaniyesi: kenarı bastırılmış, dikiş noktalarında çökük, hafif kırışık yüzey (+Z dışarı)
  const g=new THREE.PlaneGeometry(w,h,n,n),p=g.attributes.position,r=mulberry(seed*7919+13),f=[0,1,2,3].map(()=>[3+r()*9,3+r()*9,r()*6.3]);
  for(let i=0;i<p.count;i++){const u=p.getX(i)/w*2,v=p.getY(i)/h*2;let q=0;for(const [a,b,c] of f)q+=Math.sin(u*a+v*b+c)*.25;
    const tk=Math.max(0,Math.cos(u*PI*1.5)*Math.cos(v*PI*1.5))**14;p.setZ(i,t*(1-u**10)*(1-v**10)*(.62+.38*q)*(1-.75*tk)+t*.08)}
  g.computeVertexNormals();return g}
const uvScale=(g,u,v)=>{const a=g.attributes.uv;for(let i=0;i<a.count;i++)a.setXY(i,a.getX(i)*u,a.getY(i)*v);return g};
function tube(g,pts,r,mk,seg=24){return part(g,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),seg,r,6),mk)}
function rod(g,a,b,r,mk='alu',s=8){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A),m=part(g,cyl(r,r,d.length(),s),mk,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return m}

/* ---- gövdeler ---- */
// Gövde kutusu: kırılabilir ana kutu + köşe profilleri ve köşe takozları
function bodyBox(g,w,h,d,mk,x=0,y=0,z=0,rail=.022){const m=tagBrk(part(g,box(w,h,d),mk,x,y,z),{t:'box',w,h,d,mk}),t=Math.min(w,h,d)*rail*1.6,q=t*.35;
  for(const a of [-1,1])for(const b of [-1,1]){part(g,box(t,h+q,t),'alu',x+a*w/2,y,z+b*d/2);part(g,box(w+q,t,t),'alu',x,y+a*h/2,z+b*d/2);part(g,box(t,t,d+q),'alu',x+a*w/2,y+b*h/2,z);
    for(const c of [-1,1])part(g,cbox(t*2.1,t*2.1,t*2.1,t*.4),'ti',x+a*w/2,y+b*h/2,z+c*d/2);
    const r=t*.2,n=5;for(let i=0;i<n;i++){const k=(i+.5)/n-.5;part(g,cyl(r,r,t*.25,6),'ti',x+a*(w/2+t*.55),y+k*h,z+b*d/2,0,0,HP);part(g,cyl(r,r,t*.25,6),'ti',x+k*w,y+a*(h/2+t*.55),z+b*d/2);part(g,cyl(r,r,t*.25,6),'ti',x+a*(w/2+t*.55),y+b*h/2,z+k*d,0,0,HP)}} // köşe profillerinin cıvataları
  for(const a of [-1,1])for(const c of [-1,1]){for(const k of [-.3,0,.3]){part(g,box(t*1.5,t*2.2,t*.5),'kapton',x+a*(w/2-t*.2),y+k*h,z+c*(d/2+t*.3));part(g,box(t*2.2,t*1.5,t*.5),'kapton',x+k*w,y+a*(h/2-t*.2),z+c*(d/2+t*.3))} // yalıtım bandı klipsleri
    part(g,tor(t*.75,t*.22,14,5),'ti',x+a*(w/2-t*1.6),y+h/2+t*1.1,z+c*(d/2-t*1.6));part(g,cyl(t*.5,t*.6,t*.5,10),'alu',x+a*(w/2-t*1.6),y+h/2+t*.35,z+c*(d/2-t*1.6)); // kaldırma halkaları
    tube(g,[[x+a*(w/2+t*.2),y+c*h*.46,z+d*.5],[x+a*(w/2+t*1.1),y+c*h*.49,z+d*.5+t],[x+a*w*.46,y+c*(h/2+t*.4),z+d*.5+t*.3]],t*.13,'copper',8)} // topraklama örgüleri
  return m}
function bodyCyl(g,r,len,mk,x=0,y=0,z=0,rx=0,ry=0,rz=0,s=48){const q=grp(g,x,y,z,rx,ry,rz),u=r*.012;for(const e of [-.485,.485])around(28,(c,n,a)=>part(q,cyl(u,u,u*1.4,6),'ti',c*r*1.003,e*len,n*r*1.003,0,-a,HP));around(3,(c,n,a)=>part(q,box(u*2.2,len*.96,u),'alu',c*r*1.001,0,n*r*1.001,0,HP-a,0),.5); // perçin sıraları ve boyuna kaynaklar
  for(const e of [-.3,.02,.34])part(q,tor(r*1.002,u*.45,s,4),'alu',0,e*len,0,HP,0,0);around(4,(c,n,a)=>{const p=grp(q,c*r*1.002,((a*10|0)%3-1)*len*.16,n*r*1.002,0,HP-a,0),e=Math.min(r*.2,len*.12);part(p,cbox(e,e*1.3,u*.8,u*.3),'ti');around(6,(i,j)=>part(p,cyl(u*.35,u*.35,u*.5,6),'alu',i*e*.4,j*e*.54,u*.5,HP,0,0))},.8); // çevre kaynakları, servis kapakları
  return tagBrk(part(g,cyl(r,r,len,s),mk,x,y,z,rx,ry,rz),{t:'cyl',r,len,mk})}
// Gövde yüzü: yerel +Z dışarı bakan, merkezi yüzün ortasında olan alt grup; w,h yüz ölçüsü
function face(g,dir,W,H,D,x=0,y=0,z=0){const T={px:[W/2,0,0,0,HP,D,H],nx:[-W/2,0,0,0,-HP,D,H],pz:[0,0,D/2,0,0,W,H],nz:[0,0,-D/2,0,PI,W,H],py:[0,H/2,0,-HP,0,W,D],ny:[0,-H/2,0,HP,0,W,D]}[dir];
  const f=grp(g,x+T[0],y+T[1],z+T[2],T[3],T[4],0);f.w=T[5];f.h=T[6];return f}

/* ---- yüzey ayrıntıları (f: face() grubu; x,y yüz üzerindeki konum, m) ---- */
function bolts(f,w,h,n,m,r,x=0,y=0,z=0){const a=[];for(let i=0;i<n;i++){const q=(i/(n-1)-.5)*w;a.push([q,h/2],[q,-h/2])}for(let i=1;i<m-1;i++){const q=(i/(m-1)-.5)*h;a.push([w/2,q],[-w/2,q])}
  for(const [u,v] of a)part(f,cyl(r,r,r*.8,6),'ti',x+u,y+v,z+r*.3,HP,0,0)}
function quilt(f,x,y,w,h,mk,t,seed){part(f,quiltGeo(w,h,t,seed),mk,x,y,0);const s=Math.min(w,h)*.028;
  for(const a of [-1,1]){part(f,box(w,s,t*.25),'kapton',x,y+a*(h/2-s/2),t*.12);part(f,box(s,h,t*.25),'kapton',x+a*(w/2-s/2),y,t*.12);for(const b of [-1,1])part(f,cyl(s*.55,s*.55,t*.4,10),'ti',x+a*(w/2-s*1.2),y+b*(h/2-s*1.2),t*.25,HP,0,0)}
  part(f,cyl(s*.8,s*.8,t*.3,12),'alu',x+w*.31,y-h*.36,t*.3,HP,0,0);part(f,disc(s*.55,10),'mesh',x+w*.31,y-h*.36,t*.47);for(const k of [-.17,.17])part(f,cyl(s*.3,s*.3,t*.3,8),'ti',x+k*w,y-h/2+s*.6,t*.3,HP,0,0)} // hava tahliye süzgeci, kenar düğmeleri
function quilts(f,nu,nv,mk,t,seed,skip=()=>false){const g=.012*Math.min(f.w,f.h),w=f.w*.95/nu,h=f.h*.95/nv;for(let i=0;i<nu;i++)for(let j=0;j<nv;j++)if(!skip(i,j))quilt(f,(i-(nu-1)/2)*w,(j-(nv-1)/2)*h,w-g,h-g,mk,t,seed+i*7+j*31)}
function radiator(f,x,y,w,h,nu,nv,t){const a=w/nu,b=h/nv;for(let i=0;i<nu;i++)for(let j=0;j<nv;j++)part(f,box(a*.965,b*.965,t),'rad',x+(i-(nu-1)/2)*a,y+(j-(nv-1)/2)*b,t/2);
  for(let i=0;i<nu*2;i++)part(f,box(a*.05,h*.96,t*.6),'alu',x+((i+.5)/(nu*2)-.5)*w,y,t*1.2);bolts(f,w*.98,h*.98,nu*3+1,nv*3+1,Math.min(w,h)*.008,x,y,t);
  for(const s of [-1,1]){const r=Math.min(w,h)*.012;part(f,cyl(r,r,w*.96,8),'copper',x,y+s*h*.485,t*1.5,0,0,HP);for(const k of [-.4,0,.4])part(f,box(r*3,r*3.4,r*1.6),'alu',x+k*w,y+s*h*.485,t*1.3)}} // OSR aynaları, ısı boruları
function placard(f,x,y,w,h,z,i=1){const g=new THREE.PlaneGeometry(w,h),a=g.attributes.uv,c=i%4/4,r=1-(i>>2)/4;for(let k=0;k<a.count;k++)a.setXY(k,c+.01+a.getX(k)*.23,r-.2+a.getY(k)*.15);part(f,g,'lab',x,y,z)}
function eqBox(f,x,y,w,h,t,mk='dark',o={}){ // elektronik kutu: pahlı gövde, soğutma yüzü, ayaklar, konnektörler, etiket
  const q=grp(f,x,y,0,0,0,o.rot||0),r=Math.min(w,h);part(q,cbox(w,h,t,r*.06),mk,0,0,t/2+r*.03);part(q,box(w*.78,h*.6,r*.02),o.fin===0?mk:'fin',0,h*.08,t+r*.035);
  for(const a of [-1,1])for(const b of [-1,1]){part(q,box(r*.16,r*.14,r*.04),'alu',a*(w/2+r*.05),b*h*.36,r*.02);part(q,cyl(r*.04,r*.04,r*.05,6),'ti',a*(w/2+r*.08),b*h*.36,r*.05,HP,0,0)}
  const n=clamp(Math.round(w/r*2),2,6);for(let i=0;i<n;i++){const u=(i-(n-1)/2)*w*.8/n;part(q,box(w*.5/n,r*.09,t*.4),'gold',u,-h/2-r*.03,t*.5);part(q,box(w*.42/n,r*.1,t*.32),'blk',u,-h/2-r*.1,t*.5);tube(q,[[u,-h/2-r*.14,t*.5],[u*.9,-h/2-r*.3,t*.4],[u*.5,-h/2-r*.36,r*.04]],r*.025,i%2?'dark':'kapton',8)}
  for(const a of [-1,1])for(const b of [-1,1])part(q,cyl(r*.025,r*.025,r*.03,6),'ti',a*w*.43,b*h*.43,t+r*.04,HP,0,0);part(q,cyl(r*.03,r*.03,r*.04,8),'lamp',w*.36,-h*.36,t+r*.045,HP,0,0);tube(q,[[w/2,h*.2,t*.6],[w/2+r*.12,h*.24,t*.5],[w/2+r*.14,h*.3,r*.03]],r*.015,'copper',6);
  placard(q,-w*.25,-h*.36,w*.3,r*.16,t+r*.045,o.lab||1)}
function harness(f,pts,r,mk='kapton',z=0){tube(f,pts.map(([u,v])=>[u,v,z+r]),r,mk,Math.max(12,pts.length*7));for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];part(f,box(r*5,r*5,r*2.2),'alu',(a[0]+b[0])/2,(a[1]+b[1])/2,z+r*.6,0,0,Math.atan2(b[1]-a[1],b[0]-a[0]))}}
function louver(f,x,y,w,h,n=10){const t=h*.04;part(f,box(w,h,t),'alu',x,y,t/2);part(f,box(w*.92,h*.92,t*.3),'blk',x,y,t*1.1);for(let i=0;i<n;i++)part(f,box(w*.88,h*.82/n,t*.25),'mirror',x,y+((i+.5)/n-.5)*h*.88,t*2,.75,0,0);part(f,box(w*.04,h*.92,t*2.4),'alu',x,y,t*1.6)}
function patchAnt(f,x,y,s){part(f,cbox(s,s,s*.14,s*.03),'white',x,y,s*.07);part(f,box(s*.62,s*.62,s*.03),'gold',x,y,s*.155);part(f,cyl(s*.04,s*.04,s*.05,8),'alu',x+s*.12,y,s*.18,HP,0,0)}
function gnss(f,x,y,s){part(f,cyl(s*.62,s*.66,s*.1,32),'alu',x,y,s*.05,HP,0,0);for(const k of [.58,.46,.34])part(f,tor(s*k,s*.03,32,6),'alu',x,y,s*.13);part(f,cyl(s*.25,s*.25,s*.12,24),'white',x,y,s*.15,HP,0,0)} // halkalı (choke ring) alıcı anten
function ttc(f,x,y,s){part(f,cyl(s*.34,s*.4,s*.16,20),'alu',x,y,s*.08,HP,0,0);part(f,cyl(s*.16,s*.16,s*.5,16),'white',x,y,s*.4,HP,0,0);around(4,(c,q,a)=>{const pts=[];for(let k=0;k<=8;k++){const t=a+k*.2,z=s*(.2+.5*k/8);pts.push([x+Math.cos(t)*s*.17,y+Math.sin(t)*s*.17,z])}tube(f,pts,s*.018,'copper',10)});part(f,ball(s*.16,16,HP),'white',x,y,s*.65,HP,0,0)} // dört sarmallı TT&C anteni
function sunSen(f,x,y,s){part(f,cbox(s,s*.8,s*.4,s*.06),'blk',x,y,s*.2);for(const q of [-1,1])part(f,box(s*.3,s*.5,s*.04),'lens',x+q*s*.22,y,s*.42);part(f,box(s*1.3,s*.22,s*.08),'alu',x,y,s*.04)}
function retro(f,x,y,s,n=7){part(f,cyl(s,s*1.08,s*.3,28),'alu',x,y,s*.15,HP,0,0);part(f,cyl(s*.2,s*.2,s*.06,6),'lens',x,y,s*.32,HP,0,0);around(n,(c,q)=>part(f,cyl(s*.2,s*.2,s*.06,6),'lens',x+c*s*.62,y+q*s*.62,s*.32,HP,0,0))} // lazer yansıtıcı dizisi
function lift(f,x,y,s){part(f,box(s*1.4,s*.8,s*.2),'ti',x,y,s*.1);part(f,tor(s*.4,s*.12,20,6),'ti',x,y,s*.5,HP,0,0)}
function rail(f,x0,y0,x1,y1,r,z){const L=Math.hypot(x1-x0,y1-y0),n=clamp(Math.round(L/(r*28)),2,9);rod(f,[x0,y0,z],[x1,y1,z],r,'gold');for(let i=0;i<n;i++){const k=i/(n-1),x=x0+(x1-x0)*k,y=y0+(y1-y0)*k;rod(f,[x,y,0],[x,y,z],r*.8,'alu',6);part(f,cyl(r*2,r*2,r,10),'alu',x,y,r*.5,HP,0,0)}} // tutamak
function umbil(f,x,y,s){part(f,cbox(s*1.5,s,s*.16,s*.04),'alu',x,y,s*.08);for(const q of [-.4,.4]){part(f,cyl(s*.28,s*.3,s*.3,20),'ti',x+q*s,y,s*.28,HP,0,0);part(f,disc(s*.22,18),'blk',x+q*s,y,s*.435);around(8,(a,b)=>part(f,cyl(s*.025,s*.025,s*.05,6),'gold',x+q*s+a*s*.13,y+b*s*.13,s*.44,HP,0,0))}} // yer test konnektörü
function lensCam(f,x,y,s,tilt=0){const q=grp(f,x,y,0,tilt,0,0);part(q,cbox(s,s*.8,s*.5,s*.06),'dark',0,0,s*.25);part(q,cyl(s*.3,s*.34,s*.5,24,true),'blk',0,0,s*.7,HP,0,0);part(q,tor(s*.3,s*.03,24,6),'alu',0,0,s*.95);part(q,ball(s*.27,20,.9),'lens',0,0,s*.55,HP,0,0)}
function starTracker(g,b,x,y,z,rx,rz){ // yıldız izleyici: braket, elektronik, basamaklı güneşlik. Sizin uydunuzda yalnız manyetik (kaba) yönelim seçiliyse yoktur.
  const q=grp(g,x,y,z,rx,0,rz),s=b;if(typeof DZ!=='undefined'&&DZ?.pt==='coarse')return q;part(q,cbox(.15*s,.02*s,.15*s,.004*s),'ti',0,-.03*s,0);for(const a of [-1,1])part(q,box(.015*s,.08*s,.12*s),'ti',a*.06*s,0,0);part(q,cbox(.11*s,.09*s,.11*s,.012*s),'dark',0,.03*s,0);part(q,box(.05*s,.04*s,.03*s),'gold',0,.03*s,.065*s);
  part(q,cyl(.045*s,.05*s,.05*s,24),'alu',0,.1*s,0);part(q,cyl(.1*s,.052*s,.17*s,28,true),'foilS',0,.205*s,0);part(q,cyl(.096*s,.048*s,.168*s,28,true),'blk',0,.205*s,0);for(const k of [.25,.5,.75])part(q,tor((.05+.048*k)*s,.0022*s,28,5),'blk',0,(.12+.17*k)*s,0,HP,0,0);part(q,tor(.1*s,.005*s,32,6),'alu',0,.29*s,0,HP,0,0);part(q,ball(.044*s,20,.9),'lens',0,.095*s,0);
  for(const a of [-1,1]){for(const c of [-1,1])part(q,cyl(.007*s,.007*s,.012*s,6),'ti',a*.063*s,-.015*s,c*.063*s);for(let k=0;k<4;k++)part(q,box(.004*s,.06*s,.085*s),'alu',a*(.06+.008*k)*s,.03*s,0)}tube(q,[[0,.03*s,.085*s],[.02*s,.0,.12*s],[.05*s,-.035*s,.11*s]],.006*s,'dark',8);return q}
const stMark=(g,x,y,z)=>typeof DZ!=='undefined'&&DZ?.pt==='coarse'||mark(g,x,y,z,'Yıldız izleyici','Star tracker','Yıldızların konumundan uydunun yönünü derecenin binde birine yakın doğrulukla bulur.','Finds the satellite’s orientation from star positions, to within thousandths of a degree.');
function nozzlePod(g,x,y,z,r,rx=0,ry=0,rz=0,n=1){ // itici: ısı kalkanı, vana, enjektör, çan (yerel −Y yönüne püskürtür)
  const q=grp(g,x,y,z,rx,ry,rz);for(let i=0;i<n;i++){const u=(i-(n-1)/2)*r*2.6;part(q,cbox(r*1.7,r*.9,r*1.7,r*.12),'dark',u,r*1.5,0);part(q,cyl(r*.42,r*.42,r*.9,14),'ti',u,r*.7,0);part(q,cyl(r*.7,r*.7,r*.08,18),'alu',u,r*.3,0);part(q,bell(r*.26,r*.95,r*1.9,22),'nozzle',u,r*.25,0);part(q,tor(r*.95,r*.04,24,5),'ti',u,-r*1.65,0,HP,0,0);tube(q,[[u+r*.3,r*1.1,0],[u+r*.9,r*1.2,r*.3],[u+r*.7,r*1.9,r*.3]],r*.08,'alu',10);
  part(q,tor(r*.3,r*.07,16,5),'copper',u,r*.16,0,HP,0,0);for(const k of [.45,.6,.75])part(q,tor(r*.43,r*.035,14,4),'kapton',u,r*k+r*.15,0,HP,0,0);for(const a of [-1,1]){part(q,cyl(r*.16,r*.16,r*.4,10),'gold',u+a*r*.45,r*2.1,0);for(const c of [-1,1])part(q,cyl(r*.1,r*.1,r*.14,6),'ti',u+a*r*.7,r*2,c*r*.7)}for(const k of [.35,.7])part(q,tor(r*(.26+.69*k**.6)*1.02,r*.03,20,4),'ti',u,r*.25-k*r*1.9,0,HP,0,0)}}
function hall(g,x,y,z,r,rx=0,ry=0,rz=0){ // Hall etkili itici: halka kanal, mıknatıs kutupları, katot (yerel +Z püskürtür)
  const q=grp(g,x,y,z,rx,ry,rz);part(q,cyl(r*1.25,r*1.35,r*.7,32),'dark',0,0,-r*.1,HP,0,0);part(q,tor(r,r*.16,40,8),'ti',0,0,r*.28);part(q,new THREE.RingGeometry(r*.48,r*.84,40),'white',0,0,r*.27);part(q,new THREE.RingGeometry(r*.6,r*.74,40),'glow',0,0,r*.3);part(q,cyl(r*.46,r*.46,r*.5,28),'alu',0,0,r*.07,HP,0,0);
  around(4,(c,s)=>part(q,cyl(r*.2,r*.2,r*.5,14),'copper',c*r*1.18,s*r*1.18,0,HP,0,0),PI/4);part(q,cyl(r*.1,r*.14,r*.7,12),'ti',r*1.55,0,r*.25,HP,.35,0);part(q,ball(r*.1,10),'glow',r*1.45,0,r*.62);
  for(const a of [-1,1]){rod(q,[a*r*1.5,-r*1.3,-r*.5],[a*r*1.5,r*1.3,-r*.5],r*.09,'alu',6);rod(q,[a*r*1.5,-a*r*1.3,-r*.5],[a*r*.9,-a*r*.9,r*.05],r*.06,'ti',5)}tube(q,[[r*.4,r*.2,-r*.5],[r*.9,r*.7,-r*.8],[r*1.5,r*.9,-r*.7]],r*.06,'alu',8);tube(q,[[-r*.4,r*.2,-r*.5],[-r*.9,r*.5,-r*.9],[-r*1.4,r*.9,-r*.7]],r*.08,'kapton',8)}
// Arka yüz: kimyasal/yeşil → çan iticiler, elektrikli → Hall iticileri, itki yok → katlı sürükleme yelkeni
function aft(f,b,o={},r=.05){
  if(o.prop==='elec'){for(const q of [-1,1])hall(f,q*.17*b,-.12*b,.04*b,.085*b);eqBox(f,0,.27*b,.34*b,.15*b,.07*b,'dark',{lab:8});mark(f,.255*b,-.12*b,.064*b,'Elektrikli itici (Hall)','Electric (Hall) thruster','Ksenon ya da kripton iyonlarını hızlandırır; az yakıtla yörünge korur ve görev sonunda uyduyu indirir.','Accelerates xenon or krypton ions; holds the orbit on little propellant and lowers it at end of life.')}
  else if(o.prop==='none'){part(f,cbox(.4*b,.4*b,.1*b,.02*b),'cfrp',0,0,.05*b);for(const a of [0,1])part(f,box(.38*b,.012*b,.01*b),'alu',0,0,.103*b,0,0,a*HP+PI/4);around(4,(c,s)=>part(f,cyl(.03*b,.03*b,.05*b,14),'ti',c*.24*b,s*.24*b,.08*b,HP,0,0),PI/4);mark(f,0,0,.11*b,'Sürükleme yelkeni (katlı)','Drag sail (stowed)','İtki olmadığı için görev sonunda açılır, hava direnciyle inişi hızlandırır.','With no propulsion, it opens at end of life and speeds up re-entry through drag.')}
  else{around(4,(c,s)=>nozzlePod(f,c*.38*b,s*.38*b,.05*b+r*b*.4,r*b,-HP,0,0),PI/4);nozzlePod(f,0,0,.06*b,r*1.7*b,-HP,0,0);chemMk(f,(.269+.67*r)*b,(.269+.67*r)*b,(.05+2*r)*b,o)}}
// Kimyasal itici etiketi; tasarımda yeşil yakıt (AF-M315E, HAN bazlı tek bileşenli) seçildiyse onun adıyla
const chemMk=(f,x,y,z,o={})=>o.prop==='green'?mark(f,x,y,z,'Yeşil yakıtlı itici','Green-propellant thruster','Hidrazin yerine daha az zehirli, HAN bazlı tek bileşenli yakıt yakar; yakıt yaklaşık yüzde 50 daha yoğun olduğundan aynı tanka daha çok sığar.','Burns a less toxic HAN-based monopropellant instead of hydrazine; the fuel is about 50% denser, so the same tank holds more.'):mark(f,x,y,z,'Kimyasal itici','Chemical thruster','Yörünge düzeltme, çarpışmadan kaçınma ve yörüngeden çıkış için itki sağlar.','Provides thrust for orbit correction, collision avoidance and de-orbit.');
function ring(f,b,r=.3,n=24){part(f,cyl(r*b,r*b,.06*b,56,true),'alu',0,0,.03*b,HP,0,0);part(f,cyl(r*b*.95,r*b*.95,.06*b,56,true),'nozzle',0,0,.03*b,HP,0,0);part(f,tor(r*b*.985,.013*b,64,8),'ti',0,0,.06*b);around(n,(c,s)=>part(f,cyl(.007*b,.007*b,.02*b,6),'ti',c*r*b*1.04,s*r*b*1.04,.015*b,HP,0,0));
  around(4,(c,s)=>part(f,cyl(.014*b,.014*b,.06*b,12),'copper',c*r*b*.88,s*r*b*.88,.04*b,HP,0,0),.4);
  around(12,(c,s,a)=>part(f,box(.022*b,.05*b,.03*b),'alu',c*r*b*1.02,s*r*b*1.02,.045*b,0,0,a),.13);for(const k of [1.2,4.34]){const q=grp(f,Math.cos(k)*r*b*.86,Math.sin(k)*r*b*.86,0,0,0,k);part(q,cbox(.05*b,.09*b,.05*b,.006*b),'ti',0,0,.025*b);for(const y of [-.022,.022])part(q,cyl(.015*b,.015*b,.02*b,12),'gold',0,y*b,.058*b,HP,0,0);tube(q,[[-.025*b,0,.03*b],[-.07*b,0,.05*b],[-.1*b,0,.005*b]],.008*b,'kapton',8)}around(3,(c,s)=>{for(let k=0;k<4;k++)part(f,tor(.016*b,.003*b,12,4),'ti',c*r*b*.8,s*r*b*.8,(.01+.013*k)*b)},.9);mark(f,r*b*.7,-r*b*.7,.05*b,'Fırlatma bağlantı halkası','Launch adapter ring','Uyduyu rokete bağlar; ayrılma yayları uyduyu yörüngede nazikçe iter.','Attaches the satellite to the rocket; separation springs push it off gently in orbit.')}

/* ---- antenler ---- */
// Çanak: kaburgalı yansıtıcı, kenar halkası, üç ayaklı besleme, arkada mafsal. Yerel +Y bakış yönü.
function dish(g,R,dep,o={}){const s=o.s||64,n=o.n||12,fy=o.fy||R*.95;part(g,paraboloid(R,dep,s),o.mk&&o.mk!=='white'?o.mk:'dish');if(o.rib!==0){around(n,(c,q)=>{const pts=[];for(let k=0;k<=5;k++){const u=.12+.86*k/5;pts.push([c*R*u,dep*u*u-R*.018,q*R*u])}tube(g,pts,R*.013,'cfrp',8)});for(const k of [.35,.7])part(g,tor(R*k,R*.011,s,6),'cfrp',0,dep*k*k-R*.02,0,HP,0,0)}
  part(g,tor(R,R*.014,s,8),'alu',0,dep,0,HP,0,0);around(n*2,(c,q,a)=>part(g,box(R*.045,R*.03,R*.02),'ti',c*R*1.005,dep,q*R*1.005,0,HP-a,0));part(g,cyl(R*.16,R*.16,R*.012,28),'alu',0,R*.012,0);around(8,(c,q)=>part(g,cyl(R*.011,R*.011,R*.012,6),'ti',c*R*.13,R*.022,q*R*.13));
  part(g,cyl(R*.05,R*.1,R*.2,24),'gold',0,fy-R*.02,0);part(g,cyl(R*.1,R*.1,R*.03,24),'alu',0,fy-R*.12,0);part(g,cyl(R*.07,R*.07,R*.16,16),'foilG',0,fy+R*.14,0);around(3,(c,q)=>rod(g,[c*R*.9,dep*.82,q*R*.9],[c*R*.06,fy,q*R*.06],R*.012,'cfrp'),.3);
  tube(g,[[R*.05,fy+R*.1,0],[R*.5,fy*.62,R*.1],[R*.88,dep*.8,R*.16]],R*.009,'copper',14);
  for(let i=0;i<n;i++){const a=(i+.5)/n*2*PI,c=Math.cos(a),q=Math.sin(a),P=[];for(let k=0;k<=4;k++){const u=.2+.78*k/4;P.push([c*R*u,dep*u*u+R*.002,q*R*u])}part(g,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(p=>new THREE.Vector3(...p))),6,R*.0035,4),'alu')}
  if(o.rib!==0){around(6,(c,q)=>{rod(g,[c*R*.16,-R*.1,q*R*.16],[c*R*.62,dep*.38-R*.03,q*R*.62],R*.011,'cfrp',5);part(g,cbox(R*.04,R*.03,R*.04,R*.006),'ti',c*R*.62,dep*.38-R*.03,q*R*.62)},.5);tube(g,[[R*.1,-R*.2,R*.08],[R*.22,-R*.1,R*.14],[R*.12,-R*.02,R*.06]],R*.018,'gold',10);for(const k of [0,1,2])part(g,tor(R*(.06+.016*k),R*.005,18,4),'copper',0,fy-R*(.05+.03*k),0,HP,0,0)} // yüz dikişleri, arka kafes, dalga kılavuzu
  part(g,cyl(R*.13,R*.16,R*.16,24),'ti',0,-R*.1,0);part(g,cyl(R*.09,R*.09,R*.34,20),'dark',0,-R*.2,0,0,0,HP);for(const a of [-1,1])part(g,cyl(R*.11,R*.11,R*.03,20),'alu',a*R*.17,-R*.2,0,0,0,HP)}
function horn(f,x,y,s){part(f,cyl(s*.5,s*.2,s*.8,24,true),'gold',x,y,s*.55,HP,0,0);part(f,cyl(s*.2,s*.2,s*.25,16),'ti',x,y,s*.1,HP,0,0);part(f,tor(s*.5,s*.04,24,6),'alu',x,y,s*.95)}
function helix(f,x,y,L,r){part(f,cyl(r*1.5,r*1.5,r*.3,28),'alu',x,y,r*.15,HP,0,0);part(f,cyl(r*.16,r*.16,L,10),'white',x,y,L/2,HP,0,0);const p=[],n=clamp(Math.round(L/(r*1.4)),4,9);for(let i=0;i<=n*10;i++){const a=i/10*2*PI;p.push(new THREE.Vector3(x+Math.cos(a)*r*.8,y+Math.sin(a)*r*.8,r*.3+(L-r*.4)*i/(n*10)))}part(f,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p),n*12,r*.07,5),'copper');for(let i=1;i<n;i++)part(f,box(r*1.6,r*.1,r*.1),'white',x,y,L*i/n,0,0,i*.9)}
function laser(g,b,x,y,z,ry=0){ // optik uydular arası bağlantı başlığı: iki eksenli yalpa, teleskop
  const q=grp(g,x,y,z,0,ry,0);part(q,cyl(.075*b,.085*b,.05*b,28),'alu',0,0,0);part(q,cyl(.065*b,.065*b,.05*b,28),'dark',0,.045*b,0);for(const a of [-1,1])part(q,cbox(.022*b,.15*b,.08*b,.006*b),'white',a*.068*b,.12*b,0);
  const t=grp(q,0,.145*b,0,.18,0,0);part(t,cbox(.105*b,.1*b,.1*b,.014*b),'foilS',0,0,-.01*b);part(t,cyl(.042*b,.045*b,.09*b,28,true),'blk',0,0,.075*b,HP,0,0);part(t,tor(.043*b,.004*b,28,6),'alu',0,0,.12*b);part(t,disc(.038*b,24),'lens',0,0,.05*b);part(t,cyl(.012*b,.012*b,.05*b,12),'blk',.04*b,.036*b,.06*b,HP,0,0);around(8,(c,s)=>part(q,cyl(.005*b,.005*b,.008*b,6),'ti',c*.074*b,.028*b,s*.074*b));for(const a of [-1,1]){part(q,cyl(.024*b,.024*b,.014*b,16),'dark',a*.083*b,.145*b,0,0,0,HP);part(q,cyl(.01*b,.01*b,.022*b,10),'gold',a*.083*b,.145*b,0,0,0,HP)}tube(q,[[.03*b,.04*b,-.06*b],[.05*b,.1*b,-.09*b],[.02*b,.15*b,-.06*b]],.006*b,'kapton',8);part(t,cbox(.06*b,.02*b,.05*b,.004*b),'rad',0,.06*b,-.01*b);
  mark(q,0,.2*b,0,'Lazer bağlantı terminali','Laser link terminal','Komşu uyduya kızılötesi ışınla saniyede onlarca gigabit veri aktarır; yer istasyonuna bağımlılığı azaltır.','Sends tens of gigabits per second to a neighbour over infrared light, so fewer ground stations are needed.')}

/* ---- güneş kanadı ---- */
// Güneş paneli: kırılabilir petek plaka (ön yüz hücre) + çerçeve, arka kirişler, kablo demeti, kilit pabuçları
function solarPanel(W,b,cx,y,z,pw,ph,th,back='cfrp'){
  const mk=['alu','alu','cell',back,'alu','alu'];tagBrk(part(W,uvScale(box(pw,th,ph),Math.max(1,Math.round(pw/(.5*b))),Math.max(1,Math.round(ph/(.6*b)))),mk,cx,y,z),{t:'panel',w:pw,h:th,d:ph,mk});
  const e=.012*b;for(const s of [-1,1]){part(W,box(pw,th*1.35,e),'cfrp',cx,y,z+s*ph/2);part(W,box(e,th*1.35,ph),'cfrp',cx+s*pw/2,y,z)}
  for(const u of [-.3,0,.3])part(W,box(.018*b,th*.9,ph*.95),'cfrp',cx+u*pw,y-th*.9,z);for(const v of [-.36,.36])part(W,box(pw*.95,th*.8,.018*b),'cfrp',cx,y-th*.9,z+v*ph);
  tube(W,[[cx-pw/2,y-th*1.4,z+ph*.1],[cx-pw*.2,y-th*1.6,z+ph*.13],[cx+pw*.2,y-th*1.6,z+ph*.08],[cx+pw/2,y-th*1.4,z+ph*.1]],.008*b,'kapton',12);for(let i=0;i<6;i++){const u=cx+(i/5-.5)*pw*.8;part(W,box(.03*b,th*.4,.02*b),'gold',u,y-th*.75,z+ph*.17);rod(W,[u,y-th*1.2,z+ph*.1],[u,y-th*.9,z+ph*.17],.003*b,'copper',5)}
  for(const s of [-1,1]){part(W,box(pw*.9,th*.16,.007*b),'alu',cx,y+th*.56,z+s*ph*.462);for(let i=0;i<4;i++)part(W,box(.02*b,th*.3,.014*b),'gold',cx+(i/3-.5)*pw*.8,y+th*.6,z+s*ph*.478);for(const q of [-.42,-.14,.14,.42])part(W,box(.03*b,th*1.5,.02*b),'alu',cx+q*pw,y,z+s*(ph/2+.004*b))} // ön yüz akım barası, diyotlar ve kenar kelepçeleri
  for(const s of [-1,1]){rod(W,[cx-pw*.3,y-th*1.25,z+s*ph*.36],[cx,y-th*1.25,z],.006*b,'cfrp',4);rod(W,[cx+pw*.3,y-th*1.25,z+s*ph*.36],[cx,y-th*1.25,z],.006*b,'cfrp',4);part(W,box(.025*b,th*.5,.025*b),'kapton',cx+s*pw*.15,y-th*.8,z-ph*.22)}part(W,cbox(.09*b,th*1.1,.06*b,.004*b),'dark',cx-pw*.2,y-th*1.1,z-ph*.12) // arka çapraz takviye, sıcaklık algılayıcıları, sigorta kutusu
  for(const s of [-1,1])for(const q of [-1,1]){part(W,cbox(.045*b,th*1.5,.045*b,.006*b),'ti',cx+q*(pw/2-.012*b),y,z+s*(ph/2-.012*b));part(W,cyl(.022*b,.022*b,th*1.9,14),'ti',cx+q*pw*.32,y,z+s*ph*.3);part(W,cyl(.012*b,.012*b,th*2.1,8),'blk',cx+q*pw*.32,y,z+s*ph*.3)}}
const panMark=(W,x,y,z)=>mark(W,x,y,z,'Güneş paneli','Solar array','Üç eklemli hücreler; kanat kendi ekseninde dönerek Güneş’i izler.','Triple-junction cells; the wing turns on its axis to track the Sun.');
function wing(g,side,b,nP,pw,ph,y=0,z=0,back='cfrp'){ // kanat: tahrik (SADA), kafes boyunduruk, menteşeli paneller, uç güneş algılayıcısı
  const W=grp(g,0,y,z);W.userData.wing=W.userData.sun=true;const x0=.5*b,gap=.05*b,yl=.35*b,th=.022*b,X=x0+yl;
  part(W,cyl(.085*b,.085*b,.02*b,28),'alu',side*(x0+.01*b),0,0,0,0,HP);part(W,cyl(.055*b,.06*b,.07*b,28),'dark',side*(x0+.05*b),0,0,0,0,HP);part(W,cyl(.066*b,.066*b,.012*b,28),'gold',side*(x0+.06*b),0,0,0,0,HP);around(8,(c,s)=>part(W,cyl(.007*b,.007*b,.012*b,6),'ti',side*(x0+.022*b),c*.073*b,s*.073*b,0,0,HP));
  for(const s of [-1,1]){rod(W,[side*(x0+.08*b),0,s*.02*b],[side*X,0,s*ph*.36],.013*b,'cfrp');part(W,cbox(.05*b,.034*b,.05*b,.006*b),'ti',side*X,0,s*ph*.36)}rod(W,[side*(x0+.08*b),0,0],[side*X,0,0],.01*b,'cfrp');
  rod(W,[side*(x0+.22*b),0,ph*.18],[side*(x0+.22*b),0,-ph*.18],.008*b,'cfrp');for(const s of [-1,1])rod(W,[side*(x0+.22*b),0,s*ph*.18],[side*X,0,0],.006*b,'cfrp');
  part(W,cyl(.013*b,.013*b,ph*.8,10),'alu',side*X,0,0,HP,0,0);tube(W,[[side*(x0+.08*b),-.03*b,0],[side*(x0+.2*b),-.05*b,.02*b],[side*X,-.03*b,ph*.1]],.011*b,'kapton');
  for(let i=0;i<nP;i++){const cx=side*(X+gap+pw*(i+.5)+gap*i);solarPanel(W,b,cx,0,0,pw,ph,th,back);
    for(const s of [-.34,0,.34]){const hx=cx-side*(pw/2+gap/2);part(W,cyl(.014*b,.014*b,.075*b,12),'ti',hx,0,s*ph,HP,0,0);for(const q of [-1,1])part(W,box(gap*.9,th*.7,.022*b),'alu',hx,0,s*ph+q*.026*b);part(W,tor(.017*b,.0035*b,14,5),'copper',hx,0,s*ph+.044*b);part(W,cbox(.03*b,th*1.2,.018*b,.003*b),'dark',hx,-th*.9,s*ph-.05*b)}for(const s of [-.2,.2])tube(W,[[cx-side*(pw/2+gap),-th*.4,s*ph],[cx-side*(pw/2+gap/2),-th*2,s*ph],[cx-side*pw/2,-th*.4,s*ph]],.006*b,'kapton',6)}
  const xe=side*(X+(gap+pw)*nP);part(W,cbox(.05*b,.03*b,.07*b,.006*b),'blk',xe+side*.02*b,0,0);for(const s of [-1,1])part(W,ball(.013*b,12,HP),'lens',xe+side*.02*b,.015*b,s*.018*b);
  if(side>0)panMark(W,X+gap+pw*(nP>1?1.2:.6),.02*b,ph*.18);else mark(W,-(x0+.06*b),0,0,'Panel tahrik motoru (SADA)','Solar array drive (SADA)','Kanadı döndürür ve üretilen elektriği kayar halkalarla gövdeye aktarır.','Rotates the wing and passes its power to the body through slip rings.');
  return W}

/* ---- iç donanım (röntgen görünümü) ---- */
const inBat=(a,x,y,z)=>mark(a,x,y,z,'Lityum iyon batarya','Lithium-ion battery','Dünya’nın gölgesinde geçen yaklaşık 35 dakika boyunca uyduyu besler.','Powers the satellite during the roughly 35 minutes spent in Earth’s shadow.');
const inAvi=(a,x,y,z)=>mark(a,x,y,z,'Uçuş bilgisayarı ve elektronik','Flight computer and avionics','Yedekli kartlar: komut işleme, güç dağıtımı, yönelim denetimi ve veri kaydı.','Redundant boards: command handling, power distribution, attitude control and data storage.');
const inWhl=(a,x,y,z)=>mark(a,x,y,z,'Tepki tekerleri','Reaction wheels','Tekerlerin dönüş hızı değişir, uydu yakıt harcamadan yön değiştirir.','Changing the speed of the wheels turns the satellite without using propellant.');
const inTank=(a,x,y,z)=>mark(a,x,y,z,'Yakıt tankı','Propellant tank','Titanyum tank; yakıt azaldıkça denge bozulmasın diye kütle merkezine yakın durur.','Titanium tank, kept near the centre of mass so balance holds as propellant is used.');
const inner=(g,x=0,y=0,z=0)=>{const q=grp(g,x,y,z);q.userData.inner=true;return q};
function battery(a,m,nx=4,nz=3){for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x=(i-(nx-1)/2)*m*.07,z=(j-(nz-1)/2)*m*.07;part(a,cyl(m*.032,m*.032,m*.17,14),'batt',x,0,z);part(a,cyl(m*.012,m*.012,m*.02,8),'gold',x,m*.095,z)}part(a,box(m*.08*nx,m*.015,m*.08*nz),'alu',0,-m*.09,0);for(let j=0;j<nz;j++)part(a,box(m*.065*nx,m*.008,m*.02),'copper',0,m*.107,(j-(nz-1)/2)*m*.07);inBat(a,0,m*.1,0)}
function wheels(a,m){around(4,(c,s,t)=>{const v=grp(grp(a,c*m*.1,0,s*m*.1,0,-t,0),0,0,0,0,0,-.6);part(v,cyl(m*.075,m*.075,m*.045,28),'ti');part(v,cyl(m*.06,m*.06,m*.05,28),'alu');part(v,cyl(m*.02,m*.02,m*.065,14),'dark')},PI/4);part(a,box(m*.36,m*.015,m*.36),'alu',0,-m*.08,0);inWhl(a,m*.1,m*.04,0)}
function boards(a,m,n=7){for(let i=0;i<n;i++){const z=(i-(n-1)/2)*m*.045;part(a,box(m*.2,m*.2,m*.006),'pcb',0,0,z);part(a,box(m*.18,m*.015,m*.02),'gold',0,-m*.105,z)}for(const u of [-1,1])for(const v of [-1,1])rod(a,[u*m*.09,v*m*.09,-m*.024*n],[u*m*.09,v*m*.09,m*.024*n],m*.006,'ti');inAvi(a,0,m*.1,0)}
function innards(g,W,H,D,b,o={}){const q=inner(g,o.x||0,o.y||0,o.z||0),m=Math.min(W,H,D),r=mulberry(77),bx=(x,y,z)=>grp(q,x*W,y*H,z*D);
  part(q,cyl(m*.27,m*.27,D*.94,40,true),'ghost',0,0,0,HP,0,0);for(const z of [-.46,-.23,0,.23,.46])part(q,tor(m*.27,m*.01,40,8),'cfrp',0,0,z*D);around(8,(c,s)=>rod(q,[c*m*.27,s*m*.27,-D*.46],[c*m*.27,s*m*.27,D*.46],m*.008,'cfrp'));
  const ty=grp(q,0,0,-D*.06);if(o.prop==='none')part(ty,cbox(m*.3,m*.3,m*.5,m*.03),'dark');else{part(ty,ball(m*.235,36),'tank');part(ty,tor(m*.238,m*.01,44,8),'ti');part(ty,cyl(m*.03,m*.03,m*.1,12),'ti',0,0,m*.26,HP,0,0);for(const s of [-1,1])part(q,ball(m*.1,24),'copper',s*m*.13,m*.1,D*.33);
    tube(q,[[0,0,-D*.06-m*.24],[m*.08,m*.1,-D*.4],[m*.3,m*.28,-D*.46]],m*.012,'alu');tube(q,[[m*.13,m*.1,D*.33],[m*.05,0,D*.2],[0,0,m*.2]],m*.01,'alu');inTank(ty,0,m*.2,0)}
  battery(bx(.34,-.3,.2),m);boards(bx(-.36,.28,.15),m);wheels(bx(.3,.3,-.22),m);
  {const a=bx(-.33,-.3,-.2);part(a,cbox(m*.28,m*.14,m*.3,m*.015),'dark');for(let i=0;i<5;i++)part(a,cyl(m*.02,m*.02,m*.03,10),'gold',(i-2)*m*.05,0,m*.165,HP,0,0);part(a,cbox(m*.2,m*.07,m*.18,m*.01),'gold',0,m*.11,0);mark(a,0,m*.14,0,'Haberleşme alıcı-vericisi','Radio transceiver','Komutları alır, telemetriyi ve görev verisini yere gönderir.','Receives commands and sends telemetry and payload data to the ground.')}
  for(let i=0;i<(o.lite?4:9);i++){const s=i%2?1:-1,y=(r()-.5)*H*.7;tube(q,[[s*W*.34,y,-D*.4],[s*W*(.4+.05*r()),y*.6,-D*.1],[s*W*.42,-y*.5,D*.2],[s*W*.3,-y,D*.42]],m*(.006+.006*r()),['kapton','dark','copper'][i%3],20)}
  for(const z of [-.2,.25])part(q,cyl(m*.016,m*.016,W*.8,12),'copper',0,H*.43,z*D,0,0,HP);insideKit(q,W,H,D,m,o.kit||(!KIT_OF[INKIND]&&o.prop==='elec'?'ebus':''));return q} // manyetik tork çubukları

function decal(g,text,w,h,x,y,z,ry=0){ // gövdeye işlenmiş ad ve şerit
  const t=cTex(512,Math.round(512*h/w),(c,W,H)=>{c.fillStyle='#d9dce1';c.fillRect(0,0,W,H);c.fillStyle='#e4572e';c.fillRect(0,H*.84,W,H*.07);c.fillStyle='#15223b';let z=H*.5;c.font=`700 ${z}px "Saira Semi Condensed",sans-serif`;while(c.measureText(text).width>W*.88&&z>8){z*=.9;c.font=`700 ${z}px "Saira Semi Condensed",sans-serif`}c.textAlign='center';c.textBaseline='middle';c.fillText(text,W/2,H*.45)});
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mdlPatch(new THREE.MeshStandardMaterial({map:t,roughness:.55,metalness:.05,envMap:MDL.mat.white.envMap,envMapIntensity:.6})));m.position.set(x,y,z);m.rotation.y=ry;m.userData.k='white';m.userData.keep=true;g.add(m);return m}

/* ---- birleştirme ---- */
function geoJoin(list){ // [{geo,mat,g0,g1}] → tek geometri ve parça aralıkları
  let nv=0,ni=0;for(const e of list){e.n=e.geo.attributes.position.count;e.idx=e.geo.index?e.geo.index.array:null;e.c=e.g1-e.g0;nv+=e.n;ni+=e.c}
  const P=new Float32Array(nv*3),N=new Float32Array(nv*3),U=new Float32Array(nv*2),I=new Uint32Array(ni),sub=[],nm=new THREE.Matrix3();let v=0,i=0;
  for(const e of list){const p=e.geo.attributes.position.array,n=e.geo.attributes.normal.array,u=e.geo.attributes.uv?.array,m=e.mat.elements,k=nm.getNormalMatrix(e.mat).elements;let cx=0,cy=0,cz=0;
    for(let j=0;j<e.n;j++){const x=p[3*j],y=p[3*j+1],z=p[3*j+2],a=n[3*j],b=n[3*j+1],c=n[3*j+2],o=3*(v+j),X=m[0]*x+m[4]*y+m[8]*z+m[12],Y=m[1]*x+m[5]*y+m[9]*z+m[13],Z=m[2]*x+m[6]*y+m[10]*z+m[14];P[o]=X;P[o+1]=Y;P[o+2]=Z;cx+=X;cy+=Y;cz+=Z;
      const q=k[0]*a+k[3]*b+k[6]*c,r=k[1]*a+k[4]*b+k[7]*c,s=k[2]*a+k[5]*b+k[8]*c,l=Math.hypot(q,r,s)||1;N[o]=q/l;N[o+1]=r/l;N[o+2]=s/l;if(u){U[2*(v+j)]=u[2*j];U[2*(v+j)+1]=u[2*j+1]}}
    for(let j=0;j<e.c;j++)I[i+j]=v+(e.idx?e.idx[e.g0+j]:e.g0+j);sub.push([i,e.c,cx/e.n,cy/e.n,cz/e.n]);v+=e.n;i+=e.c}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.setIndex(new THREE.BufferAttribute(I,1));return {g,sub}}
function bakeModel(root){ // etiketleri döndürür
  root.updateMatrixWorld(true);const own=o=>{let p=o;while(p!==root&&!p.userData.wing&&!p.userData.inner)p=p.parent;return p},by=new Map(),dead=[],marks=[],inv=new THREE.Matrix4();
  root.traverse(o=>{if(o.userData.mk0){const c=own(o);inv.copy(c.matrixWorld).invert().multiply(o.matrixWorld);for(const m of o.userData.mk0)marks.push({...m,o:c,v:new THREE.Vector3(...m.p).applyMatrix4(inv)})}
    if(!o.isMesh||o.userData.brk||o.userData.keep)return;const c=own(o),mat=new THREE.Matrix4().copy(c.matrixWorld).invert().multiply(o.matrixWorld),geo=o.geometry,mk=o.userData.mk,n=geo.index?geo.index.count:geo.attributes.position.count;
    if(!by.has(c))by.set(c,{});const B=by.get(c),put=(k,g0,g1)=>(B[k]=B[k]||[]).push({geo,mat,g0,g1});
    if(Array.isArray(mk))geo.groups.forEach(q=>put(mk[q.materialIndex],q.start,q.start+q.count));else put(mk,0,n);dead.push(o)});
  by.forEach((B,c)=>{for(const k in B){const {g,sub}=geoJoin(B[k]),m=new THREE.Mesh(g,MDL.mat[k]);m.userData={k,sub};c.add(m)}});
  dead.forEach(o=>{o.geometry.dispose();o.parent.remove(o)});
  const trim=o=>{for(const c of [...o.children])trim(c);if(o!==root&&o.isGroup&&!o.children.length)o.parent.remove(o)};trim(root);
  root.traverse(o=>{if(o.isMesh){o.castShadow=!/^(glow|lamp|mesh|ghost)$/.test(o.userData.k);o.receiveShadow=true}if(o.userData.inner)o.visible=false});return marks}
function splitBaked(m,max=6){ // birleştirilmiş parçaları yakın komşuluk öbeklerine ayırır: [[geometri, merkez], …]
  const S=m.userData.sub,n=Math.min(max,Math.max(1,Math.ceil(S.length/5))),src=m.geometry,P=src.attributes.position.array,N=src.attributes.normal.array,U=src.attributes.uv.array,I=src.index.array;
  const seeds=[];for(let i=0;i<n;i++)seeds.push(S[Math.floor((i+.5)/n*S.length)]);const C=seeds.map(()=>[]);for(const s of S){let b=0,bd=1/0;seeds.forEach((q,i)=>{const d=(q[2]-s[2])**2+(q[3]-s[3])**2+(q[4]-s[4])**2;if(d<bd){bd=d;b=i}});C[b].push(s)}
  return C.filter(c=>c.length).map(c=>{let k=0,x=0,y=0,z=0;for(const s of c){k+=s[1];x+=s[2];y+=s[3];z+=s[4]}x/=c.length;y/=c.length;z/=c.length;const p=new Float32Array(k*3),q=new Float32Array(k*3),u=new Float32Array(k*2);let o=0;
    for(const s of c)for(let j=s[0];j<s[0]+s[1];j++,o++){const v=I[j];p[3*o]=P[3*v]-x;p[3*o+1]=P[3*v+1]-y;p[3*o+2]=P[3*v+2]-z;q[3*o]=N[3*v];q[3*o+1]=N[3*v+1];q[3*o+2]=N[3*v+2];u[2*o]=U[2*v];u[2*o+1]=U[2*v+1]}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(q,3));g.setAttribute('uv',new THREE.BufferAttribute(u,2));return [g,[x,y,z]]})}
