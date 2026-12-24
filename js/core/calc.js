'use strict';
/* Saf hesaplar: yörünge, nakit akışı, skorlar, mühendislik bütçeleri, Monte Carlo, takvim */
/* ============ calculations (pure) ============ */
// Eliptik yörünge: h = ortalama irtifa (yarı büyük eksen − RE). Periyot ve ortalama hareket aynı irtifadaki daireyle aynıdır;
// dairesel varsayan bölümler bu "eşdeğer daire"yi, en kötü durum hesapları yerberiyi ya da yeröteyi kullanır.
const ellOf=st=>{const m=st.m,per=clamp(nz(m.alt)||550,160,2000);return m.ell?[per,clamp(nz(m.apo)||per,per,2000)]:null};
// Ortalama irtifayı h yapar; eliptik yörüngede yerberi–yeröte farkı korunur
function setAlt(st,h){const e=ellOf(st);if(!e){st.m.alt=h;return st}const d=(e[1]-e[0])/2;st.m.alt=Math.max(160,h-d);st.m.apo=Math.min(2000,Math.max(st.m.alt,2*h-st.m.alt));return st}
const keplerE=(M,e)=>{let E=M;for(let i=0;i<12;i++){const d=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));E-=d;if(Math.abs(d)<1e-10)break}return E};
// Eşit zaman aralıklarıyla n irtifa: yörünge boyunca ortalama almak için
const orbAlts=(R,n=12)=>R.ell?Array.from({length:n},(_,i)=>(RE+R.h)*(1-R.o.e*Math.cos(keplerE((i+.5)/n*Math.PI,R.o.e)))-RE):[R.h];
function ellEcl(a,e){ // yerötenin gölgenin ortasına geldiği en uzun tutulma (tur oranı)
  let lo=Math.PI/2,hi=Math.PI;const r=v=>a*(1-e*e)/(1+e*Math.cos(v));for(let i=0;i<40;i++){const v=(lo+hi)/2;r(v)*Math.sin(Math.PI-v)<RE?hi=v:lo=v}
  const E=2*Math.atan2(Math.sqrt(1-e)*Math.sin(hi/2),Math.sqrt(1+e)*Math.cos(hi/2));return 1-(E-e*Math.sin(E))/Math.PI}
// Doğal ömrün belirsizlik aralığı: güneş bandı, uydunun alan/kütle oranı (1,5 kat) ve atmosfer modeli (1,2 kat); logaritmik karelerle toplanır
function lifeRange(st,R){const [a,b]=swRange(st,R.F),k=x=>Math.log(solarFactor(x,R.h)/solarFactor(R.F,R.h)),u=[Math.log(1.5),Math.log(1.2)];return [R.o.decay*Math.exp(-Math.hypot(...u,k(b))),R.o.decay*Math.exp(Math.hypot(...u,k(a)))]}
const altCap=h=>clamp(1-.00025*(h-500),.6,1.08); // roketin taşıyabildiği yükün irtifayla değişimi (500 km = 1)
// İrtifanın maliyet ve gelire etkisi: kapalıyken finans girdileri aynen kullanılır
function finAt(f,h){if(!f.altc)return f;const r=clamp(nz(f.altRef)||550,160,2000),q=Math.max(.1,1+nz(f.altRev)/100*(h-r)/100),o={...f,launch:nz(f.launch)*altCap(r)/altCap(h)};for(const k of ['primary','secondary','gov','data','partner'])o[k]=nz(f[k])*q;return o}
/* Uydu sayısının maliyet ve gelire etkisi (fin.cntc): tutarlar cntRef uydu için girilmiş sayılır. Fırlatma sayıyla orantılıdır; geliştirmenin yarısı
   sabit, yarısı üretimdir ve üretim, sayı her ikiye katlandığında birim başına learn % ucuzlar (Wright öğrenme eğrisi). cntRev: gelirin sayıyla büyüyen payı. */
function cntFin(f,count){if(!f.cntc)return f;const q=count/Math.max(1,Math.round(nz(f.cntRef))||count),b=Math.log2(1-clamp(nz(f.learn),0,40)/100),s=clamp(nz(f.cntRev),0,100)/100,o={...f,cntc:false,launch:nz(f.launch)*q,dev:nz(f.dev)*(.5+.5*Math.pow(q,1+b))};for(const k of ['primary','secondary','gov','data','partner'])o[k]=nz(f[k])*(1-s+s*q);return o}
/* Arıza: her uydu yılda p olasılıkla kaybedilir. Yıl ortasında çalışan (en çok n) uydunun beklenen payı; yedekler baştan yörüngededir ve aynı hızla yaşlanır.
   200 uyduya kadar binom, daha büyük filoda normal yaklaşım. */
function availAt(n,spare,p,age){const N=n+spare,s=Math.pow(1-p,age);if(s>=1)return 1;if(s<=0)return 0;
  if(N<=200){let pr=Math.pow(1-s,N),e=0;if(pr>0){for(let k=0;k<=N;k++){e+=pr*Math.min(n,k);pr*=(N-k)/(k+1)*s/(1-s)}return Math.min(1,e/n)}}
  const mu=N*s,sd=Math.sqrt(mu*(1-s)),z=(n-mu)/sd,ph=Math.exp(-z*z/2)/2.5066282746,t=1/(1+.2316419*Math.abs(z)),c=ph*t*(.31938153+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429)))),P=z>0?1-c:c;return clamp((mu*P+n*(1-P)-sd*ph)/n,0,1)}
// Finans girdilerinin hesaba giren hâli: irtifa, uydu sayısı, yedek ve arıza, müşteri kazanma maliyeti. Seçeneklerin hepsi kapalıyken st.fin aynen döner.
function finFor(st,h,count,life){
  let f=cntFin(finAt(st.fin,h),count);const add=x=>{f=Object.assign(f===st.fin?{...f}:f,x)},sp=clamp(Math.round(nz(st.m.spare)),0,MAXN),p=clamp(nz(st.m.fail),0,90)/100;
  if(sp)add({spareCost:sp/count*(nz(f.launch)+.5*nz(f.dev))});
  if(p)add({avail:Array.from({length:15},(_,i)=>availAt(count,sp,p,(f.replace?i%life:i)+.5))});
  if(st.mkt&&st.mkt.on&&st.mkt.cash)add({acq:mktAcq(st)});
  return f}
