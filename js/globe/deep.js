'use strict';
/* Derin uzay turu: gerçek sondalar, gittikleri gök cisminin yanında. Sunum modunun (show.js) düzenini kullanır.
   Kendi sahnesi vardır (birim: metre); Dünya sahnesine dokunmaz. Araç modelleri gerçek ölçekli, gök cisimlerinin boyu ve uzaklığı temsilîdir.
   Yüzeyler gölgelendiriciyle çizilir, dosya indirilmez; yalnız Ay'ın gerçek dokusu (yüklenmişse) kullanılır. */
const DP={on:false,st:null,scene:null};
const AU=149597870.7,DP_V1={t:Date.UTC(2026,10,18,10,16),km:25902068356,v:17}; // Voyager 1: 18 Kasım 2026'da tam bir ışık günü (NASA); hız km/s
const v1Km=()=>DP_V1.km+(Date.now()-DP_V1.t)/1000*DP_V1.v;
const ltTxt=km=>{const s=km/299792.458;return s<60?fmt(s,1)+' '+L('saniye','seconds'):s<5400?fmt(s/60,0)+' '+L('dakika','minutes'):fmt(s/3600,1)+' '+L('saat','hours')};
const kmTxt=km=>km<1e6?fmt(km,0)+' km':km<1e9?fmt(km/1e6,0)+L(' milyon km',' million km'):fmt(km/1e9,1)+L(' milyar km',' billion km');
// [araç, gök cismi, Dünya'ya ortalama uzaklık (km), başlık, anlatım]
const DP_STOPS=()=>[
  {k:'lunm',p:'moon',km:384400,n:L('Ay','the Moon'),c:'Apollo 11',h:L('Ay: insanın ayak bastığı tek yer','The Moon: the only place people have walked'),t:L('20 Temmuz 1969’da Neil Armstrong ve Buzz Aldrin bu araçla indi. Buradan gönderilen bir söz Dünya’ya 1,3 saniyede ulaşır.','Neil Armstrong and Buzz Aldrin landed in this craft on 20 July 1969. A word spoken here reaches Earth in 1.3 seconds.')},
  {k:'park',p:'sun',km:AU,n:L('Güneş','the Sun'),c:'Parker',h:L('Parker: Güneş’e en çok yaklaşan araç','Parker: the craft that flew closest to the Sun'),t:L('24 Aralık 2024’te Güneş’in yüzeyine 6,1 milyon km kadar sokuldu. O sırada saatte yaklaşık 690.000 km hızla gidiyordu. Onu öndeki ısı kalkanı koruyor.','On 24 December 2024 it came within 6.1 million km of the Sun’s surface, moving at about 690,000 km/h. The heat shield in front protects it.')},
  {k:'rose',p:'comet',km:4.05e8,n:L('67P kuyruklu yıldızı','comet 67P'),c:'Rosetta',h:L('Rosetta: bir kuyruklu yıldızın peşinde on yıl','Rosetta: ten years chasing a comet'),t:L('2004’te fırlatıldı, 2014’te 67P’ye ulaştı. Aynı yıl bıraktığı Philae, bir kuyruklu yıldıza inen ilk araç oldu.','Launched in 2004, it reached 67P in 2014. Its lander Philae became the first craft to land on a comet that same year.')},
  {k:'juno',p:'jup',km:5.2*AU,n:L('Jüpiter','Jupiter'),c:'Juno',h:L('Juno: güneş paneliyle Jüpiter’de','Juno: solar-powered at Jupiter'),t:L('2016’dan beri gezegenin kutuplarının üstünden geçiyor. Güneş ışığı burada Dünya’dakinin 27’de biri kadar, bu yüzden panelleri dev gibi.','It has been flying over the planet’s poles since 2016. Sunlight is 27 times weaker than at Earth, which is why its panels are huge.')},
  {k:'lucy',p:'ast',km:5.2*AU,n:L('Truva göktaşları','the Trojan asteroids'),c:'Lucy',h:L('Lucy: Güneş Sistemi’nin fosillerine yolculuk','Lucy: a journey to the fossils of the Solar System'),t:L('2021’de yola çıktı. Jüpiter’le aynı yörüngeyi paylaşan Truva göktaşlarına ilk kez o gidiyor; ilk buluşma Ağustos 2027’de planlanıyor.','It set off in 2021. It is the first mission to the Trojans, asteroids that share Jupiter’s orbit; the first meeting is planned for August 2027.')},
  {k:'cass',p:'sat',km:9.58*AU,n:L('Satürn','Saturn'),c:'Cassini',h:L('Cassini: halkaların arasında 13 yıl','Cassini: 13 years among the rings'),t:L('2004’te Satürn’e vardı. Taşıdığı Huygens 2005’te Titan’a indi. Yakıtı bitmek üzereyken 15 Eylül 2017’de bilerek Satürn’ün atmosferine sokuldu.','It arrived at Saturn in 2004, and its Huygens probe landed on Titan in 2005. Nearly out of fuel, it was steered into Saturn’s atmosphere on 15 September 2017.')},
  {k:'newh',p:'plu',km:39.5*AU,n:L('Plüton','Pluto'),c:'New Horizons',h:L('New Horizons: Plüton’un ilk yakın fotoğrafı','New Horizons: the first close look at Pluto'),t:L('2006’da fırlatıldı, dokuz buçuk yıl sonra 14 Temmuz 2015’te Plüton’un yanından geçti. Soldaki açık renkli ovaya kalp biçiminden dolayı herkes “kalp” der.','Launched in 2006, it flew past Pluto nine and a half years later, on 14 July 2015. The bright plain is known as “the heart” for its shape.')},
  {k:'voyg',p:'far',km:v1Km(),n:L('yıldızlararası uzay','interstellar space'),c:'Voyager 1',h:L('Voyager 1: insan yapımı en uzak nesne','Voyager 1: the most distant object ever made'),t:L(`1977’de yola çıktı, 2012’de yıldızlararası uzaya geçti. Şu an yaklaşık ${kmTxt(v1Km())} uzakta; sinyali bize ${ltTxt(v1Km())} sonra ulaşıyor. Güneş oradan yalnızca parlak bir yıldız.`,Tx`It left in 1977 and entered interstellar space in 2012. It is now about ${kmTxt(v1Km())} away and its signal takes ${ltTxt(v1Km())} to reach us. From there the Sun is just a bright star.`)}];

