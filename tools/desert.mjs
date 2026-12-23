// Çöl renk kazancını hazırlar: data/desert-gain.png (0,25°, RGB; 0–255 = kazanç 0,4–1,4, 1,0 = değişmez).
// Yakın görünümdeki Sentinel-2 çölü Blue Marble'dan ~1,45 kat parlak ve fazla sarıdır. Kazanç = Blue Marble / Sentinel-2 (ikisi de aynı alanın ortalaması,
// doğrusal ışıkta; Sentinel-2 sayfadaki eğriden geçmiş hâliyle). Yalnız sıcak renkli, parlak Blue Marble zemininde (kum, kaya); başka her yerde 1. Kazanç 1'i geçmez (yalnız koyulaştırır): Türkiye gibi yarı kurak, yeşil-gri yerler ve tuz gölleri değişmez.
// Dünya'ya bağlı tek bir doku olduğu için karo kenarında kesilmez: ek yeri olmaz.
// Kaynak: NASA GIBS BlueMarble_ShadedRelief_Bathymetry ve EOX Sentinel-2 cloudless (s2cloudless), ikisi de 2880×1440 küresel görüntü.
// Kullanım:  node tools/desert.mjs   (indirilenler .cache/desert içinde kalır, yeniden indirilmez; Chrome ya da Edge gerekir)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), puppeteer = (await import('puppeteer-core')).default;
const DL = path.join(ROOT, '.cache', 'desert'), OUT = path.join(ROOT, 'data', 'desert-gain.png'); fs.mkdirSync(DL, { recursive: true });
const SRC = {
  'bm.jpg': 'https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&LAYERS=BlueMarble_ShadedRelief_Bathymetry&STYLES=&SRS=EPSG:4326&BBOX=-180,-90,180,90&WIDTH=2880&HEIGHT=1440&FORMAT=image/jpeg',
  's2.jpg': 'https://tiles.maps.eox.at/wms?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=s2cloudless&STYLES=&SRS=EPSG:4326&FORMAT=image/jpeg&WIDTH=2880&HEIGHT=1440&BBOX=-180,-90,180,90'
};
for (const [f, u] of Object.entries(SRC)) if (!fs.existsSync(path.join(DL, f))) { const r = await fetch(u); if (!r.ok || !/jpeg/.test(r.headers.get('content-type'))) throw Error(r.status + ' ' + u); fs.writeFileSync(path.join(DL, f), Buffer.from(await r.arrayBuffer())); }
const b = await puppeteer.launch({ executablePath: process.env.CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(f => fs.existsSync(f)), headless: true }); const p = await b.newPage();
const png = await p.evaluate(async (bm, s2) => {
  const W = 1440, H = 720, lin = c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
  // 2×2 piksel ortalaması doğrusal ışıkta → 0,25°
  const load = async d => { const im = new Image(); im.src = 'data:image/jpeg;base64,' + d; await im.decode(); const c = document.createElement('canvas'); c.width = 2 * W; c.height = 2 * H; const g = c.getContext('2d'); g.drawImage(im, 0, 0, 2 * W, 2 * H); const px = g.getImageData(0, 0, 2 * W, 2 * H).data, L = new Float32Array(256).map((_, i) => lin(i / 255)), o = new Float32Array(W * H * 3);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let k = 0; k < 3; k++) { let s = 0; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) s += L[px[((2 * y + j) * 2 * W + 2 * x + i) * 4 + k]]; o[(y * W + x) * 3 + k] = s / 4; } return o; };
  // sayfadaki Sentinel-2 eğrisi (tiles.js, curve)
  const h = [0, .1, 2.7], gm = [.91, .97, 1.59], curve = (c, k) => .6 * (1 + h[k]) * Math.pow(c, gm[k]) / (1 + h[k] * c);
  const blur = (a, n, r) => { let o = a; for (let it = 0; it < r; it++) { const t = new Float32Array(o.length); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let k = 0; k < n; k++) { let s = 0, c = 0; for (let j = -1; j <= 1; j++) { const yy = y + j; if (yy < 0 || yy >= H) continue; for (let i = -1; i <= 1; i++) { s += o[(yy * W + (x + i + W) % W) * n + k]; c++; } } t[(y * W + x) * n + k] = s / c; } o = t; } return o; };
  const B = blur(await load(bm), 3, 2), S0 = await load(s2), S = blur(S0.map((v, i) => curve(v, i % 3)), 3, 2);
  // çöl ağırlığı: Blue Marble parlak ve sıcak renkli (mavi kırmızının %60–72'sinden az) ya da koyu ama çok kızıl (%40–50); kenarı yumuşatılır
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  let D = new Float32Array(W * H); for (let i = 0; i < W * H; i++) { const r = B[3 * i], g = B[3 * i + 1], bb = B[3 * i + 2]; const l = .3 * r + .59 * g + .11 * bb, w = bb / (r + 1e-4); D[i] = Math.max(ss(.12, .2, l) * ss(.72, .6, w), ss(.05, .1, l) * ss(.5, .4, w)); } D = blur(D, 1, 3);
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), d = x.createImageData(W, H);
  for (let i = 0; i < W * H; i++) { for (let k = 0; k < 3; k++) { const q = Math.min(1, Math.max(.45, B[3 * i + k] / Math.max(S[3 * i + k], .004))), e = 1 + (q - 1) * D[i]; d.data[i * 4 + k] = Math.round((e - .4) * 255); } d.data[i * 4 + 3] = 255; }
  x.putImageData(d, 0, 0); return c.toDataURL('image/png').split(',')[1];
}, fs.readFileSync(path.join(DL, 'bm.jpg')).toString('base64'), fs.readFileSync(path.join(DL, 's2.jpg')).toString('base64'));
fs.writeFileSync(OUT, Buffer.from(png, 'base64')); console.log(path.relative(ROOT, OUT), (fs.statSync(OUT).size / 1024).toFixed(0), 'KB');
await b.close();
