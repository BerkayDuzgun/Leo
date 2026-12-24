'use strict';
/* Yakından Dünya: tek parça doku ~10 km/piksel olduğu için yaklaşınca bulanıklaşır. Bu katman, harita uygulamaları gibi
   görünen bölgeyi karolara böler. Düzey 7'ye kadar NASA GIBS (Blue Marble gündüz, Black Marble gece, 500 m/piksel), daha
   yakında Esri World Imagery (1 m/piksel ve altı) ya da EOX'un Sentinel-2 bulutsuz birleştirmesi (10 m/piksel, 2016, CC BY 4.0) yüklenir.
   Karo gelene kadar yüklü en yakın üst karo, o da yoksa tek parça doku gösterilir; ağ yoksa eski görünüm sürer. */
const GIBS='https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/';
/* Esri görüntüsü: yayındaki site için ücretsiz bir ArcGIS anahtarı gerekir (developers.arcgis.com; anahtarı site adresiyle sınırlayın).
   Anahtar yoksa yalnız kendi bilgisayarınızda açıktır, yayındaki site Sentinel-2 ile sürer. */
const ESRI_KEY='',ESRI_ON=!!ESRI_KEY||/^(localhost|127\.|\[::1\]|$)/.test(location.hostname);
// Sunucu HTTP/1.1 ile çalışır, tarayıcı adres başına 6 bağlantı açar: karolar Esri'nin iki adresine bölünür
const esriAt=(h,q)=>ESRI_KEY?`https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/${q}&token=${ESRI_KEY}`:`https://${h%2?'server':'services'}.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/${q}`;
const esriURL=(m,x,y,h=0)=>esriAt(x+y+h,`tile/${m}/${y}/${x}?blankTile=false`);
const EOX='https://tiles.maps.eox.at/wms?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=s2cloudless&STYLES=&SRS=EPSG:4326&FORMAT=image/jpeg&WIDTH=512&HEIGHT=512&BBOX=';
const TILE_SRC={d:(z,x,y)=>z>7?EOX+[-180+x*288/2**z,90-(y+1)*288/2**z,-180+(x+1)*288/2**z,90-y*288/2**z].join():`${GIBS}BlueMarble_ShadedRelief_Bathymetry/default/500m/${z}/${y}/${x}.jpeg`,n:(z,x,y)=>`${GIBS}VIIRS_Black_Marble/default/2016-01-01/500m/${z}/${y}/${x}.png`};
// Ayrıntılı görüntünün bulunduğu yerler: 180° kenarı ve kutuplar dışında kalan karolar
const tileFine=n=>TL.esri?n.N-n.D>=-84&&n.N<=84:n.W>=-179.5&&n.W+n.D<=179.7&&n.N-n.D>=-60&&n.N<=82,tileHas=(n,k)=>n.z<=7||(k==='d'&&tileFine(n));
const TL={node:new Map(),ready:[],want:[],busy:[0,0],frame:0,err:[0,0],pause:[0,0],esri:ESRI_ON,on:false,grp:null,max:170,nx:{value:0},load:new Map(),mc:new Map(),map:new Map(),okAt:-1e9,off:0},TILE_Z=()=>TL.esri?17:13,TILE_ALT=9,TILE_PX=1.25; // TILE_ALT: bu yüksekliğin (bin km) üstünde tek parça doku yeter

/* Işıklandırma tek parça doku ile karolarda aynıdır, geçiş belli olmasın.
   x: yakından bakışta gece aydınlatması (0–1). Uzayda gece yüzey görünmez; yaklaşınca yer seçilsin diye arşiv görüntüsü ay ışığı tonunda açılır. */
/* Işık doğrusal uzaydadır (ekrana sRGB'ye çevrilerek çıkar). Eski sürümdeki %30'luk taban ışığı, Güneş ufka inerken yeri gün ortasının
   yarısı parlaklığında tutuyordu: gündüz-gece sınırı geniş ve gri görünüyordu. Şimdi doğrudan ışık Güneş'in yüksekliğiyle söner ve havada
   uzun yol aldıkça kızarır (sunT: Rayleigh sönümü), mavi gök ışığı ayrıca eklenir. Bulutlar (space.js) aynı işlevi kullanır. */
