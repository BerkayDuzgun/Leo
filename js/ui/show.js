'use strict';
/* Sunum modu: tek düğmeyle kendi kendine ilerleyen tam ekran tur.
   Her sahne küredeki hazır araçları kullanır (inceleme, zaman çizgisi, çarpışma, kaçınma); burada yalnız sıra, süre ve altyazı var.
   Kumanda: → / boşluk yok / ← önceki, boşluk duraklat, Esc çık. Sunum kumandaları da çalışır (PageUp / PageDown). Projeyi değiştirmez. */
const SHOW={on:false,i:0,el:0,last:0,play:true,raf:0,lock:null,list:[]};
const popFind=re=>POP.objs.findIndex(o=>re.test(o.n));
function showScenes(){
  const R=LAST,n=POP.objs.length,n6=popFind(/^TURKSAT 6A/),ev=EVENTS.find(e=>e.id==='irid'),nm=S.m.name||L('Uydunuz','Your satellite'),P=CJ.cur,A=P&&ISP[S.sus.prop]?avCalc(R,P):null,F=R.fin.base,view=(x,y,z,ms)=>{G.follow=null;G.controls.minDistance=RE*KM*1.012;flyTo(new THREE.Vector3(),new THREE.Vector3(x,y,z),ms)};
  const insp=h=>{select(h);inspStart();INSP.spin=true};
  return [
   {s:11,h:L(`Başınızın üstünde ${fmt(n,0)} nesne dönüyor`,Tx`${fmt(n,0)} objects are circling above you`),t:L('Her nokta gerçek bir uydu, roket gövdesi ya da enkaz parçası. Konumları gerçek, hareket 60 kat hızlandırıldı.','Every dot is a real satellite, rocket body or piece of debris. The positions are real; the motion is sped up 60 times.'),
    run(){CLK.warp=60;view(10,5,11,10);setTimeout(()=>SHOW.on&&SHOW.i===0&&view(15,7,15,9500),60)}},
   {s:10,h:L('Uzaktaki halka: yayın ve haberleşme uyduları','The distant ring: broadcast and telecom satellites'),t:L('35.786 km yukarıda Dünya ile aynı hızda dönerler, gökyüzünde sabit dururlar. TÜRKSAT da orada.','At 35,786 km they turn with the Earth and stay fixed in the sky. TÜRKSAT is up there too.'),run(){CLK.warp=300;view(48,42,62,6000)}},
   n6>=0&&{s:15,h:'TÜRKSAT 6A',t:L('Türkiye’de geliştirilip üretilen ilk haberleşme uydusu. 2024’te fırlatıldı.','The first communications satellite developed and built in Türkiye. Launched in 2024.'),run(){insp({kind:'pop',i:n6})}},
   {s:14,h:esc(nm),t:L(`Bizim tasarımımız: ${fmt(R.h,0)} km yükseklikte ${R.count>1?R.count+' uydu':'tek uydu'}, ${R.count>1?'her biri ':''}${fmt(R.mass,0)} kg.`,Tx`Our design: ${R.count>1?R.count+Tx(' satellites'):Tx('one satellite')} at ${fmt(R.h,0)} km, ${fmt(R.mass,0)} kg${R.count>1?Tx(' each'):''}.`),run(){insp({kind:'mine',i:0})}},
   {s:24,h:L('Yörünge nasıl doldu?','How did orbit fill up?'),t:L('1957’de ilk uydu fırlatıldı. Kırmızı noktalar enkaz.','The first satellite was launched in 1957. The red dots are debris.'),run(){return histStart({s:20,show:true})}},
   {s:60,min:15,done:()=>GL.sim?.done&&CLK.t>GL.sim.TCA+300e3,h:L('10 Şubat 2009: iki uydu çarpıştı','10 February 2009: two satellites collided'),t:L(`Iridium 33 ile Cosmos 2251, saatte ${fmt(ev.vr*3600,0)} km bağıl hızla. Geriye ${fmt(ev.obs.N,0)} izlenebilir parça kaldı.`,Tx`Iridium 33 and Cosmos 2251, at a relative speed of ${fmt(ev.vr*3600,0)} km/h. They left ${fmt(ev.obs.N,0)} trackable pieces.`),run(){simStart(evPair(ev));CLK.t=GL.sim.TCA-150e3}},
   A&&{s:40,min:12,done:()=>GL.sim?.done&&CLK.t>GL.sim.TCA+300,h:L('Bizim uydumuz kaçabiliyor','Our satellite can get out of the way'),t:L(`${leadTxt(AV.lead)} önceden ${dvTxt(A.dv).join(' ')} hız değişimi yetiyor. Giden yakıt: ${massTxt(A.kg).join(' ')}.`,Tx`A ${dvTxt(A.dv).join(' ')} change in speed, ${leadTxt(AV.lead)} ahead, is enough. Propellant used: ${massTxt(A.kg).join(' ')}.`),run(){avWatch(false);if(GL.sim)CLK.t=GL.sim.TCA-12e3}},
   {s:30,end:true,h:'',t:'',run(){CLK.warp=60;view(20,9,20,4000)},card:`<h2>${esc(nm)}</h2><div class="sh-big"><span><b>${fmt(R.overall,0)}</b><small>/ 100</small></span><p>${VERD()[R.verdict][0]}</p></div>
     <dl>${[[L('Yatırım','Investment'),cm(F.capex)+' '+cu()],[L('Bugünkü değer (NPV)','Net present value'),cm(F.npv)+' '+cu()],[L('Geri ödeme','Payback'),F.payback==null?L('ufuk içinde yok','not within the horizon'):fmt(F.payback,1)+' '+L('yıl','years')],[L('İç verim oranı (IRR)','Internal rate of return'),F.irr==null?'–':pctS(F.irr)]].map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
     <ul>${[[L('Sürdürülebilirlik','Sustainability'),R.sus.score],[L('Finans','Finance'),R.fin.score],[L('Mevzuat','Compliance'),R.reg.score],[L('Risk dayanıklılığı','Risk resilience'),R.risk.res]].map(([a,v])=>`<li><span>${a}</span><i><u style="width:${clamp(v,0,100)}%"></u></i><b>${fmt(v,0)}</b></li>`).join('')}</ul>
     <div class="row"><button class="gl-b pri" data-sh="re">${L('Baştan izle','Watch again')}</button><button class="gl-b" data-sh="x">${L('Siteye dön','Back to the site')}</button></div>`}
  ].filter(Boolean)}
