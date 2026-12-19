// Uzay çağı zaman çizgisinin verisini üretir: CelesTrak uydu kataloğu → js/data/history.js
// Kullanım:  node tools/gecmis.mjs <satcat.csv>      (dosya: https://celestrak.org/pub/satcat.csv)
// Yılda birkaç kez çalıştırmak yeter. Her nesne için saklananlar: ortaya çıktığı ay, düştüğü ay, tür, yerberi, yeröte, eğim.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), src = process.argv[2];
if (!src) { console.error('Kullanım: node tools/gecmis.mjs <satcat.csv>'); process.exit(1); }
const month = s => /^\d{4}-\d\d/.test(s) ? (+s.slice(0, 4) - 1957) * 12 + +s.slice(5, 7) - 1 : null;
const rows = fs.readFileSync(src, 'utf8').split(/\r?\n/).slice(1).filter(Boolean)
  .map(l => l.match(/("([^"]|"")*"|[^,]*)(,|$)/g).map(s => s.replace(/,$/, ''))).sort((a, b) => a[2] - b[2]);

// Doğal ömürden irtifa: düşmüş nesnenin katalogda yalnız son (çok alçak) irtifası yazar. (calc.js decayYears ile aynı tablo)
const dom = fs.readFileSync(path.join(ROOT, 'js/data/domain.js'), 'utf8') + fs.readFileSync(path.join(ROOT, 'js/core/calc.js'), 'utf8');
const decayYears = new Function('const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));' + dom.replace(/'use strict';/g, '') + ';return decayYears')();
const altFor = y => { let a = 160, b = 1500; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; decayYears(m) < y ? a = m : b = m; } return a; };

const rec = []; let seen = 0; const T = { PAY: 0, 'R/B': 1, DEB: 2, UNK: 2 };
for (const c of rows) {
  const L = month(c[6]); if (L == null) continue;
  // Parçaların fırlatma tarihi ana uydununkidir. Katalog numarası sırayla verildiği için nesnenin
  // ortaya çıktığı ay, o numaraya kadar görülen en son fırlatmadan bulunur (Fengyun-1C parçaları → 2007).
  seen = Math.max(seen, L); const born = c[3] === 'PAY' || c[3] === 'R/B' ? L : seen;
  if (c[15] !== 'EA' || c[16] === 'LAN' && !c[8]) continue;
  const dec = month(c[8]); let per = +c[12], apo = +c[11];
  if (!c[11] || !c[12]) { if (dec == null) continue; per = apo = 0; }
  if (dec != null) { const h = altFor(Math.max(.02, (dec - born) / 12)); per = Math.max(per, h); apo = Math.max(apo, per); }
  rec.push([born, dec == null ? 65535 : Math.max(born + 1, dec), T[c[3]] ?? 2, Math.min(per, 60000), Math.min(apo, 60000), +c[10] || 0]);
}
rec.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3]);
// Sütun sütun yazılır (daha iyi sıkışır). İrtifa: 1024·log10(1+h/100) ile 16 bit (≈%0,2), eğim: 0,75° adım.
const n = rec.length, buf = Buffer.alloc(n * 10), q = h => Math.round(1024 * Math.log10(1 + h / 100)); let o = 0, pb = 0;
for (const r of rec) { buf.writeUInt16LE(r[0] - pb, o); pb = r[0]; o += 2; }
for (const r of rec) { buf.writeUInt16LE(r[1], o); o += 2; }
for (const r of rec) { buf.writeUInt16LE(q(r[3]), o); o += 2; }
for (const r of rec) { buf.writeUInt16LE(q(r[4]) - q(r[3]), o); o += 2; }
for (const r of rec) buf[o++] = r[2];
for (const r of rec) buf[o++] = Math.round(r[5] / .75);
const gz = zlib.gzipSync(buf, { level: 9 }), date = fs.statSync(src).mtime.toISOString().slice(0, 10), out = path.join(ROOT, 'js/data/history.js');
fs.writeFileSync(out, `/* Uzay çağı zaman çizgisi verisi: ${n} nesne, CelesTrak uydu kataloğu (${date}). tools/gecmis.mjs üretir; elle değiştirmeyin. */\nwindow.LEO_HIST={n:${n},date:'${date}',z:'${gz.toString('base64')}'};\n`);
const up = rec.filter(r => r[1] === 65535); console.log(n, 'nesne,', up.length, 'yörüngede,', (fs.statSync(out).size / 1024).toFixed(0), 'KB');