const SUN_T=`vec3 sunT(float d){return exp(-vec3(.04,.085,.19)*(1./(max(d,0.)+.055)-1.));}`; // d: Güneş'in yüksekliğinin sinüsü; tepedeyken 1, ufukta koyu kızıl
const EARTH_LIT=`${SUN_T}
float h3(vec3 p){p=fract(p*.3183099+.1)*17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 earthLit(vec3 day,vec3 night,float hasN,float w,vec3 n,vec3 v,vec3 s,float x){
float d=dot(n,s),k=smoothstep(-.1,.08,d),nv=clamp(dot(n,v),0.,1.),lw=smoothstep(.04,-.2,d);
/* Uzaktan (bütün Dünya, ~4000 km üstü; fa: 0 → 1): DSCOVR EPIC ve Himawari tam disk görüntülerinde açık deniz tek düze koyu mavidir. Blue Marble ise kıta sahanlığını
   (Kuzey Denizi, Sunda, Arafura, Patagonya) derin denizin ~13 katı parlak açık mavi boyar: uzaktan bakınca kıyılar geniş açık mavi kuşakla çevriliydi. Su pikseli derin deniz
   rengine çekilir, parlaklık farkının yalnız dördüncü kökü kalır (sığ deniz ~2 kat açık). Yakın görünüm (karolar, Sentinel-2 denizi) değişmez. */
float fa=smoothstep(.6,1.4,length(cameraPosition)/length(vW)-1.),ol=dot(day,vec3(.2126,.7152,.0722));day=mix(day,vec3(.0016,.0042,.019)*pow(max(ol,1e-4)/.0045,.25),w*fa*smoothstep(.2,.1,ol)); // −0,10 sivil, −0,21 denizci, −0,31 astronomik alacakaranlığın sonu
/* Şehir ışıkları: uzay istasyonu fotoğraflarında çoğu sodyum lambasının turuncu-sarısıdır; parlak merkezler (yoğun ışık, yeni LED'ler) beyaza kayar.
   Eskiden hepsi aynı soluk krem rengindeydi. Yakına inince (x) yer ay ışığı tonunda belli belirsiz açılır; eskiden gündüzün yarısına varıyor,
   400 km'den bakınca gece yüzü bulutlu bir gündüz gibi görünüyordu. Şimdi en fazla gündüzün ~%8'i: ışıklar öne çıkar, yer yine seçilir. */
float L=1.-exp(-2.2*max(night.r-night.b*.5-.004,0.));night=mix(vec3(1.,.5,.15),vec3(1.,.82,.6),smoothstep(.35,.95,L))*L*lw*mix(1.,.55,x)+day/(1.+3.*day)*mix(vec3(.016,.024,.046),vec3(.06,.075,.11),x); // alacakaranlık koyulaştıkça yanar. Gece tabanı parlak zemini sıkıştırır (day/(1+3·day)): kar ve buz
// (Grönland, Antarktika) gece yüzünde açık gri-beyaz parlıyordu; koyu kara ve deniz aynı kalır, kar ~3,5 kat sönükleşir
vec3 T=sunT(d),lit=day*max(1.2*pow(max(d,0.),.75)*T+vec3(.55,.7,1.)*.07*smoothstep(-.2,.3,d),vec3(.1*x)); // Güneş + gök ışığı
vec3 col=mix(mix(day*mix(.07,.12,x),night,hasN),lit,k),hv=normalize(s+v);
col+=day*vec3(.3,.38,.6)*.06*smoothstep(-.21,0.,d)*(1.-k); // alacakaranlıkta gök yeri mavimsi aydınlatır; denizci alacakaranlığıyla söner
/* Denizde güneş parıltısı (Cox–Munk): dalga yüzeylerinin eğimi rüzgârla dağılır; Güneş'i göze yansıtan eğimin olasılığı × Fresnel yansıması.
   Tepede yuvarlak ve parlak, alçak Güneş'te ufka doğru uzar ve kızarır (sunT). Yalnız açık suda: deniz buzu ve kar (parlak zemin) yansıtmaz. Bulutlar üstten örter. */
float hn=max(dot(n,hv),.05),t2=(1.-hn*hn)/(hn*hn),F=min(.02+.98*pow(1.-clamp(dot(hv,v),0.,1.),5.),.05),g=0.; // F: alçak açıda yansıma artar; ekran doymasın diye sınırlı
if(t2<.5){float r=mix(.6,1.5,n3(n*vec3(23.,31.,27.)));g=F*(exp(-t2*70./r)*mix(8.,10.,fa)+exp(-t2*260./r)*mix(90.,12.,fa))/(r*hn*hn*hn*hn);} // uzaktan keskin, doymuş beyaz çekirdek yok: EPIC ve Himawari'da parıltı bulutlardan sönük, yumuşak gri-beyaz bir lekedir // r: rüzgârın yer yer değişen pürüzü; durgun yerler keskin ve parlak
col+=T*sunT(nv)*vec3(1.,.93,.8)*(1.-exp(-g))*w*(1.-smoothstep(.12,.3,dot(day,vec3(.3,.59,.11))))*smoothstep(0.,.04,d); // sunT(nv): yansıyan ışık da havadan geçer

/* fs: Güneş'e doğru bakılıyor mu (ileri saçılma). Gece-gündüz sınırındaki pus en çok Güneş'e doğru bakınca parlak ve kızıldır (ISS'ten gün batımı ufku).
   Güneş yandayken ya da arkadayken (Himawari'de şafak kenarı) eskiden diskin kenarı boyunca geniş, pembe-kahverengi bir sis görünüyordu; orada pus sönük ve mavimsidir. */
float hz=pow(1.-nv,4.5),fs=smoothstep(-.6,.3,-dot(v,s));col=mix(col,mix(vec3(.42,.66,1.),vec3(.95,.5,.28),smoothstep(-.16,0.,d)*(1.-smoothstep(.04,.24,d))*.55*mix(.25,1.,fs))*(.01+.99*smoothstep(-.12,.18,d)*mix(mix(.35,1.,fs),1.,smoothstep(.05,.25,d))),hz*.8); // ufka doğru hava pusu; gece yarısında hava karanlıktır
return col;}`;
/* Deniz buzu: NASA'nın uydu ölçümü (AMSR2, GIBS) 2019–2023 aylık ortalaması, data/sea-ice-*.png (üç ay bir dosyada, kanal başına bir ay, 0,25°).
   Saat tarihine göre iki komşu ay karıştırılır (ay ortaları arasında doğrusal): buz kenarı sıçramaz. Blue Marble'da deniz buzu yoktu, kutup denizleri yıl boyu açık görünüyordu.
   Buz beyaz-gri, buzul karından sönüktür; yer yer çatlak ve parçalı (iki ölçekte gürültü, yalnız ekranda seçilebildiğinde). Yalnız denizde (su maskesi); buzun üstünde güneş parıltısı yok.
   Tek parça doku ve karolar aynı işlevi ve aynı dünya koordinatını kullanır: yakına inince ek yeri olmaz. Gece yüzünde kar gibi sönük kalır (earthLit). */
/* Mevsimlik kar: Blue Marble ve Sentinel-2 yaz görüntüleridir, Ocak'ta da Alpler, Kanada ve Sibirya karsız görünüyordu. NASA MODIS'in karla örtülü alan yüzdesinin
   2019–2023 aylık ortalaması (data/snow-*.png, 0,25°, tools/snow.mjs) deniz buzuyla aynı ay karışımıyla okunur. Görüntüde yükseklik yok; kar önce çıplak yere düşer: parlak ve yeşil olmayan pikseller (kaya, dağ çayırı, hasattan sonra tarla)
   az karda bile beyazlar, yeşil vadi ve koyu orman ancak tam örtüde kısmen grileşir (kışın MODIS görüntüsünde Alplerin vadileri ve ormanlar koyu kalır). Tam örtüde (kuzey ormanı, Şubat) orman da kısmen grileşir; karın tonu pikselin parlaklığını izler: orman alacalı, gölgeli yamaç gri kalır, kabartı seçilir.
   Su maskesi ~10 km'liktir: tümüyle karlı yerde (%85'in üstü) küçük göller de kara gibi işlenir (donmuştur; yoksa karlı arazide maskenin baklava biçimli lekeleri kalıyordu).
   MODIS büyük göllerde ve denizde kar ölçmez (0), kıyı hücresi bu yüzden eşiğin altında kalır. Kalıcı buzul ve buz örtüsü görüntüde zaten beyazdır, karartılmaz. */
