'use strict';
/* Zincirleme çarpışma kartı, grafikleri ve 3B küredeki 100 yıllık oynatma. Hesaplar js/globe/kessler.js içindedir. */

const KES={yrs:100,key:'',d:{},dirty:false,t:0,ch:{k:'',v:null}};
const KSN=()=>({now:[L('Bugünkü gidiş','Business as usual'),L('Filolar yenilenir, ölen uyduların %90’ı 5 yıl içinde indirilir, yılda 4 patlama.','Fleets are renewed, 90% of dead satellites are removed, 4 explosions a year.')],stop:[L('Fırlatma durursa','No new launches'),L('Bugünden sonra hiç fırlatma yapılmaz.','Nothing is launched from today on.')],good:[L('İyi uygulama','Good practice'),L('%99 uyum, yılda 10 ölü gövde toplanır, patlamalar dörtte bire iner.','99% compliance, 10 dead bodies removed a year, explosions cut to a quarter.')]});
const kesKey=(R,y)=>tleV+'|'+y;
function kesData(R,sc){ // senaryo koşusu; aynı girdiler için bir kez hesaplanır
  const k=kesKey(R,KES.yrs);if(KES.key!==k){KES.key=k;KES.d={}}
  return KES.d[sc]||(KES.d[sc]=ksRun({...KSC[sc],years:KES.yrs,runs:50,seed:5}))}
/* Örnek çarpışmanın zinciri: kime çarpar, kaç ek çarpışma doğurur, kendi filonuza ne olur */
function kesChain(R){
  const P=CJ.cur;if(!P)return null;const k=[tleV,R.F,S.env.sw,S.plan.launch,R.h,R.mass,R.count,R.life,P.ob.n,P.m1,P.m2,P.h,P.vr.toFixed(3),P.dO,CJ.seed].join('|');if(KES.ch.k===k)return KES.ch.v;
  const C=cloudOf(P),H=ksChain(R,P,C,{years:100}),cs=conjStats(R),p2=y=>1-Math.exp(-Math.max(0,H.dCol(y)));
  const v={P,C,H,p1:cs.pLife,p2,lost:y=>Math.max(0,H.dLost(y)),pOwn:H.pOwn,pOwn10:H.pOwn10,vic:ksVictims(H.add)};KES.ch={k,v};return v}
function ksVictims(add){ // ≥1 cm parçaların 5 yılda aktif uydu filolarına beklenen isabeti; add: dilim başına parça·yıl
  if(!TLE||!TLE.objs.length)return [];
  const V=ksVol(),A=Math.PI*(1.5/1000)**2,m={};TLE.objs.forEach(o=>{if(o.cls!=='a')return;const n=(o.n.match(/^[A-ZÇĞİÖŞÜ]+(?: [A-Z]+)?/i)||[o.n])[0].toUpperCase(),i=ksI(o.alt),e=add[i]/V[i]*KS.v*YR*A,q=m[n]||(m[n]={n,c:0,e:0,h:0});q.c++;q.e+=e;q.h+=o.alt});
  return Object.values(m).filter(q=>q.e>0).map(q=>({...q,h:q.h/q.c,p:1-Math.exp(-q.e)})).sort((a,b)=>b.e-a.e)}

