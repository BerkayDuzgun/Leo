// Yayın dosyalarının tutarlılığı: güvenlik başlığındaki özetler, betik listesi, tek dosya derlemesi.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');
const html = read('index.html'), csp = JSON.parse(read('vercel.json')).headers[0].headers.find(h => h.key === 'Content-Security-Policy').value;

test('index.html içindeki her satır içi betiğin özeti güvenlik başlığında var', () => {
  // Betiği değiştirdiyseniz vercel.json içindeki sha256 değerini aşağıda yazan değerle güncelleyin.
  for (const m of html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) {
    const h = "'sha256-" + crypto.createHash('sha256').update(m[1]).digest('base64') + "'";
    assert.ok(csp.includes(h), 'vercel.json içinde eksik: ' + h + '  ←  ' + m[1].trim().slice(0, 60));
  }
});
test('kodun istek attığı her adres güvenlik başlığında izinli', () => {
  for (const u of ['gibs.earthdata.nasa.gov', 'tiles.maps.eox.at', 'services.arcgisonline.com', 'server.arcgisonline.com', 'ibasemaps-api.arcgis.com', 'celestrak.org', 'raw.githubusercontent.com', 'services.swpc.noaa.gov', 'api.frankfurter.dev', 'open.er-api.com', 'cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com']) assert.ok(csp.includes('https://' + u), u);
});
test('sayfanın çağırdığı yerel dosyaların hepsi var', () => {
  const f = [...html.matchAll(/(?:src|href)="((?:js|css)\/[^"]+)"/g)].map(m => m[1]); assert.ok(f.length > 25);
  for (const x of f) assert.ok(fs.existsSync(path.join(ROOT, x)), x);
});
test('bütün betikler tek kapsamda birlikte derlenir (aynı ad iki kez tanımlanmamış)', () => {
  const f = [...html.matchAll(/<script src="(js\/[^"]+)"/g)].map(m => m[1]);
  new vm.Script(f.map(x => read(x)).join('\n;\n'));
});
test('yüklenebilir uygulama: bildirim, simgeler ve çevrimdışı dosya listesi geçerli', () => {
  const m = JSON.parse(read('manifest.webmanifest')), has = f => assert.ok(fs.existsSync(path.join(ROOT, f)), f);
  assert.ok(m.icons.some(i => i.sizes === '512x512') && m.icons.some(i => i.purpose === 'maskable')); m.icons.forEach(i => has(i.src));
  const sw = read('sw.js'); new vm.Script(sw); JSON.parse(sw.match(/EXTRA = (\[[^\]]+\])/)[1].replace(/'/g, '"')).forEach(has);
  for (const h of ['cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com']) assert.match(csp.match(/connect-src[^;]+/)[0], new RegExp(h), 'sw.js connect-src: ' + h);
});
test('tek dosya sürümü: gömülen her betik eksiksiz derlenir, yan dosya istemez', () => {
  const d = read('dist/leo-imt.html'), s = [...d.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  assert.ok(s.length > 40); for (const x of s) new vm.Script(x);
  assert.ok(s.some(x => x.includes('window.LEO_HIST={')), 'zaman çizgisi verisi gömülü'); assert.ok(!/<(script|link)[^>]+(src|href)="(js|css|manifest)/.test(d));
});
test('sonradan inen kütüphaneler: sürüm ve özet yazılı, açılışı bekletmez', () => {
  const m = read('js/core/util.js').match(/const EXT=(\{.*?\}),extLoads/)[1], EXT = vm.runInNewContext('(' + m + ')');
  assert.deepEqual(Object.keys(EXT), ['Plotly', 'jspdf']);
  for (const [url, sri] of Object.values(EXT)) { assert.match(url, /\/\d+\.\d+\.\d+\//); assert.match(sri, /^sha384-[A-Za-z0-9+/]{64}$/); }
  assert.ok(!/<script src="https:/.test(html), 'index.html açılışta dış betik bekliyor');
});