function orbitCalc(h,inc,F=140,ell=null,i0=null){ // F: güneş akısı F10.7 (spaceweather.js); ömür yoğunlukla ters orantılı. i0: ay ay akıda başlangıç ayı
  const a=RE+h,v=Math.sqrt(MU/a),T=2*Math.PI*Math.sqrt(a**3/MU),n=2*Math.PI/T;
  const el=10*Math.PI/180,lam=Math.acos(RE*Math.cos(el)/a)-el;
  const ec=ell?(ell[1]-ell[0])/2/a:0,q2=(1-ec*ec)**2,sc=-Math.pow(a/12352,3.5)*(ec?q2:1),sso=Math.acos(clamp(sc,-1,1))*180/Math.PI;
  const rp=RE+50,decayAt=i=>(i==null?decayYears(h)/solarFactor(F,h):swDecay(h,i))*(ec?dragLife(ell[0],ell[1],SBM_AM0,F,0,1e6)/dragLife(h,h,SBM_AM0,F,0,1e6):1),decay=decayAt(i0);
  const ra=ell?RE+ell[1]:a,rq=ell?RE+ell[0]:a,eclF=ec?ellEcl(a,ec):Math.asin(RE/a)/Math.PI;
  const lamP=ec?Math.acos(RE*Math.cos(el)/rq)-el:lam; // görüş alanı yerberide en dardır
  return {a,v,period:T/60,revs:86400/T,ecl:eclF,eclMin:eclF*T/60,
    cov:RE*lamP,sso,isSSO:Math.abs(inc-sso)<0.35,
    prec:-1.5*J2*(RE/a)**2*n*Math.cos(inc*Math.PI/180)*86400*180/Math.PI/(ec?q2:1),
    dvDeorbit:ec?(Math.sqrt(MU*(2/ra-1/a))-Math.sqrt(MU*(2/ra-2/(ra+rp))))*1000:v*(1-Math.sqrt(2*rp/(rp+a)))*1000,decay,decayAt,
    e:ec,per:rq-RE,apo:ra-RE,vP:Math.sqrt(MU*(2/rq-1/a)),vA:Math.sqrt(MU*(2/ra-1/a)),dvKeep:0.5*v*1000*60/a/decay,maxLat:inc<=90?inc:180-inc};
}
/* Yıllık nakit akışı. Vergi, kredi ve yıllık gider/fiyat artışı sıfırken sade model çalışır.
   Vergi matrahı = gelir − gider − amortisman (tasarım ömrüne eşit paylarla) − faiz; zarar sonraki yıllara devreder.
   Kredi 0. yılda alınır, eşit yıllık taksitle ödenir; NPV ve IRR o zaman ortakların koyduğu paraya göredir.
   pre: geliştirme ve yer segmentinin yayıldığı yıl sayısı (1 = hepsi 0. yılda). Fazlaysa tablo eksi yıllardan başlar ve NPV ilk harcama yılına indirgenir.
   vopex: işletme giderinin iş hacmiyle büyüyen payı. avail, acq, spareCost: finFor() ekler. */
