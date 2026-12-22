let NB_ALL=false;
'use strict';
/* Sonuç panelleri ve metin raporu */
/* ============ output renderers ============ */
function ruler(R){
  const W=640,x=h=>20+(h-160)/1840*(W-40),T=R.T;
  let p=`${x(160)},80 `;for(let h=160;h<=2000;h+=20)p+=`${x(h).toFixed(1)},${(80-dens(h)*.5).toFixed(1)} `;p+=`${x(2000)},80`;
  const refs=[['ISS',415,'end'],['Starlink',480,'start'],[L('Enkaz zirvesi','Debris peak'),810],['OneWeb',1200]];
  let t='';for(let h=200;h<=2000;h+=200)t+=`<line x1="${x(h)}" x2="${x(h)}" y1="80" y2="85" stroke="var(--muted)"/><text x="${x(h)}" y="97" text-anchor="middle">${h}</text>`;
  const nm=short(S.m.name||L('Siz','You'),34),half=(nm.length+10)*3.6,ux=x(R.h),la=ux<half?'start':ux>W-40-half?'end':'middle';
  return `<svg viewBox="0 0 ${W} 122" role="img" aria-label="${L('İrtifa cetveli','Altitude ruler')}">
   <rect x="${x(T.r[0])}" y="22" width="${x(T.r[1])-x(T.r[0])}" height="58" fill="var(--teal)" opacity=".13"/>
   <polygon points="${p}" fill="var(--muted)" opacity=".28"/>
   ${R.tleHist?`<polyline points="${R.tleHist.map(([h,v])=>x(h).toFixed(1)+','+(80-v*.55).toFixed(1)).join(' ')}" fill="none" stroke="var(--teal)" stroke-width="1.6"/>`:''}
   <line x1="20" x2="${W-20}" y1="80" y2="80" stroke="var(--muted)"/>${t}
   ${refs.map(([n,h,a='middle'])=>`<line x1="${x(h)}" x2="${x(h)}" y1="15" y2="80" stroke="var(--muted)" stroke-dasharray="2 3" opacity=".7"/><text x="${x(h)}" y="11" text-anchor="${a}">${n}</text>`).join('')}
   ${R.ell?`<rect x="${x(R.ell[0])}" y="${80}" width="${Math.max(1,x(R.ell[1])-x(R.ell[0]))}" height="5" fill="var(--accent)"/>`:''}<line x1="${ux}" x2="${ux}" y1="20" y2="102" stroke="var(--accent)" stroke-width="2"/><circle cx="${ux}" cy="${80-R.density*.5}" r="4" fill="var(--accent)"/>
   <text x="${ux}" y="116" text-anchor="${la}" style="fill:var(--accent-ink);font-weight:500;font-size:12px">${esc(nm)} · ${altS(R)} km</text>
   <text x="${W-20}" y="116" text-anchor="end">km</text></svg>
   <div class="legend"><span><i style="background:var(--teal);opacity:.4;height:9px"></i>${L('Model için önerilen aralık','Recommended band for the model')}</span><span><i style="background:var(--muted);opacity:.5;height:9px"></i>${TDENS?L('Nesne yoğunluğu (TLE verisi)','Object density (TLE data)'):L('Temsili nesne yoğunluğu','Illustrative object density')}</span>${R.tleHist?`<span><i style="background:var(--teal)"></i>${L('TLE verisindeki dağılım','Distribution in the TLE data')}</span>`:''}</div>`;
}
// İrtifa metni: dairede tek sayı, elipste yerberi–yeröte
const altS=R=>R.ell?`${Math.round(R.ell[0])}–${Math.round(R.ell[1])}`:String(Math.round(R.h));
const li=(t,b,s='')=>`<li class="${t}"><b>${b}</b>${s?`<small>${s}</small>`:''}</li>`;
function orbitNotes(R){ // [ton, başlık, açıklama]: hem panel hem rapor kullanır
  const o=R.o,T=R.T,n=[],li=(t,b,s='')=>[t,b,s];
  n.push(R.inBand?li('t-good',L('İrtifa önerilen aralıkta','Altitude is inside the recommended band'),`${L(T.tr,T.en)}: ${T.r[0]}–${T.r[1]} km`):li('t-warn',L('İrtifa önerilen aralığın dışında','Altitude is outside the recommended band'),`${L(T.tr,T.en)}: ${T.r[0]}–${T.r[1]} km`));
  if(R.ell)n.push(li('',L(`Eliptik yörünge: ${altS(R)} km`,Tx`Elliptical orbit: ${altS(R)} km`),L(`Uydu yerberide ${fmt(o.vP,2)}, yerötede ${fmt(o.vA,2)} km/s hızla gider. Temas, kapsama ve görüntüleme hesapları aynı periyotlu ${fmt(R.h,0)} km’lik daireyle yapılır; sürükleme yerberiye, bağlantı ve gölge yeröteye göredir.`,Tx`The satellite moves at ${fmt(o.vP,2)} km/s at perigee and ${fmt(o.vA,2)} km/s at apogee. Contact, coverage and imaging use the ${fmt(R.h,0)} km circle with the same period; drag follows the perigee, and the link and eclipse follow the apogee.`)));
  n.push(o.isSSO?li('t-good',L('Güneş eşzamanlı yörünge','Sun-synchronous orbit'),L('Uydu her enlemi hep aynı yerel saatte geçer; görüntüleme ve güç üretimi için avantaj.','The satellite crosses each latitude at the same local time; good for imaging and power.')):li('',L(`Bu irtifada güneş eşzamanlı eğim ${fmt(o.sso,2)}°`,Tx`Sun-synchronous inclination at this altitude is ${fmt(o.sso,2)}°`),L(`Seçilen eğimle düğüm hattı günde ${fmt(o.prec,2)}° kayar.`,Tx`With the chosen inclination the node drifts ${fmt(o.prec,2)}° per day.`)));
  n.push(li(R.o.maxLat<35?'t-warn':'',L(`Kapsama ±${fmt(o.maxLat,1)}° enleme kadar`,Tx`Coverage up to ±${fmt(o.maxLat,1)}° latitude`),o.maxLat<42?L('Türkiye (36–42° K) tam kapsanmaz.','Türkiye (36–42° N) is not fully covered.'):L('Türkiye (36–42° K) kapsama içinde.','Türkiye (36–42° N) is within coverage.')));
  n.push(li(o.decay<R.life?'t-warn':'t-good',L(`Doğal yörünge ömrü yaklaşık ${fmtLife(o.decay)}`,Tx`Natural orbit lifetime about ${fmtLife(o.decay)}`),o.decay<R.life?L(`Tasarım ömrü ${R.life} yıl: irtifa koruma için yılda ~${fmt(o.dvKeep,0)} m/s itki gerekir.`,Tx`Design life is ${R.life} yr: station-keeping needs ~${fmt(o.dvKeep,0)} m/s per year.`):L(`Tasarım ömrü (${R.life} yıl) boyunca irtifa kendiliğinden korunur.`,Tx`Altitude holds on its own through the design life (${R.life} yr).`)));
  if(R.count>1)n.push(li('',L(`${fmt(R.count,0)} uyduluk takımuydu, toplam ${fmt(R.count*R.mass/1000,1)} ton`,Tx`${fmt(R.count,0)}-satellite constellation, ${fmt(R.count*R.mass/1000,1)} t in total`),L(`Tek uydu ~${fmt(o.cov,0)} km yarıçaplı alanı görür (10° yükseklik açısı). Ekvatorda kesintisiz kapsama için kabaca ${Math.ceil(Math.PI*RE/o.cov)} uydu/düzlem gerekir.`,Tx`One satellite sees a ~${fmt(o.cov,0)} km radius (10° elevation). Continuous equatorial coverage needs roughly ${Math.ceil(Math.PI*RE/o.cov)} satellites per plane.`)));
  return n}
