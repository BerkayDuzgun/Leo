'use strict';
/* Yakında düşecek nesneler: takip verisindeki alçalma hızından kaba ömür kestirimi.
   Kalan ömür (King-Hele): t = (3/4)·(n/ṅ)·e·I₀(z)/I₁(z),  z = a·e/H
     n: günlük tur, ṅ: günlük değişimi (kayıttaki MEAN_MOTION_DOT bunun yarısıdır), H: yerberideki atmosfer ölçek yüksekliği.
     Yuvarlak yörüngede bu 3nH/(2aṅ) olur. Güneş etkinliği ve cismin takla atması yüzünden hata payı yaklaşık ±%25'tir.
   Motorunu kullanan uydular irtifa kaybetmediği hâlde listeye girebilir; istasyonlar ve ziyaret araçları elenir. */
const DEC={all:false,f:'all'};
const DEC_SKIP=/^(ISS|CSS|POISK|PRICHAL|NAUKA|ZVEZDA|ZARYA|UNITY|TIANHE|WENTIAN|MENGTIAN|SOYUZ|PROGRESS|CREW DRAGON|DRAGON|CYGNUS|SHENZHOU|SZ-|TIANZHOU|HTV|HST)/;
const DEC_FLEET=/^(STARLINK|ONEWEB|KUIPER|QIANFAN|HULIANWANG)/; // motorlu filolar: alçalış çoğunlukla planlıdır
function scaleH(h){const T=[[100,6],[120,9],[150,22],[200,36],[250,44],[300,51],[400,60],[500,66],[700,80],[900,120]];h=clamp(h,100,900);for(let i=1;i<T.length;i++)if(h<=T[i][0]){const[a,b]=T[i-1],[c,d]=T[i];return b+(d-b)*(h-a)/(c-a)}return 120}
function bessR(z){ // I₀(z)/I₁(z)
  if(z>30)return 1/(1-.5/z-.125/z/z);let a=1,b=1,s0=1,s1=1;const q=z*z/4;for(let k=1;k<60;k++){a*=q/(k*k);b*=q/(k*(k+1));s0+=a;s1+=b;if(a<1e-12*s0)break}return s0/(z/2*s1)}
function decayDays(o){ // kayıt anından itibaren kalan gün; alçalmıyorsa null
  const n=o.k?.[0],e=o.k?.[1],nd=2*(o.k?.[7]||0);if(!(nd>0)||!(n>0))return null;const a=RE+(o.per+o.apo)/2,H=scaleH(o.per),z=Math.max(1e-4,a*e/H);return .75*n/nd*Math.max(e,1e-4*H/a)*bessR(z)}
function decayList(objs,now=Date.now(),maxD=60){
  const out=[];for(const o of objs){if(o.per>420||o.apo>2500||DEC_SKIP.test(o.n)||now-o.ep>10*864e5)continue;const d=decayDays(o);if(d==null)continue;const left=d-(now-o.ep)/864e5;const fleet=DEC_FLEET.test(o.n);if(left>maxD||left<-1.5-.25*d||fleet&&o.per>300)continue;
    out.push({o,d,left:Math.max(0,left),err:Math.max(.3,d*.25),fleet})}
  return out.sort((a,b)=>a.left-b.left)}
