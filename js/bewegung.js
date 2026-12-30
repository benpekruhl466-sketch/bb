// ===== Körperbau, Laufzyklus, Fliegen und Gleitschirm =====
// Heldenhafte Maße: lange Beine, breite Schultern, schmale Taille, kleinerer Kopf. Alle Teile einer Figur werden gemeinsam verformt.
const HOEHE = [[-1, -1], [.1, .102], [.3, .33], [.5, .555], [.74, .815], [.92, 1.01], [1.08, 1.145], [1.25, 1.3], [1.44, 1.48], [1.52, 1.562], [4, 4.042]];
const BAU = {
  held: {x: [[-1, 1], [.92, .97], [1.05, .97], [1.15, 1.02], [1.32, 1.17], [1.43, 1.24], [1.475, 1.2], [1.51, 1], [4, 1]], z: [[-1, 1], [.92, 1.02], [1.04, .97], [1.32, 1.12], [1.42, 1.08], [1.5, 1], [4, 1]], sx: .024, arm: [[-1, 1], [.9, 1], [.98, 1.06], [1.1, 1.2], [1.19, 1.06], [1.28, 1.17], [1.38, 1.22], [1.47, 1.1], [4, 1.05]], hx: .006, bein: [[-1, 1], [.1, 1], [.16, 1], [.34, 1.14], [.48, 1.0], [.6, 1.02], [.8, 1.04], [.95, 1.0], [4, 1]], kopf: 1.03, hand: 1.13, fuss: 1.1},
  heldin: {x: [[-1, 1], [.8, 1.06], [.93, 1.1], [1.07, .84], [1.16, .87], [1.3, 1.0], [1.42, 1.0], [1.5, .95], [4, 1]], z: [[-1, 1], [.92, 1.06], [1.06, .88], [1.3, 1.08], [1.44, .98], [1.5, .95], [4, 1]], sx: .004, arm: [[-1, .92], [.92, .9], [1.1, .98], [1.2, .92], [1.38, 1.0], [4, 1]], hx: .006, bein: [[-1, 1], [.12, .95], [.34, 1.06], [.48, .95], [.8, 1.1], [.95, 1.05], [4, 1]], kopf: 1.04, hand: 1, fuss: 1.02}
};
const bauVon = id => id === 'blue' ? null : ['valkyrie', 'amethyst'].includes(id) ? BAU.heldin : BAU.held;
const teil = (T, y) => { let i = 0; while (i < T.length - 2 && y > T[i + 1][0]) i++; const a = T[i], b = T[i + 1]; return a[1] + (b[1] - a[1]) * smooth(a[0], b[0], y); };
const linie = (T, y) => { let i = 0; while (i < T.length - 2 && y > T[i + 1][0]) i++; const a = T[i], b = T[i + 1]; return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); };
const ARM_L = 1.06, SCHULTER = linie(HOEHE, 1.44);
function forme(B, k, x, y, z, o) {
  if (k >= 4 && k < 10) { const q = k < 7 ? 1 : -1, a = q * .232, f = teil(B.arm, y); o[0] += a + q * B.sx + (x - a) * f; o[1] += SCHULTER + (y - 1.44) * (y < 1.44 ? ARM_L : 1.05); o[2] += z * f; }
  else if (k >= 10) { const q = k < 13 ? 1 : -1, a = q * .104, f = teil(B.bein, y); o[0] += a + q * B.hx + (x - a) * f; o[1] += linie(HOEHE, y); o[2] += z * f; }
  else { o[0] += x * teil(B.x, y); o[1] += linie(HOEHE, y); o[2] += z * teil(B.z, y); }
  return o;
}
// Verformt fertige Figurenteile; gewichtet wie die Knochen, damit nichts aufreißt
function formeGeo(g, B) {
  if (!B || !g) return g; const P = g.attributes.position, N = g.attributes.normal, S = g.attributes.skinIndex, W = g.attributes.skinWeight, a = [0, 0, 0], b = [0, 0, 0];
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), w = W.getY(i), k = S.getX(i), l = S.getY(i); a[0] = a[1] = a[2] = 0; forme(B, k, x, y, z, a);
    if (w > .001 && l !== k) { b[0] = b[1] = b[2] = 0; forme(B, l, x, y, z, b); for (let q = 0; q < 3; q++) a[q] = a[q] * (1 - w) + b[q] * w; }
    P.setXYZ(i, a[0], a[1], a[2]);
    const m = w > .5 ? l : k, f = m >= 4 && m < 10 ? teil(B.arm, y) : m >= 10 ? teil(B.bein, y) : 0, nx = N.getX(i) / (f || teil(B.x, y)), ny = N.getY(i) / 1.06, nz = N.getZ(i) / (f || teil(B.z, y)), n = Math.hypot(nx, ny, nz) || 1; N.setXYZ(i, nx / n, ny / n, nz / n);
  }
  return g;
}
const gelenke = B => JOINT.map(([x, y, z, p], i) => B ? [...forme(B, i, x, y, z, [0, 0, 0]), p] : [x, y, z, p]);

