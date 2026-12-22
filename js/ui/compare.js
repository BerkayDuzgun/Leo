'use strict';
/* Karşılaştır adımı: seçilen iki tasarımın farklı girdileri ve sonuçları yan yana; kayıtlara ayırt edilebilir ad. */
let CMPD={a:0,b:-1}; // S.scenarios sırası; -1: açık proje
// Aynı adla ikinci kez kaydedilen tasarım “Ad (2)” olur, listede karışmaz
function scName(n,list){n=String(n||'').trim().slice(0,60)||L('Adsız','Untitled');if(!list.some(s=>s.name===n))return n;const b=n.replace(/ \(\d+\)$/,'').slice(0,54);let k=2;while(list.some(s=>s.name===`${b} (${k})`))k++;return `${b} (${k})`}
// Bir tasarımın girdi satırları ve sonuçları. Dil ve para birimi açık projeninki olur; yoksa her tutar farklı görünürdü.
function cmpSide(st){const keep=S;try{S=merge(defaults(),clone({...st,scenarios:[]}));S.lang=keep.lang;S.fin.cur=keep.fin.cur;S.fin.fx=clone(keep.fin.fx);const R=compute(S),b=R.fin.base,ys=L('yıl','yrs'),yn=v=>v?L('evet','yes'):L('hayır','no');
  return {rows:[...inputRows(R),[L('Mevzuat','Compliance'),R.reg.items.map(i=>[L(i.tr,i.en),yn(S.reg[i.k])])],[L('Notlar','Notes'),[...CANVAS().map(([k,l])=>[l,S.plan.canvas[k]||'–']),[L('Notlar','Notes'),S.plan.notes||'–']]]],
   out:[[L('Genel skor','Overall score'),R.overall],[L('Sürdürülebilirlik','Sustainability'),R.sus.score],[L('Finans','Finance'),R.fin.score],[L('Mevzuat','Compliance'),R.reg.score],[L('Risk dayanıklılığı','Risk resilience'),R.risk.res],[L('Toplam yatırım','Total investment'),b.capex*CUR().r,cu()],['NPV',b.npv*CUR().r,cu()],['IRR',b.irr==null?null:b.irr*100,'%'],[L('Geri dönüş','Payback'),b.payback,ys],[L('Doğal ömür','Natural lifetime'),R.o.decay,ys]]}}finally{S=keep}}
function cmpDiff(x,y){const A=cmpSide(x),B=cmpSide(y),diff=[],of=(Z,g)=>new Map(Z.rows.find(r=>r[0]===g)?.[1]);
  // Kimi satır yalnızca doldurulunca yazılır: bir yanda yoksa “–” görünür
  for(const g of new Set([...A.rows,...B.rows].map(r=>r[0]))){const a=of(A,g),b=of(B,g);for(const k of new Set([...a.keys(),...b.keys()])){const u=a.get(k)??'–',v=b.get(k)??'–';if(u!==v)diff.push([g,k,u,v])}}
  return {diff,out:A.out.map((r,i)=>[r[0],r[1],B.out[i][1],r[2]||''])}}
function outDiff(){
  const sc=S.scenarios;if(!sc.length)return '';for(const [k,d] of [['a',sc.length-1],['b',-1]])if(!(CMPD[k]>=-1&&CMPD[k]<sc.length))CMPD[k]=d;
  // Aynı adı taşıyan kayıtlar (ör. dosyadan eklenen iki “OrbitTech”) seçimde ayırt edilsin: ada irtifa, o yetmezse kayıt zamanı, o da yetmezse sıra no eklenir. Kayıtlı ad değişmez.
  const nm=i=>i<0?(S.m.name||L('Adsız','Untitled'))+' '+L('(açık proje)','(open project)'):sc[i].name,key=i=>nm(i).trim().toLowerCase(),dup=(i,f)=>[-1,...sc.keys()].some(j=>j!==i&&f(j)===f(i)),xs=[i=>`${sc[i].sum.alt} km`,i=>`${sc[i].sum.alt} km · ${sc[i].ts}`],
   ext=i=>{if(i<0||!dup(i,key))return '';const f=xs.find(f=>!dup(i,j=>j<0?'':key(j)+'|'+f(j)));return f?f(i):`${xs[0](i)} · #${i+1}`},lab=i=>nm(i)+(ext(i)?' · '+ext(i):''),
   st=i=>i<0?S:sc[i].state,D=cmpDiff(st(CMPD.a),st(CMPD.b)),has=v=>v!=null&&isFinite(v),hd=i=>esc(short(nm(i),28))+(ext(i)?`<br><span class="muted small">${esc(ext(i))}</span>`:'');
  const sel=(k,l)=>`<div class="fld"><label for="cd-${k}">${l}</label><div class="inp"><select id="cd-${k}" data-cd="${k}">${[-1,...sc.keys()].map(i=>`<option value="${i}" ${CMPD[k]===i?'selected':''}>${esc(lab(i))}</option>`).join('')}</select></div></div>`;
  const val=v=>has(v)?fmt(v,1):'–',dl=(a,b)=>!has(a)||!has(b)?'–':Math.abs(b-a)<.05?'=':(b>a?'+':'−')+fmt(Math.abs(b-a),1);
  const tbl=(c,h,rows)=>`<div class="tbl" style="margin-top:14px"><table class="${c}"><thead><tr><th>${h}</th><th>${hd(CMPD.a)}</th><th>${hd(CMPD.b)}</th>${c==='cdf'?'':`<th>${L('Fark','Difference')}</th>`}</tr></thead><tbody>${rows}</tbody></table></div>`;
  return `<div class="card" id="cmpDiff"><h3>${L('Neler değişti?','What changed?')}</h3><p class="lead">${L('İki tasarım seçin: yalnızca farklı olan girdiler ve bunların sonuçlara etkisi yazılır.','Pick two designs to see only the inputs that differ and what they do to the results.')}</p>
   <div class="grid">${sel('a',L('İlk tasarım','First design'))}${sel('b',L('İkinci tasarım','Second design'))}</div>
   ${D.diff.length?tbl('cdf',L('Farklı girdi','Input that differs'),D.diff.map(([g,k,a,b])=>`<tr><td>${esc(k)}<br><span class="muted small">${esc(g)}</span></td><td>${esc(a)}</td><td><b>${esc(b)}</b></td></tr>`).join(''))+tbl('cdr',L('Sonuç','Result'),D.out.map(([k,a,b,u])=>`<tr><td>${k}${u?` <span class="muted">(${u})</span>`:''}</td><td class="n">${val(a)}</td><td class="n">${val(b)}</td><td class="n"><b>${dl(a,b)}</b></td></tr>`).join(''))
    :`<p style="margin-top:14px">${L('Bu iki tasarımın girdileri aynı.','These two designs have the same inputs.')}</p>`}</div>`}
document.addEventListener('change',e=>{const k=e.target.dataset?.cd;if(k){CMPD[k]=+e.target.value;outCompare();$('#cd-'+k).focus({preventScroll:true})}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='snapName')$('#btnSnap').click()});