function cash(f,adj,life){
  adj=Object.assign({rev:1,capex:1,opex:1,g:0,delay:0,extra:0},adj);
  const capex=Math.max(0,(nz(f.launch)+nz(f.dev)+nz(f.ground)+nz(f.spareCost))*adj.capex-nz(f.grant))+adj.extra;
  const rev0=(nz(f.primary)+nz(f.secondary)+nz(f.gov)+nz(f.data)+nz(f.partner))*adj.rev;
  const cg=Math.max(-.5,nz(f.cgrow)/100),pg=Math.max(-.5,nz(f.pgrow)/100),gr=(1+(nz(f.growth)+adj.g)/100)*(1+pg)-1,d=nz(f.discount)/100,H=clamp(Math.round(nz(f.horizon))||5,3,15),cost=(nz(f.opex)+nz(f.ins))*adj.opex;
  const repl=f.replace&&life?(nz(f.launch)+.5*nz(f.dev)+nz(f.spareCost))*adj.capex:0,g0=1+(nz(f.growth)+adj.g)/100,vo=clamp(nz(f.vopex),0,100)/100;
  const tx=clamp(nz(f.tax),0,70)/100,loan=clamp(nz(f.loan),0,capex),ir=clamp(nz(f.rate),0,60)/100,term=clamp(Math.round(nz(f.term))||5,1,H),eq=capex-loan,pay=loan?(ir?loan*ir/(1-Math.pow(1+ir,-term)):loan/term):0,dl=life||H;
  let bal=loan,carry=0;const dep=tx?new Float64Array(H+1):null,addDep=(x,y0)=>{for(let k=1;k<=dl&&y0+k<=H;k++)dep[y0+k]+=x/dl};if(dep)addDep(capex,0);
  const P=clamp(Math.round(nz(f.pre))||1,1,6)-1,tot0=nz(f.launch)+nz(f.dev)+nz(f.ground)+nz(f.spareCost),pc=P&&tot0?(capex-adj.extra)*(nz(f.dev)+nz(f.ground))/tot0/(P+1):0,er=capex?eq/capex:1,pre=[],zero={rev:0,op:0,rp:0,tax:0,debt:0,int:0,av:1,acq:0};
  let cum=-eq,dcum=-eq,payback=null;const flows=[];
  if(P){cum=dcum=0;for(let j=0;j<P;j++){const net=-pc*er;cum+=net;dcum+=net/Math.pow(1+d,j);flows.push(net);pre.push({...zero,y:j-P,cost:pc,net,cum,dcum})}const net=-(capex-P*pc)*er;cum+=net;dcum+=net/Math.pow(1+d,P);flows.push(net)}else flows.push(-eq);
  const rows=[{...zero,y:0,cost:capex-P*pc,net:flows[P],cum,dcum}];
  for(let y=1;y<=H;y++){
    const ry=y-adj.delay,av=f.avail?f.avail[Math.max(0,ry-1)]:1,rmp=ry===1?clamp(nz(f.ramp),0,100)/100:1,rev=ry<1?0:rev0*Math.pow(1+gr,ry-1)*rmp*av,q=cg?Math.pow(1+cg,y-1):1,acq=f.acq&&ry>=1?f.acq[ry-1]*adj.opex:0,op=cost*q*(vo?1-vo+vo*(ry<1?0:Math.pow(g0,ry-1)*rmp*av):1)+acq,rp=repl&&y%life===0&&y<H?repl*q:0,c=op+rp,int=bal*ir,debt=loan&&y<=term?pay:0,prev=cum;
    let tax=0;if(dep){if(rp)addDep(rp,y);const p=rev-op-dep[y]-int-carry;carry=Math.max(0,-p);tax=Math.max(0,p)*tx}if(debt)bal=Math.max(0,bal+int-debt);
    const net=rev-c-tax-debt;
    cum+=net;dcum+=net/Math.pow(1+d,y+P);flows.push(net);
    if(cum<0)payback=null;else if(payback==null&&net>0)payback=y-1+Math.max(0,-prev)/net;
    rows.push({y,rev,cost:c,net,cum,dcum,op,rp,tax,debt,int:debt?int:0,av,acq});
  }
  const npvAt=r=>flows.reduce((s,x,t)=>s+x/Math.pow(1+r,t),0);
  let irr=null;
  if(!adj.fast&&eq>0&&npvAt(-0.95)>0){let lo=-0.95,hi=10;while(npvAt(hi)>0&&hi<1e6)hi*=10;for(let i=0;i<70;i++){const mid=(lo+hi)/2;npvAt(mid)>0?lo=mid:hi=mid}irr=(lo+hi)/2}
  return {capex,rev0,cost,H,P,pc,rows,all:P?[...pre,...rows]:rows,npv:dcum,cum,irr,payback,roi:eq>0?cum/eq*100:null,repl,loan,eq,pay,term,taxT:rows.reduce((s,r)=>s+r.tax,0),intT:rows.reduce((s,r)=>s+r.int,0)};
}
function regItems(st){
  const it=[
   ['ost',1,'t','Dış Uzay Antlaşması (1967)','Outer Space Treaty (1967)','Barışçıl kullanım; devlet, özel faaliyetleri yetkilendirmek ve gözetmekle yükümlü (md. VI).','Peaceful use; the state must authorise and supervise private activity (Art. VI).'],
   ['liability',1,'t','Sorumluluk Sözleşmesi (1972)','Liability Convention (1972)','Uzay nesnesinin verdiği zarardan fırlatan devlet sorumludur; operatöre rücu edilir.','The launching state is liable for damage; it will seek recourse from the operator.'],
   ['registration',1,'t','Tescil Sözleşmesi (1975) ve BM sicili','Registration Convention (1975) and UN register','Nesne ulusal sicile ve BM siciline yörünge parametreleriyle kaydedilir.','The object is entered in the national and UN registers with its orbital parameters.'],
   ['license',1,'t','Ulusal lisans / yetkilendirme','National licence / authorisation','Ulusal uzay otoritesinden fırlatma ve işletme izni.','Launch and operations permit from the national space authority.'],
   ['insurance',1,'t','Üçüncü şahıs sorumluluk sigortası','Third-party liability insurance','Çoğu ulusal lisans için ön koşul.','A precondition for most national licences.'],
   ['export',1,'t','İhracat kontrolü (ITAR / EAR / Wassenaar)','Export control (ITAR / EAR / Wassenaar)','Bileşen tedariki ve yurt dışı fırlatma için izinler.','Permits for component sourcing and foreign launch.'],
   ['itu',1,'s','ITU frekans dosyalaması ve koordinasyonu','ITU frequency filing and coordination','Radyo Tüzüğü kapsamında ön yayın, koordinasyon ve bildirim. 2–7 yıl sürebilir.','Advance publication, coordination and notification under the Radio Regulations. Can take 2–7 years.'],
   ['spectrum',1,'s','Ulusal spektrum lisansı','National spectrum licence','Seçilen bant için yer ve uzay istasyonu lisansı.','Earth and space station licence for the chosen band.'],
   ['undebris',0,'g','BM COPUOS Enkaz Azaltma Kılavuzları (2007)','UN COPUOS Debris Mitigation Guidelines (2007)','Bağlayıcı değil; ulusal lisans koşullarının temelidir.','Non-binding, but the basis of national licence conditions.'],
   ['lts',0,'g','BM Uzun Vadeli Sürdürülebilirlik Kılavuzları (2019)','UN Long-term Sustainability Guidelines (2019)','21 gönüllü kılavuz: veri paylaşımı, çarpışma değerlendirmesi, uzay havası.','21 voluntary guidelines: data sharing, conjunction assessment, space weather.'],
   ['iadc',0,'g','IADC Enkaz Azaltma Kılavuzları','IADC Debris Mitigation Guidelines','Ajanslar arası teknik referans; LEO korunan bölge tanımı.','Inter-agency technical reference; defines the LEO protected region.'],
   ['iso24113',0,'q','ISO 24113 (enkaz azaltma gereksinimleri)','ISO 24113 (debris mitigation requirements)','Tasarım ve operasyon için üst düzey enkaz azaltma standardı.','Top-level debris mitigation standard for design and operations.'],
   ['iso27852',0,'q','ISO 27852 (yörünge ömrü tahmini)','ISO 27852 (orbit lifetime estimation)','Görev sonrası yörünge ömrünün nasıl hesaplanıp belgeleneceği.','How post-mission orbit lifetime is computed and documented.'],
   ['ecss',0,'q','ECSS standartları','ECSS standards','Avrupa uzay projeleri için mühendislik, kalite ve yönetim standartları.','Engineering, quality and management standards for European space projects.'],
   ['nasa',0,'q','NASA-STD-8719.14 (yörünge enkazı sınırlama)','NASA-STD-8719.14 (limiting orbital debris)','ABD ortaklı görevlerde beklenen enkaz değerlendirme süreci.','Debris assessment process expected on US-partnered missions.']
  ];
  if(st.m.type==='eo')it.splice(6,0,['rs',1,'t','Uzaktan algılama lisansı','Remote-sensing licence','Yer gözlem verisinin toplanması ve dağıtımı için ulusal izin.','National permit to collect and distribute Earth-observation data.']);
  if(st.m.crewed)it.splice(6,0,['crew',1,'t','Mürettebat güvenliği sertifikasyonu','Crew safety certification','İnsanlı sistem derecelendirmesi, bilgilendirilmiş onam ve kurtarma planı.','Human-rating, informed consent and a rescue plan.']);
  if(st.reg.tr){ // Türkiye: hangi kurumun neye baktığı (23 sayılı CBK md. 4; Elektronik Haberleşme Sektörüne İlişkin Yetkilendirme Yönetmeliği)
   const add=(k,tr,en)=>{const x=it.find(q=>q[0]===k);x[5]+=' '+tr;x[6]=trd(x[6])+' '+trd(en)};
   add('license','Türkiye’de izin kurumu Türkiye Uzay Ajansı’dır (TUA); yurt dışından fırlatmada bildirim TUA kayıtlarına girer.','In Türkiye the permitting body is the Turkish Space Agency (TUA); for launches abroad it records the notification.');
   add('registration','Türkiye’de ulusal sicili TUA tutar ve BM tescilini yürütür.','In Türkiye TUA keeps the national register and handles UN registration.');
   add('spectrum','Türkiye’de frekans ve uydu pozisyonu için BTK’dan kullanım hakkı alınır (en çok 25 yıl).','In Türkiye the right to use a frequency or satellite position comes from BTK (25 years at most).');
   if(st.m.type==='internet')it.push(['btk',1,'s','BTK yetkilendirmesi (Türkiye)','BTK authorisation (Türkiye)','Türkiye’de uydu haberleşme hizmeti sunmak için BTK’ya bildirim, kıt kaynak kullanılıyorsa kullanım hakkı gerekir (Yetkilendirme Yönetmeliği md. 5).','Offering satellite communications in Türkiye needs a notification to BTK, or a right of use where scarce resources are involved (Authorisation Regulation, Art. 5).'],
    ['btkes',1,'s','Türkiye’deki yer istasyonu yükümlülüğü','Earth-station duty in Türkiye','Her yer istasyonu için BTK’ya form verilir; Türkiye’deki kullanıcıların trafiği Türkiye’deki yer istasyonlarından geçirilir (md. 19).','A form is filed with BTK for each earth station, and traffic of users in Türkiye goes through earth stations in Türkiye (Art. 19).'])}
  const also=(k,tr,en)=>{const x=it.find(q=>q[0]===k);if(x){x[5]+=' '+tr;x[6]=trd(x[6])+' '+trd(en)}};
  if(st.reg.us){ // ABD: FCC 5 yıl kuralı (47 CFR), FAA yük incelemesi (14 CFR 450.43), NOAA uzaktan algılama (15 CFR 960)
   also('spectrum','ABD’de uydu ve frekans izni FCC’den alınır.','In the USA the satellite and frequency licence comes from the FCC.');
   also('rs','ABD’de izin kurumu NOAA’dır (15 CFR 960).','In the USA the licence comes from NOAA (15 CFR 960).');
   it.push(['fcc',1,'t','FCC enkaz azaltma planı (ABD)','FCC debris mitigation plan (USA)','Başvuruya eklenir; LEO uyduları görev bitince 5 yıl içinde yörüngeden çıkmalıdır. ABD pazarına hizmet veren yabancı uydular için de geçerlidir.','Filed with the application; LEO satellites must leave orbit within 5 years after the mission. It also applies to foreign satellites serving the US market.'],
    ['faa',1,'t','FAA yük incelemesi (ABD)','FAA payload review (USA)','ABD’den ya da ABD şirketiyle fırlatılan yükler incelenir; FCC ve NOAA’nın baktığı konular hariçtir (14 CFR 450.43).','Payloads launched from the USA or by a US company are reviewed, except for matters handled by the FCC and NOAA (14 CFR 450.43).'])}
  if(st.reg.fr)it.push(['los',1,'t','Uzay faaliyetleri izni, LOS (Fransa)','Space operations authorisation, LOS (France)','İzni hükümet verir, teknik uygunluğu CNES inceler (2008 tarihli yasa, 2024’te güncellenen teknik yönetmelik).','The government grants it and CNES checks technical conformity (2008 act, technical regulation updated in 2024).']);
  return it.map(([k,m,grp,tr,en,dtr,den])=>({k,m,grp,tr,en,dtr,den,done:k==='spectrum'?!!(st.reg.band&&st.reg.spectrum):!!st.reg[k]}));
}
const MAXN=100000; // en çok uydu
function compute(st){
  const m=st.m,T=TYPES[m.type]||TYPES.eo,R={flags:[]};
  const altOK=typeof m.alt==='number'&&m.alt>=160&&m.alt<=2000, incOK=typeof m.inc==='number'&&m.inc>=0&&m.inc<=180;
  const e0=ellOf(st),h=e0?(e0[0]+e0[1])/2:altOK?m.alt:clamp(nz(m.alt)||550,160,2000), inc=incOK?m.inc:51.6;
  const life=clamp(Math.round(nz(m.life))||5,1,30),count=clamp(Math.round(nz(m.count))||1,1,MAXN),mass=Math.max(1,nz(m.mass)||100);
  const F=solarFlux(st),mon=st.env?.sw==='month',i0=mon?launchIdx(st):null,ell=ellOf(st),o=orbitCalc(h,inc,F,ell,i0);
  Object.assign(R,{F,h,inc,altOK,incOK,o,T,life,count,mass,ell,Ft:mon?fluxFn(i0):null,inBand:ell?ell[0]>=T.r[0]&&ell[1]<=T.r[1]:h>=T.r[0]&&h<=T.r[1]});
  R.density=ell?orbAlts(R).reduce((s,x)=>s+dens(x),0)/12:dens(h);
  const end=mon?o.decayAt(i0+life*12):o.decay; // görev bittikten sonraki doğal ömür: ay ay akıda o günkü güneşe bağlıdır

  /* sustainability */
  const s=st.sus, hasProp=s.prop!=='none',act=!!s.deorbit&&(hasProp||h<=600); // act: çıkış planı uygulanabilir mi
  let dePts,deKey;
  if(act){dePts=15;deKey='active'} else if(end<=5){dePts=10;deKey='passive5'} else if(end<=25){dePts=5;deKey='passive25'} else {dePts=0;deKey='fail'}
  const solarF=clamp((nz(s.solar)-10)/25,0,1),waterF=clamp((nz(s.water)-50)/45,0,1);
  const debris=[['mitigation',s.mitigation?8:0,8],['deorbit',dePts,15],['cola',s.cola?10:0,10],['passivation',s.passivation?6:0,6],['trackable',s.trackable?6:0,6]];
  const energy=m.crewed?[['solar',solarF*10,10],['water',waterF*10,10]]:[['solar',solarF*20,20]];
  const env=[['carbon',s.carbon?10:0,10],['reusable',s.reusable?10:0,10],['prop',(PROP[s.prop]||PROP.none).pts,8],['brightness',s.brightness?7:0,7]];
  const sum=a=>a.reduce((x,y)=>x+y[1],0);
  R.sus={score:sum(debris)+sum(energy)+sum(env),groups:[['debris',debris,45],['energy',energy,20],['env',env,35]],deKey,hasProp,act,end};
  if(s.deorbit&&!hasProp&&h>600)R.flags.push({t:'warn',tab:'sustainability',tr:`${Math.round(h)} km'de itki olmadan aktif yörüngeden çıkış yapılamaz. İtki sistemi seçin ya da sürükleme yelkeni planlayın.`,en:Tx`Active de-orbit from ${Math.round(h)} km is not possible without propulsion. Pick a propulsion system or plan a drag sail.`});
  if(!hasProp&&o.decay<life)R.flags.push({t:'bad',tab:'mission',tr:`Doğal yörünge ömrü (~${fmt(o.decay,1)} yıl) tasarım ömründen (${life} yıl) kısa. İtki olmadan görev erken biter.`,en:Tx`Natural orbit lifetime (~${fmt(o.decay,1)} yr) is shorter than the design life (${life} yr). Without propulsion the mission ends early.`});
  if(!R.inBand)R.flags.push({t:'warn',tab:'mission',tr:`${T.tr} için önerilen aralık ${T.r[0]}–${T.r[1]} km. Seçilen irtifa bu aralığın dışında.`,en:Tx`Recommended band for ${Tx(T.en)} is ${T.r[0]}–${T.r[1]} km. The chosen altitude is outside it.`});

  /* finance */
  const f=finFor(st,h,count,life),C=a=>cash(f,a,life),base=C(),pess=C({rev:.75,capex:1.2,g:-5}),opt=C({rev:1.2,capex:.95,g:5});
  const pb=base.payback,ratio=base.capex>0?base.npv/base.capex:0;
  const revs=[f.primary,f.secondary,f.gov,f.data,f.partner].map(nz),tot=revs.reduce((a,b)=>a+b,0),hhi=tot>0?revs.reduce((a,b)=>a+(b/tot)**2,0):1;
  const fp=[['payback',pb==null?0:pb<=3?35:pb<=4?28:pb<=5?22:pb<=7?14:7,35],
    ['npv',base.npv<=0?0:ratio>=1?20:ratio>=.5?16:12,20],
    ['irr',base.irr==null?0:base.irr*100>=nz(f.target)?20:base.irr*100>=nz(f.discount)?12:base.irr>0?5:0,20],
    ['robust',pess.npv>0?15:pess.payback!=null?8:0,15],
    ['diverse',tot>0?Math.min(10,(1-hhi)/.8*10):0,10]];
  const sv=(k,lo,hi)=>({k,lo:C(lo).npv-base.npv,hi:C(hi).npv-base.npv});
  R.fin={f,score:sum(fp),parts:fp,base,pess,opt,hhi,tot,launchEst:mass*count*(nz(f.ppk)||6500)/1e6,
    sens:[sv('rev',{rev:.8},{rev:1.2}),sv('capex',{capex:1.2},{capex:.8}),sv('opex',{opex:1.2},{opex:.8}),sv('growth',{g:-5},{g:5})]};
  if(pess.npv<=0&&base.npv>0)R.flags.push({t:'warn',tab:'finance',tr:'Kötümser senaryoda NPV negatife dönüyor. Gelir tarafında güvenlik payı az.',en:'NPV turns negative in the pessimistic scenario. There is little margin on the revenue side.'});
  if(base.payback==null)R.flags.push({t:'bad',tab:'finance',tr:`Yatırım ${base.H} yıllık ufukta geri dönmüyor.`,en:Tx`The investment does not pay back within the ${base.H}-year horizon.`});

  /* compliance */
  const items=regItems(st),man=items.filter(i=>i.m),rec=items.filter(i=>!i.m),md=man.filter(i=>i.done).length,rd=rec.filter(i=>i.done).length;
  const rscore=70*md/man.length+30*rd/rec.length,miss=man.length-md;
  R.reg={score:rscore,items,man:man.length,md,rec:rec.length,rd,miss,status:miss===0&&rscore>=85?'ready':miss<=2&&rscore>=60?'near':rscore>=35?'progress':'not',
    months:Math.max(st.reg.itu?0:18,st.reg.license?0:9,items.find(i=>i.k==='spectrum').done?0:6)};

  /* risk */
  const band=BANDS[st.reg.band],lic=band&&st.reg.spectrum;
  const lvl=x=>x>=75?'crit':x>=55?'high':x>=35?'med':'low';
  const dragS=clamp(o.decay<0.3?95:o.decay<2?80:o.decay<8?60:o.decay<30?40:o.decay<200?25:15,0,100)-(hasProp?12:0);
  const hA=ell?ell[1]:h,hP=ell?ell[0]:h; // radyasyon yerötede, atomik oksijen yerberide en yüksektir
  const radS=(hA<600?28:hA<1000?48:hA<1400?70:85)+(inc>60&&inc<120?6:0);
  const debS=clamp(R.density*.85+10,10,95)*(s.cola?.6:1);
  const aoS=hP<350?80:hP<450?60:hP<550?40:hP<700?22:10;
  const thS=35+o.ecl*50-(o.isSSO?5:0);
  const comS=!band?85:(band.risk+(lic?0:25));
  R.risk={list:[
    {k:'drag',s:dragS},{k:'debris',s:debS},...(typeof cascadeRisk==='function'?[{k:'cascade',s:(R.cas=cascadeRisk(h,mass,count,life,{...s,deorbit:act})).s}]:[]),{k:'radiation',s:radS},{k:'ao',s:aoS},{k:'thermal',s:thS},{k:'comms',s:comS}
  ].map(r=>({...r,s:clamp(r.s,5,98),l:lvl(r.s)}))};
  R.risk.avg=R.risk.list.reduce((a,r)=>a+r.s,0)/R.risk.list.length;
  R.risk.res=100-R.risk.avg;
  R.near=CAT.map(c=>({n:c[0],alt:c[1],inc:c[2],cls:c[3],note:c[4],d:Math.max(0,o.per-c[1],c[1]-o.apo),di:Math.abs(c[2]-inc)})).filter(c=>c.d<=50).sort((a,b)=>a.d-b.d);

  R.raw=R.overall=.20*R.sus.score+.40*R.fin.score+.25*R.reg.score+.15*R.risk.res;
  R.gate=engGate(st,R);R.overall=Math.min(R.raw,R.gate.cap);
  R.verdict=R.overall>=80?'v1':R.overall>=65?'v2':R.overall>=50?'v3':R.overall>=35?'v4':'v5';
  return R;
}
const WEIGHTS={sus:20,fin:40,reg:25,res:15};
/* Mühendislik eşiği: tasarım fiziksel olarak tutmuyorsa (bağlantı kapanmıyor, kütlenin yarısından çoğu yakıt, kütle bütçesi %10'dan fazla aşılıyor)
   genel skor bir engelde 49, birden çok engelde 34 ile sınırlanır. Alt skorlar değişmez; sınırsız skor R.raw içindedir. */
