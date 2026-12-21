'use strict';
/* Form oluşturucular */
/* ============ form builders ============ */
const get=p=>p.split('.').reduce((o,k)=>o?.[k],S);
const setP=(p,v)=>{const ks=p.split('.'),l=ks.pop();ks.reduce((o,k)=>o[k],S)[l]=v};
const PTN=()=>({coarse:L('Kaba: ~5°, yalnız manyetik','Coarse: ~5°, magnetic only'),std:L('Standart: ~0,5°, tepki tekerleri','Standard: ~0.5°, reaction wheels'),fine:L('Hassas: ~0,02°, yıldız izler','Fine: ~0.02°, star tracker')});
const COATN=()=>({white:L('Beyaz boya','White paint'),osr:L('Aynalı yüzey (OSR)','Mirror tiles (OSR)'),black:L('Siyah boya','Black paint'),kapton:L('Alüminyum kaplı Kapton','Aluminised Kapton')});
const fid=p=>'f-'+p.replace(/\./g,'-');
const fNum=(p,label,unit,hint,at='')=>`<div class="fld"><label for="${fid(p)}">${label}</label><div class="inp"><input type="number" id="${fid(p)}" data-k="${p}" value="${get(p)??''}" ${at} aria-describedby="${fid(p)}-err">${unit?`<span class="unit">${unit}</span>`:''}</div>${hint?`<small>${hint}</small>`:''}<small class="err" id="${fid(p)}-err"></small></div>`;
const fRange=(p,label,min,max,step,unit,hint,dis)=>`<div class="fld"><label for="${fid(p)}">${label}</label><div class="rng"><input type="range" id="${fid(p)}" data-k="${p}" min="${min}" max="${max}" step="${step}" value="${get(p)}" ${dis?'disabled':''}><output data-for="${p}" data-unit="${unit}">${rngTxt(p,unit)}</output></div>${hint?`<small>${hint}</small>`:''}</div>`;
const fSel=(p,label,opts,hint)=>`<div class="fld"><label for="${fid(p)}">${label}</label><div class="inp"><select id="${fid(p)}" data-k="${p}">${opts.map(([k,n])=>`<option value="${k}" ${get(p)===k?'selected':''}>${n}</option>`).join('')}</select></div>${hint?`<small>${hint}</small>`:''}</div>`;
const rngTxt=(p,unit)=>get(p)===1&&unit===L(' yıl',' yrs')?'1 '+L('yıl','yr'):unit==='%'?pct(get(p)):get(p)==null?'–':nf(get(p))+unit;
const fChk=(p,label,desc,tag='')=>`<label class="chk" for="${fid(p)}"><input type="checkbox" id="${fid(p)}" data-k="${p}" ${get(p)?'checked':''}><span><b>${label}</b>${tag}<small>${desc}</small></span></label>`;
const pts=n=>`<span class="tag">${n} ${L('puan','pts')}</span>`;

