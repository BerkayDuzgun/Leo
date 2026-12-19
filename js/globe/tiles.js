'use strict';
/* Yakından Dünya: tek parça doku ~10 km/piksel olduğu için yaklaşınca bulanıklaşır. Bu katman, harita uygulamaları gibi
   görünen bölgeyi karolara böler ve NASA GIBS'ten (Blue Marble gündüz, Black Marble gece, 500 m/piksel) yükler.
   Karo gelene kadar yüklü en yakın üst karo, o da yoksa tek parça doku gösterilir; ağ yoksa eski görünüm sürer. */
const GIBS='https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/';
const TILE_SRC={d:(z,x,y)=>`${GIBS}BlueMarble_ShadedRelief_Bathymetry/default/500m/${z}/${y}/${x}.jpeg`,n:(z,x,y)=>`${GIBS}VIIRS_Black_Marble/default/2016-01-01/500m/${z}/${y}/${x}.png`};
const TL={node:new Map(),ready:[],want:[],busy:0,frame:0,err:0,pause:0,on:false,grp:null,max:110},TILE_Z=7,TILE_ALT=9,TILE_PX=1.25; // TILE_ALT: bu yüksekliğin (bin km) üstünde tek parça doku yeter

// Işıklandırma tek parça doku ile karolarda aynıdır, geçiş belli olmasın
const EARTH_LIT=`vec3 earthLit(vec3 day,vec3 night,float hasN,float w,vec3 n,vec3 v,vec3 s){
float d=dot(n,s),k=smoothstep(-.12,.18,d),nv=max(dot(n,v),0.);
night=vec3(1.,.76,.44)*(1.-exp(-1.9*max(night.r-night.b*.5-.004,0.)))+day*vec3(.016,.024,.046); // yalnız şehir ışıkları; kara ay ışığında belli belirsiz
vec3 lit=day*(.3+.85*max(d,0.));lit=mix(lit,lit*vec3(1.12,.84,.66),(1.-smoothstep(.02,.32,d))*.55); // gün doğumu ve batımı kuşağı
vec3 col=mix(mix(day*.07,night,hasN),lit,k),r=reflect(-s,n);float rv=max(dot(r,v),0.);
col+=vec3(1.,.95,.85)*(pow(rv,140.)*.45+pow(rv,18.)*.07)*w*k; // denizde güneş parıltısı
float hz=pow(1.-nv,4.5);col=mix(col,vec3(.42,.66,1.)*(.08+.92*k),hz*.8); // ufka doğru hava pusu
return col;}`;
const EARTH_VERT=`#include <common>
#include <logdepthbuf_pars_vertex>
varying vec2 vUv;varying vec3 vN;varying vec3 vW;
void main(){vUv=uv;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;
#include <logdepthbuf_vertex>
}`;
const TILE_FRAG=`#include <logdepthbuf_pars_fragment>
uniform sampler2D tA,tB,tN,waterT;uniform vec4 xA,xB,xN,xG;uniform float mixK,hasNight;uniform vec3 sun;varying vec2 vUv;varying vec3 vN;varying vec3 vW;
${EARTH_LIT}
void main(){
#include <logdepthbuf_fragment>
vec3 day=mix(texture2D(tA,xA.xy+vUv*xA.zw).rgb,texture2D(tB,xB.xy+vUv*xB.zw).rgb,mixK);
gl_FragColor=vec4(earthLit(day,texture2D(tN,xN.xy+vUv*xN.zw).rgb,hasNight,texture2D(waterT,xG.xy+vUv*xG.zw).r,normalize(vN),normalize(cameraPosition-vW),normalize(sun)),1.);
#include <colorspace_fragment>
}`;

const tileKey=(z,x,y)=>z+'/'+x+'/'+y;
function tileNode(z,x,y){const k=tileKey(z,x,y);let n=TL.node.get(k);if(n)return n;
  const D=288/2**z,W=-180+x*D,N=90-y*D,E=Math.min(180,W+D),Sg=Math.max(-90,N-D); // GIBS ızgarası 180°'yi tam bölmez, kenar karolar kırpılır
  const dir=(lo,la)=>{const p=(lo+180)*D2R,t=(90-la)*D2R;return new THREE.Vector3(-Math.cos(p)*Math.sin(t),Math.cos(t),Math.sin(p)*Math.sin(t))};
  const c=dir((W+E)/2,(N+Sg)/2);let rho=0;for(const lo of [W,(W+E)/2,E])for(const la of [N,(N+Sg)/2,Sg])rho=Math.max(rho,c.angleTo(dir(lo,la)));
  n={z,x,y,D,W,N,E,S:Sg,c,rho,dir,d:null,n:null,used:0,mesh:null,up:z?tileKey(z-1,x>>1,y>>1):null,t0:0};TL.node.set(k,n);return n}
