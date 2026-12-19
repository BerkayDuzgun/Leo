'use strict';
/* Sık sorulan sorular (Sonuçlar adımının sonunda). Siteyi ilk kez açan birine yazılmıştır; projeden bağımsızdır.
   FAQ_ACC: iki geriye dönük sınamanın doğruluk yüzdeleri (README'deki tablo; doğruluk = 100 − ortalama mutlak yüzde sapma). */
const FAQ_ACC={ir:{rev:96.5,ox:88.7,eb:92.6},gs:{rev:95.4,ox:90.5,eb:58.9}};
function faqList(){
  const a=FAQ_ACC.ir,g=FAQ_ACC.gs,p=v=>pcW(fmt(v,1));
  return [
  [L('Bu site ne işe yarar?','What is this site for?'),
   L('Bir uydu girişiminin yapılabilir olup olmadığını erken aşamada görmenizi sağlar. Yörüngeyi, uyduyu ve iş planını girersiniz; site maliyeti, geliri, uydu ömrünü, izinleri ve çarpışma riskini birlikte hesaplar.','It shows at an early stage whether a satellite venture is feasible. You enter the orbit, the satellite and the business plan; the site works out cost, revenue, satellite lifetime, permits and collision risk together.')],
  [L('Sonuçlar ne kadar doğru?','How accurate are the results?'),
   L(`İki gerçek şirketin geçmiş verileriyle sınandı. Yalnızca başlangıçta bilinen değerlerle yapılan beş yıllık tahmin şöyle çıktı: Iridium NEXT’te gelir ${p(a.rev)}, gider ${p(a.ox)}, kâr (EBITDA) ${p(a.eb)} doğru; Globalstar’da gelir ${p(g.rev)}, gider ${p(g.ox)}, kâr ${p(g.eb)} doğru. Kâr payı düşük projelerde kâr tahmini daha çok sapar.`,Tx`It was tested on past data from two real companies. Five-year forecasts made only from values known at the start came out as follows: for Iridium NEXT, revenue ${p(a.rev)}, operating cost ${p(a.ox)} and profit (EBITDA) ${p(a.eb)} accurate; for Globalstar, revenue ${p(g.rev)}, operating cost ${p(g.ox)} and profit ${p(g.eb)}. Profit forecasts are less reliable for low-margin projects.`)],
  [L('Genel skor ne anlama gelir?','What does the overall score mean?'),
   L(`Projenin 100 üzerinden ön değerlendirmesidir. Finans %${WEIGHTS.fin}, mevzuat %${WEIGHTS.reg}, sürdürülebilirlik %${WEIGHTS.sus}, risk dayanıklılığı %${WEIGHTS.res} ağırlık taşır. Tek başına yatırım kararı için yeterli değildir.`,Tx`It is a first assessment of the project out of 100. Finance weighs ${WEIGHTS.fin}%, compliance ${WEIGHTS.reg}%, sustainability ${WEIGHTS.sus}% and risk resilience ${WEIGHTS.res}%. It is not enough on its own for an investment decision.`)],
  [L('Neleri hesaba katmaz?','What is left out?'),
   L('Yıllık gider bütün dönem boyunca aynı kabul edilir. Uydu arızaları, rakiplerin fiyat değişiklikleri ve güneş fırtınalarının elektroniğe verdiği zarar ayrıca hesaplanmaz.','Yearly operating cost is assumed to stay the same throughout. Satellite failures, competitors’ price changes and damage to electronics from solar storms are not modelled separately.')],
  [L('Veriler nereden geliyor?','Where does the data come from?'),
   L('Uydu konumları CelesTrak’ten, güneş etkinliği NOAA’dan, Dünya görüntüleri NASA’dan alınır. Bağlantı yoksa site temsili bir katalogla çalışır ve bunu ekranda belirtir.','Satellite positions come from CelesTrak, solar activity from NOAA and Earth imagery from NASA. Without a connection the site uses an illustrative catalogue and says so on screen.')],
  [L('Çarpışma riski nasıl bulunuyor?','How is collision risk worked out?'),
   L('Uydunun bulunduğu yükseklikteki nesneler sayılır. Nesne sayısı, hızlar ve uydunun boyu bir yıldaki çarpışma olasılığını verir. Parçalanma NASA’nın standart modeliyle hesaplanır. Sonuç genel bir olasılıktır, belirli bir uydu için uyarı değildir.','The objects at the satellite’s altitude are counted. Their number, their speed and the size of the satellite give the chance of a collision in a year. Break-ups follow NASA’s standard model. The result is a general probability, not a warning for a particular satellite.')],
  [L('Projem nerede saklanıyor?','Where is my project stored?'),
   L('Yalnızca kendi tarayıcınızda. Hesap açmanız gerekmez. “Bağlantıyla paylaş” derseniz proje bağlantının içine yazılır ve bağlantıyı alan herkes görebilir.','Only in your own browser. You do not need an account. If you choose “Share with a link”, the project is written into the link and anyone who has it can see it.')]]}
function renderFaq(){const el=$('#faqBox');if(el)el.innerHTML=`<h3>${L('Sık sorulan sorular','Frequently asked questions')}</h3><div class="faq">${faqList().map(([q,a],i)=>`<details data-d="faq${i}"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>`}
