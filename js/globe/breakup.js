'use strict';
/* NASA standart kırılma modeli (SBM, EVOLVE 4.0) ve enkaz bulutunun uzun dönem evrimi. DOM'a dokunmaz.
   Kaynak: Johnson, Krisko, Liou, Anz-Meador, "NASA's new breakup model of EVOLVE 4.0", Adv. Space Res. 28(9), 2001;
   katsayılar ESA'nın açık kaynak uygulamasıyla (github.com/esa/NASA-breakup-model-cpp) karşılaştırılmıştır.
   Zincir: boyut Lc (güç yasası, −1,71) → alan/kütle A/M (iki tepeli lognormal) → alan ve kütle → Δv (A/M'ye bağlı lognormal)
   → yörünge elemanları → sürüklenmeyle ömür. Hafif, yassı parçalar (folyo, panel kırığı) hem daha hızlı saçılır hem daha çabuk düşer.
   Ömür: daire dışı yörüngede sürükleme King-Hele yaklaşımıyla yörünge boyunca ortalanır; yoğunluk profili sitenin
   decayYears() tablosundan türetilir, böylece uydu ömrü ve parça ömrü aynı atmosferi kullanır. */

const SBM_AM0=.013; // decayYears() tablosunun temsil ettiği tipik uydunun A/M değeri (m²/kg)
const lerpC=(x,a,b,ya,yb,f)=>x<=a?ya:x>=b?yb:f(x);
// λ = log10(Lc[m]); Lc > 11 cm için χ = log10(A/M) dağılımının parametreleri: karışım ağırlığı, ortalamalar, sapmalar
const sbmPar=(l,rb)=>rb?{a:lerpC(l,-1.4,0,1,.5,x=>1-.3571*(x+1.4)),m1:lerpC(l,-.5,0,-.45,-.9,x=>-.45-.9*(x+.5)),s1:.55,m2:-.9,s2:lerpC(l,-1,.1,.28,.1,x=>.28-.1636*(x+1))}
  :{a:lerpC(l,-1.95,.55,0,1,x=>.3+.4*(x+1.2)),m1:lerpC(l,-1.1,0,-.6,-.95,x=>-.6-.318*(x+1.1)),s1:lerpC(l,-1.3,-.3,.1,.3,x=>.1+.2*(x+1.3)),m2:lerpC(l,-.7,-.1,-1.2,-2,x=>-1.2-1.333*(x+.7)),s2:lerpC(l,-.5,-.3,.5,.3,x=>.5-(x+.5))};
const sbmGauss=r=>{let u=0;while(!u)u=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*r())};
function sbmChi(Lc,rb,r){ // bir parçanın χ değerini örnekle
  const l=Math.log10(Lc),big=()=>{const p=sbmPar(l,rb);return r()<p.a?p.m1+p.s1*sbmGauss(r):p.m2+p.s2*sbmGauss(r)},
    soc=()=>lerpC(l,-1.75,-1.25,-.3,-1,x=>-.3-1.4*(x+1.75))+(l<=-3.5?.2:.2+.1333*(l+3.5))*sbmGauss(r);
  if(Lc>=.11)return big();if(Lc<=.08)return soc();return r()<(Lc-.08)/.03?big():soc()} // 8–11 cm arası geçiş
const sbmArea=Lc=>Lc<.00167?.540424*Lc*Lc:.556945*Math.pow(Lc,2.0047077); // ortalama kesit (m²)
const sbmN=(Me,Lc)=>.1*Math.pow(Me,.75)*Math.pow(Lc,-1.71); // Lc'den büyük parça sayısı
const sbmLc=(u,lo,hi)=>{const a=Math.pow(lo,-1.71),b=Math.pow(hi,-1.71);return Math.pow(a-u*(a-b),-1/1.71)}; // güç yasasının tersi