const DP_N3=`float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float f3(vec3 p){float a=0.,w=.5;for(int i=0;i<6;i++){a+=w*n3(p);p=p*2.02+11.3;w*=.5;}return a;}
float crater(vec3 p,float s){vec3 q=p*s,i=floor(q),f=fract(q);float o=0.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 c=vec3(x,y,z),r=vec3(h3(i+c),h3(i+c+7.7),h3(i+c+3.3));float d=length(f-c-r),R=.18+.3*h3(i+c+5.1);o+=smoothstep(R,R*.72,d)*-.5+smoothstep(R*.25,0.,abs(d-R))*.4;}return o;}`;
const DP_FRAG={ // renk c, ışıma e, kabartma yüksekliği hgt(p)
  moon:['float hgt(vec3 p){return f3(p*3.)*.5+crater(p,3.)*.5+crater(p,9.)*.22+crater(p,24.)*.1;}','float m=smoothstep(.42,.6,f3(p*1.7+3.));c=mix(vec3(.62,.6,.57),vec3(.3,.3,.31),m)*(.8+.5*hgt(p));if(has>.5)c=texture2D(tx,u).rgb*1.25;'],
  sun:['float hgt(vec3 p){return 0.;}','float g=f3(p*26.+t*.12),b=f3(p*4.-t*.03);c=mix(vec3(1.,.42,.06),vec3(1.,.86,.45),g*.75+b*.6);c*=1.-.75*smoothstep(.62,.72,b)*smoothstep(.5,.62,f3(p*9.));float l=max(dot(n,v),0.);c*=.45+.75*pow(l,.45);c+=vec3(1.,.35,.05)*pow(1.-l,3.)*.8;e=1.;'],
  jup:['float hgt(vec3 p){return 0.;}',`float la=p.y,w=f3(vec3(p.xz*4.,la*16.)+t*.01),k=la+(w-.5)*.05;float b=.5+.5*sin(k*27.+sin(k*9.)*1.6);c=mix(vec3(.93,.86,.74),vec3(.66,.42,.27),smoothstep(.35,.8,b)*(1.-.55*smoothstep(.45,.95,abs(la))));
c=mix(c,vec3(.97,.95,.9),smoothstep(.62,.8,f3(vec3(p.xz*9.,la*42.)))*.5);c=mix(c,vec3(.55,.5,.5),smoothstep(.75,1.,abs(la))*.7);c*=.82+.36*f3(vec3(p.xz*12.,la*70.)+w*2.);
vec2 q=vec2(atan(p.z,p.x)-1.2,(la+.37)*2.4);float a=atan(q.y,q.x),r=length(q);float sp=smoothstep(.27,.17,r+.03*sin(a*2.+r*40.));c=mix(c,mix(vec3(.82,.36,.2),vec3(.9,.52,.34),.35+.25*sin(r*52.+a+w*5.)),sp*.9);`],
  sat:['float hgt(vec3 p){return 0.;}','float la=p.y+(f3(vec3(p.xz*2.,p.y*10.))-.5)*.02,b=.5+.5*sin(la*34.+sin(la*13.)*2.);c=mix(vec3(.93,.84,.64),vec3(.78,.64,.43),b*.62);c=mix(c,vec3(.6,.64,.66),smoothstep(.72,1.,abs(la))*.6);c*=.92+.16*f3(vec3(p.xz*5.,la*60.));'],
  plu:['float hgt(vec3 p){return f3(p*5.)*.7+crater(p,8.)*.2;}',`float g=f3(p*2.6);c=mix(vec3(.52,.36,.25),vec3(.86,.75,.62),smoothstep(.35,.65,g));c=mix(c,vec3(.24,.13,.09),smoothstep(.12,.3,-p.y-.02+(f3(p*4.)-.5)*.5)*smoothstep(.55,.2,-p.y)*smoothstep(.1,-.5,p.x));
vec3 H=normalize(vec3(.25,.02,1.)),X=normalize(cross(vec3(0,1,0),H));vec2 q=vec2(dot(p,X),p.y-.06)*2.1;float d=q.x*q.x+pow(q.y*1.1-.62*pow(abs(q.x)+1e-4,.66)+.12,2.);c=mix(c,vec3(.97,.93,.86)*(.93+.1*f3(p*30.)),smoothstep(.66,.5,d+(f3(p*7.)-.5)*.16)*step(0.,dot(p,H)));`],
  rock:['float hgt(vec3 p){return f3(p*4.)*1.1+f3(p*11.)*.35+crater(p,3.)*.22+crater(p,8.)*.1;}','c=tint*(.6+.75*f3(p*9.));']};