const showClear=()=>{deepEnd();eyeEnd();quakeEnd();G.controls.autoRotate=false;G.fly=null;if(G.kess)kessEnd(true);if(GL.sim){recAbort();simEnd(true)}if(G.insp)inspEnd();select(null);G.follow=null;camUp(new THREE.Vector3(0,1,0));CLK.t=Date.now();CLK.live=false;CLK.play=SHOW.play;applyLayers();requestProp()};
function showStart(make){ // make: başka bir sahne listesi (ör. derin uzay turu); verilmezse proje sunumu
  if(SHOW.on)return;$('#welcome')?.close?.();if(!make&&(!POP.objs.length||!POP.P))return toast(L('Uydu verisi yükleniyor, birazdan yeniden deneyin.','Satellite data is loading; try again in a moment.'));
  SHOW.on=true;SHOW.play=true;SHOW.warp=CLK.warp;document.body.classList.add('showing');toggleFull(true);$('#glLayers').hidden=$('#glSug').hidden=true;
  const d=document.createElement('div');d.id='show';d.setAttribute('role','dialog');d.setAttribute('aria-label',L('Sunum','Presentation'));SHOW.list=(make||showScenes)();
  d.innerHTML=`<div class="sh-bar" aria-hidden="true">${SHOW.list.map(()=>'<i><u></u></i>').join('')}</div><div class="sh-card" hidden></div><div class="sh-cap" aria-live="polite"><h2></h2><p></p></div>
   <div class="sh-ctl"><button class="gl-b" data-sh="prev" aria-label="${L('Önceki','Previous')}">←</button><button class="gl-b" data-sh="play" aria-label="${L('Duraklat / sürdür','Pause / resume')}">❚❚</button><button class="gl-b" data-sh="next" aria-label="${L('Sonraki','Next')}">→</button><button class="gl-b" data-sh="x">✕ ${L('Çık','Exit')}</button></div>`;
  document.body.appendChild(d);d.querySelector('[data-sh="next"]').focus({preventScroll:true});
  try{document.documentElement.requestFullscreen?.()?.then(()=>SHOW.fs=true,()=>{})}catch(e){}
  try{navigator.wakeLock?.request('screen').then(l=>{SHOW.on?SHOW.lock=l:l.release()},()=>{})}catch(e){} // sunum sırasında ekran kararmasın
  showGo(0);SHOW.last=performance.now();SHOW.raf=requestAnimationFrame(showTick)}
