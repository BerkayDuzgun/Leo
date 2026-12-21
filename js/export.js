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
const pdfSafe=t=>[...t.replace(/œ/g,'oe').replace(/Œ/g,'OE').replace(/„/g,'"')].map(ch=>ch==='\n'||PDF_CHARS.includes(ch)?ch:'?').join('');
// Nakit akışı tablolarının yalnızca vergi ya da kredi girilince görünen sütunları
// Net = gelir − gider − vergi + alınan kredi − taksit. Kredi, yatırımın yapıldığı yıllara harcamayla aynı oranda dağılır.
const loanIn=(b,r)=>r.y>0||!b.loan?0:b.loan*r.cost/b.capex;
const taxCols=R=>[...(nz(R.fin.f.tax)?[[L('Vergi','Tax'),r=>r.tax||0]]:[]),...(R.fin.base.loan?[[L('Alınan kredi','Loan received'),r=>loanIn(R.fin.base,r)],[L('Kredi taksidi','Loan payment'),r=>r.debt||0]]:[])];
// Nakit akışı: Türkçe Excel'de doğrudan açılsın diye ';' ayırıcı, virgüllü ondalık ve BOM; İngilizcede ',' ve nokta
function cashCsv(R){const en=S.lang==='en',s=en?',':';',k=CUR().r,u=cu(),d=v=>en?v.toFixed(3):v.toFixed(3).replace('.',',');
  return '\uFEFF'+[[L('Yıl','Year'),...[L('Gelir','Revenue'),L('Gider','Cost'),...taxCols(R).map(c=>c[0]),L('Net','Net'),L('Kümülatif','Cumulative'),L('İskontolu kümülatif','Discounted cumulative')].map(h=>`${h} (${u})`)].join(s),...R.fin.base.all.map(r=>[r.y,...[r.rev,r.cost,...taxCols(R).map(c=>c[1](r)),r.net,r.cum,r.dcum].map(v=>d(v*k))].join(s))].join('\r\n')}
let DL=null;try{window.claude?.use?.('downloads').then(d=>DL=d).catch(()=>{})}catch(e){}
async function saveFile(name,text,mime){
  if(DL){try{await DL.save({filename:name,data:text});toast(L('Dosya kaydedildi.','File saved.'))}catch(e){toast(e&&e.code==='declined'?L('Kaydetme iptal edildi.','Save cancelled.'):L('Dosya kaydedilemedi. “Raporu kopyala” düğmesini kullanın.','Could not save the file. Use “Copy report”.'))}return}
  if(window.claude){toast(L('Bu görünümde indirme kapalı. “Raporu kopyala” düğmesini kullanın.','Downloads are off in this view. Use “Copy report”.'));return}
  try{const a=document.createElement('a');a.href=URL.createObjectURL(text instanceof Blob?text:new Blob([text],{type:mime}));a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4e4);toast(L('İndirme başlatıldı.','Download started.'))}catch(e){toast(L('İndirme başlatılamadı.','Could not start the download.'))}
}
const fileW=(tr,en)=>S.lang==='tr'?tr:en; // dosya adındaki sözcük: Türkçe dışındaki dillerde İngilizce, yalnız ASCII
const slug=()=>(S.m.name||'leo').toLocaleLowerCase('tr').replace(/ı/g,'i').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'leo';
