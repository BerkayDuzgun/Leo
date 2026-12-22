'use strict';
/* İlk ziyaret: üç seçenekli karşılama ve kısa tanıtım turu. Sağ üstteki "?" ile yeniden açılır. */
const SEEN='leo-seen';
const wasSeen=()=>{try{return !!localStorage.getItem(SEEN)}catch(e){return true}},markSeen=()=>{try{localStorage.setItem(SEEN,'1')}catch(e){}};
const WTXT={q:['Uydu girişiminiz tutar mı?','Will your satellite venture work?'],d:['Yörüngeyi, maliyetleri ve riskleri girin; skoru, nakit akışını ve raporu anında görün. Hesap gerekmez, veriler tarayıcınızda kalır.','Enter the orbit, costs and risks; see the score, cash flow and report at once. No account needed, and your data stays in your browser.']};
// Dil henüz seçilmediyse ve tarayıcı, desteklenen başka bir dildeyse o dil önerilir (kendiliğinden değiştirilmez)
const LANG_GO={en:'Continue in English',tr:'Türkçe devam et',de:'Auf Deutsch fortfahren',fr:'Continuer en français',es:'Continuar en español',pt:'Continuar em português',fi:'Jatka suomeksi'};
function langTip(list,saved,now){if(saved)return null;const l=[...list||[]].map(x=>String(x).slice(0,2).toLowerCase()).find(x=>Object.hasOwn(LANGS,x));return l&&l!==now?l:null}
function welcomeOpen(){
  let d=$('#welcome');if(!d){d=document.createElement('dialog');d.id='welcome';document.body.appendChild(d);d.addEventListener('close',markSeen);d.addEventListener('click',e=>{if(e.target===d)d.close()})}
  d.setAttribute('aria-labelledby','wT');
  let sv=null;try{sv=localStorage.getItem(LANGKEY)}catch(e){}const tip=langTip(navigator.languages,sv,S.lang);
  d.innerHTML=`<div class="wlang"><select class="btn sm lang" aria-label="${L('Dil','Language')}">${langOpts()}</select>${tip?`<button class="btn sm pri" data-wl="${tip}" lang="${tip}">${LANG_GO[tip]}</button>`:''}</div><button class="wx" data-w="x" aria-label="${L('Kapat','Close')}">✕</button><h2 id="wT">${L(...WTXT.q)}</h2>
   <p>${L(...WTXT.d)}</p>
   <div class="wopts"><button data-w="ex" autofocus><b>${L('Örnek projeyi incele','Explore the sample project')}</b><span>${L('12 uyduluk bir yer gözlem girişimi, kısa bir turla','A 12-satellite Earth-observation venture, with a short tour')}</span></button>
    <button data-w="show"><b>${L('Sunumu izle','Watch the presentation')}</b><span>${L('Uydular, çarpışma ve sonuç: kendi kendine ilerler','Satellites, a collision and the result: it runs by itself')}</span></button>
    <button data-w="new"><b>${L('Sıfırdan başla','Start from scratch')}</b><span>${L('Boş bir proje açın, adım adım doldurun','Open an empty project and fill it in step by step')}</span></button>
    <button data-w="sim"><b>${L('Çarpışmayı izle','Watch the collision')}</b><span>${L('2009’daki Iridium–Cosmos çarpışmasını 3B canlandırın','Replay the 2009 Iridium–Cosmos collision in 3D')}</span></button></div>
   <h3>${L('Hazır örnekler','Ready-made examples')}</h3><div class="wsam">${SAMPLES().map(([k,n,d])=>`<button data-w="s:${k}"><b>${n}</b><span>${d}</span></button>`).join('')}</div>`;
  if(d.open)d.querySelector('.lang').focus();else d.showModal()} // açıkken yeniden yazılması dil değişti demektir: odak dil kutusunda kalır
// Hazır örnekler. Tutarlar gerçek şirket verisi değildir; siteyi denemek için seçilmiş makul değerlerdir.
const SAMPLES=()=>[
  ['gor',L('Yerli görüntüleme uydusu','National imaging satellite'),L('İMECE boyutunda tek uydu, 680 km, Türkiye izinleriyle','One satellite the size of İMECE, 680 km, with Turkish permits')],
  ['iot',L('Nesnelerin interneti','Internet of things'),L('Sensörlerden veri toplayan 24 küçük uydu','24 small satellites that collect data from sensors')],
  ['cop',L('Uzay çöpü temizliği','Debris removal'),L('800 km’de eski bir roket gövdesini indiren araç','A vehicle that brings down an old rocket body at 800 km')]];