const GATE=[49,34];
function engGate(st,R){const E=engBase(st,R,{con:{planes:clamp(Math.round(nz(st.eng.planes))||1,1,R.count)},st:[],contact:0},()=>{},true),list=[];
  if(E.link&&E.link.margin<0)list.push(['link',E.link.margin]);if(E.prop.frac>.5)list.push(['prop',E.prop.frac]);if(E.mass.frac>1.1)list.push(['mass',E.mass.frac]);
  return {list,cap:list.length?GATE[Math.min(1,list.length-1)]:100}}
function actions(st,R){
  const out=[],try_=(mut,tab,tr,en)=>{const c=clone(st);mut(c);const g=compute(c).raw-R.raw;if(g>0.05)out.push({g,tab,tr,en})};
  const SL=susLabels();
  ['mitigation','deorbit','cola','passivation','trackable','brightness','carbon','reusable'].forEach(k=>{if(!st.sus[k])try_(c=>c.sus[k]=true,'sustainability',SL[k][0],SL[k][1])});
  if(st.sus.prop!=='elec')try_(c=>c.sus.prop='elec','sustainability','Elektrikli itkiye geçin','Switch to electric propulsion');
  R.reg.items.filter(i=>!i.done).forEach(i=>try_(c=>{if(i.k==='spectrum'){c.reg.spectrum=true;if(!c.reg.band)c.reg.band='X'}else c.reg[i.k]=true},'compliance',i.tr,i.en));
  return out.sort((a,b)=>b.g-a.g);
}
let simKey='',simRes;
function passSim(h,inc,elev,sel=[]){ // sel: seçili istasyonlar; birkaçı uyduyu aynı anda görürse süre bir kez sayılır
  // 3-day propagation of a circular orbit with J2 nodal drift over a rotating Earth
  const key=[h,inc,elev,JSON.stringify(ST),sel].join('|');if(key===simKey)return simRes;let gap=0,maxGap=0;
  const a=RE+h,n=Math.sqrt(MU/a**3),ci=Math.cos(inc*D2R),si=Math.sin(inc*D2R),el=elev*D2R,cl=Math.cos(Math.acos(RE*Math.cos(el)/a)-el);
  const od=-1.5*J2*(RE/a)**2*n*ci,we=7.2921159e-5,dt=20,days=3,N=days*86400/dt;
  const s=Object.entries(ST).map(([k,[,lat,lon]])=>({k,cp:Math.cos(lat*D2R),sp:Math.sin(lat*D2R),lon:lon*D2R,vis:false,passes:0,secs:0,gap:0,maxGap:0,on:sel.includes(k)}));let any=0;
  for(let i=0;i<N;i++){const t=i*dt,u=n*t,O=od*t,cu=Math.cos(u),su=Math.sin(u),cO=Math.cos(O),sO=Math.sin(O),x=cu*cO-su*ci*sO,y=cu*sO+su*ci*cO,z=su*si,g0=we*t;let hit=false;
    for(const q of s){const th=q.lon+g0,v=q.cp*(x*Math.cos(th)+y*Math.sin(th))+q.sp*z>=cl;
      if(v){q.secs+=dt;if(!q.vis)q.passes++;q.gap=0}else{q.gap+=dt;if(q.gap>q.maxGap)q.maxGap=q.gap}q.vis=v;if(v&&q.on)hit=true}if(hit){any+=dt;gap=0}else if((gap+=dt)>maxGap)maxGap=gap}
  simRes={};s.forEach(q=>simRes[q.k]={passes:q.passes/days,min:q.secs/60/days,gap:q.maxGap/3600});simRes._any=any/60/days;simRes._gap=maxGap/60;simKey=key;return simRes;
}
/* Rastgele bir andan ilk yer temasına ortalama süre (dk): Σ boşluk² / 2T. Geçişler kümelendiği için eşit aralık varsayımı kısa kalır.
   14 gün: üç günlük benzetimde sonuç başlangıç anına göre %30 oynar, 14 günde %3'ün altına iner. Yörünge passSim ile aynıdır. */
