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
    mark(f,.4,-.9,.1,'Direct to Cell faz dizili anten','Direct to Cell phased array','Uzaydaki baz istasyonu: sıradan cep telefonlarına LTE ile doğrudan bağlanır.','A cell tower in space: connects straight to ordinary phones over LTE.');
    for(const x of [-.62,.62]){const mk=['alu','alu','alu','arr','alu','alu'];tagBrk(part(g,box(1.12,.05,1),mk,x,-.185,.72),{t:'panel',w:1.12,h:.05,d:1,mk});bolts(f,1.05,.92,9,8,.012,x,.72,.065)}mark(f,.62,.72,.07,'Ku dizileri (omurga bağlantısı)','Ku-band arrays (backhaul)','Telefon trafiğini Starlink ağına taşır.','Carry phone traffic into the Starlink network.');
    for(const s of [-1,1])dishTo(f,s*.8,1.68,.2,.28,{n:8,s:40})}
  {const f=face(g,'py',W,H,D);for(let i=0;i<3;i++)for(let j=0;j<4;j++)quilt(f,(i-1)*.86,(j-1.5)*.98,.82,.94,(i+j)%2?'foilK':'foilS',.03,70+i*4+j);eqBox(f,-.8,1.5,.5,.34,.12);gnss(f,0,1.6,.22);ttc(f,.35,1.6,.22)}
  for(const x of [-.9,0,.9])laser(g,1.5,x,.2,-1.7,x);for(const s of [-1,1])starTracker(g,1.3,s*.45,.25,1.1,-.4,s*.5);stMark(g,.45,.65,1.1);
  {const f=face(g,'nz',W,H,D);hall(f,0,0,.09,.11);mark(f,0,0,.16,'Argon Hall iticisi','Argon Hall thruster','Argon ucuz ve boldur; itki V1’dekinin yaklaşık 2,4 katıdır.','Argon is cheap and plentiful; thrust is about 2.4 times that of V1.')}
  for(const s of [-1,1])longWing(g,s,1.35,.1,0,10,1.24,4.1,1,'kapton');const q=inner(g);battery(grp(q,-.7,0,.9),1.4,7,4);boards(grp(q,.6,0,.9,HP,0,0),1.1,4);wheels(grp(q,.1,.02,-.2),1)}

/* TÜRKSAT 5A: Airbus Eurostar E3000 EOR, tamamen elektrikli itki, 42 Ku bant aktarıcı; fırlatma kütlesi yaklaşık 3,5 t. 5B'nin Ka beslemeleri yerine Ku yayın çanakları.
   Kaynak: Airbus, "Türksat 5A" basın bülteni (2021); Türksat uydu sayfası. Gövde ve kanatlar fleet3.js'teki eorb modeliyle ortak. */
/* Sentinel-2 ile Landsat 8/9 aynı modeli paylaşır (fleet.js eo1); Sentinel-2'de ısıl algılayıcı yoktur.
   Sentinel-2 gövdesi 3,4 × 1,8 × 2,35 m (ESA "Sentinel-2 facts and figures"), tek kanat, üç panel, toplam 7,1 m² (eoPortal "Copernicus Sentinel-2").
   Landsat 8/9 gövdesi aygıtlar hariç yaklaşık 3 m yüksek, 2,4 × 2,4 m (NASA, "Landsat 8 spacecraft design"); tek kanat ~9 m. Kütleler: Sentinel-2 1140 kg (ESA, Sentinel-2 görev sayfası),
   Landsat 8 2623 kg, Landsat 9 2711 kg (NASA Landsat 8 ve 9 sayfaları); eski ortak değer 2000 kg idi. */
const FLEET8={
  slk1:['Starlink V1.0','Starlink V1.0',1.3,260,(g,b)=>slk1(g,b,false)],
  slk15:['Starlink V1.5','Starlink V1.5',1.3,303,(g,b)=>slk1(g,b,true)],
  sen2:['Sentinel-2','Sentinel-2',1.8,1140,(g,b,sd,nm,o)=>FLEET.eo1[4](g,b,sd,nm,o,'s2')],
  lnd8:['Landsat 8 / 9','Landsat 8 / 9',1.8,2700,(g,b,sd,nm,o)=>FLEET.eo1[4](g,b,sd,nm,o,'l8')],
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
    mark(f,0,H*.12,.25,'Rubidyum ve sezyum saatleri','Rubidium and caesium clocks','Görelilik yüzünden günde 38 mikrosaniye ileri gider; bu fark fırlatmadan önce saate işlenir.','Relativity makes them gain 38 microseconds a day, which is corrected before launch.')}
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

/* ---- Kalabalık roket kademeleri: eskiden ortak "CZ-2 / CZ-4" ve "katı yakıtlı üst kademe" modellerine düşüyordu ----
   Ölçüler J. McDowell'in GCAT "stages" tablosundandır (planet4589.org/space/gcat, tsv/tables/stages.tsv): boy, çap ve kuru kütle.
   Eksenler stage() ile aynı: +Z uç (yük tarafı), −Z motor. Kademe takla attığı için (RB_KINDS) kanat ya da Güneş'e dönen parça yoktur. */
// Ortak parçalar: kubbeli silindir kabuk, eteğe dizili perçinler, eski etiketlerin aynısı (sözlükte zaten var)
function domedShell(g,r,L,mk,z=0,k=.32,dm=mk){bodyCyl(g,r,L,mk,0,0,z,HP,0,0,72);for(const s of [-1,1]){part(g,ball(r,56,HP),dm,0,0,z+s*L/2,s*HP,0,0).scale.y=k;part(g,tor(r*1.004,r*.013,72,6),'alu',0,0,z+s*L/2)}}
const rbAdapter=(f,r,z=r*.3)=>mark(f,0,r,z,'Yük adaptörü','Payload adapter','Uydu buradan ayrılır; geride kalan kademe enkaz olur.','The satellite separates here; the stage left behind becomes debris.');
const rbSpheres=(g,x,y,z)=>mark(g,x,y,z,'Basınç küreleri','Pressure spheres','Tankları basınçlı tutar; dayanıklı oldukları için yere ulaşabilen parçalardandır.','Keep the tanks pressurised; tough enough that some reach the ground.');
const rbCase=(g,x,y,z)=>mark(g,x,y,z,'Karbon elyaf motor gövdesi','Carbon-fibre motor case','Katı yakıt bir kez tutuşunca durdurulamaz; iş bitince boş kabuk yörüngede kalır.','A solid motor cannot be stopped once lit; the empty case stays in orbit afterwards.');
// Sıvı yakıtlı küçük motor: yanma odası, enjektör kafası, çan ve soğutma halkaları (lüle −Z yönünde, z0 motorun tepesi)
function liqEngine(g,x,y,z0,re,le,rc=re*.42){const q=grp(g,x,y,z0);part(q,cyl(rc*.75,rc,rc*.9,28),'copper',0,0,-rc*.45,HP,0,0);part(q,cbox(rc*1.9,rc*1.5,rc*.5,rc*.08),'ti',0,0,rc*.1);
  part(q,bell(rc*.45,re,le,48),'nozzle',0,0,-rc*.9,HP,0,0);for(let k=1;k<5;k++)part(q,tor((rc*.45+(re-rc*.45)*(k/5)**.6)*1.02,re*.018,40,5),k%2?'ti':'copper',0,0,-rc*.9-le*k/5);
  for(const s of [-1,1])tube(q,[[s*rc*.9,0,rc*.2],[s*rc*1.3,rc*.3,-rc*.2],[s*rc*.8,0,-rc*.75]],rc*.09,'alu',10);return q}
// Kademe eteğine eşit aralıklı perçin sırası
const skirtRivets=(g,r,z,n=48)=>around(n,(c,s,a)=>part(g,cyl(r*.008,r*.008,r*.02,6),'ti',c*r*1.003,s*r*1.003,z,0,0,a-HP));

/* CZ-4 / 4B / 4C üçüncü kademesi (L-14): Ø 2,9 m, tank bölümü 1,9 m, kuru 1000 kg, iki YF-40 motoru.
   Kaynak: GCAT stages "CZ-4B Stage 3" (1,9 m × 2,9 m, 15,2 t, kuru 1000 kg); Wikipedia "YF-40" (motor 1,2 m boy, 0,63 m çap). Alet bölmesinin boyu temsilidir. */
function cz4(g){const r=1.45,T=1.9;domedShell(g,r,T,'white',0,.3);skirtRivets(g,r,T/2-.04);skirtRivets(g,r,-T/2+.04);
  for(let k=1;k<4;k++)part(g,tor(r*1.004,r*.008,72,4),'alu',0,0,-T/2+k*T/4);around(4,(c,s,a)=>part(wallAt(g,c*r,s*r,a,.25),cbox(.8,.5,.03,.01),'red',0,0,.015),PI/4);decal(wallAt(g,0,-r,-HP,-.2),'CZ-4',1.1,.4,0,0,.025);
  // üstte alet bölmesi: konik etek, düz güverte üstünde güdüm, pil ve telemetri kutuları, ortada yük adaptörü
  {tagBrk(part(g,cyl(1.1,r,.5,64,true),'alu',0,0,T/2+.25,HP,0,0),{t:'cyl',r:1.3,len:.5,mk:'alu'});const f=grp(g,0,0,T/2+.5);part(f,cyl(1.1,1.1,.04,64),'cfrp',0,0,-.02,HP,0,0);part(f,tor(1.1,.025,64,6),'alu');
    around(6,(c,s,a,i)=>eqBox(f,c*.82,s*.82,.32,.24,.16,i%2?'white':'dark',{lab:i,rot:a+HP}));for(const a of [PI/6,PI*7/6])part(f,ball(.13,24),'tank',Math.cos(a)*.82,Math.sin(a)*.82,.13);
    mark(f,.82,0,.2,'Alet bölmesi','Equipment bay','Roketin tamamının güdüm bilgisayarı, pilleri ve telemetri vericisi üçüncü kademenin üstünde durur.','The guidance computer, batteries and telemetry for the whole rocket ride on top of the third stage.');
    part(f,cyl(.6,.66,.3,56,true),'cfrp',0,0,.15,HP,0,0);part(f,tor(.6,.02,56,6),'alu',0,0,.3);around(24,(c,s)=>part(f,cyl(.012,.012,.04,6),'ti',c*.6,s*.6,.31,HP,0,0));rbAdapter(f,.6)}
  // altta açık motor eteği; iki YF-40 yan yana, aralarında basınç küreleri ve yönelim iticileri
  {tagBrk(part(g,cyl(r,r,.45,72,true),'alu',0,0,-T/2-.225,HP,0,0),{t:'cyl',r,len:.45,mk:'alu'});part(g,cyl(r*.97,r*.97,.45,72,true),'blk',0,0,-T/2-.225,HP,0,0);skirtRivets(g,r,-T/2-.42);
    for(const s of [-1,1]){liqEngine(g,s*.55,0,-T/2-.5,.315,.95,.17);for(const t of [-1,1])rod(g,[s*.55,t*.12,-T/2-.5],[s*1.1,t*.6,-T/2-.3],.025,'ti',8)}
    mark(g,.55,.3,-T/2-1.2,'Tekrar ateşlenen YF-40 motorları','Restartable YF-40 engines','İki motor birlikte yönlenerek kademeyi döndürür; CZ-4C’de yörüngede yeniden ateşlenebilir. Bu ailenin birkaç üçüncü kademesi yıllar sonra yörüngede parçalandı.','The two engines gimbal together to steer the stage, and on the CZ-4C they can be restarted in orbit. Several third stages of this family broke up in orbit years after launch.');
    around(4,(c,s,a,i)=>{part(g,ball(.2,24),i%2?'tank':'copper',c*.95,s*.95,-T/2-.35);part(g,tor(.202,.008,24,5),'ti',c*.95,s*.95,-T/2-.35)},PI/4);rbSpheres(g,.67,.67,-T/2-.35);
    around(4,(c,s)=>nozzlePod(g,c*r*1.04,s*r*1.04,-T/2-.3,.05,0,0,Math.atan2(s,c)+HP),0);thrMark(g,r*1.1,0,-T/2-.3)}
  const q=inner(g);part(q,ball(1.3,40),'tank',0,0,.45).scale.z=.55;part(q,ball(1.3,40),'copper',0,0,-.45).scale.z=.55;inTank(q,0,1.2,.45)}

/* PSLV dördüncü kademesi (PS4): Ø 2,0 m, boy 2,6 m, kuru 920 kg; iki adet 7,3 kN basınç beslemeli motor (MMH / MON).
   Kaynak: GCAT stages "PS4" (2,6 m × 2,0 m, kuru 920 kg); Wikipedia "Polar Satellite Launch Vehicle" (iki L-2-5 motoru, POEM platformu). Altın yalıtım ve kutu düzeni temsilidir. */
function ps4(g){const r=1,T=1.25;domedShell(g,r,T,'foilG',0,.3,'tank');skirtRivets(g,r,T/2-.03,40);skirtRivets(g,r,-T/2+.03,40);
  for(const a of [0,PI])part(g,box(.05,.03,T*.96),'alu',Math.cos(a)*r*1.01,Math.sin(a)*r*1.01,0,0,0,a);decal(wallAt(g,0,r,HP,0),'PSLV',.55,.2,0,0,.045);
  // üstte araç donanım bölmesi (VEB): halka içinde güdüm, telemetri ve pil kutuları; ortada yük adaptörü
  {const z=T/2+.15;tagBrk(part(g,cyl(r,r,.3,64,true),'cfrp',0,0,z,HP,0,0),{t:'cyl',r,len:.3,mk:'cfrp'});part(g,tor(r*1.004,.015,64,6),'alu',0,0,z+.15);const f=grp(g,0,0,z+.15);part(f,cyl(r*.98,r*.98,.03,64),'alu',0,0,-.015,HP,0,0);
    around(5,(c,s,a,i)=>eqBox(f,c*.68,s*.68,.26,.2,.14,i%2?'white':'dark',{lab:i+2,rot:a+HP}),.3);gnss(f,-.25,.3,.12);
    mark(f,.65,.2,.14,'Araç donanım bölmesi','Vehicle equipment bay','Bütün PSLV’nin güdüm, telemetri ve güç kutuları bu halkadadır. 2019’dan beri biten kademe küçük deneyler için yörüngede platform olarak da kullanılıyor (POEM).','The guidance, telemetry and power units for the whole PSLV sit in this ring. Since 2019 the spent stage has also served as an orbital platform for small experiments (POEM).');
    part(f,cyl(.47,.5,.25,48,true),'alu',0,0,.12,HP,0,0);part(f,tor(.47,.018,48,6),'ti',0,0,.25);rbAdapter(f,.47)}
  // altta iki motor ve tank basınç küreleri
  {tagBrk(part(g,cyl(r,r*.92,.3,64,true),'alu',0,0,-T/2-.15,HP,0,0),{t:'cyl',r,len:.3,mk:'alu'});for(const s of [-1,1])liqEngine(g,s*.33,0,-T/2-.3,.17,.5,.09);
    mark(g,.33,.17,-T/2-.7,'İki PS4 motoru','Twin PS4 engines','7,3 kN’luk iki küçük motor yeniden ateşlenebilir; böylece tek fırlatmada uydular farklı yörüngelere bırakılabilir.','Two small 7.3 kN engines can be restarted, so one launch can drop satellites into different orbits.');
    around(4,(c,s,a,i)=>part(g,ball(.12,20),i%2?'tank':'copper',c*.78,s*.78,-T/2-.22),PI/4);rbSpheres(g,.55,.55,-T/2-.22);around(4,(c,s)=>nozzlePod(g,c*r*.95,s*r*.95,-T/2-.2,.03,0,0,Math.atan2(s,c)+HP),PI/4)}
  const q=inner(g);for(const s of [-1,1])part(q,ball(.7,36),s>0?'tank':'copper',0,0,s*.25).scale.z=.6;inTank(q,0,.8,.25)}

/* Pegasus üçüncü kademesi: Orion 38 katı motoru Ø 0,97 m, boy 1,34 m, kuru 126 kg; önünde roketin aviyonik güvertesi.
   Kaynak: GCAT stages "Orion 38" (1,3 m × 0,97 m, kuru 126 kg); Wikipedia "Pegasus (rocket)" (Ø 0,97 m, 1,34 m, boş 126 kg). Güverte düzeni temsilidir. */
function peg(g){const r=.485,L=.5;domedShell(g,r,L,'cfrp',0,.45);rbCase(g,r,0,0);
  {const z=-L/2-r*.45;part(g,cyl(r*.24,r*.3,.12,32),'ti',0,0,z+.02,HP,0,0);part(g,bell(r*.18,r*.58,.38,48),'nozzle',0,0,z,HP,0,0);for(let k=1;k<4;k++)part(g,tor((r*.18+r*.4*(k/4)**.6)*1.02,.006,36,4),'ti',0,0,z-.38*k/4);
    mark(g,0,r*.4,z-.3,'Yönlendirilebilir lüle','Steerable nozzle','Esnek bağlantıyla birkaç derece oynayarak kademeyi yönlendirir.','Flexes a few degrees to steer the stage.')}
  // aviyonik güvertesi: motorun önündeki kompozit halka, üstünde uçuş bilgisayarı, piller, GPS; ortada ayrılma halkası
  {const z=L/2+r*.45;tagBrk(part(g,cyl(r,r*.98,.24,56,true),'cfrp',0,0,z-.02,HP,0,0),{t:'cyl',r,len:.24,mk:'cfrp'});const f=grp(g,0,0,z+.1);part(f,cyl(r,r,.025,56),'alu',0,0,0,HP,0,0);part(f,tor(r,.012,56,6),'alu',0,0,.012);
    around(5,(c,s,a,i)=>eqBox(f,c*.33,s*.33,.15,.11,.08,i%2?'white':'dark',{lab:i+5,rot:a+HP}),.6);gnss(f,0,-.34,.07);around(3,(c,s,a)=>nozzlePod(f,c*.42,s*.42,.04,.018,0,0,a+HP),.2);
    mark(f,.272,.186,.08,'Aviyonik güvertesi','Avionics deck','Roketin uçuş bilgisayarı, pilleri ve GPS’i üçüncü kademededir. Pegasus yaklaşık 12 km’de uçaktan bırakıldıktan sonra ateşlenir.','The rocket’s flight computer, batteries and GPS ride on the third stage. Pegasus is dropped from an aircraft at about 12 km before it ignites.');
    part(f,cyl(.2,.22,.1,40,true),'alu',0,0,.05,HP,0,0);part(f,tor(.2,.01,40,6),'ti',0,0,.1);rbAdapter(f,.2)}
  around(8,(c,s)=>tube(g,[[c*r*1.01,s*r*1.01,-L/2],[c*r*1.015,s*r*1.015,0],[c*r*1.01,s*r*1.01,L/2+.1]],.006,s>0?'kapton':'copper',8))}

/* Scout dördüncü kademesi (Altair X-248 / X-258 / Altair III): Ø 0,46–0,50 m, boy 1,5–1,8 m, kuru 24–33 kg; cam elyaf katı motor.
   Kaynak: GCAT stages "X-248" (1,8 m × 0,46 m, kuru 24 kg) ve "Altair 2" (1,5 m × 0,46 m, kuru 33 kg). Ön bağlantı halkası temsilidir. */
function scout(g,ov){const r=.24,L=1.05;domedShell(g,r,L,'fabric',0,.5);for(let k=1;k<5;k++)part(g,tor(r*1.004,r*.012,48,4),'white',0,0,-L/2+k*L/5);
  {const z=-L/2-r*.5;part(g,cyl(r*.3,r*.36,.1,28),'ti',0,0,z+.02,HP,0,0);part(g,bell(r*.22,r*.62,.3,40),'nozzle',0,0,z,HP,0,0)}
  {const z=L/2+r*.5;part(g,cyl(r*.55,r*.95,.16,40,true),'alu',0,0,z-.02,HP,0,0);part(g,tor(r*.55,.008,40,6),'ti',0,0,z+.06);around(12,(c,s)=>part(g,cyl(.006,.006,.02,6),'ti',c*r*.55,s*r*.55,z+.07,HP,0,0));rbAdapter(grp(g,0,0,z+.06),r*.55,0)}
  around(4,(c,s,a)=>part(g,box(.025,.012,L*.8),'alu',c*r*1.01,s*r*1.01,0,0,0,a+HP),PI/4);
  if(ov)mark(g,r,0,0,'Atılan itki modülü','Jettisoned propulsion module','Altair-2 katı motoru küçük OV1 uydusunu son yörüngesine itti; boşalan modül uydudan atıldı.','An Altair-2 solid motor pushed the small OV1 satellite into its final orbit; the spent module was then jettisoned.');
  else mark(g,r,0,0,'Dönerek dengelenen cam elyaf motor','Spin-stabilised glass-fibre motor','Dördüncü kademenin kendi güdümü yoktu: ayrılmadan önce döndürülür, tüfek mermisi gibi dümdüz giderdi.','The fourth stage had no guidance of its own: it was spun up before separation and flew straight like a rifle bullet.')}

/* IUS (Inertial Upper Stage) kademeleri. Birinci kademe SRM-1 (Orbus 21): Ø 2,3 m, boy 3,5 m, kuru 1115 kg. İkinci kademe SRM-2 (Orbus 6E) ve
   donanım taşıyıcı bölüm: Ø 2,9 m, boy 2,1 m, kuru 1005 kg. Kaynak: GCAT stages "IUS SRM-1" ve "IUS SRM-2". Kutu ve tank düzeni temsilidir. */
