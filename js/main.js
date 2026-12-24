'use strict';
/* Ana güncelleme döngüsü, olaylar ve açılış */
/* ============ main update ============ */
let LAST,plotT,rafU=0;
// Girdi olayları kare başına en çok bir kez güncelleme tetikler (kaydırıcı sürüklerken takılmayı önler).
function scheduleUpdate(){if(!rafU)rafU=requestAnimationFrame(()=>{rafU=0;update()})}
function update(){
  if(rafU){cancelAnimationFrame(rafU);rafU=0}
  const fa=document.activeElement,fs=focusSel(fa);
  stSync();mktSync(S);const R=LAST=compute(S);if(TLE)tleApply(R);R.eng=engCalc(S,R);R.plan=planCalc(S,R);R.x=extras(S,R);R.acts=actions(S,R);
  // score bar
  const tn=tone(R.overall);$('#ring').className='ring '+tn;$('#ringArc').setAttribute('stroke-dashoffset',157*(1-R.overall/100));countTo($('#ringVal'),R.overall);
  $('#verdict').textContent=VERD()[R.verdict][0]+(capOn(R)?' · '+L(`sınır ${R.gate.cap}`,Tx`limited to ${R.gate.cap}`):'');$('#verdict').title=capOn(R)?gateWhy(R).map(x=>x[0]).join('; '):'';
  const SB=[['sustainability',L('Sürdürülebilirlik','Sustainability'),R.sus.score],['finance',L('Finans','Finance'),R.fin.score],['compliance',L('Mevzuat','Compliance'),R.reg.score],['risk',L('Risk dayanıklılığı','Risk resilience'),R.risk.res]];
  if($('#subs').children.length!==SB.length)$('#subs').innerHTML=SB.map(([t])=>`<button class="sub" data-go="${t}"><span><small></small><b></b></span><div class="bar"><i style="width:0"></i></div></button>`).join('');
  SB.forEach(([,n,v],i)=>{const e=$('#subs').children[i];e.className='sub '+tone(v);e.querySelector('small').textContent=n;e.querySelector('b').textContent=fmt(v,0);e.querySelector('.bar i').style.width=clamp(v,0,100)+'%'}); // öğeler korunur ki çubuklar yumuşak kaysın

  const o=R.o;
  $('#facts').innerHTML=[...(R.ell?[[L('Yerberi – yeröte','Perigee – apogee'),altS(R)+' km'],[L('Dış merkezlik','Eccentricity'),fmt(o.e,4)]]:[]),[L('Periyot','Orbital period'),fmt(o.period,1)+L(' dk',' min')],[L('Hız','Velocity'),(R.ell?fmt(o.vA,2)+'–'+fmt(o.vP,2):fmt(o.v,2))+' km/s'],[L('Tur / gün','Revs / day'),fmt(o.revs,2)],[L('En uzun gölge','Max eclipse'),fmt(o.eclMin,1)+L(' dk',' min')],[L('Kapsama yarıçapı','Coverage radius'),fmt(o.cov,0)+' km'],[L('Enlem kapsaması','Latitude reach'),'±'+fmt(o.maxLat,1)+'°'],[L('SSO eğimi','SSO inclination'),fmt(o.sso,2)+'°'],[L('Düğüm kayması','Nodal drift'),fmt(o.prec,2)+L('°/gün','°/day')],[L('Doğal ömür','Natural lifetime'),'~'+fmtLife(o.decay)],[L('Güneş akısı F10.7','Solar flux F10.7'),fmt(R.F,0)+' sfu'],[L('İrtifa koruma','Station-keeping'),'~'+fmt(o.dvKeep,0)+L(' m/s/yıl',' m/s/yr')],[L('Yörüngeden çıkış Δv','De-orbit Δv'),'~'+fmt(o.dvDeorbit,0)+' m/s'],[TDENS?L('Nesne yoğunluğu (TLE)','Object density (TLE)'):L('Nesne yoğunluğu','Object density'),fmt(R.density,0)+' / 100']].map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  $$('output[data-for]').forEach(e=>e.textContent=rngTxt(e.dataset.for,e.dataset.unit));
  const swi=$('#swInfo');if(swi)swi.textContent=swInfoText(S,R);
  TABS.forEach(t=>DIRTY.add(t));outConj(R);drawTab(S.tab,true);checkFields(); // karşılaşma hesabını küre ve raporlar da kullanır
  if(fs&&!fa.isConnected)($(fs)||$('#btnSnap'))?.focus({preventScroll:true});
  flashChanges();clearTimeout(plotT);plotT=setTimeout(()=>{if(GL.ready)globeSync(R);else if(GL.failed)plotOrbit(R)},GL.ready?60:0);
  scrollFocus();persist();
}
// Yalnızca açık olan adımın sonuçları çizilir; öbürleri açılınca çizilir (yavaş telefonlarda yazarken takılmayı önler)
const DIRTY=new Set(),DRAW={mission:R=>{outMission(R);outMissionX(R)},engineering:(R,soon)=>{outEng(R);outEngX(R);outMap(R);const g=$('#out-engineering>.gate');if(g)g.parentElement.prepend(g);outSky();soon?engSoon():engLate()},sustainability:R=>outSus(R),
  finance:R=>{outFin(R);outFinX(R);outFinY(R);outGoal();outLaunch(R);outMarket(R);outFund(R)},compliance:R=>outReg(R),risk:R=>{outRisk(R);tleInfo(R);outUnc(R);outSoc();outAvoid(R);outDecay();outEvents();outKess();outRiskReg(R);outStorm();if(AN.dirty)outAnalysis()},plan:R=>outPlan(R),results:R=>{outResults(R);outScan()},compare:()=>{outCompare();outWeights()}};