/* ---------- grafikler ---------- */
const kfmt=v=>v>=1e6?fmt(v/1e6,1)+L(' mn','M'):v>=1e4?fmt(v/1e3,0)+L(' bin','k'):fmt(v,0);
function chKes(D,key,W,th=TH_LIGHT,H=230){ // D: {now,stop,good}; key: 'D' parça sayısı ya da 'col' çarpışma sayısı
  const c=serC(th),Y=D.now.Y,col={now:c[0],good:c[1],stop:th.muted},L0=46,N=KSN(),R0=W-Math.max(96,16+Math.max(...Object.values(N).map(n=>twApprox(n[0],8)*1.3))),T0=12,B0=H-30,mx=Math.max(...Object.values(D).flatMap(r=>r[key].map(v=>v[2])),1),tk=niceTicks(0,mx,4),top=Math.max(mx,tk[tk.length-1]),x=y=>L0+y/Y*(R0-L0),y=v=>B0-v/top*(B0-T0),it=[];
  tk.forEach(v=>it.push(['l',L0,y(v),R0,y(v),{s:th.grid,lw:.6}],['t',L0-5,y(v)+3,kfmt(v),{z:8,c:th.muted,a:'r'}]));for(let q=0;q<=Y;q+=Y/5)it.push(['t',x(q),B0+12,fmt(q,0),{z:8,c:th.muted,a:'c'}]);it.push(['t',(L0+R0)/2,H-5,L('Bugünden sonra yıl','Years from today'),{z:8,c:th.muted,a:'c'}]);
  const b=D.now[key];it.push(['pl',[...b.map((v,i)=>[x(i),y(v[2])]),...b.map((v,i)=>[x(i),y(v[1])]).reverse()],{f:col.now,o:.16}]);
  const ends=[];for(const k of ['stop','good','now']){if(!D[k])continue;const s=D[k][key];it.push(['pl',s.map((v,i)=>[x(i),y(v[0])]),{s:col[k],lw:2,d:k==='stop'?[5,3]:null}]);ends.push([k,y(s[Y][0]),s[Y][0]])}
  ends.sort((a,q)=>a[1]-q[1]);for(let i=1;i<ends.length;i++)if(ends[i][1]-ends[i-1][1]<23)ends[i][1]=ends[i-1][1]+23;const ov=ends.length?ends[ends.length-1][1]-(B0-4):0;if(ov>0)ends.forEach(e=>e[1]-=ov);
  ends.forEach(([k,yy,v])=>it.push(['c',R0+6,yy-1,3,{f:col[k]}],['t',R0+13,yy+2,N[k][0],{z:8,c:th.ink,b:1}],['t',R0+13,yy+12,kfmt(v),{z:8,c:th.muted}]));return {w:W,h:H,it}}
const mixC=(a,b,t)=>{const p=rgb(a),q=rgb(b);return '#'+p.map((v,i)=>Math.round(v+(q[i]-v)*t).toString(16).padStart(2,'0')).join('')};
function chKesHeat(r,W,th=TH_LIGHT,H=230,R){ // irtifa × yıl, renk: 10⁶ km³ başına ≥10 cm parça
  const L0=40,R0=W-58,T0=12,B0=H-30,nx=Math.min(50,r.Y),n=30,V=ksVol(),it=[],v=(i,j)=>r.heat[Math.round(j/nx*r.Y)][i]/V[i]*1e6,cw=(R0-L0)/nx,ch=(B0-T0)/n;let mx=0;for(let i=0;i<n;i++)for(let j=0;j<nx;j++)mx=Math.max(mx,v(i,j));
  const lo=th===TH_DARK?'#17233a':'#f1f4f9',hi=serC(th)[0],sc=q=>Math.sqrt(q/mx);
  for(let i=0;i<n;i++)for(let j=0;j<nx;j++)it.push(['r',L0+j*cw,B0-(i+1)*ch,cw+.3,ch+.3,{f:mixC(lo,hi,sc(v(i,j)))}]);
  for(let h=400;h<=1600;h+=200)it.push(['t',L0-5,B0-(h-KS.h0)/KS.dh*ch+3,fmt(h,0),{z:8,c:th.muted,a:'r'}]);for(let q=0;q<=r.Y;q+=r.Y/5)it.push(['t',L0+q/r.Y*(R0-L0),B0+12,fmt(q,0),{z:8,c:th.muted,a:'c'}]);
  it.push(['t',(L0+R0)/2,H-5,L('Bugünden sonra yıl','Years from today'),{z:8,c:th.muted,a:'c'}],['t',4,9,'km',{z:8,c:th.muted}]);
  if(R&&R.h<1700){const y=B0-(R.h-KS.h0)/KS.dh*ch;it.push(['l',L0,y,R0,y,{s:th.ink,lw:1.2,d:[4,3]}],['t',R0-3,y-4,L('sizin irtifanız','your altitude'),{z:8,c:th.ink,b:1,a:'r'}])}
  for(let k=0;k<24;k++)it.push(['r',R0+10,B0-(k+1)*(B0-T0)/24,9,(B0-T0)/24+.3,{f:mixC(lo,hi,k/23)}]);for(const q of [0,.25,1])it.push(['t',R0+23,B0-Math.sqrt(q)*(B0-T0)+(q===1?6:3),fmt(q*mx,q*mx<10?2:0),{z:8,c:th.muted}]);return {w:W,h:H,it}}
