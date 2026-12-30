// ===== Modellierte Köpfe, Haarsträhnen und Stofffalten =====
const glocke = (x, y, a, b, c, d) => Math.exp(-(((x - a) / c) ** 2) - (((y - b) / d) ** 2));
// Weiche Kurve durch Stützpunkte [y, a, b, …]
function weich(R, y) {
  const auf = R[0][0] < R.at(-1)[0]; let i = 0; while (i < R.length - 2 && (auf ? y > R[i + 1][0] : y < R[i + 1][0])) i++;
  const p1 = R[i], p2 = R[i + 1], p0 = R[i - 1] || p1, p3 = R[i + 2] || p2, h = p2[0] - p1[0] || 1e-6, t = clamp((y - p1[0]) / h), o = [y];
  for (let k = 1; k < 5; k++) { const a = p1[k] || 0, b = p2[k] || 0, q = p2[0] - p0[0], r = p3[0] - p1[0], m = q ? ((b - (p0[k] || 0)) / q) * h : 0, n = r ? (((p3[k] || 0) - a) / r) * h : 0, t2 = t * t, t3 = t2 * t; o.push((2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * m + (3 * t2 - 2 * t3) * b + (t3 - t2) * n); }
  return o;
}
// Schlauch mit glatter Silhouette; falt(y, w) verschiebt den Radius (Falten, Muskeln)
function rohr(R, seg = 16, n = 2, falt) {
  const Q = []; for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < n; j++) Q.push(weich(R, lerp(R[i][0], R[i + 1][0], j / n))); Q.push(R.at(-1).concat([0, 0, 0]).slice(0, 5).map(x => x || 0));
  const g = loft(Q, seg); if (!falt) return g; const p = g.attributes.position;
  Q.forEach(([y, , , cx, cz], r) => { for (let i = 0; i < seg; i++) { const j = r * seg + i, f = 1 + falt(y, i / seg * TAU); p.setX(j, cx + (p.getX(j) - cx) * f); p.setZ(j, cz + (p.getZ(j) - cz) * f); } }); g.computeVertexNormals(); return g;
}
const knick = (y, w, m, b, k, f = 120) => k * Math.sin(y * f + Math.sin(w * 2 + m * 9) * 1.7 + w) * Math.exp(-(((y - m) / b) ** 2));
const FALT = {
  arm: (y, w) => knick(y, w, 1.16, .075, .055, 135) + knick(y, w, 1.36, .05, .02, 90) + knick(y, w, .97, .04, .04, 190),
  bein: (y, w) => knick(y, w, .5, .075, .05, 120) + knick(y, w, .83, .07, .028, 95) + knick(y, w, .17, .07, .06, 165),
  rumpf: (y, w) => knick(y, w, 1.06, .075, .022, 110) + .035 * glocke(Math.abs(Math.sin(w)), y, .55, 1.36, .3, .06) * (Math.cos(w) > 0 ? 1 : .4) - .03 * Math.exp(-((Math.sin(w) / .16) ** 2)) * (Math.cos(w) > 0 ? .7 : 1.2) * smooth(1.08, 1.25, y) * (1 - smooth(1.4, 1.48, y))
};
// Gespiegeltes Gegenstück für Teile, die an festen Stellen modelliert sind
function gegen(g) { const h = g.clone(), p = h.attributes.position, n = h.attributes.normal, i = h.index.array; for (let k = 0; k < p.count; k++) { p.setX(k, -p.getX(k)); n.setX(k, -n.getX(k)); } for (let k = 0; k < i.length; k += 3) [i[k + 1], i[k + 2]] = [i[k + 2], i[k + 1]]; return h; }
const paar = (k, g, c, o = {}) => k.add(g, c, o).add(gegen(g), c, {...o, bone: MIRROR[o.bone] ?? o.bone});
const kipp = (g, a) => g.translate(0, -1.74, 0).rotateX(a).translate(0, 1.74, 0);
// ---------- Kopf ----------
// fa: Gesicht je Outfit. w Breite, k Kiefer, b Wangen, n Nase, l Lippen, br Brauen, a Augen, st Bartschatten, ba Vollbart, la Lächeln, i Augenfarbe
const GESICHT = {
  rebel: {w: 1, k: 1.02, b: 1, n: .95, l: 1, br: 1.1, a: 1.04, i: '#3a8fc8', la: .5},
  blue: {w: 1.1, k: 1.13, b: 2.6, n: .78, l: .95, br: .7, a: 1.12, i: '#6a4a2a', la: .75, kinn: .55, stirn: 1.02, rot: 1.5},
  redbull: {w: 1.02, k: 1.05, b: .9, n: 1.12, l: 1, br: 1.25, a: .98, i: '#5a3a22', la: 1, ba: 1, bc: '#24170f'},
  timgioh: {w: 1.01, k: 1.09, b: .85, n: 1.02, l: .95, br: 1.05, a: 1, i: '#4a7f8f', la: 1, st: .5, bc: '#3a281c'},
  king: {w: 1.02, k: 1.1, b: .85, n: 1.02, l: .95, br: 1.1, a: 1, i: '#8a6a2a', la: 1, st: .35, bc: '#3a281c'},
  viking: {w: 1.05, k: 1.12, b: 1, n: 1.2, l: .9, br: 1.5, a: .95, i: '#4f9fd0', la: .2, ba: 1.1, bc: '#c98a34'},
  magma: {w: 1.05, k: 1.12, b: 1, n: 1.2, l: .9, br: 1.5, a: .95, i: '#ffb030', la: 0},
  graffiti: {w: 1, k: 1, b: 1, n: .95, l: 1, br: 1, a: 1, i: '#3fa86a', la: .4},
  valkyrie: {w: .95, k: .86, b: 1, n: .72, l: 1.45, br: .62, a: 1.14, i: '#4fb8f0', la: .5, kinn: .8, lid: 1, rot: .8},
  amethyst: {w: .95, k: .86, b: 1, n: .72, l: 1.45, br: .62, a: 1.14, i: '#a45cf0', la: .5, kinn: .8, lid: 1, rot: .8}
};
const KOPFR = [[1.525, .045, .05, 0, .016], [1.545, .068, .074, 0, .016], [1.58, .088, .096, 0, .01], [1.63, .102, .111, 0, .003], [1.69, .108, .118, 0, -.004], [1.75, .101, .113, 0, -.007], [1.79, .074, .085, 0, -.007], [1.812, .02, .026, 0, -.007]];
function gesichtForm(fa) {
  const kf = y => 1 + (fa.k - 1) * glocke(0, y, 0, 1.572, 1, .05), an = [
    [.042, 1.673, .029, .02, -.0135], [.042, 1.706, .032, .0095, .0065 * fa.br], [.064, 1.638, .021, .017, .0062], [.055, 1.606, .023, .019, .0048 * fa.b], [.0135, 1.6262, .0075, .0065, .0085 * fa.n], [.036, 1.592, .008, .008, -.003]], mi = [
    [0, 1.678, .0095, .028, .0145 * fa.n], [0, 1.6345, .0125, .0135, .0225 * fa.n], [0, 1.613, .006, .008, -.0025], [0, 1.5985, .021, .0052, .0074 * fa.l], [0, 1.5838, .018, .0058, .0082 * fa.l], [0, 1.5915, .026, .0026, -.0062], [0, 1.572, .022, .006, -.0055], [0, 1.551, .021, .0135, .0118 * (fa.kinn ?? 1)], [0, 1.742, .05, .03, .0035]];
  const la = fa.la || 0, hub = (x, y) => la * .0044 * Math.min(1.5, (x / .024) ** 2) * glocke(0, y, 0, 1.592, 1, .017); // Mundwinkel nach oben
  const dz = (x, y) => { const X = Math.abs(x), ym = y - hub(x, y); let d = 0; for (const [a, b, c, e, h] of an) d += h * glocke(X, y, a, b, c, e); for (const [a, b, c, e, h] of mi) d += h * glocke(X, b < 1.6 && b > 1.578 ? ym : y, a, b, c, e); return d; };
  const R = y => { const q = weich(KOPFR, y); return [q[1] * fa.w * kf(y), q[2] * lerp(1, fa.k, .4 * smooth(1.64, 1.57, y)), q[4]]; };
  const z = (x, y) => { const [a, b, c] = R(y); return c + b * Math.sqrt(Math.max(0, 1 - (x / a) ** 2)) + dz(x, y); };
  const bart = (x, y, w) => { const X = Math.abs(x), W = Math.abs(w), lin = 1.6 + .062 * smooth(.55, 1.35, W), m = smooth(lin + .013, lin - .013, y) * (1 - smooth(1.62, 1.95, W)); const mund = glocke(X, y, 0, 1.5905, .0245, .0105); return Math.max(m * (1 - smooth(.35, .6, mund)), glocke(X, y, .012, 1.6095, .022, .0052) * .95); };
  return {R, dz, z, bart, hub};
}
function gesichtNetz(fa, skin) {
  const F = gesichtForm(fa), ys = [], ws = [], p = [], c = [], idx = [], S = col(skin), L = S.clone().lerp(col('#b8463f'), .42), W = S.clone().lerp(col('#e8584a'), .3), D = S.clone().multiplyScalar(.72), B = col(fa.bc || '#2b1b12'), q = new THREE.Color();
  for (let y = 1.525; y < 1.545; y += .007) ys.push(y); for (let y = 1.545; y < 1.722; y += .005) ys.push(y); for (let i = 0; i <= 6; i++) ys.push(1.722 + .09 * Math.sin(i / 6 * Math.PI / 2));
  for (let i = -14; i <= 14; i++) ws.push(Math.sign(i) * (Math.abs(i) / 14) ** 1.12 * 1.15); for (let i = 1; i < 10; i++) ws.push(1.15 + i / 10 * (TAU - 2.3));
  const N = ws.length; for (const y of ys) { const [a, b, cz] = F.R(y); for (const w0 of ws) { const w = w0 > Math.PI ? w0 - TAU : w0, s = Math.sin(w), k = Math.cos(w), v = smooth(-.05, .35, k); let x = s * a, z = cz + k * b + F.dz(x, y) * v; const m = F.bart(x, y, w), X = Math.abs(x);
    q.copy(S); q.lerp(W, clamp(glocke(X, y, .058, 1.632, .026, .02) * .55 * (fa.rot ?? 1) + glocke(X, y, 0, 1.633, .012, .01) * .4) * v); q.lerp(D, clamp(glocke(X, y, .042, 1.655, .022, .006) * .28 + glocke(X, y, .0095, 1.6215, .0045, .003) * .9 + glocke(X, y - F.hub(x, y), 0, 1.5915, .025, .0022) * .85) * v); q.lerp(L, clamp((glocke(X, y - F.hub(x, y), 0, 1.5985, .0225, .0048) + glocke(X, y - F.hub(x, y), 0, 1.584, .019, .0058)) * 1.05) * v);
    if (fa.lid) q.lerp(col('#9a4a72'), clamp(glocke(X, y, .042, 1.695, .024, .0065)) * .5 * v);
    if (fa.st) q.lerp(B, m * .34 * fa.st); if (fa.ba && m > .02) { const n = Math.sin(x * 420 + y * 260) * Math.sin(y * 510 - x * 190 + w * 9), h = m * (.0125 + n * .0036) * fa.ba * (1 + glocke(0, y, 0, 1.55, 1, .02) * .9); x += s * h; z += k * h; q.lerp(B.clone().multiplyScalar(1 + n * .35), smooth(.12, .5, m)); }
    p.push(x, y - (fa.ba ? m * smooth(1.575, 1.53, y) * .02 * fa.ba : 0), z); c.push(q.r, q.g, q.b); } }
  for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + (i + 1) % N; idx.push(a, b, b + N, a, b + N, a + N); } const n = p.length / 3; p.push(0, 1.52, .016, 0, 1.813, -.007); c.push(S.r, S.g, S.b, S.r, S.g, S.b); for (let i = 0; i < N; i++) { idx.push(n, (i + 1) % N, i, n + 1, n - N + i, n - N + (i + 1) % N); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function gesicht(k, id, s, skin) {
  const fa = {...GESICHT.rebel, ...(GESICHT[id] || {})}, F = gesichtForm(fa), A = fa.a * 1.17, ic = fa.i, hc = s.hc || '#2b1b12', o = {pat: 7, glow: .001}, ex = .0425 * fa.w, ey = 1.6725, ez = F.z(ex, ey) - .0048;
  k.add(gesichtNetz(fa, skin), skin, {pat: 7});
  // Augen: Augapfel, Iris mit dunklem Rand, Pupille, zwei Lichtpunkte, Lider und Wimpernkranz
  k.both(ball(.0245 * A, 16, 10), '#f4f6f8', {...o, at: [ex, ey, ez], s: [1.06, .82, .62], rot: [0, .16, 0]});
  k.both(ball(.0172 * A, 16, 10), ton(ic, .32), {...o, at: [ex - .001, ey - .0004, ez + .0082 * A], s: [1, 1.04, .56], rot: [0, .1, 0]}); k.both(ball(.0151 * A, 16, 10), ic, {...o, at: [ex - .001, ey - .0008, ez + .0094 * A], s: [1, 1.04, .56], rot: [0, .1, 0], top: ton(ic, .55)}); k.both(ball(.0079 * A, 10, 8), '#050507', {...o, at: [ex - .001, ey - .0006, ez + .0136 * A], s: [1, 1.05, .5]});
  k.both(ball(.0036, 8, 6), '#fff', {pat: 7, glow: 1.5, at: [ex + .0042, ey + .0055, ez + .0162 * A]}); k.both(ball(.0016, 6, 5), '#fff', {pat: 7, glow: 1.5, at: [ex - .0058, ey - .0052, ez + .0155 * A]});
  const lid = new THREE.SphereGeometry(.0262 * A, 20, 8, 0, TAU, 0, 1.12); k.both(lid, ton(skin, .97), {at: [ex, ey - .0005, ez - .0004], s: [1.07, .84, .66], rot: [.3, .16, -.06], pat: 7}); const un = new THREE.SphereGeometry(.0258 * A, 20, 6, 0, TAU, Math.PI - .86, .86); k.both(un, ton(skin, .95), {at: [ex, ey - .0002, ez - .0008], s: [1.07, .84, .64], rot: [-.24, .16, .04], pat: 7});
  k.both(tor(.0253 * A, fa.lid ? .0026 : .0017, 2.5, 18), '#17100d', {at: [ex, ey + .0004, ez + .0094 * A], rot: [-.22, .2, .3], s: [1.02, .7, 1]}); if (fa.lid) for (let i = 0; i < 4; i++) k.both(cone(.0022, .013, 4), '#17100d', {at: [ex + .012 + i * .0045, ey + .0165 - i * .0035, ez + .0085 - i * .0024], rot: [.5, 0, -.5 - i * .25]});
  // Brauen folgen der Stirn
  const br = []; for (let i = 0; i <= 8; i++) { const u = i / 8, x = ex - .024 + u * .053, y = 1.7065 + Math.sin(u * 2.5) * .0062 - u * .001; br.push([x, y, F.z(x, y) + .0022, (.003 + Math.sin(Math.min(1, u * 1.5 + .25) * 2.4) * .0042) * fa.br]); } paar(k, haarBand(br), ton(hc, .8), {bone: 3});
  // Ohren
  k.both(se(.0115, .029, .021, .85), skin, {at: [.1075 * fa.w, 1.655, -.008], rot: [0, .35, -.08], pat: 7}); k.both(tor(.0185, .0042, 4.4, 16), ton(skin, .96), {at: [.1165 * fa.w, 1.659, -.0075], rot: [0, 1.3, -.1], s: [.82, 1.25, 1], pat: 7}); k.both(se(.004, .012, .008, .9), ton(skin, .68), {at: [.1165 * fa.w, 1.655, -.004], rot: [0, .35, 0], pat: 7});
  return F;
}
function haarBand(L) { const p = [], idx = []; L.forEach(([x, y, z, h], i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; p.push(x + nx * h, y + ny * h, z - .001, x, y, z + .0034, x - nx * h, y - ny * h, z - .001); if (i) { const q = i * 3; idx.push(q - 3, q - 2, q + 1, q - 3, q + 1, q, q - 2, q - 1, q + 2, q - 2, q + 2, q + 1); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
// ---------- Haare: einzelne, spitz zulaufende Strähnen ----------
function straehne(p0, d0, len, w, o = {}) {
  const S = o.seg || 4, M = 5, p = [], idx = [], P = new V3(...p0), d = new V3(...d0).normalize(), z = new V3(0, 1.68, -.005), out = new V3(), q = new V3(), T = o.zu ? new V3(...o.zu) : null;
  for (let i = 0; i <= S; i++) { const u = i / S; out.copy(P).sub(z).normalize(); q.crossVectors(d, out).normalize(); out.crossVectors(q, d).normalize(); const r = w * (u < .25 ? .72 + u * 1.1 : 1 - ((u - .25) / .75) ** 1.7) + .0004, c = o.lock ? Math.sin(u * o.lock + (o.ph || 0)) * .008 : 0;
    for (let j = 0; j < M; j++) { const a = j / M * TAU; p.push(P.x + q.x * (Math.cos(a) * r + c) + out.x * Math.sin(a) * r * .5, P.y + q.y * (Math.cos(a) * r + c) + out.y * Math.sin(a) * r * .5, P.z + q.z * (Math.cos(a) * r + c) + out.z * Math.sin(a) * r * .5); }
    P.addScaledVector(d, len / S); d.y -= (o.g || 0) / S; if (T) d.lerp(T, (o.zk || .5) / S); d.normalize(); if (o.eng) { const e = q.copy(P).sub(z); e.x /= .92; const l = e.length(), R = o.eng; if (l < R) P.addScaledVector(e.normalize(), R - l); } }
  for (let i = 0; i < S; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M; idx.push(a, b, b + M, a, b + M, a + M); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function locke(x, y, z, h, r, dr) { const p = [], idx = [], S = 8, M = 4; for (let i = 0; i <= S; i++) { const u = i / S, a = u * 7.5 + dr, w = .0095 * Math.sin(Math.min(1, .3 + u * 1.2) * 2.7); const cx = x + Math.cos(a) * r, cz = z + Math.sin(a) * r, cy = y - u * h; for (let j = 0; j < M; j++) { const b = j / M * TAU; p.push(cx + Math.cos(a) * Math.cos(b) * w, cy + Math.sin(b) * w * 1.25, cz + Math.sin(a) * Math.cos(b) * w); } } for (let i = 0; i < S; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M; idx.push(a, b + M, b, a, a + M, b + M); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
function haare(k, s, skin, fa = GESICHT.rebel) {
  const hut = / (cap|icecrown) /.test(' ' + s.f + ' '), hc = s.hc, r = rngOf(77), W = fa.w || 1, ton3 = () => ton(hc, .78 + r() * .62), auf = (w, h, R = 1) => { const c = Math.cos(h), y = 1.7 + Math.sin(h) * .112 * R; return [Math.sin(w) * .108 * c * R * W, y, Math.cos(w) * .12 * c * R - .008]; };
  const kappe = (zu = 1, c = hc, y0 = 1.64, kp = -.27) => k.add(kipp(rohr([[y0, .104 * zu * W, .088 * zu, 0, -.034], [1.69, .1125 * zu * W, .111 * zu, 0, -.018], [1.745, .111 * zu * W, .119 * zu, 0, -.0085], [1.792, .088 * zu * W, .098 * zu, 0, -.007], [1.822, .045 * zu, .055 * zu, 0, -.007], [1.829, .012, .016, 0, -.007]], 24, 2), kp), c), seite = (c, y0 = 1.585) => k.add(rohr([[y0, .07 * W, .04, 0, -.055], [1.615, .1 * W, .066, 0, -.047], [1.66, .1105 * W, .094, 0, -.029], [1.705, .1135 * W, .112, 0, -.018], [1.73, .107 * W, .106, 0, -.016]], 26, 2), c);
  if (s.hair === 'spiky') { kappe(1.025); seite(ton(hc, .85)); for (let i = 0; i < 58; i++) { const w = r() * TAU, h = .5 + r() * 1.0, a = auf(w, h, .97), vorn = Math.cos(w); k.add(straehne(a, [Math.sin(w) * .65 + .12, .95, vorn * .4 + .5], .066 + r() * .03 + Math.max(0, vorn) * .02, .0175 + r() * .005, {g: .75, zu: [.35 + Math.sin(w) * .25, .15, .8], zk: .9}), ton3()); } for (let i = 0; i < 24; i++) { const w = Math.PI * (.52 + i / 23 * .96), a = auf(w, -.3 + (i * 5 % 4) * .18, 1); k.add(straehne(a, [Math.sin(w) * .7, -.35, Math.cos(w) * .7], .045 + r() * .015, .0165, {g: 1.2, eng: .113}), ton3()); } for (let i = 0; i < 11; i++) { const w = (i - 5) * .15; k.add(straehne(auf(w, .66, 1), [w * .5 + .25, .95, .95], .068 + r() * .025, .0155, {g: 1.7, zu: [.5, -.2, .5], zk: .8}), ton3()); } }
  if (s.hair === 'short' && hut) seite('#' + col(hc).lerp(col(skin), .3).getHexString(), 1.6);
  else if (s.hair === 'short') { const H = col(hc).lerp(col(skin), .32), hs = '#' + H.getHexString(); seite(hs, 1.6); kappe(1.012, ton(hc, .8), 1.685); for (let i = 0; i < 74; i++) { const w = r() * TAU, h = .42 + r() * 1.05, a = auf(w, h, .985); k.add(straehne(a, [Math.sin(w) * .35 + .35, .6, .85], .056 + r() * .022, .0145 + r() * .004, {g: 1.0, zu: [.55, .05, .7], zk: 1.1}), ton3()); } for (let i = 0; i < 15; i++) { const w = (i - 7) * .125; k.add(straehne(auf(w, .5, 1.01), [w * .4 + .28, 1.2, .7], .066 + r() * .018, .0145, {g: .95, zu: [.8, .25, .1], zk: 1}), ton3()); } }
  if (s.hair === 'pony') { seite(ton(hc, .86), 1.59); kappe(1.02, ton(hc, .9), 1.68, -.1); for (let i = 0; i < 70; i++) { const w = r() * TAU, h = .3 + r() * 1.2, a = auf(w, h, 1.0); k.add(straehne(a, [Math.sin(w) * .8 + .1, -.25, Math.cos(w) * .8 + .15], .055 + r() * .02, .0165 + r() * .004, {g: 1.1, eng: .1155}), ton3()); } for (let i = 0; i < 17; i++) { const w = (i - 8) * .118; k.add(straehne(auf(w, .62, 1.03), [w * .8 + .1, -.1, .85], .05 + r() * .012, .0145, {g: 1.5, eng: .1215, zu: [.25 + w, -.9, .3], zk: 1}), ton3()); } for (let i = 0; i < 20; i++) { const w = Math.PI * (.55 + i / 19 * .9); k.add(straehne(auf(w, .05, 1.0), [Math.sin(w) * .4, -.9, Math.cos(w) * .4], .05 + r() * .015, .016, {g: .8, eng: .113}), ton3()); } }
  if (s.hair === 'curly') { seite(ton(hc, .7), 1.57); for (let i = 0; i < 44; i++) { const w = Math.PI * (.36 + i / 43 * 1.28), e = (i * 7 % 5) / 4, R = .1 + e * .022, y = 1.725 - (i * 3 % 4) * .028; k.add(locke(Math.sin(w) * R * W, y, Math.cos(w) * (R + .008) - .006, .075 + r() * .06, .0095 + r() * .006, r() * 6), ton3()); } for (let i = 0; i < 9; i++) { const w = (i - 4) * .2; k.add(locke(Math.sin(w) * .1, 1.728, Math.cos(w) * .115, .025 + r() * .012, .009, r() * 6), ton3()); } }
  if (s.hair === 'long') { kappe(hut ? .97 : 1.03, hc, 1.63, 0); seite(ton(hc, .8), 1.5); for (let i = 0; i < 46; i++) { const w = Math.PI * (.4 + i / 45 * 1.2), a = auf(w, .1 + (i * 5 % 4) * .1, 1.05), hint = -Math.cos(w); k.add(straehne(a, [Math.sin(w) * .22, -1, Math.cos(w) * .2], .25 + r() * .08 + hint * .1, .021, {seg: 7, g: .4, eng: .121, lock: 7, ph: r() * 6, zu: [Math.sin(w) * -.1, -1, -.12], zk: .9}), ton3()); } for (const q of [1, -1]) for (let i = 0; i < 6; i++) k.add(straehne(auf(q * (.55 + i * .15), .28, 1.06), [q * .5, -1, .22 - i * .03], .19 + r() * .1, .0145, {seg: 7, g: .3, eng: .127, lock: 5, ph: i, zu: [-q * .12, -1, .06], zk: 1.1}), ton3()); }
}
// Hand: Handfläche, vier Finger mit je zwei Gliedern, Daumen
function hand(k, q, X, hc, b) {
  k.add(se(.03, .045, .044, .6, 14, 10), hc, {at: [q * X, .878, .004], bone: b}); const L = [.031, .036, .034, .027];
  for (let i = 0; i < 4; i++) { const z = .031 - i * .0205, l = L[i]; k.add(se(.0108, l * .62, .0112, .75, 8, 6), hc, {at: [q * (X - .002), .838 - l * .25, z], rot: [0, 0, -q * .16], bone: b}); k.add(se(.0098, l * .56, .0102, .75, 8, 6), hc, {at: [q * (X - .0125), .808 - l * .42, z], rot: [0, 0, -q * .62], bone: b}); }
  k.add(se(.0135, .026, .0145, .75, 8, 6), hc, {at: [q * (X - .014), .872, .046], rot: [-.55, 0, -q * .22], bone: b}); k.add(se(.0112, .021, .012, .8, 8, 6), hc, {at: [q * (X - .02), .842, .0595], rot: [-.2, 0, -q * .3], bone: b});
}
// Turnschuh: Sohle in zwei Lagen, Kappe, Zunge, Schnürung, Streifen
function schuh(k, q, s, fb) {
  const c = s.shoe, x = q * .106; k.add(se(.0535, .044, .068, .6, 14, 8), c, {at: [x, .078, -.008], bone: fb}); k.add(se(.054, .034, .088, .7, 14, 8), c, {at: [x, .062, .078], bone: fb}); k.add(se(.05, .03, .05, .75, 12, 6), ton(c, .82), {at: [x, .05, .122], bone: fb});
  k.add(se(.0595, .015, .132, .5, 18, 6), s.sole, {at: [x, .026, .044], bone: fb, glow: s.sg || 0}); k.add(se(.057, .009, .128, .5, 18, 4), ton(s.sole, .62), {at: [x, .009, .044], bone: fb}); k.add(se(.0555, .02, .02, .5, 10, 6), s.sole, {at: [x, .046, -.066], bone: fb});
  k.add(se(.021, .02, .05, .6, 10, 6), ton(c, 1.25), {at: [x, .108, .046], rot: [.42, 0, 0], bone: fb}); for (let i = 0; i < 4; i++) k.add(se(.03 - i * .001, .0042, .0062, .6, 6, 4), '#f2f3f5', {at: [x, .121 - i * .0125, .034 + i * .0205], rot: [.42, i % 2 ? .22 : -.22, 0], bone: fb});
  for (const e of [1, -1]) k.add(se(.004, .009, .04, .5, 8, 4), s.sg ? s.sole : ton(c, .6), {at: [x + e * .051, .066, .02], rot: [.5, 0, 0], bone: fb});
}
