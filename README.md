<div align="center">

# 🛰️ LEO İş Modeli Tasarımcısı

**Uzay girişiminizi yörüngeye çıkmadan önce tarayıcınızda deneyin.**

Yörüngeyi, uyduyu ve iş modelini girin. Araç finans, mühendislik, sürdürülebilirlik,<br>mevzuat ve çarpışma riskini birlikte hesaplayıp 100 üzerinden puanlasın.

[**Siteyi aç**](https://leo-pied-delta.vercel.app) · [Kurulum](#kurulum) · [Kullanım](#kullanım) · [Teknik belge](docs/TEKNIK.md)

![JavaScript](https://img.shields.io/badge/JavaScript-çerçevesiz-f7df1e?logo=javascript&logoColor=black)
![Three.js](https://img.shields.io/badge/Three.js-r170-000000?logo=threedotjs)
![Dil](https://img.shields.io/badge/dil-Türkçe%20%7C%20English-2f6f8f)
[![Testler](https://github.com/BerkayDuzgun/Leo/actions/workflows/test.yml/badge.svg)](https://github.com/BerkayDuzgun/Leo/actions/workflows/test.yml)
[![Uydu verisi](https://github.com/BerkayDuzgun/Leo/actions/workflows/veri.yml/badge.svg)](https://github.com/BerkayDuzgun/Leo/actions/workflows/veri.yml)

<img src="docs/img/arayuz.jpg" alt="Görev adımı, skorlar ve canlı 3B küre" width="900">

</div>

> **In English:** A browser-based early feasibility tool for low Earth orbit ventures. It scores orbit, finance, engineering, compliance and collision risk together, and shows about 22,000 tracked objects on a live 3D globe. The interface and reports are available in Turkish and English.

## Neler yapar?

| | |
|---|---|
| 🌍 **Canlı küre** | Yaklaşık 22 bin uydu, roket gövdesi ve enkaz parçası gerçek konumunda |
| 🛰️ **101 uydu ve roket modeli** | Gerçek ölçekte; yaklaşın, parçalarını tanıyın, içini açın |
| 💥 **Çarpışma simülatörü** | Uydunuz gerçek bir nesneye çarparsa ne olur, kaç parça çıkar? |
| ⚠️ **Gerçek yakın geçişler** | Bu hafta hangi uydular birbirine yaklaşıyor? Kürede izleyin |
| 🚀 **Kaçınma manevrası** | Ne kadar önce, ne kadar itki ve yakıtla kurtulursunuz? |
| ⛓️ **Zincirleme etki** | Kopan parçalar 50, 100 ve 200 yılda başka uyduları nasıl etkiler? |
| 🕰️ **1957’den bugüne** | Yörüngenin yıl yıl nasıl dolduğunu gösteren zaman çizgisi |
| 🔭 **Gökyüzü** | Şu anda tepenizden hangi uydular geçiyor, hangileri düşmek üzere? |
| ▶️ **Sunum modu** | Tek düğmeyle kendi kendine ilerleyen tam ekran tur |
| 💰 **Finans** | NPV, IRR, geri dönüş süresi, üç senaryo, Monte Carlo, yatırım turları |
| 📡 **Mühendislik** | Bağlantı, güç ve yakıt bütçesi, kapsama, yer istasyonu teması |
| 🚦 **Risk ve uyum** | 18 risklik matris, mevzuat ve sürdürülebilirlik kontrol listeleri |
| 📄 **Raporlar** | Detaylı PDF, risk raporu, yatırımcı özeti ve PowerPoint sunumu |

Hesap açmak gerekmez. Projeniz tarayıcınızda kalır; isterseniz bağlantıyla paylaşırsınız.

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
| Haberleşme ve konumlama | Starlink, Kuiper, OneWeb, Iridium, Globalstar, O3b, TÜRKSAT tipi, Inmarsat, GPS, GLONASS |
| Gözlem ve bilim | Landsat, GÖKTÜRK-1 tipi, ICEYE, NISAR, GOES, Meteosat, SWOT, GRACE-FO, Hubble, Fermi, XMM-Newton, LAGEOS |
| Küçük uydular ve servis | Dove, Lemur-2, HawkEye 360, mikro uydu, servis aracı, MEV |
| İstasyonlar ve araçlar | ISS, Tiangong, Soyuz, Cygnus, Tianzhou, kapsül |
| Roketler | Falcon 9, Centaur, Zenit-2, Uzun Yürüyüş, Delta II, Fregat, Block DM, Electron |

Modeller gerçek ölçektedir. Biçimleri yayımlanmış ölçülere yakındır, yüzey ayrıntıları temsilidir.

</details>

### Çarpışmayı izleyin

Ağır çekimde temas anı ve ardından parçaların yörüngeye yayılması. Parçalanma, NASA Standart Parçalanma Modeli'ne göre hesaplanır. Iridium–Cosmos (2009) gibi yaşanmış olaylar tek tıkla açılır.

![İki uydunun temas anı](docs/img/carpisma.png)

### Raporu indirin

Aynı verilerden PDF raporu, risk raporu, tek sayfalık yatırımcı özeti ve düzenlenebilir sunum çıkar.

![Otomatik üretilen sunumdan altı slayt](docs/img/sunum.png)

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
| [NASA GIBS](https://nasa-gibs.github.io/gibs-api-docs/) | Yakından Dünya görüntüsü |
| [NOAA SWPC](https://www.swpc.noaa.gov) | Güneş aktivitesi |
| [J. McDowell, GCAT](https://www.planet4589.org/space/stats/acdec.html) | Terk edilmiş gövde ve parça sayıları |
| [Frankfurter](https://frankfurter.dev), [ExchangeRate-API](https://www.exchangerate-api.com) | Döviz kurları |

Fırlatma fiyatları ve kapasiteleri Aralık 2026'daki kamuya açık kaynaklardan alınmış yaklaşık değerlerdir.

## Sınırlar

Sonuçlar yaklaşık modellere dayanır; eğitim ve ön fizibilite içindir. Operasyonel çarpışma analizi, mühendislik kararı ya da yatırım tavsiyesi olarak kullanmayın.

## Lisans

[MIT](LICENSE): kaynak göstererek kullanabilir, değiştirebilir ve dağıtabilirsiniz.
