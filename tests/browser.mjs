// Yayınlanacak sürümü (yayin/) gerçek tarayıcıda dener:  npm run build && npm run test:site
// vercel.json içindeki başlıklar da uygulanır; böylece güvenlik başlığının engellediği bir dosya burada yakalanır.
// Tarayıcı yolu CHROME değişkeniyle verilebilir. CelesTrak ve öteki veri sunucularına istek gitmez.
import os from 'os';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { geomSweep } from './geom.mjs';
import { markScan } from './marks.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), SITE = path.join(ROOT, 'yayin');
const exe = [process.env.CHROME, '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p => p && fs.existsSync(p));
assert.ok(exe, 'Chrome ya da Edge bulunamadı; CHROME değişkeniyle yolunu verin'); assert.ok(fs.existsSync(path.join(SITE, 'index.html')), 'önce: npm run build');
const heads = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8')).headers[0].headers;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = path.join(SITE, u === '/' ? 'index.html' : u); for (const h of heads) r.setHeader(h.key, h.value);
  fs.readFile(f, (e, b) => e || !f.startsWith(SITE) ? r.writeHead(404, { 'Content-Type': MIME['.html'] }).end(fs.readFileSync(path.join(SITE, '404.html'))) : r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }).end(b));
});
await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); const BASE = process.env.LEO_BASE || `http://127.0.0.1:${srv.address().port}/`; // LEO_BASE: başka sunucuda dene (ör. wrangler dev ile Cloudflare)
const launch = () => puppeteer.launch({ executablePath: exe, headless: true, protocolTimeout: TSLOW * 120000, args: ['--no-sandbox', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', ...(process.env.LEO_GL ? ['--use-angle=' + process.env.LEO_GL, '--use-gl=angle'] : [])] }); // LEO_GL=swiftshader: CI gibi yazılımla çiz
const sleep = ms => new Promise(r => setTimeout(r, ms));
// Bekleme sınırları yavaş işlemci benzetiminde (LEO_CPU) orantılı uzar: 2 kat yavaşta ve paralel sınamalarla 30 sn'lik açılış sınırı aşılıyordu.
// GitHub Actions (CI=true) en az 2 kat: paylaşılan makine yerelden yavaştır. Sınır yalnız hata olunca beklenir; geçen sınama hızlanmaz da yavaşlamaz da.
const TSLOW = Math.max(process.env.CI ? 2 : 1, (+process.env.LEO_CPU || 1) / 2);
// Saat sabitlenir: uyduların konumu, Güneş yönü ve sizin uydunuzun duruşu (dolayısıyla yakın görünümdeki yazıların yeri) duvar saatine bağlıdır.
// Varsayılan: veri anlık görüntüsünden 6 saat sonra. LEO_T ile değiştirilir: ISO tarih ('2027-01-03T17:20Z') ya da veriye göre kayma ('+30h', '-2h', '+3d').
const DATA_T = JSON.parse(fs.readFileSync(path.join(SITE, 'data', 'manifest.json'), 'utf8')).t;
const PIN_T = (v => { const m = /^([+-]\d+(?:\.\d+)?)([hd])$/.exec(v); if (m) return DATA_T + m[1] * (m[2] === 'd' ? 864e5 : 36e5); const t = Date.parse(v); assert.ok(isFinite(t), 'LEO_T okunamadı: ' + v); return t; })(process.env.LEO_T || '+6h');
console.log('saat: ' + new Date(PIN_T).toISOString());
// Sayfadaki Date, PIN_T'den başlayıp gerçek hızla ilerler (canlandırmalar ve bekleme süreleri değişmez)
const pinClock = T => { const D = Date, N = D.now.bind(D), off = T - N(); function P(...a) { if (!new.target) return new D(N() + off).toString(); return a.length ? new D(...a) : new D(N() + off); } P.prototype = D.prototype; Object.setPrototypeOf(P, D); P.now = () => N() + off; P.parse = D.parse; P.UTC = D.UTC; globalThis.Date = P; };
// globe: 3B kütüphaneleri de iner; kapalıyken dış sunucuların hepsi engellenir
// küre sayfaları GL.ready ile yetinmez: yük altında katalog küreye geç geçer (POP.objs o ana dek eski/boş kalır), konumları hesaplayan worker da kataloğu sonra yükler (POP.ok)
const GLOBE_READY = 'GL.ready&&!!TLE&&!tleSt.busy&&glPopV===tleV&&POP.ok';
// sabit süre yerine: inceleme kamerasının uçuşu bitip iki kare daha çizilene dek bekler (ölçü yazıları ve yan yana yazıları karede yerleşir)
const SETTLE = () => { window.__settle = async (max = 30000) => { const t = performance.now(), f = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); do await f(); while (G.insp?.fly && performance.now() - t < max); await f(); }; };
// ready: küre sayfasında beklenecek koşul (varsayılan GLOBE_READY: katalog ve konum worker'ı da hazır). Yalnız model kuran sınamalar GL.ready ile yetinir
async function page(b, { q = '', w = 1280, h = 860, lang, globe = false, pre, slow, ready = GLOBE_READY } = {}) {
  const p = await b.newPage(), errs = [], reqs = []; await p.setViewport({ width: w, height: h, isMobile: w < 600, hasTouch: w < 600 });
  await p.evaluateOnNewDocument(l => { try { localStorage.setItem('leo-seen', '1'); if (l) localStorage.setItem('leo-lang', l); } catch {} }, lang);
  if (process.env.LEO_CPU) await p.emulateCPUThrottling(+process.env.LEO_CPU); // yavaş makine (CI) benzetimi: LEO_CPU=4
  await p.evaluateOnNewDocument(pinClock, PIN_T); if (globe) await p.evaluateOnNewDocument(SETTLE); if (pre) await p.evaluateOnNewDocument(pre);
  await p.setRequestInterception(true);
  p.on('request', r => { const u = new URL(r.url()); reqs.push(r.url()); if (slow && slow[0].test(r.url())) return void setTimeout(() => r.continue().catch(() => {}), slow[1]); if (/^(data|blob):$/.test(u.protocol) || u.origin + '/' === BASE || globe && /(^|\.)(jsdelivr\.net|cdnjs\.cloudflare\.com)$/.test(u.hostname)) r.continue(); else r.abort(); });
  p.on('pageerror', e => errs.push(e.message)); p.on('response', r => { if (r.url().startsWith(BASE) && r.status() >= 400) errs.push(r.status() + ' ' + r.url()); });
  p.on('console', m => { if (/Content Security Policy/.test(m.text())) errs.push(m.text()); });
  await p.goto(BASE + q, { waitUntil: 'load', timeout: TSLOW * 60000 }); await p.waitForFunction('typeof LAST!=="undefined"&&!!LAST&&!document.querySelector("#splash")', { timeout: TSLOW * 30000 });
  if (globe && !slow) await p.waitForFunction(ready, { timeout: TSLOW * 90000 }); // slow: sınama küreyi kendisi bekler
  p.errs = errs; p.reqs = reqs; return p;
}
const BAD = /undefined|NaN|\[object|\{\d+[?}]/;
const tests = {
  'risk: yayımlanmış kütle ve boyutlar seçeneği kapalı gelir, açınca küp uydu kesiti küçülür, kapatınca her metin eskisine döner': async b => {
    const p = await page(b, { lang: 'en' }), txt = () => p.evaluate(async () => { await new Promise(r => setTimeout(r, 100)); return document.querySelector('#conjBox').innerText.replace('3D view loading…', ''); }), // küre bu arada yüklenebilir
      next = async prev => { let a = await txt(), b2; for (let k = 0; k < TSLOW * 100; k++) { b2 = await txt(); if (b2 === a && b2 !== prev) break; a = b2 } return b2 }; // tıklamadan sonra metin değişip iki okumada aynı kalana dek: yavaş makinede 100 ms yetmiyordu
    await p.waitForFunction('!!TLE&&!tleSt.busy', { timeout: TSLOW * 90000 }); // takip verisi ortada gelirse liste değişir: önce yerleşsin
    await p.evaluate(() => { S.m.mass = 4; S.m.alt = 600; update(); showTab('risk'); }); const off = await txt();
    assert.equal(await p.evaluate(() => document.querySelector('#f-env-pubm').checked), false); assert.match(off, /Use published masses and sizes/); assert.match(off, /Default: [\d,]+ kg for a /);
    const rhb = s => +/hard-body radius ([\d.]+) m/.exec(s)[1]; await p.click('#f-env-pubm'); const on = await next(off);
    assert.equal(await p.evaluate(() => S.env.pubm), true); assert.ok(rhb(on) < rhb(off), rhb(on) + ' < ' + rhb(off)); assert.match(on, /the published mass where there is one/); assert.doesNotMatch(on, BAD);
    await p.click('#f-env-pubm'); assert.equal(await next(on), off, 'kapatınca aynı metin'); assert.deepEqual(p.errs, []); await p.close(); },
  'bütün adımlar açılır, taşma ve bozuk metin yok (bilgisayar ve telefon)': async b => {
    for (const w of [1280, 390]) { const p = await page(b, { w });
      for (const t of await p.evaluate(() => TABS)) { const o = await p.evaluate(async t => { showTab(t); await new Promise(r => setTimeout(r, 150)); const d = document.documentElement; return [d.scrollWidth - d.clientWidth, document.querySelector('#p-' + t).innerText]; }, t); assert.ok(o[0] <= 1, `${w} ${t}: ${o[0]} px taşma`); assert.ok(o[1].length > 200, t); assert.doesNotMatch(o[1], BAD, t); }
      assert.deepEqual(p.errs, []); await p.close(); } },
  'eski tarayıcı paylaşım bağlantısını açamazsa bunu söyler; bozuk bağlantı ayrı uyarı verir': async b => {
    const p = await page(b, { lang: 'en' }), hash = await p.evaluate(async () => { const s = clone(S); s.m.alt = 777; return shareEncode(s); }); await p.close(); const said = async o => { const q = await page(b, { lang: 'en', ...o }); await q.waitForFunction('/link/.test(document.querySelector("#toast").textContent)', { timeout: TSLOW * 5000 }); const r = await q.evaluate(() => [document.querySelector('#toast').textContent, S.m.alt, location.hash]); assert.deepEqual(q.errs, []); await q.close(); return r; };
    const [t1, a1, h1] = await said({ q: '#p=' + hash, pre: () => { delete window.DecompressionStream; } }); assert.match(t1, /browser cannot open/); assert.notEqual(a1, 777); assert.equal(h1, '');
    const [t2] = await said({ q: '#p=1abc' }); assert.match(t2, /broken/); },
  'grafik yazıları telefonda en az 9 px': async b => {
    const p = await page(b, { w: 360 }), o = await p.evaluate(async () => { const bad = [], z = async () => { await new Promise(r => setTimeout(r, 300)); for (let k = 0; k < 2; k++) await new Promise(r => requestAnimationFrame(r)); }; for (const t of ['mission', 'finance', 'engineering', 'risk']) { showTab(t); await z(); document.querySelectorAll(`#p-${t} .card.fold .fold-b`).forEach(e => e.click()); await z();
      document.querySelectorAll(`#p-${t} svg text`).forEach(e => { const s = parseFloat(getComputedStyle(e).fontSize) * e.getScreenCTM().a; if (e.getBoundingClientRect().width && s < 8.9) bad.push(`${t} ${e.textContent} ${s.toFixed(1)}`); }); } return [bad, document.querySelectorAll('.fit svg').length]; });
    assert.deepEqual(o[0], []); assert.ok(o[1] >= 3, String(o[1])); assert.deepEqual(p.errs, []); },
  'yedi dilin hepsi yüklenir; ?lang dili seçer ve temizlenir': async b => {
    const p = await page(b, { q: '?lang=tr' }); assert.equal(await p.evaluate(() => S.lang), 'tr');
    for (const l of ['de', 'fr', 'es', 'pt', 'fi', 'en']) { const o = await p.evaluate(async l => { Object.assign(S.fin, { tax: 25, loan: 10, altc: true }); S.m.ell = true; S.reg.tr = true; await setLang(l); for (let i = 0; i < 300 && S.lang !== l; i++) await new Promise(r => setTimeout(r, 50)); renderAll(); // dil geçişi canlandırmayla olur
      return [S.lang, document.documentElement.lang, location.search, TABS.map(t => { showTab(t); return document.querySelector('#p-' + t).textContent; }).join(' ') + reportText(LAST)]; }, l); assert.deepEqual(o.slice(0, 3), [l, l, '']); assert.doesNotMatch(o[3], BAD, l); }
    assert.deepEqual(p.errs, []); },
  'girdi hesabı değiştirir; paylaşım bağlantısı aynı projeyi açar': async b => {
    const p = await page(b), a = await p.evaluate(() => LAST.fin.base.npv); await p.evaluate(() => showTab('finance'));
    // sayı kutusunda üçlü tıklama eski değeri seçmez ('9' + '30' = 930 oluyordu) ve kart kayarak girerken tıklama yerine bağlıydı: kutu doğrudan seçilir; hesap bitene dek beklenir
    await p.$eval('#f-fin-launch', e => { e.focus(); e.select() }); await p.keyboard.type('30'); await p.keyboard.press('Tab'); await p.waitForFunction(() => S.fin.launch === 30 && !rafU && document.activeElement?.id !== 'f-fin-launch', { timeout: TSLOW * 10000 });
    const [npv, hash] = await p.evaluate(async () => [LAST.fin.base.npv, await shareEncode(S)]); assert.ok(npv < a - 15); const q = await page(b, { q: '#p=' + hash }); assert.ok(Math.abs(await q.evaluate(() => LAST.fin.base.npv) - npv) < 1e-9); assert.deepEqual([...p.errs, ...q.errs], []); },
  'geri al, yinele ve en iyi tasarımı arama': async b => {
    const p = await page(b), alt = () => p.evaluate(() => S.m.alt), a = await alt(); await p.focus('#f-m-alt'); await p.$eval('#f-m-alt', e => e.select()); await p.keyboard.type('640'); await p.keyboard.press('Tab'); await p.waitForFunction(() => S.m.alt === 640, { timeout: TSLOW * 5000 }).catch(() => {}); assert.equal(await alt(), 640);
    await p.click('#btnUndo'); assert.equal(await alt(), a); await p.click('#btnRedo'); assert.equal(await alt(), 640); await p.keyboard.down('Control'); await p.keyboard.press('z'); await p.keyboard.up('Control'); assert.equal(await alt(), a);
    // arama bitince SCN.sig yazılır ve düğme yeniden açılır. Katalog arama biterken gelirse sonuçlar eskir ve silinir (goalSig → tleV): o zaman satırlar hiç görünmez, arama yinelenir
    await p.evaluate(() => showTab('results')); let h; for (let k = 0; k < 5 && !h; k++) { await p.evaluate(() => { window.__sg = SCN.sig; document.querySelector('#scnRun').click() }); await p.waitForFunction(() => SCN.sig !== window.__sg && !document.querySelector('#scnRun')?.disabled, { timeout: TSLOW * 60000 }); h = await p.evaluate(() => { if (!SCN.rows || SCN.sig !== scnSig()) return null; const q = SCN.rows.front.at(-1); document.querySelector(`[data-scn="${SCN.rows.front.length - 1}"]`).click(); return [q.h, q.n, q.s]; }); } assert.ok(h, 'arama hep eski veriyle bitti');
    const o = await p.evaluate(() => [S.m.alt, S.m.count, LAST.overall]); assert.deepEqual(o.slice(0, 2), h.slice(0, 2)); assert.ok(Math.abs(o[2] - h[2]) < .5, `${o[2]} ${h[2]}`); await p.click('#btnUndo'); assert.equal(await alt(), a); assert.deepEqual(p.errs, []); },
  'skor sınırı ekranda nedeniyle yazılır; olmayan adres 404 sayfasını gösterir': async b => {
    const p = await page(b), o = await p.evaluate(() => { S.eng.rate = 1e5; renderForms(); update(); showTab('results'); return [LAST.overall, document.querySelector('#p-results .gate')?.innerText]; }); assert.equal(o[0], 49); assert.match(o[1], /link does not close/); assert.deepEqual(p.errs, []);
    const q = await b.newPage(), r = await q.goto(BASE + 'yok/sayfa'); assert.equal(r.status(), 404); assert.match(await q.$eval('h1', e => e.textContent), /does not exist/); assert.ok(await q.$eval('a[href="/"]', e => e.getBoundingClientRect().height > 10)); },
  'klavye: içeriğe geç bağlantısı ve sekmeler': async b => {
    const p = await page(b); await p.keyboard.press('Tab'); assert.equal(await p.evaluate(() => document.activeElement.className), 'skip'); await p.keyboard.press('Enter'); assert.equal(await p.evaluate(() => document.activeElement.id), 'main');
    await p.focus('#tab-mission'); await p.keyboard.press('ArrowRight'); assert.equal(await p.evaluate(() => S.tab), 'engineering'); assert.ok(p.reqs.some(u => /earth-blue-marble/.test(u)), 'bilgisayarda Dünya fotoğrafı önceden istenmedi'); assert.deepEqual(p.errs, []); },
  'telefonda kartlar kapanır, açılan kart açık kalır': async b => {
    const p = await page(b, { w: 390 }), o = await p.evaluate(async () => { showTab('finance'); const q = s => [...document.querySelectorAll(`#p-finance .fold-b[aria-expanded=${s}]`)]; await new Promise(r => setTimeout(r, 200)); const n = [q('true').length, q('false').length], b = q('false')[0], t = b.textContent; b.click(); renderForms(); update(); await new Promise(r => setTimeout(r, 200)); return [...n, q('true').some(x => x.textContent === t)]; });
    assert.ok(o[0] >= 2 && o[1] >= 4 && o[2], String(o)); assert.ok(!p.reqs.some(u => /earth-blue-marble/.test(u)), 'telefonda Dünya fotoğrafı açılışta indi'); assert.deepEqual(p.errs, []); },
  'sitede arama: her sonuç kartı bulunur, klavyeyle seçilen kutuya gidilir': async b => {
    const p = await page(b); for (const l of ['en', 'tr', 'fi']) { const o = await p.evaluate(async l => { S.lang = 'en'; await langLoad(l); S.lang = l; renderAll(); const bad = []; for (const [tab, box, t] of FIND_CARDS()) { showTab(tab); let n = 0; while (!findTarget({ tab, box, t }) && n++ < 300) await new Promise(r => setTimeout(r, 50)); if (n > 300) bad.push(t); } return bad; }, l); assert.deepEqual(o, [], l); }
    await p.evaluate(() => { S.lang = 'en'; renderAll(); showTab('mission'); });
    await p.click('#btnFind'); await p.keyboard.type('zzzz'); assert.match(await p.$eval('#findMsg', e => e.textContent), /Nothing/); await p.keyboard.press('Escape'); assert.equal(await p.evaluate(() => !!document.querySelector('dialog[open]')), false);
    await p.keyboard.down('Control'); await p.keyboard.press('k'); await p.keyboard.up('Control'); await p.keyboard.type('corporate TAX'); await p.keyboard.press('Enter'); await p.waitForFunction(() => document.activeElement.id === 'f-fin-tax', { timeout: TSLOW * 5000 }); assert.equal(await p.evaluate(() => S.tab), 'finance');
    assert.deepEqual(p.errs, []); },
  'karşılaştır: iki tasarımın farkı, kayıt adı ve klavyeyle dosya düğmesi': async b => {
    const p = await page(b, { w: 390 }); await p.evaluate(() => showTab('compare')); await p.type('#snapName', '<i>ilk'); await p.click('#btnSnap'); await p.evaluate(() => { S.m.alt = 700; renderForms(); update(); });
    const o = await p.evaluate(() => [S.scenarios[0].name, document.querySelector('#cmpDiff .cdf').innerText, document.querySelectorAll('#cmpDiff i').length, [...document.querySelectorAll('#cmpDiff .tbl')].map(e => e.scrollWidth - e.clientWidth)]); assert.equal(o[0], '<i>ilk'); assert.match(o[1], /520 km[^]*700 km/); assert.equal(o[2], 0); assert.ok(o[3].every(x => x <= 1), String(o[3]));
    await p.click('#btnSnap'); assert.match(await p.evaluate(() => document.querySelector('#cmpDiff .cdf')?.innerText ?? ''), /520 km[^]*700 km/, 'ikinci kayıttan sonra fark hâlâ görünür');
    assert.ok(await p.evaluate(() => [...document.querySelectorAll('[data-pick]')].every(e => e.tagName === 'BUTTON' && document.getElementById(e.dataset.pick)?.type === 'file'))); await p.evaluate(() => document.querySelector('#cmpIn').addEventListener('click', e => { e.preventDefault(); window.picked = true; })); await p.focus('[data-pick=cmpIn]'); await p.keyboard.press('Enter'); await p.waitForFunction('window.picked', { timeout: TSLOW * 5000 }); assert.deepEqual(p.errs, []); },
  'karşılaştır: aynı adlı kayıtlar seçimde ve başlıkta ayırt edilir, kayıtlı ad değişmez': async b => {
    const p = await page(b, { w: 390 }); const o = await p.evaluate(() => { showTab('compare'); const R0 = compute(S), a = scenarioOf(S, R0, 'OrbitTech'), s2 = clone(S); s2.m.alt = 700; const c = scenarioOf(s2, compute(s2), 'OrbitTech'), s3 = clone(s2); s3.fin.tax = 20; const d = { ...scenarioOf(s3, compute(s3), 'OrbitTech'), ts: c.ts };
      S.scenarios = [a, c, d, scenarioOf(S, R0, 'Plan B')]; CMPD = { a: 1, b: 2 }; update(); const opt = id => [...document.querySelectorAll(id + ' option')].map(e => e.textContent), th = [...document.querySelectorAll('#cmpDiff .cdf th')].slice(1).map(e => e.innerText.replace(/\s+/g, ' '));
      return { A: opt('#cd-a'), B: opt('#cd-b'), th, names: S.scenarios.map(x => x.name), ow: document.documentElement.scrollWidth - innerWidth }; });
    assert.equal(new Set(o.A).size, o.A.length, 'seçenekler ayırt edilmiyor: ' + o.A.join(' | ')); assert.deepEqual(o.A, o.B);
    assert.equal(o.A[1], 'OrbitTech · 520 km'); assert.equal(o.A[2], 'OrbitTech · 700 km · #2'); assert.equal(o.A[3], 'OrbitTech · 700 km · #3'); assert.equal(o.A[4], 'Plan B'); assert.match(o.A[0], /^OrbitTech \(open project\)$/);
    assert.notEqual(o.th[0], o.th[1], 'başlıklar aynı: ' + o.th); assert.deepEqual(o.names, ['OrbitTech', 'OrbitTech', 'OrbitTech', 'Plan B']); assert.ok(o.ow <= 1, String(o.ow)); assert.deepEqual(p.errs, []); },
  'ilk ziyaret: dil önerisi, tur ve odak skor şeridinin altında kalmaz': async b => {
    const p = await page(b, { w: 390 }); await p.evaluate(() => { localStorage.removeItem('leo-lang'); Object.defineProperty(navigator, 'languages', { get: () => ['tr-TR'] }); welcomeOpen(); }); await p.click('[data-wl=tr]'); await p.waitForFunction(() => S.lang === 'tr' && document.activeElement.matches('#welcome .lang') && !document.documentElement.dataset.vt, { timeout: TSLOW * 5000 }); assert.match(await p.$eval('meta[name=description]', e => e.content), /^Uydu girişiminiz/);
    await p.click('[data-w=ex]'); for (let i = 0; i < 5; i++) { await sleep(500); await p.waitForFunction(() => { const r = s => document.querySelector(s).getBoundingClientRect(); return (TOUR()[tourI][0].startsWith('.scorebar') || r('#tourHole').top >= r('#scorebar').bottom - 8) && !!document.activeElement.closest('#tourPop'); }, { timeout: TSLOW * 5000 }).catch(() => {}); /* yük altında tur kaydırması 500 ms'den uzun sürebilir */ const o = await p.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(); return [r('#tourHole').top, r('#scorebar').bottom, TOUR()[tourI][0], !!document.activeElement.closest('#tourPop')]; }); assert.ok(o[2].startsWith('.scorebar') || o[0] >= o[1] - 8, String(o)); assert.ok(o[3]); await p.keyboard.press('Tab'); assert.ok(await p.evaluate(() => !!document.activeElement.closest('#tourPop')), 'odak turdan kaçtı'); if (i < 4) await p.click('#tourPop [data-w=next]'); }
    await p.keyboard.press('Escape'); await sleep(200); await p.waitForFunction(() => document.querySelector('#tab-mission').getBoundingClientRect().left >= 0, { timeout: TSLOW * 5000 }).catch(() => {}); assert.ok(await p.evaluate(() => document.querySelector('#tab-mission').getBoundingClientRect().left >= 0), 'açık adım çubukta görünmüyor');
    await p.evaluate(() => document.querySelector('#p-mission .stepnav .pri').click()); await sleep(900); await p.waitForFunction(() => { const a = document.activeElement, t = a.getBoundingClientRect().top; return a.textContent === 'Mühendislik bütçeleri' && t > document.querySelector('#scorebar').getBoundingClientRect().bottom && t < 420; }, { timeout: TSLOW * 10000 }).catch(() => {}); /* kaydırma bitene dek */ const o = await p.evaluate(() => [document.activeElement.textContent, document.activeElement.getBoundingClientRect().top, document.querySelector('#scorebar').getBoundingClientRect().bottom]); assert.equal(o[0], 'Mühendislik bütçeleri'); assert.ok(o[1] > o[2] && o[1] < 420, String(o)); assert.deepEqual(p.errs, []); },
  'telefon: bildirim Küre düğmesini örtmez, yazı kutuları iOS yakınlaştırmasına yol açmaz': async b => {
    const p = await page(b, { w: 390, h: 700 }); assert.ok(await p.evaluate(() => matchMedia('(pointer:coarse)').matches));
    for (const l of ['de', 'fi', 'tr']) { const o = await p.evaluate(async l => { await setLang(l); for (let i = 0; i < 300 && S.lang !== l; i++) await new Promise(r => setTimeout(r, 50)); scrollTo(0, 0);
      toast(L('Proje yüklendi. Karşılaştır adımındaki kayıtlarınız duruyor.', 'Project loaded. Your saved designs in the Compare step are kept.') + lostTxt(3), [L('Geri al', 'Undo'), () => {}]); await new Promise(r => setTimeout(r, 450));
      const t = document.querySelector('#toast').getBoundingClientRect(), g = document.querySelector('#btnGlobeJump').getBoundingClientRect(); return [t.bottom <= g.top || t.top >= g.bottom || t.right <= g.left || t.left >= g.right, t.left >= 0 && t.right <= innerWidth && t.top >= 0 && t.width > innerWidth * .7, g.height > 20]; }, l); assert.deepEqual(o, [true, true, true], l); }
    const z = await p.evaluate(async () => { const bad = new Set(); for (const t of TABS) { showTab(t); await new Promise(r => setTimeout(r, 150)); for (const e of document.querySelectorAll('input:not([type=range],[type=checkbox],[type=radio],[type=file],[hidden]),select,textarea')) if (e.offsetParent && parseFloat(getComputedStyle(e).fontSize) < 16) bad.add(e.id || e.className); } return [...bad]; }); assert.deepEqual(z, []); assert.deepEqual(p.errs, []); },
  'Safari: pano ve önizleme penceresi tıklama anında başlar': async b => {
    const p = await page(b), o = await p.evaluate(async () => { const c = { n: 0, t: '' }, w = { closed: false, close() { w.closed = true; }, location: { href: '' } }; let n = 0; window.open = () => (n++, w);
      Object.defineProperty(navigator, 'clipboard', { value: { write: a => (c.n++, a[0].getType('text/plain').then(x => x.text()).then(x => { c.t = x; })), writeText: () => Promise.reject(0) } });
      showTab('results'); document.querySelector('#btnShare').click(); document.querySelector('#btnRepHtmlPrev').click(); const sync = [c.n, n]; // Safari ancak tıklamanın içinde izin verir
      for (let i = 0; i < 100 && !(w.location.href && /copied/.test(document.querySelector('#toast').textContent)); i++) await new Promise(r => setTimeout(r, 50));
      return [...sync, c.t === document.querySelector('#shareUrl').value && c.t.includes('#p='), w.location.href.slice(0, 5), w.closed]; });
    assert.deepEqual(o, [1, 1, true, 'blob:', false]); assert.deepEqual(p.errs, []); },
  '3B küre açılır, ok tuşları döndürür': async b => {
    const p = await page(b, { globe: true }); await p.focus('#glWrap canvas'); const c = () => p.evaluate(() => G.camera.position.x), a = await c(); for (let i = 0; i < 3; i++) await p.keyboard.press('ArrowRight');
    await p.waitForFunction(x => Math.abs(G.camera.position.x - x) > .5, { timeout: TSLOW * 30000 }, a); assert.ok(await p.evaluate(() => Object.keys(FLEET).length) > 190); assert.deepEqual(p.errs, []); },
  'küre: serbest bakışta tekerlekle yerden 5 km’ye dek inilir (ekranın ortasında ve kenarında), adım yüksekliğe göre küçülür, geri çıkılır': async b => {
    // eskiden en yakın 76 km’ydi (ortada); ekranın kenarındaki bir yere doğru ise imlece yaklaşma hedefi kaydırdığı için ~860 km’de duruluyordu.
    // Ucuz tutulur: CI’da (yazılımla çizim) her kare ~0,3–0,5 sn sürer; ~190 tek çentik ve her birinden sonra kare beklemek 800 sn’yi aşıp yandaki sınamayı aç bırakıyordu.
    // Adım ölçüsü tek çentikle (yüksekte ve yerin dibinde) ölçülür; iniş ve çıkış birkaç büyük tekerlek olayıyla (inişte 12, çıkışta 16 çentik; her biri tek denetim adımında) yapılır; her olaydan sonra tek kare beklenir
    const p = await page(b, { globe: true, lang: 'en', w: 640, h: 400 }), R = {}, // küçük pencere (600’den dar olsa dokunmatik telefon sayılır)
      alt = () => p.evaluate(() => new Promise(r => requestAnimationFrame(() => r((G.camera.position.length() - RE * KM) * 1000)))), // küre döngüsünden sonra kayıtlı: aynı karede, denetim adımından sonra okur
      wheel = async d => { await p.mouse.wheel({ deltaY: d }); return alt(); };
    for (const [k, fx, fy] of [['mid', .5, .5], ['side', .64, .38]]) {
      await p.evaluate(() => { Object.assign(LAY, { a: false, h: false, p: false, d: false, mine: false, st: false }); applyLayers(); select(null); toggleFull(true); homeView(); if (G.fly) { G.controls.target.copy(G.fly.toT); G.camera.position.copy(G.fly.toC); G.fly = null; } }); // nesne yok: yakına inerken uyduya kapılmasın; başlangıç görünümüne uçmadan geçilir
      await alt();
      const r = await p.evaluate(() => { const c = G.renderer.domElement.getBoundingClientRect(); return [c.left, c.top, c.width, c.height]; }); await p.mouse.move(r[0] + r[2] * fx, r[1] + r[3] * fy);
      const a0 = await alt(), a1 = await wheel(-100); let a = a1, lo = a, n = 0;
      while (n < 20 && a > 5.5) { a = await wheel(-1200); n++; lo = Math.min(lo, a); }
      await sleep(300); a = await alt(); lo = Math.min(lo, a); const end = a, u1 = await wheel(100), u2 = await wheel(-100); lo = Math.min(lo, u2); await p.evaluate(() => { G.touch = true; }); const t1 = await wheel(100), t2 = await wheel(-100); lo = Math.min(lo, t2); // dokunmatik ekranlı bilgisayar: son dokunuş parmakla, sonra tekerlek
      let m = 0; while (m < 20 && a < 1500) { a = await wheel(1600); m++; }
      R[k] = { a0: Math.round(a0), hi: +(1 - a1 / a0).toFixed(3), hiKm: Math.round(a0 - a1), n, end: +end.toFixed(2), lo: +lo.toFixed(2), lowUp: +(u1 / end - 1).toFixed(3), lowKm: +(u1 - end).toFixed(2), back: +u2.toFixed(2), touchUp: +(t1 / u2 - 1).toFixed(3), m, out: Math.round(a), follow: await p.evaluate(() => !!G.follow) }; }
    const J = JSON.stringify(R);
    for (const k of ['mid', 'side']) { const x = R[k];
      assert.ok(x.end < 6 && x.lo > 4.9 && x.back > 4.9 && x.back < 6, k + ': yerden 5 km’ye inilmeli, altına değil: ' + J);
      assert.ok(x.hi > .03 && x.hi < .3 && x.hiKm > 300, k + ': yüksekte bir çentik yüksekliğin %3–30’u kadar (yüzlerce km) yaklaştırmalı: ' + J);
      assert.ok(x.lowUp > .1 && x.lowUp < .5 && x.lowKm < 3, k + ': yerin dibinde bir çentik yüksekliğin %10–50’si kadar (birkaç km’den az) uzaklaştırmalı: ' + J);
      assert.ok(x.touchUp > .1 && x.touchUp < .5, k + ': dokunmatik ekranlı bilgisayarda da tekerlek çentiği aynı ölçüde olmalı: ' + J);
      assert.ok(x.n <= 12 && x.m <= 12 && x.out > 1500, k + ': birkaç büyük adımda inilip geri çıkılmalı: ' + J); assert.equal(x.follow, false, J); }
    assert.deepEqual(p.errs, []); await p.close(); },
  'küre: öne çıkarma, saat, yenilenen veri ve sıfırlanan ekran kartı': async b => {
    const p = await page(b, { globe: true }); assert.ok(await p.evaluate(() => POP.ok && POP.objs.length > 1e4)); await p.evaluate(() => { document.querySelector('#glLayersBtn').click(); hlSet('star'); });
    await p.waitForFunction('HL.on&&HL.idx.length>5000&&/Starlink/.test(document.querySelector("#glHl").innerText)', { timeout: TSLOW * 20000 }); await p.evaluate(() => document.querySelector('#glHl button').click()); assert.deepEqual(await p.evaluate(() => [HL.k, HL.pts.visible, POP.pts.a.material.opacity, document.querySelector('#glHl').hidden]), ['', false, .9, true]);
    const T = await p.evaluate(() => { document.querySelector('#glClock').click(); const d = document.querySelector('#glDate'), t = new Date(TLE.epMed + 3 * 864e5).toISOString().slice(0, 16); d.value = t; return t; }); await p.keyboard.press('Enter'); await p.waitForFunction(T => new Date(CLK.t).toISOString().slice(0, 16) === T && document.activeElement.id === 'glClock', { timeout: TSLOW * 10000 }, T).catch(() => {}); assert.equal(await p.evaluate(() => [new Date(CLK.t).toISOString().slice(0, 16), document.activeElement.id].join()), T + ',glClock');
    await p.evaluate(() => { const i = popFind(/^ISS/), id = POP.objs[i].id; eyeStart({ kind: 'pop', i }); tleSet(TLE.objs.filter(o => o.id !== id), { extra: TLE.extra, src: 'auto', t: Date.now() }); update(); }); await p.waitForFunction('!G.eye&&!G.sel', { timeout: TSLOW * 10000 }); // uydu veriden düşünce başka uydunun gözünden bakılmaz
    const m = await p.evaluate(async () => { const x = G.renderer.getContext().getExtension('WEBGL_lose_context'), m0 = SPC.milky.material.uniforms.t.value, gl = G.renderer.getContext(), until = async c => { for (let i = 0; i < 300 && !c(); i++) await new Promise(r => setTimeout(r, 50)); }, ev = n => new Promise(r => G.renderer.domElement.addEventListener(n, r, { once: true })), lost = ev('webglcontextlost'); x.loseContext(); await lost; await new Promise(r => setTimeout(r, 0)); /* geri yükleme ancak kayıp olayı işlendikten sonra işe yarar */ x.restoreContext(); await until(() => !gl.isContextLost() && SPC.milky.material.uniforms.t.value !== m0); await __settle(); return [G.renderer.getContext().isContextLost(), SPC.milky.material.uniforms.t.value !== m0, TL.ready.length]; }); assert.deepEqual(m, [false, true, 0]); assert.deepEqual(p.errs, []); },
  'küre: sizin uydunuzun modeli tasarımı izler (panel alanı, etiket değerleri, ölçüler, yelken)': async b => {
    const p = await page(b, { globe: true, lang: 'en' });
    const look = () => p.evaluate(async () => { await __settle(); let a = 0; G.insp.m.traverse(o => { const k = o.userData.brk; if (k?.t === 'panel' && o.parent?.userData.sun) a += k.w * k.d; });
      return [a, LAST.eng.pow.area, [...document.querySelectorAll('.gl-marks button')].map(e => e.textContent).join('|'), G.insp.kind]; });
    await p.evaluate(() => { Object.assign(S.m, { type: 'eo', mass: 150, alt: 720 }); S.sus.prop = 'none'; renderForms(); update(); select({ kind: 'mine', i: 0 }); inspStart(); });
    const [a1, e1, t1, k1] = await look(); assert.equal(k1, 'eo'); assert.ok(Math.abs(a1 - e1) < e1 * .02, `${a1} ${e1}`); assert.match(t1, /Solar array [\d.]+ m²/); assert.match(t1, /Drag sail \(stowed\) [\d.]+ m² when open/); assert.doesNotMatch(t1, BAD);
    await p.evaluate(() => { S.eng.power *= 3; renderForms(); update(); inspSwap(''); }); const [a2, e2] = await look(); assert.ok(e2 > e1 * 2.5 && Math.abs(a2 - e2) < e2 * .02, `${a2} ${e2}`);
    const o = await p.evaluate(async () => { const u = G.insp.m.userData, l0 = u.len; inspAct('sail'); INSP.dim = true; inspUI(); await __settle(); return [u.sail.visible, u.len > l0, document.querySelector('.gl-dims')?.textContent, document.querySelector('.gl-info .insp small').textContent]; });
    assert.deepEqual(o.slice(0, 2), [true, true]); assert.match(o[2], /^[\d.]+ m[\d.]+ m$/); assert.match(o[3], /span [\d.]+ m · length [\d.]+ m · height [\d.]+ m · sized from your design/);
    await p.evaluate(() => inspEnd(true)); assert.equal(await p.evaluate(() => !!document.querySelector('.gl-dims')), false); assert.deepEqual(p.errs, []); },
  'küre: yavaş bağlantıda Three.js 15 saniyeden geç gelse de küre açılır; o sırada yedek görünüm ve “hâlâ yükleniyor” notu görünür': async b => {
    // three.module.min.js 18 sn geç gelir: 15. saniyede yedek görünüme geçilir, betik inince küre kurulur
    const p = await page(b, { lang: 'en', globe: true, slow: [/three\.module\.min\.js/, 18000], pre: () => addEventListener('libs-failed', e => setTimeout(() => { window.__fb = [GL.failed, GL.ready, !!e.detail?.slow, document.querySelector('#orbitLede').textContent]; }, 0)) });
    const mid = await (await p.waitForFunction('window.__fb', { timeout: TSLOW * 30000 })).jsonValue();
    assert.deepEqual(mid.slice(0, 3), [true, false, true], 'yedek görünüm'); assert.match(mid[3], /still loading/, 'hâlâ yükleniyor notu');
    await p.waitForFunction(GLOBE_READY, { timeout: TSLOW * 90000 });
    const o = await p.evaluate(() => [GL.failed, !!document.querySelector('#orbit3d #glCanvas'), !!document.querySelector('#orbit3d .js-plotly-plot'), document.querySelector('#orbitLede').textContent]);
    assert.deepEqual(o.slice(0, 3), [false, true, false], 'küre yedek görünümün yerini alır'); assert.doesNotMatch(o[3], /still loading/);
    assert.deepEqual(p.errs, []); },
  'küre: telefonda Three.js geç gelince yedek görünüm küre kurulana dek güncellenmeye devam eder': async b => {
    // dar ekranda küre görünür olunca kurulur: libs-ready ile kurulum arasında GL.failed açık kalmalı ki girdiler değişince yedek görünüm yeniden çizilsin
    const p = await page(b, { lang: 'en', w: 390, h: 844, globe: true, slow: [/three\.module\.min\.js/, 18000], pre: () => addEventListener('libs-ready', () => queueMicrotask(() => { window.__lr = [GL.failed, GL.ready]; })) });
    const lr = await (await p.waitForFunction('window.__lr', { timeout: TSLOW * 40000 })).jsonValue();
    assert.deepEqual(lr, [true, false], 'küre kurulmadan yedek görünüm bırakılmamalı');
    await p.evaluate(() => document.querySelector('#side').scrollIntoView()); await p.waitForFunction(GLOBE_READY, { timeout: TSLOW * 90000 });
    assert.equal(await p.evaluate(() => GL.failed), false); assert.deepEqual(p.errs, []); },
  'küre: kalabalık kademelerin modelleri yayımlanmış ölçülere uyar, yerine geçtikleri modelden ağır değil': async b => {
    const p = await page(b, { globe: true });
    // [çap alt–üst, boy alt–üst] (m): GCAT stages tablosu; çıkıntılar (itici, adaptör) için pay bırakıldı
    const want = { cz4: [2.9, 3.3, 3.5, 4.6], ps4: [2.0, 2.2, 2.4, 2.8], peg: [0.97, 1.05, 1.3, 1.7], scout: [0.46, 0.52, 1.5, 1.8], ius1: [2.3, 2.5, 3.3, 3.7], ius2: [2.9, 3.05, 2.0, 2.4], briz: [2.5, 2.65, 2.4, 3.0], blkl: [2.4, 2.55, 3.0, 3.6], rok2: [2.5, 2.95, 3.8, 5.2],
      // üçüncü tur: SL-8 GCAT 6,0 × 2,4 m; Zenit 2. kademe 11,1–11,5 × 3,9 m; S5M 2,8 × 2,2 m; ESC-A 4,71 m + VEB 1,56 m, Ø 5,4 m; Fregat 1,9 × 3,4 m; Blok E 2,5–2,84 × 2,58 m; Centaur III 12,68 × 3,05 m; CZ-2C 7,76 × 3,35 m
      sl8: [2.35, 2.6, 5.8, 6.6], sl16: [3.85, 4.15, 11.0, 11.6], tsyk: [2.2, 2.45, 2.7, 3.0], ar5: [5.35, 5.6, 6.0, 6.6], freg: [3.0, 3.5, 1.8, 2.1], bloe: [2.5, 2.95, 2.5, 3.0], cent: [3.0, 3.3, 12.4, 13.0], czs: [3.3, 3.65, 7.5, 8.1],
      // dördüncü tur: Transtage 4,57 × 3,05 m; CZ-6A 2. kademe ~11,5 × 3,35 m; CZ-8 2. kademe 12,4 × 3,0 m; CZ-12 2. kademe ~10 × 3,8 m (GCAT, Wikipedia)
      trtg: [2.95, 3.2, 4.4, 4.8], cntt: [4.2, 4.5, 8.8, 9.4] /* Centaur T 9,0 × 4,3 m (GCAT) */, cz6a: [3.3, 3.65, 11.0, 11.9], cz8a: [2.95, 3.3, 12.0, 12.8], cz12: [3.75, 4.15, 9.6, 10.4],
      // altıncı tur: Nuri üçüncü kademesi 3,5 × 2,6 m (Wikipedia "Nuri (rocket)")
      nuri: [2.55, 2.8, 3.3, 3.6],
      // sekizinci tur (GCAT): Atlas E/F 20,0 × 3,05 m (yan kablo kanalları dahil); Blok I 6,7 × 2,66 m; N-I ikinci kademesi (LE-3) 5,4 × 1,62 m
      atls: [3.0, 3.3, 19.5, 20.4], blki: [2.6, 2.85, 6.4, 7.0], n1s2: [1.58, 1.75, 5.1, 5.6] }, old = { gnro: 'hawk', c6u: 'cylsat', gwx: 'goes', eomc: 'ghgs', hy2: 'csk', atls: 'rb', blki: 'rb', n1s2: 'rb', cz4: 'czs', ps4: 'solid', peg: 'solid', scout: 'solid', ius1: 'solid', ius2: 'solid', briz: 'freg', blkl: 'dm', rok2: 'rb', soz: 'dm', trtg: 'titn', cntt: 'titn', jlsp: 'micro', cz6a: 'cz5', cz8a: 'cz5', cz12: 'cz5', nuri: 'rb', ov1p: 'rb', ssl13: 'geo', e3k: 'geo', a21: 'geo', sb4k: 'geo', b7mp: 'geo', jl1: 'micro', gwdg: 'qian', icex: 'icey', gee1: 'gees', kins: 'hawk', strx: 'icey', cnsp: 'gees', bro6: 'hawk', y30: 'yao', qpss: 'umb', capl: 'umb', pelc: 'skys', tev2: 'cube', stl6: 'cube', hrm3: 'micro', og2: 'com', fy2: 'spin', st2: 'geo', st2i: 'b702', ssl13i: 'b702', e3ki: 'b702', a21i: 'b702', b7mpi: 'b702', b7hg: 'geom', sb4g: 'geom' };
    const o = await p.evaluate(ks => Object.fromEntries(ks.map(k => { const m = buildModel(k, KIND_M[k] || 500, 1, ''), s = m.userData.bb.getSize(new THREE.Vector3()); let t = 0;
      m.traverse(x => { if (x.isMesh) t += (x.geometry.index ? x.geometry.index.count : x.geometry.attributes.position.count) / 3; }); disposeTree(m); return [k, [s.x, s.y, s.z, t, m.userData.marks.length]]; })), [...new Set([...Object.keys(want), ...Object.keys(old), ...Object.values(old), 'slk2', 'sdtc', 'qian', 'oneweb'])]);
    for (const [k, [d0, d1, l0, l1]] of Object.entries(want)) { const [x, y, z, t, n] = o[k]; assert.ok(x >= d0 && x <= d1 && y >= d0 && y <= d1, `${k} çap ${x} ${y}`); assert.ok(z >= l0 && z <= l1, `${k} boy ${z}`); assert.ok(n >= 2, k + ' etiket'); }
    for (const [k, o0] of Object.entries(old)) assert.ok(o[k][3] <= o[o0][3], `${k} ${o[k][3]} üçgen, yerine geçtiği ${o0} ${o[o0][3]}`); // eski ortak modelden ağır değil
    for (const [k, t0] of Object.entries({ sl8: 64810, sl16: 67582, tsyk: 49800, ar5: 72438, freg: 77864, bloe: 65608, cent: 64794, czs: 65150 })) assert.ok(o[k][3] <= t0, `${k} ${o[k][3]} üçgen > önceki ${t0}`);
    // CZ-2D ikinci kademesi daha uzun (GCAT 10,4 m); Shenzhou 9,25 m boy, 17 m kanat (Wikipedia)
    const z = await p.evaluate(() => [['czs', 'CZ-2D R/B'], ['shnz', ''], ['cz8a', 'CZ-8A R/B']].map(([k, n]) => { const m = buildModel(k, KIND_M[k], 1, n), s = m.userData.bb.getSize(new THREE.Vector3()); disposeTree(m); return [s.x, s.z]; }).concat([[KIND_M.trtg === KIND_M.titn && KIND_M.cz6a === KIND_M.cz5 && KIND_M.cz8a === KIND_M.cz5 && KIND_M.cz12 === KIND_M.cz5, ['TITAN 3C TRANSTAGE R/B', 'TITAN 4B CENTAUR R/B', 'CZ-6A R/B', 'CZ-8 R/B', 'CZ-12 R/B', 'CZ-12B R/B', 'CZ-5B R/B'].map(n => fleetKind({ n, cls: 'p' })).join()], [KIND_M.cntt === KIND_M.titn && KIND_M.qiob === KIND_M.cube && KIND_M.jlsp === KIND_M.micro, ['QIANFAN 17 OBJECT A', 'QIANFAN-1', 'JILIN-1 05', 'JILIN-1 09', 'TRANSPORTER-11 OBJECT A'].map(n => fleetKind({ n, cls: 'a' })).join()],
      [KIND_M.ssl13 === KIND_M.geo && KIND_M.e3k === KIND_M.geo && KIND_M.nuri === KIND_M.rb && KIND_M.ov1p === KIND_M.rb && massOf({ n: 'KSLV-II R/B', cls: 'p' }, false) === CLS_M.p && massOf({ n: 'ECHOSTAR 16', cls: 'a', hi: true, per: 86164 }, false) === KIND_M.geo,
        ['ECHOSTAR 16', 'ASIASAT 8 (AMOS-7)', 'ASTRA 2E', 'SES-11 (ECHOSTAR 105)', 'ECHOSTAR 17', 'NIMIQ 4', 'SPAINSAT NG I'].map(n => fleetKind({ n, cls: 'a', hi: true, per: 86164 })).concat(['KSLV-II R/B', 'OV1-13 R/B', 'THOR ALTAIR R/B'].map(n => fleetKind({ n, cls: 'p' }))).join()]]));
    assert.ok(z[2][0] >= 3.3 && z[2][0] <= 3.7, 'CZ-8A çap ' + z[2][0]); assert.deepEqual(z[3], [true, 'trtg,cntt,cz6a,cz8a,cz12,cz5,cz5'], 'hesap kütlesi eski tipte, ad eşleşmesi'); assert.deepEqual(z[4], [true, 'qiob,qian,jlsp,micro,cube'], 'Qianfan nesneleri, Jilin-1 video');
    const v = await p.evaluate(() => [['a21', 'VINASAT-2'], ['a21', 'JCSAT-17'], ['sb4k', 'EUTELSAT 21B'], ['sb4k', 'SGDC'], ['sb4k', 'RASCOM-QAF 1R'], ['b7mp', 'EUTELSAT 117 WEST B']].map(([k, n]) => { const m = buildModel(k, KIND_M[k], 1, n), s = m.userData.bb.getSize(new THREE.Vector3()); disposeTree(m); return +s.x.toFixed(1); })
      .concat([[KIND_M.a21 === KIND_M.geo && KIND_M.sb4k === KIND_M.geo && KIND_M.b7mp === KIND_M.geo, ['ASTRA 4A', 'HELLAS-SAT 4 & SGS-1', 'BSAT-3C (JCSAT-110R)', 'KOREASAT 7', 'EUTELSAT 36B', 'NUSANTARA LIMA (NUSANTARA 5)', 'EUTELSAT 115 WEST B', 'KOREASAT 6', "ES'HAIL 2", 'SES-1', 'USA 324', 'TURKSAT 3A'].map(n => fleetKind({ n, cls: 'a', hi: true, per: 86164 })).join()]]));
    // sürüm açıklıkları (KeepTrack): A2100A 14,7 m, A2100 26 m, Spacebus C3 38 m, C4 37 m, B3 30 m, 702SP 40 m; askerî ve kaynaksız gövdeler genel modelde
    assert.deepEqual(v.slice(0, 6).map(x => Math.round(x)), [15, 26, 38, 37, 30, 40], 'sürüm açıklıkları ' + v.slice(0, 6)); assert.deepEqual(v[6], [true, 'a21,a21,a21,sb4k,sb4k,b7mp,b7mp,st2,geo,st2,geo,tk3a'], 'A2100, Spacebus, 702 ad eşleşmesi');
    assert.deepEqual(z[5], [true, 'ssl13,ssl13,e3k,e3k,via3,e3k,geo,nuri,ov1p,rb'], 'sabit yörünge gövdeleri yalnız kaynaklı adlarda; Nuri, OV1; hesap kütlesi eski tipte');
    const at = await p.evaluate(() => ['ATLAS D R/B', 'ATLAS H R/B', 'ATLAS 55E R/B'].map(n => { const m = buildModel(fleetKind({ n, cls: 'p' }), 1500, 1, n), s = m.userData.bb.getSize(new THREE.Vector3()); disposeTree(m); return +s.z.toFixed(2); }));
    assert.ok(at[0] >= 21.6 && at[0] <= 22.4 && at[1] >= 20.8 && at[1] <= 21.6 && at[2] >= 19.5 && at[2] <= 20.4, 'Atlas D 22,0 / H 21,2 / E 20,0 m (GCAT): ' + at);
    assert.ok(z[0][1] >= 10.1 && z[0][1] <= 10.8, 'CZ-2D boy ' + z[0][1]); assert.ok(z[1][1] >= 8.7 && z[1][1] <= 9.4 && z[1][0] >= 16.5 && z[1][0] <= 18, 'Shenzhou ' + z[1]);
    // uydular: [açıklık alt–üst, boy alt–üst] (m): Guowang ~10 × 3 m (izleyici kaynakları), ICEYE anteni 3,25 m, GeeSAT ~2 × 1 m, Kinéis 1,2 m zarf, 0,45 m gövde; StriX açık 5,0 × 0,8 m, CentiSpace ~2 × 1 m, BRO 6U 0,226 × 0,366 m (UHF çubuklarıyla 0,34 m); Yaogan-30 0,5 m gövde, açık 1 m; QPS-SAR 3,6 m çanak; Capella 3,5 m yansıtıcı; Pelican 3,0 m açıklık, 0,8 m kanat eni (Planet 300 × 120 × 80 cm); TEVEL2 1U 11,3 cm boy, şerit antenlerle ~0,75 m; Sateliot 6U 35 cm boy; HERMES 3U 34 cm boy, kanat ve antenlerle ~0,6 m
    for (const [k, [s0, s1, l0, l1]] of Object.entries({ gwdg: [9.6, 10.6, 2.95, 3.3], icex: [3.2, 3.45, 0.65, 0.9], gee1: [1.85, 2.1, 0.95, 1.2], kins: [1.1, 1.25, 0.42, 0.65], strx: [4.85, 5.1, 0.68, 0.85], cnsp: [1.85, 2.1, 0.95, 1.2], bro6: [0.22, 0.36, 0.36, 0.42], y30: [0.98, 1.06, 0.48, 0.6], qpss: [3.55, 3.7, 3.55, 3.7], capl: [3.45, 3.6, 3.45, 3.6], pelc: [2.9, 3.1, 0.75, 0.9], tev2: [0.7, 0.8, 0.11, 0.16], stl6: [0.45, 0.55, 0.35, 0.4], hrm3: [0.55, 0.66, 0.34, 0.38], jlsp: [1.2, 1.35, 0.62, 0.75] /* Jilin-1 video 1230 × 642 × 2104 mm (Wikipedia) */,
      ssl13: [30, 32, 7.0, 7.6] /* SSL 1300 ~31 m açıklık (KeepTrack/GCAT) */, e3k: [35.5, 38, 7.3, 8.0] /* E3000: 4 × 3,915 m panel, ~36,5 m (ESA) */,
      a21: [25.5, 26.8, 8.0, 9.2] /* A2100 26 m (KeepTrack) */, sb4k: [29.5, 30.8, 6.2, 7.2] /* Spacebus 4000B2 30 m */, b7mp: [43.5, 44.8, 8.5, 9.6] /* 702MP 44 m */,
      // sekizinci tur: Starlink V2 Mini ve DTC 4,1 × 2,7 m gövde, 4,1 × 12,8 m iki kanat (McDowell, FCC Ekim 2022 verisi), açıklık 29 m (GCAT); Qianfan 3 m gövde, tek kanat, 10 m (GCAT); OneWeb (Arrow) 5 m açıklık (GCAT)
      slk2: [28.4, 29.6, 4.1, 4.5], sdtc: [28.4, 29.6, 4.1, 4.5], qian: [9.8, 10.2, 2.0, 2.4], oneweb: [4.8, 5.2, 1.0, 1.3] })) { const [x, , z, , n] = o[k]; assert.ok(x >= s0 && x <= s1, `${k} açıklık ${x}`); assert.ok(z >= l0 && z <= l1, `${k} boy ${z}`); assert.ok(n >= 3, k + ' etiket'); }
    assert.ok(o.oneweb[1] >= 1.7, 'OneWeb gövdesi 1,3 m (GCAT): ' + o.oneweb[1]);
    // dokuzuncu tur: ORBCOMM OG2 ~13 m açıklık, 1 m gövde (KeepTrack SN-100A); Fengyun-2 2,1 m çap, ~4,5 m yükseklik (Gunter); Koreasat 5 tek Spacebus 4000C1 (4 m); Thaicom 4 ve Eutelsat 117 West A SSL 1300, Koreasat 116 (ANASIS-2) Eurostar E3000 (Gunter)
    const w = await p.evaluate(() => { const sz = (k, n) => { const m = buildModel(k, KIND_M[k], 1, n), s = m.userData.bb.getSize(new THREE.Vector3()); disposeTree(m); return [s.x, s.y, s.z].map(v => +v.toFixed(2)); };
      return [sz('og2', ''), sz('fy2', ''), sz('sb4k', 'KOREASAT 5 (MUGUNGWHA 5)'), sz('sb4k', 'KOREASAT 5A'), KIND_M.og2 === KIND_M.com && KIND_M.fy2 === KIND_M.geo,
        ['ORBCOMM FM110', 'ORBCOMM FM9', 'FENGYUN 2H', 'FENGYUN 4B', 'THAICOM 4', 'EUTELSAT 117 WEST A', 'KOREASAT 116', 'KOREASAT 5 (MUGUNGWHA 5)', 'KOREASAT 6'].map(n => fleetKind({ n, cls: 'a', hi: !/ORBCOMM/.test(n), per: /ORBCOMM/.test(n) ? 99 : 86164 })).join()]; });
    assert.ok(w[0][0] >= 12.8 && w[0][0] <= 13.2 && w[0][2] >= .95 && w[0][2] <= 1.45, 'OG2 ' + w[0]); assert.ok(w[1][0] >= 2.05 && w[1][0] <= 2.3 && w[1][2] >= 4.1 && w[1][2] <= 4.6, 'Fengyun-2 ' + w[1]);
    assert.ok(Math.round(w[2][0]) === 30 && w[3][1] - w[2][1] > .8, 'Koreasat 5 C1 (4 m) 5A B2 gövdesinden (5 m) kısa: ' + w[2] + ' / ' + w[3]); assert.deepEqual(w.slice(4), [true, 'og2,orbc,fy2,geo,ssl13,ssl13,e3k,sb4k,st2'], 'yeni ad eşleşmeleri; hesap kütlesi eski tipte');
    // onuncu tur: GEOStar-2 (Star-2.4) 18 m, Star-2.3 5 m boy (Thaicom), GEOStar-2.4E 23 m (Galaxy 30), GEOStar-3 22 m (SES-19) (KeepTrack); Intelsat'lar adla Boeing 702 kütlesinde kalır
    const gs = await p.evaluate(() => { const sz = (k, n) => { const m = buildModel(k, KIND_M[k], 1, n), s = m.userData.bb.getSize(new THREE.Vector3()); disposeTree(m); return [s.x, s.y].map(v => +v.toFixed(2)); }, ob = n => ({ n, cls: 'a', hi: true, per: 86164 });
      return [sz('st2', 'KOREASAT 6'), sz('st2', 'THAICOM 8'), sz('st2', 'SES-19'), sz('st2i', 'GALAXY 30 (G-30)'), sz('st2i', 'GALAXY 33 (G-33)'), KIND_M.st2 === KIND_M.geo && KIND_M.st2i === KIND_M.b702 && massOf(ob('INTELSAT 15 (IS-15)'), false) === KIND_M.b702 && massOf(ob('SES-8'), true) === KIND_M.geo && FLEET_G().flatMap(g => g[1]).includes('st2'),
        ['KOREASAT 6', 'SES-8', 'THAICOM 6', 'AL YAH 3', 'SES-19', 'INTELSAT 15 (IS-15)', 'GALAXY 30 (G-30)', 'GALAXY 33 (G-33)', 'HYLAS 2', 'NIMIQ 4', 'BADR-5', 'EUTELSAT HOTBIRD 13C', 'EUTELSAT 7 WEST A', 'ECHOSTAR 14', 'HISPASAT 30W-5', 'NUSANTARA SATU', 'SES-10', 'KOREASAT 6A', 'INTELSAT 14 (IS-14)', 'USA 324'].map(n => fleetKind(ob(n))).join()]; });
    assert.deepEqual(gs.slice(0, 5).map(x => Math.round(x[0])), [18, 18, 22, 23, 22], 'GEOStar açıklıkları ' + gs.slice(0, 5)); assert.ok(gs[1][1] - gs[0][1] > .5, 'Star-2.3 (5 m) Star-2.4’ten (4,3 m) uzun: ' + gs[1] + ' / ' + gs[0]);
    assert.deepEqual(gs.slice(5), [true, 'st2,st2,st2,st2,st2,st2i,st2i,st2i,gsat,e3k,e3k,e3k,e3k,ssl13,ssl13,ssl13,e3k,sb4k,ssl13i,geo'], 'GEOStar ve kaynaklı gövde eşleşmeleri; hesap kütlesi eski tipte');
    assert.ok(o.ssl13[1] > o.e3k[1] + .8, `SSL 1300 gövdesi (5,6 m) E3000'den (4,5 m) uzun: ${o.ssl13[1]} ${o.e3k[1]}`);
    assert.deepEqual(p.errs, []); },
  'küre: incelemede katalog adı modele ulaşır: aynı tipin ad sürümleri farklı ölçüde (Atlas D / E, GEOStar-2 / GEOStar-3, Inmarsat-5); yakın görünüm havuzu adı ayırır': async b => {
    const p = await page(b, { globe: true });
    const r = await p.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)), at = re => POP.objs.findIndex(o => re.test(o.n));
      for (let k = 0; k < 150 && at(/^SES-19$/) < 0; k++) await w(100);
      const out = {}; for (const [key, re] of [['atD', /^ATLAS D R\/B$/], ['atE', /^ATLAS \d+E R\/B$/], ['s8', /^SES-8$/], ['s19', /^SES-19$/], ['i5', /^INMARSAT 5-F2$/], ['gx5', /^INMARSAT GX5$/]]) {
        const i = at(re); if (i < 0) { out[key] = 'none'; continue; } select({ kind: 'pop', i }); inspStart(); await w(200); // gerçek arayüz yolu: seçim ve yakından inceleme
        const s = G.insp.m.userData.bb.getSize(new THREE.Vector3()); out[key] = [G.insp.kind, +s.x.toFixed(2), +s.z.toFixed(2)]; inspEnd(false); select(null); await w(100); }
      // yakın görünüm havuzu: SES-8 için kurulmuş model SES-19'a verilmez, ikinci SES-8'e verilir; ad sürümü olmayan tipte ad aranmaz
      for (const m of NR.pool.splice(0)) disposeTree(m); // incelemeden dönen modeller havuza girmiş olabilir
      const h8 = { kind: 'pop', i: at(/^SES-8$/) }, m8 = inspModel(h8); NR.pool.push(m8); const o19 = POP.objs[at(/^SES-19$/)], o8 = POP.objs[h8.i];
      out.pool = [nearPoolTake(o19) === null, nearPoolTake(o8) === m8, NR.pool.includes(m8)]; disposeTree(m8);
      const ho = { kind: 'pop', i: at(/^INMARSAT 4-F3$/) }, mg = inspModel(ho); NR.pool.push(mg); out.pool.push(nearPoolTake({ ...POP.objs[ho.i], n: 'INMARSAT 3-F1' }) === mg); disposeTree(mg); return out; });
    // Atlas D 22,0 m, E 20,0 m (GCAT); Star-2.4 18 m, GEOStar-3 22 m (KeepTrack); Inmarsat-5 33,8 m (Airport Technology); GX5 Spacebus 4000 B2 30 m
    assert.deepEqual([r.atD[0], r.atE[0], r.s8[0], r.s19[0], r.i5[0], r.gx5[0]], ['atls', 'atls', 'st2', 'st2', 'b7hg', 'sb4g'], JSON.stringify(r));
    assert.ok(r.atD[2] >= 21.6 && r.atD[2] <= 22.4 && r.atE[2] >= 19.5 && r.atE[2] <= 20.4, 'Atlas D / E boyu incelemede: ' + r.atD + ' / ' + r.atE);
    assert.deepEqual([r.s8[1], r.s19[1], r.i5[1], r.gx5[1]].map(Math.round), [18, 22, 34, 30], 'açıklıklar incelemede: ' + JSON.stringify(r));
    assert.deepEqual(r.pool, [true, true, false, true], 'havuz: ad sürümlü tipte yalnız aynı ad, öteki tiplerde tipe göre');
    assert.deepEqual(p.errs, []); },
  'küre: yakından inceleme durumu nesneler arasında sızmaz; yan yana yazıları, ölçüler ve yelken etiketi doğru (bilgisayar ve telefon)': async b => {
    const p = await page(b, { globe: true, lang: 'en' });
    const r = await p.evaluate(async () => { const o = {}; Object.assign(S.m, { type: 'eo', mass: 150, alt: 720 }); S.sus.prop = 'none'; renderForms(); update(); toggleFull(true); select({ kind: 'mine', i: 0 });
      // ekran okuyucu adları: simge düğmelerin adı var
      o.close = document.querySelector('#glInfo [data-gl="close"]').getAttribute('aria-label'); o.play = document.querySelector('#glPlay').getAttribute('aria-label');
      inspStart(); await __settle(); inspAct('dim'); inspSwap('tele'); await __settle(); inspEnd(true); select({ kind: 'mine', i: 0 }); inspStart(); await __settle();
      // zorlanan model çıkıp girince de seçili görünür; ölçüler yeni incelemede kapalı başlar
      o.again = [G.insp.kind, document.querySelector('#glKind').value, INSP.dim, !!document.querySelector('#glInfo [data-gl="i:dim"][aria-pressed="true"]')];
      inspSwap(''); await __settle(); o.auto = [G.insp.kind, document.querySelector('#glKind').value, MYKIND];
      INSP.spin = true; inspUI(); sideSet('iss'); await __settle(); o.inSide = [INSP.lab, INSP.spin, !!document.querySelector('#glInfo [data-gl="i:dim"]'), document.querySelector('.gl-info .insp label+small').textContent];
      sideSet(''); await __settle(); o.after = [INSP.lab, INSP.spin, !!document.querySelector('#glInfo [data-gl="i:dim"]')]; return o; });
    Object.assign(r, await p.evaluate(async () => { const o = {}; // iki parçada: yazılımla çizimde (CI) tek uzun çağrı protokol süresini aşabilir
      // açılan yelkenin etiketi ve yan yana ölçüsü yelkeni de sayar
      inspAct('sail'); await __settle(); o.sail = [...document.querySelectorAll('.gl-marks button')].map(e => e.textContent).filter(t => /sail/.test(t));
      const s0 = sideMax(G.insp.m), b0 = G.insp.m.userData.bb.getSize(new THREE.Vector3()); o.sailBox = [s0, Math.max(b0.x, b0.y, b0.z), G.insp.m.userData.D.sail.side];
      sideSet('cube'); await __settle(); o.sailSide = document.querySelector('.gl-side .s0').textContent; inspAct('sail'); await __settle(); o.closedSide = document.querySelector('.gl-side .s0').textContent; sideSet(''); inspEnd(true); return o; }));
    assert.equal(r.close, 'Close'); assert.equal(r.play, 'Pause / resume');
    assert.deepEqual(r.again, ['tele', 'tele', false, false]); assert.deepEqual(r.auto, ['eo', '', '']);
    assert.deepEqual(r.inSide.slice(0, 3), [false, false, false]); assert.match(r.inSide[3], /^[A-Z]/); assert.deepEqual(r.after, [true, true, true]);
    assert.ok(r.sail.length === 1 && /^Drag sail \(open\) [\d.]+ m²$/.test(r.sail[0]), r.sail.join('|'));
    assert.ok(r.sailBox[0] >= r.sailBox[2] * .99 && r.sailBox[0] > r.sailBox[1], r.sailBox.join(' ')); assert.notEqual(r.sailSide, r.closedSide);
    assert.deepEqual(p.errs, []); await p.close();
    // telefonda: yan yana yazıları birbirini, yakınlaştırma düğmelerini ve alt çubuğu örtmez; ölçü yazıları da
    const q = await page(b, { globe: true, lang: 'tr', w: 390, h: 844 });
    const t = await q.evaluate(async () => { const R = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom] }, hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1], bars = () => ['.gl-zoom', '.gl-bar'].map(s => R(document.querySelector(s))), out = [];
      toggleFull(true); select({ kind: 'mine', i: 0 }); inspStart(); for (const [k, s] of [['tele', 'cube'], ['iss', 'cube'], ['', 'iss'], ['cube', 'iss']]) { inspSwap(k); sideSet(s); await __settle(); const L3 = [...document.querySelectorAll('.gl-side span')].filter(e => e.style.display !== 'none').map(R);
        for (let i = 0; i < L3.length; i++) { for (let j = i + 1; j < L3.length; j++) if (hit(L3[i], L3[j])) out.push(`${k}/${s}: ${i}-${j}`); for (const z of bars()) if (hit(L3[i], z)) out.push(`${k}/${s}: ${i} bar`) } }
      sideSet(''); inspSwap(''); INSP.dim = true; inspUI(); await __settle(); for (const e of document.querySelectorAll('.gl-dims text')) if (e.parentNode.style.display !== 'none') for (const z of [...bars(), R(document.querySelector('#glInfo'))]) if (hit(R(e), z)) out.push('dim ' + e.textContent);
      return out; });
    assert.deepEqual(t, []); assert.deepEqual(q.errs, []); await q.close(); },
  'küre: Türk uydularının modelleri yayımlanmış ölçülere uyar; Progress ve Block DM düzeltmeleri': async b => {
    const p = await page(b, { globe: true, ready: 'GL.ready' }); // yalnız model kurulur: katalog ve worker beklenmez (yük altında 90 sn'yi aşıyordu)
    const ks = ['tk4a', 'tk6a', 'gok1', 'ple', 'gok2', 'rasa', 'dm', 'kuip', 'prog', 'soyuz'];
    const o = await p.evaluate(ks => Object.fromEntries(ks.map(k => { const m = buildModel(k, KIND_M[k] || 500, 1, ''), s = m.userData.bb.getSize(new THREE.Vector3()); let t = 0;
      const own = q => { for (; q; q = q.parent) if (q.userData.inner) return true; return false; }; // içi gösterilmezken çizilen üçgenler
      m.traverse(x => { if (x.isMesh && !own(x)) t += (x.geometry.index ? x.geometry.index.count : x.geometry.attributes.position.count) / 3; }); disposeTree(m); return [k, [s.x, s.y, s.z, t, m.userData.marks.map(q => q.en)]]; })), ks);
    const rng = (k, i, a, z) => assert.ok(o[k][i] >= a && o[k][i] <= z, `${k} ${'xyz'[i]} ${o[k][i]}`);
    rng('tk4a', 0, 24, 26.5); rng('tk6a', 0, 19.5, 22); // 4B uçtan uca 25,3 m (Spaceflight101); 6A iki ~10 m kanat (Bilim ve Teknik 2024)
    rng('gok1', 0, 2.4, 2.7); rng('gok1', 1, 3.6, 4.3); rng('gok1', 2, 1.5, 1.7); // eoPortal: 4,2 × 2,5 × 1,6 m
    rng('rasa', 0, .7, .9); rng('rasa', 1, .55, 1); rng('dm', 2, 5.2, 6.3); // RASAT 700 × 700 × 554 mm, denge kolu yok; Block DM GCAT 5,6–6,3 m
    assert.ok(o.gok2[4].includes('Fixed solar arrays') && !o.gok2[4].includes('Solar array drive (SADA)'), 'GÖKTÜRK-2 sabit paneller: ' + o.gok2[4]);
    assert.ok(!o.rasa[4].includes('Gravity boom'), 'RASAT denge kolu'); assert.ok(!o.kuip[4].includes('Laser link') && o.kuip[4].includes('Laser link terminal'), 'Kuiper tek lazer etiketi');
    assert.ok(o.prog[4].includes('Cargo module') && o.prog[4].includes('Refuelling module') && !o.prog[4].includes('Descent module'), 'Progress: ' + o.prog[4]);
    assert.ok(o.soyuz[4].includes('Descent module'), 'Soyuz iniş modülü');
    for (const [k, t0] of Object.entries({ tk4a: 126094, tk6a: 102618, gok2: 70380, rasa: 20598 })) assert.ok(o[k][3] <= t0, `${k} ${o[k][3]} üçgen > önceki ${t0}`);
    assert.ok(o.gok1[3] <= o.ple[3] && o.prog[3] <= o.soyuz[3], 'yeni modeller yerine geçtiklerinden ağır değil');
    assert.deepEqual(p.errs, []); },
  'küre: öne çıkan araçların modelleri yayımlanmış ölçülere uyar (Tiangong, Sentinel-1, Chandra, Tianzhou, ICESat-2, Dragon)': async b => {
    const p = await page(b, { globe: true });
    const ks = ['css', 'snt1', 'chan', 'tzho', 'ices', 'envi', 'drgn', 'drgc', 'aqua', 'eos', 'iss'];
    const o = await p.evaluate(ks => Object.fromEntries(ks.map(k => { const m = buildModel(k, KIND_M[k] || 500, 1, ''), s = m.userData.bb.getSize(new THREE.Vector3()); let t = 0;
      const own = q => { for (; q; q = q.parent) if (q.userData.inner) return true; return false; };
      m.traverse(x => { if (x.isMesh && !own(x)) t += (x.geometry.index ? x.geometry.index.count : x.geometry.attributes.position.count) / 3; }); disposeTree(m); return [k, [s.x, s.y, s.z, t, m.userData.marks.map(q => q.en)]]; })), ks);
    const rng = (k, i, a, z) => assert.ok(o[k][i] >= a && o[k][i] <= z, `${k} ${'xyz'[i]} ${o[k][i]}`);
    rng('snt1', 2, 20, 22); rng('snt1', 0, 2.2, 2.8); rng('snt1', 1, 3.8, 4.3); // ESA: 21 m uzun (kanatlar ve 12,3 m SAR uçuş yönünde), 2,5 m geniş, 4 m yüksek
    rng('chan', 0, 19, 20); rng('tzho', 0, 14.5, 15.5); rng('ices', 0, 9.6, 10.4); // Chandra 19,5 m; Tianzhou 14,9 m; ICESat-2 ~10 m
    rng('css', 2, 54, 57); rng('envi', 2, 24, 27); rng('drgn', 0, 3.9, 4.1); rng('drgn', 2, 7.9, 8.3); // Tiangong ~55,6 m; Envisat 26 m; Dragon Ø4 m, 8,1 m
    assert.ok(o.css[4].includes('Tianhe solar wings') && o.css[4].includes('Flexible solar wings'), 'Tiangong: altı kanat');
    assert.ok(['BEAM expandable module', 'Bishop airlock', 'iROSA roll-out solar arrays', 'Cupola'].every(e => o.iss[4].includes(e)), 'ISS: 2026 düzeni (BEAM, Bishop, iROSA)'); rng('iss', 0, 108, 111); // ana kafes ~109 m
    assert.ok(!o.drgc[4].includes('SuperDraco escape engines') && !o.drgc[4].includes('Windows') && o.drgn[4].includes('SuperDraco escape engines'), 'Kargo Dragon: SuperDraco ve pencere yok');
    for (const [k, t0] of Object.entries({ css: 106272, snt1: 65218, chan: 65328, tzho: 53012, ices: 70210, envi: 55886 })) assert.ok(o[k][3] <= t0, `${k} ${o[k][3]} üçgen > önceki ${t0}`);
    rng('aqua', 0, 16.2, 17.2); assert.ok(o.aqua[3] <= o.eos[3], 'Aqua ortak modelden ağır değil'); // eoPortal: açılmış 16,70 m
    assert.ok(o.drgc[3] <= o.drgn[3]); assert.deepEqual(p.errs, []); },
  'küre: harita karoları yakın inceleme ve uzaklaşma turlarında sınırı aşmaz, bellek sınırlı kalır': async b => {
    const p = await page(b, { globe: true, lang: 'en', w: 390, h: 844 });
    const r = await p.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)), frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      // karo sunucuları testte kapalı: her karo küçük bir görüntüyle hemen gelir (dokular da sayılsın)
      TL.esri = false; TL.ld = { load: (u, ok) => { createImageBitmap(new ImageData(8, 8)).then(ok) } };
      toggleFull(true); const out = [], mem = () => { while (NR.pool.length) disposeTree(NR.pool.pop()); /* yakın model havuzu ayrı, 6 modelle sınırlı bir önbellek: sayımı bozmasın */ const m = G.renderer.info.memory; let t = 0, h = 0; for (const n of TL.node.values()) { if (n.mesh) h++; for (const k of ['d', 'n']) if (n[k]?.t) t++ } return [TL.node.size, t, m.geometries, m.textures, h, NR.list.length] };
      const I = ['ISS', 'HST', 'TIANGONG', 'NOAA', 'STARLINK', 'IRIDIUM', 'SENTINEL', 'LANDSAT'].map(s => POP.objs.findIndex(o => o.n.startsWith(s))).filter(i => i >= 0); if (I.length < 4) return { I };
      // yük altında kare çizimi saniyelerce durabilir: kamera henüz uzaklaşmamışsa incelenen model yakın görünümde (NR.list) kalır ve geometrisi sayılırdı (+54, +43). Uçuş bitip model bırakılana dek beklenir
      for (let c = 0; c < 14; c++) { select(c % 2 ? { kind: 'pop', i: I[c % I.length] } : { kind: 'mine', i: 0 }); inspStart(); await w(900); CLK.t += 9e5; G.camera.position.multiplyScalar(1.0004); await w(500); inspEnd(false); select(null); homeView(); await w(1600); for (let k = 0; k < 150 && (G.fly || NR.list.length); k++) await w(100); await frame(); out.push(mem()) }
      // hızlandırılmış zamanda uydu takip edilirken yer altta hızla akar: düğüm sayısı yine sınırda kalır
      select({ kind: 'mine', i: 0 }); followSel(); CLK.warp = 1000; CLK.play = true; const run = []; for (let i = 0; i < 12; i++) { await w(1000); run.push(TL.node.size) } CLK.warp = 1;
      const mt = new Set(); for (const v of Object.values(MDL)) if (v?.isTexture) mt.add(v); for (const q of Object.values(MDL.mat)) for (const k in q) if (q[k]?.isTexture) mt.add(q[k]);
      return { out, run, max: TL.max, mdlTex: mt.size }; });
    assert.ok(!r.I, 'catalogue objects ' + JSON.stringify(r.I));
    const [n, t, g, x] = r.out.at(-1), peak = Math.max(...r.out.map(o => o[0]));
    assert.ok(peak <= 900, 'tile nodes ' + r.out.map(o => o[0]).join(',')); assert.ok(Math.max(...r.run) <= 1000, 'tile nodes while following ' + r.run.join(',')); assert.ok(t <= r.max, 'tile textures ' + t);
    // karo dışı bellek tur sayısıyla büyümez. Karo sayısı ölçüm anına göre çok değişir (yavaş makinede karolar geç gelir ve geç budanır), bu yüzden
    // karo ağları ve dokuları sayımdan düşülür: kalan geometri sabittir (ilk çizimde bir kez yüklenen ortak kaynaklar için 2 pay),
    // kalan doku en çok model malzemelerinin dokuları kadar artar (bir malzeme ilk kullanıldığında bir kez yüklenir)
    const D = JSON.stringify(r.out), gr = r.out.map(o => o[2] - o[4]), xr = r.out.map(o => o[3] - o[1]);
    assert.ok(Math.max(...gr) <= gr[0] + 2, 'geometries without tiles ' + gr.join(',') + ' ' + D); assert.ok(r.out.every(o => o[2] <= gr[0] + 2 + o[0]), 'geometries above tiles ' + D);
    assert.ok(Math.max(...xr) <= xr[0] + r.mdlTex, 'textures without tiles ' + xr.join(',') + ' (+' + r.mdlTex + ') ' + D); assert.ok(r.out.every(o => o[5] === 0), 'near models at home ' + D);
    assert.deepEqual(p.errs, []); await p.close(); },
  'telefonda (390 px) de, fi ve tr: sayfa yana taşmaz, yan yana yazısında uzun ad kesilmez': async b => {
    const p = await page(b, { globe: true, lang: 'de', w: 390, h: 844 });
    const r = await p.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)), bad = [];
      for (const lang of ['de', 'fi', 'tr']) { if (S.lang !== lang) { await setLang(lang); for (let k = 0; k < 50 && S.lang !== lang; k++) await w(50) }
        // her adım, açılır bölümler açık: belge ekrandan geniş olmamalı (yatay kaydırma çıkmasın)
        for (const t of ['mission', 'engineering', 'sustainability', 'compliance', 'finance', 'risk', 'plan', 'results', 'compare']) { showTab(t); document.querySelectorAll('details').forEach(d => d.open = true); await w(250);
          const o = document.documentElement.scrollWidth - innerWidth; if (o > 0) bad.push(lang + ' ' + t + ' +' + o + 'px') }
        // yan yana: uzun ad satır kırar, kesilmez
        let i = -1; for (let k = 0; k < 100 && i < 0; k++) { i = POP.objs.findIndex(o => /^TURKSAT 6A/.test(o.n)); if (i < 0) await w(100) } if (i < 0) { bad.push('no TURKSAT 6A'); break }
        select({ kind: 'pop', i }); inspStart(); sideSet('iss'); await w(300);
        for (const e of document.querySelectorAll('.gl-side b')) if (e.scrollWidth > e.clientWidth + 1) bad.push(lang + ' side label cut: ' + e.textContent);
        const o = document.documentElement.scrollWidth - innerWidth; if (o > 0) bad.push(lang + ' globe +' + o + 'px'); inspEnd(); select(null); toggleFull(false) }
      return bad; });
    assert.deepEqual(r, []); assert.deepEqual(p.errs, []); await p.close(); },
  'küre: incelemede uzun model adları Model ve Yanına koy kutularında kesilmeden okunur (telefon ve masaüstü, tr, de, fi)': async b => {
    // tek sayfa: dil ve ekran boyutu sayfa içinde değişir (yavaş makinede dört sayfa açmak zaman aşımına uğrar)
    const bad = [], p = await page(b, { globe: true, lang: 'tr', w: 390, h: 844 });
    for (const [lang, w, h] of [['tr', 390, 844], ['de', 390, 844], ['fi', 390, 844], ['de', 1280, 760]]) {
      if (w !== p.viewport().width) { await p.setViewport({ width: w, height: h }); await new Promise(r => setTimeout(r, 600)); }
      const r = await p.evaluate(async lang => { const w = ms => new Promise(r => setTimeout(r, ms)), at = () => POP.objs.findIndex(o => /^TURKSAT 6A/.test(o.n)); let i = at(); for (let k = 0; k < 100 && i < 0; k++) { await w(100); i = at() } if (i < 0) return 'no TURKSAT 6A ' + POP.objs.length;
        if (S.lang !== lang) { await setLang(lang); for (let k = 0; k < 50 && S.lang !== lang; k++) await w(50) }
        select({ kind: 'pop', i }); inspStart(); await w(300);
        // ekranda görünen yazı seçili adın tamamı olmalı: görünür kutu ya seçim kutusunun kendisidir ya da onun yerine yazılan ad
        const shown = id => { const s = document.getElementById(id), t = s.selectedOptions[0].text, cs = getComputedStyle(s);
          if (cs.opacity !== '0' && cs.visibility !== 'hidden') { const g = document.createElement('canvas').getContext('2d'); g.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily; const room = s.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 16; return g.measureText(t).width <= room ? '' : id + ' cut: ' + t; }
          const v = s.previousElementSibling, r = v.getBoundingClientRect(), q = s.getBoundingClientRect();
          if (v.textContent !== t) return id + ' shows "' + v.textContent + '" not "' + t + '"';
          if (v.scrollWidth > v.clientWidth || v.scrollHeight > v.clientHeight + 1) return id + ' overflows: ' + t;
          if (Math.abs(r.left - q.left) > 1 || Math.abs(r.top - q.top) > 1 || Math.abs(r.width - q.width) > 1 || Math.abs(r.height - q.height) > 1) return id + ': the select does not cover its name';
          return s.title === t ? '' : id + ' title'; };
        const long = id => [...document.getElementById(id).options].sort((a, b) => b.text.length - a.text.length)[0].value, out = [];
        const k = long('glKind'); inspSwap(k); await w(100); out.push(shown('glKind'));
        const s = document.getElementById('glSide'); s.value = long('glSide'); s.dispatchEvent(new Event('change')); await w(100); out.push(shown('glSide'), shown('glKind'));
        inspEnd(); select(null); return out.filter(Boolean).join('; '); }, lang);
      if (r) bad.push(lang + ' ' + w + ': ' + r);
    }
    assert.deepEqual(bad, []); assert.deepEqual(p.errs, []); await p.close(); },
  'küre: uydunun gözünden bakışta ekrandaki her karo hedef ayrıntıda netleşir, budama görüneni atmaz': async b => {
    const p = await page(b, { globe: true, lang: 'en', w: 390, h: 844 });
    const r = await p.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms));
      // karo sunucuları testte kapalı: her karo küçük bir görüntüyle hemen gelir. Telefon boyutu: doku sınırı en dar olan (TL.max 60)
      TL.esri = false; TL.ld = { load: (u, ok) => { createImageBitmap(new ImageData(8, 8)).then(ok) } };
      const T = CLK.t, i = POP.objs.findIndex(o => o.n.startsWith('STARLINK')); if (i < 0) return { i }; CLK.live = false; CLK.warp = 0;
      // uydu İstanbul'un 477 km üstüne konur, "Dümdüz aşağı" bakılır, görüş 59 km genişliğe daraltılır (README görüntüsündeki bakış)
      window.modelPose = o => { CLK.t = T; const l = 28.99 * D2R + gmstAt(T), a = 41.04 * D2R, R = (RE + 477) * KM; o.position.set(Math.cos(a) * Math.cos(l) * R, Math.sin(a) * R, -Math.cos(a) * Math.sin(l) * R);
        const Y = o.position.clone().normalize(), Z = new THREE.Vector3(0, 1, 0).addScaledVector(Y, -Y.y).normalize(), X = new THREE.Vector3().crossVectors(Y, Z); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); return true };
      eyeStart({ kind: 'pop', i }); await w(1500); G.eye.fov = 4.2;
      const best = n => { for (let a = n; a; a = a.up ? TL.node.get(a.up) : null) if (a.d?.st === 2) return a; return null },
        state = () => { const v = TL.vis || []; return { leaves: v.length, z: [...new Set(v.map(n => n.z))], blur: v.filter(n => n.d?.st !== 2 && n.d?.st !== 4).map(n => n.z + '>' + (best(n)?.z ?? -1)), busy: TL.busy[0] + TL.busy[1], ready: TL.ready.length } };
      let s, q = ''; for (let k = 0; k < 120; k++) { await w(250); s = state(); const j = JSON.stringify(s); if (Math.abs(G.camera.fov - G.eye.fov) < .01 && s.leaves && !s.blur.length && !s.busy && !s.ready && j === q) break; q = j } // iki ölçüm üst üste aynı ve tamamsa oturmuştur
      // budama her 30 karede bir kendiliğinden çalışır; burada ayrıca zorlanır ve sonuç yeniden ölçülür
      const lost = []; for (let k = 0; k < 5; k++) { const v = [...(TL.vis || [])]; tilesTrim(); for (const n of v) if (TL.node.get(tileKey(n.z, n.x, n.y)) !== n) lost.push(n.z + '/' + n.x + '/' + n.y); await w(200) } const after = state(), tex = [...TL.node.values()].reduce((c, n) => c + (n.d?.st === 2) + (n.n?.st === 2), 0);
      eyeEnd(); return { s, after, lost, tex, max: TL.max }; });
    assert.ok(!('i' in r), 'Starlink in catalogue'); const D = JSON.stringify(r);
    assert.ok(r.s.leaves >= 4 && Math.min(...r.s.z) >= 10, 'leaves at target zoom ' + D);
    assert.deepEqual(r.s.blur, [], 'every on-screen tile sharp after settling ' + D); assert.deepEqual(r.lost, [], 'trim keeps on-screen tiles ' + D); assert.deepEqual(r.after.blur, [], 'still sharp after trimming ' + D);
    assert.equal(r.after.leaves, r.s.leaves, D); assert.ok(r.tex <= r.max, 'tile textures within cap ' + D);
    assert.deepEqual(p.errs, []); await p.close(); },
  'küre: yakın model incelemeye yeniden kurulmadan geçer, bellek sızmaz, gölgelendiriciler önceden derlenir': async b => {
    const p = await page(b, { globe: true, lang: 'en', w: 390, h: 844 });
    // yük altında veri ve dokular geç gelir: katalog küreye geçmeden yakın modeller kurulursa yeni liste onları atar; geç gelen doku ve nokta katmanı bellek sayımını değiştirir
    await p.waitForNetworkIdle({ idleTime: 500, timeout: TSLOW * 60000 });
    await p.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)), o = {}, frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      // gölgelendiriciler boşta derlenir: ilk yaklaşmada model malzemeleri için yeni program pek kalmaz
      if (!MDL) mdlInit(); mdlWarm(); await MDL.warmP; await frame(); toggleFull(true); o.texUp = mdlTex().filter(t => !G.renderer.properties.get(t).__webglTexture).length; /* model dokuları da önceden yüklenir: sonradan gelen bir model doku sayımını değiştirmez */ const p0 = G.renderer.info.programs.length;
      const built = [], same = k => built.filter(x => x === k).length; const ob = window.buildModel; window.buildModel = (...a) => { built.push(JSON.stringify(a)); return ob(...a) };
      select({ kind: 'mine', i: 0 }); followSel(); for (let i = 0; i < 60 && !NR.list.some(e => e.h.kind === 'mine'); i++) await w(100);
      const nm = NR.list.find(e => e.h.kind === 'mine')?.m; await frame(); o.newPrograms = G.renderer.info.programs.length - p0;
      // yaklaşmada kurulan model incelemede aynen kullanılır, çıkınca yaklaşma görünümüne geri verilir
      const ik = nm.userData.ik, b0 = same(ik); inspStart(); o.same = G.insp.m === nm; o.builtOnEnter = same(ik) - b0; inspRay(true); const sail = G.insp.m.userData.sail; inspEnd(true);
      o.back = NR.list.some(e => e.m === nm); let ghost = 0, inner = 0; nm.traverse(q => { if (q.userData.m0) ghost++; if (q.userData.inner && q.visible) inner++ }); o.clean = [ghost, inner, !!sail?.visible];
      await w(800); o.builtOnLeave = same(ik) - b0; // başka yakın nesnelerin modelleri kurulabilir; aynısı kurulmaz
      // zorlanmış tipte katalog modeli geri verilmez, atılır
      const i = POP.objs.findIndex(q => /^ISS \(ZARYA/.test(q.n)); select({ kind: 'pop', i }); inspStart(); inspSwap('cube'); const cm = G.insp.m; inspEnd(true); o.forcedKept = NR.list.some(e => e.m === cm) || NR.pool.includes(cm);
      window.buildModel = ob; window.__M = { o, frame, w };
      return o; });
    // üç parçada: yazılımla çizimde (CI) tek uzun çağrı 120 sn protokol süresini aşıyordu
    await p.evaluate(() => { const { o, frame } = __M;
      // sızıntı: modeller atılınca geometri ve doku sayısı başlangıca döner (harita karoları ayrı, sınırlı bir önbellektir)
      const mem = async () => { inspEnd(false); select(null); G.follow = G.fly = null; G.controls.target.set(0, 0, 0); const sd = G.earthMat.uniforms.sun.value.clone().normalize(); for (const d of [12, 18, 30, 50]) { G.camera.position.copy(sd).multiplyScalar(-d); if (!nearScan().length) break } nearClear(); while (NR.pool.length) disposeTree(NR.pool.pop()); await frame(); o.near = (o.near || 0) + NR.list.length; const fc = []; G.scene.traverse(q => { if (q.frustumCulled) { fc.push(q); q.frustumCulled = false } }); G.renderer.render(G.scene, G.camera); fc.forEach(q => q.frustumCulled = true); /* görüş dışındaki nesneler de (Ay gibi) bir kez çizilir: ilk çizimde yüklenen ağ ve doku iki sayımda da yer alır */ /* kamera Güneş’in karşısında, yakınında nesne olmayan bir yerde: yakın model kalmaz, Güneş görüntüsü her ölçümde çizilir (ilk çizimde bir kez yüklenen ortak kaynaklar sayımı bozmaz) */ let t = 0, x = 0; for (const n of TL.node.values()) { if (n.mesh) t++; for (const k of ['d', 'n']) if (n[k]?.t) x++ } const m = G.renderer.info.memory; return [m.geometries - t, m.textures - x] };
      const K = ['iss', 'css', 'tk4a', 'tele', 'eo', 'cube', 'sput', 'jwst'], cycle = async () => { select({ kind: 'mine', i: 0 }); inspStart(); for (const k of K) { inspSwap(k); if (k === 'tele') { inspRay(true); sideSet('iss') } await frame() } sideSet(''); inspSwap(''); inspEnd(true); await frame() };
      // Dünyanın su ve kabartma haritası, Ay ve bulut dokuları CDN'den sonradan gelir (o zamana dek 2 piksellik yer tutucu durur); yük altında ağ boşaldıktan sonra da yerine konabilir. İlk ölçümden önce beklenir: geç gelen doku sızıntı sayılmasın
      const ph = () => { const L = []; G.scene.traverse(q => { for (const m of [].concat(q.material || [])) for (const v of [...Object.values(m), ...Object.values(m.uniforms || {}).map(x => x?.value)]) if (v?.isTexture && v.image && v.image.width <= 2 && !v.userData?.fixed) L.push(q.name || q.type) }); return L };
      Object.assign(__M, { mem, cycle, ph }); });
    await p.evaluate(async () => { const { o, w, mem, cycle, ph } = __M, t0 = performance.now(); for (let k = 0; k < 300 && ph().length; k++) await w(100); o.wait = [Math.round(performance.now() - t0), ph()];
      await cycle(); let m0 = await mem(); for (let k = 0; k < 10; k++) { await w(1000); const m = await mem(); if (String(m) === String(m0)) break; m0 = m } /* bulut gibi başta boş (null) olan dokular da geç gelebilir: sayım iki ölçüm üst üste aynı olunca başlar */ o.m0 = m0 });
    for (let n = 0; n < 4; n++) await p.evaluate(() => __M.cycle());
    const r = await p.evaluate(async () => { const { o, mem } = __M; o.mem = [o.m0, await mem()]; return o; });
    assert.ok(r.newPrograms <= 4, 'new programs ' + r.newPrograms); assert.equal(r.same, true); assert.equal(r.builtOnEnter, 0); assert.equal(r.back, true); assert.deepEqual(r.clean, [0, 0, false]); assert.equal(r.builtOnLeave, 0);
    assert.equal(r.texUp, 0, "model textures not uploaded"); assert.equal(r.forcedKept, false); assert.equal(r.near, 0); assert.deepEqual(r.mem[1], r.mem[0]);
    const c = await p.evaluate(() => { const a = cbox(1, .5, .3, .05), b = cbox(1, .5, .3, .05), z = cbox0(1, .5, .3, .05); a.translate(1, 0, 0); return [a !== b, b.attributes.position.array.join() === z.attributes.position.array.join(), JSON.stringify(b.groups) === JSON.stringify(z.groups)] });
    assert.deepEqual(c, [true, true, true]); assert.deepEqual(p.errs, []); await p.close(); },
  'küre: uç tasarımlarda sizin uydunuzun modeli bozulmaz (NaN yok, ölçüler makul, kamera sığdırır)': async b => {
    const p = await page(b, { globe: true, lang: 'en' });
    // üç parçada: yavaş makinede tek uzun çağrı protokol süresini aşıyordu
    await p.evaluate(async () => {
      const bad = [], seen = {}, s0 = clone(S), D = []; let gw = 0;
      for (const mass of [0.01, 1.2, 2.5, 4.5, 9, 20, 30, 150, 2500, 5e4]) for (const [power, prop, txg, point] of [[0, 'none', 0, 'coarse'], [150, 'elec', 6, 'std'], [2e4, 'chem', 45, 'fine'], [40, 'green', 30, 'std']]) D.push({ mass, power, prop, txg, point });
      for (const [type, day, count] of [['eo', false, 1], ['internet', true, 200], ['internet', true, 6], ['servicing', true, 2], ['tourism', true, 1]]) for (const mass of [3, 400]) for (const txg of [6, 20]) D.push({ mass, power: 300, prop: 'chem', txg, point: 'std', type, day, count });
      const chk = (m, tag) => { const u = m.userData; let n = 0; m.traverse(o => { if (!o.isMesh) return; const a = o.geometry.attributes.position.array; for (let i = 0; i < a.length; i++) if (!isFinite(a[i])) { n++; break; } for (const v of [o.position.x, o.position.y, o.position.z, o.scale.x, o.scale.y, o.scale.z]) if (!isFinite(v)) n++; });
        const sz = u.bb.getSize(new THREE.Vector3()), mn = Math.min(sz.x, sz.y, sz.z), mx = Math.max(sz.x, sz.y, sz.z);
        if (n) bad.push(tag + ' NaN ' + n); if (!(mx < 400 && mx > .05 && mn > .005)) bad.push(tag + ' size ' + [sz.x, sz.y, sz.z].map(v => v.toFixed(3)));
        if (!(u.pts.length > 30) || u.pts.some(v => !isFinite(v))) bad.push(tag + ' pts');
        const t = u.marks.map(k => L(k.tr, k.en) + ' ' + (k.q?.() ?? '')).join('|') + ourWarn(u.D, u.kind).join('|') + kindTxt(u) + dimTxt(u); if (/undefined|NaN|Infinity|null|\[object/.test(t)) bad.push(tag + ' text ' + t.slice(0, 200)); };
      for (const d of D) { S.m.mass = d.mass; S.m.type = d.type || 'eo'; S.m.count = d.count || 12; S.m.crewed = d.type === 'tourism'; S.img.day = d.day ?? true; Object.assign(S.eng, { power: d.power, txg: d.txg, point: d.point }); S.sus.prop = d.prop; renderForms(); update();
        const tag = JSON.stringify(d), k = ourKind(LAST), m = buildModel(k, LAST.mass, 7, S.m.name, ourSpec()), mk = m.userData.marks.map(q => q.en); seen[k] = 1; chk(m, k + ' ' + tag);
        /* yalnız manyetik yönelimde yıldız izleyici, itkisizde itici çizilmez */ if (d.point === 'coarse' && mk.includes('Star tracker')) bad.push(k + ' yıldız izleyici ' + tag); if (d.prop === 'none' && mk.some(e => /thruster/i.test(e))) bad.push(k + ' itici ' + tag); const hz = m.userData.D?.antD < .12; if (mk.includes(hz ? 'Gateway dishes' : 'Gateway horn antennas')) bad.push(k + ' ağ geçidi adı ' + tag); if (k === 'flat' && hz) gw = 1;
          /* panel hücre alanı güç bütçesindeki alana eşit; itici türü ve görev yükü tasarımla uyumlu */ const D0 = m.userData.D; let pa = 0; m.traverse(q => { const r = q.userData.brk; if (r?.t === 'panel' && r.mk?.[2] === 'cell') pa += r.w * r.d }); if (D0?.A > 0 && Math.abs(pa / D0.A - 1) > .02) bad.push(k + ' panel alanı ' + pa.toFixed(3) + '/' + D0.A.toFixed(3) + ' ' + tag);
          const th = { elec: /Electric|Micro electric/, chem: /^(Chemical thruster|Reboost engines)$/, green: /^(Green-propellant thruster|Reboost engines)$/ }[d.prop]; if (th && !mk.some(e => th.test(e))) bad.push(k + ' itici türü ' + tag); if (d.prop === 'green' && mk.includes('Chemical thruster')) bad.push(k + ' yeşil yakıt ' + tag);
          const py = k === 'mod' || k === 'srv' ? null : (d.type || 'eo') === 'internet' ? /reflector|phased array|patch/i : d.day === false ? /radar/i : /Telescope|Camera lens/; if (py && !mk.some(e => py.test(e))) bad.push(k + ' görev yükü ' + tag); disposeTree(m); }
      window.__T = { bad, seen, s0, gw, chk }; });
    const kinds = await p.evaluate(() => Object.keys(MODEL_BUILD));
    // her tür iki uç tasarımla zorlanır; tasarım (S → LAST) tür başına değil, parça başına bir kez hesaplanır: eskiden 480 kez yeniden hesaplanıyordu (sınamanın en uzun kısmı)
    for (let i = 0; i < kinds.length; i += 40) await p.evaluate(ks => { for (const mass of [0.5, 4e4]) { S.m.mass = mass; S.eng.power = 5e3; renderForms(); update(); const sp = ourSpec(); for (const k of ks) { const m = buildModel(k, LAST.mass, 7, 'X', sp); __T.chk(m, 'forced ' + k + ' ' + mass); disposeTree(m); } } }, kinds.slice(i, i + 40));
    const o = await p.evaluate(async () => { const { bad, seen, s0, gw } = __T;
      const cat = buildModel('cube', 4.7, 7, '', {}), catOk = [cat.userData.cu?.u, cat.userData.marks.some(k => /thruster|sail/i.test(k.en))]; disposeTree(cat); // katalogdaki küp uydu: itki bilinmiyor, itici çizilmez
      S.m.mass = 4.5; S.eng.power = 20; S.m.type = 'eo'; S.m.crewed = false; renderForms(); update(); select({ kind: 'mine', i: 0 }); inspStart(); await __settle(); /* yük altında kamera uçuşu uzun sürebilir */ const cu = G.insp.m.userData.cu, sm = document.querySelector('.gl-info .insp small').textContent;
        const v = new THREE.Vector3(), W = G.wrap.clientWidth, H = G.wrap.clientHeight, P = G.insp.m.userData.pts; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; G.insp.m.updateMatrixWorld(true); for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(G.insp.m.matrixWorld).project(G.camera); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
      inspEnd(true); Object.assign(S, s0); renderForms(); update(); return { bad, seen: Object.keys(seen).sort(), cu, sm, catOk, gw, fr: [x0, x1, y0, y1] }; });
    assert.deepEqual(o.bad, []); assert.deepEqual(o.seen, ['com', 'cube', 'eo', 'flat', 'mod', 'sar', 'srv']); assert.deepEqual(o.cu, { u: 3, X: .1, Y: .1, Z: .3405 }); assert.match(o.sm, /^3U CubeSat \(10 × 10 × 34 cm\) · /); assert.deepEqual(o.catOk, [3, false]); assert.equal(o.gw, 1, 'düşük kazançlı düz uydu denendi');
    assert.ok(o.fr[0] > -1 && o.fr[1] < 1 && o.fr[2] > -1 && o.fr[3] < 1 && o.fr[1] - o.fr[0] > .5, 'kamera modeli ekrana sığdırır: ' + o.fr); assert.deepEqual(p.errs, []); },
  'küre: Dünya ışığı: gece yüzü karanlık, gün batımı kuşağı dar, kenardaki hava mavi, denizde güneş parıltısı, gece çizgiler sönük; Ay ve yıldızlar': async b => {
    const p = await page(b, { globe: true }); await p.waitForFunction(() => { const u = G.earthMat.uniforms; return u.hasNight.value === 1 && u.dayT.value.image?.width > 1000 && !u.dayT.value.userData.fallback && u.relief.value === 1 && u.waterT.value.image?.width > 2 && SPC.moon.material.uniforms.has.value === 1 && G.ice.filter(t => t?.image?.width > 2).length === 4 && G.snow.filter(t => t?.image?.width > 2).length === 4 && u.dGain.value.image?.width > 2 }, { timeout: TSLOW * 90000 }); // çevrimdışı yedek doku da 2048 genişliktedir: yük altında Blue Marble gelmeden ölçülürse her parlaklık 4–8 kat çıkıyordu
    const o = await p.evaluate(() => { Object.assign(LAY, { a: false, h: false, p: false, d: false, mine: false, st: false, coast: false, cloud: false, aur: false }); applyLayers(); select(null); G.follow = G.fly = null; CLK.play = false;
      const g = G.renderer.getContext(), V = THREE.Vector3, s = G.earthMat.uniforms.sun.value.clone().normalize(), x = new V().crossVectors(new V(0, 1, 0), s).normalize(), z = new V().crossVectors(s, x), R = RE * KM, D = 24;
      // kamera Dünya'ya bakar, kare çizilir ve hemen okunur; ekranda bir dünya noktasının çevresindeki 5×5 pikselin sRGB parlaklığı
      const shot = c => { G.controls.target.set(0, 0, 0); G.camera.position.copy(c); G.camera.lookAt(0, 0, 0); G.camera.updateMatrixWorld(); G.renderer.render(G.scene, G.camera); const W = g.drawingBufferWidth, H = g.drawingBufferHeight, px = new Uint8Array(W * H * 4); g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, px); return { W, H, px } };
      const at = (f, q) => { const n = q.clone().project(G.camera), X = Math.round((n.x + 1) / 2 * f.W), Y = Math.round((n.y + 1) / 2 * f.H); let c = [0, 0, 0]; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const k = ((Y + j) * f.W + X + i) * 4; for (let m = 0; m < 3; m++) c[m] += f.px[k + m] / 255 / 25 } return c }, lum = c => .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
      const band = (f, d, n = 15) => { let a = 0; for (let i = 0; i < n; i++) { const t = (i / (n - 1) - .5) * 1.2; a += lum(at(f, x.clone().multiplyScalar(Math.sqrt(1 - d * d) * Math.cos(t)).addScaledVector(z, Math.sqrt(1 - d * d) * Math.sin(t)).addScaledVector(s, d).multiplyScalar(R))) } return a / n }; // Güneş yüksekliği sinüsü d olan çizgi boyunca ortalama
      const day = shot(s.clone().multiplyScalar(D)), r = R / Math.sqrt(D * D - R * R) / Math.tan(G.camera.fov * D2R / 2) * day.H / 2, rim = [0, 0, 0]; // diskin kenarından 2 piksel dışarısı: hava kuşağı
      for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * Math.PI, X = Math.round(day.W / 2 + Math.cos(a) * (r + 2)), Y = Math.round(day.H / 2 + Math.sin(a) * (r + 2)), k = (Y * day.W + X) * 4; for (let m = 0; m < 3; m++) rim[m] += day.px[k + m] / 255 / 24 }
      const noon = lum(at(day, s.clone().multiplyScalar(R))), night = shot(s.clone().multiplyScalar(-D)), dark = band(night, -.6, 25), U = G.earthMat.uniforms.sun.value;
      // aynı yer, Güneş farklı yükseklikte: ekranın ortasındaki 61×61 pikselin ortalama parlaklığı (yerin rengi her ölçümde aynıdır)
      const b = d => { U.copy(x).multiplyScalar(d).addScaledVector(s, Math.sqrt(1 - d * d)); const f = shot(x.clone().multiplyScalar(D)); let a = 0; for (let j = -30; j <= 30; j++) for (let i = -30; i <= 30; i++) { const k = ((Math.round(f.H / 2) + j) * f.W + Math.round(f.W / 2) + i) * 4; a += lum([f.px[k] / 255, f.px[k + 1] / 255, f.px[k + 2] / 255]) } return a / 3721 };
      const t = [b(.5), b(.15), b(.03), b(-.05), b(-.15)];
      // güneş parıltısı: Güneş tepedeyken, onun yönünden bakınca yansıma noktası diskin ortasıdır. Açık deniz (Pasifik 150° B, ekvator), 25° doğusu ve orman (Amazon)
      G.earth.updateMatrixWorld(); const ll = (lo, la) => { const a = (lo + 180) * D2R, q = (90 - la) * D2R; return new V(-Math.cos(a) * Math.sin(q), Math.cos(q), Math.sin(a) * Math.sin(q)).transformDirection(G.earth.matrixWorld) };
      const spec = (lo, la) => { const n = ll(lo, la); U.copy(n); const f = shot(n.clone().multiplyScalar(D)); return [at(f, n.clone().multiplyScalar(R)), at(f, ll(lo + 25, la).multiplyScalar(R))] };
      const [sea, seaOff] = spec(-150, 0), [land] = spec(-62, -4), q = ll(-150, 0); U.copy(q).negate(); const seaNight = at(shot(q.clone().multiplyScalar(D)), q.clone().multiplyScalar(R)); U.copy(s);
      // Ay, Dünya'nın yakınından dar açıyla: aydınlık yarısı Güneş'e bakar; dolunay gri (Dünya'daki koyu kara kadar, çölden sönük); hilalin gece yüzünde sönük Dünya ışığı; tam gölgede koyu kızıl
      const M = SPC.moon.position.clone(), mh = M.clone().normalize(), mr = 1737.4 * KM, sd = new V().crossVectors(mh, new V(0, 1, 0)).normalize(), fov = G.camera.fov;
      const moon = (u, p) => { U.copy(u).normalize(); G.camera.fov = 1.2; G.camera.updateProjectionMatrix(); G.camera.position.copy(mh).multiplyScalar(R * 1.6); G.camera.lookAt(M); G.camera.updateMatrixWorld(); G.renderer.render(G.scene, G.camera); const W = g.drawingBufferWidth, H = g.drawingBufferHeight, px = new Uint8Array(W * H * 4); g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, px); return p.map(k => at({ W, H, px }, M.clone().addScaledVector(sd, k * mr))) };
      const [mLit, mDark] = moon(sd, [.5, -.5]), [mFull] = moon(mh.clone().negate().addScaledVector(sd, .18), [0]), [mShine, mHorn] = moon(mh.clone().addScaledVector(sd, .5), [-.5, .93]), [mEcl] = moon(mh.clone().negate(), [0]);
      G.camera.fov = fov; G.camera.updateProjectionMatrix(); U.copy(s);
      // yıldızlar ve Samanyolu Dünya'nın önüne düşmez; güneşli Dünya ekranı doldurunca kısılır (pozlama), gece yüzünde ve uzaktan tam parlaklıktadır
      const sky = on => { SPC.stars.visible = SPC.milky.visible = on; return shot(s.clone().multiplyScalar(D)).px }, s0 = sky(false), s1 = sky(true); let over = 0; for (let j = -r + 3; j <= r - 3; j++) for (let i = -r + 3; i <= r - 3; i++) { if (i * i + j * j > (r - 3) ** 2) continue; const k = ((Math.round(day.H / 2) + j) * day.W + Math.round(day.W / 2) + i) * 4; if (s0[k] !== s1[k] || s0[k + 1] !== s1[k + 1] || s0[k + 2] !== s1[k + 2]) over++ }
      const ex = c => { G.camera.position.copy(c); G.camera.lookAt(0, 0, 0); G.camera.updateMatrixWorld(); for (let i = 0; i < 60; i++) spaceFrame(performance.now(), s); return SPC.ex }, exp = [ex(s.clone().multiplyScalar(D)), ex(s.clone().multiplyScalar(-D)), ex(s.clone().multiplyScalar(150))];
      // kıyı ve sınır çizgileri: açıp kapatınca değişen piksellerin ortalama farkı, gündüz ve gece yüzünde
      const lines = on => { LAY.coast = LAY.bord = on; applyLayers(); SPC.bord.visible = on }, diff = c => { lines(false); const a = shot(c).px; lines(true); const f = shot(c).px; let d = 0, n = 0; for (let i = 0; i < a.length; i += 4) { const e = Math.abs(f[i] - a[i]) + Math.abs(f[i + 1] - a[i + 1]) + Math.abs(f[i + 2] - a[i + 2]); if (e > 3) { d += e; n++ } } return [d / n / 765, n] };
      const lDay = diff(s.clone().multiplyScalar(D)), lNight = diff(s.clone().multiplyScalar(-D)); lines(false); const off = G.coast.visible || SPC.bord.visible; G.coast.material.opacity = .13; const op = G.coast.material.uniforms.op.value; G.coast.material.opacity = .22;
      // yamaç gölgesi (tek parça doku, 9000 km üstü): Himalaya'nın güneye bakan yamacı Güneş güneydeyken kuzeydekinden aydınlık
      const hm = ll(86, 28), hn = ll(86, 28.05).sub(hm).normalize(), slope = k => { U.copy(hm).multiplyScalar(.5).addScaledVector(hn, k * Math.sqrt(.75)); return lum(at(shot(hm.clone().multiplyScalar(R + 12)), hm.clone().multiplyScalar(R))) }, rel = [slope(-1), slope(1)]; U.copy(s);
      // bulutlar (düz beyaz örtü): öğlen parlak, gün batımında sıcak, gecede koyu. Kutup ışığı: halka manyetik kutbun (coğrafi değil) çevresinde, çoğu yeşil, üstte kırmızı; gündüz yüzünde yok
      const CU = SPC.cloud.material.uniforms, ck = [CU.cT.value, CU.vT.value, CU.res.value.clone()], wt = new THREE.DataTexture(new Uint8Array(16).fill(235), 2, 2); wt.colorSpace = THREE.SRGBColorSpace; wt.needsUpdate = true; LAY.cloud = true; CU.cT.value = wt; CU.vT.value = SPC.vt1; CU.res.value.set(2, 2);
      const cn = ll(-150, 0), ce = new V().crossVectors(new V(0, 1, 0), cn).normalize(), cld = d => { U.copy(cn).multiplyScalar(d).addScaledVector(ce, Math.sqrt(1 - d * d)); G.camera.position.copy(cn).multiplyScalar(R * 1.5); spaceFrame(performance.now() + 1e5, U.clone()); return at(shot(cn.clone().multiplyScalar(R * 1.5)), cn.clone().multiplyScalar(R)) };
      const cl = [cld(.6), cld(.03), cld(-.3)]; CU.cT.value = ck[0]; CU.vT.value = ck[1]; CU.res.value.copy(ck[2]); wt.dispose(); LAY.cloud = false; SPC.cloud.visible = false;
      const mg = new V(.0481, .9868, .1543).transformDirection(G.earth.matrixWorld), gp = new V(0, 1, 0).transformDirection(G.earth.matrixWorld), px2 = q => { const n = q.clone().project(G.camera); return [(n.x + 1) / 2 * day.W, (n.y + 1) / 2 * day.H] };
      const aur = sv => { U.copy(sv); G.camera.up.crossVectors(mg, new V(1, 0, 0)).normalize(); const fr = on => { LAY.aur = on; G.camera.position.copy(mg).multiplyScalar(R * 3.5); for (let i = 0; i < 60; i++) spaceFrame(performance.now(), sv); return shot(mg.clone().multiplyScalar(R * 3.5)).px }, a = fr(false), f = fr(true); let r = 0, gr = 0, ws = 0, X = 0, Y = 0;
        for (let i = 0; i < a.length; i += 4) { const dr = f[i] - a[i], dg = f[i + 1] - a[i + 1], w = Math.max(dg - dr, 0); ws += w; r += Math.max(dr, 0); gr += Math.max(dg, 0); X += w * (i / 4 % day.W); Y += w * Math.floor(i / 4 / day.W) } const c = [X / ws, Y / ws], m = px2(mg.clone().multiplyScalar(R)), q = px2(gp.clone().multiplyScalar(R)); LAY.aur = false; SPC.aur.visible = false; G.camera.up.set(0, 1, 0); return { r, g: gr, mag: Math.hypot(c[0] - m[0], c[1] - m[1]), geo: Math.hypot(c[0] - q[0], c[1] - q[1]) } };
      const au = [aur(mg.clone().negate()), aur(mg.clone())]; U.copy(s);
      return { noon, dark, rim, t, sea, seaOff, land, seaNight, lDay, lNight, off, op, mLit, mDark, mFull, mShine, mHorn, mEcl, over, exp, cl, au, rel } });
    const [hi, mid, low, civil, naut] = o.t, f = v => v.toFixed(3);
    assert.ok(o.noon > .25, 'gündüz yeterince aydınlık değil: ' + f(o.noon)); assert.ok(o.dark < .06, 'gece yüzü fazla parlak: ' + f(o.dark));
    assert.ok(hi > mid && mid > low && low > civil && civil >= naut, 'gündüzden geceye parlaklık düzenli azalmalı: ' + o.t.map(f));
    assert.ok(low < hi * .25, 'Güneş ufkun 2° üstündeyken yer hâlâ gün ortası kadar aydınlık (geniş, gri sınır): ' + o.t.map(f)); assert.ok(naut < .05, 'denizci alacakaranlığında yer kararmalı: ' + f(naut));
    assert.ok(o.rim[2] > o.rim[0] * 1.2 && o.rim[2] > .1, 'kenardaki hava mavi ve görünür olmalı: ' + o.rim.map(f));
    const L = c => .2126 * c[0] + .7152 * c[1] + .0722 * c[2], g = { sea: o.sea.map(f), off: o.seaOff.map(f), land: o.land.map(f), night: o.seaNight.map(f) };
    assert.ok(L(o.sea) > .5 && L(o.sea) > 1.6 * L(o.land) && L(o.sea) > 3 * L(o.seaOff), 'denizde Güneş’in yansıdığı nokta parlak, karada ve yansımanın dışında değil: ' + JSON.stringify(g));
    assert.ok(o.sea[0] >= o.sea[2] && o.seaOff[2] > o.seaOff[0], 'parıltı sıcak beyaz, açık deniz mavi: ' + JSON.stringify(g)); assert.ok(L(o.seaNight) < .03, 'gece denizde parıltı yok: ' + JSON.stringify(g));
    assert.ok(o.lDay[1] > 500 && o.lNight[1] > 500, 'çizgiler gündüz ve gece görünür: ' + o.lDay + ' / ' + o.lNight); assert.ok(o.lNight[0] < .6 * o.lDay[0], 'gece yüzünde çizgiler gündüzden sönük olmalı: ' + o.lDay.map(f) + ' / ' + o.lNight.map(f));
    const m = { lit: L(o.mLit), dark: L(o.mDark), full: L(o.mFull), shine: L(o.mShine), horn: L(o.mHorn), ecl: o.mEcl.map(f) }; for (const k in m) if (typeof m[k] === 'number') m[k] = +m[k].toFixed(3);
    assert.ok(m.lit > .2 && m.dark < m.lit / 4, 'Ay’ın Güneş’e bakan yarısı aydınlık, öteki karanlık olmalı: ' + JSON.stringify(m));
    assert.ok(m.full > .25 && m.full < .55, 'dolunay gri olmalı (koyu kara kadar, çöl kadar parlak değil): ' + JSON.stringify(m)); assert.ok(m.shine > .02 && m.shine < .12 && m.shine < m.horn / 3, 'hilalin gece yüzünde sönük Dünya ışığı: ' + JSON.stringify(m));
    assert.ok(L(o.mEcl) < .1 && o.mEcl[0] > o.mEcl[2], 'ay tutulmasında Ay koyu ve kızıl: ' + JSON.stringify(m)); assert.equal(o.over, 0, 'yıldız ya da Samanyolu Dünya’nın önüne düştü');
    assert.ok(o.exp[0] < .5 && o.exp[1] > .9 && o.exp[2] > .9, 'güneşli Dünya ekrandayken yıldızlar kısılmalı, gece yüzünde ve uzaktan değil: ' + o.exp.map(f));
    assert.ok(o.rel[0] > 1.1 * o.rel[1], 'Güneşe bakan yamaç aydınlık, öteki gölgede olmalı: ' + o.rel.map(f));
    const cf = o.cl.map(c => c.map(f)); assert.ok(L(o.cl[0]) > .6 && o.cl[1][0] > 1.3 * o.cl[1][2] && L(o.cl[2]) < .08, 'bulut öğlen parlak, gün batımında sıcak, gecede koyu olmalı: ' + JSON.stringify(cf));
    const [an, ad] = o.au; assert.ok(an.g > 1e4 && an.g > 1.6 * an.r && an.r > .05 * an.g && ad.g < .02 * an.g, 'kutup ışığı gecede görünür, çoğu yeşil, biraz kırmızı; gündüz yok: ' + JSON.stringify(o.au)); assert.ok(an.mag < .3 * an.geo, 'kutup ışığı halkası manyetik kutbun çevresinde olmalı: ' + JSON.stringify(an));
    assert.equal(o.off, false, 'katman düğmesi çizgileri kapatır'); assert.equal(o.op, .13, 'saydamlık ayarı çizgi malzemesine geçer');
    // deniz buzu saatin tarihine uyar: Kuzey denizlerinde Mart'ta Eylül'den çok buz; buzun üstünde güneş parıltısı yok (Hudson Körfezi: Mart'ta donuk, Eylül'de açık)
    const ice = await p.evaluate(() => { const g = G.renderer.getContext(), V = THREE.Vector3, R = RE * KM, D = 24, U = G.earthMat.uniforms.sun.value, s = U.clone(); G.earth.updateMatrixWorld();
      const ll = (lo, la) => { const a = (lo + 180) * D2R, q = (90 - la) * D2R; return new V(-Math.cos(a) * Math.sin(q), Math.cos(q), Math.sin(a) * Math.sin(q)).transformDirection(G.earth.matrixWorld) };
      const look = (lo, la, pts, sl = la) => { const n = ll(lo, la); U.copy(ll(lo, sl)); G.controls.target.set(0, 0, 0); G.camera.position.copy(n).multiplyScalar(D); G.camera.lookAt(0, 0, 0); G.camera.updateMatrixWorld(); G.renderer.render(G.scene, G.camera); const W = g.drawingBufferWidth, H = g.drawingBufferHeight, px = new Uint8Array(W * H * 4); g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, px);
        return pts.map(([a, b]) => { const q = ll(a, b).multiplyScalar(R).project(G.camera), X = Math.round((q.x + 1) / 2 * W), Y = Math.round((q.y + 1) / 2 * H); let c = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = ((Y + j) * W + X + i) * 4; c += (.2126 * px[k] + .7152 * px[k + 1] + .0722 * px[k + 2]) / 255 / 9 } return +c.toFixed(3) }) };
      const seas = [[40, 75], [-86, 58], [-175, 62], [150, 57], [-60, 70]], at = iso => { iceFrame(Date.parse(iso), true); return { seas: seas.map(([a, b]) => look(a, b, [[a, b]], b - 40)[0]), hud: look(-86, 60, [[-86, 60], [-86, 56]]) } };
      const land = [[-100, 52], [-106, 56], [40, 56], [60, 58]], snow = iso => { iceFrame(Date.parse(iso), true); return land.map(([a, b]) => look(a, b, [[a, b]], b - 25)[0]) };
      const r = { mar: at('2026-03-15T12:00Z'), sep: at('2026-09-15T12:00Z'), feb: snow('2026-02-10T12:00Z'), aug: snow('2026-08-10T12:00Z') }; U.copy(s); iceFrame(CLK.t, true); return r });
    const iced = a => a.filter(v => v > .35).length, I = JSON.stringify(ice);
    assert.ok(iced(ice.mar.seas) >= 4 && iced(ice.sep.seas) <= 1, 'Mart’ta Kuzey denizleri buzlu, Eylül’de açık olmalı: ' + I);
    assert.ok(ice.feb.filter((v, i) => v > 1.5 * ice.aug[i]).length >= 3, 'mevsimlik kar saatin tarihine uyar: Kanada ve Rusya ovaları Şubat’ta Ağustos’tan çok parlak olmalı: ' + I);
    assert.ok(ice.sep.hud[0] > 1.3 * ice.sep.hud[1] && ice.mar.hud[0] < 1.15 * ice.mar.hud[1] && ice.mar.hud[1] > .35, 'buzun üstünde güneş parıltısı olmamalı (açık denizde olur): ' + I);
    // çöl kazancı Dünya'ya bağlı tek doku: Sahra ve Arabistan'da yeşil kısılır (sarı → Blue Marble'ın kumu), Türkiye, Alpler ve tuz gölü değişmez
    const dg = await p.evaluate(() => { const t = G.earthMat.uniforms.dGain.value, im = t.image, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
      const e = (la, lo) => [...x.getImageData(Math.floor((lo + 180) / 360 * im.width), Math.floor((90 - la) / 180 * im.height), 1, 1).data].slice(0, 3).map(v => +(v / 255 + .4).toFixed(2));
      return { sahara: e(26, 13), arab: e(22, 47), ankara: e(39.9, 32.9), alps: e(46.5, 10), uyuni: e(-20.1, -67.5) } });
    const D = JSON.stringify(dg), one = v => v.every(k => Math.abs(k - 1) < .02);
    assert.ok(dg.sahara[1] < .8 && dg.arab[1] < .8 && dg.sahara[1] < dg.sahara[0], 'çölde yeşil kısılmalı: ' + D); assert.ok(one(dg.ankara) && one(dg.alps) && one(dg.uyuni), 'Türkiye, Alpler ve tuz gölü değişmemeli: ' + D);
    // bütün Dünya (DSCOVR EPIC, Himawari gibi uzaktan): açık deniz tek düze koyu mavi, kıta sahanlığı (Patagonya) derin denizden ancak biraz açık; parıltı bulut gibi doymuş beyaz değil; Güneş arkadayken kenar mavimsi, mor değil
    const far = await p.evaluate(() => { const g = G.renderer.getContext(), V = THREE.Vector3, R = RE * KM, D = 24, U = G.earthMat.uniforms.sun.value, s = U.clone(); G.earth.updateMatrixWorld();
      const ll = (lo, la) => { const a = (lo + 180) * D2R, q = (90 - la) * D2R; return new V(-Math.cos(a) * Math.sin(q), Math.cos(q), Math.sin(a) * Math.sin(q)).transformDirection(G.earth.matrixWorld) };
      const n = ll(-55, -46); U.copy(ll(-55, -6)); G.controls.target.set(0, 0, 0); G.camera.position.copy(n).multiplyScalar(D); G.camera.lookAt(0, 0, 0); G.camera.updateMatrixWorld(); G.renderer.render(G.scene, G.camera); const W = g.drawingBufferWidth, H = g.drawingBufferHeight, px = new Uint8Array(W * H * 4); g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, px);
      const L = (lo, la) => { const q = ll(lo, la).multiplyScalar(R).project(G.camera), X = Math.round((q.x + 1) / 2 * W), Y = Math.round((q.y + 1) / 2 * H); let c = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = ((Y + j) * W + X + i) * 4; c += (.2126 * px[k] + .7152 * px[k + 1] + .0722 * px[k + 2]) / 255 / 9 } return +c.toFixed(3) };
      const sh = L(-62, -48), dp = L(-45, -45); U.copy(s); G.camera.position.copy(s).normalize().multiplyScalar(D); G.camera.lookAt(0, 0, 0); G.camera.updateMatrixWorld(); G.renderer.render(G.scene, G.camera); g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, px);
      const r = R / Math.sqrt(D * D - R * R) / Math.tan(G.camera.fov * D2R / 2) * H / 2, ring = o => { const c = [0, 0, 0]; for (let i = 0; i < 48; i++) { const a = i / 48 * 2 * Math.PI, k = (Math.round(H / 2 + Math.sin(a) * (r + o)) * W + Math.round(W / 2 + Math.cos(a) * (r + o))) * 4; for (let m = 0; m < 3; m++) c[m] += px[k + m] / 255 / 48 } return c.map(v => +v.toFixed(3)) };
      G.earthMesh.visible = false; G.renderer.render(G.scene, G.camera); g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, px); G.earthMesh.visible = true; const air = [0, 0, 0]; // yalnız hava kabuğu: kenardan 1,5 piksel dışarıya kadar (alt, yoğun katman)
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const e = Math.hypot(x - W / 2, y - H / 2) - r; if (e < 0 || e > 1.5) continue; const k = (y * W + x) * 4; for (let m = 0; m < 3; m++) air[m] += px[k + m] }
      return { shelf: sh, deep: dp, air: air.map(v => +(v / air[2]).toFixed(3)) } });
    const F = JSON.stringify({ far, sea: o.sea.map(f) });
    assert.ok(far.shelf < 2.5 * far.deep && far.deep > .02, 'uzaktan kıta sahanlığı açık mavi bir kuşak olmamalı: ' + F); assert.ok(Math.max(...o.sea) < .85, 'uzaktan güneş parıltısı doymuş beyaz olmamalı: ' + F);
    assert.ok(far.air[0] < .64 * far.air[1], 'Güneş arkadayken kenar mavimsi olmalı, mor değil: ' + F);
    // havanın içinden (40 km ve 8 km) tepeye bakınca gök: 40 km’de koyu (havanın çoğu altta kalır), 8 km’de açık mavi. Eskiden ikisi de ufuk kadar parlaktı
    const zen = await p.evaluate(() => { const g = G.renderer.getContext(), U = G.earthMat.uniforms.sun.value, s = U.clone().normalize(), R = RE * KM, o = {}, n = s.clone().add(new THREE.Vector3().crossVectors(s, new THREE.Vector3(0, 1, 0)).normalize()).normalize(); G.atmo.material.uniforms.sun.value.copy(s); // Güneş 45° yükseklikte, kadrajın dışında
      for (const h of [.04, .008]) { G.camera.position.copy(n).multiplyScalar(R + h); G.camera.up.copy(s); G.camera.lookAt(n.clone().multiplyScalar(3 * R)); G.camera.updateMatrixWorld(); G.renderer.render(G.scene, G.camera); const W = g.drawingBufferWidth, H = g.drawingBufferHeight, px = new Uint8Array(4); g.readPixels(W >> 1, H >> 1, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); o[h * 1000] = [px[0], px[1], px[2]] }
      // 5 km’de gün batımı: Güneş ufkun 1° üstünde, 35° yanda. Ufkun hemen üstü turuncu, 40° yukarısı mavi (eskiden bütün gök pembeydi); Güneş diski kızarır, uzaydan beyaz kalır
      const t = new THREE.Vector3().crossVectors(n, new THREE.Vector3(0, 1, 0)).normalize(), b = new THREE.Vector3().crossVectors(n, t), az = a => t.clone().multiplyScalar(Math.cos(a * D2R)).addScaledVector(b, Math.sin(a * D2R)), ss = az(0).addScaledVector(n, Math.tan(D2R)).normalize(), C = n.clone().multiplyScalar(R + .005);
      G.atmo.material.uniforms.sun.value.copy(ss); SPC.sun.visible = false; G.camera.position.copy(C); G.camera.up.copy(n);
      for (const [k, e] of [['band', 1.5], ['up', 40]]) { G.camera.lookAt(C.clone().add(az(35).multiplyScalar(Math.cos(e * D2R)).addScaledVector(n, Math.sin(e * D2R)))); G.camera.updateMatrixWorld(); G.renderer.render(G.scene, G.camera); const W = g.drawingBufferWidth, H = g.drawingBufferHeight, px = new Uint8Array(4); g.readPixels(W >> 1, H >> 1, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); o[k] = [px[0], px[1], px[2]] }
      const tint = c => { sunTint(c, ss); const k = SPC.sun.material.color; return [k.r, k.g, k.b].map(v => +v.toFixed(2)) }; o.disc = tint(C); o.discHi = tint(ss.clone().multiplyScalar(R + .4));
      SPC.sun.visible = true; G.atmo.material.uniforms.sun.value.copy(s); G.camera.up.set(0, 1, 0); return o });
    assert.ok(zen[40][2] < .6 * zen[8][2] && zen[8][2] > zen[8][0], 'havanın içinden tepeye bakınca gök yükseldikçe koyulaşmalı: ' + JSON.stringify(zen));
    assert.ok(zen.band[0] > 1.2 * zen.band[2] && zen.up[2] > 1.2 * zen.up[0], '5 km’de gün batımı: ufkun üstü turuncu, yukarısı mavi olmalı: ' + JSON.stringify(zen));
    assert.ok(zen.disc[2] < .6 * zen.disc[0] && Math.min(...zen.discHi) > .95, 'ufuktaki Güneş diski havanın içinden kızıl, uzaydan beyaz olmalı: ' + JSON.stringify(zen));
    assert.deepEqual(p.errs, []); await p.close(); },
  'WebGL yokken her küre düğmesi nedenini söyler': async b => {
    const p = await b.newPage(); await p.evaluateOnNewDocument(() => { localStorage.setItem('leo-seen', '1'); const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; }); await p.setRequestInterception(true); p.on('request', r => /^(data|blob):/.test(r.url()) || r.url().startsWith(BASE) || /(jsdelivr\.net|cdnjs\.cloudflare\.com)$/.test(new URL(r.url()).hostname) ? r.continue() : r.abort());
    await p.goto(BASE); await p.waitForFunction('typeof LAST!=="undefined"&&!!LAST&&GL.nogl', { timeout: TSLOW * 60000 }); /* GL.failed yetmez: yük altında kütüphaneler 15 sn’de gelmezse de konur ve düğmeler başka bir neden söyler */ assert.deepEqual(await p.evaluate(async () => { showTab('risk'); const o = []; for (const id of ['btnRec', 'btnConj', 'btnHist', 'btnEye']) { document.querySelector('#toast').textContent = ''; document.getElementById(id).click(); for (let i = 0; i < 100 && !/could not start/.test(document.querySelector('#toast').textContent); i++) await new Promise(r => setTimeout(r, 50)); if (!/could not start/.test(document.querySelector('#toast').textContent)) o.push(id + ': ' + document.querySelector('#toast').textContent); } return o; }), []); },
  'küre: parça etiketleri parçanın üstünde: her etiket noktası bir parçaya yakın (bütün modeller ve sizin uydunuzun türleri)': async b => {
    const p = await page(b, { globe: true }); await p.waitForFunction('GL.ready&&typeof buildModel==="function"', { timeout: TSLOW * 60000 }); const kinds = await p.evaluate(() => Object.keys(MODEL_BUILD)), R = [];
    for (let i = 0; i < kinds.length; i += 25) R.push(...await p.evaluate(markScan, { kinds: kinds.slice(i, i + 25) }));
    for (const k of ['eo', 'sar', 'com', 'flat', 'srv', 'nav', 'cube', 'mod']) R.push(...await p.evaluate(markScan, { own: ['eo', 'internet'].flatMap(mt => ['chem', 'elec', 'none'].map(pr => [k, mt, pr])) }));
    // Etiket noktası en yakın parçanın kutusundan model boyunun %1'inden uzak olmasın (boşlukta duran ya da başka yere kaymış nokta).
    // Açıklık, ağız gibi “içinden geçilen” yerler parçanın kutusu içinde kalır; bilerek boşlukta duran etiket şimdilik yok: ALLOW'a (tür|etiket) nedeniyle eklenir.
    // FLEET: fleet*.js modellerinde düzeltilmeyi bekleyen noktalar (o dosyalar ayrı yürütülüyor); düzeltilen buradan silinir, yenisi eklenmez.
    const FLEET = new Set([]);
    const TOL = .01, ALLOW = {}, bad = R.filter(x => x.err || x.d > TOL && !ALLOW[x.tag.replace(/\/.*/, '') + '|' + x.en] && !FLEET.has(x.tag + '|' + x.en)).map(x => `${x.tag} | ${x.en} | ${x.err || (x.d * 100).toFixed(1) + '%'}`);
    const fixed = [...FLEET].filter(f => !R.some(x => x.tag + '|' + x.en === f && x.d > TOL)); assert.deepEqual(fixed, [], 'düzelen fleet noktaları listeden silinsin');
    assert.ok(R.length > 3000, String(R.length)); assert.deepEqual([...new Set(bad)], []); assert.deepEqual(p.errs, []); await p.close(); },
  'küre: bütün modellerin geometrisi taranır; kopuk parça, üst üste binen yüz, bozuk ya da ters dönmüş yüz yok, ölçü kutusu çizilene uyar': async b => {
    const p = await page(b, { globe: true }); await p.waitForFunction('typeof buildModel==="function"', { timeout: TSLOW * 60000 }); const kinds = await p.evaluate(() => Object.keys(MODEL_BUILD)), R = {};
    for (let i = 0; i < kinds.length; i += 25) Object.assign(R, await p.evaluate(geomSweep, { kinds: kinds.slice(i, i + 25) }));
    // Bilerek ayrı duran parçalar (tür: kaç öbek): ELSA-d'de yakalanacak müşteri uydu servis aracından ayrı uçar.
    // Üst üste binen yüzler: ayrı malzemeli iki parçanın aynı düzlemdeki, aynı yöne bakan yüzleri ZF × model boyu² alanından çok örtüşmesin (titreşir).
    // Bu eşiğin altında kalanlar küçük bağlantı plakaları ve kart üstü parçalardır (GLONASS taban plakaları, Planck, 1U küp uydu).
    const FREE = { elsd: 1 }, ZF = 6e-4, bad = [];
    for (const [k, r] of Object.entries(R)) { if (r.err) bad.push(`${k} ${r.err}`); for (const x of r.nan) bad.push(`${k} NaN: ${x}`); for (const x of r.inv) bad.push(`${k} ters yüz: ${x}`); for (const x of r.out) bad.push(`${k} ölçü kutusu: ${x}`);
      if (r.det.length !== (FREE[k] || 0)) bad.push(`${k} kopuk parça: ${JSON.stringify(r.det.map(d => [d.gap, d.parts]))}`); for (const z of r.zf) if (!z.same && z.area >= ZF) bad.push(`${k} üst üste binen yüz: ${z.a} ~ ${z.b} (${z.area})`); }
    assert.ok(kinds.length > 230, String(kinds.length)); assert.deepEqual(bad, []); assert.deepEqual(p.errs, []); },
};
let bad = 0;
const only = process.argv[2]; // node tests/browser.mjs arama → yalnız adında “arama” geçenler
// Aynı anda en çok JOBS tarayıcı: hepsi birden açılınca yazılımla çizilen küre işlemciyi boğup sayfa açılışını 30 sn’yi aşırıyordu.
const JOBS = Math.max(2, Math.min(8, +process.env.JOBS || Math.floor(os.cpus().length / 2))), queue = Object.entries(tests).filter(([n]) => !only || n.includes(only));
// En uzun sınamalar önce başlar (en uzun iş önce): sona kalınca bir tarayıcı boşta beklerken öteki tek başına dakikalarca çalışıyordu.
// Sıra yalnız başlama sırasıdır; hiçbir sınama atlanmaz. LEO_CPU=4'te süreler: 330, 230, 120, 85, 80 sn.
const LONG = ['küre: uç tasarımlarda', 'küre: bütün modellerin geometrisi', 'küre: parça etiketleri', 'küre: yakın model incelemeye', 'küre: harita karoları'], rank = n => { const i = LONG.findIndex(x => n.startsWith(x)); return i < 0 ? LONG.length : i; };
queue.sort((a, b) => rank(a[0]) - rank(b[0]));
// sonuç ve süre her sınama için tutulur; sonda en uzundan kısaya özet yazılır (CI günlüğünde hangi sınamanın yavaşladığı ya da düştüğü tek bakışta görünsün)
const done = [], T0 = Date.now();
await Promise.all(Array.from({ length: JOBS }, async () => { for (let it; (it = queue.shift());) await (async ([n, f]) => { const b = await launch(), t = Date.now(); try { await f(b); done.push({ n, s: (Date.now() - t) / 1000, ok: true }); console.log(`✔ ${n} (${((Date.now() - t) / 1000).toFixed(1)} sn)`); } catch (e) { bad++; done.push({ n, s: (Date.now() - t) / 1000, ok: false, e: String(e.message).slice(0, 300) }); console.log(`✖ ${n}\n  ${String(e.message).slice(0, 900)}`); } finally { await b.close().catch(() => {}); } })(it); }));
{ const wall = (Date.now() - T0) / 1000, sum = done.reduce((a, x) => a + x.s, 0), rows = [...done].sort((x, y) => y.s - x.s);
  console.log(`\n— özet: ${done.length - bad}/${done.length} geçti, ${wall.toFixed(0)} sn (${JOBS} tarayıcı, sınamaların toplamı ${sum.toFixed(0)} sn${process.env.LEO_CPU ? ', LEO_CPU=' + process.env.LEO_CPU : ''}) —`);
  for (const x of rows) console.log(`${x.ok ? '✔' : '✖'} ${x.s.toFixed(1).padStart(6)} sn  ${x.n.slice(0, 110)}${x.ok ? '' : '\n           ' + x.e.replace(/\s+/g, ' ')}`);
  if (process.env.GITHUB_STEP_SUMMARY) try { fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Tarayıcı testleri: ${done.length - bad}/${done.length}, ${wall.toFixed(0)} sn\n\n| | sn | sınama |\n|---|---:|---|\n` + rows.map(x => `| ${x.ok ? '✔' : '✖'} | ${x.s.toFixed(1)} | ${x.n.replace(/\|/g, '/')}${x.ok ? '' : ' — ' + x.e.replace(/[|\n]/g, ' ')} |`).join('\n') + '\n'); } catch {} }
srv.close(); process.exit(bad ? 1 : 0);