let waKey='',waRes=null;
function waitAvg(h,inc,elev,sel){
  const key=[h,inc,elev,JSON.stringify(sel.map(k=>ST[k]))].join('|');if(key===waKey)return waRes;const a=RE+h,n=Math.sqrt(MU/a**3),ci=Math.cos(inc*D2R),si=Math.sin(inc*D2R),el=elev*D2R,cl=Math.cos(Math.acos(RE*Math.cos(el)/a)-el),w=-1.5*J2*(RE/a)**2*n*ci-7.2921159e-5,dt=30,N=14*2880;
  const s=sel.map(k=>{const [,lat,lon]=ST[k];return [Math.cos(lat*D2R)*Math.cos(lon*D2R),Math.cos(lat*D2R)*Math.sin(lon*D2R),Math.sin(lat*D2R)]});let gap=0,sq=0,any=false; // Dünya'ya bağlı eksenlerde
  for(let i=0;i<N;i++){const t=i*dt,cu=Math.cos(n*t),su=Math.sin(n*t),cO=Math.cos(w*t),sO=Math.sin(w*t),x=cu*cO-su*ci*sO,y=cu*sO+su*ci*cO,z=su*si;let hit=false;for(const q of s)if(q[0]*x+q[1]*y+q[2]*z>=cl){hit=true;break}
    if(hit){sq+=gap*gap;gap=0;any=true}else gap+=dt}
  waKey=key;return waRes=any?(sq+gap*gap)/2/(N*dt)/60:null}
