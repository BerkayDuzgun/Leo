'use strict';
/* Saf hesaplar: müşteri ve pazar, yatırım turları, görüntüleme planı. DOM'a dokunmaz. */

/* ---------- müşteri ve pazar ----------
   Her gelir kalemi = ulaşılabilir müşteri sayısı × kazanılan pay × müşteri başına yıllık ücret.
   Açıkken (S.mkt.on) sonuç S.fin içindeki gelir kutularına yazılır; finansın geri kalanı değişmeden çalışır. */
const REVK=['primary','secondary','gov','data','partner'];
const MKT_P={primary:500,secondary:250,gov:2000,data:100,partner:500}; // müşteri başına yıllık ücret varsayımı (bin $)
const mktRev=q=>nz(q.n)*clamp(nz(q.win),0,100)/100*Math.max(0,nz(q.price))/1000; // M$/yıl
function mktSync(st){if(st.mkt.on)for(const k of REVK)st.fin[k]=+mktRev(st.mkt[k]).toFixed(4)}
function mktSeed(st){ // bugünkü gelir kutularını karşılayan müşteri varsayımı üretir (pay %10)
  for(const k of REVK){const v=nz(st.fin[k]),q=st.mkt[k];let price=MKT_P[k];const c=Math.max(1,Math.round(v*1000/price));if(v>0)price=Math.round(v*1000/c);Object.assign(q,v>0?{n:c*10,win:10,price}:{n:0,win:10,price})}}
// adj: irtifa ve uydu sayısı seçeneklerinin gelire etkisi; tablodaki satırlar girilen, oranlar hesaba giren gelirledir
function mktCalc(st,R){
  const M=st.mkt,f=st.fin,b=R.fin.base,seg=REVK.map(k=>{const q=M[k],n=nz(q.n),cust=n*clamp(nz(q.win),0,100)/100;return {k,n,win:nz(q.win),price:nz(q.price),cust,rev:mktRev(q),tam:n*nz(q.price)/1000}});
  const cust=seg.reduce((a,x)=>a+x.cust,0),rev=seg.reduce((a,x)=>a+x.rev,0),adj=(f.altc||f.cntc)&&rev>0?b.rev0/rev:1,rv=rev*adj,tam=seg.reduce((a,x)=>a+x.tam,0),churn=clamp(nz(M.churn),0,90)/100,cac=Math.max(0,nz(M.cac))/1000;
  const arpa=cust?rv/cust:0,gm=rv>0?clamp((rv-b.cost)/rv,0,1):0,ltv=churn>0?arpa*gm/churn:arpa*gm*b.H,g=1+nz(f.growth)/100,pg=1+nz(f.pgrow)/100,ramp=clamp(nz(f.ramp),0,100)/100;
  let prev=0;const years=Array.from({length:b.H},(_,i)=>{const c=cust*Math.pow(g,i)*(i?1:ramp),add=Math.max(0,c-prev*(1-churn));prev=c;return {y:i+1,cust:c,add,cost:add*cac,rev:b.rows[i+1].rev,share:tam?b.rows[i+1].rev/adj/tam/Math.pow(pg,i):0}});
  const be=R.x&&R.x.be;return {seg,cust,rev,tam,arpa,gm,ltv,cac,churn,ratio:cac?ltv/cac:null,back:arpa*gm>0?cac/(arpa*gm)*12:null,years,cacTot:years.reduce((a,y)=>a+y.cost,0),winBe:be!=null&&rv>0?be/rv:null,top:Math.max(0,...seg.map(x=>rev?x.rev/rev:0))}}

/* ---------- yatırım turları ----------
   Aylık nakit: geliştirme fırlatmadan önceki geliştirme süresine, fırlatma bedelinin %40'ı 12 ay önceye, %60'ı fırlatma ayına,
   yer segmenti son 12 aya yayılır. İşletme gideri fırlatmayla, gelir 3 aylık devreye almadan sonra başlar.
   slip: fırlatmanın kayacağı ay. Ön ödeme ve geliştirme planlandığı aylarda yapılır; ekip, aylık geliştirme harcamasının fund.slip kadarını yeni tarihe kadar sürdürür. */