const SAMPLE_S={
  gor:{type:'eo',m:{alt:680,inc:98.1,mass:700,count:1,life:5},f:[6,62,4,5,1.5,4,1,24,4,1],fin:{growth:6,ramp:80,lclass:'ride'},eng:{planes:1,power:450,rate:300,txp:8,txg:20,point:'fine',coat:'osr',pay:190},sus:{prop:'elec'},reg:{tr:true,band:'X'}},
  iot:{type:'internet',m:{alt:560,inc:97.6,mass:12,count:24,life:4},f:[1.8,11,1.2,2.2,.4,7.5,1,1,.8,.3],fin:{growth:15,ramp:40,lclass:'ride'},eng:{planes:4,power:18,rate:1,txp:2,txg:3,slew:120},sus:{prop:'none'},reg:{band:'S'}},
  cop:{type:'debris',m:{alt:800,inc:98.6,mass:600,count:1,life:4},f:[9,52,3,5,1.5,10,2,19,1,2],fin:{growth:5,ramp:90,lclass:'small'},eng:{planes:1,power:350,point:'fine',slew:90},sus:{prop:'chem'},reg:{band:'S'}}};
function sampleLoad(k){const q=SAMPLE_S[k],n=SAMPLES().find(x=>x[0]===k);if(!q)return;undoable(L(`“${n[1]}” örneği açıldı.`,Tx`Opened the example “${n[1]}”.`),()=>{
  if(SHARED){S.scenarios=mergeScenarios(keepOwn().list,S.scenarios).list;leaveShared()}const keep=S.scenarios,lang=S.lang;S=defaults();S.scenarios=keep;S.lang=lang;S.example=false;
  Object.assign(S.m,q.m,{type:q.type,name:n[1]});['launch','dev','ground','opex','ins','primary','secondary','gov','data','partner'].forEach((x,i)=>S.fin[x]=q.f[i]);for(const g of ['fin','eng','sus','reg'])Object.assign(S[g],q[g]);S.fin.ppk=LCL[S.fin.lclass].ppk;
  S.plan.notes=n[2]+'. '+L('Tutarlar örnektir, gerçek bir projeden alınmamıştır.','The amounts are examples and do not come from a real project.');S.tab='mission';renderAll()})}
function newProject(){
  const keep=S.scenarios,lang=S.lang;S=defaults();S.scenarios=keep;S.lang=lang;S.example=false;S.m.name='';Object.keys(S.reg).forEach(k=>S.reg[k]=typeof S.reg[k]==='boolean'?false:'');
  ['mitigation','deorbit','cola','passivation','trackable','brightness','carbon','reusable'].forEach(k=>S.sus[k]=false);S.sus.prop='none';renderAll()}
const TOUR=()=>[
  ['#tabs',L('Dokuz adım','Nine steps'),L('Soldan sağa ilerleyin: görev, mühendislik, finans… Her adım birkaç kutudan oluşur.','Go left to right: mission, engineering, finance… Each step is a few boxes.')],
  ['#form-mission .card',L('Girdiler','Inputs'),L('Bir değeri değiştirdiğinizde bütün sayfa anında yeniden hesaplanır.','Change a value and the whole page is recalculated at once.')],
  ['.scorebar .wrap',L('Skorlar','Scores'),L('Genel skor ve dört alt skor hep görünür. Bir skora basınca ilgili adım açılır.','The overall score and four sub-scores stay visible. Press one to open its step.')],
  ['#orbit3d',L('Canlı küre','Live globe'),L('Gerçek uydular burada. Birine tıklayıp yakından inceleyin ya da çarpışmasını canlandırın.','Real satellites are here. Click one to inspect it or simulate a collision.')],
  ['#tab-results',L('Rapor ve paylaşım','Report and sharing'),L('Sonuç adımında PDF, PowerPoint ve paylaşım bağlantısı var.','The Results step has the PDF, PowerPoint and a link to share.')]];
