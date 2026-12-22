'use strict';
/* Gerçek araç tiplerinin sekizinci bölümü: katalogda en kalabalık olup genel modele düşen gruplar.
   Biçim ve eksenler fleet.js ile aynıdır: [ad TR, ad EN, b (m), kütle (kg), kurucu]. */

/* Starlink V1.0 / V1.5: 2,8 m × 1,3 m yassı gövde, tek kanat 2,8 m × 8,1 m (altı katlı panel, fırlatmada gövdenin üstünde yığılı),
   nadirde dört Ku faz dizisi ve iki Ka ağ geçidi çanağı, kripton Hall iticisi. V1.5'te lazer bağlantılar var, gövde altı ayna filmli.
   Kaynak: J. McDowell, planet4589.org/sci/starsim (V1.5 2,8×1,3 m, kanat 2,8×8,1 m, 303 kg); eoPortal "Starlink" (V1.0 260 kg, tek kanat);
   SpaceX, "Brightness mitigation best practices" (2022, V1.5 dielektrik ayna film). Gövde kalınlığı 0,2 m: KeepTrack katalog kaydı. */
function slk1(g,b,v15){const W=1.3,H=.2,D=2.8,bt=v15?'foilS':'white';bodyBox(g,W,H,D,['alu','alu','foilK',bt,'foilS','foilS'],0,0,0,.05);
  {const f=face(g,'ny',W,H,D);for(const x of [-.33,.33])for(const y of [-.95,-.3]){const mk=['alu','alu','alu','arr','alu','alu'];tagBrk(part(g,box(.6,.035,.6),mk,x,-.12,y),{t:'panel',w:.6,h:.035,d:.6,mk});bolts(f,.56,.56,5,5,.008,x,y,.04)}
    mark(f,.33,-.3,.05,'Kullanıcı faz dizileri (Ku)','User phased arrays (Ku)','Dört dizi, demetleri evlerdeki antenlere yöneltir.','Four arrays steer beams to dishes at homes.');
    for(const s of [-1,1])dishTo(f,s*.32,.62,.08,.17,{n:8,s:32});mark(f,.32,.62,.2,'Ka bant ağ geçidi çanakları','Ka-band gateway dishes','Trafiği yer istasyonlarına indirir.','Bring traffic down to ground stations.');
    radiator(f,0,1.15,1.1,.36,5,2,.012);if(v15)mliMark(f,-.4,1.15,.02)}
  {const f=face(g,'py',W,H,D);for(let j=0;j<4;j++)quilt(f,0,(j-1.5)*.66,1.2,.62,j%2?'foilK':'foilS',.015,80+j);for(const s of [-1,1])for(const t of [-1,1])part(f,cyl(.035,.035,.05,12),'ti',s*.55,t*1.3,.025,HP,0,0); // yığın direkleri için köşe yuvaları
    gnss(f,-.35,-1.15,.12);ttc(f,-.35,-.85,.1);eqBox(f,-.35,.95,.36,.22,.06,'white',{lab:14})}
  for(const s of [-1,1])starTracker(g,.75,-.35,.1,s*.55,-.4,.4);stMark(g,-.35,.25,.55);
  if(v15){for(const z of [-.4,.25,.9])laser(g,1.1,-.38,.1,z,z);}
  {const f=face(g,'nz',W,H,D);hall(f,0,0,.05,.055);for(const s of [-1,1])quilt(f,s*.42,0,.36,.15,'foilK',.01,90+s);mark(f,0,0,.09,'Kripton Hall iticisi','Krypton Hall thruster','Yörüngeyi yükseltir, korur, çarpışmadan kaçırır ve görev sonunda uyduyu indirir.','Raises and holds the orbit, dodges collisions and lowers the satellite at end of life.')}
  {const f=face(g,'pz',W,H,D);umbil(f,.3,0,.07);if(v15)decal(f,'V1.5',.3,.08,-.25,0,.01)}
  // Kanat: gövdenin +X kenarındaki direkten yükselir, ekseni etrafında Güneş'e döner
  for(const z of [-.9,.9])rod(g,[.55,.1,z],[.75,.42,z*.6],.025,'cfrp',8);part(g,cyl(.05,.05,.3,20),'dark',.62,.1,0,0,0,HP);
  const S=grp(g,0,.45,0);S.userData.wing=S.userData.sun=true;part(S,cyl(.03,.03,2.6,16),'cfrp',.75,-.02,0,HP,0,0);const n=6,pw=1.31;
  for(let i=0;i<n;i++){const cx=.8+(i+.5)*pw+i*.04;solarPanel(S,1.3,cx,0,0,pw,2.8,.018,'kapton');if(i)for(const v of [-.9,0,.9])part(S,cyl(.012,.012,.07,10),'ti',cx-pw/2-.02,0,v,HP,0,0)}
  panMark(S,2.2,.02,.5);
  const q=inner(g);battery(grp(q,-.3,0,.7),.9,5,3);boards(grp(q,.3,0,.7,HP,0,0),.8,4);wheels(grp(q,0,.01,-.3),.7);part(q,cyl(.08,.08,.9,24),'tank',0,0,-1.05,0,0,HP)}

