'use strict';
/* Ortak yardımcılar: DOM kısayolları, dil, biçimlendirme, para birimi */
/* ============ helpers ============ */
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
let S;
const L=(tr,en)=>S.lang==='en'?en:tr;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(n,d=1)=>n!=null&&isFinite(n)?n.toLocaleString(S.lang==='en'?'en-US':'tr-TR',{minimumFractionDigits:d,maximumFractionDigits:d}):'–';
const short=(s,n)=>(s=String(s),s.length>n?s.slice(0,n-1).trimEnd()+'…':s);
const nz=x=>typeof x==='number'&&isFinite(x)?x:0;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const tone=v=>v>=70?'t-good':v>=45?'t-warn':'t-bad';
const clone=o=>JSON.parse(JSON.stringify(o));
const cssv=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const FX0={EUR:0.92,TRY:51.3}; // kur kutusu boşsa kullanılan yaklaşık değer
const CUR=()=>{const c=S.fin.cur;return c==='EUR'?{r:nz(S.fin.fx.EUR)||FX0.EUR,u:'M€',s:'€'}:c==='TRY'?{r:nz(S.fin.fx.TRY)||FX0.TRY,u:'M₺',s:'₺'}:{r:1,u:'M$',s:'$'}};
const cm=(v,d=1)=>v==null||!isFinite(v)?'–':fmt(v*CUR().r,d),cu=()=>CUR().u;
