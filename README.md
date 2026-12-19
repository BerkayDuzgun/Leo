# 🛰️ LEO İş Modeli Tasarımcısı

**Alçak Dünya yörüngesi (LEO) girişimleri için tarayıcıda çalışan ön fizibilite aracı.** Yörüngeyi, uyduyu ve iş modelini girersiniz; araç finans, mühendislik, sürdürülebilirlik, mevzuat ve çarpışma riskini birlikte hesaplayıp 100 üzerinden puanlar.

> *A browser-based early feasibility tool for low Earth orbit ventures: orbit, finance, engineering budgets, compliance and collision risk, with live satellite tracking data. The interface and reports are available in Turkish and English.*

![Uygulamanın görev adımı ve canlı 3B küre](docs/img/arayuz.jpg)

## Özellikler

- 🌍 **Canlı 3B küre:** CelesTrak'ten gelen yaklaşık 22 bin nesne (alçak yörünge, TÜRKSAT ve GPS gibi yüksek yörünge uyduları, 2.200 roket gövdesi), SGP4 ile gerçek konumlarında
- 🛰️ **44 gerçek ölçekli 3B model:** Starlink V2, TÜRKSAT tipi, GPS, GLONASS, Landsat, GÖKTÜRK-1 tipi, ISS, Soyuz, LAGEOS, Falcon 9 ve daha fazlası; parça adları ve iç görünümleriyle
- 💥 **Çarpışma simülatörü:** kendi uydunuzla gerçek bir nesnenin çarpışması, ağır çekim ve NASA Standart Parçalanma Modeli ile
- ⛓️ **Zincirleme etki (Kessler):** kopan parçaların başka uydulara ve kendi filonuza çarpma olasılığı; 50, 100 ve 200 yıllık üç senaryo, kürede yıl yıl izleme
- 🚦 **Risk listesi ve matrisi:** 18 uzay ve iş riski, nedeni, önlemi ve erken uyarı işareti
- 🧩 **Enkaz çözümlemesi:** parçaların boyutu, hızı, irtifası ve yörüngede kalma süresi; Gabbard diyagramı
- 🎞️ **Yaşanmış olaylar:** Iridium–Cosmos (2009), Fengyun-1C (2007), USA-193 (2008) ve Cosmos 1408 (2021) tek tıkla; çarpışmayı video olarak indirme
- 💰 **Finans:** NPV, IRR, geri dönüş, üç senaryo, duyarlılık ve 1.500 denemelik Monte Carlo
- 🧾 **Müşteri ve pazar hesabı:** gelir, müşteri sayısı × pazar payı × ücretten çıkar
- 🏦 **Yatırım turları:** gereken para, paranın biteceği ay, hisse tablosu ve yatırımcı getirisi
- 📷 **Görüntüleme planı:** seçtiğiniz bölgeyi takımuydunuz ne sıklıkla çekebilir?
- 📡 **Mühendislik:** bağlantı, güç ve yakıt bütçeleri, kapsama, yer istasyonu teması
- 🛰️ **Geçiş tahmini:** seçtiğiniz uydu bulunduğunuz yerin üstünden ne zaman geçecek, gözle görülür mü?
- 📍 **Kendi yer istasyonlarınız:** haritaya tıklayarak ekleyin
- 🚀 **Roket karşılaştırması** ve 🎯 **hedefe göre öneri** (ör. IRR en az %25)
- ☀️ **Uzay havası:** NOAA F10.7 verisine göre yörünge ömrü
- ⚖️ **Uyum:** mevzuat ve sürdürülebilirlik kontrol listeleri, skoru en çok yükselten adımlar
- 📄 **Raporlar:** detaylı PDF (~33 sayfa), ayrı risk raporu (~25 sayfa; PDF, HTML, CSV), tek sayfalık yatırımcı özeti, 16:9 sunum (PDF ya da düzenlenebilir PowerPoint) ve HTML rapor
- 🔗 **Bağlantıyla paylaşım:** proje bağlantının içinde taşınır; hesap ve sunucu kaydı yok
- 🌗 Türkçe / İngilizce, açık / koyu tema, USD / EUR / TRY

## Ekran görüntüleri