const SEA_ICE=`uniform sampler2D iceA,iceB,snA,snB;uniform vec3 iceCA,iceCB;uniform float iceF;varying vec3 vO;
float snowAt(vec2 g){return mix(dot(texture2D(snA,g).rgb,iceCA),dot(texture2D(snB,g).rgb,iceCB),iceF);}
vec3 snowOn(vec3 day,float f,float w){if(f<.01)return day;float lw=smoothstep(.3,.7,w)*smoothstep(.97,.85,f),l=dot(day,vec3(.2126,.7152,.0722)),s=smoothstep(.015,.12,l)*mix(1.,.35,smoothstep(.02,.2,(day.g-day.r)/(day.g+day.r+1e-4)));
day=mix(day,max(day,vec3(.84,.87,.92)*clamp(.3+l*5.,.3,1.)),smoothstep(0.,.3,f-(1.-s)*.8)*mix(.4,1.,s)*(1.-lw));return day;}
float seaIce(vec2 g){return mix(dot(texture2D(iceA,g).rgb,iceCA),dot(texture2D(iceB,g).rgb,iceCB),iceF);}
vec3 iceOn(vec3 day,float c,inout float w){if(c<.02||w<.01)return day;vec3 p=vO*6371.;float l=length(fwidth(p)),q1=clamp(1.5-l*.3,0.,1.),q2=clamp(1.5-l*1.2,0.,1.),q0=clamp(1.5-l*.02,0.,1.); // l: piksel başına km
float t=.5+(n3(p*.15)-.5)*.6*q1+(n3(p*.6)-.5)*.4*q2,e=.5+(n3(p*.02)-.5)*q0,a=smoothstep(.15,.7,c+(e-.5)*.3+(t-.5)*.2)*w;
float k=smoothstep(.96,.995,1.-abs(n3(p*vec3(.3,.12,.3)+7.)*2.-1.))*q2*.6*(1.-.6*smoothstep(.85,1.,c)); // k: buz arasındaki açık su yarıkları
w*=1.-a*(1.-k);return mix(day,mix(vec3(.47,.51,.56)*(.72+.45*smoothstep(.2,.8,t))*mix(.8,1.,smoothstep(.5,1.,c)),day,k),a);}`;
const EARTH_VERT=`#include <common>
#include <logdepthbuf_pars_vertex>
varying vec2 vUv;varying vec3 vN;varying vec3 vW;varying float vC;varying vec3 vO;
void main(){vUv=uv;vO=normal;vC=sqrt(max(1.-normal.y*normal.y,0.));vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
#include <logdepthbuf_vertex>
}`;
const TILE_FRAG=`#include <logdepthbuf_pars_fragment>
uniform sampler2D tA,tB,tN,waterT,tR,dGain;uniform vec4 xA,xB,xN,xG,xR;uniform float mixK,hasNight,fA,fB,nx;uniform vec3 sun;varying vec2 vUv;varying vec3 vN;varying vec3 vW;varying float vC;
${EARTH_LIT}
${SEA_ICE}
/* f: 1 Sentinel-2, 2 Esri, 0 ve −1 NASA (−1: ayrıntılı karo bekleniyor). Uzaktan görünen her şey Blue Marble'dır (tek parça doku ve GIBS); Sentinel-2 ona uydurulur.
   Aynı yerin iki görüntüsü 12 bölgede (çöl, orman, dağ, tarla, kıyı) karşılaştırılıp kanal başına eğri bulundu: Sentinel-2 parlak yerde Blue Marble'ın 1,5–2,4 katıdır,
   koyu ormanda fazla mavi taşır (mavi kanal karanlıkta daha dik söner). Beyaz beyaz kalsın diye üç kanal beyazda aynı yere varır; tuz gölü morarmaz. Çöl bu eğriyle ~1,45 kat parlak
   ve fazla sarı kalır: onu Dünya'ya bağlı bir kazanç dokusu düzeltir (data/desert-gain.png, tools/desert.mjs; Blue Marble / Sentinel-2, 0,25°'lik ortalamalar).
   Doku karodan bağımsız ve süzülerek okunur: karo kenarında ek yeri olmaz. Soluk pikselde yalnız parlaklık düzelir (renk kaymaz, morarmaz);
   beyazda (tuz, kar, bulut: mavi ≈ kırmızı) hiçbir şey değişmez. Eski ayar Sentinel-2'yi bir de 2–5 kat parlatıyordu: 250 km'nin altına inince yer birden turuncuya dönüyordu.
   Deniz Sentinel-2'de koyu gri, Blue Marble'da batimetrili mavidir. Su pikseli (kıyı maskesi, koyu ve mavimsi) Blue Marble'ın sığ deniz tonuna boyanır, dalgası ve bulanıklığı kalır;
   NASA karosu (500 m) temiz deniz olan yerde açıkta onun rengine geçilir. Kıyıdaki karışık (kara + deniz) NASA pikselleri kullanılmaz: eskiden 80 km'den kıyı boyunca bulanık bir kuşak görünüyordu.
   30–90 km'den yakında NASA denizi kullanılmaz, orada bulanıktır. */
vec3 gRef,gDes;float wRef,dRef,gLk;vec2 cS;
/* Kutuplara yaklaştıkça bir boylam derecesi yerde daralır (cos enlem); karo dokusu ise boylamca eşit aralıklıdır. Ekrandaki bir piksel çok sayıda doku sütununa
   denk gelince GPU kaba mip seviyesine iner ve enlem yönünde de bulanıklaştırır: kutup noktasında koyu bir leke ve ışınsal çizgiler çıkıyordu.
   Boylam yönündeki türev cos(enlem) ile küçültülür: doku yerdeki gerçek ölçeğiyle örneklenir. */
vec4 tx(sampler2D t,vec2 u){return textureGrad(t,u,dFdx(u)*cS,dFdy(u)*cS);}
float blu(vec3 c){return smoothstep(.58,.7,c.b/(c.r+c.g+c.b+1e-4));}
/* Ortalama, kıyıya ~10 km kalınca karayı da içine aldığından söner; geniş gölgeler (Marmara'nın kuzey çukuru, Bahamalar'da sığlık duvarı) 10 km'den de geniştir.
   Yere yakınken (yükseklik ~1200 km'nin altı) temiz denizin parlaklığı açık deniz aralığına (Blue Marble'da ~0,04–0,07) sıkıştırılır: renk tonu kalır, koyu lekeler ve çizgiler kalkar.
   Uzaktan görünüm değişmez. */
vec3 band(vec3 c){float l=dot(c,vec3(.2126,.7152,.0722)),a=length(cameraPosition)-length(vW);return c*mix(1.,clamp(l,.04,.07)/max(l,1e-4),blu(c)*wRef*(1.-smoothstep(.3,1.2,a)));}
vec3 fine(vec3 c,float f){if(f<.5)return c;if(f>1.5)return pow(c,vec3(.9))*1.3;
const vec3 h=vec3(0.,.1,2.7);vec3 land=.6*(1.+h)*pow(c,vec3(.91,.97,1.59))/(1.+h*c);float bq=land.b/(land.r+1e-4);land*=mix(vec3(1.),mix(gDes,vec3(dot(gDes,vec3(.3,.59,.11))),smoothstep(.55,.85,bq)),smoothstep(.95,.85,bq)); // çöl kazancı (yukarıya bkz.)
float gl=dot(land,vec3(.2126,.7152,.0722));land=mix(land,c*.95,smoothstep(.6,.95,min(c.r,min(c.g,c.b)))); // buz ve kar: eğri beyazı 0,6'ya indiriyordu (Grönland yakından gri, uzaktan Blue Marble'da ~0,95 beyaz); her kanalı parlak pikseller Blue Marble'ın beyazına çekilir, çöl ve kum (mavisi düşük) değişmez
float cy=smoothstep(.55,.8,(c.g-c.r)/(c.g+c.r+1e-4))*smoothstep(.6,.85,c.b/(c.g+1e-4))*smoothstep(.045,.08,dot(c,vec3(.3,.59,.11)));land.b=mix(land.b,land.g*c.b/(c.g+1e-4),cy); // cy: turkuaz sığ su (resif, sığlık; kıyı içindeki koyu bulanık su değil); mavi kanalın eğrisi onu yeşile çeviriyordu, mavi/yeşil oranı korunur
float k=smoothstep(.55,.7,gRef.b/(gRef.r+gRef.g+gRef.b+1e-4))*(1.-gLk),q=c.b/(c.g+.002),l=dot(c,vec3(.3,.59,.11)),mx=max(c.r,max(c.g,c.b)); // k: NASA burada temiz deniz gösteriyor (gölde değil)
float gw=k*wRef*smoothstep(.2,.13,l)*smoothstep(.62,.47,(mx-min(c.r,min(c.g,c.b)))/(mx+1e-4))*smoothstep(.95,1.08,q); // gw: Sentinel-2'de güneş parıltısıyla gri görünen açık deniz (Kızıldeniz, Basra): kara eğrisiyle zeytin grisi oluyordu
vec3 o=mix(mix(land,gRef,gw),band(mix(c*vec3(1.6,3.2,4.5),gRef,k*dRef)),wRef*(1.-cy)*smoothstep(.07,.035,l)*mix(smoothstep(1.08,1.3,q),smoothstep(.75,1.05,q),k));
/* Göl: Blue Marble'da iç sular (Victoria, Baykal, Büyük Göller) neredeyse siyahtır, karşılaştıracak deniz rengi yoktur. Kara eğrisi Sentinel-2'nin koyu kurşuni göl suyunu zeytin rengine,
   deniz rengi parlak maviye çeviriyordu; ikisi Blue Marble'ın JPEG bloklarıyla değişince göl dama tahtası gibi görünüyordu.
   Göl, Blue Marble'ın ~8 kat kaba ortalamasından anlaşılır (gLk): koyu ve yeşilimsi siyah; açık denizde mavinin payı ~0,7'dir, gürültü tek tek pikselde kalır. Gölde Sentinel-2'nin rengi korunur, parlaklık kara eğrisinden gelir. */
return mix(o,c*(gl/max(dot(c,vec3(.2126,.7152,.0722)),1e-4)),wRef*gLk*smoothstep(.1,.06,l)*(1.-cy));} // su: koyu ve mavimsi; NASA kıyıyı karışık gösteriyorsa yalnız belirgin mavi (Sentinel-2 denizinde mavi yeşilin ~2,5 katı, koyu ormanda yeşilden az)
/* Derin deniz: Blue Marble'ın denizi batimetri gölgeli boyanmıştır (kuzeybatıdan ışıklı deniz dibi sırtları, çukurlar). Gerçek okyanus yakından düz koyu mavidir;
   yakına inince bu gölge Marmara'da ve Karadeniz'de koyu bulanık lekeler, Bahamalar'da sığlık kenarında koyu bir çizgi olarak görünüyordu.
   Temiz denizde (her iki örnek de belirgin mavi, kıyı maskesi su) renk ~10 km'lik ortalamadan alınır: gölge kaybolur, derinlik tonu kalır.
   Ölçek yerde sabittir (km): uzaktan zaten seçilmeyen ayrıntı değişmez, tek parça dokuya geçişte sıçrama olmaz.
   Ortalama karonun kendi mip düzeyinden okunur; komşu karonunki kenarda farklı olur. Kenara bir ortalama hücresi kalınca yumuşatma söner: ek yeri çıkmaz. */
vec3 sea(sampler2D t,vec2 u,vec3 c){vec2 z=vec2(textureSize(t,0)),a=dFdx(u)*cS*z,b=dFdy(u)*cS*z;float p=max(max(length(a),length(b)),1e-6),n=max(log2(p),0.),
km=max(length(dFdx(vW)),length(dFdy(vW)))*1e3/p,L=log2(10./max(km,1e-3));if(L<n+.05)return c;vec3 m=textureLod(t,u,L).rgb;
vec2 e=min(u,1.-u)*z/exp2(L);return band(mix(c,m,blu(c)*blu(m)*wRef*smoothstep(n,n+1.,L)*smoothstep(.5,1.5,min(e.x,e.y))));}
// Gece ışıkları 500 m/pikseldir: büyütülünce kare kare görünmesin diye kübik yumuşatılır
vec3 soft(sampler2D t,vec2 u){vec2 z=vec2(textureSize(t,0)),p=u*z-.5,f=fract(p),o=1.-f;float m=1.-smoothstep(.4,.9,max(fwidth(p.x),fwidth(p.y)));vec3 c=texture2D(t,u).rgb;if(m<=0.)return c;p-=f;
vec2 a=o*o*o/6.,b=(4.-6.*f*f+3.*f*f*f)/6.,e=f*f*f/6.,g=a+b,h=1.-g,q=(p-.5+b/g)/z,r=(p+1.5+e/h)/z;
return mix(c,(textureLod(t,q,0.).rgb*g.x+textureLod(t,vec2(r.x,q.y),0.).rgb*h.x)*g.y+(textureLod(t,vec2(q.x,r.y),0.).rgb*g.x+textureLod(t,r,0.).rgb*h.x)*h.y,m);}
void main(){
#include <logdepthbuf_fragment>
cS=vec2(max(vC,.002),1.);vec2 g=xG.xy+vUv*xG.zw;float w=tx(waterT,g).r;gDes=tx(dGain,g).rgb+.4;wRef=smoothstep(.35,.85,w);vec2 uR=xR.xy+vUv*xR.zw,uA=xA.xy+vUv*xA.zw,uB=xB.xy+vUv*xB.zw;gRef=sea(tR,uR,tx(tR,uR).rgb);{vec2 z=vec2(textureSize(tR,0));vec3 m=textureLod(tR,uR,max(log2(max(max(length(dFdx(uR)*cS*z),length(dFdy(uR)*cS*z)),1e-6)),0.)+3.).rgb;gLk=smoothstep(.62,.5,m.b/(m.r+m.g+m.b+1e-4))*smoothstep(.012,.006,dot(m,vec3(.2126,.7152,.0722)));}vec3 cA=tx(tA,uA).rgb,cB=tx(tB,uB).rgb;if(fA<.5)cA=sea(tA,uA,cA);if(fB<.5)cB=sea(tB,uB,cB);dRef=smoothstep(.03,.09,distance(cameraPosition,vW));
vec3 day=mix(fine(cA,fA),fine(cB,fB),mixK);
float wI=w;day=iceOn(snowOn(day,snowAt(g),w),seaIce(g),wI);
/* Şehir ışıkları yakında: kaynak 500 m/pikseldir (Black Marble). 20 km'nin altında ekranın bir pikseli 100 m'den küçükken her ışık pikseli kenarı yumuşak ama düz
   krem bir leke oluyordu; 5 km'den bakınca bütün İstanbul tek renk bir yüzeydi, denize de taşıyordu. Işık, aynı yerin gündüz görüntüsünün (Sentinel-2, 10 m) yapısına
   dağıtılır: yapılaşmış yer (gri yol, kiremit çatı: kırmızı yeşil/maviden baskın) yanar; orman, çayır ve su (yeşil ya da mavi baskın) karanlık kalır. Yeni yer uydurulmaz: yalnız var olan ışık o pikselin içinde yeniden dağılır. */
vec3 nl=soft(tN,xN.xy+vUv*xN.zw);float fp=length(fwidth(vO))*6371.,kd=smoothstep(.25,.08,fp)*step(.5,max(fA,fB));
if(kd>0.){float mx=max(day.r,max(day.g,day.b)),cw=(max(day.g,day.b)-day.r)/(mx+1e-4),y=dot(day,vec3(.3,.59,.11)),lu=smoothstep(.012,.05,y),gr=smoothstep(.62,.25,(mx-min(day.r,min(day.g,day.b)))/(mx+1e-4))*lu,rf=smoothstep(.12,-.02,cw)*lu;
nl*=mix(1.,(.1*smoothstep(.2,.05,cw)+1.8*gr+.35*rf*(1.-gr)*(.3+.7*min(y/.12,1.)))*(1.-wRef),kd);}
gl_FragColor=vec4(earthLit(day,nl,hasNight,wI,normalize(vN),normalize(cameraPosition-vW),normalize(sun),nx),1.);
#include <colorspace_fragment>
}`;

