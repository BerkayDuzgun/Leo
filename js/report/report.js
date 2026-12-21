'use strict';
/* Rapor merkezi
   Tek içerik modeli (bloklar) → Detaylı PDF rapor, bağımsız HTML rapor; ayrıca özel yerleşimli Yatırımcı özeti (1 sayfa) ve Sunum (16:9).
   Bloklar: sec, h, p, kpis, table, bars, notes, chart, img, gap.
   Grafikler soyut çizim listesi döndürür (['r'|'l'|'pl'|'c'|'t', ...]); aynı liste jsPDF'e (vektör) ve SVG'ye çizilir.
   Yazı tipi: Noto Sans (Türkçe dahil; CDN'den bir kez alınır). Alınamazsa gömülü tek aralıklı fonta düşülür. */

const RP={tpl:'full',img:true,app:true,busy:false};
const PAL={ink:'#15223b',accent:'#e4572e',teal:'#2a8c9a',good:'#1c8556',warn:'#a86a10',bad:'#bf3a2b',muted:'#5a667e',line:'#dfe4ec',sunk:'#f3f5f8',navy:'#0e1a30',navy2:'#1b2c4a',soft:'#b9c6dd'};
const TH_LIGHT={ink:'#15223b',muted:'#5a667e',grid:'#e6eaf0',bg:'#ffffff'},TH_DARK={ink:'#e7ecf5',muted:'#94a1b9',grid:'#2a3a57',bg:'#0e1a30'};
const FONT_URL='https://cdn.jsdelivr.net/gh/notofonts/notofonts.github.io/fonts/NotoSans/hinted/ttf/';
let FONT_CACHE=null,RPF_MONO=false;
const strip=s=>String(s??'').replace(/<\/?[a-z][a-z0-9]*(?:\s+[a-z-]+="[^"]*")*\s*\/?>/gi,'').replace(/&nbsp;/g,' ');
const GLY={'≈':'~','≥':'>','≤':'<','→':'>','←':'<','↑':'+','↓':'-','✓':'+','✗':'x','★':'*','⚠':'!','√':'v','∞':'inf','≠':'!='},
  TXT=s=>RPF_MONO?pdfSafe(strip(s).replace(/[\u00a0\u202f]/g,' ')):strip(s).replace(/\u202f/g,'\u00a0').replace(/[≈≥≤→←↑↓✓✗★⚠√∞≠]/g,c=>GLY[c]);
const sTone=v=>v>=70?'good':v>=45?'warn':'bad';
const tKey=t=>(t||'').replace('t-','')||'muted';
const rgb=c=>{const n=parseInt(c.slice(1),16);return [n>>16&255,n>>8&255,n&255]};
const twApprox=(s,z)=>String(s).length*z*.5;
// açıklama öğelerinin [x, satır] yeri: sığmayan alt satıra geçer (w0: simge payı, gap: ara)
const legRows=(ts,x0,W,z=8,w0=12,gap=20)=>{let x=x0,r=0;return ts.map(t=>{const w=w0+twApprox(t,z);if(x>x0&&x+w>W){x=x0;r++}const o=[x,r];x+=w+gap;return o})};
const repDate=()=>new Date().toLocaleDateString(dLoc(),{year:'numeric',month:'long',day:'numeric'});

/* ---------------- grafikler (çizim listesi) ---------------- */
function niceTicks(lo,hi,n=5){const span=hi-lo||1,s0=span/n,m=Math.pow(10,Math.floor(Math.log10(s0))),st=[1,2,2.5,5,10].map(k=>k*m).find(s=>s>=s0)||10*m,o=[];for(let v=Math.ceil(lo/st)*st;v<=hi+1e-9;v+=st)o.push(+v.toFixed(9));return o}
function chCash(R,W,th=TH_LIGHT,H=210){
  const F=R.fin,k=CUR().r,rows=F.base.all,n=rows.length,S3=[[F.pess,PAL.bad,[3,2],L('Kötümser','Pessimistic')],[F.opt,PAL.good,[3,2],L('İyimser','Optimistic')],[F.base,PAL.accent,null,L('Baz','Base')]];
  const all=[0,...rows.map(r=>r.net*k),...S3.flatMap(s=>s[0].all.map(r=>r.cum*k))],tk=niceTicks(Math.min(...all),Math.max(...all),5),lo=Math.min(tk[0],...all),hi=Math.max(tk[tk.length-1],...all);
  const L0=44,R0=W-4,T0=26,B0=H-16,x=i=>L0+(i+.5)*(R0-L0)/n,y=v=>B0-(v-lo)/(hi-lo||1)*(B0-T0),it=[];
  tk.forEach(v=>it.push(['l',L0,y(v),R0,y(v),{s:th.grid,lw:.5}],['t',L0-4,y(v)+2.5,fmt(v,0),{z:6.5,c:th.muted,a:'r'}]));
  const bw=(R0-L0)/n*.42;rows.forEach((r,i)=>{const y0=y(0),y1=y(r.net*k);it.push(['r',x(i)-bw/2,Math.min(y0,y1),bw,Math.max(.3,Math.abs(y1-y0)),{f:th.muted,o:.3}],['t',x(i),B0+10,String(r.y),{z:6.5,c:th.muted,a:'c'}])});
  it.push(['l',L0,y(0),R0,y(0),{s:th.ink,lw:.8}]);
  S3.forEach(([s,c,d])=>{const pts=s.all.map((r,i)=>[x(i),y(r.cum*k)]);it.push(['pl',pts,{s:c,lw:d?1:1.8,d}]);if(!d)pts.forEach(p=>it.push(['c',p[0],p[1],1.8,{f:c}]))});
  let lx=L0;[[th.muted,L('Yıllık net (baz)','Annual net (base)'),1],...S3.map(s=>[s[1],s[3],0,s[2]])].forEach(([c,t,bar,d])=>{it.push(bar?['r',lx,6,9,6,{f:c,o:.45}]:['l',lx,9,lx+11,9,{s:c,lw:d?1:1.8,d}],['t',lx+14,11.5,t,{z:7,c:th.ink}]);lx+=14+twApprox(t,7)+16});
  it.push(['t',W-4,11.5,cu(),{z:6.5,c:th.muted,a:'r'}]);
  return {w:W,h:H,it}}
function chMC(R,W,th=TH_LIGHT,H=140){
  const mc=R.x.mc,n=mc.hist.length,mx=Math.max(...mc.hist,1),L0=6,R0=W-6,T0=24,B0=H-18,bw=(R0-L0)/n,x=v=>L0+(v-mc.lo)/(mc.hi-mc.lo||1)*(R0-L0),it=[];
  mc.hist.forEach((c,i)=>{const mid=mc.lo+(i+.5)*mc.w,h=c/mx*(B0-T0);it.push(['r',L0+i*bw+.6,B0-h,Math.max(.5,bw-1.2),h,{f:mid>=0?PAL.good:PAL.bad,o:.78}])});
  it.push(['l',L0,B0,R0,B0,{s:th.muted,lw:.6}]);
  [[mc.p10,'P10'],[mc.p50,'P50'],[mc.p90,'P90']].forEach(([v,t],i)=>{const xx=x(v);if(xx<L0||xx>R0)return;const yy=i===1?T0-14:T0-4;it.push(['l',xx,yy+2,xx,B0,{s:th.ink,lw:.6,d:[2,2]}],['t',xx,yy,`${t} ${cm(v,0)}`,{z:6.5,c:th.ink,a:'c',b:1}])});
  const xz=x(0);if(xz>L0&&xz<R0)it.push(['l',xz,T0,xz,B0+3,{s:th.ink,lw:1.1}],['t',xz,B0+11,'0',{z:6.5,c:th.ink,a:'c'}]);
  it.push(['t',L0,B0+11,cm(mc.lo,0)+' '+cu(),{z:6.5,c:th.muted}],['t',R0,B0+11,cm(mc.hi,0)+' '+cu(),{z:6.5,c:th.muted,a:'r'}]);
  return {w:W,h:H,it}}
function chTornado(R,W,th=TH_LIGHT){
  const SN={rev:L('Gelir ±%20','Revenue ±20%'),capex:L('Yatırım ±%20','Capex ±20%'),opex:L('Gider ±%20','Costs ±20%'),growth:L('Büyüme ±5 puan','Growth ±5 pts')};
  const s=[...R.fin.sens].sort((a,c)=>Math.max(Math.abs(c.lo),Math.abs(c.hi))-Math.max(Math.abs(a.lo),Math.abs(a.hi))),mx=Math.max(1,...s.flatMap(e=>[Math.abs(e.lo),Math.abs(e.hi)]));
  const rh=20,H=s.length*rh+12,Lc=Math.min(120,W*.26),R0=W-80,cx=(Lc+R0)/2,half=(R0-Lc)/2,it=[];
  s.forEach((e,i)=>{const yy=6+i*rh;it.push(['t',0,yy+9,SN[e.k],{z:7.5,c:th.ink}],['r',Lc,yy+2,R0-Lc,10,{f:th.grid}]);
    [e.lo,e.hi].forEach(v=>{const w=Math.abs(v)/mx*half;if(w>.3)it.push(['r',v<0?cx-w:cx,yy+2,w,10,{f:v<0?PAL.bad:PAL.good,o:.88}])});
    it.push(['t',W,yy+9,`${cm(e.lo)} / +${cm(e.hi)}`,{z:7,c:th.muted,a:'r'}])});
  it.push(['l',cx,2,cx,H-4,{s:th.ink,lw:.8}]);return {w:W,h:H,it}}
function chScan(R,W,th=TH_LIGHT,H=130){
  const X=R.x,T=R.T,ys=X.scan.map(s=>s[1]),lo=Math.min(...ys)-2,hi=Math.max(...ys)+2,L0=24,R0=W-4,T0=8,B0=H-16,x=h=>L0+(h-200)/1300*(R0-L0),y=v=>B0-(v-lo)/(hi-lo)*(B0-T0),it=[];
  const a=Math.max(200,T.r[0]),b=Math.min(1500,T.r[1]);if(b>a)it.push(['r',x(a),T0,x(b)-x(a),B0-T0,{f:PAL.teal,o:.13}]);
  niceTicks(lo,hi,4).forEach(v=>{if(v<lo||v>hi)return;it.push(['l',L0,y(v),R0,y(v),{s:th.grid,lw:.5}],['t',L0-3,y(v)+2.5,fmt(v,0),{z:6.5,c:th.muted,a:'r'}])});
  for(let h=200;h<=1400;h+=200)it.push(['t',x(h),B0+10,String(h),{z:6.5,c:th.muted,a:'c'}]);
  it.push(['pl',X.scan.map(s=>[x(s[0]),y(s[1])]),{s:th.ink,lw:1.4}]);
  if(X.best[0]!==R.h)it.push(['c',x(X.best[0]),y(X.best[1]),3.6,{s:PAL.good,lw:1.3}]);
  it.push(['c',x(clamp(R.h,200,1500)),y(R.overall),3,{f:PAL.accent}],['t',R0,B0+10,'km',{z:6.5,c:th.muted,a:'r'}]);
  return {w:W,h:H,it}}
function chRuler(R,W,th=TH_LIGHT,H=118){
  const T=R.T,L0=8,R0=W-8,T0=18,B0=H-28,x=h=>L0+(h-160)/1840*(R0-L0),yd=d=>B0-clamp(d,0,100)/100*(B0-T0),it=[];
  it.push(['r',x(T.r[0]),T0,x(T.r[1])-x(T.r[0]),B0-T0,{f:PAL.teal,o:.13}]);
  const pts=[[x(160),B0]];for(let h=160;h<=2000;h+=20)pts.push([x(h),yd(dens(h))]);pts.push([x(2000),B0]);it.push(['pl',pts,{f:th.muted,o:.3}]);
  if(R.tleHist)it.push(['pl',R.tleHist.map(([h,v])=>[x(h),yd(v*1.1)]),{s:PAL.teal,lw:1.1}]);
  it.push(['l',L0,B0,R0,B0,{s:th.muted,lw:.6}]);for(let h=200;h<=2000;h+=200)it.push(['t',x(h),B0+10,String(h),{z:6.5,c:th.muted,a:'c'}]);
  [['ISS',415,'r'],['Starlink',480,'l'],[L('Enkaz zirvesi','Debris peak'),810],['OneWeb',1200]].forEach(([n,h,a='c'])=>it.push(['l',x(h),T0-3,x(h),B0,{s:th.muted,lw:.5,d:[2,2]}],['t',x(h),T0-6,n,{z:6.5,c:th.muted,a:a}]));
  const ux=x(R.h);it.push(['l',ux,T0,ux,B0+14,{s:PAL.accent,lw:1.4}],['c',ux,yd(R.density),2.6,{f:PAL.accent}],['t',...(()=>{const s=`${short(S.m.name||L('Siz','You'),34)} · ${altS(R)} km`,h=twApprox(s,7.5)*.6+4;return [clamp(ux,h,W-h),B0+23,s]})(),{z:7.5,c:PAL.accent,a:'c',b:1}]);
  return {w:W,h:H,it}}
function chGantt(R,W,th=TH_LIGHT){
  const P=R.plan;if(!P.ok)return null;
  const N={permit:L('Lisans ve izinler','Licences and permits'),dev:L('Geliştirme ve üretim','Development and build'),launch:L('Fırlatma ve devreye alma','Launch and commissioning'),ops:L('Operasyon','Operations'),disp:L('Yörüngeden çıkış','Disposal')};
  const col={permit:PAL.warn,dev:PAL.teal,launch:PAL.accent,ops:PAL.good,disp:th.muted},Lw=Math.min(W*.36,Math.max(Math.min(130,W*.28),14+5.3*Math.max(...P.bars.map(b=>N[b[0]].length)))),R0=W-4,span=P.t1-P.t0||1,x=m=>Lw+(m-P.t0)/span*(R0-Lw),rh=19,H=P.bars.length*rh+34,it=[];
  const y0=P.now.getFullYear()+Math.ceil((P.now.getMonth()+P.t0)/12),step=Math.max(1,Math.ceil(span/12/8));
  for(let yy=y0;yy<y0+200;yy+=step){const m=(yy-P.now.getFullYear())*12-P.now.getMonth();if(m>P.t1)break;if(m>=P.t0)it.push(['l',x(m),13,x(m),H-14,{s:th.grid,lw:.5}],['t',x(m),9,String(yy),{z:6.5,c:th.muted,a:'c'}])}
  P.bars.forEach(([k,a,b],i)=>{const yy=16+i*rh,a2=Math.max(a,P.t0);it.push(['t',0,yy+9.5,N[k],{z:7.5,c:th.ink}]);if(b>a2)it.push(['r',x(a2),yy+2,Math.max(2,x(b)-x(a2)),11,{f:col[k],o:.88,rx:2}])});
  it.push(['l',x(0),13,x(0),H-12,{s:PAL.bad,lw:1,d:[3,2]}],['t',x(0),H-3,L('bugün','today'),{z:6.5,c:PAL.bad,a:'c'}]);
  return {w:W,h:H,it}}
function chRadar(vals,W,th=TH_LIGHT,H=190){
  const cx=W/2,cy=H/2+2,r=Math.min(W/2-70,H/2-22),n=vals.length,ang=i=>-Math.PI/2+i*2*Math.PI/n,P=(i,v)=>[cx+Math.cos(ang(i))*r*v/100,cy+Math.sin(ang(i))*r*v/100],it=[];
  [25,50,75,100].forEach(g=>{const p=vals.map((_,i)=>P(i,g));it.push(['pl',[...p,p[0]],{s:th.grid,lw:.7}])});
  vals.forEach(([l,v],i)=>{const e=P(i,100),t=P(i,114);it.push(['l',cx,cy,e[0],e[1],{s:th.grid,lw:.7}],['t',t[0],t[1]+(t[1]<cy-5?0:t[1]>cy+5?7:3),`${l} · ${fmt(v,0)}`,{z:7.5,c:th.ink,a:Math.abs(t[0]-cx)<5?'c':t[0]>cx?'l':'r',b:1}])});
  const p=vals.map(([,v],i)=>P(i,clamp(v,0,100)));it.push(['pl',[...p,p[0]],{f:PAL.accent,o:.2}],['pl',[...p,p[0]],{s:PAL.accent,lw:1.5}]);p.forEach(q=>it.push(['c',q[0],q[1],2.2,{f:PAL.accent}]));
  return {w:W,h:H,it}}
function chRing(v,cx,cy,r,lw,track,col){const it=[['c',cx,cy,r,{s:track,lw}]],a1=clamp(v,0,100)/100*2*Math.PI,pts=[];for(let k=0;k<=72;k++){const a=-Math.PI/2+a1*k/72;pts.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r])}if(v>0)it.push(['pl',pts,{s:col,lw,cap:1}]);return it}
const rngS=s=>()=>(s=(s*16807)%2147483647)/2147483647;
const MIXC=[PAL.accent,PAL.teal,'#4a6fa5',PAL.warn,PAL.good,'#8a5cc2'];
// halka (donut) grafiği + açıklama: parts [[etiket, değer, renk]]
function chDonut(parts,W,th=TH_LIGHT,H=150,title,center){
  parts=parts.filter(p=>p[1]>0);const tot=parts.reduce((a,p)=>a+p[1],0)||1,T0=title?18:0,r=Math.min((H-T0)/2-6,W*.2),cx=r+6,cy=T0+(H-T0)/2,it=[];
  if(title)it.push(['t',0,10,title,{z:8.5,c:th.ink,b:1}]);
  let a0=-Math.PI/2;parts.forEach(([,v,c])=>{const a1=a0+v/tot*2*Math.PI,N=Math.max(2,Math.ceil((a1-a0)/.04)),pts=[];
    for(let k=0;k<=N;k++){const a=a0+(a1-a0)*k/N;pts.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r])}for(let k=N;k>=0;k--){const a=a0+(a1-a0)*k/N;pts.push([cx+Math.cos(a)*r*.6,cy+Math.sin(a)*r*.6])}
    it.push(['pl',pts,{f:c,s:th.bg,lw:1}]);a0=a1});
  if(center){it.push(['t',cx,cy+2,center[0],{z:r>40?12:10,b:1,a:'c',c:th.ink}],['t',cx,cy+12,center[1],{z:6.5,a:'c',c:th.muted}])}
  const lx=cx+r+16,lh=Math.min(17,(H-T0-8)/parts.length),ly=cy-parts.length*lh/2+lh*.65;
  parts.forEach(([l,v,c],i)=>{const yy=ly+i*lh,q=`${cm(v)} · ${pct(fmt(v/tot*100,0))}`,av=W-lx-13-twApprox(q,7.5)*1.12-5,z=clamp(av/Math.max(1,l.length)/.54,5.6,7.5);it.push(['r',lx,yy-6.5,8,8,{f:c,rx:1.5}],['t',lx+13,yy,short(l,Math.max(6,Math.floor(av/z/.54))),{z,c:th.ink}],['t',W,yy,q,{z:7.5,c:th.muted,a:'r',b:1}])}); // ad, değerin üstüne binmesin
  return {w:W,h:H,it}}
const capexParts=R=>{const f=R.fin.f;return [[L('Fırlatma','Launch'),nz(f.launch),MIXC[0]],[L('Geliştirme','Development and build'),nz(f.dev),MIXC[1]],[L('Yer segmenti','Ground segment'),nz(f.ground),MIXC[2]],[L('Yedek uydular','Spare satellites'),nz(f.spareCost),MIXC[3]]]};
const revParts=R=>{const f=R.fin.f;return [[L('Ana hizmet','Core service'),nz(f.primary),MIXC[0]],[L('Yan hizmetler','Secondary services'),nz(f.secondary),MIXC[1]],[L('Kamu sözleşmeleri','Government'),nz(f.gov),MIXC[2]],[L('Veri ve lisans','Data and licensing'),nz(f.data),MIXC[3]],[L('Ortaklıklar','Partnerships'),nz(f.partner),MIXC[4]]]};
function chMix(R,W,th=TH_LIGHT,H=150){const g=18,w=(W-g)/2,a=chDonut(capexParts(R),w,th,H,L('Yatırım dağılımı','Investment mix'),[cm(capexParts(R).reduce((s,p)=>s+p[1],0)),cu()]),b=chDonut(revParts(R),w,th,H,L('Gelir dağılımı (tam kapasite, yıllık)','Revenue mix (full capacity, per year)'),[cm(revParts(R).reduce((s,p)=>s+p[1],0)),cu()+'/'+L('yıl','yr')]);
  return {w:W,h:H,it:[...a.it,...b.it.map(([k,...v])=>shift([k,...v],w+g,0))]}}
function shift(item,dx,dy){const [k,...a]=item;if(k==='r'||k==='c'||k==='t')return [k,a[0]+dx,a[1]+dy,...a.slice(2)];if(k==='l')return [k,a[0]+dx,a[1]+dy,a[2]+dx,a[3]+dy,a[4]];if(k==='pl')return [k,a[0].map(p=>[p[0]+dx,p[1]+dy]),a[1]];return item}
// yıllık gelir ve gider sütunları + net çizgisi
function chRevCost(R,W,th=TH_LIGHT,H=170){
  const k=CUR().r,rows=R.fin.base.rows.filter(r=>r.y>0),n=rows.length,all=[0,...rows.flatMap(r=>[r.rev*k,r.cost*k,r.net*k])],tk=niceTicks(Math.min(...all),Math.max(...all),4),lo=Math.min(tk[0],...all),hi=Math.max(tk[tk.length-1],...all);
  const L0=40,R0=W-4,T0=22,B0=H-16,x=i=>L0+(i+.5)*(R0-L0)/n,y=v=>B0-(v-lo)/(hi-lo||1)*(B0-T0),bw=(R0-L0)/n*.3,it=[];
  tk.forEach(v=>it.push(['l',L0,y(v),R0,y(v),{s:th.grid,lw:.5}],['t',L0-4,y(v)+2.5,fmt(v,0),{z:6.5,c:th.muted,a:'r'}]));
  rows.forEach((r,i)=>{const y0=y(0);it.push(['r',x(i)-bw-1,y(r.rev*k),bw,Math.max(.3,y0-y(r.rev*k)),{f:PAL.good,o:.85,rx:1}],['r',x(i)+1,y(r.cost*k),bw,Math.max(.3,y0-y(r.cost*k)),{f:PAL.bad,o:.75,rx:1}],['t',x(i),B0+10,String(r.y),{z:6.5,c:th.muted,a:'c'}])});
  it.push(['l',L0,y(0),R0,y(0),{s:th.ink,lw:.7}],['pl',rows.map((r,i)=>[x(i),y(r.net*k)]),{s:th.ink,lw:1.4}]);rows.forEach((r,i)=>it.push(['c',x(i),y(r.net*k),1.8,{f:th.ink}]));
  let lx=L0;[[PAL.good,L('Gelir','Revenue'),1],[PAL.bad,L('Gider','Cost'),1],[th.ink,L('Net nakit','Net cash'),0]].forEach(([c,t,b])=>{it.push(b?['r',lx,5,9,7,{f:c,o:.85}]:['l',lx,8.5,lx+11,8.5,{s:c,lw:1.4}],['t',lx+14,11.5,t,{z:7,c:th.ink}]);lx+=14+twApprox(t,7)+16});
  it.push(['t',W-4,11.5,cu()+' / '+L('yıl','yr'),{z:6.5,c:th.muted,a:'r'}]);return {w:W,h:H,it}}
// iki yörünge boyunca güç üretimi, yük ve batarya doluluğu
function chPower(R,W,th=TH_LIGHT,H=170){
  const p=R.eng.pow,o=R.o,T=o.period,Te=p.Te,Td=T-Te,dod=p.dod,N=2,L0=40,R0=W-6,x=t=>L0+t/(N*T)*(R0-L0),it=[];
  const pT=30,pB=H*.52,sT=pB+18,sB=H-16,pw=v=>pB-v/(p.psa*1.1)*(pB-pT),sMin=Math.max(0,1-dod-.1),sv=v=>sB-(v-sMin)/(1-sMin)*(sB-sT);
  for(let k=0;k<N;k++){if(!Te)break;const a=k*T+Td;it.push(['r',x(a),pT-4,x(a+Te)-x(a),sB-pT+4,{f:th.ink,o:.08}],['t',(x(a)+x(a+Te))/2,pT-8,L('gölge','eclipse'),{z:6.3,c:th.muted,a:'c'}])}
  const gen=[];for(let k=0;k<N;k++){gen.push([x(k*T),pw(p.psa)],[x(k*T+Td),pw(p.psa)],[x(k*T+Td),pw(0)],[x((k+1)*T),pw(0)])}
  it.push(['pl',[[x(0),pw(0)],...gen,[x(N*T),pw(0)]],{f:PAL.warn,o:.3}],['pl',gen,{s:PAL.warn,lw:1.2}],['l',L0,pw(p.P),R0,pw(p.P),{s:PAL.bad,lw:1.2,d:[3,2]}],['l',L0,pw(0),R0,pw(0),{s:th.muted,lw:.5}]);
  it.push(['t',L0-4,pw(p.psa)+2.5,fmt(p.psa,0)+' W',{z:6.3,c:th.muted,a:'r'}],['t',L0-4,pw(p.P)+2.5,fmt(p.P,0)+' W',{z:6.3,c:PAL.bad,a:'r'}],['t',L0-4,pw(0)+2.5,'0',{z:6.3,c:th.muted,a:'r'}]);
  const soc=[];for(let k=0;k<N;k++){soc.push([x(k*T),sv(1-dod)],[x(k*T+Td),sv(1)],[x(k*T+T),sv(1-dod)])}
  [1,1-dod].forEach(v=>it.push(['l',L0,sv(v),R0,sv(v),{s:th.grid,lw:.5}],['t',L0-4,sv(v)+2.5,pct(fmt(v*100,0)),{z:6.3,c:th.muted,a:'r'}]));
  it.push(['pl',soc,{s:PAL.teal,lw:1.6}]);
  for(let t=0;t<=N*T;t+=30)it.push(['t',x(t),H-4,String(Math.round(t)),{z:6.3,c:th.muted,a:'c'}]);
  it.push(['t',R0,H-4,L('dk','min'),{z:6.3,c:th.muted,a:'r'}]);
  let lx=L0;[[PAL.warn,L('Panel üretimi','Array output'),0],[PAL.bad,L('Ortalama yük','Average load'),[3,2]],[PAL.teal,L('Batarya doluluğu','Battery charge'),0]].forEach(([c,t,d])=>{it.push(['l',lx,3,lx+11,3,{s:c,lw:1.5,d:d||null}],['t',lx+14,5.5,t,{z:6.8,c:th.ink}]);lx+=14+twApprox(t,6.8)+16});
  return {w:W,h:H,it}}
