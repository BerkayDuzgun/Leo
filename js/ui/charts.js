'use strict';
/* Grafikler: 3B küre (Plotly), nakit grafiği, yer izi haritası */
/* ============ charts ============ */
let orbitKey='';
function orbPts(r,inc,raan,n=72,only){
  const i=inc*Math.PI/180,O=raan*Math.PI/180,X=[],Y=[],Z=[],us=only!=null?[only]:Array.from({length:n+1},(_,k)=>k*2*Math.PI/n);
  us.forEach(u=>{const cu=Math.cos(u),su=Math.sin(u);X.push(r*(cu*Math.cos(O)-su*Math.cos(i)*Math.sin(O)));Y.push(r*(cu*Math.sin(O)+su*Math.cos(i)*Math.cos(O)));Z.push(r*su*Math.sin(i))});
  return [X,Y,Z];
}
function landPath(ctx,sx,sy){ // rings are unwrapped across the antimeridian and drawn in three copies; a ring that circles a pole is closed through it
  LAND.forEach(poly=>[-360,0,360].forEach(sh=>{ctx.beginPath();
    poly.forEach(r=>{const pts=[];let pl=null,off=0;
      for(let i=0;i<r.length;i+=2){let lo=r[i]/10+off;if(pl!=null){if(lo-pl>180){off-=360;lo-=360}else if(lo-pl<-180){off+=360;lo+=360}}pl=lo;pts.push([lo,r[i+1]/10])}
      if(Math.abs(pts[pts.length-1][0]-pts[0][0])>300){const s=pts.reduce((a,p)=>a+p[1],0)<0?-90:90;pts.push([pts[pts.length-1][0],s],[pts[0][0],s])}
      pts.forEach(([lo,la],i)=>{const x=sx(lo+sh),y=sy(la);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.closePath()});
    ctx.fill('evenodd')}))}
let earthCache=null;
function earthMesh(){ // textured globe: land mask rasterised from the coastline data, rotated to the current sidereal angle
  if(earthCache)return earthCache;
  const W=720,H=360,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});
  g.fillStyle='#000';g.fillRect(0,0,W,H);g.fillStyle='#fff';landPath(g,lo=>(lo+180)*2,la=>(90-la)*2);
  const px=g.getImageData(0,0,W,H).data,x=[],y=[],z=[],col=[];
  for(let i=0;i<=180;i++){const lat=90-i,cl=Math.cos(lat*D2R),sl=Math.sin(lat*D2R),al=Math.abs(lat),rx=[],ry=[],rz=[],rc=[];
    for(let j=0;j<=360;j++){const a=(j-180)*D2R+GM;rx.push(RE*cl*Math.cos(a));ry.push(RE*cl*Math.sin(a));rz.push(RE*sl);
      const land=px[(Math.min(H-1,i*2)*W+Math.min(W-1,j*2))*4]>127;
      rc.push(land?(al>64?1:.5+.17*Math.max(0,1-Math.abs(al-23)/14)):(lat>82?.96:.04+.2*(1-al/90)))}
    x.push(rx);y.push(ry);z.push(rz);col.push(rc)}
  const cx=[],cy=[],cz=[],r=RE*1.003;
  LAND.forEach(p=>p.forEach(q=>{for(let i=0;i<=q.length;i+=2){const k=i%q.length,la=q[k+1]/10*D2R,a=q[k]/10*D2R+GM;cx.push(r*Math.cos(la)*Math.cos(a));cy.push(r*Math.cos(la)*Math.sin(a));cz.push(r*Math.sin(la))}cx.push(null);cy.push(null);cz.push(null)}));
  return earthCache={x,y,z,c:col,cx,cy,cz};
}
function tlePos(o,only){const a=RE+o.alt,n=o.mm*2*Math.PI/86400,dt=(T0-o.ep)/1000,od=-1.5*J2*(RE/a)**2*n*Math.cos(o.inc*D2R);
  return orbPts(a,o.inc,o.raan+od*dt/D2R,72,only?(o.u0*D2R+n*dt)%(2*Math.PI):undefined)}