const openBack=()=>{if(OPEN.size)$$('.panel details:not([open])').forEach(d=>{if(OPEN.has(dKey(d)))d.open=true})};
function drawTab(t,soon){if(!LAST||!DIRTY.delete(t))return false;DRAW[t](LAST,soon);openBack();return true}
/* Geçiş, görüntüleme ve afet kartları günlerce yörünge hesaplar (~150 ms). Yazarken her tuşta değil, 180 ms durunca yenilenir;
   adım açılınca ve dil değişince hemen çizilir. */
let engT=0,engL='';
function engLate(){clearTimeout(engT);engL=S.lang;outPasses();outImaging();outQuake()}
function engSoon(){if(engL!==S.lang)return engLate();clearTimeout(engT);engT=setTimeout(()=>{if(S.tab!=='engineering')return DIRTY.add('engineering');const a=document.activeElement,s=focusSel(a);engLate();openBack();if(s&&!a.isConnected)$(s)?.focus({preventScroll:true});flashChanges()},180)}
// Yana kayan tablo ve cetveller klavyeyle de kaydırılabilsin (yalnızca taşanlar sekme sırasına girer)
let sfT=0;function scrollFocus(){sfT=sfT||setTimeout(()=>{sfT=0;$$('.panel.on .tbl,.panel.on .rulerbox').forEach(e=>e.scrollWidth>e.clientWidth+1?e.tabIndex=0:e.removeAttribute('tabindex'))},300)}
addEventListener('resize',scrollFocus);$$('.panel').forEach(e=>new MutationObserver(scrollFocus).observe(e,{childList:true,subtree:true}));document.addEventListener('toggle',scrollFocus,true);
// Sayı kutularının altındaki uyarı: okunamayan, boş ya da sınır dışı değer
function checkFields(){$$('.fld input[type=number][data-k]').forEach(el=>{const k=el.dataset.k,e=document.getElementById(el.id+'-err');if(!e)return;
  if(k!=='m.alt'&&k!=='m.inc'){const v=el.validity,money=k.startsWith('fin.')&&!k.startsWith('fin.fx.')&&k!=='fin.ppk';
    e.textContent=v.badInput?L('Geçerli bir sayı girin.','Enter a valid number.'):v.rangeUnderflow?L(`En az ${el.min} olmalı; hesapta ${el.min} kullanıldı.`,Tx`Must be at least ${el.min}; ${el.min} was used.`):v.rangeOverflow?L(`En çok ${el.max} olmalı; hesapta ${el.max} kullanıldı.`,Tx`Must be at most ${el.max}; ${el.max} was used.`)
      :el.value===''&&!el.disabled&&!money&&/^(m|eng|plan|fin)\./.test(k)?L('Boş bırakıldı; hesapta varsayılan ya da 0 kullanılır.','Left empty; a default or 0 is used.'):''}
  el.setAttribute('aria-invalid',!!e.textContent);if(e.textContent&&el.closest('.card.fold'))foldOpen(el)})}