const smooth01=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const tileKey=(z,x,y)=>z+'/'+x+'/'+y;
function tileNode(z,x,y){const k=tileKey(z,x,y);let n=TL.node.get(k);if(n)return n;
  const D=288/2**z,W=-180+x*D,N=90-y*D,E=Math.min(180,W+D),Sg=Math.max(-90,N-D); // GIBS ızgarası 180°'yi tam bölmez, kenar karolar kırpılır
  const dir=(lo,la)=>{const p=(lo+180)*D2R,t=(90-la)*D2R;return new THREE.Vector3(-Math.cos(p)*Math.sin(t),Math.cos(t),Math.sin(p)*Math.sin(t))};
  const c=dir((W+E)/2,(N+Sg)/2);let rho=0;for(const lo of [W,(W+E)/2,E])for(const la of [N,(N+Sg)/2,Sg])rho=Math.max(rho,c.angleTo(dir(lo,la)));
  n={z,x,y,D,W,N,E,S:Sg,c,rho,dir,d:null,n:null,used:0,mesh:null,up:z?tileKey(z-1,x>>1,y>>1):null,t0:0};TL.node.set(k,n);return n}
const tileUp=n=>n.up?tileNode(n.z-1,n.x>>1,n.y>>1):null;

function tileMesh(n){if(n.mesh)return n.mesh;const w=n.E-n.W,h=n.N-n.S,a=Math.max(8,Math.ceil(w/1.1)),b=Math.max(8,Math.ceil(h/1.1)),P=[],U=[],Nn=[],I=[];
  for(let j=0;j<=b;j++)for(let i=0;i<=a;i++){const lo=n.W+w*i/a,la=n.N-h*j/b,q=n.dir(lo,la);P.push((q.x-n.c.x)*RE*KM,(q.y-n.c.y)*RE*KM,(q.z-n.c.z)*RE*KM);Nn.push(q.x,q.y,q.z);U.push((lo-n.W)/n.D,1-(n.N-la)/n.D)}
  for(let j=0;j<b;j++)for(let i=0;i<a;i++){const k=j*(a+1)+i;I.push(k,k+a+1,k+1,k+1,k+a+1,k+a+2)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);
  const e=G.earthMat.uniforms,v=()=>({value:new THREE.Vector4(0,0,1,1)}),gx=tileGlobal(n);
  const m=new THREE.ShaderMaterial({vertexShader:EARTH_VERT,fragmentShader:TILE_FRAG,uniforms:{tA:{value:null},tB:{value:null},tN:{value:null},waterT:e.waterT,dGain:e.dGain,iceA:e.iceA,iceB:e.iceB,snA:e.snA,snB:e.snB,iceCA:e.iceCA,iceCB:e.iceCB,iceF:e.iceF,tR:{value:null},xR:v(),sun:e.sun,nx:TL.nx,hasNight:{value:0},mixK:{value:1},fA:{value:0},fB:{value:0},xA:v(),xB:v(),xN:v(),xG:{value:new THREE.Vector4(...gx)}}});
  n.mesh=new THREE.Mesh(g,m);n.mesh.frustumCulled=false;n.mesh.matrixAutoUpdate=false;n.mesh.matrix.makeTranslation(n.c.x*RE*KM,n.c.y*RE*KM,n.c.z*RE*KM);n.mesh.matrixWorldNeedsUpdate=true; // köşeler karo merkezine göredir: metre ölçeğinde titreme olmasın
  TL.grp.add(n.mesh);return n.mesh}