function ius1(g){const r=1.15,L=1.6;domedShell(g,r,L,'cfrp',.1,.5);
  mark(g,0,r,0,'Kevlar sargılı motor gövdesi','Kevlar-wound motor case','Yaklaşık on ton katı yakıt taşır; yanma iki buçuk dakika kadar sürer.','Holds about ten tonnes of solid propellant; the burn lasts about two and a half minutes.');
  // ön ara bölüm: ikinci kademeye bağlanan kısa konik kabuk
  {const z=.1+L/2;tagBrk(part(g,cyl(1.2,r,.55,64,true),'cfrp',0,0,z+.275,HP,0,0),{t:'cyl',r:1.18,len:.55,mk:'cfrp'});part(g,tor(1.2,.02,64,6),'alu',0,0,z+.55);skirtRivets(g,1.2,z+.53,36);around(6,(c,s)=>part(g,cbox(.12,.08,.06,.01),'ti',c*1.18,s*1.18,z+.45),.2)}
  // arka etek ve gömülü lüle
  {const z0=.1-L/2;tagBrk(part(g,cyl(r,r,.45,64,true),'cfrp',0,0,z0-.225,HP,0,0),{t:'cyl',r,len:.45,mk:'cfrp'});part(g,cyl(r*.97,r*.97,.45,64,true),'blk',0,0,z0-.225,HP,0,0);skirtRivets(g,r,z0-.43,36);
    const z=z0-r*.5;part(g,cyl(.24,.3,.2,36),'ti',0,0,z,HP,0,0);part(g,bell(.2,.62,.7,56),'nozzle',0,0,z-.05,HP,0,0);for(let k=1;k<4;k++)part(g,tor((.2+.42*(k/4)**.6)*1.02,.012,48,4),'ti',0,0,z-.05-.7*k/4);
    mark(g,0,.5,z-.6,'Yönlendirilebilir lüle','Steerable nozzle','Esnek bağlantıyla birkaç derece oynayarak kademeyi yönlendirir.','Flexes a few degrees to steer the stage.')}}
function ius2(g){const R=1.45,H=.6;
  // donanım taşıyıcı bölüm: Ø 2,9 m halka, iç duvarda güdüm ve güç kutuları, güvertede yakıt tankları ve yönelim iticileri
  {tagBrk(part(g,cyl(R,R,H,72,true),'foilS',0,0,0,HP,0,0),{t:'cyl',r:R,len:H,mk:'foilS'});part(g,cyl(R*.98,R*.98,H,72,true),'dark',0,0,0,HP,0,0);for(const s of [-1,1]){part(g,tor(R*1.004,.02,72,6),'alu',0,0,s*H/2);skirtRivets(g,R,s*(H/2-.03),48)}
    decal(wallAt(g,0,-R,-HP,0),'IUS',.7,.3,0,0,.03);const f=grp(g,0,0,-.05);part(f,new THREE.RingGeometry(.82,R*.97,64),'alu',0,0,0);
    around(10,(c,s,a,i)=>eqBox(wallAt(f,c*R*.96,s*R*.96,a+PI,.15),0,0,.34,.26,.12,i%3?'white':'dark',{lab:i}));
    around(3,(c,s,a,i)=>{part(f,ball(.24,28),'tank',c*.98,s*.98,-.05);part(f,tor(.242,.01,28,5),'ti',c*.98,s*.98,-.05)},PI/6);
    around(4,(c,s)=>nozzlePod(g,c*R*1.03,s*R*1.03,0,.05,0,0,Math.atan2(s,c)+HP),PI/4);thrMark(g,R*.75,R*.75,0);
    mark(g,R,0,.1,'Donanım taşıyıcı bölüm','Equipment support section','İki kademenin de güdüm, güç ve yönelim donanımı buradadır. IUS; TDRS, Galileo, Ulysses ve Chandra’yı Uzay Mekiği’nden ve Titan roketlerinden yollarına çıkardı.','Guidance, power and attitude control for both stages are housed here. The IUS sent TDRS, Galileo, Ulysses and Chandra on their way from the Space Shuttle and Titan rockets.');
    {const t=grp(g,0,0,H/2);part(t,cyl(.75,.8,.18,56,true),'alu',0,0,.09,HP,0,0);part(t,tor(.75,.02,56,6),'ti',0,0,.18);around(24,(c,s)=>part(t,cyl(.012,.012,.04,6),'ti',c*.75,s*.75,.19,HP,0,0));rbAdapter(t,.75)}}
  // SRM-2 motoru halkanın içinden aşağı uzanır; uzayan karbon çıkış konisi
  {part(g,ball(.8,48),'cfrp',0,0,-.45).scale.z=.9;part(g,tor(.805,.02,56,6),'ti',0,0,-.45);const z=-1.15;part(g,cyl(.18,.26,.18,32),'ti',0,0,z,HP,0,0);part(g,bell(.14,.55,.55,56),'nozzle',0,0,z-.05,HP,0,0);for(let k=1;k<5;k++)part(g,tor((.14+.41*(k/5)**.6)*1.015,.01,48,4),'alu',0,0,z-.05-.55*k/5);
    mark(g,0,.45,z-.45,'Uzayan karbon lüle','Extending carbon nozzle','Fırlatmada katlıdır; ayrılınca aşağı kayarak uzar ve verimi artırır.','Stowed at launch, it slides down after separation for better efficiency.')}}

const FLEET8C={
  cz4:['CZ-4 üçüncü kademesi (CZ-4 / 4B / 4C)','Long March 4 third stage (CZ-4 / 4B / 4C)',2.9,1000,g=>cz4(g)],
  ps4:['PSLV dördüncü kademesi (PS4)','PSLV fourth stage (PS4)',2,920,g=>ps4(g)],
  peg:['Pegasus üçüncü kademesi (Orion 38)','Pegasus third stage (Orion 38)',.97,126,g=>peg(g)],
  scout:['Scout dördüncü kademesi (Altair)','Scout fourth stage (Altair)',.48,30,g=>scout(g)],
  ius1:['IUS birinci kademesi (SRM-1)','IUS first stage (SRM-1)',2.3,1115,g=>ius1(g)],
  ius2:['IUS ikinci kademesi (SRM-2)','IUS second stage (SRM-2)',2.9,1005,g=>ius2(g)],
  // Rodnik-S (Strela-3M): Gonets-M'nin askerî eşi, aynı altıgen davul gövde; ~280 kg. Kaynak: russianspaceweb.com "Rodnik". Model gone ile ortak.
  rodn:['Rodnik-S (Strela-3M)','Rodnik-S (Strela-3M)',1.2,280,(g,...a)=>MODEL_BUILD.gone(g,...a)]
};
fleetAdd(FLEET8C);for(const k of ['cz4','ps4','peg','scout','ius1','ius2'])RB_KINDS.add(k);
STAGE_N.unshift([/^CZ-4[A-C]? /,'cz4'],[/PSLV/,'ps4'],[/^PEGASUS/,'peg'],[/^SCOUT/,'scout'],[/^IUS R\/B\(1\)/,'ius1'],[/^IUS R\/B/,'ius2']);
FLEET_N.unshift([/\(RODNIK-S \d+\)/,'rodn']);
// Hesap eski kütlelerle kalır (CZ-4 kademeleri czs ile 3000, katı yakıtlılar solid ile 1000, Rodnik cylsat ile 800 kg).
// Yayımlanmış kuru kütleler yukarıdaki FLEET8C girdilerinde: cz4 1000, ps4 920, peg 126, scout 24–33, ius1 1115, ius2 1005, rodn ~280 kg.
Object.assign(KIND_M,{cz4:3000,ps4:1000,peg:1000,scout:1000,ius1:1000,ius2:1000,rodn:800});

/* ---- İkinci tur: yanlış ortak modele düşen kalabalık kademeler ve Jilin-1 ----
   Breeze-M / Breeze-KM eskiden altı küreli Fregat olarak çiziliyordu; SL-6 R/B(2) (Molniya'nın Blok L'si) ve SL-12 R/B(AUX MOTOR) (Blok DM'nin SOZ itici kutuları)
   tam bir Blok DM olarak çiziliyordu. Hesaptaki kütleler eski tiplerinkinde kalır (aşağıdaki Object.assign). */

/* Breeze-M / Breeze-KM çekirdek kademesi: Ø 2,5 m, boy 2,5–2,65 m, kuru ~1,6 t; ana motor 14D30 oksitleyici tankının içindeki oyukta.
   Breeze-M'nin halka biçimli ek tankı (APT) ayrı nesnedir. Kaynak: GCAT stages "Briz-KM" (2,5 m × 2,5 m, kuru 1700 kg); Khrunichev "Breeze-M" (sekize dek ateşleme). */
function briz(g){const r=1.245,T=1.6;domedShell(g,r,T,'foilS',0,.28,'foilK');skirtRivets(g,r,T/2-.03,56);skirtRivets(g,r,-T/2+.03,56);
  around(4,(c,s,a,i)=>quilt(wallAt(g,c*r,s*r,a,0),0,0,.9,1.3,i%2?'foilS':'foilK',.02,40+i),PI/4);
  // üstte alet bölmesi ve yük adaptörü
  {const z=T/2+.15;tagBrk(part(g,cyl(r,r,.3,72,true),'white',0,0,z,HP,0,0),{t:'cyl',r,len:.3,mk:'white'});part(g,tor(r*1.004,.02,72,6),'alu',0,0,z+.15);const f=grp(g,0,0,z+.15);part(f,new THREE.RingGeometry(.7,r*.99,64),'alu',0,0,-.01);
    around(6,(c,s,a,i)=>eqBox(f,c*.95,s*.95,.3,.22,.14,i%2?'white':'dark',{lab:i+1,rot:a+HP}));part(f,cyl(.62,.7,.2,56,true),'cfrp',0,0,.1,HP,0,0);part(f,tor(.62,.02,56,6),'ti',0,0,.2);rbAdapter(f,.62)}
  // altta oyuğa gömülü ana motor, dört yakıt oturtma iticisi, dört yönelim iticisi öbeği
  {const z=-T/2-.25;part(g,cyl(.5,.62,.22,48,true),'blk',0,0,z+.1,HP,0,0);part(g,cyl(.16,.2,.2,32),'copper',0,0,z+.05,HP,0,0);part(g,bell(.12,.42,.45,48),'nozzle',0,0,z-.05,HP,0,0);for(let k=1;k<4;k++)part(g,tor((.12+.3*(k/4)**.6)*1.02,.01,40,4),'ti',0,0,z-.05-.45*k/4);
    mark(g,0,.42,z-.5,'Oyuğa gömülü ana motor','Recessed main engine','14D30 motoru oksitleyici tankının içindeki oyuğa oturur, kademe bu yüzden kısadır. Bir görevde sekize dek yeniden ateşlenebilir.','The 14D30 engine sits in a cavity inside the oxidiser tank, which keeps the stage short. It can be restarted up to eight times in one mission.');
    around(4,(c,s)=>nozzlePod(g,c*r*1.03,s*r*1.03,-T/2+.15,.06,HP,0,0),PI/4);around(4,(c,s,a)=>{nozzlePod(g,c*r*1.02,s*r*1.02,-T/2+.15,.03,0,0,a+HP);for(const t of [-1,1])part(g,cyl(.012,.03,.06,10,true),'nozzle',c*r*1.02-s*t*.09,s*r*1.02+c*t*.09,-T/2+.15,0,0,a+HP+t*HP)},0);thrMark(g,r*1.05,0,-T/2+.15)}
  const q=inner(g);part(q,ball(1.1,40),'tank',0,0,.35).scale.z=.5;part(q,tor(.85,.3,40,16),'copper',0,0,-.45);inTank(q,0,1,.35)}

/* Blok L: Molniya roketinin dördüncü kademesi (SL-6 R/B(2)); Ø 2,4 m, boy 3,2 m, kuru 0,9–1,16 t; S1.5400 motoru, arka kısım açık kafes.
   Kaynak: GCAT stages "Blok-L" / "Blok-ML" (3,2 m × 2,4 m, kuru 1160 / 999 kg). Boya ve kutu düzeni temsilidir. */
function blkl(g){const r=1.2,T=1.5;domedShell(g,r,T,'olive',.4,.35,'olive');skirtRivets(g,r,.4+T/2-.03,48);for(let k=1;k<3;k++)part(g,tor(r*1.004,.012,72,4),'alu',0,0,.4-T/2+k*T/3);
  around(4,(c,s,a,i)=>eqBox(wallAt(g,c*r,s*r,a,.55),0,0,.4,.32,.14,i%2?'white':'olive',{lab:i+3}),PI/4);
  // önde yük adaptörü
  {const f=grp(g,0,0,.4+T/2+r*.35);part(f,cyl(.55,.75,.3,56,true),'alu',0,0,-.1,HP,0,0);part(f,tor(.55,.02,56,6),'ti',0,0,.05);rbAdapter(f,.55,.05)}
  // arkada açık kafes ve S1.5400 motoru
  {const z0=.4-T/2,z1=z0-1.15;part(g,tor(r,.03,72,6),'alu',0,0,z1);around(12,(c,s,a)=>{const n=a+PI/12;rod(g,[c*r*.98,s*r*.98,z0],[Math.cos(n)*r,Math.sin(n)*r,z1],.025,'alu',8);rod(g,[Math.cos(n)*r*.98,Math.sin(n)*r*.98,z0],[c*r,s*r,z1],.025,'alu',8)});
    part(g,cyl(.2,.24,.3,32),'copper',0,0,z0-.4,HP,0,0);part(g,bell(.12,.42,.75,48),'nozzle',0,0,z0-.55,HP,0,0);for(let k=1;k<4;k++)part(g,tor((.12+.3*(k/4)**.6)*1.02,.01,40,4),'ti',0,0,z0-.55-.75*k/4);
    around(4,(c,s,a,i)=>part(g,ball(.16,20),i%2?'tank':'copper',c*.75,s*.75,z0-.3),PI/4);rbSpheres(g,.53,.53,z0-.3);
    mark(g,0,.42,z0-1.1,'S1.5400 motoru','S1.5400 engine','Park yörüngesinde bir süre süzüldükten sonra ateşlenir ve Molniya uydularını uzun, basık yörüngelerine gönderir.','It is lit after a coast in parking orbit and sends Molniya satellites into their long, elliptical orbits.')}}

/* SOZ: Blok DM'nin iki yakıt oturtma itici kutusundan biri; ana motor çalışınca atılır. Kuru kütle 56 kg (Spaceflight101, "Russian rocket motor explodes in orbit").
   NASA ODQN 24-3: 50'den fazlası yıllar sonra patladı. Ölçüleri yayımlanmadı; kutu, iki küresel tank ve iticiler temsilidir (yaklaşık 1,0 × 0,5 × 0,5 m). */
function soz(g){bodyBox(g,.5,.45,.9,['olive','olive','olive','olive','dark','olive'],0,0,0,.03);for(const s of [-1,1]){part(g,ball(.17,24),'tank',s*.12,.32,.15);part(g,tor(.172,.008,24,5),'ti',s*.12,.32,.15)}
  {const f=face(g,'nz',.5,.45,.9);for(const s of [-1,1])nozzlePod(f,s*.13,0,.08,.05,-HP,0,0);around(4,(c,s)=>part(f,cyl(.012,.012,.08,8),'ti',c*.2,s*.17,.04,HP,0,0),PI/4)}
  {const f=face(g,'px',.5,.45,.9);for(const z of [-.25,.25])part(f,cbox(.12,.1,.08,.01),'ti',z,0,.04);around(3,(c,s)=>nozzlePod(f,c*.25,-.15,.04,.02,0,0,0),0)}
  for(const y of [-.15,.15])tube(g,[[-.12,y+.2,.15],[0,y*.5,.3],[.12,y*.4,.4]],.012,'copper',10);
  mark(g,.25,.1,0,'Yakıt oturtma birimi (SOZ)','Ullage motor unit (SOZ)','Blok DM’nin ana motoru çalışmadan önce yakıtı tank dibine oturtur, sonra atılır. İçinde kalan yakıt yüzünden 50’den fazlası yıllar sonra patladı.','Settles the propellant before the Block DM main engine starts, then is dropped. Leftover propellant made more than 50 of them explode years later.')}

/* Jilin-1 Gaofen 03 (03A / 03D / 3F): 42 kg, yaklaşık 1 m çözünürlüklü itme süpürme kamerası. Kaynak: Gunter's Space Page "Jilin-1 Gaofen 03A" (42 kg, 17 km şerit).
   Gövde ve kanat ölçüleri yayımlanmadı; gövde ~0,5 × 0,5 × 0,8 m ve iki katlanır kanat temsilidir. Öteki Jilin-1 tipleri (Kuanfu, Gaofen 02, video) eski modelde kalır. */
function jl1(g,b){const W=.5,H=.5,D=.8;bodyBox(g,W,H,D,['foilK','foilK','foilK','dark','foilG','foilK'],0,0,0,.03);
  {const f=face(g,'ny',W,H,D);part(f,cyl(.2,.2,.12,40,true),'blk',0,0,.06,HP,0,0);part(f,tor(.2,.012,40,6),'alu',0,0,.12);part(f,disc(.18,32),'lens',0,0,.02);patchAnt(f,.18,.3,.08);
    mark(f,0,0,.12,'Görüntüleme teleskobu','Imaging telescope','Dar teleskop dik aşağı bakar. Jilin-1 filosunda bu 42 kg’lık uydulardan onlarcası yaklaşık 1 m çözünürlükle görüntü alır.','A compact telescope looks straight down. Dozens of these 42 kg satellites in the Jilin-1 fleet take images with about 1 m resolution.')}
  {const f=face(g,'py',W,H,D);quilts(f,1,2,'foilK',.015,61);gnss(f,.12,-.25,.08);ttc(f,-.12,.25,.07)}starTracker(g,.35,-.15,.3,-.25,-.4,0);
  for(const s of [-1,1])longWing(g,s,W/2,.05,0,2,.5,.7,.35);const q=inner(g);battery(grp(q,0,0,.25),.4,3,2);boards(grp(q,0,0,-.2),.4,4)}

const FLEET8D={
  briz:['Breeze-M / Breeze-KM kademesi','Breeze-M / Breeze-KM stage',2.5,1700,g=>briz(g)],
  blkl:['Blok L (Molniya dördüncü kademesi)','Blok L (Molniya fourth stage)',2.4,1000,g=>blkl(g)],
  soz:['Blok DM yakıt oturtma birimi (SOZ)','Block DM ullage motor unit (SOZ)',.6,56,g=>soz(g)],
  jl1:['Jilin-1 Gaofen 03','Jilin-1 Gaofen 03',.55,42,(g,b)=>jl1(g,b)]
};
fleetAdd(FLEET8D);for(const k of ['briz','blkl','soz'])RB_KINDS.add(k);kitFor('opt','jl1');
STAGE_N.unshift([/BREEZE/,'briz'],[/^SL-6 R\/B\(2\)/,'blkl'],[/^SL-12 R\/B\(AUX MOTOR\)/,'soz']);
FLEET_N.unshift([/^JILIN-1 GAOFEN 0?3/,'jl1']);
// Hesap eski kütlelerle kalır: briz freg ile 1000, blkl ve soz dm ile 2400, jl1 micro ile 100 kg. Yayımlanmış değerler FLEET8D girdilerinde.
Object.assign(KIND_M,{briz:1000,blkl:2400,soz:2400,jl1:100});

/* Rokot ikinci kademesi (SL-19 R/B, UR-100N füzesinin ikinci kademesi): Ø 2,5 m, boy 3,9 m, kuru ~2 t; RD-0235 ana motoru ve dört yönlendirme lülesi (RD-0236).
   Kaynak: GCAT stages "UR-100NB" (3,9 m × 2,5 m, kuru 2000 kg, RD-0235). Üstündeki Breeze-KM ayrı nesnedir (briz). Gövde 3,4 m çizilir; adaptör ve motorla toplam ~5 m. */
function rok2(g){const r=1.25,L=3.4;stage(g,r,L,{mk:'white',dome:'white',skirt:'olive',aft:'foilK',er:.3,el:.75,copv:4});
  {const e=grp(g,0,0,-L*.4,0,PI,0);around(4,(c,s)=>{const q=grp(e,c*r*.75,s*r*.75,L*.02);part(q,cyl(.07,.08,.16,20),'copper',0,0,.1,HP,0,0);part(q,bell(.04,.13,.32,32),'nozzle',0,0,.18,-HP,0,0)},PI/4);
    mark(e,r*.53+.08,-r*.53-.08,.45,'Yönlendirme lüleleri','Steering vernier nozzles','Ana motor sabittir; kademeyi dört küçük döner lüle yönlendirir.','The main engine is fixed; four small swivelling nozzles steer the stage.')}
  decal(wallAt(g,0,-r,-HP,.3),'ROKOT',.9,.32,0,0,.03)}
fleetAdd({rok2:['Rokot ikinci kademesi (SL-19)','Rokot second stage (SL-19)',2.5,2000,g=>rok2(g)]});RB_KINDS.add('rok2');STAGE_N.unshift([/^SL-19 R\/B/,'rok2']);
Object.assign(KIND_M,{rok2:1500}); // hesap eski genel kademe (rb) kütlesiyle kalır

/* ---- Göktürk-1 ve Progress MS ----
   GÖKTÜRK-1: Thales Alenia Space/CNES Proteus platformu, ana yüklenici Telespazio; 1060 kg; 4,2 × 2,5 × 1,6 m. Üçer panelli iki güneş kanadı
   Dünya'ya bakmayan yüze sabittir. S bant için iki besleme boynuzu, X bant indirme için iki eksenli yalpa üstünde anten. HiRI teleskobu:
   Korsch düzenli üç aynalı optik, 65 cm açıklık, zarf 1,59 × 0,98 × 2,24 m, açıklık kapağı var (eoPortal "Göktürk-1"). Proteus gövdesi ~1 m küp
   çizilir; teleskop zarfı gövdenin altında, Dünya'ya bakar. Model önceden ortak 'ple' (Pléiades) modelini kullanıyordu. */
