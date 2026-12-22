// Koddaki İngilizce metinleri toplar: L('tr','en'), L2('tr','en'), Tx`…${x}…` ve Tx('…'); index.html'de data-tr öğelerinin İngilizce içeriği.
// Sözlük anahtarı Tx gibi kurulur: ${…} yerine {0}, {1}… Yalnız düz metin olan İngilizce bağımsız değişken sayılır.
import fs from 'node:fs';
import path from 'node:path';

// Bir dizgi ya da şablonun sonunu bulur; şablonda ${…} içindeki ifadeleri atlar. Dönüş: [son konum, parçalar]
function lit(s, i) {
  const q = s[i]; let j = i + 1, cur = '', parts = [];
  while (j < s.length) {
    const c = s[j];
    if (c === '\\') { const n = s[j + 1]; cur += n === 'n' ? '\n' : n === 'u' ? String.fromCharCode(parseInt(s.slice(j + 2, j + 6), 16)) : n; j += n === 'u' ? 6 : 2; continue; }
    if (c === q) return [j + 1, [...parts, cur]];
    if (q === '`' && c === '$' && s[j + 1] === '{') { parts.push(cur); cur = ''; j = expr(s, j + 2, '}'); continue; }
    cur += c; j++;
  }
  return [j, [...parts, cur]];
}
// İfade sonu: kapanış ayracına ya da üst düzey virgüle kadar
function expr(s, i, end) {
  let d = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === "'" || c === '"' || c === '`') { i = lit(s, i)[0]; continue; }
    if (c === '/' && s[i + 1] === '/') { i = s.indexOf('\n', i); if (i < 0) return s.length; continue; }
    if (c === '/' && s[i + 1] === '*') { i = s.indexOf('*/', i) + 2; continue; }
    if ('([{'.includes(c)) d++;
    else if (')]}'.includes(c)) { if (d === 0) return end === '}' ? i + 1 : i; d--; }
    else if (c === ',' && d === 0 && end === ',') return i;
    i++;
  }
  return i;
}
const key = p => p.reduce((a, x, i) => a + '{' + (i - 1) + '}' + x);
// Tek bir bağımsız değişkenin metni: düz dizgi, değişkensiz şablon ya da Tx`…`; başka ifadede null
function argText(a) {
  a = a.trim(); let m;
  if ((m = a.match(/^Tx\s*`/))) { const [e, p] = lit(a, m[0].length - 1); return e === a.length ? key(p) : null; }
  if (/^['"`]/.test(a)) { const [e, p] = lit(a, 0); return e === a.length && (a[0] !== '`' || p.length === 1) ? p[0] : null; }
  return null;
}
// Türkçe ve İngilizce metin alan çağrılar (fileW bilerek yok: dosya adları İngilizce kalır): ad → İngilizce bağımsız değişkenlerin sırası
const CALLS = { L: [1], L2: [1], L0: [1], Tx: [0], add: [2], also: [2], mark: [5, 7] };
export function scanJs(src) {
  const out = new Set(); let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === "'" || c === '"') { i = lit(src, i)[0]; continue; }
    if (c === '/' && src[i + 1] === '/') { const n = src.indexOf('\n', i); i = n < 0 ? src.length : n; continue; }
    if (c === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i) + 2; continue; }
    const pre = src[i - 1] || ' ';
    if (!/[\w$.]/.test(pre)) {
      const m = src.slice(i, i + 8).match(/^(\w+)\s*([(`])/), at = m && CALLS[m[1]];
      if (at && (m[2] === '(' || m[1] === 'Tx')) {
        if (m[2] === '`') { out.add(key(lit(src, i + m[0].length - 1)[1])); i += m[0].length - 1; continue; }
        const st = i + m[0].length, args = []; let a = st;
        while (args.length <= Math.max(...at)) { const e = expr(src, a, ','); args.push(src.slice(a, e)); if (src[e] !== ',') break; a = e + 1; }
        if (m[1] === 'Tx' || args.length > 1) for (const k of at) { const t = argText(args[k] ?? ''); if (t != null) out.add(t); }
        i = st; continue;
      }
      const e = src.slice(i, i + 4).match(/^en\s*:/); // {tr:'…',en:'…'} nesneleri
      if (e) { const st = i + e[0].length, z = expr(src, st, ','), t = argText(src.slice(st, z)); if (t != null && !/^,\s*(tr|de)\s*:/.test(src.slice(z, z + 6))) out.add(t); i = st; continue; } // her dili kendi içinde taşıyan nesneler hariç
    }
    if (c === '`') { // şablon: düz metin atlanır, ${…} içindeki ifadeler ayrıca taranır
      let j = i + 1; while (j < src.length && src[j] !== '`') { if (src[j] === '\\') j += 2; else if (src[j] === '$' && src[j + 1] === '{') { const e = expr(src, j + 2, '}'); for (const s of scanJs(src.slice(j + 2, e - 1))) out.add(s); j = e; } else j++; }
      i = j + 1; continue;
    }
    if (c === '/' && /[(,=:[!&|?{};]/.test(src.slice(Math.max(0, i - 40), i).trimEnd().slice(-1) || ';')) { // düzenli ifade
      let j = i + 1, k = false; while (j < src.length && src[j] !== '\n' && (k || src[j] !== '/')) { if (src[j] === '\\') j++; else if (src[j] === '[') k = true; else if (src[j] === ']') k = false; j++; }
      i = j + 1; continue;
    }
    i++;
  }
  return out;
}
const unent = s => s.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: '\u00a0' })[e]);
export function scanHtml(h) { return new Set([...h.matchAll(/<(\w+)[^>]*\bdata-tr="[^"]*"[^>]*>([^<]*)<\/\1>/g)].map(m => unent(m[2]))); }
// Sitede kullanılan bütün İngilizce metinler ve geldikleri dosyalar
export function usedStrings(root) {
  const files = [], walk = d => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) { if (!/i18n$/.test(p.replace(/\\/g, '/'))) walk(p); } else if (p.endsWith('.js')) files.push(p); } };
  walk(path.join(root, 'js'));
  const used = new Map(), add = (s, f) => { if (s.trim() && /[A-Za-z]/.test(s)) (used.get(s) || used.set(s, new Set()).get(s)).add(f); };
  for (const f of files) for (const s of scanJs(fs.readFileSync(f, 'utf8'))) add(s, path.relative(root, f).replace(/\\/g, '/'));
  for (const s of scanHtml(fs.readFileSync(path.join(root, 'index.html'), 'utf8'))) add(s, 'index.html');
  return used;
}