// irtifaya göre doğal yörünge ömrü (log ölçek) + 5 ve 25 yıl kuralları
function chDecay(R,W,th=TH_LIGHT,H=160){
  const L0=34,R0=W-6,T0=20,B0=H-18,x=h=>L0+(h-200)/1000*(R0-L0),ly=v=>Math.log10(clamp(v,.01,1e4)),y=v=>B0-(ly(v)+2)/6*(B0-T0),it=[],life=h=>decayYears(h)/solarFactor(R.F,h);
  [.01,.1,1,10,100,1000,1e4].forEach(v=>it.push(['l',L0,y(v),R0,y(v),{s:th.grid,lw:.5}],['t',L0-4,y(v)+2.5,v>=1?fmt(v,0):String(v).replace('.',S.lang==='en'?'.':','),{z:6.3,c:th.muted,a:'r'}]));
  for(let h=200;h<=1100;h+=100)it.push(['t',x(h),B0+10,String(h),{z:6.3,c:th.muted,a:'c'}]);
  const T=R.T;it.push(['r',x(Math.max(200,T.r[0])),T0,x(Math.min(1200,T.r[1]))-x(Math.max(200,T.r[0])),B0-T0,{f:PAL.teal,o:.1}]);
  [[5,L('5 yıl (FCC 2024)','5 yr (FCC 2024)'),PAL.warn],[25,L('25 yıl (IADC)','25 yr (IADC)'),PAL.bad]].forEach(([v,t,c])=>it.push(['l',L0,y(v),R0,y(v),{s:c,lw:.9,d:[4,2]}],['t',R0,y(v)-3,t,{z:6.5,c,a:'r',b:1}]));
  const pts=[];for(let h=200;h<=1200;h+=10)pts.push([x(h),y(life(h))]);it.push(['pl',pts,{s:th.ink,lw:1.6}]);
  const hh=clamp(R.h,200,1200),lf=R.o.decay,off=Math.abs(Math.log(lf/life(hh)))>.2&&hh<900;it.push(['c',x(hh),y(lf),3.4,{f:PAL.accent}],['t',x(hh)+(off?7:-6),y(lf)+(off?2.5:-7),`${altS(R)} km · ${fmtLife(lf)}`,{z:7,c:PAL.accent,b:1,a:off?'l':'r'}],['t',L0-30,8,L('yıl (log ölçek)','years (log scale)'),{z:6.3,c:th.muted}],['t',R0,B0+10,'km',{z:6.3,c:th.muted,a:'r'}]);
  return {w:W,h:H,it}}
// filo için birikimli çarpışma olasılığı (manevrasız)
function chFleetP(R,W,th=TH_LIGHT,H=130){
  const cs=conjStats(R),Y=Math.max(25,R.life*2),P=t=>1-Math.exp(-cs.lam*R.count*t),pm=Math.max(P(Y),1e-6),tk=niceTicks(0,pm*100,4),hi=Math.max(tk[tk.length-1],pm*100);
  const L0=38,R0=W-6,T0=10,B0=H-16,x=t=>L0+t/Y*(R0-L0),y=v=>B0-v/hi*(B0-T0),it=[];
  tk.forEach(v=>it.push(['l',L0,y(v),R0,y(v),{s:th.grid,lw:.5}],['t',L0-4,y(v)+2.5,pct(fmt(v,v<1?2:1)),{z:6.3,c:th.muted,a:'r'}]));
  for(let t=0;t<=Y-3;t+=5)it.push(['t',x(t),B0+10,String(t),{z:6.3,c:th.muted,a:'c'}]);
  const pts=[];for(let t=0;t<=Y;t+=Y/60)pts.push([x(t),y(P(t)*100)]);it.push(['pl',[[x(0),y(0)],...pts,[x(Y),y(0)]],{f:PAL.bad,o:.12}],['pl',pts,{s:PAL.bad,lw:1.5}]);
  it.push(['l',x(R.life),T0,x(R.life),B0,{s:PAL.accent,lw:1,d:[3,2]}],['c',x(R.life),y(P(R.life)*100),3,{f:PAL.accent}],['t',x(R.life)+5,y(P(R.life)*100)+11,`${L('görev sonu','end of mission')}: ${sci(P(R.life))}`,{z:7,c:PAL.accent,b:1}],['t',R0,B0+10,L('yıl','yr'),{z:6.3,c:th.muted,a:'r'}]);
  return {w:W,h:H,it}}
// skor şelalesi: şimdiki skor + öncelikli adımlar
function chWaterfall(R,W,th=TH_LIGHT,H=170){
  const A=(R.acts||actions(S,R)).slice(0,8),n=A.length+2,L0=30,R0=W-4,T0=16,B0=H-18,lo=Math.max(0,Math.floor((R.raw-10)/10)*10),x=i=>L0+(i+.5)*(R0-L0)/n,bw=(R0-L0)/n*.62,y=v=>B0-(clamp(v,lo,100)-lo)/(100-lo)*(B0-T0),it=[];
  niceTicks(lo,100,4).forEach(v=>it.push(['l',L0,y(v),R0,y(v),{s:th.grid,lw:.5}],['t',L0-4,y(v)+2.5,fmt(v,0),{z:6.3,c:th.muted,a:'r'}]));
  let s=R.raw;it.push(['r',x(0)-bw/2,y(s),bw,B0-y(s),{f:PAL.navy2,rx:1.5}],['t',x(0),y(s)-4,fmt(s,1),{z:7,c:th.ink,a:'c',b:1}],['t',x(0),B0+10,L('Şimdi','Now'),{z:6.5,c:th.muted,a:'c'}]);
  A.forEach((a,i)=>{const s2=Math.min(100,s+a.g);it.push(['r',x(i+1)-bw/2,y(s2),bw,Math.max(1,y(s)-y(s2)),{f:PAL.good,o:.85,rx:1.5}],['l',x(i)+bw/2,y(s),x(i+1)-bw/2,y(s),{s:th.muted,lw:.5,d:[2,2]}],['t',x(i+1),y(s2)-4,'+'+fmt(a.g,1),{z:6.5,c:PAL.good,a:'c',b:1}],['t',x(i+1),B0+10,'#'+(i+1),{z:6.5,c:th.muted,a:'c'}]);s=s2});
  it.push(['r',x(n-1)-bw/2,y(s),bw,B0-y(s),{f:PAL.good,rx:1.5}],['t',x(n-1),y(s)-4,fmt(s,1),{z:7.5,c:PAL.good,a:'c',b:1}],['t',x(n-1),B0+10,L('Hedef','Target'),{z:6.5,c:th.muted,a:'c'}]);
  return {w:W,h:H,it}}
// çarpışma şeması: iki yörünge, temas noktası, parça bulutları
function chCollide(R,W,th=TH_LIGHT,H=190){
  const P=CJ.cur;if(!P)return null;const cx=W*.42,cy=H*.52,it=[],rnd=rngS(97+(P.ob.n||'').length),ang=P.a||Math.PI/2,lim=d=>Math.min(W*.29,(H/2-12)/Math.max(Math.abs(d[1]),.05),(W*.6-30)/Math.max(Math.abs(d[0]),.05));
  const dA=[1,0],dB=[Math.cos(ang),-Math.sin(ang)],arc=(d,s,c,lw)=>{const len=lim(d),pts=[];for(let k=-20;k<=20;k++){const t=k/20*len,b=t*t*.0004*s;pts.push([cx+d[0]*t-d[1]*b,cy+d[1]*t+d[0]*b])}return ['pl',pts,{s:c,lw}]};
  it.push(arc(dA,1,PAL.accent,1.6),arc(dB,-1,th.muted,1.3));
  for(let i=0;i<140;i++){const side=i%2,d=side?dB:dA,len=lim(d),t=(rnd()*.9+.08)*len*(rnd()<.5?-1:1)*.75,sp=(rnd()-.5)*24*(Math.abs(t)/len+.2);it.push(['c',cx+d[0]*t-d[1]*sp,cy+d[1]*t+d[0]*sp,.5+rnd()*1.1,{f:side?'#7b8aa6':PAL.warn}])}
  for(let k=0;k<12;k++){const a=k/12*2*Math.PI,r1=7,r2=k%2?14:22;it.push(['l',cx+Math.cos(a)*r1,cy+Math.sin(a)*r1,cx+Math.cos(a)*r2,cy+Math.sin(a)*r2,{s:PAL.accent,lw:1.2}])}
  it.push(['c',cx,cy,6,{f:'#ffd27a',s:PAL.accent,lw:1}]);
  const a1=[cx-dA[0]*lim(dA)*.95,cy-dA[1]*lim(dA)*.95],b1=[cx+dB[0]*lim(dB)*.92,cy+dB[1]*lim(dB)*.92];
  it.push(['t',a1[0],a1[1]-8,S.m.name||L('Uydunuz','Your satellite'),{z:7.5,c:PAL.accent,b:1}],['t',b1[0]+6,b1[1]+4,P.ob.n,{z:7.5,c:th.ink,b:1}]);
  const bx=W*.74,rows=[[L('Bağıl hız','Relative speed'),fmt(P.vr,2)+' km/s'],[L('Karşılaşma açısı','Encounter angle'),fmt(P.a/D2R,0)+'°'],[L('Çarpma enerjisi','Impact energy'),fmt(P.ke/1000,2)+' GJ'],[L('TNT eşdeğeri','TNT equivalent'),fmt(P.ke/4184,2)+' t'],['EMR',fmt(P.emr,0)+' J/g'],[L('İzlenebilir parça','Trackable fragments'),fmt(P.N10,0)],[L('Öldürücü parça (≥1 cm)','Lethal fragments (≥1 cm)'),fmt(P.N1,0)]];
  rows.forEach(([a,b],i)=>it.push(['t',bx,22+i*20,a,{z:7,c:th.muted}],['t',W,22+i*20,b,{z:8.5,c:i===4?(P.cat?PAL.bad:PAL.warn):th.ink,a:'r',b:1}],['l',bx,26+i*20,W,26+i*20,{s:th.grid,lw:.5}]));
  it.push(['t',W,22+rows.length*20+6,P.cat?L('Katastrofik: iki gövde de parçalanır','Catastrophic: both bodies break up'):L('Katastrofik değil: kısmi hasar','Non-catastrophic: partial damage'),{z:7.5,c:P.cat?PAL.bad:PAL.warn,a:'r',b:1}]);
  return {w:W,h:H,it}}
const radarVals=R=>[[L('Sürdürülebilirlik','Sustainability'),R.sus.score],[L('Finans','Finance'),R.fin.score],[L('Mevzuat','Compliance'),R.reg.score],[L('Dayanıklılık','Resilience'),R.risk.res]];

/* ---------------- çizim listesini çizenler ---------------- */
function pdfDraw(doc,font,items,ox,oy){
  const op=o=>{try{doc.setGState(new doc.GState({opacity:o,'stroke-opacity':o}))}catch(e){}};
  for(const [k,...a] of items){
    if(k==='r'){const [x,y,w,h,o]=a;if(o.o!=null)op(o.o);if(o.f)doc.setFillColor(...rgb(o.f));if(o.s){doc.setDrawColor(...rgb(o.s));doc.setLineWidth(o.lw||.5)}const st=o.f&&o.s?'FD':o.f?'F':'S';
      if(o.rx&&w>2*o.rx)doc.roundedRect(ox+x,oy+y,w,h,o.rx,o.rx,st);else doc.rect(ox+x,oy+y,w,h,st);if(o.o!=null)op(1)}
    else if(k==='l'){const [x1,y1,x2,y2,o]=a;if(o.o!=null)op(o.o);doc.setDrawColor(...rgb(o.s));doc.setLineWidth(o.lw||.5);doc.setLineDashPattern(o.d||[],0);doc.line(ox+x1,oy+y1,ox+x2,oy+y2);doc.setLineDashPattern([],0);if(o.o!=null)op(1)}
    else if(k==='pl'){const [p,o]=a;if(p.length<2)continue;if(o.o!=null)op(o.o);const d=[];for(let i=1;i<p.length;i++)d.push([p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]]);
      if(o.f)doc.setFillColor(...rgb(o.f));if(o.s){doc.setDrawColor(...rgb(o.s));doc.setLineWidth(o.lw||.5);doc.setLineDashPattern(o.d||[],0);if(o.cap)doc.setLineCap('round')}
      doc.lines(d,ox+p[0][0],oy+p[0][1],[1,1],o.f?(o.s?'FD':'F'):'S',!!o.f);doc.setLineDashPattern([],0);doc.setLineCap('butt');if(o.o!=null)op(1)}
    else if(k==='c'){const [x,y,r,o]=a;if(o.f)doc.setFillColor(...rgb(o.f));if(o.s){doc.setDrawColor(...rgb(o.s));doc.setLineWidth(o.lw||.5)}doc.circle(ox+x,oy+y,r,o.f&&o.s?'FD':o.f?'F':'S')}
    else if(k==='t'){const [x,y,s,o]=a;doc.setFont(font,o.b?'bold':'normal');doc.setFontSize(o.z||8);doc.setTextColor(...rgb(o.c||PAL.ink));doc.text(TXT(s),ox+x,oy+y,{align:o.a==='r'?'right':o.a==='c'?'center':'left'})}
  }}
function svgOf(ch,cls='',name=''){
  if(!ch)return '';const f=v=>(+v).toFixed(1);let s=`<svg class="${cls}" viewBox="0 0 ${f(ch.w)} ${f(ch.h)}" role="img" aria-label="${esc(name||ch.name||L('Grafik','Chart'))}" xmlns="http://www.w3.org/2000/svg">`;
  for(const [k,...a] of ch.it){
    if(k==='r'){const [x,y,w,h,o]=a;s+=`<rect x="${f(x)}" y="${f(y)}" width="${f(Math.max(0,w))}" height="${f(Math.max(0,h))}"${o.rx?` rx="${o.rx}"`:''} fill="${o.f||'none'}"${o.s?` stroke="${o.s}" stroke-width="${o.lw||.5}"`:''}${o.o!=null?` opacity="${o.o}"`:''}${o.tt?`><title>${esc(o.tt)}</title></rect>`:'/>'}`}
    else if(k==='l'){const [x1,y1,x2,y2,o]=a;s+=`<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${o.s}" stroke-width="${o.lw||.5}"${o.d?` stroke-dasharray="${o.d.join(' ')}"`:''}${o.o!=null?` opacity="${o.o}"`:''}/>`}
    else if(k==='pl'){const [p,o]=a;s+=`<${o.f?'polygon':'polyline'} points="${p.map(q=>f(q[0])+','+f(q[1])).join(' ')}" fill="${o.f||'none'}"${o.s?` stroke="${o.s}" stroke-width="${o.lw||.5}" stroke-linejoin="round"${o.cap?' stroke-linecap="round"':''}`:''}${o.d?` stroke-dasharray="${o.d.join(' ')}"`:''}${o.o!=null?` opacity="${o.o}"`:''}/>`}
    else if(k==='c'){const [x,y,r,o]=a;s+=`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${o.f||'none'}"${o.s?` stroke="${o.s}" stroke-width="${o.lw||.5}"`:''}/>`}
    else if(k==='t'){const [x,y,t,o]=a;s+=`<text x="${f(x)}" y="${f(y)}" font-size="${o.z||8}" fill="${o.c||PAL.ink}" text-anchor="${o.a==='r'?'end':o.a==='c'?'middle':'start'}"${o.b?' font-weight="600"':''}>${esc(t)}</text>`}}
  return s+'</svg>'}
// Ekrandaki grafik kutusuna göre yeniden çizilir: viewBox genişliği kutunun piksel genişliğinin 8/9'u (en çok mx),
// böylece 8 birimlik yazı ekranda 9 px olur. f: W => {w,h,it}
const FIT={q:new Map(),n:0};
function svgFit(f,mx){const ch=f(mx);if(!ch)return '';const id=String(++FIT.n);FIT.q.set(id,[f,mx]);if(FIT.q.size>200)FIT.q.delete(FIT.q.keys().next().value);return `<div class="fit" data-fit="${id}">${svgOf(ch)}</div>`}
function fitDraw(el,w=el.clientWidth){if(!w||!el.fit)return;const W=Math.round(clamp(w*8/9,240,el.fit[1]));if(Math.abs(W-(el.fitW||el.fit[1]))<2)return;el.fitW=W;const ch=el.fit[0](W);if(ch)el.innerHTML=svgOf(ch)}
// Kutuya girer girmez doğru genişlikte çizilir (önce bütün genişlikler okunur, sonra çizilir): ilk karede küçük yazı görünmez
$$('.panel').forEach(p=>new MutationObserver(()=>{const n=[...p.querySelectorAll('.fit[data-fit]')];n.forEach(e=>{e.fit=FIT.q.get(e.dataset.fit);FIT.q.delete(e.dataset.fit);e.removeAttribute('data-fit');(FIT.ro||=new ResizeObserver(es=>es.forEach(q=>fitDraw(q.target)))).observe(e)});n.map(e=>[e,e.clientWidth]).forEach(([e,w])=>fitDraw(e,w))}).observe(p,{childList:true,subtree:true}));

/* ---------------- görseller ---------------- */
function globeShot(){ // takımuydunun üstünden, gündüz tarafından bakan sabit kadraj; sahne durumu geri yüklenir
  try{if(!GL.ready||!G||GL.sim)return null;
    const r=G.renderer,cam=G.camera,c=G.controls,w=1200,h=860,pc=cam.position.clone(),tc=c.target.clone(),asp=cam.aspect,pr=r.getPixelRatio(),cc=new THREE.Color();r.getClearColor(cc);const ca=r.getClearAlpha();
    let dir=new THREE.Vector3(1,.45,1);if(G.mineDef&&G.mineDef.sats[0]){const q=minePos(G.mineDef.sats[0],CLK.t);dir=toS(q[0],q[1],q[2]).normalize()}
    const sun=G.earthMat.uniforms.sun.value.clone();dir.lerp(sun,.35).add(new THREE.Vector3(0,.25,0)).normalize();
    r.setPixelRatio(1);r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();cam.position.copy(dir.multiplyScalar(RE*KM*3.3));cam.lookAt(0,0,0);const bgT=G.scene.background;G.scene.background=null;SPC.sky.visible=false;r.setClearColor(0x0e1a30,1);
    const vis=[G.selLine.visible,G.selPt.visible];G.selLine.visible=G.selPt.visible=false;G.labels.style.visibility='hidden';
    r.render(G.scene,cam);const url=r.domElement.toDataURL('image/jpeg',.9);G.scene.background=bgT;SPC.sky.visible=true;
    G.selLine.visible=vis[0];G.selPt.visible=vis[1];G.labels.style.visibility='';r.setClearColor(cc,ca);r.setPixelRatio(pr);cam.position.copy(pc);c.target.copy(tc);cam.aspect=asp;cam.updateProjectionMatrix();cam.lookAt(tc);G.lastW=0;
    return {src:url,r:h/w}}catch(e){return null}}
function mapShot(){try{const c=$('#gmap');return c?{src:c.toDataURL('image/jpeg',.9),r:c.height/c.width}:null}catch(e){return null}}

/* ---------------- içerik modeli ---------------- */
const K4=(l,v,u='',t)=>[l,...pctU(v,u),t];
// ±25 km kabuğundaki nesnelerin sınıf dağılımı (takip verisi varsa)
function shellMix(R){if(!TLE||!TLE.objs.length)return null;const h=R.h,c={a:0,p:0,d:0};
  TLE.objs.forEach(q=>{const d=h<q.per?q.per-h:h>q.apo?h-q.apo:0;if(d<=25)c[q.cls]=(c[q.cls]||0)+1});const t=c.a+c.p+c.d||1;
  return [['a',L('Aktif ve pasif uydular','Payloads'),'warn'],['p',L('Roket gövdeleri','Rocket bodies'),'muted'],['d',L('Enkaz parçaları','Debris fragments'),'bad']].map(([k,n,tn])=>[n,c[k],t,tn,`${fmt(c[k],0)} · ${pct(fmt(c[k]/t*100,0))}`])}
// Ek: tüm girdiler (raporu yeniden üretmeye yetecek ayrıntıda)
function inputRows(R){const bl=v=>v==null||v===''?null:v,uu=(v,u)=>bl(v)==null?'–':nf(v)+u,m=S.m,e=S.eng,f=S.fin,su=S.sus,yn=v=>v?L('evet','yes'):L('hayır','no'),yr=L('yıl','yr'),ys=L('yıl','yrs'),U=cu(),nn=v=>{const x=+nz(v).toFixed(2);return fmt(x,Number.isInteger(x)?0:Number.isInteger(+(x*10).toFixed(6))?1:2)};
  const st=Object.keys(ST).filter(k=>e.st[k]).map(k=>ST[k][0]).join(', ')||'–';
  return [[L('Görev','Mission'),[[L('Proje adı','Project name'),m.name||'–'],[L('İş modeli','Business model'),L(R.T.tr,R.T.en)],...(m.ell?[[L('Yerberi irtifası','Perigee altitude'),uu(m.alt,' km')],[L('Yeröte irtifası','Apogee altitude'),uu(m.apo,' km')]]:[[L('İrtifa','Altitude'),uu(m.alt,' km')]]),[L('Eğim','Inclination'),uu(m.inc,'°')],[L('Uydu kütlesi','Satellite mass'),uu(m.mass,' kg')],[L('Uydu sayısı','Satellites'),uu(m.count,'')],[L('Tasarım ömrü','Design life'),uu(m.life,' '+ys)],[L('Mürettebatlı','Crewed'),yn(m.crewed)],...(S.reg.tr?[[L('Türkiye’den işletilecek','Operated from Türkiye'),yn(1)]]:[]),...(S.reg.us?[[L('ABD’den işletilecek ya da ABD’ye hizmet verecek','Operated from the USA or serving the US market'),yn(1)]]:[]),...(S.reg.fr?[[L('Fransa’dan işletilecek','Operated from France'),yn(1)]]:[]),...moreInputs(R).mis,[L('Güneş aktivitesi','Solar activity'),S.env.sw==='month'?L('NOAA, ay ay tahmin','NOAA, month-by-month forecast'):S.env.sw==='auto'?L(`NOAA (F10.7 = ${fmt(R.F,0)})`,Tx`NOAA (F10.7 = ${fmt(R.F,0)})`):`F10.7 = ${fmt(R.F,0)}`]]],
    [L('Mühendislik','Engineering'),[[L('Yörünge düzlemi','Orbital planes'),uu(e.planes,'')],[L('En düşük yükseklik açısı','Minimum elevation'),uu(e.elev,'°')],[L('Yer istasyonları','Ground stations'),st],[L('Verici gücü','Transmit power'),uu(e.txp,' W')],[L('Uydu anten kazancı','Satellite antenna gain'),uu(e.txg,' dBi')],[L('Yer istasyonu G/T','Ground G/T'),uu(e.gt,' dB/K')],[L('Veri hızı','Data rate'),uu(e.rate,' Mbps')],[L('Ortalama güç tüketimi','Average power'),uu(e.power,' W')],[L('Frekans bandı','Frequency band'),BANDS[S.reg.band]?BANDS[S.reg.band].n:'–'],[L('Yönelim doğruluğu','Pointing accuracy'),PTN()[e.point]||'–'],[L('30° dönüş süresi','Time to turn 30°'),uu(e.slew,' '+L('sn','s'))],[L('Radyatör kaplaması','Radiator finish'),COATN()[e.coat]||'–'],[L('Uydular arası bağlantı','Inter-satellite links'),yn(e.isl)],[L('Faydalı yük kütlesi','Payload mass'),nz(e.pay)?uu(e.pay,' kg'):L('tipik pay','typical share')],...moreInputs(R).eng]],
    [L('Sürdürülebilirlik','Sustainability'),[[L('Görev enkazı önleme','Mission debris mitigation'),yn(su.mitigation)],[L('Yörüngeden çıkış planı','De-orbit plan'),yn(su.deorbit)],[L('Çarpışma önleme (COLA)','Collision avoidance (COLA)'),yn(su.cola)],[L('Pasivasyon','Passivation'),yn(su.passivation)],[L('İzlenebilirlik','Trackability'),yn(su.trackable)],[L('Parlaklık azaltma','Brightness mitigation'),yn(su.brightness)],[L('Güneş hücresi verimi','Solar cell efficiency'),pct(su.solar)],[L('Fırlatma emisyonu dengeleme','Launch emissions offset'),yn(su.carbon)],[L('Yeniden kullanılabilir fırlatıcı','Reusable launcher'),yn(su.reusable)],[L('İtki sistemi','Propulsion'),PROP[su.prop]?L(PROP[su.prop].tr,PROP[su.prop].en):su.prop]]],
    [L('Finans','Finance'),[[L('Fırlatma','Launch'),nn(f.launch)+' M$'],[L('Geliştirme, üretim','Development, build'),nn(f.dev)+' M$'],[L('Yer segmenti','Ground segment'),nn(f.ground)+' M$'],[L('Hibe','Grant'),nn(f.grant)+' M$'],[L('Operasyon','Operations'),nn(f.opex)+' M$/'+yr],[L('Sigorta ve hukuk','Insurance and legal'),nn(f.ins)+' M$/'+yr],[L('Ana hizmet','Core service'),nn(f.primary)+' M$/'+yr],[L('Yan hizmetler','Secondary services'),nn(f.secondary)+' M$/'+yr],[L('Kamu sözleşmeleri','Government'),nn(f.gov)+' M$/'+yr],[L('Veri ve lisans','Data and licensing'),nn(f.data)+' M$/'+yr],[L('Ortaklıklar','Partnerships'),nn(f.partner)+' M$/'+yr],[L('Büyüme / ilk yıl kapasite','Growth / first-year utilisation'),pct(f.growth)+' / '+pct(f.ramp)],...(nz(f.pgrow)||nz(f.cgrow)?[[L('Yıllık fiyat değişimi / gider artışı','Yearly price change / cost increase'),pct(nz(f.pgrow))+' / '+pct(nz(f.cgrow))]]:[]),...(nz(f.tax)?[[L('Kurumlar vergisi','Corporate tax'),pct(nz(f.tax))]]:[]),...(nz(f.loan)?[[L('Kredi / faiz / vade','Loan / interest / term'),`${nn(f.loan)} M$ / ${pct(nz(f.rate))} / ${nf(f.term)} ${ys}`]]:[]),...(f.altc?[[L('Maliyetlerin girildiği irtifa','Altitude your costs refer to'),uu(f.altRef,' km')],[L('100 km yükselince gelir değişimi','Revenue change per 100 km higher'),pct(nz(f.altRev))]]:[]),...moreInputs(R).fin,[L('İskonto / hedef IRR','Discount / target IRR'),pct(f.discount)+' / '+pct(f.target)],[L('Ufuk / fırlatma başarısı','Horizon / launch success'),`${nf(f.horizon)} ${ys} / ${pct(f.succ)}`],[L('Fırlatma sınıfı / fiyat','Launch class / price'),`${LCL[f.lclass]?L(LCL[f.lclass].tr,LCL[f.lclass].en):f.lclass} · ${fmt(nz(f.ppk)||6500,0)} $/kg`],[L('Yenileme yatırımı','Renewal investment'),yn(f.replace)],[L('Rapor para birimi','Report currency'),U+(f.cur!=='USD'?` (1 USD = ${fmt(f.fx[f.cur],4)})`:'')]]],
    ...(S.mkt.on?[[L('Pazar','Market'),[...REVK.filter(k=>nz(S.mkt[k].n)).map(k=>[REVN()[k],`${fmt(S.mkt[k].n,0)} × ${pctS(nz(S.mkt[k].win)/100)} × ${fmt(S.mkt[k].price,0)} ${L('bin $','k$')}`]),[L('Yıllık müşteri kaybı','Yearly customer loss'),pctS(nz(S.mkt.churn)/100)],[L('Müşteri kazanma maliyeti','Customer acquisition cost'),fmt(S.mkt.cac,0)+' '+L('bin $','k$')]]]]:[]),
    [L('Yatırım turları','Funding rounds'),[[L('Kasadaki para','Cash in hand'),nn(S.fund.cash)+' M$'],...FR.filter(k=>nz(S.fund[k].amt)).map(k=>[FRN()[k],`${nn(S.fund[k].amt)} M$ / ${nn(S.fund[k].pre)} M$, ${L('ay','month')} ${nz(S.fund[k].m)}`]),[L('Çalışan havuzu','Employee pool'),pctS(nz(S.fund.pool)/100)],[L('Çıkış çarpanı','Exit multiple'),nf(nz(S.fund.exit))+'×'],...(S.fund.pref?[[L('Yatırımcı önce parasını geri alır','Investors get their money back first'),yn(1)]]:[]),...(S.fund.slip!==100?[[L('Fırlatma gecikirse aylık harcama','Monthly spending if the launch is late'),pctS(nz(S.fund.slip)/100)]]:[])]],
    ...(imgOn()?[[L('Görüntüleme','Imaging'),[[L('Hedef','Target'),`${nf(S.img.lat)}° / ${nf(S.img.lon)}°`],[L('Bölge / şerit','Region / swath'),`${nf(S.img.size)} / ${nf(S.img.swath)} km`],[L('En büyük yana yatma','Max off-nadir'),uu(S.img.ang,'°')],[L('Yalnızca gündüz','Daylight only'),yn(S.img.day)],[L('Hedef tekrar süresi','Target revisit'),uu(S.img.rev,' '+L('saat','h'))],...moreInputs(R).img]]]:[]),
    [L('Plan','Plan'),[[L('Planlanan fırlatma','Planned launch'),S.plan.launch||'–'],[L('Geliştirme süresi','Development time'),uu(S.plan.dev,' '+L('ay','mo'))]]]]}
