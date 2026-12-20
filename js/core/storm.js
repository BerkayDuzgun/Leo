'use strict';
/* Güneş fırtınasının alçak yörüngeye etkisi.
   1) NOAA G ölçeği → Kp. Üst atmosferin ısınması (Jacchia 1977): ΔT = 28·Kp + 0,03·e^Kp (K).
   2) Yoğunluk artışı: 120 km'den yukarıda dağılım dengesi (Walker 1965 çözümü) N₂, O₂, O ve He için; sıcaklık 1000 K dolayından T+ΔT'ye çıkar.
   3) Alçalma: sitenin kendi ömür modelindeki günlük alçalma × yoğunluk katı × fırtına süresi.
   Katlar fırtınanın tepe değerine göredir ve gün boyu sürdüğü varsayılır; bu yüzden sonuçlar üst sınıra yakındır. */
const STM_KP=[0,5,6,7,8,9],STM_DAYS=[0,900,360,130,60,4]; // 11 yıllık döngüde gün sayısı (NOAA uzay havası ölçeği)
const stmTinf=F=>1.15*(379+3.24*clamp(F,60,320)),stmDT=kp=>28*kp+.03*Math.exp(kp);
function stmRho(h,T){ // göreli kütle yoğunluğu (g/cm³ ölçeğinde)
  const T0=380,s=.02,R=6356.8,z=(h-120)*(R+120)/(R+h),a=1-T0/T,g=9.447e-3;let o=0;
  for(const [n,m,al] of [[3.7e11,28.01,0],[4.7e10,32,0],[7.6e10,16,0],[3.4e7,4,-.38]]){const y=m*g*1000/(s*8.314*T);o+=n*m*Math.pow((1-a)/(1-a*Math.exp(-s*z)),1+al+y)*Math.exp(-s*y*z)}return o}
const stmRatio=(h,kp,F=140)=>{const T=stmTinf(F);return stmRho(h,T+stmDT(kp))/stmRho(h,T)};
function stormCalc(R,lv,days){
  const o=R.o,k=stmRatio(R.ell?o.per:R.h,STM_KP[lv],R.F),q=60/(o.decay*365.25)*1000,loss=q*k*days,extra=loss-q*days; // q: sakin günde alçalma (m/gün), dvKeep ile aynı 60 km ölçüsü
  const n=2*Math.PI/(o.period*60),slip=.75*n*((q*(k-1)/1000)/86400)*(days*86400)**2; // beklenmeyen alçalmanın yol açtığı konum kayması (km)
  const dv=.5*o.v*1000*(extra/1000)/o.a,isp=ISP[S.sus.prop]||0,kg=isp?R.mass*(1-Math.exp(-dv/(9.80665*isp))):null,cyc=STM_DAYS[lv]/11*R.life;
  return {lv,k,q,loss,extra,slip,dv,kg,isp,cyc,left:o.decay*365.25/k}}
const stormLife=R=>{let dv=0,m=0;for(let l=1;l<=5;l++){const c=stormCalc(R,l,1);dv+=c.dv*c.cyc;m+=c.extra*c.cyc}const isp=ISP[S.sus.prop]||0;return {dv,m,kg:isp?R.mass*(1-Math.exp(-dv/(9.80665*isp))):null}}; // görev boyunca beklenen toplam (tek uydu)