function chKesR(R,W,th=TH_LIGHT,H=200){ // zincir katsayısı, irtifaya göre
  const C=ksCascade().R,c=serC(th)[0],L0=34,R0=W-10,T0=14,B0=H-30,mx=Math.max(.5,...C)*1.1,x=h=>L0+(h-200)/1600*(R0-L0),y=v=>B0-v/mx*(B0-T0),it=[],pts=[];
  niceTicks(0,mx,4).forEach(v=>{if(v<=mx)it.push(['l',L0,y(v),R0,y(v),{s:th.grid,lw:.6}],['t',L0-5,y(v)+3,fmt(v,1),{z:8,c:th.muted,a:'r'}])});for(let h=200;h<=1800;h+=10)pts.push([x(h),y(Math.max(0,ksAt(C,h)))]);
  it.push(['pl',[[x(200),B0],...pts,[x(1800),B0]],{f:c,o:.14}],['pl',pts,{s:c,lw:2}]);for(let h=200;h<=1800;h+=400)it.push(['t',x(h),B0+12,fmt(h,0),{z:8,c:th.muted,a:h===200?'l':h===1800?'r':'c'}]);it.push(['t',(L0+R0)/2,H-5,L('İrtifa (km)','Altitude (km)'),{z:8,c:th.muted,a:'c'}]);
  if(R.h<=1800){const v=ksAt(C,R.h),r=R.h>1300;it.push(['c',x(R.h),y(v),4.2,{f:th.ink,s:th.bg,lw:2}],['t',x(R.h)+(r?-8:4),y(v)-(r?8:16),L(`siz: ${fmt(v,2)}`,Tx`you: ${fmt(v,2)}`),{z:8.5,c:th.ink,b:1,a:r?'r':'l'}])}return {w:W,h:H,it}}
function chKesOwn(X,W,th=TH_LIGHT,H=200){ // filonuzun yıllık ≥1 cm isabet olasılığı: çarpışma olmadan ve olduktan sonra
  const c=serC(th),O=X.H.own.slice(0,31),L0=52,R0=W-10,T0=24,B0=H-30,mx=Math.max(...O.flat(),1e-9)*1.08,x=i=>L0+i/30*(R0-L0),y=v=>B0-v/mx*(B0-T0),it=[];
  niceTicks(0,mx*100,4).forEach(v=>{if(v<=mx*100)it.push(['l',L0,y(v/100),R0,y(v/100),{s:th.grid,lw:.6}],['t',L0-5,y(v/100)+3,pct(fmt(v,v&&mx<.001?3:mx<.02?2:1)),{z:8,c:th.muted,a:'r'}])});for(let q=0;q<=30;q+=5)it.push(['t',x(q),B0+12,fmt(q,0),{z:8,c:th.muted,a:'c'}]);it.push(['t',(L0+R0)/2,H-5,L('Çarpışmadan sonra yıl','Years after the collision'),{z:8,c:th.muted,a:'c'}]);
  it.push(['pl',O.map((v,i)=>[x(i),y(v[0])]),{s:c[1],lw:2}],['pl',O.map((v,i)=>[x(i),y(v[1])]),{s:c[0],lw:2}]);let lx=L0;[[c[0],L('çarpışma olursa','with the collision')],[c[1],L('olmazsa','without it')]].forEach(([s,t])=>{it.push(['l',lx,8,lx+14,8,{s,lw:2}],['t',lx+19,11,t,{z:8,c:th.ink}]);lx+=twApprox(t,8)+40});return {w:W,h:H,it}}

