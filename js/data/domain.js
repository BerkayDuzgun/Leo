'use strict';
/* Alan verisi: fiziksel sabitler, iş modelleri, bantlar, temsili katalog, yer istasyonları */
const D2R=Math.PI/180;
/* ============ domain data ============ */
const MU=398600.4418, RE=6378.137, J2=1.08263e-3;
// f: [launch, dev, ground, opex, insurance, primary, secondary, gov, data, partner]  (M USD)
const TYPES={
 manufacturing:{tr:'Uzay Üretimi',en:'In-space Manufacturing',r:[400,600],dtr:'Mikro yerçekiminde fiber, kristal, ilaç üretimi',den:'Fibre, crystal and pharma production in microgravity',p:{alt:450,inc:51.6,mass:1800,count:1,life:7,crewed:false},f:[18,45,4,9,1.5,22,4,8,2,3]},
 servicing:{tr:'Yörüngede Servis',en:'On-orbit Servicing',r:[500,800],dtr:'Yakıt ikmali, onarım, ömür uzatma',den:'Refuelling, repair, life extension',p:{alt:600,inc:53,mass:900,count:2,life:8,crewed:false},f:[14,60,5,8,2,24,5,12,1,3]},
 tourism:{tr:'Uzay Turizmi',en:'Space Tourism',r:[300,500],dtr:'Mürettebatlı yörünge konaklaması',den:'Crewed orbital stays',p:{alt:420,inc:51.6,mass:12000,count:1,life:10,crewed:true},f:[120,380,15,60,12,150,25,20,5,15]},
 lab:{tr:'Araştırma Laboratuvarı',en:'Research Laboratory',r:[350,450],dtr:'Ticari mikro yerçekimi deney platformu',den:'Commercial microgravity research platform',p:{alt:400,inc:51.6,mass:4500,count:1,life:10,crewed:true},f:[60,150,8,30,5,30,8,45,6,8]},
 internet:{tr:'Uydu İnterneti ve Haberleşme',en:'Satellite Internet & Comms',r:[500,1200],dtr:'Geniş bant takımuydu',den:'Broadband constellation',p:{alt:550,inc:53,mass:300,count:60,life:6,crewed:false},f:[45,90,25,22,4,70,10,15,3,8]},
 eo:{tr:'Yer Gözlem',en:'Earth Observation',r:[450,800],dtr:'Optik ve radar görüntüleme, veri analitiği',den:'Optical and radar imaging, data analytics',p:{alt:520,inc:97.5,mass:120,count:12,life:5,crewed:false},f:[9,28,4,6,1,7,1.5,5,3,1]},
 debris:{tr:'Uzay Çöpü Temizliği',en:'Debris Removal',r:[400,1000],dtr:'Aktif enkaz yakalama ve yörüngeden indirme',den:'Active capture and de-orbit of debris',p:{alt:800,inc:98.6,mass:500,count:1,life:5,crewed:false},f:[8,55,3,5,1.5,12,2,18,1,2]},
 depot:{tr:'Yakıt Deposu ve Lojistik',en:'Fuel Depot & Logistics',r:[300,600],dtr:'Yörüngede yakıt depolama ve aktarma',den:'Propellant storage and transfer in orbit',p:{alt:500,inc:53,mass:3000,count:1,life:10,crewed:false},f:[35,110,5,12,3,28,5,20,1,6]},
 mining:{tr:'Uzay Madenciliği Destek Üssü',en:'Space Mining Staging Hub',r:[300,500],dtr:'Asteroit/Ay kaynakları için LEO işleme ve aktarma üssü',den:'LEO processing and transfer hub for asteroid/lunar resources',p:{alt:400,inc:28.5,mass:2500,count:1,life:8,crewed:false},f:[30,140,6,15,3,10,4,25,3,6]}
};
const BANDS={
 L:{n:'L (1–2 GHz)',risk:42,tr:'Mobil uydu hizmetleri, IoT. Yağmurdan neredeyse etkilenmez, bant genişliği dar.',en:'Mobile satellite services, IoT. Almost immune to rain, narrow bandwidth.'},
 S:{n:'S (2–4 GHz)',risk:30,tr:'Telemetri ve komut için standart. Güvenilir, düşük veri hızı.',en:'The standard for telemetry and command. Reliable, low data rate.'},
 C:{n:'C (4–8 GHz)',risk:38,tr:'Hava koşullarına dayanıklı; karasal 5G ile paylaşım baskısı var.',en:'Weather-robust; under sharing pressure from terrestrial 5G.'},
 X:{n:'X (8–12 GHz)',risk:30,tr:'Yer gözlem veri indirme bağlantısı için yaygın. Dengeli seçim.',en:'Common for Earth-observation downlink. A balanced choice.'},
 Ku:{n:'Ku (12–18 GHz)',risk:50,tr:'Geniş bant hizmet. Yağmur sönümüne orta derecede duyarlı.',en:'Broadband service. Moderately sensitive to rain fade.'},
 Ka:{n:'Ka (26–40 GHz)',risk:62,tr:'En yüksek kapasite. Yağmur sönümü yüksek; uyarlamalı kodlama ve yedek bağlantı gerekir.',en:'Highest capacity. Strong rain fade; needs adaptive coding and a backup link.'}
};
const PROP={none:{tr:'İtki yok',en:'No propulsion',pts:4},chem:{tr:'Hidrazin (kimyasal)',en:'Hydrazine (chemical)',pts:2},green:{tr:'Yeşil yakıt (ör. AF-M315E, su)',en:'Green propellant (e.g. AF-M315E, water)',pts:6},elec:{tr:'Elektrikli (iyon / Hall)',en:'Electric (ion / Hall)',pts:8}};
// [name, altitude km, inclination °, class a=active p=defunct d=debris, note]
const CAT=[
 ['ISS',415,51.6,'a'],['Tiangong',390,41.5,'a'],['Hubble',525,28.5,'a'],
 // Filo irtifaları: Aralık 2026 CelesTrak kayıtlarındaki ortanca (Starlink 2026'da 550 km'den ~465–485 km'ye indi)
 ['Starlink 43°',483,43,'a','c'],['Starlink 53.2°',463,53.2,'a','c'],['Starlink 70°',475,70,'a','c'],['Starlink 97.6°',466,97.6,'a','c'],
 ['Kuiper',630,51.9,'a','c'],['OneWeb',1200,87.9,'a','c'],['Iridium NEXT',780,86.4,'a','c'],['Planet Dove',470,97.4,'a','c'],['ICEYE',570,97.7,'a','c'],
 ['Sentinel-1A',693,98.18,'a'],['Sentinel-2A',786,98.62,'a'],['Sentinel-3A',814,98.65,'a'],['Sentinel-6',1336,66,'a'],
 ['Landsat 8',705,98.2,'a'],['Landsat 9',705,98.2,'a'],['NOAA-20',824,98.7,'a'],['Suomi NPP',824,98.7,'a'],['MetOp-C',817,98.7,'a'],
 ['TerraSAR-X',514,97.44,'a'],['RADARSAT-2',798,98.6,'a'],['COSMO-SkyMed',619,97.86,'a'],['SAOCOM 1A',620,97.9,'a'],['KOMPSAT-5',550,97.6,'a'],
 ['GCOM-W1',700,98.2,'a'],['WorldView-3',617,97.9,'a'],['Cartosat-3',509,97.5,'a'],['Göktürk-1',695,98.1,'a'],['Göktürk-2',685,98.1,'a'],['İMECE',680,98,'a'],
 ['Envisat',765,98.4,'p'],['ADEOS-II',800,98.6,'p'],['ALOS',690,98.2,'p'],['Sentinel-1B',693,98.18,'p'],['SPOT-2',790,98.7,'p'],
 ['Fengyun-1C',850,98.8,'d','f'],['Cosmos-2251',790,74,'d','f'],['Iridium 33',780,86.4,'d','f'],['NOAA-16',850,98.9,'d','f'],
 ['SL-16 R/B',840,71,'d'],['CZ-4 R/B',720,98.5,'d'],['Delta II R/B',600,97.8,'d'],['H-IIA R/B',600,98,'d'],['PSLV R/B',630,97.8,'d']
];
const g=(h,m,s)=>Math.exp(-0.5*((h-m)/s)**2);
// Illustrative relative density of tracked objects (0-100), shaped after the known LEO population peaks.
// TLE/OMM ile yeterince büyük bir katalog yüklüyse (tle.js → tleDens) gerçek veri kullanılır.
const dens=h=>{const t=typeof tleDens==='function'?tleDens(h):null;return t??densModel(h)};
const densModel=h=>Math.min(100,5+100*g(h,475,28)+18*g(h,370,45)+20*g(h,600,60)+62*g(h,810,75)+28*g(h,1200,30)+30*g(h,1450,70)+10*g(h,1000,110));
const DECAY=[[160,0.001],[200,0.005],[300,0.1],[400,1],[500,5],[600,20],[700,60],[800,150],[900,400],[1000,1000],[1200,2500],[1500,8000],[2000,30000]];
function decayYears(h){ // natural orbit lifetime, typical satellite, mean solar activity (order of magnitude)
  h=clamp(h,160,2000);
  for(let i=1;i<DECAY.length;i++){const[a,ya]=DECAY[i-1],[b,yb]=DECAY[i];if(h<=b){const t=(h-a)/(b-a);return Math.exp(Math.log(ya)+t*(Math.log(yb)-Math.log(ya)))}}
  return 30000;
}
const ST={ankara:['Ankara',39.9,32.9],svalbard:['Svalbard',78.2,15.4],kiruna:['Kiruna',67.9,21.0],fairbanks:['Fairbanks',64.8,-147.7],punta:['Punta Arenas',-53.2,-70.9],hbk:['Hartebeesthoek',-25.9,27.7],singapore:['Singapore',1.35,103.8],awarua:['Awarua',-46.5,168.4],troll:['Troll',-72.0,2.5]};
const ISP={none:0,chem:220,green:250,elec:1500};
const FREQ={L:1.5,S:2.2,C:6,X:8.2,Ku:12,Ka:26},ATM={L:.5,S:.5,C:1,X:1.5,Ku:3,Ka:6};
const LCL={ride:{tr:'Paylaşımlı fırlatma (rideshare)',en:'Rideshare',ppk:6500},small:{tr:'Küçük özel fırlatıcı',en:'Dedicated small launcher',ppk:25000},heavy:{tr:'Orta/ağır özel fırlatıcı (dolu kapasite)',en:'Dedicated medium/heavy launcher (full capacity)',ppk:4000}};
const T0=new Date(),GM=((280.46061837+360.98564736629*(T0.getTime()/864e5+2440587.5-2451545))%360+360)%360*D2R;
