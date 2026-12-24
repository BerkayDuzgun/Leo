'use strict';
/* Ek hesaplar: düğümün yerel saati, komut bağlantısı, veri bütçesi, radyasyon dozu, görüntü netliği, bulut, yere düşme riski,
   fırlatma karbonu, imha süresi kuralları ve yörünge dosyaları (CCSDS OMM/OEM). Saf fonksiyonlardır, DOM'a dokunmaz. */

/* ---------- düğümün yerel saati (LTAN) ----------
   Güneş eşzamanlı yörüngede düzlemin Güneş'e göre açısı (beta) yıl içinde az değişir. En uzun gölge, yıl boyunca en küçük |beta| ile bulunur.
   Saat seçilmemişse en kötü durum (Güneş düzlemin içinde) kullanılır. */
const LTANS=['6','8','9.5','10.5','12','13.5','15'];
const raan0=(st,R)=>R.o.isSSO&&+st.eng.ltan?(+st.eng.ltan-12)*15:20; // derece; tasarımın başlangıç anı ilkbahar ekinoksudur, Güneş'in boylamı 0 sayılır
function sunCalc(st,R){
  const t=+st.eng.ltan;if(!t||!R.o.isSSO||R.ell)return null;const a=RE+R.h,ci=Math.cos(R.inc*D2R),si=Math.sin(R.inc*D2R),ep=23.44*D2R;let lo=90,hi=0;
  for(let k=0;k<72;k++){const l=k*5*D2R,O=l+(t-12)*15*D2R,s=[Math.cos(l),Math.sin(l)*Math.cos(ep),Math.sin(l)*Math.sin(ep)],b=Math.abs(Math.asin(clamp(Math.sin(O)*si*s[0]-Math.cos(O)*si*s[1]+ci*s[2],-1,1)))/D2R;lo=Math.min(lo,b);hi=Math.max(hi,b)}
  const x=Math.sqrt(a*a-RE*RE)/a/Math.cos(lo*D2R),ecl=x>=1?0:Math.acos(x)/Math.PI;return {t,lo,hi,ecl,eclMin:ecl*R.o.period}}

const eclM=R=>R.eng?.sun?R.eng.sun.eclMin:R.o.eclMin; // gösterilen en uzun gölge: geçiş saati seçiliyse o saate göre (güç ve ısı hesabıyla aynı)

/* ---------- komut bağlantısı (yerden uyduya) ---------- */
const UPF={L:1.64,S:2.07,C:6.2,X:7.2,Ku:14.25,Ka:29}; // GHz, her bandın yerden uzaya bölümü (yaklaşık)
function upCalc(st,R,E){const b=st.reg.band;if(!b||!UPF[b]||!E.link)return null;const e=st.eng,f=UPF[b],fspl=92.45+20*Math.log10(E.link.d)+20*Math.log10(f),k=Math.max(.01,nz(e.urate)),cn0=nz(e.geirp)-fspl-ATM[b]-1+nz(e.sgt)+228.6,ebn0=cn0-10*Math.log10(k*1e3);
  return {f,fspl,cn0,ebn0,margin:ebn0-4.5,rate:k,max:Math.pow(10,Math.min(30,(cn0-7.5)/10))/1e3}}

/* ---------- en yüksek hızın bant sınırı (yalnızca gösterim) ----------
   Güç bütçesi bant genişliğini bilmez: güçlü bir bağlantıda 3 dB marjla bulunan hız, bir uyduya ayrılabilen frekans genişliğini aşar.
   Gösterilen: güçle bulunan hız ile (tipik bant genişliği × hertz başına en çok 4 bit, DVB-S2X'in üst ucu) arasından küçük olanı.
   Skor, günlük veri ve veri bütçesi bunu kullanmaz; girilen veri hızıyla hesaplanır. */
const BWD={L:1,S:5,C:100,X:375,Ku:500,Ka:1500},BWU={L:.5,S:1,C:5,X:5,Ku:10,Ka:20},SPE=4; // MHz: indirme ve komut için tipik genişlik
/* ---------- itkisiz uydunun görev sonunda kalan ömrü (yalnızca gösterim) ----------
   R.sus.end (skor ve kurallar) uydunun görev bittiğinde hâlâ görev yörüngesinde olduğunu varsayar. İtki yoksa uydu görev boyunca alçalır:
   fırlatmadan başlayan doğal ömürden görev süresi düşülür (ay ay akıda o.decay de fırlatma ayından başlar). */