| Çarpışma simülasyonu | Finans adımı |
|---|---|
| ![İki uydunun temas anı](docs/img/carpisma.png) | ![Finans girdileri](docs/img/finans.jpg) |

**Otomatik üretilen sunumdan slaytlar**

![Sunumdan altı slayt](docs/img/sunum.png)

## Hızlı başlangıç

[Node.js](https://nodejs.org) 18 veya üstü yeterlidir; `npm install` gerekmez.

```bash
git clone https://github.com/BerkayDuzgun/Leo.git
cd Leo
npm run dev      # http://localhost:5173, dosya kaydedilince sayfa yenilenir
```

Sunucu kurmadan denemek için `index.html` dosyasını çift tıklayarak da açabilirsiniz. 3B küre, takip verisi ve PDF yazı tipi için internet bağlantısı gerekir.

| Komut | İşlev |
|---|---|
| `npm run dev` | Canlı yenilemeli geliştirme sunucusu |
| `npm run build` | Paylaşılabilir tek dosya: `dist/leo-is-modeli-tasarimcisi.html` |
| `npm run veri` | `data/` içindeki hazır takip verisini yeniler (`-- --onbellek` ile internete çıkmadan) |
| `npm test` | Hesap, TLE/OMM ayrıştırma ve çarpışma fiziği, zincirleme model, pazar ve yatırım birim testleri; yayın dosyalarının denetimi |

`index.html` içindeki satır içi betikleri değiştirirseniz `npm test`, `vercel.json` güvenlik başlığına yazılması gereken yeni özeti söyler.

## Kullanım

1. **Görev** adımında iş modelini, irtifayı, eğimi ve uydu sayısını seçin.
2. **Mühendislik, Sürdürülebilirlik, Finans, Mevzuat** ve **Plan** adımlarını doldurun. Skorlar siz yazdıkça güncellenir.
3. **Risk** adımında komşu nesneleri inceleyin ve çarpışma simülasyonunu başlatın.
4. **Sonuç** adımındaki rapor merkezinden çıktınızı indirin.
5. **Karşılaştır** adımında kaydettiğiniz tasarımları yan yana görün (en çok 20 kayıt). **JSON’dan ekle** düğmesi, indirilmiş bir projeyi açık projenizi değiştirmeden listeye ekler.

Proje yükleme, silme ve yeni proje gibi işlemlerden sonra çıkan **Geri al** düğmesi önceki hâle döndürür.

## Teknik ayrıntılar

Çerçeve kullanılmadan, düz JavaScript ile yazılmıştır. 3B görünüm Three.js ve satellite.js, PDF çıktısı jsPDF kullanır.

<details>
<summary><b>Klasör yapısı</b></summary>

```
index.html              yalnızca işaretleme (markup)
css/app.css             tüm stiller
js/data/land.js         kıta kıyı çizgileri (küre ve yer izi haritası)
js/data/pdf-font.js     PDF için gömülü font
js/data/domain.js       sabitler, iş modelleri, bantlar, temsili katalog, yer istasyonları
js/core/util.js         DOM kısayolları, dil, sayı ve para birimi biçimlendirme
js/core/spaceweather.js NOAA F10.7 güneş akısı: ölçüm + çevrim tahmini, ömür ölçeklemesi
js/core/state.js        varsayılan durum, birleştirme, localStorage
js/core/calc.js         saf hesaplar: yörünge, nakit akışı, skorlar, bütçeler, Monte Carlo
js/core/biz.js          saf hesaplar: müşteri ve pazar, yatırım turları, görüntüleme planı
js/core/share.js        bağlantıyla paylaşım, dışarıdan gelen projenin temizlenmesi
js/ui/labels.js         TR/EN etiketler, sözlük
js/ui/forms.js          form oluşturucular
js/ui/outputs.js        sonuç panelleri, metin raporu
js/ui/charts.js         nakit grafiği, yer izi haritası, yedek Plotly küre
js/ui/passes.js         geçiş tahmini ve kullanıcı yer istasyonları
js/ui/goal.js           hedefe göre öneri, fırlatma aracı karşılaştırması
js/ui/biz.js            pazar, yatırım ve görüntüleme kartları
js/ui/risks.js          risk listesi, matris, CSV
js/ui/welcome.js        karşılama ekranı ve kısa tur
js/tle/tle.js           gerçek takip verisi: CelesTrak'ten otomatik çekme, dosya okuma, önbellek
js/globe/globe.js       Three.js küre: SGP4 işçisi, katmanlar, arama, takip, zaman hızı
js/globe/materials.js   model dokuları, malzemeler, gölge düzeltmesi
js/globe/parts.js       uydu parça kütüphanesi: panel, anten, itici, yalıtım, iç donanım; geometri birleştirme
js/globe/models.js      18 genel model (uydular, istasyonlar, kapsül, roket kademesi, enkaz) ve model seçimi
js/globe/fleet.js       26 gerçek tip (Starlink V2, sabit yörünge, GLONASS, Landsat, Soyuz, Falcon 9…), ad eşleştirme, öne çıkanlar
js/globe/tiles.js       yakından Dünya: NASA GIBS karoları, gece ışıkları
js/globe/near.js        kendiniz yaklaşınca yakındaki uyduların modele dönüşmesi
js/globe/inspect.js     yakından inceleme: parça adları, iç görünüm, model seçimi, fotoğraf
js/globe/breakup.js     NASA Standart Parçalanma Modeli ve parça ömrü (saf hesap)
js/globe/kessler.js     zincirleme çarpışma modeli (saf hesap)
js/globe/kessview.js    zincirleme etki kartı, grafikleri ve kürede yıl yıl izleme
js/globe/conj.js        yakın geçiş istatistiği, 3B çarpışma simülasyonu
js/globe/fx.js          çarpma anı: ilerleyen kırılma, kıvılcım, folyo, plazma
js/globe/events.js      yaşanmış olaylar
js/globe/analysis.js    enkaz çözümlemesi kartı ve grafikleri
js/globe/record.js      çarpışma videosu kaydı
js/export.js            TXT/JSON/CSV, dosya kaydetme, Claude değerlendirmesi
js/report/report.js     rapor merkezi: detaylı PDF, yatırımcı özeti, sunum, HTML rapor
js/report/riskrep.js    risk raporu ve detaylı raporun ek bölümleri
js/report/pptx.js       aynı sunumun PowerPoint çıktısı
js/ui/motion.js         arayüz hareketleri: adım geçişi, skor sayacı, tema geçişi
js/main.js              güncelleme döngüsü, olaylar, açılış, döviz kuru
tools/serve.mjs         canlı yenilemeli geliştirme sunucusu ve CelesTrak önbellek vekili
tools/build.mjs         tek dosya derleyici
tools/veri.mjs          takip verisinin küçültülmüş kopyasını hazırlar
data/                   siteyle gelen takip verisi (yedek)
.github/workflows/      6 saatte bir çalışan veri güncellemesi
tests/calc.test.mjs     birim testleri
tests/site.test.mjs     yayın dosyaları ve güvenlik başlığı denetimi
docs/img/               README görselleri
vercel.json             Vercel dağıtım ayarı
```

Betikler klasik `<script>` olarak sırayla yüklenir ve ortak global kapsamı paylaşır. Bu sayede ES modüllerinin `file://` kısıtına takılmadan çalışırlar. `index.html` içindeki sıra önemlidir.

</details>

<details>
<summary><b>Gerçek takip verisi (TLE / OMM)</b></summary>

- **Otomatik:** Risk adımındaki seçili gruplar (varsayılan: aktif uydular, dört büyük enkaz bulutu ve roket gövdeleri; yaklaşık 22 bin nesne) CelesTrak GP servisinden **OMM/CSV** biçiminde çekilir. Klasik TLE biçimi 5 haneli katalog numarasıyla sınırlıdır; 99999'u aşan yeni nesneler (Aralık 2026'da 1.200'den fazla) yalnızca OMM'de bulunur.
- **Önbellek:** Her grup IndexedDB'de saklanır. CelesTrak veriyi 2 saatte bir yeniler ve daha sık indiren IP'leri engeller. Bu yüzden 2 saatten genç bir grup için istek atılmaz. 403/429 ya da "zaten indirdiniz" yanıtı gelen grup 2 saat boyunca hiç sorulmaz. Sayfa açıkken her 15 dakikada bir eskiyen grup olup olmadığı kontrol edilir.
- **Geliştirme vekili:** `npm run dev` ile açıldığında istekler `/__celestrak` üzerinden gider. Sunucu her grubu `.cache/celestrak/` klasöründe 2 saat tutar. Böylece tarayıcı önbelleği silinse ya da sayfa sık yenilense bile CelesTrak'e tekrar gidilmez.
- **Yayındaki site:** GitHub Actions 6 saatte bir veriyi indirir, küçültür ve `data` dalına yazar. Site önce bu kopyaya bakar; böylece ortak ağdaki ziyaretçiler CelesTrak sınırına takılmaz. Kopya 12 saatten eskiyse ya da "Şimdi güncelle"ye basılırsa doğrudan CelesTrak'e gidilir.
- **Yedek:** `data/` klasöründeki kopya siteyle birlikte gelir. İlk açılışta veri hemen görünür; CelesTrak ve GitHub yanıt vermese de site gerçek katalogla çalışır. Verinin yaşı ekranda yazar.
- **Dosya:** TLE, 3LE, OMM CSV ve OMM JSON dosyaları yüklenebilir.
- **Yalnız kürede görünenler:** Apojesi 2.100 km'yi aşan uydular ile roket gövdeleri kürede ve aramada vardır; risk skoruna ve yoğunluğa katılmaz. Roket gövdeleri zincirleme modelde zaten terk edilmiş gövde olarak sayılıdır.
- En az 3.000 nesnelik bir katalog yüklüyse **nesne yoğunluğu** (enkaz riski, genel skor, irtifa cetveli) temsili model yerine gerçek veriden hesaplanır. Ölçek logaritmiktir ve en kalabalık kabuk 100 kabul edilir.

</details>

<details>
<summary><b>3B küre</b></summary>

Three.js (r170) ve satellite.js (SGP4) CDN üzerinden modül olarak yüklenir. Yüklenemezse eski Plotly küre kullanılır. Tüm katalog bir Web Worker içinde SGP4 ile hesaplanır. Ara kareler yörünge düzleminde döndürülerek hareket akıcı tutulur.

- **Kontrol:** Sol tuşla sürükleyince döner, sağ tuşla sürükleyince kayar. Tekerlek imlecin bulunduğu noktaya yakınlaştırır. Tek tık nesneyi seçer, çift tık takip eder. `Esc` seçimi ve takibi bırakır. **Şimdi** düğmesi gerçek zamana döner.
- **Araçlar:**
  - Nesne arama (ad ya da NORAD no)
  - Katman menüsü (aktif, enkaz, roket gövdesi, istasyonlar, kendi takımyıldızımız, etiketler)
  - Tam ekran
  - Zaman hızı (1× – 3600×)
- **Doku:** Gündüz ve gece karışımı, okyanus yansıması ve atmosfer halkası içerir. Doku indirilemezse kıyı çizgisi verisinden çizilir.

</details>

<details>
<summary><b>Çarpışma simülatörü</b></summary>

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

#### Modeller ve çarpışma anı

- Nesneler gerçek boyutlarındadır (1 sahne birimi = 1000 km, model ölçeği 1 m). Görev türüne göre model seçilir: yer gözlem (teleskop + altın MLI), haberleşme (anten çanakları), düz panel takımuydu, modüler istasyon, roket üst kademesi ve buruşuk enkaz. Dokular (MLI folyo, GaAs hücreler, radyatör, boya) tuval üzerinde üretilir; indirilen dosya yoktur.
- Yaklaşma boyunca kamera uydumuzun birkaç on metre arkasından karşı nesneye bakar (takip çekimi); karşı nesne uzaktayken işaret ve etiketle görünür, yaklaştıkça modeli büyür. Son yüzlerce metrede kamera iki gövdeyi yandan gören çekime geçer. Zaman ölçeği 1/5000×'e kadar iner; temas anı gövde boyutlarından hesaplanır. Kamerayı elle oynatırsanız "Oto kamera" düğmesiyle geri dönebilirsiniz.
- Yıkıcı çarpışmada kırılma temas noktasından gövdeye doğru ilerler: paneller hücrelerine, kutular levhalara, silindirler eğri plakalara ayrılır. Kıvılcım izleri, parlayan folyo, plazma ve gecikmeli patlamalar eklenir. Yıkıcı olmayan çarpışmada büyük gövde hayatta kalır ve takla atar.
- Dünya yaklaştıkça netleşir: 9.000 km'nin altında NASA GIBS'in açık karoları (gündüz Blue Marble, gece Black Marble, en ince düzey 500 m/piksel) yüklenir. Servise ulaşılamazsa tek parça doku (yaklaşık 10 km/piksel) gösterilir. Görüntü canlı değildir; bulutsuz bir birleştirmedir.
- Kürede bir uyduya tekerlekle ya da iki parmakla yaklaştığınızda nokta, 3B modele dönüşür (en yakın 5 nesne, yaklaşık 700 km içinde). İmleç uydunun üstündeyken kamera ona kilitlenir, iyice uzaklaşınca bırakır. Model uzaktan okunur boyda büyütülür, yaklaşık son 100 metrede gerçek ölçeğine iner. Zaman hızı 60 katı aşınca yakındaki modeller gizlenir.
- Boş arama kutusuna tıklayınca **Öne çıkanlar** listesi açılır (ISS, TÜRKSAT 6A, GÖKTÜRK-1, İMECE, Hubble, GPS…); seçilen uydu doğrudan yakından açılır.
- Kürede seçilen nesne "Yakından incele" ile gerçek ölçekli modelinde görülebilir. Model türe göre temsilidir ve çoğu yüzlerce parçadan oluşur. **Parça adları** her parçanın görevini anlatır, **İçini göster** yakıt tankı, batarya ve tepki tekerlerini açar, **Fotoğraf** görüntüyü PNG olarak kaydeder. Güneş panelleri Güneş'i izler. Kendi uydunuzda itki türü ve koyu kaplama tasarımınızdan gelir; gövde tipi listeden değiştirilebilir.

#### Model ne kadar tutuyor?

| Olay | Karşılaştırma | Model | Gözlem |
|---|---|---|---|
| Fengyun-1C | 9,8 yıl sonra yörüngede kalan | %79–83 | %83 |
| Iridium–Cosmos | ~7 yıl sonra kalan | %76–77 | %58–68 |
| Cosmos 1408 | 2,75 yıl sonra kalan | %12–17 | %37 |

Önleyici kütleleri ve Cosmos 1408'in çarpma hızı yayımlanmadığı için varsayımdır.
- İşletim sisteminde "hareketi azalt" açıksa ekrandaki flaş ve başlık animasyonları kapatılır.

Konumlar idealleştirilmiş dairesel yörüngelerdir; nesne sınıfına göre kütleler varsayımdır. Simülasyon eğitim ve görselleştirme amaçlıdır, operasyonel konjonksiyon analizi değildir.

</details>

<details>
<summary><b>Zincirleme etki modeli (Kessler)</b></summary>

![Zincirleme çarpışmanın kürede izlenmesi](docs/img/zincir.jpg)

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

</details>

<details>
<summary><b>Rapor merkezi</b></summary>

Sonuç adımındaki "Rapor merkezi" dört PDF tasarımı ve web raporları üretir. Hepsi seçili dil ve para birimini kullanır.

| Tasarım | İçerik |
|---|---|
| **Detaylı rapor** (A4, ~33 sayfa) | Kapak (3B küre görüntüsü, skor halkası), içindekiler, yönetici özeti (radar, KPI, güçlü/zayıf yönler), 8 bölüm, ekler (yöntem, sözlük, tüm girdiler, kayıtlı senaryolar). Her bölüm "öne çıkanlar" kutusuyla başlar. Nakit akışı, Monte Carlo dağılımı, duyarlılık, irtifa cetveli/taraması, Gantt gibi vektör grafikler; bağlantı, güç, yakıt bütçeleri; çarpışma istatistiği ve örnek karşılaşma; yıllık nakit akışı tablosu; irtifa seçenekleri, gelir × yatırım NPV tablosu, pazar, yatırım turları, görüntüleme planı, risk matrisi ve zincirleme etki. |
| **Risk raporu** (A4, ~25 sayfa; PDF ya da HTML) | Risk matrisi ve 18 riskin tek tek ayrıntısı, risklerin irtifaya göre değişimi, çarpışma olasılığı, örnek çarpışma ve parçaları, zincirleme etki ve yıl yıl tabloları, iş riskleri, önlemlerin modelde ölçülen etkisi, izleme planı, yöntem ve kaynaklar. |
| **Yatırımcı özeti** (A4, 1 sayfa) | Skor, radar, temel finans göstergeleri, nakit akışı, güçlü/zayıf yönler, sonraki adımlar. |
| **Sunum** (16:9, 17–19 slayt; PDF ya da PPTX) | Koyu tema: kapak, içerik, tek bakışta, genel değerlendirme, görev ve yörünge, yörünge ortamı, kapsama, mühendislik, finans, senaryolar, yatırım ve gelir yapısı, belirsizlik, risk, örnek çarpışma ve enkaz çözümlemesi (karşılaşma varsa), uyum, yol haritası (fırlatma tarihi varsa), öneriler, sonuç. |
| **Web raporu** (HTML) | Tek dosya; SVG grafikler, yazdırma stilleri, mobil uyumlu. |

PDF'lerde Türkçe karakterler için Noto Sans ilk kullanımda jsDelivr'den indirilir (~1,2 MB, oturum boyunca önbellekte). İndirilemezse gömülü yedek yazı tipi kullanılır.

</details>

<details>
<summary><b>Uzay havası ve döviz kuru</b></summary>

Görev adımında "Güneş aktivitesi" otomatik seçiliyse NOAA SWPC'den son F10.7 ölçümü ve güneş çevrimi tahmini çekilir. Bu veri 12 saat önbellekte tutulur. Fırlatma ayından görev sonuna kadarki ortalama akı, yörünge ömrünü (F/140)^(1+h/350) oranında ölçekler. Değer elle de girilebilir.

Finans adımında para birimi EUR ya da TRY seçilince "Güncel kuru çek" düğmesi görünür. Kur önce ECB verisinden (frankfurter.dev) alınır, ulaşılamazsa open.er-api.com kullanılır.

</details>

<details>
<summary><b>Arayüz ve tarayıcı uyumu</b></summary>

- Panel sonunda önceki/sonraki adım düğmeleri; mobilde etkin sekme görünür alana kaydırılır.
- Site açık temayla başlar; sağ üstteki düğme koyu temaya geçirir (seçim tarayıcıda saklanır).
- Komşu nesneler tablosu ilk 8 satırı gösterir; "Tümünü göster" ile açılır.
- Dar kürede saat kendi satırındadır; nokta boyutları tuval genişliğine göre küçülür.
- Kaçınma manevrası 0 çıktığında nedeni açıklanır (tek geçişte ulaşılabilecek en yüksek Pc = R²/2σ² eşiğin altında).

`<input type="month">` desteklemeyen tarayıcılarda (Firefox masaüstü, Safari) yıl ve ay seçicileri otomatik olarak gösterilir.

</details>

## Veri kaynakları

| Kaynak | Kullanım |
|---|---|
| [CelesTrak](https://celestrak.org) | Uydu ve enkaz yörünge verisi |
| [J. McDowell, GCAT](https://www.planet4589.org/space/stats/acdec.html) | Terk edilmiş gövde ve parça sayıları |
| [NOAA SWPC](https://www.swpc.noaa.gov) | F10.7 güneş akısı ölçümü ve tahmini |
| [Frankfurter](https://frankfurter.dev) (ECB), [ExchangeRate-API](https://www.exchangerate-api.com) | Döviz kurları |

Fırlatma aracı kapasiteleri ve fiyatları Aralık 2026 itibarıyla kamuya açık kaynaklardan alınmış kaba değerlerdir; kaynak bağlantıları kartın içindedir.

## Sınırlar

Sonuçlar yaklaşık modellere dayanır; eğitim ve ön fizibilite amaçlıdır. Operasyonel çarpışma analizi, mühendislik kararı ya da yatırım tavsiyesi olarak kullanılmamalıdır.