const FR=['seed','a','b'];
function fundFlows(st,R,slip=0){
  const f=R.fin.f,b=R.fin.base,dev=clamp(Math.round(nz(st.plan.dev))||12,1,180),p0=R.plan&&R.plan.ok&&R.plan.toL>0?R.plan.toL:dev,toL=p0+slip,N=toL+2+b.H*12,out=new Float64Array(N+1),inn=new Float64Array(N+1),d0=Math.max(0,p0-dev);
  const spread=(a,i0,i1)=>{const n=Math.max(1,i1-i0);for(let i=i0;i<i0+n;i++)out[i]+=a/n};
  let gr=Math.max(0,nz(f.grant));const net=x=>{const u=Math.min(gr,Math.max(0,x));gr-=u;return x-u},dv=net(nz(f.dev)),gd=net(nz(f.ground)),lc=net(nz(f.launch)+nz(f.spareCost)); // hibe önce geliştirmeyi, artanı yer segmentini ve fırlatmayı karşılar
  spread(dv,d0,p0);const l0=Math.max(0,p0-12);out[l0]+=.4*lc;out[toL]+=.6*lc;spread(gd,l0,p0);
  // Kredi, yatırım harcamasıyla aynı oranda çekilir; taksit işletme yıllarına, vergi yıl sonuna yazılır
  if(b.loan)for(let t=0;t<=toL;t++)inn[t]+=out[t]*b.loan/b.capex;
  for(let t=p0;t<toL;t++)out[t]+=nz(f.dev)/(p0-d0)*clamp(nz(st.fund.slip),0,100)/100;
  for(let t=toL;t<=N;t++)out[t]+=b.rows[Math.min(b.H,Math.floor((t-toL)/12)+1)].op/12;
  for(let y=1;y<=b.H;y++){const r=b.rows[y],e=toL+2+y*12;if(r.debt)for(let m=0;m<12;m++)out[e-m]+=r.debt/12;if(r.tax)out[e]+=r.tax}
  for(let y=1;y<=b.H;y++)for(let m=0;m<12;m++)inn[toL+3+(y-1)*12+m]+=b.rows[y].rev/12;
  if(b.repl)for(let y=R.life;y<b.H;y+=R.life)spread(b.rows[y].rp,toL+(y-1)*12,toL+y*12); // yenileme, ömür bitmeden önceki yıla yayılır
  return {N,toL,out,inn}}
/* Çıkış bedelinin paylaşımı. pref kapalıyken herkes hissesi kadar alır. Açıkken 1 kat, katılımsız öncelik: her yatırımcı koyduğu para ile hissesinin
   değerinden büyük olanı alır; bedel yetmezse yatırılan tutarla orantılı bölünür. Hisse fiyatı düşük olan tur önce hisseye döner. */
function exitSplit(exit,cap,rounds,pref){
  const o={};if(!pref){for(const k in cap)o[k]=exit*cap[k]/100;return o}
  let units=cap.founders+cap.pool,due=rounds.reduce((s,r)=>s+r.amt,0);const wait=[...rounds].sort((a,b)=>a.amt/cap[a.k]-b.amt/cap[b.k]);
  while(wait.length){const r=wait[0],q=cap[r.k];if((exit-due+r.amt)/(units+q)*q<r.amt)break;units+=q;due-=r.amt;wait.shift()}
  const per=units?Math.max(0,exit-due)/units:0;for(const k in cap)o[k]=cap[k]*per;for(const r of wait)o[r.k]=r.amt*Math.min(1,exit/due);return o}
function fundCalc(st,R,slip=0){
  const U=st.fund,X=fundFlows(st,R,slip),{N,toL,out,inn}=X,own=Math.max(0,nz(U.cash)),rounds=FR.map(k=>({k,amt:Math.max(0,nz(U[k].amt)),pre:Math.max(0,nz(U[k].pre)),m:clamp(Math.round(nz(U[k].m)),0,N)})).filter(r=>r.amt>0).sort((a,b)=>a.m-b.m);
  const noR=new Float64Array(N+1),bal=new Float64Array(N+1);let a=own,c=own,low=0,need=0,runout=null,noRun=null,be=null;
  for(let t=0;t<=N;t++){const net=inn[t]-out[t];a+=net;c+=net+rounds.filter(r=>r.m===t).reduce((s,r)=>s+r.amt,0);noR[t]=a;bal[t]=c;if(a<need){need=a;low=t}if(a<-1e-6&&noRun==null)noRun=t;if(c<-1e-6&&runout==null)runout=t}
  for(let t=toL+3,k=0;t<=N&&be==null;t++){k=inn[t]>=out[t]?k+1:0;if(k===12)be=t-11} // en az 12 ay üst üste artıda
  // Hisse tablosu: çalışan havuzu ilk turdan önce ayrılır, sonra her tur herkesi aynı oranda sulandırır
  let cap={founders:100,pool:0},post=0;const steps=[];const pool=clamp(nz(U.pool),0,40);
  rounds.forEach((r,i)=>{if(!i&&pool){cap.founders*=1-pool/100;cap.pool=pool}const pre=r.pre||r.amt*4,q=r.amt/(pre+r.amt);for(const k in cap)cap[k]*=1-q;cap[r.k]=q*100;steps.push({...r,pre,post:pre+r.amt,share:q*100,down:pre<post-1e-9,cap:{...cap},bal:bal[r.m]});post=pre+r.amt});
  const last=R.fin.base.rows[R.fin.base.H],mult=Math.max(0,nz(U.exit)),exit=last.rev*mult,yrs=r=>(N-r.m)/12;
  const pay=exitSplit(exit,cap,rounds,U.pref);steps.forEach(r=>{r.out=pay[r.k];r.moic=r.out/r.amt;r.irr=r.moic>0?(yrs(r)>0?Math.pow(r.moic,1/yrs(r))-1:null):-1});
  const raised=rounds.reduce((s,r)=>s+r.amt,0);
  return {...X,own,rounds:steps,noR,bal,need:Math.max(0,-need),needM:low,noRun,runout,be,cap,raised,min:Math.min(...bal),exit,pay,founderOut:pay.founders,ends:noR[N]<=noR[Math.max(0,N-12)]}}
