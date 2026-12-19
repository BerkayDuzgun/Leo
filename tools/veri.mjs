// CelesTrak verisinin site için küçültülmüş kopyasını hazırlar.
// Kullanım:  node tools/veri.mjs [klasör=data] [--onbellek]
//   --onbellek  internete çıkmaz, yalnızca .cache/celestrak içindeki dosyaları kullanır
// Çıktı: her grup için <grup>.csv.gz (yalnızca sitenin okuduğu sütunlar) ve manifest.json.
// CelesTrak kuralı: aynı grup 2 saatte bir kereden çok indirilmez. Bu yüzden 2 saatten genç yerel kopya yeniden kullanılır.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = path.join(ROOT, '.cache', 'celestrak'), TWO_H = 2 * 3600e3;
export const GROUPS = ['active', 'fengyun-1c-debris', 'cosmos-2251-debris', 'iridium-33-debris', 'cosmos-1408-debris', 'rocket-bodies', 'last-30-days', 'stations'];
const COLS = ['OBJECT_NAME', 'EPOCH', 'MEAN_MOTION', 'ECCENTRICITY', 'INCLINATION', 'RA_OF_ASC_NODE', 'ARG_OF_PERICENTER', 'MEAN_ANOMALY', 'NORAD_CAT_ID', 'BSTAR', 'MEAN_MOTION_DOT', 'MEAN_MOTION_DDOT'];

// Yalnızca gereken sütunlar. Yüksek yörünge uyduları da kalır: site onları yalnız kürede gösterir.
export function shrink(txt) {
  const ls = txt.split(/\r?\n/).filter(Boolean), H = ls[0].split(',').map(s => s.trim()), ix = COLS.map(c => H.indexOf(c));
  if (ix.includes(-1)) throw new Error('beklenmeyen sütunlar: ' + ls[0].slice(0, 120));
  const out = [COLS.join(',')]; let skipped = 0;
  for (const l of ls.slice(1)) {
    const c = l.match(/("([^"]|"")*"|[^,]*)(,|$)/g).map(s => s.replace(/,$/, '')), n = +c[ix[2]] * 2 * Math.PI / 86400, a = Math.cbrt(398600.4418 / (n * n));
    if (!(a > 0)) { skipped++; continue; }
    out.push(ix.map(i => c[i]).join(','));
  }
  return { csv: out.join('\n') + '\n', n: out.length - 1, skipped };
}

async function load(g, offline) {
  const f = path.join(CACHE, g + '.csv'), st = fs.existsSync(f) ? fs.statSync(f) : null;
  if (st && (offline || Date.now() - st.mtimeMs < TWO_H)) return { txt: fs.readFileSync(f, 'utf8'), t: st.mtimeMs, src: 'önbellek' };
  if (offline) return null;
  const r = await fetch(`https://celestrak.org/NORAD/elements/gp.php?${g === 'rocket-bodies' ? 'NAME=R/B' : 'GROUP=' + g}&FORMAT=csv`, { signal: AbortSignal.timeout(60000) }), txt = await r.text();
  if (!r.ok || !txt.trimStart().startsWith('OBJECT_NAME')) throw new Error(`${g}: HTTP ${r.status} ${txt.slice(0, 120)}`);
  fs.mkdirSync(CACHE, { recursive: true }); fs.writeFileSync(f, txt);
  return { txt, t: Date.now(), src: 'CelesTrak' };
}

async function main() {
  const args = process.argv.slice(2), offline = args.includes('--onbellek'), out = path.resolve(ROOT, args.find(a => !a.startsWith('--')) || 'data'), man = { v: 2, t: 0, groups: {} };
  fs.mkdirSync(out, { recursive: true });
  let old = {}; try { old = JSON.parse(fs.readFileSync(path.join(out, 'manifest.json'), 'utf8')).groups || {}; } catch {}
  for (const g of GROUPS) {
    let d = null; try { d = await load(g, offline); } catch (e) { console.error('alınamadı', e.message); if (g === 'active') process.exit(1); }
    if (!d) { // yan grup alınamadıysa en çok 14 günlük eski kopyası korunur
      const o = old[g]; if (o && Date.now() - o.t < 14 * 864e5 && fs.existsSync(path.join(out, o.file))) { man.groups[g] = o; console.log(g, 'eski kopya korundu'); }
      continue;
    }
    const s = shrink(d.txt);
    if (g === 'active' && s.n < 5000) { console.error('aktif uydu listesi eksik görünüyor:', s.n); process.exit(1); }
    const gz = zlib.gzipSync(s.csv, { level: 9 }), file = g + '.csv.gz';
    fs.writeFileSync(path.join(out, file), gz); man.groups[g] = { t: Math.round(d.t), n: s.n, skipped: s.skipped, file };
    console.log(g, s.n, 'nesne', (gz.length / 1024).toFixed(0) + ' KB', d.src);
  }
  if (!man.groups.active) process.exit(1); // ana grup olmadan eski kopyanın üstüne yazılmaz
  man.t = Math.max(...Object.values(man.groups).map(x => x.t));
  fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(man, null, 1) + '\n');
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) await main();
