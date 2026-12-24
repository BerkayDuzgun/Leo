// Mevsimlik kar örtüsünün aylık ortalamasını hazırlar: data/snow-0..3.png (her dosyada üç ay, kanal başına bir ay; 0–255 = karla örtülü alanın %0–100'ü, 0,25°).
// Kaynak: NASA GIBS katmanı MODIS_Terra_L3_Snow_Cover_Monthly_Average_Pct (MOD10CM, NSIDC DAAC), 2019–2023 her ay.
// Kutup gecesinde (öğlen Güneş 8°'nin üstüne çıkmıyorsa) MODIS ölçemez, katman orayı boş bırakır: o ay, aynı yerin ölçülebilen en yakın önceki ve sonraki ayının büyüğüyle doldurulur.
// Bir kez çalıştırılır; site çevrimdışı bu dosyaları kullanır, ağa çıkmaz.
// Kullanım:  node tools/snow.mjs   (indirilenler .cache/snow içinde kalır, yeniden indirilmez; Chrome ya da Edge gerekir)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), puppeteer = (await import('puppeteer-core')).default;
const W = 1440, H = W / 2, Q = 31, OUT = path.join(ROOT, 'data'), DL = path.join(ROOT, '.cache', 'snow'); fs.mkdirSync(DL, { recursive: true });
// İndirme ölçünün iki katıdır (0,125°), 2 × 2 ortalanır: sunucu en yakın pikseli seçer, tek örnek gürültülü olur
const GIBS = `https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&LAYERS=MODIS_Terra_L3_Snow_Cover_Monthly_Average_Pct&STYLES=&SRS=EPSG:4326&BBOX=-180,-90,180,90&WIDTH=${W * 2}&HEIGHT=${H * 2}&FORMAT=image/png&TRANSPARENT=true&TIME=`;
const get = async u => { const r = await fetch(u); if (!r.ok) throw Error(r.status + ' ' + u); return Buffer.from(await r.arrayBuffer()); };
if (!fs.existsSync(path.join(DL, 'cm.xml'))) fs.writeFileSync(path.join(DL, 'cm.xml'), await get('https://gibs.earthdata.nasa.gov/colormaps/v1.3/MODIS_NDSI_Snow_Cover.xml'));
for (let y = 2019; y <= 2023; y++) for (let m = 1; m <= 12; m++) {
  const t = `${y}-${String(m).padStart(2, '0')}-01`, f = path.join(DL, `snow_${t}.png`); if (fs.existsSync(f)) continue;
  const b = await get(GIBS + t); if (b[1] === 0x50) fs.writeFileSync(f, b); else console.log('veri yok', t);
}
// renk tablosu: her renk bir yüzde (1–100); saydam pikseller (0, deniz, gece, bulut, veri yok) 0 sayılır, gece aşağıda ayrıca doldurulur
const cm = {}; for (const m of fs.readFileSync(path.join(DL, 'cm.xml'), 'utf8').matchAll(/rgb="(\d+),(\d+),(\d+)" transparent="false" sourceValue="\[(\d+)\]"/g)) cm[(+m[1] << 16) | (+m[2] << 8) | +m[3]] = +m[4];
const files = fs.readdirSync(DL).filter(f => /^snow_\d{4}-\d\d-01\.png$/.test(f));
const b = await puppeteer.launch({ executablePath: process.env.CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(f => fs.existsSync(f)), headless: true }); const p = await b.newPage();
const sum = Array.from({ length: 12 }, () => new Float32Array(W * H)), cnt = new Array(12).fill(0); let miss = 0;
for (const f of files) {
  const mo = +f.slice(10, 12) - 1;
  // 2 × 2 ortalama sayfada yapılır (dört milyon piksel sayfadan dışarı taşınmaz); dönen her bayt bir piksel: 0–200 = %0–100
  const q = Buffer.from(await p.evaluate(async (d, W, H, cm) => { const im = new Image(); im.src = 'data:image/png;base64,' + d; await im.decode(); const c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(im, 0, 0, W * 2, H * 2);
    const px = g.getImageData(0, 0, W * 2, H * 2).data, o = new Uint8Array(W * H); let miss = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let t = 0; for (let k = 0; k < 4; k++) { const i = ((y * 2 + (k >> 1)) * W * 2 + x * 2 + (k & 1)) * 4; if (px[i + 3] < 128) continue; const v = cm[(px[i] << 16) | (px[i + 1] << 8) | px[i + 2]]; if (v === undefined) { miss++; continue; } t += v; } o[y * W + x] = Math.round(t / 2); }
    let s = ''; for (let i = 0; i < o.length; i += 8192) s += String.fromCharCode(...o.subarray(i, i + 8192)); return [btoa(s), miss]; }, fs.readFileSync(path.join(DL, f)).toString('base64'), W, H, cm).then(r => (miss += r[1], r[0])), 'base64');
  const s = sum[mo]; for (let i = 0; i < W * H; i++) s[i] += q[i] / 2;
  cnt[mo]++;
}
console.log('dosya', files.length, 'ay başına', cnt.join(','), 'tanınmayan piksel', miss);
const fields = sum.map((s, mo) => s.map(v => v / cnt[mo] / 100));
// kutup gecesi: ayın ortasında öğlen Güneş yüksekliği 8°'nin altındaysa o enlem ölçülmemiş ya da az ölçülmüştür (aylık ortalama orada bir enlem çizgisi boyunca düşüyordu)
const dec = m => 23.44 * Math.sin(2 * Math.PI * (m * 30.44 + 15 - 80) / 365), lit = (lat, m) => 90 - Math.abs(lat - dec(m)) > 8;
let fill = 0;
for (let y = 0; y < H; y++) { const lat = 90 - (y + .5) * 180 / H; const dark = Array.from({ length: 12 }, (_, m) => !lit(lat, m)); if (!dark.some(Boolean)) continue;
  for (let m = 0; m < 12; m++) { if (!dark[m]) continue; let a = m, c = m; do a = (a + 11) % 12; while (dark[a] && a !== m); do c = (c + 1) % 12; while (dark[c] && c !== m); if (dark[a]) continue;
    for (let x = 0; x < W; x++) { const i = y * W + x; fields[m][i] = Math.max(fields[a][i], fields[c][i]); } fill++; } }
console.log('kutup gecesi doldurulan enlem-ay', fill);
for (let k = 0; k < 4; k++) {
  const ch = [0, 1, 2].map(c => Array.from(fields[k * 3 + c], v => Math.round(Math.round(Math.min(1, v) * Q) / Q * 255)));
  const png = await p.evaluate((W, H, r, g, bb) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), d = x.createImageData(W, H); for (let i = 0; i < W * H; i++) { d.data[i * 4] = r[i]; d.data[i * 4 + 1] = g[i]; d.data[i * 4 + 2] = bb[i]; d.data[i * 4 + 3] = 255; } x.putImageData(d, 0, 0); return c.toDataURL('image/png').split(',')[1]; }, W, H, ...ch);
  fs.writeFileSync(path.join(OUT, `snow-${k}.png`), Buffer.from(png, 'base64'));
}
await b.close();
