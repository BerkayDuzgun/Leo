'use strict';
/* Çarpışma sonrası enkaz çözümlemesi: NASA modelinden üretilen bulutun grafikleri ve özet sayıları.
   Grafikler raporlarla aynı çizim listesi biçimindedir ({w,h,it}); ekranda SVG, PDF ve sunumda vektör olarak çizilir. */

const AN={ev:'',t:0};
const serC=th=>th===TH_DARK?['#e8663c','#4a8fd8']:['#e4572e','#2f6fbd']; // [birinci gövde, ikinci gövde]
const anNames=P=>[P.ev?evN(P.ev.a.n):S.m.name||L('Uydunuz','Your satellite'),P.ob.n];
const anLegend=(it,P,x,th,y=9)=>anNames(P).forEach((n,i)=>{n=String(n).slice(0,22);it.push(['c',x+3,y-3,3,{f:serC(th)[i]}],['t',x+10,y,n,{z:8,c:th.ink}]);x+=twApprox(n,8)+30});

function chGabbard(P,C,W,th=TH_LIGHT,H=220){ // her parça iki nokta: yerberi ve yeröte, periyoda göre
  const col=serC(th),it=[],L0=40,R0=W-8,T0=20,B0=H-30,idx=[];for(let i=0;i<C.n;i++)if(C.T[i]&&C.per[i]>0&&C.apo[i]<4000)idx.push(i);if(!idx.length)return null;
  const ts=idx.map(i=>C.T[i]).sort((a,b)=>a-b),t0=ts[Math.floor(ts.length*.01)],t1=ts[Math.floor(ts.length*.985)],top=Math.min(3000,Math.max(1000,idx.map(i=>C.apo[i]).sort((a,b)=>a-b)[Math.floor(idx.length*.98)])),x=t=>L0+(t-t0)/(t1-t0||1)*(R0-L0),y=h=>B0-h/top*(B0-T0);
  niceTicks(0,top,5).forEach(v=>it.push(['l',L0,y(v),R0,y(v),{s:th.grid,lw:.6}],['t',L0-5,y(v)+3,fmt(v,0),{z:8,c:th.muted,a:'r'}]));niceTicks(t0,t1,5).forEach(v=>it.push(['t',x(v),B0+12,fmt(v,0),{z:8,c:th.muted,a:'c'}]));
  const st=Math.max(1,Math.ceil(idx.length/700));for(let k=0;k<idx.length;k+=st){const i=idx[k];if(C.T[i]<t0||C.T[i]>t1||C.apo[i]>top)continue;const X=x(C.T[i]),f=col[C.par[i]];it.push(['c',X,y(C.apo[i]),1.5,{f}],['c',X,y(C.per[i]),1.5,{f}])}
  it.push(['l',L0,y(P.h),R0,y(P.h),{s:th.ink,lw:.8,d:[4,3]}],['t',R0,y(P.h)-4,L(`çarpışma ${fmt(P.h,0)} km`,`impact ${fmt(P.h,0)} km`),{z:8,c:th.ink,a:'r'}],['t',(L0+R0)/2,H-5,L('Periyot (dk)','Period (min)'),{z:8,c:th.muted,a:'c'}],['t',W-8,9,'km',{z:8,c:th.muted,a:'r'}]);
  anLegend(it,P,L0,th);return {w:W,h:H,it}}

