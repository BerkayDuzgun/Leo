'use strict';
/* Uzay çağı zaman çizgisi: 1957'den bugüne katalogdaki her nesne (≈71 bin) kürede.
   Veri js/data/history.js içindedir (tools/gecmis.mjs üretir) ve yalnız gerektiğinde indirilir.
   Her nesnenin ortaya çıktığı ve düştüğü ay, türü, irtifası ve eğimi gerçektir; o anki konumu ve düzlem yönü temsilidir.
   Bütün konumlar ekran kartında hesaplanır; yıl değişince yalnızca tek bir sayı (yr) gönderilir. */
const HIST={d:null,t:null};
const HCOL=['#4dbccb','#b7c0d0','#ff6b5a']; // uydu, roket gövdesi, enkaz (küredeki renklerle aynı)
const HMS=()=>[ // [yıl.ay olarak ondalık, metin]
 [1957.76,L('Sputnik 1: ilk yapay uydu','Sputnik 1: the first artificial satellite')],[1961.28,L('Gagarin yörüngede','Gagarin in orbit')],[1961.49,L('İlk yörünge patlaması: Transit 4A’nın roketi','First break-up in orbit: the Transit 4A rocket')],
 [1964.63,L('Syncom 3: ilk sabit yörünge uydusu','Syncom 3: the first geostationary satellite')],[1971.3,L('Salyut 1: ilk uzay istasyonu','Salyut 1: the first space station')],[1978.14,L('İlk GPS uydusu','The first GPS satellite')],[1994.61,L('TÜRKSAT 1B: Türkiye’nin ilk uydusu','TÜRKSAT 1B: Türkiye’s first satellite')],
 [1998.88,L('Uluslararası Uzay İstasyonu’nun ilk parçası','First module of the International Space Station')],[2007.03,L('Fengyun-1C füzeyle vuruldu: en büyük enkaz bulutu','Fengyun-1C hit by a missile: the largest debris cloud')],[2009.11,L('Iridium 33 ile Cosmos 2251 çarpıştı','Iridium 33 and Cosmos 2251 collided')],
 [2012.96,L('Göktürk-2 fırlatıldı','Göktürk-2 launched')],[2019.39,L('İlk Starlink filosu: mega takımuydular başlıyor','First Starlink batch: the age of megaconstellations')],[2021.87,L('Cosmos 1408 vuruldu','Cosmos 1408 destroyed')],[2024.52,L('TÜRKSAT 6A fırlatıldı','TÜRKSAT 6A launched')]];

function histUnpack(b,n){ // gecmis.mjs'in yazdığı sütunlar → nesne dizileri (ay: Ocak 1957'den beri)
  const v=new DataView(b),u=k=>{const a=new Uint16Array(n);for(let i=0;i<n;i++)a[i]=v.getUint16((k*n+i)*2,true);return a},db=u(0),end=u(1),qp=u(2),dq=u(3),ty=new Uint8Array(b,8*n,n),qi=new Uint8Array(b,9*n,n),born=new Uint16Array(n),per=new Float32Array(n),apo=new Float32Array(n),inc=new Float32Array(n),H=q=>100*(Math.pow(10,q/1024)-1);
  for(let i=0,m=0;i<n;i++){m+=db[i];born[i]=m;per[i]=H(qp[i]);apo[i]=H(qp[i]+dq[i]);inc[i]=qi[i]*.75}
  return {n,born,end,ty,per,apo,inc}}
function histCount(d,last){ // ay ay yörüngedeki sayı: [uydu, roket, enkaz, o güne dek düşen]
  const c=[0,1,2,3].map(()=>new Int32Array(last+2));for(let i=0;i<d.n;i++){c[d.ty[i]][Math.min(d.born[i],last+1)]++;if(d.end[i]<=last){c[d.ty[i]][d.end[i]]--;c[3][d.end[i]]++}}
  for(const a of c)for(let m=1;m<=last;m++)a[m]+=a[m-1];return c}
function histLoad(){ // tek dosya sürümünde veri sayfanın içindedir; sitede ayrı dosyadan bir kez yüklenir
  if(HIST.d)return Promise.resolve(HIST.d);if(HIST.t)return HIST.t;
  return HIST.t=new Promise((ok,no)=>{if(window.LEO_HIST)return ok();const s=document.createElement('script');s.src=assetUrl('js/data/history.js');s.onload=ok;s.onerror=()=>no(new Error('history.js'));document.head.appendChild(s)})
    .then(async()=>{const q=window.LEO_HIST,b=Uint8Array.from(atob(q.z),c=>c.charCodeAt(0)),r=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      const d=histUnpack(r,q.n);d.date=q.date;d.last=(+q.date.slice(0,4)-1957)*12+ +q.date.slice(5,7)-1;d.cnt=histCount(d,d.last);q.z='';return HIST.d=d}).catch(e=>{HIST.t=null;throw e})}
