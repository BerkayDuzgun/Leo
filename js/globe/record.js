'use strict';
/* Çarpışma videosu: 3B tuval her karede 2B tuvale kopyalanır, üstüne başlık ve bilgiler yazılır, MediaRecorder ile kaydedilir.
   Sunucu yoktur; video tarayıcıda oluşur. Tarayıcı destekliyorsa MP4, değilse WebM. */
const REC={on:false,fmt:'16:9'};
const recMime=()=>['video/mp4;codecs=avc1.640028','video/mp4','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(m=>window.MediaRecorder&&MediaRecorder.isTypeSupported(m));
function recRun(P){
  if(!P||!GL.ready||REC.on)return;const mime=recMime();if(!mime||!HTMLCanvasElement.prototype.captureStream){toast(L('Bu tarayıcı video kaydını desteklemiyor.','This browser cannot record video.'));return}
  simStart(P);CLK.t=GL.sim.TCA-45e3;CLK.play=true;
  const v=REC.fmt==='9:16',c=document.createElement('canvas');c.width=v?720:1280;c.height=v?1280:720;
  const g=c.getContext('2d'),ch=[];let st,mr; // bağlam önce: Firefox bağlamı olmayan tuvalden akış vermez
  try{st=c.captureStream(30);mr=new MediaRecorder(st,{mimeType:mime,videoBitsPerSecond:9e6})}catch(e){st?.getTracks().forEach(t=>t.stop());toast(L('Bu tarayıcı video kaydını desteklemiyor.','This browser cannot record video.'));return}
  Object.assign(REC,{on:true,c,g,mr,v,t0:performance.now(),hit:0,ext:mime.includes('mp4')?'mp4':'webm',P,cancel:false});
  mr.ondataavailable=e=>{if(e.data.size)ch.push(e.data)};
  mr.onstop=()=>{st.getTracks().forEach(t=>t.stop());const b=new Blob(ch,{type:mime.split(';')[0]});REC.last=b;if(!REC.cancel&&b.size)saveFile(`leo-imt-${fileW('carpisma','collision')}-${slug()}.${REC.ext}`,b,b.type)};
  mr.start(500);toast(L('Kayıt başladı; yaklaşık yarım dakika sürer ve kendiliğinden biter.','Recording started; it takes about half a minute and stops by itself.'));simHud(true)}
function recStop(){if(!REC.on)return;REC.on=false;try{REC.mr.stop()}catch(e){}if(GL.sim)simHud(true)}
// Simülasyon kapanır, yeniden başlar ya da sekme gizlenirse yarım video indirilmez
function recAbort(){if(!REC.on)return;REC.cancel=true;recStop();toast(L('Video kaydı iptal edildi.','Video recording was cancelled.'))}
document.addEventListener('visibilitychange',()=>{if(document.hidden)recAbort()});
function recFrame(){ // globe.js → loop: render'ın hemen ardından
  const s=GL.sim,{g,c,P,v}=REC;if(!s)return recAbort();const W=c.width,H=c.height,src=G.renderer.domElement,k=Math.max(W/src.width,H/src.height),w=W/k,h=H/k;
  const bg=g.createRadialGradient(W*.6,H*.4,0,W*.6,H*.4,Math.max(W,H)*.8);bg.addColorStop(0,'#0c1630');bg.addColorStop(1,'#03050b');g.fillStyle=bg;g.fillRect(0,0,W,H);
  g.drawImage(src,(src.width-w)/2,(src.height-h)/2,w,h,0,0,W,H);
  const dt=CLK.t-s.TCA,x=v?40:48,z=v?1.12:1,F=(px,b,m)=>g.font=`${b} ${px*z}px ${m?'"IBM Plex Mono",monospace':'"Saira Semi Condensed","IBM Plex Sans",sans-serif'}`;
  const gr=g.createLinearGradient(0,0,0,150*z);gr.addColorStop(0,'rgba(3,5,11,.8)');gr.addColorStop(1,'rgba(3,5,11,0)');g.fillStyle=gr;g.fillRect(0,0,W,150*z);
  g.textBaseline='alphabetic';g.textAlign='left';g.fillStyle='#ff9a75';F(15,600);g.fillText(P.ev?`${L(P.ev.tr,P.ev.en)} · ${new Date(P.ev.t).toISOString().slice(0,10)}`:L('Çarpışma simülasyonu','Collision simulation'),x,38*z);
  g.fillStyle='#fff';F(27,700);let t=`${s.nA} × ${P.ob.n}`;while(g.measureText(t).width>W-2*x&&t.length>8)t=t.slice(0,-2)+'…';g.fillText(t,x,70*z);
  F(19,500,1);g.fillStyle='#e7ecf5';g.fillText(tfmt(dt),x,100*z);F(14,400,1);g.fillStyle='#b9c6dd';g.fillText(`${fmt(P.vr,1)} km/s · ${fmt(P.h,0)} km`,x,122*z);
  if(s.done&&!REC.hit)REC.hit=performance.now();const a=REC.hit?(performance.now()-REC.hit)/1000:0;
  if(REC.hit&&s.mode==='hit'){if(a<.6){g.fillStyle=`rgba(255,236,210,${.95*Math.exp(-a*7)})`;g.fillRect(0,0,W,H)}
    if(a>.15&&a<4.5){g.globalAlpha=Math.min(1,(4.5-a)/1.2);g.textAlign='center';g.fillStyle='#ffd9bd';F(58,700);g.fillText(L('ÇARPIŞMA','IMPACT'),W/2,H*.24);F(19,500,1);g.fillStyle='#fff';g.fillText(`${fmt(P.ke/1000,P.ke<1e4?2:1)} GJ ≈ ${fmt(P.ke/4184,P.ke<4184?2:1)} ${L('ton TNT','t TNT')}`,W/2,H*.24+34*z);g.globalAlpha=1}
    if(a>6){g.globalAlpha=Math.min(1,(a-6)/.8);g.textAlign='center';F(v?30:34,700);g.fillStyle='#fff';g.fillText(L(`${fmt(P.N10,0)} izlenebilir parça`,Tx`${fmt(P.N10,0)} trackable fragments`),W/2,H*.86);g.globalAlpha=1}}
  g.textAlign='right';F(13,500);g.fillStyle='rgba(231,236,245,.7)';g.fillText('Low Earth Orbit İ.M.T.',W-x,H-26);
  if(REC.hit&&a>(s.mode==='hit'?13:5)||performance.now()-REC.t0>75e3)recStop()}
document.addEventListener('change',e=>{if(e.target.id==='recFmt')REC.fmt=e.target.value});