/* ---------- sürüklenme ömrü ---------- */
let DRG=null;
function dragTab(){ // dairesel yörüngede km/yıl alçalma hızı ve ölçek yüksekliği (160–2000 km, 10 km adım)
  if(DRG)return DRG;const g=[],H=[],ln=h=>Math.log(decayYears(h)),L0=160,n=185;
  for(let i=0;i<n;i++){const h=L0+i*10,a=Math.max(160,h-40),b=Math.min(2000,h+40),sl=(ln(b)-ln(a))/(b-a),lm=(ln(a)+ln(Math.min(2000,h))+ln(b))/3;g.push(1/(Math.exp(lm)*sl))}
  for(let i=0;i<n;i++){const a=Math.max(0,i-6),b=Math.min(n-1,i+6);H.push(clamp((b-a)*10/Math.max(1e-6,Math.log(g[a]/g[b])),18,320))}
  return DRG={g,H,at(h){const x=clamp((h-L0)/10,0,n-1.001),i=Math.floor(x),t=x-i;return [g[i]*Math.pow(g[i+1]/g[i],t),H[i]+(H[i+1]-H[i])*t]}}}
// e^−z·I0(z) ve e^−z·I1(z) (Abramowitz & Stegun 9.8)
const bes0=z=>{if(z<3.75){const t=(z/3.75)**2;return Math.exp(-z)*(1+t*(3.5156229+t*(3.0899424+t*(1.2067492+t*(.2659732+t*(.0360768+t*.0045813))))))}const t=3.75/z;return (.39894228+t*(.01328592+t*(.00225319+t*(-.00157565+t*(.00916281+t*(-.02057706+t*(.02635537+t*(-.01647633+t*.00392377))))))))/Math.sqrt(z)};
const bes1=z=>{if(z<3.75){const t=(z/3.75)**2;return Math.exp(-z)*z*(.5+t*(.87890594+t*(.51498869+t*(.15084934+t*(.02658733+t*(.00301532+t*.00032411))))))}const t=3.75/z;return (.39894228+t*(-.03988024+t*(-.00362018+t*(.00163801+t*(-.01031555+t*(.02282967+t*(-.02895312+t*(.01787654-t*.00420059))))))))/Math.sqrt(z)};
/* Yerberi/yeröte evrimi. F sayı ya da t (yıl) → akı işlevi olabilir; işlevse adım, akının değişimini görecek kadar kısa tutulur. tEnd verilirse o andaki [yerberi, yeröte] (ya da düştüyse null), verilmezse ömür (yıl) döner. */
function dragLife(per,apo,am,F=140,tEnd=0,tMax=300){
  const D=dragTab(),k=am/SBM_AM0,fn=typeof F==='function',fe=fn?F.end:0;let t=0;
  for(let i=0;i<(fn?1400:900);i++){
    if(per<140)return tEnd?null:t;
    const a=RE+(per+apo)/2,e=Math.max(0,(apo-per)/2/a),[g0,H]=D.at(per),g=g0*k*solarFactor(fn?F(t):F,Math.max(160,per)),z=a*e/H,i0=bes0(z),i1=bes1(z);
    const va=g*(i0+i1),vp=g*(i0-i1); // km/yıl
    let dt=Math.min((.07*(apo-per)+5)/va,.12*H/Math.max(vp,1e-12));if(fn&&t<fe)dt=Math.min(dt,t<2?1/12:.25);
    if(tEnd&&t+dt>=tEnd){dt=tEnd-t;return [per-vp*dt,Math.max(per-vp*dt,apo-va*dt)]}
    if(t+dt>tMax&&!tEnd)return tMax;
    t+=dt;per-=vp*dt;apo-=va*dt;if(apo<per)apo=per}
  return tEnd?[per,apo]:t}

/* ---------- parça bulutu ----------
   P: {m1,m2,vr,cat,N10}; o: {p0, vA, vB (km, km/s), rbA, rbB, La, Lb (gövde boyutu, m), F, seed, cap, N, lo, hi (boyut aralığı, m); F: sabit akı ya da zaman işlevi, fast (ömür hesaplanmaz)}
   Dönen el dizisi conj.js → coe()/kep() biçimindedir (parça başına 10 eleman). */