function showGo(i){
  const L0=SHOW.list;if(i<0)i=0;if(i>=L0.length)return;showClear();SHOW.i=i;SHOW.el=0;SHOW.wait=false;const s=L0[i],d=$('#show');
  d.querySelectorAll('.sh-bar i').forEach((e,k)=>{e.className=k<i?'ok':k===i?'on':'';e.firstChild.style.width=k<i?'100%':'0'});d.classList.toggle('end',!!s.end);
  const cap=d.querySelector('.sh-cap');cap.hidden=!s.h;cap.children[0].innerHTML=s.h;cap.children[1].textContent=s.t;restart(cap,'in');const c=d.querySelector('.sh-card');c.hidden=!s.card;c.innerHTML=s.card||'';
  try{const r=s.run();if(r?.then){SHOW.wait=true;r.then(()=>{if(SHOW.i===i)SHOW.wait=false})}}catch(e){console.warn('sahne açılamadı',e);showGo(i+1)}}
function showTick(now){
  if(!SHOW.on)return;SHOW.raf=requestAnimationFrame(showTick);const dt=Math.min(.25,(now-SHOW.last)/1000),s=SHOW.list[SHOW.i];SHOW.last=now;if(!SHOW.play||SHOW.wait)return;SHOW.el+=dt;
  const fin=SHOW.el>=s.s||s.done&&SHOW.el>s.min&&s.done(),u=$('#show').querySelectorAll('.sh-bar u')[SHOW.i];u.style.width=Math.min(100,SHOW.el/s.s*100)+'%';if(fin&&!s.end)showGo(SHOW.i+1)}
function showPlay(){SHOW.play=!SHOW.play;CLK.play=SHOW.play;if(G.insp)INSP.spin=SHOW.play;$('#show [data-sh="play"]').textContent=SHOW.play?'❚❚':'▶'}
function showEnd(){
  if(!SHOW.on)return;SHOW.on=false;cancelAnimationFrame(SHOW.raf);$('#show')?.remove();document.body.classList.remove('showing');SHOW.play=true;showClear();SHOW.lock?.release?.().catch?.(()=>{});SHOW.lock=null;
  CLK.live=CLK.play=true;CLK.warp=1;$('#glWarp').value='1';$('#glHud').hidden=true;homeView();toggleFull(false);if(document.fullscreenElement)document.exitFullscreen?.().catch?.(()=>{});SHOW.fs=false;$('#btnShow')?.focus({preventScroll:true})}
const showAct=a=>{if(a==='x')showEnd();else if(a==='next')SHOW.i<SHOW.list.length-1&&showGo(SHOW.i+1);else if(a==='prev')showGo(SHOW.el>3?SHOW.i:SHOW.i-1);else if(a==='play')showPlay();else if(a==='re'){SHOW.play||showPlay();showGo(0)}};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(b?.dataset.sh)showAct(b.dataset.sh);else if(b?.id==='btnShow')whenGlobe(()=>showStart());else if(b?.id==='btnDeep')deepStart();else if(b?.id==='btnEye')eyeShow();else if(b?.id==='btnSide')sideShow()});
// Küredeki kısayollardan önce yakalanır
document.addEventListener('keydown',e=>{if(!SHOW.on)return;const a={Escape:'x',ArrowRight:'next',PageDown:'next',ArrowLeft:'prev',PageUp:'prev',' ':'play'}[e.key];if(!a)return;e.preventDefault();e.stopImmediatePropagation();showAct(a)},true);
document.addEventListener('fullscreenchange',()=>{if(SHOW.on&&SHOW.fs&&!document.fullscreenElement)showEnd()}); // tarayıcının Esc'i yalnız bu olayı gönderir