// Verilerden üretilen yorum: yönetici özeti metni ve her bölüm için öne çıkanlar
function insights(R){
  const b=R.fin.base,F=R.fin,o=R.o,E=R.eng,X=R.x,cs=conjStats(R),A=R.acts||actions(S,R),nA=Math.min(5,A.length),g5=A.slice(0,nA).reduce((s,a)=>s+a.g,0),V=VERD()[R.verdict],nm=S.m.name||L('Proje','The project'),K=RISK(),G2=GRP();
  const rt=[...R.risk.list].sort((a,c)=>c.s-a.s)[0],yr=L('yıl','yr'),ys=L('yıl','yrs'),irr=b.irr==null?'–':pct(fmt(b.irr*100,1)),pb=b.payback==null?L(`${b.H} yıllık ufukta geri dönmüyor`,Tx`does not pay back within ${b.H} years`):L(`${fmt(b.payback,1)} yılda geri dönüyor`,Tx`pays back in ${fmt(b.payback,1)} years`);
  const life=R.sus.end,rule=life<=5?L('görev sonrası 5 yıl kuralı itkisiz de sağlanıyor','the 5-year post-mission rule is met even without propulsion'):life<=25?L('25 yıl kuralı sağlanıyor; 5 yıl kuralı için aktif yörüngeden çıkış gerekiyor','the 25-year rule is met; the 5-year rule needs active de-orbit'):L('aktif yörüngeden çıkış zorunlu','active de-orbit is mandatory');
  const sg=R.sus.groups.map(([k,arr,max])=>[k,arr.reduce((a,c)=>a+c[1],0),max]).sort((a,c)=>a[1]/a[2]-c[1]/c[2])[0];
  const rv=revParts(R),rt2=rv.reduce((a,p)=>a+p[1],0)||1,top=[...rv].sort((a,c)=>c[1]-a[1])[0],sens=[...F.sens].sort((a,c)=>Math.max(Math.abs(c.lo),Math.abs(c.hi))-Math.max(Math.abs(a.lo),Math.abs(a.hi)))[0],SN={rev:L('gelir','revenue'),capex:L('yatırım','capex'),opex:L('işletme gideri','operating cost'),growth:L('büyüme','growth')};
  const inBand=R.h>=R.T.r[0]&&R.h<=R.T.r[1],c=E.con,l=E.link,p=E.pow,pr=E.prop,Rg=R.reg,P=CJ.cur;
  const narr=[
    L(`${nm}, ${altS(R)} km irtifada ve ${fmt(R.inc,1)}° eğimde ${fmt(R.count,0)} uydudan oluşan bir ${R.T.tr} girişimidir. Genel skor ${fmt(R.overall,1)} / 100 ile “${V[0]}” düzeyindedir: ${V[1].replace(/\.$/,'')}.`,Tx`${nm} is a ${Tx(R.T.en)} venture with ${fmt(R.count,0)} satellites at ${altS(R)} km and ${fmt(R.inc,1)}°. The overall score is ${fmt(R.overall,1)} / 100, rated “${V[0]}”: ${V[1].replace(/\.$/,'')}.`),
    L(`Baz senaryoda net bugünkü değer ${cm(b.npv)} ${cu()}, iç verim oranı ${irr}; yatırım ${pb}. Monte Carlo benzetiminde değer yaratma olasılığı %${fmt(X.mc.prob*100,0)}, kötümser senaryoda NPV ${cm(F.pess.npv)} ${cu()}.`,Tx`In the base case NPV is ${cm(b.npv)} ${cu()} and IRR ${irr}; the investment ${pb}. Monte Carlo gives a ${fmt(X.mc.prob*100,0)}% chance of creating value; the pessimistic NPV is ${cm(F.pess.npv)} ${cu()}.`),
    Rg.miss?L(`Mevzuatta ${Rg.miss} zorunlu madde eksik; kalan izinler için gerçekçi süre en az ${Rg.months} ay.`,Tx`${Rg.miss} mandatory regulatory items are missing; the remaining permits need at least ${Rg.months} months.`):L('Zorunlu mevzuat maddelerinin tamamı karşılanmış.','All mandatory regulatory items are covered.'),
    L(`Doğal yörünge ömrü ${fmtLife(life)}; ${rule}. En yüksek risk ${K[rt.k][0].toLocaleLowerCase('tr')} (${fmt(rt.s,0)}/100); filonun görev boyunca çarpışma olasılığı ${sci(cs.pLife)}.`,Tx`Natural orbit lifetime is ${fmtLife(life)}; ${rule}. The highest risk is ${lcN(K[rt.k][0])} (${fmt(rt.s,0)}/100); the fleet's collision probability over the mission is ${sci(cs.pLife)}.`),
    nA&&g5>.5?L(`Öncelikli ilk ${nA} adım uygulanırsa genel skor yaklaşık ${fmt(Math.min(100,R.raw+g5),0)} puana çıkar.`,Tx`Applying the first ${nA} priority actions would lift the overall score to about ${fmt(Math.min(100,R.raw+g5),0)}.`)+(capNote(R,R.raw+g5)&&' '+capNote(R,R.raw+g5)):''].filter(Boolean);
  return {narr,
    orbit:[inBand?L(`İrtifa, ${R.T.tr} için önerilen ${R.T.r[0]}–${R.T.r[1]} km aralığında.`,Tx`Altitude is inside the ${R.T.r[0]}–${R.T.r[1]} km band recommended for ${Tx(R.T.en)}.`):L(`İrtifa önerilen ${R.T.r[0]}–${R.T.r[1]} km aralığının dışında.`,Tx`Altitude is outside the recommended ${R.T.r[0]}–${R.T.r[1]} km band.`),
      L(`Doğal yörünge ömrü ${fmtLife(life)}: ${rule}.`,Tx`Natural orbit lifetime ${fmtLife(life)}: ${rule}.`),
      L(`Bir tur ${fmt(o.period,1)} dk sürer; en uzun gölge ${fmt(eclM(R),1)} dk (turun %${fmt(eclM(R)/o.period*100,0)} kadarı). Günde ${fmt(o.revs,1)} tur.`,Tx`One revolution takes ${fmt(o.period,1)} min, up to ${fmt(eclM(R),1)} min of it in eclipse (${fmt(eclM(R)/o.period*100,0)}%). ${fmt(o.revs,1)} revolutions a day.`),
      o.isSSO?L('Yörünge güneş eşzamanlı: her geçiş aynı yerel saatte.','The orbit is sun-synchronous: every pass is at the same local time.'):L(`Güneş eşzamanlı eğim ${fmt(o.sso,2)}° olurdu; düğüm günde ${fmt(o.prec,2)}° kayıyor.`,Tx`The sun-synchronous inclination would be ${fmt(o.sso,2)}°; the node drifts ${fmt(o.prec,2)}° a day.`)],
    eng:[L(`Anlık kapsama %${fmt(c.cov*100,0)}. ${contTxt(c)}`,Tx`Instantaneous coverage ${fmt(c.cov*100,0)}%. ${contTxt(c)}`),
      E.st.some(s=>s.passes)?(g=>L(`Yer istasyonlarıyla günde ${fmt(E.contact,0)} dk temas; en iyi istasyonda (${g.n}) iki geçiş arası en çok ${fmt(g.gap,1)} saat.`,Tx`${fmt(E.contact,0)} min/day of ground contact; at the best station (${g.n}) the longest gap between passes is ${fmt(g.gap,1)} h.`))(E.st.filter(s=>s.passes).sort((a,c)=>a.gap-c.gap)[0]):E.st.length?L('Seçili yer istasyonlarının hiçbiri bu yörüngeden görünmüyor.','None of the selected ground stations can see this orbit.'):L('Yer istasyonu seçilmedi.','No ground station selected.'),
      l?L(`Bağlantı marjı ${fmt(l.margin,1)} dB (${l.margin>=3?'yeterli':l.margin>=0?'sınırda':'yetersiz'}); uydu başına günde ~${fmt(l.gb,1)} GB veri.`,Tx`Link margin ${fmt(l.margin,1)} dB (${l.margin>=3?Tx('sufficient'):l.margin>=0?Tx('marginal'):Tx('insufficient')}); ~${fmt(l.gb,1)} GB per satellite a day.`):L('Frekans bandı seçilmedi.','No frequency band chosen.'),
      L(`Güç sisteminin uydu kütlesindeki payı %${fmt(p.frac*100,0)}; yakıt ${pr.m==null?'yok (itki sistemi seçilmedi)':`%${fmt(pr.frac*100,1)} (${fmt(pr.m,1)} kg)`}.`,Tx`The power system is ${fmt(p.frac*100,0)}% of satellite mass; propellant ${pr.m==null?Tx('none (no propulsion chosen)'):Tx`${fmt(pr.frac*100,1)}% (${fmt(pr.m,1)} kg)`}.`)],
    sus:[L(`Sürdürülebilirlik skoru ${fmt(R.sus.score,1)} / 100.`,Tx`Sustainability score ${fmt(R.sus.score,1)} / 100.`),L(`En zayıf grup: ${G2[sg[0]]} (${fmt(sg[1],1)} / ${sg[2]}).`,Tx`Weakest group: ${G2[sg[0]]} (${fmt(sg[1],1)} / ${sg[2]}).`),
      ...R.flags.filter(x=>x.tab==='sustainability').slice(0,2).map(x=>L(x.tr,x.en))],
    fin:[L(`NPV ${cm(b.npv)} ${cu()}, IRR ${irr} (hedef ${pct(S.fin.target)}); ${pb}.`,Tx`NPV ${cm(b.npv)} ${cu()}, IRR ${irr} (target ${pct(S.fin.target)}); ${pb}.`),
      L(`Değer yaratma olasılığı %${fmt(X.mc.prob*100,0)}; P10–P90 aralığı ${cm(X.mc.p10)} … ${cm(X.mc.p90)} ${cu()}.`,Tx`Probability of creating value ${fmt(X.mc.prob*100,0)}%; P10–P90 range ${cm(X.mc.p10)} … ${cm(X.mc.p90)} ${cu()}.`),
      L(`NPV en çok ${SN[sens.k]} varsayımına duyarlı (${cm(sens.lo)} / +${cm(sens.hi)} ${cu()}).`,Tx`NPV is most sensitive to ${SN[sens.k]} (${cm(sens.lo)} / +${cm(sens.hi)} ${cu()}).`),
      L(`Gelirin tek kalemden (${top[0].toLocaleLowerCase('tr')}) gelen payı %${fmt(top[1]/rt2*100,0)}.`,Tx`${fmt(top[1]/rt2*100,0)}% of revenue comes from one stream (${lcN(top[0])}).`)],
    reg:[L(`Durum: ${STAT()[Rg.status][0]} · zorunlu ${Rg.md}/${Rg.man}, önerilen ${Rg.rd}/${Rg.rec}.`,Tx`Status: ${STAT()[Rg.status][0]} · mandatory ${Rg.md}/${Rg.man}, recommended ${Rg.rd}/${Rg.rec}.`),
      Rg.miss?L(`Lisansı engelleyen ${Rg.miss} eksik var; en az ${Rg.months} ay sürer.`,Tx`${Rg.miss} gaps block the licence; they take at least ${Rg.months} months.`):L('Lisansı engelleyen eksik yok.','Nothing blocks the licence.')],
    risk:[L(`En yüksek risk: ${K[rt.k][0]} (${fmt(rt.s,0)}/100). Ortalama risk ${fmt(R.risk.avg,0)}.`,Tx`Highest risk: ${K[rt.k][0]} (${fmt(rt.s,0)}/100). Average risk ${fmt(R.risk.avg,0)}.`),
      L(`Uydu başına yılda ${fmt(cs.c1,cs.c1<10?1:0)} yakın geçiş (<1 km), ortalama bağıl hız ${fmt(cs.vr,1)} km/s.`,Tx`${fmt(cs.c1,cs.c1<10?1:0)} close approaches (<1 km) per satellite a year at ${fmt(cs.vr,1)} km/s on average.`),
      L(`Filonun görev boyunca çarpışma olasılığı ${sci(cs.pLife)} (manevrasız).`,Tx`Fleet collision probability over the mission: ${sci(cs.pLife)} (no manoeuvres).`),
      ...(P?[L(`Örnek çarpışma (${P.ob.n}): ${fmt(P.ke/1000,1)} GJ, ${P.cat?'katastrofik':'katastrofik değil'}, ~${fmt(P.N10,0)} izlenebilir parça.`,Tx`Sample collision (${P.ob.n}): ${fmt(P.ke/1000,1)} GJ, ${P.cat?Tx('catastrophic'):Tx('non-catastrophic')}, ~${fmt(P.N10,0)} trackable fragments.`)]:[])],
    plan:R.plan.ok?[L(`Fırlatmaya ${R.plan.toL} ay var; geliştirme ${R.plan.dev} ay.`,Tx`Launch is ${R.plan.toL} months away; development takes ${R.plan.dev} months.`),...R.flags.filter(x=>x.tab==='plan').slice(0,2).map(x=>L(x.tr,x.en))]:[L('Fırlatma tarihi seçilmedi.','No launch date chosen.')]}}
function execBlocks(R){
  const V=VERD()[R.verdict],{rows,str,weak}=swList(R),A=(R.acts||actions(S,R)).slice(0,5),b=R.fin.base,cs=conjStats(R);
  return [{t:'sec',n:null,title:L('Yönetici özeti','Executive summary'),sub:`${S.m.name||L('Adsız proje','Untitled project')} · ${L(R.T.tr,R.T.en)}`},
    {t:'notes',items:[[sTone(R.overall),`${V[0]} · ${fmt(R.overall,1)} / 100`,V[1]]]},...gateRep(R),
    {t:'p',x:insights(R).narr.join(' ')},
    {t:'chart',f:(R,W,th)=>chRadar(radarVals(R),W,th,175),w:320},
    {t:'table',cols:[[L('Bileşen','Component'),.46],[L('Skor','Score'),.18,'r'],[L('Ağırlık','Weight'),.18,'r'],[L('Katkı','Contribution'),.18,'r']],
      rows:[...rows.map(([k,n,v])=>[n,{v:fmt(v,1),t:sTone(v),b:1},pct(WEIGHTS[k]),fmt(v*WEIGHTS[k]/100,1)]),...capLine(R).map(([n,v])=>[n,'','',v]),[{v:L('Genel','Overall'),b:1},'','',{v:fmt(R.overall,1),b:1}]]},
    {t:'kpis',items:[K4('NPV',cm(b.npv),cu(),b.npv>0?'good':'bad'),K4('IRR',b.irr==null?'–':fmt(b.irr*100,1),'%'),K4(L('Geri dönüş','Payback'),b.payback==null?'–':fmt(b.payback,1),L('yıl','yrs')),K4(L('Toplam yatırım','Total investment'),cm(b.capex),cu()),
      K4(L('NPV > 0 olasılığı','P(NPV > 0)'),fmt(R.x.mc.prob*100,0),'%',sTone(R.x.mc.prob*100)),K4(L('Doğal yörünge ömrü','Natural orbit life'),fmtLife(R.o.decay)),K4(L('Ömür boyu çarpışma','Lifetime collision'),sci(cs.pLife),L(`${fmt(R.count,0)} uydu`,Tx`${fmt(R.count,0)} sats`)),K4(L('Eksik zorunlu madde','Missing mandatory items'),String(R.reg.miss||0),'',R.reg.miss?'bad':'good')]},
    (()=>{const g=str.length?str:[L('Henüz öne çıkan güçlü yön yok','No standout strength yet')],w=weak.length?weak:[L('Belirgin zayıf yön yok','No clear weakness')],n=Math.max(g.length,w.length);
      return {t:'table',cols:[[L('Güçlü yönler','Strengths'),.5],[L('Zayıf yönler','Weaknesses'),.5]],rows:Array.from({length:n},(_,i)=>[g[i]?{v:'+  '+g[i],t:str.length?'good':'muted'}:'',w[i]?{v:'–  '+w[i],t:weak.length?'bad':'muted'}:''])}})(),
    {t:'h',x:L('Öncelikli adımlar','Priority actions')},
    A.length?{t:'table',cols:[['#',.06],[L('Adım','Action'),.74],[L('Skor kazancı','Score gain'),.2,'r']],rows:A.map((a,i)=>[String(i+1),L(a.tr,a.en),{v:'+'+fmt(a.g,1),t:'good',b:1}])}:{t:'p',x:L('İşaretlenecek açık madde kalmadı.','No open checklist items left.')},
    ...(()=>{const I=insights(R),sn=[[L('Görev ve yörünge','Mission and orbit'),I.orbit],[L('Mühendislik','Engineering'),I.eng],[L('Sürdürülebilirlik','Sustainability'),I.sus],[L('Finans','Finance'),I.fin],[L('Mevzuat','Compliance'),I.reg],[L('Risk','Risk'),I.risk],[L('Plan','Plan'),I.plan]];
      return [{t:'h',x:L('Bölüm bölüm sonuçlar','Results by section')},{t:'table',cols:[[L('Bölüm','Section'),.22],[L('Bulgular','Findings'),.78]],rows:sn.map(([n,a])=>[{v:n,b:1},a.join('\n')])}]})()]}