// Karo uv'sinin tek parça dokudaki ve üst karodaki yeri: [x, y, genişlik, yükseklik]
const tileGlobal=n=>[(n.W+180)/360,(n.N-n.D+90)/180,n.D/360,n.D/180];
const tileIn=(n,a)=>[(n.W-a.W)/a.D,1-(a.N-n.N+n.D)/a.D,n.D/a.D,n.D/a.D];

function tileLoad(n,k){const o=n[k]={st:1,t:null},h=n.z>7?1:0;TL.busy[h]++; // h: kaynak; biri yanıt vermezse öteki sürer
  if(h&&TL.esri){o.f=2;TL.load.set(n,o);esriTile(n,o).then(b=>{TL.busy[1]--;TL.load.delete(n);TL.err[1]=0;if(b)TL.ready.push([o,b]);else o.st=4},()=>{TL.busy[1]--;TL.load.delete(n);if(o.dead){if(n.d===o)n.d=null;return}o.st=3;o.at=performance.now();if(++TL.err[1]>=4){TL.err[1]=0;TL.esri=false;setTimeout(()=>{TL.esri=ESRI_ON},9e4);for(const q of TL.node.values())if(q.z>7&&q.d?.st>2)q.d=null}});return}
  o.f=1;if(!TL.ld){TL.ld=new THREE.ImageBitmapLoader();TL.ld.setOptions({imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'});TL.ld.setCrossOrigin('anonymous')}
  TL.ld.load(TILE_SRC[k](n.z,n.x,n.y),b=>{TL.busy[h]--;TL.err[h]=0;TL.ready.push([o,b])},undefined,()=>{TL.busy[h]--;o.st=3;o.at=performance.now();if(++TL.err[h]>=4){TL.pause[h]=performance.now()+60e3;TL.err[h]=0}})}
/* Esri her yerde aynı derinliğe inmez. Olmayan karonun 404 yanıtında CORS izni bulunmadığından tarayıcı bunu ağ hatası gibi bildirir;
   gerçek kesintiden ayırmak için karo haritası (tilemap) sorulur. Öbekler 16×16'dır ve saklanır. */
const esriBlk=(m,x,y)=>m+'/'+(y>>4)*16+'/'+(x>>4)*16,esriNo=(m,x,y)=>{const d=TL.map.get(esriBlk(m,x,y))?.d;return !!d&&!d[(y&15)*16+(x&15)]};
function esriMap(m,x,y){const k=esriBlk(m,x,y);let e=TL.map.get(k);if(!e){if(TL.map.size>400)TL.map.clear();e={d:null};e.p=fetch(esriAt(0,`tilemap/${k}/16/16?f=json`),{credentials:'omit'}).then(r=>r.json()).then(j=>{const D=j.data||[];e.d=D.length===256?D:D.length===1?Array(256).fill(D[0]):null;if(!e.d)throw Error('tilemap')}).catch(q=>{TL.map.delete(k);throw q});TL.map.set(k,e)}return e.p}
async function esriGet(m,x,y,signal){
  for(let h=0;;h++){if(esriNo(m,x,y))return null;
    try{const r=await fetch(esriURL(m,x,y,h),{credentials:'omit',signal});if(r.status===404)return null;if(!r.ok)throw Error(r.status);const b=await createImageBitmap(await r.blob());TL.okAt=performance.now();return b}
    catch(q){if(signal.aborted)throw q;try{await esriMap(m,x,y)}catch(_){if(performance.now()-TL.okAt<2e4)return null;throw q}if(!esriNo(m,x,y)&&h)throw q}}}
/* Mercator karoları komşu düğümlerce paylaşılır: aynı karo bir kez indirilir, son kullanılanlar bellekte tutulur.
   Bakış değişip kimsenin beklemediği indirmeler kesilir, sıra ekrandakilere kalır. */
function mercGet(m,x,y){const k=m+'/'+x+'/'+y;let e=TL.mc.get(k);if(e){TL.mc.delete(k);TL.mc.set(k,e);e.ref++;return e}
  const ac=new AbortController();e={k,ref:1,ac,b:undefined};e.p=esriGet(m,x,y,ac.signal).then(b=>e.b=b).catch(q=>{if(TL.mc.get(k)===e)TL.mc.delete(k);throw q});TL.mc.set(k,e);
  if(TL.mc.size>300)for(const [q,o] of TL.mc){if(TL.mc.size<=240)break;if(!o.ref&&o.b!==undefined){o.b?.close();TL.mc.delete(q)}}return e}
function mercFree(e){if(--e.ref<=0&&e.b===undefined){if(TL.mc.get(e.k)===e)TL.mc.delete(e.k);e.ac.abort()}}
// Esri karoları Mercator'dadır: düğümü kaplayanlar birleştirilip enlem-boylam karosuna çevrilir. O yerde bu ayrıntı yoksa null döner
async function esriTile(n,own){const la=n.N-n.D/2,m=Math.min(19,Math.max(3,n.z+Math.round(Math.log2(2.5*Math.cos(la*D2R))))),K=2**m,mx=lo=>(lo+180)/360*K,my=l=>(1-Math.asinh(Math.tan(l*D2R))/Math.PI)/2*K;
  const x0=Math.floor(mx(n.W)+1e-9),x1=Math.ceil(mx(n.W+n.D)-1e-9),y0=Math.floor(my(n.N)+1e-9),y1=Math.ceil(my(n.N-n.D)-1e-9),J=[];
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)J.push([x,y,mercGet(m,(x%K+K)%K,y)]);
  try{const L=await Promise.race([Promise.all(J.map(q=>q[2].p)),new Promise((_,no)=>{own.stop=()=>{own.dead=true;no(Error('iptal'))}})]);if(L.includes(null))return null;
  const c=document.createElement('canvas');c.width=(x1-x0)*256;c.height=(y1-y0)*256;const g=c.getContext('2d');J.forEach(([x,y],i)=>g.drawImage(L[i],(x-x0)*256,(y-y0)*256,256,256));
  const o=document.createElement('canvas');o.width=o.height=512;const q=o.getContext('2d');q.imageSmoothingQuality='high';const B=n.z>10?1:16,h=512/B,sx=(mx(n.W)-x0)*256,sw=(mx(n.W+n.D)-mx(n.W))*256;
  for(let i=0;i<B;i++){const a=(my(n.N-n.D*i/B)-y0)*256,b=(my(n.N-n.D*(i+1)/B)-y0)*256;q.drawImage(c,sx,a,sw,b-a,0,i*h,512,h)}
  return await createImageBitmap(o,{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'})}finally{for(const q of J)mercFree(q[2])}}
function tileWant(n,k,pri){const o=n[k];if(!o||(o.st===3&&performance.now()-o.at>60e3))TL.want.push([pri,n,k])}
function tileBest(n,k){for(let a=n;a;a=tileUp(a)){if(a[k]?.st===2){a.used=TL.frame;return a}}return null}

// Köşeleri ekrana düşürülür: küre sınaması gevşektir, kenardaki karoları boşuna indirtir
function tileOff(n,pm,R){const C=n.cor||(n.cor=[[n.W,n.N],[n.E,n.N],[n.W,n.S],[n.E,n.S]].map(q=>n.dir(...q).multiplyScalar(R))),e=pm.elements;let a=9,b=-9,c=9,d=-9;
  for(const p of C){const w=e[3]*p.x+e[7]*p.y+e[11]*p.z+e[15];if(w<=1e-6)return false;const x=(e[0]*p.x+e[4]*p.y+e[8]*p.z+e[12])/w,y=(e[1]*p.x+e[5]*p.y+e[9]*p.z+e[13])/w;a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);d=Math.max(d,y)}
  const m=1+.04*Math.max(b-a,d-c);return a>m||b<-m||c>m||d<-m}

function tilesFrame(now){
  const C=G.camera.position,alt=C.length()-RE*KM,on=alt<TILE_ALT;
  G.coast.material.opacity=.22*clamp((alt-1.2)/4,0,1);G.coast.visible=LAY.coast&&alt>1.2; // kaba kıyı çizgisi yakında gerçek kıyıyla örtüşmez
  if(!TL.grp){if(!on)return;TL.grp=new THREE.Group();G.earth.add(TL.grp);if(Math.min(innerWidth,innerHeight)<700)TL.max=60}
  if(!on)tileCredit(0);if(on!==TL.on){TL.on=on;TL.grp.visible=on;G.earthMesh.visible=!on;if(!on&&TL.node.size)tilesTrim(true)}
  if(!on){if(++TL.off%90===0&&TL.node.size)tilesTrim(true);return}TL.frame++; // karolar gizliyken de sınıra indirilir: yakın inceleme ve uzaklaşma turlarında birikmesin
  const t0=performance.now();for(let i=0;i<4&&TL.ready.length&&performance.now()-t0<5;i++){const [o,b]=TL.ready.shift(),t=new THREE.Texture(b);t.colorSpace=THREE.SRGBColorSpace;t.flipY=false;t.anisotropy=Math.min(8,G.renderer.capabilities.getMaxAnisotropy());t.onUpdate=()=>{b.close?.();t.onUpdate=null};t.needsUpdate=true;G.renderer.initTexture(t);o.t=t;o.st=2}
  G.earth.updateMatrixWorld();G.camera.updateMatrixWorld();
  const inv=TL.inv||(TL.inv=new THREE.Matrix4()),pm=TL.pm||(TL.pm=new THREE.Matrix4()),fr=TL.fr||(TL.fr=new THREE.Frustum()),c=TL.c||(TL.c=new THREE.Vector3()),sun=TL.sun||(TL.sun=new THREE.Vector3()),sp=TL.sp||(TL.sp=new THREE.Sphere());
  inv.copy(G.earth.matrixWorld).invert();c.copy(C).applyMatrix4(inv);sun.copy(G.earthMat.uniforms.sun.value).transformDirection(inv);
  pm.multiplyMatrices(G.camera.projectionMatrix,G.camera.matrixWorldInverse).multiply(G.earth.matrixWorld);fr.setFromProjectionMatrix(pm);
  const zoom=.41421/Math.tan(G.camera.fov*D2R/2); // pxPer 45° görüşe göredir; uydunun gözünden bakışta açı değişir
  TL.nx.value=1-smooth01((2*alt*Math.tan(G.camera.fov*D2R/2)-.15)/.55); // görüntü yüksekliği 700 km'den 150 km'ye inerken gece aydınlanır
  const R=RE*KM,Dc=c.length(),hor=Math.acos(Math.min(1,R/Dc)),cu=c.clone().divideScalar(Dc),leaf=[];
  const walk=n=>{const g=cu.angleTo(n.c);if(g-n.rho>hor+.01)return;sp.center.copy(n.c).multiplyScalar(R);sp.radius=2*R*Math.sin(Math.min(Math.PI/2,n.rho)/2)*1.04+.00005;if(!fr.intersectsSphere(sp)||n.z>7&&tileOff(n,pm,R))return;
    const a=Math.max(0,g-n.rho),d=Math.sqrt(Math.max(1e-6,Dc*Dc+R*R-2*Dc*R*Math.cos(a)));
    if(n.z<2||(n.z<TILE_Z()&&(n.D>.6||tileFine(n))&&n.D/512*111.2e-3*pxPer(d)*zoom*G.renderer.getPixelRatio()*Math.sqrt(Math.max(.1,Math.cos((n.N-n.D/2)*D2R)))>TILE_PX)){for(let j=0;j<2;j++)for(let i=0;i<2;i++){const x=n.x*2+i,y=n.y*2+j,D=n.D/2;if(-180+x*D<180&&90-y*D>-90)walk(tileNode(n.z+1,x,y))}return}
    leaf.push([n,d])};
  walk(tileNode(0,0,0));walk(tileNode(0,1,0));
  for(const [n,o] of TL.load)if(n.used<TL.frame-12)o.stop?.();
  TL.want=[];let idle=true;for(const n of TL.vis||[])n.mesh.visible=false;TL.vis=[];let fineN=0;const U=G.earthMat.uniforms;
  for(const [n,d] of leaf){n.used=TL.frame;const m=tileMesh(n),u=m.material.uniforms,sd=n.c.dot(sun),hi=Math.sin(Math.min(1.57,Math.asin(clamp(sd,-1,1))+n.rho)),lo=Math.sin(Math.max(-1.57,Math.asin(clamp(sd,-1,1))-n.rho));
    m.visible=true;TL.vis.push(n);const pc=TL.pc||(TL.pc=new THREE.Vector3());pc.copy(n.c).multiplyScalar(R).applyMatrix4(pm);const mid=Math.min(5,Math.hypot(pc.x,pc.y)); // ekranın ortası önce netleşir
    // önce kaba, sonra ince karolar istenir; bir yerde o ayrıntı yoksa (4) hemen üstündeki denenir
    for(const [k,ok] of [['d',hi>-.13||TL.nx.value>0],['n',lo<.19]])if(ok){let gap=false,near=false;for(let a=n;a&&a.z>=2;a=tileUp(a)){const h=tileHas(a,k);if(h&&!near&&(a===n||gap||a.z===2||a.z===4||a.z>=7&&a.z%2)){a.used=TL.frame;tileWant(a,k,(a===n||gap?20+mid:a.z)+(k==='n'&&hi>.19?25:0))}else if(a[k])a.used=TL.frame;gap=!h||a[k]?.st===4;if(a[k]?.st===2&&a.z>=n.z-3)near=true;if(a===n&&k==='d'&&a.d?.st!==2&&a.d?.st!==4)idle=false}}
    // gündüz: yeni karo, o an görünen dokunun üstüne yumuşakça biner
    const b=tileBest(n,'d'),bt=b?b.d.t:U.dayT.value,back=n.seen!==TL.frame-1;n.seen=TL.frame; // görünmezken eski dokusu bellekten atılmış olabilir: yeniden görünen karo geçişsiz başlar
    if(n.src)n.src.used=TL.frame;const up=tileUp(n),pa=back&&b===n&&up&&up.seen>=TL.frame-1?tileBest(up,'d'):null; // bölünen karo hazırsa, az önce görünen üst karodan yumuşakça ona geçilir
    if(pa){u.tA.value=pa.d.t;u.xA.value.set(...tileIn(n,pa));u.fA.value=pa.z>7?pa.d.f:-1;u.tB.value=bt;u.xB.value.set(...tileIn(n,n));u.fB.value=n.z>7?n.d.f:0;n.from=pa;n.src=n;n.t0=now;u.mixK.value=0}
    else if(back||u.tB.value!==bt&&u.mixK.value>=1){const first=back||!u.tB.value,fine=b&&b.z>7?b.d.f:n.z>7?-1:0;u.fA.value=first?fine:u.fB.value;u.fB.value=fine;u.tA.value=first?bt:u.tB.value;u.xA.value.copy(u.xB.value);u.tB.value=bt;u.xB.value.set(...(b?tileIn(n,b):tileGlobal(n)));if(first)u.xA.value.copy(u.xB.value);n.from=n.src;n.src=b;n.t0=first?0:now}
    if(n.from)n.from.used=TL.frame;u.mixK.value=n.t0?smooth01((now-n.t0)/650):1;if(u.mixK.value>=1&&n.from!==n.src){n.from=n.src;u.tA.value=u.tB.value;u.fA.value=u.fB.value;u.xA.value.copy(u.xB.value)}
    if(b&&b.z>7)fineN|=b.d.f;
    if(n.z>7){let r=null;for(let a=tileUp(n);a;a=tileUp(a))if(a.z<=7&&a.d?.st===2){r=a;a.used=TL.frame;break}u.tR.value=r?r.d.t:U.dayT.value;u.xR.value.set(...(r?tileIn(n,r):tileGlobal(n)))} // denizin rengi (bkz. fine)
    const q=tileBest(n,'n');u.tN.value=q?q.n.t:U.nightT.value;u.xN.value.set(...(q?tileIn(n,q):tileGlobal(n)));u.hasNight.value=q?1:U.hasNight.value}
  tileCredit(fineN);
  // görünen her yer netleşince, ekranın ortasındaki bir sonraki ayrıntı düzeyi önceden alınır: yaklaşınca beklenmez
  if(idle&&!COARSE&&TL.esri)for(const [n] of leaf)if(n.z>=7&&n.z<TILE_Z()&&n.d?.st===2){TL.pc.copy(n.c).multiplyScalar(R).applyMatrix4(pm);if(Math.hypot(TL.pc.x,TL.pc.y)<.45)for(let q=0;q<4;q++){const x=n.x*2+(q&1),y=n.y*2+(q>>1);if(-180+x*n.D/2>=180||90-y*n.D/2<=-90)continue;const a=tileNode(n.z+1,x,y);if(tileFine(a)){a.used=TL.frame;tileWant(a,'d',40)}}}
  if(TL.want.length){TL.want.sort((a,b)=>a[0]-b[0]);for(const [,n,k] of TL.want){if(TL.ready.length>=14)break;const h=n.z>7?1:0;if(TL.busy[h]<(h&&TL.esri?14:8)&&now>TL.pause[h]&&(!n[k]||n[k].st===3))tileLoad(n,k)}}
  if(TL.frame%30===0||TL.node.size>960)tilesTrim()} // hızlandırılmış zamanda yer altta hızla akar, karolar her karede yenilenir
// Ayrıntılı görüntü ekrandayken kaynağı yazılır (lisans koşulu)
function tileCredit(on){if(!on&&!TL.cr)return;if(!TL.cr){TL.cr=document.createElement('a');TL.cr.className='gl-src';TL.cr.target='_blank';TL.cr.rel='noopener';G.wrap.appendChild(TL.cr)}if(on&&TL.cr.on!==on){const E=on>1;TL.cr.href=E?'https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9':'https://s2maps.eu';TL.cr.textContent=E?'Powered by Esri · Esri, Vantor, Earthstar Geographics, GIS User Community':'Sentinel-2 cloudless © EOX';TL.cr.title=E?'World Imagery':'Sentinel-2 cloudless – https://s2maps.eu by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016 & 2017)'}TL.cr.on=on;TL.cr.hidden=!on}
// Ekran kartı belleği silinince: bütün karolar bırakılır, görünenler sonraki karede yeniden istenir
function tilesReset(){for(const [,o] of TL.load)o.stop?.();TL.ready.forEach(([,b])=>b.close?.());TL.ready=[];TL.want=[];TL.vis=[];
  for(const n of TL.node.values()){for(const k of ['d','n'])n[k]?.t?.dispose();if(n.mesh){TL.grp.remove(n.mesh);n.mesh.geometry.dispose();n.mesh.material.dispose()}}TL.node.clear()}
// En uzun süredir kullanılmayan karolar bellekten atılır
function tilesTrim(all){const has=n=>(n.d?.st===2)+(n.n?.st===2);let c=0;const L=[];for(const n of TL.node.values()){c+=has(n);if(all||n.used<TL.frame-60)L.push(n)}
  const busy=n=>n.d?.st===1||n.n?.st===1,drop=n=>{for(const k of ['d','n'])n[k]?.t?.dispose();if(n.mesh){TL.grp.remove(n.mesh);n.mesh.geometry.dispose();n.mesh.material.dispose()}TL.node.delete(tileKey(n.z,n.x,n.y))};
  L.sort((a,b)=>a.used-b.used);for(const n of L){if(c<=TL.max&&TL.node.size<900)break;if(busy(n))continue;c-=has(n);drop(n)}
  // hızlı uçuşta son 60 karede yüzlerce karo oluşabilir: dokusuz ve o an görünmeyenler de atılır, düğüm sayısı sınırda kalır
  if(TL.node.size>=900)for(const n of TL.node.values()){if(TL.node.size<900)break;if(n.used<TL.frame-2&&!has(n)&&!busy(n))drop(n)}}
