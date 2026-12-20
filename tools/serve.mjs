// Geliştirme sunucusu: klasörü sunar, dosya değişince tarayıcıyı otomatik yeniler.
// Kullanım:  node tools/serve.mjs  [port]   →  http://localhost:5173
// Bağımlılık yok (yalnızca Node 18+).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', process.argv[3] || '.'); // ikinci değer: sunulacak alt klasör (ör. yayin)
const PORT = +process.argv[2] || 5173;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8', '.csv': 'text/csv; charset=utf-8' };
const LIVE = `<script>window.LEO_CT_PROXY='/__celestrak';</script><script>(()=>{if(/[?&]nolive/.test(location.search))return;const es=new EventSource('/__live');es.onmessage=e=>{if(e.data==='css'){document.querySelectorAll('link[rel=stylesheet]').forEach(l=>{if(l.href.startsWith(location.origin)){const u=new URL(l.href);u.searchParams.set('v',Date.now());l.href=u}})}else location.reload()}})();</script>`;
const clients = new Set();

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/__live') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    res.write(': ok\n\n'); clients.add(res); req.on('close', () => clients.delete(res)); return;
  }
  if (url.pathname === '/__celestrak') { celestrak(url.searchParams.get('GROUP') || '', res); return; }
  let rel; try { rel = decodeURIComponent(url.pathname); } catch { res.writeHead(400).end('bad path'); return; }
  if (rel === '/') rel = fs.existsSync(path.join(ROOT, 'index.html')) ? '/index.html' : '/LEO İş Modeli Tasarımcısı.html';
  const file = path.join(ROOT, rel);
  if (!file.startsWith(ROOT + path.sep) || rel.includes('/node_modules/')) { res.writeHead(403).end(); return; }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('404: ' + rel); return; }
    const ext = path.extname(file).toLowerCase();
    const head = { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' };
    if (ext === '.html') { res.writeHead(200, head).end(buf.toString('utf8').replace(/<\/body>/i, LIVE + '</body>')); return; }
    res.writeHead(200, head).end(buf);
  });
}).listen(PORT, 'localhost', () => console.log(`LEO dev server → http://localhost:${PORT}  (otomatik yenileme açık)`));

let t; const ignore = /(^|[\\/])(\.git|\.cache|node_modules|dist|yayin)([\\/]|$)/;
fs.watch(ROOT, { recursive: true }, (_, name) => {
  if (!name || ignore.test(name)) return;
  clearTimeout(t);
  t = setTimeout(() => { const msg = name.endsWith('.css') ? 'css' : 'reload'; console.log('değişti:', name, '→', msg); for (const c of clients) c.write(`data: ${msg}\n\n`); }, 120);
});

// CelesTrak önbellekli vekil: her grup en çok 2 saatte bir indirilir (CelesTrak'in kuralı). Geliştirirken sayfa
// sık yenilense ya da tarayıcı önbelleği silinse bile CelesTrak'e tekrar istek gitmez; IP engeli riski kalmaz.
const CACHE = path.join(ROOT, '.cache', 'celestrak'), TWO_H = 2 * 3600e3, retry = new Map(); // retry: reddedilen grup için yeniden deneme zamanı
async function celestrak(group, res) {
  if (!/^[a-z0-9-]{1,40}$/i.test(group)) { res.writeHead(400).end('bad group'); return; }
  fs.mkdirSync(CACHE, { recursive: true });
  const file = path.join(CACHE, group + '.csv'), st = fs.existsSync(file) ? fs.statSync(file) : null;
  const send = (body, t, src) => { res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Cache-Control': 'no-store', 'X-Fetched-At': String(t), 'X-Source': src }).end(body); console.log('celestrak', group, src); };
  if (st && (Date.now() - st.mtimeMs < TWO_H || Date.now() < (retry.get(group) || 0))) return send(fs.readFileSync(file), st.mtimeMs, 'cache');
  try {
    const r = await fetch('https://celestrak.org/NORAD/elements/gp.php?' + (group === 'rocket-bodies' ? 'NAME=R/B' : 'GROUP=' + group) + '&FORMAT=csv');
    const txt = await r.text();
    if (r.ok && txt.trimStart().startsWith('OBJECT_NAME')) { fs.writeFileSync(file, txt); return send(txt, Date.now(), 'celestrak'); }
    retry.set(group, Date.now() + 30 * 60e3); // dosyanın gerçek yaşı değiştirilmez
    if (st) return send(fs.readFileSync(file), st.mtimeMs, 'cache-stale');
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' }).end(txt);
  } catch (e) {
    if (st) return send(fs.readFileSync(file), st.mtimeMs, 'cache-offline');
    res.writeHead(502).end('upstream error');
  }
}