const susLeft=R=>R.sus.hasProp||R.sus.act?null:R.o.decay-R.life; // yıl; ≤ 0: görev bitmeden atmosfere girer
const rateCap=(v,b,up)=>{const B=(up?BWU:BWD)[b],c=B?B*SPE*(up?1e3:1):Infinity;return {v:Math.min(v,c),c,B,lim:v>c}}; // v: Mbps (indirme) ya da kbps (komut, up)

/* ---------- veri üretimi ve depolama ---------- */
function dataCalc(st,R,E){const e=st.eng,r=nz(e.drate);if(!(r>0))return null;const made=r*clamp(nz(e.duty),0,R.o.period)*R.o.revs*60/8/1000,down=E.link?E.link.gb:0,need=made*Math.max(nz(E.gap),R.o.period)/1440,store=Math.max(0,nz(e.store));
  return {made,down,need,store,fill:made>down&&store?store/(made-down):null,duty:made>0?clamp(down/made,0,1):1}}

/* ---------- düzlemlere yayılma ----------
   Bütün uydular tek düzlemde bırakılır; düğüm kayması irtifaya bağlı olduğu için bekleme irtifasındaki uydular çalışma yörüngesindekilere göre kayar (J2).
   Sıradaki düzlemin açısı dolunca o düzlemin uyduları yükseltilir (Hohmann). dvH: son düzlemin beklerken harcadığı irtifa koruma, dvKeep ile aynı ölçü. */
function phaseCalc(st,R,E){
  const d=nz(st.eng.drop);if(!(d>0)||R.ell)return null;const h=clamp(d,160,2000),r1=RE+h,r2=RE+R.h,s=r1+r2,dv=(Math.sqrt(MU/r1)*Math.abs(Math.sqrt(2*r2/s)-1)+Math.sqrt(MU/r2)*Math.abs(1-Math.sqrt(2*r1/s)))*1000;
  const pr=a=>-1.5*J2*(RE/a)**2*Math.sqrt(MU/a**3)*Math.cos(R.inc*D2R)*86400/D2R,planes=E.con.planes,step=360/planes/(R.inc>80&&R.inc<100?2:1),rate=Math.abs(pr(r1)-pr(r2)),each=planes>1?rate>0?step/rate:Infinity:0,total=planes>1?each*(planes-1):0,life=decayYears(h)/solarFactor(R.F,h),ok=total<=R.life*365.25;
  return {h,dv,dvH:ok?.5*Math.sqrt(MU/r1)*1000*60/r1/life*total/365.25:0,step,rate,each,total,ok,planes}} // each, total: gün

/* ---------- yelken ----------
   Ömür, alan/kütle oranıyla ters orantılıdır (dragLife ile aynı). Takla atan ince bir levhanın ortalama kesiti alanının yarısıdır. */
function sailCalc(st,R){const y=R.sus.end;if(R.sus.act||!(y>5))return null;return {y,rows:[25,5,1].filter(t=>t<y).map(t=>{const a=2*SBM_AM0*R.mass*(y/t-1);return {t,a,side:Math.sqrt(a)}})}}

/* ---------- istasyonları paylaşma ----------
   Bir anten aynı anda tek uyduyla konuşur. Filonun tamamı (en çok 600 örnek, her biri f uyduyu temsil eder) 1–3 gün, 30 s (kalabalık filoda 60 s) adımla yayılır; her anda en az uydu gören
   istasyondan başlanarak antenler dağıtılır ve iki istasyonun gördüğü uydu bir kez sayılır. Yörünge passSim ile aynıdır (daire + J2). */
