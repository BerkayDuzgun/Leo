<div align="center">

# 🛰️ Low Earth Orbit İ.M.T.

**LEO İş Modeli Tasarımcısı:** uydu girişiminizi yörüngeye çıkmadan önce tarayıcınızda deneyin.

Yörüngeyi, uyduyu ve iş modelini girin. Araç finans, mühendislik, sürdürülebilirlik,<br>mevzuat ve çarpışma riskini birlikte hesaplayıp 100 üzerinden puanlasın.

[**Siteyi aç**](https://leo-pied-delta.vercel.app) · [Ne kadar doğru?](#ne-kadar-doğru) · [Kullanım](#kullanım) · [Kurulum](#kurulum) · [Teknik belge](docs/TEKNIK.md)

![JavaScript](https://img.shields.io/badge/JavaScript-çerçevesiz-f7df1e?logo=javascript&logoColor=black)
![Three.js](https://img.shields.io/badge/Three.js-r170-000000?logo=threedotjs)
![Dil](https://img.shields.io/badge/dil-7%20dil-2f6f8f)
[![Lisans](https://img.shields.io/badge/lisans-Apache%202.0-15223b)](LICENSE)
[![Testler](https://github.com/BerkayDuzgun/Leo/actions/workflows/test.yml/badge.svg)](https://github.com/BerkayDuzgun/Leo/actions/workflows/test.yml)
[![Uydu verisi](https://github.com/BerkayDuzgun/Leo/actions/workflows/veri.yml/badge.svg)](https://github.com/BerkayDuzgun/Leo/actions/workflows/veri.yml)

<img src="docs/img/arayuz.jpg" alt="Görev adımı, skorlar ve canlı 3B küre" width="900">

</div>

> **In English:** Low Earth Orbit İ.M.T. (*İş Modeli Tasarımcısı*, Turkish for "business model designer") is a browser-based early feasibility tool for low Earth orbit ventures. It scores orbit, finance, engineering, compliance and collision risk together, and shows about 22,000 tracked objects on a live 3D globe. Tested against the real results of two companies, its five-year revenue forecasts were 96.5% (Iridium NEXT) and 95.4% (Globalstar) accurate; profit was harder to predict ([details below](#ne-kadar-doğru)). The interface and reports are available in Turkish and English.

## Neler yapar?

| | |
|---|---|
| 🌍 **Canlı küre** | Yaklaşık 22 bin uydu, roket gövdesi ve enkaz parçası gerçek konumunda |
| 🛰️ **223 uydu ve roket modeli** | Gerçek ölçekte; yaklaşın, parçalarını tanıyın, göreve göre değişen içini açın |
| ☁️ **Gerçek bulutlar ve gökyüzü** | NASA’nın son günlük bulut görüntüsü, 5044 gerçek yıldız, Ay ve Güneş yerinde |
| 💥 **Çarpışma simülatörü** | Uydunuz gerçek bir nesneye çarparsa ne olur, kaç parça çıkar? |
| ⚠️ **Gerçek yakın geçişler** | Bu hafta hangi uydular birbirine yaklaşıyor? Kürede izleyin |
| 🚀 **Kaçınma manevrası** | Ne kadar önce, ne kadar itki ve yakıtla kurtulursunuz? |
| ⛓️ **Zincirleme etki** | Kopan parçalar 50, 100 ve 200 yılda başka uyduları nasıl etkiler? |
| 👁️ **Uydunun gözünden** | Kamera uydunun yerine geçer; yakınlaştırınca noktaya kilitlenip binaları ve yolları gösterir, gördüğü alan haritada işaretlenir |
| 📏 **Boy karşılaştırma** | İki aracı ve bir insanı aynı ölçekte yan yana koyun: Sputnik ile Starlink gibi |
| 🪐 **Derin uzay turu** | Voyager, Juno ve Cassini gibi sekiz araç, gittikleri yerde |
| 🆘 **Afet senaryosu** | İzmir’de deprem olsa uydunuz ilk görüntüyü kaç dakikada indirir? |
| 🌩️ **Güneş fırtınası** | G1’den G5’e: alçalma, konum kayması, fazladan yakıt ve artan çarpışma riski |
| 🕰️ **1957’den bugüne** | Yörüngenin yıl yıl nasıl dolduğunu gösteren zaman çizgisi |
| 🔭 **Gökyüzü** | Şu anda tepenizden hangi uydular geçiyor, hangileri düşmek üzere? |
| ▶️ **Sunum modu** | Tek düğmeyle kendi kendine ilerleyen tam ekran tur |
| 💰 **Finans** | NPV, IRR, geri dönüş süresi, üç senaryo, Monte Carlo, yatırım turları |
| 📡 **Mühendislik** | Bağlantı, güç ve yakıt bütçesi, kapsama, yer istasyonu teması |
| 🚦 **Risk ve uyum** | 18 risklik matris, mevzuat ve sürdürülebilirlik kontrol listeleri |
| 📄 **Raporlar** | Detaylı PDF, risk raporu, yatırımcı özeti ve PowerPoint sunumu |

Site İngilizce açılır. Sağ üstten Türkçe, Almanca, Fransızca, İspanyolca, Portekizce ya da Fince seçebilirsiniz; seçiminiz siz değiştirene kadar hatırlanır.

Hesap açmak gerekmez. Projeniz tarayıcınızda kalır; isterseniz bağlantıyla paylaşırsınız.

## Ne kadar doğru?

Siteyi iki gerçek şirketle sınadık. Her seferinde yalnızca başlangıç yılında bilinen değerleri girdik ve 5 yıllık tahmini, şirketin sonradan açıkladığı sonuçlarla karşılaştırdık.

| Doğruluk | Iridium NEXT, 2019–2023 | Globalstar, 2014–2018 |
|---|---:|---:|
| Yıllık gelir | %96,5 | %95,4 |
| İşletme gideri (OpEx) | %88,7 | %90,5 |
| Faaliyet kârı (EBITDA) | %92,6 | %58,9 |
| **Üçünün ortalaması** | **%92,6** | **%81,6** |
| Her yılı ilk yılın aynısı saysaydık | %87,2 | %74,9 |
| Yörünge periyodu | %99,95 | %99,99 |

Globalstar'da kâr tahmini zayıf kaldı. Şirketin kâr payı ince olduğu için gelir ve giderdeki %5–10'luk hatalar, ikisinin farkı olan EBITDA'da katlandı. Kâr payı düşük projelerde tek sayıya değil, sitenin verdiği olasılık aralığına bakın.

### İlk sınama: Iridium NEXT

Iridium NEXT, 780 km yükseklikte 66 uydulu bir haberleşme takımuydusu. Siteye yalnızca 2019 başında bilinen değerleri girdik ve 5 yıllık tahmini, şirketin açıkladığı 2019–2023 sonuçlarıyla karşılaştırdık.

| Ne tahmin edildi? | Ortalama sapma | Doğruluk |
|---|---:|---:|
| Yıllık gelir | %3,5 | %96,5 |
| Faaliyet kârı (EBITDA) | %7,4 | %92,6 |
| İşletme gideri (OpEx) | %11,3 | %88,7 |
| **Finansal tahmin, üçünün ortalaması** | **%7,4** | **%92,6** |
| Yörünge periyodu (100,45 dk; gerçekte ~100,4 dk) | %0,05 | %99,95 |

Doğruluk, 100'den ortalama mutlak yüzde hatanın (MAPE) çıkarılmasıyla bulundu.

### Yıl yıl sonuçlar (milyon $)

| Yıl | Gelir: gerçek | Gelir: site | Sapma | EBITDA: gerçek | EBITDA: site | Sapma |
|---|---:|---:|---:|---:|---:|---:|
| 2019 | 560,4 | 560,0 | −%0,1 | 331,7 | 330,0 | −%0,5 |
| 2020 | 583,4 | 602,0 | +%3,2 | 355,6 | 372,0 | +%4,6 |
| 2021 | 614,5 | 647,2 | +%5,3 | 378,2 | 417,2 | +%10,3 |
| 2022 | 721,0 | 695,7 | −%3,5 | 424,0 | 465,7 | +%9,8 |
| 2023 | 790,7 | 747,9 | −%5,4 | 463,1 | 517,9 | +%11,8 |
| **Toplam** | **3.270,0** | **3.252,7** | **−%0,5** | **1.952,6** | **2.102,7** | **+%7,7** |

**Bu sonuç nasıl okunmalı?**

- İlk yılın geliri ve gideri zaten girdiydi. Yalnız 2.–5. yıllara bakılırsa finansal doğruluk **%90,8** olur.
- Her yıl ilk yılın aynısı varsayılsaydı ortalama sapma %12,8 olurdu; sitede %7,4.
- En zayıf nokta giderdir. Site yıllık gideri sabit tutar; gerçek gider 2023'te 327,6 milyon dolara çıktı ve o yılki sapma %29,8 oldu.
- Gelir tahmini, girdiğiniz büyüme oranına bağlıdır. Burada %7,5 girildi; gerçekte ortalama %9,0 oldu.

Site ayrıca yatırımın 5 yılda geri dönmeyeceğini ve 780 km'deki Iridium 33 ile Kosmos 2251 enkazını doğru gösterdi.

<details>
<summary><b>Sınamayı tekrarlamak için girdiler ve kaynaklar</b></summary>
<br>

| Girdi | Değer |
|---|---|
| Yörünge | 780 km, 86,4° eğim, 6 düzlemde 66 uydu |
| Uydu kütlesi | 860 kg |
| Yatırım | 3.000 milyon $ (fırlatma 510, geliştirme ve üretim 2.300, yer segmenti 190) |
| İlk yıl geliri / gideri | 560 / 230 milyon $ |
| Gelir büyümesi / iskonto | %7,5 / %10 |
| Ufuk | 5 yıl |

Canlı uydu takibi ve uzay havası verisi kapalı tutuldu; böylece bugünün bilgisi 2019 hesabına karışmadı. Gerçek OpEx, gelirden operasyonel EBITDA çıkarılarak bulundu.

Iridium'un açıklamaları (sec.gov): [2018 sonuçları ve 2019 beklentisi](https://www.sec.gov/Archives/edgar/data/1418819/000119312519055501/d715493dex991.htm), [2018 yıllık raporu](https://www.sec.gov/Archives/edgar/data/1418819/000141881919000005/irdm_12312018x10k.htm), [2020 sonuçları](https://www.sec.gov/Archives/edgar/data/1418819/000119312521037283/d130609dex991.htm), [2022 sonuçları](https://www.sec.gov/Archives/edgar/data/1418819/000141881923000008/pressreleaseq42022.htm), [2023 sonuçları](https://www.sec.gov/Archives/edgar/data/1418819/000141881924000006/pressreleaseq42023.htm).

</details>

### İkinci sınama: Globalstar

Globalstar, 1.414 km yükseklikte 24 yeni uydusunu 2013'te tamamladı. Tek bir kural kullandık: 2013'ün gelir artışı (%8,4) sürer, gider 2013 düzeyinde kalır. İlk yılın geliri de tahmindir.

| Yıl | Gelir: gerçek | Gelir: site | Sapma | EBITDA: gerçek | EBITDA: site | Sapma |
|---|---:|---:|---:|---:|---:|---:|
| 2014 | 90,1 | 89,7 | −%0,4 | 17,4 | 18,8 | +%8,0 |
| 2015 | 90,5 | 97,2 | +%7,4 | 16,0 | 26,3 | +%64,6 |
| 2016 | 96,9 | 105,4 | +%8,8 | 20,5 | 34,5 | +%68,1 |
| 2017 | 112,7 | 114,2 | +%1,4 | 32,2 | 43,3 | +%34,7 |
| 2018 | 130,1 | 123,8 | −%4,9 | 40,6 | 52,9 | +%30,4 |
| **Toplam** | **520,2** | **530,2** | **+%1,9** | **126,7** | **175,9** | **+%38,8** |

İki sınamada da en zayıf nokta giderdi: site yıllık gideri sabit tutar, gerçekte gider artar. İki şirket küçük bir örnektir ve ikisi de haberleşme uydusu işletir; başka projelerde oran farklı çıkabilir.

<details>
<summary><b>Girdiler ve kaynaklar</b></summary>
<br>

| Girdi | Değer |
|---|---|
| Yörünge | 1.414 km, 52° eğim, 8 düzlemde 24 uydu, her biri 700 kg |
| Yatırım | 1.070,7 milyon $ (uydu ve diğer 683,2, fırlatma 255,9, yer ağı 131,6) |
| İlk yıl geliri / gideri | 89,66 / 70,86 milyon $ |
| Gelir büyümesi / iskonto | %8,4 / %10 |
| Ufuk | 5 yıl |

Yörünge periyodunun gerçek değeri, CelesTrak kayıtlarındaki 23 uydunun ortak periyodudur (114,081 dk; site 114,089 dk).

Globalstar'ın açıklamaları: [2013 yıllık raporu](https://www.sec.gov/Archives/edgar/data/0001366868/000114420414014640/v369443_10k.htm), [2014 sonuçları](https://www.sec.gov/Archives/edgar/data/0001366868/000136686815000010/gsat20141231-ex991.htm), [2015 yıllık raporu](https://www.sec.gov/Archives/edgar/data/0001366868/000136686816000113/gsat-20151231x10k.htm), [2017 sonuçları](https://www.sec.gov/Archives/edgar/data/0001366868/000136686818000005/gsat20171231-ex991.htm), [2018 yıllık raporu](https://www.sec.gov/Archives/edgar/data/1366868/000136686819000020/gsat-20181231x10k.htm).

</details>

### Çarpışma ve enkaz modeli

Parçalanma modelinin sonucu, yaşanmış üç olayda yörüngede kalan enkaz oranıyla karşılaştırıldı:

| Olay | Geçen süre | Model | Gözlem | Uyum |
|---|---|---:|---:|---|
| Fengyun-1C (2007) | 9,8 yıl | %79–83 | %83 | iyi |
| Iridium–Cosmos (2009) | ~7 yıl | %76–77 | %58–68 | biraz yüksek |
| Cosmos 1408 (2021) | 2,75 yıl | %12–17 | %37 | zayıf |

Yöntem ve varsayımlar [teknik belgede](docs/TEKNIK.md#model-ne-kadar-tutuyor) anlatılır.

## Yakından bakın

### Dünya'nın çevresinde ne var?

Alçak yörüngedeki uydular, sabit yörünge halkası (sarı), roket gövdeleri (gri) ve enkaz (kırmızı) aynı kürede. Konumlar [CelesTrak](https://celestrak.org) verisinden SGP4 ile hesaplanır.

![Alçak yörünge kabuğu ve sabit yörünge halkası](docs/img/yorungeler.jpg)

### Bir uyduyu inceleyin

Arama kutusuna tıklayın, **Öne çıkanlar** listesinden birini seçin: TÜRKSAT 6A, GÖKTÜRK-1, İMECE, ISS, Hubble… Parça adlarına tıklayınca her birinin ne işe yaradığı yazar.

![TÜRKSAT 6A'nın parça adlarıyla incelenmesi](docs/img/inceleme.jpg)

<details>
<summary><b>Model galerisi</b></summary>
<br>

![On altı örnek model](docs/img/modeller.jpg)

| Grup | Modellerden bazıları |
|---|---|
| Haberleşme ve konumlama | Starlink, Kuiper, OneWeb, Iridium, Globalstar, O3b, TÜRKSAT 3A, 4A ve 6A, Inmarsat, GPS, GLONASS, NavIC, Molniya |
| Gözlem ve bilim | Landsat, GÖKTÜRK-1 tipi, ICEYE, NISAR, GOES, Meteosat, SWOT, GRACE-FO, Hubble, Fermi, XMM-Newton, LAGEOS, Sentinel-1, MetOp, Envisat, Gaia, Euclid, ICESat-2, TESS, Kepler, SDO, SOHO, Planck |
| Küçük uydular ve servis | Dove, Lemur-2, HawkEye 360, mikro uydu, servis aracı, MEV, GHGSat, cep uydusu, güneş yelkenlisi, BİLSAT-1, İTÜpSAT1, Fergani |
| İstasyonlar ve araçlar | ISS, Tiangong, Soyuz, Cygnus, Tianzhou, Crew Dragon, Starliner, Orion, HTV, ATV, Shenzhou, Starship |
| Derin uzay | Voyager, Cassini, New Horizons, Juno, Parker, Rosetta, Lucy, Europa Clipper, JUICE, DART, Psyche, BepiColombo, Venera |
| Uzay tarihi | Sputnik 1, Explorer 1, Vostok 1, Gemini, Apollo, Salyut, Skylab, Corona, TIROS-1, Mercury, Buran |
| Roketler | Falcon 9, Centaur, Zenit-2, Uzun Yürüyüş, Delta II, Fregat, Block DM, Electron, Ariane 5 ve 6, H-IIA, Saturn V, Vulcan, New Glenn, Vega |

Modeller gerçek ölçektedir. Biçimleri yayımlanmış ölçülere yakındır, yüzey ayrıntıları temsilidir.

</details>

### Boylarını karşılaştırın, derin uzaya gidin

Kürenin altındaki **Boy karşılaştır** düğmesi iki aracı ve 1,75 m boyunda bir insanı yan yana koyar. **Derin uzay turu** sekiz aracı gittikleri gök cisminin önünde kısa anlatımla gösterir.

![Sputnik ile ISS yan yana, Juno ve Jüpiter, Cassini ve Satürn, uydunun gözünden ufuk](docs/img/derin-uzay.jpg)

### Çarpışmayı izleyin

Ağır çekimde temas anı ve ardından parçaların yörüngeye yayılması. Parçalanma, NASA Standart Parçalanma Modeli'ne göre hesaplanır. Iridium–Cosmos (2009) gibi yaşanmış olaylar tek tıkla açılır.

![İki uydunun temas anı](docs/img/carpisma.png)

### Raporu indirin

Aynı verilerden PDF raporu, risk raporu, tek sayfalık yatırımcı özeti ve düzenlenebilir sunum çıkar.

![Otomatik üretilen sunumdan altı slayt](docs/img/sunum.png)

### Telefondan gezin

Küreyi tam ekran açın: tek parmakla döndürün, iki parmakla ya da **+** ve **−** düğmeleriyle yaklaşın, bir uyduya dokunup inceleyin.

![Telefonda ana sayfa, tam ekran küre ve TÜRKSAT 6A](docs/img/telefon.jpg)

## Kurulum

Denemek için kurulum gerekmez: [siteyi açın](https://leo-pied-delta.vercel.app). Kendi bilgisayarınızda çalıştırmak için [Node.js](https://nodejs.org) 18 veya üstü yeterlidir; `npm install` yoktur.

```bash
git clone https://github.com/BerkayDuzgun/Leo.git
cd Leo
npm run dev
```

Ardından tarayıcıda `http://localhost:5173` adresini açın.

| Komut | Ne yapar? |
|---|---|
| `npm run dev` | Yerel sunucuyu başlatır, dosya değişince sayfayı yeniler |
| `npm test` | Hesap, veri okuma ve çarpışma testlerini çalıştırır |
| `npm run build` | Her şeyi tek HTML dosyasında toplar (`dist/`) |
| `npm run veri` | Siteyle gelen uydu verisini yeniler |

İlk açılışta 3B küre ve uydu verisi için internet gerekir.

### Telefona veya bilgisayara yükleme

Siteyi açıp **Uygulamayı yükle** düğmesine basın. Düğme görünmüyorsa tarayıcı menüsünden **Ana ekrana ekle**'yi seçin (iPhone'da Safari → Paylaş). Yüklenen uygulama internet yokken de son kaydedilen verilerle açılır.

## Kullanım

1. **Görev:** İş modelini, irtifayı, eğimi ve uydu sayısını seçin.
2. **Mühendislik, Sürdürülebilirlik, Finans, Mevzuat:** Alanları doldurun. Skorlar siz yazdıkça değişir.
3. **Risk:** Komşu nesneleri inceleyin, çarpışma simülasyonunu başlatın.
4. **Plan:** Takvimi ve kilometre taşlarını belirleyin.
5. **Sonuç:** Raporunuzu indirin.
6. **Karşılaştır:** Kayıtlı tasarımları yan yana görün.

Projenizi birine göstermek için sağ üstteki **▶ Sunum** düğmesine basın. Boşluk duraklatır, ok tuşları sahne değiştirir, `Esc` çıkar.

Nereden başlayacağınızı bilmiyorsanız ilk adımdaki **Bu model için tipik değerleri doldur** düğmesini kullanın.

## Nasıl çalışır?

```mermaid
flowchart LR
  A[CelesTrak<br>uydu verisi] --> B[SGP4<br>konum hesabı]
  B --> C[3B küre]
  B --> D[Risk ve<br>çarpışma]
  E[Sizin<br>girdileriniz] --> F[Hesaplar ve<br>skorlar]
  D --> F
  F --> G[PDF, sunum,<br>HTML rapor]
```

Çerçeve ve derleme adımı yoktur; düz JavaScript, HTML ve CSS'tir. Küre için Three.js, yörünge için satellite.js, PDF için jsPDF kullanılır. Bütün hesaplar tarayıcıda yapılır.

```
index.html    sayfa
css/          stiller
js/core/      hesaplar (yörünge, finans, skorlar)
js/ui/        formlar, paneller, grafikler
js/globe/     3B küre, modeller, çarpışma
js/tle/       uydu verisi
js/report/    PDF, sunum ve HTML raporlar
tools/        geliştirme sunucusu, derleyici, veri indirici
tests/        testler
```

Dosya dosya açıklama, çarpışma ve zincirleme etki yöntemi, modelin gerçek olaylarla karşılaştırması ve veri önbelleği [teknik belgede](docs/TEKNIK.md) anlatılır.

## Veri kaynakları

| Kaynak | Ne için? |
|---|---|
| [CelesTrak](https://celestrak.org) | Uydu, roket gövdesi ve enkaz yörüngeleri |
| [CelesTrak SOCRATES](https://celestrak.org/SOCRATES/) | Önümüzdeki 7 günün yakın geçişleri |
| [NASA GIBS](https://nasa-gibs.github.io/gibs-api-docs/) | Yakından Dünya görüntüsü ve bulutlar |
| [Sentinel-2 cloudless](https://s2maps.eu), EOX IT Services GmbH (2016–2017 değiştirilmiş Copernicus Sentinel verisi içerir) | Yakından Dünya görüntüsü (10 m ayrıntı) |
| [Esri World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9) (Esri, Vantor, Earthstar Geographics, GIS User Community) | Çok yakından Dünya görüntüsü (bina düzeyi); yayındaki sitede ArcGIS anahtarı ister |
| [NOAA SWPC](https://www.swpc.noaa.gov) | Güneş aktivitesi |
| [J. McDowell, GCAT](https://www.planet4589.org/space/stats/acdec.html) | Terk edilmiş gövde ve parça sayıları |
| [Frankfurter](https://frankfurter.dev), [ExchangeRate-API](https://www.exchangerate-api.com) | Döviz kurları |

Fırlatma fiyatları ve kapasiteleri Aralık 2026'daki kamuya açık kaynaklardan alınmış yaklaşık değerlerdir.

## Sınırlar

Sonuçlar yaklaşık modellere dayanır; eğitim ve ön fizibilite içindir. Operasyonel çarpışma analizi, mühendislik kararı ya da yatırım tavsiyesi olarak kullanmayın.

## Lisans

Low Earth Orbit İ.M.T., [Apache Lisansı 2.0](LICENSE) ile yayımlanır. Aşağıdaki özet bilgi içindir; bağlayıcı olan lisans metnidir.

| Yapabilirsiniz | Yapmanız gereken | Kapsam dışı |
|---|---|---|
| Ticari olanlar dahil kullanmak | Lisansın bir kopyasını ve [NOTICE](NOTICE) dosyasındaki bildirimleri eklemek | Garanti yoktur, yazılım olduğu gibi sunulur |
| Değiştirmek ve dağıtmak | Değiştirdiğiniz dosyalarda bunu belirtmek | Geliştirici, doğan zarardan sorumlu tutulamaz |
| Katkıların patentlerini bu yazılım içinde kullanmak | Telif ve atıf bildirimlerini korumak | Low Earth Orbit İ.M.T. adını marka olarak kullanma hakkı verilmez |

Uydu verileri, NASA görüntüleri, fontlar ve kütüphaneler kendi koşullarına tabidir; listesi [NOTICE](NOTICE) dosyasındadır. 19 Aralık 2026'dan önce yayımlanan sürümler MIT lisanslıdır.
