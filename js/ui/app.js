'use strict';
/* Yüklenebilir uygulama: sw.js'i kaydeder ve tarayıcı izin verdiğinde "Yükle" düğmesini gösterir.
   Yalnız yayındaki sitede (https) çalışır; geliştirirken eski dosya görünmesin diye localhost'ta ?sw ile açılır. */
(()=>{
  // Grafik ve PDF kütüphaneleri açılıştan sonra, boş zamanda iner; veri tasarrufu açıksa yalnız gerekince
  SPLASH.done.then(()=>setTimeout(()=>{if(!navigator.connection?.saveData)extLib('Plotly').catch(()=>{}).then(()=>extLib('jspdf')).catch(()=>{})},4000));
  const ok='serviceWorker' in navigator&&(location.protocol==='https:'||/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&/[?&]sw\b/.test(location.search));let ask=null;
  const btn=()=>$('#btnInst');
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;if(btn())btn().hidden=false});
  addEventListener('appinstalled',()=>{ask=null;if(btn())btn().hidden=true;toast(L('Uygulama yüklendi. İnternet olmadan da açılır.','App installed. It also opens without internet.'))});
  document.addEventListener('click',async e=>{if(!e.target.closest('#btnInst')||!ask)return;const a=ask;ask=null;btn().hidden=true;a.prompt();await a.userChoice});
  const off=()=>toast(L('İnternet yok. Son kaydedilen verilerle çalışmaya devam edebilirsiniz.','You are offline. You can keep working with the last saved data.'));addEventListener('offline',off);
  if(!ok)return;
  navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(r=>{
    // Sayfanın dış sunuculardan indirdiği kütüphane ve dokular da çevrimdışı kullanım için saklanır
    const send=()=>r.active?.postMessage({type:'keep',urls:performance.getEntriesByType('resource').map(x=>x.name).filter(u=>/^https:\/\/(cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com)\//.test(u)||u.startsWith(new URL('js/i18n/',document.baseURI).href))});
    setTimeout(send,6000);setTimeout(send,25000)}).catch(()=>{});
  if(navigator.onLine===false)off();
})();