function repBlocks(R,imgs,app=true){
  const o=R.o,F=R.fin,b=F.base,E=R.eng,X=R.x,T=R.T,f=S.fin,K=RISK(),LV=LVL(),B=[],cn=clsN();
  const yr=L('yıl','yr'),ys=L('yıl','yrs'),mo=L('ay','mo'),M2=v=>cm(v)+' '+cu(),I=insights(R);
  // 1 Görev ve yörünge
  B.push({t:'sec',n:1,title:L('Görev ve yörünge','Mission and orbit'),sub:`${L(T.tr,T.en)} · ${L(`${fmt(R.count,0)} uydu × ${fmt(R.mass,0)} kg · ${R.life} yıl`,Tx`${fmt(R.count,0)} satellites × ${fmt(R.mass,0)} kg · ${R.life} years`)}`},{t:'key',items:I.orbit},
    {t:'kpis',items:[K4(L('İrtifa','Altitude'),altS(R),'km'),K4(L('Eğim','Inclination'),fmt(R.inc,2),'°'+(o.isSSO?' · SSO':'')),K4(L('Periyot','Orbital period'),fmt(o.period,1),L('dk','min')),K4(L('Yörünge hızı','Orbital speed'),fmt(o.v,2),'km/s'),
      K4(L('Tur / gün','Revs / day'),fmt(o.revs,2)),K4(L('En uzun gölge','Max eclipse'),fmt(eclM(R),1),L('dk','min')),K4(L('Kapsama yarıçapı','Coverage radius'),fmt(o.cov,0),'km'),K4(L('Enlem kapsaması','Latitude reach'),'±'+fmt(o.maxLat,1),'°')]});
  if(imgs.globe)B.push({t:'img',src:imgs.globe.src,r:imgs.globe.r,cap:L(`Yörüngeniz (turuncu) ve ${TLE?fmt(TLE.objs.length,0)+' izlenen nesne':'temsili nesneler'}; rapor anındaki konumlar.`,Tx`Your orbit (orange) and ${TLE?fmt(TLE.objs.length,0)+Tx(' tracked objects'):Tx('illustrative objects')}; positions at report time.`)});
  B.push({t:'h',x:L('İrtifa cetveli','Altitude ruler')},{t:'chart',f:chRuler,cap:L('Gri alan nesne yoğunluğu, yeşil bant iş modeli için önerilen irtifa aralığıdır.','Grey: object density; green band: the recommended altitude range for the business model.')},
    {t:'h',x:L('Yörünge değerlendirmesi','Orbit assessment')},{t:'notes',items:orbitNotes(R).map(([t,a,c])=>[tKey(t),a,c])},
    {t:'h',x:L('Uzay havası ve yörünge ömrü','Space weather and orbit lifetime')},{t:'p',x:swInfoText(S,R)},
    {t:'table',cols:[[L('Parametre','Parameter'),.32],[L('Değer','Value'),.18,'r'],[L('Parametre','Parameter'),.32],[L('Değer','Value'),.18,'r']],rows:[
      [L('Güneş eşzamanlı eğim','SSO inclination'),fmt(o.sso,2)+'°',L('Düğüm kayması','Nodal drift'),fmt(o.prec,2)+L('°/gün','°/day')],
      [L('Güneş akısı F10.7','Solar flux F10.7'),fmt(R.F,0)+' sfu',L('Nesne yoğunluğu','Object density'),fmt(R.density,0)+' / 100'],
      [L('İrtifa koruma','Station-keeping'),'~'+fmt(o.dvKeep,0)+' m/s/'+yr,L('Yörüngeden çıkış Δv','De-orbit Δv'),'~'+fmt(o.dvDeorbit,0)+' m/s'],
      [L('Doğal yörünge ömrü','Natural orbit lifetime'),fmtLife(o.decay),L('Toplam kütle','Total mass'),fmt(R.count*R.mass/1000,2)+' t'],
      [L('Yarı büyük eksen','Semi-major axis'),fmt(o.a,0)+' km',L('Gölge oranı','Eclipse fraction'),pct(fmt(eclM(R)/o.period*100,1))],
      [L('Yörünge periyodu','Orbital period'),fmt(o.period,2)+' '+L('dk','min'),L('Günlük tur','Revolutions a day'),fmt(o.revs,2)],
      [L('Yer kapsama yarıçapı (10°)','Ground coverage radius (10°)'),fmt(o.cov,0)+' km',L('Ulaşılan en yüksek enlem','Highest latitude reached'),'±'+fmt(o.maxLat,1)+'°'],
      [L('Güneş eşzamanlı mı','Sun-synchronous'),o.isSSO?L('evet','yes'):L('hayır','no'),L('Görev süresi / doğal ömür','Mission / natural lifetime'),fmt(R.life/Math.max(o.decay,.01),2)+'×']]},
    {t:'h',x:L('İrtifaya göre doğal yörünge ömrü','Natural orbit lifetime by altitude')},{t:'chart',f:chDecay,cap:L(`F10.7 = ${fmt(R.F,0)} sfu güneş akısıyla hesaplanmıştır. Turuncu nokta sizin irtifanız; kesikli çizgiler görev sonrası yörüngeden çıkış kurallarıdır. Yeşil bant iş modeli için önerilen irtifa aralığıdır.`,Tx`Computed with current solar activity (F10.7 = ${fmt(R.F,0)} sfu). Orange dot: your altitude; dashed lines: post-mission disposal rules. Green band: recommended altitude range for the business model.`)},
    {t:'h',x:L('İrtifa taraması','Altitude scan')},{t:'chart',f:chScan,cap:X.best[0]!==R.h?L(`Önerilen aralıkta en yüksek skor ${X.best[0]} km'de (${fmt(X.best[1],1)}, +${fmt(X.best[1]-R.overall,1)} puan). Turuncu nokta mevcut tasarım.`,Tx`Best score inside the recommended band is at ${X.best[0]} km (${fmt(X.best[1],1)}, +${fmt(X.best[1]-R.overall,1)} pts). Orange dot: current design.`):L('Seçilen irtifa önerilen aralıktaki en iyi skora sahip.','The chosen altitude already has the best score in the recommended band.')});
  B.push(...altBlocks(R));
  // 2 Mühendislik
  const c=E.con,l=E.link,p=E.pow,pr=E.prop;
  B.push({t:'sec',n:2,title:L('Mühendislik bütçeleri','Engineering budgets'),sub:L('Kapsama, yer teması, bağlantı, güç ve yakıt','Coverage, ground contact, link, power and propellant')},{t:'key',items:I.eng},
    {t:'kpis',items:[K4(L('Ayak izi yarıçapı','Footprint radius'),fmt(c.foot,0),'km'),K4(L('Düzlem × uydu','Planes × satellites'),c.planes+' × '+c.spp),K4(L('Anlık kapsama','Instantaneous coverage'),fmt(c.cov*100,0),'%',c.cont?'good':'warn'),K4(L('Küresel süreklilik için','For global continuity'),String(c.reqTotal),L('uydu','sats'))]},
    {t:'notes',items:[[c.cont?'good':'warn',c.cont?L('Kesintisiz kapsama sağlanıyor','Continuous coverage achieved'):c.est?L('Kesintisizlik olası, doğrulanmalı','Continuity is likely but unconfirmed'):L('Kapsama kesintili','Coverage has gaps'),(c.est?contTxt(c)+' ':'')+L(`Sürekli şerit için düzlem başına en az ${c.smin} uydu gerekir; küresel süreklilik için yaklaşık ${c.reqTotal} uydu (${c.reqP} düzlem × ${c.reqS}).`,Tx`A continuous street needs at least ${c.smin} satellites per plane; global continuity takes about ${c.reqTotal} satellites (${c.reqP} planes × ${c.reqS}).`)]]},
    {t:'table',cols:[[L('Takımyıldız','Constellation'),.34],[L('Değer','Value'),.16,'r'],[L('Gereksinim','Requirement'),.34],[L('Değer','Value'),.16,'r']],rows:[[L('Yörünge düzlemi','Orbital planes'),String(c.planes),L('Sürekli şerit için uydu/düzlem','Sats per plane for a continuous street'),String(c.smin)],[L('Düzlem başına uydu','Satellites per plane'),String(c.spp),L('Kesintisiz kapsama için düzlem','Planes for continuous coverage'),c.pneed==null?'–':String(c.pneed)],[L('Ayak izi yarıçapı','Footprint radius'),fmt(c.foot,0)+' km',L('Küresel süreklilik (düzlem × uydu)','Global continuity (planes × sats)'),`${c.reqP} × ${c.reqS} = ${c.reqTotal}`],[L('En düşük yükseklik açısı','Minimum elevation'),E.elev+'°',L('Anlık kapsama','Instantaneous coverage'),pct(fmt(c.cov*100,0))]]});
  if(imgs.map)B.push({t:'img',src:imgs.map.src,r:imgs.map.r,cap:L('Yer izi: kalın çizgi ilk üç tur, ince çizgi bir günün tamamı; halkalar seçili yer istasyonlarının görüş alanı.','Ground track: bold line is the first three revolutions, thin line a full day; rings are the selected stations\u2019 visibility.')});
  B.push({t:'h',x:L(`Yer istasyonu teması · ${fmt(E.contact,0)} dk/gün`,Tx`Ground station contact · ${fmt(E.contact,0)} min/day`)},
    E.st.length?{t:'table',cols:[[L('İstasyon','Station'),.4],[L('Geçiş/gün','Passes/day'),.2,'r'],[L('Temas dk/gün','Contact min/day'),.2,'r'],[L('En uzun boşluk','Longest gap'),.2,'r']],rows:E.st.map(s=>[s.n,s.passes?fmt(s.passes,1):'–',s.passes?fmt(s.min,0):{v:L('görünmüyor','not visible'),t:'bad'},s.passes?fmt(s.gap,1)+L(' sa',' h'):'–'])}:{t:'p',x:L('Yer istasyonu seçilmedi.','No ground station selected.')},
    {t:'h',x:L('Bağlantı bütçesi','Link budget')},
    l?{t:'table',cols:[[L('Kalem','Item'),.65],[L('Değer','Value'),.35,'r']],rows:[['EIRP',fmt(l.eirp,1)+' dBW'],[L(`Eğik menzil (${E.elev}° yükseklik)`,Tx`Slant range (${E.elev}° elevation)`),fmt(l.d,0)+' km'],[L(`Serbest uzay kaybı (${nf(l.f)} GHz)`,Tx`Free-space path loss (${nf(l.f)} GHz)`),'−'+fmt(l.fspl,1)+' dB'],[L('Atmosfer, yağmur ve yöneltme kaybı','Atmosphere, rain and pointing loss'),'−'+fmt(l.atm+1,1)+' dB'],['C/N₀',fmt(l.cn0,1)+' dBHz'],[`Eb/N₀ (${fmt(l.rate,l.rate<1?3:0)} Mbps)`,fmt(l.ebn0,1)+' dB'],
      [{v:L('Marj (gerekli 4,5 dB)','Margin (4.5 dB required)'),b:1},{v:fmt(l.margin,1)+' dB',b:1,t:l.margin>=3?'good':l.margin>=0?'warn':'bad'}],[L('3 dB marjla en yüksek hız','Highest rate at 3 dB margin'),fmt(l.maxRate,l.maxRate<10?1:0)+' Mbps'],[L('Günlük indirilebilir veri (uydu başına)','Daily downlink (per satellite)'),fmt(l.gb,1)+' GB']]}:{t:'notes',items:[['warn',L('Frekans bandı seçilmedi','No frequency band chosen')]]},
    {t:'h',x:L('Güç bütçesi','Power budget')},{t:'kpis',n:5,items:[K4(L('Panel gücü (ömür sonu)','Array power (EOL)'),fmt(p.psa,0),'W'),K4(L('Panel alanı','Array area'),fmt(p.area,2),'m²'),K4(L('Batarya','Battery'),fmt(p.batt,0),'Wh'),K4(L('Şarj çevrimi','Charge cycles'),fmt(p.cycles/1000,1),L('bin','k')),K4(L('Güç sistemi kütlesi','Power mass'),fmt(p.battKg+p.arrKg,1),'kg')]},
    {t:'p',z:7.8,c:PAL.muted,x:L(`Varsayımlar: ${fmt(p.Te,0)} dk gölge, %30 deşarj derinliği, yılda %2,5 hücre bozulması, 150 Wh/kg batarya, 2,8 kg/m² panel. Ortalama tüketim ${fmt(p.P,0)} W.`,Tx`Assumptions: ${fmt(p.Te,0)} min eclipse, 30% depth of discharge, 2.5% cell degradation a year, 150 Wh/kg battery, 2.8 kg/m² array. Average load ${fmt(p.P,0)} W.`)},
    {t:'chart',f:chPower,cap:L(`İki yörünge boyunca: güneşte panel ${fmt(p.psa,0)} W üretir, gölgede ${fmt(p.P,0)} W yük bataryadan karşılanır. Batarya %${fmt(100-p.dod*100,0)}'e kadar boşalır (tasarım deşarj derinliği %30); görev boyunca ${fmt(p.cycles/1000,1)} bin şarj çevrimi.`,Tx`Over two orbits: in sunlight the array gives ${fmt(p.psa,0)} W; in eclipse the ${fmt(p.P,0)} W load runs on the battery, which drops to ${fmt(100-p.dod*100,0)}% (30% design depth of discharge); ${fmt(p.cycles/1000,1)}k charge cycles over the mission.`)},
    {t:'h',x:L('Yakıt bütçesi','Propellant budget')},
    {t:'table',cols:[[L('Kalem','Item'),.65],['Δv',.35,'r']],rows:[[L(`İrtifa koruma (${R.life} yıl)`,Tx`Station-keeping (${R.life} yr)`),fmt(pr.dvK,0)+' m/s'],[L('Yörüngeden çıkış','De-orbit'),fmt(pr.dvD,0)+' m/s'],[L('Çarpışma önleme','Collision avoidance'),fmt(pr.dvC,0)+' m/s'],...(pr.dvR?[[L('Çalışma yörüngesine çıkış','Reaching the working orbit'),fmt(pr.dvR,0)+' m/s']]:[]),[{v:L('Toplam (%10 paylı)','Total (10% margin)'),b:1},{v:fmt(pr.dv,0)+' m/s',b:1}],
      [L('Özgül itki','Specific impulse'),pr.isp?pr.isp+' s':{v:L('itki yok','no propulsion'),t:'bad'}],[L('Yakıt kütlesi / kütle oranı','Propellant mass / fraction'),pr.m==null?'–':fmt(pr.m,1)+' kg · '+pct(fmt(pr.frac*100,1))]]});
  B.push(...engSecs(R).flatMap(secRep),...imgBlocks(R));
  // 3 Sürdürülebilirlik
  const G2=GRP(),SL=susLabels();
  B.push({t:'sec',n:3,title:L('Sürdürülebilirlik','Sustainability'),sub:L(`Skor ${fmt(R.sus.score,1)} / 100`,Tx`Score ${fmt(R.sus.score,1)} / 100`)},{t:'key',items:I.sus},
    {t:'bars',items:R.sus.groups.map(([k,arr,max])=>{const g=arr.reduce((a,c)=>a+c[1],0);return [G2[k],g,max,sTone(g/max*100),`${fmt(g,1)} / ${max}`]})},
    {t:'table',cols:[[L('Ölçüt','Criterion'),.56],[L('Grup','Group'),.24],[L('Puan','Points'),.2,'r']],rows:R.sus.groups.flatMap(([k,arr])=>arr.map(([i,g,m])=>[L(SL[i][0],SL[i][1]),G2[k],{v:`${fmt(g,1)} / ${m}`,t:g>=m?'good':g>0?'warn':'bad',b:1}]))},
    {t:'notes',items:R.flags.filter(x=>x.tab==='sustainability').map(x=>[x.t,L(x.tr,x.en)])},
    {t:'h',x:L('Yörüngeden çıkış kuralları','De-orbit rules')},{t:'table',cols:[[L('Kural','Rule'),.4],[L('Sınır','Limit'),.15,'r'],[L('Doğal ömür','Natural lifetime'),.2,'r'],[L('İtkisiz durum','Without propulsion'),.25,'r']],rows:[['FCC (2024)',5],['IADC',25]].map(([n,y])=>[n,y+' '+ys,fmtLife(R.sus.end),R.sus.end<=y?{v:L('sağlanıyor','met'),t:'good',b:1}:{v:L('aktif çıkış gerekir','active de-orbit needed'),t:'warn',b:1}])},
    ...susMore(R).flatMap(secRep),
    ...(()=>{const q=(R.acts||actions(S,R)).filter(a=>a.tab==='sustainability');return q.length?[{t:'h',x:L('İyileştirme fırsatları','Improvement opportunities')},{t:'table',cols:[[L('Adım','Action'),.75],[L('Genel skora katkı','Overall score gain'),.25,'r']],rows:q.map(a=>[L(a.tr,a.en),{v:'+'+fmt(a.g,1),t:'good',b:1}])}]:[]})());
  // 4 Finans
  const P3=FINP(),sc=[[L('Kötümser','Pessimistic'),F.pess,L('gelir −%25, yatırım +%20, büyüme −5 puan','revenue −25%, capex +20%, growth −5 pts')],[L('Baz','Base'),b,L('girilen değerler','your inputs')],[L('İyimser','Optimistic'),F.opt,L('gelir +%20, yatırım −%5, büyüme +5 puan','revenue +20%, capex −5%, growth +5 pts')]];
  const pbt=x=>x.payback==null?L('yok','none'):fmt(x.payback,1)+' '+ys;
  B.push({t:'sec',n:4,title:L('Finansal fizibilite','Financial feasibility'),sub:L(`Skor ${fmt(F.score,1)} / 100 · tutarlar ${cu()}`,Tx`Score ${fmt(F.score,1)} / 100 · amounts in ${cu()}`)},{t:'key',items:I.fin},
    {t:'kpis',n:5,items:[K4(L('Net bugünkü değer','Net present value'),cm(b.npv),cu(),b.npv>0?'good':'bad'),K4(L('İç verim oranı','IRR'),b.irr==null?'–':pct(fmt(b.irr*100,1)),L('hedef','target')+' '+pct(f.target),b.irr!=null&&b.irr*100>=f.target?'good':'warn'),K4(L('Geri dönüş','Payback'),b.payback==null?'–':fmt(b.payback,1),ys),K4(`ROI (${b.H} ${yr})`,b.roi==null?'–':fmt(b.roi,0),'%'),K4(L('Toplam yatırım','Total investment'),cm(b.capex),cu())]},
    {t:'chart',f:chCash,cap:L('Çizgiler: kümülatif nakit (üç senaryo). Sütunlar: baz senaryoda yıllık net nakit.','Lines: cumulative cash (three scenarios). Bars: annual net cash in the base case.')},
    {t:'h',x:L('Yıllık gelir ve gider','Annual revenue and cost')},{t:'chart',f:chRevCost,cap:L(`Baz senaryo. Gider, işletme ve sigortayı${f.replace?' ve tasarım ömrü sonunda yenileme yatırımını':''} içerir; ${cm(b.capex)} ${cu()} başlangıç yatırımı gösterilmemiştir.${b.taxT>0||b.loan>0?' Net nakit, vergi ve kredi taksitleri düşüldükten sonraki tutardır.':''}`,Tx`Base case. Cost covers operations and insurance${f.replace?Tx(' plus the renewal investment at end of design life'):''}; the initial investment of ${cm(b.capex)} ${cu()} is not shown.`+(b.taxT>0||b.loan>0?Tx(' Net cash is after tax and loan payments.'):''))},
    {t:'h',x:L('Senaryo analizi','Scenario analysis')},
    {t:'table',cols:[[L('Senaryo','Scenario'),.34],['NPV',.17,'r'],['IRR',.13,'r'],[L('Geri dönüş','Payback'),.16,'r'],[L('Ufuk sonu nakit','Cash at horizon'),.2,'r']],rows:sc.map(([n,x,d])=>[{v:n+'\n'+d,b:0},{v:M2(x.npv),t:x.npv>0?'good':'bad',b:1},x.irr==null?'–':pct(fmt(x.irr*100,1)),pbt(x),M2(x.cum)])},
    {t:'h',x:L('Duyarlılık (NPV değişimi)','Sensitivity (change in NPV)')},{t:'chart',f:chTornado},
    {t:'table',cols:[[L('Varsayım','Assumption'),.34],[L('Kötü yönde NPV','NPV, adverse'),.22,'r'],[L('İyi yönde NPV','NPV, favourable'),.22,'r'],[L('Aralık','Swing'),.22,'r']],rows:[...F.sens].map(e=>[{rev:L('Gelir ±%20','Revenue ±20%'),capex:L('Yatırım ±%20','Capex ±20%'),opex:L('Gider ±%20','Costs ±20%'),growth:L('Büyüme ±5 puan','Growth ±5 pts')}[e.k],{v:M2(b.npv+e.lo),t:b.npv+e.lo>0?'good':'bad'},{v:M2(b.npv+e.hi),t:b.npv+e.hi>0?'good':'bad'},M2(e.hi-e.lo)])},
    {t:'h',x:L('Monte Carlo benzetimi','Monte Carlo simulation')},
    {t:'kpis',items:[K4(L('NPV > 0 olasılığı','P(NPV > 0)'),fmt(X.mc.prob*100,0),'%',sTone(X.mc.prob*100)),K4('P10',cm(X.mc.p10),cu()),K4('P50',cm(X.mc.p50),cu()),K4('P90',cm(X.mc.p90),cu())]},
    {t:'chart',f:chMC,cap:L(`${fmt(X.mc.N,0)} deneme: gelir, yatırım, gider ve büyüme rastgele; yatırım ortalama %8 aşar. Fırlatma başarısızlığı (denemelerdeki payı %${fmt(X.mc.fail*100,0)}) bir yıl gecikme ve yeniden üretim getirir.`,Tx`${fmt(X.mc.N,0)} trials: revenue, capex, costs and growth vary; capex overruns 8% on average. Launch failure (${fmt(X.mc.fail*100,0)}% of trials) costs a year and a rebuild.`)},
    {t:'table',cols:[[L('Dağılım','Distribution'),.4],[L('Değer','Value'),.2,'r'],[L('Dağılım','Distribution'),.2],[L('Değer','Value'),.2,'r']],rows:[[L('P1 (en kötü %1)','P1 (worst 1%)'),M2(X.mc.lo),'P10',M2(X.mc.p10)],[L('Medyan (P50)','Median (P50)'),M2(X.mc.p50),'P90',M2(X.mc.p90)],[L('P99 (en iyi %1)','P99 (best 1%)'),M2(X.mc.hi),L('NPV > 0','NPV > 0'),pct(fmt(X.mc.prob*100,1))]]},
    {t:'h',x:L('Skor dökümü','Score breakdown')},{t:'bars',items:F.parts.map(([k,g,m])=>[P3[k],g,m,sTone(g/m*100),`${fmt(g,1)} / ${m}`])},
    {t:'h',x:L('Birim ekonomisi','Unit economics')},
    {t:'kpis',items:[K4(L('Başabaş yıllık gelir','Break-even revenue'),X.be==null?'–':cm(X.be),cu()+'/'+yr),K4(L('Gelir / başabaş','Revenue / break-even'),X.be?fmt(b.rev0/X.be,2):'–','×'),K4(L('Uydu başına yatırım','Capex per satellite'),cm(b.capex/R.count,2),cu()),K4(L('Uydu başına yıllık gelir','Revenue per satellite'),cm(b.rev0/R.count,2),cu())]},
    {t:'h',x:L('Yatırım ve gelir yapısı','Investment and revenue structure')},{t:'chart',f:chMix,cap:L(`Yatırım: fırlatma, geliştirme ve yer segmenti${nz(R.fin.f.spareCost)?' ile yedek uydular':''}${nz(f.grant)?` (hibe ${M2(nz(f.grant))} düşülmeden)`:''}. Gelir: tam kapasitede ilk yıl. Gelir yoğunlaşma endeksi (HHI) ${fmt(F.hhi,2)}; 1'e yaklaştıkça tek müşteri/kalem riski artar.`,Tx`Investment: launch, development and ground segment${nz(R.fin.f.spareCost)?Tx(' plus the spare satellites'):''}${nz(f.grant)?Tx` (before the ${M2(nz(f.grant))} grant)`:''}. Revenue: first year at full capacity. Revenue concentration (HHI) ${fmt(F.hhi,2)}; closer to 1 means single-stream risk.`)},
    ...(secFin(R)?secRep(secFin(R)):[]),{t:'h',x:L('Yıllık nakit akışı','Year-by-year cash flow')},
    {t:'table',cols:[[L('Yıl','Year'),.1,'r'],[L('Gelir','Revenue'),.18,'r'],[L('Gider','Cost'),.18,'r'],...taxCols(R).map(c=>[c[0],.16,'r']),[L('Net','Net'),.18,'r'],[L('Kümülatif','Cumulative'),.18,'r'],[L('İskontolu küm.','Discounted cum.'),.18,'r']],rows:b.all.map(r=>[String(r.y),cm(r.rev),cm(r.cost),...taxCols(R).map(c=>cm(c[1](r))),cm(r.net),{v:cm(r.cum),t:r.cum>=0?'good':'bad'},cm(r.dcum)])},
    // ekler açıksa aynı bilgi Ek C'de
    ...(app?[]:[{t:'h',x:L('Girdiler ve varsayımlar','Inputs and assumptions')},
    {t:'table',cols:[[L('Kalem','Item'),.34],[L('Değer','Value'),.16,'r'],[L('Kalem','Item'),.34],[L('Değer','Value'),.16,'r']],rows:[
      [L('Fırlatma','Launch'),M2(nz(f.launch)),L('Ana hizmet geliri','Core service revenue'),M2(nz(f.primary))+'/'+yr],[L('Geliştirme, üretim','Development, build'),M2(nz(f.dev)),L('Yan hizmetler','Secondary services'),M2(nz(f.secondary))+'/'+yr],
      [L('Yer segmenti','Ground segment'),M2(nz(f.ground)),L('Kamu sözleşmeleri','Government contracts'),M2(nz(f.gov))+'/'+yr],[L('Hibe ve teşvik','Grants'),M2(nz(f.grant)),L('Veri ve lisans','Data and licensing'),M2(nz(f.data))+'/'+yr],
      [L('Operasyon','Operations'),M2(nz(f.opex))+'/'+yr,L('Ortaklıklar','Partnerships'),M2(nz(f.partner))+'/'+yr],[L('Sigorta ve hukuk','Insurance and legal'),M2(nz(f.ins))+'/'+yr,L('Yıllık büyüme','Annual growth'),pct(f.growth)],
      [L('İskonto oranı','Discount rate'),pct(f.discount),L('İlk yıl kapasite','First-year utilisation'),pct(f.ramp)],[L('Analiz ufku','Horizon'),nf(f.horizon)+' '+ys,L('Fırlatma başarı olasılığı','Launch success'),pct(f.succ)]]}]));
  B.push(...npvBlocks(R),...mktBlocks(R),...fundBlocks(R),...goalBlocks(R),...lvBlocks(R));
  // 5 Mevzuat
  const Rg=R.reg,st=STAT()[Rg.status],bd=BANDS[S.reg.band];
  B.push({t:'sec',n:5,title:L('Mevzuat uyumu','Regulatory compliance'),sub:`${st[0]} · ${L('skor','score')} ${fmt(Rg.score,1)} / 100`},
    {t:'key',items:I.reg},
    {t:'kpis',items:[K4(L('Zorunlu maddeler','Mandatory items'),`${Rg.md} / ${Rg.man}`,'',Rg.md===Rg.man?'good':'bad'),K4(L('Önerilen maddeler','Recommended items'),`${Rg.rd} / ${Rg.rec}`,'',sTone(Rg.rd/Rg.rec*100)),K4(L('Kalan izin süresi','Remaining permit time'),Rg.months?String(Rg.months):'0',mo),K4(L('Frekans bandı','Frequency band'),bd?bd.n:'–','')]},
    {t:'table',cols:[[L('Madde','Item'),.6],[L('Tür','Type'),.2],[L('Durum','Status'),.2]],rows:Rg.items.map(i=>[L(i.tr,i.en),i.m?{v:L('Zorunlu','Mandatory'),b:1}:L('Önerilen','Recommended'),i.done?{v:L('Tamam','Done'),t:'good',b:1}:{v:L('Eksik','Missing'),t:i.m?'bad':'warn',b:1}])},
    ...(Rg.items.some(i=>i.m&&!i.done)?[{t:'h',x:L('Lisansı engelleyen eksikler','Gaps that block the licence')},{t:'notes',items:Rg.items.filter(i=>i.m&&!i.done).map(i=>['bad',L(i.tr,i.en),L(i.dtr,i.den)])}]:[]),...[secRules(R)].filter(Boolean).flatMap(secRep),
    {t:'gap',h:1});
  // 6 Risk
  const cs=conjStats(R),CP=CJ.cur,tn=l=>l==='low'?'good':l==='med'?'warn':'bad';
  B.push({t:'sec',n:6,title:L('Risk analizi','Risk analysis'),sub:L(`Ortalama risk ${fmt(R.risk.avg,0)} / 100 · dayanıklılık ${fmt(R.risk.res,0)}`,Tx`Average risk ${fmt(R.risk.avg,0)} / 100 · resilience ${fmt(R.risk.res,0)}`)},{t:'key',items:I.risk},
    {t:'bars',items:[...R.risk.list].sort((a,c)=>c.s-a.s).map(r=>[K[r.k][0],r.s,100,tn(r.l),`${fmt(r.s,0)} · ${LV[r.l]}`])},
    {t:'table',cols:[[L('Risk','Risk'),.2],[L('Durum','Assessment'),.42],[L('Önlem','Mitigation'),.38]],rows:[...R.risk.list].sort((a,c)=>c.s-a.s).map(r=>[{v:K[r.k][0],b:1,t:tn(r.l)},strip(K[r.k][1](R)),strip(K[r.k][2](R))])},
    ...regBlocks(R),
    {t:'h',x:L('Çarpışma istatistiği','Collision statistics')},
    {t:'kpis',n:5,items:[K4(L('Ortalama bağıl hız','Mean relative speed'),fmt(cs.vr,1),'km/s'),K4(L('Yakın geçiş < 1 km','Approaches < 1 km'),fmt(cs.c1,cs.c1<10?1:0),'/'+yr),K4(L('Yakın geçiş < 200 m','Approaches < 200 m'),fmt(cs.c02,cs.c02<10?2:0),'/'+yr),K4(L('Kaçınma manevrası','Avoidance manoeuvres'),cs.pmax<=PC_TH?'0':cs.man<.01?sci(cs.man):fmt(cs.man,cs.man<10?2:0),'/'+yr),K4(L('Ömür boyu çarpışma','Lifetime collision'),sci(cs.pLife),'')]},
    {t:'p',z:7.8,c:PAL.muted,x:L(`Kinetik gaz modeli: ortalama irtifası ±25 km kabukta olan ${fmt(cs.N,0)} nesne (${cs.src==='tle'?'takip verisi, listede olmayan eski cisimler için model':'temsili model'}), sert gövde yarıçapı ${fmt(cs.Rhb*1000,1)} m, konum belirsizliği σ = ${SIG*1000} m, ${R.life} yıl, ${fmt(R.count,0)} uydu. Manevrasız uçuş varsayılır.`,Tx`Kinetic gas model: ${fmt(cs.N,0)} objects with mean altitude in the ±25 km shell (${cs.src==='tle'?Tx('tracking data, plus a model for old objects not on the list'):Tx('illustrative model')}), hard-body radius ${fmt(cs.Rhb*1000,1)} m, position uncertainty σ = ${SIG*1000} m, ${R.life} years, ${fmt(R.count,0)} satellites. No manoeuvres assumed.`)},
    {t:'h',x:L('Filo çarpışma olasılığının zamanla birikimi','Fleet collision probability over time')},{t:'chart',f:chFleetP,cap:L(`${fmt(R.count,0)} uydunun tamamı için, manevrasız ve bugünkü nesne yoğunluğuyla. Yörüngede kalınan her yıl olasılığı artırır: görev sonunda yörüngeden çıkış bu eğriyi keser.`,Tx`For all ${fmt(R.count,0)} satellites, without manoeuvres and at today's object density. Every extra year in orbit adds risk: de-orbiting at end of mission cuts this curve.`)});
  {const sh=shellMix(R);if(sh)B.push({t:'h',x:L('Yörüngesi ±25 km kabuktan geçen nesneler','Objects whose orbits cross the ±25 km shell')},{t:'bars',items:sh})}
  if(CP)B.push({t:'h',x:L(`Örnek çarpışma senaryosu: ${CP.ob.n}`,Tx`Sample collision scenario: ${CP.ob.n}`)},{t:'chart',f:chCollide,cap:L('Şematik: iki yörünge temas noktasında kesişir; parçalar kendi ana nesnelerinin yörüngesi boyunca yayılır. Değerler NASA Standart Parçalanma Modeli ile hesaplanmıştır.','Schematic: the two orbits cross at the contact point; fragments spread along their parent object\'s orbit. Values from the NASA Standard Breakup Model.')});
  if(CP)B.push({t:'table',cols:[[L('Örnek karşılaşma','Sample encounter'),.5],[L('Değer','Value'),.5,'r']],rows:[[L('Karşı nesne','Other object'),`${CP.ob.n} (${cn[CP.ob.cls]||''}, ${fmt(CP.m2,0)} kg)`],[L('Karşılaşma açısı / bağıl hız','Encounter angle / relative speed'),`${fmt(CP.a/D2R,0)}° · ${fmt(CP.vr,2)} km/s`],[L('Çarpma enerjisi','Impact energy'),`${fmt(CP.ke/1000,2)} GJ ≈ ${fmt(CP.ke/4184,2)} ${L('t TNT','t TNT')}`],['EMR',{v:`${fmt(CP.emr,0)} J/g · ${CP.cat?L('katastrofik','catastrophic'):L('katastrofik değil','non-catastrophic')}`,t:CP.cat?'bad':'warn',b:1}],[L('İzlenebilir parça ≥10 cm / öldürücü ≥1 cm','Trackable ≥10 cm / lethal ≥1 cm'),`${fmt(CP.N10,0)} / ${fmt(CP.N1,0)}`],[L('Parçaların yörüngede kalma süresi','Fragment orbital lifetime'),fmtLife(CP.life)]]});
  if(CP){const C=cloudOf(CP),q=anStats(CP,C); // enkaz çözümlemesi (uygulamadaki kartla aynı bulut)
    B.push({t:'h',x:L('Enkaz bulutu: hangi parça nereye gider?','Debris cloud: where do the fragments go?')},{t:'chart',f:(R,W,th)=>chGabbard(CP,C,W,th),cap:L('Gabbard grafiği: her parçanın en alçak ve en yüksek noktası, tur süresine göre.','Gabbard diagram: each fragment’s lowest and highest point against its period.')},
     {t:'chart',f:(R,W,th)=>chRemain(CP,C,W,th),cap:L('Yörüngede kalan izlenebilir parçaların oranı. Küçük ve hafif parçalar önce düşer.','Share of trackable fragments still in orbit. Small, light fragments fall first.')},
     {t:'chart',f:(R,W,th)=>chShells(CP,C,W,th),cap:L('İrtifa dilimlerinde bugünkü nesneler ve çarpışmanın ekledikleri.','Objects today per altitude band, and those added by the collision.')},
     {t:'chart',f:(R,W,th)=>chDv(CP,C,W,th),cap:L('Parçaların çarpışmada kazandığı hız. Daha hızlı parçalar daha geniş bir irtifa aralığına yayılır.','Velocity the fragments gained. Faster ones spread over a wider altitude range.')},
     {t:'chart',f:(R,W,th)=>chSize(CP,W,th),cap:L('Belirli bir boydan büyük parça sayısı. 10 cm altı yerden düzenli izlenemez.','Number of fragments above a given size. Below 10 cm they cannot be tracked routinely.')})}
  if(R.near.length)B.push({t:'h',x:L('Komşu nesneler (±50 km)','Neighbouring objects (±50 km)')},{t:'table',z:7.6,cols:[[L('Nesne','Object'),.42],[L('Tür','Class'),.16],[L('İrtifa','Altitude'),.14,'r'],['Δh',.14,'r'],['Δi',.14,'r']],rows:R.near.slice(0,15).map(x=>[x.n,cn[x.cls]||x.cls,fmt(x.alt,0)+' km',{v:fmt(x.d,0)+' km',t:x.d<=10?'bad':x.d<=25?'warn':'good'},fmt(x.di,1)+'°'])},
    {t:'p',z:7.8,c:PAL.muted,x:TLE&&R.tle?L(`Kaynak: ${fmt(TLE.objs.length,0)} LEO nesnesi ${tleSrc()}. ±10 km: ${fmt(R.tle.c10,0)}, ±25 km: ${fmt(R.tle.c25,0)}, ±50 km: ${fmt(R.tle.c50,0)} nesne.`,Tx`Source: ${fmt(TLE.objs.length,0)} LEO objects ${tleSrc(1)}. ±10 km: ${fmt(R.tle.c10,0)}, ±25 km: ${fmt(R.tle.c25,0)}, ±50 km: ${fmt(R.tle.c50,0)} objects.`):L('Kaynak: temsili katalog.','Source: illustrative catalogue.')});
  B.push(...secRep(secUnc(R)),...chainBlocks(R),...kesBlocks(R));
  // 7 Plan
  const PL=R.plan,cv=CANVAS().filter(([k])=>(S.plan.canvas[k]||'').trim());
  B.push({t:'sec',n:7,title:L('Plan ve yol haritası','Plan and roadmap'),sub:PL.ok?L(`Fırlatma ${S.plan.launch} · ${PL.toL} ay sonra · geliştirme ${PL.dev} ay`,Tx`Launch ${S.plan.launch} · in ${PL.toL} months · development ${PL.dev} months`):L('Fırlatma tarihi seçilmedi','No launch date chosen')},{t:'key',items:I.plan});
  if(PL.ok){const N={permit:L('Lisans ve izinler','Licences and permits'),dev:L('Geliştirme ve üretim','Development and build'),launch:L('Fırlatma ve devreye alma','Launch and commissioning'),ops:L('Operasyon','Operations'),disp:L('Yörüngeden çıkış','Disposal')},dt=m=>new Date(PL.now.getFullYear(),PL.now.getMonth()+m,1).toLocaleDateString(dLoc(),{year:'numeric',month:'short'});
    B.push({t:'chart',f:chGantt},{t:'table',cols:[[L('Evre','Phase'),.4],[L('Başlangıç','Start'),.2,'r'],[L('Bitiş','End'),.2,'r'],[L('Süre','Duration'),.2,'r']],rows:PL.bars.map(([k,a,c])=>[N[k],c>a?dt(a):'–',c>a?dt(c):'–',c>a?(c-a)+' '+mo:L('tamamlandı','complete')])},
    {t:'h',x:L('Takvim payı','Schedule margin')},{t:'table',cols:[[L('Süreç','Process'),.4],[L('Gereken','Needed'),.2,'r'],[L('Fırlatmaya kalan','Until launch'),.2,'r'],[L('Pay','Margin'),.2,'r']],rows:[[N.dev,PL.dev],[N.permit,R.reg.months]].map(([n,q])=>[n,q+' '+mo,PL.toL+' '+mo,{v:(PL.toL-q>0?'+':'')+(PL.toL-q)+' '+mo,t:PL.toL-q<0?'bad':PL.toL-q<6?'warn':'good',b:1}])},
    {t:'h',x:L('Uzun süren izinler','Long-lead permits')},{t:'table',cols:[[L('İzin','Permit'),.5],[L('Tahmini süre','Typical time'),.25,'r'],[L('Durum','Status'),.25,'r']],rows:[[L('ITU frekans dosyalaması ve koordinasyonu','ITU filing and coordination'),18,S.reg.itu],[L('Ulusal lisans / yetkilendirme','National licence / authorisation'),9,S.reg.license],[L('Ulusal spektrum lisansı','National spectrum licence'),6,R.reg.items.find(i=>i.k==='spectrum').done]].map(([n,q,d])=>[n,'~'+q+' '+mo,d?{v:L('tamam','done'),t:'good',b:1}:{v:L('eksik','missing'),t:'bad',b:1}])},
    {t:'p',z:7.8,c:PAL.muted,x:L('İzinlerin paralel yürüdüğü varsayılır: kalan süre, eksik izinlerin en uzunudur.','Permits are assumed to run in parallel: the remaining time is the longest missing one.')})}
  B.push({t:'notes',items:R.flags.filter(x=>x.tab==='plan').map(x=>[x.t,L(x.tr,x.en)])});
  if(cv.length)B.push({t:'h',x:L('İş modeli tuvali','Business model canvas')},{t:'table',cols:[[L('Alan','Block'),.28],[L('İçerik','Content'),.72]],rows:cv.map(([k,n])=>[{v:n,b:1},S.plan.canvas[k].trim()])});
  if((S.plan.notes||'').trim())B.push({t:'h',x:L('Notlar','Notes')},{t:'p',x:S.plan.notes.trim()});
  // 8 Sonuç
  const A=(R.acts||actions(S,R)).slice(0,10),tabN={sustainability:L('Sürdürülebilirlik','Sustainability'),compliance:L('Mevzuat','Compliance'),finance:L('Finans','Finance'),mission:L('Görev','Mission'),engineering:L('Mühendislik','Engineering'),plan:L('Plan','Plan'),risk:L('Risk','Risk')};
  B.push({t:'sec',n:8,title:L('Sonuç ve öneriler','Conclusions and recommendations'),sub:`${VERD()[R.verdict][0]} · ${fmt(R.overall,1)} / 100`},
    {t:'p',x:VERD()[R.verdict][1]},
    ...(R.flags.length?[{t:'h',x:L('Tutarlılık uyarıları','Consistency warnings')},{t:'notes',items:R.flags.map(x=>[x.t,L(x.tr,x.en),tabN[x.tab]])}]:[]),
    {t:'h',x:L('Öncelikli adımlar ve skor etkisi','Priority actions and score impact')},
    ...(A.length?[{t:'chart',f:chWaterfall,cap:L('Her sütun bir adımın genel skora katkısıdır (numaralar aşağıdaki tabloyla eşleşir). Katkılar tek tek hesaplanmıştır; birlikte uygulandıklarında toplam yaklaşık olarak geçerlidir.','Each bar is one action’s contribution to the overall score (numbers match the table below). Gains are computed one at a time; together they add up approximately.')}]:[]),
    A.length?{t:'table',cols:[['#',.06],[L('Adım','Action'),.6],[L('Bölüm','Section'),.18],[L('Kazanç','Gain'),.16,'r']],rows:A.map((a,i)=>[String(i+1),L(a.tr,a.en),tabN[a.tab],{v:'+'+fmt(a.g,1),t:'good',b:1}])}:{t:'p',x:L('İşaretlenecek açık madde kalmadı.','No open checklist items left.')});
  if(app){
    B.push({t:'sec',n:'A',title:L('Yöntem ve varsayımlar','Method and assumptions'),sub:L('Bu rapordaki hesapların dayanağı','How the numbers in this report are computed')},
      {t:'notes',items:[
        ['muted',L('Genel skor','Overall score'),L(`Sürdürülebilirlik %${WEIGHTS.sus}, finans %${WEIGHTS.fin}, mevzuat %${WEIGHTS.reg} ve risk dayanıklılığı (100 − ortalama risk) %${WEIGHTS.res} ağırlıkla toplanır.`,Tx`Sustainability ${WEIGHTS.sus}%, finance ${WEIGHTS.fin}%, compliance ${WEIGHTS.reg}% and risk resilience (100 − average risk) ${WEIGHTS.res}%.`)+' '+L('Bağlantı kapanmıyor, yakıt kütlenin yarısını ya da alt sistemler kütlenin %110’unu aşıyorsa genel skor 49 ile, birden fazlası varsa 34 ile sınırlanır.','If the link does not close, propellant exceeds half of the mass or the subsystems exceed 110% of it, the overall score is limited to 49, or to 34 if more than one applies.')],
        ['muted',L('Yörünge','Orbit'),L('Dairesel ya da eliptik yörünge, J2 düğüm kayması; atmosfer yoğunluğu üstel model, NOAA F10.7 güneş akısıyla ölçeklenir (F/140)^(1+h/350).','Circular or elliptical orbit with J2 nodal drift; exponential atmosphere scaled by NOAA F10.7 solar flux (F/140)^(1+h/350).')],
        ['muted',L('Takip verisi','Tracking data'),L('CelesTrak GP (OMM) verisi; 3B görünümde SGP4 ile yayılır. Nesne yoğunluğu ±25 km kabuk sayımlarının logaritmik ölçeğidir.','CelesTrak GP (OMM) data, propagated with SGP4 in the 3D view. Object density is a log scale of ±25 km shell counts.')],
        ['muted',L('Finans','Finance'),L('Yıllık nakit akışı (girildiyse vergi, kredi ve yıllık artışlarla), iskontolu NPV, IRR (ikiye bölme), geri dönüş; senaryolar ve 1.500 denemelik Monte Carlo (fırlatma başarısızlığı dahil).','Annual cash flow (with tax, loan and yearly changes if entered), discounted NPV, IRR by bisection, payback; scenarios and a 1,500-trial Monte Carlo including launch failure.')],
        ['muted',L('Çarpışma','Collision'),L('Kinetik gaz akısı F = ρ·v_rel; tek karşılaşma Pc = R²/(2σ²)·exp(−d²/2σ²); NASA Standart Parçalanma Modeli (EMR ≥ 40 J/g yıkıcı, N(≥Lc) = 0,1·M^0,75·Lc^−1,71).','Kinetic gas flux F = ρ·v_rel; single-encounter Pc = R²/(2σ²)·exp(−d²/2σ²); NASA Standard Breakup Model (EMR ≥ 40 J/g catastrophic, N(≥Lc) = 0.1·M^0.75·Lc^−1.71).')],
        ['muted',L('Mühendislik','Engineering'),L('Bağlantı bütçesi serbest uzay kaybı ve bant kayıplarıyla; güç bütçesi gölge süresi ve hücre bozulmasıyla; yakıt Tsiolkovsky denklemiyle.','Link budget with free-space and band losses; power budget from eclipse time and cell degradation; propellant via the rocket equation.')],
        ['warn',L('Sınırlar','Limitations'),L('Değerler eğitim ve ön fizibilite amaçlı yaklaşık modellerdir. Mühendislik kararları için görev analizi yazılımı, güncel efemeris ve CDM servisleri kullanılmalıdır.','Values come from approximate models for education and early feasibility. Use mission-analysis software, current ephemerides and CDM services for engineering decisions.')]]},
      {t:'gap',h:22},{t:'sec',n:'B',flow:1,title:L('Sözlük','Glossary')},{t:'table',z:7.8,cols:[[L('Terim','Term'),.2],[L('Açıklama','Meaning'),.8]],rows:GLOSS.map(([t,tr,en])=>[{v:t,b:1},L(tr,en)])},
      {t:'sec',n:'C',title:L('Tüm girdiler','All inputs'),sub:L('Bu raporu yeniden üretmek için gereken değerler (tutarlar girildiği gibi, milyon USD)','The values needed to reproduce this report (amounts as entered, million USD)')},
      ...inputRows(R).map(([g,rows])=>[g,rows]).flatMap(([g,rows])=>[{t:'h',x:g},{t:'table',z:7.8,cols:[[L('Girdi','Input'),.5],[L('Değer','Value'),.5,'r']],rows}]),
      ...(S.scenarios.length?[{t:'sec',n:'D',title:L('Kayıtlı senaryolar','Saved scenarios'),sub:L(`${S.scenarios.length} kayıt · Karşılaştır adımından`,Tx`${S.scenarios.length} saved · from the Compare step`)},
        {t:'table',z:7.6,cols:[[L('Senaryo','Scenario'),.24],[L('İrtifa / eğim','Alt. / incl.'),.14,'r'],[L('Genel','Overall'),.1,'r'],[L('Sürd.','Sust.'),.09,'r'],[L('Finans','Fin.'),.09,'r'],[L('Mevzuat','Comp.'),.09,'r'],[L('Dayan.','Resil.'),.09,'r'],['NPV',.16,'r']],
          rows:S.scenarios.map(c=>{const u=c.sum;return [{v:c.name+'\n'+c.ts,b:1},`${u.alt} km / ${fmt(u.inc,1)}°`,{v:fmt(u.overall,1),t:sTone(u.overall),b:1},fmt(u.sus,0),fmt(u.fin,0),fmt(u.reg,0),fmt(u.res,0),cm(u.npv)+' '+cu()]})}]:[]));
  }
  return B}

