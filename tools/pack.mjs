// Yayınlanacak siteyi yayin/ klasörüne hazırlar: betikler iki pakette birleşir ve küçültülür, adlarına içerik özeti eklenir.
// Kullanım:  node tools/pack.mjs   (npm run build bunu tek dosya sürümünden sonra çalıştırır)
// esbuild kurulu değilse paketler küçültülmeden yazılır; site yine çalışır.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = path.join(ROOT, 'yayin');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
let es = null; try { es = await import('esbuild'); } catch { console.warn('esbuild yok (npm install): dosyalar küçültülmeden paketleniyor'); }
const min = async (code, loader = 'js') => es ? (await es.transform(code, { loader, minify: true, charset: 'utf8', target: 'es2022', legalComments: 'inline' })).code : code;
const put = (f, s) => { const p = path.join(OUT, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); };
const hashed = (f, s) => { const n = f.replace(/(\.\w+)$/, '.' + crypto.createHash('sha256').update(s).digest('hex').slice(0, 10) + '$1'); put(n, s); return n; };

fs.rmSync(OUT, { recursive: true, force: true });
for (const f of ['manifest.webmanifest', 'robots.txt', 'sitemap.xml', '404.html', 'LICENSE', 'NOTICE']) fs.cpSync(path.join(ROOT, f), path.join(OUT, f));
for (const d of ['data', 'docs/img', 'fonts', 'dist']) fs.cpSync(path.join(ROOT, d), path.join(OUT, d), { recursive: true });
// Adıyla sonradan istenen dosyalar yerinde kalır
// Adıyla sonradan istenen dosyalar yerinde kalır; adresleri içerik özetiyle sürüm taşır (js/core/util.js, ASSET_V): Cloudflare tarayıcıya bunları 4 saat sakla diyor,
// yayından sonra yeni uygulama eski sözlükle açılmasın
const ver = {}; for (const f of ['js/data/history.js', ...fs.readdirSync(path.join(ROOT, 'js/i18n')).map(f => 'js/i18n/' + f)]) { const s = await min(read(f)); put(f, s); ver[f] = crypto.createHash('sha256').update(s).digest('hex').slice(0, 10); }

let html = read('index.html').replace(/\r\n/g, '\n'); const tag = /<script src="(js\/[^"]+)"( defer)?><\/script>\n?/g;
const all = [...html.matchAll(tag)].map(m => ({ f: m[1], late: !!m[2] })), first = 'js/ui/splash.js'; // açılış ekranı gövdenin başında, ayrı çalışır
const join = async l => min(l.map(x => read(x.f).replace('const ASSET_V={};', () => 'const ASSET_V=' + JSON.stringify(ver) + ';')).join('\n;\n'));
const app = hashed('js/app.js', await join(all.filter(x => !x.late && x.f !== first))), models = hashed('js/models.js', await join(all.filter(x => x.late))), splash = hashed('js/splash.js', await min(read(first)));
const last = all.filter(x => !x.late).at(-1).f;
html = html.replace(tag, (m, f) => f === first ? `<script src="${splash}"></script>\n` : f === last ? `<script src="${app}"></script>\n<script src="${models}" defer></script>\n` : '');
const css = [...html.matchAll(/<link rel="stylesheet" href="(css\/[^"]+)">\n?/g)].map(m => m[1]), style = hashed('css/site.css', await min(css.map(read).join('\n'), 'css'));
let k = 0; html = html.replace(/<link rel="stylesheet" href="css\/[^"]+">\n?/g, () => k++ ? '' : `<link rel="stylesheet" href="${style}">\n`);
// Başka adreste yayın (Cloudflare, leoimt.com): SITE_URL verilirse sayfa, site haritası ve robots o adresi gösterir; verilmezse çıktı aynı kalır
const SITE = (process.env.SITE_URL || '').trim().replace(/\/+$/, ''), VERCEL = 'https://leo-pied-delta.vercel.app';
if (SITE && !/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}$/i.test(SITE)) throw Error('SITE_URL https://alan.adi biçiminde olmalı: ' + SITE);
const here = s => SITE ? s.replaceAll(VERCEL, SITE) : s;
html = here(html); for (const f of ['robots.txt', 'sitemap.xml']) put(f, here(read(f)));
put('index.html', html);
// Sürüm damgası: sw.js her yayında değişir, tarayıcı yeniden kurar ve eski paketleri önbellekten siler
put('sw.js', read('sw.js').trimEnd() + `\n// sürüm ${crypto.createHash('sha256').update(html).digest('hex').slice(0, 10)}\n`);
// Cloudflare (Workers ya da Pages) için başlıklar: vercel.json'dakilerin aynısı; içerik özetli dosyalar adıyla yazılır (Cloudflare kalıp kabul etmez)
const vh = JSON.parse(read('vercel.json')).headers, block = (p, h) => p + '\n' + h.map(x => `  ${x.key}: ${x.value}`).join('\n');
// Sayfanın kendisi: Cloudflare araya betik eklemesin (istatistik, Rocket Loader); eklerse güvenlik kuralı engeller, konsola hata düşer
const page = '  Cache-Control: public, max-age=0, must-revalidate, no-transform';
// Vercel HSTS'i kendisi ekler, Cloudflare eklemiyordu. sw.js her yayında değişir: tarayıcı onu saklamasın (Cloudflare .js dosyalarına 4 saat diyor)
const hsts = { key: 'Strict-Transport-Security', value: 'max-age=31536000' };
put('_headers', [block('/*', [...vh[0].headers, hsts]), '/sw.js\n  Cache-Control: no-cache', ...['/', '/index.html'].map(p => p + '\n' + page), ...[app, models, splash, style].map(f => block('/' + f, vh[1].headers)), block('/fonts/*', vh[2].headers)].join('\n\n') + '\n');
const kb = f => (fs.statSync(path.join(OUT, f)).size / 1024).toFixed(0) + ' KB';
console.log(`${all.length} betik → ${app} (${kb(app)}), ${models} (${kb(models)}); ${style} (${kb(style)}) → yayin/`);