function chRemain(P,C,W,th=TH_LIGHT,H=220){ // yörüngede kalan parça oranı
  const col=serC(th),it=[],L0=34,R0=W-12,T0=20,B0=H-30,life=[...C.life].sort((a,b)=>a-b),p90=life[Math.floor(life.length*.85)],X1=p90<.4?.5:p90<2?2:p90<8?10:25,x=t=>L0+t/X1*(R0-L0),y=v=>B0-v*(B0-T0);
  for(let v=0;v<=1.001;v+=.25)it.push(['l',L0,y(v),R0,y(v),{s:th.grid,lw:.6}],['t',L0-5,y(v)+3,fmt(v*100,0),{z:8,c:th.muted,a:'r'}]);niceTicks(0,X1,5).forEach(v=>it.push(['t',x(v),B0+12,X1<1?fmt(v*12,0):fmt(v,0),{z:8,c:th.muted,a:'c'}]));
  for(const p of [1,0]){const pts=[];for(let k=0;k<=60;k++){const t=k/60*X1;pts.push([x(t),y(alive(C,t,p))])}it.push(['pl',pts,{s:col[p],lw:2}])}
  const o=P.ev&&P.ev.obs.left;if(o&&o[0]<=X1){it.push(['c',x(o[0]),y(o[1]),4.2,{f:th.ink,s:th.bg,lw:2}],['t',x(o[0])+(o[0]>X1*.6?-9:9),y(o[1])-8,L(`gerçek: %${fmt(o[1]*100,0)}`,`observed: ${fmt(o[1]*100,0)}%`),{z:8.5,c:th.ink,b:1,a:o[0]>X1*.6?'r':'l'}])}
  it.push(['t',(L0+R0)/2,H-5,X1<1?L('Çarpışmadan sonra geçen ay','Months after impact'):L('Çarpışmadan sonra geçen yıl','Years after impact'),{z:8,c:th.muted,a:'c'}],['t',W-12,9,'%',{z:8,c:th.muted,a:'r'}]);anLegend(it,P,L0,th);return {w:W,h:H,it}}

function chDv(P,C,W,th=TH_LIGHT,H=200){ // hız dağılımı: logaritmik dilimlerde yığılmış sütun
  const col=serC(th),it=[],L0=34,R0=W-8,T0=20,B0=H-30,lo=.5,hi=3.7,n=20,b=[Array(n).fill(0),Array(n).fill(0)];for(let i=0;i<C.n;i++){const k=Math.floor((Math.log10(C.dv[i]*1000)-lo)/(hi-lo)*n);if(k>=0&&k<n)b[C.par[i]][k]+=C.w}
  const mx=Math.max(...b[0].map((v,i)=>v+b[1][i])),w=(R0-L0)/n,y=v=>B0-v/mx*(B0-T0);niceTicks(0,mx,4).forEach(v=>{if(v<=mx)it.push(['l',L0,y(v),R0,y(v),{s:th.grid,lw:.6}],['t',L0-5,y(v)+3,fmt(v,0),{z:8,c:th.muted,a:'r'}])});
  for(let k=0;k<n;k++){const a=b[0][k],c=b[1][k],x=L0+k*w+1,v0=10**(lo+k*(hi-lo)/n),v1=10**(lo+(k+1)*(hi-lo)/n),tt=`${fmt(v0,0)}–${fmt(v1,0)} m/s: ${fmt(a+c,0)} ${L('parça','fragments')}`;if(a)it.push(['r',x,y(a),w-2,B0-y(a),{f:col[0],tt}]);if(c)it.push(['r',x,y(a+c),w-2,Math.max(.5,y(a)-y(a+c)-(a?1:0)),{f:col[1],tt}])}
  for(const v of [10,100,1000])it.push(['t',L0+(Math.log10(v)-lo)/(hi-lo)*(R0-L0),B0+12,fmt(v,0),{z:8,c:th.muted,a:'c'}]);
  it.push(['l',L0,B0,R0,B0,{s:th.muted,lw:.8}],['t',(L0+R0)/2,H-5,L('Parçanın kazandığı hız Δv (m/s)','Velocity gained by the fragment Δv (m/s)'),{z:8,c:th.muted,a:'c'}]);anLegend(it,P,L0,th);return {w:W,h:H,it}}

