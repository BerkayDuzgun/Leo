// Parça etiketlerinin bağlandığı nokta bir parçanın üstünde ya da içinde mi? (sayfada çalışır: page.evaluate(markScan, {...}))
// Her etiket noktası için en yakın parçanın sınır kutusuna uzaklık, model boyuna oranla döner. Dışarıdaki etiketler yalnız dış
// parçalara, "İçini göster" etiketleri bütün parçalara bakar. Birleştirilmiş ağlarda her özgün parçanın kutusu ayrı hesaplanır.
export function markScan({ kinds = [], own = [] }) {
  const out = [], V = new THREE.Vector3();
  const scan = (m, tag) => {
    m.scale.setScalar(1); m.position.set(0, 0, 0); m.quaternion.identity(); m.updateMatrixWorld(true);
    const len = m.userData.len, boxes = [];
    m.traverse(o => {
      if (!o.isMesh || !o.geometry?.attributes?.position) return; let inn = false; for (let q = o; q; q = q.parent) if (q.userData.inner) inn = true;
      const pos = o.geometry.attributes.position, idx = o.geometry.index, S = o.userData.sub || [[0, idx ? idx.count : pos.count]];
      for (const s of S) { const b = new THREE.Box3(); for (let j = s[0]; j < s[0] + s[1]; j++) b.expandByPoint(V.fromBufferAttribute(pos, idx ? idx.getX(j) : j)); boxes.push({ b: b.applyMatrix4(o.matrixWorld), inn }) }
    });
    for (const k of m.userData.marks) {
      let mi = false; for (let q = k.o; q; q = q.parent) if (q.userData.inner) mi = true;
      const P = k.v.clone().applyMatrix4(k.o.matrixWorld); let d = 1 / 0; for (const x of boxes) if (mi || !x.inn) d = Math.min(d, x.b.distanceToPoint(P));
      out.push({ tag, en: k.en, d: d / len });
    }
  };
  for (const k of kinds) { try { const m = buildModel(k, KIND_M[k] || 500, 7, '', {}); scan(m, k); disposeTree(m) } catch (e) { out.push({ tag: k, en: 'build', err: e.message }) } }
  const s0 = JSON.stringify({ m: S.m, sus: S.sus, img: S.img });
  for (const [kind, mt, prop] of own) { S.m.type = mt; S.sus.prop = prop; update(); try { const m = buildModel(kind, kind === 'cube' ? 8 : kind === 'mod' ? 8000 : LAST.mass, 7, 'OrbitTech', ourSpec()); scan(m, `own:${kind}/${mt}/${prop}`); disposeTree(m) } catch (e) { out.push({ tag: 'own:' + kind, en: 'build', err: e.message }) } }
  const s1 = JSON.parse(s0); Object.assign(S.m, s1.m); Object.assign(S.sus, s1.sus); Object.assign(S.img, s1.img); update();
  return out;
}
