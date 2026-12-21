'use strict';
/* Sitede arama (üstteki düğme ya da Ctrl+K): girdi kutuları, seçenekler ve sonuç kartları dokuz adımda birden aranır; seçilen yere gidilir.
   Girdiler ve çizilmiş kartlar sayfadan okunur. Sonuç kartları adım açılınca çizildiği için başlıkları FIND_CARDS listesinde de durur:
   [adım, kutunun kimliği, başlık]. Yeni sonuç kartını buraya da yazın; tests/browser.mjs her satırın gerçekten bulunduğunu dener. */
const FIND_CARDS=()=>[
  ...[L('İrtifa cetveli','Altitude ruler'),L('Yörünge değerlendirmesi','Orbit assessment'),L('İrtifa taraması','Altitude scan')].map(t=>['mission','out-mission',t]),
  ...[L('Yer izi haritası','Ground track map'),L('Kapsama sonucu','Coverage result'),L('Yer istasyonu teması','Ground station contact'),L('İstasyonlar filoya yetiyor mu?','Can the stations serve the whole fleet?'),L('Bağlantı bütçesi','Link budget'),L('Güç bütçesi','Power budget'),L('Yakıt bütçesi','Propellant budget'),L('Kütle bütçesi','Mass budget'),L('Yönelim kontrolü','Attitude control'),L('Isı dengesi','Thermal balance'),L('Radyasyon dozu','Radiation dose')].map(t=>['engineering','out-engineering',t]),
  ['engineering','quakeBox',L('Afet senaryosu: ilk görüntü kaç dakikada gelir?','Disaster scenario: how soon does the first image arrive?')],['engineering','skyBox',L('Şu anda üstünüzden geçenler','What is passing overhead now')],['engineering','passBox',L('Uydu üstümden ne zaman geçecek?','When will the satellite pass over?')],
  ...[L('Yörüngeden çıkış uygunluğu','De-orbit compliance'),L('Yere düşen parçaların riski','Risk from falling debris'),L('Fırlatmanın karbon salımı','Carbon from the launch')].map(t=>['sustainability','out-sustainability',t]),
  ...[L('Senaryo analizi','Scenario analysis'),L('Duyarlılık','Sensitivity'),L('Monte Carlo benzetimi','Monte Carlo simulation'),L('Birim ekonomisi','Unit economics')].map(t=>['finance','out-finance',t]),
  ['finance','goalBox',L('Hedefe göre öneri','Suggestion for a goal')],['finance','lvBox',L('Hangi roketle fırlatılır?','Which rocket could launch it?')],
  ...[L('Uzay ortamı riskleri','Space environment risks'),L('Bu sayılar ne kadar kesin?','How certain are these numbers?'),L('Komşu nesneler (±50 km)','Neighbouring objects (±50 km)')].map(t=>['risk','out-risk',t]),
  ['risk','regBox',L('Risk listesi ve matrisi','Risk register and matrix')],['risk','socBox',L('Bu haftanın gerçek yakın geçişleri','Real close approaches this week')],['risk','conjBox',L('Çarpışma istatistiği ve simülatörü','Collision statistics and simulator')],['risk','avBox',L('Kaçınma manevrası','Avoidance manoeuvre')],['risk','stormBox',L('Güneş fırtınası senaryosu','Solar storm scenario')],['risk','decBox',L('Yakında düşecek nesneler','Objects about to re-enter')],['risk','kesBox',L('Zincirleme etki: bir çarpışma başkalarını doğurur mu?','Cascade: does one collision cause others?')],['risk','evBox',L('Yaşanmış olaylar','Events that really happened')],
  ['plan','out-plan',L('Yol haritası','Roadmap')],['results','out-results',L('Öncelikli adımlar','Priority actions')],['results','out-results',L('Güçlü ve zayıf yönler','Strengths and weaknesses')],['results','scanBox',L('En iyi tasarımı ara','Search for the best design')],
  ['compare','wtBox',L('Ağırlıkları değiştirirsek ne olur?','What if the weights were different?')]];
// Büyük/küçük harf, aksan ve Türkçe ı/i ayrımı gözetilmez
const findNorm=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/ß/g,'ss').replace(/\s+/g,' ').trim();
// Bütün sözcükler geçmeli. Sıra: başlığın başı, başlıkta sözcük başı, başlığın içi, yalnız açıklama
function findRank(list,q){const w=findNorm(q).split(' ').filter(Boolean);if(!w.length)return [];
  return list.map((x,i)=>{const t=findNorm(x.t),a=[t,findNorm(x.c||''),findNorm(x.d||'')].join(' ');if(!w.every(k=>a.includes(k)))return null;
    const all=w.every(k=>t.includes(k));return [x,!all?3:t.startsWith(w[0])?0:w.some(k=>(' '+t).includes(' '+k))?1:2,i]}).filter(Boolean).sort((a,b)=>a[1]-b[1]||a[2]-b[2]).map(r=>r[0])}
