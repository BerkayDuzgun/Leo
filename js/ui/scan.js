'use strict';
/* En iyi tasarımı arama: irtifa ve uydu sayısı taranır, her ikili için düzlem sayısı en uzun beklemeyi en aza indirecek biçimde seçilir.
   Skor ile yatırım birbiriyle yarışan iki ölçüt olduğu için tek bir "en iyi" yerine, ikisinde birden geçilemeyen seçenekler gösterilir. */
const SCN={rows:null,all:null,sig:''},SCN_MAX=240; // en çok bu kadar uyduda düzlem sayısı denenir
// Verilen enlemde bir gün içindeki en uzun bekleme (saat); dairesel yörünge, J2 düğüm kayması, 60 s adım
function waitSim(h,inc,n,planes,lat,elev){
  const a=RE+h,w=Math.sqrt(MU/a**3),ci=Math.cos(inc*D2R),si=Math.sin(inc*D2R),od=-1.5*J2*(RE/a)**2*w*ci,we=7.2921159e-5,el=elev*D2R,cl=Math.cos(Math.acos(RE*Math.cos(el)/a)-el),cp=Math.cos(lat*D2R),sp=Math.sin(lat*D2R),half=inc>80&&inc<100?2:1,spp=Math.ceil(n/planes),dt=60,N=1440,P=[];let left=n;
  for(let p=0;p<planes;p++){const q=[];for(let s=0;s<spp&&left>0;s++,left--){const f=s/spp*2*Math.PI+p*.37;q.push(Math.cos(f),Math.sin(f))}P.push([p*360/planes/half*D2R,q])}
  let gap=0,mx=0,any=false;for(let i=0;i<N;i++){const t=i*dt,cw=Math.cos(w*t),sw=Math.sin(w*t);let v=false;for(const [O0,q] of P){const O=O0+(od-we)*t,A=cp*Math.cos(O),B=sp*si-cp*ci*Math.sin(O),X=A*cw+B*sw,Y=B*cw-A*sw; // A·cos u + B·sin u, u = faz + w·t
      if(A*A+B*B<cl*cl)continue;for(let k=0;k<q.length;k+=2)if(X*q[k]+Y*q[k+1]>=cl){v=true;break}if(v)break}
    if(v){gap=0;any=true}else if((gap+=dt)>mx)mx=gap}
  return any?mx/3600:24}
function scnPlanes(h,inc,n,lat,elev,cur){if(n>SCN_MAX)return {p:clamp(cur,1,n),w:null};let b=null;
  for(const p of [1,2,3,4,5,6,8,10,12,16,20,24])if(p<=n&&n%p===0){const w=waitSim(h,inc,n,p,lat,elev);if(!b||w<b.w*.97)b={p,w}}return b} // eşite yakınsa az düzlem: her düzlem ayrı fırlatma isteyebilir
function scanRun(st){
  const R=compute(st),T=R.T,lat=Math.min(Math.abs(nz(st.img.lat)),R.o.maxLat),elev=clamp(nz(st.eng.elev)||10,0,60),sso=R.o.isSSO,counts=[...new Set([.33,.5,.75,1,1.5,2,3].map(q=>Math.max(1,Math.round(R.count*q))))],alts=[...new Set([Math.round(R.h),...Array.from({length:8},(_,i)=>Math.round((T.r[0]+(T.r[1]-T.r[0])*i/7)/10)*10)])],all=[];
  for(const h of alts)for(const n of counts){const c=setAlt(clone(st),h),q=n/R.count;if(sso)c.m.inc=+orbitCalc(h,90).sso.toFixed(2);goalTo(c,n,q,1);c.eng.planes=Math.max(1,Math.round(nz(c.eng.planes)*Math.sqrt(q)));const b=scnPlanes(h,c.m.inc,n,lat,elev,c.eng.planes);c.eng.planes=b.p;
    const X=compute(c);all.push({h,n,q,p:b.p,w:b.w,inc:c.m.inc,s:X.overall,x:X.fin.base.capex,npv:X.fin.base.npv,cap:X.gate.cap<100})}
  const front=all.filter(a=>!all.some(b=>b!==a&&(b.s>=a.s+.05&&b.x<=a.x+1e-9||b.s>=a.s&&b.x<a.x-1e-6))).sort((a,b)=>a.x-b.x).filter((a,i,l)=>!i||a.s>l[i-1].s+.05);
  return {all,front,cur:{s:R.overall,x:R.fin.base.capex}}}