function dpBody(type,geo,o={}){ // ortak gölgelendirici: yükseklikten türetilen normal, yumuşak gece sınırı, isteğe bağlı atmosfer
  const [h,col]=DP_FRAG[type==='comet'||type==='ast'?'rock':type];
  return new THREE.Mesh(geo,new THREE.ShaderMaterial({uniforms:{sun:{value:new THREE.Vector3(1,0,0)},t:{value:0},tx:{value:SPC.moon.material.uniforms.t.value},has:{value:type==='moon'?SPC.moon.material.uniforms.has.value:0},tint:{value:new THREE.Color(...(o.tint||[.4,.38,.36]))},atm:{value:new THREE.Color(...(o.atm||[0,0,0]))},bump:{value:o.bump??.05},ring:{value:o.ring||0}},
    vertexShader:`#include <common>
${DEPTH_V}
varying vec3 vP,vN,vW;varying vec2 vUv;void main(){vP=position;vUv=uv;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;
#include <logdepthbuf_vertex>
}`,fragmentShader:`${DEPTH_F}
uniform vec3 sun,tint,atm;uniform float t,has,bump,ring;uniform sampler2D tx;uniform mat4 modelMatrix;varying vec3 vP,vN,vW;varying vec2 vUv;
${DP_N3}
${h}
void main(){
#include <logdepthbuf_fragment>
vec3 p=normalize(vP),n=normalize(vN),v=normalize(cameraPosition-vW),c=vec3(.5),s=normalize(sun);vec2 u=vUv;float e=0.;
if(bump>0.){float b=hgt(p);vec3 X=dFdx(vW),Y=dFdy(vW),A=cross(Y,n),B=cross(n,X);float D=dot(X,A);n=normalize(n-(D<0.?-1.:1.)*(dFdx(b)*A+dFdy(b)*B)/max(abs(D),1e-9)*bump*length(mat3(modelMatrix)[0]));}
{${col}}
float d=dot(n,s),k=smoothstep(-.08,.35,d)*.25+max(d,0.)*.95;
if(ring>0.){vec3 sl=normalize(transpose(mat3(modelMatrix))*s);float tt=-p.y/(abs(sl.y)<1e-4?1e-4:sl.y);vec3 hit=p+sl*tt;float r=length(hit.xz);if(tt>0.&&r>1.2&&r<2.3)k*=.45+.4*step(1.93,r)*step(r,2.03);}
vec3 o=mix(c*(k+.015),c,e)+atm*pow(1.-clamp(dot(normalize(vN),v),0.,1.),2.6)*smoothstep(-.25,.5,dot(normalize(vN),s));
gl_FragColor=vec4(o,1.);
#include <colorspace_fragment>
}`}))}
function dpRock(seed,sq,lobes){ // gürültüyle biçimlendirilmiş düzensiz gövde
  const g=new THREE.IcosahedronGeometry(1,48),P=g.attributes.position,v=new THREE.Vector3(),rnd=mulberry(seed),W=Array.from({length:16},()=>[new THREE.Vector3(rnd()-.5,rnd()-.5,rnd()-.5).normalize(),1.2+rnd()*3.4,rnd()*6.28,.05+rnd()*.05]);
  for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).normalize();let r=1;for(const [a,f,o,w] of W)r+=w*Math.sin(v.dot(a)*f*2+o);if(lobes)r*=1-.42*Math.exp(-((v.x-.12)**2)/.035);P.setXYZ(i,v.x*r*sq[0],v.y*r*sq[1],v.z*r*sq[2])}g.computeVertexNormals();return g}
