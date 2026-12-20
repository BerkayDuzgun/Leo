'use strict';
/* Açılış ekranı. Çubuk gerçek yüklemeyi izler: önce betikler, sonra hesap, en son 3B küre.
   Küredeki uydular gerçek yerlerine oturunca ve Dünya fotoğrafı gelince kapanır; hesap bittikten sonra bunları en çok 4 saniye bekler.
   Dar ekranda (telefon) küre sayfanın altında olduğu için beklenmez.
   Bir şey ters giderse 10. saniyede yine kapanır.
   Betik hiç çalışmazsa css/app.css içindeki zamanlı kural ekranı kaldırır. */
const SPLASH=(()=>{
  const el=document.getElementById('splash');if(!el)return {done:Promise.resolve()};
  const WORD={en:'Loading',tr:'Yükleniyor',de:'Wird geladen',fr:'Chargement',es:'Cargando',pt:'Carregando',fi:'Ladataan'};
  let lang='en';try{const u=new URLSearchParams(location.search).get('lang'),l=Object.hasOwn(WORD,u)?u:localStorage.getItem('leo-lang');if(Object.hasOwn(WORD,l))lang=l}catch(e){}
  el.querySelector('.sp-t').textContent=WORD[lang];
  // Ad, sitenin yazı tipi inince belirir; böylece yazı ekrandayken biçim değiştirmez
  try{document.fonts.load('700 24px "Saira Semi Condensed"','Low İ').then(()=>el.classList.add('ft'),()=>{})}catch(e){el.classList.add('ft')}
  const bar=el.querySelector('.sp-b i'),t0=performance.now();let ok,n=0,p=0,drawn=0,noGlobe=false;
  const done=new Promise(r=>ok=r),set=v=>{p=Math.max(p,v);bar.style.transform=`scaleX(${p})`};
  const onLoad=e=>{if(e.target.tagName==='SCRIPT')set(.75*(1-Math.exp(-++n/25)))};
  document.addEventListener('load',onLoad,true);
  addEventListener('libs-ready',()=>set(.9),{once:true});addEventListener('libs-failed',()=>noGlobe=true,{once:true});
  const on=f=>{try{return !!f()}catch(e){return false}}; // LAST ve GL sonraki dosyalarda tanımlanır
  const sats=()=>TLE?POP.objs.length&&(!POP.worker||POP.ok&&!POP.busy):tleCfg.mode!=='auto'; // ok ve boşta: ilk SGP4 konumları gelmiş
  const photo=()=>!(G.earthMat.uniforms.dayT.value.image instanceof HTMLCanvasElement); // fotoğraf inene dek çizilmiş harita durur
  let full=0;const timer=setInterval(()=>{
    const now=performance.now();if(!drawn&&on(()=>LAST)){drawn=now;set(.8)}
    if(!full&&drawn&&on(()=>GL.ready&&sats()&&photo())){full=now;set(.97)}
    const ready=drawn&&(noGlobe||innerWidth<=1020||full&&now-full>350||now-drawn>4000); // 350 ms: son kareler perdenin arkasında çizilsin
    if(!(ready&&now-t0>600)&&now-t0<10000)return;
    clearInterval(timer);document.removeEventListener('load',onLoad,true);set(1);el.classList.add('bye');setTimeout(()=>{el.remove();ok()},470);
  },80);
  return {done}})();
