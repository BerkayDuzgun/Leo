'use strict';
/* Geri al / yinele. Her hesaptan sonra proje durumu saklanır; aynı alanda peş peşe yapılan değişiklikler tek adım sayılır (sayı kutusunda: kutudan çıkana dek).
   Yalnızca bu oturumda tutulur. Sekme ve dil geçmişe girmez; paylaşılan projeye girilip çıkılınca geçmiş baştan başlar. */
const UNDO={past:[],next:[],cur:'',key:'',at:0,sh:null,hold:false,in:'',num:false,ses:0},UNDO_N=80;
const histSnap=()=>{const {tab,lang,...q}=S;return JSON.stringify(q)};
const histIn=(el,k)=>{UNDO.in=k+'#'+UNDO.ses;UNDO.num=el.type==='number'}; // onInput çağırır: hesap bir kare sonra yapıldığı için alan o an yazılır
function histTrack(){ // persist() çağırır
  const s=histSnap();if(UNDO.hold)return;if(UNDO.sh!==!!SHARED||!UNDO.cur){Object.assign(UNDO,{past:[],next:[],cur:s,key:'',sh:!!SHARED});return histBtn()}
  if(s===UNDO.cur)return;const k=UNDO.in,now=Date.now(),same=k&&k===UNDO.key&&(UNDO.num||now-UNDO.at<1200)&&UNDO.past.length&&!UNDO.next.length;
  if(!same){UNDO.past.push(UNDO.cur);if(UNDO.past.length>UNDO_N)UNDO.past.shift()}UNDO.next=[];UNDO.cur=s;UNDO.key=k;UNDO.at=now;UNDO.in='';histBtn()}
function histGo(back){const a=back?UNDO.past:UNDO.next,b=back?UNDO.next:UNDO.past;if(!a.length)return;const s=a.pop(),{tab,lang}=S;b.push(UNDO.cur);UNDO.cur=s;UNDO.key='';
  S=merge(defaults(),JSON.parse(s));S.tab=tab;S.lang=lang;UNDO.hold=true;try{renderAll()}finally{UNDO.hold=false}UNDO.cur=histSnap();histBtn();toast(back?L('Geri alındı.','Undone.'):L('Yinelendi.','Redone.'))}
function histBtn(){const u=$('#btnUndo'),r=$('#btnRedo');if(!u)return;u.disabled=!UNDO.past.length;r.disabled=!UNDO.next.length;
  const n=(b,t)=>{b.title=t;b.setAttribute('aria-label',t)};n(u,L('Geri al','Undo')+' (Ctrl+Z)');n(r,L('Yinele','Redo')+' (Ctrl+Y)')}
document.addEventListener('click',e=>{const id=e.target.closest('button')?.id;if(id==='btnUndo')histGo(true);else if(id==='btnRedo')histGo(false)});
document.addEventListener('focusin',()=>UNDO.ses++);
document.addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||e.altKey)return;const k=e.key.toLowerCase(),back=k==='z'&&!e.shiftKey,fwd=k==='y'||k==='z'&&e.shiftKey;if(!back&&!fwd)return;
  if(e.target.closest('textarea,input:not([type=number],[type=range],[type=checkbox],[type=radio]),dialog[open]')||e.target.matches('input')&&!e.target.dataset.k)return; // metin kutusunda tarayıcının kendi geri alması çalışır
  e.preventDefault();histGo(back)});