function gok1(g){const B=1;bodyBox(g,B,B,B,['rad','rad','foilK','foilK','foilG','foilG'],0,.7,0);
  {const f=face(g,'pz',B,B,B,0,.7,0);quilts(f,2,2,'foilG',.025,31);decal(f,'GÖKTÜRK-1',.7,.18,0,.3,.04);eqBox(f,-.2,-.15,.3,.22,.08,'white',{lab:1});umbil(f,.25,-.2,.08)}
  {const f=face(g,'nz',B,B,B,0,.7,0);quilts(f,2,2,'foilG',.025,32);horn(f,.3,.25,.14);horn(f,-.3,.25,.14)}
  for(const d of ['px','nx'])radiator(face(g,d,B,B,B,0,.7,0),0,0,.88,.88,3,4,.015);
  mark(g,.35,1,.51,'Proteus platformu','Proteus platform','Thales Alenia Space ile CNES’in geliştirdiği gövde; uçuş bilgisayarı, güç ve yönelim donanımı burada.','Bus developed by Thales Alenia Space and CNES; holds the flight computer, power and attitude hardware.');
  // HiRI zarfı: 0,98 (x) × 1,0 (y) kutu + 1,2 m güneşlik; toplam ~2,2 m
  {tagBrk(part(g,cbox(.96,1,1.55,.05),'foilK',0,-.3,0),{t:'box',w:.96,h:1,d:1.55,mk:'foilK'});const f=face(g,'ny',.96,1,1.55,0,-.3,0);const T=grp(f,0,.2,0);
   tagBrk(part(T,cyl(.37,.37,1.2,48,true),'foilK',0,0,.6,HP,0,0),{t:'cyl',r:.37,len:1.2,mk:'foilK'});part(T,cyl(.355,.355,1.2,48,true),'blk',0,0,.605,HP,0,0);for(const z of [.02,.6,1.18])part(T,tor(.375,.012,48,6),'alu',0,0,z);
   part(T,paraboloid(.325,.06,48),'mirror',0,0,.05,HP,0,0);{const c=grp(T,0,.37,1.2,-.35,0,0);part(c,cyl(.38,.38,.03,40),'white',0,0,.37,0,0,0);part(c,cyl(.03,.03,.2,10),'ti',0,0,0,0,0,HP)}
   mark(T,.3,.2,1,'HiRI teleskobu (65 cm açıklık)','HiRI telescope (65 cm aperture)','Korsch düzenli üç aynalı optik; aynalar silisyum karbürden. Önündeki kapak onu parçacıklardan korur.','Korsch-type three-mirror optics with silicon-carbide mirrors. The cover in front shields it from particles.')}
  // X bant: iki eksenli yalpa üstünde anten, teleskop zarfının yan yüzünde
  {const f=face(g,'px',.96,1,1.55,0,-.3,0),y=grp(f,.45,.3,0,0,0,0);part(y,cyl(.06,.07,.12,20),'alu',0,0,.06,HP,0,0);const u=grp(y,0,0,.14,.5,0,0);part(u,cbox(.1,.06,.08,.01),'dark',0,0,0);const h=grp(u,0,0,.05);part(h,cyl(.07,.035,.12,20,true),'gold',0,0,.06,HP,0,0);
   mark(h,0,0,.12,'İki eksenli X bant anteni','Two-axis X-band antenna','Yer istasyonunu izleyerek görüntüleri indirir.','Tracks the ground station to send images down.')}
  {const W=grp(g,0,1.22,0);W.userData.wing=true;for(const s of [-1,1]){for(let i=0;i<3;i++)solarPanel(W,.6,s*(.08+.2+i*.4),0,0,.38,1.55,.02);for(const k of [-.5,.5])rod(g,[s*.45,1.2,k],[s*.9,1.2,k],.012,'cfrp',6)}
   mark(W,.9,.05,.4,'Güneş panelleri (2 × 3 panel)','Solar arrays (two wings of three panels)','Dünya’ya bakmayan yüze sabitlenmiştir; dönmez.','Fixed to the face away from Earth; they do not turn.')}
  for(const s of [-1,1]){const q=starTracker(g,.8,s*.3,.95,-.53,-1.1,s*.4);if(s>0)stMark(q,.08,.232,0)}innards(g,B,B,B,1,{y:.7})}
fleetAdd({gok1:['GÖKTÜRK-1','GÖKTÜRK-1',1.3,1060,g=>gok1(g)],prog:['Progress MS kargo aracı','Progress MS cargo ship',2.2,7100,(g,b,sd,nm,o)=>FLEET.soyuz[4](g,b,sd,nm,o,true)]});
kitFor('opt','gok1');
FLEET_N.unshift([/^GOKTURK[- ]?1/,'gok1'],[/^PROGRESS/,'prog']);
// Yayımlanmış kütleler: gok1 1060, prog ~7280 kg. Hesap, yerine geçtikleri modelin (ple, soyuz) kütlesiyle kalır:
Object.assign(KIND_M,{gok1:1000,prog:7100});

/* Cargo Dragon: Crew Dragon gövdesi; SuperDraco kaçış motoru, pencere, koltuk ve yaşam desteği yok (Wikipedia "SpaceX Dragon 2"). */
fleetAdd({drgc:['Cargo Dragon','Cargo Dragon',4,12500,(g,b,sd,nm,o)=>FLEET.drgn[4](g,b,sd,nm,o,true)]});
FLEET_N.unshift([/CARGO DRAGON|^DRAGON (CRS|C2\d\d)|^CRS-\d+/,'drgc']);
Object.assign(KIND_M,{drgc:12500}); // hesap eski ortak Dragon (drgn) kütlesiyle kalır

/* Aqua: ortak 'eos' gövdesi; tek kanat, açılmış hâlde 4,81 × 16,70 × 8,04 m (eoPortal "Aqua"). Kanat başka uydularla ortak modelde 12,6 m'de kalır. */
fleetAdd({aqua:['Aqua','Aqua',2.6,2934,(g,b,sd,nm,o)=>FLEET.eos[4](g,b,sd,nm,o,true)]});kitFor('wx','aqua');
FLEET_N.unshift([/^AQUA$/,'aqua']);
Object.assign(KIND_M,{aqua:4000}); // hesap eski ortak 'eos' kütlesiyle kalır

/* ---- Kalabalık ama ortak model kullanan dört tip kendi modeline geçer (hesaptaki kütle değişmez) ----
   Guowang (HULIANWANG DIGUI): resmî ölçü yayımlanmadı. Space.skyrocket.de "Hulianwang Digui" ve KeepTrack profilleri: ~3,0 × 1,0 m kutu gövde, iki güneş kanadı,
     açık hâliyle ~10 m. Gövde kalınlığı yayımlanmadı; on uydu bir CZ-5B burnuna üst üste sığdığı için yassı (0,45 m) çizilir.
   ICEYE: eoPortal "ICEYE constellation" ve "ICEYE-X1": fırlatmada 0,7 m yüksek, 0,6 m geniş gövde; X bant SAR anteni açılınca 3,25 × 0,4 m; ilk nesil 85 kg.
   GeeSAT: KeepTrack/Space.skyrocket.de "GeeSAT-1": ~1 m boy, ~0,5 m kesit, iki kanatla ~2 m açıklık, 130 kg.
   Kinéis: FCC başvurusu (SAT-PDR-20191011-00113): gövde 450 × 260 × 240 mm, açık hâli 1,2 m zarf içinde; iki kanatta altı panel (KeepTrack), açıldıktan sonra sabit; CNES: 30 kg. */
function gwdg(g){const W=1,H=.45,D=3;bodyBox(g,W,H,D,['foilG','foilG','foilK','dark','foilK','foilK'],0,0,0,.03);
  {const f=face(g,'ny',W,H,D);for(const k of [-1,0,1]){part(f,cbox(.86,.86,.06,.02),'alu',0,k*.95,.03);part(f,box(.78,.78,.02),'arr',0,k*.95,.07)}
    mark(f,0,.95,.08,'Kullanıcı faz dizili anteni','User phased array','Geniş bant demetlerini yere yöneltir.','Steers broadband beams to the ground.')}
  {const f=face(g,'py',W,H,D);quilts(f,1,3,'foilK',.02,41);gnss(f,.28,1.25,.1);ttc(f,-.28,1.25,.08)}
  for(const d of ['px','nx'])quilts(face(g,d,W,H,D),3,1,'foilG',.015,d==='px'?43:47);
  mark(g,.515,.1,1.1,'Yassı, üst üste dizilen gövde','Flat, stackable body','Yassı gövde sayesinde Uzun Yürüyüş 5B burnuna on uydu üst üste sığar.','The flat body lets ten satellites ride stacked in one Long March 5B fairing.');
  {const f=face(g,'nz',W,H,D);quilts(f,1,1,'foilK',.015,49);hall(f,0,0,.03,.07);mark(f,0,0,.06,'Elektrikli itici','Electric thruster','Görev sonunda uyduyu indirir.','Lowers the satellite at end of life.')}
  quilts(face(g,'pz',W,H,D),1,1,'foilK',.015,53);
  for(const s of [-1,1]){const q=starTracker(g,.6,s*.25,H/2+.02,-1.2,-.45,s*.45);if(s>0)stMark(q,.06,.174,0)}
  for(const s of [-1,1])longWing(g,s,W/2,0,0,3,1.35,2.4,1);innards(g,W,H,D,1,{prop:'elec'})}
function icex(g){const W=.6,H=.6,D=.7;bodyBox(g,W,H,D,['foilK','foilK','cell','dark','foilG','foilG'],0,0,0,.03);
  {const f=face(g,'ny',W,H,D);const q=sarArr(f,0,0,3.25,.4,5,1,.04);mark(q,1,0,.045,'X bant radar anteni (3,25 m)','X-band radar antenna (3.25 m)','Fırlatmadan sonra açılır; bulutun ve gecenin ardını yaklaşık 1 metre ayrıntıyla görür.','Unfolds after launch and sees through cloud and darkness with about 1-metre detail.')}
  {const f=face(g,'py',W,H,D);cellPlate(f,0,-.05,.52,.5,.012);patchAnt(f,.18,.28,.08)}
  for(const d of ['px','nx'])quilts(face(g,d,W,H,D),1,2,'foilK',.015,d==='px'?55:57);quilts(face(g,'nz',W,H,D),1,1,'foilG',.015,59);
  {const q=starTracker(g,.35,.17,H/2,.2,-.4,.4);stMark(q,.035,.1,0)}innards(g,W,H,D,.5)}
function gee1(g){const W=.5,H=.5,D=1;bodyBox(g,W,H,D,['foilK','foilK','foilK','white','foilG','foilG'],0,0,0,.03);
  {const f=face(g,'ny',W,H,D);part(f,cbox(.4,.4,.04,.01),'white',0,.2,.02);for(let i=0;i<7;i++){const a=i*PI/3,r=i?.12:0;part(f,cyl(.045,.045,.02,24),'gold',Math.cos(a)*r,.2+Math.sin(a)*r,.05,HP,0,0)}
    mark(f,.12,.2,.06,'Konum düzeltme anteni','Position-correction antenna','Sürücüsüz araçlara santimetre düzeyinde konum düzeltmesi yayar.','Broadcasts centimetre-level corrections for self-driving cars.');patchAnt(f,0,-.28,.1)}
  {const f=face(g,'py',W,H,D);quilts(f,1,2,'foilK',.015,61);gnss(f,0,.3,.12)}
  for(const d of ['px','nx'])quilts(face(g,d,W,H,D),2,1,'foilG',.012,d==='px'?63:65);
  {const f=face(g,'nz',W,H,D);hall(f,0,0,.02,.045);mark(f,0,0,.04,'Elektrikli itici','Electric thruster','Görev sonunda uyduyu indirir.','Lowers the satellite at end of life.')}
  {const q=starTracker(g,.4,.12,H/2,-.3,-.4,.4);stMark(q,.04,.116,0)}
  for(const s of [-1,1])longWing(g,s,W/2,0,0,1,.5,.8,.6);innards(g,W,H,D,.45,{prop:'elec'})}
function kins(g){const W=.26,H=.24,D=.45;bodyBox(g,W,H,D,['rad','rad','foilK','dark','foilG','foilG'],0,0,0,.03);
  {const f=face(g,'ny',W,H,D);patchAnt(f,0,.08,.12);around(4,(c,s)=>rod(f,[c*.08,s*.08-.08,.01],[c*.34,s*.34-.08,.02],.003,'gold',6),PI/4);
    mark(f,0,.08,.017,'Nesnelerin interneti anteni','IoT antenna','Hayvanlara, teknelere ve sensörlere takılı küçük vericilerin kısa mesajlarını dünyanın her yerinden duyar.','Hears short messages from small beacons on animals, boats and sensors anywhere on Earth.')}
  quilts(face(g,'py',W,H,D),1,2,'foilK',.01,67);for(const d of ['pz','nz'])quilts(face(g,d,W,H,D),1,1,'foilG',.01,d==='pz'?69:71);
  for(const s of [-1,1]){const Q=grp(g,0,.02,0);Q.userData.wing=true;for(let i=0;i<3;i++){const x=s*(W/2+.02+.075+i*.15);part(Q,box(.14,.008,.42),'cfrp',x,0,0);part(Q,box(.13,.004,.4),'cell',x,.005,0);part(Q,cyl(.006,.006,.38,8),'ti',x-s*.0725,0,0,HP,0,0)}
    if(s>0)mark(Q,W/2+.02+.075+.15,.007,.1,'Sabit güneş kanatları (6 panel)','Fixed solar wings (6 panels)','Ayrıldıktan yarım saat kadar sonra bir kez açılır, sonra yerinde kalır.','Unfold once, about half an hour after separation, and then stay fixed.')}
  {const q=starTracker(g,.25,.07,H/2,-.12,-.4,.4);stMark(q,.025,.0725,0)}innards(g,W,H,D,.22,{prop:'none'})}
fleetAdd({gwdg:['Guowang (Çin uydu interneti)','Guowang (China SatNet)',1.5,750,g=>gwdg(g)],icex:['ICEYE radar mikro uydusu','ICEYE radar microsatellite',.7,85,g=>icex(g)],
  gee1:['GeeSAT (Geely konumlama uydusu)','GeeSAT (Geely positioning satellite)',.8,130,g=>gee1(g)],kins:['Kinéis IoT nano uydusu','Kinéis IoT nanosatellite',.45,30,g=>kins(g)]});

FLEET_N.unshift([/^HULIANWANG DIGUI/,'gwdg'],[/^ICEYE/,'icex'],[/^GEESAT/,'gee1'],[/^KINEIS/,'kins']);
// Hesap eski kütlelerle kalır: gwdg qian ile, icex icey ile, gee1 gees ile, kins hawk ile. Yayımlanmış ya da tahmini kütleler FLEET girdilerinde.
Object.assign(KIND_M,{gwdg:KIND_M.qian,icex:KIND_M.icey,gee1:KIND_M.gees,kins:KIND_M.hawk});

/* ---- Sıradaki kalabalık ortak-model grupları: StriX, CentiSpace, Unseenlabs BRO (hesaptaki kütle değişmez) ----
   StriX: Synspective uydu sayfası (synspective.com/satellite/satellite-strix): 100 kg sınıfı; anten açılmadan 0,8 × 1,0 × 0,8 m, açılınca 5,0 × 1,0 × 0,8 m;
     anten yedi bağımsız panelli paralel plakalı yarık dizisi. eoPortal "Synspective": anten 4,9 × 0,7 m.
   CentiSpace-1: KeepTrack profilleri (ör. S10, 62579): ~1 m boy, ~0,5 m kesit, iki güneş kanadıyla ~2 m açıklık, 160 kg; L bandında konum iyileştirme yayını.
   BRO (Unseenlabs): Space.skyrocket.de "BRO 1…11" ve KeepTrack: GomSpace 6U küp uydu, 0,3 m boy, ~10 kg, itici yok. 6U zarfı CubeSat tasarım belgesinden: 100 × 226 × 366 mm. */
function strx(g){const W=.8,H=.9,D=.7;bodyBox(g,W,H,D,['foilK','foilK','cell','dark','foilG','foilG'],0,.05,0,.03);
  {const f=face(g,'ny',W,H,D);const q=sarArr(f,0,0,4.9,.7,7,1,.05);mark(q,1.4,0,.055,'Yarık dizili radar anteni (7 panel)','Slot-array radar antenna (7 panels)','Yedi panel açılınca yaklaşık 5 m olur; bulutun ve gecenin ardını görür.','Seven panels unfold to about 5 m; the radar sees through cloud and at night.')}
  {const f=face(g,'py',W,H,D);cellPlate(f,0,-.04,.72,.56,.012);patchAnt(f,.25,.29,.09);gnss(f,-.25,.29,.1)}
  for(const d of ['px','nx'])quilts(face(g,d,W,H,D),1,2,'foilK',.015,d==='px'?73:75);quilts(face(g,'nz',W,H,D),1,2,'foilG',.015,77);
  {const q=starTracker(g,.4,.2,H/2+.05,.18,-.4,.4);stMark(q,.04,.116,0)}innards(g,W,H,D,.55,{y:.05})}
function cnsp(g){const W=.5,H=.5,D=1;bodyBox(g,W,H,D,['foilG','foilG','foilK','white','foilK','foilK'],0,0,0,.03);
  {const f=face(g,'ny',W,H,D);part(f,cyl(.14,.16,.04,32),'alu',0,.15,.02,HP,0,0);part(f,cyl(.1,.12,.22,32),'white',0,.15,.15,HP,0,0);part(f,cyl(.12,.1,.03,32),'white',0,.15,.275,HP,0,0);
    mark(f,0,.15,.29,'Seyir iyileştirme anteni','Navigation augmentation antenna','GPS ve BeiDou alıcılarının konumunu daha çabuk ve daha kesin bulmasına yarayan ek seyir sinyalleri yayar.','Broadcasts extra navigation signals that help GPS and BeiDou receivers fix their position faster and more precisely.');
    patchAnt(f,.13,-.3,.1);patchAnt(f,-.13,-.3,.1)}
  {const f=face(g,'py',W,H,D);quilts(f,1,2,'foilK',.015,79);gnss(f,0,.32,.12)}
  for(const d of ['px','nx'])quilts(face(g,d,W,H,D),2,1,'foilG',.012,d==='px'?81:83);
  {const q=starTracker(g,.4,-.12,H/2,-.3,-.4,-.4);stMark(q,.04,.116,0)}
  for(const s of [-1,1])longWing(g,s,W/2,0,0,1,.5,.85,.6);innards(g,W,H,D,.45)}
function bro6(g){const W=.226,H=.1,D=.366;bodyBox(g,W,H,D,['cell','cell','cell','alu','foilK','foilK'],0,0,0,.04);
  {const f=face(g,'ny',W,H,D);part(f,cbox(.2,.2,.012,.004),'pcb',0,.06,.006);for(const i of [-1,1])for(const j of [-1,1])part(f,box(.07,.07,.006),'gold',i*.05,.06+j*.05,.015);
    mark(f,.05,.11,.018,'Radyo sinyali algılayıcı antenleri','Radio-signal sensing antennas','Gemilerin yaydığı radyo sinyallerini dinleyerek yerlerini belirler; verici kapalı “karanlık” gemileri de bulur.','Listens to the radio signals ships give off to find where they are, including “dark” ships with their transponders off.');
    patchAnt(f,0,-.11,.06)}
  for(const d of ['pz','nz'])quilts(face(g,d,W,H,D),1,1,'foilK',.008,d==='pz'?85:87);
  {const f=face(g,'pz',W,H,D);around(2,(c,s)=>rod(f,[c*.06,0,.005],[c*.17,0,.005],.002,'ti',6))}innards(g,W,H,D,.2,{prop:'none'})}
fleetAdd({strx:['StriX radar mikro uydusu','StriX radar microsatellite',.8,100,g=>strx(g)],cnsp:['CentiSpace (seyir iyileştirme uydusu)','CentiSpace (navigation augmentation satellite)',.8,160,g=>cnsp(g)],
  bro6:['Unseenlabs BRO (gemi izleyen 6U küp uydu)','Unseenlabs BRO (ship-tracking 6U CubeSat)',.3,10,g=>bro6(g)]});
FLEET_N.unshift([/^STRIX/,'strx'],[/^CENTISPACE/,'cnsp'],[/^BRO-/,'bro6']);
// Hesap eski kütlelerle kalır: strx icey ile, cnsp gees ile, bro6 hawk ile. Yayımlanmış kütleler FLEET girdilerinde.
Object.assign(KIND_M,{strx:KIND_M.icey,cnsp:KIND_M.gees,bro6:KIND_M.hawk});

/* ---- Sıradaki ortak-model grupları: Yaogan-30, QPS-SAR, Capella Acadia, Pelican (hesaptaki kütle değişmez) ----
   Yaogan-30 (CX-5, üçlü fırlatılır): resmî ölçü yok. Space.skyrocket.de "Yaogan 30-01": ÇBA Küçük Uydu Merkezi, iki açılır güneş paneli; görevi açıklanmadı
     (sinyal istihbaratı olduğu düşünülüyor). KeepTrack profilleri (ör. 48860): 0,5 m kutu gövde, açık hâli 1 m, 500 kg (izleyici değeri, doğrulanmadı).
   QPS-SAR: iQPS ürün sayfası ve eoPortal "QPS-SAR": 3,6 m X bant çanak anten, toplu hâli 0,8 m çap × 0,15 m; gövdeye yapışık güneş hücreleri; elektrikli itici;
     yaklaşık 100 kg. Gövde ölçüsü yayımlanmadı: toplu çanağın oturduğu 0,7 m kare taban çizilir.
   Capella Acadia: Capella Space ("Acadia first light") ve eoPortal "Capella X-SAR": 3,5 m örgü yansıtıcı, Acadia 197 kg altında; arXiv 2406.08342:
     güneş panelleri, radar beslemesini taşıyan 3 m katlanır kol ve 3,5 m örgü yansıtıcı. KeepTrack: gövde boyu 0,5 m, kalkış kütlesi 180 kg.
   Pelican (Planet): Space.skyrocket.de "Pelican": gövde ~0,56 × 0,56 × 0,40 m, iki güneş paneli (~600 W), Hall iticiler, ~200 kg;
     KeepTrack "Pelican" gövdesi: açıklık 3,0 m. Planet destek sayfası: 300 × 120 × 80 cm (açık hâli; teleskopla 1,2 m yükseklik). */