/* Starlink Direct to Cell: V2 Mini gövdesi; nadirde 2,7 m × 2,3 m eNodeB faz dizisi telefonlara doğrudan bağlanır, iki Ku dizisi geri bağlantı içindir (sayı temsili).
   Kaynak: Starlink, "Direct to Cell first text update" (2024): "2.7 m × 2.3 m advanced phased arrays". Kütle yayımlanmadı; V2 Mini ile aynı alındı. */
function sdtc(g){const W=2.7,H=.3,D=4.1;bodyBox(g,W,H,D,['alu','alu','foilS','dark','foilS','foilS'],0,0,0,.05);
  {const f=face(g,'ny',W,H,D);{const mk=['alu','alu','alu','arr','alu','alu'];tagBrk(part(g,uvScale(box(2.7,.06,2.3),2,2),mk,0,-.19,-.9),{t:'panel',w:2.7,h:.06,d:2.3,mk});bolts(f,2.6,2.2,15,13,.012,0,-.9,.08);for(let i=1;i<4;i++)part(f,box(.03,2.2,.02),'alu',(i-2)*.66,-.9,.105)}
    mark(f,.4,-.9,.1,'Direct to Cell faz dizisi','Direct to Cell phased array','Uzaydaki baz istasyonu: sıradan cep telefonlarına LTE ile doğrudan bağlanır.','A cell tower in space: connects straight to ordinary phones over LTE.');
    for(const x of [-.62,.62]){const mk=['alu','alu','alu','arr','alu','alu'];tagBrk(part(g,box(1.12,.05,1),mk,x,-.185,.72),{t:'panel',w:1.12,h:.05,d:1,mk});bolts(f,1.05,.92,9,8,.012,x,.72,.065)}mark(f,.62,.72,.07,'Ku dizileri (omurga bağlantısı)','Ku-band arrays (backhaul)','Telefon trafiğini Starlink ağına taşır.','Carry phone traffic into the Starlink network.');
    for(const s of [-1,1])dishTo(f,s*.8,1.68,.2,.28,{n:8,s:40})}
  {const f=face(g,'py',W,H,D);for(let i=0;i<3;i++)for(let j=0;j<4;j++)quilt(f,(i-1)*.86,(j-1.5)*.98,.82,.94,(i+j)%2?'foilK':'foilS',.03,70+i*4+j);eqBox(f,-.8,1.5,.5,.34,.12);gnss(f,0,1.6,.22);ttc(f,.35,1.6,.22)}
  for(const x of [-.9,0,.9])laser(g,1.5,x,.2,-1.7,x);for(const s of [-1,1])starTracker(g,1.3,s*.45,.25,1.1,-.4,s*.5);stMark(g,.45,.65,1.1);
  {const f=face(g,'nz',W,H,D);hall(f,0,0,.09,.11);mark(f,0,0,.16,'Argon Hall iticisi','Argon Hall thruster','Argon ucuz ve boldur; itki V1’dekinin yaklaşık 2,4 katıdır.','Argon is cheap and plentiful; thrust is about 2.4 times that of V1.')}
  for(const s of [-1,1])longWing(g,s,1.35,.1,0,10,1.24,4.1,1,'kapton');const q=inner(g);battery(grp(q,-.7,0,.9),1.4,7,4);boards(grp(q,.6,0,.9,HP,0,0),1.1,4);wheels(grp(q,.1,.02,-.2),1)}

