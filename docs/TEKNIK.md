# Teknik belge

[← README'ye dön](../README.md)

Bu belge, Low Earth Orbit İ.M.T.'nin iç yapısını ve kullandığı yöntemleri anlatır. Kurulum ve kullanım için README yeterlidir.

**İçindekiler**

- [Klasör yapısı](#klasör-yapısı)
- [Gerçek takip verisi (TLE / OMM)](#gerçek-takip-verisi-tle--omm)
- [3B küre](#3b-küre)
- [Çarpışma simülatörü](#çarpışma-simülatörü)
- [Gerçek yakın geçişler ve kaçınma](#gerçek-yakın-geçişler-ve-kaçınma)
- [Zaman çizgisi, düşüş tahmini ve gökyüzü](#zaman-çizgisi-düşüş-tahmini-ve-gökyüzü)
- [Zincirleme etki modeli (Kessler)](#zincirleme-etki-modeli-kessler)
- [Rapor merkezi](#rapor-merkezi)
- [Uzay havası ve döviz kuru](#uzay-havası-ve-döviz-kuru)
- [Arayüz ve tarayıcı uyumu](#arayüz-ve-tarayıcı-uyumu)
- [Sunum modu](#sunum-modu)
- [Çevrimdışı çalışma](#çevrimdışı-çalışma)
- [Yayınlama ve güvenlik başlığı](#yayınlama-ve-güvenlik-başlığı)

## Klasör yapısı

```
index.html              yalnızca işaretleme (markup)
css/app.css             tüm stiller
js/data/land.js         kıta kıyı çizgileri (küre ve yer izi haritası)
js/data/pdf-font.js     PDF için gömülü font
js/data/stars.js        5044 yıldız, takımyıldız çizgileri ve ülke sınırları (tools/gokyuzu.mjs üretir)
js/data/history.js      zaman çizgisi verisi (tools/gecmis.mjs üretir, gerektiğinde yüklenir)
js/data/domain.js       sabitler, iş modelleri, bantlar, temsili katalog, yer istasyonları
js/core/util.js         DOM kısayolları, dil, sayı ve para birimi biçimlendirme
js/core/spaceweather.js NOAA F10.7 güneş akısı: ölçüm + çevrim tahmini, ömür ölçeklemesi
js/core/state.js        varsayılan durum, birleştirme, localStorage
js/core/calc.js         saf hesaplar: yörünge, nakit akışı, skorlar, bütçeler, Monte Carlo
js/core/storm.js        saf hesaplar: güneş fırtınasında yoğunluk artışı, alçalma, konum kayması
js/core/biz.js          saf hesaplar: müşteri ve pazar, yatırım turları, görüntüleme planı
js/core/share.js        bağlantıyla paylaşım, dışarıdan gelen projenin temizlenmesi
js/ui/labels.js         TR/EN etiketler, sözlük
js/ui/forms.js          form oluşturucular
js/ui/outputs.js        sonuç panelleri, metin raporu
js/ui/charts.js         nakit grafiği, yer izi haritası, yedek Plotly küre
js/ui/passes.js         geçiş tahmini ve kullanıcı yer istasyonları
js/ui/sky.js            gökyüzü haritası
js/ui/decay.js          yakında düşecek nesneler
js/ui/quake.js          afet senaryosu: ilk görüntünün süresi, iyileştirme denemeleri, kürede izleme
js/ui/storm.js          güneş fırtınası kartı
js/ui/show.js           sunum modu
js/ui/app.js            uygulama yükleme ve çevrimdışı kayıt
js/ui/goal.js           hedefe göre öneri, fırlatma aracı karşılaştırması
js/ui/biz.js            pazar, yatırım ve görüntüleme kartları
js/ui/risks.js          risk listesi, matris, CSV
js/ui/welcome.js        karşılama ekranı ve kısa tur
js/tle/tle.js           gerçek takip verisi: CelesTrak'ten otomatik çekme, dosya okuma, önbellek
js/globe/globe.js       Three.js küre: SGP4 işçisi, katmanlar, arama, takip, zaman hızı
js/globe/materials.js   model dokuları, malzemeler, gölge düzeltmesi
js/globe/parts.js       uydu parça kütüphanesi: panel, anten, itici, yalıtım, iç donanım; geometri birleştirme
js/globe/inside.js      göreve özel iç donanım: 24 takım (yükselteç tüpleri, atom saatleri, radar kondansatörleri, deney dolapları…)
js/globe/models.js      18 genel model (uydular, istasyonlar, kapsül, roket kademesi, enkaz) ve model seçimi
js/globe/fleet.js       26 gerçek tip (Starlink V2, sabit yörünge, GLONASS, Landsat, Soyuz, Falcon 9…), ad eşleştirme, öne çıkanlar
js/globe/fleet2.js      25 gerçek tip daha (Kuiper, ICEYE, Dove, O3b, NISAR, Fermi, Tianzhou, Zenit-2, Delta II…)
js/globe/fleet3.js      17 gerçek tip: TÜRKSAT 6A, GÖKTÜRK-2, İMECE, RASAT, CONNECTA, GPS, Galileo, BeiDou, ViaSat-3, SkySat, SMOS…
js/globe/fleet4.js      15 gerçek tip: Crew Dragon, Uzay Mekiği, X-37B, James Webb, Mir, Sputnik 1, Titan…; eski sade modellere ek ayrıntı (moreDetail)
js/globe/fleet5.js      37 gerçek tip: Sentinel-1, WorldView, MetOp, Envisat, DFH-4, Boeing 702, NavIC, Rassvet, GHGSat, LightSail…
js/globe/fleet6.js      34 gerçek tip: Voyager, Cassini, Juno, Gaia, Vostok, Apollo, Orion, Skylab, Ariane 5 ve 6, Delta IV, Saturn V…
js/globe/fleet7.js      51 gerçek tip: TÜRKSAT 3A ve 4A, BİLSAT-1, İTÜpSAT1, Fergani, ICESat-2, TESS, SDO, Europa Clipper, Venera, Buran, Starship…; 22 eski modele ek parça
js/globe/tiles.js       yakından Dünya: NASA GIBS ve Sentinel-2 karoları, gece ışıkları
js/globe/space.js       yıldızlar, Samanyolu, Güneş, Ay, bulutlar, kutup ışıkları, ülke sınırları, takımyıldızlar
js/globe/near.js        kendiniz yaklaşınca yakındaki uyduların modele dönüşmesi
js/globe/touch.js       telefon ve tablette küre kontrolü: parmak hareketleri, yakınlaştırma düğmeleri, dik ekrana sığdırma
js/globe/inspect.js     yakından inceleme: parça adları, iç görünüm, model seçimi, fotoğraf
js/globe/side.js        iki modeli ve insan siluetini aynı ölçekte yan yana koyma
js/globe/eye.js         uydunun gözünden bakış, yerdeki noktaya kilitlenme, görülen alanın haritası ve küredeki ufuk çemberi
js/globe/deep.js        derin uzay turu: gök cisimleri ve sekiz araç, ayrı sahne
js/globe/breakup.js     NASA Standart Parçalanma Modeli ve parça ömrü (saf hesap)
js/globe/kessler.js     zincirleme çarpışma modeli (saf hesap)
js/globe/kessview.js    zincirleme etki kartı, grafikleri ve kürede yıl yıl izleme
js/globe/history.js     1957'den bugüne zaman çizgisi
js/globe/socrates.js    gerçek yakın geçişler listesi ve 3B gösterimi
js/globe/avoid.js       kaçınma manevrası hesabı ve kartı
js/globe/conj.js        yakın geçiş istatistiği, 3B çarpışma simülasyonu
js/globe/fx.js          çarpma anı: ilerleyen kırılma, kıvılcım, folyo, plazma
js/globe/events.js      yaşanmış olaylar
js/globe/analysis.js    enkaz çözümlemesi kartı ve grafikleri
js/globe/record.js      çarpışma videosu kaydı
js/i18n/                dil sözlükleri (de, fr, es, pt, fi)
js/export.js            TXT/JSON/CSV, dosya kaydetme, Claude değerlendirmesi
js/report/report.js     rapor merkezi: detaylı PDF, yatırımcı özeti, sunum, HTML rapor
js/report/riskrep.js    risk raporu ve detaylı raporun ek bölümleri
js/report/pptx.js       aynı sunumun PowerPoint çıktısı
js/ui/faq.js            sık sorulan sorular
js/ui/motion.js         arayüz hareketleri: adım geçişi, skor sayacı, tema geçişi
js/main.js              güncelleme döngüsü, olaylar, açılış, döviz kuru
tools/serve.mjs         canlı yenilemeli geliştirme sunucusu ve CelesTrak önbellek vekili
sw.js                   çevrimdışı çalışma (service worker)
manifest.webmanifest    yüklenebilir uygulama bildirimi
tools/gokyuzu.mjs       yıldız, takımyıldız ve sınır verisini üretir
tools/gecmis.mjs        zaman çizgisi verisini uydu kataloğundan üretir
tools/build.mjs         tek dosya derleyici
tools/veri.mjs          takip verisinin küçültülmüş kopyasını hazırlar
data/                   siteyle gelen takip verisi (yedek)
.github/workflows/      veri.yml: 6 saatte bir veri güncellemesi; test.yml: her gönderimde testler
tests/calc.test.mjs     birim testleri
tests/site.test.mjs     yayın dosyaları ve güvenlik başlığı denetimi
docs/                   bu belge ve README görselleri
vercel.json             Vercel dağıtım ayarı
```

Betikler klasik `<script>` olarak sırayla yüklenir ve ortak global kapsamı paylaşır. Bu sayede ES modüllerinin `file://` kısıtına takılmadan çalışırlar. `index.html` içindeki sıra önemlidir.

## Gerçek takip verisi (TLE / OMM)

- **Otomatik:** Risk adımındaki seçili gruplar (varsayılan: aktif uydular, dört büyük enkaz bulutu ve roket gövdeleri; yaklaşık 22 bin nesne) CelesTrak GP servisinden **OMM/CSV** biçiminde çekilir. Klasik TLE biçimi 5 haneli katalog numarasıyla sınırlıdır; 99999'u aşan yeni nesneler (Aralık 2026'da 1.200'den fazla) yalnızca OMM'de bulunur.
- **Önbellek:** Her grup IndexedDB'de saklanır. CelesTrak veriyi 2 saatte bir yeniler ve daha sık indiren IP'leri engeller. Bu yüzden 2 saatten genç bir grup için istek atılmaz. 403/429 ya da "zaten indirdiniz" yanıtı gelen grup 2 saat boyunca hiç sorulmaz. Sayfa açıkken her 15 dakikada bir eskiyen grup olup olmadığı kontrol edilir.
- **Geliştirme vekili:** `npm run dev` ile açıldığında istekler `/__celestrak` üzerinden gider. Sunucu her grubu `.cache/celestrak/` klasöründe 2 saat tutar. Böylece tarayıcı önbelleği silinse ya da sayfa sık yenilense bile CelesTrak'e tekrar gidilmez.
- **Yayındaki site:** GitHub Actions 6 saatte bir veriyi indirir, küçültür ve `data` dalına yazar. Site önce bu kopyaya bakar; böylece ortak ağdaki ziyaretçiler CelesTrak sınırına takılmaz. Kopya 12 saatten eskiyse ya da "Şimdi güncelle"ye basılırsa doğrudan CelesTrak'e gidilir.
- **Yedek:** `data/` klasöründeki kopya siteyle birlikte gelir. İlk açılışta veri hemen görünür; CelesTrak ve GitHub yanıt vermese de site gerçek katalogla çalışır. Verinin yaşı ekranda yazar.
- **Dosya:** TLE, 3LE, OMM CSV ve OMM JSON dosyaları yüklenebilir.
- **Yalnız kürede görünenler:** Apojesi 2.100 km'yi aşan uydular ile roket gövdeleri kürede ve aramada vardır; risk skoruna ve yoğunluğa katılmaz. Roket gövdeleri zincirleme modelde zaten terk edilmiş gövde olarak sayılıdır.
- En az 3.000 nesnelik bir katalog yüklüyse **nesne yoğunluğu** (enkaz riski, genel skor, irtifa cetveli) temsili model yerine gerçek veriden hesaplanır. Ölçek logaritmiktir ve en kalabalık kabuk 100 kabul edilir.

## 3B küre

Three.js (r170) ve satellite.js (SGP4) CDN üzerinden modül olarak yüklenir. Yüklenemezse eski Plotly küre kullanılır. Tüm katalog bir Web Worker içinde SGP4 ile hesaplanır. Ara kareler yörünge düzleminde döndürülerek hareket akıcı tutulur.

- **Kontrol:** Sol tuşla sürükleyince döner, sağ tuşla sürükleyince kayar. Tekerlek imlecin bulunduğu noktaya yakınlaştırır. Tek tık nesneyi seçer, çift tık takip eder. `Esc` seçimi ve takibi bırakır. **Şimdi** düğmesi gerçek zamana döner.
- **Telefonda kontrol:** Tek parmak döndürür, iki parmak yaklaştırır. Küre sayfanın içindeyken dikey kaydırma sayfaya aittir; tam ekranda dünya her yöne döner. Dönüş ve yakınlaşma hızı yüzeye yaklaştıkça azalır. `+` ve `−` düğmeleri basılı tutulabilir. Boşluğa çift dokunmak yaklaştırır, nesneye çift dokunmak takip eder. Dik ekranda genel bakış uzaklığı, Dünya yanlardan kesilmeyecek şekilde artar.
- **Araçlar:**
  - Nesne arama (ad ya da NORAD no)
  - Katman menüsü (aktif, enkaz, roket gövdesi, istasyonlar, kendi takımyıldızımız, etiketler)
  - Tam ekran
  - Zaman hızı (1× – 3600×)
- **Doku:** Gündüz ve gece karışımı, okyanus yansıması ve atmosfer halkası içerir. Doku indirilemezse kıyı çizgisi verisinden çizilir.

## Çarpışma simülatörü

Risk adımındaki kart, kendi irtifa ve eğim kabuğumuzdaki nesnelerle şu değerleri verir:

- Yıllık yakın geçiş beklentisi (kinetik akı F = ρ·v_rel)
- Tipik karşılaşma hızı
- Tek karşılaşma için Pc değeri (σ = 100 m, manevra eşiği 1e-4)

Simülasyon iki yoldan başlatılır: karttaki "Simülasyonu 3B izle" düğmesi ya da kürede seçili nesnedeki "Çarpışmayı simüle et" düğmesi.

- İki yörünge düzlemi düğüm çizgisinde buluşturulur (TCA = şimdi + 8 dk). Yaklaşma otomatik ağır çekimle izlenir.
- **Çarpışma** kipinde NASA Standart Parçalanma Modeli uygulanır: EMR ≥ 40 J/g ise yıkıcı çarpışmadır; parça sayısı N(≥Lc) = 0,1·M^0,75·Lc^-1,71.
  - Her parçanın boyutu, alan/kütle oranı ve Δv'si modelin dağılımlarından çekilir; parça Kepler yörüngesinde J2 kaymasıyla ilerler ve hesaplanan sürüklenme ömrü dolunca bulutundan çıkar.
  - +1 sa / +1 gün / +30 gün / +1 yıl düğmeleriyle halka oluşumu izlenir.
- **Iska** kipinde ıskalama mesafesi ve Pc gösterilir.

### Modeller ve çarpışma anı

- Nesneler gerçek boyutlarındadır (1 sahne birimi = 1000 km, model ölçeği 1 m). Kendi uydunuzun modeli görev türüne göre, gerçek nesnelerinki adına göre seçilir. 223 model vardır: 18 genel tip ve 205 gerçek tip. Artık yörüngede olmayan ya da yayımlanan takip verisinde bulunmayanlar (Sputnik 1, Apollo, Voyager, Mir, James Webb…) yakından inceleme ekranındaki model listesinden açılır. Adı tanınmayan nesneler mikro uydu ya da küp uydu olarak çizilir; ölçüler yayımlanmış boyutlara yakındır, yüzey ayrıntısı temsilidir. Dokular (MLI folyo, GaAs hücreler, radyatör, boya) tuval üzerinde üretilir; indirilen dosya yoktur.
- Yaklaşma boyunca kamera uydumuzun birkaç on metre arkasından karşı nesneye bakar (takip çekimi); karşı nesne uzaktayken işaret ve etiketle görünür, yaklaştıkça modeli büyür. Son yüzlerce metrede kamera iki gövdeyi yandan gören çekime geçer. Zaman ölçeği 1/5000×'e kadar iner; temas anı gövde boyutlarından hesaplanır. Kamerayı elle oynatırsanız "Oto kamera" düğmesiyle geri dönebilirsiniz.
- Yıkıcı çarpışmada kırılma temas noktasından gövdeye doğru ilerler: paneller hücrelerine, kutular levhalara, silindirler eğri plakalara ayrılır. Kıvılcım izleri, parlayan folyo, plazma ve gecikmeli patlamalar eklenir. Yıkıcı olmayan çarpışmada büyük gövde hayatta kalır ve takla atar.
- İşletim sisteminde "hareketi azalt" açıksa ekrandaki flaş ve başlık animasyonları kapatılır.
- Dünya yaklaştıkça netleşir: 9.000 km'nin altında NASA GIBS'in açık karoları (gündüz Blue Marble, gece Black Marble, 500 m/piksel) yüklenir. Daha yakında, gündüz tarafında Esri World Imagery (çoğu yerde 1 m/piksel ya da daha iyi) kullanılır. Yayındaki sitede bunun için `js/globe/tiles.js` içindeki `ESRI_KEY` alanına ücretsiz bir ArcGIS anahtarı yazılmalıdır; anahtar yoksa yalnız localhost'ta açıktır. Bir yerde en derin düzey yoksa Esri karo haritasından (tilemap) anlaşılır ve bir üst düzey gösterilir. Gece tarafında da yaklaşınca aynı arşiv görüntüsü aydınlatılarak açılır; uzaktan yalnız şehir ışıkları görünür. Esri kapalıysa ya da yanıt vermezse EOX'un Sentinel-2 bulutsuz haritasına (2016, 10 m/piksel) geçilir; 82° kuzeyin ötesinde ve 60° güneyin altında NASA görüntüsü sürer. İki kaynağın hataları ayrı izlenir: biri yanıt vermezse öteki çalışmaya devam eder. Servise ulaşılamazsa tek parça doku (yaklaşık 10 km/piksel) gösterilir. Yüzey görüntüsü canlı değildir; bulutsuz bir birleştirmedir.
- **Bulutlar gerçektir:** NASA'nın NOAA-20 uydusundan son tam günün görüntüsü indirilir, parlak ve renksiz pikseller bulut sayılır, kar ve çöl bulutsuz haritayla karşılaştırılıp elenir. Tarih katman menüsünde yazar. Kutup gecesinde görüntü olmadığından orada bulut çizilmez; bağlantı yoksa katman boş kalır. Çok yakında eklenen ince doku temsilidir. Alçaldıkça bulutlar saydamlaşır.
- **Gökyüzü gerçektir:** 5044 yıldızın yeri, parlaklığı ve rengi Hipparcos kataloğundandır. Güneş ve Ay o andaki yönünde, Ay gerçek uzaklığında, boyunda ve evresindedir. Samanyolu'nun dokusu ve kutup ışıklarının biçimi temsilidir.
- Kürede bir uyduya tekerlekle ya da iki parmakla yaklaştığınızda nokta, 3B modele dönüşür (en yakın 5 nesne, yaklaşık 700 km içinde). İmleç uydunun üstündeyken kamera ona kilitlenir, iyice uzaklaşınca bırakır. Model uzaktan okunur boyda büyütülür, yaklaşık son 100 metrede gerçek ölçeğine iner. Zaman hızı 60 katı aşınca yakındaki modeller gizlenir.
- Boş arama kutusuna tıklayınca **Öne çıkanlar** listesi açılır (ISS, TÜRKSAT 6A, GÖKTÜRK-1, İMECE, Hubble, GPS…); seçilen uydu doğrudan yakından açılır.
- Kürede seçilen nesne "Yakından incele" ile gerçek ölçekli modelinde görülebilir. Model türe göre temsilidir ve çoğu yüzlerce parçadan oluşur. **Parça adları** her parçanın görevini anlatır, **İçini göster** ortak sistemleri ve göreve özel donanımı açar (haberleşmede yükselteç tüpleri, konumlamada atom saatleri, radarda kondansatörler, istasyonda deney dolapları…), **Fotoğraf** görüntüyü PNG olarak kaydeder. Güneş panelleri Güneş'i izler. Kendi uydunuzda itki türü ve koyu kaplama tasarımınızdan gelir; gövde tipi listeden değiştirilebilir.

### Model ne kadar tutuyor?

| Olay | Karşılaştırma | Model | Gözlem |
|---|---|---|---|
| Fengyun-1C | 9,8 yıl sonra yörüngede kalan | %79–83 | %83 |
| Iridium–Cosmos | ~7 yıl sonra kalan | %76–77 | %58–68 |
| Cosmos 1408 | 2,75 yıl sonra kalan | %12–17 | %37 |

Önleyici kütleleri ve Cosmos 1408'in çarpma hızı yayımlanmadığı için varsayımdır.

Konumlar idealleştirilmiş dairesel yörüngelerdir; nesne sınıfına göre kütleler varsayımdır. Simülasyon eğitim ve görselleştirme amaçlıdır, operasyonel konjonksiyon analizi değildir.

## Gerçek yakın geçişler ve kaçınma

**Liste.** `tools/veri.mjs`, CelesTrak SOCRATES'in 7 günlük listesini (yaklaşık 170 bin satır) günde en çok iki kez indirir. Bağıl hızı 0,5 km/s'nin altında olan, yani birlikte uçan çiftler atılır. Yalnızca iki tarafının da yörüngesi sitede bulunan çiftler kalır. En yüksek olasılıklı 60 satır, Türk uydularının 12 ve istasyonlarla Hubble'ın 6 satırı `data/yakin.csv` dosyasına yazılır. Ziyaretçinin tarayıcısı SOCRATES'e hiç gitmez.

**3B gösterim.** İki nesnenin konumu ve hızı, en yakın an için SGP4 ile hesaplanır; yörünge düzlemleri ve karşılaşma açısı buradan gelir. Iska mesafesi ve olasılık SOCRATES'indir. Denenen 12 karşılaşmada hesaplanan bağıl hız SOCRATES değeriyle 0,01 km/s içinde aynı çıktı. Iskayı kendi elemanlarımızdan hesaplamak güvenilir değildir: elemanlar eskidikçe konum hatası kilometrelere ulaşır.

**Kaçınma.** Hız yönünde verilen Δv'nin karşılaşma anındaki etkisi Clohessy–Wiltshire denklemlerinden bulunur (n: ortalama hareket, t: kalan süre):

```
yörünge boyunca  y = Δv · (4·sin(nt)/n − 3t)
radyal           x = 2Δv · (1 − cos(nt)) / n
etkili kayma     √( (y·cos(α/2))² + x² )      α: iki hız arasındaki açı
```

İtki anı son tur içindeki en verimli noktaya alınır. Yakıt hesabı geri dönüş itkisini de içerir. "Ömürden giden", aynı Δv ile kaç gün irtifa korunabileceğidir.

## Zaman çizgisi, düşüş tahmini ve gökyüzü

**Zaman çizgisi.** CelesTrak uydu kataloğundaki yaklaşık 71 bin nesnenin ortaya çıktığı ve düştüğü ay, türü, irtifası ve eğimi 219 KB'lık bir dosyada tutulur. Katalog, enkaz parçalarına ana uydunun fırlatma tarihini yazar. Parçanın gerçek ortaya çıkışı, katalog numaraları sırayla verildiği için, o numaraya kadar görülen en son fırlatmadan bulunur; Fengyun-1C parçaları böylece 1999'da değil 2007'de belirir. Düşmüş nesnelerin katalogda yalnız son irtifası yazdığından, görüntülenen irtifa ömründen kestirilir. Noktaların yörünge üstündeki yeri temsilidir. Veriyi yenilemek için `satcat.csv` indirip `node tools/gecmis.mjs satcat.csv` çalıştırın.

**Düşüş tahmini.** Kalan ömür King-Hele bağıntısından hesaplanır: `t = ¾·(n/ṅ)·e·I₀(z)/I₁(z)`, `z = a·e/H`. Güneş etkinliği ve cismin takla atması nedeniyle ±%25 pay gösterilir. İstasyonlar, ziyaret araçları ve yükselen uydular elenir; motorlu filolar ayrı listelenir.

**Gökyüzü.** Küredeki SGP4 konumları seçilen yerin ufuk sistemine çevrilir. Bir uydu, hava karanlıksa (Güneş −6°'nin altında), Güneş alıyorsa ve en az 15° yüksekteyse "gözle görülebilir" sayılır. Uydunun gerçek parlaklığı hesaba katılmaz; bu yüzden sayı bir üst sınırdır.

## Diller

Site yedi dilde çalışır: İngilizce (varsayılan), Türkçe, Almanca, Fransızca, İspanyolca, Portekizce (Brezilya) ve Fince.

- Kodda her metin `L('türkçe','english')` çiftidir. Öteki dillerin karşılığı `js/i18n/<dil>.js` sözlüğünde **İngilizce metne göre** aranır. Sözlükte yoksa İngilizcesi görünür.
- İçinde değer olan İngilizce metin `Tx` ile yazılır: `` L(`${n} uydu`, Tx`${n} satellites`) ``. Sözlükteki anahtarı `{0} satellites` olur. Çeviride `{0}` yeri değişebilir; `{1?çoğul:tekil}`, 1 numaralı değer doluysa ilkini, boşsa ikincisini yazar.
- Bir İngilizce metin değişirse sözlüklerdeki anahtarı da değiştirilmelidir.
- Sözlük yalnızca o dil seçilince indirilir. Tek dosyalık `dist` sürümünde hepsi gömülüdür.
- Seçim tarayıcıda `leo-lang` adıyla, projeden ayrı saklanır. Yenilemek, yeni proje açmak, dosya yüklemek ya da paylaşılan bağlantıyı açmak dili değiştirmez.
- Sayı ve tarih biçimi `nLoc()` ve `dLoc()`, yüzde işaretinin yeri `pcW()` ile seçilir.

## Afet ve güneş fırtınası senaryoları

**Afet senaryosu.** Takımuydu dairesel yörünge ve J2 ile 20 saniyelik (300'den büyük filoda 40) adımlarla yayılır. Uyduların başlangıç anı sabittir (`MINE_T0`, 20 Mart 2026 ekinoksu); bu yüzden aynı proje aynı gün içinde hangi saatte açılırsa açılsın çok yakın sonuç verir. Sonuç mevsimle değişir: kışın gündüz çekim fırsatı azdır. 600'den büyük filolarda her düzlemden eşit örnek alınır. Her uydu için zincir şöyledir: komut, uydunun gördüğü ilk yer istasyonundan yüklenir; aynı uydu bölgeyi çeker; görüntü ilk istasyona iner; seçilen işleme süresi eklenir. En erken biten uydu sayılır. Deprem saati şansa bağlı olduğundan hesap, pencerenin ilk yarısındaki her an için yinelenir ve ortanca ile %90 değeri gösterilir. Pencere, uydu sayısına göre 48–336 saattir. Görüntü gelmeyen anlar en uzun bekleme sayılır. Optik kamerada Güneş en az 10° yüksekte olmalıdır. Bulut, uydular arası bağlantı ve uydunun dönme süresi hesaba katılmaz.

**Güneş fırtınası.** NOAA'nın G1–G5 ölçeği Kp 5–9'a karşılık gelir. Üst atmosferin ısınması `ΔT = 28·Kp + 0,03·e^Kp` (Jacchia 1977) ile bulunur. Yoğunluk artışı, 120 km'den yukarıda N₂, O₂, O ve He için dağılım dengesi çözümünden (Walker 1965) gelir. Alçalma, sitenin ömür modelindeki günlük değerin bu katla çarpımıdır; konum kayması `¾·n·ȧ·t²` ile hesaplanır. Kayma 1 km'yi aşınca yakın geçiş uyarıları güvenilmez sayılır ve çarpışma önlemenin puan indirimi kalkar. Fırtınanın süre boyunca tepe düzeyinde kaldığı varsayılır; sonuçlar üst sınıra yakındır. Karşılaştırma: model 400 km'de G5 için yaklaşık 4,9 kat artış verir. Mayıs 2024 fırtınasında NRLMSISE-00 modeli aynı irtifada 6 kata kadar artış göstermiştir ([Parker ve Linares](https://arxiv.org/abs/2406.08617)). Bu iki kart genel skoru değiştirmez.

## Sık sorulan sorular

Metinler `js/ui/faq.js` içindedir ve projeden bağımsızdır. Doğruluk sayıları (`FAQ_ACC`) iki geriye dönük sınamadan elle yazılmıştır; gelir, gider ya da ömür modeli değişirse sınamalar yinelenip bu sayılar güncellenmelidir.

## Zincirleme etki modeli (Kessler)

![Zincirleme çarpışmanın kürede izlenmesi](img/zincir.jpg)

200–2000 km arası 50 km'lik 36 dilimde aktif uydular, terk edilmiş gövdeler, 10 cm'den büyük ve 1–10 cm arası parçalar yarım yıllık adımlarla izlenir. Çarpışmalar kinetik gaz modeliyle hesaplanır ve Poisson dağılımıyla gerçekleşir. Yeni parçalar NASA Standart Parçalanma Modeli'ne göre saçılır, atmosfer sürüklemesiyle alçalır.

- **Örnek çarpışmanın etkisi:** model çarpışmalı ve çarpışmasız iki kez çalıştırılır; aradaki fark, kopan parçaların etkisidir.
- **Zincir katsayısı:** bir katastrofik çarpışmanın yol açtığı ortalama yeni çarpışma sayısı. 1'i geçerse enkaz kendi kendine çoğalır.
- **Risk puanı:** zincirleme çarpışma, Risk adımındaki yedinci uzay riskidir ve genel skoru etkiler.

| Senaryo | Görev sonunda inen uydu | Kaldırılan gövde | Patlama |
|---|---|---|---|
| Bugünkü gidiş | %90 | yok | yılda 4 |
| İyi uygulama | %99 | yılda 10 | yılda 1 |
| Fırlatma durursa | %90 | yok | yılda 4 |

**Doğruluk:** Çarpışma hızı, altı uzay ajansının [IADC karşılaştırmasına](https://conference.sdo.esoc.esa.int/proceedings/sdc6/paper/199/sdc6-paper199.pdf) benzeyecek şekilde ayarlanmıştır. Benzer koşullarda model 200 yılda ortalama 7,9 yılda bir çarpışma (IADC: 5–9) ve %49 parça artışı (IADC ortalaması: yaklaşık %30) verir; yani biraz kötümserdir. Terk edilmiş gövde toplamı [J. McDowell'ın kataloğundandır](https://www.planet4589.org/space/stats/acdec.html), irtifa dağılımı varsayımdır. Sonuçlar öngörü değil, senaryo karşılaştırmasıdır.

## Rapor merkezi

Sonuç adımındaki "Rapor merkezi" dört PDF tasarımı ve web raporları üretir. Hepsi seçili dil ve para birimini kullanır.

| Tasarım | İçerik |
|---|---|
| **Detaylı rapor** (A4, ~33 sayfa) | Kapak (3B küre görüntüsü, skor halkası), içindekiler, yönetici özeti (radar, KPI, güçlü/zayıf yönler), 8 bölüm, ekler (yöntem, sözlük, tüm girdiler, kayıtlı senaryolar). Her bölüm "öne çıkanlar" kutusuyla başlar. Nakit akışı, Monte Carlo dağılımı, duyarlılık, irtifa cetveli/taraması, Gantt gibi vektör grafikler; bağlantı, güç, yakıt bütçeleri; çarpışma istatistiği ve örnek karşılaşma; yıllık nakit akışı tablosu; irtifa seçenekleri, gelir × yatırım NPV tablosu, pazar, yatırım turları, görüntüleme planı, risk matrisi ve zincirleme etki. |
| **Risk raporu** (A4, ~25 sayfa; PDF ya da HTML) | Risk matrisi ve 18 riskin tek tek ayrıntısı, risklerin irtifaya göre değişimi, çarpışma olasılığı, örnek çarpışma ve parçaları, zincirleme etki ve yıl yıl tabloları, iş riskleri, önlemlerin modelde ölçülen etkisi, izleme planı, yöntem ve kaynaklar. |
| **Yatırımcı özeti** (A4, 1 sayfa) | Skor, radar, temel finans göstergeleri, nakit akışı, güçlü/zayıf yönler, sonraki adımlar. |
| **Sunum** (16:9, 17–19 slayt; PDF ya da PPTX) | Koyu tema: kapak, içerik, tek bakışta, genel değerlendirme, görev ve yörünge, yörünge ortamı, kapsama, mühendislik, finans, senaryolar, yatırım ve gelir yapısı, belirsizlik, risk, örnek çarpışma ve enkaz çözümlemesi (karşılaşma varsa), uyum, yol haritası (fırlatma tarihi varsa), öneriler, sonuç. |
| **Web raporu** (HTML) | Tek dosya; SVG grafikler, yazdırma stilleri, mobil uyumlu. |

PDF'lerde Türkçe karakterler için Noto Sans ilk kullanımda jsDelivr'den indirilir (~1,2 MB, oturum boyunca önbellekte). İndirilemezse gömülü yedek yazı tipi kullanılır.

## Uzay havası ve döviz kuru

Görev adımında "Güneş aktivitesi" otomatik seçiliyse NOAA SWPC'den son F10.7 ölçümü ve güneş çevrimi tahmini çekilir. Bu veri 12 saat önbellekte tutulur. Fırlatma ayından görev sonuna kadarki ortalama akı, yörünge ömrünü (F/140)^(1+h/350) oranında ölçekler. Değer elle de girilebilir.

Finans adımında para birimi EUR ya da TRY seçilince "Güncel kuru çek" düğmesi görünür. Kur önce ECB verisinden (frankfurter.dev) alınır, ulaşılamazsa open.er-api.com kullanılır.

## Arayüz ve tarayıcı uyumu

- Panel sonunda önceki/sonraki adım düğmeleri; mobilde etkin sekme görünür alana kaydırılır.
- Site açık temayla başlar; sağ üstteki düğme koyu temaya geçirir (seçim tarayıcıda saklanır).
- Komşu nesneler tablosu ilk 8 satırı gösterir; "Tümünü göster" ile açılır.
- Dar kürede saat kendi satırındadır; nokta boyutları tuval genişliğine göre küçülür.
- Kaçınma manevrası 0 çıktığında nedeni açıklanır (tek geçişte ulaşılabilecek en yüksek Pc = R²/2σ² eşiğin altında).

`<input type="month">` desteklemeyen tarayıcılarda (Firefox masaüstü, Safari) yıl ve ay seçicileri otomatik olarak gösterilir.

## Sunum modu

Sahneler `js/ui/show.js` içindeki `showScenes()` listesindedir: süre, başlık, altyazı ve çalıştırılacak işlev. Çarpışma gibi süresi değişen sahneler olay bittiğinde ilerler. Sunum projeyi değiştirmez; çıkınca küre ve saat eski hâline döner. `showStart(sahneler)` başka bir sahne listesi de oynatır; derin uzay turu bu yolla çalışır. Turdaki gök cisimleri gölgelendiriciyle çizilir, boyları ve uzaklıkları temsilidir.

## Çevrimdışı çalışma

`sw.js` sitenin kendi dosyalarını önce internetten ister, 4 saniyede yanıt gelmezse sakladığı kopyayı verir. Sürüm numaralı kütüphaneler ve dokular bir kez indirilir. Uydu verisi IndexedDB'de durur. Web Worker çevrimdışıyken satellite.js'i kendisi indiremediğinden, kütüphane sayfadaki kopyadan worker'ın içine gömülür.

Geliştirme sırasında eski dosya görünmesin diye localhost'ta kapalıdır; denemek için adrese `?sw` ekleyin.

## Yayınlama ve güvenlik başlığı

Site derleme adımı olmadan, dosyalar olduğu gibi yayınlanır. `vercel.json` içindeki güvenlik başlığı (CSP) yalnızca bilinen betiklere ve adreslere izin verir. `index.html` içindeki satır içi betikleri değiştirirseniz `npm test`, başlığa yazılması gereken yeni özeti söyler.