function outDecay(){
  const el=$('#decBox');if(!el||!LAST)return;if(S.tab!=='risk'){DEC.dirty=true;return}DEC.dirty=false;
  if(!TLE){el.innerHTML=`<div class="card"><h3>${L('Yakında düşecek nesneler','Objects about to re-enter')}</h3><p class="muted">${L('Bu liste için takip verisi gerekir.','This list needs tracking data.')}</p></div>`;return}
  const A=DEC.v===tleV&&DEC.l&&Date.now()-DEC.at<6e5?DEC.l:(DEC.at=Date.now(),DEC.v=tleV,DEC.l=decayList(tleAll())),F=A.filter(x=>x.fleet),U=A.filter(x=>!x.fleet),B=DEC.f==='f'?F:U.filter(x=>DEC.f==='all'||x.o.cls===DEC.f),n7=U.filter(x=>x.left<=7).length,cn={a:L('uydu','satellite'),p:L('roket gövdesi','rocket body'),d:L('enkaz','debris')};
  const day=t=>new Date(t).toLocaleDateString(S.lang==='en'?'en-GB':'tr-TR',{day:'numeric',month:'short'}),rng=x=>{const a=Date.now()+Math.max(0,x.left-x.err)*864e5,b=Date.now()+(x.left+x.err)*864e5;return day(a)===day(b)?day(a):`${day(a)} – ${day(b)}`},rows=B.slice(0,DEC.all?60:10);
  el.innerHTML=`<div class="card"><h3>${L('Yakında düşecek nesneler','Objects about to re-enter')}</h3>
   <p class="lead">${L(`Takip verisine göre önümüzdeki 60 günde yaklaşık ${fmt(U.length,0)} nesne kendiliğinden atmosfere girecek; ${fmt(n7,0)} tanesi bir hafta içinde. Ayrıca Starlink gibi filoların ${fmt(F.length,0)} uydusu 300 km’nin altında alçalıyor; bunların çoğu planlı iniştir. Küçük nesneler yere ulaşmadan yanar.`,`Tracking data suggests about ${fmt(U.length,0)} objects will re-enter on their own in the next 60 days, ${fmt(n7,0)} of them within a week. Another ${fmt(F.length,0)} satellites of fleets such as Starlink are coming down below 300 km, mostly on purpose. Small objects burn up before reaching the ground.`)}</p>
   <div class="row" style="margin:8px 0 10px"><div class="seg" role="radiogroup" aria-label="${L('Süzgeç','Filter')}">${[['all',L('Hepsi','All')],['a',L('Uydular','Satellites')],['p',L('Roketler','Rocket bodies')],['d',L('Enkaz','Debris')],['f',L('Filolar','Fleets')]].map(([v,n])=>`<label><input type="radio" name="decf" value="${v}" ${DEC.f===v?'checked':''}><span>${n}</span></label>`).join('')}</div></div>
   ${rows.length?`<div class="tbl"><table class="lst"><thead><tr><th>${L('Nesne','Object')}</th><th>${L('Tahmini düşüş','Expected re-entry')}</th><th>${L('İrtifa','Altitude')}</th><th><span class="sr">${L('İşlem','Action')}</span></th></tr></thead><tbody>${rows.map(x=>`<tr><td><b>${esc(x.o.n)}</b><br><span class="muted small">${cn[x.o.cls]}${x.fleet?` · ${L('planlı iniş olabilir','may be a planned descent')}`:''}</span></td><td class="n">${rng(x)}</td><td class="n">${fmt(x.o.per,0)}–${fmt(x.o.apo,0)} km</td><td><button class="btn sm" data-dec="${esc(x.o.id)}" aria-label="${L('Kürede göster','Show on globe')}: ${esc(x.o.n)}">${L('Kürede göster','Show on globe')}</button></td></tr>`).join('')}</tbody></table></div>`:`<p class="muted">${L('Bu türde nesne yok.','None of this kind.')}</p>`}
   ${B.length>10?`<p style="margin-top:8px"><button class="btn sm" id="btnDecAll">${DEC.all?L('Kısalt','Show fewer'):L(`Daha fazla göster (${Math.min(60,B.length)})`,`Show more (${Math.min(60,B.length)})`)}</button></p>`:''}
   <p class="muted small">${L('Tahmindir: alçalma hızı ve atmosferin ölçek yüksekliğinden hesaplanır, hata payı yaklaşık %25’tir. Motorunu kullanan uydularda yanılabilir. Nereye düşeceği ancak son saatlerde belli olur.','An estimate from the rate of descent and the scale height of the atmosphere, with an error of about 25%. It can be wrong for satellites that use their engine. Where an object comes down is only known in the last hours.')}</p></div>`}
// Kürede bir nesneye git (listelerden ortak kullanım)
function showOnGlobe(id){whenGlobe(()=>{const i=POP.objs.findIndex(o=>o.id===id);if(i<0)return toast(L('Nesne listede bulunamadı.','Object not found in the list.'));if(GL.sim){recAbort();simEnd()}if(G.kess)kessEnd();select({kind:'pop',i});followSel();if(innerWidth<900)toggleFull(true);else $('#orbit3d').scrollIntoView({behavior:'smooth',block:'nearest'})})}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.dec)showOnGlobe(b.dataset.dec);else if(b.id==='btnDecAll'){DEC.all=!DEC.all;outDecay()}});
document.addEventListener('change',e=>{if(e.target.name==='decf'){DEC.f=e.target.value;outDecay()}});