const tileUp=n=>n.up?tileNode(n.z-1,n.x>>1,n.y>>1):null;

function tileMesh(n){if(n.mesh)return n.mesh;const w=n.E-n.W,h=n.N-n.S,a=Math.max(8,Math.ceil(w/1.1)),b=Math.max(8,Math.ceil(h/1.1)),P=[],U=[],Nn=[],I=[];
  for(let j=0;j<=b;j++)for(let i=0;i<=a;i++){const lo=n.W+w*i/a,la=n.N-h*j/b,q=n.dir(lo,la);P.push(q.x*RE*KM,q.y*RE*KM,q.z*RE*KM);Nn.push(q.x,q.y,q.z);U.push((lo-n.W)/n.D,1-(n.N-la)/n.D)}
  for(let j=0;j<b;j++)for(let i=0;i<a;i++){const k=j*(a+1)+i;I.push(k,k+a+1,k+1,k+1,k+a+1,k+a+2)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);
  const e=G.earthMat.uniforms,v=()=>({value:new THREE.Vector4(0,0,1,1)}),gx=tileGlobal(n);
  const m=new THREE.ShaderMaterial({vertexShader:EARTH_VERT,fragmentShader:TILE_FRAG,uniforms:{tA:{value:null},tB:{value:null},tN:{value:null},waterT:e.waterT,sun:e.sun,hasNight:{value:0},mixK:{value:1},xA:v(),xB:v(),xN:v(),xG:{value:new THREE.Vector4(...gx)}}});
  n.mesh=new THREE.Mesh(g,m);n.mesh.frustumCulled=false;n.mesh.matrixAutoUpdate=false;TL.grp.add(n.mesh);return n.mesh}
// Karo uv'sinin tek parça dokudaki ve üst karodaki yeri: [x, y, genişlik, yükseklik]
const tileGlobal=n=>[(n.W+180)/360,(n.N-n.D+90)/180,n.D/360,n.D/180];
const tileIn=(n,a)=>[(n.W-a.W)/a.D,1-(a.N-n.N+n.D)/a.D,n.D/a.D,n.D/a.D];