function chSize(P,W,th=TH_LIGHT,H=200){ // Lc'den büyük parça sayısı, iki eksen de logaritmik
  const it=[],L0=46,R0=W-10,T0=14,B0=H-30,x0=-3,x1=0,nMax=sbmN(P.Me,.001),y1=Math.ceil(Math.log10(nMax)),x=l=>L0+(l-x0)/(x1-x0)*(R0-L0),y=v=>B0-v/y1*(B0-T0);
  for(let v=0;v<=y1;v++)it.push(['l',L0,y(v),R0,y(v),{s:th.grid,lw:.6}],['t',L0-5,y(v)+3,v<4?fmt(10**v,0):v<6?fmt(10**v/1000,0)+L(' bin','k'):fmt(10**v/1e6,0)+L(' mn','M'),{z:8,c:th.muted,a:'r'}]);
  it.push(['pl',[[x(-3),y(Math.log10(nMax))],[x(0),y(Math.max(0,Math.log10(sbmN(P.Me,1))))]],{s:serC(th)[0],lw:2}]);
  [[-3,'1 mm'],[-2,'1 cm'],[-1,'10 cm'],[0,'1 m']].forEach(([l,t])=>it.push(['t',x(l),B0+12,t,{z:8,c:th.muted,a:l===-3?'l':l===0?'r':'c'}]));
  [[-2,L('öldürücü','lethal')],[-1,L('izlenebilir','trackable')]].forEach(([l,t])=>{const N=sbmN(P.Me,10**l);it.push(['c',x(l),y(Math.log10(N)),4.2,{f:serC(th)[0],s:th.bg,lw:2}],['t',x(l)+8,y(Math.log10(N))-6,`${t}: ${fmt(N,0)}`,{z:8.5,c:th.ink,b:1}])});
  if(P.ev)it.push(['c',x(-1),y(Math.log10(P.ev.obs.N)),4.2,{f:th.ink,s:th.bg,lw:2}],['t',x(-1)-8,y(Math.log10(P.ev.obs.N))+(P.ev.obs.N>P.N10?-6:14),L(`kataloglanan: ${fmt(P.ev.obs.N,0)}`,`catalogued: ${fmt(P.ev.obs.N,0)}`),{z:8.5,c:th.ink,a:'r'}]);
  it.push(['t',(L0+R0)/2,H-5,L('Parça boyutu','Fragment size'),{z:8,c:th.muted,a:'c'}]);return {w:W,h:H,it}}

const SHH=[200,50,28]; // 200–1600 km, 50 km dilim
function chShells(P,C,W,th=TH_LIGHT,H=220){ // irtifa dilimlerinde bugünkü nesneler ve eklenen parçalar
  const [h0,dh,n]=SHH,pop=P.ev?null:popShells(h0,dh,n),now=cloudShells(C,.02,h0,dh,n),y5=cloudShells(C,5,h0,dh,n),it=[],L0=40,R0=W-8,T0=20,B0=H-30,w=(R0-L0)/n,mx=Math.max(...now,1)*1.08,y=v=>B0-Math.min(v,mx)/mx*(B0-T0),c=serC(th)[0];
  niceTicks(0,mx,4).forEach(v=>{if(v<=mx)it.push(['l',L0,y(v),R0,y(v),{s:th.grid,lw:.6}],['t',L0-5,y(v)+3,fmt(v,0),{z:8,c:th.muted,a:'r'}])});
  for(let i=0;i<n;i++){const tt=`${h0+i*dh}–${h0+(i+1)*dh} km · ${L('ilk hafta','first week')} ${fmt(now[i],0)} · ${L('5 yıl sonra','after 5 years')} ${fmt(y5[i],0)}${pop?` · ${L('bugünkü nesne','objects today')} ${fmt(pop[i],0)}`:''}`;if(now[i]>.3)it.push(['r',L0+i*w+1,y(now[i]),w-2,B0-y(now[i]),{f:c,o:.38,tt}]);if(y5[i]>.3)it.push(['r',L0+i*w+1,y(y5[i]),w-2,B0-y(y5[i]),{f:c,tt}])}
  for(let h=400;h<=1600;h+=400)it.push(['t',Math.min(R0-4,L0+(h-h0)/dh*w),B0+12,fmt(h,0),{z:8,c:th.muted,a:'c'}]);
  let x=L0;[[L('ilk hafta','first week'),.38],[L('5 yıl sonra','after 5 years'),1]].forEach(([t,o])=>{it.push(['r',x,3,8,8,{f:c,o}],['t',x+12,10.5,t,{z:8,c:th.ink}]);x+=twApprox(t,8)+28});
  it.push(['l',L0,B0,R0,B0,{s:th.muted,lw:.8}],['t',(L0+R0)/2,H-5,L('İrtifa (km)','Altitude (km)'),{z:8,c:th.muted,a:'c'}]);return {w:W,h:H,it,pop,now,y5}}

