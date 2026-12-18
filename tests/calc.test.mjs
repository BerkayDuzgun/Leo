// Saf hesapların birim testleri:  npm test   (Node 18+ yerleşik test çalıştırıcısı, bağımlılık yok)
// Tarayıcı betikleri küçük bir sahte DOM ile vm bağlamında yüklenir; yalnızca bu projenin kendi dosyaları çalıştırılır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mem = {};
const ctx = {
  console, Date, Math, JSON, Map, Set, Array, Float32Array, Float64Array, Number, String, Object, Promise, isFinite, parseInt, Intl,
  window: {}, indexedDB: undefined,
  document: { addEventListener() {}, createElement: () => ({}), querySelector: () => null, querySelectorAll: () => [] },
  localStorage: { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v) }, removeItem: k => { delete mem[k] } },
};
vm.createContext(ctx);
const files = ['js/core/util.js', 'js/data/domain.js', 'js/core/spaceweather.js', 'js/core/state.js', 'js/core/calc.js', 'js/ui/labels.js', 'js/tle/tle.js', 'js/globe/conj.js'];
const exportsList = 'orbitCalc,decayYears,solarFactor,cash,compute,defaults,parseTLE,parseOMMcsv,parseAny,tleExp,tleSet,tleDens,crossAng,pcOf,conjPair,coe,kep,sizeOf,CJ,mkObj';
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
test('OMM CSV: 6 haneli katalog numarası ve LEO dışı eleme', () => {
  const csv = 'OBJECT_NAME,OBJECT_ID,EPOCH,MEAN_MOTION,ECCENTRICITY,INCLINATION,RA_OF_ASC_NODE,ARG_OF_PERICENTER,MEAN_ANOMALY,EPHEMERIS_TYPE,CLASSIFICATION_TYPE,NORAD_CAT_ID,ELEMENT_SET_NO,REV_AT_EPOCH,BSTAR,MEAN_MOTION_DOT,MEAN_MOTION_DDOT\n' +
    '2026-286A,2026-286A,2026-12-18T07:11:57.251616,15.11781598,.00125407,54.9836,98.0436,299.0773,60.8987,0,U,101689,999,33,.21963911E-3,.3501E-4,0\n' +
    'GPS BIIR-2,1997-035A,2026-12-17T10:00:00.000000,2.00563000,.0100000,55.0,100.0,50.0,10.0,0,U,24876,999,1,0,0,0\n';
  const p = X.parseOMMcsv(csv);
  assert.equal(p.objs.length, 1); assert.equal(p.skipped, 1);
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