async function histStart(opt={}){
  if(!GL.ready)return toast(L('3B küre bu tarayıcıda açılamadı.','The 3D globe could not start in this browser.'));
  const at=SHOW.i;let d;try{if(!HIST.d)toast(L('Zaman çizgisi yükleniyor…','Loading the timeline…'));d=await histLoad()}catch(e){toast(L('Zaman çizgisi verisi yüklenemedi.','The timeline data could not be loaded.'));return}
  if(opt.show&&(!SHOW.on||SHOW.i!==at))return; // veri inerken sunumda başka sahneye geçildi ya da sunum kapatıldı
  if(G.kess)kessEnd(true);if(GL.sim){recAbort();simEnd(true)}if(G.insp)inspEnd();select(null);
  const n=d.n,A=new Float32Array(n*4),B=new Float32Array(n*4),C=new Float32Array(n*2),rnd=mulberry(1957);
  for(let i=0;i<n;i++){const rp=RE+d.per[i],ra=RE+d.apo[i];A.set([(rp+ra)/2,(ra-rp)/(ra+rp),d.inc[i]*D2R,d.inc[i]<1&&d.per[i]>30000?0:rnd()*6.2832],4*i);B.set([rnd()*6.2832,rnd()*6.2832,d.born[i],d.end[i]],4*i);C[2*i]=d.ty[i];C[2*i+1]=rnd()}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('orb',new THREE.BufferAttribute(A,4));g.setAttribute('ph',new THREE.BufferAttribute(B,4));g.setAttribute('ty',new THREE.BufferAttribute(C,2));
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{T:{value:0},yr:{value:0},sz:{value:2.1*(devicePixelRatio>1?1.5:1)}},
    vertexShader:`#include <common>
#include <logdepthbuf_pars_vertex>
attribute vec4 orb,ph;attribute vec2 ty;uniform float T,yr,sz;varying vec3 c;varying float al;
void main(){float age=yr-ph.z-ty.y;bool on=age>=0.&&yr<ph.w;float e=orb.y,M=ph.y+mod(T*sqrt(398600.4/(orb.x*orb.x*orb.x)),6.2831853),E=M+e*sin(M);
for(int k=0;k<3;k++)E-=(E-e*sin(E)-M)/(1.-e*cos(E));
float x=orb.x*(cos(E)-e),y=orb.x*sqrt(1.-e*e)*sin(E),cw=cos(ph.x),sw=sin(ph.x),X=cw*x-sw*y,Y=sw*x+cw*y,cO=cos(orb.w),sO=sin(orb.w),ci=cos(orb.z);
vec3 p=vec3(X*cO-Y*ci*sO,X*sO+Y*ci*cO,Y*sin(orb.z))*.001;float f=exp(-max(age,0.)/5.);
c=mix(ty.x<.5?vec3(.3,.74,.8):ty.x<1.5?vec3(.72,.75,.82):vec3(1.,.42,.35),vec3(1.,.95,.8),f*.8);al=ty.x>1.5?.62+.38*f:.85;
gl_Position=projectionMatrix*viewMatrix*vec4(p.x,p.z,-p.y,1.);gl_PointSize=sz*(ty.x>1.5?.9:1.15)*(1.+1.6*f);if(!on)gl_Position=vec4(0.,0.,-9.,1.);
#include <logdepthbuf_vertex>
}`,fragmentShader:`#include <logdepthbuf_pars_fragment>
varying vec3 c;varying float al;void main(){
#include <logdepthbuf_fragment>
gl_FragColor=vec4(c,al);}`});
  const grp=new THREE.Group(),p=new THREE.Points(g,m);p.frustumCulled=false;grp.add(p);G.scene.add(grp);
  G.kess={hist:true,all:true,frame:histFrame,grp,m,d,w:1,y:opt.from??9,y1:opt.to??d.last+.99,s:opt.s||55,T:0,warp:CLK.warp,hud:0,show:!!opt.show};
  CLK.warp=60;$('#glWarp').value='60';CLK.play=true;applyLayers();G.follow=null;toggleFull(true);G.controls.minDistance=RE*KM*1.012;flyTo(new THREE.Vector3(),fitV(12,8.5,14.5));
  const h=$('#glHud');h.hidden=false;h.classList.add('kess','hist');h.innerHTML=`<b>${L('Uzay çağı: 1957’den bugüne','The space age: 1957 to today')}</b><div class="gl-big num" id="hsY"></div><small id="hsM" aria-live="polite"></small>
   <input type="range" id="hsYr" min="9" max="${d.last}" step="1" value="9" aria-label="${L('Yıl','Year')}">
   <dl><dt>${L('Yörüngedeki nesne','Objects in orbit')}</dt><dd id="hsN"></dd>${[L('Uydu','Satellites'),L('Roket gövdesi','Rocket bodies'),L('Enkaz parçası','Debris')].map((t,i)=>`<dt><i style="background:${HCOL[i]}"></i>${t}</dt><dd id="hsC${i}"></dd>`).join('')}<dt>${L('Bugüne dek düşen','Re-entered so far')}</dt><dd id="hsC3"></dd></dl>
   <canvas id="hsCv" width="632" height="120"></canvas><small class="ks-cap">${L(`Sayılar, irtifalar ve tarihler CelesTrak kataloğundan (${d.date}); noktaların o anki yeri temsilidir. Yalnız izlenebilen (yaklaşık 10 cm üstü) nesneler.`,Tx`Counts, altitudes and dates come from the CelesTrak catalogue (${d.date}); where each dot sits at a given moment is illustrative. Trackable objects only (about 10 cm and up).`)}</small>
   <div class="row" style="gap:5px;margin-top:6px"><button class="gl-b" id="hsPlay">❚❚</button><button class="gl-b pri" id="hsExit">${L('Çık','Exit')}</button></div>`;
  histFrame(0)}
