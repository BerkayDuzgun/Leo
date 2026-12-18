'use strict';
/* Dışa aktarma: dosya kaydetme, PDF, Claude değerlendirmesi */
let SAMPLE=null,aiCtl=null;
try{window.claude?.use?.('sample').then(s=>{SAMPLE=s;if(s)$('#aiCard').hidden=false}).catch(()=>{})}catch(e){}
async function askAi(){
  if(!SAMPLE)return;const out=$('#aiOut'),b=$('#btnAi'),sp=$('#btnAiStop');
  aiCtl=new AbortController();out.hidden=false;out.textContent=L('Düşünüyor…','Thinking…');b.disabled=true;sp.hidden=false;
  const ask=L('Aşağıda bir alçak Dünya yörüngesi girişimi için planlama aracının ürettiği fizibilite özeti var. Deneyimli bir uzay sektörü yatırım analisti gibi Türkçe değerlendir: (1) en büyük üç zayıflık, (2) atılacak üç somut adım, (3) rakamların gizliyor olabileceği bir şey. Rapordaki sayıları kullan, en çok 250 kelime yaz, Markdown kullanma, düz metin yaz.','Below is a feasibility summary a planning tool produced for a low Earth orbit venture. Review it in English as an experienced space-sector investment analyst: (1) the three biggest weaknesses, (2) three concrete next steps, (3) one thing the numbers may be hiding. Use figures from the report, at most 250 words, plain text, no Markdown.');
  try{const r=await SAMPLE(ask+'\n\n'+reportText(LAST).slice(0,14000),{signal:aiCtl.signal,onText:({text})=>{out.textContent=text}});
    out.textContent=r.text+(r.truncated?'\n\n'+L('(Yanıt uzunluk sınırında kesildi.)','(The answer was cut at the length limit.)'):'')}
  catch(e){const c=e&&e.code;out.textContent=c==='refused'?'':(e&&e.text)||'';if(!out.textContent)out.hidden=true;
    if(['not_granted','sampling_disabled','not_declared','capability_disabled','capability_removed'].includes(c)){$('#aiCard').hidden=true;toast(L('Claude bu görünümde kullanılamıyor.','Claude is not available in this view.'))}
    else if(c==='rate_limited')toast(L('Kullanım sınırına ulaşıldı. Daha sonra yeniden deneyin.','Usage limit reached. Try again later.'));
    else if(c==='session_expired')toast(L('Oturum süresi doldu. Yeniden giriş yapın.','Session expired. Sign in again.'));
    else if(c!=='cancelled')toast(L('Değerlendirme alınamadı. Yeniden deneyebilirsiniz.','Could not get the review. You can try again.'))}
  finally{b.disabled=false;sp.hidden=true}
}
const pdfSafe=t=>[...t].map(ch=>ch==='\n'||PDF_CHARS.includes(ch)?ch:'?').join('');
async function makePdf(){
  if(!window.jspdf){toast(L('PDF bileşeni yüklenemedi. TXT raporunu kullanın.','The PDF component could not load. Use the TXT report.'));return}
  const R=LAST,doc=new window.jspdf.jsPDF({unit:'pt',format:'a4'}),W=595.28,H=841.89,mx=42;
  doc.addFileToVFS('mono.ttf',PDF_FONT);doc.addFont('mono.ttf','mono','normal');doc.setFont('mono','normal');
  doc.setFillColor(21,34,59);doc.rect(0,0,W,78,'F');doc.setTextColor(255,255,255);doc.setFontSize(17);doc.text(pdfSafe(S.m.name||L('Adsız proje','Untitled project')),mx,34);
  doc.setFontSize(8.5);doc.text(pdfSafe(L('LEO iş modeli fizibilite raporu','LEO business model feasibility report')+' · '+L(R.T.tr,R.T.en)+' · '+new Date().toLocaleDateString(S.lang==='en'?'en-GB':'tr-TR')),mx,54);
  doc.setFontSize(24);doc.text(fmt(R.overall,0)+'/100',W-mx,38,{align:'right'});doc.setFontSize(8.5);doc.text(pdfSafe(VERD()[R.verdict][0]),W-mx,56,{align:'right'});
  const sc=[[L('Sürdürülebilirlik','Sustainability'),R.sus.score],[L('Finans','Finance'),R.fin.score],[L('Mevzuat','Compliance'),R.reg.score],[L('Risk dayanıklılığı','Risk resilience'),R.risk.res]],bw=(W-2*mx-36)/4;
  sc.forEach(([n,v],i)=>{const x=mx+i*(bw+12);doc.setTextColor(90,102,126);doc.setFontSize(7.5);doc.text(pdfSafe(n),x,100);doc.setTextColor(21,34,59);doc.text(fmt(v,0),x+bw,100,{align:'right'});
    doc.setFillColor(233,237,243);doc.rect(x,105,bw,4,'F');const c=v>=70?[28,133,86]:v>=45?[168,106,16]:[191,58,43];doc.setFillColor(c[0],c[1],c[2]);doc.rect(x,105,bw*clamp(v,0,100)/100,4,'F')});
  doc.setTextColor(30,36,50);doc.setFontSize(8);
  const lines=doc.splitTextToSize(pdfSafe(reportText(R)),W-2*mx),lh=10.6;let y=132,pg=1;
  const foot=()=>{doc.setFontSize(7);doc.setTextColor(120,130,150);doc.text(String(pg),W-mx,H-24,{align:'right'});doc.text('LEO',mx,H-24);doc.setFontSize(8);doc.setTextColor(30,36,50)};
  lines.forEach(l=>{if(y>H-44){foot();doc.addPage();pg++;y=48}doc.text(l,mx,y);y+=lh});foot();
  try{if(window.Plotly){const f=finFig(R,true);f.layout.width=1000;f.layout.height=470;const url=await Plotly.toImage(f,{format:'png',width:1000,height:470,scale:2});
    doc.addPage();pg++;doc.setFontSize(11);doc.text(pdfSafe(L('Kümülatif nakit akışı','Cumulative cash flow')+' ('+cu()+')'),mx,52);doc.addImage(url,'PNG',mx,66,W-2*mx,(W-2*mx)*.47);foot()}}catch(e){}
  saveFile(`leo-rapor-${slug()}.pdf`,doc.output('blob'),'application/pdf');
}
let DL=null;try{window.claude?.use?.('downloads').then(d=>DL=d).catch(()=>{})}catch(e){}
async function saveFile(name,text,mime){
  if(DL){try{await DL.save({filename:name,data:text});toast(L('Dosya kaydedildi.','File saved.'))}catch(e){toast(e&&e.code==='declined'?L('Kaydetme iptal edildi.','Save cancelled.'):L('Dosya kaydedilemedi. “Raporu kopyala” düğmesini kullanın.','Could not save the file. Use “Copy report”.'))}return}
  if(window.claude){toast(L('Bu görünümde indirme kapalı. “Raporu kopyala” düğmesini kullanın.','Downloads are off in this view. Use “Copy report”.'));return}
  try{const a=document.createElement('a');a.href=URL.createObjectURL(text instanceof Blob?text:new Blob([text],{type:mime}));a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000);toast(L('İndirme başlatıldı.','Download started.'))}catch(e){toast(L('İndirme başlatılamadı.','Could not start the download.'))}
}
const slug=()=>(S.m.name||'leo').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'leo';
