'use strict';
/* "Ne zaman geçer?": seçilen yerden 48 saatlik geçişler, ve kullanıcının kendi yer istasyonları.
   Gerçek nesneler SGP4 ile, tasarlanan uydu dairesel yörünge + J2 ile yayılır (henüz yörüngede olmadığı için saatleri temsilidir).
   Gözle görülebilir: yerde hava karanlık (Güneş < −6°), uydu Güneş alıyor ve en az 20° yükseliyor. */

const CITIES=[['Ankara',39.93,32.86],['İstanbul',41.01,28.98],['İzmir',38.42,27.14],['Antalya',36.9,30.7],['Adana',37,35.32],['Bursa',40.18,29.06],['Diyarbakır',37.91,40.24],['Erzurum',39.9,41.27],['Konya',37.87,32.48],['Samsun',41.29,36.33],['Trabzon',41,39.72],['Van',38.49,43.38],['London',51.51,-.13],['Berlin',52.52,13.4],['New York',40.71,-74.01],['Tokyo',35.68,139.69]];
const PASS={city:0,sat:'mine',me:null,el:10,key:''};
const passSats=()=>{
  const o=[['mine',S.m.name||L('Sizin uydunuz','Your satellite')]],F=[[/^ISS \(ZARYA\)/,L('Uluslararası Uzay İstasyonu','International Space Station')],[/^CSS \(TIANHE/,'Tiangong'],[/^HST$/,'Hubble'],[/^GOKTURK[ -]?1/,'Göktürk-1'],[/^GOKTURK[ -]?2/,'Göktürk-2'],[/^IMECE/,'İMECE']];
  if(TLE)for(const[r,n]of F){const q=TLE.objs.find(x=>r.test(x.n));if(q)o.push([q.id,n,q])}
  const pk=PASS.pick&&TLE&&(tleAll().find(x=>x.id&&x.id===PASS.pick.id)||tleAll().find(x=>x===PASS.pick)); // her zaman güncel elemanlar
  if(pk&&!o.some(x=>x[0]===pk.id))o.push([pk.id,pk.n,pk]);return o};
function passPV(q){ // zaman (ms) → ECI konumu (km)
  if(!q)return t=>ellPV(RE+LAST.h,LAST.o.e,LAST.inc,raan0(S,LAST)*D2R,0,t,GL.t0??=MINE_T0);
  let rec=null;try{if(window.satellite)rec=satellite.json2satrec(omm({...q,k:oK(q)}))}catch(e){}
  return t=>{if(rec){try{const p=satellite.propagate(rec,new Date(t));if(p&&p.position&&typeof p.position==='object')return [p.position.x,p.position.y,p.position.z]}catch(e){}}return anaPV(q,t).slice(0,3)}}
function obsFrame(lat,lon){ // gözlemci: WGS84 elipsoidinde konum ve yerel eksenler (yukarı, doğu, kuzey)
  const f=lat*D2R,l=lon*D2R,e2=.00669438,N=RE/Math.sqrt(1-e2*Math.sin(f)**2);
  return {o:[N*Math.cos(f)*Math.cos(l),N*Math.cos(f)*Math.sin(l),N*(1-e2)*Math.sin(f)],u:[Math.cos(f)*Math.cos(l),Math.cos(f)*Math.sin(l),Math.sin(f)],e:[-Math.sin(l),Math.cos(l),0],n:[-Math.sin(f)*Math.cos(l),-Math.sin(f)*Math.sin(l),Math.cos(f)]}}
const toEcef=(p,g)=>[p[0]*Math.cos(g)+p[1]*Math.sin(g),-p[0]*Math.sin(g)+p[1]*Math.cos(g),p[2]];
function lookAng(F,pv,t){const d=add(toEcef(pv(t),gmstAt(t)),F.o,-1),r=Math.hypot(...d);return {el:Math.asin(dot(d,F.u)/r)/D2R,az:(Math.atan2(dot(d,F.e),dot(d,F.n))/D2R+360)%360,r}}
function passList(F,pv,t0,hours,elMin){
  const out=[],step=30e3,end=t0+hours*3600e3,up=t=>lookAng(F,pv,t).el>elMin;
  const root=(a,b)=>{const s=up(a);for(let i=0;i<14;i++){const m=(a+b)/2;up(m)===s?a=m:b=m}return (a+b)/2};
  let rise=up(t0)?t0:null;
  for(let t=t0+step;t<=end&&out.length<40;t+=step){const e=up(t);
    if(e&&rise==null)rise=root(t-step,t);
    else if(!e&&rise!=null){const set=root(t-step,t);let a=rise,b=set;for(let i=0;i<24;i++){const m1=a+(b-a)/3,m2=b-(b-a)/3;lookAng(F,pv,m1).el<lookAng(F,pv,m2).el?a=m1:b=m2}
      const tm=(a+b)/2,q=lookAng(F,pv,tm),su=sunEci(tm),se=Math.asin(dot(toEcef(su,gmstAt(tm)),F.u))/D2R,p=pv(tm),k=dot(p,su),lit=k>0||Math.hypot(...add(p,su,-k))>RE;
      out.push({t0:rise,t1:set,tm,el:q.el,r:q.r,a0:lookAng(F,pv,rise).az,a1:lookAng(F,pv,set).az,eye:se<-6&&lit&&q.el>20,night:se<-6});rise=null}}
  return out}
const passSig=C=>[PASS.sat,C.join(),PASS.el,S.lang,tleV,PASS.sat==='mine'?[LAST.h,LAST.o.e,LAST.inc,raan0(S,LAST)].join('|'):'',S.m.name,Math.floor(Date.now()/6e5),!!window.satellite].join('|'); // liste bu değişince yeniden hesaplanır
const AZN={tr:'K KD D GD G GB B KB',en:'N NE E SE S SW W NW',de:'N NO O SO S SW W NW',fr:'N NE E SE S SO O NO',es:'N NE E SE S SO O NO',pt:'N NE L SE S SO O NO',fi:'P KO I KA E LO L LU'};
const azN=a=>AZN[S.lang].split(' ')[Math.round(a/45)%8];
function outPasses(){
  const el=$('#passBox');if(!el||!LAST)return;if(S.tab!=='engineering'){PASS.dirty=true;return}PASS.dirty=false;
  const sats=passSats();if(!sats.some(x=>x[0]===PASS.sat))PASS.sat='mine';const sel=sats.find(x=>x[0]===PASS.sat),C=PASS.city==='me'&&PASS.me?[L('Konumum','My location'),...PASS.me]:CITIES[PASS.city]||CITIES[0];
  const key=passSig(C);if(key===PASS.key&&el.innerHTML)return;PASS.key=key;
  const P=passList(obsFrame(C[1],C[2]),passPV(sel[2]),Date.now(),48,PASS.el),dt=t=>new Date(t).toLocaleString(dLoc(),{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}),next=(PASS.list=P,PASS.info=[sel[1],C[0]],P[0]),min0=PASS.next=P[0]?P[0].t1:0,min=p=>fmt((p.t1-p.t0)/60e3,1);
  const rows=P.slice(0,12).map(p=>`<tr><td>${dt(p.t0)}</td><td class="n">${min(p)} ${L('dk','min')}</td><td class="n">${fmt(p.el,0)}°</td><td class="n">${azN(p.a0)} → ${azN(p.a1)}</td><td class="n">${fmt(p.r,0)} km</td><td>${p.eye?`<b class="t-good" style="color:var(--tone)">${L('gözle görülür','visible to the eye')}</b>`:p.night?L('gece','night'):L('gündüz','day')}</td></tr>`).join('');
  el.innerHTML=`<div class="card"><h3>${L('Uydu üstümden ne zaman geçecek?','When will the satellite pass over?')}</h3><p class="lead">${L('Önümüzdeki 48 saatte seçtiğiniz yerden görülebilecek geçişler. Saatler cihazınızın saat dilimindedir.','Passes over your chosen place in the next 48 hours, in your device’s time zone.')}</p>
   <div class="grid"><div class="fld"><label for="psCity">${L('Yer','Place')}</label><div class="inp"><select id="psCity">${CITIES.map((c,i)=>`<option value="${i}" ${PASS.city===i?'selected':''}>${c[0]}</option>`).join('')}<option value="me" ${PASS.city==='me'?'selected':''}>${L('Bulunduğum yer','My location')}</option></select></div></div>
    <div class="fld"><label for="psSat">${L('Uydu','Satellite')}</label><div class="inp"><select id="psSat">${sats.map(([id,n])=>`<option value="${esc(id)}" ${id===PASS.sat?'selected':''}>${esc(n)}</option>`).join('')}</select></div><small>${L('Kürede bir uyduya tıklayıp “Ne zaman geçer?” diyerek de seçebilirsiniz.','You can also click a satellite on the globe and choose “When does it pass?”.')}</small></div>
    <div class="fld"><label for="psEl">${L('En düşük yükseklik','Minimum elevation')}</label><div class="inp"><select id="psEl">${[5,10,20,30,45].map(v=>`<option value="${v}" ${v===PASS.el?'selected':''}>${v}°</option>`).join('')}</select></div></div></div>
   ${next?`<p class="nextp"><small>${L('Sıradaki geçiş','Next pass')}</small><b>${dt(next.t0)}</b><span>${L(`${min(next)} dakika sürer, en çok ${fmt(next.el,0)}° yükselir`,Tx`lasts ${min(next)} minutes and climbs to ${fmt(next.el,0)}°`)}</span></p>
    <div class="tbl"><table class="ps"><thead><tr><th>${L('Başlangıç','Start')}</th><th>${L('Süre','Duration')}</th><th>${L('En yüksek','Highest')}</th><th>${L('Yön','Direction')}</th><th>${L('Uzaklık','Distance')}</th><th>${L('Koşul','Conditions')}</th></tr></thead><tbody>${rows}</tbody></table></div><p><button class="btn sm" id="psIcs">${L('Takvime ekle (.ics)','Add to calendar (.ics)')}</button></p>${P.length>12?`<p class="muted small">${L(`${P.length} geçişin ilk 12’si.`,Tx`First 12 of ${P.length} passes.`)}</p>`:''}`
    :`<ul class="notes">${li('t-warn',L('Bu yerden 48 saat içinde geçiş yok.','No pass over this place in 48 hours.'),L('Yörünge eğimi bu enlem için çok düşük olabilir.','The inclination may be too low for this latitude.'))}</ul>`}
   ${PASS.sat==='mine'?`<p class="muted small">${L('Uydunuz henüz yörüngede olmadığı için saatler temsilidir; günlük geçiş sayısı ve süreleri gerçekçidir.','Your satellite is not in orbit yet, so the times are illustrative; the number and length of passes are realistic.')}</p>`:''}</div>`}
function passFromGlobe(o){PASS.pick=o;PASS.sat=o.id;PASS.key='';toggleFull(false);showTab('engineering');outPasses();foldOpen($('#passBox .card'));$('#passBox')?.scrollIntoView({behavior:soft(),block:'start'})}
document.addEventListener('change',e=>{const t=e.target;
  if(t.id==='psSat')PASS.sat=t.value;else if(t.id==='psEl')PASS.el=+t.value;
  else if(t.id==='psCity'){if(t.value==='me'&&!PASS.me){const no=()=>{toast(L('Konum alınamadı; listeden bir şehir seçin.','Location is not available; pick a city.'));PASS.key='';outPasses()};if(!navigator.geolocation)return no();
      navigator.geolocation.getCurrentPosition(p=>{PASS.me=[p.coords.latitude,p.coords.longitude];PASS.city='me';outPasses()},no,{timeout:10000});return}PASS.city=t.value==='me'?'me':+t.value}
  else return;outPasses()});

document.addEventListener('click',e=>{if(!e.target.closest('#psIcs')||!PASS.list?.length)return;const [n,pl]=PASS.info,own=PASS.sat==='mine'?' '+L('Uydunuz henüz yörüngede olmadığı için saatler temsilidir; günlük geçiş sayısı ve süreleri gerçekçidir.','Your satellite is not in orbit yet, so the times are illustrative; the number and length of passes are realistic.'):'';
  saveFile(`leo-imt-${fileW('gecis','passes')}-${slug()}.ics`,icsOf(PASS.list,{id:String(PASS.sat).replace(/\W/g,'')||'sat',place:pl,title:p=>L(`${n} geçişi, en çok ${fmt(p.el,0)}°`,Tx`${n} pass, up to ${fmt(p.el,0)}°`),desc:p=>`${azN(p.a0)} → ${azN(p.a1)}, ${fmt(p.r,0)} km. ${p.eye?L('gözle görülür','visible to the eye'):p.night?L('gece','night'):L('gündüz','day')}.${own}`}),'text/calendar')});

// Sıradaki geçiş bittiğinde liste kendiliğinden yenilenir
setInterval(()=>{if(!document.hidden&&S&&S.tab==='engineering'&&PASS.next&&Date.now()>PASS.next&&!$('#passBox')?.contains(document.activeElement)){PASS.key='';outPasses()}},30e3);

/* ---------- kendi yer istasyonlarım ---------- */
function stSync(){ // S.eng.cst → ST sözlüğü; açık/kapalı durumu diğer istasyonlar gibi S.eng.st üzerinden çalışır
  const want=new Set(S.eng.cst.map(c=>'c_'+c.id));
  for(const k of Object.keys(ST))if(k.startsWith('c_')&&!want.has(k))delete ST[k];
  for(const k of Object.keys(S.eng.st))if(k.startsWith('c_')&&!want.has(k))delete S.eng.st[k];
  S.eng.cst.forEach(c=>{const k='c_'+c.id;ST[k]=[c.n,c.lat,c.lon];if(typeof S.eng.st[k]==='boolean')c.on=S.eng.st[k];else S.eng.st[k]=c.on})}
const cstForm=()=>`<details class="cst" ${S.eng.cst.length?'open':''}><summary>${L('Kendi istasyonumu ekle','Add my own station')}</summary>
  <p class="muted small">${L('Koordinatları yazın ya da aşağıdaki yer izi haritasında bir noktaya tıklayın.','Type the coordinates or click a point on the ground track map below.')}</p>
  <div class="cstf"><div class="inp"><input id="csN" maxlength="24" placeholder="${L('Ad','Name')}" aria-label="${L('İstasyon adı','Station name')}"></div><div class="inp"><input id="csLa" type="number" min="-90" max="90" step="0.01" placeholder="${L('Enlem','Latitude')}" aria-label="${L('Enlem','Latitude')}"><span class="unit">°</span></div><div class="inp"><input id="csLo" type="number" min="-180" max="180" step="0.01" placeholder="${L('Boylam','Longitude')}" aria-label="${L('Boylam','Longitude')}"><span class="unit">°</span></div><button class="btn" id="csAdd">${L('Ekle','Add')}</button></div>
  ${S.eng.cst.length?`<div class="row" style="margin-top:8px">${S.eng.cst.map(c=>`<button class="btn sm" data-csdel="${c.id}" aria-label="${L('Sil','Remove')}: ${esc(c.n)}">${esc(c.n)} ✕</button>`).join('')}</div>`:''}</details>`;
document.addEventListener('click',e=>{const t=e.target,b=t.closest('button');
  if(t.id==='gmap'){if(IMG.pick)return imgPick(e,t);const d=$('.cst');if(!d)return;const r=t.getBoundingClientRect(),la=90-(e.clientY-r.top)/r.height*180,lo=(e.clientX-r.left)/r.width*360-180;
    d.open=true;$('#csLa').value=la.toFixed(2);$('#csLo').value=lo.toFixed(2);if(!$('#csN').value)$('#csN').value=`${L('İstasyon','Station')} ${S.eng.cst.length+1}`;
    toast(L('Nokta seçildi. Adını yazıp “Ekle”ye basın.','Point selected. Name it and press “Add”.'));foldOpen(d);d.scrollIntoView({behavior:soft(),block:'center'});$('#csN').focus({preventScroll:true});$('#csN').select();return}
  if(!b)return;
  if(b.dataset.csdel){S.eng.cst=S.eng.cst.filter(c=>c.id!==b.dataset.csdel);stSync();renderForms();update()}
  else if(b.id==='csAdd'){const la=$('#csLa').value,lo=$('#csLo').value,c=la!==''&&lo!==''?cleanStation({id:Date.now().toString(36),n:$('#csN').value||L('İstasyon','Station'),lat:la,lon:lo}):null;
    if(!c)return toast(L('Geçerli bir enlem (−90…90) ve boylam (−180…180) girin.','Enter a valid latitude (−90…90) and longitude (−180…180).'));
    if(S.eng.cst.length>=12)return toast(L('En çok 12 istasyon eklenebilir.','You can add up to 12 stations.'));
    S.eng.cst.push(c);S.example=false;stSync();renderForms();update();toast(L(`“${c.n}” eklendi.`,Tx`Added “${c.n}”.`))}});
addEventListener('libs-ready',()=>outPasses()); // SGP4 hazır olunca saatler yeniden hesaplanır