/* ---------- metinler (kart ve raporlar ortak) ---------- */
function kesNotes(R,X,D){
  const o=[],r=R.cas.R;
  o.push([r>=.5?'t-bad':r>=.15?'t-warn':'t-good',L(`İrtifanızdaki zincir katsayısı ${fmt(r,2)}`,Tx`The chain coefficient at your altitude is ${fmt(r,2)}`),L('Bir katastrofik çarpışmanın parçalarının yol açtığı ortalama yeni çarpışma sayısı. 1’i geçerse enkaz kendi kendine çoğalır.','Average number of new collisions caused by the fragments of one catastrophic collision. Above 1, debris multiplies by itself.')]);
  if(X){const p=X.p2(100);o.push([p>.3?'t-bad':p>.05?'t-warn':'t-good',L(`Örnek çarpışmanız 100 yıl içinde ${sci(p)} olasılıkla ikinci bir çarpışma doğurur`,Tx`Your sample collision causes a second one within 100 years with probability ${sci(p)}`),L(`Ayrıca izlenemeyen 1–10 cm parçalar ${fmt(X.lost(100),X.lost(100)<10?1:0)} aktif uyduyu devre dışı bırakabilir.`,Tx`In addition, untrackable 1–10 cm pieces could disable ${fmt(X.lost(100),X.lost(100)<10?1:0)} active satellites.`)])}
  if(D&&D.now&&D.good){const a=D.now.D,g=D.good.D,s=D.stop&&D.stop.D,Y=D.now.Y;o.push(['t-warn',L(`Bugünkü gidişle ${Y} yılda izlenebilir parça sayısı ${fmt(a[Y][0]/a[0][0],1)} katına çıkar`,Tx`On today’s path, trackable fragments grow ${fmt(a[Y][0]/a[0][0],1)}× in ${Y} years`),L(`İyi uygulamayla ${fmt(g[Y][0]/g[0][0],1)} katta kalır.`,Tx`Good practice holds it at ${fmt(g[Y][0]/g[0][0],1)}×.`)+(s?' '+L(`Fırlatma tamamen dursa bile ${fmt(s[Y][0]/s[0][0],1)} katına çıkar.`,Tx`Even with no launches at all it reaches ${fmt(s[Y][0]/s[0][0],1)}×.`):'')])}
  return o}
const kesMethod=()=>L('Yöntem: 200–2000 km arası 36 dilimde aktif uydu, terk edilmiş gövde, ≥10 cm ve 1–10 cm parçalar yarım yıllık adımlarla izlenir. Terk edilmiş gövde ve eksik parça sayısı J. McDowell’ın kataloğundan (Kasım 2026), irtifa dağılımları varsayımdır. Çarpışma hızı, IADC’nin 2013 çalışmasındaki koşullarda benzer sonuç verecek şekilde ayarlandı. Sonuçlar kesin öngörü değil, senaryo karşılaştırmasıdır.','Method: active satellites, derelict bodies, ≥10 cm and 1–10 cm fragments are tracked in 36 shells from 200 to 2000 km in half-year steps. Derelict and missing fragment totals come from J. McDowell’s catalogue (November 2026); their altitude distribution is an assumption. The collision rate was tuned to give similar results under the conditions of the 2013 IADC study. Read the results as a comparison of scenarios, not a forecast.');

/* ---------- kart ---------- */
function outKess(){
  const el=$('#kesBox');if(!el||!LAST)return;clearTimeout(KES.t);if(S.tab!=='risk'){KES.dirty=true;return}KES.dirty=false;
  const todo=['now','good','stop'];const run=()=>{const R=LAST,k=kesKey(R,KES.yrs),have=KES.key===k?KES.d:{},nx=todo.find(s=>!have[s]);
    if(nx&&!el.innerHTML)kesRender(el,R,null);if(nx){KES.t=setTimeout(()=>{kesData(LAST,nx);run()},30);return}kesRender(el,R,KES.d)};
  KES.t=setTimeout(run,el.innerHTML?60:450)}