const dpGlow=(c,s,op=1)=>{const m=new THREE.Sprite(new THREE.SpriteMaterial({map:MDL.glow,color:c,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,opacity:op}));m.scale.setScalar(s);return m};
function dpRings(){ // Satürn halkaları: C, B, Cassini boşluğu, A ve Encke
  const m=new THREE.Mesh(new THREE.RingGeometry(1.2,2.3,180,1),new THREE.ShaderMaterial({transparent:true,side:THREE.DoubleSide,depthWrite:false,uniforms:{sun:{value:new THREE.Vector3(1,0,0)}},vertexShader:`#include <common>
${DEPTH_V}
varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
#include <logdepthbuf_vertex>
}`,fragmentShader:`${DEPTH_F}
uniform vec3 sun;varying vec2 q;float h(float x){return fract(sin(x*127.1)*43758.5);}float n(float x){float i=floor(x),f=fract(x);return mix(h(i),h(i+1.),f*f*(3.-2.*f));}
void main(){
#include <logdepthbuf_fragment>
float r=length(q),a=smoothstep(1.23,1.3,r)*.28;a=mix(a,.92,smoothstep(1.5,1.56,r));a*=1.-.93*smoothstep(1.935,1.955,r)*smoothstep(2.03,2.01,r);a=mix(a,a*.72,step(2.03,r));a*=1.-.8*smoothstep(.008,.0,abs(r-2.21));a*=smoothstep(2.28,2.262,r);
a*=.62+.5*n(r*60.)*n(r*23.)+.18*n(r*210.);vec3 p=vec3(q.x,0.,-q.y),s=normalize(sun);float b=dot(p,s),d=length(p-s*b);float sh=b<0.?smoothstep(.97,1.03,d):1.;
gl_FragColor=vec4(mix(vec3(.72,.6,.44),vec3(.96,.89,.76),n(r*34.))*(.05+.95*sh),a);
#include <colorspace_fragment>
}`}));m.rotation.x=-Math.PI/2;return m}

