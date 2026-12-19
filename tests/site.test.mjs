// Yayın dosyalarının tutarlılığı: güvenlik başlığındaki özetler, betik listesi, tek dosya derlemesi.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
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
  for (const u of ['celestrak.org', 'raw.githubusercontent.com', 'services.swpc.noaa.gov', 'api.frankfurter.dev', 'open.er-api.com', 'cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com']) assert.ok(csp.includes('https://' + u), u);
});
test('sayfanın çağırdığı yerel dosyaların hepsi var', () => {
  const f = [...html.matchAll(/(?:src|href)="((?:js|css)\/[^"]+)"/g)].map(m => m[1]); assert.ok(f.length > 25);
  for (const x of f) assert.ok(fs.existsSync(path.join(ROOT, x)), x);
});