function outMission(R){
  const o=R.o,n=orbitNotes(R).map(a=>li(...a));
  $('#out-mission').innerHTML=`<div class="card"><h3>${L('İrtifa cetveli','Altitude ruler')}</h3><p class="lead">${L('Yörüngenizin LEO içindeki yeri: komşularınız ve kalabalık bölgeler.','Where your orbit sits in LEO: your neighbours and the crowded shells.')}</p><div class="rulerbox" tabindex="0">${ruler(R)}</div></div>
  <div class="card"><h3>${L('Yörünge değerlendirmesi','Orbit assessment')}</h3><ul class="notes">${n.join('')}</ul></div>`;
  const b=$('#btnSSO');if(b)b.textContent=L(`Güneş eşzamanlı eğimi kullan (${fmt(o.sso,2)}°)`,Tx`Use sun-synchronous inclination (${fmt(o.sso,2)}°)`);
  const lt=$('#f-eng-ltan'),lh=$('#ltanHint');if(lt){lt.disabled=!o.isSSO||!!R.ell;lh.textContent=lt.disabled?L('Yalnızca dairesel güneş eşzamanlı yörüngede geçerlidir.','Only applies to a circular sun-synchronous orbit.'):L('Gölge süresini, gücü ve görüntülerin aydınlığını belirler.','Sets the eclipse length, the power and the lighting in images.')}
  const e1=$('#f-m-alt-err'),e2=$('#f-m-inc-err');
  if(e1)e1.textContent=R.altOK?'':L(`160–2000 km arasında bir değer girin. Hesaplar ${Math.round(o.per)} km ile yapıldı.`,Tx`Enter a value between 160 and 2000 km. Calculations used ${Math.round(o.per)} km.`);
  if(e2)e2.textContent=R.incOK?'':L(`0–180° arasında bir değer girin. Hesaplar ${nf(R.inc)}° ile yapıldı.`,Tx`Enter a value between 0 and 180°. Calculations used ${nf(R.inc)}°.`);
}
const brk=(name,got,max)=>`<div><span>${name}<b>${fmt(got,1)} / ${max}</b></span><div class="bar ${tone(got/max*100)}"><i style="width:${clamp(got/max*100,0,100)}%"></i></div></div>`;
const susLeftLi=R=>{const y=susLeft(R);return y==null?'':y>0?li('',L('Görev boyunca alçalma da sayılırsa','Counting the descent during the mission'),L(`İtki olmadığı için uydu görev boyunca alçalır; görev bittiğinde atmosfere girmesine yaklaşık ${fmtLife(y)} kalır. Yukarıdaki süre ve skor, uydunun görev sonunda hâlâ görev yörüngesinde olduğunu varsayar.`,Tx`Without propulsion the satellite sinks during the mission; at the end of the mission about ${fmtLife(y)} remain before re-entry. The figure above and the score assume it is still in its mission orbit at the end.`))
  :li('t-warn',L('Görev bitmeden atmosfere girer','Re-enters before the mission ends'),L(`İtki olmadığı için uydu fırlatmadan yaklaşık ${fmtLife(R.o.decay)} sonra atmosfere girer; görev ${R.life} yıl sürecekti. Yukarıdaki süre ve skor, uydunun görev sonunda hâlâ görev yörüngesinde olduğunu varsayar.`,Tx`Without propulsion the satellite re-enters about ${fmtLife(R.o.decay)} after launch, before the planned ${R.life}-year mission ends. The figure above and the score assume it is still in its mission orbit at the end.`))}; // yalnızca gösterim