// Özet: kalan oranlar, en çok etkilenen dilim, sizin yörüngenizdeki ek risk
function anStats(P,C){
  const [h0,dh,n]=SHH,now=cloudShells(C,.02,h0,dh,n),pop=P.ev?null:popShells(h0,dh,n),R=LAST,i=clamp(Math.floor((R.h-h0)/dh),0,n-1);let pk=0;now.forEach((v,k)=>{if(v>now[pk])pk=k});
  const dens1=now[i]*(P.N1/P.N10)/shellVol(h0+(i+.5)*dh,dh),Ar=Math.PI*(sizeOf(R.mass)/2000)**2,X=P.ev?null:kesChain(R),hit=X?X.H.hit1:1-Math.exp(-dens1*10*YR*Ar*R.count); // 1 cm üstü parça, bir yıl, filonun tamamı (küçük parçaların hızlı düşüşü dahil)
  const q=a=>{const s=[...a].sort((x,y)=>x-y);return p=>s[Math.floor(p*(s.length-1))]},dv=q(C.dv),am=q(C.am);let mass=0,hi=0;for(let k=0;k<C.n;k++){mass+=C.ms[k]*C.w;if(C.apo[k]>P.h+200)hi++}
  return {y1:alive(C,1),y5:alive(C,5),y25:alive(C,25),peak:[h0+pk*dh,h0+(pk+1)*dh,now[pk],pop?pop[pk]:null],own:now[i],hit,dv50:dv(.5)*1000,dv95:dv(.95)*1000,am50:am(.5),mass,hi:hi/C.n}}