function y30(g){const W=.5,H=.5,D=.5;bodyBox(g,W,H,D,['foilG','foilG','foilK','dark','foilK','foilK'],0,0,0,.03);
  {const f=face(g,'ny',W,H,D);for(const i of [-1,1])for(const j of [-1,1])patchAnt(f,i*.11,j*.11,.13);
    mark(f,.11,.11,.022,'Sinyal alıcı antenler','Signal-receiving antennas','Görevi resmî olarak açıklanmadı; gemilerin radyo yayınlarını dinlediği düşünülüyor. Üçü birlikte uçar.','Its role has not been officially stated; it is thought to listen for the radio emissions of ships. Three fly together.')}
  {const f=face(g,'py',W,H,D);quilts(f,1,2,'foilK',.015,89);gnss(f,.15,.15,.1);ttc(f,-.15,-.15,.08)}
  for(const d of ['pz','nz'])quilts(face(g,d,W,H,D),1,1,'foilK',.012,d==='pz'?91:93);
  for(const s of [-1,1]){const Q=grp(g,0,.05,0);Q.userData.wing=true;const x=s*(W/2+.005+.1225);part(Q,box(.245,.01,.45),'cfrp',x,0,0);part(Q,box(.235,.004,.43),'cell',x,.007,0);part(Q,cyl(.007,.007,.4,8),'ti',s*(W/2+.006),0,0,HP,0,0);
    if(s>0)mark(Q,x,.009,.1,'İki sabit güneş paneli','Two fixed solar panels','Ayrıldıktan sonra bir kez açılır; açık hâli yaklaşık 1 metredir.','Unfold once after separation; open, they span about 1 metre.')}
  {const q=starTracker(g,.4,.12,H/2,-.15,-.4,.4);stMark(q,.04,.116,0)}innards(g,W,H,D,.45)}
function qpss(g){const W=.7,H=.5,D=.7;bodyBox(g,W,H,D,['cell','cell','cell','dark','cell','foilK'],0,0,0,.03);
  {const f=face(g,'py',W,H,D);cellPlate(f,0,-.04,.6,.54,.012);gnss(f,.26,.29,.08);
    mark(f,-.1,-.1,.013,'Gövdeye yapışık güneş hücreleri','Body-mounted solar cells','Açılan güneş kanadı yok; gövdenin dış yüzleri güneş hücreleriyle kaplıdır.','No solar wings unfold: the outer faces of the body are covered in solar cells.')}
  for(const d of ['px','nx','pz'])cellPlate(face(g,d,W,H,D),0,0,.6,.4,.01);
  {const f=face(g,'nz',W,H,D);quilts(f,1,1,'foilK',.012,95);hall(f,0,0,.02,.05);mark(f,0,0,.04,'Elektrikli itici','Electric thruster','Yörüngeyi korur, görev sonunda uyduyu indirir.','Keeps the orbit and lowers the satellite at end of life.')}
  {const d=grp(g,0,-H/2-.2,0,PI,0,0);umbrella(d,1.8,.45,18,1.55);
    mark(d,1,.12,0,'Açılır çanak anten (3,6 m)','Deployable dish antenna (3.6 m)','Fırlatmada 0,8 metrelik bir tepsiye katlanır, yörüngede yaylarla 3,6 metreye açılır; ağırlığı yaklaşık 10 kg.','Folds into a 0.8-metre tray for launch and springs open to 3.6 metres in orbit; it weighs about 10 kg.');
    mark(d,0,1.55,0,'Radar beslemesi','Radar feed','X bant darbe yollar, yankısını dinler; bulut ve gece engel olmaz.','Sends X-band pulses and listens for the echo; cloud and night are no obstacle.')}
  {const q=starTracker(g,.5,.2,H/2,-.2,-.4,.4);stMark(q,.05,.145,0)}innards(g,W,H,D,.6,{prop:'elec'})}
function capl(g){const W=.5,H=.45,D=.55;bodyBox(g,W,H,D,['rad','rad','foilK','dark','foilG','foilG'],0,0,0,.03);
  {const f=face(g,'py',W,H,D);quilts(f,1,2,'foilK',.015,97);patchAnt(f,.14,.18,.09);gnss(f,-.14,.18,.09)}
  for(const d of ['pz','nz'])quilts(face(g,d,W,H,D),1,1,'foilG',.012,d==='pz'?99:101);
  {const d=grp(g,0,-H/2-.19,0,PI,0,0);umbrella(d,1.75,.32,18,2.9);
    mark(d,1,.08,0,'Örgü yansıtıcı (3,5 m)','Mesh reflector (3.5 m)','İnce tel örgüden; fırlatmada katlanır, yörüngede 3,5 metreye açılır.','Made of fine wire mesh; folded for launch and opened to 3.5 metres in orbit.');
    mark(d,0,1.6,0,'Beslemeyi taşıyan 3 m kol','3 m boom carrying the feed','Katlanır kol radar beslemesini çanağın odağına taşır; radar bulutun ve gecenin ardını görür.','The folding boom holds the radar feed at the dish’s focus; the radar sees through cloud and at night.')}
  for(const s of [-1,1])longWing(g,s,W/2,.05,0,1,.75,.55,.6);
  {const q=starTracker(g,.4,.12,H/2,-.18,-.4,.4);stMark(q,.04,.116,0)}innards(g,W,H,D,.45)}
function pelc(g){const W=.56,H=.4,D=.56;bodyBox(g,W,H,D,['rad','rad','foilK','dark','foilS','foilS'],0,0,0,.03);
  {const f=face(g,'ny',W,H,D);const T=scope(f,0,0,.22,.8,'foilK');scopeMark(T,.22,.8,'Yaklaşık 30 cm ayrıntıyla görüntü alır; çekim isteğinden dakikalar sonra görüntü iner.','Takes images with about 30 cm detail; pictures come down minutes after they are requested.')}
  {const f=face(g,'py',W,H,D);quilts(f,1,1,'foilK',.015,103);gnss(f,.18,.18,.09);ttc(f,-.18,.18,.08)}
  {const f=face(g,'nz',W,H,D);quilts(f,1,1,'foilS',.012,105);hall(f,0,0,.02,.05);mark(f,0,0,.04,'Hall etkili itici','Hall-effect thruster','Alçak yörüngede sürtünmeyi dengeler ve görev sonunda uyduyu indirir.','Makes up for drag in its low orbit and lowers the satellite at end of life.')}
  quilts(face(g,'pz',W,H,D),1,1,'foilS',.012,107);
  for(const s of [-1,1])longWing(g,s,W/2,0,0,2,.48,.8,.6);
  {const q=starTracker(g,.4,.14,H/2,-.16,-.4,.4);stMark(q,.04,.116,0)}innards(g,W,H,D,.5,{prop:'elec'})}
fleetAdd({y30:['Yaogan-30 (üçlü uydu)','Yaogan-30 (triplet satellite)',.5,500,g=>y30(g)],qpss:['QPS-SAR radar uydusu','QPS-SAR radar satellite',.7,100,g=>qpss(g)],
  capl:['Capella Acadia radar uydusu','Capella Acadia radar satellite',.6,180,g=>capl(g)],pelc:['Pelican yüksek çözünürlüklü gözlem uydusu','Pelican high-resolution imaging satellite',.6,200,g=>pelc(g)]});
FLEET_N.unshift([/^YAOGAN-30 \d/,'y30'],[/^QPS-SAR-\d/,'qpss'],[/^CAPELLA-\d/,'capl'],[/^PELICAN-\d/,'pelc']);
// Hesap eski kütlelerle kalır: y30 yao ile, qpss ve capl umb ile, pelc skys ile. Yayımlanmış ya da izleyici kütleleri FLEET girdilerinde.
Object.assign(KIND_M,{y30:KIND_M.yao,qpss:KIND_M.umb,capl:KIND_M.umb,pelc:KIND_M.skys});
/* ---- Sıradaki ortak-model grupları: TEVEL2, Sateliot, HERMES Pathfinder (hesaptaki kütle değişmez) ----
   TEVEL2: Tel Aviv Üniversitesi Yeni Uzay Merkezi (space.tau.ac.il/Tevel2): lise öğrencilerinin yaptığı dokuz 1U küp uydu, 10 × 10 × 11,3 cm;
     Soreq Nükleer Araştırma Merkezi'nin radyasyon ölçeri ve amatör telsiz FM aktarıcısı (145,970 MHz çıkış, 436,400 MHz iniş). Kütle yayımlanmadı (1U ~1,3 kg).
   Sateliot: Satnews (2 Eki 2026, "Sateliot launches five Alén Space-built CubeSats"): 6U, 20 × 10 × 35 cm, 10 kg; Space.skyrocket.de "Sateliot 1, ..., 4":
     Alén Space yapımı 6U, güneş hücreleri ve batarya, 7,4 kg. 5G (NB-IoT) cihazlara doğrudan bağlanır. Açılır panel ya da anten ölçüsü yayımlanmadı: gövde çizilir.
   HERMES Pathfinder: Fiore vd., arXiv 2409.00989: 3U (10 × 10 × 30 cm gövde), açılır güneş panelleri; üst birimde X ve gama ışını dedektörü,
     yüzleri beyaz boyalı, hücresiz; UHF/VHF anten alt yüzde (−Z), S bant yama antenleri +Y, GPS ve Iridium antenleri +X alt birimde. Space.skyrocket.de "HERMES-SP": 5 kg.
     Panel ölçüsü yayımlanmadı: kanat başına iki 3U panel çizilir. HERMES-01 (HRM-01) ayrı bir uydudur, ortak modelde kalır. */
function cubeFrame(g,X,Y,Z,nU){for(const a of [-1,1])for(const e of [-1,1])part(g,cbox(.009,.009,Z*1.03,.001),'alu',a*X/2,e*Y/2,0);
  for(let k=0;k<=nU;k++){const z=(k/nU-.5)*Z;for(const a of [-1,1]){part(g,box(X,.004,.004),'alu',0,a*Y/2,z);part(g,box(.004,Y,.004),'alu',a*X/2,0,z)}}}
function tapeAnts(f,r,L,mk='gold'){around(4,(c,s,a,i)=>rod(f,[c*r,s*r,.004],[c*(r+(i%2?L*.35:L)),s*(r+(i%2?L*.35:L)),.012],.0013,mk,5),PI/4);const d=(r+L*.5)*Math.SQRT1_2;return [d,d,.008]} // uzun şeritlerden birinin ortası (etiket yeri)
function tev2(g){const X=.1,Y=.1,Z=.113;bodyBox(g,X,Y,Z,['cell','cell','cell','cell','pcb','pcb'],0,0,0,.04);cubeFrame(g,X,Y,Z,1);
  mark(g,X/2+.002,0,0,'Gövdeye yapışık güneş hücreleri','Body-mounted solar cells','Açılan güneş kanadı yok; gövdenin dış yüzleri güneş hücreleriyle kaplıdır.','No solar wings unfold: the outer faces of the body are covered in solar cells.');
  {const f=grp(g,0,0,Z/2);part(f,box(.09,.09,.004),'pcb',0,0,.002);mark(f,...tapeAnts(f,.04,.48),'Şerit antenler (UHF/VHF)','Tape antennas (UHF/VHF)','Şerit metre gibi sarılı fırlatılır, yörüngede kendiliğinden açılır.','Launched coiled like a tape measure; they spring out in orbit.')}
  {const f=grp(g,0,0,-Z/2,0,PI,0);part(f,box(.09,.09,.004),'pcb',0,0,.002);part(f,cbox(.03,.03,.008,.002),'alu',0,0,.008);part(f,box(.016,.016,.002),'blk',0,0,.013);sunSen(f,.03,.03,.012);
    mark(f,0,0,.014,'Radyasyon ölçeri','Radiation sensor','Soreq Nükleer Araştırma Merkezi yaptı; yörüngede elektroniği bozan yüksek enerjili parçacıkları sayar. Dokuz uyduyu dokuz okulun öğrencileri kurdu.','Built by the Soreq Nuclear Research Center; counts the high-energy particles that upset electronics in orbit. Students from nine schools built the nine satellites.')}
  const q=inner(g);for(let i=0;i<5;i++)part(q,box(.085,.085,.002),'pcb',0,0,-.04+i*.018);battery(grp(q,0,0,.03),.2,2,2)}
function stl6(g){const X=.2,Y=.1,Z=.35;bodyBox(g,X,Y,Z,['cell','cell','cell','alu','pcb','pcb'],0,0,0,.04);cubeFrame(g,X,Y,Z,3);
  mark(g,X/2+.002,0,.06,'Güneş hücreleri','Solar cells','Güç güneş hücreleri ve bataryadan gelir; gövde 20 × 10 × 35 cm.','Power comes from solar cells and batteries; the body measures 20 × 10 × 35 cm.');
  {const f=face(g,'ny',X,Y,Z);for(let i=0;i<2;i++)for(let j=0;j<3;j++)patchAnt(f,(i-.5)*.09,(j-1)*.1,.07);
    mark(f,.045,0,.012,'5G IoT anteni','5G IoT antenna','Yerdeki sıradan 5G (NB-IoT) cihazlarını doğrudan uyduya bağlar; mesajlar sonraki yer istasyonuna taşınır.','Links ordinary 5G (NB-IoT) devices on the ground straight to the satellite; messages are carried on to the next ground station.')}
  {const f=grp(g,0,0,-Z/2,0,PI,0);part(f,box(.19,.09,.004),'pcb',0,0,.002);mark(f,...tapeAnts(f,.05,.3),'Şerit antenler (UHF/VHF)','Tape antennas (UHF/VHF)','Şerit metre gibi sarılı fırlatılır, yörüngede kendiliğinden açılır.','Launched coiled like a tape measure; they spring out in orbit.')}
  {const f=grp(g,0,0,Z/2);part(f,box(.19,.09,.004),'pcb',0,0,.002);sunSen(f,.06,0,.014);gnss(f,-.05,0,.05)}
  const q=inner(g);for(let i=0;i<9;i++)part(q,box(.18,.085,.002),'pcb',0,0,-.15+i*.03);battery(grp(q,0,0,.13),.3,3,2)}
function hrm3(g){const X=.1,Y=.1,Z=.34;bodyBox(g,X,Y,Z,['cell','cell','cell','cell','white','pcb'],0,0,0,.04);cubeFrame(g,X,Y,Z,3);
  for(const [x,y,w,h] of [[X/2,0,.002,Y],[-X/2,0,.002,Y],[0,Y/2,X,.002],[0,-Y/2,X,.002]])part(g,box(w+.001,h+.001,Z/3-.004),'white',x,y,Z/3); // üst birim: hücresiz, beyaz boya
  {const f=grp(g,0,0,Z/2);part(f,box(.09,.09,.004),'white',0,0,.002);for(let i=0;i<5;i++)for(let j=0;j<4;j++)part(f,box(.014,.017,.003),'blk',(i-2)*.016,(j-1.5)*.019,.005);
    mark(f,0,0,.008,'X ve gama ışını dedektörü','X-ray and gamma-ray detector','Silisyum sürüklenme dedektörleri sintilatör kristallerini okur; gama ışını patlamalarını mikrosaniyeden kısa sürede zamanlar. Altı uydu birlikte kaynağın yerini bulur.','Silicon drift detectors read out scintillator crystals and time gamma-ray bursts to better than a microsecond. Six satellites together find where a burst came from.')}
  {const f=face(g,'py',X,Y,Z);patchAnt(f,0,0,.06);patchAnt(f,0,-.1,.06)}
  {const f=grp(g,0,0,-Z/2,0,PI,0);part(f,box(.09,.09,.004),'pcb',0,0,.002);mark(f,...tapeAnts(f,.04,.4),'Şerit antenler (UHF/VHF)','Tape antennas (UHF/VHF)','Şerit metre gibi sarılı fırlatılır, yörüngede kendiliğinden açılır.','Launched coiled like a tape measure; they spring out in orbit.')}
  for(const s of [-1,1]){const W=grp(g,s*.052,.05,0);W.userData.wing=true;for(let i=0;i<2;i++){solarPanel(W,.06,s*(.053+i*.102),0,0,.1,.32,.002,'pcb');for(const z of [-.12,.12])part(W,cyl(.0025,.0025,.02,10),'ti',s*(.001+i*.102),0,z,HP,0,0)}
    if(s>0)mark(W,.16,.002,.05,'Açılır güneş panelleri','Deployable solar panels','Fırlatmada gövdenin yanına katlıdır; ayrıldıktan sonra yaylarla açılır.','Folded against the sides for launch; springs open them after release.')}
  const q=inner(g);for(let i=0;i<10;i++)part(q,box(.085,.085,.002),'pcb',0,0,-.16+i*.02);part(q,cbox(.085,.085,.08,.004),'white',0,0,.12);battery(grp(q,0,0,.04),.2,2,2)}
fleetAdd({tev2:['TEVEL2 (öğrenci yapımı 1U küp uydu)','TEVEL2 (student-built 1U CubeSat)',.11,1.3,g=>tev2(g)],stl6:['Sateliot (5G IoT için 6U küp uydu)','Sateliot (5G IoT 6U CubeSat)',.35,10,g=>stl6(g)],
  hrm3:['HERMES Pathfinder (gama ışını patlaması avcısı 3U küp uydu)','HERMES Pathfinder (gamma-ray burst 3U CubeSat)',.34,5,g=>hrm3(g)]});
FLEET_N.unshift([/^TEVEL2-\d$/,'tev2'],[/^SATELIOT_\d+$/,'stl6'],[/^HERMES-[1-6]$/,'hrm3']);
// Hesap eski kütlelerle kalır: tev2 ve stl6 cube ile, hrm3 micro ile. Yayımlanmış ya da tahmini kütleler FLEET girdilerinde.
Object.assign(KIND_M,{tev2:KIND_M.cube,stl6:KIND_M.cube,hrm3:KIND_M.micro});
/* ---- Yayımlanmış kütleler: yalnız Risk adımındaki "Yayımlanmış kütle ve boyutları kullan" açıkken (S.env.pubm, conj.js massOf) ----
   Kapalıyken hesap yukarıdaki eski KIND_M değerleriyle kalır. Yalnız kaynağı olan tipler; tahmin olanlar (sdtc, gwdg, rodn) ve genel tipler (eo, com, cube…) eski değerde.
   Ayrıntılı kaynaklar yukarıdaki model açıklamalarında; burada kısaca: */
const PUB_M={
  slk1:260,   // Starlink V1.0: eoPortal "Starlink"
  slk15:303,  // Starlink V1.5: J. McDowell, planet4589.org/sci/starsim
  tk5a:3500,  // TÜRKSAT 5A fırlatma kütlesi: Airbus "Türksat 5A" basın bülteni (2021)
  sen2:1140,  // Sentinel-2: ESA Sentinel-2 görev sayfası
  lnd8:2670,  // Landsat 8 / 9: NASA (L8 2623, L9 2711 kg; ortalama)
  gpsr:2032,  // GPS IIR / IIR-M fırlatma: Gunter's Space Page "GPS-2R"
  gps3:4000,  // GPS III fırlatma 3681–4400 kg: Wikipedia "GPS Block III", Gunter's "GPS-3" (aralığın ortası)
  glok:935,   // GLONASS-K1: Wikipedia "GLONASS-K"; russianspaceweb.com "Uragan-K"
  glk2:1645,  // GLONASS-K2: Gunter's Space Page "Uragan-K2"
  gok1:1060,  // GÖKTÜRK-1: eoPortal "Göktürk-1"
  aqua:2934,  // Aqua fırlatma: NASA Aqua görev sayfası
  icex:85,    // ICEYE ilk nesil: eoPortal "ICEYE-X1"
  jl1:42,     // Jilin-1 Gaofen 03: Gunter's Space Page "Jilin-1 Gaofen 03A"
  cnsp:160,   // CentiSpace-1: KeepTrack profilleri
  bro6:10,    // Unseenlabs BRO (6U): Space.skyrocket.de "BRO 1…11"
  stl6:10,hrm3:5, // Sateliot: Satnews (2026); HERMES Pathfinder: Space.skyrocket.de "HERMES-SP" (TEVEL2 kütlesi yayımlanmadı, eski kütlede)
  qpss:100,capl:180,pelc:200, // QPS-SAR, Capella Acadia, Pelican: kaynaklar yukarıdaki model açıklamalarında (Yaogan-30 doğrulanmadı, eski kütlede)
  // Roket kademeleri, kuru kütle (GCAT stages, J. McDowell)
  cz4:1000,ps4:920,peg:126,scout:30,ius1:1115,ius2:1005,briz:1700,blkl:1000,rok2:2000,
  soz:56      // Blok DM SOZ: Spaceflight101 "Russian rocket motor explodes in orbit"
};
/* Çevrimdışı örnek listesi (domain.js CAT) katalog adlarıyla yazılmadığı için tip tanınmıyordu: "Hubble" Hubble Network mikro uydusu (100 kg),
   İMECE ve Göktürk rastgele 'micro' / 'eo' sayılıyordu. Örnek nesne katalog yazımına çevrilir; "R/B" adlı örnekler (CAT'te 'd') roket gövdesi sayılır. */
const PUB_N={'Hubble':'HST','İMECE':'IMECE','Göktürk-1':'GOKTURK 1','Göktürk-2':'GOKTURK 2','Iridium NEXT':'IRIDIUM 106','NOAA-20':'NOAA 20'};
function pubMass(ob){let o=ob;if(!ob.id&&!ob.kind){const n=PUB_N[ob.n]||ob.n||'';o={...ob,n,cls:ob.cls==='d'&&/R\/B/.test(n)?'p':ob.cls}}
  const k=o.cls!=='d'&&!o.kind?otherKind(o):'';return PUB_M[k]??KIND_M[k]??CLS_M[o.cls]??500}