function outSus(R){
  const G=GRP(),SL=susLabels(),o=R.o,dk=R.sus.deKey;
  const de={active:['t-good',L('Aktif yörüngeden çıkış planlandı','Active de-orbit planned'),L(`Kontrollü giriş için yaklaşık ${fmt(o.dvDeorbit,0)} m/s Δv ayırın (perije 50 km).`,Tx`Reserve about ${fmt(o.dvDeorbit,0)} m/s Δv for a controlled re-entry (50 km perigee).`)],
   passive5:['t-good',L('Plan yok, ancak doğal düşüş 5 yıl kuralını karşılıyor','No plan, but natural decay meets the 5-year rule'),L(`Görev sonrası yaklaşık ${fmtLife(R.sus.end)} içinde atmosfere girer.`,Tx`Re-enters in about ${fmtLife(R.sus.end)} after end of mission.`)],
   passive25:['t-warn',L('Yalnızca eski 25 yıl kılavuzunu karşılıyor','Meets only the older 25-year guideline'),L(`Doğal düşüş ~${fmtLife(R.sus.end)}. FCC (2024’ten beri) ve ESA 5 yıl istiyor; aktif plan ekleyin.`,Tx`Natural decay ~${fmtLife(R.sus.end)}. FCC (since 2024) and ESA ask for 5 years; add an active plan.`)],
   fail:['t-bad',L('Yörüngeden çıkış kuralı karşılanmıyor','De-orbit rule not met'),L(`Uydu ~${fmtLife(R.sus.end)} yörüngede kalır. Bu irtifada aktif yörüngeden çıkış zorunludur (~${fmt(o.dvDeorbit,0)} m/s).`,Tx`The satellite would stay up ~${fmtLife(R.sus.end)}. Active de-orbit is mandatory at this altitude (~${fmt(o.dvDeorbit,0)} m/s).`)]}[dk];
  $('#out-sustainability').innerHTML=`<div class="card"><h3>${L('Skor dökümü','Score breakdown')} · <span class="num">${fmt(R.sus.score,1)} / 100</span></h3>
   <div class="brk" style="margin-top:10px">${R.sus.groups.map(([k,arr,max])=>brk(G[k],arr.reduce((a,b)=>a+b[1],0),max)).join('')}</div></div>
  <div class="card"><h3>${L('Yörüngeden çıkış uygunluğu','De-orbit compliance')}</h3><ul class="notes">${li(de[0],de[1],de[2])}${susLeftLi(R)}${R.flags.filter(f=>f.tab==='sustainability').map(f=>li('t-'+f.t,L(f.tr,f.en))).join('')}</ul></div>`;outExtra('#out-sustainability',susMore(R));
}
function outFin(R){
  const F=R.fin,b=F.base,P=FINP(),f=S.fin;
  const sc=[[L('Kötümser','Pessimistic'),F.pess,L('gelir −%25, yatırım +%20, büyüme −5 puan','revenue −25%, capex +20%, growth −5 pts')],[L('Baz','Base'),b,L('girdiğiniz değerler','the values you entered')],[L('İyimser','Optimistic'),F.opt,L('gelir +%20, yatırım −%5, büyüme +5 puan','revenue +20%, capex −5%, growth +5 pts')]];
  const pbt=x=>x.payback==null?L('yok','none'):fmt(x.payback,1)+L(' yıl',' yrs');
  const mx=Math.max(1,...F.sens.flatMap(s=>[Math.abs(s.lo),Math.abs(s.hi)]));
  const SN=SENSN();
  const seg=v=>{const w=Math.abs(v)/mx*50;return `<i style="${v<0?`right:50%`:`left:50%`};width:${w}%;background:var(--${v<0?'bad':'good'})"></i>`};
  $('#out-finance').innerHTML=`<div class="card"><h3>${L('Sonuç','Outcome')} · <span class="num">${fmt(F.score,1)} / 100</span></h3>
   <div class="kpis" style="margin-top:10px">
    <div class="kpi"><small>${L('Net bugünkü değer','Net present value')}</small><b style="color:var(--${b.npv>0?'good':'bad'})">${cm(b.npv)}</b> <span>${cu()}</span></div>
    <div class="kpi"><small>${L('İç verim oranı','IRR')}</small><b>${b.irr==null?'–':pct(fmt(b.irr*100,1))}</b> <span>${L('hedef','target')} ${pct(f.target)}</span></div>
    <div class="kpi"><small>${L('Geri dönüş','Payback')}</small><b>${b.payback==null?'–':fmt(b.payback,1)}</b> <span>${L('yıl','yrs')}</span></div>
    <div class="kpi"><small>${L(`${b.H} yıllık ROI`,Tx`${b.H}-year ROI`)}</small><b>${b.roi==null?'–':pct(fmt(b.roi,0))}</b></div>
    <div class="kpi"><small>${L('Toplam yatırım','Total investment')}</small><b>${cm(b.capex)}</b> <span>${cu()}</span></div>
   </div>
   <div id="finChart" style="height:280px"></div>
   <p class="muted small">${L('Çizgiler: kümülatif nakit (üç senaryo). Sütunlar: baz senaryoda yıllık net nakit.','Lines: cumulative cash (three scenarios). Bars: annual net cash in the base case.')}</p></div>
  <div class="card"><h3>${L('Senaryo analizi','Scenario analysis')}</h3><div class="tbl"><table><thead><tr><th>${L('Senaryo','Scenario')}</th><th>NPV</th><th>IRR</th><th>${L('Geri dönüş','Payback')}</th><th>${L('Ufuk sonu nakit','Cash at horizon')}</th></tr></thead><tbody>
   ${sc.map(([n,x,d])=>`<tr><td><b>${n}</b><br><span class="muted small">${d}</span></td><td class="n" style="color:var(--${x.npv>0?'good':'bad'})">${M(x.npv)}</td><td class="n">${x.irr==null?'–':pct(fmt(x.irr*100,1))}</td><td class="n">${pbt(x)}</td><td class="n">${M(x.cum)}</td></tr>`).join('')}</tbody></table></div></div>
  <div class="card"><h3>${L('Duyarlılık','Sensitivity')}</h3><p class="lead">${L('Tek bir varsayım değiştiğinde NPV ne kadar oynar. En uzun çubuk en çok dikkat isteyen kalemdir.','How far NPV moves when one assumption changes. The longest bar deserves the most attention.')}</p>
   <div class="sens">${[...F.sens].sort((a,c)=>Math.max(Math.abs(c.lo),Math.abs(c.hi))-Math.max(Math.abs(a.lo),Math.abs(a.hi))).map(s=>`<span>${SN[s.k]}</span><div class="track">${seg(s.lo)}${seg(s.hi)}<u></u></div><span class="num">${sensV(s)}</span>`).join('')}</div><p class="muted small">${L('Kırmızı çubuk ve ilk sayı kötü yönü, yeşil çubuk ve ikinci sayı iyi yönü gösterir.','The red bar and the first number show the adverse case, the green bar and the second number the favourable case.')}</p></div>
  <div class="card"><h3>${L('Skor dökümü','Score breakdown')}</h3><div class="brk" style="margin-top:10px">${F.parts.map(([k,g,m])=>brk(P[k],g,m)).join('')}</div>
   <details style="margin-top:12px"><summary>${L('Yıllık nakit akışı tablosu','Year-by-year cash flow table')}</summary><div class="tbl"><table><thead><tr><th>${L('Yıl','Year')}</th><th>${L('Gelir','Revenue')}</th><th>${L('Gider','Cost')}</th>${taxCols(R).map(c=>`<th>${c[0]}</th>`).join('')}<th>${L('Net','Net')}</th><th>${L('Kümülatif','Cumulative')}</th><th>${L('İskontolu küm.','Discounted cum.')}</th></tr></thead><tbody>
   ${b.all.map(r=>`<tr><td class="n">${r.y}</td><td class="n">${cm(r.rev)}</td><td class="n">${cm(r.cost)}</td>${taxCols(R).map(c=>`<td class="n">${cm(c[1](r))}</td>`).join('')}<td class="n">${cm(r.net)}</td><td class="n" style="color:var(--${r.cum>=0?'good':'bad'})">${cm(r.cum)}</td><td class="n">${cm(r.dcum)}</td></tr>`).join('')}</tbody></table></div></details></div>`;
  const lh=$('#launchHint');if(lh)lh.innerHTML=`${L('Kütleye göre tahmin','Estimate from mass')}: <b class="num">${fmt(F.launchEst,F.launchEst<1?3:1)} M$</b> (${fmt(R.count,0)}×${fmt(R.mass,0)} kg, ${fmt(nz(f.ppk)||6500,0)} $/kg) <button class="btn sm" id="btnLaunch" type="button">${L('Uygula','Apply')}</button>`;
  const hh=$('#horizonHint');if(hh)hh.textContent=f.horizon>R.life?(f.replace?L(`Ufuk, tasarım ömründen (${R.life} yıl) uzun: her ömür sonunda ${cm(b.repl)} ${cu()} yenileme yatırımı eklendi.`,Tx`Horizon exceeds the design life (${R.life} yr): ${cm(b.repl)} ${cu()} of replacement capex is added at each end of life.`):L(`Ufuk, tasarım ömründen (${R.life} yıl) uzun ve yenileme yatırımı kapalı: sonuç iyimser.`,Tx`Horizon exceeds the design life (${R.life} yr) and replacement capex is off: the result is optimistic.`)):'';
  if(S.tab==='finance')plotFin(R);
}
function outReg(R){
  const G=R.reg,st=STAT()[G.status],miss=G.items.filter(i=>i.m&&!i.done),b=BANDS[S.reg.band];
  $('#out-compliance').innerHTML=`<div class="card"><h3>${L('Durum','Status')} · <span class="num">${fmt(G.score,1)} / 100</span> <span class="pill ${st[1]}">${st[0]}</span></h3>
   <div class="brk" style="margin-top:10px">${brk(L(`Zorunlu maddeler (${G.md}/${G.man})`,Tx`Mandatory items (${G.md}/${G.man})`),70*G.md/G.man,70)}${brk(L(`Önerilen maddeler (${G.rd}/${G.rec})`,Tx`Recommended items (${G.rd}/${G.rec})`),30*G.rd/G.rec,30)}</div>
   ${miss.length?`<h3 style="margin-top:16px">${L('Lisansı engelleyen eksikler','Gaps that block the licence')}</h3><ul class="notes" style="margin-top:8px">${miss.map(i=>li('t-bad',L(i.tr,i.en),L(i.dtr,i.den))).join('')}</ul>`:`<ul class="notes" style="margin-top:14px">${li('t-good',L('Tüm zorunlu maddeler tamam','All mandatory items are in place'))}</ul>`}
   ${G.months?`<p class="muted small" style="margin-top:12px">${L(`Kalan izin süreçleri için gerçekçi süre: en az ${G.months} ay. ITU koordinasyonu en uzun kalemdir; erken başlayın.`,Tx`Realistic lead time for the remaining permits: at least ${G.months} months. ITU coordination is the longest item; start early.`)}</p>`:''}</div>`;
  outExtra('#out-compliance',[secRules(R)]);
  const bh=$('#bandHint');if(bh)bh.textContent=b?L(b.tr,b.en):L('Bant seçilmeden spektrum lisansı tamamlanmış sayılmaz.','The spectrum licence does not count as complete until a band is chosen.');
}
function outRisk(R){
  const K=RISK(),V=LVL(),cl=TLE?{a:L('uydu','payload'),p:L('roket gövdesi','rocket body'),d:L('enkaz','debris')}:{a:L('aktif','active'),p:L('devre dışı','defunct'),d:L('enkaz','debris')};
  const tn=l=>l==='low'?'t-good':l==='med'?'t-warn':'t-bad';
  $('#out-risk').innerHTML=`<div class="card"><h3>${L('Uzay ortamı riskleri','Space environment risks')} · <span class="num">${L('ortalama','average')} ${fmt(R.risk.avg,0)} / 100</span></h3>
   <p class="lead">${L('Yüksek değer yüksek risk demektir. Genel skora “dayanıklılık” (100 − ortalama risk) olarak girer.','Higher means riskier. It enters the overall score as resilience (100 − average risk).')}</p>
   ${[...R.risk.list].sort((a,b)=>b.s-a.s).map(r=>`<div class="risk"><h4>${K[r.k][0]}</h4><span><span class="num">${fmt(r.s,0)}</span> <span class="pill ${tn(r.l)}">${V[r.l]}</span></span><div class="bar ${tn(r.l)}"><i style="width:${r.s}%"></i></div><p>${K[r.k][1](R)}</p><p><b>${L('Önlem','Mitigation')}:</b> ${K[r.k][2](R)}</p></div>`).join('')}</div>
  <div class="card"><h3>${L('Komşu nesneler (±50 km)','Neighbouring objects (±50 km)')}</h3><p class="lead">${TLE?L(`${TLE.src==='auto'?'CelesTrak verisindeki':'TLE dosyanızdaki'} ${fmt(TLE.objs.length,0)} LEO nesnesi tarandı. Yörüngesi (yerberi–yeröte arası) irtifanıza ±10 km yaklaşan ${fmt(R.tle.c10,0)}, ±25 km yaklaşan ${fmt(R.tle.c25,0)}, ±50 km yaklaşan ${fmt(R.tle.c50,0)} nesne var; en yakın 25’i listelenir. Bu bir irtifa taramasıdır; çarpışma olasılığı için yakın geçiş (CDM) servisi gerekir.`,Tx`${fmt(TLE.objs.length,0)} LEO objects ${tleSrc(1)} were screened. Objects whose orbit (perigee to apogee) comes within ±10 km of your altitude: ${fmt(R.tle.c10,0)}; ±25 km: ${fmt(R.tle.c25,0)}; ±50 km: ${fmt(R.tle.c50,0)}. The nearest 25 are listed. This is an altitude screen; collision probability needs a conjunction (CDM) service.`):''}${TLE?'':L('Temsili katalogdan irtifa taraması. Gerçek çarpışma olasılığı güncel efemeris verisiyle (TLE/CDM) hesaplanır; bu tablo hangi kabuklara dikkat edileceğini gösterir.','An altitude screen against the illustrative catalogue. Real collision probability needs current ephemerides (TLE/CDM); this table shows which shells to watch.')}</p>
   ${R.near.length?`<div class="tbl"><table><thead><tr><th>${L('Nesne','Object')}</th><th>${L('Tür','Class')}</th><th>${L('İrtifa','Altitude')}</th><th>Δ ${L('irtifa','altitude')}</th><th>Δ ${L('eğim','inclination')}</th><th>${L('Dikkat','Attention')}</th></tr></thead><tbody>${R.near.map((c,ni)=>{const a=c.d<=10?['t-bad',L('yüksek','high')]:c.d<=25?['t-warn',L('orta','medium')]:['t-good',L('düşük','low')];return `<tr${ni>=8&&!NB_ALL?` class="nb-more"`:""}><td>${esc(c.n)}${c.note==='c'?` <span class="tag">${L('takımuydu','constellation')}</span>`:c.note==='f'?` <span class="tag">${L('parça bulutu','fragment cloud')}</span>`:''}</td><td>${cl[c.cls]}</td><td class="n">${fmt(c.alt,0)} km</td><td class="n">${fmt(c.d,0)} km</td><td class="n">${fmt(c.di,1)}°</td><td><span class="pill ${a[0]}">${a[1]}</span></td></tr>`}).join('')}</tbody></table></div>${R.near.length>8?`<button class="btn sm nb-tog" data-nb>${NB_ALL?L('Daha az göster','Show fewer'):L(`Tümünü göster (${R.near.length})`,Tx`Show all (${R.near.length})`)}</button>`:""}`:`<ul class="notes">${li('t-good',L('±50 km içinde katalog nesnesi yok','No catalogue object within ±50 km'),L('Katalog temsilidir; izlenen on binlerce nesnenin tamamını içermez.','The catalogue is illustrative and does not hold all of the tens of thousands of tracked objects.'))}</ul>`}</div>`;
}
function swList(R){
  const rows=[['sus',L('Sürdürülebilirlik','Sustainability'),R.sus.score],['fin',L('Finansal fizibilite','Financial feasibility'),R.fin.score],['reg',L('Mevzuat uyumu','Regulatory compliance'),R.reg.score],['res',L('Risk dayanıklılığı','Risk resilience'),R.risk.res]];
  const str=[],weak=[];
  rows.forEach(([k,n,v])=>(v>=70?str:v<50?weak:[]).push(`${n} (${fmt(v,0)})`));
  if(R.inBand)str.push(L('İrtifa iş modeline uygun','Altitude suits the business model'));
  if(R.o.isSSO)str.push(L('Güneş eşzamanlı yörünge','Sun-synchronous orbit'));
  if(R.fin.pess.npv>0)str.push(L('Kötümser senaryoda bile pozitif NPV','Positive NPV even in the pessimistic case'));
  if(R.x.mc.prob>=.8)str.push(L(`Monte Carlo: NPV pozitif olasılığı %${fmt(R.x.mc.prob*100,0)}`,Tx`Monte Carlo: ${fmt(R.x.mc.prob*100,0)}% chance of positive NPV`));else if(R.x.mc.prob<.5)weak.push(L(`Monte Carlo: NPV pozitif olasılığı yalnızca %${fmt(R.x.mc.prob*100,0)}`,Tx`Monte Carlo: only ${fmt(R.x.mc.prob*100,0)}% chance of positive NPV`));
  if(R.reg.miss)weak.push(L(`${R.reg.miss} zorunlu mevzuat maddesi eksik`,Tx`${R.reg.miss} mandatory compliance items missing`));
  const top=[...R.risk.list].sort((a,b)=>b.s-a.s)[0];if(top.s>=55)weak.push(L(`En yüksek risk: ${RISK()[top.k][0]} (${fmt(top.s,0)})`,Tx`Top risk: ${RISK()[top.k][0]} (${fmt(top.s,0)})`));
  gateWhy(R).forEach(x=>weak.unshift(x[0]));
  return {rows,str,weak}}