let shKey='',shRes=null;
function shareSim(st,R){
  const ks=R.eng.st.map(s=>s.k),nS=ks.length;if(R.count<2||!nS)return null;const A=clamp(Math.round(nz(st.eng.ant))||1,1,99),el=R.eng.elev,key=[R.h,R.inc,R.count,R.eng.con.planes,el,A,JSON.stringify(ks.map(k=>ST[k]))].join('|');if(key===shKey)return shRes;
  const D=mineSats(R).sats,n=D.length,f=R.count/n,a=RE+R.h,w=Math.sqrt(MU/a**3),ci=Math.cos(R.inc*D2R),si=Math.sin(R.inc*D2R),od=-1.5*J2*(RE/a)**2*w*ci,we=7.2921159e-5,cl=Math.cos(Math.acos(RE*Math.cos(el*D2R)/a)-el*D2R),dt=n*nS>1000?60:30,days=clamp(Math.floor(5e6*dt/(86400*n*nS)),1,3),N=days*86400/dt;
  const PL=[];D.forEach((s,i)=>{const q=PL[s.p]??=[];q.push([i,Math.cos(s.u0),Math.sin(s.u0),s.raan])});const G=ks.map(k=>[Math.cos(ST[k][1]*D2R),Math.sin(ST[k][1]*D2R),ST[k][2]*D2R]);
  const opt=[...new Set([1,2,3,4,6,8,12,16,24,32,48,64,96,128,A])].sort((x,y)=>x-y),got=opt.map(()=>0),peak=ks.map(()=>0),rem=new Float64Array(n);let uni=0;
  for(let i=0;i<N;i++){const t=i*dt,cw=Math.cos(w*t),sw=Math.sin(w*t),V=G.map(()=>[]),seen=new Set();
    for(const q of PL)if(q)G.forEach(([cp,sp,lo],j)=>{const O=q[0][3]+od*t-lo-we*t,c1=cp*Math.cos(O),s1=sp*si-cp*ci*Math.sin(O);if(c1*c1+s1*s1<cl*cl)return;const X=c1*cw+s1*sw,Y=s1*cw-c1*sw;for(const [id,cu,su] of q)if(X*cu+Y*su>=cl){V[j].push(id);seen.add(id)}});
    if(!seen.size)continue;uni+=seen.size*f;V.forEach((v,j)=>peak[j]=Math.max(peak[j],v.length));const ord=V.filter(v=>v.length).sort((x,y)=>x.length-y.length);
    opt.forEach((m,k)=>{for(const id of seen)rem[id]=f;for(const v of ord){let c=m;for(const id of v){if(c<=0)break;const x=Math.min(c,rem[id]);rem[id]-=x;c-=x;got[k]+=x}}})}
  const q=dt/60/days,rows=opt.map((m,k)=>({m,min:got[k]*q,use:uni?got[k]/uni:1})),need=rows.find(r=>r.use>=.99)?.m??null;
  shKey=key;return shRes={A,days,uni:uni*q,rows,need,cur:rows.find(r=>r.m===A),peak:peak.map((p,j)=>({k:ks[j],n:Math.round(p*f)}))}}

/* ---------- radyasyon dozu ----------
   10 yıllık doz grafiği (AE8/AP8 güneş maksimumu + SAPPHIRE 1/100 yıl olayı, SHIELDOSE-2 düz levha, alüminyum) NASA/MSFC, J. Minow, COSPAR 2024
   (ntrs.nasa.gov/citations/20240008413) belgesinden okundu. Kaynakta 35° için üç irtifa, 400 km için üç eğim vardır; arası bileşenlerine ayrılarak bulunur:
   Güney Atlantik Anomalisi (35° eğrileri) + kutup bölgelerindeki dış kuşak elektronları + güneş protonları.
   HORN: 800 km, 98°, 1 mm için Open Source Satellite KS-DOC-01250 raporundaki ~30 krad / 10 yıl değerine göre seçildi; aynı rapordaki 4 mm değeri
   (~3 krad) ayrıca denetim için kullanılır (model 2,4 krad verir). Birim: rad/yıl; güneş olayı görev boyunca bir kez, rad. */
const DOSE={mm:[.5,1,1.5,2,3,4,5,7,10,20],h:[400,600,800],
  e:[[213,35.2,12.8,6.43,1.58,.554,.083,.0012,1e-6,1e-9],[1330,238,77.1,38.8,9.52,3.46,.536,.0096,1e-6,1e-9],[4900,773,267,134,33,12,1.86,.037,1e-5,1e-9]],
  p:[[29.9,26.2,23.8,22.5,21.2,18.3,17.4,16.6,15,10.9],[259,213,193,180,148,126,120,111,97,65.5],[941,712,605,567,466,410,381,315,285,193]],
  pole:[1810,656,304,172,48.8,20.2,5.74,.674,.0185,1e-6],sun:[784,376,212,150,86,56,41,23,13,3.6]},HORN=3.8;