// Sahneler: [gök cisminin yönü, uzaklığı, yarıçapı, Güneş'in yönü, kameranın başlangıç açısı]
const DP_SET={moon:[[-.55,-.5,-1],150,95,[.8,.75,.45]],sun:[[-.7,.1,-1],300,130,[-.7,.1,-1]],comet:[[-.75,.05,-1],90,26,[.9,.5,.3]],jup:[[-.7,.06,-1],300,150,[.85,.2,.5]],ast:[[-.8,.12,-1],80,21,[.7,.55,.6]],sat:[[-.7,.1,-1],300,72,[.75,.34,.55]],plu:[[-.72,.03,-1],200,74,[.5,.35,.9]],far:[[-.75,.16,-1],1500,0,[-.6,.35,.75]]};
function deepShow(i){
  mdlInit();deepDrop();const s=DP.stops[i],[dir,dist,r,sn]=DP_SET[s.p];
  if(!DP.scene){DP.scene=new THREE.Scene();DP.scene.background=G.scene.background;DP.cam=new THREE.PerspectiveCamera(45,1,.02,4000);const st=starField();st.renderOrder=-8;DP.scene.add(st);DP.key=new THREE.DirectionalLight(0xffffff,3.1);DP.scene.add(DP.key,new THREE.AmbientLight(0x8899bb,.5));DP.fill=new THREE.DirectionalLight(0xaebfe0,.8);DP.scene.add(DP.fill)}
  const g=new THREE.Group(),b=new THREE.Vector3(...dir).normalize(),sv=new THREE.Vector3(...sn).normalize(),P=b.clone().multiplyScalar(dist),q=new THREE.Group();q.position.copy(P);g.add(q);DP.mats=[];
  const add=(m,k=r)=>{m.scale.multiplyScalar(k);q.add(m);const u=m.material.uniforms;if(u?.sun)u.sun.value.copy(sv);if(u?.t)DP.mats.push(u);return m},sph=new THREE.SphereGeometry(1,160,96);
  if(s.p==='moon')DP.body=add(dpBody('moon',sph,{bump:SPC.moon.material.uniforms.has.value?.035:.12}));
  else if(s.p==='sun'){DP.body=add(dpBody('sun',sph,{bump:0}));q.add(dpGlow(0xffa640,r*4.6,.9),dpGlow(0xff7a20,r*8,.5))}
  else if(s.p==='jup'){DP.body=add(dpBody('jup',sph,{bump:0,atm:[.28,.2,.14]}));q.rotation.z=.08}
  else if(s.p==='sat'){DP.body=add(dpBody('sat',sph,{bump:0,atm:[.22,.17,.1],ring:1}));const R=add(dpRings());q.rotation.set(.34,0,.3);R.material.uniforms.sun.value.copy(sv).applyQuaternion(q.quaternion.clone().invert())}
  else if(s.p==='plu')DP.body=add(dpBody('plu',sph,{bump:.07,atm:[.1,.16,.26]}));
  else if(s.p==='comet'){DP.body=add(dpBody('comet',dpRock(67,[1.35,.8,.85],true),{bump:.1,tint:[.3,.28,.26]}));q.add(dpGlow(0x9fc4ff,r*7,.3));const j=sv.clone().negate();for(let k=1;k<9;k++){const p=dpGlow(0xb9d2ff,r*(3+k*1.1),.12*(1-k/10));p.position.copy(j).multiplyScalar(r*k*1.2);q.add(p)}}
  else if(s.p==='ast'){DP.body=add(dpBody('ast',dpRock(21,[1.25,.85,.9]),{bump:.09,tint:[.42,.3,.24]}));const c=add(dpBody('ast',dpRock(8,[1,.8,.9]),{bump:.12,tint:[.36,.29,.25]}),r*.2);c.position.set(r*2.5,r*.5,-r*1.2)}
  else{DP.body=null;q.add(dpGlow(0xfff0d0,95,1),dpGlow(0xffffff,26,1))}
  const m=buildModel(s.k,KIND_M[s.k]||800,5,'',{});m.scale.setScalar(1);m.position.copy(m.userData.bb.getCenter(new THREE.Vector3())).negate();
  const w=new THREE.Group();w.add(m);if(s.k==='park')w.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),b);else w.rotation.set(.12,s.k==='juno'?.5:-.7,0);g.add(w); // Parker'ın kalkanı hep Güneş'e bakar
  for(const p of m.userData.wings||[]){const z=sv.clone().applyQuaternion(w.quaternion.clone().invert());p.rotation.x=p.userData.yaw?Math.atan2(z.x,z.y):Math.atan2(z.z,z.y)}
  DP.key.position.copy(sv).multiplyScalar(50);DP.fill.position.copy(b).multiplyScalar(-50);mdlEnv(new THREE.Vector3(0,1,0));DP.scene.add(g);
  const bk=b.clone().negate(),e=Math.min(1,(G.wrap.clientWidth/Math.max(1,G.wrap.clientHeight))/1.3);Object.assign(DP,{on:true,st:s,g,m,w,q,b,t:0,len:m.userData.len,d:m.userData.len*1.02/e,bk});
  DP.lab=document.createElement('div');DP.lab.className='gl-labels dp';DP.lab.innerHTML=`<span class="lb">${esc(s.n[0].toLocaleUpperCase(S.lang)+s.n.slice(1))}</span>`;G.wrap.appendChild(DP.lab);
  // gölgelendiriciler arka planda derlenir; o sırada yalnız yıldızlar görünür ve sahnenin süresi işlemez
  g.visible=false;g.userData.busy=true;DP.lab.hidden=true;return G.renderer.compileAsync(DP.scene,DP.cam).catch(()=>{}).then(()=>{g.userData.busy=false;if(DP.g!==g)return disposeTree(g); // derleme sürerken silinen malzeme hata verir
    g.visible=true;DP.lab.hidden=false;DP.t=0;deepWarm()})}
