/* js/data/stars.js dosyasını üretir: gerçek yıldız konumları, takımyıldız çizgileri ve ülke sınırları.
   Kullanım: node tools/gokyuzu.mjs   (kaynaklar değişmediği için bir kez çalıştırmak yeter)
   Kaynaklar: d3-celestial 0.7.35 (BSD-3; yıldızlar Hipparcos kataloğundan), world-atlas 2.0.2 (ISC; Natural Earth, kamu malı) */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'js/data/stars.js');
const CDN = 'https://cdn.jsdelivr.net/npm/';
const get = async u => { const r = await fetch(CDN + u); if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); };
const [stars, lines, world] = await Promise.all([get('d3-celestial@0.7.35/data/stars.6.json'), get('d3-celestial@0.7.35/data/constellations.lines.json'), get('world-atlas@2.0.2/countries-50m.json')]);

// Yıldız: sağ açıklık ve dik açıklık (1/80°, Int16), parlaklık (1/20 kadir) ve renk (B−V, 1/50; Int8) → 6 bayt
const L = stars.features.map(f => [f.geometry.coordinates, f.properties]).sort((a, b) => a[1].mag - b[1].mag), buf = Buffer.alloc(L.length * 6);
L.forEach(([[lo, la], p], i) => { buf.writeInt16LE(Math.round(lo * 80), i * 6); buf.writeInt16LE(Math.round(la * 80), i * 6 + 2); buf.writeInt8(Math.max(-128, Math.min(127, Math.round(p.mag * 20))), i * 6 + 4); buf.writeInt8(Math.max(-100, Math.min(127, Math.round((+p.bv || 0) * 50))), i * 6 + 5); });

// Çizgi: [x0,y0,dx,dy,…], onda bir derece
const delta = (pts, k) => { const o = []; let x = 0, y = 0; for (const [a, b] of pts) { const X = Math.round(a * k), Y = Math.round(b * k); if (o.length && X === x && Y === y) continue; o.push(X - x, Y - y); x = X; y = Y; } return o; };
const con = lines.features.flatMap(f => f.geometry.coordinates.map(l => delta(l, 10)));

// Sınır: yalnız iki ülkenin paylaştığı yaylar (kıyılar zaten çizili), sadeleştirilmiş
const use = new Map(), dp = (p, e) => { if (p.length < 3) return p; const [a, b] = [p[0], p.at(-1)], dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1e-9; let m = 0, k = 0; for (let i = 1; i < p.length - 1; i++) { const d = n < 1e-6 ? Math.hypot(p[i][0] - a[0], p[i][1] - a[1]) : Math.abs((p[i][0] - a[0]) * dy - (p[i][1] - a[1]) * dx) / n; if (d > m) { m = d; k = i; } } return m > e ? [...dp(p.slice(0, k + 1), e).slice(0, -1), ...dp(p.slice(k), e)] : [a, b]; };
world.objects.countries.geometries.forEach((g, i) => { for (const a of (g.arcs || []).flat(9)) { const k = a < 0 ? ~a : a; if (!use.has(k)) use.set(k, new Set()); use.get(k).add(i); } });
const { scale: [sx, sy], translate: [tx, ty] } = world.transform, bor = [];
for (const [k, s] of use) { if (s.size < 2) continue; let x = 0, y = 0; const p = world.arcs[k].map(([a, b]) => [(x += a) * sx + tx, (y += b) * sy + ty]); bor.push(delta(dp(p, .04), 20)); }

fs.writeFileSync(OUT, `/* Üretilmiş dosya: node tools/gokyuzu.mjs. s: ${L.length} yıldız (Hipparcos), c: takımyıldız çizgileri, b: ülke sınırları (Natural Earth). Kaynak ve lisanslar: NOTICE */\nconst SKY_DATA={s:'${buf.toString('base64')}',\nc:${JSON.stringify(con)},\nb:${JSON.stringify(bor)}};\n`);
console.log(L.length, 'yıldız,', con.length, 'takımyıldız çizgisi,', bor.length, 'sınır,', Math.round(fs.statSync(OUT).size / 1024), 'KB');
