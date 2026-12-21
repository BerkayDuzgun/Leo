'use strict';
/* "Yenilikler" ve geri bildirim kartı (Sonuçlar adımının sonunda). Ayrıntılı sürüm notları: CHANGELOG.md */
const REPO='https://github.com/BerkayDuzgun/Leo';
const newsList=()=>[
  L('Bağlantı, yakıt ya da kütle tutmadığında genel skor artık sınırlanır ve nedeni yazılır.','The overall score is now limited, with the reason shown, when the link, propellant or mass does not work.'),
  L('Uydu arızası, yedek uydu, geliştirme yılları, seri üretim indirimi ve iş hacmiyle büyüyen gider hesaba katılabilir.','You can include satellite failures, spares, development years, series production discounts and costs that grow with business.'),
  L('Kamera netliği, bulut, geçiş saati, komut bağlantısı, veri depolama ve radyasyon dozu hesaplanır.','Camera sharpness, clouds, crossing time, the command link, data storage and radiation dose are computed.'),
  L('Yere düşen parça riski, fırlatma karbonu ve ABD ile Fransa kuralları eklendi.','Added falling-debris risk, launch carbon and the rules of the USA and France.'),
  L('Her değişiklik geri alınabilir, en iyi tasarım aranabilir, yörünge ve geçişler dosya olarak indirilebilir.','Every change can be undone, the best design can be searched for, and the orbit and passes can be downloaded as files.'),
  L('Her ayar ve sonuç Ctrl+K ile aranabilir; Karşılaştır adımı iki tasarım arasında nelerin değiştiğini gösterir.','You can search every setting and result with Ctrl+K, and the Compare step shows what changed between two designs.')];
function renderNews(){const el=$('#newsBox');if(!el)return;const a=(u,t)=>`<a class="btn sm" href="${u}" target="_blank" rel="noopener">${t}</a>`;
  el.innerHTML=`<details data-d="news" class="news"><summary><h3>${L('Yenilikler','What’s new')}</h3></summary><ul class="notes" style="margin-top:8px">${newsList().map(t=>`<li>${esc(t)}</li>`).join('')}</ul><div class="row" style="margin-top:12px">${a(REPO+'/blob/main/CHANGELOG.md',L('Bütün sürüm notları','All release notes'))}${a(REPO+'/issues/new?template=feedback.yml',L('Hata bildir ya da öneri gönder','Report a bug or suggest an idea'))}</div><p class="muted small" style="margin-top:8px">${L('Geri bildirim için GitHub hesabı gerekir; yazdıklarınızı herkes görebilir.','Feedback needs a GitHub account, and anyone can read what you write.')}</p></details>`}