/* ---- Üçüncü tur: yörüngede en sık görülen kademelerin ölçüleri ----
   Eski çizimler ortak stage() kalıbından geliyordu; kısa ve geniş kademelerde kubbe, adaptör ve lüle boyu fazla uzatıyordu.
   Hesaptaki kütleler (KIND_M) ve tip eşleştirmesi değişmez; yalnız görünüm. Eksenler stage() ile aynı: +Z yük tarafı, −Z motor. */
// Açık etek (içi karanlık): z0 üst kenar, h boy, r1 alt yarıçap
function rbSkirt(g,r,z0,h,mk,r1=r){part(g,cyl(r,r1,h,72,true),mk,0,0,z0-h/2,HP,0,0);part(g,cyl(r*.98,r1*.98,h,72,true),'blk',0,0,z0-h/2,HP,0,0);part(g,tor(r1*1.003,r*.012,72,6),'alu',0,0,z0-h)}
// Üst güverte: alet kutuları halkası ve yük adaptörü (rbAdapter etiketi); z güverte yüksekliği, a adaptör yarıçapı
function rbDeck(g,r,z,a,n=6){const f=grp(g,0,0,z);part(f,new THREE.RingGeometry(a*1.05,r*.99,72),'alu',0,0,-.01);around(n,(c,s,q,i)=>eqBox(f,c*(a+r)*.52,s*(a+r)*.52,Math.min(.4,r*.24),Math.min(.3,r*.17),.12,i%2?'white':'dark',{lab:i+1,rot:q+HP}));
  part(f,cyl(a,a*1.1,.2,56,true),'cfrp',0,0,.1,HP,0,0);part(f,tor(a,.02,56,6),'ti',0,0,.2);rbAdapter(f,a,.2);return f}
const rbTanks=(g,x,y,z)=>mark(g,x,y,z,'Yakıt ve oksitleyici tankları','Propellant tanks','Görev sonunda boşaltılmazsa yıllar sonra patlayabilir; bu yüzden pasifleştirme gerekir.','Can explode years later if not emptied at end of mission, which is why passivation matters.');

/* Kosmos-3M ikinci kademesi (SL-8 R/B): Ø 2,4 m, boy 6,0 m, kuru 1435 kg; tek 11D49 motoru, iki ateşleme (350 + 350 s), türbin egzozuyla çalışan yön lüleleri.
   Kaynak: GCAT stages "S3M" (6,0 m × 2,40 m, kuru 1435 kg); Wikipedia "Kosmos-3M" (11D49, 157 kN, 350 + 350 s).
   Eski çizimde gövdenin dışında dört yan tank vardı (yayımlanmış bir kaynağı yok) ve boy 6,9 m, çap 2,8 m çıkıyordu. */
function rbSl8(g){const r=1.2,T=3.9,z=.75,zt=z+T/2,zb=z-T/2;domedShell(g,r,T,'whip',z,.3,'olive');for(let k=1;k<4;k++)part(g,tor(r*1.004,.012,72,4),'alu',0,0,zb+k*T/4);skirtRivets(g,r,zt-.03);skirtRivets(g,r,zb+.03);
  part(g,cbox(.18,.1,T*.86,.02),'white',0,r+.04,z);for(let k=0;k<7;k++)part(g,box(.22,.03,.05),'alu',0,r+.01,zb+.3+k*(T-.6)/6);
  rbSkirt(g,r,zt+.45,.45,'olive');rbDeck(g,r,zt+.45,.5);
  rbSkirt(g,r,zb,.55,'olive',r*.96);around(4,(c,s,a,i)=>eqBox(wallAt(g,c*r*.98,s*r*.98,a,zb-.27),0,0,.36,.3,.1,i%2?'olive':'white',{lab:i+4}),PI/4);
  // 11D49 ve dört yön lülesi (türbin egzozu)
  liqEngine(g,0,0,zb-.15,.45,1.05,.22);around(4,(c,s,a)=>{const q=grp(g,c*.82,s*.82,zb-.4);part(q,cyl(.06,.07,.14,16),'ti',0,0,0,HP,0,0);part(q,bell(.04,.12,.3,28),'nozzle',0,0,-.07,HP,0,0);tube(g,[[c*.2,s*.2,zb-.25],[c*.5,s*.5,zb-.3],[c*.82,s*.82,zb-.33]],.03,'alu',10)},PI/4);
  around(4,(c,s,a,i)=>part(g,ball(.15,20),i%2?'tank':'copper',c*.62,s*.62,zb-.3));rbSpheres(g,.44,.44,zb-.3);
  mark(g,0,.45,zb-1.3,'11D49 motoru ve yön lüleleri','11D49 engine and steering nozzles','Uzayda yeniden ateşlenebilir; dört küçük lüle türbin egzozuyla kademeyi yönlendirir.','Can be restarted in space; four small nozzles steer the stage with turbine exhaust.');
  rbTanks(g,-r*.71,r*.71,z+.8);mark(g,r*.71,-r*.71,z-.6,'Yüzlercesi hâlâ yörüngede','Hundreds still in orbit','Kosmos-3M 1967–2010 arasında 400’den fazla kez uçtu; ikinci kademeleri 700–1000 km’de en kalabalık roket gövdeleri arasındadır.','Kosmos-3M flew more than 400 times between 1967 and 2010; its second stages are among the most common rocket bodies at 700–1,000 km.');
  const q=inner(g);part(q,ball(r*.92,40,HP),'tank',0,0,z+.3,-HP,0,0).scale.y=.4;part(q,cyl(r*.92,r*.92,T*.9,40,true),'ghost',0,0,z,HP,0,0)}

/* Zenit ikinci kademesi (SL-16 R/B): Ø 3,9 m, boy 11,1–11,5 m, kuru ~9 t; RD-120 ana motoru sabit, dört odalı RD-8 yönlendirme motoru.
   Kaynak: GCAT stages "11S772 Zenit.St2" (11,1 m × 3,90 m, kuru 9300 kg); Wikipedia "Zenit-2" (11,47 m, RD-120 + RD-8). Eski çizim 12,6 m × 4,6 m idi. */
function rbSl16(g){const r=1.95,T=7.5,z=.95,zt=z+T/2,zb=z-T/2;domedShell(g,r,T,'whip',z,.3,'olive');for(let k=1;k<6;k++)part(g,tor(r*1.004,.016,80,4),'alu',0,0,zb+k*T/6);skirtRivets(g,r,zt-.04,72);skirtRivets(g,r,zb+.04,72);
  part(g,cyl(r*1.003,r*1.003,.8,80,true),'olive',0,0,z+1.2,HP,0,0); // oksijen ve gazyağı tankları arasındaki bölüm
  part(g,cbox(.26,.14,T*.88,.03),'white',0,r+.05,z);for(let k=0;k<9;k++)part(g,box(.3,.04,.06),'alu',0,r+.01,zb+.4+k*(T-.8)/8);
  rbSkirt(g,r,zt+.55,.55,'olive');rbDeck(g,r,zt+.55,.9,8);
  rbSkirt(g,r,zb,.75,'olive');
  liqEngine(g,0,0,zb-.2,.95,2.5,.38);around(4,(c,s)=>{liqEngine(g,c*1.45,s*1.45,zb-.55,.17,.5,.1);rod(g,[c*1.45,s*1.45,zb-.45],[c*1.8,s*1.8,zb-.05],.04,'alu',8)},PI/4);
  around(4,(c,s,a,i)=>part(g,ball(.28,24),i%2?'tank':'copper',c*1.1,s*1.1,zb-.35));rbSpheres(g,.78,.78,zb-.35);
  mark(g,0,.95,zb-2.7,'RD-120 ana motoru','RD-120 main engine','Gazyağı ve sıvı oksijen yakar; bu kademe 1985’ten beri Zenit roketlerinde uçtu.','Burns kerosene and liquid oxygen; the stage has flown on Zenit rockets since 1985.');
  mark(g,1.45*.71,-1.45*.71-.17,zb-1.1,'Yönlendirme lüleleri','Steering vernier nozzles','Ana motor sabittir; kademeyi dört küçük döner lüle yönlendirir.','The main engine is fixed; four small swivelling nozzles steer the stage.');
  rbTanks(g,-r*.71,r*.71,z+2.5);mark(g,r*.75,-r*.68,z-1,'Dokuz tonluk terk edilmiş gövde','Nine-tonne derelict body','Uzmanların en tehlikeli saydığı enkaz grubu: yaklaşık yirmi tanesi 840 km’de, birbirini kesen yörüngelerde dolaşıyor.','Experts rank these among the most dangerous debris: about twenty circle near 840 km on crossing orbits.');
  const q=inner(g);part(q,ball(r*.92,40,HP),'tank',0,0,z+1.2,-HP,0,0).scale.y=.4;part(q,cyl(r*.92,r*.92,T*.9,40,true),'ghost',0,0,z,HP,0,0)}

/* Ariane 5 ESC-A üst kademesi ve araç donanım bölmesi (ARIANE 5 R/B): Ø 5,4 m; ESC-A boyu 4,71 m, kuru 4540 kg; üstünde 1,56 m'lik donanım bölmesi (VEB) kalır.
   Büyük sıvı hidrojen tankının altında, açık kafes içinde Ariane 4'ün H10 kademesinden alınmış oksijen tankı ve HM7B motoru (çıkış çapı ~1 m) vardır.
   Kaynak: Wikipedia "Ariane 5" (ESC-A 4,711 m × 5,4 m, HM7B; LOX tankı ve alt yapı H10'dan); Arianespace Ariane 5 kullanıcı el kitabı (VEB 1,56 m).
   Eski çizim 9,7 m × 6,3 m idi ve oksijen tankını motorun çevresinde simit gibi gösteriyordu. */
function rbEsca(g){const r=2.7,z0=.8,z1=2.4;bodyCyl(g,r,z1-z0,'fabric',0,0,(z0+z1)/2,HP,0,0,80);part(g,ball(r,64,HP),'alu',0,0,z0,-HP,0,0).scale.y=.25;for(const z of [z0,z1])part(g,tor(r*1.003,.025,80,6),'alu',0,0,z);skirtRivets(g,r,z0+.04,80);
  around(6,(c,s,a,i)=>part(wallAt(g,c*r,s*r,a,(z0+z1)/2),cbox(.9,1.2,.03,.01),i%2?'foilS':'white',0,0,.015),PI/6);
  mark(g,-r*.71,r*.71,(z0+z1)/2,'Sıvı hidrojen tankı','Liquid hydrogen tank','−253 °C’de saklanır. 1986’da bir Ariane 1 kademesi patlayınca bütün kademelere yakıt boşaltma zorunlu kılındı.','Kept at −253 °C. After an Ariane 1 stage exploded in 1986, venting leftover propellant became mandatory.');
  // araç donanım bölmesi (VEB) ve üst güverte
  {const h=1.55;tagBrk(part(g,cyl(r,r,h,80,true),'cfrp',0,0,z1+h/2,HP,0,0),{t:'cyl',r,len:h,mk:'cfrp'});part(g,cyl(r*.985,r*.985,h,80,true),'blk',0,0,z1+h/2,HP,0,0);part(g,tor(r*1.003,.03,80,6),'alu',0,0,z1+h);
    rbDeck(g,r,z1+h-.05,1.3,12);around(4,(c,s,a)=>nozzlePod(g,c*r*1.01,s*r*1.01,z1+.5,.05,0,0,a+HP),PI/4);
    mark(g,r*.71,r*.71,z1+h*.6,'Araç donanım bölmesi','Vehicle equipment bay','Roketin bütün kılavuz bilgisayarı buradadır.','Holds the whole rocket’s guidance computers.')}
  // alt yapı: açık kafes, H10 oksijen tankı, basınç küreleri, HM7B
  {part(g,tor(1.25,.05,56,8),'alu',0,0,-1.0);around(12,(c,s,a)=>{const n=a+PI/12;rod(g,[c*2.45,s*2.45,z0-.05],[Math.cos(n)*1.25,Math.sin(n)*1.25,-1],.045,'cfrp',8);rod(g,[Math.cos(n)*2.45,Math.sin(n)*2.45,z0-.05],[c*1.25,s*1.25,-1],.045,'cfrp',8)});
    part(g,tor(2.45,.05,72,8),'alu',0,0,z0-.05);part(g,ball(1.3,48),'foilS',0,0,-.6).scale.z=.5;part(g,tor(1.302,.02,56,6),'alu',0,0,-.6);
    mark(g,1.3,0,-.6,'Oksijen tankı','Oxygen tank','Sıvı oksijen tankı ve alt yapı Ariane 4’ün H10 üçüncü kademesinden alındı.','The liquid-oxygen tank and lower structure were taken from Ariane 4’s H10 third stage.');
    around(4,(c,s,a,i)=>part(g,ball(.32,28),i%2?'tank':'copper',c*1.85,s*1.85,.15),PI/4);rbSpheres(g,1.31,1.31,.15);
    liqEngine(g,0,0,-1.2,.5,.85,.22);mark(g,0,.5,-2.1,'HM7B motoru','HM7B engine','Hidrojen ve oksijen yakar; Ariane 1–4’ün üçüncü kademelerinden gelen motor ailesindendir.','Burns hydrogen and oxygen; the engine family comes from the third stages of Ariane 1–4.')}
  const q=inner(g);part(q,cyl(r*.92,r*.92,(z1-z0)*.9,48,true),'ghost',0,0,(z0+z1)/2,HP,0,0)}
/* ---- Dördüncü tur: kendi modeline kavuşan kademeler (hesap eski tiplerin kütlesiyle kalır) ----
   Titan Transtage eskiden 10,6 m'lik "Titan ikinci kademesi" (titn), CZ-6A / CZ-8 / CZ-8A / CZ-12 üst kademeleri 5 m çaplı "CZ-5B / CZ-6A" (cz5) modeliyle çiziliyordu. */

/* Titan III Transtage (TITAN 3A / 3C / 34D TRANSTAGE R/B): 4,57 m × 3,05 m, kuru ~2 t; iki AJ10-138 motoru, basınçla beslenen Aerozine 50 / N2O4.
   Kaynak: Wikipedia "Transtage" (4,57 m × 3,05 m, 2 × AJ10-138); GCAT stages "Transtage" (4,6 m × 3,05 m, kuru 2000 kg).
   Üstte denetim bölümü, altında açık çerçeve içinde yan yana iki yakıt ve iki oksitleyici tankı; tank düzeni temsilidir. */
function rbTrtg(g){const r=1.525,zt=2.05;
  // denetim bölümü: kısa silindir, dış duvarda kutular, üst güverte ve yük adaptörü
  {const h=.8;tagBrk(part(g,cyl(r,r,h,72,true),'whip',0,0,zt-h/2,HP,0,0),{t:'cyl',r,len:h,mk:'whip'});part(g,cyl(r*.98,r*.98,h,72,true),'blk',0,0,zt-h/2,HP,0,0);for(const z of [zt,zt-h])part(g,tor(r*1.003,.022,72,6),'alu',0,0,z);skirtRivets(g,r,zt-.04,64);
    around(8,(c,s,a,i)=>eqBox(wallAt(g,c*r,s*r,a,zt-.4),0,0,.42,.36,.06,i%2?'white':'dark',{lab:i+1}),PI/8);rbDeck(g,r,zt,.6,6);
    mark(g,r*.71,r*.71,zt-.4,'Kumanda bölümü','Control section','Kendi bilgisayarıyla uyduyu saatler boyunca taşır.','Carries the satellite for hours under its own computer.')}
  // açık çerçeve: üst ve alt halka, boylamalar, çaprazlar
  {const z0=zt-.8,z1=-.95;part(g,tor(r*.97,.04,72,8),'alu',0,0,z1);around(8,(c,s,a)=>{rod(g,[c*r*.97,s*r*.97,z0],[c*r*.97,s*r*.97,z1],.04,'alu',8);const n=a+PI/8;rod(g,[c*r*.97,s*r*.97,z0],[Math.cos(n)*r*.97,Math.sin(n)*r*.97,z1],.025,'ti',6)});
    // dört tank: ikisi yakıt, ikisi oksitleyici (titanyum, kubbeli silindir)
    around(4,(c,s,a,i)=>{const x=c*.72,y=s*.72,L=1.4,R=.5;part(g,cyl(R,R,L,40),i%2?'ti':'alu',x,y,(z0+z1)/2,HP,0,0);for(const e of [-1,1]){part(g,ball(R,32,HP),i%2?'ti':'alu',x,y,(z0+z1)/2+e*L/2,e*HP,0,0).scale.y=.5;part(g,tor(R*1.005,.015,40,5),'alu',x,y,(z0+z1)/2+e*L/2)}},PI/4);
    rbTanks(g,.72*.71+.5,.72*.71,(z0+z1)/2);
    around(4,(c,s,a,i)=>part(g,ball(.17,20),i%2?'tank':'copper',c*1.25,s*1.25,(z0+z1)/2),0);rbSpheres(g,1.25,0,(z0+z1)/2);
    around(4,(c,s,a)=>nozzlePod(g,c*r*.98,s*r*.98,z1+.15,.05,0,0,a+HP),PI/4)}
  // iki AJ10-138: yalpalı odalar, yan yana
  {part(g,cbox(1.6,.5,.25,.04),'dark',0,0,-1.05);for(const s of [-1,1]){liqEngine(g,s*.55,0,-1.2,.38,1.0,.18);rod(g,[s*.55,.3,-1.15],[s*.9,.6,-.95],.03,'alu',8)}
    mark(g,.55,.38,-2.35,'İki AJ10-138 motoru','Twin AJ10-138 engines','Basınçla beslenir ve defalarca yeniden ateşlenebilir; askerî uyduları yer eşzamanlı yörüngeye kadar taşıdı. Bir Transtage 1965’te patlayıp 470’ten fazla parça bıraktı.','Pressure-fed and restartable many times; carried military satellites all the way to geostationary orbit. One Transtage exploded in 1965 and left more than 470 pieces.')}
  const q=inner(g);boards(grp(q,0,0,zt-.4),2.2)}

/* CZ-6A ikinci kademesi: Ø 3,35 m, ~11,5 m, kuru ~6 t; tek YF-115 (gazyağı / sıvı oksijen). 2022'den bu yana birkaçı yörüngede parçalandı.
   Kaynak: Wikipedia "Long March 6A" (3,35 m, 1 × YF-115; 2022 ve 2024 parçalanmaları); GCAT stages "CZ-6A Stage 2" (11,5? m × 3,35 m, kuru 6000 kg). */
function rbCz6a(g){const r=1.675,L=9.97;stage(g,r,L,{mk:'white',dome:'white',skirt:'alu',aft:'foilK',er:.3,el:.8,copv:6,pod:.9,tun:1});
  for(let k=0;k<5;k++)part(g,tor(r*1.005,.022,72,6),'alu',0,0,-L*.3+k*L*.17);decal(wallAt(g,r*.71,r*.71,PI/4,L*.2),'CZ-6A',1.4,.5,0,0,.03);around(4,(c,s,a,i)=>part(wallAt(g,c*r,s*r,a,L*.38),cbox(.9,.6,.04,.01),i%2?'red':'white',0,0,.02),PI/4);
  mark(g,-r*.71,-r*.71,-L*.05,'Yörüngede parçalandı','Broke up in orbit','Bu kademelerden birkaçı fırlatmadan sonra dağıldı (2022’de ve 2024’te üç kez); nedeni açıklanmadı.','Several of these stages have broken apart after launch (in 2022 and three times in 2024); the cause has not been explained.')}

/* CZ-8 / CZ-8A ikinci kademesi (H-18 türevi): 12,4 m; Ø CZ-8 3,0 m, CZ-8A 3,35 m; iki YF-75 / YF-75H (sıvı hidrojen / oksijen).
   Kaynak: Wikipedia "Long March 8" (12,375 m; 3 / 3,35 m; 2 × YF-75); GCAT stages "CZ-8 Stage 2", "CZ-8A Stage 2". Düzen CZ-3B üçüncü kademesine (cz3) benzer. */
function rbCz8(g,nm){const a=/^CZ-8A/.test(nm||''),r=a?1.675:1.5,L=11;stage(g,r,L,{mk:'white',dome:'fabric',skirt:'alu',aft:'foilG',er:.01,el:.01,copv:6,noz:'ti',pod:.9,tun:1});
  {const e=grp(g,0,0,-L*.46,0,PI,0);for(const s of [-1,1]){part(e,bell(.1,.56,1.35,56),'nozzle',s*.68,0,.2,-HP,0,0);for(let k=1;k<6;k++)part(e,tor((.1+.46*(k/6)**.6)*1.02,.013,44,5),'ti',s*.68,0,.2+1.35*k/6);part(e,cyl(.2,.24,.3,28),'copper',s*.68,0,.1,HP,0,0)}
    mark(e,.68,.5,1.4,'Çift lüleli motor','Twin-nozzle engine','İkisi birlikte sağa sola oynayarak kademeyi yönlendirir.','Both nozzles swivel together to steer the stage.')}
  for(let k=0;k<4;k++)part(g,tor(r*1.006,.02,64,6),'alu',0,0,-2.4+k*1.8);decal(wallAt(g,r*.71,r*.71,PI/4,1.4),a?'CZ-8A':'CZ-8',1.4,.5,0,0,.03);
  mark(g,-r*.71,r*.71,1,'Sıvı hidrojen tankı','Liquid hydrogen tank','−253 °C’de saklanır. 1986’da bir Ariane 1 kademesi patlayınca bütün kademelere yakıt boşaltma zorunlu kılındı.','Kept at −253 °C. After an Ariane 1 stage exploded in 1986, venting leftover propellant became mandatory.')}

/* CZ-12 ikinci kademesi: Ø 3,8 m, ~10 m; iki YF-115 (gazyağı / sıvı oksijen).
   Kaynak: Wikipedia "Long March 12" (3,8 m, 2 × YF-115); GCAT stages "CZ-12 Stage 2" (10,0? m × 3,80 m). */
