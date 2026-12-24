// Deniz buzu aylık ortalamasını hazırlar: data/sea-ice-0..3.png (her dosyada üç ay, kanal başına bir ay; 0–255 = %0–100 konsantrasyon, 0,5°).
// Kaynak: NASA GIBS katmanı AMSRU2_Sea_Ice_Concentration_25km (AMSR-E/AMSR2 Unified L3, NSIDC DAAC), 2019–2023, her ayın 1'i ve 15'i (o gün veri yoksa sonraki gün).
// Bir kez çalıştırılır; site çevrimdışı bu dosyaları kullanır, ağa çıkmaz.
// Kullanım:  node tools/sea-ice.mjs   (indirilenler .cache/sea-ice içinde kalır, yeniden indirilmez; Chrome ya da Edge gerekir)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), puppeteer = (await import('puppeteer-core')).default;
const W = 720, H = W / 2, Q = 31, OUT = path.join(ROOT, 'data'), DL = path.join(ROOT, '.cache', 'sea-ice'); fs.mkdirSync(DL, { recursive: true });
const GIBS = 'https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&LAYERS=AMSRU2_Sea_Ice_Concentration_25km&STYLES=&SRS=EPSG:4326&BBOX=-180,-90,180,90&WIDTH=1440&HEIGHT=720&FORMAT=image/png&TRANSPARENT=true&TIME=';
const get = async u => { const r = await fetch(u); if (!r.ok) throw Error(r.status + ' ' + u); return Buffer.from(await r.arrayBuffer()); };
const iso = (y, m, d) => new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10);
if (!fs.existsSync(path.join(DL, 'cm.xml'))) fs.writeFileSync(path.join(DL, 'cm.xml'), await get('https://gibs.earthdata.nasa.gov/colormaps/v1.3/AMSR_Sea_Ice_Concentration.xml'));
for (let y = 2019; y <= 2023; y++) for (let m = 1; m <= 12; m++) for (const d of [1, 15]) {
  const days = [0, 1, 2, 3, 4].map(k => iso(y, m, d + k)); if (days.some(t => fs.existsSync(path.join(DL, `sic_${t}.png`)))) continue;
  for (const t of days) { const b = await get(GIBS + t); if (b[1] === 0x50) { fs.writeFileSync(path.join(DL, `sic_${t}.png`), b); break; } } // PNG değilse (hata yanıtı) sonraki gün
}
// renk tablosu: her renk bir konsantrasyon (1–100); saydam pikseller (0, kara, veri yok) 0 sayılır
const cm = {}; for (const m of fs.readFileSync(path.join(DL, 'cm.xml'), 'utf8').matchAll(/rgb="(\d+),(\d+),(\d+)" transparent="false" sourceValue="(\d+)"/g)) cm[(+m[1] << 16) | (+m[2] << 8) | +m[3]] = +m[4];
const files = fs.readdirSync(DL).filter(f => /^sic_\d{4}-\d\d-\d\d\.png$/.test(f));
const b = await puppeteer.launch({ executablePath: process.env.CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(f => fs.existsSync(f)), headless: true }); const p = await b.newPage();
const sum = Array.from({ length: 12 }, () => new Float32Array(W * H)), cnt = new Array(12).fill(0); let miss = 0;
for (const f of files) {
  const mo = +f.slice(9, 11) - 1;
  const px = await p.evaluate(async (d, W, H) => { const im = new Image(); im.src = 'data:image/png;base64,' + d; await im.decode(); const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(im, 0, 0, W, H); return Array.from(g.getImageData(0, 0, W, H).data); }, fs.readFileSync(path.join(DL, f)).toString('base64'), W, H);
  const s = sum[mo]; for (let i = 0; i < W * H; i++) { if (px[i * 4 + 3] < 128) continue; const v = cm[(px[i * 4] << 16) | (px[i * 4 + 1] << 8) | px[i * 4 + 2]]; if (v === undefined) { miss++; continue; } s[i] += v; } cnt[mo]++;
}
console.log('dosya', files.length, 'ay başına', cnt.join(','), 'tanınmayan piksel', miss);
const fields = sum.map((s, mo) => {
  let a = s.map(v => v / cnt[mo] / 100);
  // kıyı boşluğu: AMSR2 kıyıya 25–50 km yakın pikselleri kara sayar (değer yok); buz komşulardan iki piksel içeri taşınır (sayfa yalnız denizde çizer)
  for (let it = 0; it < 2; it++) { const b2 = a.slice(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (a[i] > 0) continue; let t = 0, n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy; if (yy < 0 || yy >= H) continue; const v = a[yy * W + (x + dx + W) % W]; if (v > 0) { t += v; n++; } } if (n >= 2) b2[i] = t / n * .85; } a = b2; }
  // kutup deliği: uydu kutbun hemen çevresini görmez; 87°'nin üstü o enlemdeki ortalamayla doldurulur
  for (const pole of [0, 1]) { const ry = pole ? Math.round(H * (1 - 3 / 180)) : Math.round(H * 3 / 180); let t = 0; for (let x = 0; x < W; x++) t += a[ry * W + x]; t /= W; for (let y = pole ? ry : 0; pole ? y < H : y <= ry; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (a[i] < t) a[i] = t; } }
  return a;
});
// yaz tabanı: AMSR2 göllerde (Büyük Göller) ve ada kıyılarında yıl boyu %10–30 sahte buz gösterir (Ağustos'ta Michigan Gölü'nde buz). 60°'nin altında erimenin
// sonundaki iki ayın (kuzeyde Ağustos–Eylül, güneyde Şubat–Mart) değeri o noktanın taban gürültüsüdür, her aydan düşülür. Gerçek mevsimlik buz (Hudson, Baltık, Ohotsk) yazın sıfırdır, değişmez.
for (let y = 0; y < H; y++) { const lat = 90 - (y + .5) * 180 / H; if (Math.abs(lat) >= 60) continue; const warm = lat > 0 ? [7, 8] : [1, 2];
  for (let x = 0; x < W; x++) { const i = y * W + x, fl = Math.max(...warm.map(m => fields[m][i])); if (fl > 0) for (const a of fields) a[i] = Math.max(0, a[i] - fl); } }
for (let k = 0; k < 4; k++) {
  const ch = [0, 1, 2].map(c => Array.from(fields[k * 3 + c], v => Math.round(Math.round(Math.min(1, v) * Q) / Q * 255)));
  const png = await p.evaluate((W, H, r, g, bb) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), d = x.createImageData(W, H); for (let i = 0; i < W * H; i++) { d.data[i * 4] = r[i]; d.data[i * 4 + 1] = g[i]; d.data[i * 4 + 2] = bb[i]; d.data[i * 4 + 3] = 255; } x.putImageData(d, 0, 0); return c.toDataURL('image/png').split(',')[1]; }, W, H, ...ch);
  fs.writeFileSync(path.join(OUT, `sea-ice-${k}.png`), Buffer.from(png, 'base64'));
}
await b.close();