function fundFill(st,R){ // ihtiyacı karşılayan turlar: tohum bugün, A geliştirmenin ortasında, B fırlatma ödemelerinden önce
  const F=fundCalc({...st,fund:{...st.fund,seed:{amt:0},a:{amt:0},b:{amt:0}}},R),tot=F.need*1.15,r1=x=>Math.ceil(x*10)/10,U=st.fund,set=(k,amt,pre,m)=>{U[k]={amt:r1(amt),pre:r1(pre),m}};
  for(const k of FR)set(k,0,0,0);if(F.need<.05)return F.need;
  const def=t=>{let w=0;for(let i=0;i<=Math.min(F.N,t);i++)w=Math.max(w,-F.noR[i]);return w},mB=Math.max(0,F.toL-13),mA=Math.round(mB*.55);
  if(tot<3||mA<4){set('seed',tot,tot*4,0);return F.need}
  const s=Math.max(def(mA+3)*1.1,.2),a=mB>mA+2?Math.max(0,def(mB+3)*1.1-s):0,b=Math.max(0,tot-s-a);let p=s*4;set('seed',s,p,0);p+=s;
  if(a>.1){const pre=Math.max(a*4,p*1.3);set('a',a,pre,mA);p=pre+a}if(b>.1){const pre=Math.max(b*3,p*1.3);set('b',b,pre,mB)}
  return F.need}

/* ---------- görüntüleme planı ----------
   Takımuydunun tamamı dairesel yörünge + J2 ile yayılır; hedefin merkezine en yakın geçiş anları bulunur.
   Uydu hedefi, yana yatma açısı ve şerit genişliğinin izin verdiği yer uzaklığına girince "çekim fırsatı" sayılır. */
const lookArc=(h,deg)=>{const s=Math.sin(clamp(deg,0,70)*D2R)*(RE+h)/RE;return s>=1?Math.acos(RE/(RE+h)):Math.asin(s)-clamp(deg,0,70)*D2R}; // yana yatınca ulaşılan yer açısı
let imgKey='',imgRes=null;
function imgCalc(st,R){
  const q=st.img,lat=clamp(nz(q.lat),-90,90),lon=clamp(nz(q.lon),-180,180),size=clamp(nz(q.size),1,3000),sw=clamp(nz(q.swath),1,3000),ang=clamp(nz(q.ang),0,60),planes=clamp(Math.round(nz(st.eng.planes))||1,1,R.count),key=[lat,lon,size,sw,ang,q.day,R.h,R.inc,R.count,planes,raan0(st,R)].join('|');
  if(key!==imgKey){imgRes=imgSim(st,R,{lat,lon,size,sw,ang,planes});imgKey=key}
  const Q=imgRes,I=R.eng&&R.eng.isl,wait=!I||I.wait==null?null:I.on&&I.ring?I.net+I.ms/6e4:I.wait,rev=Math.max(.1,nz(q.rev)); // wait: verinin yere iniş süresi (dk), mühendislik kartıyla aynı
  const cl=q.cloud&&typeof CLOUDS==='string'?cloudCalc(lat,lon):null,cam=camCalc(st,R);
  return {...Q,cl,cam,clear:cl&&Q.mean!=null?{avg:Q.mean/Math.max(.02,1-cl.avg),best:Q.mean/Math.max(.02,1-cl.m[cl.best]),worst:Q.mean/Math.max(.02,1-cl.m[cl.worst])}:null,latency:wait==null?null:wait/60,rev,want:Q.mean==null?null:Math.ceil(R.count*Q.mean/rev)}}