const histTxt=y=>{const m=HMS(),t=1957+y/12;let r='';for(const[a,s]of m)if(t>=a&&t<a+2.2)r=s;return r};
function histFrame(dtr){
  const k=G.kess,d=k.d;if(!G.wrap.classList.contains('full'))return kessEnd();
  if(CLK.play){k.y=Math.min(k.y1,k.y+dtr*(d.last-9)/k.s);k.T+=dtr*120;if(k.y>=k.y1&&!k.show)CLK.play=false}
  k.m.uniforms.yr.value=k.y;k.m.uniforms.T.value=k.T;const now=performance.now();if(now-k.hud<90||!$('#hsY'))return;k.hud=now;
  const i=Math.min(d.last,Math.floor(k.y)),c=d.cnt;$('#hsY').textContent=1957+Math.floor(i/12);$('#hsM').textContent=histTxt(k.y)||'\u00a0';if(document.activeElement?.id!=='hsYr'||CLK.play)$('#hsYr').value=i;
  $('#hsN').textContent=fmt(c[0][i]+c[1][i]+c[2][i],0);for(let j=0;j<4;j++)$('#hsC'+j).textContent=fmt(c[j][i],0);$('#hsPlay').textContent=k.y>=k.y1?L('Baştan','Replay'):CLK.play?'❚❚':'▶';
  const g=$('#hsCv').getContext('2d'),W=632,H=120,mx=k.mx||(k.mx=Math.max(...c[0].map((v,q)=>v+c[1][q]+c[2][q]))),x=q=>q/d.last*W,y=v=>H-v/mx*(H-6);g.clearRect(0,0,W,H);let base=new Float32Array(d.last+1);
  for(const j of [2,1,0]){g.beginPath();for(let q=0;q<=d.last;q++)g.lineTo(x(q),y(base[q]+c[j][q]));for(let q=d.last;q>=0;q--)g.lineTo(x(q),y(base[q]));g.closePath();g.fillStyle=HCOL[j];g.globalAlpha=.28;g.fill();g.save();g.beginPath();g.rect(0,0,x(k.y),H);g.clip();g.beginPath();for(let q=0;q<=d.last;q++)g.lineTo(x(q),y(base[q]+c[j][q]));for(let q=d.last;q>=0;q--)g.lineTo(x(q),y(base[q]));g.closePath();g.globalAlpha=.95;g.fill();g.restore();for(let q=0;q<=d.last;q++)base[q]+=c[j][q]}
  g.globalAlpha=1;g.fillStyle='#fff';g.fillRect(x(k.y)-1,0,2,H)}
document.addEventListener('input',e=>{if(e.target.id==='hsYr'&&G?.kess?.hist){G.kess.y=+e.target.value;CLK.play=false;G.kess.hud=0}});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='btnHist')whenGlobe(()=>histStart());else if(b.id==='hsExit')kessEnd();else if(b.id==='hsPlay'){const k=G.kess;if(k.y>=k.y1){k.y=9;CLK.play=true}else CLK.play=!CLK.play}});
