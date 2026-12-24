'use strict';
/* Ortak yardımcılar: DOM kısayolları, dil, biçimlendirme, para birimi */
/* ============ helpers ============ */
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
let S;
/* Diller. Metinler kodda L('türkçe','english') çiftidir; öteki dillerin karşılığı js/i18n/<dil>.js sözlüğünde İngilizce metne göre aranır.
   İçinde değer olan İngilizce cümle Tx`…${x}…` ile yazılır: sözlük anahtarı "…{0}…" olur. {0?A:B}: değer doluysa A, boşsa B (çoğul ekleri için). */
const LANGS={en:['English','en-GB','en-US'],tr:['Türkçe','tr-TR','tr-TR'],de:['Deutsch','de-DE','de-DE'],fr:['Français','fr-FR','fr-FR'],es:['Español','es-ES','es-ES'],pt:['Português','pt-BR','pt-BR'],fi:['Suomi','fi-FI','fi-FI']};
const I18N={},dLoc=()=>LANGS[S.lang][1],nLoc=()=>LANGS[S.lang][2];
const trd=s=>I18N[S.lang]?.[s]??s;
function Tx(s,...v){
  if(!s?.raw)return trd(s);const d=I18N[S?.lang],k=d&&d[s.reduce((a,x,i)=>a+'{'+(i-1)+'}'+x)];
  return k?k.replace(/\{(\d+)(?:\?([^{}:]*):([^{}]*))?\}/g,(_,i,a,b)=>a==null?v[i]:v[i]?a:b):s.reduce((a,x,i)=>a+v[i-1]+x)}
const L=(tr,en)=>S.lang==='tr'?tr:S.lang==='en'?en:trd(en);
const lcN=s=>S.lang==='de'?s:String(s).toLocaleLowerCase(nLoc()); // cümle içinde küçük harf; Almancada adlar büyük kalır
const pcW=n=>({tr:'%'+n,en:n+'%',pt:n+'%'})[S.lang]??n+'\u00a0%'; // yüzde işaretinin yeri dile göre değişir
// Türkçede sayıdan sonra iyelik eki, okunuşun son sözcüğüne göre: ekI('%81') → %81’i, ekI('%6') → %6’sı; de=true ile bulunma eki de: %12’sinde
const ekI=(s,de)=>{s=String(s);const d=(s.includes(',')?s.split(',').pop():s).replace(/\D/g,''),z=d.length-d.replace(/0+$/,'').length,c=+d[d.length-1-z]||0,
  e=!/[1-9]/.test(d)?'ı':z===0?['ı','i','si','ü','ü','i','sı','si','i','u'][c]:z===1?['','u','si','u','ı','si','ı','i','i','ı'][c]:z===2?'ü':z<6?'i':z<9?'u':'ı';
  return s+'’'+e+(de?(/[ıu]$/.test(e)?'nda':'nde'):'')};
// Dil seçimi projeden ayrı saklanır: yenileme, yeni proje ya da paylaşılan bağlantı onu değiştirmez
const LANGKEY='leo-lang';
// ?lang=tr gibi bir bağlantı dili seçer ve seçim saklanır
const langUrl=()=>{try{const l=new URLSearchParams(location.search).get('lang');return Object.hasOwn(LANGS,l)?l:null}catch(e){return null}};
const langSaved=()=>{const u=langUrl();try{if(u){localStorage.setItem(LANGKEY,u);return u}const l=localStorage.getItem(LANGKEY);return Object.hasOwn(LANGS,l)?l:'en'}catch(e){return u||'en'}};
/* Adıyla sonradan istenen dosyalar (dil sözlükleri, geçmiş verisi) adreste sürüm taşır: yayında tools/pack.mjs içerik özetini yazar (?v=…).
   CDN ya da tarayıcı eski sözlüğü saatlerce saklasa da yeni uygulama yeni sözlüğü alır. Geliştirirken ve tek dosyada boştur. */
const ASSET_V={};const assetUrl=f=>f+(ASSET_V[f]?'?v='+ASSET_V[f]:'');
const langLoads={};
const langLoad=l=>l==='en'||l==='tr'||I18N[l]?Promise.resolve():langLoads[l]??=new Promise((ok,no)=>{const s=document.createElement('script');s.src=assetUrl(`js/i18n/${l}.js`);s.onload=()=>I18N[l]?ok():no(Error(l));s.onerror=()=>{delete langLoads[l];s.remove();no(Error(l))};document.head.appendChild(s)});
// Açılışta gerekmeyen büyük kütüphaneler: ilk ihtiyaçta ya da sayfa oturduktan sonra boşta iner (js/ui/app.js). Biri inmezse sonraki istekte yeniden denenir.
const EXT={Plotly:['plotly.js/2.27.0/plotly.min.js','sha384-Hl48Kq2HifOWdXEjMsKo6qxqvRLTYqIGbvlENBmkHAxZKIGCXv43H6W1jA671RzC'],jspdf:['jspdf/2.5.1/jspdf.umd.min.js','sha384-JcnsjUPPylna1s1fvi1u12X5qjY5OL56iySh75FdtrwhO/SWXgMjoVqcKyIIWOLk']},extLoads={};
const extLib=k=>window[k]?Promise.resolve():extLoads[k]??=new Promise((ok,no)=>{const s=document.createElement('script'),bad=()=>{delete extLoads[k];s.remove();no(Error(k))};s.src='https://cdnjs.cloudflare.com/ajax/libs/'+EXT[k][0];s.integrity=EXT[k][1];s.crossOrigin='anonymous';s.onload=()=>window[k]?ok():bad();s.onerror=bad;document.head.appendChild(s)});
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Biçimleyici kurmak pahalıdır (yazarken yüzlerce sayı çizilir): dil ve basamak başına bir kez kurulur
const NFS={},nfOf=(lo,a,b)=>NFS[lo+a+'|'+b]??=new Intl.NumberFormat(lo,{minimumFractionDigits:a,maximumFractionDigits:b});
// Sıfıra yuvarlanan eksi değer "-0,0" yazılmaz
const fmt=(n,d=1)=>n!=null&&isFinite(n)?typeof n==='number'?nfOf(nLoc(),d,d).format(Math.abs(n)<5*10**(-d-1)?0:n):n.toLocaleString(nLoc()):'–';
const short=(s,n)=>(s=String(s),s.length>n?s.slice(0,n-1).trimEnd()+'…':s);
const nz=x=>typeof x==='number'&&isFinite(x)?x:0;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const tone=v=>v>=70?'t-good':v>=45?'t-warn':'t-bad';
const clone=o=>JSON.parse(JSON.stringify(o));
const cssv=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const FX0={EUR:0.92,TRY:51.3}; // kur kutusu boşsa kullanılan yaklaşık değer
const CUR=()=>{const c=S.fin.cur;return c==='EUR'?{r:nz(S.fin.fx.EUR)||FX0.EUR,u:'M€',s:'€'}:c==='TRY'?{r:nz(S.fin.fx.TRY)||FX0.TRY,u:'M₺',s:'₺'}:{r:1,u:'M$',s:'$'}};
const cm=(v,d=1)=>v==null||!isFinite(v)?'–':fmt(v*CUR().r,d),cu=()=>CUR().u;