// Panel yeniden çizilince kaybolan açık/kapalı durumu ve klavye odağı geri getirilir
const OPEN=new Set(),dKey=d=>(d.closest('.panel')?.id||'')+'|'+(d.dataset.d||d.querySelector('summary')?.textContent||'');
document.addEventListener('toggle',e=>{const d=e.target;if(d.tagName==='DETAILS'&&d.isConnected){d.open?OPEN.add(dKey(d)):OPEN.delete(dKey(d));if(d.open&&LAST&&d.contains($('#reportPre')))$('#reportPre').textContent=reportText(LAST)}},true);
const focusSel=a=>{if(!a||a===document.body)return null;if(a.id)return '#'+CSS.escape(a.id);for(const k of ['go','load','del','nb'])if(a.dataset?.[k]!=null){const s=a.dataset[k]?`[data-${k}="${a.dataset[k]}"]`:`[data-${k}]`,b=a.closest('[id]');return (b?'#'+b.id+' ':'')+s}return null};
const langOpts=()=>Object.entries(LANGS).map(([k,[n]])=>`<option value="${k}" lang="${k}" ${k===S.lang?'selected':''}>${n}</option>`).join('');
// Seçilen dil tarayıcıda saklanır; kullanıcı değiştirmedikçe aynı kalır
async function setLang(l){
  try{await langLoad(l)}catch(e){$$('.lang').forEach(x=>x.value=S.lang);return toast(L('Dil dosyası yüklenemedi. Bağlantınızı kontrol edin.','The language file could not be loaded. Check your connection.'))}
  try{localStorage.setItem(LANGKEY,l);if(langUrl()){const u=new URL(location.href);u.searchParams.delete('lang');history.replaceState(null,'',u)}}catch(e){}
  swapView('lang',()=>{S.lang=l;orbitKey='';renderAll();if($('#welcome')?.open)welcomeOpen()})}
document.addEventListener('change',e=>{if(e.target.matches('.lang'))setLang(e.target.value)});
function applyStatic(){
  document.documentElement.lang=S.lang;
  $$('[data-tr]').forEach(e=>{e.dataset.en??=e.textContent;e.textContent=L(e.dataset.tr,e.dataset.en)});
  $('#langSel').innerHTML=langOpts();$('#langSel').setAttribute('aria-label',L('Dil','Language'));$('#btnHelp').title=L('Yardım','Help');$('#btnHelp').setAttribute('aria-label',L('Yardım','Help'));renderGloss();renderFaq();renderNews();histBtn();if(typeof rpRender==='function')rpRender();
  $('#shareUrl').setAttribute('aria-label',L('Paylaşım bağlantısı','Share link'));const fb=$('#btnFind'),ft=L('Sitede ara','Search the site')+' (Ctrl+K)';fb.title=ft;fb.setAttribute('aria-label',ft);
  // ?lang=… adresleri arama sonuçlarında kendi dilinde görünsün
  const mq=L(...WTXT.q),md=mq+' '+L(...WTXT.d);for(const [s,v] of [['name=description',md],['property="og:title"',mq],['property="og:description"',md]])$(`meta[${s}]`)?.setAttribute('content',v);
  document.title=L('Low Earth Orbit İ.M.T. · Uydu girişimleri için fizibilite aracı','Low Earth Orbit İ.M.T. · Feasibility tool for satellite ventures');
  $('#scorebar').setAttribute('aria-label',L('Skor özeti','Score summary'));stepNav();themeBtn();tabInk(true);const jb=$('#btnGlobeJump');if(jb)jb.textContent=jb.dataset.up?L('Yukarı ↑','Top ↑'):L('Küre ↓','Globe ↓');
}
// Tema: açık başlar, düğme koyuya çevirir; seçim tarayıcıda saklanır (ilk boyama öncesi atama index.html başında)
let THEME='light';try{if(localStorage.getItem('leo-theme')==='dark')THEME='dark'}catch(e){}
const themeName=()=>THEME==='dark'?L('Açık temaya geç','Switch to light theme'):L('Koyu temaya geç','Switch to dark theme');
function themeBtn(){const b=$('#btnTheme');if(b){b.textContent=THEME==='dark'?'☀':'☾';b.title=themeName();b.setAttribute('aria-label',themeName())}}
function setTheme(t){THEME=t;document.documentElement.dataset.theme=t;try{localStorage.setItem('leo-theme',t)}catch(e){}themeBtn()}
document.documentElement.dataset.theme=THEME;
const TABS=['mission','engineering','sustainability','finance','compliance','risk','plan','results','compare'];
// Panel sonunda önceki / sonraki adım düğmeleri (dil değişince yeniden yazılır)
function stepNav(){const nm=t=>$(`#tab-${t} span`)?.textContent||t;
  TABS.forEach((t,i)=>{const p=$('#p-'+t);if(!p)return;let d=p.querySelector(':scope>.stepnav');
    if(!d){d=document.createElement('nav');d.className='stepnav';p.appendChild(d)}d.setAttribute('aria-label',L('Adımlar','Steps'));const a=TABS[i-1],b=TABS[i+1];
    d.innerHTML=(a?`<button class="btn" data-go="${a}"><span aria-hidden="true">←</span> ${i}. ${esc(nm(a))}</button>`:'<span></span>')+(b?`<button class="btn pri" data-go="${b}">${i+2}. ${esc(nm(b))} <span aria-hidden="true">→</span></button>`:'')})}