/* TÜRKSAT 5A: Airbus Eurostar E3000 EOR, tamamen elektrikli itki, 42 Ku bant aktarıcı; fırlatma kütlesi yaklaşık 3,5 t. 5B'nin Ka beslemeleri yerine Ku yayın çanakları.
   Kaynak: Airbus, "Türksat 5A" basın bülteni (2021); Türksat uydu sayfası. Gövde ve kanatlar fleet3.js'teki eorb modeliyle ortak. */
/* Sentinel-2 ile Landsat 8/9 aynı modeli paylaşır (fleet.js eo1); Sentinel-2'de ısıl algılayıcı yoktur. Kütleler: Sentinel-2 1140 kg (ESA, Sentinel-2 görev sayfası),
   Landsat 8 2623 kg, Landsat 9 2711 kg (NASA Landsat 8 ve 9 sayfaları); eski ortak değer 2000 kg idi. */
const FLEET8={
  slk1:['Starlink V1.0','Starlink V1.0',1.3,260,(g,b)=>slk1(g,b,false)],
  slk15:['Starlink V1.5','Starlink V1.5',1.3,303,(g,b)=>slk1(g,b,true)],
  sen2:['Sentinel-2','Sentinel-2',1.8,1140,(g,b,sd,nm,o)=>FLEET.eo1[4](g,b,sd,nm,o,'s2')],
  lnd8:['Landsat 8 / 9','Landsat 8 / 9',1.8,2700,(g,b,sd,nm,o)=>FLEET.eo1[4](g,b,sd,nm,o)],
  tk5a:['TÜRKSAT 5A','TÜRKSAT 5A',2.4,3500,(g,b,sd,nm,o)=>FLEET3.eorb[4](g,b,sd,nm,o,true)],
  sdtc:['Starlink Direct to Cell','Starlink Direct to Cell',2.7,800,g=>sdtc(g)]
};
fleetAdd(FLEET8);
kitFor('com','slk1','slk15','sdtc','tk5a');kitFor('opt','sen2','lnd8');
// STARLINK-1xxx/2xxx: V1.0 (2019–2021), 3xxx–6xxx: V1.5; beş haneli 3xxxx üstü V2 Mini (fleet.js), 1xxxx [DTC] doğrudan hücreye
FLEET_N.unshift([/^SENTINEL-2/,'sen2'],[/^LANDSAT [89]$/,'lnd8'],[/^TURKSAT 5A/,'tk5a'],[/^STARLINK-[12]\d{3}$/,'slk1'],[/^STARLINK-[3-9]\d{3}$/,'slk15'],[/^STARLINK-1\d{4}\b.*DTC/,'sdtc']);
FAMOUS.push([/^TURKSAT 5A/,'TÜRKSAT 5A'],[/^TURKSAT 5B/,'TÜRKSAT 5B'],[/^STARLINK-[3-9]\d{3}$/,'Starlink V1.5'],[/^STARLINK-1\d{4}\b.*DTC/,'Starlink DTC']);
// Katalog H3 kademesini tiresiz yazar ("H3 R/B"); fleet6.js'teki /^H-3/ eşleşmiyordu. H3 ikinci kademesi H-IIA'nınkine benzer (4 m, LE-5B).
// STAGE_N.unshift([/^H3\b/,'h2a']); // kütleyi 1500 → 3100 kg yapar: kullanıcı onaylayınca açılacak
// Hesap (massOf → çarpışma enerjisi) kullanıcı onaylayana dek eski kütlelerle kalır; modeller yenidir.
// Yayımlanmış değerler: slk1 260, slk15 303, sdtc ~800 (tahmin), tk5a 3500, sen2 1140, lnd8 2700 kg (yukarıdaki FLEET8 girdileri).
Object.assign(KIND_M,{slk1:500,slk15:500,sdtc:500,tk5a:4500,sen2:2000,lnd8:2000});

