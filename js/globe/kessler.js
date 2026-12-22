'use strict';
/* Zincirleme çarpışma (Kessler) modeli. DOM'a dokunmaz.
   LEO 200–2000 km arası 50 km'lik 36 dilime bölünür; her dilimde dört tür nesne izlenir:
     A: aktif uydu (manevra yapabilir), I: terk edilmiş bütün gövde (ölü uydu, roket), D: ≥10 cm parça, L: 1–10 cm parça (izlenemez, öldürücü).
   D ve L, A/M'ye göre üçer alt gruba ayrılır; alt dilime iniş hızı breakup.js'teki atmosferle aynıdır.
   Çarpışma hızı: N₁·N₂·σ·v/V (v = 10 km/s). Katastrofik çarpışmanın parçaları NASA modeliyle üretilir ve çevre dilimlere dağılır.
   Parça dağılım çekirdeği sbmCloud() örneğinden bir kez çıkarılır; yani bu model ile 3B simülasyon aynı fiziği kullanır.

   Başlangıç: A ve bilinen parça bulutları CelesTrak verisinden. Terk edilmiş gövdeler ve kalan parçalar CelesTrak'in ücretsiz
   gruplarında yoktur; toplamları J. McDowell'ın kataloğundan (26 Kasım 2026: LEO'da 2.951 terk edilmiş gövde, 9.198 parça),
   irtifaya dağılımları bilinen kümelerden (≈ 780, 850, 980, 1.450 km) alınan bir varsayımdır. */

/* cal: çarpışma hızı ayarı. IADC'nin altı modelli 2013 çalışmasının koşullarında (200 yıl, %90 uyum, patlama yok) katastrofik
   çarpışma aralığı orada 5–9 yıl çıkar; ayarsız model 4,8 yıl verdiği için hız bu katsayıyla düşürüldü. */
const KS={h0:200,dh:50,n:36,v:10,rI:1.7,rA:1.5,mI:900,mA:400,derelict:2951,debris:9198,lifeA:6,exD:100,exL:4000,cal:.7,F:140} /* F: güneş akısının uzun dönem ortalaması; onlarca yıllık hesapta görev yıllarının tahmini kullanılmaz */;
const ksH=i=>KS.h0+(i+.5)*KS.dh,ksI=h=>clamp(Math.floor((h-KS.h0)/KS.dh),0,KS.n-1);
let KVOL=null,KKER=null;
const ksVol=()=>KVOL||(KVOL=Array.from({length:KS.n},(_,i)=>shellVol(ksH(i),KS.dh)));
/* Parça çekirdeği: [D,L] × 3 A/M grubu × irtifa farkı (−10…+20 dilim); ayrıca grubun A/M'si ve katastrofik vurabilecek pay */
function ksKernel(){
  if(KKER)return KKER;const r=RE+800,v=Math.sqrt(MU/r),one=(lo,hi,n)=>{
    const P={m1:900,m2:900,vr:10,cat:true,N10:n},C=sbmCloud(P,{p0:[r,0,0],vA:[0,v,0],vB:[0,v*.4,v*.9165],La:3,Lb:3,F:140,seed:77,N:n,cap:n,lo,hi,fast:true});
    const ord=[...C.am.keys()].sort((a,b)=>C.am[a]-C.am[b]),B=[0,1,2].map(()=>({k:new Float64Array(31),am:0,w:1/3,cat:0}));
    ord.forEach((i,q)=>{const b=B[Math.min(2,Math.floor(q/n*3))];if(C.per[i]>150&&C.apo[i]<6000){const o=new Float64Array(31);addResid(C.per[i],C.apo[i],1,800-10.5*KS.dh,KS.dh,o);for(let j=0;j<31;j++)b.k[j]+=o[j]/(n/3)}b.am+=Math.log(C.am[i])/(n/3);if(sbmArea(C.lc[i])/C.am[i]>KS.mI*4e4/(.5*(KS.v*1e3)**2))b.cat+=1/(n/3)});
    B.forEach(b=>b.am=Math.exp(b.am));return B};
  return KKER={D:one(.1,1,900),L:one(.01,.1,900)}}