function tileLoad(n,k){const o=n[k]={st:1,t:null};TL.busy++;
  if(!TL.ld){TL.ld=new THREE.ImageBitmapLoader();TL.ld.setOptions({imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'});TL.ld.setCrossOrigin('anonymous')}
  TL.ld.load(TILE_SRC[k](n.z,n.x,n.y),b=>{TL.busy--;TL.err=0;TL.ready.push([o,b])},undefined,()=>{TL.busy--;o.st=3;o.at=performance.now();if(++TL.err>=4){TL.pause=performance.now()+60e3;TL.err=0}})}
function tileWant(n,k,pri){const o=n[k];if(!o||(o.st===3&&performance.now()-o.at>60e3))TL.want.push([pri,n,k])}
function tileBest(n,k){for(let a=n;a;a=tileUp(a)){if(a[k]?.st===2){a.used=TL.frame;return a}}return null}

function tilesFrame(now){
  const C=G.camera.position,alt=C.length()-RE*KM,on=alt<TILE_ALT;
  G.coast.material.opacity=.22*clamp((alt-1.2)/4,0,1);G.coast.visible=LAY.coast&&alt>1.2; // kaba kıyı çizgisi yakında gerçek kıyıyla örtüşmez
  if(!TL.grp){if(!on)return;TL.grp=new THREE.Group();G.earth.add(TL.grp);if(Math.min(innerWidth,innerHeight)<700)TL.max=60}
  if(on!==TL.on){TL.on=on;TL.grp.visible=on;G.earthMesh.visible=!on}
  if(!on)return;TL.frame++;
  for(let i=0;i<2&&TL.ready.length;i++){const [o,b]=TL.ready.shift(),t=new THREE.Texture(b);t.colorSpace=THREE.SRGBColorSpace;t.flipY=false;t.anisotropy=Math.min(8,G.renderer.capabilities.getMaxAnisotropy());t.onUpdate=()=>{b.close?.();t.onUpdate=null};t.needsUpdate=true;G.renderer.initTexture(t);o.t=t;o.st=2}
  G.earth.updateMatrixWorld();G.camera.updateMatrixWorld();
  const inv=TL.inv||(TL.inv=new THREE.Matrix4()),pm=TL.pm||(TL.pm=new THREE.Matrix4()),fr=TL.fr||(TL.fr=new THREE.Frustum()),c=TL.c||(TL.c=new THREE.Vector3()),sun=TL.sun||(TL.sun=new THREE.Vector3()),sp=TL.sp||(TL.sp=new THREE.Sphere());
  inv.copy(G.earth.matrixWorld).invert();c.copy(C).applyMatrix4(inv);sun.copy(G.earthMat.uniforms.sun.value).transformDirection(inv);
  pm.multiplyMatrices(G.camera.projectionMatrix,G.camera.matrixWorldInverse).multiply(G.earth.matrixWorld);fr.setFromProjectionMatrix(pm);
  const R=RE*KM,Dc=c.length(),hor=Math.acos(Math.min(1,R/Dc)),cu=c.clone().divideScalar(Dc),leaf=[];
  const walk=n=>{const g=cu.angleTo(n.c);if(g-n.rho>hor+.01)return;sp.center.copy(n.c).multiplyScalar(R);sp.radius=2*R*Math.sin(Math.min(Math.PI/2,n.rho)/2)*1.02+.01;if(!fr.intersectsSphere(sp))return;
    const a=Math.max(0,g-n.rho),d=Math.sqrt(Math.max(1e-6,Dc*Dc+R*R-2*Dc*R*Math.cos(a)));
    if(n.z<2||(n.z<TILE_Z&&n.D/512*111.2e-3*pxPer(d)>TILE_PX)){for(let j=0;j<2;j++)for(let i=0;i<2;i++){const x=n.x*2+i,y=n.y*2+j,D=n.D/2;if(-180+x*D<180&&90-y*D>-90)walk(tileNode(n.z+1,x,y))}return}
    leaf.push([n,d])};
  walk(tileNode(0,0,0));walk(tileNode(0,1,0));
  TL.want=[];for(const n of TL.vis||[])n.mesh.visible=false;TL.vis=[];const U=G.earthMat.uniforms;
  for(const [n,d] of leaf){n.used=TL.frame;const m=tileMesh(n),u=m.material.uniforms,sd=n.c.dot(sun),hi=Math.sin(Math.min(1.57,Math.asin(clamp(sd,-1,1))+n.rho)),lo=Math.sin(Math.max(-1.57,Math.asin(clamp(sd,-1,1))-n.rho));
    m.visible=true;TL.vis.push(n);
    for(const [k,ok] of [['d',hi>-.13],['n',lo<.19]])if(ok)for(let a=n;a&&a.z>=2;a=tileUp(a))if(a===n||a.z===2||a.z===4){a.used=TL.frame;tileWant(a,k,(a===n?10+d:a.z)+(k==='n'&&hi>.19?5:0))}
    // gündüz: yeni karo, o an görünen dokunun üstüne yumuşakça biner
    const b=tileBest(n,'d'),bt=b?b.d.t:U.dayT.value,back=n.seen!==TL.frame-1;n.seen=TL.frame; // görünmezken eski dokusu bellekten atılmış olabilir: yeniden görünen karo geçişsiz başlar
    if(u.tB.value!==bt||back){const first=back||!u.tB.value;u.tA.value=first?bt:u.tB.value;u.xA.value.copy(u.xB.value);u.tB.value=bt;u.xB.value.set(...(b?tileIn(n,b):tileGlobal(n)));if(first)u.xA.value.copy(u.xB.value);n.from=n.src;n.src=b;n.t0=first?0:now}
    if(n.from)n.from.used=TL.frame;u.mixK.value=n.t0?clamp((now-n.t0)/400,0,1):1;if(u.mixK.value>=1&&n.from!==n.src){n.from=n.src;u.tA.value=bt;u.xA.value.copy(u.xB.value)}
    const q=tileBest(n,'n');u.tN.value=q?q.n.t:U.nightT.value;u.xN.value.set(...(q?tileIn(n,q):tileGlobal(n)));u.hasNight.value=q?1:U.hasNight.value}
  if(now>TL.pause&&TL.want.length){TL.want.sort((a,b)=>a[0]-b[0]);for(const [,n,k] of TL.want){if(TL.busy+TL.ready.length>=8)break;if(!n[k]||n[k].st===3)tileLoad(n,k)}}
  if(TL.frame%30===0)tilesTrim()}
// En uzun süredir kullanılmayan karolar bellekten atılır
function tilesTrim(){const has=n=>(n.d?.st===2)+(n.n?.st===2);let c=0;const L=[];for(const n of TL.node.values()){c+=has(n);if(n.used<TL.frame-60)L.push(n)}
  L.sort((a,b)=>a.used-b.used);for(const n of L){if(c<=TL.max&&TL.node.size<900)break;if(n.d?.st===1||n.n?.st===1)continue;c-=has(n);for(const k of ['d','n'])n[k]?.t?.dispose();if(n.mesh){TL.grp.remove(n.mesh);n.mesh.geometry.dispose();n.mesh.material.dispose()}TL.node.delete(tileKey(n.z,n.x,n.y))}}