/* ---- Konumlama uyduları: bloklar ayrıldı (eskiden hepsi gpsf / glon idi) ----
   Katalogdaki NAVSTAR numarası bloğu belirler: 43–64 Blok IIR / IIR-M (USA 132–206), 65–76 Blok IIF (USA 213–266), 77 ve üstü GPS III (USA 289 sonrası).
   Kaynak: Wikipedia "GPS Block IIR", "GPS Block IIF", "GPS Block III" (USA numaraları ve fırlatma listeleri).
   Blok IIR / IIR-M: Lockheed Martin AS-4000 gövdesi, 5 × 6,3 × 6,25 ft (1,52 × 1,92 × 1,91 m), panellerle açıklık 38 ft (11,6 m); fırlatma 2032 kg, yörüngede 1080 kg.
     Kaynak: Air & Space Forces Magazine, "Global Positioning System" silah sayfası (boyut, açıklık); Gunter's Space Page "GPS-2R" (2032 kg). Kanat başına iki panel temsilidir.
   GPS III: Lockheed Martin A2100M gövdesi; fırlatma 3681–4400 kg, kuru 2161–2269 kg, ömür sonu 4480 W. Kaynak: Wikipedia "GPS Block III"; Gunter's Space Page "GPS-3".
     Gövde ölçüsü ve kanat açıklığı yayımlanmadı: gövde IIF'ten büyük, panel alanı güç oranına göre (IIF'in yaklaşık iki katı) seçildi; temsilidir.
     SV09 ve sonrası NASA lazer yansıtıcısı taşır (16 inç, 48 köşe küpü; ILRS "GPS III" sayfası). */
// Konumlama uydusu gövdesi: geoBus'ın hafif sürümü (yan radyatörler, yalıtım, üstte fırlatma halkası ve iticiler); üçgen sayısı geoBus'ın yaklaşık üçte biri
function navBus(g,W,H,D,mk,b,o={}){bodyBox(g,W,H,D,['rad','rad',mk,o.ny||mk,mk,mk]);for(const d of ['px','nx'])radiator(face(g,d,W,H,D),0,0,D*.9,H*.9,3,4,.02*b);for(const d of ['pz','nz'])quilts(face(g,d,W,H,D),2,2,mk,.03*b,d==='pz'?21:22);
  const f=face(g,'py',W,H,D);quilts(f,2,2,mk,.03*b,23);ring(f,b,.3,24);if(o.lae!==0){part(f,cyl(.05*b,.08*b,.12*b,28),'ti',0,0,.08*b,HP,0,0);part(f,bell(.03*b,.16*b,.3*b,40),'nozzle',0,0,.1*b,-HP,0,0);mark(f,0,0,.38*b,'Apoje motoru','Apogee engine','Roketin bıraktığı eliptik yörüngeyi birkaç ateşlemede 35.786 km’lik daireye çevirir.','Turns the elliptical drop-off orbit into a 35,786 km circle over several burns.')}
  for(const s of [-1,1])for(const t of [-1,1])nozzlePod(f,s*W*.42,t*D*.42,.05*b,.022*b,-HP,0,0);ttc(f,W*.3,0,.1*b);for(const s of [-1,1])starTracker(g,b*.7,s*W*.28,H/2+.04*b,D*.3,.5,s*.4);stMark(g,W*.3,H/2+.2*b,D*.36)}