/* ---------------- PDF ---------------- */
// Sığana kadar küçültülen başlık; en küçükte de sığmazsa son satır kısalır
function fitText(doc,font,s,w,max,z0,z1){doc.setFont(font,'bold');for(let z=z0;;z-=1.5){doc.setFontSize(z);const l=doc.splitTextToSize(TXT(s),w);if(l.length<=max||z<=z1){const o=l.slice(0,max);if(l.length>max)o[max-1]=o[max-1].replace(/.{0,2}$/,'…');return {z,l:o}}}}
async function pdfFonts(doc){
  if(FONT_CACHE===null){try{const get=async u=>{const r=await fetch(u);if(!r.ok)throw new Error(r.status);const b=new Uint8Array(await r.arrayBuffer());let s='';for(let i=0;i<b.length;i+=0x8000)s+=String.fromCharCode.apply(null,b.subarray(i,i+0x8000));return btoa(s)};
    FONT_CACHE=await Promise.all([get(FONT_URL+'NotoSans-Regular.ttf'),get(FONT_URL+'NotoSans-Bold.ttf')])}catch(e){FONT_CACHE=false}}
  if(FONT_CACHE){doc.addFileToVFS('ns.ttf',FONT_CACHE[0]);doc.addFont('ns.ttf','ns','normal');doc.addFileToVFS('nsb.ttf',FONT_CACHE[1]);doc.addFont('nsb.ttf','ns','bold');RPF_MONO=false;return 'ns'}
  doc.addFileToVFS('mono.ttf',PDF_FONT);doc.addFont('mono.ttf','mono','normal');doc.addFont('mono.ttf','mono','bold');RPF_MONO=true;return 'mono'}
function pdfBlocks(doc,font,blocks,R,ctx){
  const H=doc.internal.pageSize.getHeight(),m=ctx.x,cw=ctx.w;let y=ctx.y;
  const pg=()=>doc.internal.getNumberOfPages(),brk=()=>{doc.addPage();y=ctx.top;ctx.pageSec[pg()]=ctx.cur},need=h=>{if(y+h>H-ctx.bottom)brk()};
  const F=(z,b,c)=>{doc.setFont(font,b?'bold':'normal');doc.setFontSize(z);doc.setTextColor(...rgb(c||PAL.ink))},wrap=(s,w)=>doc.splitTextToSize(TXT(s),w),col=t=>PAL[t]||PAL.ink;
  for(let bi=0;bi<blocks.length;bi++){const B=blocks[bi];if(!B)continue;switch(B.t){
    case 'sec':{if(ctx.newPageSec!==false&&!B.flow&&y>ctx.top+5)brk();else need(B.flow?240:90);if(B.flow&&y>ctx.top+5)y+=10;ctx.cur=B.title;ctx.pageSec[pg()]=B.title;ctx.secs.push([B.n,B.title,pg()]);const off=B.n==null?0:46;
      if(B.n!=null){F(28,1,PAL.accent);doc.text(secNo(B.n),m,y+22)}F(18,1,PAL.ink);doc.text(TXT(B.title),m+off,y+14);if(B.sub){F(8.8,0,PAL.muted);doc.text(wrap(B.sub,cw-off)[0],m+off,y+28)}
      doc.setDrawColor(...rgb(PAL.accent));doc.setLineWidth(1.4);doc.line(m,y+37,m+36,y+37);doc.setDrawColor(...rgb(PAL.line));doc.setLineWidth(.6);doc.line(m+36,y+37,m+cw,y+37);y+=52;break}
    case 'h':{const nx=blocks[bi+1];let k=86;if(nx){if(nx.t==='table'&&nx.rows.length){const rr=(nx.z||8)*1.3+9.4,est=16+nx.rows.length*rr;k=28+(est<=330?est:16+3*rr)}
      else if(nx.t==='chart'){const ch=nx.f(R,nx.w?Math.min(nx.w,cw):cw,TH_LIGHT);if(ch)k=28+ch.h+(nx.cap?30:10)}else if(nx.t==='img')k=28+Math.min(nx.w||cw,cw)*nx.r+(nx.cap?30:10)
      else if(nx.t==='chart2'){const a=nx.f[0](R,(cw-16)/2,TH_LIGHT),b=nx.f[1](R,(cw-16)/2,TH_LIGHT);k=28+Math.max(a?a.h:0,b?b.h:0)+(nx.cap?30:10)}else if(nx.t==='bars')k=28+nx.items.length*17+7;else if(nx.t==='kpis')k=28+Math.ceil(nx.items.length/Math.min(nx.items.length,nx.n||4))*53;else if(nx.t==='notes')k=28+Math.min(3,nx.items.length)*34}need(Math.min(k,H-ctx.top-ctx.bottom-4))}if(y>ctx.top+2)y+=5;F(10.8,1,PAL.ink);doc.text(TXT(B.x),m,y+10);y+=18;break;
    case 'p':{const z=B.z||9,lh=z*1.42;F(z,0,B.c||PAL.ink);const pl=wrap(B.x,cw);if(pl.length<=4)need(pl.length*lh);pl.forEach(l=>{need(lh);doc.text(l,m,y+lh*.74);y+=lh});y+=6;break}
    case 'kpis':{if(!B.items.length)break;const n=Math.min(B.items.length,B.n||4),g=7,tw=(cw-g*(n-1))/n,th=46;
      for(let i=0;i<B.items.length;i+=n){need(th+7);B.items.slice(i,i+n).forEach(([l,v,u,t],j)=>{const x=m+j*(tw+g);doc.setFillColor(...rgb(PAL.sunk));doc.roundedRect(x,y,tw,th,3,3,'F');doc.setFillColor(...rgb(t?col(t):PAL.navy2));doc.rect(x,y+7,2.2,th-14,'F');
        F(6.9,0,PAL.muted);doc.text(wrap(l,tw-14).slice(0,2),x+9,y+11,{lineHeightFactor:1.15});F(13.5,1,t?col(t):PAL.ink);const vs=TXT(v);doc.text(vs,x+9,y+th-9);if(u){const vw=doc.getTextWidth(vs);F(6.9,0,PAL.muted);const us=wrap(u,Math.max(20,tw-18-vw))[0]||'';doc.text(us,x+9+vw+3,y+th-9)}});y+=th+7}y+=5;break}
    case 'table':{if(!B.rows.length)break;const cols=B.cols,tot=cols.reduce((a,c)=>a+c[1],0),ws=cols.map(c=>c[1]/tot*cw),xs=ws.map((_,i)=>m+ws.slice(0,i).reduce((a,c)=>a+c,0)),pad=4.2,z=B.z||8,lh=z*1.3,al=i=>cols[i][2]==='r';
      // uzun kelime sütuna sığana kadar yazı küçülür; başlık gerekirse satır kırar
      const fit=(t,w,z0,b)=>{let q=z0;const wd=String(t).split(/[\s\n]+/);doc.setFont(font,b?'bold':'normal');for(;q>5;q-=.2){doc.setFontSize(q);if(wd.every(x=>doc.getTextWidth(x)<=w))break}return q};
      const hd=cols.map((c,i)=>{const t=TXT(c[0]).toLocaleUpperCase(nLoc()),w=ws[i]-2*pad,q=fit(t,w,6.8,1);doc.setFontSize(q);return [q,doc.splitTextToSize(t,w)]}),hh=16+(Math.max(...hd.map(h=>h[1].length))-1)*8.2;
      const head=()=>{doc.setFillColor(...rgb(PAL.navy));doc.rect(m,y,cw,hh,'F');hd.forEach(([q,ls],i)=>{F(q,1,'#ffffff');doc.text(ls,al(i)?xs[i]+ws[i]-pad:xs[i]+pad,y+10.6,{align:al(i)?'right':'left',lineHeightFactor:8.2/q})});y+=hh};
      {const rr=lh+2*pad+1,est=16+B.rows.length*rr;need(est<=330?est:16+3*rr)}head();
      B.rows.forEach((row,ri)=>{const cells=row.map((c,i)=>{const o=c!==null&&typeof c==='object'?c:{v:c};const q=fit(TXT(o.v??''),ws[i]-2*pad,z,o.b);doc.setFontSize(q);return {...o,q,ls:wrap(o.v??'',ws[i]-2*pad)}}),rh=Math.max(1,...cells.map(c=>c.ls.length))*lh+2*pad;
        if(y+rh>H-ctx.bottom){brk();head()}
        if(ri%2){doc.setFillColor(...rgb(PAL.sunk));doc.rect(m,y,cw,rh,'F')}
        cells.forEach((c,i)=>{F(c.q,c.b,c.t?col(c.t):PAL.ink);doc.text(c.ls,al(i)?xs[i]+ws[i]-pad:xs[i]+pad,y+pad+z*.82,{align:al(i)?'right':'left',lineHeightFactor:lh/c.q})});
        doc.setDrawColor(...rgb(PAL.line));doc.setLineWidth(.4);doc.line(m,y+rh,m+cw,y+rh);y+=rh});y+=11;break}
    case 'bars':{const lw=B.lw||cw*.36,rw=B.rw||74,x0=m+lw,x1=m+cw-rw;B.items.forEach(([l,v,mx,t,r])=>{need(17);F(8.2,0,PAL.ink);doc.text(wrap(l,lw-8)[0]||'',m,y+9);doc.setFillColor(...rgb(PAL.line));doc.roundedRect(x0,y+3.5,x1-x0,6,3,3,'F');
        const fw=clamp(v/mx,0,1)*(x1-x0);if(fw>6){doc.setFillColor(...rgb(col(t)));doc.roundedRect(x0,y+3.5,fw,6,3,3,'F')}F(7.8,1,col(t));doc.text(TXT(r??fmt(v,1)),m+cw,y+9,{align:'right'});y+=17});y+=7;break}
    case 'notes':{if(!B.items.length)break;B.items.forEach(([t,ti,sub])=>{F(8.8,1);const tl=wrap(ti,cw-14);F(7.9,0);const sl=sub?wrap(sub,cw-14):[],h=tl.length*11.2+sl.length*10.2+7;need(h+3);
        doc.setFillColor(...rgb(col(tKey(t))));doc.rect(m,y,2.4,h-4,'F');F(8.8,1,PAL.ink);doc.text(tl,m+10,y+8.5,{lineHeightFactor:1.28});if(sl.length){F(7.9,0,PAL.muted);doc.text(sl,m+10,y+8.5+tl.length*11.2,{lineHeightFactor:1.3})}y+=h+3});y+=6;break}
    case 'chart':{const w=B.w?Math.min(B.w,cw):cw,ch=B.f(R,w,TH_LIGHT);if(!ch)break;need(ch.h+(B.cap?22:10));pdfDraw(doc,font,ch.it,m+(cw-w)/2,y);y+=ch.h+6;if(B.cap){F(7.4,0,PAL.muted);const cl=wrap(B.cap,cw);doc.text(cl,m,y+6,{lineHeightFactor:1.3});y+=cl.length*9.6+6}y+=4;break}
    case 'img':{const w=Math.min(B.w||cw,cw),h=w*B.r;need(h+(B.cap?22:10));try{doc.addImage(B.src,/^data:image\/png/.test(B.src)?'PNG':'JPEG',m+(cw-w)/2,y,w,h,undefined,'FAST')}catch(e){}y+=h+5;if(B.cap){F(7.4,0,PAL.muted);const cl=wrap(B.cap,cw);doc.text(cl,m,y+6,{lineHeightFactor:1.3});y+=cl.length*9.6+6}y+=5;break}
    case 'key':{if(!B.items.length)break;F(8.6,0);const ls=B.items.map(t=>wrap(t,cw-34)),h=24+ls.reduce((a,l)=>a+l.length*11.4+3,0)+4;need(h+8);
      doc.setFillColor(...rgb('#fff4ef'));doc.roundedRect(m,y,cw,h,4,4,'F');doc.setFillColor(...rgb(PAL.accent));doc.rect(m,y,3,h,'F');
      F(7.2,1,PAL.accent);doc.text(TXT(B.title||L('ÖNE ÇIKANLAR','KEY FINDINGS')),m+14,y+14,{charSpace:1});let yy=y+28;
      ls.forEach(l=>{doc.setFillColor(...rgb(PAL.accent));doc.circle(m+17,yy-3,1.6,'F');F(8.6,0,PAL.ink);doc.text(l,m+25,yy,{lineHeightFactor:1.33});yy+=l.length*11.4+3});y+=h+10;break}
    case 'chart2':{const g=16,w=(cw-g)/2,a=B.f[0](R,w,TH_LIGHT),b=B.f[1](R,w,TH_LIGHT),hh=Math.max(a?a.h:0,b?b.h:0);need(hh+(B.cap?22:10));if(a)pdfDraw(doc,font,a.it,m,y);if(b)pdfDraw(doc,font,b.it,m+w+g,y);y+=hh+6;
      if(B.cap){F(7.4,0,PAL.muted);const cl=wrap(B.cap,cw);doc.text(cl,m,y+6,{lineHeightFactor:1.3});y+=cl.length*9.6+6}y+=4;break}
    case 'gap':y+=B.h||8;break}}
  ctx.y=y}
