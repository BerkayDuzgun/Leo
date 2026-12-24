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
test('Cloudflare yayını: wrangler.jsonc Vercel ile aynı klasörü yayınlar, bilinmeyen adreste 404 sayfası açılır', () => {
  const w = JSON.parse(read('wrangler.jsonc').replace(/^\s*\/\/.*$/gm, ''));
  assert.equal(w.assets.directory.replace(/^\.\//, ''), JSON.parse(read('vercel.json')).outputDirectory); assert.equal(w.assets.not_found_handling, '404-page');
  assert.match(read('tools/pack.mjs'), /put\('_headers'/, 'başlıklar Cloudflare için de yazılır');
});
test('Cloudflare yayını: HSTS ve sw.js başlığı yazılır; ?lang= sayfasının asıl adresi sayfanın kendi alan adındadır (Vercel adresi değil)', () => {
  const p = read('tools/pack.mjs'); assert.match(p, /Strict-Transport-Security/); assert.match(p, /\/sw\.js\\n  Cache-Control: no-cache/);
  const m = read('js/main.js'); assert.match(m, /new URL\('\/\?lang='\+lu,c\.href\)/); assert.doesNotMatch(m, /canonical[^\n]*SITE\+/);
});
test('JavaScript kapalıyken uyarı Türkçe ve İngilizce, dili işaretli', () => {
  const n = html.match(/<noscript>([\s\S]*?)<\/noscript>/)[1]; assert.match(n, /<p lang="tr">[^<]*JavaScript gerektirir/); assert.match(n, /<p lang="en">[^<]*needs JavaScript/);
});
test('video kaydı: tuvalin bağlamı akıştan önce açılır (Firefox bağlamsız tuvalden akış vermez)', () => {
  const r = read('js/globe/record.js'); assert.ok(r.indexOf("c.getContext('2d')") < r.indexOf('c.captureStream('));
});
test('açık ve koyu temada yazı ve kutu sınırı karşıtlığı yeterli (WCAG AA)', () => {
  const css = read('css/app.css'), pick = re => Object.fromEntries([...css.match(re)[1].matchAll(/--([\w-]+):(#[0-9a-f]{3,6})/g)].map(m => [m[1], m[2].length === 4 ? '#' + [...m[2].slice(1)].map(c => c + c).join('') : m[2]]));
  const lum = h => { const v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }, con = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
  for (const [n, re, pri] of [['açık', /:root\{([^}]+)\}/, '#ffffff'], ['koyu', /:root\[data-theme="dark"\]\{([^}]+)\}/, '#0d1420']]) { const c = pick(re);
    for (const f of ['ink', 'muted', 'accent-ink', 'teal', 'good', 'warn', 'bad']) for (const b of ['bg', 'surface']) assert.ok(con(c[f], c[b]) >= 4.5, `${n} ${f}/${b} ${con(c[f], c[b])}`);
    for (const b of ['bg', 'surface']) assert.ok(con(c.edge, c[b]) >= 3, `${n} edge/${b}`); assert.ok(con(pri, c['accent-ink']) >= 4.5, n + ' düğme'); }
});
test('kodun istek attığı her adres güvenlik başlığında izinli', () => {
  for (const u of ['gibs.earthdata.nasa.gov', 'tiles.maps.eox.at', 'services.arcgisonline.com', 'server.arcgisonline.com', 'ibasemaps-api.arcgis.com', 'celestrak.org', 'raw.githubusercontent.com', 'services.swpc.noaa.gov', 'api.frankfurter.dev', 'open.er-api.com', 'cdn.jsdelivr.net', 'cdnjs.cloudflare.com']) assert.ok(csp.includes('https://' + u), u);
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
  for (const h of ['cdn.jsdelivr.net', 'cdnjs.cloudflare.com']) assert.match(csp.match(/connect-src[^;]+/)[0], new RegExp(h), 'sw.js connect-src: ' + h);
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
// sw.js'i sahte önbellekle çalıştırır: net(adres) → gövde ya da null (bağlantı koptu)
async function swBox(net) {
  const SC = 'https://x.test/', abs = u => new URL(u.url ?? u, SC).href, box = new Map(), on = {}, res = b => { const r = new Response(b); Object.defineProperty(r, 'type', { value: 'basic' }); r.clone = () => res(b); return r; };
  const fetch = async q => { const b = net(abs(q)); if (b == null) throw new TypeError('ağ'); return res(b); }, open = async n => { const m = box.get(n) ?? box.set(n, new Map()).get(n), bare = u => u.split('?')[0], c = { match: async (q, o) => o?.ignoreSearch ? [...m].find(([u]) => bare(u) === bare(abs(q)))?.[1] : m.get(abs(q)), put: async (q, r) => { m.set(abs(q), r); }, keys: async (q, o) => [...m.keys()].filter(u => !q || (o?.ignoreSearch ? bare(u) === bare(abs(q)) : u === abs(q))).map(url => ({ url })), delete: async q => m.delete(abs(q)), add: async q => m.set(abs(q), await fetch(q)), addAll: async l => { const r = await Promise.all(l.map(fetch)); l.forEach((q, i) => m.set(abs(q), r[i])); } }; return c; };
  new Function('self', 'caches', 'fetch', read('sw.js'))({ location: new URL(SC + 'sw.js'), addEventListener: (t, f) => { on[t] = f; }, skipWaiting() {}, clients: { claim() {} } }, { open, keys: async () => [...box.keys()], delete: async k => box.delete(k) }, fetch);
  const fire = async (t, o = {}) => { const w = []; let out; on[t]({ ...o, waitUntil: p => w.push(p), respondWith: p => { out = p; } }); const r = await out; for (const p of w) await p; return r; };
  return { SC, fire, text: async u => { const r = await (await open('leo-site-2')).match(u); return r && r.clone().text(); } };
}
test('çevrimdışı: yarım inen güncelleme eski sürümü bozmaz', async () => {
  let ver = 'aaaaaaaaaa', cut = false; const net = u => /app\./.test(u) ? cut || !u.includes(ver) ? null : 'js ' + ver : u === 'https://x.test/' ? `<script src="js/app.${ver}.js"></script>` : 'x', b = await swBox(net);
  await b.fire('install'); assert.match(await b.text(b.SC), /aaaaaaaaaa/); ver = 'bbbbbbbbbb'; cut = true;
  await assert.rejects(b.fire('install')); assert.match(await b.text(b.SC), /aaaaaaaaaa/); assert.ok(await b.text('js/app.aaaaaaaaaa.js'));
  const nav = { request: { method: 'GET', mode: 'navigate', url: b.SC, headers: new Headers() } }; assert.match(await (await b.fire('fetch', nav)).text(), /bbbbbbbbbb/); assert.match(await b.text(b.SC), /aaaaaaaaaa/); // sayfa yeni gelir, saklanan eski kalır
  cut = false; await b.fire('fetch', nav); assert.match(await b.text(b.SC), /bbbbbbbbbb/); assert.ok(await b.text('js/app.bbbbbbbbbb.js')); await b.fire('install'); assert.equal(await b.text('js/app.aaaaaaaaaa.js'), undefined);
});
test('çevrimdışı: ilk ziyarette inen dil sözlüğü saklanır, başka site saklanmaz', async () => {
  const b = await swBox(() => 'x'); await b.fire('message', { data: { type: 'keep', urls: [b.SC + 'js/i18n/de.js', 'https://baska.test/a.js'] } }); assert.equal(await b.text('js/i18n/de.js'), 'x'); assert.equal(await b.text('https://baska.test/a.js'), undefined); assert.match(read('js/ui/app.js'), /js\/i18n\//);
});
test('yayından sonra eski dil sözlüğü gelmez: adresi içerik özetini taşır, önbellekte tek sürüm kalır, çevrimdışı eskisi açılır', async () => {
  assert.match(read('js/core/util.js'), /assetUrl\(`js\/i18n\//); assert.match(read('js/globe/history.js'), /assetUrl\('js\/data\/history\.js'\)/); assert.match(read('tools/pack.mjs'), /const ASSET_V=/, 'yayında özetler pakete yazılır');
  let on = true; const b = await swBox(u => on ? 'sözlük ' + u.split('=')[1] : null), get = v => b.fire('fetch', { request: { method: 'GET', mode: 'no-cors', url: b.SC + 'js/i18n/de.js?v=' + v, headers: new Headers() } });
  await get('aaa'); await get('bbb'); assert.equal(await b.text('js/i18n/de.js?v=aaa'), undefined, 'eski sürüm silinir'); assert.equal(await b.text('js/i18n/de.js?v=bbb'), 'sözlük bbb');
  on = false; assert.equal(await (await get('ccc')).text(), 'sözlük bbb', 'çevrimdışı saklanan sürüm açılır');
});
test('koddaki her İngilizce cümle beş sözlükte de var (tek sözcükler ve kısaltmalar İngilizce kalabilir)', async () => {
  const { usedStrings } = await import('./i18n-scan.mjs'), used = usedStrings(ROOT), D = {}, words = s => (s.match(/\p{L}{2,}/gu) || []).length;
  for (const l of ['de', 'fr', 'es', 'pt', 'fi']) vm.runInNewContext(read('js/i18n/' + l + '.js'), { I18N: D });
  assert.ok(used.size > 3000, 'tarayıcı metinleri bulamıyor: ' + used.size);
  for (const l in D) { const miss = [...used.keys()].filter(s => words(s) >= 4 && !(s in D[l])); assert.deepEqual(miss.map(s => s + '  ←  ' + [...used.get(s)].join(', ')), [], l + ' sözlüğünde eksik'); }
});