const ksRate=(i,am,F)=>{const h=ksH(i);return dragTab().g[clamp(Math.round((h-160)/10),0,184)]*am/SBM_AM0*solarFactor(F,h)/KS.dh}; // dilimi boşaltma hızı (1/yıl)

/* ---------- başlangıç nüfusu ---------- */
let KPOP=null,KPOPv=-1;
function ksPop(){
  const tv=typeof tleV==='undefined'?0:tleV;if(KPOP&&KPOPv===tv)return KPOP;const n=KS.n,z=()=>new Float64Array(n),A=z(),D=z(),real=typeof TLE!=='undefined'&&TLE&&TLE.objs.length>3000;
  if(real)TLE.objs.forEach(o=>{if(o.cls==='d')addResid(o.per,Math.max(o.apo,o.per),1,KS.h0,KS.dh,D);else A[ksI(o.alt)]++});
  else [[470,10800,30],[355,1900,40],[600,1500,60],[780,200,60],[1070,250,30],[1185,850,35]].forEach(([m,q,s])=>ksSpread(A,m,s,q));
  const I=z();[[480,.11,90],[620,.14,60],[780,.18,45],[850,.18,40],[980,.25,45],[1450,.1,60],[1150,.04,180]].forEach(([m,w,s])=>ksSpread(I,m,s,w*KS.derelict));
  const have=D.reduce((a,b)=>a+b,0),rest=Math.max(0,KS.debris-have);[[500,.03,70],[700,.15,80],[800,.3,60],[880,.17,70],[980,.2,70],[1450,.1,90],[1200,.05,200]].forEach(([m,w,s])=>ksSpread(D,m,s,w*rest));
  KPOPv=tv;return KPOP={A,I,D,real}}
function ksSpread(a,m,s,q){let t=0;const w=a.map((_,i)=>{const g=Math.exp(-.5*((ksH(i)-m)/s)**2);t+=g;return g});w.forEach((g,i)=>a[i]+=q*g/t)}
const ksLD=()=>sbmN(1,.01)/sbmN(1,.1)-1; // 10 cm üstü her parçaya karşılık 1–10 cm parça sayısı (NASA boyut yasası)
// Yörüngede bekleyen parçaların A/M karışımı: hızlı düşenler çoktan düştüğü için yavaşlar ağır basar
function ksState(F){
  const P=ksPop(),K=ksKernel(),s={A:P.A.slice(),I:P.I.slice(),D:[],L:[]},ratio=ksLD();
  for(const [key,q] of [['D',1],['L',ratio]]){const w=K[key].map(b=>P.D.map((_,i)=>b.w/(ksRate(i,b.am,F)+1/40)));s[key]=K[key].map((b,j)=>P.D.map((v,i)=>{const t=w[0][i]+w[1][i]+w[2][i];
    return v*(key==='L'?q*Math.min(1,t/(1/(ksRate(i,K.D[0].am,F)+1/40))):q)*w[j][i]/t}))}
  return s}

/* ---------- zincirleme katsayısı ----------
   R(h): h irtifasındaki bir katastrofik çarpışmanın parçalarının, düşene kadar (en çok 200 yıl) yol açması beklenen yeni katastrofik çarpışma sayısı.
   1'in üstünde her çarpışma kendinden fazlasını doğurur: nüfus yeni fırlatma olmasa da büyür. */
let KCAS=null;
function ksCascade(){
  const f=KS.F,key=typeof tleV==='undefined'?0:tleV;if(KCAS&&KCAS.key===key)return KCAS;
  const P=ksPop(),K=ksKernel(),V=ksVol(),n=KS.n,sI=Math.PI*((KS.rI+.1)/1000)**2,sA=Math.PI*((KS.rA+.1)/1000)**2*.02,R=new Float64Array(n),nD=sbmN(KS.mI+300,.1);
  K.D.forEach(b=>{const v=new Float64Array(n);for(let i=0;i<n;i++){const c=b.cat*KS.cal*KS.v*YR/V[i]*(P.I[i]*sI+P.A[i]*sA),d=ksRate(i,b.am,f),t=d+1/200;v[i]=(c+(i?d*v[i-1]:0))/t}
    for(let i=0;i<n;i++)for(let j=0;j<31;j++){const q=i+j-10;if(q>=0&&q<n)R[i]+=nD*b.w*b.k[j]*v[q]}});
  const s=ksState(f),L=new Float64Array(n),D=new Float64Array(n);for(let i=0;i<n;i++){L[i]=(s.L[0][i]+s.L[1][i]+s.L[2][i])/V[i];D[i]=(s.D[0][i]+s.D[1][i]+s.D[2][i]+s.I[i])/V[i]}
  return KCAS={key,R,L,D}}
