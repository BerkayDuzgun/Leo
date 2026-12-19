'use strict';
/* İlk ziyaret: üç seçenekli karşılama ve kısa tanıtım turu. Sağ üstteki "?" ile yeniden açılır. */
const SEEN='leo-seen';
const wasSeen=()=>{try{return !!localStorage.getItem(SEEN)}catch(e){return true}},markSeen=()=>{try{localStorage.setItem(SEEN,'1')}catch(e){}};
function welcomeOpen(){
  let d=$('#welcome');if(!d){d=document.createElement('dialog');d.id='welcome';document.body.appendChild(d);d.addEventListener('close',markSeen);d.addEventListener('click',e=>{if(e.target===d)d.close()})}
  d.setAttribute('aria-labelledby','wT');
  d.innerHTML=`<button class="wx" data-w="x" aria-label="${L('Kapat','Close')}">✕</button><h2 id="wT">${L('Uydu girişiminiz tutar mı?','Will your satellite venture work?')}</h2>
   <p>${L('Yörüngeyi, maliyetleri ve riskleri girin; skoru, nakit akışını ve raporu anında görün. Hesap gerekmez, veriler tarayıcınızda kalır.','Enter the orbit, costs and risks; see the score, cash flow and report at once. No account needed, and your data stays in your browser.')}</p>
   <div class="wopts"><button data-w="ex" autofocus><b>${L('Örnek projeyi incele','Explore the sample project')}</b><span>${L('12 uyduluk bir yer gözlem girişimi, kısa bir turla','A 12-satellite Earth-observation venture, with a short tour')}</span></button>
    <button data-w="show"><b>${L('Sunumu izle','Watch the presentation')}</b><span>${L('Uydular, çarpışma ve sonuç: kendi kendine ilerler','Satellites, a collision and the result: it runs by itself')}</span></button>
    <button data-w="new"><b>${L('Sıfırdan başla','Start from scratch')}</b><span>${L('Boş bir proje açın, adım adım doldurun','Open an empty project and fill it in step by step')}</span></button>
    <button data-w="sim"><b>${L('Çarpışmayı izle','Watch the collision')}</b><span>${L('2009’daki Iridium–Cosmos çarpışmasını 3B canlandırın','Replay the 2009 Iridium–Cosmos collision in 3D')}</span></button></div>
   <button class="btn sm" data-w="lang">${S.lang==='en'?'Türkçe':'English'}</button>`;
  if(!d.open)d.showModal()}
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
  $('#tourPop')?.remove();$('#tourHole')?.remove();const T=TOUR();tourI=i;if(i<0||i>=T.length){tourI=-1;$('#btnHelp')?.focus({preventScroll:true});return}
  const [sel,h,t]=T[i],el=$(sel);if(!el)return tourStep(i+1);if(sel==='.scorebar .wrap')scrollTo({top:0});else el.scrollIntoView({block:i?'center':'nearest'});
  requestAnimationFrame(()=>{if(tourI!==i)return;const r=el.getBoundingClientRect(),H=Math.min(r.height,innerHeight*.5),o=document.createElement('div'),p=document.createElement('div');
    o.id='tourHole';Object.assign(o.style,{left:r.left-6+'px',top:r.top-6+'px',width:r.width+12+'px',height:H+12+'px'});p.id='tourPop';p.setAttribute('role','dialog');p.setAttribute('aria-label',h);
    p.innerHTML=`<small>${i+1} / ${T.length}</small><b>${h}</b><p>${t}</p><div class="row"><button class="btn sm" data-w="end">${L('Bitir','Finish')}</button>${i<T.length-1?`<button class="btn sm pri" data-w="next">${L('Sonraki','Next')}</button>`:''}</div>`;document.body.append(o,p);
    const ph=p.offsetHeight,y=r.top+H+16+ph<innerHeight?r.top+H+16:Math.max(10,r.top-ph-16);p.style.left=clamp(r.left,10,innerWidth-p.offsetWidth-10)+'px';p.style.top=y+'px';(p.querySelector('.pri')||p.querySelector('button')).focus({preventScroll:true})})}
function whenGlobe(f,n=0){if(GL.ready)return f();if(GL.failed||n>60)return toast(L('3B görünüm yüklenemedi (çevrimdışı olabilirsiniz).','The 3D view could not load (you may be offline).'));if(!n)toast(L('3B görünüm yükleniyor…','Loading the 3D view…'));setTimeout(()=>whenGlobe(f,n+1),300)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-w],#btnHelp');if(!b)return;if(b.id==='btnHelp')return welcomeOpen();const w=b.dataset.w;
  if(w==='next')return tourStep(tourI+1);if(w==='end')return tourStep(-1);if(w==='lang'){$('#btnLang').click();return welcomeOpen()}
  $('#welcome')?.close();if(w==='ex'){showTab('mission');tourStep(0)}
  else if(w==='new'){showTab('mission');if(!S.example)return toast(L('Açık bir projeniz var. Sıfırlamak için “Yeni proje” düğmesini kullanın.','You have a project open. Use “New project” to reset it.'));newProject();$('#f-m-name')?.focus()}
  else if(w==='show')whenGlobe(showStart);
  else if(w==='sim'){showTab('risk');whenGlobe(()=>evRun('irid'))}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&tourI>=0)tourStep(-1)});
addEventListener('resize',()=>{if(tourI>=0)tourStep(tourI)});
// Tur açıkken sayfa kayarsa çerçeve ve kutu hedefle birlikte kayar
let tourY=0;addEventListener('scroll',()=>{const y=scrollY,d=y-tourY;tourY=y;if(tourI<0||TOUR()[tourI][0]==='.scorebar .wrap')return;['#tourHole','#tourPop'].forEach(s=>{const e=$(s);if(e)e.style.top=parseFloat(e.style.top)-d+'px'})},{passive:true});