function renderForms(){
  const act=document.activeElement?.id;
  const t=TYPES[S.m.type];
  $('#form-mission').innerHTML=`
  <div class="card"><h3>${L('İş modeli','Business model')}</h3><p class="lead">${L('Her modelin önerilen irtifa aralığı kartta yazar.','Each model shows its recommended altitude band.')}</p>
   <div class="types" role="radiogroup" aria-label="${L('İş modeli','Business model')}">${Object.entries(TYPES).map(([k,v])=>`<label class="type"><input type="radio" name="mtype" id="f-type-${k}" data-k="m.type" value="${k}" ${S.m.type===k?'checked':''}><b>${L(v.tr,v.en)}</b><small>${L(v.dtr,v.den)}</small><em>${v.r[0]}–${v.r[1]} km</em></label>`).join('')}</div>
   <div class="row" style="margin-top:12px"><button class="btn sm" id="btnPreset">${L('Bu model için tipik değerleri doldur','Fill typical values for this model')}</button><span class="muted small">${L('Yörünge, kütle ve finans alanlarını örnek değerlerle değiştirir.','Replaces orbit, mass and finance fields with sample values.')}</span></div></div>
  <div class="card"><h3>${L('Görev tanımı','Mission definition')}</h3>
   <div class="grid">
    <div class="fld" style="grid-column:1/-1"><label for="f-m-name">${L('Proje adı','Project name')}</label><div class="inp"><input type="text" id="f-m-name" data-k="m.name" value="${esc(S.m.name)}" maxlength="60" placeholder="${L('Ör. OrbitTech','e.g. OrbitTech')}"></div></div>
    ${fNum('m.alt',S.m.ell?L('Yerberi irtifası (en alçak)','Perigee altitude (lowest)'):L('Yörünge irtifası','Orbit altitude'),'km',L('LEO: 160–2000 km','LEO: 160–2000 km'),'min="160" max="2000" step="10"')}
    ${S.m.ell?fNum('m.apo',L('Yeröte irtifası (en yüksek)','Apogee altitude (highest)'),'km',L('Yerberiden küçük girilirse yerberi kullanılır.','If it is below the perigee, the perigee is used.'),'min="160" max="2000" step="10"'):''}
    ${fNum('m.inc',L('Yörünge eğimi','Inclination'),'°',L('0° ekvator, 90° kutupsal, >90° geri yönlü','0° equatorial, 90° polar, >90° retrograde'),'min="0" max="180" step="0.1"')}
    ${fNum('m.mass',L('Uydu kütlesi','Satellite mass'),'kg','', 'min="1" step="10"')}
    ${fNum('m.count',L('Uydu sayısı','Number of satellites'),L('adet','units'),L('1’den büyükse takımuydu','More than 1 means a constellation'),'min="1" step="1"')}
    ${fNum('m.life',L('Tasarım ömrü','Design life'),L('yıl','yrs'),'','min="1" max="30" step="1"')}
    ${fNum('m.fail',L('Yıllık arıza oranı','Yearly failure rate'),'%',L('Bir uydunun bir yıl içinde kaybedilme olasılığı. 0: arıza hesaba katılmaz.','Chance of losing a satellite within a year. 0: failures are ignored.'),'min="0" max="50" step="0.5"')}
    ${fNum('m.spare',L('Yörüngedeki yedek uydu','Spare satellites in orbit'),L('adet','units'),L('Uydu sayısına ek olarak fırlatılır.','Launched on top of the satellite count.'),'min="0" step="1"')}
    ${fSel('eng.ltan',L('Ekvator geçiş saati','Equator crossing time'),LTANN(),'<span id="ltanHint"></span>')}
   </div>
   <div class="row" style="margin-top:12px"><button class="btn sm" id="btnSSO"></button></div>
   <div class="chks" style="margin-top:12px">${fChk('m.ell',L('Eliptik yörünge','Elliptical orbit'),L('Yerberi ve yeröte ayrı girilir. Kapalıyken yörünge daire sayılır.','Enter perigee and apogee separately. When off, the orbit is a circle.'))}${fChk('m.crewed',L('Mürettebatlı görev','Crewed mission'),L('Su geri kazanımını ve mürettebat güvenliği sertifikasyonunu devreye alır.','Enables water recovery and crew safety certification.'))}</div></div>`;
  $('#form-mission').insertAdjacentHTML('beforeend',`<div class="card"><h3>${L('Uzay havası (güneş aktivitesi)','Space weather (solar activity)')}</h3><p class="lead">${L('Güneş aktivitesi üst atmosferi şişirir: sürükleme, yörünge ömrü ve irtifa koruma yakıtı F10.7 akısına göre değişir.','Solar activity puffs up the upper atmosphere: drag, orbit lifetime and station-keeping propellant follow the F10.7 flux.')}</p><div class="grid">
    <div class="fld"><label for="f-env-sw">${L('Kaynak','Source')}</label><div class="inp"><select id="f-env-sw" data-k="env.sw">${[['auto',L('NOAA tahmini (otomatik)','NOAA forecast (automatic)')],['month',L('NOAA tahmini, ay ay','NOAA forecast, month by month')],['manual',L('Elle','Manual')],['off',L('Ortalama aktivite','Average activity')]].map(([k,n])=>`<option value="${k}" ${S.env.sw===k?'selected':''}>${n}</option>`).join('')}</select></div></div>
    ${S.env.sw==='manual'?fRange('env.f107',L('F10.7 akısı','F10.7 flux'),65,250,5,' sfu',L('Güneş minimumu ~70, maksimumu ~180–250.','Solar minimum ~70, maximum ~180–250.')):''}</div><p class="muted small" id="swInfo" style="margin-top:10px"></p></div>`);
  const SL=susLabels(),c=(k,n)=>fChk('sus.'+k,L(SL[k][0],SL[k][1]),L(SL[k][2],SL[k][3]),pts(n));
  $('#form-sustainability').innerHTML=`
  <div class="card"><h3>${GRP().debris}</h3><div class="chks">${c('mitigation',8)+c('deorbit',15)+c('cola',10)+c('passivation',6)+c('trackable',6)}</div></div>
  <div class="card"><h3>${GRP().energy}</h3><div class="grid">
    ${fRange('sus.solar',L('Güneş hücresi verimi','Solar cell efficiency'),10,40,1,'%',L('Silisyum ~%20, üç eklemli GaAs ~%30–32. %35 ve üzeri tam puan.','Silicon ~20%, triple-junction GaAs ~30–32%. Full marks at 35% and above.'))}
    ${fRange('sus.water',L('Su geri kazanım oranı','Water recovery rate'),0,100,1,'%',S.m.crewed?L('ISS yaklaşık %98’e ulaştı. %95 ve üzeri tam puan.','The ISS reached about 98%. Full marks at 95% and above.'):L('Yalnızca mürettebatlı görevlerde puanlanır.','Scored for crewed missions only.'),!S.m.crewed)}
  </div></div>
  <div class="card"><h3>${GRP().env}</h3><div class="chks">${c('carbon',10)+c('reusable',10)+c('brightness',7)}</div>
    <div class="fld" style="margin-top:12px;max-width:340px"><label for="f-sus-prop">${L('İtki sistemi','Propulsion system')} ${pts('2–8')}</label><div class="inp"><select id="f-sus-prop" data-k="sus.prop">${Object.entries(PROP).map(([k,v])=>`<option value="${k}" ${S.sus.prop===k?'selected':''}>${L(v.tr,v.en)}</option>`).join('')}</select></div><small>${L('İtki; irtifa koruma, çarpışma önleme ve yörüngeden çıkış için de gereklidir.','Propulsion is also what makes station-keeping, avoidance and de-orbit possible.')}</small></div></div>`;
  const u='M$',uy=L('M$/yıl','M$/yr');
  $('#form-finance').innerHTML=`
  <div class="card"><h3>${L('Yatırım (bir kerelik)','Investment (one-off)')}</h3><div class="grid">
    ${fNum('fin.launch',L('Fırlatma','Launch'),u,'<span id="launchHint"></span>','min="0" step="0.5"')}
    ${fNum('fin.dev',L('Geliştirme, üretim, Ar-Ge','Development, build, R&D'),u,'','min="0" step="0.5"')}
    ${fNum('fin.ground',L('Yer segmenti','Ground segment'),u,'','min="0" step="0.5"')}
    ${fNum('fin.grant',L('Hibe ve teşvik','Grants and incentives'),u,L('Yatırımdan düşülür.','Deducted from the investment.'),'min="0" step="0.5"')}
    <div class="fld"><label for="f-fin-lclass">${L('Fırlatma sınıfı','Launch class')}</label><div class="inp"><select id="f-fin-lclass" data-k="fin.lclass">${Object.entries(LCL).map(([k,v])=>`<option value="${k}" ${S.fin.lclass===k?'selected':''}>${L(v.tr,v.en)}</option>`).join('')}</select></div><small>${L('Sınıf seçimi kg fiyatını yaklaşık bir değerle doldurur.','Picking a class fills the per-kg price with a rough figure.')}</small></div>
    ${fNum('fin.ppk',L('Fırlatma fiyatı','Launch price'),'$/kg',L('Yaklaşık değerdir; güncel teklifle değiştirin.','A rough figure; replace it with a current quote.'),'min="0" step="500"')}
    ${fRange('fin.pre',L('Geliştirmenin yayıldığı süre','Years the development is spread over'),1,6,1,L(' yıl',' yrs'),L('1: yatırımın tamamı 0. yılda. Fazlaysa geliştirme ve yer segmenti önceki yıllara eşit bölünür; NPV ilk harcama yılına göre hesaplanır.','1: the whole investment falls in year 0. Above that, development and ground segment are split evenly over earlier years, and NPV refers to the first year of spending.'))}
  </div></div>
  <div class="card"><h3>${L('Yıllık giderler','Annual costs')}</h3><div class="grid">
    ${fNum('fin.opex',L('Operasyon','Operations'),uy,'','min="0" step="0.5"')}
    ${fNum('fin.ins',L('Sigorta ve hukuk','Insurance and legal'),uy,L('Yörünge sigortası her yıl yenilenir.','In-orbit insurance renews every year.'),'min="0" step="0.1"')}
    ${fRange('fin.cgrow',L('Yıllık gider artışı','Yearly cost increase'),0,20,.5,'%',L('Operasyon, sigorta ve yenileme giderleri her yıl bu oranda artar. 0: sabit.','Operations, insurance and renewal costs rise by this much each year. 0: flat.'))}
    ${fRange('fin.vopex',L('İş hacmiyle büyüyen gider','Cost that grows with business'),0,100,5,'%',L('Yıllık giderin bu kadarı müşteri sayısıyla birlikte artar. Hızlı büyüyen şirketlerde önemlidir. 0: gider sabit.','This share of the yearly cost rises with customer numbers. It matters for fast-growing companies. 0: the cost is flat.'))}
  </div></div>
  <div class="card"><h3>${L('Yıllık gelir (tam kapasitede)','Annual revenue (at full capacity)')}</h3><div class="grid">
    ${fNum('fin.primary',L('Ana hizmet','Core service'),uy,'','min="0" step="0.5"')}
    ${fNum('fin.secondary',L('Yan hizmetler','Secondary services'),uy,'','min="0" step="0.5"')}
    ${fNum('fin.gov',L('Kamu sözleşmeleri','Government contracts'),uy,'','min="0" step="0.5"')}
    ${fNum('fin.data',L('Veri ve lisans','Data and licensing'),uy,'','min="0" step="0.5"')}
    ${fNum('fin.partner',L('Ortaklıklar','Partnerships'),uy,'','min="0" step="0.5"')}
  </div></div>
  <div class="card"><h3>${L('Vergi ve kredi','Tax and loan')}</h3><p class="lead">${L('Sıfır bırakırsanız hesaba girmez. Kredi alındığında NPV ve IRR, ortakların kendi koyduğu paraya göre hesaplanır.','Leave at zero to ignore them. With a loan, NPV and IRR are worked out on the money the owners put in themselves.')}</p><div class="grid">
    ${fRange('fin.tax',L('Kurumlar vergisi','Corporate tax'),0,50,1,'%',L('Türkiye’de genel oran %25. Yatırım, tasarım ömrüne eşit bölünerek gider yazılır; zarar sonraki yıllara devreder.','The general rate in Türkiye is 25%. The investment is written off evenly over the design life, and losses carry forward.'))}
    ${fNum('fin.loan',L('Kredi tutarı','Loan amount'),u,L('Yatırımı aşan bölümü hesaba katılmaz.','Anything above the investment is ignored.'),'min="0" step="1"')}
    ${fRange('fin.rate',L('Kredi faizi (yıllık)','Loan interest (yearly)'),0,30,.5,'%')}
    ${fRange('fin.term',L('Kredi vadesi','Loan term'),1,15,1,L(' yıl',' yrs'),L('Eşit yıllık taksitler, ilk işletme yılından başlar.','Equal yearly payments, starting in the first operating year.'))}
  </div></div>
  <div class="card"><h3>${L('Sonuçların para birimi','Currency for results')}</h3><p class="lead">${L('Girdiler milyon USD kalır; sonuç kartları, tablolar ve grafik seçtiğiniz para birimiyle gösterilir.','Inputs stay in million USD; result cards, tables and the chart are shown in the currency you pick.')}</p><div class="grid">
    <div class="fld"><label for="f-fin-cur">${L('Para birimi','Currency')}</label><div class="inp"><select id="f-fin-cur" data-k="fin.cur">${[['USD','USD ($)'],['EUR','EUR (€)'],['TRY','TRY (₺)']].map(([k,n])=>`<option value="${k}" ${S.fin.cur===k?'selected':''}>${n}</option>`).join('')}</select></div></div>
    ${S.fin.cur==='USD'?'':fNum('fin.fx.'+S.fin.cur,L('Kur: 1 USD kaç '+S.fin.cur,Tx`Rate: ${S.fin.cur} per 1 USD`),S.fin.cur,(S.fin.fxDate?L(`Güncel kur: ${esc(S.fin.fxDate)}.`,Tx`Current rate: ${esc(S.fin.fxDate)}.`):L('Yaklaşık kur; güncel değeri çekin ya da elle girin.','Approximate rate; fetch the current one or type it in.'))+` <button class="btn sm" id="btnFx" type="button">${L('Güncel kuru çek','Fetch current rate')}</button>`,'min="0" step="0.01"')}
  </div></div>
  <div class="card"><h3>${L('Varsayımlar','Assumptions')}</h3><div class="grid">
    ${fRange('fin.growth',L('Yıllık gelir büyümesi','Annual revenue growth'),0,50,1,'%')}
    ${fRange('fin.pgrow',L('Yıllık fiyat değişimi','Yearly price change'),-20,20,.5,'%',L('Büyümeden ayrıdır: müşteri sayısı artarken fiyat düşebilir.','Separate from growth: prices can fall while customer numbers rise.'))}
    ${fRange('fin.ramp',L('İlk yıl kapasite kullanımı','First-year capacity use'),10,100,5,'%',L('Devreye alma ve müşteri kazanım süresi.','Commissioning and customer ramp-up.'))}
    ${fRange('fin.discount',L('İskonto oranı','Discount rate'),0,30,1,'%',L('Uzay girişimlerinde %10–15 yaygındır.','10–15% is common for space ventures.'))}
    ${fRange('fin.target',L('Hedef getiri (IRR)','Target return (IRR)'),5,60,1,'%')}
    ${fRange('fin.horizon',L('Analiz ufku','Analysis horizon'),3,15,1,L(' yıl',' yrs'),'<span id="horizonHint"></span>')}
    ${fRange('fin.succ',L('Fırlatma başarı olasılığı','Launch success probability'),80,100,1,'%',L('Monte Carlo benzetiminde kullanılır.','Used in the Monte Carlo simulation.'))}
    ${fRange('fin.corr',L('Kötü durumların birlikte gelmesi','Bad outcomes coming together'),0,90,10,'%',L('Monte Carlo’da düşük gelir, maliyet aşımı ve yavaş büyüme arasındaki ilişki. 0: birbirinden bağımsız.','Link between low revenue, cost overruns and slow growth in the Monte Carlo simulation. 0: independent.'))}
  </div>
  <div class="chks" style="margin-top:12px">${fChk('fin.replace',L('Yenileme yatırımını dahil et','Include replacement investment'),L('Ufuk tasarım ömrünü aşarsa her ömür sonunda fırlatma + geliştirme maliyetinin yarısı yeniden harcanır.','If the horizon exceeds the design life, launch plus half the development cost is spent again at each end of life.'))}${fChk('fin.altc',L('İrtifa maliyeti etkilesin','Let altitude affect cost'),L('Roket yükseğe daha az yük taşır: fırlatma maliyeti, girdiğiniz irtifadan uzaklaştıkça değişir.','A rocket lifts less to higher orbits: the launch cost changes as you move away from the altitude you entered.'))}${fChk('fin.cntc',L('Uydu sayısı maliyeti etkilesin','Let the satellite count affect cost'),L('Uydu sayısını değiştirdiğinizde fırlatma, geliştirme ve gelir de değişir; seri üretimde birim maliyet düşer.','When you change the satellite count, launch, development and revenue change too; series production lowers the unit cost.'))}</div>
  ${S.fin.cntc?`<div class="grid" style="margin-top:12px">${fNum('fin.cntRef',L('Maliyetlerin girildiği uydu sayısı','Satellite count your costs refer to'),L('adet','units'),L('Bu sayıda maliyet ve gelir girdiğiniz değerlerdir.','At this count the cost and revenue are the values you entered.'),'min="1" step="1"')}${fRange('fin.learn',L('Seri üretim indirimi','Series production discount'),0,30,1,'%',L('Üretim iki katına çıkınca birim maliyetin düşüş oranı. Geliştirme giderinin yarısı üretim sayılır.','Fall in unit cost each time production doubles. Half of the development cost counts as production.'))}${fRange('fin.cntRev',L('Gelirin uyduyla artan payı','Revenue that grows with satellites'),0,100,5,'%',L('100: gelir uydu sayısıyla doğru orantılı. 0: değişmez.','100: revenue is proportional to the satellite count. 0: no change.'))}</div>`:''}
  ${S.fin.altc?`<div class="grid" style="margin-top:12px">${fNum('fin.altRef',L('Maliyetlerin girildiği irtifa','Altitude your costs refer to'),'km',L('Bu irtifada fırlatma maliyeti girdiğiniz değerdir.','At this altitude the launch cost is the value you entered.'),'min="160" max="2000" step="10"')}${fRange('fin.altRev',L('100 km yükselince gelir değişimi','Revenue change per 100 km higher'),-20,20,1,'%',L('Örneğin görüntü netliği yükseldikçe azalıyorsa eksi girin. 0: gelir değişmez.','For example, enter a negative value if image detail drops with height. 0: no change.'))}</div>`:''}</div>`;
  const items=regItems(S),rg=(grp)=>items.filter(i=>i.grp===grp).map(i=>fChk(i.k==='spectrum'?'reg.spectrum':'reg.'+i.k,L(i.tr,i.en),L(i.dtr,i.den),i.m?`<span class="tag req">${L('zorunlu','mandatory')}</span>`:`<span class="tag">${L('önerilir','recommended')}</span>`)).join('');
  $('#form-compliance').innerHTML=`
  <div class="card"><h3>${L('Ülke','Country')}</h3><div class="chks">${fChk('reg.tr',L('Türkiye’den işletilecek','Operated from Türkiye'),L('Maddelere Türkiye Uzay Ajansı (TUA) ve Bilgi Teknolojileri ve İletişim Kurumu (BTK) kurallarını ekler. Bilgilendirme amaçlıdır, hukuki görüş değildir.','Adds the rules of the Turkish Space Agency (TUA) and the telecom regulator (BTK) to the items. For information only, not legal advice.'))}${fChk('reg.us',L('ABD’den işletilecek ya da ABD’ye hizmet verecek','Operated from the USA or serving the US market'),L('FCC, FAA ve NOAA kurallarını ekler.','Adds the FCC, FAA and NOAA rules.'))}${fChk('reg.fr',L('Fransa’dan işletilecek','Operated from France'),L('Uzay faaliyetleri yasasını (LOS) ve yörüngeden çıkış sürelerini ekler.','Adds the space operations act (LOS) and its de-orbit limits.'))}</div>
   ${S.reg.us?`<p class="muted small" style="margin-top:10px">${L('Kaynak','Source')}: <a href="https://www.fcc.gov/space/faq-orbital-debris" target="_blank" rel="noopener">FCC</a>, <a href="https://www.law.cornell.edu/cfr/text/14/450.43" target="_blank" rel="noopener">14 CFR 450.43</a>, <a href="https://www.ecfr.gov/current/title-15/subtitle-B/chapter-IX/subchapter-D/part-960" target="_blank" rel="noopener">15 CFR 960</a>. ${L('FCC’nin yeni uzay kuralları (Part 100) 2026’da kabul edildi; yürürlük tarihini kontrol edin.','The FCC adopted new space rules (Part 100) in 2026; check when they take effect.')}</p>`:''}
   ${S.reg.fr?`<p class="muted small" style="margin-top:10px">${L('Kaynak','Source')}: <a href="https://cnes.fr/en/projects/los" target="_blank" rel="noopener">CNES</a>, <a href="https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000049831852" target="_blank" rel="noopener">Légifrance</a></p>`:''}
   ${S.reg.tr?`<p class="muted small" style="margin-top:10px">${L('Kaynak','Source')}: <a href="https://mevzuat.gov.tr/MevzuatMetin/19.5.23.pdf" target="_blank" rel="noopener">${L('23 sayılı Cumhurbaşkanlığı Kararnamesi, md. 4','Presidential Decree No. 23, Art. 4')}</a>, <a href="https://www.mevzuat.gov.tr/anasayfa/MevzuatFihristDetayIframe?MevzuatTur=7&MevzuatNo=13078&MevzuatTertip=5" target="_blank" rel="noopener">${L('Yetkilendirme Yönetmeliği','Authorisation Regulation')}</a></p>`:''}</div>
  <div class="card"><h3>${L('Antlaşmalar ve lisanslar','Treaties and licences')}</h3><p class="lead">${L('Antlaşmalar devletleri bağlar; operatör için anlamı, ulusal lisans koşullarını karşılamaktır.','Treaties bind states; for an operator they translate into national licence conditions.')}</p><div class="chks">${rg('t')}</div></div>
  <div class="card"><h3>${L('Spektrum','Spectrum')}</h3>
    <div class="fld" style="max-width:340px;margin-bottom:10px"><label for="f-reg-band">${L('Frekans bandı','Frequency band')}</label><div class="inp"><select id="f-reg-band" data-k="reg.band"><option value="">${L('Seçilmedi','Not chosen')}</option>${Object.entries(BANDS).map(([k,v])=>`<option value="${k}" ${S.reg.band===k?'selected':''}>${v.n}</option>`).join('')}</select></div><small id="bandHint"></small></div>
    <div class="chks">${rg('s')}</div></div>
  <div class="card"><h3>${L('Kılavuzlar','Guidelines')}</h3><div class="chks">${rg('g')}</div></div>
  <div class="card"><h3>${L('Standartlar','Standards')}</h3><div class="chks">${rg('q')}</div></div>`;
  renderForms2();
  if(act&&document.getElementById(act))document.getElementById(act).focus();
}
const kpi=(l,v,u='')=>([v,u]=pctU(v,u),`<div class="kpi"><small>${l}</small><b>${v}</b> <span>${u}</span></div>`);
const trow=(a,b)=>`<tr><td>${a}</td><td class="n">${b}</td></tr>`;
const fTxt=(p,label,ph)=>`<div class="fld"><label for="${fid(p)}">${label}</label><div class="inp"><textarea id="${fid(p)}" data-k="${p}" placeholder="${esc(ph||'')}" maxlength="600">${esc(get(p))}</textarea></div></div>`;
function renderForms2(){
  $('#form-engineering').innerHTML=`
  <div class="card"><h3>${L('Takımuydu ve kapsama','Constellation and coverage')}</h3><div class="grid">
    ${fNum('eng.planes',L('Yörünge düzlemi sayısı','Number of orbital planes'),L('adet','units'),'<span id="planesHint"></span>','min="1" step="1"')}
    ${fRange('eng.elev',L('En düşük yükseklik açısı','Minimum elevation angle'),5,40,1,'°',L('Yer terminalinin uyduyu gördüğü en alçak açı. Yükseldikçe kapsama daralır.','Lowest angle at which a ground terminal sees the satellite. Higher means a smaller footprint.'))}
    ${fNum('eng.drop',L('Roketin bıraktığı irtifa','Release altitude of the rocket'),'km',L('Uydular tek roketle bırakılıp düzlemlere kendileri yayılacaksa yazın. 0: hesaplanmaz.','Fill in if one rocket releases all satellites and they spread to their planes themselves. 0: not computed.'),'min="0" max="2000" step="10"')}
  </div></div>
  <div class="card"><h3>${L('Yer istasyonları','Ground stations')}</h3><p class="lead">${L('Seçtikleriniz için üç günlük geçiş benzetimi yapılır.','A three-day pass simulation runs for the ones you select.')}</p><div class="types">${Object.entries(ST).map(([k,[n,lat,lon]])=>fChk('eng.st.'+k,esc(n),`${nf(Math.abs(lat))}° ${lat>=0?L('K','N'):L('G','S')}, ${nf(Math.abs(lon))}° ${lon>=0?L('D','E'):L('B','W')}`)).join('')}</div><div class="grid" style="margin-top:12px">${fNum('eng.ant',L('İstasyon başına anten','Antennas per station'),L('adet','units'),L('Bir anten aynı anda tek uyduyla konuşur.','One antenna talks to one satellite at a time.'),'min="1" max="99" step="1"')}</div>${cstForm()}</div>
  <div class="card"><h3>${L('Veri indirme bağlantısı','Downlink')}</h3><p class="lead" id="linkBand"></p><div class="grid">
    ${fNum('eng.txp',L('Verici gücü','Transmit power'),'W','','min="0.1" step="0.5"')}
    ${fNum('eng.txg',L('Uydu anten kazancı','Satellite antenna gain'),'dBi','','step="0.5"')}
    ${fNum('eng.gt',L('Yer istasyonu G/T','Ground station G/T'),'dB/K',L('3,7 m çanak X bandında yaklaşık 25–30 dB/K.','A 3.7 m dish is roughly 25–30 dB/K at X band.'),'step="0.5"')}
    ${fNum('eng.rate',L('Veri hızı','Data rate'),'Mbps','','min="0.001" step="1"')}
  </div></div>
  <div class="card"><h3>${L('Komut bağlantısı (yerden uyduya)','Command link (ground to satellite)')}</h3><div class="grid">
    ${fNum('eng.geirp',L('Yer istasyonu EIRP','Ground station EIRP'),'dBW',L('Verici gücü ile anten kazancının toplamı. 3,7 m çanakta yaklaşık 45–55 dBW.','Transmit power plus antenna gain. Roughly 45–55 dBW for a 3.7 m dish.'),'step="0.5"')}
    ${fNum('eng.sgt',L('Uydu alıcısı G/T','Satellite receiver G/T'),'dB/K',L('Küçük yönsüz antende yaklaşık −25 dB/K.','Roughly −25 dB/K for a small omnidirectional antenna.'),'step="0.5"')}
    ${fNum('eng.urate',L('Komut hızı','Command rate'),'kbps','','min="0.01" step="1"')}
  </div></div>
  <div class="card"><h3>${L('Veri üretimi ve depolama','Data produced and stored')}</h3><div class="grid">
    ${fNum('eng.drate',L('Çekim sırasında üretilen veri','Data rate while capturing'),'Mbps',L('0: hesaplanmaz.','0: not computed.'),'min="0" step="10"')}
    ${fNum('eng.duty',L('Turda çekim süresi','Capture time per orbit'),L('dk','min'),'','min="0" max="130" step="1"')}
    ${fNum('eng.store',L('Bellek','Storage'),'GB',L('0: yalnızca gereken bellek gösterilir.','0: only the storage needed is shown.'),'min="0" step="10"')}
  </div></div>
  <div class="card"><h3>${L('Radyasyon','Radiation')}</h3><div class="grid">
    ${fNum('eng.shield',L('Alüminyum kalkan','Aluminium shielding'),'mm',L('Elektroniğin önündeki toplam kalınlık.','Total thickness in front of the electronics.'),'min="0.5" max="20" step="0.5"')}
    ${fNum('eng.tid',L('Parçaların dayandığı doz','Dose the parts withstand'),'krad',L('Üretici belgesindeki TID değeri. 0: karşılaştırma yapılmaz.','The TID figure in the datasheet. 0: no comparison.'),'min="0" step="1"')}
  </div></div>
  <div class="card"><h3>${L('Yönelim, ısı ve veri aktarımı','Pointing, heat and data relay')}</h3><div class="grid">
    ${fSel('eng.point',L('Yönelim doğruluğu','Pointing accuracy'),Object.entries(PTN()))}
    ${fNum('eng.slew',L('30° dönüş süresi','Time to turn 30°'),L('sn','s'),L('Kısaldıkça tepki tekerleri büyür.','The shorter it is, the larger the wheels.'),'min="5" max="3600" step="5"')}
    ${fSel('eng.coat',L('Radyatör kaplaması','Radiator finish'),Object.entries(COATN()))}
    ${fNum('eng.pay',L('Faydalı yük kütlesi','Payload mass'),'kg',L('Kamera, anten gibi görev donanımı. 0: kütlenin %25’i sayılır.','The mission hardware, such as a camera or antenna. 0: taken as 25% of the mass.'),'min="0" step="1"')}
  </div><div class="chks" style="margin-top:12px">${fChk('eng.isl',L('Uydular arası bağlantı','Links between satellites'),L('Komşu uydulara lazer ya da radyo bağlantısı. Kütle bütçesine eklenir.','A laser or radio link to neighbouring satellites. Added to the mass budget.'))}</div></div>
  <div class="card"><h3>${L('Güç','Power')}</h3><div class="grid">
    ${fNum('eng.power',L('Ortalama güç tüketimi','Average power draw'),'W',L('Hücre verimi Sürdürülebilirlik adımından alınır.','Cell efficiency comes from the Sustainability step.'),'min="1" step="10"')}
  </div></div>`;
  renderBizForms();
  $('#form-plan').innerHTML=`<div class="card"><h3>${L('Takvim','Schedule')}</h3><div class="grid">
    <div class="fld"><label for="f-plan-launch">${L('Planlanan fırlatma','Planned launch')}</label><div class="inp">${MONTH_OK?`<input type="month" id="f-plan-launch" data-k="plan.launch" value="${esc(S.plan.launch)}">`:monthSel()}</div></div>
    ${fNum('plan.dev',L('Geliştirme ve üretim süresi','Development and build time'),L('ay','mo'),'','min="1" max="180" step="1"')}
  </div></div>`;
  $('#form-plan2').innerHTML=`<div class="card"><h3>${L('İş modeli tuvali','Business model canvas')}</h3><p class="lead">${L('Dokuz kutu rapora ve JSON dosyasına eklenir.','The nine boxes go into the report and the JSON file.')}</p>
   <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(230px,1fr))">${CANVAS().map(([k,l,ph])=>fTxt('plan.canvas.'+k,l,ph)).join('')}</div>
   <div class="row" style="margin-top:12px"><button class="btn sm" id="btnCanvas">${L('Boş kutuları girdilerden doldur','Fill empty boxes from the inputs')}</button><span class="muted small">${L('Gelir, kaynak, faaliyet, ortak ve maliyet kutuları için taslak yazar.','Drafts the revenue, resources, activities, partners and cost boxes.')}</span></div></div>
  <div class="card"><h3>${L('Notlar','Notes')}</h3>${fTxt('plan.notes',L('Varsayımlar, açık sorular, kararlar','Assumptions, open questions, decisions'),'')}</div>`;
}

