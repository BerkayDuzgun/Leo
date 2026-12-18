# 🛰️ LEO İş Modeli Tasarımcısı

**Alçak Dünya yörüngesi (LEO) girişimleri için tarayıcıda çalışan ön fizibilite aracı.** Yörüngeyi, uyduyu ve iş modelini girersiniz; araç finans, mühendislik, sürdürülebilirlik, mevzuat ve çarpışma riskini birlikte hesaplayıp 100 üzerinden puanlar.

> *A browser-based early feasibility tool for low Earth orbit ventures: orbit, finance, engineering budgets, compliance and collision risk, with live satellite tracking data. The interface and reports are available in Turkish and English.*

![Uygulamanın görev adımı ve canlı 3B küre](docs/img/arayuz.jpg)

## Özellikler

- 🌍 **Canlı 3B küre:** CelesTrak'ten gelen yaklaşık 19 bin LEO nesnesi, SGP4 ile gerçek konumlarında
- 💥 **Çarpışma simülatörü:** kendi uydunuzla gerçek bir nesnenin çarpışması, ağır çekim ve NASA Standart Parçalanma Modeli ile
- 💰 **Finans:** NPV, IRR, geri dönüş, üç senaryo, duyarlılık ve 1.500 denemelik Monte Carlo
- 📡 **Mühendislik:** bağlantı, güç ve yakıt bütçeleri, kapsama, yer istasyonu teması
- ☀️ **Uzay havası:** NOAA F10.7 verisine göre yörünge ömrü
- ⚖️ **Uyum:** mevzuat ve sürdürülebilirlik kontrol listeleri, skoru en çok yükselten adımlar
- 📄 **Raporlar:** detaylı PDF, tek sayfalık yatırımcı özeti, 16:9 sunum ve HTML rapor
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
| `npm test` | Hesap, TLE/OMM ayrıştırma ve çarpışma fiziği birim testleri |

## Kullanım

1. **Görev** adımında iş modelini, irtifayı, eğimi ve uydu sayısını seçin.
2. **Mühendislik, Sürdürülebilirlik, Finans, Mevzuat** ve **Plan** adımlarını doldurun. Skorlar siz yazdıkça güncellenir.
3. **Risk** adımında komşu nesneleri inceleyin ve çarpışma simülasyonunu başlatın.
4. **Sonuç** adımındaki rapor merkezinden çıktınızı indirin.
5. **Karşılaştır** adımında kaydettiğiniz tasarımları yan yana görün.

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
js/ui/labels.js         TR/EN etiketler, sözlük
js/ui/forms.js          form oluşturucular
js/ui/outputs.js        sonuç panelleri, metin raporu
js/ui/charts.js         nakit grafiği, yer izi haritası, yedek Plotly küre
js/tle/tle.js           gerçek takip verisi: CelesTrak'ten otomatik çekme, dosya okuma, önbellek
js/globe/globe.js       Three.js küre: SGP4 işçisi, katmanlar, arama, takip, zaman hızı
js/globe/models.js      gerçek ölçekli, prosedürel dokulu uydu / roket gövdesi / enkaz modelleri
js/globe/conj.js        yakın geçiş istatistiği, 3B çarpışma simülasyonu ve çarpışma efektleri
js/export.js            TXT/JSON/CSV, dosya kaydetme, Claude değerlendirmesi
js/report/report.js     rapor merkezi: detaylı PDF, yatırımcı özeti, sunum, HTML rapor
js/main.js              güncelleme döngüsü, olaylar, açılış, döviz kuru
tools/serve.mjs         canlı yenilemeli geliştirme sunucusu ve CelesTrak önbellek vekili
tools/build.mjs         tek dosya derleyici
tests/calc.test.mjs     birim testleri
docs/img/               README görselleri
vercel.json             Vercel dağıtım ayarı
```

Betikler klasik `<script>` olarak sırayla yüklenir ve ortak global kapsamı paylaşır. Bu sayede ES modüllerinin `file://` kısıtına takılmadan çalışırlar. `index.html` içindeki sıra önemlidir.

</details>

<details>
<summary><b>Gerçek takip verisi (TLE / OMM)</b></summary>

- **Otomatik:** Risk adımındaki seçili gruplar (varsayılan: aktif uydular ve dört büyük enkaz bulutu, yaklaşık 18–19 bin LEO nesnesi) CelesTrak GP servisinden **OMM/CSV** biçiminde çekilir. Klasik TLE biçimi 5 haneli katalog numarasıyla sınırlıdır; 99999'u aşan yeni nesneler (Aralık 2026'da 1.200'den fazla) yalnızca OMM'de bulunur.
- **Önbellek:** Her grup IndexedDB'de saklanır. CelesTrak veriyi 2 saatte bir yeniler ve daha sık indiren IP'leri engeller. Bu yüzden 2 saatten genç bir grup için istek atılmaz. 403/429 ya da "zaten indirdiniz" yanıtı gelen grup 2 saat boyunca hiç sorulmaz. Sayfa açıkken her 15 dakikada bir eskiyen grup olup olmadığı kontrol edilir.
- **Geliştirme vekili:** `npm run dev` ile açıldığında istekler `/__celestrak` üzerinden gider. Sunucu her grubu `.cache/celestrak/` klasöründe 2 saat tutar. Böylece tarayıcı önbelleği silinse ya da sayfa sık yenilense bile CelesTrak'e tekrar gidilmez.
- **Dosya:** TLE, 3LE, OMM CSV ve OMM JSON dosyaları yüklenebilir.
- En az 3.000 nesnelik bir katalog yüklüyse **nesne yoğunluğu** (enkaz riski, genel skor, irtifa cetveli) temsili model yerine gerçek veriden hesaplanır. Ölçek logaritmiktir ve en kalabalık kabuk 100 kabul edilir.