const findHead=h=>h.textContent.split(' · ')[0].trim(),FIND={list:[],hits:[],i:0};
function findIndex(){
  const out=[],seen=new Set(),add=x=>{const k=x.tab+'|'+findNorm(x.t);if(x.t&&!seen.has(k)){seen.add(k);out.push(x)}};
  $$('.panel').forEach(p=>{const tab=p.id.slice(2);
    p.querySelectorAll('.fld>label,.chk,.type').forEach(l=>{const id=l.htmlFor||l.querySelector('input')?.id,h=l.closest('.card')?.querySelector('h3');if(!id||!document.getElementById(id))return;
      const n=(l.querySelector('b')||l).cloneNode(true);n.querySelectorAll('.tag').forEach(e=>e.remove());add({tab,t:n.textContent.trim(),c:h?findHead(h):'',d:(l.matches('.fld>label')?l.parentElement:l).querySelector('small:not(.err)')?.textContent||'',id})});
    p.querySelectorAll('.card h3').forEach(h=>add({tab,t:findHead(h),d:[...h.parentElement.querySelectorAll(':scope>.lead,:scope>.row .btn')].map(e=>e.textContent).join(' '),box:h.closest('[id]').id}))});
  FIND_CARDS().forEach(([tab,box,t])=>add({tab,t,box}));return out}
function findTarget(x){if(x.id)return document.getElementById(x.id);const k=findNorm(x.t);return [...document.getElementById(x.box)?.querySelectorAll('h3')||[]].find(h=>findNorm(h.textContent).startsWith(k))}
function findOpen(){
  if(SHOW.on||$('dialog[open]')||tourI>=0)return;let d=$('#find');
  if(!d){d=document.createElement('dialog');d.id='find';document.body.append(d);d.addEventListener('input',findShow);
    d.addEventListener('click',e=>{if(e.target===d||e.target.closest('.wx'))return d.close();const o=e.target.closest('[role=option]');if(o)findGo(+o.dataset.i)});
    d.addEventListener('keydown',e=>{if(e.target.id!=='findIn')return;const n=FIND.hits.length,k={ArrowDown:1,ArrowUp:-1}[e.key];if(k&&n){e.preventDefault();FIND.i=(FIND.i+k+n)%n;findMark()}else if(e.key==='Enter'){e.preventDefault();findGo(FIND.i)}})}
  const t=L('Sitede ara','Search the site');d.setAttribute('aria-label',t);
  d.innerHTML=`<div class="find-h"><input id="findIn" type="text" enterkeyhint="search" role="combobox" aria-expanded="false" aria-controls="findList" aria-autocomplete="list" autocomplete="off" spellcheck="false" aria-label="${t}" placeholder="${L('Örneğin: arıza, vergi, radyasyon','For example: failure, tax, radiation')}"><button class="wx" type="button" aria-label="${L('Kapat','Close')}">✕</button></div><ul id="findList" role="listbox" aria-label="${L('Bulunanlar','Matches')}"></ul><p class="muted small" id="findMsg" role="status"></p>`;
  FIND.list=findIndex();d.showModal();$('#findIn').focus();findShow()}
function findShow(){const q=$('#findIn').value,step=t=>`${TABS.indexOf(t)+1}. ${$('#tab-'+t+' span').textContent}`;FIND.hits=findRank(FIND.list,q).slice(0,12);FIND.i=0;
  $('#findList').innerHTML=FIND.hits.map((x,i)=>`<li role="option" id="fo-${i}" data-i="${i}"><b>${esc(x.t)}</b><small>${esc([step(x.tab),x.c].filter(Boolean).join(' › '))}</small></li>`).join('');
  $('#findIn').setAttribute('aria-expanded',!!FIND.hits.length);$('#findMsg').textContent=!q.trim()?L('Bir ayarın ya da sonucun adını yazın.','Type the name of a setting or a result.'):FIND.hits.length?'':L('Eşleşen bir şey yok. Daha kısa bir sözcük deneyin.','Nothing matches. Try a shorter word.');findMark()}
function findMark(){$$('#findList li').forEach((e,i)=>{const on=i===FIND.i;e.setAttribute('aria-selected',on);if(on)e.scrollIntoView({block:'nearest'})});
  FIND.hits.length?$('#findIn').setAttribute('aria-activedescendant','fo-'+FIND.i):$('#findIn').removeAttribute('aria-activedescendant')}
function findGo(i){const x=FIND.hits[i];if(!x)return;$('#find').close();if($('.gl-wrap.full'))toggleFull(false);showTab(x.tab);
  let n=0;const go=()=>{const e=findTarget(x);if(!e)return ++n<60?setTimeout(go,50):$('#p-'+x.tab).scrollIntoView(); // kart kimi adımda bir sonraki karede çizilir
    foldOpen(e);for(let p=e.closest('details');p;p=p.parentElement.closest('details'))p.open=true;if(!x.id)e.tabIndex=-1;e.focus({preventScroll:true});
    const w=e.closest('.fld,.chk,.type')||e;w.scrollIntoView({block:x.id?'center':'start',behavior:soft()});if(!calm()){restart(w,'chg');setTimeout(()=>w.classList.remove('chg'),1000)}};
  requestAnimationFrame(go)}
document.addEventListener('click',e=>{if(e.target.closest('#btnFind'))findOpen()});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==='k'){e.preventDefault();findOpen()}});
