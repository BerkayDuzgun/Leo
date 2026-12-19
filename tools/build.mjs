// Modüler kaynağı paylaşılabilir tek bir HTML dosyasına birleştirir.
// Kullanım:  node tools/build.mjs   →  dist/leo-is-modeli-tasarimcisi.html
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');
let html = read('index.html');
let n = 0;
// Tek dosyada yan dosya yoktur: zaman çizgisi verisi sayfaya gömülür, uygulama bildirimi ve yerel simge bağlantısı çıkarılır.
html = html.replace(/<link rel="(?:manifest|apple-touch-icon)"[^>]*>\n?/g, '').replace('</body>', () => '<script src="js/data/history.js"></script>\n</body>');
html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, href) => /^https?:/.test(href) ? m : (n++, `<style>\n${read(href)}</style>`));
html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, src) => /^https?:/.test(src) ? m : (n++, `<script>\n${read(src).replace(/<\/script/gi, '<\\/script')}</script>`));
const out = path.join(ROOT, 'dist', 'leo-is-modeli-tasarimcisi.html');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
console.log(`${n} dosya gömüldü → ${path.relative(ROOT, out)} (${(html.length / 1024).toFixed(0)} KB)`);