const SBM_CAP=2500;
function sbmCloud(P,o){
  const r=mulberry(o.seed||4242),n=clamp(Math.round(o.N||P.N10),30,o.cap||SBM_CAP),C={n,w:(o.N||P.N10)/n,lc:new Float32Array(n),am:new Float32Array(n),ms:new Float32Array(n),dv:new Float32Array(n),par:new Uint8Array(n),el:new Float64Array(n*10),per:new Float32Array(n),apo:new Float32Array(n),T:new Float32Array(n),life:new Float32Array(n),F:o.F};
  // Katastrofik: iki gövde de M^0,75 oranında parça üretir. Değilse küçük gövde dağılır, büyük gövdeden krater kırıkları kopar.
  const qA=P.m1**.75,qB=P.m2**.75,sA=P.cat?qA/(qA+qB):P.m1<P.m2?.7:.3;
  for(let i=0;i<n;i++){
    const B=r()>=sA,rb=B?o.rbB:o.rbA,L=Math.max(.15,B?o.Lb:o.La),Lc=sbmLc(r(),o.lo||.1,o.hi||Math.max(.2,L)),chi=clamp(sbmChi(Lc,rb,r),-3,1.2),am=10**chi;
    let dv=10**(.9*chi+2.9+.4*sbmGauss(r))/1000;dv=Math.min(dv,P.vr*.9); // km/s; parça, çarpışma hızından hızlı saçılamaz
    const z=r()*2-1,ph=r()*2*Math.PI,s=Math.sqrt(1-z*z),v0=B?o.vB:o.vA,v=[v0[0]+dv*s*Math.cos(ph),v0[1]+dv*s*Math.sin(ph),v0[2]+dv*z];
    coe(o.p0,v,C.el,i*10);const a=C.el[i*10],e=C.el[i*10+1];
    C.lc[i]=Lc;C.am[i]=am;C.ms[i]=sbmArea(Lc)/am;C.dv[i]=dv;C.par[i]=B?1:0;
    const bound=a>0&&e<1;C.per[i]=bound?a*(1-e)-RE:-1e4;C.apo[i]=bound?Math.min(5e4,a*(1+e)-RE):0;C.T[i]=bound?2*Math.PI*Math.sqrt(a**3/MU)/60:0;
    C.life[i]=bound&&!o.fast?(C.per[i]<140?0:dragLife(C.per[i],C.apo[i],am,o.F)):0}
  // Rastgele çekilen kütlelerin toplamı iki gövdenin kütlesini aşarsa ortak çarpanla düşürülür (kütle korunumu).
  const tot=C.ms.reduce((a,x)=>a+x,0)*C.w,lim=P.m1+P.m2;if(tot>lim)for(let i=0;i<n;i++)C.ms[i]*=lim/tot;
  return C}

/* ---------- bulutun ölçüleri ---------- */
const alive=(C,y,par)=>{let k=0,t=0;for(let i=0;i<C.n;i++){if(par!=null&&C.par[i]!==par)continue;t++;if(C.life[i]>y)k++}return t?k/t:0}; // y yıl sonra yörüngede kalan oran
// Bir yörüngenin her irtifa diliminde geçirdiği zaman oranı: t(r) = (E − e·sinE)/π
function addResid(per,apo,w,H0,dh,out){const a=RE+(per+apo)/2,e=(apo-per)/2/a,n=out.length,f=r=>{if(r<=RE+per)return 0;if(r>=RE+apo)return 1;const E=Math.acos(clamp((1-r/a)/e,-1,1));return (E-e*Math.sin(E))/Math.PI};
  if(apo-per<.5){const i=Math.floor(((per+apo)/2-H0)/dh);if(i>=0&&i<n)out[i]+=w;return}
  const i0=clamp(Math.floor((per-H0)/dh),0,n),i1=clamp(Math.ceil((apo-H0)/dh),0,n);let p=f(RE+H0+i0*dh);for(let i=i0;i<i1;i++){const q=f(RE+H0+(i+1)*dh);out[i]+=w*(q-p);p=q}}
function cloudShells(C,yr,H0,dh,n){const o=new Float64Array(n);for(let i=0;i<C.n;i++){if(C.life[i]<=yr)continue;let p=C.per[i],a=C.apo[i];if(yr>0){const q=dragLife(p,a,C.am[i],C.F,yr);if(!q)continue;[p,a]=q}if(p<100)continue;addResid(p,a,C.w,H0,dh,o)}return o}
function popShells(H0,dh,n){if(typeof TLE==='undefined'||!TLE||!TLE.objs.length)return null;const o=new Float64Array(n);TLE.objs.forEach(q=>addResid(q.per,Math.max(q.apo,q.per),1,H0,dh,o));return o}
const shellVol=(h,dh)=>4/3*Math.PI*((RE+h+dh/2)**3-(RE+h-dh/2)**3); // km³