function kesRender(el,R,D){
  const th=curTh(),X=kesChain(R),W=400,fig=(t,d,f)=>(f=svgFit(f,W))&&`<figure class="anf"><figcaption><b>${t}</b><small>${d}</small></figcaption>${f}</figure>`,w=`<p class="muted" aria-live="polite">${L('Gelecek 100 yıl hesaplanıyor…','Computing the next 100 years…')}</p>`;
  const A=X?`<h3 style="margin-top:6px">${L('Kopan parçalar kime çarpar?','Who do the fragments hit?')}</h3><p class="lead muted">${L(`Örnek çarpışma: ${esc(S.m.name||'uydunuz')} × ${esc(X.P.ob.n)}, ${fmt(X.P.h,0)} km, ${fmt(X.P.N1,0)} adet ≥1 cm parça.`,Tx`Sample collision: ${esc(S.m.name||Tx('your satellite'))} × ${esc(X.P.ob.n)}, ${fmt(X.P.h,0)} km, ${fmt(X.P.N1,0)} fragments ≥1 cm.`)}</p>
   <div class="kpis">${kpi(L('Çarpışma olasılığı (görev boyu)','Collision probability (mission)'),sci(X.p1),'')}${kpi(L('Olursa: 10 yılda ikinci çarpışma','If so: second collision in 10 yr'),sci(X.p2(10)),'')}${kpi(L('100 yılda ikinci çarpışma','Second collision in 100 yr'),sci(X.p2(100)),'')}${kpi(L('Kalan filonuza ≥1 cm isabet','≥1 cm hit on the rest of your fleet'),sci(X.pOwn),'')}${kpi(L('100 yılda kaybedilen başka uydu','Other satellites lost in 100 yr'),fmt(X.lost(100),X.lost(100)<10?1:0),'')}</div>
   <div class="anfs">${fig(L('Filonuza yıllık isabet olasılığı','Yearly hit probability for your fleet'),L('1 cm’den büyük parça, kendi irtifanızda.','Pieces larger than 1 cm, at your altitude.'),W=>chKesOwn(X,W,th))}
   ${X.vic.length?`<div class="anf"><b>${L('En çok etkilenen filolar','Most affected fleets')}</b><div class="tbl"><table><thead><tr><th>${L('Filo','Fleet')}</th><th>${L('Uydu','Satellites')}</th><th>${L('5 yılda isabet','Hit in 5 yr')}</th></tr></thead><tbody>${X.vic.slice(0,7).map(v=>`<tr><td>${esc(v.n)} <span class="muted small">~${fmt(v.h,0)} km</span></td><td class="n">${fmt(v.c,0)}</td><td class="n">${sci(v.p)}</td></tr>`).join('')}</tbody></table></div><small class="muted">${L('Filodaki herhangi bir uyduya, 1 cm’den büyük en az bir parça.','At least one piece larger than 1 cm hitting any satellite of the fleet.')}</small></div>`:''}</div>`:'';
  const B=D?`<div class="kpis">${['now','good','stop'].map(k=>kpi(L(`${KSN()[k][0]}: ${KES.yrs} yılda çarpışma`,Tx`${KSN()[k][0]}: collisions in ${KES.yrs} yr`),fmt(D[k].col[KES.yrs][0],0),`(${fmt(D[k].col[KES.yrs][1],0)}–${fmt(D[k].col[KES.yrs][2],0)})`)).join('')}${kpi(L('Zincir katsayınız','Your chain coefficient'),fmt(R.cas.R,2),'')}</div>
   <ul class="notes">${kesNotes(R,X,D).map(n=>li(...n)).join('')}</ul>
   <div class="anfs">${fig(L('İzlenebilir parça sayısı','Trackable fragments'),L('≥10 cm, bütün LEO. Gölge, denemelerin %80’inin kaldığı aralık.','≥10 cm, all of LEO. Shading: range holding 80% of the trials.'),W=>chKes(D,'D',W,th))}${fig(L('Toplam katastrofik çarpışma','Total catastrophic collisions'),L('Bugünden itibaren, birikimli.','From today, cumulative.'),W=>chKes(D,'col',W,th))}
    ${fig(L('Nerede birikiyor? (bugünkü gidiş)','Where does it build up? (business as usual)'),L('Bir milyon km³’teki ≥10 cm parça sayısı.','Number of ≥10 cm fragments per million km³.'),W=>chKesHeat(D.now,W,th,230,R))}${fig(L('Zincir katsayısı','Chain coefficient'),L('Bir çarpışmanın doğurduğu ortalama yeni çarpışma.','Average new collisions caused by one collision.'),W=>chKesR(R,W,th))}</div>`:w;
  el.innerHTML=`<div class="card"><h3>${L('Zincirleme etki: bir çarpışma başkalarını doğurur mu?','Cascade: does one collision cause others?')}</h3><p class="lead">${L('Kopan parçalar yörüngede kalır ve başka uydulara çarpabilir. Buna Kessler sendromu denir.','Fragments stay in orbit and can hit other satellites. This is known as the Kessler syndrome.')}</p>${A}
   <h3 style="margin-top:20px">${L('Yörüngenin geleceği','The future of the orbit')}</h3><div class="row" style="margin:8px 0 12px"><div class="seg" role="radiogroup" aria-label="${L('Süre','Period')}">${[50,100,200].map(y=>`<label><input type="radio" name="kesy" value="${y}" ${KES.yrs===y?'checked':''}><span>${y} ${L('yıl','years')}</span></label>`).join('')}</div><button class="btn pri" id="btnKess" ${D?'':'disabled'}>▶ ${L('Kürede izle','Watch on the globe')}</button></div>${B}
   <details><summary>${L('Senaryolar ve yöntem','Scenarios and method')}</summary><ul class="notes" style="margin-top:8px">${['now','good','stop'].map(k=>li('',...KSN()[k])).join('')}</ul><p class="muted small" style="margin-top:8px">${kesMethod()}</p></details></div>`}