const lerpT=(x,X,Y)=>{if(x<=X[0])return Y[0];for(let i=1;i<X.length;i++)if(x<=X[i])return Y[i-1]+(Y[i]-Y[i-1])*(x-X[i-1])/(X[i]-X[i-1]);return Y[Y.length-1]};
function doseAt(h,inc,mm){const lx=DOSE.mm.map(Math.log),t=Math.log(clamp(mm,.5,20)),v=a=>Math.exp(lerpT(t,lx,a.map(Math.log))),i=inc>90?180-inc:inc,H=Math.max(400,h);
  const alt=a=>{const L3=a.map(q=>Math.log(v(q))),k=H<600?0:1,s=(L3[k+1]-L3[k])/200;return Math.exp(L3[k]+s*(H-DOSE.h[k]))},k=lerpT(i,[35,60,82],[1,.47,.38]);
  return {trap:k*(alt(DOSE.e)+alt(DOSE.p)),pole:lerpT(i,[35,60,82],[0,1,.95])*v(DOSE.pole)*Math.pow(HORN,(H-400)/400),sun:lerpT(i,[35,60,82],[0,.25,1])*v(DOSE.sun)}}
function doseCalc(st,R){const mm=nz(st.eng.shield)||2,h=R.ell?R.ell[1]:R.h;if(h>1000)return {mm,no:true};const c=doseAt(h,R.inc,mm),yr=c.trap+c.pole,tot=yr*R.life+c.sun,tid=Math.max(0,nz(st.eng.tid))*1000; // eliptikte yeröte: üst sınır
  return {mm,c,yr,tot,tid,rows:[1,2,3,5,10].map(x=>{const q=doseAt(h,R.inc,x);return [x,(q.trap+q.pole)*R.life+q.sun]}),margin:tid?tid/tot:null}}

/* ---------- görüntü netliği ---------- */
const LAM=.55e-6; // m, görünür ışığın ortası
function camCalc(st,R){const q=st.img,foc=nz(q.foc),pix=nz(q.pix),ap=nz(q.ap)/100;if(!(foc>0&&pix>0))return null;const h=R.h*1000,a=RE+R.h,gsd=h*pix*1e-6/foc,dif=ap>0?1.22*LAM*h/ap:null,res=Math.max(gsd,dif||0),an=clamp(nz(q.ang),0,60)*D2R;
  const si=Math.sin(an)*a/RE;let side=null;if(si<1){const I=Math.asin(si),g=I-an,r=an>1e-6?Math.sin(g)*RE/Math.sin(an):R.h;side=res*r/R.h/Math.sqrt(Math.cos(I))} // yana bakışta piksel alanının kenarı
  return {gsd,dif,res,side,ap,min:1.22*LAM*h/gsd,fno:ap?foc/ap:null}}

/* ---------- bulut ---------- */
const C64='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const cloudAt=(lat,lon,m)=>{const a=clamp(Math.floor((lat+90)/5),0,35),b=clamp(Math.floor((lon+180)/5),0,71);return C64.indexOf(CLOUDS[m*2592+a*72+b])/63};
const cloudCalc=(lat,lon)=>{const m=Array.from({length:12},(_,i)=>cloudAt(lat,lon,i)),s=m.reduce((x,y)=>x+y,0)/12;return {m,avg:s,best:m.indexOf(Math.min(...m)),worst:m.indexOf(Math.max(...m))}};

/* ---------- yere düşen parçalar ----------
   Beklenen can kaybı = parça hasar alanı × yörüngenin altındaki ortalama nüfus yoğunluğu. Yoğunluk: NASA ODPO, ntrs.nasa.gov/citations/20170008876, Şek. 10
   (2015 ve 2050 eğrileri okundu). Hasar alanı, kontrolsüz düşen iki gerçek uydunun yayımlanmış riskinden geri hesaplanır (kütleyle orantılı sayılır):
   UARS 5.668 kg, 57°, 1/3.200 (alt değer) ve ROSAT 2.426 kg, 53°, 1/2.000 (üst değer). */
const PPI=[0,10,20,25,30,35,40,50,60,70,80,90],PP15=[12,14.5,14,19.5,20.5,21.5,20,17,14,12,11,10.7],PP50=[16,19,19,29,28.5,29.5,27,23,18.5,16,14.6,14.2];
const popDen=(inc,y)=>{const i=inc>90?180-inc:inc,a=lerpT(i,PPI,PP15),b=lerpT(i,PPI,PP50);return a+(b-a)*(clamp(y,2000,2070)-2015)/35}; // kişi/km²
const CASLIM=1e-4,CAS_LO=1/3200/(popDen(57,2011)*1e-6)/5668,CAS_HI=1/2000/(popDen(53,2011)*1e-6)/2426; // m² / kg
function casCalc(st,R){const y=(+String(st.plan.launch).slice(0,4)||new Date().getFullYear()+2)+R.life+(R.sus.act?1:Math.min(R.sus.end,40)),d=popDen(R.inc,y),lo=R.mass*CAS_LO*d*1e-6,hi=R.mass*CAS_HI*d*1e-6;
  return {y:Math.round(y),d,lo,hi,fleetLo:lo*R.count,fleetHi:hi*R.count,maxKg:CASLIM/(CAS_HI*d*1e-6),st:hi<=CASLIM?'good':lo<=CASLIM?'warn':'bad'}}