// ---------- Laufen: acht Stützstellen je Schritt (0 = Fuß setzt auf) ----------
const LAUF = {
  renn: {o: [-.66, -.36, .1, .56, .66, .1, -.8, -1.08], k: [.34, .62, .5, .24, .8, 1.85, 1.95, .95], f: [-.12, -.24, -.58, -.28, .12, .35, .1, -.22]},
  geh: {o: [-.42, -.3, -.05, .25, .36, .12, -.28, -.48], k: [.08, .26, .16, .12, .52, 1.02, .85, .3], f: [.06, .04, -.1, -.24, -.2, .02, -.08, -.06]}
};
const reihe = (T, u) => { u = ((u % 1) + 1) % 1 * 8; const i = Math.floor(u), t = u - i, p = T[(i + 7) % 8], a = T[i % 8], b = T[(i + 1) % 8], c = T[(i + 2) % 8]; return a + .5 * t * (b - p + t * (2 * p - 5 * a + 4 * b - c + t * (3 * (a - b) + c - p))); };
const schritt = (w, u) => ['o', 'k', 'f'].map(n => lerp(reihe(LAUF.geh[n], u), reihe(LAUF.renn[n], u), w));

// ---------- Fliegen ----------
const FLUG = {
  // Freier Fall: flach mit offenen Armen; beim Stürzen Kopf voran, Arme am Körper
  dive(t, r, a) {
    const S = Math.sin, D = smooth(-26, -37, a.vy ?? -24), n = 1 - D, vw = clamp(a.vorw || 0, -.4, 1), se = clamp(a.seit || 0, -1, 1), tu = clamp(a.turn || 0, -3, 3), z1 = S(t * 19) * .035 + S(t * 31.3) * .02, z2 = S(t * 21 + 2) * .035 + S(t * 28.1) * .02, at = S(t * 1.7) * .06;
    r(4, .1 * n + .42 * D + z1, -.28 * n, (1.42 + at - se * .22) * n + .34 * D); r(5, -.25 * n - .12 * D, 0, .72 * n + z1 * 2); r(6, 0, 0, .25 * n);
    r(7, .1 * n + .42 * D + z2, .28 * n, -(1.42 + at + se * .22) * n - .34 * D); r(8, -.25 * n - .12 * D, 0, -.72 * n + z2 * 2); r(9, 0, 0, -.25 * n);
    r(10, .06 + .1 * n + z2, 0, .42 * n + .05 * D + se * .1); r(11, (.7 + at) * n + .1 * D + z2 * 2); r(12, .75); r(13, .06 + .16 * n + z1, 0, -.42 * n - .05 * D + se * .1); r(14, (.9 - at) * n + .16 * D + z1 * 2); r(15, .75);
    r(1, -.2 * n - .04 * D); r(2, -.16 * n, 0, -se * .1); r(3, -.62 * n - .5 * D, tu * .12);
    return {x: lerp(1.3 + .2 * vw, 2.12, D), r: clamp(-tu * .26 - se * .4, -.85, .85) + S(t * 1.1) * .06, y: S(t * 1.7) * .05};
  },
  // Am Gleitschirm: Hände fest an der Stange, Körper schwingt in Fahrtrichtung nach hinten aus
  glide(t, r, a) {
    const S = Math.sin, vw = clamp(a.vorw || 0, 0, 1), se = clamp(a.seit || 0, -1, 1), tu = clamp(a.turn || 0, -3, 3), au = a.auf || 0, sg = a.seil ? 1 : 0, q = S(t * 1.5) * .07, st = smooth(-8, -12, a.vy ?? -6), x = (.1 + .34 * vw + .2 * st) * (1 - au) - .55 * au + q * .4, si = -tu * .13 - se * .16 + S(t * 1.05) * .035;
    const A = -Math.PI - x + .2; r(4, A, 0, .34 * (1 - sg) - si); r(5, -.16, 0, -.62 * (1 - sg)); r(7, A, 0, -.34 * (1 - sg) - si); r(8, -.16, 0, .62 * (1 - sg));
    r(10, -.2 + q - 1.0 * au, 0, .08 - si * .8); r(11, .8 + .25 * vw + q + .7 * au); r(12, .5); r(13, .2 - q - .75 * au, 0, -.08 - si * .8); r(14, .42 + .3 * vw - q + .8 * au); r(15, .6);
    r(1, -.1 - .08 * vw + .3 * au); r(2, -.08, tu * .05); r(3, .1 - x * .55 + .22 * st, tu * .1); return {x, z: si};
  }
};
// Schirm so setzen, dass die Stange genau in den Händen liegt
const GRIFF = [new V3(), new V3(), new V3()];
function schirmAnHand(f, gl, eltern) {
  f.g.updateMatrixWorld(true); const [a, b, c] = GRIFF; f.b[6].localToWorld(a.set(0, -.105, .01)); f.b[9].localToWorld(b.set(0, -.105, .01)); a.add(b).multiplyScalar(.5);
  c.set(0, .12 * gl.scale.y, 0).applyQuaternion(gl.quaternion); if (eltern) { eltern.worldToLocal(a); } gl.position.copy(a).sub(c);
}
// ---------- Gleitschirm: gewölbte Luftkammern, offene Vorderkante, Leinen zur Stange ----------
function schirm(k, C) {
  const N = 11, Q = 4, M = 12, W = .8, tief = u => lerp(1.62, .95, Math.abs(u) ** 2.2), dick = s => .3 * (1.4845 * Math.sqrt(s) - .63 * s - 1.758 * s * s + 1.4215 * s ** 3 - .5075 * s ** 4) + .012;
  const ort = (u, s, o) => { const w = u * W, T = tief(u), z = (.5 - s) * T - Math.abs(u) ** 2 * .12, r = 2.42 + o; return [Math.sin(w) * r, -.62 + Math.cos(w) * r - s * .1, z]; };
  for (const oben of [1, 0]) for (let c = 0; c < N; c++) {
    const p = [], f = [], I = [], A = col(C[c % 2]).lerp(col('#0a0d14'), oben ? 0 : .22), B = col(C[2]), D = new THREE.Color();
    for (let i = 0; i <= Q; i++) for (let j = 0; j <= M; j++) { const s = (j / M) ** 1.35, u = ((c + i / Q) / N) * 2 - 1, b = Math.sin(i / Q * Math.PI), d = oben ? dick(s) + b * .055 * (1 - s * .5) : -b * .03; p.push(...ort(u, s, d)); D.copy(j <= 1 || j >= M - 1 ? B : A); if (i === 0 || i === Q) D.multiplyScalar(.62); f.push(D.r, D.g, D.b); }
    for (let i = 0; i < Q; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; oben ? I.push(a, a + 1, b, b, a + 1, b + 1) : I.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(f, 3)); g.setIndex(I); g.computeVertexNormals(); k.add(g, '#fff');
  }
  for (const q of [1, -1]) { const p = [], I = []; for (let j = 0; j <= 6; j++) { const s = j / 6, a = ort(q, s, .02), n = Math.sin(s * Math.PI) * .34; p.push(...a, a[0] + q * .03, a[1] - n, a[2] - n * .15); if (j) { const b = j * 2; I.push(b - 2, b - 1, b, b, b - 1, b + 1, b, b - 1, b - 2, b + 1, b - 1, b); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(I); g.computeVertexNormals(); k.add(g, C[2]); }
  const Y = new V3(0, 1, 0), stab = (A, B, r, c, o = {}) => { const d = B.clone().sub(A), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, d.clone().normalize())); k.add(cyl(r, r, d.length(), 5), c, {at: A.clone().add(B).multiplyScalar(.5).toArray(), rot: [e.x, e.y, e.z], ...o}); };
  for (const q of [1, -1]) { const H = new V3(q * .42, .12, 0), K = new V3(q * .5, .55, 0); stab(H, K, .009, '#20242c'); for (const u of [.25, .52, .78, .98]) for (const s of [.12, .72]) stab(K, new V3(...ort(q * u, s, -.01)), .0042, '#f2f5f8'); }
  k.add(cyl(.019, .019, .92, 12), '#2b3038', {at: [0, .12, 0], rot: [0, 0, 1.57], metal: .6}); for (const q of [1, -1]) k.add(cyl(.026, .026, .2, 12), C[0], {at: [q * .29, .12, 0], rot: [0, 0, 1.57]}).add(ball(.03, 10, 8), C[2], {at: [q * .46, .12, 0]});
}