const ksAt=(a,h)=>{const x=clamp((h-KS.h0)/KS.dh-.5,0,KS.n-1.001),i=Math.floor(x),t=x-i;return a[i]*(1-t)+a[i+1]*t};
// compute() içinden çağrılır: zincirleme riskinin 0–100 puanı ve dayandığı sayılar
function cascadeRisk(h,mass,count,life,s){
  const C=ksCascade(),R=ksAt(C.R,h),Ar=Math.PI*(colSize(mass)/2000)**2,k=KS.v*YR*Ar*count*life,p1=1-Math.exp(-(ksAt(C.L,h)+ksAt(C.D,h))*k),p10=1-Math.exp(-ksAt(C.D,h)*k);
  const raw=8+42*Math.min(1,R)+15*clamp(R-1,0,1)+30*clamp((Math.log10(Math.max(p1,1e-9))+4)/4,0,1);
  return {R,p1,p10,s:raw*(s.deorbit?.92:1.06)*(s.passivation?.94:1.03)*(s.trackable?.97:1)}}

/* ---------- ileriye dönük simülasyon ----------
   o: {years, F, pmd (0–1), adr (yılda kaldırılan gövde), launch (true: filo yenilenir), grow (yıllık aktif artışı), expl (yılda patlama), extra ({D:[3],L:[3]}), runs, seed}
   runs = 0: beklenen değer (tek, gürültüsüz). runs > 0: Monte Carlo; çarpışmalar Poisson dağılımıyla gerçekleşir. */