function engCalc(st,R){
  const e=st.eng,o=R.o,h=R.h,a=RE+h,aP=RE+o.per,aA=RE+o.apo,elev=clamp(nz(e.elev)||10,0,60),el=elev*D2R,lam=Math.acos(RE*Math.cos(el)/aP)-el,E={elev,lam},F=(t,tr,en)=>R.flags.push({t,tab:'engineering',tr,en});
  const planes=clamp(Math.round(nz(e.planes))||1,1,R.count),spp=Math.ceil(R.count/planes),sppF=Math.floor(R.count/planes),polar=Math.abs(R.inc-90)<=10,smin=Math.ceil(Math.PI/lam);
  const street=s=>Math.acos(clamp(Math.cos(lam)/Math.cos(Math.PI/s),-1,1));
  const pneed=sppF>=smin?Math.ceil(Math.PI/(lam+street(sppF))):null,preq=Math.ceil(Math.PI/(lam+street(smin+1)));
  const fcap=(1-Math.cos(lam))/2,bandF=Math.max(.05,Math.sin(o.maxLat*D2R));
  const full=pneed!=null&&planes>=pneed; // şerit ölçütü kutupsal düzlemler için türetilmiştir; başka eğimlerde yalnızca tahmindir
  E.con={planes,spp,sppF,smin,est:full&&!polar,pneed,reqP:preq,reqS:smin+1,reqTotal:(smin+1)*preq,cont:full&&polar,cov:clamp(1-Math.exp(-R.count*fcap/bandF),0,1),foot:RE*lam};
  const sel=Object.keys(ST).filter(k=>e.st[k]),sim=passSim(h,R.inc,elev,sel);
  E.st=sel.map(k=>({k,n:ST[k][0],...sim[k]}));
  E.contact=sim._any;E.gap=sim._gap;E.wait=waitAvg(h,R.inc,elev,sel);E.over=E.st.reduce((s,x)=>s+x.min,0)-E.contact; // over: örtüşen dakikalar
  if(!E.st.length)F('warn','Hiç yer istasyonu seçilmedi; veri indirme kapasitesi hesaplanamıyor.','No ground station selected; downlink capacity cannot be computed.');
  else if(E.contact<1)F('bad','Seçilen yer istasyonları bu yörüngeyi görmüyor.','The selected ground stations never see this orbit.');
  engBase(st,R,E,F);E.up=upCalc(st,R,E);E.data=dataCalc(st,R,E);E.dose=doseCalc(st,R);
  return E;
}
// Bağlantı, güç, yakıt ve kütle: hem mühendislik adımı hem skor eşiği (hızlı: sıcaklık benzetimi ve temas süresi olmadan) kullanır
function engBase(st,R,E,F,quick){
  const e=st.eng,o=R.o,aA=RE+o.apo,el=clamp(nz(e.elev)||10,0,60)*D2R;E.con.spp??=Math.ceil(R.count/E.con.planes);E.sun=sunCalc(st,R);
  const b=st.reg.band;E.link=null;
  if(b&&FREQ[b]){const d=RE*(Math.sqrt((aA/RE)**2-Math.cos(el)**2)-Math.sin(el)),fspl=92.45+20*Math.log10(d)+20*Math.log10(FREQ[b]),eirp=10*Math.log10(Math.max(.01,nz(e.txp)))+nz(e.txg),cn0=eirp-fspl-ATM[b]-1+nz(e.gt)+228.6,rate=Math.max(.001,nz(e.rate)),ebn0=cn0-10*Math.log10(rate*1e6);
    E.link={d,fspl,eirp,cn0,ebn0,margin:ebn0-4.5,maxRate:Math.pow(10,Math.min(30,(cn0-7.5)/10))/1e6,rate,atm:ATM[b],f:FREQ[b],band:b};
    E.link.gb=E.link.margin>=0?rate*E.contact*60/8/1000:0;
    if(E.link.margin<0)F('bad',`Bağlantı kapanmıyor: marj ${fmt(E.link.margin,1)} dB. Veri hızını düşürün ya da anten kazancını artırın.`,Tx`The link does not close: margin ${fmt(E.link.margin,1)} dB. Lower the data rate or raise antenna gain.`);
    else if(E.link.margin<3)F('warn',`Bağlantı marjı düşük (${fmt(E.link.margin,1)} dB); en az 3 dB hedefleyin.`,Tx`Link margin is thin (${fmt(E.link.margin,1)} dB); aim for at least 3 dB.`);}
  const P=Math.max(1,nz(e.power)),eta=clamp(nz(st.sus.solar),5,45)/100,Te=E.sun?E.sun.eclMin:o.eclMin,Td=o.period-Te,psa=P*(Te/.6+Td/.8)/Td,area=psa/(1361*eta*.85*Math.pow(.975,R.life)),batt=P*Te/60/(.3*.9);
  E.pow={P,psa,area,batt,battKg:batt/150,arrKg:area*2.8,cycles:Te>0?o.revs*365*R.life:0,Te,dod:Te>0?.3:0}; // Te: hesaba giren en uzun gölge (dk); geçiş saati seçiliyse o saate göre
  E.pow.frac=(E.pow.battKg+E.pow.arrKg)/R.mass;
  if(E.pow.frac>.35)F('warn',`Güç sistemi (panel + batarya) uydu kütlesinin yaklaşık ${ekI('%'+fmt(E.pow.frac*100,0))}. Güç tüketimi bu kütle için yüksek.`,Tx`The power system (array + battery) is about ${fmt(E.pow.frac*100,0)}% of satellite mass. Power draw is high for this mass.`);
  const isp=ISP[st.sus.prop]||0,dvK=o.dvKeep*R.life,dvD=st.sus.deorbit?o.dvDeorbit:0,dvC=st.sus.cola?1.5*R.life:0,ph=E.ph=phaseCalc(st,R,E),dvR=ph?ph.dv+ph.dvH:0,dv=(dvK+dvD+dvC+dvR)*1.1;
  E.prop={isp,dvK,dvD,dvC,dvR,dv,m:isp?R.mass*(1-Math.exp(-dv/(9.80665*isp))):null};E.prop.frac=E.prop.m==null?null:E.prop.m/R.mass;
  if(E.prop.frac>.3)F('warn',`Yakıt, uydu kütlesinin ${ekI('%'+fmt(E.prop.frac*100,0))}. Daha yüksek irtifa ya da elektrikli itki değerlendirin.`,Tx`Propellant is ${fmt(E.prop.frac*100,0)}% of satellite mass. Consider a higher altitude or electric propulsion.`);
  E.adc=adcCalc(st,R,E);E.th=thermCalc(st,R,E,quick);E.isl=islCalc(st,R,E);E.mass=massCalc(st,R,E);
  if(E.mass.left<0)F('warn',`Kütle bütçesi tutmuyor: alt sistemlerin toplamı %10 payla ${fmt(E.mass.tot,R.mass<50?1:0)} kg, girilen uydu kütlesi ${fmt(R.mass,R.mass<50?1:0)} kg.`,Tx`The mass budget does not close: subsystems add up to ${fmt(E.mass.tot,R.mass<50?1:0)} kg with a 10% margin, against the satellite mass of ${fmt(R.mass,R.mass<50?1:0)} kg you entered.`);
  return E;
}
/* Yönelim kontrolü. Bozucu torklar (kütle çekimi farkı, güneş basıncı, hava, manyetik) ve dönüş hızı tepki tekerini boyutlandırır;
   manyetik tork çubukları tekerde biriken momentumu boşaltır. Gövde kenarı sizeOf(m) olan bir küp sayılır.
   Teker ve çubuk kütleleri küçük uydu ürünlerinin mertebesini veren kaba güç yasalarıdır. */