function outResults(R){
  const V=VERD()[R.verdict],A=(R.acts||actions(S,R)).slice(0,8),tabN={sustainability:L('Sürdürülebilirlik','Sustainability'),compliance:L('Mevzuat','Compliance'),finance:L('Finans','Finance'),mission:L('Görev','Mission'),engineering:L('Mühendislik','Engineering'),plan:L('Plan','Plan'),risk:L('Risk','Risk')};
  const {rows,str,weak}=swList(R);
  $('#out-results').innerHTML=gateCard(R)+`<div class="card"><h3>${esc(S.m.name||L('Adsız proje','Untitled project'))}: ${V[0]} · <span class="num">${fmt(R.overall,1)} / 100</span></h3><p class="lead">${V[1]}</p>
   <div class="tbl"><table><thead><tr><th>${L('Bileşen','Component')}</th><th>${L('Skor','Score')}</th><th>${L('Ağırlık','Weight')}</th><th>${L('Katkı','Contribution')}</th></tr></thead><tbody>
   ${rows.map(([k,n,v])=>`<tr><td>${n}</td><td class="n">${fmt(v,1)}</td><td class="n">${pct(WEIGHTS[k])}</td><td class="n">${fmt(v*WEIGHTS[k]/100,1)}</td></tr>`).join('')}${capLine(R).map(([n,v])=>`<tr><td>${n}</td><td></td><td></td><td class="n">${v}</td></tr>`).join('')}
   <tr><td><b>${L('Genel','Overall')}</b></td><td></td><td></td><td class="n"><b>${fmt(R.overall,1)}</b></td></tr></tbody></table></div></div>
  ${R.flags.length?`<div class="card"><h3>${L('Tutarlılık uyarıları','Consistency warnings')}</h3><ul class="notes" style="margin-top:8px">${R.flags.map(f=>li('t-'+f.t,L(f.tr,f.en),tabN[f.tab])).join('')}</ul></div>`:''}
  <div class="card"><h3>${L('Öncelikli adımlar','Priority actions')}</h3><p class="lead">${L('Her adımın genel skora tek başına katkısı hesaplandı; en etkili olan en üstte.','Each action’s stand-alone gain to the overall score, most effective first.')}</p>
   ${A.length?`<div class="tbl"><table class="acts"><thead><tr><th>${L('Adım','Action')}</th><th>${L('Bölüm','Section')}</th><th>${L('Kazanç','Gain')}</th></tr></thead><tbody>${A.map(a=>`<tr><td class="wrapc">${L(a.tr,a.en)}</td><td><button class="btn sm" data-go="${a.tab}">${tabN[a.tab]}</button></td><td class="n" style="color:var(--good)">+${fmt(a.g,1)}</td></tr>`).join('')}</tbody></table></div>`:`<ul class="notes">${li('t-good',L('İşaretlenecek açık madde kalmadı','No open checklist items left'))}</ul>`}</div>
  <div class="card"><h3>${L('Güçlü ve zayıf yönler','Strengths and weaknesses')}</h3><div class="grid" style="margin-top:8px">
   <ul class="notes">${(str.length?str:[L('Henüz öne çıkan güçlü yön yok','No standout strength yet')]).map(s=>li('t-good',s)).join('')}</ul>
   <ul class="notes">${(weak.length?weak:[L('Belirgin zayıf yön yok','No clear weakness')]).map(s=>li(weak.length?'t-bad':'',s)).join('')}</ul></div></div>`;
  const rp=$('#reportPre');if(rp.parentElement.open)rp.textContent=reportText(R);
}
function outCompare(){
  scFix(S.scenarios);const sc=S.scenarios,best=sc.length?Math.max(...sc.map(s=>s.sum.overall)):0;
  $('#snapHint').textContent=L(`${sc.length}/${MAXSC} kayıt`,Tx`${sc.length}/${MAXSC} saved`);
  $('#out-compare').innerHTML=sc.length?`<div class="card"><div class="tbl"><table class="cmp"><thead><tr><th>${L('Tasarım','Design')}</th><th>${L('İrtifa','Altitude')}</th><th>${L('Eğim','Incl.')}</th><th>${L('Genel','Overall')}</th><th>${L('Sürd.','Sust.')}</th><th>${L('Finans','Finance')}</th><th>${L('Mevzuat','Compl.')}</th><th>${L('Dayan.','Resil.')}</th><th>NPV</th><th>IRR</th><th><span class="sr">${L('İşlem','Action')}</span></th></tr></thead><tbody>
   ${sc.map((s,i)=>`<tr><td><b>${esc(s.name)}</b>${s.sum.overall===best&&sc.length>1?` <span class="tag req">${L('en iyi','best')}</span>`:''}<br><span class="muted small">${esc(L(TYPES[s.type]?.tr,TYPES[s.type]?.en))} · ${esc(s.ts)}</span></td><td class="n">${s.sum.alt} km</td><td class="n">${fmt(s.sum.inc,1)}°</td><td class="n"><b>${fmt(s.sum.overall,1)}</b></td><td class="n">${fmt(s.sum.sus,0)}</td><td class="n">${fmt(s.sum.fin,0)}</td><td class="n">${fmt(s.sum.reg,0)}</td><td class="n">${fmt(s.sum.res,0)}</td><td class="n">${M(s.sum.npv)}</td><td class="n">${s.sum.irr==null?'–':pct(fmt(s.sum.irr*100,0))}</td><td class="acts2"><button class="btn sm" data-load="${i}">${L('Yükle','Load')}</button> <button class="btn sm" data-del="${i}" aria-label="${esc(L(`Sil: ${s.name}`,Tx`Delete: ${s.name}`))}">${L('Sil','Delete')}</button></td></tr>`).join('')}</tbody></table></div></div>${outDiff()}`
   :`<div class="card"><p class="muted">${L('Henüz kayıt yok. Örneğin aynı iş modelini 520 km ve 700 km için kaydedip finans ve risk farkını görün.','Nothing saved yet. For example, save the same model at 520 km and 700 km to see how finance and risk differ.')}</p></div>`;
}
// Metin raporunun tutarları, seçili para birimi ne olursa olsun USD'dir (Sonuçlar adımında da böyle yazar)
function reportText(R){const c=S.fin.cur;S.fin.cur='USD';try{return reportTxt(R)}finally{S.fin.cur=c}}
function reportTxt(R){
  const ln='='.repeat(64),sb='-'.repeat(64),o=R.o,b=R.fin.base,T=R.T,K=RISK(),V=VERD()[R.verdict],x=[];
  x.push(ln,L('LEO İŞ MODELİ FİZİBİLİTE RAPORU','LEO BUSINESS MODEL FEASIBILITY REPORT'),ln,
   `${L('Proje','Project')}: ${S.m.name||'-'}`,`${L('İş modeli','Business model')}: ${L(T.tr,T.en)}`,`${L('Tarih','Date')}: ${new Date().toLocaleString(dLoc())}`,'',
   `${L('GENEL SKOR','OVERALL SCORE')}: ${fmt(R.overall,1)}/100 - ${V[0]}`,V[1],...(R.gate.cap<100?[gateHead(R)+':',...gateWhy(R).map(x=>'   - '+x[0])]:[]),'',
   `  ${L('Sürdürülebilirlik','Sustainability')} (${pct(WEIGHTS.sus)}): ${fmt(R.sus.score,1)}`,`  ${L('Finans','Finance')} (${pct(WEIGHTS.fin)}): ${fmt(R.fin.score,1)}`,`  ${L('Mevzuat','Compliance')} (${pct(WEIGHTS.reg)}): ${fmt(R.reg.score,1)}`,`  ${L('Risk dayanıklılığı','Risk resilience')} (${pct(WEIGHTS.res)}): ${fmt(R.risk.res,1)}`,...capLine(R).map(([n,v])=>`  ${n}: ${v}`),'',
   sb,L('1. GÖREV VE YÖRÜNGE','1. MISSION AND ORBIT'),sb,
   `${L('İrtifa','Altitude')}: ${altS(R)} km (${L('önerilen','recommended')} ${T.r[0]}-${T.r[1]} km)`,`${L('Eğim','Inclination')}: ${nf(R.inc)}°${o.isSSO?L(' (güneş eşzamanlı)',' (sun-synchronous)'):''}`,
   `${L('Uydu','Satellites')}: ${fmt(R.count,0)} x ${fmt(R.mass,0)} kg, ${L('tasarım ömrü','design life')} ${R.life} ${L('yıl','yrs')}${S.m.crewed?L(', mürettebatlı',', crewed'):''}`,
   `${L('Periyot','Period')}: ${fmt(o.period,1)} ${L('dk','min')} | ${L('Hız','Velocity')}: ${fmt(o.v,2)} km/s | ${L('Tur/gün','Revs/day')}: ${fmt(o.revs,2)}`,
   `${L('En uzun gölge','Max eclipse')}: ${fmt(eclM(R),1)} ${L('dk','min')} | ${L('Kapsama yarıçapı','Coverage radius')}: ${fmt(o.cov,0)} km`,
   `${L('Doğal yörünge ömrü','Natural orbit lifetime')}: ~${fmtLife(o.decay)} | ${L('İrtifa koruma','Station-keeping')}: ~${fmt(o.dvKeep,0)} m/s/${L('yıl','yr')} | ${L('Yörüngeden çıkış','De-orbit')} dv: ~${fmt(o.dvDeorbit,0)} m/s`,'',
   sb,L('2. SÜRDÜRÜLEBİLİRLİK','2. SUSTAINABILITY'),sb);
  const G=GRP(),SL=susLabels(),tc=taxCols(R).map(c=>[...c,Math.max(13,c[0].length)]);
  R.sus.groups.forEach(([k,arr,max])=>{x.push(`${G[k]}: ${fmt(arr.reduce((a,c)=>a+c[1],0),1)}/${max}`);arr.forEach(([i,g,m])=>x.push(`   ${g>=m?'[x]':g>0?'[~]':'[ ]'} ${L(SL[i][0],SL[i][1])}: ${fmt(g,1)}/${m}`))});
  x.push('',sb,L('3. FİNANS (milyon USD)','3. FINANCE (million USD)'),sb,
   `${L('Toplam yatırım','Total investment')}: ${fmt(b.capex,1)} | ${L('Yıllık gelir (tam kapasite)','Annual revenue (full capacity)')}: ${fmt(b.rev0,1)} | ${L('Yıllık gider','Annual cost')}: ${fmt(b.cost,1)}`,
   `NPV (${pct(S.fin.discount)}): ${fmt(b.npv,1)} | IRR: ${b.irr==null?'-':pct(fmt(b.irr*100,1))} | ${L('Geri dönüş','Payback')}: ${b.payback==null?L('ufuk içinde yok','none within horizon'):fmt(b.payback,1)+L(' yıl',' yrs')} | ROI (${b.H} ${L('yıl','yr')}): ${b.roi==null?'-':pct(fmt(b.roi,0))}`,
   `${L('Kötümser NPV','Pessimistic NPV')}: ${fmt(R.fin.pess.npv,1)} | ${L('İyimser NPV','Optimistic NPV')}: ${fmt(R.fin.opt.npv,1)}`,
   `${L('Duyarlılık, NPV değişimi (kötü / iyi yön)','Sensitivity, change in NPV (adverse / favourable)')}: ${R.fin.sens.map(e=>`${SENSN()[e.k]}: ${sensV(e)}`).join(' | ')}`,'',
   `${L('Yıl','Year')}   ${L('Gelir','Revenue').padStart(9)} ${L('Gider','Cost').padStart(9)} ${tc.map(c=>c[0].padStart(c[2])+' ').join('')}${L('Net','Net').padStart(9)} ${L('Kümülatif','Cumul.').padStart(10)}`);
  b.all.forEach(r=>x.push(`${String(r.y).padStart(3)}   ${fmt(r.rev,1).padStart(9)} ${fmt(r.cost,1).padStart(9)} ${tc.map(c=>fmt(c[1](r),1).padStart(c[2])+' ').join('')}${fmt(r.net,1).padStart(9)} ${fmt(r.cum,1).padStart(10)}`));
  x.push('',sb,L('4. MEVZUAT','4. COMPLIANCE'),sb,`${L('Durum','Status')}: ${STAT()[R.reg.status][0]} (${L('zorunlu','mandatory')} ${R.reg.md}/${R.reg.man}, ${L('önerilen','recommended')} ${R.reg.rd}/${R.reg.rec})`);
  R.reg.items.forEach(i=>x.push(`   ${i.done?'[x]':'[ ]'} ${L(i.tr,i.en)}${i.m?L(' (zorunlu)',' (mandatory)'):''}`));
  x.push('',sb,L('5. RİSK','5. RISK'),sb,`${L('Ortalama risk','Average risk')}: ${fmt(R.risk.avg,0)}/100`);
  [...R.risk.list].sort((a,c)=>c.s-a.s).forEach(r=>x.push(`   ${fmt(r.s,0).padStart(3)}  ${LVL()[r.l].padEnd(8)} ${K[r.k][0]}`,`        ${K[r.k][1](R)}`,`        ${L('Önlem','Mitigation')}: ${K[r.k][2](R)}`));
  if(R.near.length)x.push('',TLE?L('±50 km içindeki en yakın nesneler (takip verisi)','Nearest objects within ±50 km (tracking data)'):L('±50 km içindeki referans nesneler','Reference objects within ±50 km')+': '+R.near.map(c=>`${c.n} (${fmt(c.alt,0)} km)`).join(', '));
  const A=(R.acts||actions(S,R)).slice(0,8);
  x.push('',sb,L('6. ÖNCELİKLİ ADIMLAR','6. PRIORITY ACTIONS'),sb);
  if(R.flags.length)R.flags.forEach(f=>x.push(' ! '+L(f.tr,f.en)));
  A.forEach((a,i)=>x.push(`${i+1}. ${L(a.tr,a.en)} (+${fmt(a.g,1)})`));
  x.push(...reportExtra(R));
  x.push('',ln,L('Not: Yörünge ömrü, nesne yoğunluğu ve risk değerleri eğitim amaçlı yaklaşık modellerdir; mühendislik kararı için görev analizi yazılımı ve güncel takip verisi kullanın.','Note: orbit lifetime, object density and risk values are approximate, educational models; use mission-analysis software and current tracking data for engineering decisions.'),ln);
  return x.join('\n');
}
function outEng(R){
  const E=R.eng,c=E.con,l=E.link,p=E.pow,pr=E.prop;
  const need=L(`Küresel süreklilik için yaklaşık ${c.reqTotal} uydu gerekir (${c.reqP} düzlem × ${c.reqS}).`,Tx`Global continuity takes about ${c.reqTotal} satellites (${c.reqP} planes × ${c.reqS}).`);
  const cn=R.count<2?li('',L('Tek uydu: kapsama aralıklıdır','Single satellite: coverage is intermittent'),need)
   :c.cont?li('t-good',L('Kesintisiz kapsama sağlanıyor','Continuous coverage achieved'),L(`±${fmt(R.o.maxLat,0)}° enlem bandında her an en az bir uydu görünür.`,Tx`At least one satellite is always in view within ±${fmt(R.o.maxLat,0)}° latitude.`))
   :c.est?li('t-warn',L('Kesintisizlik olası, doğrulanmalı','Continuity is likely but unconfirmed'),contTxt(c))
   :c.pneed==null?li('t-warn',L('Kapsama kesintili: düzlem içi boşluk var','Coverage has gaps within each plane'),L(`Düzlem başına en az ${c.sppF} uydu var; kesintisiz şerit için en az ${c.smin} gerekir. `,Tx`At least ${c.sppF} satellites per plane; a continuous street needs at least ${c.smin}. `)+need)
   :li('t-warn',L('Kapsama kesintili: düzlemler arası boşluk var','Coverage has gaps between planes'),L(`${c.planes} düzlem var; bu dizilimde ${c.pneed} gerekir.`,Tx`${c.planes} planes; this layout needs ${c.pneed}.`));
  const mr=l&&rateCap(l.maxRate,l.band),ur=l&&rateCap(l.rate,l.band); // bant sınırı yalnızca gösterimdir
  const bud=l?`<div class="tbl"><table><tbody>
    ${trow('EIRP',fmt(l.eirp,1)+' dBW')}${trow(L(`Eğik menzil (${E.elev}° yükseklikte)`,Tx`Slant range (at ${E.elev}° elevation)`),fmt(l.d,0)+' km')}${trow(L(`Serbest uzay kaybı (${nf(l.f)} GHz)`,Tx`Free-space path loss (${nf(l.f)} GHz)`),'−'+fmt(l.fspl,1)+' dB')}${trow(L('Atmosfer, yağmur ve yöneltme kaybı','Atmosphere, rain and pointing loss'),'−'+fmt(l.atm+1,1)+' dB')}${trow('C/N₀',fmt(l.cn0,1)+' dBHz')}${trow(L(`Eb/N₀ (${fmt(l.rate,l.rate<1?3:0)} Mbps)`,Tx`Eb/N₀ (${fmt(l.rate,l.rate<1?3:0)} Mbps)`),fmt(l.ebn0,1)+' dB')}
    <tr><td><b>${L('Marj (gerekli 4,5 dB)','Margin (4.5 dB required)')}</b></td><td class="n"><b>${fmt(l.margin,1)} dB</b> <span class="pill ${l.margin>=3?'t-good':l.margin>=0?'t-warn':'t-bad'}">${l.margin>=3?L('yeterli','healthy'):l.margin>=0?L('sınırda','thin'):L('kapanmıyor','no link')}</span></td></tr>
    ${trow(mr.lim?L('3 dB marjla en yüksek hız (bant genişliğiyle sınırlı)','Highest rate with 3 dB margin (limited by bandwidth)'):L('3 dB marjla en yüksek hız','Highest rate with 3 dB margin'),fmt(mr.v,mr.v<10?1:0)+' Mbps')}${trow(L('Günlük indirilebilir veri (uydu başına)','Daily downlink volume (per satellite)'),fmt(l.gb,1)+' GB')}</tbody></table></div>${mr.lim||ur.lim?`<p class="muted small">${mr.lim?L(`Güç bütçesi 3 dB marjla ${fmt(l.maxRate,0)} Mbps’e izin verir. Ancak ${l.band} bandında bir uyduya ayrılabilen genişlik tipik olarak ${nf(mr.B)} MHz kadardır ve en verimli kiplemede bile hertz başına en çok ${SPE} bit taşınır; bu yüzden ${fmt(mr.c,0)} Mbps gösterilir. Bu bir varsayımdır, lisansınız daha geniş ya da dar olabilir.`,Tx`The power budget allows ${fmt(l.maxRate,0)} Mbps with a 3 dB margin. But a satellite in the ${l.band} band typically gets about ${nf(mr.B)} MHz, and even the most efficient modulation carries at most ${SPE} bits per hertz, so ${fmt(mr.c,0)} Mbps is shown. This is an assumption: your licence may be wider or narrower.`)+' ':''}${ur.lim?L(`Girdiğiniz ${fmt(l.rate,0)} Mbps veri hızı bu varsayımla ${l.band} bandına sığmaz (en çok ${fmt(ur.c,0)} Mbps). Günlük veri yine girdiğiniz hızla hesaplanır.`,Tx`The ${fmt(l.rate,0)} Mbps data rate you entered does not fit the ${l.band} band under this assumption (${fmt(ur.c,0)} Mbps at most). The daily volume still uses the rate you entered.`):''}</p>`:''}`
   :`<ul class="notes">${li('t-warn',L('Frekans bandı seçilmedi','No frequency band chosen'),L('Bağlantı bütçesi için Mevzuat adımında bir bant seçin.','Choose a band in the Compliance step to get a link budget.'))}</ul>`;
  $('#out-engineering').innerHTML=gateCard(R)+`<div class="card"><h3>${L('Kapsama sonucu','Coverage result')}</h3><div class="kpis" style="margin-top:10px">
    ${kpi(L('Ayak izi yarıçapı','Footprint radius'),fmt(c.foot,0),'km')}${kpi(L('Düzlem × uydu','Planes × satellites'),c.planes+' × '+c.spp)}${kpi(L('Anlık kapsama','Instantaneous coverage'),fmt(c.cov*100,0),'%')}${kpi(L('Sürekli şerit için','For a continuous street'),c.smin,L('uydu/düzlem','sats/plane'))}</div>
    <ul class="notes">${cn}</ul><p class="muted small" style="margin-top:8px">${L('Anlık kapsama, uyduların eğim bandında rastgele dağıldığı varsayımıyla kaba bir tahmindir.','Instantaneous coverage is a rough estimate that assumes satellites are spread randomly over the inclination band.')}</p></div>
  <div class="card"><h3>${L('Yer istasyonu teması','Ground station contact')} · <span class="num">${fmt(E.contact,0)} ${L('dk/gün','min/day')}</span></h3>
    ${E.st.length?`<div class="tbl"><table><thead><tr><th>${L('İstasyon','Station')}</th><th>${L('Geçiş/gün','Passes/day')}</th><th>${L('Temas dk/gün','Contact min/day')}</th><th>${L('En uzun boşluk','Longest gap')}</th></tr></thead><tbody>${E.st.map(s=>`<tr><td>${esc(s.n)}</td><td class="n">${s.passes?fmt(s.passes,1):'–'}</td><td class="n">${s.passes?fmt(s.min,0):L('görünmüyor','not visible')}</td><td class="n">${s.passes?fmt(s.gap,1)+L(' sa',' h'):'–'}</td></tr>`).join('')}</tbody></table></div>`:`<p class="muted">${L('İstasyon seçin.','Select a station.')}</p>`}${E.over>.5?`<p class="muted small">${L(`Yakın istasyonlar uyduyu aynı anda gördüğünde süre toplamda bir kez sayılır (örtüşme ${fmt(E.over,0)} dk/gün).`,Tx`When nearby stations see the satellite at the same time, the total counts it once (overlap ${fmt(E.over,0)} min/day).`)}</p>`:''}</div>
  <div class="card"><h3>${L('Bağlantı bütçesi','Link budget')}</h3>${bud}</div>
  <div class="card"><h3>${L('Güç bütçesi','Power budget')}</h3><div class="kpis" style="margin-top:10px">
    ${kpi(L('Panel gücü (ömür sonu)','Array power (end of life)'),fmt(p.psa,0),'W')}${kpi(L('Panel alanı','Array area'),fmt(p.area,2),'m²')}${kpi(L('Batarya','Battery'),fmt(p.batt,0),'Wh')}${kpi(L('Şarj çevrimi','Charge cycles'),fmt(p.cycles/1000,1),L('bin','k'))}${kpi(L('Güç sistemi kütlesi','Power system mass'),fmt(p.battKg+p.arrKg,1),'kg · '+pct(fmt(p.frac*100,0)))}</div>
    <p class="muted small">${L(`Varsayımlar: ${fmt(p.Te,0)} dk gölge, %30 deşarj derinliği, yılda %2,5 hücre bozulması, 150 Wh/kg batarya, 2,8 kg/m² panel.`,Tx`Assumptions: ${fmt(p.Te,0)} min eclipse, 30% depth of discharge, 2.5% cell degradation a year, 150 Wh/kg battery, 2.8 kg/m² array.`)}</p></div>
  <div class="card"><h3>${L('Yakıt bütçesi','Propellant budget')}</h3><div class="kpis" style="margin-top:10px">
    ${kpi(L('Toplam Δv (%10 paylı)','Total Δv (10% margin)'),fmt(pr.dv,0),'m/s')}${kpi(L('Yakıt kütlesi','Propellant mass'),pr.m==null?'–':fmt(pr.m,1),'kg')}${kpi(L('Kütle oranı','Mass fraction'),pr.frac==null?'–':fmt(pr.frac*100,1),'%')}${kpi(L('Özgül itki','Specific impulse'),pr.isp||'–','s')}</div>
    <p class="muted small">${L(`İrtifa koruma ${fmt(pr.dvK,0)} m/s (${R.life} yıl), yörüngeden çıkış ${fmt(pr.dvD,0)} m/s, çarpışma önleme ${fmt(pr.dvC,0)} m/s${pr.dvR?`, çalışma yörüngesine çıkış ${fmt(pr.dvR,0)} m/s`:''}.`,Tx`Station-keeping ${fmt(pr.dvK,0)} m/s (${R.life} yr), de-orbit ${fmt(pr.dvD,0)} m/s, collision avoidance ${fmt(pr.dvC,0)} m/s.`)}${pr.dvR&&S.lang!=='tr'?' '+Tx`Reaching the working orbit: ${fmt(pr.dvR,0)} m/s.`:''} ${pr.isp?'':L('İtki sistemi seçilmedi; bu Δv karşılanamaz.','No propulsion selected; this Δv cannot be delivered.')}</p></div>`;
  const ph=$('#planesHint');if(ph)ph.textContent=L(`Uydular (${fmt(R.count,0)}) düzlemlere eşit dağıtılır.`,Tx`Satellites (${fmt(R.count,0)}) are spread evenly across planes.`);
  const lb=$('#linkBand');if(lb)lb.textContent=l?L(`Bant: ${BANDS[l.band].n}. Mevzuat adımından değiştirilir.`,Tx`Band: ${BANDS[l.band].n}. Change it in the Compliance step.`):L('Bant seçilmedi. Mevzuat adımından seçin.','No band chosen. Pick one in the Compliance step.');
}
function outPlan(R){
  const P=R.plan,N={permit:L('Lisans ve izinler','Licences and permits'),dev:L('Geliştirme ve üretim','Development and build'),launch:L('Fırlatma ve devreye alma','Launch and commissioning'),ops:L('Operasyon','Operations'),disp:L('Yörüngeden çıkış','Disposal')};
  if(!P.ok){$('#out-plan').innerHTML=`<div class="card"><p class="muted">${L('Takvim için bir fırlatma ayı seçin.','Pick a launch month to see the schedule.')}</p></div>`;return}
  const span=P.t1-P.t0,pc=m=>(m-P.t0)/span*100,dt=m=>{const d=new Date(P.now.getFullYear(),P.now.getMonth()+m,1);return d.toLocaleDateString(dLoc(),{year:'numeric',month:'short'})};
  const y0=P.now.getFullYear()+Math.ceil((P.now.getMonth()+P.t0)/12),ticks=[],step=Math.max(1,Math.ceil(span/12/8));
  for(let y=y0;;y+=step){const m=(y-P.now.getFullYear())*12-P.now.getMonth();if(m>P.t1)break;if(m>=P.t0)ticks.push(`<em style="left:${pc(m)}%">${y}</em>`)}
  $('#out-plan').innerHTML=`<div class="card"><h3>${L('Yol haritası','Roadmap')}</h3><p class="lead">${L('Mevzuat adımındaki eksikler, tasarım ömrü ve yörüngeden çıkış planı takvime otomatik yansır.','Gaps from the Compliance step, the design life and the disposal plan feed the schedule automatically.')}</p>
   <div class="gantt"><span></span><div class="tr ax">${ticks.join('')}</div>${P.bars.map(([k,a,b])=>`<span>${N[k]}</span><div class="tr"><i class="g-${k}" style="left:${pc(Math.max(a,P.t0))}%;width:${Math.max(.6,pc(b)-pc(Math.max(a,P.t0)))}%"></i><u style="left:${pc(0)}%"></u></div><span></span><small class="muted">${b>a?`${dt(a)} – ${dt(b)} · ${b-a} ${L('ay','mo')}`:L('tamamlandı','complete')}</small>`).join('')}</div>
   <p class="muted small" style="margin-top:8px">${L('Dikey çizgi bugünü gösterir.','The vertical line marks today.')}</p>
   ${R.flags.some(f=>f.tab==='plan')?`<ul class="notes" style="margin-top:10px">${R.flags.filter(f=>f.tab==='plan').map(f=>li('t-'+f.t,L(f.tr,f.en))).join('')}</ul>`:''}</div>`;
}
function outFinX(R){
  const X=R.x,mc=X.mc,b=R.fin.base,W=640,H=110,bw=(W-40)/mc.hist.length,mx=Math.max(...mc.hist,1),xz=20+(0-mc.lo)/(mc.hi-mc.lo||1)*(W-40);
  const bars=mc.hist.map((n,i)=>{const mid=mc.lo+(i+.5)*mc.w,hh=n/mx*78;return `<rect x="${(20+i*bw+1).toFixed(1)}" y="${(84-hh).toFixed(1)}" width="${(bw-2).toFixed(1)}" height="${hh.toFixed(1)}" fill="var(--${mid>=0?'good':'bad'})" opacity=".75"/>`}).join('');
  $('#out-finance').insertAdjacentHTML('beforeend',`<div class="card"><h3>${L('Monte Carlo benzetimi','Monte Carlo simulation')}</h3><p class="lead">${L(`${fmt(mc.N,0)} deneme: gelir, yatırım, gider ve büyüme rastgele oynatılır; yatırım ortalama %8 aşar varsayılır. Fırlatma başarısızlığı (denemelerdeki payı %${fmt(mc.fail*100,0)}) bir yıl gecikme ve yeniden üretim maliyeti getirir.`,Tx`${fmt(mc.N,0)} trials: revenue, capex, costs and growth vary at random; capex is assumed to overrun by 8% on average. A launch failure (${fmt(mc.fail*100,0)}% of trials) costs a one-year delay and a rebuild.`)}</p>
    <div class="kpis">${kpi(L('NPV > 0 olasılığı','Probability NPV > 0'),`<span style="color:var(--${mc.prob>=.7?'good':mc.prob>=.4?'warn':'bad'})">${fmt(mc.prob*100,0)}</span>`,'%')}${kpi(L('P10 (kötü durum)','P10 (downside)'),cm(mc.p10),cu())}${kpi(L('P50 (medyan)','P50 (median)'),cm(mc.p50),cu())}${kpi(L('P90 (iyi durum)','P90 (upside)'),cm(mc.p90),cu())}</div>
    <div class="rulerbox" tabindex="0"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${L('NPV dağılımı','NPV distribution')}">${bars}<line x1="20" x2="${W-20}" y1="84" y2="84" stroke="var(--muted)"/>${xz>20&&xz<W-20?`<line x1="${xz}" x2="${xz}" y1="4" y2="88" stroke="var(--ink)"/><text x="${xz}" y="102" text-anchor="middle">0</text>`:''}<text x="20" y="102">${cm(mc.lo,0)} ${cu()}</text><text x="${W-20}" y="102" text-anchor="end">${cm(mc.hi,0)} ${cu()}</text></svg></div></div>
   <div class="card"><h3>${L('Birim ekonomisi','Unit economics')}</h3><div class="kpis" style="margin-top:10px">
    ${kpi(L('Başabaş yıllık gelir','Break-even annual revenue'),X.be==null?'–':cm(X.be),cu()+L('/yıl','/yr'))}${kpi(L('Mevcut gelir / başabaş','Current revenue / break-even'),X.be?fmt(b.rev0/X.be,2):'–','×')}${kpi(L('Uydu başına yatırım','Investment per satellite'),cm(b.capex/R.count,2),cu())}${kpi(L('Yörüngedeki kg başına','Per kg in orbit'),cm(b.capex*1e3/(R.count*R.mass),0),L('bin ','k')+CUR().s)}${kpi(L('Uydu başına yıllık gelir','Annual revenue per satellite'),cm(b.rev0/R.count,2),cu())}</div>
    <p class="muted small">${L('Başabaş gelir: seçilen iskonto oranında NPV’yi sıfırlayan tam kapasite yıllık gelir.','Break-even revenue: the full-capacity annual revenue that brings NPV to zero at the chosen discount rate.')}</p></div>`);
}
function outMissionX(R){
  const X=R.x,W=640,ys=X.scan.map(s=>s[1]),lo=Math.min(...ys)-2,hi=Math.max(...ys)+2,x=h=>20+(h-200)/1300*(W-40),y=v=>86-(v-lo)/(hi-lo)*72,T=R.T,cur=clamp(R.h,200,1500);
  let t='';for(let h=200;h<=1400;h+=200)t+=`<text x="${x(h)}" y="102" text-anchor="middle">${h}</text>`;
  const better=X.best[0]!==R.h;
  $('#out-mission').insertAdjacentHTML('beforeend',`<div class="card"><h3>${L('İrtifa taraması','Altitude scan')}</h3><p class="lead">${S.fin.altc?L('Diğer tüm girdiler sabitken genel skorun irtifayla değişimi. Fırlatma maliyeti ve gelir de irtifayla değişir.','How the overall score moves with altitude, all else fixed. Launch cost and revenue change with altitude too.'):L('Diğer tüm girdiler sabitken genel skorun irtifayla değişimi. Finans irtifadan bağımsız olduğu için fark sürdürülebilirlik ve riskten gelir.','How the overall score moves with altitude, all else fixed. Finance does not depend on altitude, so the difference comes from sustainability and risk.')}</p>
   <div class="rulerbox" tabindex="0"><svg viewBox="0 0 ${W} 108" role="img" aria-label="${L('Skor–irtifa eğrisi','Score versus altitude')}"><rect x="${x(Math.max(200,T.r[0]))}" y="10" width="${x(Math.min(1500,T.r[1]))-x(Math.max(200,T.r[0]))}" height="78" fill="var(--teal)" opacity=".13"/>
    <polyline points="${X.scan.map(s=>x(s[0]).toFixed(1)+','+y(s[1]).toFixed(1)).join(' ')}" fill="none" stroke="var(--ink)" stroke-width="1.8"/><line x1="20" x2="${W-20}" y1="88" y2="88" stroke="var(--muted)"/>${t}
    <text x="1" y="${y(hi-2)+4}">${fmt(hi-2,0)}</text><text x="1" y="${y(lo+2)+4}">${fmt(lo+2,0)}</text>
    ${better?`<circle cx="${x(X.best[0])}" cy="${y(X.best[1])}" r="5" fill="none" stroke="var(--good)" stroke-width="2"/>`:''}<circle cx="${x(cur)}" cy="${y(R.overall)}" r="4.5" fill="var(--accent)"/></svg></div>
   <div class="row" style="margin-top:8px">${better?`<button class="btn sm" id="btnBestAlt">${L(`${X.best[0]} km’yi uygula (+${fmt(X.best[1]-R.overall,1)} puan)`,Tx`Apply ${X.best[0]} km (+${fmt(X.best[1]-R.overall,1)} pts)`)}</button><span class="muted small">${L('Önerilen aralıktaki en yüksek skor.','Highest score inside the recommended band.')}</span>`:`<span class="muted small">${L('Seçtiğiniz irtifa, önerilen aralıktaki en iyi skora sahip.','Your altitude already has the best score inside the recommended band.')}</span>`}</div></div>`);
}
function reportExtra(R){
  const E=R.eng,X=R.x,P=R.plan,sb='-'.repeat(64),x=[],c=E.con;
  x.push('',sb,L('7. MÜHENDİSLİK','7. ENGINEERING'),sb,
   `${L('Takımuydu','Constellation')}: ${c.planes} x ${c.spp}, ${L('anlık kapsama','instantaneous coverage')} ~${pct(fmt(c.cov*100,0))}, ${c.cont?L('kesintisiz','continuous'):c.est?L('kesintisizlik doğrulanmalı','continuity unconfirmed'):L('kesintili','with gaps')} (${L('küresel süreklilik için','global continuity needs')} ~${c.reqTotal})`,
   `${L('Yer istasyonu teması','Ground contact')}: ${fmt(E.contact,0)} ${L('dk/gün','min/day')} (${E.st.map(s=>s.n).join(', ')||'-'})`,
   E.link?`${L('Bağlantı','Link')}: ${BANDS[E.link.band].n}, ${fmt(E.link.rate,E.link.rate<1?3:0)} Mbps, ${L('marj','margin')} ${fmt(E.link.margin,1)} dB, ${fmt(E.link.gb,1)} GB/${L('gün','day')}`:L('Bağlantı: bant seçilmedi','Link: no band chosen'),
   `${L('Güç','Power')}: ${fmt(E.pow.P,0)} W -> ${L('panel','array')} ${fmt(E.pow.area,2)} m2, ${L('batarya','battery')} ${fmt(E.pow.batt,0)} Wh`,
   `${L('Yakıt','Propellant')}: dv ${fmt(E.prop.dv,0)} m/s, ${E.prop.m==null?L('itki yok','no propulsion'):fmt(E.prop.m,1)+' kg ('+pct(fmt(E.prop.frac*100,1))+')'}`,
   '',sb,L('8. BELİRSİZLİK VE BİRİM EKONOMİSİ','8. UNCERTAINTY AND UNIT ECONOMICS'),sb,
   `Monte Carlo (${X.mc.N}): P(NPV>0) ${pct(fmt(X.mc.prob*100,0))} | P10 ${fmt(X.mc.p10,1)} | P50 ${fmt(X.mc.p50,1)} | P90 ${fmt(X.mc.p90,1)} M$`,
   `${L('Başabaş yıllık gelir','Break-even annual revenue')}: ${X.be==null?'-':fmt(X.be,1)+' M$'} | ${L('Uydu başına yatırım','Investment per satellite')}: ${fmt(R.fin.base.capex/R.count,2)} M$`);
  if(P.ok){x.push('',sb,L('9. TAKVİM','9. SCHEDULE'),sb,`${L('Fırlatma','Launch')}: ${S.plan.launch} (${P.toL} ${L('ay sonra','months away')}), ${L('geliştirme','development')} ${P.dev} ${L('ay','mo')}, ${L('kalan izinler','remaining permits')} ${R.reg.months} ${L('ay','mo')}`)}
  const cv=CANVAS().filter(([k])=>(S.plan.canvas[k]||'').trim());
  if(cv.length){x.push('',sb,L('10. İŞ MODELİ TUVALİ','10. BUSINESS MODEL CANVAS'),sb);cv.forEach(([k,l])=>x.push(l+':','   '+S.plan.canvas[k].trim().replace(/\n/g,'\n   ')))}
  const more=(h,b)=>{const t=textBlocks(b);if(t.length)x.push('',sb,h,sb,...(t[0]===''?t.slice(1):t))};
  more(L('11. PAZAR VE YATIRIM TURLARI','11. MARKET AND FUNDING ROUNDS'),[...mktBlocks(R),...fundBlocks(R)]);more(L('12. GÖRÜNTÜLEME PLANI','12. IMAGING PLAN'),imgBlocks(R));
  more(L("13. RİSK LİSTESİ","13. RISK REGISTER"),regBlocks(R));more(L('14. TÜM GİRDİLER','14. ALL INPUTS'),inputRows(R).map(([g,rows])=>[{t:'h',x:g},{t:'kpis',items:rows}]).flat());
  more(L('15. EK BÜTÇELER VE BELİRSİZLİK','15. FURTHER BUDGETS AND UNCERTAINTY'),[...engSecs(R),...susMore(R),secRules(R),secFin(R),secUnc(R)].filter(Boolean).flatMap(secRep));
  if((S.plan.notes||'').trim())x.push('',sb,L('NOTLAR','NOTES'),sb,S.plan.notes.trim());
  return x;
}
function canvasDraft(){
  const c=S.plan.canvas,f=S.fin,R=LAST,put=(k,v)=>{if(!(c[k]||'').trim())c[k]=v};
  const rv=[[L('Ana hizmet','Core service'),f.primary],[L('Yan hizmetler','Secondary services'),f.secondary],[L('Kamu sözleşmeleri','Government contracts'),f.gov],[L('Veri ve lisans','Data and licensing'),f.data],[L('Ortaklıklar','Partnerships'),f.partner]].filter(a=>nz(a[1])>0);
  put('rev',rv.map(a=>`${a[0]}: ${fmt(a[1],1)} M$/${L('yıl','yr')}`).join('\n'));
  put('cost',[`${L('Fırlatma','Launch')}: ${fmt(nz(f.launch),1)} M$`,`${L('Geliştirme','Development')}: ${fmt(nz(f.dev),1)} M$`,`${L('Yer segmenti','Ground segment')}: ${fmt(nz(f.ground),1)} M$`,`${L('Yıllık işletme','Annual running cost')}: ${fmt(nz(f.opex)+nz(f.ins),1)} M$`].join('\n'));
  put('res',L(`${fmt(R.count,0)} uydu (${fmt(R.mass,0)} kg), ${altS(R)} km / ${nf(R.inc)}° yörünge\nYer istasyonları: ${R.eng.st.map(s=>s.n).join(', ')||'-'}\nSpektrum hakkı: ${S.reg.band||'-'} bandı`,Tx`${fmt(R.count,0)} satellites (${fmt(R.mass,0)} kg), ${altS(R)} km / ${R.inc}° orbit\nGround stations: ${R.eng.st.map(s=>s.n).join(', ')||'-'}\nSpectrum rights: ${S.reg.band||'-'} band`));
  put('act',L('Uydu tasarımı ve üretimi\nFırlatma ve devreye alma\nUydu operasyonu ve çarpışma önleme\nVeri işleme ve müşteri teslimi','Satellite design and build\nLaunch and commissioning\nSatellite operations and collision avoidance\nData processing and customer delivery'));
  put('par',L('Fırlatma sağlayıcı\nYer istasyonu ağı işletmecisi\nSigortacı\nUlusal uzay otoritesi','Launch provider\nGround-network operator\nInsurer\nNational space authority'));
}