function rbCz12(g){const r=1.9,L=8.02;stage(g,r,L,{mk:'white',dome:'white',skirt:'alu',aft:'foilK',eng:2,er:.25,el:.7,copv:6,pod:.9,tun:1});
  for(let k=0;k<4;k++)part(g,tor(r*1.005,.022,80,6),'alu',0,0,-L*.28+k*L*.2);decal(wallAt(g,r*.71,r*.71,PI/4,L*.2),'CZ-12',1.4,.5,0,0,.03);
  mark(g,.8,r*.23,-L*.42-r*.99,'İki YF-115 motoru','Two YF-115 engines','Gazyağı ve sıvı oksijen yakan iki motor; tek motorlu CZ-6A kademesinin iki katı itki verir.','Two engines burning kerosene and liquid oxygen, twice the thrust of the single-engine CZ-6A stage.')}

fleetAdd({trtg:['Titan III Transtage','Titan III Transtage',3.05,2000,g=>rbTrtg(g)],cz6a:['CZ-6A ikinci kademesi','CZ-6A second stage',3.35,6000,g=>rbCz6a(g)],
  cz8a:['CZ-8 / CZ-8A ikinci kademesi','CZ-8 / CZ-8A second stage',3.35,2800,(g,b,sd,nm)=>rbCz8(g,nm)],cz12:['CZ-12 ikinci kademesi','CZ-12 second stage',3.8,5800,g=>rbCz12(g)]});
for(const k of ['trtg','cz6a','cz8a','cz12'])RB_KINDS.add(k);
STAGE_N.unshift([/^TITAN 3\w* TRANSTAGE R\/B/,'trtg'],[/^CZ-6A R\/B/,'cz6a'],[/^CZ-8A? R\/B/,'cz8a'],[/^CZ-12 R\/B/,'cz12']);
// Hesap eski kütlelerle kalır: Transtage titn ile 2900, CZ kademeleri cz5 ile 5800 kg. Yayımlanmış kuru kütle (GCAT): Transtage 2000, CZ-6A 6000 kg.
Object.assign(KIND_M,{trtg:KIND_M.titn,cz6a:KIND_M.cz5,cz8a:KIND_M.cz5,cz12:KIND_M.cz5});Object.assign(PUB_M,{trtg:2000,cz6a:6000});
/* ---- Beşinci tur: Qianfan fırlatma nesneleri, Jilin-1 video uyduları, Titan IV Centaur ----
   Hesaptaki kütleler eski tiplerde kalır (aşağıdaki Object.assign); yalnız görünüm değişir. */

/* "QIANFAN 16 OBJECT A" gibi adlar: Qianfan fırlatmasından çıkan, kataloğa henüz adıyla girmemiş nesneler. Bir fırlatmada 18 uydu var ve
   QIANFAN 17 OBJECT A–T tam 18 nesne (I ve O harfleri kullanılmaz); taşıyıcı CZ-6A kademesi ayrıca "CZ-6A R/B" adıyla kayıtlı. Bunlar uydudur,
   enkaz değil: Qianfan modeliyle çizilir. Kaynak: Gunter's Space Page "Qianfan" (her fırlatmada 18 uydu). Eskiden /OBJECT [A-Z]{1,3}$/ kuralıyla küp uydu çiziliyordu. */
fleetAdd({qiob:['Qianfan (adı henüz verilmemiş fırlatma nesnesi)','Qianfan (launch object not yet named)',2,300,(g,...a)=>MODEL_BUILD.qian(g,...a)]});kitFor('leo','qiob');
FLEET_N.unshift([/^QIANFAN \d+ OBJECT [A-Z]{1,3}$/,'qiob']);

/* Jilin-1 video uyduları Shipin 03–08 (katalogda JILIN-1 03 … 08): 1230 × 642 × 2104 mm, 165–235 kg, sabit güneş paneli, 0,92–1 m renkli video.
   Kaynak: Wikipedia "Jilin-1" (1230 × 642 × 2104 mm, 225–235 kg; çözünürlük tablosu); Gunter's Space Page "Jilin-1 Shipin-03" (165 kg, "fixed solar array").
   Uzun eksen Dünya'ya bakan teleskop yönünde alındı; panel yerleşimi temsilidir. JILIN-1 09 / 10 (Guangpu, 2019) video uydusu değildir, eski modelde kalır. */
function jlsp(g){const W=1.23,H=2.104,D=.642;bodyBox(g,W,H,D,['foilK','foilK','dark','foilG','foilK','foilK'],0,0,0,.025);
  {const f=face(g,'pz',W,H,D);cellPlate(f,0,.05,W*.92,H*.9);mark(f,.3,.5,.03,'Gövdeye sabit güneş panelleri','Body-mounted solar panels','Gövdeye sabittir; açılan kanat yoktur.','Fixed to the body; there are no deployable wings.')}
  {const f=face(g,'nz',W,H,D);quilts(f,2,3,'foilK',.02,71);radiator(f,0,.4,.9,.8,3,2,.012)}
  {const f=face(g,'ny',W,H,D);part(f,cyl(.3,.3,.06,44,true),'blk',-.2,0,.03,HP,0,0);part(f,tor(.3,.015,44,6),'alu',-.2,0,.06);part(f,disc(.27,36),'lens',-.2,0,.02);patchAnt(f,.4,.15,.1);gnss(f,.42,-.15,.09);
    mark(f,-.2,.2,.06,'Video teleskobu','Video telescope','Bir şehir büyüklüğündeki alanın yaklaşık 1 m çözünürlükle renkli videosunu çeker.','Records colour video of a city-sized area with about 1 m resolution.')}
  {const f=face(g,'py',W,H,D);quilts(f,2,1,'foilG',.015,73);ttc(f,-.35,0,.08);sunSen(f,.35,0,.05)}starTracker(g,.3,0,H/2,.15,0,0);
  const q=inner(g);battery(grp(q,0,.6,0),.5,3,2);boards(grp(q,0,-.2,0),.5,4);part(q,cyl(.25,.25,1.1,32,true),'ghost',-.2,-.4,0)}
fleetAdd({jlsp:['Jilin-1 video uydusu (Shipin 03–08)','Jilin-1 video satellite (Shipin 03–08)',1.25,230,g=>jlsp(g)]});kitFor('opt','jlsp');
FLEET_N.unshift([/^JILIN-1 0[3-8]$/,'jlsp']);

/* Titan IV'ün Centaur kademesi (Centaur T; katalogda TITAN 4 / 401 / 4B CENTAUR R/B): 9,0 m × 4,3 m, kuru ~2,8 t; iki RL10A-3-3A.
   Hidrojen tankı 4,3 m'ye genişletildi, alttaki oksijen tankı Centaur'un 3,0 m çapında kaldı.
   Kaynak: GCAT stages "Centaur T" (9,0 m × 4,30 m, kuru 2775 kg, 2 × RL10A-3-3A); Wikipedia "Centaur (rocket stage)" (4,3 m hidrojen tankı, 3,0 m oksijen tankı).
   Eskiden 10,6 m'lik "Titan ikinci kademesi" ile çiziliyordu. */
function cntt(g){const R=2.15,r=1.5,z0=-.1,z1=3.4;bodyCyl(g,R,z1-z0,'foilS',0,0,(z0+z1)/2,HP,0,0,80);for(let k=0;k<5;k++)part(g,tor(R*1.004,.02,80,6),'alu',0,0,z0+.3+k*(z1-z0-.6)/4);skirtRivets(g,R,z1-.04,72);
  around(8,(c,s,a,i)=>part(wallAt(g,c*R,s*R,a,(z0+z1)/2),cbox(1,2.6,.03,.01),i%2?'foilS':'foilG',0,0,.015),PI/8);
  mark(g,-R*.71,R*.71,(z0+z1)/2,'Genişletilmiş hidrojen tankı','Widened hydrogen tank','Titan IV için 4,3 m’ye genişletildi; alttaki oksijen tankı Centaur’un 3 m çapında kaldı.','Widened to 4.3 m for Titan IV; the oxygen tank below kept Centaur’s 3 m width.');
  rbSkirt(g,R,z1+.5,.5,'white');rbDeck(g,R,z1+.5,.9,8);
  part(g,cyl(R,r,.8,72,true),'foilK',0,0,z0-.4,HP,0,0);part(g,cyl(R*.98,r*.98,.8,72,true),'blk',0,0,z0-.4,HP,0,0);
  domedShell(g,r,2,'foilS',z0-1.8,.35,'foilG');mark(g,r*.71,-r*.71,z0-1.8,'Yakıt ve oksitleyici tankları','Propellant tanks','Görev sonunda boşaltılmazsa yıllar sonra patlayabilir; bu yüzden pasifleştirme gerekir.','Can explode years later if not emptied at end of mission, which is why passivation matters.');
  around(4,(c,s,a,i)=>part(g,ball(.26,24),i%2?'tank':'copper',c*1.75,s*1.75,z0-.6),PI/4);rbSpheres(g,1.24,1.24,z0-.6);around(4,(c,s,a)=>nozzlePod(g,c*R*.99,s*R*.99,z0+.15,.05,0,0,a+HP),PI/4);
  {const z=z0-2.8-r*.35;for(const x of [-.75,.75])liqEngine(g,x,0,z,.5,1.5,.2);mark(g,.75,.48,z-1.5,'İki RL10 motoru','Two RL10 engines','Hidrojen ve oksijen yakar; uzayda yeniden ateşlenebilir.','Burn hydrogen and oxygen and can restart in space.')}
  const q=inner(g);part(q,cyl(R*.92,R*.92,(z1-z0)*.9,48,true),'ghost',0,0,(z0+z1)/2,HP,0,0)}
fleetAdd({cntt:['Titan IV Centaur kademesi (Centaur T)','Titan IV Centaur stage (Centaur T)',4.3,2775,g=>cntt(g)]});RB_KINDS.add('cntt');STAGE_N.unshift([/^TITAN 4\w* CENTAUR R\/B/,'cntt']);

// Hesap eski kütlelerle kalır: qiob küp uydu (cube), jlsp mikro uydu (micro), cntt titn ile. Yayımlanmış kuru kütle (GCAT): Centaur T 2775 kg.
Object.assign(KIND_M,{qiob:KIND_M.cube,jlsp:KIND_M.micro,cntt:KIND_M.titn});Object.assign(PUB_M,{cntt:2775,jlsp:230}); // Jilin-1 video: Wikipedia "Jilin-1" (225–235 kg)
/* ---- Altıncı tur: en sık sabit yörünge gövdeleri (SSL 1300, Eurostar E3000), Nuri üçüncü kademesi, OV1 itki modülü ----
   Hesaptaki kütleler eski tiplerde kalır (aşağıdaki Object.assign); yalnız görünüm değişir. Uydu adları yalnız gövdesi kaynakta yazan uydular için eşlenir. */

/* SSL 1300 (bugün Maxar 1300): alttaki ortak gövde 2,3 × 2,0 × 3,0 m, üstündeki yük modülü 2,4 × 2,2 × 3,1 m; kuzey ve güney haberleşme panelleri radyatördür.
   Toplam boy ~5,6 m, kanat açıklığı ~31 m. Kaynak: Maxar "1300-Class Spacecraft Bus" veri sayfası (NASA RSDO Rapid IV kataloğu: 2,3 × 2,0 × 3,0 m gövde,
   2,4 × 2,2 × 3,1 m yük modülü, kuzey/güney haberleşme panelleri); KeepTrack "SSL-1300" (kataloğun en yaygın değerleri: 5,6 m boy, 2,8 m çap, 31 m açıklık).
   Uydu listesi: Wikipedia "SSL 1300" ("1300 Series" ve "1300 expanded series" tabloları). Çanak çapları (~2,4 m) ve panel sayısı temsilidir. */
function ssl13(g,b){const W=2.2,H=5.6,D=2.4;geoBus(g,W,H,D,'foilK',b,{ny:'foilG'});
  {const f=face(g,'ny',W,H,D);quilts(f,2,2,'foilG',.04,31);const t=grp(f,0,.35,0);part(t,cyl(.22,.3,.6,28),'cfrp',0,0,.3,HP,0,0);const d=dishTo(t,0,0,.75,.55,{n:12,s:48});for(const s of [-1,1]){horn(f,s*.7,-.5,.34);horn(f,s*.3,-.72,.26)}
    mark(d,.3,.2,.1,'Dünya güvertesindeki çanak','Earth-deck reflector','Gövdenin Dünya’ya bakan yüzündeki çanak; yan çanakların kapsamadığı bir bölgeye ayrı demet verir.','The dish on the Earth-facing deck gives a separate beam to a region the side reflectors do not cover.')}
  mark(face(g,'px',W,H,D),0,H*.3,.05,'Kuzey haberleşme paneli','North communications panel','1300 gövdesinde yükselteçler doğrudan bu panele bağlanır; panel aynı zamanda radyatördür.','On the 1300 bus the amplifiers sit directly on this panel, which doubles as the radiator.');
  for(const s of [-1,1]){const d=sideRef(g,s,1.2,D/2,-1.3,.3);if(s>0)refMark(d,1.2);longWing(g,s,W/2,.4,0,4,3.3,2.3,2.2)}innards(g,W,H,D,2.2)}

/* Eurostar E3000 (Airbus): gövde ~4,5 m boy, ~2,4 m genişlik; kanat açıklığı 45 m'ye kadar (tipik 39 m). Kanat paneli 3,915 × 2,28 m (ikinci kuşak, uzun sürüm).
   Kaynak: Wikipedia "Eurostar (satellite bus)" (kanat "up to 45 m"; Eurostar-3000 uydu listesi); KeepTrack "Eurostar 3000" (en yaygın: 4,5 m boy, 2,4 m çap, 39 m açıklık);
   ESA Connectivity "E3000 Second Generation Solar Array" (panel 3,050 × 2,28 m kısa, 3,915 × 2,28 m uzun). Kanat başına 4 uzun panel: açıklık ~36,5 m. Çanak çapları temsilidir. */
function e3k(g,b){const W=2.4,H=4.5,D=2.4;geoBus(g,W,H,D,'foilG',b,{ny:'foilK'});
  {const f=face(g,'ny',W,H,D);quilts(f,2,1,'foilK',.04,41);for(const s of [-1,1]){const d=dishTo(f,s*.55,.45,.55,.48,{n:8,s:32});if(s>0)mark(d,.25,.2,.1,'Dünya güvertesindeki çanak','Earth-deck reflector','Gövdenin Dünya’ya bakan yüzündeki çanak; yan çanakların kapsamadığı bir bölgeye ayrı demet verir.','The dish on the Earth-facing deck gives a separate beam to a region the side reflectors do not cover.')}for(let i=0;i<4;i++)horn(f,(i-1.5)*.42,-.6,.3)}
  for(const s of [-1,1]){const d=sideRef(g,s,1.3,D/2,-.6,.28);if(s>0)refMark(d,1.3);const Q=longWing(g,s,W/2,.2,0,4,3.915,2.28,3.2);
    if(s>0)mark(Q,W/2+1.12+2.5*3.915,.05,0,'Uzun güneş kanatları','Long solar wings','Her kanatta dört uzun panel; uçtan uca yaklaşık 36 m. En güçlü E3000’ler 45 m’ye kadar açılır.','Four long panels on each wing, about 36 m tip to tip. The most powerful E3000s span up to 45 m.')}innards(g,W,H,D,2.4)}

/* Nuri (KSLV-II) üçüncü kademesi: Ø 2,6 m, boy 3,5 m; tek KRE-007 motoru. Uyduları bıraktıktan sonra yörüngede kalan gövde budur (katalogda KSLV-II R/B).
   Kaynak: Wikipedia "Nuri (rocket)" (üçüncü kademe: 3,5 m boy, 2,6 m çap, 1 × KRE-007). Eskiden genel roket gövdesiyle (Ø 1,3 m) çiziliyordu. */
function rbNuri(g){const r=1.3,z0=-.4,z1=.9;bodyCyl(g,r,z1-z0,'white',0,0,(z0+z1)/2,HP,0,0,72);for(let k=0;k<3;k++)part(g,tor(r*1.004,.02,72,6),'alu',0,0,z0+.25+k*(z1-z0-.5)/2);skirtRivets(g,r,z1-.04,64);
  rbSkirt(g,r,z1+.3,.3,'alu');rbDeck(g,r,z1+.3,.7,6);part(g,cyl(r,r*.85,.35,72,true),'foilK',0,0,z0-.175,HP,0,0);part(g,cyl(r*.98,r*.83,.35,72,true),'blk',0,0,z0-.175,HP,0,0);part(g,ball(r*.85,48,HP),'foilS',0,0,z0-.3,-HP,0,0).scale.y=.3;
  around(4,(c,s,a,i)=>part(g,ball(.2,24),i%2?'tank':'copper',c*.8,s*.8,z0-.9),PI/4);mark(g,.8*.71,.8*.71,z0-.9,'Basınç küreleri','Pressure spheres','Tankları basınçlı tutar; dayanıklı oldukları için yere ulaşabilen parçalardandır.','Keep the tanks pressurised; tough enough that some reach the ground.');
  {const z=z0-.45;liqEngine(g,0,0,z,.55,.95,.22);mark(g,.55,0,z-.2-.95,'Motor lülesi','Engine nozzle','Boşlukta verim için geniştir; ince eteği ısıyı uzaya yayar.','Wide for efficiency in vacuum; its thin skirt radiates heat away.')}
  mark(g,r*.71,-r*.71,(z0+z1)/2,'KRE-007 motorlu üçüncü kademe','Third stage with a KRE-007 engine','Kore’nin kendi geliştirdiği motorla çalışan son kademe; uyduları bıraktıktan sonra yörüngede kalır.','The last stage, powered by an engine Korea developed itself; it stays in orbit after releasing the satellites.')}

/* OV1 itki modülü: küçük OV1 uydusunu son yörüngesine Altair-2 katı motoru itti, boşalan modül atıldı (katalogda OV1-4 R/B, OV1-13 R/B …).
   Kaynak: Wikipedia "Orbiting Vehicle" ("A jettisonable propulsion module with an Altair-2 solid-propellant motor provided the thrust for final orbital insertion").
   Altair-2 (X-258) Scout'un dördüncü kademesiyle aynı motordur: scout() çizimi kullanılır (GCAT "Altair 2": 1,5 m × 0,46 m). */
fleetAdd({ssl13:['SSL 1300 sabit yörünge gövdesi','SSL 1300 geostationary bus',2.4,3500,(g,b)=>ssl13(g,b)],e3k:['Eurostar E3000 sabit yörünge gövdesi','Eurostar E3000 geostationary bus',2.4,3500,(g,b)=>e3k(g,b)],
  nuri:['Nuri (KSLV-II) üçüncü kademesi','Nuri (KSLV-II) third stage',2.6,1500,g=>rbNuri(g)],ov1p:['OV1 itki modülü (Altair-2)','OV1 propulsion module (Altair-2)',.48,30,g=>scout(g,1)]});