// Dar ekranda yana kayan adım çubuğunda açık adımı ortaya getirir
function tabView(behavior){const tb=$(`#tab-${S.tab}`),nv=$('#tabs');if(tb&&nv&&nv.scrollWidth>nv.clientWidth)nv.scrollTo({left:tb.offsetLeft-nv.offsetLeft-(nv.clientWidth-tb.offsetWidth)/2,behavior})}
function showTab(t,fromHash){
  if(!TABS.includes(t))t='mission';const from=$('.panel.on')?.id.slice(2);S.tab=t;
  $$('.tab').forEach(b=>{const on=b.dataset.tab===t;b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1});
  $$('.panel').forEach(p=>p.classList.toggle('on',p.id==='p-'+t));
  // Açılışta ve yeniden çizimde çubuk sonraki karede ölçülür: sayfa çizilmeden önce bir kez fazladan yerleştirilmez
  const ink=()=>{tabView(fromHash?'auto':soft());tabInk()};if(fromHash)requestAnimationFrame(ink);else ink();if(from)panelEnter(from,t);
  if(!fromHash&&!SHARED){try{history.replaceState(null,'','#'+t)}catch(e){try{location.hash=t}catch(_){}}}
  const fresh=!!LAST&&DIRTY.has(t);if(fresh){drawTab(t);checkFields()}else if(t==='finance'&&LAST)plotFin(LAST);
  if(t==='risk'&&AN.dirty)outAnalysis();
  if(t==='risk'&&KES.dirty)outKess();
  if(t==='risk'&&SOC.dirty)outSoc();
  if(t==='risk'&&DEC.dirty)outDecay();
  if(t==='engineering'&&SKY.dirty!==false)outSky();
  if(t==='engineering'&&PASS.dirty)outPasses();
  if(t==='engineering'&&IMG.dirty)outImaging();
  if(t==='engineering')outQuake();if(t==='risk')outStorm();
  scrollFocus();persist();
}
// Kısa bildirim; act=[etiket, işlev] verilirse düğmeli ve daha uzun süre görünür.
let toastT;function toast(m,act){const t=$('#toast');t.textContent=m;if(act){const b=document.createElement('button');b.type='button';b.textContent=act[0];b.onclick=()=>{t.classList.remove('on');act[1]()};t.append(' ',b)}t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),act?9000:3200)}
// Projeyi toptan değiştiren işlemler: önceki durum saklanır, bildirimdeki düğmeyle geri gelir.
// Paylaşılan projeye bakarken ziyaretçinin kendi kaydı ve bağlantının kendisi de saklanır; yoksa geri alınca kaybolurdu.
function undoable(msg,f){const prev=clone(S),sh=SHARED;let own=null,url='';if(sh)try{own=localStorage.getItem(KEY);url=location.href}catch(e){}
  f();toast(msg,[L('Geri al','Undo'),()=>{const lang=S.lang;S=prev;S.lang=lang;SHARED=sh;if(sh){clearTimeout(saveT);saveT=0;try{own==null?localStorage.removeItem(KEY):localStorage.setItem(KEY,own);history.replaceState(null,'',url)}catch(e){}}renderAll();toast(L('Geri alındı.','Undone.'))}])}