function gpsNav(g,b,v){const R=v==='r',W=R?1.52:2.3,H=R?1.92:2.5,D=R?1.91:2.6;navBus(g,W,H,D,R?'foilG':'foilS',b,{lae:0});
  {const f=face(g,'ny',W,H,D),P=R?1.36:1.9,hl=R?.7:.85;part(f,box(W*.97,D*.97,.05),'cfrp',0,0,.025);bolts(f,W*.94,D*.94,10,10,.012,0,0,.05);part(f,cbox(P,P,.08,.02),'white',0,0,.09);part(f,cyl(P*.46,P*.48,.04,48),'alu',0,0,.15,HP,0,0);
    around(8,(c,s)=>helix(f,c*P*.36,s*P*.36,hl,.08));around(4,(c,s)=>helix(f,c*P*.14,s*P*.14,hl,.08),PI/4);
    mark(f,P*.36,0,hl,'L bant seyrüsefer dizisi','L-band navigation array','On iki sarmal; iç halka merkeze, dış halka ufka güç verir. Sinyal yere ampul gücünün çok altında ulaşır.','Twelve helices: the inner ring serves the centre and the outer ring the horizon. The signal reaching the ground is far weaker than a light bulb.');
    const u=[W*.45,D*.45];rod(f,[u[0]*.9,u[1]*.9,0],[u[0],u[1],.5],.02,'cfrp');part(f,cyl(.045,.045,.6,16),'white',u[0],u[1],.8,HP,0,0);part(f,cyl(.09,.09,.03,20),'alu',u[0],u[1],.5,HP,0,0);
    mark(f,u[0],u[1],1.1,'UHF uydular arası anten','UHF crosslink antenna','Uydular birbirinin konumunu ve saatini denetler; yer bağlantısı kesilse de doğruluk günlerce sürer.','Satellites check each other’s position and clock, so accuracy lasts for days without the ground.');
    horn(f,-W*.42,D*.42,.18);sunSen(f,-W*.42,-D*.42,.08);if(!R){retro(f,W*.42,-D*.42,.1,9);mark(f,W*.42,-D*.42,.06,'Lazer yansıtıcı','Laser retroreflector','Yörüngenin santimetre düzeyinde ölçülmesini sağlar.','Lets the orbit be measured to centimetres.')}}
  {const f=face(g,'pz',W,H,D),k=W/1.9;for(const [x,l] of [[-.55,1],[0,2],[.55,3]])eqBox(f,x*k,H*.12,.4*k,.46,.18,R?'dark':'white',{lab:l});decal(f,R?'GPS IIR':'GPS III',W*.4,.2,0,H*.36,.1);
    mark(f,0,H*.12,.25,'Rubidyum ve sezyum saatler','Rubidium and caesium clocks','Görelilik yüzünden günde 38 mikrosaniye ileri gider; bu fark fırlatmadan önce saate işlenir.','Relativity makes them gain 38 microseconds a day, which is corrected before launch.')}
  if(!R)mark(g,0,-H/2-.3,D*.3,'Yeni nesil sinyaller','New-generation signals','L1C sivil sinyali Galileo ile ortaktır. Lockheed Martin’e göre doğruluk önceki bloğun üç katı, karıştırmaya dayanım sekiz katına kadardır.','The civil L1C signal is shared with Galileo. Lockheed Martin quotes three times the accuracy of the previous block and up to eight times the resistance to jamming.');
  for(const s of [-1,1])R?longWing(g,s,W/2,.1,0,2,2.33,1.9,1):longWing(g,s,W/2,.1,0,4,2.05,2.4,1.3);innards(g,W,H,D,R?1.5:2.2)}

/* GLONASS-K (K1) ve K2: GLONASS-M'nin basınçlı silindirinin yerine basınçsız kutu gövde (Ekspress-1000K), iki kanat; nadirde L bant sarmal dizisi ve CDMA (L3) vericisi.
   Kütle: K1 935 kg (Wikipedia "GLONASS-K"; russianspaceweb.com "Uragan-K": 935–974 kg), Gunter's Space Page "Uragan-K1": 962 kg; K2 1645 kg (Gunter's Space Page "Uragan-K2").
   Kanat başına üç panel: spaceflight101 "GLONASS-K1 satellite overview". Gövde ölçüleri yayımlanmadı; K2'nin gövdesi ve kanatları kütle oranına göre büyütüldü (temsili).
   Katalog adı köşeli parantezde bloğu verir: "COSMOS 2547 [GLONASS-K]", "[GLONASS-K1]", "[GLONASS-K2]". */