// Firefox masaüstü <input type="month"> desteklemiyor: yıl + ay seçicileriyle aynı "YYYY-AA" değeri üretilir.
const MONTH_OK=(()=>{try{const i=document.createElement('input');i.type='month';return i.type==='month'}catch(e){return false}})();
function monthSel(){
  const m=/^(\d{4})-(\d{2})$/.exec(S.plan.launch||''),y0=new Date().getFullYear(),cy=m?+m[1]:y0+2,cm=m?+m[2]:6;
  const months=Array.from({length:12},(_,i)=>new Date(2000,i,1).toLocaleDateString(dLoc(),{month:'long'}));
  return `<select id="f-plan-launch" data-mk="m" aria-label="${L('Ay','Month')}">${months.map((n,i)=>`<option value="${i+1}" ${cm===i+1?'selected':''}>${n}</option>`).join('')}</select><select data-mk="y" aria-label="${L('Yıl','Year')}">${Array.from({length:16},(_,i)=>y0-1+i).map(y=>`<option ${cy===y?'selected':''}>${y}</option>`).join('')}</select>`;
}
document.addEventListener('change',e=>{const el=e.target;if(!el.dataset?.mk)return;const box=el.parentElement,y=box.querySelector('[data-mk=y]').value,mo=box.querySelector('[data-mk=m]').value;
  S.plan.launch=`${y}-${String(mo).padStart(2,'0')}`;S.example=false;update()});