const pctS=v=>S.lang==='en'?fmt(v*100,0)+'%':'%'+fmt(v*100,0);
function anPair(){const e=EVENTS.find(x=>x.id===AN.ev);return e?evPair(e):CJ.cur}
function outAnalysis(){ // ağır hesap: yalnızca Risk adımı açıkken, kısa gecikmeyle
  const el=$('#anBox');if(!el||!LAST)return;clearTimeout(AN.t);if(S.tab!=='risk'){AN.dirty=true;return}AN.dirty=false;
  AN.t=setTimeout(()=>{const P=anPair();if(!P){el.innerHTML='';return}const C=cloudOf(P),A=anStats(P,C),th=document.documentElement.dataset.theme==='dark'?TH_DARK:TH_LIGHT,[nA,nB]=anNames(P),W=470,
    fig=(t,d,ch)=>ch?`<figure class="anf"><figcaption><b>${t}</b><small>${d}</small></figcaption>${svgOf(ch)}</figure>`:'';
   el.innerHTML=`<div class="card"><h3>${L('Enkaz çözümlemesi','Debris analysis')}: ${esc(nA)} × ${esc(nB)}</h3>
    <p class="lead">${L(`NASA standart kırılma modeliyle ${fmt(P.N10,0)} izlenebilir parça (≥10 cm) üretildi; her birinin boyutu, kütlesi, hızı ve sürüklenme ömrü ayrı hesaplandı.`,`The NASA standard breakup model produced ${fmt(P.N10,0)} trackable fragments (≥10 cm); size, mass, speed and drag lifetime were computed for each one.`)}${P.ev?'':' '+L('Doğrudan çarpma varsayılır.','A direct hit is assumed.')}</p>
    ${AN.ev?`<p><button class="btn sm" id="anOwn">← ${L('Kendi senaryoma dön','Back to my scenario')}</button></p>`:''}
    <div class="kpis">${kpi(L('1 yıl sonra yörüngede','In orbit after 1 year'),pctS(A.y1),'')}${kpi(L('5 yıl sonra','After 5 years'),pctS(A.y5),'')}${kpi(L('25 yıl sonra','After 25 years'),pctS(A.y25),'')}
     ${kpi(L('Ortanca saçılma hızı','Median ejection speed'),fmt(A.dv50,0),'m/s')}${kpi(L('200 km’den fazla yükselen parça','Fragments thrown 200+ km higher'),pctS(A.hi),'')}${P.ev?kpi(L('Gerçekte kataloglanan','Actually catalogued'),fmt(P.ev.obs.N,0),''):kpi(L('Filonuza 1 yılda ≥1 cm isabet','≥1 cm hit on your fleet in 1 year'),sci(A.hit),'')}</div>
    <div class="anfs">${fig(L('Gabbard diyagramı','Gabbard diagram'),L('Her parça iki nokta: en alçak ve en yüksek irtifası. X biçimi, parçaların ileri ve geri savrulduğunu gösterir.','Each fragment is two points: its lowest and highest altitude. The X shape shows pieces thrown forwards and backwards.'),chGabbard(P,C,W,th))}
     ${fig(L('Yörüngede kalan parçalar','Fragments still in orbit'),L('Hafif ve yassı parçalar hızlı düşer, yoğun parçalar kalır.','Light, flat pieces fall quickly; dense ones stay.'),chRemain(P,C,W,th))}
     ${fig(L('İrtifaya göre eklenen nesne','Objects added by altitude'),L('50 km’lik dilimlerde ortalama parça sayısı.','Average number of fragments in 50 km bands.'),chShells(P,C,W,th))}
     ${fig(L('Boyut dağılımı','Size distribution'),L('Yatay eksendeki boyuttan büyük parça sayısı. 1 cm’lik parça bile bir uyduyu durdurabilir.','Number of fragments larger than the size on the axis. Even a 1 cm piece can disable a satellite.'),chSize(P,W,th))}
     ${fig(L('Saçılma hızları','Ejection speeds'),L('Çarpışmanın parçalara kazandırdığı ek hız.','Extra speed the collision gives to the fragments.'),chDv(P,C,W,th))}
     <div class="anf"><b>${L('Ne anlama geliyor?','What does it mean?')}</b><ul class="notes">
      ${li(A.y25>.4?'t-bad':A.y25>.1?'t-warn':'t-good',A.y25>.4?L('Kalıcı bir enkaz kuşağı oluşur.','It creates a lasting debris belt.'):A.y25>.1?L('Enkazın bir bölümü onlarca yıl kalır.','Part of the debris stays for decades.'):L('Atmosfer enkazın çoğunu temizler.','The atmosphere clears most of the debris.'),L(`Parçaların ${pctS(A.y25)} kadarı 25 yıl sonra hâlâ yörüngede.`,`About ${pctS(A.y25)} of the fragments are still in orbit after 25 years.`))}
      ${li('',L(`En yoğun dilim ${A.peak[0]}–${A.peak[1]} km.`,`The densest band is ${A.peak[0]}–${A.peak[1]} km.`),A.peak[3]!=null?L(`Buraya ortalama ${fmt(A.peak[2],0)} parça eklenir; bugün ${fmt(A.peak[3],0)} nesne var (+${pctS(A.peak[2]/Math.max(1,A.peak[3]))}).`,`It gains about ${fmt(A.peak[2],0)} fragments; today it holds ${fmt(A.peak[3],0)} objects (+${pctS(A.peak[2]/Math.max(1,A.peak[3]))}).`):L(`İlk haftalarda ortalama ${fmt(A.peak[2],0)} parça bu dilimde bulunur.`,`About ${fmt(A.peak[2],0)} fragments are in this band in the first weeks.`))}
      ${P.ev?li('',L(`Model ${fmt(P.N10,0)}, katalog ${fmt(P.ev.obs.N,0)} parça.`,`Model ${fmt(P.N10,0)}, catalogue ${fmt(P.ev.obs.N,0)} fragments.`),L('Model ortalama bir uyduya göre ayarlıdır; gerçek olaylarda sayı 2–4 kat farklı çıkabilir. Kütlesi ya da hızı yayımlanmamış değerler varsayımdır.','The model is tuned to an average satellite; real events can differ by a factor of 2–4. Masses or speeds that were never published are assumptions.')):''}
     </ul></div></div>
    <p class="muted small">${L('Yöntem: NASA SBM (Johnson ve ark., 2001), boyut N ∝ Lc⁻¹·⁷¹, A/M ve Δv lognormal. Ömür, sabit ortalama güneş etkinliğinde sürüklenmeyle hesaplanır; güneş basıncı ve parçaların kendi aralarındaki çarpışmalar yoktur.','Method: NASA SBM (Johnson et al., 2001), size N ∝ Lc⁻¹·⁷¹, lognormal A/M and Δv. Lifetimes use drag at constant mean solar activity; solar pressure and collisions between fragments are not included.')}</p></div>`},AN.first?220:30);AN.first=true}
document.addEventListener('click',e=>{if(e.target.closest('#anOwn')){AN.ev='';outAnalysis()}});