kitFor('com','ssl13','e3k');for(const k of ['nuri','ov1p'])RB_KINDS.add(k);
FLEET_N.unshift([/^(ABS-2|AMAZONAS [35]|ANIK G1|ASIASAT [5-9]|AZERSPACE 2|BSAT-4[AB]|BULGARIASAT-1|ECHOSTAR (11|15|16|18|21|23|25)|ES'HAIL 1|EUTELSAT 65 WEST A|HISPASAT 30W-6|ICO G1|JCSAT-(110A|16|2B)|NIMIQ [56]|OPTUS (10|C1)|QUETZSAT 1|SES-[45]|SPAINSAT|STAR ONE (C4|D[12])|TELKOM 4|TELSTAR (11N|18V|19V)|TERRESTAR-1|THOR 7)( \(.*\))?$/,'ssl13'],
  [/^(AMAZONAS 2|ARABSAT-5[AC]|BADR-7|ASTRA (2[EFG]|3B|5B)|AT&T T-16|EUTELSAT (3B|9B|70B|KA-SAT 9A)|SES-(6|10|11)|MEASAT[- ]3[BD]|TELSTAR 12V|TIBA-1|YAHSAT 1[AB])( \(.*\))?$/,'e3k']);
STAGE_N.unshift([/^KSLV-II R\/B$/,'nuri'],[/^OV1-\d+ R\/B$/,'ov1p']);
// Hesap eski kütlelerle kalır: SSL 1300 ve E3000 genel sabit yörünge uydusu (geo) ile; Nuri ve OV1 genel roket gövdesi (rb) ile (KIND_M.rb yok: CLS_M.p, 1500 kg).
Object.assign(KIND_M,{ssl13:KIND_M.geo,e3k:KIND_M.geo,nuri:KIND_M.rb,ov1p:KIND_M.rb});
/* ---- Yedinci tur: Lockheed A2100, Spacebus 4000, Boeing 702MP / 702SP sabit yörünge gövdeleri ----
   Hesaptaki kütleler genel sabit yörünge uydusunda (geo) kalır. Uydu adları yalnız gövdesi getirilen bir listede yazan uydular için eşlenir;
   sürümler (A2100A, Spacebus B2/B3/C3/C4, 702SP) adla seçilir. Çanak çapları ve panel genişlikleri temsilidir, gövde ve açıklık kaynaktandır. */
// Ortak çizim: gövde, iki yana açılan çanak, açıklığı (uçtan uca, m) tutturacak biçimde panel boyu hesaplanan iki kanat
function geoKit(g,b,o){const {W,H,D}=o,wb=2.2;geoBus(g,W,H,D,o.mk,b,{ny:o.ny,lae:o.lae,lite:o.lite});o.deck(face(g,'ny',W,H,D));let Q;
  for(const s of [-1,1]){const d=sideRef(g,s,o.R,D/2,o.ry,.28);if(s>0)refMark(d,o.R);const pw=(o.span/2-W/2-.35*wb-(o.n-1)*.03*wb)/o.n,q=longWing(g,s,W/2,o.wy||.2,0,o.n,pw,o.ph,wb);if(s>0)Q=[q,W/2+.35*wb+o.n*pw*.6]}
  innards(g,W,H,D,Math.min(2.4,W+.4),{lite:o.lite});return Q}

/* Lockheed Martin A2100: gövde tabanı ~3,7 × 1,8 m dikdörtgen, ortada yakıt tankını taşıyan silindir; boy ~6 m, açıklık ~26 m.
   Küçük A2100A: 3,8 m boy, 1,9 m çap, 14,7 m açıklık.
   Kaynak: Lockheed Martin "LM2100" veri sayfası (NASA RSDO Rapid IV; "Bus dimensions ~12x6 ft / ~3.7x1.8 m rectangle", "central cylinder design");
   KeepTrack "A2100" (en yaygın 6 m boy, 26 m açıklık), "A2100AX" (6 m, 26 m), "A2100A" (3,8 m, 1,9 m, 14,7 m). Uydu listesi: Wikipedia "A2100" ve bu KeepTrack sayfaları. */
function a21(g,b,nm){const s=/^(VINASAT-2|BSAT-3[BC])/.test(nm||''),[W,D,H]=s?[1.9,1.9,3.8]:[1.8,3.7,6.0];
  geoKit(g,b,{W,H,D,mk:'foilG',ny:'foilK',R:s?.9:1.2,ry:s?-.4:-1.2,span:s?14.7:26,n:s?2:3,ph:2.2,deck:f=>{quilts(f,2,2,'foilK',.04,51);for(const k of [-1,1])horn(f,k*.4,D*.3,.28);dishTo(f,0,-D*.18,.25,Math.min(.55,D*.2),{n:10,s:44})}});
  mark(g,W/2,H*.15,0,'Silindir çekirdekli gövde','Bus with a cylinder core','Ortadaki silindir yakıt tankını taşır; yük bu çekirdeğin çevresindeki panellere bağlanır.','A central cylinder holds the propellant tank; the payload is mounted on the panels around this core.')}

/* Thales Alenia Space Spacebus 4000: taban ~2,2 × 2,0 m; boy sürüme göre B3 3,7 m, C3 5,1 m, C4 5,5 m (B2 için KeepTrack 5 m).
   Açıklık B2 ve B3 30 m, C3 38 m, C4 37 m. Kaynak: Wikipedia "Spacebus" (taban ve sürüm boyları; Spacebus 4000 uyduları);
   KeepTrack "Spacebus 4000B2 / B3 / C3 / C4" (açıklık, B2 boyu ve uydu listeleri). Tek C1 Koreasat 5: 4 m boy; gücü B3 ile aynı (8,5 kW) olduğundan açıklık B3'ünki (Wikipedia "Spacebus"; Gunter's Space Page "Koreasat 5"). */
function sb4k(g,b,nm,lite){nm=nm||'';const v=/^EUTELSAT (7B|21B|16A|174A)/.test(nm)?[5.1,38,5]:/^(HELLAS-SAT 3|SGDC|EUTELSAT (8 WEST B|36B))/.test(nm)?[5.5,37,5]:/^RASCOM/.test(nm)?[3.7,30,4]:/^KOREASAT 5( \(|$)/.test(nm)?[4.0,30,4]:[5.0,30,4],W=2.0,D=2.2,H=v[0];
  geoKit(g,b,{W,H,D,mk:'foilK',ny:'foilG',R:1.1,ry:-H*.22,span:v[1],n:v[2],ph:2.3,lite,deck:f=>{quilts(f,2,lite?1:2,'foilG',.04,53);for(let i=0;i<3;i++)horn(f,(i-1)*.45,.6,.28);dishTo(f,0,-.4,.3,.5,{n:10,s:44})}});
  mark(face(g,'pz',W,H,D),0,H*.3,.03,'Uzatılabilen gövde','Stretchable body','Spacebus 4000’in tabanı hep yaklaşık 2,2 × 2,0 m’dir; daha çok yük için gövde 3,7 m’den 5,5 m’ye kadar uzatılır.','The Spacebus 4000 base stays about 2.2 × 2.0 m; for more payload the body is stretched from 3.7 m up to 5.5 m.')}

/* Boeing 702MP: 7 m boy, 3,3 m çap, 44 m açıklık. 702SP: 4,6 m boy, 2,1 m çap, 40 m açıklık.
   Kaynak: KeepTrack "BSS-702MP" ve "BSS-702SP" (en yaygın değerler ve uydu listeleri); Wikipedia "Boeing 702" (sürüm tablosu).
   Inmarsat-5 F1–F4 (702HP): katlıyken 6,98 m boy, 3,59 × 3,27 m; açılınca 33,8 m; kanat başına beş panel, ~15 kW.
   Kaynak: Boeing "Inmarsat-5" bilgi notu (702HP, kanat başına beş panel, 15 kW); Airport Technology "Inmarsat-5" (6,98 × 3,59 × 3,27 m, 33,8 m). */
function b7mp(g,b,nm,lite){const i5=/^INMARSAT 5-F[1-4]$/.test(nm||''),s=/^EUTELSAT 11[57] WEST B/.test(nm||''),[W,H,D]=i5?[3.59,6.98,3.27]:s?[2.1,4.6,2.1]:[3.3,7,3.3];
  const Q=geoKit(g,b,{W,H,D,mk:'foilS',ny:'foilG',lae:s?0:1,R:s?1.1:1.4,ry:-H*.2,span:i5?33.8:s?40:44,n:i5?5:4,ph:2.4,lite,deck:f=>{if(!lite)quilts(f,2,1,'foilG',.04,55);for(const k of [-1,1])dishTo(f,k*D*.22,D*.15,.3,Math.min(.6,D*.18),lite?{n:6,s:24}:{n:8,s:32});for(let i=lite?1:0;i<3;i++)horn(f,(i-1)*.35,-D*.25,.26)}});
  if(i5)mark(Q[0],Q[1],.05,0,'Beşer panelli kanatlar','Five-panel wings','Inmarsat-5’in iki kanadında beşer panel var; uçtan uca yaklaşık 33,8 m, hizmetin başında 15 kW üretir.','Each of the two Inmarsat-5 wings has five panels; about 33.8 m tip to tip, giving 15 kW at the start of service.');
  else mark(Q[0],Q[1],.05,0,'Kırk metreyi aşan kanatlar','Wings over 40 m','702MP’de uçtan uca yaklaşık 44 m, 702SP’de 40 m.','About 44 m tip to tip on the 702MP and 40 m on the 702SP.')}

fleetAdd({a21:['Lockheed A2100 sabit yörünge gövdesi','Lockheed A2100 geostationary bus',2.4,3500,(g,b,sd,nm)=>a21(g,b,nm)],sb4k:['Spacebus 4000 sabit yörünge gövdesi','Spacebus 4000 geostationary bus',2.4,3500,(g,b,sd,nm)=>sb4k(g,b,nm)],
  b7mp:['Boeing 702MP / 702SP sabit yörünge gövdesi','Boeing 702MP / 702SP geostationary bus',2.4,3500,(g,b,sd,nm)=>b7mp(g,b,nm)]});kitFor('com','a21','sb4k','b7mp');
FLEET_N.unshift([/^(ASTRA 4A|ECHOSTAR 10|NIMIQ 2|JCSAT-(3A|5A|12|13|17)|ARABSAT-6A|VINASAT-[12]|HELLAS-SAT 4|BSAT-3[BC])( .*)?$/,'a21'],
  [/^(KOREASAT (5A|6A|7)|MERAH PUTIH 2|NILESAT (201|301)|BANGABANDHUSAT-1|TELKOM 3S|ATHENA-FIDUS|THOR 6|RASCOM-QAF 1R|EUTELSAT (7B|21B|16A|174A|8 WEST B|36B)|HELLAS-SAT 3|SGDC)( \(.*\))?$/,'sb4k'],
  [/^(HORIZONS-3E|AMOS-17|JCSAT-18|NUSANTARA LIMA|EUTELSAT 11[57] WEST B)( \(.*\))?$/,'b7mp']);
Object.assign(KIND_M,{a21:KIND_M.geo,sb4k:KIND_M.geo,b7mp:KIND_M.geo}); // hesap genel sabit yörünge uydusunun kütlesiyle kalır. Adsız (menüden seçilen) Spacebus en kalabalık B2 sürümüyle çizilir.
/* ORBCOMM OG2 (FM103–FM119): SN-100A gövdesi, ~1 × 0,5 × 0,5 m kutu, tek açılır galyum arsenit güneş paneli (400 W), VHF anteni; uçtan uca ~13 m.
   Kaynak: KeepTrack "SN-100A" (1 m boy, 0,5 m çap, 13 m açıklık, "kutu + panel + anten"); Wikipedia "Orbcomm (satellite)" (SN-100A, 172 kg, 400 W, AIS);
   Airport Technology "Orbcomm launch" (tek GaAs panel, 400 W); Gunter's Space Page "Orbcomm FM101 … FM119 (OG2)". Panel üç parçalı ~1,5 m², VHF bomu kalan açıklığı doldurur (temsilî). */
function og2(g){const W=.5,H=.5,D=1.0;bodyBox(g,W,H,D,['rad','rad','foilK','dark','foilG','foilG'],0,0,0,.03);
  {const f=face(g,'ny',W,H,D);patchAnt(f,0,.25,.2);for(const s of [-1,1])helix(f,s*.13,-.22,.3,.035);
    mark(f,0,.25,.03,'AIS ve haberleşme antenleri','AIS and messaging antennas','Gemilerin kimlik yayınlarını (AIS) ve yerdeki cihazların kısa mesajlarını toplar.','Pick up ships’ identity broadcasts (AIS) and short messages from devices on the ground.')}
  quilts(face(g,'py',W,H,D),1,2,'foilK',.012,73);for(const d of ['pz','nz'])quilts(face(g,d,W,H,D),1,1,'foilG',.012,d==='pz'?75:77);
  {const Q=grp(g,0,.05,0);Q.userData.wing=Q.userData.sun=true;rod(Q,[W/2,0,0],[W/2+.15,0,0],.025,'cfrp',8);for(let i=0;i<3;i++)solarPanel(Q,.5,W/2+.15+.45+i*.95,0,0,.9,.55,.02);panMark(Q,W/2+.15+1.4,.02,.1)}
  {const x1=-(13-(W/2+.15+3*.95)),x0=x1+1.5;rod(g,[-W/2,.1,0],[x0,.1,0],.022,'alu',8);for(let k=1;k<8;k++)part(g,tor(.03,.006,12,4),'ti',-W/2+(x0+W/2)*k/8,.1,0,0,HP,0);
    part(g,cyl(.01,.01,1.5,8),'copper',(x0+x1)/2,.1,0,0,0,HP);for(const s of [-1,1])part(g,cyl(.006,.006,.7,6),'copper',x0,.1,s*.35,HP,0,0);
    mark(g,x0,.14,0,'VHF anten bomu','VHF antenna boom','Uzun bomun ucundaki VHF anteni, ORBCOMM kullanıcılarının mesajlarını alır ve iletir.','The VHF antenna at the end of the long boom receives and relays ORBCOMM users’ messages.')}
  {const q=starTracker(g,.4,.12,H/2,-.3,-.4,.4);stMark(q,.04,.1,0)}innards(g,W,H,D,.4,{prop:'chem'})}

/* Fengyun-2 (2G, 2H): dönerek dengelenen silindir, 2,1 m çap, yörüngede toplam yükseklik ~4,5 m (anten direğiyle). Meteosat çizimi gövde çapına göre daraltılır.
   Kaynak: Gunter's Space Page "Feng Yun 2A … 2H" (2,1 m çap, ~4,5 m yükseklik, dakikada 100 tur). */
function fy2(g,b){const q=grp(g,0,0,0);MODEL_BUILD.spin(q,3.2);q.scale.set(2.1/3.2,2.1/3.2,1)}
fleetAdd({og2:['ORBCOMM OG2 (AIS ve mesaj uydusu)','ORBCOMM OG2 (AIS and messaging satellite)',1,172,g=>og2(g)],fy2:['Fengyun-2 (dönen hava uydusu)','Fengyun-2 (spinning weather satellite)',2.1,1380,(g,b)=>fy2(g,b)]});kitFor('com','og2');
FLEET_N.unshift([/^ORBCOMM FM1\d\d$/,'og2'],[/^FENGYUN[- ]?2[A-H]?\b|^FY-2/,'fy2'],[/^(THAICOM 4|EUTELSAT 117 WEST A)( \(.*\))?$/,'ssl13'],[/^KOREASAT 116( \(.*\))?$/,'e3k'],[/^KOREASAT 5( \(.*\))?$/,'sb4k']);
Object.assign(KIND_M,{og2:KIND_M.com,fy2:KIND_M.geo}); // hesap eski sınıfın kütlesiyle kalır: OG2 adla genel haberleşme uydusu, Fengyun-2 genel sabit yörünge uydusuydu

/* ---- Sekizinci tur: genel roket gövdesine düşen eski kademeler: Atlas sürdürücü bölümü, Soyuz Blok I, N-I ikinci kademesi ----
   Hesaptaki kütleler genel roket gövdesinde (rb) kalır (aşağıdaki Object.assign); yalnız görünüm değişir. Eksenler stage() ile aynı: +Z yük tarafı, −Z motor. */

/* Atlas sürdürücü bölümü (katalogda ATLAS D / F / H R/B, ATLAS 14E … 75E R/B): "bir buçuk kademeli" Atlas'ta iki güçlendirici motor eteğiyle birlikte
   iki dakika sonra düşer; tek LR105 sürdürücü motoru ve iki LR101 ayar motoru olan gövde yörüngeye kadar gider. Tank, basınçla biçimini koruyan ince
   paslanmaz çelik "balon"dur. Ø 3,05 m; boy Atlas D 22,0 m, E/F 20,0 m, H 21,2 m.
   Kaynak: GCAT stages "Atlas D" (22,0 × 3,05 m, kuru 3400 kg), "Atlas E" / "Atlas F" (20,0 × 3,05 m, ~3500 kg), "Atlas H" (21,2 × 3,05 m, 4240 kg);
   Wikipedia "SM-65 Atlas" (bir buçuk kademe, balon tank, 1 × LR-105, 2 × LR-101, Ø 3,05 m). Uçtaki koni ve lüle boyları temsilidir. ATLAS 2A R/B ayrı bir araçtır, eşlenmez. */
function rbAtls(g,nm){const n=nm||'',L=/^ATLAS D\b/.test(n)?22:/^ATLAS H\b/.test(n)?21.2:20,r=1.525,zt=L/2,ct=2.6,zb=-L/2+2.75,zc=zt-ct;
  bodyCyl(g,r,zc-zb,'alu',0,0,(zc+zb)/2,HP,0,0,72);for(let k=0;k<6;k++)part(g,tor(r*1.003,.018,72,6),'alu',0,0,zb+.3+k*(zc-zb-.6)/5);
  cone(g,.8,r,ct,'alu',zc+ct/2);part(g,tor(.8,.03,48,6),'ti',0,0,zt);rbAdapter(grp(g,0,0,zt),.8,0);decal(wallAt(g,r*.71,r*.71,PI/4,zc-3),'ATLAS',1.6,.5,0,0,.03);
  for(const s of [-1,1])part(g,cbox(.3,.14,zc-zb-.4,.03),'alu',0,s*r*1.02,(zc+zb)/2);
  mark(g,-r*.71,r*.71,(zc+zb)/2,'Balon tankı','Balloon tank','İnce paslanmaz çeliktir ve biçimini yalnız iç basınçla korur; basınç olmasa kendi ağırlığıyla çökerdi.','Thin stainless steel that keeps its shape only under internal pressure; without it the tank would collapse under its own weight.');
  rbSkirt(g,r,zb,.35,'alu');part(g,ball(r*.97,48,HP),'foilS',0,0,zb,-HP,0,0).scale.y=.3;
  {const z=zb-.3;liqEngine(g,0,0,z,.6,2.15,.3);mark(g,.6,0,z-2.4,'Sürdürücü motor (LR105)','Sustainer engine (LR105)','Kalkıştan yörüngeye dek çalışır; iki güçlendirici motor eteğiyle birlikte yaklaşık iki dakika sonra düşer.','Runs from lift-off to orbit; the two booster engines drop away with their skirt after about two minutes.')}
  for(const s of [-1,1])liqEngine(g,s*(r-.25),0,zb-.05,.11,.32,.07);mark(g,r-.25,.11,zb-.5,'Ayar motorları (LR101)','Vernier engines (LR101)','İki küçük motor; dönmeyi denetler ve sürdürücü sustuktan sonra son hızı ayarlar.','Two small engines that control roll and trim the final speed after the sustainer shuts down.');
  const q=inner(g);part(q,ball(r*.95,40,HP),'ghost',0,0,zb+(zc-zb)*.32,HP,0,0).scale.y=.4}

/* Soyuz üçüncü kademesi Blok I (katalogda SL-4 R/B): Ø 2,66 m, boy 6,7 m, kuru ~2,4 t; dört yanma odalı RD-0110 motoru. Ara kafes Blok A'da kalır,
   Blok I'nın alt eteği ayrılmadan sonra atılır; yörüngede tank gövdesi ve açıktaki motor kalır.
   Kaynak: GCAT stages "11S510" (6,7 × 2,66 m, kuru 2410 kg, RD-0110) ve "11A57I" (Blok I, 6,7 × 2,66 m, 2350 kg). Dört küçük yönlendirme lülesi temsilidir. */
function rbBlki(g){const r=1.33,zt=3.35,z0=-1.55;bodyCyl(g,r,zt-.35-z0,'white',0,0,(zt-.35+z0)/2,HP,0,0,72);for(let k=0;k<4;k++)part(g,tor(r*1.004,.02,72,6),'alu',0,0,z0+.3+k*(zt-.95-z0)/3);skirtRivets(g,r,zt-.39,64);
  rbSkirt(g,r,zt,.35,'alu');rbDeck(g,r,zt,.7,6);part(g,cyl(r,r*.85,.3,72,true),'foilK',0,0,z0-.15,HP,0,0);part(g,cyl(r*.98,r*.83,.3,72,true),'blk',0,0,z0-.15,HP,0,0);part(g,ball(r*.85,48,HP),'foilS',0,0,z0-.25,-HP,0,0).scale.y=.3;
  rbTanks(g,-r*.71,r*.71,1);around(4,(c,s,a,i)=>part(g,ball(.19,24),i%2?'tank':'copper',c*.95,s*.95,z0-.7),0);rbSpheres(g,.95,0,z0-.7);
  {const z=z0-.5;around(4,(c,s)=>liqEngine(g,c*.4,s*.4,z,.26,1.2,.15),PI/4);around(4,(c,s)=>liqEngine(g,c*.92,s*.92,z-.05,.07,.22,.05),PI/4+PI/4);
    mark(g,.4*.71+.26,.4*.71,z-1.3,'RD-0110 motoru','RD-0110 engine','Tek turbopompa dört yanma odasını besler; türbin egzozunu püskürten dört küçük lüle kademeyi yönlendirir.','One turbopump feeds four combustion chambers; four small nozzles blowing the turbine exhaust steer the stage.')}}

/* N-I ikinci kademesi (katalogda N-1 R/B): Ø 1,62 m, boy 5,4 m, kuru ~500 kg; Mitsubishi LE-3 motoru (azot tetroksit / Aerozine 50). N-I, ABD'nin Thor-Delta'sından
   Japonya'da lisansla üretilen roketti. Kaynak: GCAT stages "LE-3" (5,4 × 1,62 m, kuru 500? kg); Wikipedia "N-I (rocket)" (LE-3, N2O4 / A-50, 52,9 kN). */
function rbN1s2(g){const r=.81,zt=2.7,z0=-1.0;rbSkirt(g,r,zt,.55,'whip');rbDeck(g,r,zt,.42,4);bodyCyl(g,r,zt-.55-z0,'white',0,0,(zt-.55+z0)/2,HP,0,0,64);for(let k=0;k<3;k++)part(g,tor(r*1.005,.015,64,6),'alu',0,0,z0+.4+k*(zt-1.35-z0)/2);
  part(g,cyl(r,r*.9,.3,64,true),'alu',0,0,z0-.15,HP,0,0);part(g,cyl(r*.98,r*.88,.3,64,true),'blk',0,0,z0-.15,HP,0,0);part(g,ball(r*.88,40,HP),'foilS',0,0,z0-.2,-HP,0,0).scale.y=.3;rbTanks(g,r*.71,-r*.71,.6);
  around(2,(c,s,a,i)=>part(g,ball(.16,20),i?'tank':'copper',c*.5,s*.5,z0-.45),HP);rbSpheres(g,0,.5,z0-.45);
  {const z=z0-.3;liqEngine(g,0,0,z,.42,1.2,.2);mark(g,.42,0,z-1.3,'LE-3 motoru','LE-3 engine','Mitsubishi yapımı; azot tetroksit ve Aerozine 50 yakar, ikisi karışınca kendiliğinden tutuşur.','Built by Mitsubishi; burns nitrogen tetroxide and Aerozine 50, which ignite on contact.')}}

fleetAdd({atls:['Atlas sürdürücü bölümü (Atlas D / E / F / H)','Atlas sustainer section (Atlas D/E/F/H)',3.05,1500,(g,b,sd,nm)=>rbAtls(g,nm)],blki:['Soyuz üçüncü kademesi (Blok I)','Soyuz third stage (Blok I)',2.66,1500,g=>rbBlki(g)],
  n1s2:['N-I ikinci kademesi (LE-3)','N-I second stage (LE-3)',1.62,1500,g=>rbN1s2(g)]});for(const k of ['atls','blki','n1s2'])RB_KINDS.add(k);
STAGE_N.unshift([/^ATLAS ([DEFH]|\d+[EF]) R\/B$/,'atls'],[/^SL-4 R\/B$/,'blki'],[/^N-1 R\/B$/,'n1s2'],[/^[A-Z0-9-]+ & SL-19 R\/B$/,'rok2']);
// Hesap eski genel kademe (rb) kütlesiyle kalır (KIND_M.rb yok: CLS_M.p). Yayımlanmış kuru kütle (GCAT): Atlas E/F ~3500, Blok I 2410 kg.
Object.assign(KIND_M,{atls:KIND_M.rb,blki:KIND_M.rb,n1s2:KIND_M.rb});Object.assign(PUB_M,{atls:3500,blki:2410});
/* ---- Dokuzuncu tur: Orbital (bugün Northrop Grumman) STAR-2 / GEOStar-2 ve GEOStar-3 sabit yörünge gövdeleri ----
   GEOStar-2 gövde modülü 1,75 × 1,7 × 1,8 m (Y × G × U), yük modülü üstüne oturur; 5,55 kW'a kadar yük gücü, iki çok panelli güneş kanadı.
   Uydu boyu ve açıklık sürüme göre (KeepTrack, kataloğun en yaygın değerleri): Star-2.4 4,3 m boy, 18 m açıklık; Star-2.3 5 m, 18 m; GEOStar-2.4E 5 m, 23 m.
   GEOStar-3: gövde 3,0–3,9 × 2,1 × 2,3 m (üst değer çizilir), açıklık 22 m. Intelsat 15'te iki 2,3 m açılır çanak ve 1,4 m güverte çanağı vardır; öteki uydular için temsilidir.
   Kaynak: Orbital "GEOStar-2 Bus" veri sayfası (manualsdir; gövde ölçüleri, 3325 kg en çok fırlatma kütlesi, 5550 W, uydu geçmişi listesi);
   Orbital "Intelsat 15" bilgi sayfası (çanaklar, kanat başına dört panel); Wikipedia "GEOStar-2" (uydu listesi) ve "GEOStar-3" (gövde ölçüsü, siparişler);
   KeepTrack "Star-2.4", "Star-2.3", "Geostar-2.4E", "Geostar-3"; Gunter's Space Page "Koreasat 6" (Star-2), "SES 8" (GeoStar-2.4), "Thaicom 6" (GeoStar-2.3),
   "SES 18, 19" ve "Al Yah 3" (GEOStar-3). Al Yah 3 KeepTrack'te Star-2.3 yazılı; Gunter ve Wikipedia GEOStar-3 dediği için GEOStar-3 çizilir.
   Galaxy 33/34 on birinci turda eşlendi (aşağıda): Gunter ve Wikipedia GEOStar-3, KeepTrack GEOStar-2.4E diyor. Eutelsat 5 West B'yi yalnız Wikipedia listeliyor, eşlenmez.
   HYLAS 2 (GEOStar-2) ve HYLAS 4 (GEOStar-3) adla GSAT modelinde kalır: bu çizim GSAT'tan ağır, iki uydu için ayrı kütle tipi açılmadı. */
function st2(g,b,nm){nm=nm||'';const g3=/^(SES-19|AL YAH 3|GALAXY 3[34])( |$)/.test(nm),v=g3?[2.1,2.3,3.9,22]:/^GALAXY 30( |$)/.test(nm)?[1.7,1.8,5,23]:/^THAICOM [68]( |$)/.test(nm)?[1.7,1.8,5,18]:[1.7,1.8,4.3,18],[W,D,H,span]=v;
  geoKit(g,b,{W,H,D,mk:'foilG',ny:'foilK',R:1.15,ry:-H*.18,span,n:4,ph:1.7,deck:f=>{quilts(f,2,2,'foilK',.04,57);for(const k of [-1,1])horn(f,k*.42,-D*.28,.26);dishTo(f,0,D*.12,.25,.7,{n:10,s:44})}});
  mark(face(g,'pz',W,H,D),0,-H*.3,.03,'Küçük gövde modülü','Small bus module','GEOStar-2 gövde modülü yalnız 1,75 × 1,7 × 1,8 m’dir; yük modülü bunun üstüne oturur. Daha büyük GEOStar-3’ün tabanı 2,1 × 2,3 m’dir.','The GEOStar-2 bus module is only 1.75 × 1.7 × 1.8 m; the payload module sits on top of it. The larger GEOStar-3 has a 2.1 × 2.3 m base.')}
// st2i aynı çizimdir; yalnız hesaptaki kütle için ayrı tiptir (aşağıda). Menüde yalnız st2 görünür.
{const f=(g,b,sd,nm)=>st2(g,b,nm),t=['Orbital GEOStar-2 / GEOStar-3 sabit yörünge gövdesi','Orbital GEOStar-2 / GEOStar-3 geostationary bus',2.3,3500,f];
  fleetAdd({st2:t,st2i:[t[0],t[1],2.3,3450,f]});kitFor('com','st2','st2i')}
FLEET_N.unshift([/^(KOREASAT 6|SES-[1238]|SES-19|AL YAH 3|AMAZONAS 4A|AZERSPACE 1|HORIZONS-2|MEASAT-3A|MEXSAT 3|OPTUS D[1-3]|SKY MEXICO-1|STAR ONE C3|THAICOM [68]|THOR 5)( \(.*\))?$/,'st2'],
  [/^(INTELSAT (11|15|16|18|23|28)|NSS-9|GALAXY 30)( \(.*\))?$/,'st2i'],
  // gövdesi iki kaynakta yazan, genel modele düşen uydular var olan gövde modellerine (Gunter's Space Page ve KeepTrack bus listeleri)
  [/^(NIMIQ 4|BADR-5|EUTELSAT HOTBIRD 13C|EUTELSAT 7 WEST A)( \(.*\))?$/,'e3k'],[/^(ECHOSTAR 14|HISPASAT 30W-5|NUSANTARA SATU)( \(.*\))?$/,'ssl13']);
// Hesap yerine geçilen tipin kütlesiyle kalır: st2 genel sabit yörünge uydusu (geo), st2i adla eşlenen Boeing 702 (b702).
Object.assign(KIND_M,{st2:KIND_M.geo,st2i:KIND_M.b702});

/* ---- Dokuzuncu tur: yanlış modele düşen gruplar ----
   GRUS (Axelspace, 80 kg optik mikro uydu) ve IRIDE (HEO 70 kg; EAGLET2) metan ölçen 15 kg'lık GHGSat modeliyle, "kızılötesi gaz kamerası" etiketiyle çiziliyordu.
   Kaynak: Gunter's Space Page "GRUS 1A, …" (80 kg, 2,5 m pankromatik); Wikipedia "IRIDE" (HEO 70 kg; HEO ve EAGLET2 alt kümeleri, 39 uydu). Artık genel optik mikro uydu modeliyle çizilirler.
   HY-2 (Haiyang-2A–2E) okyanus dinamiği uyduları COSMO-SkyMed'in radar anteniyle çiziliyordu; HY-2'de sentetik açıklıklı radar yoktur: Ku/C bant radar altimetresi,
   dönen saçılımölçer ve mikrodalga görüntüleyici taşır, tek açılır güneş kanadı vardır (Gunter's Space Page "HY 2"). Gövde ve kanat ölçüleri temsilidir.
   Hesaptaki kütleler eski tiplerde kalır (aşağıdaki Object.assign). */
function hy2(g){const W=1.8,H=1.8,D=3.0;bodyBox(g,W,H,D,['foilG','foilG','foilK','foilG','foilG','foilG'],0,0,0,.025);
  {const f=face(g,'ny',W,H,D);const a=dishTo(f,0,.75,0,.6,{n:10,s:44});mark(a,.3,.2,.1,'Radar altimetresi','Radar altimeter','Deniz yüzeyinin yüksekliğini Ku ve C bantlarında santimetre düzeyinde ölçer; dalga boyu ve rüzgâr hızı da buradan çıkar.','Measures sea-surface height in Ku and C band to a few centimetres; wave height and wind speed come from it too.');
    const s=grp(f,.25,-.75,0);part(s,cyl(.08,.1,.25,24),'alu',0,0,.125,HP,0,0);const d=dishTo(s,0,0,.25,.5,{n:10,s:44});mark(d,.25,.2,.1,'Dönen saçılımölçer','Rotating scatterometer','Dönerek geniş bir şeridi tarar; denizden yansıyan radar sinyalinden rüzgârın hızını ve yönünü bulur.','Spins to sweep a wide swath and finds wind speed and direction from the radar echo off the sea.');
    const m=grp(f,-.55,-.2,0);part(m,cyl(.28,.28,.4,32),'foilS',0,0,.2,HP,0,0);part(m,disc(.26,32),'dark',0,0,.41);mark(m,0,.28,.4,'Mikrodalga görüntüleyici','Microwave imager','Deniz yüzeyi sıcaklığını, su buharını ve yağmuru bulutun içinden ölçer.','Measures sea-surface temperature, water vapour and rain, even through cloud.')}
  {const f=face(g,'py',W,H,D);quilts(f,2,3,'foilG',.03,83);gnss(f,.5,.9,.16);ttc(f,-.5,.9,.12)}starTracker(g,.4,-.6,H/2,.9,0,0);
  {const f=face(g,'nx',W,H,D);radiator(f,0,0,D*.8,H*.7,3,2,.012)}
  wing(g,1,W,3,1.6,1.8,0,0);innards(g,W,H,D,1.8)}
/* GRUS / IRIDE: ~80 kg optik mikro uydu (Gunter's "GRUS 1A"; Wikipedia "IRIDE"); ortak mikro uydu modelinden hafif, GHGSat'ın üçgen bütçesinde */
function eomc(g){const W=.5,H=.55,D=.7;bodyBox(g,W,H,D,['rad','rad','foilK','foilS','foilG','foilG']);
  for(const d of ['px','nx']){const f=face(g,d,W,H,D);radiator(f,0,0,D*.7,H*.6,2,2,.008)}
  {const f=face(g,'ny',W,H,D);part(f,box(.48,.68,.015),'cfrp',0,0,.008);part(f,cyl(.15,.16,.28,40,true),'foilS',0,.1,.15,HP,0,0);part(f,cyl(.14,.14,.28,40,true),'blk',0,.1,.155,HP,0,0);part(f,paraboloid(.135,.03,32),'mirror',0,.1,.03,HP,0,0);part(f,cyl(.035,.035,.035,16),'dark',0,.1,.25,HP,0,0);around(3,(c,s)=>part(f,box(.11,.007,.018),'blk',c*.08,.1+s*.08,.26,0,0,Math.atan2(s,c)));
    mark(f,0,.1,.3,'Küçük teleskop','Small telescope','Büyük uydunun onda biri fiyatına metre düzeyinde görüntü; açık, onlarcasıyla kapatılır.','Metre-class images at a tenth of the price; flying dozens makes up the difference.');patchAnt(f,-.15,-.22,.1);lensCam(f,.15,-.22,.06)}
  {const f=face(g,'py',W,H,D);quilts(f,1,2,'foilK',.015,31);gnss(f,.12,.2,.06);ttc(f,-.12,.2,.05)}
  {const f=face(g,'nz',W,H,D);quilts(f,2,2,'foilG',.015,7);ring(f,.5,.4,12)}
  for(const s of [-1,1]){const Q=grp(g,s*W/2,.1,0);Q.userData.wing=Q.userData.sun=true;part(Q,cyl(.02,.02,.04,12),'alu',s*.02,0,0,0,0,HP);for(let i=0;i<2;i++)solarPanel(Q,.5,s*(.32+i*.56),0,0,.54,.6,.012,'cfrp');if(s>0)panMark(Q,.6,.01,.15)}
  kits(g,.36,[['fpa',0,-.05,.12],['rec',0,.08,-.05],['bat',-.1,0,-.2],['avi',.1,0,-.2]])}
fleetAdd({eomc:['Yer gözlem mikro uydusu (GRUS, IRIDE)','Earth-observation microsatellite (GRUS, IRIDE)',.7,80,g=>eomc(g)],
  hy2:['HY-2 okyanus dinamiği uydusu (Haiyang-2)','HY-2 ocean-dynamics satellite (Haiyang-2)',1.8,1500,g=>hy2(g)]});kitFor('opt','eomc');kitFor('sar','hy2');
FLEET_N.unshift([/^(GRUS|IRIDE)\b/,'eomc'],[/^HAIYANG-2[A-Z]$/,'hy2']);
Object.assign(KIND_M,{eomc:KIND_M.ghgs,hy2:KIND_M.csk}); // hesap eski tiplerin kütlesiyle kalır
/* ---- On birinci tur: ^INTELSAT / ^NSS / ^GALAXY / ^ANIK F / ^DIRECTV / ^ASTRA 1 / ^AMC ad kuralı her uyduyu Boeing 702 çiziyordu ----
   Gövdesi kaynakta yazan Boeing dışı uydular kendi gövde modeline geçer. Çizim var olan modelindir; hesaptaki kütle Boeing 702 (b702) tipinde kalır,
   bu yüzden her biri için menüde görünmeyen bir ikiz tip açılır (st2i gibi). Kaynaklar: KeepTrack bus sayfaları (ssl-1300, ssl-1300-o, ls-1300, fs-1300,
   fs-1300hl, eurostar-3000, a2100, a2100ax, a2100axs, bss-702mp), Wikipedia "SSL 1300", "A2100", "Eurostar (satellite bus)", "Boeing 702",
   Gunter's Space Page ("Intelsat 30, 31", "Astra 1M", "Astra 1N", "Sky-Brasil 1 (Intelsat 32e)", "Anik F1R", "Galaxy 33, 34").
   b702'de kalanlar: Boeing 702HP (Anik F2, DirecTV 11/12, Galaxy 3C), HS-601HP (Galaxy 13), Spacebus 3000B3 (Galaxy 17, NSS-10; model yok),
   Spacebus Neo 200 (Astra 1P; model yok). Galaxy 33/34: Gunter ve Wikipedia GEOStar-3 (KeepTrack GEOStar-2.4E), GEOStar-3 olarak çizilir. */
{const tw={ssl13i:'ssl13',e3ki:'e3k',a21i:'a21',b7mpi:'b7mp'},t={};for(const k in tw){const f=FLEET[tw[k]];t[k]=[f[0],f[1],f[2],FLEET.b702[3],f[4]]}fleetAdd(t);kitFor('com',...Object.keys(tw))}
FLEET_N.unshift([/^(GALAXY (1[689]|28|3[12567])|INTELSAT (14|17|19|20|30|31|34|36|39|40E|90[2456])|DIRECTV ([58]|14)|NSS-12)( \(.*\))?$/,'ssl13i'],
  [/^(INTELSAT (10-02|32E)|ANIK F(1R|3)|DIRECTV 15|ASTRA 1[MN])( \(.*\))?$/,'e3ki'],[/^(AMC-(6|14|15)|ASTRA 1(KR|L)|NSS-11)( \(.*\))?$/,'a21i'],
  [/^INTELSAT (21|22|35E|37E)( \(.*\))?$/,'b7mpi'],[/^GALAXY 3[34]( \(.*\))?$/,'st2i']);
Object.assign(KIND_M,{ssl13i:KIND_M.b702,e3ki:KIND_M.b702,a21i:KIND_M.b702,b7mpi:KIND_M.b702}); // hesap eski Boeing 702 kütlesiyle kalır
// Çizimi nesne adına göre değişen tipler (sürüm, boy, açıklık): inceleme ve yakın görünüm bunlara katalog adını verir, havuz yalnız aynı adla yeniden kullanır (inspect.js, near.js)
const NAME_KINDS=new Set(['czs','cz8a','atls','a21','sb4k','b7mp','st2','a21i','b7mpi','st2i']);
/* ---- On ikinci tur: Inmarsat-5 F1–F4 ve Inmarsat GX5, ad kuralıyla dev örgü çanaklı mobil haberleşme modeline (geom) düşüyordu ----
   Inmarsat-5 F1–F4: Boeing 702HP (Boeing "Inmarsat-5" bilgi notu); ölçüler b7mp açıklamasında. Inmarsat GX5: Spacebus 4000 B2 (Thales Alenia Space
   "Inmarsat GX5 satellite ... now in orbit": "built around the Spacebus 4000 B2 platform", 4 t'un altında); B2 ölçüleri sb4k açıklamasında.
   Hesap geom kütlesinde kalır (ikiz tipler, menüde yok). geom'dan ağır olmasın diye hafif çizim (geoBus lite, sade güverte). */
fleetAdd({b7hg:['Boeing 702HP sabit yörünge gövdesi (Inmarsat-5)','Boeing 702HP geostationary bus (Inmarsat-5)',2.4,FLEET.geom[3],(g,b,sd,nm)=>b7mp(g,b,nm,1)],
  sb4g:[FLEET.sb4k[0],FLEET.sb4k[1],2.4,FLEET.geom[3],(g,b,sd,nm)=>sb4k(g,b,nm,1)]});kitFor('com','b7hg','sb4g');
FLEET_N.unshift([/^INMARSAT 5-F[1-4]$/,'b7hg'],[/^INMARSAT GX5$/,'sb4g']);
Object.assign(KIND_M,{b7hg:KIND_M.geom,sb4g:KIND_M.geom});for(const k of ['b7hg','sb4g'])NAME_KINDS.add(k); // hesap eski geom kütlesiyle kalır
/* ---- Onuncu tur: yanlış modele düşen gruplar ----
   GNOMES (PlanetiQ), TIANMU-1 ve YUNYAO-1 GNSS radyo örtülme (RO) uydularıdır; HawkEye 360'ın "üç uydu aynı sinyali dinler" etiketli modeliyle çiziliyordu.
   Kaynak: Gunter's Space Page "GNOMES 1-20" (Blue Canyon X-SAT/ESPA mikro uydu, 41 kg), eoPortal "GNOMES" (~30 kg, üç eksenli, yere bakan S/X antenleri),
   Gunter's "Tianmu-1 01-22" (GNSS RO, açılır güneş panelleri), eoPortal "Yunyao" (Chang Guang yapımı nano uydular, GNSS RO).
   Boy ve kanat temsilidir (KeepTrack GNOMES-5: ~0,3 m gövde). RO antenleri yörünge yönünde öne ve arkaya, ufka bakar; konum için tepede bir GNSS anteni vardır.
   PARUS-6U1 (PARUS-T3) Taipei Tech'in 6U küp uydusudur
   (nanosats.eu, SatNOGS); Rus Parus uydularının 8 m'lik silindir modeline düşüyordu. Himawari, Elektro-L, GEO-KOMPSAT ve MTG GOES modeliyle
   GOES-R'ye özgü 8 m manyetometre kolu, Güneş teleskopları (SUVI/EXIS) ve yıldırım haritalayıcısıyla (GLM) çiziliyordu (NOAA GOES-R "Spacecraft" sayfası);
   bu parçalar onlarda çizilmez. Gövde ve görüntüleyici temsilidir. Hesaptaki kütleler eski tiplerde kalır. */
function gnro(g){const W=.3,H=.3,D=.45;bodyBox(g,W,H,D,['rad','rad','foilK','dark','foilK','foilK'],0,0,0,.012);
  for(const z of [1,-1]){const f=grp(g,0,-.02,z*D/2,-.25,z>0?0:PI,0);part(f,cbox(.26,.2,.02,.004),'white',0,0,.01);for(let i=0;i<4;i++)for(let j=0;j<2;j++)part(f,box(.045,.045,.006),'gold',(i-1.5)*.06,(j-.5)*.08,.023);
    if(z>0)mark(f,.1,.1,.03,'Örtülme antenleri (önde ve arkada)','Occultation antennas (fore and aft)','Ufka bakar: GNSS sinyali atmosferden geçerken bükülür; bükülmeden sıcaklık, basınç ve nem profili çıkar.','Look at the horizon: GNSS signals bend as they pass through the atmosphere, and the bending gives temperature, pressure and humidity profiles.')}
  {const f=face(g,'py',W,H,D);gnss(f,0,.08,.12);mark(f,0,.08,.03,'GNSS alıcı anteni','GNSS receiver antenna','Uydunun kendi konumunu ve saatini metre ve nanosaniye düzeyinde bulur.','Gives the satellite its own position to metres and time to nanoseconds.');part(f,box(.12,.1,.01),'cell',0,-.12,.005)}
  {const f=face(g,'ny',W,H,D);patchAnt(f,-.07,.1,.07);patchAnt(f,.07,.1,.07);mark(f,.07,.1,.02,'S/X bant yama anten','S/X-band patch antenna','Görev verisini yere indirir.','Sends payload data to the ground.')}
  for(const s of [-1,1]){const Q=grp(g,s*W/2,.12,0);Q.userData.wing=Q.userData.sun=true;solarPanel(Q,.3,s*.17,0,0,.3,.42,.008,'cfrp');if(s>0)panMark(Q,.17,.008,.1)}
  kits(g,.24,[['rec',0,0,.1],['bat',-.06,0,-.08],['avi',.06,0,-.1]])}
fleetAdd({gnro:['GNSS radyo örtülme mikro uydusu (GNOMES, Tianmu-1, Yunyao-1)','GNSS radio-occultation microsatellite (GNOMES, Tianmu-1, Yunyao-1)',.3,30,g=>gnro(g)],
  gwx:['sabit yörünge hava uydusu (Himawari, Elektro-L, GEO-KOMPSAT, MTG)','geostationary weather satellite (Himawari, Elektro-L, GEO-KOMPSAT, MTG)',2.4,2900,(g,b,sd,nm,o)=>FLEET.goes[4](g,b,sd,nm,o,true)],
  c6u:['6U küp uydu (PARUS-6U)','6U CubeSat (PARUS-6U)',.37,800,(g,b,sd,nm,o)=>MODEL_BUILD.cube(g,CUBE_B,sd,'',{...o,cu:cubeU(12)})]});
FLEET_N.unshift([/^(GNOMES|TIANMU-1|YUNYAO-1)\b/,'gnro'],[/^PARUS-6U/,'c6u'],[/^(HIMAWARI|ELEKTRO-L|GEO-KOMPSAT|METEOSAT-12|MTG-)/,'gwx']);kitFor('wx','gwx');
Object.assign(KIND_M,{gnro:KIND_M.hawk,c6u:KIND_M.cylsat,gwx:KIND_M.goes}); // hesap eski tiplerin kütlesiyle kalır