const ksPois=(l,r)=>{if(l<=0)return 0;if(l>30)return Math.max(0,Math.round(l+Math.sqrt(l)*sbmGauss(r)));const e=Math.exp(-l);let k=0,p=r();while(p>e){k++;p*=r()}return k};
function ksRun(o){
  const n=KS.n,Y=o.years||100,F=o.F||KS.F,K=ksKernel(),V=ksVol(),dt=.5,S0=ksState(F),runs=o.runs||0,I0=S0.I.reduce((a,b)=>a+b,0)||1,M=Math.max(1,runs),pmd=o.pmd??.9,grow=o.grow||0,expl=o.expl??4,adr=o.adr||0;
  if(o.extra)for(const k of ['D','L'])S0[k].forEach((a,b)=>{for(let i=0;i<n;i++)a[i]+=o.extra[k][b][i]});
  const rd=K.D.map(b=>Array.from({length:n},(_,i)=>ksRate(i,b.am,F)*dt)),rl=K.L.map(b=>Array.from({length:n},(_,i)=>ksRate(i,b.am,F)*dt)),ri=Array.from({length:n},(_,i)=>ksRate(i,SBM_AM0*.8,F)*dt);
  const c=V.map(v=>KS.cal*KS.v*YR*dt*Math.PI*1e-6/v),sII=(2*KS.rI)**2/2,sAI=(KS.rI+KS.rA)**2*.02,sID=(KS.rI+.1)**2,sAD=(KS.rA+.1)**2*.02,sAL=KS.rA**2,sAA=(2*KS.rA)**2/2*.02;
  const fII=sbmN(2*KS.mI,.1),fAI=sbmN(KS.mI+KS.mA,.1),fI=sbmN(KS.mI,.1),fA=sbmN(KS.mA,.1),LD=ksLD();
  const out=[];for(let m=0;m<M;m++)out.push({D:new Float64Array(Y+1),L:new Float64Array(Y+1),I:new Float64Array(Y+1),A:new Float64Array(Y+1),col:new Float64Array(Y+1),lost:new Float64Array(Y+1),sh:null,ev:[]});
  const heat=Array.from({length:Y+1},()=>new Float64Array(n)),heatL=Array.from({length:Y+1},()=>new Float64Array(n)),where=new Float64Array(n);
  for(let m=0;m<M;m++){
    const r=runs?mulberry((o.seed||1)*7919+m*104729):null,s={A:S0.A.slice(),I:S0.I.slice(),D:S0.D.map(a=>a.slice()),L:S0.L.map(a=>a.slice())},O=out[m];O.sh=[];let col=0,lost=0;
    const put=(i,nD,nL)=>{for(let b=0;b<3;b++){const kd=K.D[b].k,kl=K.L[b].k,wd=nD*K.D[b].w,wl=nL*K.L[b].w,D=s.D[b],Lb=s.L[b];for(let j=0;j<31;j++){const q=i+j-10;if(q<0||q>=n)continue;D[q]+=wd*kd[j];Lb[q]+=wl*kl[j]}}};
    const log=y=>{let d=0,l=0,I=0,A=0;const row=new Float32Array(n);for(let i=0;i<n;i++){const di=s.D[0][i]+s.D[1][i]+s.D[2][i],li=s.L[0][i]+s.L[1][i]+s.L[2][i];row[i]=di;heat[y][i]+=di/M;heatL[y][i]+=li/M;d+=di;l+=li;I+=s.I[i];A+=s.A[i]}O.D[y]=d;O.L[y]=l;O.I[y]=I;O.A[y]=A;O.col[y]=col;O.lost[y]=lost;O.sh.push(row)};log(0);
    const num=l=>r?ksPois(l,r):l;
    for(let k=1;k<=Y/dt;k++){
      // sürüklenme: üstten alta, örtük şema (her adım boyu için kararlı)
      for(const [arr,rt] of [[s.I,ri],...s.D.map((a,b)=>[a,rd[b]]),...s.L.map((a,b)=>[a,rl[b]])]){let inn=0;for(let i=n-1;i>=0;i--){const v=(arr[i]+inn)/(1+rt[i]);inn=v*rt[i];arr[i]=v}}
      let totI=0;for(let i=0;i<n;i++)totI+=s.I[i];const exr=expl*dt*Math.min(2,totI/I0); // patlama sayısı bekleyen gövdelerle orantılı
      for(let i=0;i<n;i++){
        const A=s.A[i],I=s.I[i],cD=s.D[0][i]*K.D[0].cat+s.D[1][i]*K.D[1].cat+s.D[2][i]*K.D[2].cat,L=s.L[0][i]+s.L[1][i]+s.L[2][i],q=c[i];
        const a=num(q*I*I*sII),b=num(q*A*(I*sAI+A*sAA)),d=num(q*I*cD*sID),e=num(q*A*cD*sAD),t=a+b+d+e,x=num(q*A*L*sAL);
        if(t>0){col+=t;where[i]+=t/M;const nD=a*fII+b*fAI+d*fI+e*fA;put(i,nD,nD*LD);s.I[i]=Math.max(0,s.I[i]-2*a-b-d);if(!o.launch)s.A[i]=Math.max(0,s.A[i]-b-e);if(r)O.ev.push([k*dt,i,t])}
        if(x>0){lost+=x;s.I[i]+=Math.min(s.A[i],x);if(!o.launch)s.A[i]=Math.max(0,s.A[i]-x)}
        const ex=num(totI?exr*I/totI:0);if(ex>0)put(i,ex*KS.exD,ex*KS.exL);
        // görev sonu: uyanlar indirilir, uymayanlar terk edilmiş gövdeye dönüşür
        const ret=s.A[i]*dt/KS.lifeA;s.I[i]+=ret*(1-pmd);if(o.launch)s.A[i]*=1+grow*dt;else s.A[i]-=ret}
      if(adr){let left=adr*dt;while(left>1e-6){let best=-1,bv=0;for(let i=0;i<n;i++){const v=s.I[i]/V[i]*(1+i*.02);if(s.I[i]>=.2&&i>=8&&v>bv){bv=v;best=i}}if(best<0)break;const g=Math.min(left,s.I[best],.5);s.I[best]-=g;left-=g}}
      if(k%(1/dt)===0)log(k*dt)}}
  const st=(key,y)=>{const a=out.map(q=>q[key][y]).sort((p,q)=>p-q);return [a.reduce((p,q)=>p+q,0)/M,a[Math.floor(M*.1)],a[Math.min(M-1,Math.floor(M*.9))]]},ser=key=>Array.from({length:Y+1},(_,y)=>st(key,y));
  const med=out.map((q,i)=>[q.col[Y],i]).sort((a,b)=>a[0]-b[0])[Math.floor(M/2)][1];
  return {Y,D:ser('D'),L:ser('L'),I:ser('I'),A:ser('A'),col:ser('col'),lost:ser('lost'),heat,heatL,where,sample:out[med]}}