const ADC={coarse:[5,0],std:[.5,4],fine:[.02,4]}; // [erişilen doğruluk (°), teker sayısı]
const rhoAt=(h,F)=>{const g=dragTab().at(clamp(h,160,2000))[0]*solarFactor(F,h)*1000/YR;return g/(2.2*SBM_AM0*Math.sqrt(MU*1e9*(RE+h)*1000))}; // kg/m³; ömür tablosuyla aynı atmosfer
function adcCalc(st,R,E){
  const k=ADC[st.eng.point]?st.eng.point:'std',[acc,nw]=ADC[k],m=R.mass,Ls=sizeOf(m),I=m*Ls*Ls/6*1.5,hP=R.o.per,r=(RE+hP)*1000,n=Math.sqrt(MU*1e9/r**3),A=Ls*Ls+E.pow.area,arm=.1*Ls; // 1,5: paneller
  const gg=1.5*n*n*.3*I*Math.sin(2*10*D2R),sp=1361/3e8*A*1.6*arm,ae=.5*rhoAt(hP,R.F)*2.2*A*(MU*1e9/r)*arm,D=.005*m,B=2*7.8e15/r**3,mg=D*B,T=gg+sp+ae+mg;
  const t=clamp(nz(st.eng.slew)||60,5,3600),hD=T*2*R.o.period*60/4*.707,hS=I*4*30*D2R/(t*t)*t/2,hw=nw?Math.max(hD,hS/2)*1.25:0,tq=nw?I*4*30*D2R/(t*t)/2*1.25:0; // 30° dönüş; dört teker, eksen başına yaklaşık ikisi çalışır
  const dip=Math.max(T*3/(B/2),.2),mW=nw?1.8*hw**.45:0,mT=.1*dip**.6,star=k==='fine'?2:0,kg=nw*mW+3*mT+star*.5+.02*m**.5,pw=(nw?nw*(1+1.5*hw**.5):0)+3*.25*dip**.6+star*1.5+1;
  return {k,acc,nw,gg,sp,ae,mg,T,hD,hS,hw,tq,dip,star,kg,pw,t,ground:(R.o.apo)*Math.tan(acc*D2R),Ls}}
/* Isı dengesi: gövde yalıtım örtüsüyle (MLI) kaplı, ısı yalnızca radyatörden atılır sayılır.
   Radyatör, en sıcak durumda (güneşe en yakın gün, tam güneş) iç sıcaklığı 35 °C'de tutacak büyüklükte seçilir;
   aynı radyatörle en uzun gölgenin sonundaki sıcaklık ve 0 °C'yi korumak için gereken ısıtıcı bulunur.
   Kaynaklar: güneş (1414/1322 W/m²), Dünya'dan yansıma (0,35/0,25), Dünya kızılötesi (258/216 W/m²), içeride tüketilen güç. */
const COAT={white:[.25,.88],osr:[.12,.8],black:[.95,.88],kapton:[.4,.65]}; // [güneş soğurması (ömür sonu), ısıl yayma]
const SBK=5.670374e-8,TH_HOT=35,TH_COLD=0;
function thermCalc(st,R,E,quick){
  const k=COAT[st.eng.coat]?st.eng.coat:'white',[al,ep]=COAT[k],At=6*E.adc.Ls**2,Q=E.pow.P,C=R.mass*.5*900; // kütlenin yarısı ısıl olarak gövdeye bağlı
  const env=(S0,alb,ir,h)=>{const F=.5*(1-Math.sqrt(1-(RE/(RE+h))**2));return {s:al*S0/4+al*S0*alb*F*.5,ir:ep*ir*F}},rad=t=>SBK*ep*(t+273.15)**4; // W/m²; radyatöre düşen güneşin yönlere göre ortalaması 1/4
  const H=env(1414,.35,258,R.o.per),K=env(1322,.25,216,R.o.apo),flux=rad(TH_HOT)-H.s-H.ir,A=flux>0?Q/flux:Infinity,fit=A<=At,Ar=Math.min(A,At),Qc=.7*Q; // soğuk durumda yükün %70'i çalışır
  let T=TH_HOT;const P=R.o.period*60,Te=E.sun?E.sun.eclMin*60:P*R.o.ecl,N=200,dt=P/N;if(!quick)for(let o=0;o<40;o++)for(let i=0;i<N;i++){const q=((i*dt<P-Te?K.s:0)+K.ir-rad(T))*Ar+Qc;T=clamp(T+q*dt/Math.max(C,SBK*ep*Ar*4*308**3*dt*2),-273.15,1e4)} // sınır: aşırı güç girişinde sayı taşmasın (−Infinity)
  return {k,al,ep,At,Q,A,rad:Ar,fit,frac:A/At,flux,cold:T,heat:T<TH_COLD?Math.max(0,(rad(TH_COLD)-K.ir)*Ar-Qc):0}}
/* Uydular arası bağlantı: görüntü çekildikten sonra yere iniş süresi. Bağlantı yokken uydu bir istasyonun üstüne gelmeyi bekler;
   varken veri, o an istasyon gören uyduya komşudan komşuya aktarılır. */
