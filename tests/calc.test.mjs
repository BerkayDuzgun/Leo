// Saf hesapların birim testleri:  npm test   (Node 18+ yerleşik test çalıştırıcısı, bağımlılık yok)
// Tarayıcı betikleri küçük bir sahte DOM ile vm bağlamında yüklenir; yalnızca bu projenin kendi dosyaları çalıştırılır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import zlib from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mem = {};
const ctx = {
  console, Date, Math, JSON, Map, Set, Array, Float32Array, Float64Array, Number, String, Object, Promise, isFinite, Uint8Array, Uint16Array, Int8Array, Int32Array, WeakMap, RegExp, TextEncoder, TextDecoder, Blob, Response, CompressionStream, DecompressionStream, atob, btoa, setTimeout, clearTimeout, setInterval() {}, URL, addEventListener() {}, navigator: {}, location: { protocol: 'file:', hostname: '' }, parseInt, Intl,
  window: { CompressionStream }, indexedDB: undefined,
  document: { addEventListener() {}, createElement: () => ({}), querySelector: () => null, querySelectorAll: () => [] },
  localStorage: { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v) }, removeItem: k => { delete mem[k] } },
};
vm.createContext(ctx);
const files = ['js/core/util.js', 'js/data/domain.js', 'js/core/spaceweather.js', 'js/core/state.js', 'js/core/calc.js', 'js/core/storm.js', 'js/core/biz.js', 'js/data/clouds.js', 'js/core/plus.js', 'js/core/share.js', 'js/ui/labels.js', 'js/tle/tle.js', 'js/globe/globe.js', 'js/globe/breakup.js', 'js/globe/kessler.js', 'js/globe/conj.js', 'js/globe/analysis.js', 'js/globe/history.js', 'js/globe/socrates.js', 'js/globe/avoid.js', 'js/ui/passes.js', 'js/ui/sky.js', 'js/ui/decay.js', 'js/ui/quake.js', 'js/ui/goal.js', 'js/ui/forms.js', 'js/ui/outputs.js', 'js/ui/charts.js', 'js/ui/biz.js', 'js/ui/risks.js', 'js/report/report.js', 'js/report/riskrep.js', 'js/report/xlsx.js', 'js/export.js', 'js/ui/budgets.js', 'js/ui/extra.js', 'js/ui/scan.js', 'js/ui/undo.js', 'js/ui/welcome.js', 'js/ui/compare.js', 'js/ui/find.js'];
const exportsList = 'colSize,pubSize,secAdc,rateCap,susLeft,susLeftLi,chFund,GOAL,goalV,SENSN,sensV,swFetch,swV:()=>swV,cashCsv,shareSim,phaseCalc,sailCalc,secShare,secPhase,secSail,dragLife,SBM_AM0,passSig,quakeSig,eclM,chPower,launchIn,setLAST:o=>LAST=o,capexParts,mktBlocks,fundBlocks,exitSplit,scaleCount,goalSig,scnSig,scFix,gateWhy,capOn,capLine,secDose,secFail,secSun,secUp,secData,secCas,secCo2,secRules,waitSim,scanRun,goalTo,wtScore,camNotes,inputRows,reportText,UNDO,histTrack,histGo,Tx,L,I18N,LANGS,fmt,pcW,setS:o=>S=o,GL,mineSats,orbitCalc,decayYears,solarFactor,cash,compute,defaults,parseTLE,parseOMMcsv,parseAny,tleExp,tleSet,tleDens,crossAng,pcOf,conjPair,coe,kep,sizeOf,CJ,mkObj,sbmCloud,alive,sbmN,cleanProject,cleanStation,shareEncode,shareDecode,goalSolve,goalOk,lvList,obsFrame,passList,circPV,stSync,ST,S,mktSeed,mktSync,mktCalc,fundCalc,fundFill,lookArc,imgCalc,ksRun,ksChain,ksAt,ksCascade,cascadeRisk,KSC,REVK,conjStats,riskReg,extras,engCalc,planCalc,mergeScenarios,fundFlows,passSim,avShift,avBest,avCalc,decayDays,decayList,scaleH,bessR,skyList,moonEci,skyAt,STARS,histUnpack,histCount,socParse,sunEci,gmstAt,stmRatio,stormCalc,stormLife,quakeRun,cashXlsx,crc32,lifeRange,regItems:typeof regItems==="undefined"?null:regItems,wtRank,wtFirst,chDecay,secFin,fmtLife,engSecs,secUnc,setAlt,WEIGHTS,sunCalc,doseAt,doseCalc,camCalc,cloudAt,cloudCalc,casCalc,popDen,co2Of,co2List,dispRules,mktAcq,ommXml,oemKvn,icsOf,availAt,finFor,TYPES,cntFin,clone,cmpDiff,scName,findRank,findNorm,langTip,rngTxt';
vm.runInContext(files.map(f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^'use strict';/, '')).join('\n;\n') +
  `\n;S=defaults();globalThis.__x={${exportsList}};`, ctx);