</details>

<details>
<summary><b>3B küre</b></summary>

Three.js (r170) ve satellite.js (SGP4) CDN üzerinden modül olarak yüklenir. Yüklenemezse eski Plotly küre kullanılır. Tüm katalog bir Web Worker içinde SGP4 ile hesaplanır. Ara kareler yörünge düzleminde döndürülerek hareket akıcı tutulur.

- **Kontrol:** Sol tuşla sürükleyince döner, sağ tuşla sürükleyince kayar. Tekerlek imlecin bulunduğu noktaya yakınlaştırır. Tek tık nesneyi seçer, çift tık takip eder. `Esc` takibi bırakır.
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
  - Her parça, ait olduğu nesnenin hızına lognormal bir Δv eklenerek yola çıkar ve Kepler yörüngesinde J2 sürüklenmesiyle ilerler.
  - +1 sa / +1 gün / +30 gün / +1 yıl düğmeleriyle halka oluşumu izlenir.
- **Iska** kipinde ıskalama mesafesi ve Pc gösterilir.

#### Modeller ve çarpışma anı

- Nesneler gerçek boyutlarındadır (1 sahne birimi = 1000 km, model ölçeği 1 m). Görev türüne göre model seçilir: yer gözlem (teleskop + altın MLI), haberleşme (anten çanakları), düz panel takımuydu, modüler istasyon, roket üst kademesi ve buruşuk enkaz. Dokular (MLI folyo, GaAs hücreler, radyatör, boya) tuval üzerinde üretilir; indirilen dosya yoktur.
- Yaklaşma boyunca kamera uydumuzun birkaç on metre arkasından karşı nesneye bakar (takip çekimi); karşı nesne uzaktayken işaret ve etiketle görünür, yaklaştıkça modeli büyür. Son yüzlerce metrede kamera iki gövdeyi yandan gören çekime geçer. Zaman ölçeği 1/5000×'e kadar iner; temas anı gövde boyutlarından hesaplanır. Kamerayı elle oynatırsanız "Oto kamera" düğmesiyle geri dönebilirsiniz.
- Yıkıcı çarpışmada iki model parçalarına ayrılır: paneller, gövde levhaları ve anten kendi açısal hızlarıyla savrulur. Kızgın metal kırıkları, ~1.400 kıvılcım, flaş, şok küresi ve ekran sarsıntısı eklenir. Yıkıcı olmayan çarpışmada yalnızca bir kanat kopar ve hayatta kalan gövde takla atar.
- İşletim sisteminde "hareketi azalt" açıksa ekrandaki flaş ve başlık animasyonları kapatılır.

Konumlar idealleştirilmiş dairesel yörüngelerdir; nesne sınıfına göre kütleler varsayımdır. Simülasyon eğitim ve görselleştirme amaçlıdır, operasyonel konjonksiyon analizi değildir.

</details>

<details>
<summary><b>Rapor merkezi</b></summary>

Sonuç adımındaki "Rapor merkezi" üç PDF tasarımı ve bir web raporu üretir. Hepsi seçili dil ve para birimini kullanır.

| Tasarım | İçerik |
|---|---|
| **Detaylı rapor** (A4, ~22 sayfa) | Kapak (3B küre görüntüsü, skor halkası), içindekiler, yönetici özeti (radar, KPI, güçlü/zayıf yönler), 8 bölüm, ekler (yöntem, sözlük, tüm girdiler, kayıtlı senaryolar). Her bölüm "öne çıkanlar" kutusuyla başlar. Nakit akışı, Monte Carlo dağılımı, duyarlılık, irtifa cetveli/taraması, Gantt gibi vektör grafikler; bağlantı, güç, yakıt bütçeleri; çarpışma istatistiği ve örnek karşılaşma; yıllık nakit akışı tablosu. |
| **Yatırımcı özeti** (A4, 1 sayfa) | Skor, radar, temel finans göstergeleri, nakit akışı, güçlü/zayıf yönler, sonraki adımlar. |
| **Sunum** (16:9, 16–18 slayt) | Koyu tema: kapak, içerik, tek bakışta, genel değerlendirme, görev ve yörünge, yörünge ortamı, kapsama, mühendislik, finans, senaryolar, yatırım ve gelir yapısı, belirsizlik, risk, örnek çarpışma (karşılaşma varsa), uyum, yol haritası (fırlatma tarihi varsa), öneriler, sonuç. |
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
| [NOAA SWPC](https://www.swpc.noaa.gov) | F10.7 güneş akısı ölçümü ve tahmini |
| [Frankfurter](https://frankfurter.dev) (ECB), [ExchangeRate-API](https://www.exchangerate-api.com) | Döviz kurları |

## Sınırlar

Sonuçlar yaklaşık modellere dayanır; eğitim ve ön fizibilite amaçlıdır. Operasyonel çarpışma analizi, mühendislik kararı ya da yatırım tavsiyesi olarak kullanılmamalıdır.