const ISL_KG=8,ISL_W=40,ISL_MS=5; // uç başına kütle ve güç, atlama başına işlem gecikmesi (varsayım)
function islCalc(st,R,E){
  const c=E.con,a=RE+R.h,los=Math.acos((RE+80)/(RE+R.o.per)),s=c.spp,p=clamp(E.contact/1440,0,1),wait=E.wait??null; // dk
  const half=R.inc>80&&R.inc<100?2:1,dO=2*Math.PI/c.planes/half,ring=s>1&&Math.PI/s<los,cross=c.planes>1&&Math.acos(clamp(1-Math.sin(R.inc*D2R)**2*(1-Math.cos(dO)),-1,1))/2<los&&ring,n=ring?(cross?R.count:s):1;
  const d=2*a*Math.sin(Math.PI/Math.max(2,s)),hops=ring?s/4+(cross?c.planes/4:0):0,q=1-Math.pow(1-p,n),ms=hops*(d/299.792458+ISL_MS)+(E.link?E.link.d:R.h)/299.792458,net=wait==null?null:(1-q)*wait/n;
  const ends=ring?(cross?4:2):0;return {on:!!st.eng.isl,ring,cross,n,d,hops,q,ms,wait,net,ends,kg:ends*ISL_KG,pw:ends*ISL_W,smin:Math.floor(Math.PI/los)+1}}
// Kütle bütçesi: güç, yakıt, yönelim ve bağlantı uçları hesaptan; gerisi uydu kütlesinin tipik payları
const MSH={str:.2,therm:.03,comm:.03,cdh:.04,harn:.05};
function massCalc(st,R,E){
  const m=R.mass,pay=nz(st.eng.pay)>0?nz(st.eng.pay):.25*m,pm=E.prop.m||0,it=[['pay',pay,nz(st.eng.pay)>0?'in':'sh'],['str',MSH.str*m,'sh'],['pow',E.pow.battKg+E.pow.arrKg+.02*E.pow.P,'calc'],['adc',E.adc.kg,'calc'],['therm',MSH.therm*m+E.th.rad*3.3,'sh'],['comm',MSH.comm*m,'sh'],['cdh',MSH.cdh*m,'sh'],['harn',MSH.harn*m,'sh'],...(E.isl.on&&E.isl.ends?[['isl',E.isl.kg,'calc']]:[]),...(E.prop.isp?[['prop',.03*m+.12*pm,'calc']]:[])];
  const dry=it.reduce((s,x)=>s+x[1],0),mar=.1*dry;it.push(['mar',mar,'sh']);if(pm)it.push(['fuel',pm,'calc']);const tot=dry+mar+pm;return {it,dry,mar,tot,left:m-tot,frac:tot/m}}
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// Monte Carlo ve irtifa taraması pahalıdır (~13 ms); girdileri değişmedikçe önbellekten verilir.
let xFinKey='',xFin=null,xScanKey='',xScan=null;
function extras(st,R){
  const f=R.fin.f,life=R.life,fk=JSON.stringify(f)+'|'+life;
  if(fk!==xFinKey){xFin=finExtras(f,life,R.fin.base.rev0);xFinKey=fk}
  const {m}=st,sk=JSON.stringify([m.type,m.inc,m.mass,m.count,m.life,m.crewed,m.ell&&m.apo-m.alt,m.fail,m.spare,st.sus,st.fin,st.reg,st.env,st.plan.launch,st.eng,st.mkt])+'|'+tleV+'|'+swV; // compute() bunları okur
  if(sk!==xScanKey){const sc=h=>compute(setAlt(clone(st),h)).overall;
    xScan={scan:[],band:[]};for(let h=200;h<=1500;h+=20)xScan.scan.push([h,sc(h)]);for(let h=R.T.r[0];h<=R.T.r[1];h+=10)xScan.band.push([h,sc(h)]);xScanKey=sk}
  const X={be:xFin.be,mc:xFin.mc,scan:xScan.scan,best:[R.h,R.overall]};
  xScan.band.forEach(([h,s])=>{if(s>X.best[1]+.05)X.best=[h,s]});
  return X;
}
function finExtras(f,life,rev0){
  const C=a=>cash(f,Object.assign({fast:1},a),life),X={be:null};
  if(rev0>0&&C({rev:20}).npv>0){let lo=0,hi=20;for(let i=0;i<40;i++){const m=(lo+hi)/2;C({rev:m}).npv>0?hi=m:lo=m}X.be=hi*rev0}
  const rnd=mulberry(20261218),gs=()=>{let u=0;while(!u)u=rnd();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*rnd())};
  const N=1500,v=[],succ=clamp(nz(f.succ)||95,50,100)/100,redo=nz(f.launch)+.5*nz(f.dev)+nz(f.spareCost),ro=clamp(nz(f.corr),0,90)/100,rq=Math.sqrt(1-ro*ro);let fail=0; // ro: kötü pazar, maliyet aşımı ve yavaş büyüme birlikte gelir
  for(let i=0;i<N;i++){const a=gs(),z=s=>s*ro*a+rq*gs(),adj={rev:Math.max(.1,1+.22*a),capex:Math.max(.6,1.08+.15*z(-1)),opex:Math.max(.5,1+.12*z(-1)),g:5*z(1)};
    if(rnd()>succ){adj.delay=1;adj.extra=redo;fail++}v.push(C(adj).npv)}
  v.sort((a,b)=>a-b);const q=p=>v[Math.min(N-1,Math.floor(p*N))],lo=q(.01),hi=q(.99),bins=24,w=(hi-lo)/bins||1,hist=Array(bins).fill(0);
  v.forEach(x=>{if(x>=lo&&x<=hi)hist[Math.min(bins-1,Math.floor((x-lo)/w))]++});
  X.mc={N,prob:v.filter(x=>x>0).length/N,p10:q(.1),p50:q(.5),p90:q(.9),lo,hi,w,hist,fail:fail/N};
  return X;
}
function planCalc(st,R){
  const p=st.plan,now=new Date(),m=/^(\d{4})-(0[1-9]|1[0-2])$/.exec(p.launch||''),P={ok:!!m,now},F=(t,tr,en)=>R.flags.push({t,tab:'plan',tr,en});
  if(!m)return P;
  const toL=(+m[1]-now.getFullYear())*12+(+m[2]-1-now.getMonth()),dev=clamp(Math.round(nz(p.dev))||12,1,180),life=R.life*12,disp=Math.max(3,Math.round((R.sus.act?1:Math.min(R.sus.end,25))*12));
  Object.assign(P,{toL,dev,bars:[['permit',0,R.reg.months],['dev',toL-dev,toL],['launch',toL,toL+3],['ops',toL+3,toL+3+life],['disp',toL+3+life,toL+3+life+disp]],t0:Math.min(0,toL-dev),t1:toL+3+life+disp});
  if(toL<=0)F('bad','Planlanan fırlatma tarihi geçmişte.','The planned launch date is in the past.');
  else{if(toL<dev)F('warn',`Geliştirme ${dev} ay sürüyor, fırlatmaya ${toL} ay var: takvim ${dev-toL} ay açık veriyor.`,Tx`Development takes ${dev} months but launch is ${toL} months away: the schedule is ${dev-toL} months short.`);
    if(R.reg.months>toL)F('bad',`Kalan izin süreçleri en az ${R.reg.months} ay sürer; fırlatmaya ${toL} ay var.`,Tx`Remaining permits take at least ${R.reg.months} months; launch is ${toL} months away.`)}
  return P;
}
