'use strict';
/* Küredeki uydular arası bağlantılar ve verinin yere iniş yolu. Yalnızca bağlantı açıksa, komşular birbirini görüyorsa
   ve takımuydunun tamamı çiziliyorsa (en çok MINE_N uydu) gösterilir. Yol, en az aktarmayla bir yer istasyonu gören uyduya gider. */
const LNK={g:null,at:0,on:false,src:-1,path:null};
function linksBuild(R){
  if(LNK.g){G.scene.remove(LNK.g);disposeTree(LNK.g);LNK.g=null}LNK.on=false;LNK.path=null;const I=R.eng&&R.eng.isl;if(!I||!I.on||!I.ring||R.count<2||R.count>MINE_N)return;
  const {planes,half,sats}=mineSats(R),by=Array.from({length:planes},()=>[]),E=[],nb=sats.map(()=>[]),add=(a,b)=>{if(a!==b&&!nb[a].includes(b)){E.push(a,b);nb[a].push(b);nb[b].push(a)}};sats.forEach((s,i)=>by[s.p].push(i));
  by.forEach((q,p)=>{q.forEach((i,k)=>add(i,q[(k+1)%q.length]));if(I.cross&&planes>1&&(p+1<planes||half===1&&planes>2)){const o=by[(p+1)%planes];q.forEach((i,k)=>{if(o[k]!=null)add(i,o[k])})}});
  const line=(n,color,opacity,seg)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));const m=new THREE.LineBasicMaterial({color,transparent:true,opacity}),l=seg?new THREE.LineSegments(g,m):new THREE.Line(g,m);l.frustumCulled=false;return l};
  LNK.g=new THREE.Group();LNK.net=line(E.length,0x7be0d6,.45,true);LNK.way=line(64,0xffd166,1,false);LNK.g.add(LNK.net,LNK.way);G.scene.add(LNK.g);Object.assign(LNK,{E,nb,on:true,at:0,elev:clamp(nz(S.eng.elev)||10,0,60),st:Object.keys(ST).filter(k=>S.eng.st[k]).map(k=>[ST[k][1]*D2R,ST[k][2]*D2R])})}
function linksFrame(now){
  if(!LNK.on)return;LNK.g.visible=G.minePts.visible&&!GL.sim&&!G.kess&&!G.insp;if(!LNK.g.visible)return;const P=G.minePts.geometry.attributes.position.array,a=LNK.net.geometry.attributes.position,A=a.array;
  LNK.E.forEach((i,k)=>{A[3*k]=P[3*i];A[3*k+1]=P[3*i+1];A[3*k+2]=P[3*i+2]});a.needsUpdate=true;
  const g=gmstAt(CLK.t),r=RE*1.002*KM,st=LNK.st.map(([la,lo])=>[r*Math.cos(la)*Math.cos(lo+g),r*Math.sin(la),-r*Math.cos(la)*Math.sin(lo+g)]),src=G.sel?.kind==='mine'?G.sel.i:0;
  const sees=i=>{let b=-1,m=Math.sin(LNK.elev*D2R);st.forEach((q,j)=>{const x=P[3*i]-q[0],y=P[3*i+1]-q[1],z=P[3*i+2]-q[2],s=(x*q[0]+y*q[1]+z*q[2])/Math.hypot(x,y,z)/r;if(s>m){m=s;b=j}});return b};
  if(now-LNK.at>400||LNK.src!==src){LNK.at=now;LNK.src=src;LNK.path=null;const from=new Map([[src,-1]]),q=[src];for(let k=0;k<q.length;k++){const i=q[k],s=sees(i);if(s>=0){const w=[];for(let x=i;x>=0;x=from.get(x))w.unshift(x);LNK.path=w;break}for(const n of LNK.nb[i])if(!from.has(n)){from.set(n,i);q.push(n)}}}
  const w=LNK.way,s=LNK.path?sees(LNK.path[LNK.path.length-1]):-1;w.visible=s>=0&&LNK.path.length<63;if(!w.visible)return;const b=w.geometry.attributes.position;LNK.path.forEach((i,k)=>b.setXYZ(k,P[3*i],P[3*i+1],P[3*i+2]));b.setXYZ(LNK.path.length,...st[s]);b.needsUpdate=true;w.geometry.setDrawRange(0,LNK.path.length+1)}
