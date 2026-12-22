// Model geometrisi taraması (tests/browser.mjs): sayfanın içinde çalışır (page.evaluate(geomSweep, {kinds})); yalnız sayfadaki THREE ve buildModel'i kullanır.
// Geometry sweep of model kinds: runs inside the page; self-contained.
// A "part" is one source primitive: bakeModel merges primitives per material and keeps their index ranges in mesh.userData.sub.
// For each kind it returns
//   det: groups of parts whose bounding boxes are not within `near` × model size of the main body (floating parts); gap in model sizes
//   zf : faces of different parts that lie in one plane (within eps = 0.2 mm), face the same way and overlap: they flicker (z-fighting).
//        Area as a share of the model size squared; pairs that both rest on a third part's opposite face are hidden inside and skipped.
//   nan: parts with NaN positions/normals; inv: closed parts drawn inside-out (negative volume, i.e. mirrored winding, or normals pointing inwards)
//   out: drawn box vs stated box (userData.bb), inner parts outside the box
export function geomSweep({ kinds, seed = 1, near = 0.02, eps = 2e-4, zmin = 1e-5 } = {}) {
  const V = THREE.Vector3, out = {};
  const hidden = o => { for (let p = o; p; p = p.parent) if (p.visible === false && !p.userData.inner) return true; return false };
  const inner = o => { for (let p = o; p; p = p.parent) if (p.userData.inner || p.userData.sail) return true; return false };
  for (const k of kinds || Object.keys(MODEL_BUILD)) {
    const r = out[k] = { det: [], zf: [], nan: [], inv: [], out: [], tri: 0, parts: 0 };
    let m; try { m = buildModel(k, KIND_M[k] || 500, seed, ''); } catch (e) { r.err = String(e); continue; }
    m.scale.setScalar(1); m.updateMatrixWorld(true);
    const parts = [], all = new THREE.Box3(), a = new V(), b = new V(), c = new V(), n = new V(), vn = new V(), e1 = new V(), e2 = new V();
    m.traverse(o => { if (!o.isMesh || !o.geometry?.attributes?.position) return; const g = o.geometry, pos = g.attributes.position, na = g.attributes.normal, ix = g.index, inn = inner(o), hid = hidden(o);
      const mat = Array.isArray(o.material) ? o.material[0] : o.material, tag = (o.userData.k || mat?.name || g.type) + (o.parent?.userData.wing ? '@wing' : '');
      const ranges = o.userData.sub ? o.userData.sub.map((s, i) => [s[0], s[1], i]) : [[0, ix ? ix.count : pos.count, -1]];
      const Ms = o.isInstancedMesh ? Array.from({ length: o.count }, (_, i) => { const q = new THREE.Matrix4(); o.getMatrixAt(i, q); return q.premultiply(o.matrixWorld) }) : [o.matrixWorld];
      for (const [s0, cnt, si] of ranges) { const I = []; for (let j = s0; j < s0 + cnt; j++) I.push(ix ? ix.getX(j) : j);
        // NaN, closed-shape orientation (local space; the renderer flips the winding itself only for mirrored object matrices, not for baked ones)
        let bad = false; for (const i of I) if (!isFinite(pos.getX(i) + pos.getY(i) + pos.getZ(i)) || na && !isFinite(na.getX(i) + na.getY(i) + na.getZ(i))) { bad = true; break }
        const name = tag + (si >= 0 ? '#' + si : '') + (Ms.length > 1 ? '×' + Ms.length : '');
        if (bad) { r.nan.push(name); continue }
        if (!hid && mat && mat.side === THREE.FrontSide && I.length >= 12) {
          let x0 = 1 / 0, y0 = 1 / 0, z0 = 1 / 0, x1 = -1 / 0; for (const i of I) { x0 = Math.min(x0, pos.getX(i)); y0 = Math.min(y0, pos.getY(i)); z0 = Math.min(z0, pos.getZ(i)); x1 = Math.max(x1, pos.getX(i), pos.getY(i) - y0 + x0, pos.getZ(i) - z0 + x0) }
          const id = new Map(), w = new Map(), q = 131000 / Math.max(x1 - x0, 1e-6), Q = 131072; for (const i of I) if (!w.has(i)) { const s = (Math.round((pos.getX(i) - x0) * q) * Q + Math.round((pos.getY(i) - y0) * q)) * Q + Math.round((pos.getZ(i) - z0) * q); if (!id.has(s)) id.set(s, id.size); w.set(i, id.get(s)) }
          const E = new Map(); let vol = 0, inw = 0, tot = 0;
          for (let t = 0; t < I.length; t += 3) { const A = w.get(I[t]), B = w.get(I[t + 1]), C = w.get(I[t + 2]); if (A === B || B === C || A === C) continue;
            for (const e of [A * 67108864 + B, B * 67108864 + C, C * 67108864 + A]) E.set(e, (E.get(e) || 0) + 1);
            a.fromBufferAttribute(pos, I[t]); b.fromBufferAttribute(pos, I[t + 1]); c.fromBufferAttribute(pos, I[t + 2]); vol += a.dot(e1.copy(b).cross(c)) / 6;
            if (na) { n.subVectors(b, a).cross(e2.subVectors(c, a)); vn.fromBufferAttribute(na, I[t]).add(e1.fromBufferAttribute(na, I[t + 1])).add(e2.fromBufferAttribute(na, I[t + 2])); if (n.lengthSq() > 1e-14) { tot++; if (n.dot(vn) < 0) inw++ } } }
          let closed = E.size >= 6; if (closed) for (const [e, c1] of E) { const p = Math.floor(e / 67108864), qq = e - p * 67108864; if (c1 !== 1 || E.get(qq * 67108864 + p) !== 1) { closed = false; break } }
          if (closed && vol < 0) r.inv.push(name + ' winding inside-out');
          else if (tot && inw / tot > .5) r.inv.push(name + ` normals against winding ${Math.round(100 * inw / tot)}%`) }
        for (const M of Ms) { const box = new THREE.Box3(); for (const i of I) box.expandByPoint(a.fromBufferAttribute(pos, i).applyMatrix4(M)); if (box.isEmpty()) continue;
          const P = { o, M, I, pos, box, inn, hid, mat, name, k: o.userData.k || '' }; parts.push(P); if (!inn) all.union(box); r.tri += I.length / 3 } } });
    r.parts = parts.length; const S = all.getSize(new V()), D = S.length() || 1; r.size = [S.x, S.y, S.z].map(v => +v.toFixed(2));
    // (d) stated box vs drawn box
    const bb = m.userData.bb, vis = new THREE.Box3(); for (const P of parts) if (!P.inn && !P.hid) vis.union(P.box); const bs = bb.getSize(new V()), vs = vis.getSize(new V());
    for (let i = 0; i < 3; i++) if (Math.abs(vs.getComponent(i) - bs.getComponent(i)) > .03 * D) { r.out.push(`drawn ${vs.toArray().map(v => v.toFixed(2))} vs stated ${bs.toArray().map(v => v.toFixed(2))}`); break }
    const gr = bb.clone().expandByScalar(.02 * D); for (const P of parts) if (P.inn && !gr.containsBox(P.box)) r.out.push('inner part outside the box: ' + P.name);
    // (a) clusters by box proximity
    const vp = parts.filter(P => !P.inn && !P.hid), np = vp.length, up = vp.map((_, i) => i), f = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i };
    const ex = vp.map(P => P.box.clone().expandByScalar(near * D / 2)), ord = vp.map((_, i) => i).sort((i, j) => ex[i].min.x - ex[j].min.x);
    for (let x = 0; x < np; x++) for (let y = x + 1; y < np && ex[ord[y]].min.x <= ex[ord[x]].max.x; y++) if (ex[ord[x]].intersectsBox(ex[ord[y]])) up[f(ord[x])] = f(ord[y]);
    const C = new Map(); vp.forEach((P, i) => { const q = f(i); if (!C.has(q)) C.set(q, { box: new THREE.Box3(), ps: [] }); const z = C.get(q); z.box.union(P.box); z.ps.push(P) });
    const cl = [...C.values()].sort((p, q) => q.box.getSize(new V()).length() - p.box.getSize(new V()).length());
    for (const q of cl.slice(1)) { const sz = q.box.getSize(new V()).length(), ce = q.box.getCenter(new V()); const bd = (p, q) => Math.hypot(Math.max(0, p.min.x - q.max.x, q.min.x - p.max.x), Math.max(0, p.min.y - q.max.y, q.min.y - p.max.y), Math.max(0, p.min.z - q.max.z, q.min.z - p.max.z)); let d = 1 / 0, nb = null; for (const P of cl[0].ps) for (const Q of q.ps) { const x = bd(P.box, Q.box); if (x < d) { d = x; nb = [P, Q] } }
      r.det.push({ gap: +(d / D).toFixed(3), size: +(sz / D).toFixed(3), at: ce.toArray().map(v => +v.toFixed(2)), parts: [...new Set(q.ps.map(P => P.name))].slice(0, 4).join(' + '), n: q.ps.length, box: [q.box.min, q.box.max].map(p => p.toArray().map(v => +v.toFixed(3))), near: nb && [nb[0].name, [nb[0].box.min, nb[0].box.max].map(p => p.toArray().map(v => +v.toFixed(3))), nb[1].name, [nb[1].box.min, nb[1].box.max].map(p => p.toArray().map(v => +v.toFixed(3)))] }) }
    r.det.sort((p, q) => q.gap - p.gap);
    // (b) coincident faces of different parts: bucket triangles by plane, sweep in 2D, clip triangle pairs
    // pass 1: plane key of every triangle; pass 2 keeps only triangles whose plane (or the next one) holds triangles of two parts
    const qn = 60, qd = eps, NK = (x, y, z) => ((Math.round(x * qn) + 64) * 128 + Math.round(y * qn) + 64) * 128 + Math.round(z * qn) + 64, KS = 1048576, own1 = new Map(), keys = [];
    const tri = (P, t) => { a.fromBufferAttribute(P.pos, P.I[t]).applyMatrix4(P.M); b.fromBufferAttribute(P.pos, P.I[t + 1]).applyMatrix4(P.M); c.fromBufferAttribute(P.pos, P.I[t + 2]).applyMatrix4(P.M);
      n.crossVectors(e1.subVectors(b, a), e2.subVectors(c, a)); const ar = n.length() / 2; if (ar < 1e-9 * D * D) return null; n.normalize(); let sg = 1;
      if (n.x < -1e-6 || Math.abs(n.x) <= 1e-6 && (n.y < -1e-6 || Math.abs(n.y) <= 1e-6 && n.z < 0)) { n.negate(); sg = -1 } const d = n.dot(a); return [NK(n.x, n.y, n.z) * KS + Math.floor(d / qd) + KS / 2, sg, d] };
    const zp = vp.map(P => { const mt = P.mat; return !!mt && !mt.polygonOffset && mt.visible !== false && mt.colorWrite !== false && mt.opacity !== 0 });
    vp.forEach((P, pi) => { if (!zp[pi]) return; const K = new Float64Array(P.I.length / 3); for (let t = 0; t < P.I.length; t += 3) { const q = tri(P, t); K[t / 3] = q ? q[0] : -1; if (q) { const o = own1.get(q[0]); if (o === undefined) own1.set(q[0], pi); else if (o !== pi) own1.set(q[0], -2) } } keys[pi] = K });
    const multi = k => { const x = own1.get(k), y = own1.get(k + 1), z = own1.get(k - 1); if (x === undefined) return false; return x === -2 || y !== undefined && (y === -2 || y !== x) || z !== undefined && (z === -2 || z !== x) };
    const T = [];
    vp.forEach((P, pi) => { if (!zp[pi]) return; const two = P.mat.side === THREE.DoubleSide, K = keys[pi]; for (let t = 0; t < P.I.length; t += 3) { const k = K[t / 3]; if (k < 0 || !multi(k)) continue; const q = tri(P, t);
      T.push({ pi, two, sg: q[1], n: n.clone(), d: q[2], k, p: [a.clone(), b.clone(), c.clone()] }) } });
    const B = new Map(); for (const t of T) { if (!B.has(t.k)) B.set(t.k, []); B.get(t.k).push(t) }
    const clip = (P, Q) => { let o = P; for (let i = 0; i < 3 && o.length; i++) { const A = Q[i], Bq = Q[(i + 1) % 3], s = (x, y) => (Bq[0] - A[0]) * (y - A[1]) - (Bq[1] - A[1]) * (x - A[0]), w = s(Q[(i + 2) % 3][0], Q[(i + 2) % 3][1]) > 0 ? 1 : -1, r2 = [];
        for (let j = 0; j < o.length; j++) { const p = o[j], q = o[(j + 1) % o.length], sp = w * s(p[0], p[1]), sq = w * s(q[0], q[1]); if (sp >= 0) r2.push(p); if ((sp >= 0) !== (sq >= 0)) { const u = sp / (sp - sq); r2.push([p[0] + u * (q[0] - p[0]), p[1] + u * (q[1] - p[1])]) } } o = r2 }
      let A2 = 0; for (let j = 0; j < o.length; j++) { const p = o[j], q = o[(j + 1) % o.length]; A2 += p[0] * q[1] - q[0] * p[1] } clip.c = o.length ? [o.reduce((x, p) => x + p[0], 0) / o.length, o.reduce((x, p) => x + p[1], 0) / o.length] : null; return Math.abs(A2) / 2 };
    const inTri = (p, Q) => { let pos = 0, neg = 0; for (let i = 0; i < 3; i++) { const A = Q[i], B = Q[(i + 1) % 3], c = (B[0] - A[0]) * (p[1] - A[1]) - (B[1] - A[1]) * (p[0] - A[0]); if (c > 0) pos++; else if (c < 0) neg++ } return !(pos && neg) };
    const pair = new Map();
    for (const [s, L0] of B) { const nx = B.get(s + 1), L1 = nx ? L0.concat(nx) : L0, own = new Set(L0); if (L1.length < 2) continue;
      const N0 = L0[0].n, ax = Math.abs(N0.x) >= Math.abs(N0.y) && Math.abs(N0.x) >= Math.abs(N0.z) ? 0 : Math.abs(N0.y) >= Math.abs(N0.z) ? 1 : 2, u = (ax + 1) % 3, v = (ax + 2) % 3;
      for (const t of L1) if (!t.q || t.ax !== ax) { t.ax = ax; t.q = t.p.map(p => [p.getComponent(u), p.getComponent(v)]); t.bx = [Math.min(t.q[0][0], t.q[1][0], t.q[2][0]), Math.max(t.q[0][0], t.q[1][0], t.q[2][0]), Math.min(t.q[0][1], t.q[1][1], t.q[2][1]), Math.max(t.q[0][1], t.q[1][1], t.q[2][1])] }
      const L2 = [...L1].sort((p, q) => p.bx[0] - q.bx[0]);
      for (let i = 0; i < L2.length; i++) for (let j = i + 1; j < L2.length && L2[j].bx[0] < L2[i].bx[1]; j++) { const A = L2[i], Bt = L2[j]; if (A.pi === Bt.pi || !own.has(A) && !own.has(Bt)) continue;
        if (Math.abs(A.d - Bt.d) > qd || A.n.dot(Bt.n) < .9998 || A.sg !== Bt.sg) continue; if (A.bx[2] >= Bt.bx[3] || Bt.bx[2] >= A.bx[3]) continue;
        const ov = clip(A.q, Bt.q); if (ov < 1e-7 * D * D) continue; const cc = clip.c; if (L1.some(C => C.sg !== A.sg && C.pi !== A.pi && C.pi !== Bt.pi && Math.abs(C.d - A.d) <= qd && C.n.dot(A.n) > .9998 && inTri(cc, C.q))) continue; /* both lie on another solid's face: hidden inside */ const kk = Math.min(A.pi, Bt.pi) + '|' + Math.max(A.pi, Bt.pi), same3 = A.p.every(p => Bt.p.some(q => p.distanceToSquared(q) < qd * qd)); const e = pair.get(kk) || [0, 0]; e[same3 ? 1 : 0] += ov; pair.set(kk, e) } }
    for (const [s, [ov, dup]] of pair) { if (ov / D / D < zmin) { if (dup / D / D >= zmin) r.dup = (r.dup || 0) + 1; continue } const [i, j] = s.split('|').map(Number);
      r.zf.push({ area: +(ov / D / D).toFixed(5), m2: +ov.toFixed(4), dup: +(dup / D / D).toFixed(5), same: vp[i].k === vp[j].k, a: vp[i].name, b: vp[j].name, at: vp[i].box.getCenter(new V()).toArray().map(v => +v.toFixed(2)), ba: [vp[i].box.min, vp[i].box.max].map(p => p.toArray().map(v => +v.toFixed(3))), bb: [vp[j].box.min, vp[j].box.max].map(p => p.toArray().map(v => +v.toFixed(3))) }) }
    r.zf.sort((p, q) => (p.same - q.same) || q.area - p.area);
  }
  return out;
}