/* ---------- fırlatma karbonu ----------
   Yalnızca motorda yanan yakıtın CO₂'si (tam yanma, tipik karışım oranı). kg CO₂ / kg yakıt: LOX/RP-1 0,934; katı (HTPB) 0,386; N₂O₄/UDMH 0,472; LOX/LH₂ 0.
   Katsayılar: EGUsphere-2026-3050 ek belgesi, Tablo S2–S5. Yakıt kütleleri: Vikipedi araç sayfaları (Electron ve Alpha için kalkış kütlesinin %90'ı). */
const CO2F={rp:.934,sol:.386,hyp:.472};
const CO2P={'Falcon 9 Transporter':{rp:488.4},'Falcon 9':{rp:488.4},Electron:{rp:11.7},'Firefly Alpha':{rp:48.6},'PSLV-XL':{sol:219,hyp:44.5},'Vega C':{sol:188.4,hyp:.74},'Ariane 62':{sol:282.8}}; // ton
const CO2SHARE=11000; // kg; paylaşımlı fırlatmada uyduya düşen pay için dolu kapasite
const co2Of=n=>Object.entries(CO2P[n]||{}).reduce((s,[k,t])=>s+t*CO2F[k],0);
const co2List=(R,lv)=>lv.map(x=>x.no?{v:x.v,no:x.no}:{v:x.v,per:co2Of(x.v.n),n:x.n,t:x.v.share?co2Of(x.v.n)*R.mass*R.count/CO2SHARE:co2Of(x.v.n)*x.n});

/* ---------- ülkelerin yörüngeden çıkış süresi ---------- */
function dispRules(st,R){const y=R.sus.act?1:R.sus.end,o=[];if(st.reg.us)o.push({k:'us',lim:5,ok:y<=5});
  if(st.reg.fr)o.push({k:'fr',lim:R.count>=1000?2:R.count>=100?5:clamp(3*R.life,1,25),ok:y<=(R.count>=1000?2:R.count>=100?5:clamp(3*R.life,1,25)),mega:R.count>=100});return o}

/* ---------- müşteri kazanma maliyeti (M$/yıl, ilk 15 yıl) ---------- */
function mktAcq(st){const M=st.mkt,f=st.fin,cust=REVK.reduce((s,k)=>s+nz(M[k].n)*clamp(nz(M[k].win),0,100)/100,0),ch=clamp(nz(M.churn),0,90)/100,cac=Math.max(0,nz(M.cac))/1000,g=1+nz(f.growth)/100;let p=0;
  return Array.from({length:15},(_,i)=>{const c=cust*Math.pow(g,i)*(i?1:clamp(nz(f.ramp),0,100)/100),a=Math.max(0,c-p*(1-ch));p=c;return a*cac})}

/* ---------- yörünge dosyaları ----------
   Başlangıç anı, küredeki ve görüntüleme hesabındaki ile aynıdır. OMM: SGP4 okuyan programlar; OEM: konum–hız tablosu okuyan programlar (GMAT, STK…). */