function glok(g,b,k2){const W=k2?1.6:1.3,H=k2?2.2:1.7,D=k2?1.6:1.3;navBus(g,W,H,D,'foilK',b,{lae:0});
  {const f=face(g,'ny',W,H,D),P=W*.92;part(f,box(W*.97,D*.97,.04),'cfrp',0,0,.02);bolts(f,W*.93,D*.93,8,8,.01,0,0,.04);part(f,cbox(P,P,.06,.02),'foilS',0,0,.07);
    around(8,(c,s)=>helix(f,c*P*.34,s*P*.34,.55,.075));around(4,(c,s)=>helix(f,c*P*.13,s*P*.13,.55,.075),PI/4);retro(f,P*.43,-P*.43,.08,7);horn(f,-P*.43,P*.43,.14);patchAnt(f,-P*.43,-P*.43,.12);
    mark(f,P*.34,0,.5,'L bant seyrüsefer antenleri','L-band navigation antennas','On iki sarmal, konum sinyalini Dünya’nın tümüne yayar.','Twelve helices spread the navigation signal over the whole Earth.');mark(f,P*.43,-P*.43,.06,'Lazer yansıtıcı','Laser retroreflector','Yörüngenin santimetre düzeyinde ölçülmesini sağlar.','Lets the orbit be measured to centimetres.')}
  {const f=face(g,'pz',W,H,D);eqBox(f,-W*.22,H*.08,W*.36,.42,.14,'white',{lab:2});eqBox(f,W*.22,H*.08,W*.36,.42,.14,'dark',{lab:5});decal(f,k2?'GLONASS-K2':'GLONASS-K',W*.8,.2,0,H*.36,.08)}
  mark(g,W*.5,0,D*.3,'Basınçsız gövde','Unpressurised body','GLONASS-M’den farklı olarak elektronik doğrudan boşlukta çalışır; uydu yarı yarıya hafifler. CDMA yapısındaki yeni L3 sinyalini de yayar.','Unlike GLONASS-M, the electronics work directly in vacuum, which roughly halves the mass. It also broadcasts the new CDMA L3 signal.');
  for(const s of [-1,1])longWing(g,s,W/2,.1,0,k2?4:3,k2?1.35:1.2,k2?2.1:1.7,1);innards(g,W,H,D,1.2)}

const FLEET8B={
  gpsr:['GPS (Blok IIR / IIR-M)','GPS (Block IIR / IIR-M)',1.5,2032,(g,b)=>gpsNav(g,b,'r')],
  gps3:['GPS III','GPS III',2.3,4000,(g,b)=>gpsNav(g,b,'3')],
  glok:['GLONASS-K','GLONASS-K',1.3,950,(g,b)=>glok(g,b,false)],
  glk2:['GLONASS-K2','GLONASS-K2',1.6,1645,(g,b)=>glok(g,b,true)]
};
fleetAdd(FLEET8B);kitFor('nav','gpsr','gps3','glok','glk2');
FLEET_N.unshift([/^NAVSTAR (4[3-9]|5\d|6[0-4])\b/,'gpsr'],[/^NAVSTAR (7[7-9]|[89]\d)\b/,'gps3'],[/\[GLONASS-K2\]/,'glk2'],[/\[GLONASS-K1?\]/,'glok']);
// Yayımlanmış değerler (onay bekliyor): gpsr 2032 (yörüngede 1080), gps3 3681–4400 (kuru 2161), glok 935–962, glk2 1645 kg. Hesap eski kütlelerle kalır.
Object.assign(KIND_M,{gpsr:1630,gps3:1630,glok:1415,glk2:1415});
