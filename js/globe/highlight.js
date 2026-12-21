'use strict';
/* Öne çıkarma: katman menüsünden bir filo ya da "yörüngenizin yüksekliği" seçilince o nesneler parlak çizilir, gerisi soluklaşır.
   Yükseklik seçeneği Risk adımındaki yoğunlukla aynı kuralı kullanır: yerberi–yeröte aralığı sizinkine 25 km'den fazla uzak olmayanlar.
   Filolar katalogdaki ada göre ayrılır; roket gövdeleri ve enkaz filoya sayılmaz. Hesapları etkilemez. */
const HL={k:'',key:'',idx:[],pts:null,on:false,st:null},HL_KM=25;
const HL_SET=()=>[['shell',L(`Yörüngenizin yüksekliği (±${HL_KM} km)`,Tx`Your altitude (±${HL_KM} km)`)],['star','Starlink',/^STARLINK/],['onew','OneWeb',/^ONEWEB/],['kuip','Kuiper',/^KUIPER/],
  ['chin',L('Qianfan ve Guowang (Çin)','Qianfan and Guowang (China)'),/^(QIANFAN|HULIANWANG)/],['nav',L('Konumlama: GPS, Galileo, GLONASS, BeiDou','Navigation: GPS, Galileo, GLONASS, BeiDou'),/^NAVSTAR|^GPS |GALILEO|GLONASS|^BEIDOU/],['tr',L('Türk uyduları','Turkish satellites'),SOC_TR]];
const hlShell=(o,lo,hi)=>Math.max(o.per-hi,lo-o.apo)<=HL_KM;
function hlPick(objs,k,R){ // seçilen kümedeki nesneler ve özeti
  const re=HL_SET().find(x=>x[0]===k)?.[2],lo=R.o.per,hi=R.o.apo,idx=[],n={a:0,p:0,d:0},alt=[];let near=0;
  objs.forEach((o,i)=>{const s=hlShell(o,lo,hi);if(k==='shell'?!s:!re||o.cls!=='a'||!re.test(o.n))return;idx.push(i);n[o.cls]++;alt.push(o.alt);if(s)near++});
  alt.sort((a,b)=>a-b);return {idx,n,near,med:alt.length?alt[alt.length>>1]:null}}
const hlName=()=>HL_SET().find(x=>x[0]===HL.k)?.[1]||'';
function hlText(s){
  if(HL.k==='shell')return L(`${fmt(s.n.a,0)} uydu, ${fmt(s.n.d,0)} enkaz, ${fmt(s.n.p,0)} roket gövdesi`,Tx`${fmt(s.n.a,0)} satellites, ${fmt(s.n.d,0)} debris, ${fmt(s.n.p,0)} rocket bodies`);
  if(!s.idx.length)return L('takip verisinde yok','not in the tracking data');
  return L(`${fmt(s.n.a,0)} uydu, ortanca yükseklik ${fmt(s.med,0)} km`,Tx`${fmt(s.n.a,0)} satellites, median altitude ${fmt(s.med,0)} km`)+' · '+(s.near?L(`yörüngenize ±${HL_KM} km: ${fmt(s.near,0)}`,Tx`within ±${HL_KM} km of your orbit: ${fmt(s.near,0)}`):L('yörüngenizin yakınından geçen yok','none near your orbit'))}
function hlSet(k){
  HL.k=k;HL.key='';if(k&&LAST){const need=new Set(hlPick(POP.objs,k,LAST).idx.map(i=>popC(POP.objs[i])));for(const c of need)LAY[c]=true} // kapalı katmandaki filo da görünsün
  if(!k)hlOff();applyLayers();layersUI()}
function hlOff(){HL.on=false;if(HL.pts)HL.pts.visible=false;$('#glHl').hidden=true;if(!GL.sim&&!G.kess)for(const c of POPC)POP.pts[c].material.opacity=.9}
// globe.js → loop: konumlar popFrame ile aynı biçimde hesaplanır; seçim yokken hiçbir iş yapmaz
function hlFrame(){
  if(!HL.k)return;const chip=$('#glHl');if(GL.sim||G.kess||G.insp||G.eye||G.quake||SHOW.on||!LAST||!POP.P){if(HL.on){HL.on=false;HL.pts.visible=false;chip.hidden=true;if(!GL.sim&&!G.kess)for(const c of POPC)POP.pts[c].material.opacity=.9}return}
  const key=[HL.k,POP.v,LAST.o.per,LAST.o.apo,S.lang,...POPC.map(c=>+LAY[c])].join();
  if(!HL.pts){HL.pts=new THREE.Points(new THREE.BufferGeometry(),new THREE.PointsMaterial({color:0xffe08a,size:4,sizeAttenuation:false,depthWrite:false}));HL.pts.frustumCulled=false;G.scene.add(HL.pts)}
  if(key!==HL.key){HL.key=key;HL.st=hlPick(POP.objs,HL.k,LAST);HL.idx=HL.st.idx.filter(i=>LAY[popC(POP.objs[i])]);HL.pts.geometry.dispose();HL.pts.geometry=new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(Math.max(1,HL.idx.length)*3),3));HL.pts.geometry.setDrawRange(0,HL.idx.length);
    chip.innerHTML=`<i></i><span><b>${esc(hlName())}</b> ${esc(hlText(HL.st))}</span><button class="gl-b" data-gl="hl:" aria-label="${L('Öne çıkarmayı kapat','Remove highlight')}">✕</button>`}
  HL.pts.material.size=HL.idx.length>4000?3:4;if(!HL.on){HL.on=true;HL.pts.visible=true;chip.hidden=false}for(const c of POPC)POP.pts[c].material.opacity=.2;
  const at=HL.pts.geometry.attributes.position,a=at.array,dt=(CLK.t-POP.tw)/1000,{P,Q,W}=POP;
  HL.idx.forEach((i,j)=>{const w=W[i];if(!(w===w)){a[3*j]=a[3*j+1]=a[3*j+2]=1e5;return}const c=Math.cos(w*dt),s=Math.sin(w*dt);a[3*j]=(P[3*i]*c+Q[3*i]*s)*KM;a[3*j+1]=(P[3*i+2]*c+Q[3*i+2]*s)*KM;a[3*j+2]=-(P[3*i+1]*c+Q[3*i+1]*s)*KM});at.needsUpdate=true}
const hlSelect=()=>`<label class="gl-hls" for="glHlSel">${L('Öne çıkar','Highlight')}<select id="glHlSel" class="gl-b"><option value="">${L('Hiçbiri','None')}</option>${HL_SET().map(([k,n])=>`<option value="${k}" ${HL.k===k?'selected':''}>${esc(n)}</option>`).join('')}</select></label>`;
document.addEventListener('change',e=>{if(e.target.id==='glHlSel'){hlSet(e.target.value);$('#glHlSel')?.focus({preventScroll:true})}});