const isoT=t=>new Date(t).toISOString().replace('Z','');
const ORB_N=1000,OEM_N=10;
function mineEls(R){const a=RE+R.h;return {a,t0:MINE_T0,mm:86400/(2*Math.PI*Math.sqrt(a**3/MU)),sats:mineSats(R).sats}}
function ommXml(R,name){const E=mineEls(R),one=(s,i)=>{const r=((s.raan/D2R)%360+360)%360,m=((s.u0/D2R)%360+360)%360;return `<omm id="CCSDS_OMM_VERS" version="2.0"><header><CREATION_DATE>${isoT(Date.now())}</CREATION_DATE><ORIGINATOR>LEO-IMT</ORIGINATOR></header><body><segment><metadata><OBJECT_NAME>${xe(name)}-${i+1}</OBJECT_NAME><OBJECT_ID>UNKNOWN</OBJECT_ID><CENTER_NAME>EARTH</CENTER_NAME><REF_FRAME>TEME</REF_FRAME><TIME_SYSTEM>UTC</TIME_SYSTEM><MEAN_ELEMENT_THEORY>SGP4</MEAN_ELEMENT_THEORY></metadata><data><meanElements><EPOCH>${isoT(E.t0)}</EPOCH><MEAN_MOTION>${E.mm.toFixed(8)}</MEAN_MOTION><ECCENTRICITY>${R.o.e.toFixed(7)}</ECCENTRICITY><INCLINATION>${R.inc.toFixed(4)}</INCLINATION><RA_OF_ASC_NODE>${r.toFixed(4)}</RA_OF_ASC_NODE><ARG_OF_PERICENTER>0</ARG_OF_PERICENTER><MEAN_ANOMALY>${m.toFixed(4)}</MEAN_ANOMALY></meanElements><tleParameters><EPHEMERIS_TYPE>0</EPHEMERIS_TYPE><CLASSIFICATION_TYPE>U</CLASSIFICATION_TYPE><NORAD_CAT_ID>${99000+i}</NORAD_CAT_ID><ELEMENT_SET_NO>1</ELEMENT_SET_NO><REV_AT_EPOCH>0</REV_AT_EPOCH><BSTAR>0</BSTAR><MEAN_MOTION_DOT>0</MEAN_MOTION_DOT><MEAN_MOTION_DDOT>0</MEAN_MOTION_DDOT></tleParameters></data></segment></body></omm>`};
  return `<?xml version="1.0" encoding="UTF-8"?>\n<ndm>\n${E.sats.slice(0,ORB_N).map(one).join('\n')}\n</ndm>\n`}
function oemKvn(R,name){const E=mineEls(R),step=60,N=1440,nm=name.replace(/[^\x20-\x7e]/g,'_'),seg=E.sats.slice(0,OEM_N).map((s,i)=>{const pv=t=>ellPV(E.a,R.o.e,R.inc,s.raan,s.u0,t,E.t0),L=[];
   for(let k=0;k<=N;k++){const t=E.t0+k*step*1000,p=pv(t),q=pv(t+500),o=pv(t-500);L.push(isoT(t)+' '+[0,1,2].map(j=>p[j].toFixed(6)).join(' ')+' '+[0,1,2].map(j=>(q[j]-o[j]).toFixed(9)).join(' '))}
   return `META_START\nOBJECT_NAME = ${nm}-${i+1}\nOBJECT_ID = UNKNOWN\nCENTER_NAME = EARTH\nREF_FRAME = TEME\nTIME_SYSTEM = UTC\nSTART_TIME = ${isoT(E.t0)}\nSTOP_TIME = ${isoT(E.t0+N*step*1000)}\nMETA_STOP\n\n${L.join('\n')}\n`});
  return `CCSDS_OEM_VERS = 2.0\nCREATION_DATE = ${isoT(Date.now())}\nORIGINATOR = LEO-IMT\n\n${seg.join('\n')}`}
// Geçiş listesi → takvim dosyası (RFC 5545): satırlar 75 bayttan uzunsa katlanır
function icsOf(P,o){const z=t=>isoT(t).replace(/[-:]/g,'').slice(0,15)+'Z',es=s=>String(s).replace(/\\/g,'\\\\').replace(/([;,])/g,'\\$1').replace(/\n/g,'\\n'),te=new TextEncoder(),fold=l=>{const out=[];let c='',n=0;for(const ch of l){const b=te.encode(ch).length;if(n+b>74){out.push(c);c=' ';n=1}c+=ch;n+=b}out.push(c);return out.join('\r\n')};
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Low Earth Orbit IMT//Passes//EN','CALSCALE:GREGORIAN',...P.flatMap(p=>['BEGIN:VEVENT',`UID:${z(p.t0)}-${o.id}@leo-imt`,`DTSTAMP:${z(Date.now())}`,`DTSTART:${z(p.t0)}`,`DTEND:${z(p.t1)}`,'SUMMARY:'+es(o.title(p)),'DESCRIPTION:'+es(o.desc(p)),'LOCATION:'+es(o.place),'BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:-PT10M','DESCRIPTION:'+es(o.title(p)),'END:VALARM','END:VEVENT']),'END:VCALENDAR',''].map(fold).join('\r\n')}