function imgSim(st,R,{lat,lon,size,sw,ang,planes}){
  const q=st.img,rn=raan0(st,R);
  const a=RE+R.h,n=Math.sqrt(MU/a**3),ci=Math.cos(R.inc*D2R),si=Math.sin(R.inc*D2R),od=-1.5*J2*(RE/a)**2*n*ci,we=7.2921159e-5,reach=lookArc(R.h,ang)+sw/2/RE,spp=Math.ceil(R.count/planes),half=R.inc>80&&R.inc<100?2:1,sats=[];
  for(let p=0;p<planes;p++)for(let s=0;s<spp&&sats.length<R.count;s++)sats.push([(rn+p*360/planes/half)*D2R,s/spp*2*Math.PI+p*.37]);
  // Kaba tarama açı toplamıyla yürür (trigonometri yok); 2750 uyduya kadar takımuydunun tamamı en az 2 gün izlenir
  const dt=20,CAP=2750,used=sats.length>CAP?Array.from({length:CAP},(_,i)=>sats[Math.floor(i*sats.length/CAP)]):sats,scale=sats.length/used.length,days=clamp(Math.floor(2.4e7/(86400/dt*used.length)),2,14),T=days*86400,cf=Math.cos(lat*D2R),sf=Math.sin(lat*D2R),t00=Date.UTC(2026,2,20),g0=gmstAt(t00); // ilkbahar ekinoksu: gündüz ve gece eşit
  const ang1=(O0,u0,t)=>{const u=u0+n*t,O=O0+od*t,cu=Math.cos(u),su=Math.sin(u),x=cu*Math.cos(O)-su*ci*Math.sin(O),y=cu*Math.sin(O)+su*ci*Math.cos(O),th=lon*D2R+g0+we*t;return Math.acos(clamp(cf*(x*Math.cos(th)+y*Math.sin(th))+sf*su*si,-1,1))};
  const ev=[],cn=Math.cos(reach+n*dt*.75),M=T/dt+2,cT=new Float64Array(M),sT=new Float64Array(M);for(let k=0;k<M;k++){const th=lon*D2R+g0+we*k*dt;cT[k]=cf*Math.cos(th);sT[k]=cf*Math.sin(th)}
  const cu1=Math.cos(n*dt),su1=Math.sin(n*dt),cO1=Math.cos(od*dt),sO1=Math.sin(od*dt);
  if(Math.abs(lat)*D2R<=Math.asin(Math.min(1,Math.abs(si)))+reach+1e-9)used.forEach(([O,u],i)=>{let cu=Math.cos(u),su=Math.sin(u),cO=Math.cos(O),sO=Math.sin(O),d0=-9,d1=-9;
    for(let k=0;k<M;k++){const w=su*ci,d=(cu*cO-w*sO)*cT[k]+(cu*sO+w*cO)*sT[k]+sf*su*si;
      if(d1>cn&&d1>=d0&&d1>d){let lo=(k-2)*dt,hi=k*dt;for(let j=0;j<18;j++){const m=lo+(hi-lo)/3,m2=hi-(hi-lo)/3;ang1(O,u,m)<ang1(O,u,m2)?hi=m2:lo=m}const tm=(lo+hi)/2,c=ang1(O,u,tm);if(c<=reach&&tm>=0&&tm<=T)ev.push({t:tm,d:c,i})}
      d0=d1;d1=d;let q=cu*cu1-su*su1;su=su*cu1+cu*su1;cu=q;q=cO*cO1-sO*sO1;sO=sO*cO1+cO*sO1;cO=q}});
  ev.sort((x,y)=>x.t-y.t);
  const sunEl=t=>{const s=sunEci(t00+t*1e3),th=lon*D2R+g0+we*t;return Math.asin(clamp(cf*(s[0]*Math.cos(th)+s[1]*Math.sin(th))+sf*s[2],-1,1))/D2R};
  ev.forEach(e=>{e.sun=sunEl(e.t);e.off=Math.atan2(Math.sin(e.d),a/RE-Math.cos(e.d))/D2R;e.ok=!q.day||e.sun>=10});
  const use=ev.filter(e=>e.ok),gaps=[],adj=(a,b)=>q.day&&sunEl((a+b)/2)<10?b-a:(b-a)/scale; // gece boşluğu uydu sayısıyla kısalmaz
  let p=0;for(const e of use){gaps.push(adj(p,e.t));p=e.t}gaps.push(adj(p,T));
  const mid=gaps.slice(1,-1),mean=use.length?T/use.length/scale/3600:null,max=use.length>1?mid.reduce((m,g)=>Math.max(m,g),0)/3600:null,wait=use.length?gaps.reduce((s,g)=>s+g*g,0)/2/gaps.reduce((s,g)=>s+g,0)/3600:null;
  const strips=Math.ceil(size/(sw*.9)),cover=mean==null?null:strips*mean;
  return {lat,lon,size,sw,ang,reach:reach*RE,days,ev,use,perDay:use.length*scale/days,allDay:ev.length*scale/days,mean,max,wait,strips,cover,byDay:Array.from({length:days},(_,d)=>use.filter(e=>Math.floor(e.t/86400)===d).length*scale),n:sats.length,used:used.length}}