function deepWarm(){ // kalan durakların gök cisimleri önceden derlenir
  if(DP.warm)return;DP.warm=new THREE.Group();const s=new THREE.SphereGeometry(1,8,6);for(const k of ['sun','comet','jup','sat','plu'])DP.warm.add(dpBody(k,s));DP.warm.add(dpRings());G.renderer.compileAsync(DP.warm,DP.cam,DP.scene).catch(()=>{})}
function deepDrop(){if(DP.g){DP.scene.remove(DP.g);if(!DP.g.userData.busy)disposeTree(DP.g);DP.g=null}DP.lab?.remove();DP.lab=null;DP.mats=[]}
function deepEnd(){if(!DP.on)return;DP.on=false;deepDrop()}
function deepFrame(dtr){ // ana döngüden, Dünya sahnesi yerine çağrılır
  const W=G.lastW,H=Math.max(1,G.lastH),c=DP.cam,off=Math.round(H*.1);if(SHOW.play)DP.t+=dtr;if(c.aspect!==W/H||DP.vo!==H){c.aspect=W/H;DP.vo=H;c.setViewOffset(W,H,0,off,W,H);c.updateProjectionMatrix()}
  const k=calm()?1:1-Math.pow(1-Math.min(1,DP.t/3.5),3),a=-.2+.016*DP.t,up=new THREE.Vector3(0,1,0),side=new THREE.Vector3().crossVectors(up,DP.bk).normalize(),d=DP.d*(1+2.4*(1-k));
  c.position.copy(DP.bk).multiplyScalar(Math.cos(a)).addScaledVector(side,Math.sin(a)).addScaledVector(up,.16).normalize().multiplyScalar(d);
  const rt=new THREE.Vector3().crossVectors(up,c.position).normalize();c.lookAt(rt.multiplyScalar(-d*(W>H?.2:0))); // araç sağda, gök cismi solda
  if(DP.body)DP.body.rotation.y+=dtr*(SHOW.play?.012:0);for(const u of DP.mats)u.t.value=DP.t+7;if(DP.st.k==='juno'&&SHOW.play)DP.w.rotateZ(dtr*.12);
  G.renderer.shadowMap.needsUpdate=false;G.renderer.render(DP.scene,c);
  const v=G.tmp.copy(DP.q.position).project(c),e=DP.lab.firstChild,r=DP_SET[DP.st.p][2]/(DP.q.position.distanceTo(c.position)*.8284)*H;e.style.left=clamp((v.x+1)/2*W-10,Math.min(e.offsetWidth+12,W-12),W-12)+'px';e.style.top=clamp((1-v.y)/2*H-r-(DP.st.p==='far'?34:16),46,H*.55)+'px';e.style.display=v.z<1?'':'none'}

function deepScenes(){
  DP.stops=DP_STOPS();const D=[...DP.stops].sort((a,b)=>a.km-b.km),lo=Math.log10(2e5),hi=Math.log10(4e10);
  return [...DP.stops.map((s,i)=>({s:16,h:s.h,t:s.t,run(){return deepShow(i)}})),
   {s:60,end:true,h:'',t:'',run(){return deepShow(DP.stops.length-1)},card:`<h2>${L('Ne kadar uzak?','How far is that?')}</h2><p class="dp-p">${L('Dünya’ya ortalama uzaklık ve bir telsiz sinyalinin yolda geçirdiği süre. Çubuklar logaritmiktir: her adım on kat demektir.','Average distance from Earth and the time a radio signal spends on the way. Bars are logarithmic: each step means ten times.')}</p>
     <ul class="dp-l">${D.map(s=>`<li><span>${s.c}<small>${esc(s.n)}</small></span><i><u style="width:${clamp((Math.log10(s.km)-lo)/(hi-lo)*100,2,100)}%"></u></i><b>${kmTxt(s.km)}<small>${ltTxt(s.km)}</small></b></li>`).join('')}</ul>
     <p class="dp-p">${L('Turdaki araç modelleri kendi ölçüleriyle, gök cisimlerinin boyu, rengi ve araca uzaklığı temsilî olarak çizildi.','The craft in this tour are drawn to size; the size, colour and distance of the bodies are illustrative.')}</p>
     <div class="row"><button class="gl-b pri" data-sh="re">${L('Baştan izle','Watch again')}</button><button class="gl-b" data-sh="x">${L('Siteye dön','Back to the site')}</button></div>`}]}
const deepStart=()=>whenGlobe(()=>showStart(deepScenes));