function chScan2(Q,W,th,H=240){const c=serC(th),lg=[[c[0],L('geçilemeyen seçenek','best trade-offs')],[th.muted,L('denenen','tried')],[null,L('şimdiki tasarım','current design')]],lp=legRows(lg.map(q=>q[1]),36,W),k=CUR().r,L0=36,R0=W-10,T0=20+12*lp.at(-1)[1],B0=H-32,xs=[...Q.all,Q.cur].map(a=>a.x*k),ys=[...Q.all,Q.cur].map(a=>a.s),tx=niceTicks(0,Math.max(...xs,.1),5),lo=Math.max(0,Math.floor((Math.min(...ys)-3)/10)*10),hi=Math.min(100,Math.ceil((Math.max(...ys)+3)/10)*10),ty=niceTicks(lo,hi,5),X1=Math.max(tx[tx.length-1],...xs),x=v=>L0+v/X1*(R0-L0),y=v=>B0-(v-lo)/(hi-lo||1)*(B0-T0),it=[];
  ty.forEach(v=>it.push(['l',L0,y(v),R0,y(v),{s:th.grid,lw:.6}],['t',L0-5,y(v)+3,fmt(v,0),{z:8,c:th.muted,a:'r'}]));tx.forEach(v=>it.push(['t',x(v),B0+12,fmt(v,v<10&&v%1?1:0),{z:8,c:th.muted,a:'c'}]));it.push(['l',L0,B0,R0,B0,{s:th.ink,lw:.8}]);
  Q.all.forEach(a=>it.push(['c',x(a.x*k),y(a.s),2.6,{f:th.muted}]));it.push(['pl',Q.front.map(a=>[x(a.x*k),y(a.s)]),{s:c[0],lw:1.6}]);
  Q.front.forEach((a,i)=>it.push(['c',x(a.x*k),y(a.s),5,{f:c[0],s:th.bg,lw:1.5}],['t',x(a.x*k),y(a.s)-9,String(i+1),{z:9,c:th.ink,b:1,a:'c'}]));
  it.push(['c',x(Q.cur.x*k),y(Q.cur.s),5,{f:th.bg,s:PAL.accent,lw:2}],['t',(L0+R0)/2,H-6,L('Toplam yatırım','Total investment')+` (${cu()})`,{z:8,c:th.muted,a:'c'}]);
  lg.forEach(([f,t],i)=>{const [lx,r]=lp[i];it.push(['c',lx+4,8+12*r,4,f?{f}:{f:th.bg,s:PAL.accent,lw:2}],['t',lx+12,11+12*r,t,{z:8,c:th.ink}])});return {w:W,h:H,it}}
const scnSig=()=>goalSig()+S.img.lat;
function outScan(){const el=$('#scanBox');if(!el||!LAST)return;if(SCN.sig!==scnSig())SCN.rows=null;const Q=SCN.rows;
  el.innerHTML=`<div class="card"><h3>${L('En iyi tasarımı ara','Search for the best design')}</h3><p class="lead">${L('İrtifa, uydu sayısı ve düzlem sayısı birlikte taranır. Daha az yatırımla daha yüksek skor veren başka seçenek yoksa o tasarım listeye girer.','Altitude, satellite count and planes are searched together. A design is listed when no other option gives a higher score for less investment.')}</p>
   <div class="row"><button class="btn pri" id="scnRun">${L('Ara','Search')}</button><span class="muted small" id="scnSt" aria-live="polite">${Q?L(`${Q.all.length} tasarım denendi.`,Tx`${Q.all.length} designs tried.`):''}</span></div>
   ${Q?`<figure class="anf" style="margin-top:12px"><figcaption><b>${L('Skor ve yatırım','Score and investment')}</b></figcaption>${svgFit(W=>chScan2(Q,W,curTh()),620)}</figure>
   <div class="tbl"><table><thead><tr><th>#</th><th>${L('İrtifa','Altitude')}</th><th>${L('Uydu','Satellites')}</th><th>${L('Düzlem','Planes')}</th><th>${L('En uzun bekleme','Longest wait')}</th><th>${L('Yatırım','Investment')} (${cu()})</th><th>NPV</th><th>${L('Skor','Score')}</th><th><span class="sr">${L('İşlem','Action')}</span></th></tr></thead><tbody>${Q.front.map((a,i)=>`<tr><td><b>${i+1}</b></td><td class="n">${fmt(a.h,0)} km</td><td class="n">${fmt(a.n,0)}</td><td class="n">${a.p}</td><td class="n">${a.w==null?'–':a.w>=24?'> '+L('1 gün','1 day'):hrs(a.w)}</td><td class="n">${cm(a.x)}</td><td class="n">${cm(a.npv)}</td><td class="n"><b>${fmt(a.s,1)}</b></td><td><button class="btn sm" data-scn="${i}">${L('Uygula','Apply')}</button></td></tr>`).join('')}</tbody></table></div>
   <p class="muted small">${L(`Bekleme, ${fmt(Math.min(Math.abs(nz(S.img.lat)),LAST.o.maxLat),0)}° enlemde bir günde uydusuz geçen en uzun süredir; düzlem sayısı buna göre seçilir.`,Tx`The wait is the longest time in a day without a satellite in view at ${fmt(Math.min(Math.abs(nz(S.img.lat)),LAST.o.maxLat),0)}° latitude; the number of planes is chosen to shorten it.`)} ${S.fin.cntc?'':L('Maliyet ve gelir, hedef önerisindeki varsayımlarla uydu sayısına göre değişir.','Cost and revenue follow the satellite count with the same assumptions as the goal suggestion.')}</p>`:''}</div>`}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.id==='scnRun'){b.disabled=true;$('#scnSt').textContent=L('Aranıyor…','Searching…');setTimeout(()=>{SCN.sig=scnSig();SCN.rows=scanRun(S);outScan();$('#scnRun')?.focus({preventScroll:true})},30)}
  else if(b.dataset.scn){if(SCN.sig!==scnSig())return outScan();const a=SCN.rows?.front[+b.dataset.scn];if(a)undoable(L('Tasarım projeye uygulandı.','The design was applied to your project.'),()=>{scaleCount(a.q,1,a.n);S.m.inc=a.inc;setAlt(S,a.h);S.eng.planes=a.p;S.example=false;SCN.rows=null;renderForms();update()})}});