function pdfChrome(doc,font,ctx,from,title){
  const N=doc.internal.getNumberOfPages(),W=doc.internal.pageSize.getWidth(),H=doc.internal.pageSize.getHeight(),m=46;
  for(let i=from;i<=N;i++){doc.setPage(i);doc.setFont(font,'normal');doc.setFontSize(7);doc.setTextColor(...rgb(PAL.muted));
    doc.text(TXT(`${S.m.name||L('Adsız proje','Untitled project')} · ${title}`),m,30);if(ctx.pageSec[i])doc.text(TXT(ctx.pageSec[i]),W-m,30,{align:'right'});
    doc.setDrawColor(...rgb(PAL.line));doc.setLineWidth(.5);doc.line(m,36,W-m,36);doc.line(m,H-38,W-m,H-38);
    doc.text(TXT(`Low Earth Orbit İ.M.T. · ${repDate()}`),m,H-26);doc.setFont(font,'bold');doc.text(`${i} / ${N}`,W-m,H-26,{align:'right'})}}
function pdfCover(doc,font,R,imgs,label){
  const W=doc.internal.pageSize.getWidth(),H=doc.internal.pageSize.getHeight(),m=46,V=VERD()[R.verdict],F=(z,b,c)=>{doc.setFont(font,b?'bold':'normal');doc.setFontSize(z);doc.setTextColor(...rgb(c))},band=478;
  doc.setFillColor(...rgb(PAL.navy));doc.rect(0,0,W,band,'F');
  if(imgs.globe){const w=330,h=w*imgs.globe.r;try{doc.addImage(imgs.globe.src,'JPEG',W-w-6,96,w,h,undefined,'FAST')}catch(e){}}
  const orb=[];for(let k=0;k<3;k++){const pts=[],rx=165+k*36,ry=48+k*16,rot=-.32+k*.1,cx=W*.7,cy=232;for(let a=0;a<=90;a++){const t=a/90*2*Math.PI,x=Math.cos(t)*rx,y=Math.sin(t)*ry;pts.push([cx+x*Math.cos(rot)-y*Math.sin(rot),cy+x*Math.sin(rot)+y*Math.cos(rot)])}orb.push(['pl',pts,{s:k?'#33476b':PAL.accent,lw:k?.6:.9,o:k?.9:.75}])}
  pdfDraw(doc,font,orb,0,0);doc.setFillColor(...rgb(PAL.navy));doc.rect(0,0,W,58,'F');
  F(8,1,PAL.accent);doc.text(TXT(label).toLocaleUpperCase(nLoc()),m,72,{charSpace:1.6});
  const tf=fitText(doc,font,S.m.name||L('Adsız proje','Untitled project'),300,3,30,18);F(tf.z,1,'#ffffff');doc.text(tf.l,m,112,{lineHeightFactor:1.1});const ty=112+(tf.l.length-1)*tf.z*1.1;
  F(12,0,PAL.soft);doc.text(TXT(L(R.T.tr,R.T.en)),m,ty+24);
  F(8.5,0,PAL.soft);[`${L('İrtifa','Altitude')} ${altS(R)} km · ${L('eğim','incl.')} ${fmt(R.inc,1)}°`,L(`${fmt(R.count,0)} uydu × ${fmt(R.mass,0)} kg · ${R.life} yıl`,Tx`${fmt(R.count,0)} satellites × ${fmt(R.mass,0)} kg · ${R.life} years`),repDate()].forEach((s,i)=>doc.text(TXT(s),m,ty+48+i*13));
  const cy=band-96,cx=m+52;pdfDraw(doc,font,chRing(R.overall,cx,cy,44,9,'#2b3d5e',PAL[sTone(R.overall)]),0,0);
  F(25,1,'#ffffff');doc.text(fmt(R.overall,0),cx,cy+6,{align:'center'});F(7,0,PAL.soft);doc.text('/ 100',cx,cy+18,{align:'center'});
  F(15,1,'#ffffff');doc.text(TXT(V[0]),cx+64,cy-8);F(8.4,0,PAL.soft);doc.text(doc.splitTextToSize(TXT(V[1]),190).slice(0,3),cx+64,cy+8,{lineHeightFactor:1.35});
  // alt bölüm: skorlar ve temel göstergeler
  const ctx={x:m,w:W-2*m,y:band+30,top:band+30,bottom:30,pageSec:[],secs:[],cur:''},b=R.fin.base;
  F(10.5,1,PAL.ink);doc.text(TXT(L('Skor özeti','Score summary')),m,band+22);
  pdfBlocks(doc,font,[{t:'bars',items:swList(R).rows.map(([k,n,v])=>[`${n} (${pct(WEIGHTS[k])})`,v,100,sTone(v),fmt(v,1)])},
    {t:'kpis',items:[K4('NPV',cm(b.npv),cu(),b.npv>0?'good':'bad'),K4('IRR',b.irr==null?'–':fmt(b.irr*100,1),'%'),K4(L('Geri dönüş','Payback'),b.payback==null?'–':fmt(b.payback,1),L('yıl','yrs')),K4(L('NPV > 0 olasılığı','P(NPV > 0)'),fmt(R.x.mc.prob*100,0),'%',sTone(R.x.mc.prob*100))]}],R,ctx);
  F(7,0,PAL.muted);doc.text(doc.splitTextToSize(TXT(L('Bu rapor Low Earth Orbit İ.M.T. ile üretildi. Değerler eğitim ve ön fizibilite amaçlı yaklaşık modellere dayanır; tutarlar ','This report was produced with Low Earth Orbit İ.M.T. Values come from approximate models for education and early feasibility; amounts in ')+cu()+'.'),W-2*m),m,H-30)}
function pdfToc(doc,font,ctx,R){
  const W=doc.internal.pageSize.getWidth(),m=46,F=(z,b,c)=>{doc.setFont(font,b?'bold':'normal');doc.setFontSize(z);doc.setTextColor(...rgb(c))};
  F(24,1,PAL.ink);doc.text(TXT(L('İçindekiler','Contents')),m,92);doc.setDrawColor(...rgb(PAL.accent));doc.setLineWidth(1.4);doc.line(m,104,m+36,104);
  let y=136;ctx.secs.forEach(([n,t,p])=>{F(11,1,PAL.accent);doc.text(secNo(n),m,y);F(11.5,0,PAL.ink);doc.text(TXT(t),m+34,y);const tw=doc.getTextWidth(TXT(t));
    doc.setDrawColor(...rgb(PAL.line));doc.setLineWidth(.6);doc.setLineDashPattern([1,2.5],0);doc.line(m+40+tw,y-2,W-m-26,y-2);doc.setLineDashPattern([],0);F(11,1,PAL.ink);doc.text(String(p),W-m,y,{align:'right'});y+=27});
  y+=18;doc.setFillColor(...rgb(PAL.sunk));const lines=[[L('Takip verisi','Tracking data'),TLE?L(`${fmt(TLE.objs.length,0)} LEO nesnesi ${tleSrc()}`,Tx`${fmt(TLE.objs.length,0)} LEO objects ${tleSrc(1)}`):L('Temsili katalog','Illustrative catalogue')],[L('Uzay havası','Space weather'),`F10.7 = ${fmt(R.F,0)} sfu (${S.env.sw==='auto'?L('NOAA tahmini','NOAA forecast'):S.env.sw==='off'?L('ortalama aktivite','average activity'):L('elle','manual')})`],[L('Para birimi','Currency'),cu()+(S.fin.cur!=='USD'&&S.fin.fxDate?` (${S.fin.fxDate})`:'')],[L('Dil','Language'),LANGS[S.lang][0]]];
  doc.roundedRect(m,y,W-2*m,24+lines.length*15,4,4,'F');F(9,1,PAL.ink);doc.text(TXT(L('Bu raporun verileri','Data behind this report')),m+12,y+16);lines.forEach(([a,b2],i)=>{F(8,1,PAL.muted);doc.text(TXT(a),m+12,y+32+i*15);F(8,0,PAL.ink);doc.text(TXT(b2),m+130,y+32+i*15)})}
async function pdfFull(R,imgs,blocks,label=L('Fizibilite raporu','Feasibility report')){
  const doc=new window.jspdf.jsPDF({unit:'pt',format:'a4',compress:true}),font=await pdfFonts(doc),W=doc.internal.pageSize.getWidth();
  pdfCover(doc,font,R,imgs,label);doc.addPage();
  const ctx={x:46,w:W-92,top:58,bottom:52,y:58,pageSec:[],secs:[],cur:''};doc.addPage();ctx.pageSec[3]=L('Yönetici özeti','Executive summary');
  pdfBlocks(doc,font,blocks||[...execBlocks(R),...repBlocks(R,imgs,RP.app)],R,ctx);
  ctx.pageSec[2]=L('İçindekiler','Contents');doc.setPage(2);pdfToc(doc,font,ctx,R);pdfChrome(doc,font,ctx,2,label);return doc}
async function pdfBrief(R,imgs){ // tek sayfa yatırımcı özeti
  const doc=new window.jspdf.jsPDF({unit:'pt',format:'a4',compress:true}),font=await pdfFonts(doc),W=doc.internal.pageSize.getWidth(),H=doc.internal.pageSize.getHeight(),m=36,V=VERD()[R.verdict],b=R.fin.base,cs=conjStats(R),{str,weak}=swList(R);
  const F=(z,bb,c)=>{doc.setFont(font,bb?'bold':'normal');doc.setFontSize(z);doc.setTextColor(...rgb(c))};
  doc.setFillColor(...rgb(PAL.navy));doc.rect(0,0,W,118,'F');doc.setFillColor(...rgb(PAL.accent));doc.rect(0,118,W,3,'F');
  F(7.5,1,PAL.accent);doc.text(TXT(L('YATIRIMCI ÖZETİ','INVESTOR BRIEF')),m,34,{charSpace:1.4});{const tf=fitText(doc,font,S.m.name||L('Adsız proje','Untitled project'),W-2*m-110,1,22,11);F(tf.z,1,'#ffffff');doc.text(tf.l,m,62)}
  F(9.5,0,PAL.soft);doc.text(TXT(`${L(R.T.tr,R.T.en)} · ${altS(R)} km / ${fmt(R.inc,1)}° · ${L(`${fmt(R.count,0)} uydu`,Tx`${fmt(R.count,0)} satellites`)} · ${repDate()}`),m,80);F(8.5,0,PAL.soft);doc.text(doc.splitTextToSize(TXT(V[1]),330).slice(0,2),m,97,{lineHeightFactor:1.3});
  const cx=W-m-44,cy=60;pdfDraw(doc,font,chRing(R.overall,cx,cy,36,7.5,'#2b3d5e',PAL[sTone(R.overall)]),0,0);F(20,1,'#ffffff');doc.text(fmt(R.overall,0),cx,cy+5,{align:'center'});F(7.5,1,'#ffffff');doc.text(TXT(V[0]),cx,cy+52,{align:'center'});
  // sol: radar, sağ: göstergeler
  const colW=(W-2*m-16)/2;pdfDraw(doc,font,chRadar(radarVals(R),colW,TH_LIGHT,186).it,m,134);
  const ctxR={x:m+colW+16,w:colW,y:138,top:138,bottom:20,pageSec:[],secs:[],cur:'',newPageSec:false};
  pdfBlocks(doc,font,[{t:'kpis',n:2,items:[K4('NPV',cm(b.npv),cu(),b.npv>0?'good':'bad'),K4('IRR',b.irr==null?'–':fmt(b.irr*100,1),'%'),K4(L('Geri dönüş','Payback'),b.payback==null?'–':fmt(b.payback,1),L('yıl','yrs')),K4(L('Toplam yatırım','Total investment'),cm(b.capex),cu()),K4(L('NPV > 0 olasılığı','P(NPV > 0)'),fmt(R.x.mc.prob*100,0),'%',sTone(R.x.mc.prob*100)),K4(L('Ömür boyu çarpışma','Lifetime collision'),sci(cs.pLife),'')]}],R,ctxR);
  const ctx={x:m,w:W-2*m,y:338,top:338,bottom:20,pageSec:[],secs:[],cur:'',newPageSec:false};
  F(10,1,PAL.ink);doc.text(TXT(L('Kümülatif nakit akışı','Cumulative cash flow')),m,ctx.y);ctx.y+=8;
  pdfBlocks(doc,font,[{t:'chart',f:(R,w,th)=>chCash(R,w,th,168)}],R,ctx);
  // iki sütun: güçlü / zayıf
  const y0=ctx.y+2,cL={x:m,w:colW,y:y0+12,top:y0,bottom:20,pageSec:[],secs:[],cur:'',newPageSec:false},cR={...cL,x:m+colW+16,y:y0+12};
  F(10,1,PAL.good);doc.text(TXT(L('Güçlü yönler','Strengths')),m,y0+4);F(10,1,PAL.bad);doc.text(TXT(L('Zayıf yönler','Weaknesses')),m+colW+16,y0+4);
  pdfBlocks(doc,font,[{t:'notes',items:(str.length?str:[L('Öne çıkan güçlü yön yok','No standout strength')]).slice(0,4).map(s=>['good',s])}],R,cL);
  pdfBlocks(doc,font,[{t:'notes',items:(weak.length?weak:[L('Belirgin zayıf yön yok','No clear weakness')]).slice(0,4).map(s=>[weak.length?'bad':'muted',s])}],R,cR);
  const A=(R.acts||actions(S,R)).slice(0,4),c3={x:m,w:W-2*m,y:Math.max(cL.y,cR.y)+4,top:0,bottom:20,pageSec:[],secs:[],cur:'',newPageSec:false};
  if(A.length){F(10,1,PAL.ink);doc.text(TXT(L('Sonraki adımlar','Next steps')),m,c3.y+6);c3.y+=14;pdfBlocks(doc,font,[{t:'table',z:7.8,cols:[['#',.06],[L('Adım','Action'),.76],[L('Skor kazancı','Score gain'),.18,'r']],rows:A.map((a,i)=>[String(i+1),L(a.tr,a.en),{v:'+'+fmt(a.g,1),t:'good',b:1}])}],R,c3)}
  F(6.8,0,PAL.muted);doc.text(TXT(L(`Low Earth Orbit İ.M.T. · ${repDate()} · tutarlar ${cu()} · yaklaşık modellere dayalı ön fizibilite`,Tx`Low Earth Orbit İ.M.T. · ${repDate()} · amounts in ${cu()} · early feasibility from approximate models`)),m,H-18);
  return doc}