/* Tek bir çarpışma bulutu (sbmCloud) → model grupları */
function ksExtra(P,C){
  const K=ksKernel(),n=KS.n,D=[0,1,2].map(()=>new Float64Array(n)),L=[0,1,2].map(()=>new Float64Array(n)),c1=Math.sqrt(K.D[0].am*K.D[1].am),c2=Math.sqrt(K.D[1].am*K.D[2].am);
  for(let i=0;i<C.n;i++)if(C.per[i]>120&&C.T[i])addResid(C.per[i],C.apo[i],C.w,KS.h0,KS.dh,D[C.am[i]<c1?0:C.am[i]<c2?1:2]);
  const i0=ksI(P.h),nL=P.N1-P.N10;K.L.forEach((b,j)=>{for(let q=0;q<31;q++){const i=i0+q-10;if(i>=0&&i<n)L[j][i]+=nL*b.w*b.k[q]}});
  return {D,L}}
/* Örnek çarpışmanın zinciri: aynı koşullarda çarpışmalı ve çarpışmasız iki beklenen değer koşusunun farkı */
function ksChain(R,P,C,o={}){
  const Y=o.years||100,base={years:Y,launch:true,pmd:.9,...o,runs:0},a=ksRun(base),b=ksRun({...base,extra:ksExtra(P,C)}),i=ksI(R.h),V=ksVol()[i],Ar=Math.PI*(colSize(R.mass)/2000)**2,k=KS.v*YR*Ar*R.count/V;
  const own=Array.from({length:Y+1},(_,y)=>[1-Math.exp(-k*(a.heat[y][i]+a.heatL[y][i])),1-Math.exp(-k*(b.heat[y][i]+b.heatL[y][i]))]); // yıllık filo isabet olasılığı (≥1 cm)
  const d10=(y,j)=>b.heat[y][j]-a.heat[y][j],d1=(y,j)=>d10(y,j)+b.heatL[y][j]-a.heatL[y][j],mid=(f,y,j)=>Math.max(0,(f(y,j)+f(y+1,j))/2); // çarpışmanın eklediği parça sayısı, yıl ortalaması
  let hx=0,hx10=0;for(let y=0;y<Math.min(Y,R.life);y++){hx+=k*mid(d1,y,i);hx10+=k*mid(d10,y,i)}
  const add=Array.from({length:KS.n},(_,j)=>{let s=0;for(let y=0;y<5;y++)s+=mid(d1,y,j);return s}); // ilk 5 yılın parça·yıl toplamı, dilim dilim
  return {a,b,own,add,hit1:1-Math.exp(-k*mid(d1,0,i)),dCol:y=>b.col[Math.min(Y,y)][0]-a.col[Math.min(Y,y)][0],dLost:y=>b.lost[Math.min(Y,y)][0]-a.lost[Math.min(Y,y)][0],pOwn:1-Math.exp(-Math.max(0,hx)),pOwn10:1-Math.exp(-Math.max(0,hx10))}}
const KSC={ // senaryolar
  now:{launch:true,pmd:.9,adr:0,expl:4},stop:{launch:false,pmd:.9,adr:0,expl:4},good:{launch:true,pmd:.99,adr:10,expl:1}};