function renderAll(){stSync();DIRTY.clear();shareBar();applyStatic();renderForms();showTab(S.tab,true);update()}

/* ============ events ============ */
function onInput(e){
  const el=e.target,k=el.dataset?.k;if(!k)return;
  let v;if(el.type==='checkbox')v=el.checked;else if(el.type==='number'||el.type==='range')v=el.value===''?null:+el.value;else v=el.value;
  if(el.type==='radio'&&!el.checked)return;
  // Kutudaki sınırın dışındaki sayı hesaba sınır değeriyle girer; irtifa ve eğimin kendi uyarısı var
  if(el.type==='number'&&v!=null&&k!=='m.alt'&&k!=='m.inc'){if(el.min!==''&&v<+el.min)v=+el.min;if(el.max!==''&&v>+el.max)v=+el.max}
  histIn(el,k);setP(k,v);if(k.startsWith('fin.fx.'))S.fin.fxDate='';S.example=false;
  if(k==='fin.altc'&&v)S.fin.altRef=Math.round(LAST.h); // maliyetler şu anki irtifa için girilmiş sayılır
  if(k==='fin.cntc'&&v)S.fin.cntRef=LAST.count;
  if(['fin.cur','env.sw','m.ell','fin.altc','fin.cntc','reg.tr','reg.us','reg.fr'].includes(k)){if(k==='m.ell'&&v&&!(S.m.apo>S.m.alt))S.m.apo=Math.min(2000,nz(S.m.alt)+200);renderForms()}
  if(k==='fin.lclass'&&LCL[v]){S.fin.ppk=LCL[v].ppk;renderForms()}
  if(k==='m.type'||k==='m.crewed'){if(e.type==='change'||el.type!=='radio')renderForms()}
  e.type==='change'?update():scheduleUpdate();
}
document.addEventListener('input',onInput);
// Klavye: "İçeriğe geç" bağlantısı, adresteki adımı (#finance) bozmadan içeriğe odaklanır
$('.skip').addEventListener('click',e=>{e.preventDefault();$('#main').focus()});
// Küre modelleri (fleet2–7) sayfa çizildikten sonra gelir; kütle ve boyları hesaba girsin diye bir kez yenilenir
document.addEventListener('DOMContentLoaded',()=>{if(LAST&&(TLE||S.env.pubm))scheduleUpdate()});
// Sekmelerde ok tuşlarıyla gezinme (WAI-ARIA tabs deseni)
$('#tabs').addEventListener('keydown',e=>{const i=TABS.indexOf(S.tab),d={ArrowRight:1,ArrowLeft:-1,Home:-i,End:TABS.length-1-i}[e.key];if(d==null)return;e.preventDefault();const t=TABS[(i+d+TABS.length)%TABS.length];showTab(t);$(`.tab[data-tab="${t}"]`).focus()});
document.addEventListener('change',e=>{const k=e.target.dataset?.k;if(k==='m.type'||k==='m.count'||e.target.tagName==='SELECT')onInput(e)});
document.addEventListener('click',e=>{
  const b=e.target.closest('button,[data-go]');if(!b)return;
  if(b.dataset.tab)return showTab(b.dataset.tab);
  // Dar ekranda sayfa başlığı atlanır, yeni adım hemen görünür. Basılan düğme adımla birlikte gizlendiyse odak yeni adımın başlığına geçer.
  if(b.dataset.go){const go=b.dataset.go;showTab(go);if(innerWidth<=1020)$('#main').scrollIntoView({behavior:soft()});else window.scrollTo({top:0,behavior:soft()});
    if(b.closest('.panel')){const h=$(`#p-${go} h2`);h.tabIndex=-1;h.focus({preventScroll:true})}return}
  if(b.dataset.pick)return document.getElementById(b.dataset.pick).click(); // gizli dosya kutusunu açan düğme
  if(b.dataset.nb!=null){NB_ALL=!NB_ALL;return update()}
  if(b.id==='btnGlobeJump'){const r=$('#side').getBoundingClientRect();return r.top<innerHeight*.6?window.scrollTo({top:0,behavior:soft()}):$('#side').scrollIntoView({behavior:soft()})}
  if(b.id==='btnTheme'){const n=THEME==='dark'?'light':'dark';swapView('theme',()=>setTheme(n),b);return toast(n==='dark'?L('Koyu tema','Dark theme'):L('Açık tema','Light theme'))}
  if(b.dataset.load!=null){const s=S.scenarios[+b.dataset.load];if(s)undoable(L(`“${s.name}” yüklendi.`,Tx`Loaded “${s.name}”.`),()=>{const keep=S.scenarios,lang=S.lang;S=merge(defaults(),clone(s.state));S.scenarios=keep;S.lang=lang;S.tab='compare';S.example=false;renderAll()});return}
  if(b.dataset.del!=null){const s=S.scenarios[+b.dataset.del];if(s)undoable(L(`“${s.name}” silindi.`,Tx`Deleted “${s.name}”.`),()=>{S.scenarios.splice(+b.dataset.del,1);update()});return}
  switch(b.id){
   
   case 'btnNew':undoable(L('Yeni proje açıldı. Kayıtlı senaryolar duruyor.','New project started. Saved scenarios are kept.'),()=>{if(SHARED){S.scenarios=mergeScenarios(keepOwn().list,S.scenarios).list;leaveShared()}newProject()});break;
   case 'btnPreset':undoable(L('Tipik değerler dolduruldu.','Typical values filled in.'),()=>{const t=TYPES[S.m.type];Object.assign(S.m,clone(t.p));['launch','dev','ground','opex','ins','primary','secondary','gov','data','partner'].forEach((k,i)=>S.fin[k]=t.f[i]);S.fin.cntRef=S.m.count;{const e=ellOf(S);S.fin.altRef=Math.round(e?(e[0]+e[1])/2:S.m.alt)}if(S.mkt.on)mktSeed(S);S.example=false;renderForms();update();});break;
   case 'btnSSO':S.m.inc=+LAST.o.sso.toFixed(2);S.example=false;renderForms();update();break;
   case 'btnLaunch':S.fin.launch=launchIn(LAST.fin.launchEst,3);S.example=false;renderForms();update();break;
   case 'btnBestAlt':setAlt(S,LAST.x.best[0]);S.example=false;renderForms();update();break;
   case 'btnCanvas':canvasDraft();S.example=false;renderForms();update();toast(L('Boş kutular dolduruldu.','Empty boxes filled.'));break;
   case 'btnXlsx':saveFile(`leo-imt-${fileW('nakit','cash-flow')}-${slug()}.xlsx`,new Blob([cashXlsx(LAST)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));break;
   case 'btnCsv':saveFile(`leo-imt-${fileW('nakit','cash-flow')}-${slug()}.csv`,cashCsv(LAST),'text/csv');break;
   case 'btnOmm':saveFile(`leo-imt-${fileW('yorunge','orbit')}-${slug()}-omm.xml`,ommXml(LAST,S.m.name||'SAT'),'application/xml');if(LAST.count>ORB_N)toast(L(`İlk ${fmt(ORB_N,0)} uydu yazıldı.`,Tx`The first ${fmt(ORB_N,0)} satellites were written.`));break;
   case 'btnOem':saveFile(`leo-imt-${fileW('yorunge','orbit')}-${slug()}.oem`,oemKvn(LAST,S.m.name||'SAT'),'text/plain');if(LAST.count>OEM_N)toast(L(`İlk ${fmt(OEM_N,0)} uydu yazıldı.`,Tx`The first ${fmt(OEM_N,0)} satellites were written.`));break;
   case 'btnAi':askAi();break;
   case 'btnAiStop':aiCtl?.abort();break;
   case 'btnPdf':repMake('pdf');break;
   case 'btnFx':fetchFx();break;
   case 'btnTxt':saveFile(`leo-imt-${fileW('rapor','report')}-${slug()}.txt`,reportText(LAST),'text/plain');break;
   case 'btnJson':{const d=clone(S);delete d.tab;saveFile(`leo-imt-${fileW('proje','project')}-${slug()}.json`,JSON.stringify({app:'leo-designer',version:2,project:d,scores:{overall:LAST.overall,sustainability:LAST.sus.score,finance:LAST.fin.score,compliance:LAST.reg.score,resilience:LAST.risk.res}},null,2),'application/json');break}
   case 'btnCopy':try{navigator.clipboard.writeText(reportText(LAST)).then(()=>toast(L('Rapor panoya kopyalandı.','Report copied to the clipboard.')),()=>toast(L('Kopyalanamadı. Önizlemeden elle seçin.','Could not copy. Select it from the preview.')))}catch(_){toast(L('Kopyalanamadı. Önizlemeden elle seçin.','Could not copy. Select it from the preview.'))}break;
   case 'btnSnap':{if(S.scenarios.length>=MAXSC){toast(L(`En çok ${MAXSC} kayıt tutulur. Önce birini silin.`,Tx`Up to ${MAXSC} snapshots. Delete one first.`));break}
     S.scenarios.push(scenarioOf(S,LAST,scName($('#snapName').value.trim()||S.m.name,S.scenarios)));$('#snapName').value='';CMPD={a:Math.max(0,S.scenarios.length-2),b:-1};/* ikinci kayıttan sonra bir önceki kayıt açık projeyle karşılaştırılır: fark kayıt anında da görünür */update();toast(L('Tasarım kaydedildi.','Design saved.'));break}
  }
});
function readProject(e,ok){const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onerror=()=>toast(L('Dosya okunamadı.','Could not read the file.'));
  r.onload=()=>{let p=null;try{const j=JSON.parse(r.result),q=j.project||j;if(!q||!q.m||!q.fin)throw 0;p=cleanProject(q)}catch(_){toast(L('Bu dosya okunamadı. Bu araçtan indirilmiş bir JSON seçin.','Could not read this file. Choose a JSON downloaded from this tool.'))}e.target.value='';if(p)ok(p)};r.readAsText(f)}
$('#fileIn').addEventListener('change',e=>readProject(e,p=>{const own=SHARED?keepOwn().list:[],m=mergeScenarios(own,S.scenarios,p.scenarios);
  undoable(L('Proje yüklendi. Karşılaştır adımındaki kayıtlarınız duruyor.','Project loaded. Your saved designs in the Compare step are kept.')+lostTxt(m.lost),()=>{const lang=S.lang;S=p;S.scenarios=m.list;S.lang=lang;S.example=false;S.tab='results';orbitKey='';if(SHARED)leaveShared();renderAll()})}));
$('#cmpIn').addEventListener('change',e=>readProject(e,p=>{const m=mergeScenarios(S.scenarios,p.scenarios,[scenarioOf(p,compute(p),p.m.name||L('Adsız','Untitled'))]);
  undoable(L(`“${p.m.name||L('Adsız','Untitled')}” karşılaştırmaya eklendi.`,Tx`“${p.m.name||L('Adsız','Untitled')}” added to the comparison.`)+lostTxt(m.lost),()=>{S.scenarios=m.list;update()})}));
// Aynı proje iki sekmede açıksa arka plandaki sekme öndekinin kaydını izler (eski hâliyle üstüne yazmaz).
addEventListener('storage',e=>{if(e.key!==KEY||!e.newValue||SHARED||document.hasFocus())return;try{const t=S.tab,l=S.lang;S=merge(defaults(),JSON.parse(e.newValue));S.tab=t;S.lang=l;renderAll();clearTimeout(saveT);saveT=0}catch(_){}});
addEventListener('hashchange',()=>{const t=location.hash.slice(1);if(t.startsWith('p='))return location.reload();if(TABS.includes(t)&&t!==S.tab)showTab(t,true)});
const reTheme=()=>{orbitKey='';if(LAST){if(!GL.ready)plotOrbit(LAST);if($('#gmap')){$('#gmap').closest('.card').remove();outMap(LAST)}if(S.tab==='finance')plotFin(LAST);outAnalysis();outAvoid(LAST);outKess();outFund(LAST);outRiskReg(LAST);IMG.key='';outImaging();if(S.tab==='results')outScan();else DIRTY.add('results')}};
try{matchMedia('(prefers-color-scheme:dark)').addEventListener('change',reTheme);new MutationObserver(reTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']})}catch(e){}

/* ============ boot ============ */
async function start(d){
  S=defaults();const own=loadLocal();let h='',bad=false;try{h=location.hash.slice(1)}catch(e){}
  if(h.startsWith('p='))try{S=await shareDecode(h.slice(2));S.example=false;SHARED=true}catch(e){bad=typeof DecompressionStream==='function'||h[2]!=='1'?1:2;try{history.replaceState(null,'',location.pathname+location.search)}catch(_){}}
  if(!SHARED)S=merge(defaults(),d&&d.m?d:own);
  if(TABS.includes(h))S.tab=h;
  // ?lang= sayfasının asıl adresi sayfanın kendi alan adındadır (yayında SITE_URL ile değişir); eskiden leoimt.com'da da Vercel adresi yazılıyordu
  S.lang='en';const lg=langSaved(),lu=langUrl();{const c=$('link[rel=canonical]');if(lu&&c)c.href=new URL('/?lang='+lu,c.href).href}try{await langLoad(lg);S.lang=lg}catch(e){}
  renderAll();
  tleBoot();swFetch(false);
  if(bad)toast(bad===2?L('Bu tarayıcı paylaşım bağlantısını açamıyor. Tarayıcınızı güncelleyin ya da başka bir tarayıcı deneyin.','This browser cannot open the share link. Update it or try another browser.'):L('Paylaşım bağlantısı bozuk ya da eksik kopyalanmış.','The share link is broken or was copied incompletely.'));
  else if(!SHARED&&!own&&!wasSeen())SPLASH.done.then(welcomeOpen); // pencere açılış ekranının üstüne binmesin
}
// Güncel döviz kuru: önce ECB verisi (frankfurter.dev), ulaşılamazsa open.er-api.com. İkisi de anahtarsız ve CORS açık.
const FX_SRC=[
  ['ECB','https://api.frankfurter.dev/v1/latest?base=USD&symbols=EUR,TRY',j=>({EUR:j.rates?.EUR,TRY:j.rates?.TRY,date:j.date})],
  ['ER-API','https://open.er-api.com/v6/latest/USD',j=>({EUR:j.rates?.EUR,TRY:j.rates?.TRY,date:j.time_last_update_unix?new Date(j.time_last_update_unix*1000).toISOString().slice(0,10):''})]];
async function fetchFx(){
  const b=$('#btnFx');if(b)b.disabled=true;
  for(const[src,url,pick]of FX_SRC){
    try{const r=await fetch(url,{cache:'no-store'});if(!r.ok)continue;const x=pick(await r.json());if(!(x.EUR>0&&x.TRY>0))continue;
      S.fin.fx.EUR=+x.EUR.toFixed(4);S.fin.fx.TRY=+x.TRY.toFixed(3);S.fin.fxDate=`${x.date} · ${src}`;S.example=false;renderForms();update();
      toast(L(`Kur güncellendi (${src}, ${x.date}): 1 USD = ${fmt(x.EUR,4)} EUR, ${fmt(x.TRY,2)} TRY`,Tx`Rates updated (${src}, ${x.date}): 1 USD = ${fmt(x.EUR,4)} EUR, ${fmt(x.TRY,2)} TRY`));return}
    catch(e){}}
  toast(L('Kur alınamadı. Bağlantınızı kontrol edin ya da elle girin.','Could not fetch the rate. Check your connection or enter it by hand.'));if(b)b.disabled=false;
}
try{window.claude?.hot?.snapshot(()=>S)}catch(e){}
if(window.claude?.hot?.ready)window.claude.hot.ready(start);else start(window.claude?.hot?.data??{});
// Mobil küre düğmesi: küre görünürken "Yukarı" olur
try{const jb=$('#btnGlobeJump');new IntersectionObserver(([e])=>{jb.dataset.up=e.isIntersecting?'1':'';jb.textContent=e.isIntersecting?L('Yukarı ↑','Top ↑'):L('Küre ↓','Globe ↓')}).observe($('#side'))}catch(e){}
