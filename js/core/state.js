'use strict';
/* Durum: varsayılanlar, birleştirme, localStorage kaydı */
/* ============ state ============ */
function defaults(){
  const t=TYPES.eo;
  return {v:2,lang:'en',tab:'mission',example:true,
    m:{name:'OrbitTech',type:'eo',...clone(t.p),ell:false,apo:800,fail:0,spare:0}, // ell: eliptik yörünge; açıkken alt yerberi, apo yeröte irtifasıdır
    sus:{mitigation:true,deorbit:true,cola:true,passivation:false,trackable:true,brightness:false,solar:30,water:90,carbon:false,reusable:true,prop:'elec'},
    fin:{launch:t.f[0],dev:t.f[1],ground:t.f[2],opex:t.f[3],ins:t.f[4],primary:t.f[5],secondary:t.f[6],gov:t.f[7],data:t.f[8],partner:t.f[9],growth:12,ramp:60,discount:10,horizon:7,target:20,replace:true,succ:95,grant:0,cgrow:0,pgrow:0,tax:0,loan:0,rate:8,term:5,altc:false,altRef:550,altRev:0,cntc:false,cntRef:12,learn:10,cntRev:70,pre:1,vopex:0,corr:0,lclass:'ride',ppk:6500,cur:'USD',fx:{...FX0},fxDate:''},
    eng:{planes:3,elev:10,power:150,txp:5,txg:6,gt:25,rate:50,point:'std',slew:60,coat:'white',isl:false,pay:0,ltan:'',geirp:45,sgt:-25,urate:64,drate:0,duty:10,store:0,shield:2,tid:0,ant:1,drop:0,st:{ankara:true,svalbard:true,kiruna:false,fairbanks:false,punta:false,hbk:false,singapore:false,awarua:false,troll:false},cst:[]},
    env:{sw:'auto',f107:140,pubm:false}, // pubm: çarpışma hesabında yayımlanmış kütle ve boyutlar (conj.js); kapalıyken bağlantıya yazılmaz
    plan:{launch:'2029-06',dev:24,notes:'',canvas:{seg:'',val:'',ch:'',rel:'',rev:'',res:'',act:'',par:'',cost:''}},
    reg:{ost:true,liability:true,registration:false,itu:true,license:false,insurance:false,undebris:true,lts:false,export:false,rs:false,crew:false,band:'X',spectrum:false,iso24113:true,iso27852:false,iadc:false,ecss:false,nasa:false,tr:false,btk:false,btkes:false,us:false,fcc:false,faa:false,fr:false,los:false},
    mkt:{on:false,cash:false,...Object.fromEntries(['primary','secondary','gov','data','partner'].map(k=>[k,{n:0,win:10,price:0}])),churn:10,cac:100},
    fund:{cash:1,seed:{amt:0,pre:0,m:0},a:{amt:0,pre:0,m:0},b:{amt:0,pre:0,m:0},pool:10,exit:4,slip:100,pref:false},
    img:{lat:37.87,lon:32.48,size:150,swath:20,ang:30,day:true,rev:12,ap:0,foc:0,pix:0,cloud:false},
    scenarios:[]};
}
function merge(base,over){ if(!over||typeof over!=='object')return base;
  for(const k in base){ if(!(k in over))continue;
    if(base[k]&&typeof base[k]==='object'&&!Array.isArray(base[k]))merge(base[k],over[k]);
    else if(Array.isArray(base[k])){if(Array.isArray(over[k]))base[k]=over[k]}
    else if(typeof over[k]===typeof base[k]||over[k]===null)base[k]=over[k]; }
  return base; }
const KEY='leo-designer-v2';
function loadLocal(){try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){return null}}
const MAXSC=20; // Karşılaştır adımında tutulan en fazla kayıt
let saveT=0,saveBad=false;
// Yazma 400 ms bekletilir; sekme kapanırken ya da arka plana geçerken bekleyen kayıt hemen yazılır.
function persist(){if(typeof histTrack==='function')histTrack();clearTimeout(saveT);saveT=setTimeout(saveNow,400)}
function saveNow(){if(!saveT)return;clearTimeout(saveT);saveT=0;if(SHARED)return;
  try{localStorage.setItem(KEY,JSON.stringify(S));saveBad=false}
  catch(e){if(!saveBad){saveBad=true;toast(L('Tarayıcı kaydı yapılamıyor. Çalışmanızı kaybetmemek için projeyi JSON olarak indirin.','The browser could not save. Download the project as JSON so you do not lose work.'))}}}
if(typeof document!=='undefined'&&typeof addEventListener==='function'){addEventListener('pagehide',saveNow);document.addEventListener('visibilitychange',()=>{if(document.hidden)saveNow()})}