let tourI=-1;
function tourStep(i){
  $('#tourPop')?.remove();$('#tourHole')?.remove();const T=TOUR();tourI=i;if(i<0||i>=T.length){tourI=-1;tabView('auto');$('#btnHelp')?.focus({preventScroll:true});return}
  const [sel,h,t]=T[i],el=$(sel);if(!el)return tourStep(i+1);if(sel==='.scorebar .wrap')scrollTo({top:0});else el.scrollIntoView({block:!i?'nearest':el.offsetHeight>innerHeight*.5?'start':'center'});
  requestAnimationFrame(()=>{if(tourI!==i)return;const o=document.createElement('div'),p=document.createElement('div');
    o.id='tourHole';o.setAttribute('aria-hidden','true');p.id='tourPop';p.setAttribute('role','dialog');p.setAttribute('aria-modal','true');p.setAttribute('aria-label',L(`Tanıtım, adım ${i+1} / ${T.length}: ${h}`,Tx`Tour, step ${i+1} of ${T.length}: ${h}`));p.setAttribute('aria-describedby','tourTx');
    p.innerHTML=`<small>${i+1} / ${T.length}</small><b>${h}</b><p id="tourTx">${t}</p><div class="row"><button class="btn sm" data-w="end">${L('Bitir','Finish')}</button>${i<T.length-1?`<button class="btn sm pri" data-w="next">${L('Sonraki','Next')}</button>`:''}</div>`;document.body.append(o,p);
    tourPlace(el,sel);(p.querySelector('.pri')||p.querySelector('button')).focus({preventScroll:true});cancelAnimationFrame(tourRaf);const tick=()=>{if(tourI!==i||!o.isConnected)return;tourPlace(el,sel);tourRaf=requestAnimationFrame(tick)};tourRaf=requestAnimationFrame(tick)})}
/* Çerçeve ve kutu her karede hedefin gerçek yerine konur: sayfa kayınca, yazı tipi geç yüklenip düzen değişince ya da skor şeridi büyüyünce kaymaz.
   Hedef yapışık skor şeridinin altına girmişse sayfa o kadar kaydırılır. */
let tourRaf=0;
function tourPlace(el,sel){const o=$('#tourHole'),p=$('#tourPop');if(!o||!p)return;let r=el.getBoundingClientRect();
  if(sel!=='.scorebar .wrap'&&r.height<innerHeight*.5){const bar=$('#scorebar')?.getBoundingClientRect().bottom||0;if(r.top<bar+8){scrollBy(0,r.top-bar-14);r=el.getBoundingClientRect()}}
  const H=Math.min(r.height,innerHeight*.5),ph=p.offsetHeight,y=r.top+H+16+ph<innerHeight?r.top+H+16:Math.max(10,r.top-ph-16);
  Object.assign(o.style,{left:r.left-6+'px',top:r.top-6+'px',width:r.width+12+'px',height:H+12+'px'});p.style.left=clamp(r.left,10,innerWidth-p.offsetWidth-10)+'px';p.style.top=y+'px'}
function whenGlobe(f,n=0){if(GL.ready)return f();if(GL.nogl)return toast(L('3B küre bu tarayıcıda açılamadı.','The 3D globe could not start in this browser.'));if(GL.failed||n>60)return toast(L('3B görünüm yüklenemedi (çevrimdışı olabilirsiniz).','The 3D view could not load (you may be offline).'));if(!n)toast(L('3B görünüm yükleniyor…','Loading the 3D view…'));setTimeout(()=>whenGlobe(f,n+1),300)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-w],[data-wl],#btnHelp');if(!b)return;if(b.dataset.wl)return setLang(b.dataset.wl);if(b.id==='btnHelp')return welcomeOpen();const w=b.dataset.w;
  if(w==='next')return tourStep(tourI+1);if(w==='end')return tourStep(-1);
  $('#welcome')?.close();if(w.startsWith('s:'))return sampleLoad(w.slice(2));if(w==='ex'){showTab('mission');tourStep(0)}
  else if(w==='new'){showTab('mission');if(!S.example)return toast(L('Açık bir projeniz var. Sıfırlamak için “Yeni proje” düğmesini kullanın.','You have a project open. Use “New project” to reset it.'));newProject();$('#f-m-name')?.focus()}
  else if(w==='show')whenGlobe(showStart);
  else if(w==='sim'){showTab('risk');whenGlobe(()=>evRun('irid'))}});
// Tur açıkken Tab karartılmış sayfaya kaçmaz
document.addEventListener('keydown',e=>{if(tourI<0)return;if(e.key==='Escape')return tourStep(-1);const q=$$('#tourPop button');if(e.key!=='Tab'||!q.length)return;e.preventDefault();q[(q.indexOf(document.activeElement)+(e.shiftKey?-1:1)+q.length)%q.length].focus()});
addEventListener('resize',()=>{if(tourI>=0)tourStep(tourI)});