async function pdfDeck(R,imgs,mk){ // 16:9 sunum, koyu tema, 16–18 slayt
  const W=960,H=540,doc=mk?mk():new window.jspdf.jsPDF({unit:'pt',format:[W,H],orientation:'landscape',compress:true}),font=await pdfFonts(doc),m=48;
  const V=VERD()[R.verdict],b=R.fin.base,F=R.fin,E=R.eng,o=R.o,X=R.x,cs=conjStats(R),{rows:SC,str,weak}=swList(R),I=insights(R),K=RISK(),LV=LVL(),G2=GRP(),Rg=R.reg,CP=CJ.cur;
  const A=(R.acts||actions(S,R)),yr=L('yıl','yr'),ys=L('yıl','yrs'),nm=S.m.name||L('Adsız proje','Untitled project'),UP=t=>TXT(t).toLocaleUpperCase(nLoc());
  const C={bg:PAL.navy,card:'#16253f',card2:'#1d3050',line:'#2a3a57',ink:'#e7ecf5',soft:'#9fb0cc',dim:'#6f7f9c',acc:'#ff7a4d',good:'#4dc48c',warn:'#e2aa4c',bad:'#f07263',teal:'#4dbccb'};
  const dark=t=>({good:C.good,warn:C.warn,bad:C.bad,muted:C.soft}[t]||C.ink),tn=l=>l==='low'?'good':l==='med'?'warn':'bad';
  const Fn=(z,bb,c)=>{doc.setFont(font,bb?'bold':'normal');doc.setFontSize(z<10&&c!==C.dim?z+1.2:z);doc.setTextColor(...rgb(c))};
  const op=v=>{try{doc.setGState(new doc.GState({opacity:v,'stroke-opacity':v}))}catch(e){}};
  const wrapT=(s,w)=>doc.splitTextToSize(TXT(s),w);
  const titles=[];let n=0;
  // arka plan: koyu zemin, köşede soluk yörünge halkaları, üstte ince vurgu çizgisi
  const deco=(big)=>{const it=[],cx=big?W*.78:W+40,cy=big?H*.52:H+30;for(let k=0;k<5;k++){const pts=[],rx=(big?250:300)+k*58,ry=(big?95:120)+k*24,rot=-.38;for(let a=0;a<=96;a++){const t=a/96*2*Math.PI,x=Math.cos(t)*rx,y=Math.sin(t)*ry;pts.push([cx+x*Math.cos(rot)-y*Math.sin(rot),cy+x*Math.sin(rot)+y*Math.cos(rot)])}it.push(['pl',pts,{s:k===1?C.acc:'#3a5078',lw:k===1?.8:.6,o:k===1?.35:.28}])}pdfDraw(doc,font,it,0,0)};
  const slide=(title,kick,opt={})=>{if(n++)doc.addPage([W,H],'landscape');doc.setFillColor(...rgb(C.bg));doc.rect(0,0,W,H,'F');if(!opt.plain)deco(false);
    doc.setFillColor(...rgb(C.acc));doc.rect(0,0,W,3,'F');titles.push(title||'');
    if(title){Fn(8.5,1,C.acc);doc.text(UP(kick||''),m,46,{charSpace:1.4});Fn(25,1,'#ffffff');doc.text(TXT(title),m,78)}};
  const card=(x,y,w,h,c=C.card)=>{doc.setFillColor(...rgb(c));doc.roundedRect(x,y,w,h,7,7,'F')};
  const tile=(x,y,w,h,l,v,u,t,big)=>{[v,u]=pctU(v,u);card(x,y,w,h);doc.setFillColor(...rgb(t?dark(t):C.acc));doc.rect(x,y+12,3,h-24,'F');Fn(8.5,0,C.soft);doc.text(wrapT(l,w-26).slice(0,2),x+15,y+19,{lineHeightFactor:1.2});
    Fn(big||22,1,t?dark(t):'#ffffff');const vs=TXT(v);doc.text(vs,x+15,y+h-15);if(u){const vw=doc.getTextWidth(vs);Fn(9.5,0,C.soft);doc.text(TXT(u),x+15+vw+5,y+h-15)}};
  const tiles=(arr,x,y,w,cols,h=80,g=12,big)=>{const tw=(w-g*(cols-1))/cols;arr.forEach((a,i)=>tile(x+(i%cols)*(tw+g),y+Math.floor(i/cols)*(h+g),tw,h,...a.slice(0,4),big))};
  const bars=(items,x,y,w,rh=30)=>{items.forEach(([l,v,mx,t,r],i)=>{const yy=y+i*rh;Fn(10.5,0,C.ink);doc.text(TXT(l),x,yy+10);doc.setFillColor(...rgb(C.line));doc.roundedRect(x,yy+16,w-80,7,3.5,3.5,'F');const fw=clamp(v/mx,0,1)*(w-80);if(fw>7){doc.setFillColor(...rgb(dark(t)));doc.roundedRect(x,yy+16,fw,7,3.5,3.5,'F')}Fn(10.5,1,dark(t));doc.text(TXT(r),x+w,yy+23,{align:'right'})})};
  const bullets=(arr,x,y,w,z=11,gap=8,col=C.ink,dot=C.acc)=>{arr.forEach(t=>{const ls=wrapT(t,w-16);doc.setFillColor(...rgb(dot));doc.circle(x+3,y-3.5,2.2,'F');Fn(z,0,col);doc.text(ls,x+14,y,{lineHeightFactor:1.35});y+=ls.length*z*1.35+gap});return y};
  const chart=(ch,x,y)=>{if(ch)pdfDraw(doc,font,ch.it,x,y)};
  const up={[PAL.bad]:C.bad,[PAL.good]:C.good,[PAL.warn]:C.warn,[PAL.accent]:C.acc,[PAL.teal]:C.teal};
  const big=(ch,k)=>ch?{...ch,it:ch.it.map(i=>{const q=i[i.length-1],o={...q};if(up[o.s])o.s=up[o.s];if(i[0]==='t'){o.z=(o.z||8)*k;if(up[o.c])o.c=up[o.c]}else if(i[0]==='c'&&up[o.f])o.f=up[o.f];else if(i[0]==='r'&&o.f===PAL.navy2)o.f='#5b6f94';return [...i.slice(0,-1),o]})}:null; // slayt okunurluğu için yazıları büyüt
  const img=(im,x,y,w,h)=>{if(!im)return false;try{doc.addImage(im.src,'JPEG',x,y,w,h,undefined,'FAST');return true}catch(e){return false}};
  const ring=(v,cx,cy,r,lw)=>pdfDraw(doc,font,chRing(v,cx,cy,r,lw,'#2b3d5e',dark(sTone(v))),0,0);

  // 1 · Kapak
  slide(null,null,{plain:true});deco(true);
  if(imgs.globe){const w=560,h=w*imgs.globe.r;img(imgs.globe,W-w+70,(H-h)/2+6,w,h);
    for(let k=0;k<14;k++){op(.95-k*.068);doc.setFillColor(...rgb(C.bg));doc.rect(W-w+70+k*9-9,0,10,H,'F')}op(1);doc.setFillColor(...rgb(C.bg));doc.rect(0,0,W-w+62,H,'F');doc.setFillColor(...rgb(C.acc));doc.rect(0,0,W,3,'F')}
  Fn(10,1,C.acc);doc.text(UP(L('Fizibilite sunumu','Feasibility deck')),m,128,{charSpace:2});doc.setFillColor(...rgb(C.acc));doc.rect(m,138,44,4,'F');
  const tf=fitText(doc,font,nm,470,2,48,24);Fn(tf.z,1,'#ffffff');doc.text(tf.l,m,196,{lineHeightFactor:1.02});const ty=196+(tf.l.length-1)*tf.z*1.02;
  Fn(17,0,C.soft);doc.text(TXT(L(R.T.tr,R.T.en)),m,ty+34);
  const chips=[`${altS(R)} km`,`${fmt(R.inc,1)}°${o.isSSO?' SSO':''}`,L(`${fmt(R.count,0)} uydu`,Tx`${fmt(R.count,0)} satellites`),`${fmt(R.mass,0)} kg`,`${R.life} ${ys}`];let cx2=m;
  chips.forEach(c=>{Fn(9.5,1,C.ink);const w=doc.getTextWidth(TXT(c))+20;doc.setFillColor(...rgb(C.card2));doc.roundedRect(cx2,ty+52,w,22,11,11,'F');doc.text(TXT(c),cx2+10,ty+67);cx2+=w+8});
  ring(R.overall,m+46,ty+150,40,8);Fn(24,1,'#ffffff');doc.text(fmt(R.overall,0),m+46,ty+158,{align:'center'});
  Fn(17,1,dark(sTone(R.overall)));doc.text(TXT(V[0]),m+104,ty+140);Fn(10,0,C.soft);doc.text(wrapT(V[1],330).slice(0,3),m+104,ty+158,{lineHeightFactor:1.35});
  Fn(8.5,0,C.dim);doc.text(TXT(`${repDate()} · ${L('tutarlar','amounts in')} ${cu()}`),m,H-30);

  // 2 · İçerik
  const agenda=[[L('Tek bakışta','At a glance'),L('Skor ve temel göstergeler','Score and key figures')],[L('Görev ve yörünge','Mission and orbit'),L('İrtifa, ömür, kapsama, ortam','Altitude, lifetime, coverage, environment')],[L('Mühendislik','Engineering'),L('Bağlantı, güç, yakıt','Link, power, propellant')],[L('Finans','Finance'),L('Nakit, senaryolar, belirsizlik','Cash, scenarios, uncertainty')],[L('Risk ve çarpışma','Risk and collision'),L('Uzay ortamı, örnek çarpışma','Space environment, sample collision')],[L('Uyum ve yol haritası','Compliance and roadmap'),L('Sürdürülebilirlik, mevzuat, takvim','Sustainability, regulation, schedule')],[L('Öneriler','Recommendations'),L('Skoru yükselten adımlar','Actions that lift the score')]];
  slide(L('İçerik','Agenda'),L('Sunum akışı','Outline'));agenda.forEach(([t,d],i)=>{const col=i<4?0:1,row=i<4?i:i-4,x=m+col*430,y=128+row*86;Fn(34,1,C.acc);doc.text(String(i+1).padStart(2,'0'),x,y+30);Fn(16,1,'#ffffff');doc.text(TXT(t),x+66,y+14);Fn(10.5,0,C.soft);doc.text(TXT(d),x+66,y+33);doc.setDrawColor(...rgb(C.line));doc.setLineWidth(.6);doc.line(x+66,y+50,x+380,y+50)});

  // 3 · Tek bakışta
  slide(L('Tek bakışta','At a glance'),L('Sayılarla proje','The project in numbers'));
  const hero=[[fmt(R.overall,0),'/ 100',L('Genel skor','Overall score'),sTone(R.overall)],[cm(b.npv),cu(),L('Net bugünkü değer','Net present value'),b.npv>0?'good':'bad'],[b.irr==null?'–':fmt(b.irr*100,0),'%',L('İç verim oranı','Internal rate of return'),b.irr!=null&&b.irr*100>=S.fin.target?'good':'warn'],
    [b.payback==null?'–':fmt(b.payback,1),ys,L('Geri dönüş süresi','Payback period'),b.payback!=null&&b.payback<=b.H*.6?'good':'warn'],[fmt(X.mc.prob*100,0),'%',L('Değer yaratma olasılığı (Monte Carlo)','Chance of creating value (Monte Carlo)'),sTone(X.mc.prob*100)],[sci(cs.pLife),'',L('Filo ömür boyu çarpışma olasılığı','Fleet lifetime collision probability'),cs.pLife<.01?'good':cs.pLife<.05?'warn':'bad']];
  hero.forEach(([v,u,l,t],i)=>{[v,u]=pctU(v,u);const cw=(W-2*m-2*18)/3,x=m+(i%3)*(cw+18),y=112+Math.floor(i/3)*178;card(x,y,cw,160);doc.setFillColor(...rgb(dark(t)));doc.rect(x,y,cw,3,'F');
    Fn(46,1,dark(t));const vs=TXT(v);doc.text(vs,x+20,y+78);const vw=doc.getTextWidth(vs);Fn(13,0,C.soft);doc.text(TXT(u),x+20+vw+6,y+78);Fn(11,0,C.ink);doc.text(wrapT(l,cw-40).slice(0,2),x+20,y+112,{lineHeightFactor:1.3})});

  // 4 · Yönetici özeti
  slide(L('Genel değerlendirme','Overall assessment'),L('Yönetici özeti','Executive summary'));
  card(m,104,500,64,C.card2);doc.setFillColor(...rgb(dark(sTone(R.overall))));doc.rect(m,104,4,64,'F');Fn(16,1,dark(sTone(R.overall)));doc.text(TXT(`${V[0]} · ${fmt(R.overall,1)} / 100`),m+18,130);Fn(10,0,C.soft);doc.text(wrapT(V[1],470).slice(0,2),m+18,148,{lineHeightFactor:1.3});
  bars(SC.map(([k,nm2,v])=>[`${nm2} · ${pct(WEIGHTS[k])}`,v,100,sTone(v),fmt(v,1)]),m,184,500,34);
  chart(big(chRadar(radarVals(R),350,TH_DARK,230),1.2),W-m-340,100);
  {const gw=(W-2*m-24)/2;[[L('Güçlü yönler','Strengths'),str,C.good],[L('Zayıf yönler','Weaknesses'),weak,C.bad]].forEach(([t,arr,c],i)=>{const x=m+i*(gw+24);card(x,336,gw,158);doc.setFillColor(...rgb(c));doc.rect(x,336,gw,3,'F');Fn(12,1,c);doc.text(TXT(t),x+16,360);let y=380;(arr.length?arr:['–']).slice(0,5).forEach(q=>{const h=wrapT(q,gw-48).length*14.2+5;if(y+h<500)y=bullets([q],x+16,y,gw-32,10.5,5,C.ink,c)})})}

  // 5 · Görev ve yörünge
  slide(L('Görev ve yörünge','Mission and orbit'),L(R.T.tr,R.T.en));
  tiles([[L('İrtifa','Altitude'),altS(R),'km'],[L('Eğim','Inclination'),fmt(R.inc,1),'°'+(o.isSSO?' SSO':'')],[L('Periyot','Orbital period'),fmt(o.period,1),L('dk','min')],[L('Doğal ömür','Natural lifetime'),fmtLife(o.decay),'',o.decay<=5?'good':o.decay<=25?'warn':'bad'],[L('Kapsama yarıçapı','Coverage radius'),fmt(o.cov,0),'km'],[L('En uzun gölge','Max eclipse'),fmt(eclM(R),0),L('dk','min')]],m,104,400,2,72,10);
  chart(big(chDecay(R,430,TH_DARK,200),1.3),W-m-430,104);
  Fn(10,1,'#ffffff');doc.text(TXT(L('LEO içindeki yeriniz','Your place in LEO')),m,372);chart(big(chRuler(R,W-2*m,TH_DARK,118),1.2),m,384);

  // 6 · Yörünge ortamı
  slide(L('Yörünge ortamı','Orbital environment'),TLE?L(`${fmt(TLE.objs.length,0)} izlenen nesne`,Tx`${fmt(TLE.objs.length,0)} tracked objects`):L('Temsili katalog','Illustrative catalogue'));
  if(imgs.globe){const h=380,w=h/imgs.globe.r;card(m,104,w,h,'#0b1526');img(imgs.globe,m,104,w,h)}
  const ex=imgs.globe?m+380/imgs.globe.r+28:m,ew=W-m-ex;
  tiles([[L('±10 km içinde','Within ±10 km'),R.tle?fmt(R.tle.c10,0):'–',L('nesne','objects')],[L('±25 km içinde','Within ±25 km'),fmt(R.tle?R.tle.c25:cs.N,0),L('nesne','objects')],[L('±50 km içinde','Within ±50 km'),R.tle?fmt(R.tle.c50,0):fmt(R.near.length,0),L('nesne','objects')],[L('Nesne yoğunluğu','Object density'),fmt(R.density,0),'/ 100',sTone(100-R.density)]],ex,104,ew,2,70,10);
  const sh=shellMix(R);if(sh){Fn(11,1,'#ffffff');doc.text(TXT(L('Yörüngesi ±25 km kabuktan geçenler','Orbits crossing the ±25 km shell')),ex,282);bars(sh,ex,296,ew,30)}
  Fn(9.5,0,C.soft);doc.text(wrapT(L(`Yakın komşu: ${R.near[0]?R.near[0].n:'–'}. Görüntü rapor anındaki gerçek konumları gösterir (SGP4).`,Tx`Nearest neighbour: ${R.near[0]?R.near[0].n:'–'}. The image shows real positions at report time (SGP4).`),ew),ex,sh?404:290,{lineHeightFactor:1.35});

  // 7 · Kapsama ve yer istasyonları
  slide(L('Kapsama ve yer teması','Coverage and ground contact'),L(`${E.con.planes} düzlem × ${E.con.spp} uydu`,Tx`${E.con.planes} planes × ${E.con.spp} satellites`));
  if(imgs.map){const w=520,h=w*imgs.map.r;card(m-4,100,w+8,h+8,'#dfe4ec');img(imgs.map,m,104,w,h)}
  const kx=imgs.map?m+544:m,kw=W-m-kx;
  tiles([[L('Anlık kapsama','Instant coverage'),fmt(E.con.cov*100,0),'%',E.con.cont?'good':'warn'],[L('Yer teması','Ground contact'),fmt(E.contact,0),L('dk/gün','min/day')]],kx,104,kw,2,70,10);
  let sy=196;Fn(11,1,'#ffffff');doc.text(TXT(L('Yer istasyonları','Ground stations')),kx,sy);sy+=12;
  E.st.slice(0,6).forEach(st=>{card(kx,sy,kw,34,C.card);Fn(10.5,1,C.ink);doc.text(TXT(st.n),kx+12,sy+21);Fn(9,0,C.soft);doc.text(TXT(st.passes?L(`${fmt(st.passes,1)} geçiş · ${fmt(st.min,0)} dk/gün`,Tx`${fmt(st.passes,1)} passes · ${fmt(st.min,0)} min/day`):L('görünmüyor','not visible')),kx+kw-12,sy+21,{align:'right'});sy+=40});
  Fn(9.5,0,C.soft);doc.text(wrapT(contTxt(E.con),kw),kx,Math.min(sy+14,H-60),{lineHeightFactor:1.35});
  {const by=imgs.map?Math.max(104+520*imgs.map.r+34,sy+50):sy+60;if(by<H-70){const hw=(W-2*m-24)/2;bullets(I.eng.slice(0,2),m,by,hw,11,7);bullets(I.orbit.slice(2,4),m+hw+24,by,hw,11,7)}}

  // 8 · Mühendislik
  slide(L('Mühendislik bütçeleri','Engineering budgets'),L('Bağlantı · güç · yakıt','Link · power · propellant'));
  const l=E.link;tiles([[L('Bağlantı marjı','Link margin'),l?fmt(l.margin,1):'–','dB',l?(l.margin>=3?'good':l.margin>=0?'warn':'bad'):'bad'],[L('En yüksek hız','Highest rate'),l?fmt(l.maxRate,0):'–','Mbps'],[L('Günlük veri / uydu','Daily data / sat'),l?fmt(l.gb,1):'–','GB'],[L('Panel gücü (ömür sonu)','Array power (EOL)'),fmt(E.pow.psa,0),'W'],
    [L('Batarya','Battery'),fmt(E.pow.batt,0),'Wh'],[L('Güç sistemi / kütle','Power system / mass'),fmt(E.pow.frac*100,0),'%',E.pow.frac>.35?'warn':''],[L('Toplam Δv','Total Δv'),fmt(E.prop.dv,0),'m/s'],[L('Yakıt kütlesi','Propellant'),E.prop.m==null?'–':fmt(E.prop.m,1),'kg',E.prop.m==null?'bad':'']],m,100,W-2*m,4,66,10);
  Fn(11,1,'#ffffff');doc.text(TXT(L('İki yörüngede güç ve batarya','Power and battery over two orbits')),m,268);chart(big(chPower(R,W-2*m,TH_DARK,210),1.2),m,282);

  // 9 · Finansal görünüm
  slide(L('Finansal görünüm','Financial outlook'),L(`Tutarlar ${cu()}`,Tx`Amounts in ${cu()}`));
  tiles([['NPV',cm(b.npv),cu(),b.npv>0?'good':'bad'],['IRR',b.irr==null?'–':fmt(b.irr*100,1),'%',b.irr!=null&&b.irr*100>=S.fin.target?'good':'warn'],[L('Geri dönüş','Payback'),b.payback==null?'–':fmt(b.payback,1),ys],[`ROI (${b.H} ${yr})`,b.roi==null?'–':fmt(b.roi,0),'%'],[L('Toplam yatırım','Total investment'),cm(b.capex),cu()]],m,100,236,1,66,9);
  chart(big(chCash(R,W-2*m-260,TH_DARK,380),1.25),m+260,104);

  // 10 · Senaryolar
  slide(L('Üç senaryo','Three scenarios'),L('Kötümser · baz · iyimser','Pessimistic · base · optimistic'));
  [[L('Kötümser','Pessimistic'),F.pess,L('Gelir −%25 · yatırım +%20 · büyüme −5 puan','Revenue −25% · capex +20% · growth −5 pts'),'bad'],[L('Baz','Base'),b,L('Girdiğiniz değerler','Your inputs'),'warn'],[L('İyimser','Optimistic'),F.opt,L('Gelir +%20 · yatırım −%5 · büyüme +5 puan','Revenue +20% · capex −5% · growth +5 pts'),'good']].forEach(([t,x,d,tc],i)=>{
    const cw=(W-2*m-2*16)/3,cx=m+i*(cw+16),y=104;card(cx,y,cw,200,i===1?C.card2:C.card);doc.setFillColor(...rgb(dark(tc)));doc.rect(cx,y,cw,3,'F');Fn(15,1,'#ffffff');doc.text(TXT(t),cx+18,y+30);Fn(9,0,C.soft);doc.text(wrapT(d,cw-36),cx+18,y+47);
    Fn(9,0,C.soft);doc.text('NPV',cx+18,y+84);Fn(30,1,x.npv>0?C.good:C.bad);doc.text(TXT(cm(x.npv)),cx+18,y+116);Fn(10,0,C.soft);doc.text(TXT(cu()),cx+cw-18,y+116,{align:'right'});
    doc.setDrawColor(...rgb(C.line));doc.line(cx+18,y+132,cx+cw-18,y+132);Fn(9,0,C.soft);doc.text('IRR',cx+18,y+152);doc.text(TXT(L('Geri dönüş','Payback')),cx+cw/2,y+152);
    Fn(14,1,C.ink);doc.text(x.irr==null?'–':TXT(pct(fmt(x.irr*100,1))),cx+18,y+174);doc.text(TXT(x.payback==null?L('yok','none'):fmt(x.payback,1)+' '+ys),cx+cw/2,y+174)});
  Fn(11,1,'#ffffff');doc.text(TXT(L('Baz senaryoda yıllık gelir ve gider','Annual revenue and cost, base case')),m,330);chart(big(chRevCost(R,W-2*m,TH_DARK,160),1.2),m,342);

  // 11 · Yatırım ve gelir yapısı
  slide(L('Yatırım ve gelir yapısı','Investment and revenue structure'),L('Birim ekonomisi','Unit economics'));
  chart(big(chDonut(capexParts(R),410,TH_DARK,220,L('Yatırım dağılımı','Investment mix'),[cm(capexParts(R).reduce((s2,p)=>s2+p[1],0)),cu()]),1.3),m,104);
  chart(big(chDonut(revParts(R),410,TH_DARK,220,L('Yıllık gelir dağılımı','Annual revenue mix'),[cm(revParts(R).reduce((s2,p)=>s2+p[1],0)),cu()+'/'+yr]),1.3),W-m-410,104);
  tiles([[L('Başabaş yıllık gelir','Break-even revenue'),X.be==null?'–':cm(X.be),cu()+'/'+yr],[L('Gelir / başabaş','Revenue / break-even'),X.be?fmt(b.rev0/X.be,2):'–','×',X.be?(b.rev0/X.be>=1.2?'good':b.rev0/X.be>=1?'warn':'bad'):''],[L('Uydu başına yatırım','Capex per satellite'),cm(b.capex/R.count,2),cu()],[L('Uydu başına yıllık gelir','Revenue per satellite'),cm(b.rev0/R.count,2),cu()]],m,356,W-2*m,4,76,12);
  Fn(9.5,0,C.soft);doc.text(TXT(L(`Gelir yoğunlaşma endeksi (HHI) ${fmt(F.hhi,2)} · ${I.fin[3]}`,Tx`Revenue concentration (HHI) ${fmt(F.hhi,2)} · ${I.fin[3]}`)),m,456);

  // 12 · Belirsizlik
  slide(L('Belirsizlik ve duyarlılık','Uncertainty and sensitivity'),L(`Monte Carlo · ${fmt(X.mc.N,0)} deneme`,Tx`Monte Carlo · ${fmt(X.mc.N,0)} trials`));
  tiles([[L('NPV > 0 olasılığı','P(NPV > 0)'),fmt(X.mc.prob*100,0),'%',sTone(X.mc.prob*100)],[L('P10 (kötü durum)','P10 (downside)'),cm(X.mc.p10),cu(),X.mc.p10>0?'good':'bad'],[L('P50 (medyan)','P50 (median)'),cm(X.mc.p50),cu()],[L('P90 (iyi durum)','P90 (upside)'),cm(X.mc.p90),cu()]],m,100,W-2*m,4,70,12);
  Fn(12,1,'#ffffff');doc.text(TXT(L('NPV dağılımı','NPV distribution')),m,202);chart(big(chMC(R,(W-2*m)/2-16,TH_DARK,240),1.2),m,214);
  Fn(12,1,'#ffffff');doc.text(TXT(L('Duyarlılık: NPV değişimi','Sensitivity: change in NPV')),W/2+8,202);chart(big(chTornado(R,(W-2*m)/2-8,TH_DARK),1.3),W/2+8,222);
  Fn(10,0,C.soft);doc.text(wrapT(I.fin[2],(W-2*m)/2-8),W/2+8,322,{lineHeightFactor:1.35});
  {const P3=FINP(),x=W/2+8,w=(W-2*m)/2-8;Fn(12,1,'#ffffff');doc.text(TXT(L(`Finans skoru dökümü · ${fmt(F.score,0)} / 100`,Tx`Finance score breakdown · ${fmt(F.score,0)} / 100`)),x,352);bars(F.parts.map(([k,g,mx])=>[P3[k],g,mx,sTone(g/mx*100),`${fmt(g,1)} / ${mx}`]),x,362,w,Math.min(27,132/F.parts.length))}

  // 13 · Risk
  slide(L('Uzay ortamı riskleri','Space environment risks'),L(`Ortalama risk ${fmt(R.risk.avg,0)} / 100`,Tx`Average risk ${fmt(R.risk.avg,0)} / 100`));
  bars([...R.risk.list].sort((a,c)=>c.s-a.s).map(r=>[K[r.k][0],r.s,100,tn(r.l),`${fmt(r.s,0)} · ${LV[r.l]}`]),m,104,450,40);
  tiles([[L('Yakın geçiş < 1 km','Approaches < 1 km'),fmt(cs.c1,cs.c1<10?1:0),L('/uydu/yıl','/sat/yr')],[L('Ortalama bağıl hız','Mean relative speed'),fmt(cs.vr,1),'km/s'],[L('Yakın geçiş < 200 m','Approaches < 200 m'),fmt(cs.c02,cs.c02<10?2:0),L('/uydu/yıl','/sat/yr')],[L('Ömür boyu çarpışma','Lifetime collision'),sci(cs.pLife),L('filo','fleet'),cs.pLife<.01?'good':cs.pLife<.05?'warn':'bad']],W-m-370,104,370,2,78,12);
  Fn(11,1,'#ffffff');doc.text(TXT(L('Filo çarpışma olasılığı zamanla','Fleet collision probability over time')),W-m-370,302);chart(big(chFleetP(R,370,TH_DARK,150),1.15),W-m-370,314);
  bullets([...I.risk.slice(0,3),I.orbit[1]],m,104+R.risk.list.length*40+22,450,11,7);

  // 14 · Örnek çarpışma
  if(CP){slide(L('Örnek çarpışma senaryosu','Sample collision scenario'),L('Karşı nesne: ','Other object: ')+CP.ob.n);
    card(m,100,W-2*m,300,'#0b1526');chart(big(chCollide(R,W-2*m-40,TH_DARK,280),1.25),m+20,110);
    const nums=[[fmt(CP.ke/4184,1),L('ton TNT eşdeğeri','tonnes TNT equivalent')],[fmt(CP.N10,0),L('izlenebilir parça (≥10 cm)','trackable fragments (≥10 cm)')],[fmt(CP.N1,0),L('öldürücü parça (≥1 cm)','lethal fragments (≥1 cm)')],[fmtLife(CP.life),L('parçaların yörüngede kalma süresi','fragment orbital lifetime')]];
    nums.forEach(([v,t],i)=>{const cw=(W-2*m-3*14)/4,x=m+i*(cw+14);Fn(24,1,i===0?C.acc:'#ffffff');doc.text(TXT(v),x,438);Fn(9,0,C.soft);doc.text(wrapT(t,cw),x,456)})}

  if(CP){const Cl=cloudOf(CP),cw=(W-2*m-18)/2;slide(L('Enkaz yıllarca kalır','The debris stays for years'),L('Parçalanma çözümlemesi','Breakup analysis'));
    card(m,100,cw,300,'#0b1526');card(m+cw+18,100,cw,300,'#0b1526');
    Fn(12,1,'#ffffff');doc.text(TXT(L('Parçaların en alçak ve en yüksek noktası','Lowest and highest point of the fragments')),m+16,122);doc.text(TXT(L('Yörüngede kalan izlenebilir parça','Trackable fragments still in orbit')),m+cw+34,122);
    chart(big(chGabbard(CP,Cl,cw-28,TH_DARK,255),1.15),m+14,134);chart(big(chRemain(CP,Cl,cw-28,TH_DARK,255),1.15),m+cw+32,134);
    const al=y=>Math.round(alive(Cl,y)*100);[[al(1),L('1 yıl sonra kalan','left after 1 year')],[al(5),L('5 yıl sonra kalan','left after 5 years')],[al(25),L('25 yıl sonra kalan','left after 25 years')]].forEach(([v,t],i)=>{const c=(W-2*m-2*14)/3,x=m+i*(c+14);Fn(24,1,i===2?C.acc:'#ffffff');doc.text(pct(v),x,438);Fn(9.5,0,C.soft);doc.text(TXT(t),x,456)})}

  // 15 · Sürdürülebilirlik ve mevzuat
  slide(L('Sürdürülebilirlik ve mevzuat','Sustainability and compliance'),L('Uyum','Compliance'));
  ring(R.sus.score,m+40,140,30,7);Fn(17,1,'#ffffff');doc.text(fmt(R.sus.score,0),m+40,146,{align:'center'});Fn(14,1,'#ffffff');doc.text(TXT(L('Sürdürülebilirlik','Sustainability')),m+84,136);Fn(9.5,0,C.soft);doc.text(TXT(I.sus[1]),m+84,154);
  bars(R.sus.groups.map(([k,arr,max])=>{const g=arr.reduce((a,c)=>a+c[1],0);return [G2[k],g,max,sTone(g/max*100),`${fmt(g,1)} / ${max}`]}),m,190,410,36);
  {const y=190+R.sus.groups.length*36+20,g=R.flags.filter(q=>q.tab==='sustainability').slice(0,3).map(q=>L(q.tr,q.en)),ac=A.filter(a=>a.tab==='sustainability').slice(0,4).map(a=>`${L(a.tr,a.en)} (+${fmt(a.g,1)})`),li=[...g,...ac].slice(0,5);if(li.length){Fn(11,1,C.warn);doc.text(TXT(L('Dikkat edilecekler ve kazanım fırsatları','Points to watch and easy gains')),m,y);bullets(li,m,y+20,400,11,5,C.ink,C.warn)}}
  const rx=W/2+20,rw=W-m-rx;ring(Rg.score,rx+30,140,30,7);Fn(17,1,'#ffffff');doc.text(fmt(Rg.score,0),rx+30,146,{align:'center'});Fn(14,1,'#ffffff');doc.text(TXT(L('Mevzuat','Compliance')),rx+74,136);Fn(9.5,0,dark(Rg.status==='ready'?'good':Rg.status==='near'?'warn':'bad'));doc.text(TXT(STAT()[Rg.status][0]),rx+74,154);
  bars([[L('Zorunlu maddeler','Mandatory items'),Rg.md,Rg.man,Rg.md===Rg.man?'good':'bad',`${Rg.md} / ${Rg.man}`],[L('Önerilen maddeler','Recommended items'),Rg.rd,Rg.rec,sTone(Rg.rd/Rg.rec*100),`${Rg.rd} / ${Rg.rec}`]],rx,190,rw,36);
  const miss=Rg.items.filter(i=>i.m&&!i.done).slice(0,6);if(miss.length){Fn(11,1,C.bad);doc.text(TXT(L(`Lisansı engelleyen eksikler · en az ${Rg.months} ay`,Tx`Gaps blocking the licence · at least ${Rg.months} months`)),rx,282);bullets(miss.map(i=>L(i.tr,i.en)),rx,302,rw,11,5,C.ink,C.bad)}

  // 16 · Yol haritası
  if(R.plan.ok){slide(L('Yol haritası','Roadmap'),L(`Fırlatma ${S.plan.launch} · ${R.plan.toL} ay sonra`,Tx`Launch ${S.plan.launch} · in ${R.plan.toL} months`));chart(big(chGantt(R,W-2*m,TH_DARK),1.25),m,112);bullets([...I.plan,...(Rg.miss?[I.reg[1]]:[])],m,414,W-2*m,11.5,8);
    const Nn={permit:L('Lisans ve izinler','Licences and permits'),dev:L('Geliştirme ve üretim','Development and build'),launch:L('Fırlatma ve devreye alma','Launch and commissioning'),ops:L('Operasyon','Operations'),disp:L('Yörüngeden çıkış','Disposal')},dt=mm=>new Date(R.plan.now.getFullYear(),R.plan.now.getMonth()+mm,1).toLocaleDateString(dLoc(),{year:'numeric',month:'short'});
    const bs=R.plan.bars.filter(([,a,c])=>c>a),cw=(W-2*m-(bs.length-1)*12)/Math.max(1,bs.length);bs.forEach(([k,a,c],i)=>{const x=m+i*(cw+12);card(x,288,cw,90);Fn(10,1,'#ffffff');doc.text(wrapT(Nn[k],cw-24).slice(0,2),x+12,308);Fn(19,1,C.acc);doc.text(TXT(`${c-a} ${L('ay','mo')}`),x+12,348);Fn(8.5,0,C.soft);doc.text(TXT(`${dt(a)} – ${dt(c)}`),x+12,366)})}

  // 17 · Öneriler
  slide(L('Öneriler ve sonraki adımlar','Recommendations and next steps'),L('Skoru yükselten adımlar','Actions that lift the score'));
  const A8=A.slice(0,8);A8.forEach((a,i)=>{const yy=104+i*44;card(m,yy,450,36);Fn(15,1,C.acc);doc.text(String(i+1),m+16,yy+24);Fn(10.5,0,C.ink);doc.text(wrapT(L(a.tr,a.en),350)[0],m+40,yy+23);Fn(11,1,C.good);doc.text('+'+fmt(a.g,1),m+436,yy+23,{align:'right'})});
  if(!A8.length){Fn(13,0,C.ink);doc.text(TXT(L('İşaretlenecek açık madde kalmadı.','No open checklist items left.')),m,130)}
  if(A8.length){const tg=A8.reduce((q,a)=>q+a.g,0);Fn(11,0,C.soft);doc.text(TXT(L(`Toplam kazanç: +${fmt(tg,1)} puan · yeni skor ~${fmt(Math.min(100,R.raw+tg),0)} / 100`,Tx`Total gain: +${fmt(tg,1)} points · new score ~${fmt(Math.min(100,R.raw+tg),0)} / 100`)),m+480,474);doc.text(TXT(capNote(R,R.raw+tg)),m+480,490);Fn(11,1,'#ffffff');doc.text(TXT(L('Skor şelalesi','Score waterfall')),m+480,108);chart(big(chWaterfall(R,W-2*m-480,TH_DARK,330),1.15),m+480,122)}

  // 18 · Kapanış
  slide(null,null,{plain:true});deco(true);
  Fn(10,1,C.acc);doc.text(UP(L('Sonuç','Conclusion')),m,112,{charSpace:2});doc.setFillColor(...rgb(C.acc));doc.rect(m,122,44,4,'F');
  Fn(36,1,dark(sTone(R.overall)));doc.text(TXT(V[0]),m,176);Fn(13,0,C.soft);doc.text(wrapT(V[1],520).slice(0,2),m,204,{lineHeightFactor:1.35});
  const keys=[I.fin[0],Rg.miss?I.reg[1]:I.reg[0],I.risk[2],...(A.length&&I.narr[4]?[I.narr[4]]:[])];bullets(keys,m,258,540,12.5,12,C.ink);
  ring(R.overall,W-m-110,H/2+6,74,12);Fn(44,1,'#ffffff');doc.text(fmt(R.overall,0),W-m-110,H/2+20,{align:'center'});Fn(10,0,C.soft);doc.text('/ 100',W-m-110,H/2+40,{align:'center'});
  Fn(8.5,0,C.dim);doc.text(TXT(L('Low Earth Orbit İ.M.T. ile üretildi. Değerler eğitim ve ön fizibilite amaçlı yaklaşık modellere dayanır.','Produced with Low Earth Orbit İ.M.T. Values come from approximate models for education and early feasibility.')),m,H-38);

  // alt bilgi ve ilerleme göstergesi (toplam slayt sayısı belli olduktan sonra)
  const N=doc.internal.getNumberOfPages();for(let i=1;i<=N;i++){doc.setPage(i);if(i===1)continue;
    Fn(8,0,C.dim);doc.text(TXT(`${nm} · ${repDate()}`),m,H-20);Fn(8,1,C.soft);doc.text(`${String(i).padStart(2,'0')} / ${String(N).padStart(2,'0')}`,W-m,H-20,{align:'right'});
    const pw=120,px=W-m-pw,py=40;doc.setFillColor(...rgb(C.line));doc.roundedRect(px,py,pw,3,1.5,1.5,'F');doc.setFillColor(...rgb(C.acc));doc.roundedRect(px,py,pw*i/N,3,1.5,1.5,'F')}
  return doc}