const X = ctx.__x;
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} beklenen ${b} ± ${tol}, bulunan ${a}`);

test('yörünge: ISS irtifasında periyot ve hız', () => {
  const o = X.orbitCalc(420, 51.6);
  near(o.period, 92.8, 0.3, 'periyot (dk)');
  near(o.v, 7.66, 0.02, 'hız (km/s)');
});
test('yörünge: 700 km güneş eşzamanlı eğim ≈ 98,19°', () => near(X.orbitCalc(700, 98).sso, 98.19, 0.1));
test('yörünge ömrü irtifayla artar', () => {
  let prev = 0; for (let h = 200; h <= 1500; h += 100) { const y = X.decayYears(h); assert.ok(y > prev, `${h} km`); prev = y }
});
test('uzay havası: NOAA yanıt vermezse hesap sürümü değişmez (açılışta irtifa taraması yinelenmez)', async () => { const v = X.swV(); await X.swFetch(true); assert.equal(X.swV(), v); });
test('uzay havası: ortalama aktivitede ölçek 1, minimumda yoğunluk düşer', () => {
  near(X.solarFactor(140, 500), 1, 1e-12);
  assert.ok(X.solarFactor(70, 500) < 0.2 && X.solarFactor(220, 500) > 2);
  assert.ok(X.orbitCalc(500, 53, 70).decay > X.orbitCalc(500, 53, 140).decay * 4);
});
test('finans: NPV, IRR ve geri dönüş elle hesapla aynı', () => {
  const f = { launch: 100, dev: 0, ground: 0, opex: 0, ins: 0, primary: 30, secondary: 0, gov: 0, data: 0, partner: 0, growth: 0, ramp: 100, discount: 10, horizon: 5, replace: false, grant: 0 };
  const r = X.cash(f, {}, 10);
  near(r.npv, -100 + 30 * (1 - 1.1 ** -5) / 0.1, 1e-9, 'NPV');
  near(r.irr, 0.1524, 0.0005, 'IRR');
  near(r.payback, 100 / 30, 1e-9, 'geri dönüş');
});
test('varsayılan proje: skorlar 0–100 aralığında ve kararlı', () => {
  const R = X.compute(X.defaults());
  for (const v of [R.overall, R.sus.score, R.fin.score, R.reg.score, R.risk.res]) assert.ok(v >= 0 && v <= 100);
  near(R.overall, X.compute(X.defaults()).overall, 0);
});
test('TLE: klasik ISS kaydı (BSTAR üslü gösterim dahil)', () => {
  const t = X.parseTLE('ISS (ZARYA)\n1 25544U 98067A   08264.51782528 -.00002182  00000-0 -11606-4 0  2927\n2 25544  51.6416 247.4627 0006703 130.5360 325.0288 15.72125391563537\n');
  assert.equal(t.objs.length, 1);
  const o = t.objs[0];
  assert.equal(o.n, 'ISS (ZARYA)'); assert.equal(o.id, '25544');
  near(o.inc, 51.64, 0.01); near(o.k[6], -0.11606e-4, 1e-12, 'BSTAR'); near(o.k[7], -0.00002182, 1e-12, 'ndot');
  assert.equal(new Date(o.ep).toISOString().slice(0, 10), '2008-09-20');
});
test('TLE: üs ayrıştırıcı', () => { near(X.tleExp(' 12345-3'), 0.12345e-3, 1e-15); near(X.tleExp('-11606-4'), -0.11606e-4, 1e-15); assert.equal(X.tleExp(''), 0) });
test('OMM CSV: 6 haneli katalog numarası ve yüksek yörüngenin ayrılması', () => {
  const csv = 'OBJECT_NAME,OBJECT_ID,EPOCH,MEAN_MOTION,ECCENTRICITY,INCLINATION,RA_OF_ASC_NODE,ARG_OF_PERICENTER,MEAN_ANOMALY,EPHEMERIS_TYPE,CLASSIFICATION_TYPE,NORAD_CAT_ID,ELEMENT_SET_NO,REV_AT_EPOCH,BSTAR,MEAN_MOTION_DOT,MEAN_MOTION_DDOT\n' +
    '2026-286A,2026-286A,2026-12-18T07:11:57.251616,15.11781598,.00125407,54.9836,98.0436,299.0773,60.8987,0,U,101689,999,33,.21963911E-3,.3501E-4,0\n' +
    'GPS BIIR-2,1997-035A,2026-12-17T10:00:00.000000,2.00563000,.0100000,55.0,100.0,50.0,10.0,0,U,24876,999,1,0,0,0\n';
  const p = X.parseOMMcsv(csv);
  assert.equal(p.objs.length, 1); assert.equal(p.high.length, 1); assert.equal(p.skipped, 0); assert.equal(p.high[0].hi, 1);
  assert.equal(p.objs[0].id, '101689'); near(p.objs[0].k[6], 0.21963911e-3, 1e-12);
  assert.equal(X.parseAny(csv).objs.length, 1);
});
test('OMM JSON', () => {
  const j = JSON.stringify([{ OBJECT_NAME: 'FENGYUN 1C DEB', NORAD_CAT_ID: 29228, EPOCH: '2026-12-18T00:00:00', MEAN_MOTION: 14.2, ECCENTRICITY: 0.005, INCLINATION: 98.8, RA_OF_ASC_NODE: 10, ARG_OF_PERICENTER: 20, MEAN_ANOMALY: 30 }]);
  const p = X.parseAny(j); assert.equal(p.objs.length, 1); assert.equal(p.objs[0].cls, 'd');
});
test('TLE yoğunluğu: en kalabalık kabuk 100, logaritmik ölçek', () => {
  const objs = []; for (let i = 0; i < 4000; i++) objs.push(X.mkObj('SAT ' + i, String(i), Date.now(), 15.05, 0.0001, 53, i % 360, 0, i % 360));
  for (let i = 0; i < 100; i++) objs.push(X.mkObj('DEB ' + i, 'd' + i, Date.now(), 14.3, 0.0001, 98, 0, 0, 0));
  X.tleSet(objs, { src: 'test' });
  const top = Math.max(...Array.from({ length: 180 }, (_, i) => X.tleDens(160 + i * 10)));
  near(top, 100, 1e-9); const d = X.tleDens(800); assert.ok(d > 30 && d < 80, 'log ölçek ' + d);
  X.tleSet(null);
});
test('çarpışma: karşılaşma açısı ve Pc', () => {
  near(X.crossAng(53, 53, 0), 0, 1e-12); near(X.crossAng(0, 90, 37) * 180 / Math.PI, 90, 1e-9);
  near(X.pcOf(0, 0.005), 0.005 ** 2 / (2 * 0.1 ** 2), 1e-15); assert.ok(X.pcOf(0.5, 0.005) < 1e-6);
});
test('çarpışma: NASA kırılma modeli', () => {
  X.CJ.mode = 'hit'; X.CJ.dO = 90; X.CJ.m2 = 500;
  const P = X.conjPair({ inc: 53, mass: 500, F: 140, h: 550 }, { n: 'X', id: '1', alt: 550, inc: 53, raan: 0, cls: 'a' });
  assert.ok(P.cat, 'katastrofik olmalı');
  near(P.N10, 0.1 * 1000 ** 0.75 * 0.1 ** -1.71, 1e-6, 'N(≥10 cm)');
  X.CJ.m2 = 0.01; const Q = X.conjPair({ inc: 53, mass: 500, F: 140, h: 550 }, { n: 'X', id: '1', alt: 550, inc: 53, raan: 0, cls: 'd' });
  assert.ok(!Q.cat && Q.emr < 40, 'küçük parça katastrofik olmamalı');
  X.CJ.m2 = null;
});
test('Kepler: eleman → konum dönüşümü başlangıç noktasını verir', () => {
  const r = [6928, 0, 0], v = [0, 5.2, 5.4], el = new Float64Array(10), out = [0, 0, 0];
  X.coe(r, v, el, 0); X.kep(el, 0, 0, out, 0);
  for (let i = 0; i < 3; i++) near(out[i], r[i], 1e-6, 'konum');
  const T = 2 * Math.PI / el[6]; X.kep(el, 0, T, out, 0); // bir periyot sonra (J2 kayması küçük)
  assert.ok(Math.hypot(out[0] - r[0], out[1] - r[1], out[2] - r[2]) < 60);
});
test('parçalanma: aynı tohum aynı bulutu verir, kütle aşılmaz, enkaz zamanla azalır', () => {
  assert.ok(X.sbmN(1500, .1) > 400 && X.sbmN(1500, .01) > X.sbmN(1500, .1) * 30);
  const r = 6378 + 800, v = Math.sqrt(398600.4418 / r), P = { m1: 560, m2: 950, vr: 11.7, h: 800, cat: true, N10: X.sbmN(1510, .1) }, o = { p0: [r, 0, 0], vA: [0, v, 0], vB: [0, 0, v], La: 2, Lb: 3, F: 140, seed: 1 };
  const a = X.sbmCloud(P, o), b = X.sbmCloud(P, o); assert.ok(a.n > 100); assert.deepEqual([...a.dv].slice(0, 50), [...b.dv].slice(0, 50));
  const m = [...a.ms].reduce((s, x, i) => s + x * (a.w?.[i] ?? a.w ?? 1), 0); assert.ok(m <= 1510 * 1.02, 'kütle ' + m);
  let p = 1; for (const y of [.5, 1, 5, 20]) { const k = X.alive(a, y); assert.ok(k <= p && k >= 0); p = k }
});
test('paylaşım: kodla → çöz aynı projeyi verir, bağlantı kısa', async () => {
  const p = X.defaults(); p.m.name = 'Türkçe ğüşiöç'; p.m.alt = 612; p.fin.launch = 7.5; p.eng.cst = [{ id: 'a1', n: 'Van', lat: 38.5, lon: 43.4, on: true }];
  const s = await X.shareEncode(p), q = await X.shareDecode(s);
  assert.ok(s.length < 600, 'uzunluk ' + s.length);
  for (const k of ['m', 'fin', 'eng', 'sus', 'reg', 'plan']) assert.equal(JSON.stringify(q[k]), JSON.stringify(p[k]), k);
});
test('dışarıdan gelen proje temizlenir', () => {
  const q = X.cleanProject({ m: { name: '<img src=x onerror=1>', type: 'yok', alt: 1e99 }, fin: { cur: 'XXX', fx: { EUR: 0 } }, plan: { launch: 'dün' }, sus: { prop: '__proto__' }, eng: { cst: [{ id: '"><x', n: 'A<b', lat: 10, lon: 20 }, { id: 'b', n: 'B', lat: 99, lon: 0 }] }, scenarios: [{ name: '<x>', state: {}, sum: { npv: '<y>' } }] });
  assert.ok(!/[<>]/.test(JSON.stringify(q)));
  assert.equal(q.m.type, 'eo'); assert.equal(q.fin.cur, 'USD'); assert.ok(q.fin.fx.EUR > 0); assert.equal(q.plan.launch, ''); assert.equal(q.m.alt, 1e9);
  assert.equal(q.eng.cst.length, 1); assert.equal(q.scenarios[0].sum.npv, null);
});
test('hedef önerisi: her seçenek uygulanınca hedefi tutturur', () => {
  const st = X.defaults(), rows = X.goalSolve(st, 'irr', 25); assert.ok(rows.length > 0);
  for (const r of rows) assert.ok(X.goalOk(r.b, 'irr', 25), r.n + ' uydu');
});
test('roketler: ağır uydu küçük araca sığmaz, fırlatma sayısı kapasiteden çıkar', () => {
  const R = { mass: 1000, count: 4, h: 500, inc: 97 }, L = X.lvList(R), by = n => L.find(x => x.v.n === n);
  assert.ok(by('Electron').no && by('Falcon 9 Transporter').no); assert.equal(by('PSLV-XL').n, 4); assert.equal(by('Falcon 9').n, 1);
});
test('geçişler: ekvator yörüngesi Ankara’dan görünmez, kutupsal yörünge görünür', () => {
  const F = X.obsFrame(39.93, 32.86), t0 = Date.UTC(2026, 11, 18), pv = inc => t => X.circPV(6378.137 + 520, inc, .3, 0, t, t0);
  assert.equal(X.passList(F, pv(0), t0, 24, 10).length, 0);
  const P = X.passList(F, pv(97.5), t0, 48, 10); assert.ok(P.length >= 5 && P.length <= 10, String(P.length));
  for (const p of P) { assert.ok(p.t1 > p.t0 && p.t1 - p.t0 < 12 * 60e3); assert.ok(p.el >= 10 && p.el <= 90) }
});

test('pazar: üretilen müşteri varsayımı bugünkü geliri verir', () => {
  const st = X.defaults(), was = X.REVK.map(k => st.fin[k]);
  st.mkt.on = true; X.mktSeed(st); X.mktSync(st);
  X.REVK.forEach((k, i) => near(st.fin[k], was[i], Math.max(0.005, was[i] * 0.005), k));
  const M = X.mktCalc(st, X.compute(st)); near(M.seg.reduce((a, x) => a + x.rev, 0), M.rev, 1e-9); assert.ok(M.cust > 0 && M.tam >= M.rev);
});
test('yatırım: önerilen turlarla kasa hiç eksiye düşmez, hisseler 100 eder', () => {
  for (const mut of [() => {}, s => { s.fin.dev = 120 }, s => { s.m.count = 60; s.fin.launch = 30 }, s => { s.plan.launch = '' }]) {
    const st = X.defaults(); mut(st); X.fundFill(st, X.compute(st)); const F = X.fundCalc(st, X.compute(st));
    assert.ok(F.min >= -0.01, 'en düşük kasa ' + F.min); assert.equal(F.runout, null);
    if (F.rounds.length) near(Object.values(F.cap).reduce((a, b) => a + b, 0), 100, 1e-6);
  }
});
test('görüntüleme: ekvator yörüngesi Ankara’yı çekemez, uydu sayısı artınca aralık kısalır', () => {
  const st = X.defaults(); Object.assign(st.img, { lat: 39.9, lon: 32.9 });
  st.m.inc = 0; assert.equal(X.imgCalc(st, X.compute(st)).mean, null);
  st.m.inc = 97.5; st.m.count = 2; const a = X.imgCalc(st, X.compute(st)).mean; st.m.count = 12; const b = X.imgCalc(st, X.compute(st)).mean;
  assert.ok(a > 0 && b > 0 && b < a / 3, a + ' → ' + b);
  near(X.lookArc(500, 30) * 6378.137, 295, 5, '500 km, 30° yana yatma (km)');
});
test('zincirleme model: senaryolar doğru sıralanır, aynı tohum aynı sonucu verir', () => {
  const run = sc => X.ksRun({ ...X.KSC[sc], years: 100, runs: 8, seed: 3 }), now = run('now'), stop = run('stop'), good = run('good');
  assert.ok(now.col[100][0] > good.col[100][0] && now.col[100][0] > stop.col[100][0]); assert.ok(now.D[100][0] > now.D[0][0]);
  assert.equal(run('now').col[100][0], now.col[100][0]);
  for (const k of ['D', 'L', 'I', 'col', 'lost']) assert.ok(now[k].every(v => v.every(x => Number.isFinite(x) && x >= 0)), k);
});
test('zincirleme risk: filo büyüdükçe artar; 800–1000 km, 400 km’den kötüdür', () => {
  const s = X.defaults().sus, r = (h, n) => X.cascadeRisk(h, 120, n, 5, s);
  assert.ok(r(520, 100).p1 > r(520, 10).p1 && r(900, 10).R > r(400, 10).R && r(520, 10).p1 > r(520, 10).p10);
});
test('örnek çarpışma: eklenen parçalar isabet olasılığını artırır', () => {
  const R = X.compute(X.defaults()), r = 6378.137 + R.h, v = Math.sqrt(398600.4418 / r);
  const P = { m1: 120, m2: 900, vr: 10, cat: true, N10: X.sbmN(1020, 0.1), N1: X.sbmN(1020, 0.01), h: R.h };
  const C = X.sbmCloud(P, { p0: [r, 0, 0], vA: [0, v, 0], vB: [0, v * 0.4, v * 0.9165], La: 2, Lb: 3, F: 140, seed: 5 });
  const H = X.ksChain(R, P, C, { years: 30 });
  assert.ok(H.dCol(30) > 0 && H.pOwn > 0 && H.pOwn < 1 && H.pOwn >= H.pOwn10, JSON.stringify([H.dCol(30), H.pOwn, H.pOwn10]));
});
test('paylaşım bağlantısı yeni girdileri de taşır', async () => {
  const p = X.defaults(); p.mkt.on = true; p.mkt.gov.n = 77; p.fund.a = { amt: 12, pre: 50, m: 9 }; p.img.lat = -33.5;
  const q = await X.shareDecode(await X.shareEncode(p));
  assert.equal(q.mkt.gov.n, 77); assert.equal(q.fund.a.amt, 12); assert.equal(q.img.lat, -33.5); assert.equal(q.mkt.on, true);
});
test('veri kopyası: CelesTrak veri vermezse 36 saatten genç eski kopya korunur, daha eskisi hata sayılır', async () => {
  const { keepOld, STALE, SKIP } = await import('../tools/veri.mjs'), now = Date.UTC(2026, 11, 24);
  assert.equal(SKIP, 75); assert.equal(STALE, 36 * 3600e3);
  assert.equal(keepOld({ groups: { active: { t: now - 7 * 3600e3 } } }, now), true);
  assert.equal(keepOld({ groups: { active: { t: now - 37 * 3600e3 } } }, now), false);
  assert.equal(keepOld({ groups: {} }, now), false); assert.equal(keepOld({}, now), false); assert.equal(keepOld(undefined, now), false);
});
test('veri kopyası: gereken sütunlar kalır, yüksek yörünge ayrılır', async () => {
  const { shrink } = await import('../tools/veri.mjs');
  const csv = 'OBJECT_NAME,OBJECT_ID,EPOCH,MEAN_MOTION,ECCENTRICITY,INCLINATION,RA_OF_ASC_NODE,ARG_OF_PERICENTER,MEAN_ANOMALY,EPHEMERIS_TYPE,CLASSIFICATION_TYPE,NORAD_CAT_ID,ELEMENT_SET_NO,REV_AT_EPOCH,BSTAR,MEAN_MOTION_DOT,MEAN_MOTION_DDOT\n' +
    '"A, B",1998-067A,2026-12-18T00:00:00,15.5,.0005,51.6,10,20,30,0,U,25544,999,1,.0001,.0001,0\nGEO,2000-001A,2026-12-18T00:00:00,1.0027,.0002,.1,10,20,30,0,U,26000,999,1,0,0,0\n';
  const s = shrink(csv); assert.equal(s.n, 2); assert.equal(s.skipped, 0);
  const L = X.parseAny(s.csv); assert.equal(L.objs.length, 1); assert.equal(L.high.length, 1);
  assert.throws(() => shrink('<html>'));
});

// Aşağıdakiler 2026-12 denetiminde bulunan hataların geri gelmesini önler.
const full = mut => { const st = X.defaults(); mut(st); Object.assign(X.S, st); X.mktSync(X.S); const R = X.compute(X.S); R.eng = X.engCalc(X.S, R); R.plan = X.planCalc(X.S, R); R.x = X.extras(X.S, R); return R };
test('ömür tam yıla yuvarlanır, uydu sayısı sınırlanır', () => {
  const st = X.defaults(); st.m.life = 2.6; st.fin.replace = true; const R = X.compute(st); assert.equal(R.life, 3); assert.ok(R.fin.base.rows[3].cost > R.fin.base.rows[2].cost);
  st.m.count = 1e9; assert.equal(X.compute(st).count, 100000); assert.equal(X.cleanProject({ m: { count: 1e9 } }).m.count, 100000);
});
test('finans: çok yüksek getiride IRR boş kalmaz', () => {
  const b = X.cash({ launch: 1, primary: 50, horizon: 5, discount: 10, growth: 0, ramp: 100 }); assert.ok(b.irr > 10, String(b.irr));
});
test('yatırım: hibe yatırım ihtiyacını tam olarak azaltır', () => {
  const out = g => { const R = full(st => Object.assign(st.fin, { dev: 5, ground: 4, launch: 20, grant: g, replace: false })); return X.fundFlows(X.S, R).out.reduce((a, b) => a + b, 0) };
  const o = out(0); for (const g of [3, 7, 15, 29]) near(o - out(g), g, 1e-6, 'hibe ' + g);
});
test('sürdürülebilirlik: itkisiz yüksek yörüngede çıkış planı puan getirmez', () => {
  const st = X.defaults(); st.m.alt = 900; st.sus.deorbit = true; st.sus.prop = 'none'; const R = X.compute(st); assert.equal(R.sus.act, false); assert.equal(R.sus.deKey, 'fail');
  st.sus.prop = 'elec'; assert.equal(X.compute(st).sus.deKey, 'active');
});
test('kapsama: kesintisizlik yalnızca kutupsal dizilimde kesin söylenir', () => {
  const c = inc => full(st => { Object.assign(st.m, { alt: 1200, inc, count: 200 }); st.eng.planes = 10; st.eng.elev = 5 }).eng.con;
  assert.equal(c(90).cont, true); assert.equal(c(53).cont, false); assert.equal(c(53).est, true);
});
test('çarpışma istatistiği: zincir modelinin izlenen parça olasılığının altına düşmez', () => {
  for (const h of [450, 600, 800, 1000, 1200]) { const st = X.defaults(); st.m.alt = h; const R = X.compute(st), c = X.conjStats(R); assert.ok(c.pLife >= R.cas.p10 * 0.95, h + ' km: ' + c.pLife + ' < ' + R.cas.p10) }
});
test('görüntüleme: büyük takımuyduda çekim aralığı uydu sayısıyla orantılı kısalır', () => {
  const g = n => { const st = X.defaults(); Object.assign(st.img, { lat: 39.9, lon: 32.9, day: false }); st.m.inc = 97.5; st.m.count = n; st.eng.planes = 20; return X.imgCalc(st, X.compute(st)) };
  const a = g(100), b = g(1000), c = g(6000); assert.ok(b.mean < a.mean / 7 && b.mean > a.mean / 14, a.mean + ' → ' + b.mean); assert.ok(c.mean < b.mean / 4 && c.days >= 2); assert.ok(a.max >= a.mean && c.max >= c.mean);
});
test('yer teması: aynı anda gören istasyonların süresi bir kez sayılır', () => {
  const k = Object.keys(X.ST), one = X.passSim(550, 97.5, 10, [k[0]]), two = X.passSim(550, 97.5, 10, [k[0], k[1]]), sum = two[k[0]].min + two[k[1]].min;
  assert.ok(two._any <= sum + 1e-9 && two._any >= Math.max(two[k[0]].min, two[k[1]].min) - 1e-9 && one._any <= two._any + 1e-9);
  near(one._any, one[k[0]].min, 1e-9);
});
test('OMM: boş zorunlu alan 0 sayılmaz, satır atlanır', () => {
  const H = 'CCSDS_OMM_VERS,OBJECT_NAME,OBJECT_ID,EPOCH,MEAN_MOTION,ECCENTRICITY,INCLINATION,RA_OF_ASC_NODE,ARG_OF_PERICENTER,MEAN_ANOMALY,NORAD_CAT_ID,BSTAR,MEAN_MOTION_DOT,MEAN_MOTION_DDOT\n';
  const r = X.parseAny(H + '2.0,TAM,1998-067A,2026-12-18T00:00:00,15.5,.0005,51.6,10,20,30,25544,0,0,0\n2.0,EKSIK,1998-067B,2026-12-18T00:00:00,15.5,.0005,,10,20,30,25545,0,0,0\n'), o = r.objs || r;
  assert.equal(o.length, 1); assert.equal(o[0].n, 'TAM');
});
test('kayıt listeleri birleşince yinelenen düşer, 20 sınırı korunur', () => {
  const x = i => ({ name: 'k' + i, ts: String(i), state: { i } }), a = Array.from({ length: 15 }, (_, i) => x(i)), b = Array.from({ length: 12 }, (_, i) => x(i + 10)), m = X.mergeScenarios(a, b);
  assert.equal(m.list.length, 20); assert.equal(m.lost, 2); assert.equal(m.list.at(-1).name, 'k21');
});
test('risk listesi: skorlar 1–25, sıralı; metinlerde tanımsız değer yok', () => {
  for (const mut of [() => {}, s => { s.m.count = 1; s.sus.prop = 'none'; s.sus.deorbit = true; s.m.alt = 900 }, s => { s.plan.launch = '' }]) {
    const Q = X.riskReg(full(mut)); assert.ok(Q.length >= 12);
    Q.forEach((r, i) => { assert.ok(r.s >= 1 && r.s <= 25 && (!i || r.s <= Q[i - 1].s)); assert.ok(!/undefined|NaN|null/.test(r.why + r.mit + r.trig), r.k + ': ' + r.why) });
  }
});

/* ---------- zaman çizgisi, yakın geçişler, kaçınma, düşüş, gökyüzü ---------- */
test('kaçınma: tam turlarda kayma 3·Δv·t, kafa kafaya gelişte yalnız irtifa farkı işe yarar', () => {
  const n = 2 * Math.PI / 5700;
  near(X.avShift(5700 * 10, n, 0), 3 * 57000, 1, 'boylamsal');
  near(X.avShift(2850, n, Math.PI), 4 / n, 1e-6, 'radyal');
  assert.ok(X.avBest(86400, n, 1).s > X.avBest(3600, n, 1).s * 10);
});
test('düşüş kestirimi: King-Hele iki sınırda da bilinen formüle iner', () => {
  const o = { n: 'X', cls: 'a', per: 250, apo: 250, k: [16.1, 0, 0, 0, 0, 0, 0, .005] }, a = 6378.137 + 250;
  near(X.decayDays(o), 3 * 16.1 * X.scaleH(250) / (2 * a * .01), .01, 'yuvarlak yörünge');
  const e = .15, p = { ...o, per: 250, apo: 250 + 2 * a * e / (1 - e), k: [12, e, 0, 0, 0, 0, 0, .005] };
  near(X.decayDays(p) / (.75 * 12 * e / .01), 1, .03, 'basık yörünge');
  assert.equal(X.decayDays({ ...o, k: [16, 0, 0, 0, 0, 0, 0, -.001] }), null, 'yükselen uydu düşmez');
  assert.ok(!X.decayList([{ ...o, n: 'ISS (ZARYA)', ep: Date.now() }]).length, 'istasyon listeye girmez');
});
test('gökyüzü: tepe, Kutup Yıldızı ve gündüz görünmezlik', () => {
  const t = Date.UTC(2026, 11, 19, 10), F = X.obsFrame(39.93, 32.86), g = X.gmstAt(t), k = 7000 / 6378, [x, y, z] = F.o, p = [(x * Math.cos(g) - y * Math.sin(g)) * k, (x * Math.sin(g) + y * Math.cos(g)) * k, z * k];
  const q = X.skyList(F, t, [{ cls: 'a' }, { cls: 'a' }], i => i ? p.map(v => -v) : p);
  assert.equal(q.list.length, 1); assert.ok(q.list[0].el > 89, 'tam tepede'); assert.equal(q.night, false); assert.equal(q.list[0].eye, false);
  const d = 89.26 * Math.PI / 180, s = X.skyAt(F, t, [Math.cos(d), 0, Math.sin(d)]); near(s.el, 39.93, 1, 'Kutup Yıldızı enlem kadar yüksekte'); assert.ok(s.az < 2 || s.az > 358);
});
test('gökyüzü: dolunayda Ay Güneş’in karşısında', () => { // 24 Aralık 2026 01:28 UTC
  const t = Date.UTC(2026, 11, 24, 1, 28), m = X.moonEci(t), s = X.sunEci(t); assert.ok(m[0] * s[0] + m[1] * s[1] + m[2] * s[2] < -.98);
});
test('zaman çizgisi verisi: katalogla uyumlu, büyük olaylar doğru yılda', async () => {
  const w = {}; new Function('window', fs.readFileSync(path.join(ROOT, 'js/data/history.js'), 'utf8'))(w);
  const b = zlib.gunzipSync(Buffer.from(w.LEO_HIST.z, 'base64')), d = X.histUnpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), w.LEO_HIST.n), M = y => Math.round((y - 1957) * 12), c = X.histCount(d, M(2026)), deb = y => c[2][M(y)];
  assert.equal(b.length, d.n * 10); assert.equal(c[0][8], 0, 'Ekim 1957 öncesi boş'); assert.ok(c[0][11] >= 1);
  assert.ok(deb(2008) - deb(2006.9) > 2000, 'Fengyun-1C'); assert.ok(c[0][M(2026)] > 3 * c[0][M(2019)], 'mega takımuydular');
  for (let i = 0; i < d.n; i += 97) assert.ok(d.end[i] > d.born[i] && d.apo[i] >= d.per[i] - 1 && d.inc[i] <= 180);
});
test('yakın geçiş listesi: okuma ve SOCRATES kısaltma', async () => {
  const { socrates } = await import('../tools/veri.mjs'), H = 'NORAD_CAT_ID_1,OBJECT_NAME_1,DSE_1,NORAD_CAT_ID_2,OBJECT_NAME_2,DSE_2,TCA,TCA_RANGE,TCA_RELATIVE_SPEED,MAX_PROB,DILUTION\n';
  const s = socrates(H + '1,A [+],1,2,B DEB [-],1,2026-12-20 16:07:22.584,0.050,9.5,1.0E-02,0\n3,C,1,4,D,1,2026-12-20 16:07:22,0.001,0.000,3E-01,0\n1,A,1,9,YOK,1,2026-12-21 00:00:00,0.1,8,5E-01,0\n', new Set(['1', '2', '3', '4'])), r = X.socParse(s.csv);
  assert.equal(r.length, 1, 'birlikte uçanlar ve bilinmeyenler elenir'); assert.equal(r[0].b.n, 'B DEB'); assert.equal(r[0].t, Date.UTC(2026, 11, 20, 16, 7, 22, 584)); near(r[0].km, .05, 1e-9);
  assert.ok(X.socParse(fs.readFileSync(path.join(ROOT, 'data/yakin.csv'), 'utf8')).length > 20); assert.equal(X.socParse('<html>').length, 0);
});
test('güneş fırtınası: şiddet ve irtifayla artar, bilinen aralıkta kalır', () => {
  for (const h of [300, 400, 550]) { const k = [5, 6, 7, 8, 9].map(q => X.stmRatio(h, q)); k.forEach((v, i) => assert.ok(v > (i ? k[i - 1] : 1), h + ' km')); }
  assert.ok(X.stmRatio(550, 9) > X.stmRatio(400, 9) && X.stmRatio(400, 9) > X.stmRatio(300, 9));
  assert.ok(X.stmRatio(210, 5) > 1.1 && X.stmRatio(210, 5) < 1.5, 'Şubat 2022: sürüklenme en çok %50 arttı'); assert.ok(X.stmRatio(400, 9) > 3 && X.stmRatio(400, 9) < 8, 'Mayıs 2024: 6 kata kadar');
  const st = X.defaults(), R = X.compute(st), a = X.stormCalc(R, 3, 1), b = X.stormCalc(R, 3, 2); near(b.loss, 2 * a.loss, 1e-9); near(b.slip, 4 * a.slip, 1e-9); assert.ok(X.stormLife(R).dv > 0);
});
test('afet senaryosu: aynı proje günün her saatinde aynı sonucu verir', () => {
  for (const [n, planes, inc] of [[6, 3, 97.5], [4, 2, 45], [2000, 20, 53]]) {
    const st = X.defaults(); st.m = { ...st.m, alt: 520, inc, count: n }; st.eng.planes = planes; const R = X.compute(st); R.eng = X.engCalc(st, R);
    const eski = X.GL.t0; X.GL.t0 = undefined; const m = [0, 7, 14, 21].map(h => X.quakeRun(st, R, 38.42, 27.14, { t0: Date.UTC(2026, 11, 19, h) }).med); X.GL.t0 = eski;
    assert.ok(Math.max(...m) <= Math.min(...m) * 1.25 + 10, `${n} uydu: ${m.map(x => x.toFixed(0))}`);
  }
});

test('diller: şablon, çoğul ve biçim', () => {
  const st = X.defaults(); assert.equal(st.lang, 'en'); X.setS(st); const f = n => X.L(`${n} uydu`, X.Tx`${n} test satellite${n > 1 ? 's' : ''}`);
  X.I18N.de = { '{0} test satellite{1}': '{0} {1?Satelliten:Satellit}', Orbit: 'Umlaufbahn' };
  assert.equal(f(2), '2 test satellites'); st.lang = 'tr'; assert.equal(f(2), '2 uydu');
  st.lang = 'de'; assert.equal(f(2), '2 Satelliten'); assert.equal(f(1), '1 Satellit'); assert.equal(X.L('Yörünge', 'Orbit'), 'Umlaufbahn'); assert.equal(X.L('Yok', 'Not listed'), 'Not listed');
  assert.equal(X.fmt(1234.5), '1.234,5'); assert.equal(X.pcW('5'), '5\u00a0%'); st.lang = 'en'; assert.equal(X.pcW('5'), '5%'); delete X.I18N.de;
});

test('dil sözlükleri yüklenir ve yer tutucuları uydurmaz', () => {
  const dir = path.join(ROOT, 'js/i18n'), L = {}; for (const f of fs.readdirSync(dir)) vm.runInNewContext(fs.readFileSync(path.join(dir, f), 'utf8'), { I18N: L });
  assert.deepEqual(Object.keys(L).sort(), Object.keys(X.LANGS).filter(k => k !== 'en' && k !== 'tr').sort());
  const ph = s => new Set(s.match(/\{\d+/g) || []);
  for (const l in L) { assert.ok(Object.keys(L[l]).length > 2500, l); for (const k in L[l]) { const a = ph(k); for (const p of ph(L[l][k])) assert.ok(a.has(p), `${l}: ${k}`); } }
});

test('büyük filo örneği bütün düzlemleri kapsar', () => {
  const st = X.defaults(); st.m = { ...st.m, count: 4000 }; st.eng.planes = 20; const R = X.compute(st); R.eng = X.engCalc(st, R);
  const D = X.mineSats(R); assert.equal(new Set(D.sats.map(s => s.p)).size, 20); assert.equal(D.sats.length, 600);
});

test('afet senaryosu: süre tutarlı, radar ve ek uydu yavaşlatmaz', () => {
  const st = X.defaults(); st.m = { ...st.m, alt: 520, inc: 97.5, count: 6, mass: 120 }; st.eng.planes = 3; st.eng.st.ankara = st.eng.st.svalbard = true;
  // uyduların başlangıç anı sabitlenir; yoksa sonuç testin çalıştığı saate göre değişir
  const eski = X.GL.t0; X.GL.t0 = Date.UTC(2026, 5, 1, 18);
  const mk = n => { st.m.count = n; const R = X.compute(st); R.eng = X.engCalc(st, R); return R }, t0 = Date.UTC(2026, 5, 1), R = mk(6), o = X.quakeRun(st, R, 38.42, 27.14, { t0 }), s = X.quakeRun(st, R, 38.42, 27.14, { t0, sar: true }), b = X.quakeRun(st, mk(24), 38.42, 27.14, { t0 });
  assert.ok(o.med > 15 && o.best >= 15 && o.best <= o.med && o.med <= o.p90 && o.p90 <= o.worst); assert.ok(s.med < o.med, 'radar geceyi beklemez');
  for (const h of [0, 6, 12]) { X.GL.t0 = Date.UTC(2026, 5, 1, h); const a = X.quakeRun(st, R, 38.42, 27.14, { t0 }), c = X.quakeRun(st, R, 38.42, 27.14, { t0, sar: true }); assert.ok(c.med <= a.med, `radar optikten yavaş olamaz (${h}.00)`) }
  X.GL.t0 = Date.UTC(2026, 5, 1, 18);
  assert.ok(b.med <= o.med, 'daha çok uydu');
  if (o.ev) assert.ok(o.ev.cmd <= o.ev.shot && o.ev.shot <= o.ev.down);
  const no = JSON.parse(JSON.stringify(st)); for (const k in no.eng.st) no.eng.st[k] = false; assert.equal(X.quakeRun(no, R, 38.42, 27.14, { t0 }).none, 'st'); X.GL.t0 = eski;
});
test('afet senaryosu: hızlandırılmış hesap eski adım adım hesapla birebir aynı', () => {
  // beklenen değerler 4.0.0 sürümünün (her adımda tam trigonometri) çıktısıdır
  const st = X.defaults(); st.m = { ...st.m, alt: 520, inc: 97.5, mass: 120 }; st.eng.st.ankara = st.eng.st.svalbard = true; X.setS(st); const eski = X.GL.t0; X.GL.t0 = Date.UTC(2026, 5, 1, 18);
  const got = [[6, 3, false], [6, 3, true], [40, 5, false]].map(([n, pl, sar]) => { st.m.count = n; st.eng.planes = pl; const R = X.compute(st); R.eng = X.engCalc(st, R); const r = X.quakeRun(st, R, 38.42, 27.14, { t0: Date.UTC(2026, 5, 1), sar }); return [r.med, r.p10, r.p90, r.best, r.worst, r.ok, [r.ev.q, r.ev.cmd, r.ev.shot, r.ev.down, r.ev.k1, r.ev.k2]] });
  X.GL.t0 = eski; X.setS(X.defaults());
  assert.deepEqual(got, [[559, 91.66666666666667, 1765, 15, 2912, 1, [1, 520, 22640, 22640, 'svalbard', 'ankara']], [209.66666666666666, 53, 628.3333333333334, 15, 975, 1, [5, 5780, 12160, 12160, 'svalbard', 'ankara']], [123.33333333333333, 24.333333333333336, 621.6666666666666, 15, 765.6666666666666, 1, [36, 10820, 17200, 17200, 'svalbard', 'ankara']]]);
});

/* ---------- v3.1 ekleri ---------- */
test('eski projeler aynı kalır: yeni alanların hepsi etkisiz başlar', () => {
  const d = X.defaults(); assert.deepEqual([d.m.ell, d.fin.cgrow, d.fin.pgrow, d.fin.tax, d.fin.loan, d.fin.altc, d.eng.isl, d.reg.tr], [false, 0, 0, 0, 0, false, false, false]);
  const R = full(() => {}), b = R.fin.base; assert.ok(b.rows.every(r => !r.tax && !r.debt)); near(b.npv, 21.9, 0.05); assert.equal(X.secFin(R), null);
});
test('finans: vergi, kredi ve gider artışı elle hesapla aynı', () => {
  const f = { ...X.defaults().fin, launch: 50, dev: 50, ground: 0, opex: 20, ins: 0, primary: 70, secondary: 0, gov: 0, data: 0, partner: 0, growth: 0, ramp: 100, discount: 10, horizon: 5, replace: false, tax: 20 };
  const t = X.cash(f, null, 5); t.rows.slice(1).forEach(r => { near(r.tax, (70 - 20 - 20) * 0.2, 1e-9); near(r.net, 44, 1e-9); }); // amortisman 100/5
  const k = X.cash({ ...f, tax: 0, loan: 40, rate: 10, term: 4 }, null, 5), pay = 40 * 0.1 / (1 - 1.1 ** -4);
  near(k.rows[0].net, -60, 1e-9); near(k.rows[1].debt, pay, 1e-9); assert.equal(k.rows[5].debt, 0); near(k.npv, X.cash({ ...f, tax: 0 }, null, 5).npv, 1e-9); // faiz = iskonto: NPV değişmez
  near(X.cash({ ...f, tax: 0, cgrow: 10 }, null, 5).rows[3].net, 70 - 20 * 1.21, 1e-9);
  near(X.cash({ ...f, launch: 500, tax: 20 }, null, 5).rows[5].tax, 0, 1e-9); // zarar eden şirket vergi ödemez
});
test('eliptik yörünge: aynı periyot, yerberide hızlı; daire ile aynı uçlarda aynı sonuç', () => {
  const c = full(s => { s.m.alt = 600; }), e = full(s => { s.m.alt = 600; s.m.ell = true; s.m.apo = 600; }); near(e.o.period, c.o.period, 1e-9); near(e.o.decay / c.o.decay, 1, 1e-6);
  const q = full(s => { s.m.alt = 400; s.m.ell = true; s.m.apo = 1200; }); near(q.h, 800, 1e-9); assert.ok(q.o.vP > q.o.vA && q.o.decay < full(s => { s.m.alt = 800; }).o.decay && q.o.decay > full(s => { s.m.alt = 400; }).o.decay);
});
test('belirsizlik: aralık orta değeri içerir', () => {
  const R = full(() => {}), [a, b] = X.lifeRange(X.S, R), c = X.conjStats(R); assert.ok(a < R.o.decay && R.o.decay < b); assert.ok(c.pLo < c.pLife && c.pLife < c.pHi);
});
test('kütle, yönelim, ısı: bütün türlerde sonlu; girilen kütle yeterli', () => {
  const st = X.defaults(); for (const a of ['coarse', 'std', 'fine']) for (const c of ['white', 'osr', 'black', 'kapton']) { const R = full(s => { s.eng.point = a; s.eng.coat = c; s.eng.isl = true; }); assert.ok(!/NaN|undefined|Infinity/.test(JSON.stringify(X.engSecs(R))), a + c); }
  assert.ok(st.eng.pay === 0); const R = full(s => { s.eng.pay = 119; }); assert.ok(R.eng.mass.left < 0, 'dolu kütle uyarı verir');
});
test('Türkiye seçilince TUA ve BTK maddeleri eklenir', () => {
  const ids = t => full(s => { s.m.type = 'internet'; s.reg.tr = t; }).reg.items.length, a = ids(false), b = ids(true); assert.ok(b > a, `${a} ${b}`);
});
test('ağırlık denemesi: sıralama ağırlığa göre değişir', () => {
  const l = [{ sus: 90, fin: 10, reg: 50, res: 50 }, { sus: 10, fin: 90, reg: 50, res: 50 }]; assert.deepEqual([...X.wtRank(l, { sus: 60, fin: 10, reg: 15, res: 15 })], [1, 2]); assert.deepEqual([...X.wtRank(l, { sus: 10, fin: 60, reg: 15, res: 15 })], [2, 1]);
});
test('ağırlık denemesi: aynı iki tasarım birinciliği paylaşır', () => {
  const a = { sus: 70, fin: 40, reg: 50, res: 50 }, p = X.wtFirst([a, { ...a }, { sus: 1, fin: 1, reg: 1, res: 1 }]); near(p[0], .5, 1e-9); near(p[1], .5, 1e-9); assert.equal(p[2], 0);
});
test('kredi açıklaması: faiz iskontodan yüksekken “düşük” demez', () => {
  const t = (rate, tax) => { X.setS(X.S); const R = full(s => Object.assign(s.fin, { loan: 10, rate, tax, discount: 10 })); return JSON.stringify(X.secFin(R).n); };
  assert.match(t(8, 0), /costs less than the discount/); assert.match(t(11, 30), /interest lowers your tax/); assert.match(t(10, 0), /unchanged/); assert.match(t(15, 0), /lowers NPV/);
});
test('raporlar tek ömür ve tek iniş süresi yazar', () => {
  const R = full(s => { Object.assign(s.m, { ell: true, alt: 420, apo: 900 }); s.env.sw = 'month'; }), t = X.chDecay(R, 400).it.map(x => x[3]).find(x => /420–900 km/.test(x)); assert.ok(t.endsWith(X.fmtLife(R.o.decay)), t);
  near(X.imgCalc(X.S, R).latency * 60, R.eng.isl.wait, 1e-9);
});
// Excel formüllerini bağımsız olarak yeniden hesaplar ve sitenin sonucuyla karşılaştırır
function xlsxOpen(u8) { // sıkıştırmasız ZIP
  const b = Buffer.from(u8), out = {}; let o = 0;
  while (b.readUInt32LE(o) === 0x04034b50) { const n = b.readUInt32LE(o + 18), l = b.readUInt16LE(o + 26), k = b.toString('utf8', o + 30, o + 30 + l), d = b.subarray(o + 30 + l, o + 30 + l + n); assert.equal(X.crc32(d), b.readUInt32LE(o + 14), k); out[k] = d.toString('utf8'); o += 30 + l + n; } return out;
}
function xlsxCalc(files) {
  const un = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&'), names = [...files['xl/workbook.xml'].matchAll(/<sheet name="([^"]+)"/g)].map(m => un(m[1])), C = {}, V = {};
  names.forEach((n, i) => { for (const m of files[`xl/worksheets/sheet${i + 1}.xml`].matchAll(/<c r="([A-Z]+\d+)"[^>]*>(.*?)<\/c>/g)) { const f = /<f>(.*?)<\/f>/.exec(m[2]), v = /<v>(.*?)<\/v>/.exec(m[2]), t = /<t[^>]*>(.*?)<\/t>/.exec(m[2]); C[n + '!' + m[1]] = { f: f && un(f[1]), v: v ? (isNaN(v[1]) || v[1] === '' ? un(v[1]) : +v[1]) : t ? un(t[1]) : '' }; } });
  const g = k => { if (k in V) return V[k]; const c = C[k]; if (!c) return 0; return V[k] = c.f ? ev(c.f, k.split('!')[0]) : c.v; };
  const rng = (s, a, b) => { const c = a.match(/[A-Z]+/)[0], r = []; for (let i = +a.match(/\d+/)[0]; i <= +b.match(/\d+/)[0]; i++) r.push(g(s + '!' + c + i)); return r; };
  const F = { MAX: Math.max, MIN: Math.min, MOD: (a, b) => a % b, AND: (...a) => a.every(Boolean), SUM: a => a.reduce((x, y) => x + (+y || 0), 0), PMT: (r, n, p) => -p * r / (1 - (1 + r) ** -n),
    SUMIFS: (s, c, t) => s.reduce((a, x, i) => a + (c[i] >= +t.replace('>=', '') ? x : 0), 0), IFERROR: (a, b) => Number.isFinite(a) ? a : b, IRR: a => { let l = -0.95, h = 100; if (!(a[0] < 0) || a.reduce((s, v, k) => s + v / .05 ** k, 0) <= 0) return NaN; for (let i = 0; i < 300; i++) { const m = (l + h) / 2; a.reduce((s, v, k) => s + v / (1 + m) ** k, 0) > 0 ? l = m : h = m; } return l; } };
  const ev = (f, sh) => { let e = f.replace(/(?:'([^']+)'!)?\$?([A-Z]+)\$?(\d+)(?::\$?([A-Z]+)\$?(\d+))?/g, (_, s, c, r, c2, r2) => c2 ? `R(${JSON.stringify(s || sh)},"${c + r}","${c2 + r2}")` : `G(${JSON.stringify((s || sh) + '!' + c + r)})`);
    e = e.replace(/<>/g, '!==').replace(/([^<>!=])=([^=])/g, '$1===$2').replace(/">==="/g, '">="').replace(/&/g, '+').replace(/\^/g, '**').replace(/\bIF\(/g, 'IFF(');
    // IF tembel değerlendirilmez; hücre başvuruları önbellekli olduğundan sonuç değişmez
    return new Function('G', 'R', 'IFF', ...Object.keys(F), 'return ' + e)(g, rng, (a, b, c) => a ? b : c, ...Object.values(F)); };
  return { C, g, names };
}
test('Excel dosyası: formüller sitenin hesabıyla aynı sonucu verir', () => {
  const cases = [() => {}, s => Object.assign(s.fin, { tax: 25, loan: 20, rate: 8, term: 5, cgrow: 5, pgrow: -2, horizon: 12 }), s => Object.assign(s.fin, { tax: 25, loan: 900, rate: 0, term: 15, grant: 5, replace: false, altc: true }), s => { Object.assign(s.fin, { primary: 1, tax: 30, loan: 10, horizon: 20 }); s.m.life = 3; }, s => { Object.assign(s.fin, { pre: 4, vopex: 60, tax: 25, loan: 20, cgrow: 3 }); s.m.fail = 8; s.m.spare = 2; s.mkt.cash = s.mkt.on = true; Object.assign(s.mkt, { cac: 900 }); s.mkt.primary = { n: 80, win: 25, price: .4 }; }, s => { Object.assign(s.fin, { cntc: true, cntRef: 6, vopex: 100, pre: 2, altc: true, horizon: 15 }); s.m.fail = 20; s.m.life = 4; }, s => Object.assign(s.fin, { primary: .1, secondary: 0, gov: 0, data: 0, partner: 0 })];
  cases.forEach((f, i) => {
    const R = full(f), z = xlsxCalc(xlsxOpen(X.cashXlsx(R))); let n = 0;
    for (const [k, c] of Object.entries(z.C)) if (c.f) { const v = z.g(k); n++; if (typeof c.v === 'number') near(v, c.v, 1e-6 * Math.max(1, Math.abs(c.v)), `${i} ${k} ${c.f}`); else assert.equal(v, c.v, `${i} ${k}`); }
    assert.ok(n > 80); near(z.g(z.names[0] + '!B7'), R.fin.base.npv, 1e-6, i + ' NPV');
  });
});
test('yıllık nakit tabloları toplanır: gelir − gider − vergi + alınan kredi − taksit = net', () => {
  const N = s => +s.replace(/,/g, ''), num = R => X.cashCsv(R).replace('\uFEFF', '').split('\r\n').map(l => l.split(',')), sg = { Revenue: 1, Cost: -1, Tax: -1, 'Loan received': 1, 'Loan payment': -1 };
  for (const loan of [0, 20, 900]) for (const tax of [0, 25]) for (const pre of [1, 4]) for (const [grant, x] of [[0, { replace: false }], [tax ? 5 : 999, { replace: true, horizon: 12, cgrow: 6, pgrow: -2, vopex: 40 }]]) {
    const R = full(s => { Object.assign(s.fin, { loan, rate: 8, tax, pre, grant, ...x }); if (x.cgrow) { s.m.life = 4; s.m.spare = 2; s.m.fail = 6; } }), b = R.fin.base, id = JSON.stringify({ loan, tax, pre, grant, ...x }), [h, ...rows] = num(R), H = h.map(t => t.replace(/ \(.*/, '')), k = H.indexOf('Net');
    assert.equal(H.includes('Loan received'), b.loan > 0, id); assert.equal(rows.length, b.all.length);
    rows.forEach(r => near(H.slice(1, k).reduce((a, t, i) => a + sg[t] * r[i + 1], 0), +r[k], .0031, id + ' CSV ' + r[0]));
    if (b.loan) near(rows.reduce((a, r) => a + +r[H.indexOf('Loan received')], 0), b.loan, .0031, id);
    const txt = X.reportText(R).split('\n'), i = txt.findIndex(l => /^Year +Revenue/.test(l)), th = txt[i].trim().split(/ {2,}|(?<=Revenue|Cost|Tax|received|payment|Net) +/), tk = th.indexOf('Net');
    b.all.forEach((_, j) => { const c = txt[i + 1 + j].trim().split(/\s+/).map(N); assert.equal(c.length, th.length, txt[i]); near(th.slice(1, tk).reduce((a, t, q) => a + sg[t] * c[q + 1], 0), c[tk], .301, id + ' TXT ' + c[0]); });
    const z = xlsxCalc(xlsxOpen(X.cashXlsx(R))), sh = z.names[2] + '!', col = {}; for (const c in z.C) if (/![A-Z]+1$/.test(c) && c.startsWith(sh)) col[z.g(c)] = c.slice(sh.length, -1);
    assert.equal('Loan received' in col, b.loan > 0, id);
    b.all.forEach((r, j) => { const g = t => col[t] ? +z.g(sh + col[t] + (j + 2)) || 0 : 0; near(g('Revenue') - g('Operating cost') - g('Renewal') - g('Payment') - g('Tax') - g('Investment') + g('Loan received'), g('Net'), 1e-6, id + ' XLSX ' + r.y); near(g('Net'), r.net, 1e-6, id); });
  }
  const f = xlsxOpen(X.cashXlsx(full(s => { s.fin.pre = 3; }))), k = Object.keys(f).find(k => /sheet2/.test(k)); f[k] = f[k].replace(/(Loan amount<.*?<v>)0(<)/, '$150$2'); // kredisiz indirilen dosyaya sonradan kredi girilir
  const z = xlsxCalc(f), sh = z.names[2] + '!'; assert.equal(z.g(sh + 'P1'), 'Loan received'); near(z.g(sh + 'P2') + z.g(sh + 'P3') + z.g(sh + 'P4'), z.g(z.names[0] + '!B6'), 1e-9); for (const r of [2, 3, 4]) near(z.g(sh + 'P' + r) - z.g(sh + 'O' + r), z.g(sh + 'K' + r), 1e-9);
});
test('README’deki Planet Labs sınaması: gelir %88,1, gider %51,8', () => { // M$; mali yıl 2022–2026
  const rev = [131.209, 191.256, 220.696, 244.352, 307.727], eb = [-41.052, -56.801, -55.284, -10.627, 15.495], r0 = 113.168, g = r0 / 95.736 - 1;
  const R = X.cash({ ...X.defaults().fin, launch: 0, dev: 0, ground: 0, opex: r0 + 11.218, ins: 0, primary: r0 * (1 + g), secondary: 0, gov: 0, data: 0, partner: 0, growth: g * 100, ramp: 100, horizon: 5, replace: false }, null, 5).rows.slice(1);
  const acc = (f, a) => 100 - R.reduce((s, r, i) => s + Math.abs(f(r) / a[i] - 1), 0) * 20; near(acc(r => r.rev, rev), 88.1, 0.05); near(acc(r => r.op, rev.map((v, i) => v - eb[i])), 51.8, 0.05);
});

/* ---------- 4.0 ile gelen hesaplar ---------- */
test('skor sınırı: hazır modellerin hiçbiri takılmaz; bağlantı 49, iki engel 34 ile sınırlar', () => {
  for (const t of Object.keys(X.TYPES)) { const st = X.defaults(), T = X.TYPES[t]; Object.assign(st.m, { type: t, ...T.p }); ['launch', 'dev', 'ground', 'opex', 'ins', 'primary', 'secondary', 'gov', 'data', 'partner'].forEach((k, i) => st.fin[k] = T.f[i]); const R = X.compute(st); assert.equal(R.gate.cap, 100, t); assert.equal(R.overall, R.raw, t); }
  const a = full(s => { s.eng.rate = 1e5; }), b = full(s => { s.eng.rate = 1e5; s.eng.pay = 1e4; });
  assert.equal(a.gate.cap, 49); assert.ok(a.overall <= 49 && a.raw > 49); assert.equal(b.gate.cap, 34); assert.ok(b.overall <= 34);
  near(a.sus.score, full(() => {}).sus.score, 1e-9); near(a.fin.score, full(() => {}).fin.score, 1e-9); assert.equal(X.gateWhy(b).length, 2);
  assert.equal(full(s => { s.eng.rate = 1e5; s.reg.band = ''; }).gate.cap, 100); // bant seçilmemişse bağlantı sınırlamaz
});
test('eski kayıtlı tasarımın skoru bugünkü sınırla düzeltilir', () => {
  const st = X.defaults(); st.eng.rate = 1e5; const l = [{ state: st, sum: { overall: 78 } }]; X.scFix(l); assert.equal(l[0].sum.overall, 49); assert.equal(l[0].sum.cap, 49);
});
test('arıza ve yedek: çalışan uydu payı elle hesapla aynı', () => {
  near(X.availAt(1, 0, .1, 2), .81, 1e-12); near(X.availAt(2, 1, .1, 1), (.027 + 2 * .972) / 2, 1e-12); assert.equal(X.availAt(5, 0, 0, 3), 1);
  near(X.availAt(190, 10, .06, 1), X.availAt(191, 10, .06, 1), .003, 'binom ile normal yaklaşım arasında sıçrama yok');
  const a = full(s => { s.m.fail = 10; }), b = full(s => { s.m.fail = 10; s.m.spare = 3; }); assert.ok(a.fin.base.npv < full(() => {}).fin.base.npv && b.fin.base.rows[3].av > a.fin.base.rows[3].av && b.fin.base.capex > a.fin.base.capex);
});
test('geliştirme yılları: para önceden çıkar, NPV ilk harcama yılına indirgenir', () => {
  const f = { launch: 10, dev: 20, ground: 10, opex: 0, ins: 0, primary: 20, secondary: 0, gov: 0, data: 0, partner: 0, growth: 0, ramp: 100, discount: 10, horizon: 3, pre: 2 }, r = X.cash(f, {}, 10);
  assert.equal(String(r.all.map(x => x.y)), '-1,0,1,2,3'); near(r.all[0].net, -15, 1e-9); near(r.all[1].net, -25, 1e-9); near(r.npv, -15 - 25 / 1.1 + 20 / 1.1 ** 2 + 20 / 1.1 ** 3 + 20 / 1.1 ** 4, 1e-9); near(r.capex, 40, 1e-9);
});
test('gider ve müşteri: iş hacmiyle büyüyen pay, kazanma maliyeti yalnız yeni müşteriye', () => {
  const f = { launch: 0, dev: 0, ground: 0, opex: 10, ins: 0, primary: 100, secondary: 0, gov: 0, data: 0, partner: 0, growth: 20, ramp: 100, discount: 10, horizon: 3 }, o = v => X.cash({ ...f, vopex: v }, {}, 10).rows.slice(1).map(r => r.op);
  o(0).forEach(v => near(v, 10, 1e-9)); o(100).forEach((v, i) => near(v, 10 * 1.2 ** i, 1e-9)); near(o(50)[1], 11, 1e-9);
  const st = X.defaults(); Object.assign(st.fin, { growth: 0, ramp: 100 }); Object.assign(st.mkt, { cac: 500, churn: 10 }); st.mkt.primary = { n: 100, win: 20, price: 1 }; for (const k of ['secondary', 'gov', 'data', 'partner']) st.mkt[k] = { n: 0, win: 10, price: 0 };
  const a = X.mktAcq(st); near(a[0], 10, 1e-9); near(a[1], 1, 1e-9); // 20 müşteri × 0,5 M$; sonra yalnız kaybedilen %10
});
test('uydu sayısı: öğrenme eğrisi ve gelir payı', () => {
  const f = { cntc: true, cntRef: 10, learn: 10, cntRev: 70, launch: 10, dev: 20, primary: 10, secondary: 0, gov: 0, data: 0, partner: 0 }, o = X.cntFin(f, 20);
  near(o.launch, 20, 1e-9); near(o.dev, 10 + 10 * 2 * .9, 1e-9); near(o.primary, 17, 1e-9); assert.equal(X.cntFin(f, 10).dev, 20); assert.equal(X.cntFin({ ...f, cntc: false }, 20).launch, 10);
});
test('radyasyon: yayımlanmış değerlere yakın, levha kalınlaştıkça azalır', () => {
  const D = (h, i, mm, y) => { const q = X.doseAt(h, i, mm); return ((q.trap + q.pole) * y + q.sun) / 1000; };
  near(D(800, 98, 1, 10), 30, 3); near(D(800, 98, 4, 10), 3, 1); let p = 1e9; for (const mm of [.5, 1, 2, 4, 8]) { const v = D(600, 53, mm, 5); assert.ok(v < p); p = v; }
  assert.ok(D(800, 53, 2, 5) > D(500, 53, 2, 5)); assert.equal(full(s => { s.m.alt = 1200; }).eng.dose.no, true);
});
test('geçiş saati: şafak–alacakaranlıkta gölge kısa, öğlen uzun', () => {
  const e = t => { const R = full(s => { s.m.alt = 600; s.m.inc = 97.79; s.eng.ltan = t; }); return X.engCalc(X.S, R).sun; };
  assert.equal(e(''), null); assert.ok(e('6').eclMin < 25 && e('12').eclMin > 34 && e('12').eclMin <= 36);
});
test('kamera ve bulut: elle hesap; Konya yazın açık, kışın bulutlu', () => {
  const R = full(s => { s.m.alt = 500; Object.assign(s.img, { foc: 5, pix: 5, ap: 50, ang: 0, cloud: true, lat: 37.87, lon: 32.48 }); }), c = X.camCalc(X.S, R);
  near(c.gsd, .5, 1e-9); near(c.dif, 1.22 * .55e-6 * 5e5 / .5, 1e-9); near(c.res, c.dif, 1e-12);
  const q = X.cloudCalc(37.87, 32.48); assert.ok(q.m.every(v => v >= 0 && v <= 1) && [6, 7].includes(q.best) && [11, 0, 1].includes(q.worst)); assert.ok(X.cloudCalc(22, 25).avg < .35 && X.cloudCalc(-57, 20).avg > .8);
});
test('yere düşme riski ve fırlatma karbonu', () => {
  const R = full(s => { s.m.mass = 5668; s.m.inc = 57; s.m.alt = 570; }), c = X.casCalc(X.S, R); near(1 / c.lo, 3200, 900, 'UARS'); assert.ok(c.hi > c.lo && c.st !== 'good');
  assert.equal(X.casCalc(X.S, full(s => { s.m.mass = 10; })).st, 'good'); near(X.co2Of('Falcon 9'), 488.4 * .934, 1e-9);
});
test('ABD ve Fransa: maddeler ve çıkış süresi', () => {
  const k = f => { const R = full(f); return R.reg.items.map(x => x.k); }, a = k(() => {}), b = k(s => { s.reg.us = s.reg.fr = true; }); assert.ok(!a.includes('fcc') && ['fcc', 'faa', 'los'].every(x => b.includes(x)));
  const r = n => { const R = full(s => { s.reg.fr = true; s.m.count = n; s.m.life = 5; }); return X.dispRules(X.S, R)[0].lim; }; assert.deepEqual([r(10), r(100), r(1000)], [15, 5, 2]);
});
test('yörünge dosyaları: OMM geri okunur, OEM hızı konumla tutarlı', () => {
  const R = full(s => { s.m.alt = 550; s.m.count = 3; s.eng.planes = 1; }), x = X.ommXml(R, 'A&B'), z = X.oemKvn(R, 'Çağrı'); assert.equal(x.split('</omm>').length - 1, 3); assert.ok(x.includes('A&amp;B-1')); near(+/<MEAN_MOTION>([\d.]+)/.exec(x)[1], 86400 / (R.o.period * 60), 1e-4);
  const L = z.split('\n').filter(l => /^20\d\d-/.test(l)).map(l => l.split(' ').map(Number)), v = L[0].slice(4, 7); near(Math.hypot(...v), R.o.v, .01); near(Math.hypot(...L[0].slice(1, 4)), 6378.137 + 550, .01); assert.equal(L.length, 3 * 1441); assert.ok(!/[^\x00-\x7f]/.test(z));
});
test('takvim dosyası: kurallara uygun satırlar', () => {
  const t = Date.UTC(2026, 11, 24, 3, 4, 5), s = X.icsOf([{ t0: t, t1: t + 6e5 }], { id: '1', place: 'Konya, Türkiye', title: () => 'ISS; en çok 45°, uzun ' + 'ş'.repeat(60), desc: () => 'a\nb' });
  assert.ok(s.includes('DTSTART:20261224T030405Z') && s.includes('LOCATION:Konya\\, Türkiye') && s.includes('a\\nb')); for (const l of s.split('\r\n')) assert.ok(Buffer.byteLength(l) <= 75, l); assert.ok(s.replace(/\r\n /g, '').includes('ş'.repeat(60)));
});
test('en iyi tasarımı arama: listede geçilemeyen seçenekler kalır, bekleme uyduyla kısalır', () => {
  const Q = X.scanRun(X.defaults()); assert.ok(Q.all.length >= 40 && Q.front.length >= 1); Q.front.forEach((a, i) => { assert.ok(!Q.all.some(b => b.s > a.s + .05 && b.x < a.x - 1e-6)); if (i) assert.ok(a.s > Q.front[i - 1].s && a.x >= Q.front[i - 1].x); });
  assert.ok(X.waitSim(550, 97.6, 24, 6, 38, 10) < X.waitSim(550, 97.6, 4, 2, 38, 10)); assert.equal(X.waitSim(550, 10, 4, 1, 60, 10), 24);
});
test('geri al ve yinele', () => {
  const st = X.defaults(); X.setS(st); Object.assign(X.UNDO, { past: [], next: [], cur: '', key: '', sh: null }); X.histTrack(); st.m.alt = 600; X.histTrack(); st.m.alt = 700; X.histTrack(); assert.equal(X.UNDO.past.length, 2); assert.equal(JSON.parse(X.UNDO.past[1]).m.alt, 600);
  for (let i = 0; i < 100; i++) { st.m.alt = 700 + i + 1; X.histTrack(); } assert.equal(X.UNDO.past.length, 80); X.setS(X.S);
});
test('en iyi tasarımı arama: listedeki sayılar, uygulanınca çıkan sayılarla aynı', () => {
  for (const on of [false, true]) { const mk = () => { const st = X.defaults(); st.fin.cntc = on; st.fin.cntRef = st.m.count; return st; }, Q = X.scanRun(mk()); assert.ok(Q.front.some(a => a.q !== 1));
    for (const a of Q.front) { const st = mk(); X.setS(st); X.scaleCount(a.q, 1, a.n); st.m.inc = a.inc; st.m.alt = a.h; st.eng.planes = a.p; const R = X.compute(st); near(R.overall, a.s, .01, `skor ${on} ${a.n}`); near(R.fin.base.capex, a.x, .01, `yatırım ${on} ${a.n}`); near(R.fin.base.npv, a.npv, .02, `NPV ${on} ${a.n}`); } }
  X.setS(X.S);
});
test('arama ve hedef sonuçları güneş ayarı ya da fırlatma tarihi değişince eskir', () => {
  for (const f of [X.goalSig, X.scnSig]) for (const mut of [s => { s.env.sw = 'manual'; }, s => { s.env.f107 = 250; }, s => { s.plan.launch = '2031-01'; }]) { const st = X.defaults(); X.setS(st); const a = f(); assert.equal(f(), a); mut(st); assert.notEqual(f(), a); }
  X.setS(X.S);
});
test('takvim: yörüngeden çıkış süresi sürdürülebilirlik hesabındaki ömürle aynı', () => {
  const st = X.defaults(); st.env.sw = 'month'; st.sus.deorbit = false; st.m.alt = 450; const R = X.compute(st), d = X.planCalc(st, R).bars.find(b => b[0] === 'disp'); assert.ok(Math.abs(R.sus.end - R.o.decay) > 1); near(d[2] - d[1], Math.max(3, R.sus.end * 12), .51);
});
test('güç: gölgeye girmeyen yörüngede çevrim yok, rapor grafiği bozulmaz, gölge süresi her yerde aynı', () => {
  const R = full(s => { s.m.type = 'internet'; s.m.alt = 1450; s.m.inc = +X.orbitCalc(1450, 90).sso.toFixed(2); s.eng.ltan = '6'; }), p = R.eng.pow; assert.equal(R.eng.sun.eclMin, 0); assert.equal(p.cycles, 0); assert.equal(X.eclM(R), 0);
  const nums = v => Array.isArray(v) ? v.every(nums) : typeof v !== 'number' || Number.isFinite(v); assert.ok(nums(X.chPower(R, 400).it));
  const Q = full(s => { s.eng.ltan = '6'; }); assert.ok(Q.eng.sun.eclMin < Q.o.eclMin - 5); assert.equal(Q.eng.pow.Te, X.eclM(Q)); near(Q.eng.pow.dod, Q.eng.pow.P * Q.eng.pow.Te / 60 / .9 / Q.eng.pow.batt, 1e-9); { const D = full(() => {}); assert.equal(X.eclM(D), D.o.eclMin); }
});
test('geçiş saati değişince geçiş listesi ve afet senaryosu eskir', () => {
  const st = X.defaults(); X.setS(st); const mk = t => { st.eng.ltan = t; const R = X.compute(st); R.eng = X.engCalc(st, R); return R; }, a = X.quakeSig(mk('')), b = X.quakeSig(mk('6')); assert.notEqual(a, b); assert.equal(b, X.quakeSig(mk('6')));
  const pas = t => { ctx.__R = mk(t); vm.runInContext('LAST=__R', ctx); return X.passSig(['Ankara', 39.9, 32.9]); }; assert.notEqual(pas(''), pas('6')); vm.runInContext('LAST=null', ctx); X.setS(X.S);
});
test('istasyon paylaşımı: anten arttıkça kayıp azalır, sınırlar aşılmaz, tek geçişle uyumlu', () => {
  const R = full(s => { s.m.count = 24; s.eng.planes = 4; s.m.inc = 53; }), q = X.shareSim(X.S, R); q.rows.forEach((r, i) => { assert.ok(r.min <= r.m * R.eng.st.length * 1440 + 1e-6 && r.use <= 1 + 1e-9); if (i) assert.ok(r.use >= q.rows[i - 1].use); });
  near(q.uni / 24, R.eng.contact, R.eng.contact * .12); assert.ok(q.need <= Math.max(...q.peak.map(p => p.n))); near(q.rows.at(-1).use, 1, 1e-9);
  assert.equal(X.shareSim(X.S, full(s => { s.m.count = 1; })), null); const T = full(s => { s.m.count = 2; s.eng.planes = 1; }); near(X.shareSim(X.S, T).cur.use, 1, .02, 'karşı fazdaki iki uydu');
  const B = full(s => { s.m.count = 5000; s.eng.planes = 50; }); assert.ok(X.shareSim(X.S, B).cur.use < .1); assert.ok(X.secShare(B).rows.length <= 7);
});
test('düzlemlere yayılma: J2 kayması ve Hohmann elle hesapla aynı, kapalıyken yakıt değişmez', () => {
  const f = d => full(s => { s.m.alt = 550; s.m.inc = 53; s.eng.planes = 3; s.eng.drop = d; }), R0 = f(0), R = f(350), p = R.eng.ph; assert.equal(R0.eng.ph, null); assert.equal(R0.eng.prop.dvR, 0);
  near(p.rate, Math.abs(X.orbitCalc(350, 53).prec - X.orbitCalc(550, 53).prec), 1e-9); near(p.total, 240 / p.rate, 1e-6); near(p.dv, (X.orbitCalc(350, 53).v - X.orbitCalc(550, 53).v) * 1000, .5); near(R.eng.prop.dv - R0.eng.prop.dv, 1.1 * (p.dv + p.dvH), 1e-9);
  assert.equal(full(s => { s.m.inc = 90; s.eng.drop = 400; }).eng.ph.ok, false); assert.equal(full(s => { s.m.ell = true; s.eng.drop = 400; }).eng.ph, null); assert.equal(f(550).eng.ph.ok, false); assert.equal(full(s => { s.eng.planes = 1; s.eng.drop = 400; }).eng.ph.total, 0);
  assert.equal(X.secPhase(f(350)).n.length, 0); assert.equal(X.secPhase(full(s => { s.m.inc = 53; s.eng.drop = 400; s.sus.prop = 'none'; })).n[0][0], 'bad');
});
test('sürükleme yelkeni: bulunan alan ömrü hedefe indirir, aktif çıkışta gösterilmez', () => {
  const R = full(s => { s.sus.deorbit = false; s.m.alt = 600; }), q = X.sailCalc(X.S, R); assert.equal(q.rows.map(r => r.t).join(), '5,1'); for (const r of q.rows) near(X.dragLife(600, 600, X.SBM_AM0, R.F, 0, 1e6) / X.dragLife(600, 600, X.SBM_AM0 * (1 + r.a / 2 / (X.SBM_AM0 * R.mass)), R.F, 0, 1e6), q.y / r.t, .05);
  assert.equal(X.sailCalc(X.S, full(() => {})), null); assert.equal(X.sailCalc(X.S, full(s => { s.sus.deorbit = false; s.m.alt = 400; })), null);
});
test('yeni mühendislik metinleri beş sözlükte de var', () => {
  const L = {}; for (const l of ['de', 'fr', 'es', 'pt', 'fi']) vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/i18n', l + '.js'), 'utf8'), { I18N: L });
  const R = full(s => { s.eng.drop = 400; s.m.inc = 53; s.sus.deorbit = false; s.m.alt = 600; }); for (const l in L) for (const s of [X.secShare(R), X.secPhase(R), X.secSail(R)]) for (const t of [s.h, s.lead, s.p].filter(t => !/\d/.test(t))) assert.ok(L[l][t], l + ': ' + t);
});

/* ---------- finans denetimi ---------- */
test('fırlatma tahmini uygulanınca hesaba aynen girer (irtifa ve uydu sayısı seçenekleri açıkken de)', () => {
  const R = full(s => { Object.assign(s.fin, { cntc: true, cntRef: 6, altc: true, altRef: 400 }); s.m.count = 24; s.m.alt = 800; }), e = R.fin.launchEst; near(e, 24 * R.mass * X.S.fin.ppk / 1e6, 1e-9);
  X.setS(X.S); X.setLAST(R); X.S.fin.launch = X.launchIn(e, 6); near(X.compute(X.S).fin.f.launch, e, 1e-4);
  X.S.fin.launch = 0; X.setLAST(X.compute(X.S)); X.S.fin.launch = X.launchIn(e, 6); near(X.compute(X.S).fin.f.launch, e, 1e-4, 'fırlatma 0 iken');
});
test('hedef önerisi: pazar hesabı açıkken de uygulanan seçenek listedekiyle aynı', () => {
  const mk = () => { const st = X.defaults(); st.mkt.on = st.mkt.cash = true; X.mktSeed(st); st.mkt.cac = 2000; X.mktSync(st); return st; }, rows = X.goalSolve(mk(), 'irr', 30); assert.ok(rows.some(r => r.q !== 1));
  for (const r of rows) { const st = mk(); X.setS(st); X.scaleCount(r.q, r.p, r.n); X.setAlt(st, r.h); X.mktSync(st); const R = X.compute(st); near(R.fin.base.npv, r.b.npv, .01, String(r.n)); near(R.overall, r.s, .01); assert.ok(X.goalOk(R.fin.base, 'irr', 30)); }
  X.setS(X.S);
});
test('pazar: başabaş oranı, irtifa ve uydu sayısı geliri değiştirse de birim ekonomisiyle aynı', () => {
  const R = full(s => { s.mkt.on = true; X.mktSeed(s); Object.assign(s.fin, { cntc: true, cntRef: 6, cntRev: 100, altc: true, altRef: 400, altRev: 5 }); s.m.count = 12; s.m.alt = 600; }), M = X.mktCalc(X.S, R), b = R.fin.base; near(b.rev0 / M.rev, 2.2, .001);
  near(M.winBe, R.x.be / b.rev0, 1e-9); near(M.gm, (b.rev0 - b.cost) / b.rev0, 1e-9); near(M.arpa, b.rev0 / M.cust, 1e-9);
});
test('raporlar: yatırım dağılımı yedekleri de sayar; kasa tablosu giren ve çıkanla tutar; kazanma maliyeti notu doğru', () => {
  const R = full(s => { s.m.spare = 2; s.mkt.on = s.mkt.cash = true; X.mktSeed(s); }); near(X.capexParts(R).reduce((a, p) => a + p[1], 0), R.fin.base.capex, 1e-9);
  const t = JSON.stringify(X.mktBlocks(R)); assert.match(t, /included in the cash flow/); assert.doesNotMatch(t, /not added/); full(s => { s.mkt.on = true; X.mktSeed(s); }); assert.match(JSON.stringify(X.mktBlocks(R)), /not added/);
  const Q = full(() => {}), F = X.fundCalc(X.S, Q), rows = X.fundBlocks(Q).filter(b => b.t === 'table').find(b => b.cols[2]?.[0] === 'In').rows; let c = F.own; assert.equal(rows[0][0].v, 'Opening cash'); for (const r of rows.slice(1)) { c += parseFloat(r[2]) - parseFloat(r[3]); near(parseFloat(r[4].v), c, .06 * rows.length); } near(c, F.noR[F.N], .06 * rows.length, 'son ay da tabloda');
});
test('kasa tablosu açılış kasasıyla başlar; turlar varsa not düşülür', () => {
  const R = full(s => { s.fund.cash = 3; s.fund.seed = { amt: 5, pre: 15, m: 0 }; }), B = X.fundBlocks(R), t = B.filter(b => b.t === 'table').find(b => b.cols[2]?.[0] === 'In'), o = t.rows[0];
  assert.equal(o[0].v, 'Opening cash'); near(parseFloat(o[4]), 3, 1e-9); near(parseFloat(o[5]), 3, 1e-9); assert.equal(t.cols.length, 6); assert.match(JSON.stringify(B), /appears only in the last column/);
});
test('duyarlılık: adındaki yönler sayıların sırasıyla aynı (önce kötü, sonra iyi)', () => {
  const R = full(() => {}), N = X.SENSN(), dir = { rev: /^Revenue −20% \/ \+20%$/, capex: /^Capex \+20% \/ −20%$/, opex: /^Costs \+20% \/ −20%$/, growth: /^Growth −5 \/ \+5 pts$/ };
  for (const e of R.fin.sens) { assert.match(N[e.k], dir[e.k]); assert.ok(e.lo < 0 && e.hi > 0, e.k); const [a, b] = X.sensV(e).split(' / '); assert.doesNotMatch(a, /^\+/); assert.match(b, /^\+/); }
  assert.match(X.reportText(R), /^Sensitivity, change in NPV \(adverse \/ favourable\): Revenue −20% \/ \+20%: -[\d.]+ \/ \+[\d.]+ \| /m);
});
test('kasa grafiği: tur adları noktaların ve birbirinin üstüne binmez (dar ekranda da)', () => {
  const R = full(s => { s.fund.seed = { amt: 8, pre: 30, m: 0 }; s.fund.a = { amt: 13, pre: 50, m: 8 }; s.fund.b = { amt: 25, pre: 80, m: 14 }; }), F = X.fundCalc(X.S, R);
  const l0 = X.S.lang; for (const [W, lang] of [[350, 'en'], [350, 'tr'], [620, 'tr']]) { X.S.lang = lang; const it = X.chFund(F, W).it, dots = it.filter(i => i[0] === 'c'), tx = it.filter(i => i[0] === 't' && /^(Seed|Tohum|A|B)$/.test(i[3])); assert.equal(tx.length, 3);
    const box = t => { const w = t[3].length * 4.8 + 2, x0 = t[4].a === 'l' ? t[1] : t[1] - w / 2; return [x0, x0 + w, t[2] - 8, t[2]]; };
    tx.forEach((t, i) => { const [a, b, c, d] = box(t); for (const [, px, py] of dots) assert.ok(!(px + 4 > a && px - 4 < b && py + 4 > c && py - 4 < d), W + ' ' + t[3] + ' nokta');
      tx.slice(i + 1).forEach(u => { const [e, f, g, h] = box(u); assert.ok(!(a < f && e < b && c < h && g < d), W + ' ' + t[3] + '/' + u[3]); }); }); }
  X.S.lang = l0;
});
test('hedefe göre öneri: IRR hedefi, elle değiştirilene kadar projenin hedef getirisi', () => {
  const st = X.defaults(); st.fin.target = 17; X.setS(st); assert.equal(X.goalV(), 17); X.GOAL.v.irr = 30; assert.equal(X.goalV(), 30); X.GOAL.v.irr = null; X.setS(X.S);
});
test('metin raporu her zaman USD yazar, seçili para birimi değişmez', () => {
  const a = X.reportText(full(() => {})), b = X.reportText(full(s => { s.fin.cur = 'EUR'; })); assert.equal(X.S.fin.cur, 'EUR'); assert.doesNotMatch(b, /M€/); assert.match(b, /M\$/); assert.equal(b.length, a.length);
});
test('risk listesi: beklenen kayıp hesaba giren fırlatma ve geliştirme bedelinden', () => {
  const R = full(s => { Object.assign(s.fin, { cntc: true, cntRef: 6, succ: 90 }); s.m.count = 24; s.m.spare = 2; }), f = R.fin.f; near(X.riskReg(R).find(r => r.k === 'launch').loss, .1 * (f.launch + .5 * f.dev + f.spareCost), 1e-9);
});
test('fırlatma gecikmesi: ek harcama ay sayısı × aylık geliştirme, sıfır gecikme planla aynı', () => {
  const R = full(s => { s.fund.slip = 50; s.plan.launch = ''; s.plan.dev = 24; s.fin.loan = 10; }), sum = a => a.reduce((x, y) => x + y, 0), a = X.fundCalc(X.S, R), b = X.fundCalc(X.S, R, 12); assert.equal(b.toL, a.toL + 12);
  near(sum(b.out) - sum(a.out), R.fin.f.dev / 24 * 12 * .5, 1e-9); near(sum(b.inn), sum(a.inn), 1e-9); assert.ok(b.need > a.need); X.S.fund.slip = 0; near(sum(X.fundCalc(X.S, R, 12).out), sum(a.out), 1e-9);
});
test('çıkış önceliği: yatırımcı parası ile hissesinden büyüğünü alır, toplam hep çıkış bedeline eşit', () => {
  const r = [{ k: 'a', amt: 8 }], c = { founders: 40, pool: 10, a: 50 }, p = (x, on = true) => X.exitSplit(x, c, r, on);
  near(p(10).a, 8, 1e-12); near(p(10).founders, 1.6, 1e-12); near(p(4).a, 4, 1e-12); assert.equal(p(4).founders, 0); near(p(20).a, 10, 1e-12); near(p(10, false).a, 5, 1e-12);
  const cap = { founders: 30, pool: 10, seed: 15, a: 20, b: 25 }, q = [{ k: 'seed', amt: 1 }, { k: 'a', amt: 6 }, { k: 'b', amt: 15 }]; // hisse başına 0,067 / 0,3 / 0,6
  for (const x of [0, 5, 22, 30, 45, 59, 61, 200]) { const o = X.exitSplit(x, cap, q, true); near(Object.values(o).reduce((s, v) => s + v, 0), x, 1e-9, String(x)); for (const t of q) if (x >= 22) assert.ok(o[t.k] >= t.amt - 1e-9); }
  const o = X.exitSplit(45, cap, q, true); near(o.b, 15, 1e-9); near(o.a, 30 * 20 / 75, 1e-9); near(X.exitSplit(61, cap, q, true).b, 61 * .25, 1e-9);
  assert.equal(X.defaults().fund.pref, false); const R = full(s => { Object.assign(s.fund.seed, { amt: 5, pre: 20 }); }), F = X.fundCalc(X.S, R); near(F.founderOut, F.exit * F.cap.founders / 100, 1e-12);
});
test('veri bekleme süresi: benzetimdeki boşluklardan, eşit aralık varsayımından uzun', () => {
  const only = (h, i) => full(s => { s.m.alt = h; s.m.inc = i; for (const k in s.eng.st) s.eng.st[k] = k === 'ankara'; }), D = full(() => {}); near(D.eng.isl.wait, 120, 5, 'varsayılan'); near(only(550, 53).eng.isl.wait, 297, 9, '550 km / 53°, Ankara');
  for (const R of [D, only(550, 53), only(520, 97.5)]) { const ps = R.eng.st.reduce((a, s) => a + s.passes, 0); assert.ok(R.eng.isl.wait > 1440 / ps / 2 * (1 - R.eng.contact / 1440)); }
  assert.equal(full(s => { for (const k in s.eng.st) s.eng.st[k] = false; }).eng.isl.wait, null);
});
test('neler değişti: yalnız farklı girdiler, sonuç farkları hesapla aynı; açık proje bozulmaz', () => {
  const a = X.defaults(), b = X.defaults(), s0 = X.defaults(); s0.fin.cur = 'EUR'; X.setS(s0); assert.equal(X.cmpDiff(a, b).diff.length, 0);
  b.m.alt = 700; b.fin.dev = 40; b.fin.tax = 25; b.reg.license = true; b.plan.notes = 'yeni'; b.fin.cur = 'TRY'; const D = X.cmpDiff(a, b), k = D.diff.map(d => d[1]);
  assert.deepEqual([...k].sort(), ['Altitude', 'Corporate tax', 'Development, build', 'National licence / authorisation', 'Notes'].sort()); assert.equal(D.diff.find(d => d[1] === 'Corporate tax')[2], '–');
  const A = X.compute(a), B = X.compute(b), r = n => D.out.find(o => o[0] === n); near(r('Overall score')[1], A.overall, 1e-9); near(r('Overall score')[2], B.overall, 1e-9); near(r('NPV')[2], B.fin.base.npv * s0.fin.fx.EUR, 1e-9); assert.equal(X.L('a', 'b'), 'b'); assert.equal(s0.m.alt, X.defaults().m.alt); X.setS(X.S);
});
test('kayıt adları: aynı ad numaralanır', () => {
  X.setS(X.defaults()); const l = [{ name: 'A' }, { name: 'A (2)' }]; assert.equal(X.scName(' B ', l), 'B'); assert.equal(X.scName('A', l), 'A (3)'); assert.equal(X.scName('A (2)', l), 'A (3)'); assert.equal(X.scName('', l), 'Untitled'); assert.ok(X.scName('x'.repeat(80), [{ name: 'x'.repeat(60) }]).length <= 60); X.setS(X.S);
});
test('sitede arama sırası, dil önerisi ve tekil yıl', () => {
  const l = [{ t: 'Payload mass', d: '' }, { t: 'Mass budget' }, { t: 'Power', d: 'adds mass' }, { t: 'Işık İzi Größe' }]; assert.deepEqual(Array.from(X.findRank(l, 'mass'), x => x.t), ['Mass budget', 'Payload mass', 'Power']);
  assert.equal(X.findRank(l, 'isik IZI').length, 1); assert.equal(X.findRank(l, 'grosse').length, 1); assert.equal(X.findRank(l, ' ').length, 0); assert.equal(X.findRank(l, 'mass yok').length, 0);
  assert.equal(X.langTip(['ja', 'tr-TR', 'en'], null, 'en'), 'tr'); assert.equal(X.langTip(['en-US', 'tr'], null, 'en'), null); assert.equal(X.langTip(['tr'], 'en', 'en'), null); assert.equal(X.langTip(undefined, null, 'en'), null);
  const st = X.defaults(); X.setS(st); st.fin.pre = 1; assert.equal(X.rngTxt('fin.pre', ' yrs'), '1 yr'); st.fin.pre = 2; assert.equal(X.rngTxt('fin.pre', ' yrs'), '2 yrs'); X.setS(X.S);
});
// Küre, takip verisi ve hız (betikler aynı bağlamı paylaşır; küreye özgü dosya burada eklenir)
const KR = vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/globe/highlight.js'), 'utf8') + ';({hlPick,hlText,HL,clockFix,popPos,POP,nfOf,nf})', ctx);
test('küre: öne çıkarma filoyu ada, yakınları ±25 km kuralına göre seçer', () => {
  const o = (n, per, apo, cls = 'a') => ({ n, per, apo, alt: (per + apo) / 2, cls }), R = { o: { per: 550, apo: 550 } };
  const L = [o('STARLINK-1', 540, 545), o('STARLINK-2', 480, 485), o('STARLINK-3 DEB', 540, 545, 'd'), o('SL-8 R/B', 300, 900, 'p'), o('GSAT0101 (GALILEO-PFM)', 23200, 23240), o('GSAT-30', 35780, 35790), o('TURKMENALEM52E/MONACOSAT', 35780, 35790), o('TURKSAT 6A', 35780, 35790), o('ONEWEB-1', 575, 580), o('ONEWEB-2', 575.1, 580)];
  const s = KR.hlPick(L, 'shell', R); assert.deepEqual([...s.idx], [0, 2, 3, 8]); assert.deepEqual({ ...s.n }, { a: 2, p: 1, d: 1 });
  const k = KR.hlPick(L, 'star', R); assert.deepEqual([...k.idx], [0, 1]); assert.equal(k.near, 1); assert.equal(k.med, 542.5);
  assert.deepEqual([...KR.hlPick(L, 'nav', R).idx], [4]); assert.deepEqual([...KR.hlPick(L, 'tr', R).idx], [7]);
  KR.HL.k = 'kuip'; assert.match(KR.hlText(KR.hlPick(L, 'kuip', R)), /not in the tracking|takip verisinde yok/); KR.HL.k = '';
});
test('küre saati: UTC okunur, veriden en çok 60 gün uzağa gider', () => {
  const ep = Date.UTC(2026, 11, 18); assert.equal(KR.clockFix('2026-12-25T03:00', ep), Date.UTC(2026, 11, 25, 3)); assert.equal(KR.clockFix('2026-12-25T03:00:07', ep), Date.UTC(2026, 11, 25, 3, 0, 7));
  assert.equal(KR.clockFix('2030-01-01T00:00', ep), ep + 60 * 864e5); assert.equal(KR.clockFix('', ep), null);
});
test('küre: listede olmayan nesnenin konumu boş döner', () => { KR.POP.W = new Float32Array(1); KR.POP.P = new Float32Array(3); KR.POP.Q = new Float32Array(3); assert.equal(KR.popPos(-1), null); assert.equal(KR.popPos(7), null); });
test('sayı biçimi: saklanan biçimleyici toLocaleString ile aynı yazar', () => {
  const l0 = X.S.lang; for (const l of Object.keys(X.LANGS)) { X.S.lang = l; const lo = X.LANGS[l][2]; for (const v of [0, -0.04, 12.345, 1234567.891, -99.5, 1e-7]) { for (const d of [0, 1, 3]) assert.equal(X.fmt(v, d), (Math.abs(v) < 5 * 10 ** (-d - 1) ? 0 : v).toLocaleString(lo, { minimumFractionDigits: d, maximumFractionDigits: d })); assert.equal(KR.nf(v), v.toLocaleString(lo, { maximumFractionDigits: 4 })); } }
  X.S.lang = l0; assert.equal(X.fmt(null), '–'); assert.equal(X.fmt(Infinity), '–'); assert.equal(X.fmt(-0.04), '0.0', 'sıfıra yuvarlanan eksi değer işaretsiz'); assert.equal(X.fmt(-0.05), '-0.1');
});
test('takip verisi: IndexedDB yanıt vermezse bellekle sürer', async () => {
  const src = /const idb=\(\(\)=>\{[\s\S]*?\}\)\(\);/.exec(fs.readFileSync(path.join(ROOT, 'js/tle/tle.js'), 'utf8'))[0];
  const idb = new Function('indexedDB', 'setTimeout', src + 'return idb')({ open: () => ({}) }, (f, ms, ...a) => setTimeout(f, ms / 500, ...a)); // istek hep askıda
  assert.equal(await idb.get('x'), null); await idb.set('x', 5); assert.equal(await idb.get('x'), 5); await idb.del('x'); assert.equal(await idb.get('x'), null);
});
// Sizin uydunuzun 3B modeli: ölçüler hesabın ürettiği değerlerden gelir (THREE gerekmez; yalnız ölçü yardımcıları)
const MD = vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/globe/models.js'), 'utf8') + ';({ourDims,ourWarn,ourKind,arr,cubeArr,flatArr,cubeU,cubeAp,MARKQ,setDZ:d=>DZ=d})', ctx);
const design = mut => { const st = X.defaults(); mut?.(st); const R = X.compute(st); R.eng = X.engCalc(st, R); return [st, R, MD.ourDims(st, R)]; };
test('model: panel alanı, radyatör, anten çapı ve tank tasarımdan gelir', () => {
  const [st, R, d] = design(s => { s.sus.prop = 'chem'; s.eng.txg = 30; s.reg.band = 'Ku'; s.m.mass = 500; });
  near(d.A, R.eng.pow.area, 1e-12); near(d.rad, R.eng.th.rad, 1e-12); near(d.b, X.sizeOf(500), 1e-12);
  const lam = 0.299792458 / R.eng.link.f; near(10 * Math.log10(0.55 * (Math.PI * d.antD / lam) ** 2), 30, 1e-9, 'kazanç');
  near(4 / 3 * Math.PI * d.tankR ** 3 * 1010, R.eng.prop.m, 1e-6, 'tank'); assert.equal(st.sus.prop, 'chem');
  const [, , d2] = design(s => { s.sus.prop = 'chem'; s.eng.txg = 30; s.reg.band = 'Ku'; s.m.mass = 500; s.eng.power *= 2; });
  assert.ok(d2.A > d.A * 1.9 && d2.rad > d.rad * 1.9, 'güç iki katına çıkınca panel ve radyatör büyür');
  const [s3, R3] = design(), k = JSON.stringify([s3, R3]); MD.ourDims(s3, R3); MD.ourWarn(MD.ourDims(s3, R3)); assert.equal(JSON.stringify([s3, R3]), k, 'model hesabı değiştirmez');
});
test('model: kanat panelleri tasarım alanını tutturur, panel sayısı sınırlı', () => {
  for (const A of [0.05, 0.6, 4.2, 21, 140]) { MD.setDZ({ A }); for (const [nW, nP, pw, ph] of [[2, 2, .9, 1.15], [2, 3, .85, 1.25], [4, 2, 1.1, .95]]) { const [n, w, h] = MD.arr(nW, nP, pw, ph); near(nW * n * w * h, A, A * 1e-9, `${A} m²`); assert.ok(n >= 1 && n <= 6 && w > 0 && h <= ph * 1.6 + 1e-12); } }
  MD.setDZ({ A: 36 }); const [L, H] = MD.flatArr(2); near(L * H * 0.97, 36, 1e-9); MD.setDZ({ A: 0.15 }); const [n, ph] = MD.cubeArr(0.2, 0.6); near(2 * n * 0.2 * 0.98 * ph, 0.15, 1e-9);
  MD.setDZ(null); assert.deepEqual([...MD.arr(2, 3, .85, 1.25)], [3, .85, 1.25], 'tasarım yokken ölçüler değişmez');
});
test('model: uyarılar yalnız akla aykırı tasarımda, görev iç donanımı ve radar gövdesi', () => {
  const l0 = X.S.lang; X.S.lang = 'en';
  assert.deepEqual([...MD.ourWarn(design()[2])], []);
  const w = MD.ourWarn(design(s => { s.m.mass = 20; s.eng.power = 900; s.eng.txg = 40; })[2]).join(' '); assert.match(w, /solar arrays need/); assert.match(w, /folding antenna/); assert.doesNotMatch(w, /undefined|NaN/);
  const [st, R, d] = design(s => { s.img.day = false; s.m.mass = 300; }); assert.equal(d.kit, 'sar'); Object.assign(X.S, st); assert.equal(MD.ourKind(R), 'sar');
  assert.equal(design(s => { s.m.type = 'servicing'; })[2].kit, 'srv'); assert.equal(design(s => { s.sus.prop = 'none'; s.m.alt = 750; })[2].sail?.t, 5);
  Object.assign(X.S, X.defaults()); X.S.lang = l0;
});
// Gerçek araç tipleri (fleet*.js): ad → tip eşleşmesi ve hesapta kullanılan kütle. Modeller kurulmaz (THREE gerekmez); ölçüler tarayıcı testinde.
const FL = (() => {
  const c = { console, Math, Object, Set, Map, Array, RegExp, MODEL_BUILD: {}, KIND_B: {}, KIND_M: vm.runInNewContext('(' + /const KIND_M=(\{[^}]*\})/.exec(fs.readFileSync(path.join(ROOT, 'js/globe/conj.js'), 'utf8'))[1] + ')'), L: (a, b) => b, kitFor() {}, moreDetail() {} }; vm.createContext(c);
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^'use strict';/, ''), mo = rd('js/globe/models.js'), ok = mo.slice(mo.indexOf('function otherKind'));
  vm.runInContext(html.match(/js\/globe\/fleet\d*\.js/g).map(rd).join('\n;\n') + '\n;' + ok.slice(0, ok.indexOf('\nconst KIND_N')) + '\n;' + /const massOf=.*/.exec(rd('js/globe/conj.js'))[0].replace(/^const massOf=/, 'const CLS_M={a:500,p:1500,d:2},pubOn=()=>!!globalThis.PUBM,massOf=') +
    '\n;globalThis.__f={fleetKind,otherKind,massOf,KIND_M,KIND_B,RB_KINDS,FLEET,FLEET_G,PUB_M,NAME_KINDS,setPub:v=>globalThis.PUBM=v};', c); return c.__f;
})();
test('model: kalabalık kademe grupları, Rodnik ve Jilin-1 kendi modellerine düşer, hesaptaki kütle değişmez', () => {
  const k = (n, cls = 'p') => FL.otherKind({ n, cls, id: '1' }), m = (n, cls = 'p') => FL.massOf({ n, cls, id: '1' });
  const want = { 'CZ-4 R/B': 'cz4', 'CZ-4B R/B': 'cz4', 'CZ-4C R/B': 'cz4', 'CZ-2D R/B': 'czs', 'CZ-2C R/B': 'czs', 'PSLV R/B': 'ps4', 'RUBIN-8 & PSLV R/B': 'ps4', 'PEGASUS R/B': 'peg', 'PEGASUS R/B(2)': 'peg',
    'SCOUT G-1 R/B': 'scout', 'SCOUT X-4 R/B': 'scout', 'IUS R/B(1)': 'ius1', 'IUS R/B(2)': 'ius2', 'TITAN 34D IUS R/B(2)': 'titn', 'THOR BURNER 2 R/B': 'solid', 'CZ-3B R/B': 'cz3',
    'BREEZE-M R/B': 'briz', 'RS-44 & BREEZE-KM R/B': 'briz', 'FREGAT R/B': 'freg', 'YZ-1 R/B': 'freg', 'SL-6 R/B(2)': 'blkl', 'SL-12 R/B(2)': 'dm', 'BLOCK DM-SL R/B': 'dm', 'SL-12 R/B(AUX MOTOR)': 'soz', 'SL-19 R/B': 'rok2', 'SL-8 R/B': 'sl8' };
  for (const [n, t] of Object.entries(want)) assert.equal(k(n), t, n);
  assert.equal(k('COSMOS 2498 (RODNIK-S 12)', 'a'), 'rodn'); assert.equal(k('COSMOS 2251', 'a'), 'cylsat'); assert.equal(k('GONETS-M 21', 'a'), 'gone');
  assert.equal(k('JILIN-1 GAOFEN 03D08', 'a'), 'jl1'); assert.equal(k('JILIN-1 GAOFEN 3A', 'a'), 'jl1'); assert.equal(k('JILIN-1 KUANFU 01', 'a'), 'micro'); assert.equal(k('JILIN-1 GAOFEN 2A', 'a'), 'micro');
  // Kütle: yeni tip, eskiden düştüğü tipin kütlesini korur (yayımlanmış kütleler yalnız FLEET girdisinde)
  const old = { cz4: 'czs', ps4: 'solid', peg: 'solid', scout: 'solid', ius1: 'solid', ius2: 'solid', rodn: 'cylsat', briz: 'freg', blkl: 'dm', soz: 'dm', jl1: 'micro' };
  for (const [n, o] of Object.entries(old)) { assert.equal(FL.KIND_M[n], FL.KIND_M[o], n); assert.ok(FL.FLEET[n], n); }
  assert.deepEqual([m('CZ-4C R/B'), m('PSLV R/B'), m('IUS R/B(1)'), m('SCOUT A R/B'), m('PEGASUS R/B'), m('COSMOS 2416 (RODNIK-S 1)', 'a')], [3000, 1000, 1000, 1000, 1000, 800]);
  assert.deepEqual(Object.keys(old).map(n => FL.FLEET[n][3]), [1000, 920, 126, 30, 1115, 1005, 280, 1700, 1000, 56, 42], 'yayımlanmış kuru kütleler');
  assert.equal(m('SL-19 R/B'), 1500, 'Rokot kademesi eski genel kademe kütlesinde'); assert.ok(FL.RB_KINDS.has('rok2')); near(FL.KIND_B.rok2, 2.5, 1e-9);
  assert.deepEqual([m('BREEZE-M R/B'), m('SL-6 R/B(2)'), m('SL-12 R/B(AUX MOTOR)'), m('JILIN-1 GAOFEN 03D50', 'a')], [1000, 2400, 2400, 100]);
  for (const n of ['cz4', 'ps4', 'peg', 'scout', 'ius1', 'ius2', 'briz', 'blkl', 'soz']) assert.ok(FL.RB_KINDS.has(n), n + ' takla atan kademe');
  const G = FL.FLEET_G().flatMap(g => g[1]); for (const n of Object.keys(old)) assert.ok(G.includes(n), n + ' inceleme listesinde');
});
test('model: Atlas sürdürücü bölümü, Soyuz Blok I ve N-I ikinci kademesi kendi modellerine düşer, hesaptaki kütle değişmez', () => {
  const k = n => FL.otherKind({ n, cls: 'p', id: '1' }), m = n => FL.massOf({ n, cls: 'p', id: '1' });
  const want = { 'ATLAS D R/B': 'atls', 'ATLAS F R/B': 'atls', 'ATLAS H R/B': 'atls', 'ATLAS 75E R/B': 'atls', 'ATLAS 35F R/B': 'atls', 'ATLAS 2A R/B': 'rb', 'SL-4 R/B': 'blki', 'N-1 R/B': 'n1s2', 'N-2 R/B': 'rb',
    'MONITOR-E & SL-19 R/B': 'rok2', 'THOR ALTAIR R/B': 'rb', 'SL-8 R/B': 'sl8', 'SL-14 R/B': 'tsyk' };
  for (const [n, t] of Object.entries(want)) assert.equal(k(n), t, n);
  // GCAT: Atlas D 22,0 m, E/F 20,0 m, H 21,2 m, Ø 3,05 m; Blok I Ø 2,66 m; LE-3 kademesi Ø 1,62 m
  near(FL.KIND_B.atls, 3.05, 1e-9); near(FL.KIND_B.blki, 2.66, 1e-9); near(FL.KIND_B.n1s2, 1.62, 1e-9);
  for (const n of ['atls', 'blki', 'n1s2']) { assert.ok(FL.RB_KINDS.has(n), n + ' takla atan kademe'); assert.equal(FL.KIND_M[n], FL.KIND_M.rb, n); }
  assert.deepEqual(['ATLAS F R/B', 'SL-4 R/B', 'N-1 R/B', 'MONITOR-E & SL-19 R/B'].map(m), [1500, 1500, 1500, 1500], 'eski genel kademe kütlesi');
  FL.setPub(true); try { assert.deepEqual(['ATLAS F R/B', 'SL-4 R/B', 'N-1 R/B'].map(m), [3500, 2410, 1500], 'yayımlanmış kuru kütle (GCAT)'); } finally { FL.setPub(false); }
  const G = FL.FLEET_G().flatMap(g => g[1]); for (const n of ['atls', 'blki', 'n1s2']) assert.ok(G.includes(n), n + ' inceleme listesinde');
});
test('model: GEOStar-2 / GEOStar-3 uyduları ve kaynaklı gövdeler kendi modellerine düşer, hesaptaki kütle değişmez', () => {
  const ob = n => ({ n, cls: 'a', id: '1', hi: true, per: 86164 }), k = n => FL.otherKind(ob(n)), m = n => FL.massOf(ob(n));
  const want = { 'KOREASAT 6': 'st2', 'SES-1': 'st2', 'SES-8': 'st2', 'SES-19': 'st2', 'AL YAH 3': 'st2', 'OPTUS D3': 'st2', 'THAICOM 8': 'st2', 'STAR ONE C3': 'st2', 'INTELSAT 15 (IS-15)': 'st2i', 'NSS-9': 'st2i', 'GALAXY 30 (G-30)': 'st2i',
    'SES-10': 'e3k', 'SES-18': 'eorb', 'KOREASAT 6A': 'sb4k', 'GALAXY 33 (G-33)': 'st2i', 'INTELSAT 14 (IS-14)': 'ssl13i', 'HYLAS 4': 'gsat', 'NIMIQ 4': 'e3k', 'BADR-5': 'e3k', 'NUSANTARA SATU': 'ssl13', 'USA 324': 'geo' };
  for (const [n, t] of Object.entries(want)) assert.equal(k(n), t, n);
  assert.equal(FL.KIND_M.st2, FL.KIND_M.geo); assert.equal(FL.KIND_M.st2i, FL.KIND_M.b702); assert.equal(FL.FLEET.st2[4], FL.FLEET.st2i[4], 'aynı çizim');
  const ns = ['KOREASAT 6', 'INTELSAT 15 (IS-15)', 'NIMIQ 4', 'GALAXY 30 (G-30)'], m0 = [3500, 3450, 3500, 3450]; assert.deepEqual(ns.map(m), m0, 'eski kütleler');
  FL.setPub(true); try { assert.deepEqual(ns.map(m), m0, 'yayımlanmış kütle seçeneği de değiştirmez'); } finally { FL.setPub(false); }
  const G = FL.FLEET_G().flatMap(g => g[1]); assert.ok(G.includes('st2')); assert.ok(!G.includes('st2i'), 'kütle için ayrı tip menüde tekrar görünmez');
});
test('model: GRUS ve IRIDE yer gözlem mikro uydusuna, HY-2 okyanus uydusuna düşer, hesaptaki kütle değişmez', () => {
  const k = n => FL.otherKind({ n, cls: 'a', id: '1' }), m = n => FL.massOf({ n, cls: 'a', id: '1' });
  const want = { 'GRUS-1A': 'eomc', 'GRUS-3A': 'eomc', 'IRIDE-MS2-HEO-1': 'eomc', 'GHGSAT-C1': 'ghgs', 'HAIYANG-2A': 'hy2', 'HAIYANG-2D': 'hy2', 'HAIYANG-3A': 'csk', 'COSMO-SKYMED 1': 'csk' };
  for (const [n, t] of Object.entries(want)) assert.equal(k(n), t, n);
  assert.equal(FL.KIND_M.eomc, FL.KIND_M.ghgs); assert.equal(FL.KIND_M.hy2, FL.KIND_M.csk);
  assert.deepEqual(['GRUS-1A', 'IRIDE-MS2-HEO-1', 'HAIYANG-2B'].map(m), [FL.KIND_M.ghgs, FL.KIND_M.ghgs, FL.KIND_M.csk], 'eski tipin kütlesi');
  const G = FL.FLEET_G().flatMap(g => g[1]); for (const n of ['eomc', 'hy2']) assert.ok(G.includes(n), n + ' inceleme listesinde');
});
test('model: Boeing 702 ad kuralına düşen Boeing dışı uydular kendi gövde modellerine geçer, hesaptaki kütle Boeing 702 kütlesinde kalır', () => {
  const ob = n => ({ n, cls: 'a', id: '1', hi: true, per: 86164 }), k = n => FL.otherKind(ob(n)), m = n => FL.massOf(ob(n));
  // KeepTrack bus sayfaları, Wikipedia gövde listeleri, Gunter's Space Page
  const want = { 'INTELSAT 14 (IS-14)': 'ssl13i', 'INTELSAT 902 (IS-902)': 'ssl13i', 'INTELSAT 40E (IS-40E)': 'ssl13i', 'GALAXY 16 (G-16)': 'ssl13i', 'GALAXY 37 (G-37)': 'ssl13i', 'DIRECTV 5 (TEMPO 1)': 'ssl13i', 'NSS-12': 'ssl13i',
    'INTELSAT 10-02': 'e3ki', 'INTELSAT 32E (IS-32E)': 'e3ki', 'ANIK F1R': 'e3ki', 'ASTRA 1N': 'e3ki', 'DIRECTV 15': 'e3ki', 'AMC-14': 'a21i', 'ASTRA 1KR': 'a21i', 'NSS-11': 'a21i',
    'INTELSAT 21 (IS-21)': 'b7mpi', 'INTELSAT 37E (IS-37E)': 'b7mpi', 'GALAXY 33 (G-33)': 'st2i',
    // Boeing ya da modeli olmayan gövdeler Boeing 702 modelinde kalır
    'ANIK F2': 'b702', 'DIRECTV 11': 'b702', 'GALAXY 3C (G-3C)': 'b702', 'GALAXY 13 (HORIZONS-1)': 'b702', 'GALAXY 17 (G-17)': 'b702', 'NSS-10': 'b702', 'ASTRA 1P (SES-24)': 'b702', 'INTELSAT 1R': 'b702' };
  for (const [n, t] of Object.entries(want)) assert.equal(k(n), t, n);
  const tw = { ssl13i: 'ssl13', e3ki: 'e3k', a21i: 'a21', b7mpi: 'b7mp' }, G = FL.FLEET_G().flatMap(g => g[1]);
  for (const [n, o] of Object.entries(tw)) { assert.equal(FL.KIND_M[n], FL.KIND_M.b702, n); assert.equal(FL.FLEET[n][4], FL.FLEET[o][4], n + ' aynı çizim'); assert.ok(!G.includes(n), n + ' menüde tekrar görünmez'); }
  const ns = Object.keys(want), m0 = ns.map(() => FL.KIND_M.b702); assert.deepEqual(ns.map(m), m0, 'eski Boeing 702 kütlesi');
  FL.setPub(true); try { assert.deepEqual(ns.map(m), m0, 'yayımlanmış kütle seçeneği de değiştirmez'); } finally { FL.setPub(false); }
});
test('model: Inmarsat-5 ve GX5 gövde modellerine düşer, hesap geom kütlesinde kalır; ada göre çizilen her tip NAME_KINDS listesinde', () => {
  const ob = n => ({ n, cls: 'a', id: '1', hi: true, per: 86164 }), k = n => FL.otherKind(ob(n)), m = n => FL.massOf(ob(n));
  // Boeing "Inmarsat-5" bilgi notu (702HP); Thales Alenia Space "Inmarsat GX5 ... now in orbit" (Spacebus 4000 B2)
  const want = { 'INMARSAT 5-F1': 'b7hg', 'INMARSAT 5-F4': 'b7hg', 'INMARSAT GX5': 'sb4g', 'INMARSAT 4-F3': 'geom', 'INMARSAT 6-F1': 'geom', 'INMARSAT 3-F1': 'geom' };
  for (const [n, t] of Object.entries(want)) assert.equal(k(n), t, n);
  assert.equal(FL.KIND_M.b7hg, FL.KIND_M.geom); assert.equal(FL.KIND_M.sb4g, FL.KIND_M.geom); const ns = Object.keys(want), m0 = ns.map(() => FL.KIND_M.geom);
  assert.deepEqual(ns.map(m), m0); FL.setPub(true); try { assert.deepEqual(ns.map(m), m0, 'yayımlanmış kütle seçeneği de değiştirmez'); } finally { FL.setPub(false); }
  const G = FL.FLEET_G().flatMap(g => g[1]); for (const n of ['b7hg', 'sb4g']) assert.ok(!G.includes(n), n + ' menüde tekrar görünmez');
  // inceleme katalog adını yalnız NAME_KINDS tiplerine verir: çizimi ada bağlı her tip listede olmalı (yoksa sürüm, boy ya da açıklık incelemede görünmez)
  const uses = Object.keys(FL.FLEET).filter(n => /(?<![\p{L}\w])nm(?![\p{L}\w])/u.test(String(FL.FLEET[n][4]).replace(/g,b,(sd|seed),nm\b/g, ''))).sort(); // yalnız ortak çizime aktaran sarmalayıcılar sayılmaz
  assert.deepEqual(uses, [...FL.NAME_KINDS].sort(), 'ada göre çizilen tipler');
});
test('model: GNSS örtülme uyduları, PARUS-6U ve GOES dışı sabit yörünge hava uyduları kendi modellerine düşer, hesaptaki kütle değişmez', () => {
  const k = n => FL.otherKind({ n, cls: 'a', id: '1' }), m = n => FL.massOf({ n, cls: 'a', id: '1' });
  const want = { 'GNOMES-1': 'gnro', 'TIANMU-1 22': 'gnro', 'YUNYAO-1 48': 'gnro', 'HAWK-8A': 'hawk', 'PARUS-6U1': 'c6u', 'COSMOS 2385': 'cylsat',
    'HIMAWARI-9': 'gwx', 'ELEKTRO-L 4': 'gwx', 'GEO-KOMPSAT-2A': 'gwx', 'METEOSAT-12 (MTG-I1)': 'gwx', 'MTG-S1': 'gwx', 'GOES 18': 'goes', 'METEOSAT-11 (MSG-4)': 'spin' };
  for (const [n, t] of Object.entries(want)) assert.equal(k(n), t, n);
  assert.equal(FL.KIND_M.gnro, FL.KIND_M.hawk); assert.equal(FL.KIND_M.c6u, FL.KIND_M.cylsat); assert.equal(FL.KIND_M.gwx, FL.KIND_M.goes);
  assert.deepEqual(['TIANMU-1 03', 'PARUS-6U1', 'HIMAWARI-8'].map(m), [FL.KIND_M.hawk, FL.KIND_M.cylsat, FL.KIND_M.goes], 'eski tipin kütlesi');
  const G = FL.FLEET_G().flatMap(g => g[1]); for (const n of ['gnro', 'gwx']) assert.ok(G.includes(n), n + ' inceleme listesinde');
});
test('uç girdiler: aşırı güç ya da anten kazancı sonsuz/NaN üretmez, son aydaki yatırım turunun yıllık getirisi tanımsız sayılır', () => {
  const R = full(s => { s.eng.power = 1e9; s.eng.txg = 1e9; s.eng.gt = 1e9; s.eng.geirp = 1e9; s.eng.sgt = 1e9; }), E = R.eng;
  for (const [k, v] of [['th.cold', E.th.cold], ['link.maxRate', E.link.maxRate], ['up.max', E.up.max]]) assert.ok(Number.isFinite(v), k + ' ' + v);
  assert.ok(E.th.cold >= -273.15, 'mutlak sıfırın altına inmez');
  const n = full(() => {}), m = n.eng; assert.ok(m.th.cold > -50 && m.th.cold < 60 && m.link.maxRate < 1e6, 'olağan girdide değişmez');
  const Q = full(() => {}), N = X.fundCalc(X.S, Q).N; X.S.fund.seed = { amt: 5, pre: 20, m: N }; const F = X.fundCalc(X.S, Q), r = F.rounds.find(x => x.k === 'seed');
  assert.equal(r.m, N); assert.equal(r.irr, null, 'çıkışla aynı ayda giren turun yıllık getirisi yok (eskiden Infinity)'); X.S.fund.seed = { amt: 0, pre: 0, m: 0 };
});
test('model: kalabalık uydu tipleri (Guowang, ICEYE, GeeSAT, Kinéis) kendi modellerine düşer, hesaptaki kütle değişmez', () => {
  const k = (n) => FL.otherKind({ n, cls: 'a', id: '1' }), m = (n) => FL.massOf({ n, cls: 'a', id: '1' });
  const want = { 'HULIANWANG DIGUI-01': 'gwdg', 'HULIANWANG DIGUI-17': 'gwdg', 'HULIANWANG JISHU-03': 'qian', 'QIANFAN-12': 'qian', 'ICEYE-X27': 'icex', 'STRIX-1': 'strx', 'PIESAT-1 01': 'icey',
    'GEESAT-1A 03': 'gee1', 'CENTISPACE-1 S5': 'cnsp', 'KINEIS-1A': 'kins', 'HAWK-8A': 'hawk', 'TIANMU-1 03': 'gnro' };
  for (const [n, t] of Object.entries(want)) assert.equal(k(n), t, n);
  const old = { gwdg: 'qian', icex: 'icey', gee1: 'gees', kins: 'hawk' };
  for (const [n, o] of Object.entries(old)) { assert.equal(FL.KIND_M[n], FL.KIND_M[o], n); assert.ok(FL.FLEET[n], n); }
  assert.deepEqual([m('HULIANWANG DIGUI-01'), m('ICEYE-X27'), m('GEESAT-1A 03'), m('KINEIS-1A')], [300, 100, 130, 30]);
  assert.deepEqual(Object.keys(old).map(n => FL.FLEET[n][3]), [750, 85, 130, 30], 'yayımlanmış ya da tahmini kütleler');
  const G = FL.FLEET_G().flatMap(g => g[1]); for (const n of Object.keys(old)) assert.ok(G.includes(n), n + ' inceleme listesinde');
});
test('model: StriX, CentiSpace ve Unseenlabs BRO kendi modellerine düşer, hesaptaki kütle değişmez', () => {
  const k = (n) => FL.otherKind({ n, cls: 'a', id: '1' }), m = (n) => FL.massOf({ n, cls: 'a', id: '1' });
  const want = { 'STRIX-1': 'strx', 'STRIX-6': 'strx', 'PIESAT-1 A': 'icey', 'ICEYE-X27': 'icex', 'CENTISPACE-1 S5': 'cnsp', 'PULSAR-1': 'gees', 'GEESAT-1A 03': 'gee1',
    'BRO-5': 'bro6', 'BRO-13': 'bro6', 'HAWK-8A': 'hawk', 'TIANMU-1 03': 'gnro', 'KINEIS-1A': 'kins' };
  for (const [n, t] of Object.entries(want)) assert.equal(k(n), t, n);
  const old = { strx: 'icey', cnsp: 'gees', bro6: 'hawk' };
  for (const [n, o] of Object.entries(old)) { assert.equal(FL.KIND_M[n], FL.KIND_M[o], n); assert.ok(FL.FLEET[n], n); }
  assert.deepEqual([m('STRIX-1'), m('CENTISPACE-1 S5'), m('BRO-5')], [100, 130, 30]);
  assert.deepEqual(Object.keys(old).map(n => FL.FLEET[n][3]), [100, 160, 10], 'yayımlanmış kütleler');
  const G = FL.FLEET_G().flatMap(g => g[1]); for (const n of Object.keys(old)) assert.ok(G.includes(n), n + ' inceleme listesinde');
});
test('model: Yaogan-30, QPS-SAR, Capella Acadia ve Pelican kendi modellerine düşer, hesaptaki kütle değişmez', () => {
  const k = (n) => FL.otherKind({ n, cls: 'a', id: '1' }), m = (n) => FL.massOf({ n, cls: 'a', id: '1' });
  const want = { 'YAOGAN-30 01': 'y30', 'YAOGAN-30 10C': 'y30', 'YAOGAN-31 01A': 'yao', 'YAOGAN-3': 'yao', 'YAOGAN OBJECT G': 'yao', 'QPS-SAR-5 (TSUKUYOMI-I)': 'qpss', 'QPS-SAR-20 (WADATSUMI-II)': 'qpss',
    'CAPELLA-11 (ACADIA-1)': 'capl', 'CAPELLA-8-WHITNEY': 'capl', 'UMBRA-07': 'umb', 'PELICAN-1': 'pelc', 'PELICAN-12': 'pelc', 'SKYSAT-C12': 'skys' };
  for (const [n, t] of Object.entries(want)) assert.equal(k(n), t, n);
  const old = { y30: 'yao', qpss: 'umb', capl: 'umb', pelc: 'skys' };
  for (const [n, o] of Object.entries(old)) { assert.equal(FL.KIND_M[n], FL.KIND_M[o], n); assert.ok(FL.FLEET[n], n); }
  assert.deepEqual([m('YAOGAN-30 05A'), m('QPS-SAR-9 (SUSANOO-I)'), m('CAPELLA-14 (ACADIA-4)'), m('PELICAN-3')], [1200, 120, 120, 110]);
  assert.deepEqual(Object.keys(old).map(n => FL.FLEET[n][3]), [500, 100, 180, 200], 'yayımlanmış ya da izleyici kütleleri');
  const G = FL.FLEET_G().flatMap(g => g[1]); for (const n of Object.keys(old)) assert.ok(G.includes(n), n + ' inceleme listesinde');
});
test('model: TEVEL2, Sateliot ve HERMES Pathfinder kendi modellerine düşer, hesaptaki kütle değişmez', () => {
  const k = (n, id = '1') => FL.otherKind({ n, cls: 'a', id }), m = (n, id) => FL.massOf({ n, cls: 'a', id });
  const want = { 'TEVEL2-1': 'tev2', 'TEVEL2-9': 'tev2', 'SATELIOT_1': 'stl6', 'SATELIOT_12': 'stl6', 'HERMES-1': 'hrm3', 'HERMES-6': 'hrm3' };
  for (const [n, t] of Object.entries(want)) assert.equal(k(n), t, n);
  assert.notEqual(k('HERMES-01 (HRM-01)'), 'hrm3', 'HRM-01 ayrı uydu'); assert.notEqual(k('TEVEL-1'), 'tev2', 'ilk Tevel kuşağı');
  const old = { tev2: 'cube', stl6: 'cube', hrm3: 'micro' };
  for (const [n, o] of Object.entries(old)) { assert.equal(FL.KIND_M[n], FL.KIND_M[o], n); assert.ok(FL.FLEET[n], n); }
  // katalogdaki gerçek NORAD numaralarıyla: eskiden hepsi aynı genel tipe düşüyordu (cube 5 kg, micro 100 kg)
  assert.deepEqual([m('TEVEL2-4', '63213'), m('SATELIOT_2', '60534'), m('SATELIOT_6', '100888'), m('HERMES-1', '63242'), m('HERMES-3', '63835')], [5, 5, 5, 100, 100]);
  assert.deepEqual(Object.keys(old).map(n => FL.FLEET[n][3]), [1.3, 10, 5], 'tahmini ya da yayımlanmış kütleler');
  assert.deepEqual([FL.PUB_M.tev2, FL.PUB_M.stl6, FL.PUB_M.hrm3], [undefined, 10, 5]);
  const G = FL.FLEET_G().flatMap(g => g[1]); for (const n of Object.keys(old)) assert.ok(G.includes(n), n + ' inceleme listesinde');
});
test('model: kademe ölçüleri yayımlanmış çaplarla aynı (GCAT stages tablosu)', () => {
  // b = KIND_B: kademe çapı (m). Boy ve üçgen sayısı tarayıcı testinde ölçülür.
  for (const [n, d] of Object.entries({ cz4: 2.9, ps4: 2.0, peg: 0.97, scout: 0.48, ius1: 2.3, ius2: 2.9, briz: 2.5, blkl: 2.4 })) near(FL.KIND_B[n], d, 0.03, n);
});
test('model: Kargo Dragon ve Aqua kendi modellerine düşer, hesaptaki kütle değişmez', () => {
  const k = n => FL.otherKind({ n, cls: 'a', id: '1' }), m = n => FL.massOf({ n, cls: 'a', id: '1' });
  assert.deepEqual(['CREW DRAGON 13', 'DRAGON CRS-31', 'CARGO DRAGON C209', 'CRS-33'].map(k), ['drgn', 'drgc', 'drgc', 'drgc']);
  assert.equal(m('DRAGON CRS-31'), m('CREW DRAGON 13')); assert.equal(FL.KIND_M.drgc, FL.KIND_M.drgn);
  assert.ok(FL.FLEET_G().flatMap(g => g[1]).includes('drgc'));
  // Aqua kendi kanat boyuyla çizilir; hesapta ortak 'eos' kütlesi kalır
  assert.deepEqual(['AQUA', 'TERRA', 'AURA'].map(k), ['aqua', 'eos', 'eos']); assert.equal(m('AQUA'), m('TERRA')); assert.equal(FL.KIND_M.aqua, FL.KIND_M.eos); assert.equal(FL.FLEET.aqua[3], 2934);
});
test('model: GÖKTÜRK-1 ve Progress MS kendi modellerine düşer, hesaptaki kütle değişmez', () => {
  const k = n => FL.otherKind({ n, cls: 'a', id: '1' }), m = n => FL.massOf({ n, cls: 'a', id: '1' });
  const want = { 'GOKTURK 1A': 'gok1', 'GOKTURK 2': 'gok2', 'PLEIADES 1A': 'ple', 'HELIOS 2A': 'ple', 'PROGRESS-MS 34': 'prog', 'SOYUZ-MS 29': 'soyuz', 'SZ-21 MODULE': 'soyuz', 'SHENZHOU-24 (SZ-24)': 'shnz' };
  for (const [n, t] of Object.entries(want)) assert.equal(k(n), t, n);
  assert.deepEqual([m('GOKTURK 1A'), m('PLEIADES 1A'), m('PROGRESS-MS 34'), m('SOYUZ-MS 29')], [1000, 1000, 7100, 7100]);
  assert.equal(FL.KIND_M.gok1, FL.KIND_M.ple); assert.equal(FL.KIND_M.prog, FL.KIND_M.soyuz);
  assert.deepEqual([FL.FLEET.gok1[3], FL.FLEET.prog[3]], [1060, 7100], 'yayımlanmış kütle (eoPortal Göktürk-1) yalnız FLEET girdisinde');
  const G = FL.FLEET_G().flatMap(g => g[1]); for (const n of ['gok1', 'prog']) assert.ok(G.includes(n), n + ' inceleme listesinde');
});
test('model: küp uydunun U boyutu kütleden, standart ölçüler; uyarılar gerçek gövdeyle', () => {
  const U = m => MD.cubeU(m)?.u ?? null; assert.deepEqual([0, -1, NaN, 0.5, 1.6, 1.7, 3, 4.5, 6, 9, 12, 20, 24, 30, 32, 33].map(U), [null, null, null, 1, 1, 2, 2, 3, 3, 6, 6, 12, 12, 16, 16, null]);
  let v0 = 0, u0 = 0; for (let m = 0.1; m <= 32; m += 0.1) { const c = MD.cubeU(m), v = c.X * c.Y * c.Z; assert.ok(c.u >= u0 && v >= v0 - 1e-12 && Math.abs(v / c.u - 0.1 * 0.1 * 0.1135) < 0.0005, String(m)); u0 = c.u; v0 = v; } // her U yaklaşık 10 × 10 × 11,35 cm
  assert.deepEqual({ ...MD.cubeU(9) }, { u: 6, X: 0.1, Y: 0.2263, Z: 0.366 });
  const l0 = X.S.lang; X.S.lang = 'en';
  const [, R, d] = design(s => { s.m.mass = 4.5; s.m.count = 1; }); assert.equal(d.cu.u, 3); assert.equal(d.pt, 'std'); assert.equal(d.mt, 'eo'); near(d.b, X.sizeOf(4.5), 1e-12, 'hesabın gövde kenarı aynı');
  assert.deepEqual([...MD.ourWarn(d)], [], 'küp sayılmazsa 150 W sığar'); const w = MD.ourWarn(d, 'cube').join(' '); assert.match(w, new RegExp(`solar arrays need ${X.fmt(R.eng.pow.area, 1).replace('.', '\\.')} m², ${X.fmt(R.eng.pow.area / (0.1 * 0.3405), 0)} times a bus face`));
  assert.deepEqual([...MD.ourWarn(design(s => { s.m.mass = 4.5; s.eng.power = 20; })[2], 'cube')], [], '3U için 20 W olağan');
  near(MD.cubeAp(MD.cubeU(4.5)), 0.078, 1e-9); assert.match(MD.ourWarn({ ...d, ap: 0.12 }, 'cube').join(' '), /12 cm telescope does not fit the 0\.10 m bus/); assert.doesNotMatch(MD.ourWarn({ ...d, ap: 0.07 }, 'cube').join(' '), /telescope/);
  assert.match(MD.ourWarn({ ...d, pm: 1, vol: 1 / 1010 }, 'cube').join(' '), /1\.0 kg of propellant needs a 1\.0 litre tank, 29% of the bus volume/, 'küçük tank 0 litre yazılmaz');
  X.S.lang = l0;
});
test('model: uç girdilerde ölçüler ve etiketler sayı kalır, hesap değişmez', () => {
  const l0 = X.S.lang; X.S.lang = 'en'; const BADT = /NaN|undefined|Infinity|\[object/;
  for (const mass of [0.01, 1, 25, 3000, 5e4]) for (const [power, txg, prop, point] of [[0, 0, 'none', 'coarse'], [1e4, 60, 'chem', 'fine'], [150, 6, 'elec', 'std'], [40, 20, 'green', 'std']]) {
    const [st, R] = design(s => { Object.assign(s.m, { mass, count: 1 }); Object.assign(s.eng, { power, txg, point }); s.sus.prop = prop; }), k = JSON.stringify(R), d = MD.ourDims(st, R), tag = JSON.stringify([mass, power, txg, prop]);
    assert.equal(JSON.stringify(R), k, 'hesap değişmez ' + tag); if (!d) continue;
    for (const f of ['b', 'A', 'P', 'bat', 'rad', 'pm', 'vol', 'tankR', 'dv']) assert.ok(isFinite(d[f]) && d[f] >= 0, f + ' ' + tag + ' ' + d[f]); assert.ok(d.antD == null || isFinite(d.antD) && d.antD > 0, 'anten ' + tag);
    const t = [...MD.ourWarn(d), ...MD.ourWarn(d, 'cube'), ...Object.values(MD.MARKQ).map(f => f(d) ?? '')].join('|'); assert.doesNotMatch(t, BADT, tag + ' ' + t);
  }
  X.S.lang = l0;
});
test('model: etiket değerleri Mühendislik adımındaki yazımla aynı', () => {
  const l0 = X.S.lang; X.S.lang = 'en'; const Q = MD.MARKQ;
  for (const mut of [s => { s.sus.prop = 'chem'; s.m.mass = 500; }, s => { s.m.mass = 20; s.eng.power = 900; s.sus.prop = 'green'; }, s => { s.m.mass = 3000; s.eng.power = 12000; }, s => { s.sus.prop = 'elec'; }]) {
    const [, R, d] = design(mut), E = R.eng; assert.equal(Q['Solar array'](d), X.fmt(E.pow.area, 2) + ' m²'); if (E.prop.isp) assert.equal(Q['Chemical thruster'](d), `Isp ${E.prop.isp} s · Δv ${X.fmt(E.prop.dv, 0)} m/s`, 'Isp Mühendislikteki gibi binlik ayırıcısız'); assert.equal(Q['Lithium-ion battery'](d), X.fmt(E.pow.batt, 0) + ' Wh');
    if (E.prop.m > 0) assert.ok(Q['Propellant tank'](d).startsWith(X.fmt(E.prop.m, 1) + ' kg'), Q['Propellant tank'](d));
    const r = Q['Radiator (mirror tiles)'](d); assert.ok(r.startsWith(X.fmt(E.th.rad, 2) + ' m²')); assert.equal(/needs/.test(r), !E.th.fit, r); if (!E.th.fit) assert.ok(r.includes(X.fmt(E.th.A, 2)), 'Mühendislikteki gereken alan');
  }
  X.S.lang = l0;
});
test('bağlantı: en yüksek hız bant genişliğiyle sınırlanır, yalnızca gösterimde', () => {
  const l0 = X.S.lang; X.S.lang = 'en'; const st = X.defaults(); Object.assign(st.m, { mass: 4, count: 1 }); st.reg.band = 'S'; st.eng.txg = 20; st.eng.urate = 1e5; st.eng.geirp = 90; X.setS(st); st.lang = 'en';
  const R = X.compute(st); R.eng = X.engCalc(st, R); const l = R.eng.link, m = X.rateCap(l.maxRate, 'S');
  assert.ok(l.maxRate > 100, 'güç bütçesi değişmedi'); assert.deepEqual([m.v, m.lim, m.B], [20, true, 5]); assert.equal(l.gb, l.margin >= 0 ? l.rate * R.eng.contact * 60 / 8 / 1000 : 0, 'günlük veri girilen hızla');
  assert.deepEqual([X.rateCap(50, 'X').v, X.rateCap(50, 'X').lim, X.rateCap(1e4, 'Ka').v, X.rateCap(3e4, 'S', true).v, X.rateCap(5, '').v], [50, false, 6000, 4000, 5]);
  const u = JSON.stringify(X.secUp(R)); assert.match(u, /limited by bandwidth/); assert.match(u, /"4.0","Mbps"/); X.S.lang = l0; X.setS(X.defaults());
});
test('sürdürülebilirlik: itkisiz uydunun görev sonunda kalan ömrü ek satırda, skor aynı', () => {
  const st = X.defaults(); Object.assign(st.m, { alt: 500, life: 3, mass: 4, count: 1 }); st.sus.prop = 'none'; st.sus.deorbit = false; st.env.sw = 'off'; X.setS(st); st.lang = 'en';
  const R = X.compute(st); near(R.sus.end, 5, .05, 'skorun kullandığı süre değişmedi'); assert.equal(R.sus.deKey, 'passive5'); near(X.susLeft(R), R.sus.end - 3, 1e-9);
  assert.match(X.susLeftLi(R), /about 2\.0 years remain before re-entry/);
  st.m.alt = 400; assert.match(X.susLeftLi(X.compute(st)), /re-enters about 1\.0 years? after launch, before the planned 3-year mission ends/);
  st.sus.prop = 'green'; assert.equal(X.susLeftLi(X.compute(st)), ''); st.sus.prop = 'none'; st.sus.deorbit = true; assert.equal(X.susLeftLi(X.compute(st)), '', 'aktif çıkış planı varken gösterilmez');
  X.setS(X.defaults());
});
test('yönelim kontrolü: küp uydunun küçük momentleri 0,0 görünmez', () => {
  const st = X.defaults(); Object.assign(st.m, { alt: 500, inc: 97.4, mass: 1.3, count: 1 }); st.eng.power = 2; X.setS(st); const R = X.compute(st); R.eng = X.engCalc(st, R); const a = X.secAdc(R);
  const k = Object.fromEntries(a.k.map(([n, v, u]) => [n, v + ' ' + u])), r = a.rows.map(x => x[1]);
  assert.match(k['Wheel momentum'], /^0[.,]9 mN·m·s$/); assert.ok(r.every(v => !/^0[.,]0 /.test(v)), r.join(' | ')); assert.match(r[0], /nN·m$/);
  st.m.mass = 150; const R2 = X.compute(st); R2.eng = X.engCalc(st, R2); assert.match(X.secAdc(R2).k[2][2], /^N·m·s$/); X.setS(X.defaults());
});

test('kütle bütçesi: “Pay (%10)” etiketi hesapta kullanılan payla aynı, her iş modelinde', () => {
  const src = fs.readFileSync(path.join(ROOT, 'js/ui/budgets.js'), 'utf8'), m = /mar:L\('Pay \(%(\d+)\)','Margin \((\d+)%\)'\)/.exec(src); assert.ok(m, 'etiket bulunamadı'); assert.equal(m[1], m[2]);
  for (const t of Object.keys(X.TYPES)) { const st = X.defaults(); st.m.type = t; Object.assign(st.m, X.clone(X.TYPES[t].p)); const R = X.compute(st), E = X.engCalc(st, R);
    near(E.mass.mar / E.mass.dry, m[1] / 100, 1e-12, t); assert.equal(E.mass.it.find(x => x[0] === 'mar')[1], E.mass.mar, t); }
});
// Yayımlanmış kütle ve boyutlar seçeneği (S.env.pubm): kapalıyken her sayı ve bağlantı cf64fab ile aynı, açıkken düzeltilmiş değerler
const PUBM_LINK = '1q1bKVbKqVspLzE1VslJySjwyPycxr-TIRiUdpcScEiUrM0MjHaXcxOJiJSuTWh2l1LwykPLiciUrpdz8vJIMpVodpTIlK6NaAA'; // cf64fab ile üretildi
const pubmProj = () => { const p = X.defaults(); p.m.name = 'Bağlantı'; p.m.alt = 612; p.m.mass = 4; p.env.sw = 'month'; return p; };
test('yayımlanmış kütle ve boyutlar: kapalıyken sonuçlar ve bağlantı eskisiyle aynı', async () => {
  assert.equal(X.defaults().env.pubm, false);
  assert.equal(await X.shareEncode(pubmProj()), PUBM_LINK, 'kapalıyken bağlantı bayt bayt aynı');
  const q = await X.shareDecode(PUBM_LINK); assert.equal(q.env.pubm, false, 'eski bağlantı kapalı açılır');
  const old = pubmProj(); delete old.env.pubm; assert.equal(X.cleanProject(old).env.pubm, false, 'alanı olmayan kayıt kapalı açılır');
  const a = pubmProj(), b = pubmProj(); delete b.env.pubm; const Ra = X.compute(a), Rb = X.compute(b);
  assert.equal(JSON.stringify(Ra), JSON.stringify(Rb), 'compute aynı');
  const c = X.conjStats(Ra); assert.equal(c.Rhb, 0.000674614115716502); assert.equal(c.pLife, 0.000723790639149402); assert.equal(c.Rhb, (X.sizeOf(4) / 2 + .5) / 1000);
  for (const m of [0.01, 1.33, 4, 10, 32, 50, 99, 100, 500, 420000]) assert.equal(X.colSize(m), X.sizeOf(m), m + ' kg');
  X.CJ.mode = 'hit'; X.CJ.dO = 90; X.CJ.m2 = 500; const P = X.conjPair({ inc: 53, mass: 4, F: 140, h: 470 }, { n: 'X', id: '1', alt: 470, inc: 53, raan: 0, cls: 'a' }); X.CJ.m2 = null;
  assert.equal(P.Rhb, (X.sizeOf(4) + X.sizeOf(500)) / 2000);
  FL.setPub(false); assert.deepEqual([FL.massOf({ n: 'STARLINK-3001', cls: 'a', id: '1' }), FL.massOf({ n: 'TURKSAT 5A', cls: 'a', id: '1' }), FL.massOf({ n: 'Hubble', cls: 'a', id: '' }), FL.massOf({ n: 'SL-16 R/B', cls: 'd', id: '' })], [500, 4500, 100, 2]);
});
test('yayımlanmış kütle ve boyutlar: açıkken kütleler, örnek sınıfları ve küp uydu kesiti düzelir', async () => {
  const k = (n, cls = 'a', id = '1') => FL.massOf({ n, cls, id });
  FL.setPub(true);
  try {
    assert.deepEqual([k('STARLINK-1007'), k('STARLINK-3001'), k('STARLINK-30001'), k('TURKSAT 5A'), k('SENTINEL-2B'), k('PSLV R/B', 'p')], [260, 303, 800, 3500, 1140, 920]);
    assert.deepEqual([k('Hubble', 'a', ''), k('İMECE', 'a', ''), k('Göktürk-1', 'a', ''), k('SL-16 R/B', 'd', ''), k('CZ-4 R/B', 'd', ''), k('Fengyun-1C', 'd', '')], [11000, 700, 1060, 9000, 1000, 2], 'örnek nesneler');
    assert.equal(k('FENGYUN 1C DEB', 'd'), 2, 'takip listesindeki enkaz 2 kg kalır');
    for (const n in FL.PUB_M) assert.ok(FL.FLEET[n], n + ' bilinen bir tip');
  } finally { FL.setPub(false); }
  near(X.pubSize(1.33), Math.sqrt(2 * (.01 + .01135 + .01135) / Math.PI), 1e-12, '1U'); near(X.pubSize(1.33), 0.144, 0.001); near(X.pubSize(4), 0.2235, 0.001, '3U');
  assert.ok(X.sizeOf(1.33) / X.pubSize(1.33) > 1.6, 'eski 1U boyu büyüktü'); assert.equal(X.pubSize(500), X.sizeOf(500)); assert.equal(X.pubSize(0.01), X.sizeOf(0.01));
  near(X.pubSize(32.0001), X.pubSize(32), 1e-4, '32 kg sıçramasız'); near(X.pubSize(99.999), X.sizeOf(100), 1e-4, '100 kg sıçramasız');
  const G = vm.runInContext('S', ctx), s0 = G.env.pubm, st = pubmProj(); G.env.pubm = true; st.env.pubm = true; // önceki testler S'yi değiştirmiş olabilir: bağlamdaki güncel S
  try {
    const R = X.compute(st), c = X.conjStats(R); near(c.Rhb, (X.pubSize(4) / 2 + .5) / 1000, 1e-15); assert.ok(c.pLife < 0.000723790639149402, '3U daha küçük kesit');
    X.CJ.mode = 'hit'; X.CJ.dO = 90; X.CJ.m2 = 303; const P = X.conjPair({ inc: 53, mass: 4, F: 140, h: 470 }, { n: 'X', id: '1', alt: 470, inc: 53, raan: 0, cls: 'a' });
    near(P.Rhb, (X.pubSize(4) + X.sizeOf(303)) / 2000, 1e-15);
    const q = await X.shareDecode(await X.shareEncode(st)); assert.equal(q.env.pubm, true, 'açık seçenek bağlantıda kalır');
    assert.equal(JSON.stringify(X.compute(st).risk), JSON.stringify(X.compute(pubmProj()).risk), 'puanlar değişmez (seçenek yalnız çarpışma hesabını etkiler)');
  } finally { G.env.pubm = s0; X.CJ.m2 = null; }
});
