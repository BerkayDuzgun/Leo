'use strict';
/* Arayüz hareketleri. Hepsi bir değişikliği anlatır: adım geçişinin yönü, hangi sonucun değiştiği, neyin açıldığı.
   Sistemde "hareketi azalt" açıksa hiçbiri çalışmaz (css/app.css ve calm()).
   Paneller her girdide yeniden çizildiği için giriş animasyonları yalnız kısa ömürlü sınıflarla tetiklenir. */
const calm=()=>{try{return matchMedia('(prefers-reduced-motion:reduce)').matches}catch(e){return false}};
const soft=()=>calm()?'auto':'smooth'; // betikle kaydırmanın biçimi
const restart=(el,c)=>restartAll([el],c),restartAll=(a,c)=>{if(!a.length)return;a.forEach(e=>e.classList.remove(c));void a[0].offsetWidth;a.forEach(e=>e.classList.add(c))}; // sayfa düzeni öğe başına değil, toplam bir kez hesaplanır

// Seçili adımın altındaki çizgi yeni sekmeye kayar
function tabInk(jump){const n=$('#tabs'),t=n?.querySelector('.tab[aria-selected="true"]');if(!t)return;let i=n.querySelector('.tab-ink');if(!i){i=document.createElement('span');i.className='tab-ink';i.setAttribute('aria-hidden','true');n.appendChild(i);jump=true}
  if(jump)i.style.transition='none';i.style.transform=`translateX(${t.offsetLeft}px) scaleX(${t.offsetWidth/100})`;if(jump){void i.offsetWidth;i.style.transition=''}}
let enterT;function panelEnter(from,to){const p=$('#p-'+to);if(!p||from===to||calm())return;const d=TABS.indexOf(to)-TABS.indexOf(from);p.style.setProperty('--dir',d<0?-1:1);restart(p,'enter');clearTimeout(enterT);enterT=setTimeout(()=>$$('.panel.enter').forEach(x=>x.classList.remove('enter')),900)}

// Genel skor sayarak değişir
let cntU=0,cntV=null;function countTo(el,v){cancelAnimationFrame(cntU);const a=cntV??0,t0=performance.now();cntV=v;if(calm()||document.hidden||Math.round(a)===Math.round(v)){el.textContent=fmt(v,0);return}
  const f=t=>{const k=clamp((t-t0)/550,0,1),e=1-(1-k)**3;el.textContent=fmt(a+(v-a)*e,0);if(k<1)cntU=requestAnimationFrame(f)};cntU=requestAnimationFrame(f)}
// Bir ayar değişince sonucu değişen kutular kısa süre vurgulanır
let seen=new Map(),seenKey='';function flashChanges(){const key=S.tab+S.lang+S.fin.cur,same=key===seenKey,now=new Map(),chg=[];seenKey=key;
  $$('#p-'+S.tab+' .kpi, .facts div, #subs .sub').forEach((e,i)=>{const b=e.querySelector('b,dd');if(!b)return;const n=(e.querySelector('small,dt')?.textContent||'')+'|'+i,v=b.textContent;now.set(n,v);if(same&&seen.has(n)&&seen.get(n)!==v)chg.push(b)});seen=now;if(!calm())restartAll(chg,'chg')}

// Tema: yeni renkler düğmeden dışarı açılan daireyle gelir. Dil: kısa geçiş.
function swapView(kind,f,btn){if(!document.startViewTransition||calm()||document.hidden)return f();const H=document.documentElement;H.dataset.vt=kind;const v=document.startViewTransition(f);v.ready.catch(()=>{}); // geçiş bitmeden yenisi başlarsa eskisi iptal olur, bu bir hata değil
  if(kind==='theme'&&btn){const r=btn.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,R=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));v.ready.then(()=>H.animate({clipPath:[`circle(0 at ${x}px ${y}px)`,`circle(${R}px at ${x}px ${y}px)`]},{duration:520,easing:'cubic-bezier(.3,.7,.2,1)',pseudoElement:'::view-transition-new(root)'})).catch(()=>{})}
  v.finished.catch(()=>{}).finally(()=>{delete H.dataset.vt})}

// Açılır bölümler yalnız kullanıcı tıklayınca canlanır (yeniden çizimde değil)
let dT;document.addEventListener('click',e=>{if(!e.target.closest?.('summary'))return;document.body.classList.add('d-anim');clearTimeout(dT);dT=setTimeout(()=>document.body.classList.remove('d-anim'),450)},true);
// Yapışık skor şeridinin yüksekliği: odaklanan ya da gidilen öğe şeridin altında kalmaz (css: scroll-padding-top)
try{const b=$('#scorebar');new ResizeObserver(()=>document.documentElement.style.setProperty('--bar',b.offsetHeight+'px')).observe(b)}catch(e){}
try{new ResizeObserver(()=>tabInk(true)).observe($('#tabs'));document.fonts?.ready.then(()=>tabInk(true))}catch(e){}
// Sağ panelde aşağıda devamı varsa alt kenar yumuşakça solar (kaydırma çubuğu yerine)
try{const a=$('#side'),f=()=>a.classList.toggle('more',a.scrollHeight-a.clientHeight-a.scrollTop>8);a.addEventListener('scroll',f,{passive:true});const o=new ResizeObserver(f);o.observe(a);[...a.children].forEach(c=>o.observe(c))}catch(e){}