/* ---------------- HTML ---------------- */
function htmlBlocks(blocks,R){
  let h='',open=false,lastH='';const tc=t=>t?` class="t-${t}"`:'';
  for(const B of blocks){if(!B)continue;switch(B.t){
    case 'sec':if(open)h+='</section>';open=true;h+=`<section id="s-${B.n??'x'}"><header class="sh">${B.n!=null?`<span class="sn">${secNo(B.n)}</span>`:''}<div><h2>${esc(B.title)}</h2>${B.sub?`<p>${esc(B.sub)}</p>`:''}</div></header>`;break;
    case 'h':lastH=B.x;h+=`<h3>${esc(B.x)}</h3>`;break;
    case 'p':h+=`<p${B.c?' class="mut"':''}>${esc(strip(B.x)).replace(/\n/g,'<br>')}</p>`;break;
    case 'kpis':h+=`<div class="kpis">${B.items.map(([l,v,u,t])=>`<div class="kpi${t?' k-'+t:''}"><small>${esc(l)}</small><b>${esc(v)}</b> <span>${esc(u||'')}</span></div>`).join('')}</div>`;break;
    case 'table':if(!B.rows.length)break;h+=`<div class="tw"><table><thead><tr>${B.cols.map(c=>`<th${c[2]==='r'?' class="r"':''}>${esc(c[0])}</th>`).join('')}</tr></thead><tbody>${B.rows.map(r=>`<tr>${r.map((c,i)=>{const o=c!==null&&typeof c==='object'?c:{v:c};return `<td class="${B.cols[i][2]==='r'?'r':''}${o.t?' t-'+o.t:''}${o.b?' b':''}">${(([a,...b])=>a+b.map(x=>`<br><small>${x}</small>`).join(''))(esc(strip(o.v??'')).split('\n'))}</td>`}).join('')}</tr>`).join('')}</tbody></table></div>`;break;
    case 'bars':h+=`<div class="bars">${B.items.map(([l,v,mx,t,r])=>`<div class="bar"><span>${esc(l)}</span><i><u class="b-${t}" style="width:${clamp(v/mx*100,0,100).toFixed(1)}%"></u></i><b${tc(t)}>${esc(r??fmt(v,1))}</b></div>`).join('')}</div>`;break;
    case 'notes':if(!B.items.length)break;h+=`<ul class="notes">${B.items.map(([t,a,c])=>`<li class="n-${tKey(t)}"><b>${esc(a)}</b>${c?`<small>${esc(strip(c))}</small>`:''}</li>`).join('')}</ul>`;break;
    case 'chart':{const ch=B.f(R,B.w||640,TH_LIGHT);if(ch)h+=`<figure class="ch"${B.w?` style="max-width:${B.w*1.25}px"`:''}>${svgOf(ch,'',strip(B.cap||lastH))}${B.cap?`<figcaption>${esc(B.cap)}</figcaption>`:''}</figure>`;break}
    case 'key':if(!B.items.length)break;h+=`<aside class="key"><b>${esc(B.title||L('Öne çıkanlar','Key findings'))}</b><ul>${B.items.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></aside>`;break;
    case 'chart2':{const a=B.f[0](R,320,TH_LIGHT),b=B.f[1](R,320,TH_LIGHT);h+=`<figure class="ch two"><div>${svgOf(a)}${svgOf(b)}</div>${B.cap?`<figcaption>${esc(B.cap)}</figcaption>`:''}</figure>`;break}
    case 'img':h+=`<figure class="im"><img src="${B.src}" alt="">${B.cap?`<figcaption>${esc(B.cap)}</figcaption>`:''}</figure>`;break}}
  return h+(open?'</section>':'')}
// Blokları düz metne çevirir (TXT raporundaki pazar, yatırım, zincirleme etki ve girdi bölümleri)
function textBlocks(blocks){const x=[],t=s=>strip(String(s??'')).replace(/\s*\n\s*/g,' / ');
  for(const B of blocks){if(!B)continue;switch(B.t){case 'sec':x.push('',t(B.title).toLocaleUpperCase(nLoc()));break;case 'h':x.push('','- '+t(B.x));break;case 'p':x.push('  '+t(B.x));break;
    case 'kpis':B.items.forEach(([l,v,u])=>x.push(`  ${t(l)}: ${t(v)}${u?' '+t(u):''}`));break;case 'key':B.items.forEach(i=>x.push('  * '+t(i)));break;case 'notes':B.items.forEach(([,a,c])=>x.push('  * '+t(a)+(c?': '+t(c):'')));break;
    case 'bars':B.items.forEach(([l,v,,,r])=>x.push(`  ${t(l)}: ${t(r??fmt(v,1))}`));break;
    case 'table':{const c=r=>r.map(q=>t(q!==null&&typeof q==='object'?q.v:q)).join(' | ');x.push('  '+B.cols.map(q=>t(q[0])).join(' | '));B.rows.forEach(r=>x.push('  '+c(r)))}}}
  return x}
function htmlReport(R,imgs,only,label=L('Fizibilite raporu','Feasibility report')){
  const V=VERD()[R.verdict],blocks=only||[...execBlocks(R),...repBlocks(R,imgs,RP.app)],secs=blocks.filter(b=>b&&b.t==='sec'),ring=svgOf({w:120,h:120,it:chRing(R.overall,60,60,48,10,'#2b3d5e',PAL[sTone(R.overall)])});
  const css=`:root{--ink:#15223b;--mut:#5a667e;--line:#dfe4ec;--sunk:#f3f5f8;--acc:#e4572e;--good:#1c8556;--warn:#a86a10;--bad:#bf3a2b;--navy:#0e1a30}
*{box-sizing:border-box}body{margin:0;background:#e9edf3;color:var(--ink);font:15px/1.55 'IBM Plex Sans','Noto Sans',system-ui,'Segoe UI',sans-serif}
.page{max-width:980px;margin:0 auto;background:#fff;box-shadow:0 10px 40px rgba(14,26,48,.12)}
.cover{background:var(--navy);color:#fff;padding:48px 56px 40px;display:grid;grid-template-columns:1.1fr .9fr;gap:24px;align-items:center;position:relative;overflow:hidden}
.cover .kick{color:var(--acc);font-weight:700;letter-spacing:.16em;font-size:12px;text-transform:uppercase}.cover h1{font-size:46px;line-height:1.05;margin:10px 0 6px}.cover .ty{color:#b9c6dd;font-size:18px}
.cover .meta{color:#b9c6dd;font-size:13px;margin-top:16px}.cover .sc{display:flex;gap:16px;align-items:center;margin-top:26px}.cover .sc svg{width:110px;height:110px}.cover .sc b{font-size:20px;display:block}.cover .sc small{color:#b9c6dd;font-size:13px}
.cover .ringv{position:relative}.cover .ringv span{position:absolute;inset:0;display:grid;place-items:center;font-size:30px;font-weight:700}.cover img{width:100%;border-radius:10px}
nav.toc{padding:28px 56px;border-bottom:1px solid var(--line);columns:2;column-gap:40px}nav.toc a{display:flex;gap:12px;color:var(--ink);text-decoration:none;padding:5px 0;break-inside:avoid}nav.toc a span{color:var(--acc);font-weight:700;min-width:26px}
section{padding:34px 56px;border-bottom:1px solid var(--line)}.sh{display:flex;gap:16px;align-items:flex-start;border-bottom:2px solid var(--line);padding-bottom:12px;margin-bottom:18px;position:relative}.sh:after{content:'';position:absolute;left:0;bottom:-2px;width:48px;height:2px;background:var(--acc)}
.sn{font-size:34px;font-weight:800;color:var(--acc);line-height:1}.sh h2{margin:0;font-size:26px}.sh p{margin:2px 0 0;color:var(--mut);font-size:13.5px}
h3{font-size:16px;margin:24px 0 10px}p{margin:0 0 12px}p.mut{color:var(--mut);font-size:13px}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:8px 0 16px}.kpi{background:var(--sunk);border-radius:8px;padding:10px 14px;border-left:3px solid #1b2c4a}.kpi small{display:block;color:var(--mut);font-size:12px}.kpi b{font-size:22px}.kpi span{color:var(--mut);font-size:12px}
.k-good{border-color:var(--good)}.k-good b{color:var(--good)}.k-warn{border-color:var(--warn)}.k-warn b{color:var(--warn)}.k-bad{border-color:var(--bad)}.k-bad b{color:var(--bad)}
.key{background:#fff4ef;border-left:3px solid var(--acc);border-radius:6px;padding:12px 16px;margin:4px 0 18px}.key b{color:var(--acc);font-size:11px;letter-spacing:.12em;text-transform:uppercase}.key ul{margin:6px 0 0;padding-left:18px}.key li{margin:3px 0}
.ch.two>div{display:grid;grid-template-columns:1fr 1fr;gap:20px}@media(max-width:700px){.ch.two>div{grid-template-columns:1fr}}
.tw{overflow-x:auto;margin:6px 0 16px}table{width:100%;border-collapse:collapse;font-size:13.5px}th{background:var(--navy);color:#fff;text-align:left;font-size:11px;letter-spacing:.06em;text-transform:uppercase;padding:8px 10px}td{padding:7px 10px;border-bottom:1px solid var(--line);vertical-align:top}td small{color:var(--mut)}tbody tr:nth-child(even){background:var(--sunk)}
.r{text-align:right;font-variant-numeric:tabular-nums}.b{font-weight:600}.t-good{color:var(--good)}.t-warn{color:var(--warn)}.t-bad{color:var(--bad)}
.bars{display:grid;gap:8px;margin:8px 0 18px}.bar{display:grid;grid-template-columns:34% 1fr 110px;gap:12px;align-items:center;font-size:14px}.bar i{height:8px;background:var(--line);border-radius:4px;overflow:hidden}.bar u{display:block;height:100%;border-radius:4px;background:var(--ink)}.bar b{text-align:right}
.b-good{background:var(--good)!important}.b-warn{background:var(--warn)!important}.b-bad{background:var(--bad)!important}
ul.notes{list-style:none;padding:0;margin:6px 0 16px;display:grid;gap:8px}ul.notes li{border-left:3px solid var(--mut);padding:2px 0 2px 12px}ul.notes li b{display:block}ul.notes li small{color:var(--mut);font-size:13px}.n-good{border-color:var(--good)!important}.n-warn{border-color:var(--warn)!important}.n-bad{border-color:var(--bad)!important}
figure{margin:10px 0 18px}figure.ch svg{width:100%;height:auto;font-family:inherit}figure.ch{margin-left:auto;margin-right:auto}figure img{width:100%;border-radius:8px;display:block}figcaption{color:var(--mut);font-size:12.5px;margin-top:6px}
footer.f{padding:22px 56px;color:var(--mut);font-size:12.5px}
@media (max-width:720px){.cover{grid-template-columns:1fr;padding:32px 24px}section,nav.toc,footer.f{padding-left:20px;padding-right:20px}nav.toc{columns:1}.bar{grid-template-columns:1fr 80px}.bar i{grid-column:1/-1;grid-row:2}}
@media print{body{background:#fff}.page{box-shadow:none;max-width:none}section{break-before:page;border:0}.cover{-webkit-print-color-adjust:exact;print-color-adjust:exact}th,.kpi,.bar i,.bar u,tbody tr{-webkit-print-color-adjust:exact;print-color-adjust:exact}tr,figure,.kpi,ul.notes li{break-inside:avoid}@page{size:A4;margin:14mm}}`;
  return `<!DOCTYPE html><html lang="${S.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(S.m.name||'Low Earth Orbit İ.M.T.')} · ${esc(label)}</title><style>${css}</style></head><body><div class="page">
<div class="cover"><div><div class="kick">${esc(label)}</div><h1>${esc(S.m.name||L('Adsız proje','Untitled project'))}</h1><div class="ty">${esc(L(R.T.tr,R.T.en))}</div>
<div class="meta">${esc(`${altS(R)} km · ${fmt(R.inc,1)}° · ${L(`${fmt(R.count,0)} uydu × ${fmt(R.mass,0)} kg · ${R.life} yıl`,Tx`${fmt(R.count,0)} satellites × ${fmt(R.mass,0)} kg · ${R.life} years`)}`)}<br>${esc(repDate())} · ${esc(L('tutarlar','amounts in'))} ${esc(cu())}</div>
<div class="sc"><div class="ringv">${ring}<span>${fmt(R.overall,0)}</span></div><div><b>${esc(V[0])}</b><small>${esc(V[1])}</small></div></div></div>
<div>${imgs.globe?`<img src="${imgs.globe.src}" alt="">`:''}</div></div>
<nav class="toc">${secs.map(s=>`<a href="#s-${s.n??'x'}"><span>${secNo(s.n)}</span>${esc(s.title)}</a>`).join('')}</nav>
${htmlBlocks(blocks,R)}
<footer class="f">${esc(L(`Low Earth Orbit İ.M.T. ile ${repDate()} tarihinde üretildi. Değerler eğitim ve ön fizibilite amaçlı yaklaşık modellere dayanır.`,Tx`Produced with Low Earth Orbit İ.M.T. on ${repDate()}. Values come from approximate models for education and early feasibility.`))}</footer></div></body></html>`}

/* ---------------- arayüz ---------------- */
const secNo=n=>n==null?'—':typeof n==='number'?String(n).padStart(2,'0'):String(n);
const RP_TPL=()=>({full:[L('Detaylı rapor','Detailed report'),L('Kapak, içindekiler, yönetici özeti, 8 bölüm, vektör grafikler, ekler','Cover, contents, executive summary, 8 sections, vector charts, appendices'),L('A4 · ~33 sayfa','A4 · ~33 pages')],
  risk:[L('Risk raporu','Risk report'),L('Risk listesi ve matris, risk risk ayrıntı, irtifa karşılaştırması, çarpışma, zincirleme etki, iş riskleri, önlemlerin etkisi, kaynaklar','Risk register and matrix, each risk in detail, altitude comparison, collisions, cascade, business risks, effect of measures, sources'),L('A4 · ~25 sayfa','A4 · ~25 pages')],
  brief:[L('Yatırımcı özeti','Investor brief'),L('Skorlar, radar, temel finans göstergeleri, nakit akışı, güçlü/zayıf yönler ve sonraki adımlar','Scores, radar, key financials, cash flow, strengths/weaknesses and next steps'),L('A4 · 1 sayfa','A4 · 1 page')],
  deck:[L('Sunum','Slide deck'),L('Koyu temalı 16:9 slaytlar: tek bakışta, özet, yörünge ortamı, kapsama, güç, finans, senaryolar, belirsizlik, risk, örnek çarpışma, uyum, yol haritası, öneriler','Dark 16:9 slides: at a glance, summary, orbital environment, coverage, power, finance, scenarios, uncertainty, risk, sample collision, compliance, roadmap, recommendations'),L('16:9 · 19 slayt · PDF ya da PowerPoint','16:9 · 19 slides · PDF or PowerPoint')]});
function rpRender(){const box=$('#rpTpls');if(!box)return;const T=RP_TPL();
  box.innerHTML=Object.entries(T).map(([k,[n,d,m]])=>`<label class="rp-t${RP.tpl===k?' on':''}"><input type="radio" name="rptpl" value="${k}" ${RP.tpl===k?'checked':''}><span class="rp-th rp-${k}" aria-hidden="true"><i></i><i></i><i></i><i></i></span><b>${n}</b><small>${d}</small><em>${m}</em></label>`).join('');
  $('#btnRepPdf').textContent=L('PDF indir','Download PDF');box.setAttribute('aria-label',L('Rapor türü','Report type'));rpState()}
// Web raporu yalnızca detaylı rapor ve risk raporu için var
const rpState=()=>['btnRepHtml','btnRepHtmlPrev'].forEach(i=>{const b=$('#'+i),no=RP.tpl==='brief'||RP.tpl==='deck';b.disabled=no;b.title=no?L('Web sürümü detaylı rapor ve risk raporu için var.','The web version exists for the detailed and risk reports.'):''});
async function repMake(kind,preview,tpl=RP.tpl){
  if(RP.busy||!LAST)return;const win=preview?window.open('','_blank'):null,show=u=>{if(win&&!win.closed)win.location.href=u;else window.open(u,'_blank')}; // Safari ve Firefox, beklemeden sonra açılan pencereyi engeller: sekme tıklamada açılır, rapor hazır olunca içine yüklenir
  if(kind==='pdf'&&!window.jspdf){RP.busy=true;try{await extLib('jspdf')}catch(e){}RP.busy=false}
  if(kind==='pdf'&&!window.jspdf){win?.close();toast(L('PDF bileşeni yüklenemedi. HTML raporu kullanın.','The PDF component could not load. Use the HTML report.'));return}
  RP.busy=true;const st=$('#rpStat'),btns=$$('#repCard .btn,#regBox .row .btn'),risk=tpl==='risk',rl=L('Risk raporu','Risk report');btns.forEach(b=>b.disabled=true);if(st)st.textContent=L('Rapor hazırlanıyor…','Preparing the report…');
  await new Promise(r=>setTimeout(r,30)); // durum yazısı görünsün
  try{const R=LAST,imgs=RP.img?{globe:globeShot(),map:mapShot()}:{};
    if(kind==='html'){const html=risk?htmlReport(R,imgs,riskBlocks(R),rl):htmlReport(R,imgs);if(preview){const u=URL.createObjectURL(new Blob([html],{type:'text/html'}));show(u);setTimeout(()=>URL.revokeObjectURL(u),60000)}else await saveFile(`leo-imt-${risk?fileW('risk-raporu','risk-report'):fileW('rapor','report')}-${slug()}.html`,html,'text/html')}
    else{const doc=await (risk?pdfFull(R,imgs,riskBlocks(R),rl):(tpl==='brief'?pdfBrief:tpl==='deck'?pdfDeck:pdfFull)(R,imgs)),name=fileW(...{full:['rapor','report'],brief:['ozet','investor-brief'],deck:['sunum','slides'],risk:['risk-raporu','risk-report']}[tpl]);
      if(preview){const u=URL.createObjectURL(doc.output('blob'));show(u);setTimeout(()=>URL.revokeObjectURL(u),60000)}else await saveFile(`leo-imt-${name}-${slug()}.pdf`,doc.output('blob'),'application/pdf');
      if(RPF_MONO)toast(L('Yazı tipi indirilemedi; PDF yedek yazı tipiyle oluşturuldu.','The font could not be downloaded; the PDF used the fallback font.'))}
    if(st)st.textContent='';
  }catch(e){console.error(e);win?.close();if(st)st.textContent='';toast(L('Rapor oluşturulamadı.','Could not create the report.'))}
  finally{RP.busy=false;btns.forEach(b=>b.disabled=false);rpState()}}
document.addEventListener('change',e=>{const t=e.target;if(t.name==='rptpl'){RP.tpl=t.value;$$('.rp-t').forEach(l=>l.classList.toggle('on',l.contains(t)));rpState()}else if(t.id==='rpImg')RP.img=t.checked;else if(t.id==='rpApp')RP.app=t.checked});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='btnRepPdf')repMake('pdf');else if(b.id==='btnRepHtml')repMake('html');else if(b.id==='btnRepPrev')repMake(RP.tpl==='full'&&e.shiftKey?'html':'pdf',true);else if(b.id==='btnRepHtmlPrev')repMake('html',true)});
