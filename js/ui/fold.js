'use strict';
/* Telefonda uzun adımlar kısalır: ana girdi ve ana sonuç kartı açık, öbürleri başlığına dokununca açılır.
   Kartlar her hesapta yeniden çizildiği için durum burada saklanır ve çizimden hemen sonra (ekrana gelmeden) geri uygulanır. */
const FOLD_MQ=matchMedia('(max-width:640px)'),FOLD=new Map();
const foldKey=(c,h)=>(c.closest('[id]')?.id||'')+'|'+(h.textContent.split('·')[0].trim());
const foldSet=(c,b,open)=>{c.classList.toggle('fold',!open);if(b.getAttribute('aria-expanded')!==String(open))b.setAttribute('aria-expanded',open)};
function foldScan(){
  if(!FOLD_MQ.matches){$$('.fold-b').forEach(b=>{b.closest('.card').classList.remove('fold');b.replaceWith(...b.childNodes)});return}
  $$('.panel').forEach(p=>{const t=p.id.slice(2),cs=[...p.querySelectorAll('.card')].filter(c=>{const h=c.firstElementChild;return h?.tagName==='H3'&&c.children.length>1&&!c.closest('details')&&!c.parentElement.closest('.card')&&(h.firstElementChild?.matches('.fold-b')||!h.querySelector('button,a,input,select'))});
    if(cs.length<4)return;const out=cs.find(c=>c.closest('#out-'+t));
    cs.forEach((c,i)=>{const h=c.firstElementChild;let b=h.firstElementChild;if(!b?.matches('.fold-b')){b=document.createElement('button');b.type='button';b.className='fold-b';const s=document.createElement('span');s.append(...h.childNodes);b.append(s);h.append(b)}
      foldSet(c,b,FOLD.get(foldKey(c,h))??(i===0||c===out||c.id==='repCard'))})})}
// Kapalı bir karttaki öğeye gidilecekse kartı açar
function foldOpen(el){const c=el?.closest('.card.fold');if(!c)return;const h=c.firstElementChild;FOLD.set(foldKey(c,h),true);foldSet(c,h.firstElementChild,true);foldDraw()}
const foldDraw=()=>{scheduleUpdate();requestAnimationFrame(()=>dispatchEvent(new Event('resize')))}; // grafikler kapalıyken genişliği 0 sanmasın
document.addEventListener('click',e=>{const b=e.target.closest('.fold-b');if(!b)return;const c=b.closest('.card'),open=c.classList.contains('fold');FOLD.set(foldKey(c,c.firstElementChild),open);foldSet(c,b,open);if(open)foldDraw()});
$$('.panel').forEach(p=>new MutationObserver(foldScan).observe(p,{childList:true,subtree:true}));FOLD_MQ.addEventListener('change',foldScan);
