// Vercel işlevi: CelesTrak verisinin önbellekli kopyası.  GET /api/celestrak?GROUP=active
// Neden: CelesTrak aynı IP'ye her grubu 2 saatte bir verir. Ortak ağdaki ziyaretçiler bu yüzden veri alamayabiliyordu.
// Yanıt Vercel'in CDN'inde 2 saat tutulur; CelesTrak'e bölge başına en çok 2 saatte bir istek gider.
// CelesTrak reddederse sunucunun bellekteki son kopyası, o da yoksa 502 döner; site o zaman doğrudan CelesTrak'i dener.
const GROUPS = new Set(['active', 'fengyun-1c-debris', 'cosmos-2251-debris', 'iridium-33-debris', 'cosmos-1408-debris', 'last-30-days', 'stations']);
const TWO_H = 7200e3, last = new Map(), blocked = new Map();

module.exports = async (req, res) => {
  const g = String((req.query && req.query.GROUP) || '');
  if (!GROUPS.has(g)) { res.setHeader('Cache-Control', 'public, max-age=3600'); return res.status(400).send('bilinmeyen grup'); }
  const send = (rec, sMax) => {
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Cache-Control', `public, max-age=0, s-maxage=${sMax}, stale-while-revalidate=86400, stale-if-error=86400`);
    res.setHeader('X-Fetched-At', String(rec.t));
    return res.status(200).send(rec.txt);
  };
  const old = last.get(g);
  if (old && Date.now() - old.t < TWO_H) return send(old, Math.max(60, Math.round((TWO_H - (Date.now() - old.t)) / 1000)));
  if (!(blocked.get(g) > Date.now())) {
    try {
      const r = await fetch(`https://celestrak.org/NORAD/elements/gp.php?GROUP=${g}&FORMAT=csv`, { signal: AbortSignal.timeout(20000) }), txt = await r.text();
      if (r.ok && txt.trimStart().startsWith('OBJECT_NAME')) { const rec = { txt, t: Date.now() }; last.set(g, rec); blocked.delete(g); return send(rec, 7200); }
      blocked.set(g, Date.now() + TWO_H);
    } catch (e) { blocked.set(g, Date.now() + 60e3); }
  }
  if (old) return send(old, 900);
  res.setHeader('Cache-Control', 'no-store');
  return res.status(502).send('CelesTrak verisi şu an alınamıyor');
};