document.addEventListener('change',e=>{if(e.target.name==='kesy'){KES.yrs=+e.target.value;outKess();const b=$('#btnKess');if(b)b.disabled=true}else if(e.target.name==='kessc')kessStart(e.target.value)});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='btnKess')kessStart('now');else if(b.id==='ksExit')kessEnd();else if(b.id==='ksPlay'){const k=G.kess;if(k.y>=k.r.Y)k.y=0;else CLK.play=!CLK.play;if(k.y===0)CLK.play=true}});
document.addEventListener('input',e=>{if(e.target.id==='ksYr'&&G.kess){G.kess.y=+e.target.value;CLK.play=false}});

/* ---------- 3B oynatma ----------
   Parça sayıları modelden gelir; tek tek konumlar temsilidir (dilim içinde rastgele düzlem). Her nokta w parçayı gösterir. */
function kessStart(sc='now'){
  if(!GL.ready)return toast(L('3B küre bu tarayıcıda açılamadı.','The 3D globe could not start in this browser.'));
  const R=LAST,r=kesData(R,sc),sm=r.sample,n=KS.n,keepY=G.kess?G.kess.y:0;if(G.kess)kessEnd(true);if(GL.sim){recAbort();simEnd(true)}if(G.insp)inspEnd();select(null);
  const mx=Array.from({length:n},(_,i)=>Math.max(...sm.sh.map(q=>q[i]))),tot=mx.reduce((a,b)=>a+b,0),w=Math.max(1,tot/45000),cnt=mx.map(v=>Math.ceil(v/w)),N=cnt.reduce((a,b)=>a+b,0),rnd=mulberry(99),A=new Float32Array(N*4),B=new Float32Array(N*2),pos=new Float32Array(N*3),incs=[98,98,82,74,65,53,87,71,100,28];let j=0;
  for(let i=0;i<n;i++)for(let k=0;k<cnt[i];k++,j++){A.set([RE+KS.h0+(i+rnd())*KS.dh,(incs[Math.floor(rnd()*10)]+rnd()*3-1.5)*D2R,rnd()*6.2832,rnd()*6.2832],4*j);B[2*j]=i;B[2*j+1]=k}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('orb',new THREE.BufferAttribute(A,4));g.setAttribute('sr',new THREE.BufferAttribute(B,2));
  const head=`#include <common>\n#include <logdepthbuf_pars_vertex>\nattribute vec4 orb;uniform float T;vec3 orbP(){float u=orb.w+T*sqrt(398600.4/(orb.x*orb.x*orb.x)),O=orb.z,ci=cos(orb.y);vec3 p=vec3(cos(u)*cos(O)-sin(u)*ci*sin(O),cos(u)*sin(O)+sin(u)*ci*cos(O),sin(u)*sin(orb.y))*orb.x*.001;return vec3(p.x,p.z,-p.y);}`,tail=`\n#include <logdepthbuf_vertex>\n}`,fh=`#include <logdepthbuf_pars_fragment>\n`;
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{T:{value:0},cnt:{value:new Float32Array(n)},c0:{value:Float32Array.from(sm.sh[0],v=>v/w)},sz:{value:2.2*(devicePixelRatio>1?1.5:1)}},
    vertexShader:head+`attribute vec2 sr;uniform float cnt[${n}];uniform float c0[${n}];uniform float sz;varying float nw;void main(){int s=int(sr.x+.5);float c=cnt[s];nw=sr.y>=c0[s]?1.:0.;gl_Position=projectionMatrix*viewMatrix*vec4(orbP(),1.);gl_PointSize=sz*(1.+.25*nw);if(sr.y>=c)gl_Position=vec4(0.,0.,-9.,1.);`+tail,
    fragmentShader:fh+`varying float nw;void main(){\n#include <logdepthbuf_fragment>\ngl_FragColor=vec4(mix(vec3(.72,.5,.5),vec3(1.,.42,.16),nw),mix(.55,.92,nw));}`});
  const ev=sm.ev,E=Math.max(1,ev.length),ea=new Float32Array(E*4),ey=new Float32Array(E).fill(1e6);ev.forEach((q,i)=>{ea.set([RE+ksH(q[1]),rnd()*Math.PI,rnd()*6.28,rnd()*6.28],4*i);ey[i]=q[0]});
  const g2=new THREE.BufferGeometry();g2.setAttribute('position',new THREE.BufferAttribute(new Float32Array(E*3),3));g2.setAttribute('orb',new THREE.BufferAttribute(ea,4));g2.setAttribute('ey',new THREE.BufferAttribute(ey,1));
  const m2=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{T:{value:0},yr:{value:0},px:{value:devicePixelRatio||1}},
    vertexShader:head+`attribute float ey;uniform float yr,px;varying float k;void main(){float a=yr-ey;k=a>=0.&&a<1.6?1.-a/1.6:0.;gl_Position=projectionMatrix*viewMatrix*vec4(orbP(),1.);gl_PointSize=px*(8.+46.*k);if(k<=0.)gl_Position=vec4(0.,0.,-9.,1.);`+tail,
    fragmentShader:fh+`varying float k;void main(){\n#include <logdepthbuf_fragment>\nfloat d=length(gl_PointCoord-.5)*2.;float f=pow(max(0.,1.-d),2.5);gl_FragColor=vec4(mix(vec3(1.,.55,.2),vec3(1.),f)*f*k*1.6,f*k);}`});
  const grp=new THREE.Group(),p1=new THREE.Points(g,m),p2=new THREE.Points(g2,m2);p1.frustumCulled=p2.frustumCulled=false;grp.add(p1,p2);G.scene.add(grp);
  G.kess={sc,r,sm,w,grp,m,m2,y:keepY,T:0,warp:CLK.warp,hud:0};CLK.warp=60;$('#glWarp').value='60';CLK.play=true;POP.pts.d.visible=false;for(const c of ['a','p'])POP.pts[c].material.opacity=.4;
  G.follow=null;toggleFull(true);if(!keepY){G.controls.minDistance=RE*KM*1.012;flyTo(new THREE.Vector3(),fitV(13,8,15))}
  const N2=KSN(),h=$('#glHud');h.hidden=false;h.classList.add('kess');h.innerHTML=`<b>${L('Yörüngenin geleceği','The future of the orbit')}</b><div class="gl-big num" id="ksY"></div><div class="seg">${['now','good','stop'].map(k=>`<label><input type="radio" name="kessc" value="${k}" ${k===sc?'checked':''}><span>${N2[k][0]}</span></label>`).join('')}</div>
   <input type="range" id="ksYr" min="0" max="${r.Y}" step="0.1" value="0" aria-label="${L('Yıl','Year')}"><dl><dt>${L('İzlenebilir parça','Trackable fragments')}</dt><dd id="ksD"></dd><dt>${L('Çarpışma','Collisions')}</dt><dd id="ksC"></dd><dt>${L('Kaybedilen uydu','Satellites lost')}</dt><dd id="ksL"></dd></dl><small class="ks-cap">${L('İrtifaya göre parça sayısı (200–2000 km)','Fragments by altitude (200–2000 km)')}</small><canvas id="ksCv" width="632" height="120"></canvas>
   <small class="ks-cap">${L(`Bir nokta ≈ ${fmt(w,w<10?1:0)} parça. Sayılar modelden, konumlar temsili.`,Tx`One dot ≈ ${fmt(w,w<10?1:0)} fragments. Counts are from the model; positions are illustrative.`)}</small><div class="row" style="gap:5px;margin-top:6px"><button class="gl-b" id="ksPlay">❚❚</button><button class="gl-b pri" id="ksExit">${L('Çık','Exit')}</button></div>`;
  kessFrame(0)}