function plotOrbit(R){
  const el=$('#orbit3d'),theme=cssv('--bg'),stSel=Object.keys(ST).filter(k=>S.eng.st[k]),key=[R.h,R.inc,R.count,S.eng.planes,S.m.name,S.lang,theme,stSel.join(','),tleV].join('|');
  const C={a:[cssv('--teal'),TLE?L('Uydu','Payload'):L('Aktif','Active')],p:[cssv('--muted'),TLE?L('Roket gövdesi','Rocket body'):L('Devre dışı','Defunct')],d:[cssv('--bad'),L('Enkaz','Debris')],u:[cssv('--accent'),S.m.name||L('Sizin yörüngeniz','Your orbit')]};
  $('#legend').innerHTML=Object.values(C).map(([c,n])=>`<span><i style="background:${c}"></i>${esc(n)}</span>`).join('')+`<span><i style="background:var(--ink);height:7px;width:7px;border-radius:50%"></i>${L('Yer istasyonu','Ground station')}</span>`;
  $('#orbitLede').textContent=TLE?L(`Döndürmek için sürükleyin. ${fmt(TLE.objs.length,0)} nesne ${tleSrc()}; konumlar sayfanın açıldığı ana göre yaklaşıktır.`,Tx`Drag to rotate. ${fmt(TLE.objs.length,0)} objects ${tleSrc(1)}; positions are approximate for the moment the page opened.`):L('Döndürmek için sürükleyin. Referans nesneler temsili bir katalogdur; gerçek veri için Risk adımından TLE yükleyin.','Drag to rotate. Reference objects are an illustrative catalogue; load a TLE file in the Risk step for real data.');
  if(GL.late)$('#orbitLede').textContent+=' '+L('3B küre yavaş bağlantı yüzünden hâlâ yükleniyor; gelince bu görünümün yerini alacak.','The 3D globe is still loading on a slow connection; it will replace this view when it arrives.');
  if(!window.Plotly&&!GL.nogl&&!plotOrbit.no)return void extLib('Plotly').catch(()=>{plotOrbit.no=true}).then(()=>{if(LAST&&!GL.ready)plotOrbit(LAST)});
  if(!window.Plotly||GL.nogl){$('#orbitLede').textContent=GL.late&&!GL.nogl?L('3B küre yavaş bağlantı yüzünden hâlâ yükleniyor; gelince bu görünümün yerini alacak.','The 3D globe is still loading on a slow connection; it will replace this view when it arrives.'):''; // çizim yok: “döndürmek için sürükleyin” denmez
    el.innerHTML=`<p class="muted small" style="padding:16px">${GL.nogl?L('Tarayıcınızda 3B çizim (WebGL) kapalı ya da desteklenmiyor. Tarayıcı ayarlarından donanım hızlandırmayı açın. Hesaplar ve raporlar etkilenmez.','3D drawing (WebGL) is off or not supported in your browser. Turn on hardware acceleration in the browser settings. Calculations and reports are unaffected.'):L('3B görünüm yüklenemedi (çevrimdışı olabilirsiniz). Hesaplar etkilenmez.','The 3D view could not load (you may be offline). Calculations are unaffected.')}</p>`;return}
  if(key===orbitKey)return; orbitKey=key;
  const E=earthMesh();
  const tr=[{type:'surface',x:E.x,y:E.y,z:E.z,surfacecolor:E.c,cmin:0,cmax:1,colorscale:[[0,'#0b2545'],[.24,'#1f5c99'],[.3,'#2a6ba5'],[.5,'#3f7d4e'],[.67,'#b3a26a'],[1,'#f1f4f7']],showscale:false,hoverinfo:'skip',lighting:{ambient:.9,diffuse:.4,specular:.04,roughness:.95,fresnel:.05}},
    {type:'scatter3d',mode:'lines',x:E.cx,y:E.cy,z:E.cz,line:{color:'rgba(255,255,255,0.5)',width:1},hoverinfo:'skip'}];
  if(stSel.length){const sx=[],sy=[],sz=[],r=RE*1.006;stSel.forEach(k=>{const la=ST[k][1]*D2R,a=ST[k][2]*D2R+GM;sx.push(r*Math.cos(la)*Math.cos(a));sy.push(r*Math.cos(la)*Math.sin(a));sz.push(r*Math.sin(la))});
    tr.push({type:'scatter3d',mode:'markers',x:sx,y:sy,z:sz,marker:{size:4.5,color:'#ffffff',line:{color:'#15223b',width:1.5}},text:stSel.map(k=>`<b>${esc(ST[k][0])}</b><br>${L('Yer istasyonu','Ground station')}`),hoverinfo:'text'})}
  if(TLE){const step=Math.ceil(TLE.objs.length/2500);
    ['a','p','d'].forEach(c=>{const mx=[],my=[],mz=[],tx=[],X=[],Y=[],Z=[];
      TLE.objs.forEach((o,i)=>{if(o.cls!==c||i%step)return;const[px,py,pz]=tlePos(o,true);mx.push(px[0]);my.push(py[0]);mz.push(pz[0]);tx.push(`<b>${esc(o.n)}</b><br>${fmt(o.alt,0)} km · ${fmt(o.inc,1)}°`)});
      (R.near||[]).forEach(q=>{if(!q.o||q.o.cls!==c)return;const[x,y,z]=tlePos(q.o);X.push(...x,null);Y.push(...y,null);Z.push(...z,null)});
      if(X.length)tr.push({type:'scatter3d',mode:'lines',x:X,y:Y,z:Z,line:{color:C[c][0],width:1.5},opacity:.6,hoverinfo:'skip'});
      if(mx.length)tr.push({type:'scatter3d',mode:'markers',x:mx,y:my,z:mz,marker:{size:2,color:C[c][0],opacity:.85},text:tx,hoverinfo:'text'})});
  }else ['a','p','d'].forEach(c=>{const X=[],Y=[],Z=[],mx=[],my=[],mz=[],tx=[];
    CAT.forEach((s,idx)=>{if(s[3]!==c)return;const raan=(idx*47)%360,r=RE+s[1],[x,y,z]=orbPts(r,s[2],raan);X.push(...x,null);Y.push(...y,null);Z.push(...z,null);
      const[px,py,pz]=orbPts(r,s[2],raan,1,(idx*2.399)%(2*Math.PI));mx.push(px[0]);my.push(py[0]);mz.push(pz[0]);tx.push(`<b>${esc(s[0])}</b><br>${s[1]} km · ${s[2]}°`)});
    tr.push({type:'scatter3d',mode:'lines',x:X,y:Y,z:Z,line:{color:C[c][0],width:1.5},opacity:.55,hoverinfo:'skip'},
            {type:'scatter3d',mode:'markers',x:mx,y:my,z:mz,marker:{size:3,color:C[c][0]},text:tx,hoverinfo:'text'})});
  const planes=R.count>1?Math.min(12,R.eng?R.eng.con.planes:1):1,X=[],Y=[],Z=[],mx=[],my=[],mz=[];
  for(let p=0;p<planes;p++){const raan=raan0(S,R)+p*360/planes/(R.inc>80&&R.inc<100?2:1),[x,y,z]=orbPts(RE+R.h,R.inc,raan);X.push(...x,null);Y.push(...y,null);Z.push(...z,null);
    const[px,py,pz]=orbPts(RE+R.h,R.inc,raan,1,.6+p*1.1);mx.push(px[0]);my.push(py[0]);mz.push(pz[0])}
  tr.push({type:'scatter3d',mode:'lines',x:X,y:Y,z:Z,line:{color:C.u[0],width:6},hoverinfo:'skip'},
          {type:'scatter3d',mode:'markers',x:mx,y:my,z:mz,marker:{size:6,color:C.u[0],symbol:'diamond'},text:`<b>${esc(C.u[1])}</b><br>${altS(R)} km · ${R.inc}°`,hoverinfo:'text'});
  const ax={visible:false};
  Plotly.react(el,tr,{scene:{xaxis:ax,yaxis:ax,zaxis:ax,aspectmode:'data',bgcolor:'rgba(0,0,0,0)',camera:{eye:{x:.82,y:.82,z:.52}},dragmode:'orbit'},showlegend:false,paper_bgcolor:'rgba(0,0,0,0)',margin:{l:0,r:0,t:0,b:0},hoverlabel:{font:{family:'IBM Plex Sans'}},uirevision:'keep'},{displayModeBar:false,responsive:true});
}
function finFig(R,pr){
  const F=R.fin,k=CUR().r,ys=F.base.all.map(r=>r.y),ink=pr?'#15223b':cssv('--ink'),mut=pr?'#5a667e':cssv('--muted'),line=pr?'#d6dde8':cssv('--line'),col=n=>pr?{bad:'#bf3a2b',good:'#1c8556',accent:'#e4572e'}[n]:cssv('--'+n);
  const ln=(x,n,c,d)=>({type:'scatter',mode:'lines+markers',x:ys,y:x.all.map(r=>+(r.cum*k).toFixed(2)),name:n,line:{color:c,width:d?1.5:3,dash:d||'solid'},marker:{size:d?4:6},hovertemplate:'%{y:.1f} '+cu()+'<extra>'+n+'</extra>'});
  return {data:[{type:'bar',x:ys,y:F.base.all.map(r=>+(r.net*k).toFixed(2)),name:L('Yıllık net (baz)','Annual net (base)'),marker:{color:mut,opacity:.35},hovertemplate:'%{y:.1f} '+cu()+'<extra></extra>'},
    ln(F.pess,L('Kötümser','Pessimistic'),col('bad'),'dot'),ln(F.opt,L('İyimser','Optimistic'),col('good'),'dot'),ln(F.base,L('Baz','Base'),col('accent'))],
   layout:{separators:{en:'.,',fr:', ',fi:', '}[S.lang]||',.',paper_bgcolor:pr?'#ffffff':'rgba(0,0,0,0)',plot_bgcolor:pr?'#ffffff':'rgba(0,0,0,0)',font:{color:ink,family:pr?'Arial':'IBM Plex Sans',size:12},margin:{l:64,r:10,t:8,b:36},
    xaxis:{title:{text:L('Yıl','Year'),font:{size:11,color:mut}},dtick:1,gridcolor:line,zeroline:false,fixedrange:true},yaxis:{ticksuffix:' '+cu(),gridcolor:line,zerolinecolor:ink,zerolinewidth:1.5,fixedrange:true},
    legend:{orientation:'h',y:1.12,x:0,font:{size:11}},hovermode:'x unified',bargap:.5}};
}
function plotFin(R){const el=$('#finChart');if(!el)return;
  if(!window.Plotly){const say=t=>{const e=$('#finChart');if(e&&!window.Plotly)e.innerHTML=`<p class="muted small" style="padding:16px">${t}</p>`};say(L('Grafik yükleniyor…','Loading the chart…'));
    extLib('Plotly').then(()=>{if(S.tab==='finance'&&LAST)plotFin(LAST)},()=>say(L('Grafik bileşeni yüklenemedi. Aşağıdaki tablo aynı değerleri gösterir.','The chart component could not load. The table below shows the same values.')));return}
  if(el.firstElementChild?.matches('p.muted'))el.textContent='';const f=finFig(R);Plotly.react(el,f.data,f.layout,{displayModeBar:false,responsive:true})}
