'use strict';
/* Düzenlenebilir PowerPoint sunumu.
   pdfDeck() çizim komutlarını jsPDF arayüzüyle verir; pptDoc() aynı komutları PowerPoint şekil ve metin kutularına çevirir.
   Böylece PDF ve PPTX tek koddan çıkar. Ölçüm (metin genişliği, satır bölme) gerçek jsPDF belgesiyle yapılır. */
const PPT_URL='https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js',PPT_SRI='sha384-Cck14aA9cifjYolcnjebXRfWGkz5ltHMBiG4px/j8GS+xQcb7OhNQWZYyWjQ+UwQ';
let pptLib;
const pptLoad=()=>pptLib||(pptLib=new Promise((ok,no)=>{if(window.PptxGenJS)return ok();const s=document.createElement('script');s.src=PPT_URL;s.integrity=PPT_SRI;s.crossOrigin='anonymous';s.onload=ok;s.onerror=()=>{pptLib=null;no(new Error('pptxgenjs'))};document.head.appendChild(s)}));
function pptDoc(P,real){
  const q=v=>v/72,hex=a=>a.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('').toUpperCase(),width=new WeakMap();
  const st={fill:'000000',draw:'000000',ink:'000000',lw:.5,dash:false,op:1,z:10,b:false},slides=[P.addSlide()];let sl=slides[0];
  const tr=()=>Math.round((1-st.op)*100),fill=()=>({color:st.fill,transparency:tr()}),line=()=>({color:st.draw,width:st.lw,transparency:tr(),...(st.dash?{dashType:'sysDash'}:{})});
  const paint=(o,m='S')=>{if(/F|D/.test(m)&&m!=='D'&&m!=='S')o.fill=fill();if(m==='S'||m==='FD'||m==='DF'||m==='D')o.line=line();return o};
  const D={
    GState:function(o){Object.assign(this,o)},setGState(g){st.op=g.opacity??1},
    addPage(){slides.push(sl=P.addSlide())},setPage(n){sl=slides[n-1]},
    internal:{getNumberOfPages:()=>slides.length,pageSize:real.internal.pageSize},
    addFileToVFS:(...a)=>real.addFileToVFS(...a),addFont:(...a)=>real.addFont(...a),
    setFont(f,s){st.b=s==='bold';real.setFont(f,s)},setFontSize(z){st.z=z;real.setFontSize(z)},getTextWidth:s=>real.getTextWidth(s),
    splitTextToSize(s,w){const r=real.splitTextToSize(s,w);if(typeof s==='string'&&!s.includes('\n'))width.set(r,w);return r},
    setFillColor(...c){st.fill=hex(c)},setDrawColor(...c){st.draw=hex(c)},setTextColor(...c){st.ink=hex(c)},
    setLineWidth(w){st.lw=w},setLineDashPattern(d){st.dash=!!d?.length},setLineCap(){},
    rect(x,y,w,h,m){if(x<=0&&y<=0&&w>=960&&h>=540&&st.op===1&&m==='F'){sl.background={color:st.fill};return}sl.addShape('rect',paint({x:q(x),y:q(y),w:q(w),h:q(h)},m))},
    roundedRect(x,y,w,h,r,_,m){sl.addShape('roundRect',paint({x:q(x),y:q(y),w:q(w),h:q(h),rectRadius:q(Math.min(r,w/2,h/2))},m))},
    circle(x,y,r,m){sl.addShape('ellipse',paint({x:q(x-r),y:q(y-r),w:q(2*r),h:q(2*r)},m))},
    line(x1,y1,x2,y2){sl.addShape('line',{x:q(Math.min(x1,x2)),y:q(Math.min(y1,y2)),w:q(Math.abs(x2-x1)),h:q(Math.abs(y2-y1)),flipV:(x2-x1)*(y2-y1)<0,line:line()})},
    lines(d,x,y,_,m,closed){const p=[[x,y]];d.forEach(([a,b])=>{const e=p[p.length-1];p.push([e[0]+a,e[1]+b])});
      const xs=p.map(a=>a[0]),ys=p.map(a=>a[1]),x0=Math.min(...xs),y0=Math.min(...ys),w=Math.max(.1,Math.max(...xs)-x0),h=Math.max(.1,Math.max(...ys)-y0);
      const pts=p.map(([a,b],i)=>({x:q(a-x0),y:q(b-y0),...(i?{}:{moveTo:true})}));if(closed)pts.push({close:true});
      sl.addShape('custGeom',paint({x:q(x0),y:q(y0),w:q(w),h:q(h),points:pts},m))},
    addImage(src,_,x,y,w,h){sl.addImage({data:src,x:q(x),y:q(y),w:q(w),h:q(h)})},
    text(t,x,y,o={}){
      const ls=Array.isArray(t)?t:[String(t)];if(!ls.join('').trim())return;const al=o.align||'left',lh=o.lineHeightFactor||1.15,wr=width.get(t);
      const w=wr?wr+6:Math.max(...ls.map(s=>real.getTextWidth(s)+(o.charSpace||0)*s.length))*1.06+6,h=st.z*(lh*(ls.length-1)+1.2);
      sl.addText(wr?ls.map(s=>s.trim()).join(' '):ls.join('\n'),{x:q(al==='right'?x-w:al==='center'?x-w/2:x),y:q(y-st.z*(ls.length>1?lh-.21:.94)),w:q(w),h:q(h),margin:0,align:al,valign:'top',wrap:!!wr,
        fontFace:'Arial',fontSize:+st.z.toFixed(1),bold:st.b,color:st.ink,...(ls.length>1?{lineSpacingMultiple:+(lh/1.15).toFixed(3)}:{}),...(o.charSpace?{charSpacing:o.charSpace}:{})})}};
  return D}
async function pptMake(){
  if(RP.busy||!LAST)return;if(!window.jspdf){RP.busy=true;try{await extLib('jspdf')}catch(e){}RP.busy=false}
  if(!window.jspdf)return toast(L('Sunum bileşeni yüklenemedi (çevrimdışı olabilirsiniz).','The slide component could not load (you may be offline).'));
  RP.busy=true;const st=$('#rpStat'),btns=$$('#repCard .btn');btns.forEach(b=>b.disabled=true);st.textContent=L('PowerPoint sunumu hazırlanıyor…','Preparing the PowerPoint deck…');
  try{await pptLoad();const P=new window.PptxGenJS();P.defineLayout({name:'LEO',width:960/72,height:540/72});P.layout='LEO';P.title=S.m.name||'Low Earth Orbit İ.M.T.';P.company='';P.author='Low Earth Orbit İ.M.T.';
    await pdfDeck(LAST,RP.img?{globe:globeShot(),map:mapShot()}:{},()=>pptDoc(P,new window.jspdf.jsPDF({unit:'pt',format:[960,540],orientation:'landscape'})));
    await saveFile(`leo-imt-${fileW('sunum','slides')}-${slug()}.pptx`,await P.write({outputType:'blob'}),'application/vnd.openxmlformats-officedocument.presentationml.presentation')}
  catch(e){console.error(e);toast(L('PowerPoint dosyası oluşturulamadı. Bağlantınızı kontrol edin.','Could not create the PowerPoint file. Check your connection.'))}
  finally{RP.busy=false;st.textContent='';btns.forEach(b=>b.disabled=false)}}
document.addEventListener('click',e=>{if(e.target.closest('#btnPptx'))pptMake()});