function kessFrame(dtr){
  const k=G.kess,r=k.r;if(k.frame)return k.frame(dtr);if(!G.wrap.classList.contains('full'))return kessEnd();if(CLK.play){k.y=Math.min(r.Y,k.y+dtr*r.Y/45);k.T+=dtr*140;if(k.y>=r.Y)CLK.play=false} // bütün süre 45 saniyede oynar
  const i=Math.min(r.Y-1,Math.floor(k.y)),t=k.y-i,a=k.sm.sh[i],b=k.sm.sh[i+1],c=k.m.uniforms.cnt.value;for(let q=0;q<KS.n;q++)c[q]=(a[q]+(b[q]-a[q])*t)/k.w;k.m.uniforms.T.value=k.m2.uniforms.T.value=k.T;k.m2.uniforms.yr.value=k.y;
  const now=performance.now();if(now-k.hud<110)return;k.hud=now;const lp=s=>s[i]+(s[i+1]-s[i])*t,e=document.activeElement;
  const yr=Math.floor(k.y+1e-6);$('#ksY').textContent=L(`${fmt(yr,0)}. yıl`,Tx`Year ${fmt(yr,0)}`)+' · '+(new Date().getFullYear()+yr);if(e?.id!=='ksYr'||CLK.play)$('#ksYr').value=k.y;$('#ksD').textContent=fmt(lp(k.sm.D),0);$('#ksC').textContent=fmt(lp(k.sm.col),0);$('#ksL').textContent=fmt(lp(k.sm.lost),0);$('#ksPlay').textContent=k.y>=r.Y?L('Baştan','Replay'):CLK.play?'❚❚':'▶';
  const g=$('#ksCv').getContext('2d'),W=632,H=120,n=KS.n,bw=W/n,mx=k.mx||(k.mx=Math.max(...k.sm.sh.map(q=>Math.max(...q))));g.clearRect(0,0,W,H);for(let q=0;q<n;q++){const v=c[q]*k.w/mx*(H-4),v0=k.sm.sh[0][q]/mx*(H-4);g.fillStyle='#ff6b29';g.fillRect(q*bw+1,H-v,bw-2,v);g.fillStyle='rgba(231,236,245,.55)';g.fillRect(q*bw+1,H-Math.min(v,v0),bw-2,Math.min(v,v0))}}
function kessEnd(keep){const k=G.kess;if(!k)return;G.kess=null;G.scene.remove(k.grp);k.grp.children.forEach(p=>{p.geometry.dispose();p.material.dispose()});const h=$('#glHud');h.hidden=true;h.classList.remove('kess','hist');h.innerHTML='';for(const c of POPC)POP.pts[c].material.opacity=.9;applyLayers();if(keep){CLK.warp=k.warp;return}
  CLK.warp=k.warp;$('#glWarp').value=String(k.warp);CLK.play=CLK.live=true;CLK.t=Date.now();requestProp();homeView();toggleFull(false)}