let mapBase=null;
function outMap(R){
  $('#out-engineering').insertAdjacentHTML('afterbegin',`<div class="card"><h3>${L('Yer izi haritası','Ground track map')}</h3><p class="lead">${L('Kalın çizgi ilk üç tur, ince çizgi bir günün tamamı. Halkalar seçili istasyonların görüş alanıdır. Başlangıç boylamı keyfidir.','Bold line: the first three revolutions; thin line: a full day. Rings show where the selected stations can see the satellite. The starting longitude is arbitrary.')}</p><canvas id="gmap" width="1280" height="640" style="width:100%;height:auto;display:block;border-radius:6px" role="img" aria-label="${L('Yer izi haritası','Ground track map')}"></canvas></div>`);
  const g=$('#gmap').getContext('2d'),W=1280,H=640,sx=lo=>(lo+180)/360*W,sy=la=>(90-la)/180*H,acc=cssv('--accent'),teal=cssv('--teal'),ink=cssv('--ink');
  // Kıta katmanı her güncellemede yeniden çizilmez; temaya göre bir kez çizilip önbellekten kopyalanır.
  const bk=[cssv('--sunk'),cssv('--muted'),cssv('--line')].join('|');
  if(!mapBase||mapBase.k!==bk){const c=document.createElement('canvas');c.width=W;c.height=H;const b=c.getContext('2d');
    b.fillStyle=cssv('--sunk');b.fillRect(0,0,W,H);b.globalAlpha=.42;b.fillStyle=cssv('--muted');landPath(b,sx,sy);b.globalAlpha=1;
    b.strokeStyle=cssv('--line');b.lineWidth=1;b.beginPath();for(let lo=-150;lo<=150;lo+=30){b.moveTo(sx(lo),0);b.lineTo(sx(lo),H)}for(let la=-60;la<=60;la+=30){b.moveTo(0,sy(la));b.lineTo(W,sy(la))}b.stroke();mapBase={k:bk,c}}
  g.drawImage(mapBase.c,0,0);
  const poly=(pts,col,w,al)=>{g.strokeStyle=col;g.lineWidth=w;g.globalAlpha=al;g.beginPath();let px=null;pts.forEach(([lo,la])=>{const x=sx(lo),y=sy(la);if(px==null||Math.abs(x-px)>W/2)g.moveTo(x,y);else g.lineTo(x,y);px=x});g.stroke();g.globalAlpha=1};
  const a=RE+R.h,n=Math.sqrt(MU/a**3),ci=Math.cos(R.inc*D2R),si=Math.sin(R.inc*D2R),od=-1.5*J2*(RE/a)**2*n*ci,we=7.2921159e-5,P=2*Math.PI/n,nl=x=>((x+540)%360)-180;
  const track=(t0,t1)=>{const p=[];for(let t=t0;t<=t1;t+=30){const u=n*t,O=od*t,cu_=Math.cos(u),su=Math.sin(u),x=cu_*Math.cos(O)-su*ci*Math.sin(O),y=cu_*Math.sin(O)+su*ci*Math.cos(O);p.push([nl((Math.atan2(y,x)-we*t)/D2R),Math.asin(su*si)/D2R])}return p};
  poly(track(0,86400),acc,1.5,.3);poly(track(0,3*P),acc,3.5,1);
  const lam=R.eng.lam;g.font='500 22px "IBM Plex Sans",sans-serif';
  Object.keys(ST).filter(k=>S.eng.st[k]).forEach(k=>{const[nm,la,lo]=ST[k],f=la*D2R,ring=[];
    for(let b=0;b<=360;b+=4){const br=b*D2R,l2=Math.asin(Math.sin(f)*Math.cos(lam)+Math.cos(f)*Math.sin(lam)*Math.cos(br));ring.push([nl(lo+Math.atan2(Math.sin(br)*Math.sin(lam)*Math.cos(f),Math.cos(lam)-Math.sin(f)*Math.sin(l2))/D2R),l2/D2R])}
    poly(ring,teal,2.5,.9);g.fillStyle=teal;g.beginPath();g.arc(sx(lo),sy(la),6,0,7);g.fill();g.fillStyle=ink;g.fillText(nm,Math.min(sx(lo)+10,W-150),sy(la)+(la>70?26:-10))});
  g.fillStyle=acc;g.beginPath();g.arc(sx(0),sy(0),8,0,7);g.fill();
  // görüntüleme hedefi
  {const q=S.img,la=clamp(nz(q.lat),-90,90),lo=clamp(nz(q.lon),-180,180),dy=Math.max(5,nz(q.size)/2/111.2/180*H),dx=Math.max(5,dy/Math.max(.15,Math.cos(la*D2R)));g.strokeStyle=ink;g.lineWidth=3;g.strokeRect(sx(lo)-dx,sy(la)-dy,2*dx,2*dy);g.beginPath();g.moveTo(sx(lo)-dx-9,sy(la));g.lineTo(sx(lo)-dx,sy(la));g.moveTo(sx(lo)+dx,sy(la));g.lineTo(sx(lo)+dx+9,sy(la));g.stroke()}
}
