// CelesTrak verisinin site için küçültülmüş kopyasını hazırlar.
// Kullanım:  node tools/veri.mjs [klasör=data] [--onbellek]
//   --onbellek  internete çıkmaz, yalnızca .cache/celestrak içindeki dosyaları kullanır
// Çıktı: her grup için <grup>.csv.gz (yalnızca sitenin okuduğu sütunlar) ve manifest.json; ayrıca yakin.csv (SOCRATES yakın geçişleri).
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

// SOCRATES: önümüzdeki 7 günün yakın geçişleri. 20 MB'lık listeden yalnızca sitenin gösterdiği satırlar alınır.
// Yan yana uçan çiftler (bağıl hız < 0,5 km/s) atılır: onlarda çarpışma tehlikesi değil, birlikte uçuş vardır.
const SOC_URL = 'https://celestrak.org/SOCRATES/sort-minRange.csv', SOC_MIN = 11 * 3600e3;
// known: sitenin yörüngesini bildiği nesneler. Yalnız onlar 3B gösterilebildiği için iki tarafı da bu kümede olan satırlar seçilir.
export function socrates(txt, known) {
  const ls = txt.split(/\r?\n/).filter(Boolean), H = ls[0].split(',').map(s => s.trim()), ix = ['NORAD_CAT_ID_1', 'OBJECT_NAME_1', 'NORAD_CAT_ID_2', 'OBJECT_NAME_2', 'TCA', 'TCA_RANGE', 'TCA_RELATIVE_SPEED', 'MAX_PROB'].map(c => H.indexOf(c));
  if (ix.includes(-1)) throw new Error('beklenmeyen SOCRATES sütunları: ' + ls[0].slice(0, 120));
  const nm = s => s.replace(/\s*\[[^\]]*\]\s*$/, '').trim();
  const r = ls.slice(1).map(l => { const c = l.split(','), x = ix.map(i => (c[i] || '').trim()); x[1] = nm(x[1]); x[3] = nm(x[3]); return x; }).filter(x => x.length === 8 && +x[6] >= .5 && +x[5] >= 0 && x[4] && (!known || known.has(x[0]) && known.has(x[2])));
  const top = (re, n) => r.filter(x => !re || re.test(x[1]) || re.test(x[3])).sort((a, b) => b[7] - a[7]).slice(0, n);
  const set = new Set([...top(null, 60), ...top(/^(GOKTURK|IMECE|RASAT|BILSAT|CONNECTA|TURKSAT|UBAKUSAT|ASELSAT|FGN)/, 12), ...top(/^(ISS \(|CSS \(|HST$)/, 6)]);
  return { csv: ['id1,ad1,id2,ad2,tca,km,kms,olasilik', ...[...set].sort((a, b) => a[4] < b[4] ? -1 : 1).map(x => x.join(','))].join('\n') + '\n', n: set.size, of: r.length };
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

// Ana grup alınamazsa (CelesTrak kapalı ya da sınır) data dalındaki eski kopya yerinde kalır. Kopya 36 saatten gençse bu bir
// arıza sayılmaz: iş akışı uyarı yazar ve 75 koduyla "yazacak bir şey yok" der (yanlış "başarısız" e-postası gitmez).
// Kopya eskiyse ya da hiç yoksa gerçek hata verilir. 6 saatlik çizelgede bu, üst üste altı kaçırılan indirme demektir.
export const STALE = 36 * 3600e3, SKIP = 75;
export const keepOld = (oldMan, now = Date.now()) => { const a = oldMan && oldMan.groups && oldMan.groups.active; return !!(a && a.t && now - a.t < STALE); };
function giveUp(oldMan, why) {
  if (keepOld(oldMan)) { console.log(`::warning::${why}; eski kopya korunuyor (${new Date(oldMan.groups.active.t).toISOString()})`); process.exit(SKIP); }
  console.log(`::error::${why}; eski kopya yok ya da 36 saatten eski`); process.exit(1);
}

async function main() {
  const args = process.argv.slice(2), offline = args.includes('--onbellek'), out = path.resolve(ROOT, args.find(a => !a.startsWith('--')) || 'data'), man = { v: 2, t: 0, groups: {} };
  fs.mkdirSync(out, { recursive: true });
  let oldMan = {}; try { oldMan = JSON.parse(fs.readFileSync(path.join(out, 'manifest.json'), 'utf8')); } catch {}
  const old = oldMan.groups || {};
  for (const g of GROUPS) {
    let d = null; try { d = await load(g, offline); } catch (e) { console.error('alınamadı', e.message); if (g === 'active') giveUp(oldMan, 'aktif uydu listesi alınamadı: ' + e.message.slice(0, 160)); }
    if (!d) { // yan grup alınamadıysa en çok 14 günlük eski kopyası korunur
      const o = old[g]; if (o && Date.now() - o.t < 14 * 864e5 && fs.existsSync(path.join(out, o.file))) { man.groups[g] = o; console.log(g, 'eski kopya korundu'); }
      continue;
    }
    const s = shrink(d.txt);
    if (g === 'active' && s.n < 5000) giveUp(oldMan, 'aktif uydu listesi eksik görünüyor: ' + s.n);
    const gz = zlib.gzipSync(s.csv, { level: 9 }), file = g + '.csv.gz';
    fs.writeFileSync(path.join(out, file), gz); man.groups[g] = { t: Math.round(d.t), n: s.n, skipped: s.skipped, file };
    console.log(g, s.n, 'nesne', (gz.length / 1024).toFixed(0) + ' KB', d.src);
  }
  if (!man.groups.active) giveUp(oldMan, 'aktif uydu listesi yok'); // ana grup olmadan eski kopyanın üstüne yazılmaz
  const os = oldMan.socrates, keepS = os && fs.existsSync(path.join(out, os.file)) && Date.now() - os.t < 8 * 864e5;
  if (keepS && (offline || Date.now() - os.t < SOC_MIN)) man.socrates = os; // günde iki kereden sık indirilmez
  else if (!offline) try {
    const r = await fetch(SOC_URL, { signal: AbortSignal.timeout(120000) }), txt = await r.text();
    if (!r.ok || !txt.startsWith('NORAD_CAT_ID_1')) throw new Error(`HTTP ${r.status} ${txt.slice(0, 120)}`);
    const known = new Set();
    for (const g of Object.values(man.groups)) for (const l of zlib.gunzipSync(fs.readFileSync(path.join(out, g.file))).toString().split('\n').slice(1)) if (l) known.add(l.split(',').at(-4));
    const s = socrates(txt, known); fs.writeFileSync(path.join(out, 'yakin.csv'), s.csv); man.socrates = { t: Date.now(), n: s.n, of: s.of, file: 'yakin.csv' }; console.log('yakın geçişler', s.n, '/', s.of);
  } catch (e) { console.error('yakın geçişler alınamadı', e.message); if (keepS) man.socrates = os; }
  man.t = Math.max(...Object.values(man.groups).map(x => x.t));
  fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(man, null, 1) + '\n');
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) await main();
