// ===== Start, Kamera-Bühnen, Eingaben, Hauptschleife =====
const R = new THREE.WebGLRenderer({canvas: $('#view'), antialias: true, powerPreference: 'high-performance'});
R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.02; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
let mode = 'load', last = 0;
// ---------- Tempo: hält die Bildrate, indem die Auflösung sich von selbst anpasst ----------
const TEMPO = {
  st: 0, hz: 60, n: 0, sum: 0, max: 0, gut: 0, sperre: 0, fps: 0, vor: 0, ab: 0, voll: true, buf: [],
  // je Stufe: [Bildpunkte je CSS-Punkt, Effekte an, Schatten an]
  L: [[[1, 0, 0], [.85, 0, 0], [.72, 0, 0], [.6, 0, 0], [.5, 0, 0]],
    [[1.5, 1, 1], [1.25, 1, 1], [1.05, 1, 1], [.9, 1, 1], [.78, 1, 1], [.8, 0, 1], [.68, 0, 0], [.55, 0, 0]],
    [[2, 1, 1], [1.7, 1, 1], [1.4, 1, 1], [1.15, 1, 1], [.95, 1, 1], [.9, 0, 1], [.7, 0, 0]]],
  liste() { const d = devicePixelRatio || 1; return this.L[SAVE.set.q].filter((l, i, a) => !(l[0] > d && a[i + 1] && a[i + 1][1] === l[1] && a[i + 1][0] >= d)); },
  neu() { this.st = SAVE.set.q === 0 ? 0 : Math.min(1, this.liste().length - 1); this.gut = this.sperre = this.ab = 0; this.voll = true; this.aus = false; this.leer(); },
  leer() { this.n = this.sum = this.max = 0; },
  ziel() { const z = SAVE.set.ziel || 'auto'; return z === '60' || this.hz < 85 ? 60 : z === '120' ? 120 : this.voll ? 120 : 60; },
  bild(raw) { // einmal je Bild; raw in Sekunden
    if (raw <= 0 || raw > .4) return; this.buf.push(raw); if (this.buf.length >= 90) { const b = [...this.buf].sort((a, c) => a - c); this.hz = Math.max(this.hz, Math.min(144, 1 / b[45])); this.buf.length = 0; }
    this.n++; this.sum += raw; this.max = Math.max(this.max, raw); if (this.sum < .75 || this.n < 12) return;
    const m = (this.sum - this.max) / (this.n - 1); this.fps = Math.round(this.n / this.sum); this.leer(); const Z = 1 / this.ziel(), A = this.liste(); if (this.sperre > 0) this.sperre--;
    if (m > Z * 1.16) { this.gut = 0; if (this.hz > 85 && (SAVE.set.ziel || 'auto') === 'auto' && this.voll && this.st >= 3) { this.voll = false; this.st = 1; quality(); return; }
      if (this.aus) return; if (!this.ab++) this.vor = m;
      if (this.st < A.length - 1) { this.st = Math.min(A.length - 1, this.st + (m > Z * 1.9 ? 2 : 1)); this.sperre = 30; quality(); }
      // Selbst die kleinste Stufe hilft nicht: dann bremst der Prozessor, also lieber wieder schärfer
      else if (m > this.vor * .93) { this.aus = true; this.st = Math.min(2, A.length - 1); quality(); } }
    else { this.ab = 0; if (++this.gut > 10 && this.sperre <= 0 && this.st > 0) { this.gut = 0; this.st--; this.sperre = 60; quality(); } }
  }
};
function quality() {
  const A = TEMPO.liste(), l = A[TEMPO.st = clamp(TEMPO.st, 0, A.length - 1)], q = SAVE.set.q; PP.off = !l[1]; const s = !!l[2]; R.setPixelRatio(Math.min(devicePixelRatio || 1, l[0])); size();
  if (W.sun) { const g = q > 1 ? 2048 : 1024, w = q > 1 ? 58 : 38, c = W.sun.shadow.camera; if (W.sun.castShadow !== s) W.sun.castShadow = s; if (W.sun.shadow.mapSize.x !== g) { W.sun.shadow.mapSize.set(g, g); W.sun.shadow.map?.dispose(); W.sun.shadow.map = null; } if (c.right !== w) { c.left = c.bottom = -w; c.right = c.top = w; c.updateProjectionMatrix(); } }
  const k = q + (l[1] ? 9 : 0); if (TEMPO.k !== k) { TEMPO.k = k; W.vegDirty = true; gx = fx0 = 1e9; } NAH.s = null; TEMPO.leer();
}
function size() { R.setSize(VW, VH, false); cam.aspect = VW / VH; cam.updateProjectionMatrix(); pins(); }
addEventListener('resize', size);

// ---------- Lobby-Bühne ----------
const L = {sc: new THREE.Scene(), lk: new THREE.Scene(), figs: [], rot: 0, vr: 0, t: 0, st: ''};
const BEAM_V = canvasTex(8, 64, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(255,255,255,.6)'); g.fillStyle = q; g.fillRect(0, 0, w, h); }, false);
function buildLocker() { const P = L.ls = studio(L.lk, 1.5, '#ffb04a'); L.lkl = P.licht; }
function clearFigs() { L.figs.forEach(o => { o.p.remove(o.f.g); o.sp?.forEach(m => m.parent.remove(m)); o.f.dispose(); }); L.figs = []; if (L.ex) { L.ex.parent?.remove(L.ex); L.ex = null; } }
function addFig(sc, skin, x, z, y, st, back = 'none', a = 0) { const f = new Figur(skin, back); f.g.position.set(x, y, z); f.g.rotation.y = a; sc.add(f.g); const o = {f, st, p: sc, a, em: 0}; if (sc.userData.sp) o.sp = spiegel(f, sc.userData.sp); L.figs.push(o); return o; }
function stage(t) {
  SHOW.wechsel(t);
  clearFigs(); L.rot = L.vr = 0; if (t !== 'lobby') L.fahrt = .55; if (t !== 'spind' && t !== 'preview') L.kam = null; const alt = L.lkS; L.lkS = null; const e = SAVE.eq, sk = e.skin.slice(5), bk = e.back.slice(5); L.st = t; const show = t === 'spind' ? ITEMS[UI.sel || e.skin] : t === 'preview' ? ITEMS[UI.prev] : null; for (const b of L.beams) b.visible = t !== 'sieg'; L.ps.keg.forEach(k => k.visible = true); if (extraStage(t)) { FX.init(EXTRA[t].S()); return; } FX.init(t === 'pass' ? L.ps.S : t === 'spind' || t === 'preview' ? L.lk : L.sc); if (t === 'pass') { stagePass(); return; }
  if (show) { const i = show, f = i.r === 'm' ? '#ff5ab4' : RAR[i.r].c; studioFarbe(L.ls, f); L.lkS = i.key; const neu = alt !== i.key && !RUHIG.matches; if (neu) { L.dreh = 1; const p = new V3(1.5, .05, 0); FX2.ring(p, f, 2.3, .6); FX2.strahl(p, f, .7, .8, 5); for (let q = 0; q < 34; q++) { const a = R1() * TAU, s = rnd(.5, 2); FX.p(1.5 + Math.sin(a) * .8, rnd(.2, .6), Math.cos(a) * .8, Math.sin(a) * s, rnd(1.5, 4), Math.cos(a) * s, pick1([f, '#fff']), rnd(.03, .06), rnd(.6, 1.2), 3); } } const o = addFig(L.lk, i.typ === 'skin' ? i.id : sk, 1.5, 0, .02, i.typ === 'emote' ? i.id : 'idle', i.typ === 'back' ? i.id : i.typ === 'skin' && i.key !== e.skin ? 'none' : bk, i.typ === 'back' ? 2.6 : i.typ === 'pick' ? .95 : -.15); if (i.typ === 'pick') { o.f.hold(pickMesh(i.id)); o.f.hand.rotation.x = 1.45; o.aim = 'pick'; } if (i.typ === 'glide') { o.st = 'glide'; o.f.g.position.y = .32; o.f.g.scale.setScalar(.78); L.ex = gliderMesh(i.id); o.f.g.add(L.ex); L.ex.position.y = 1.75; } return; }
  if (t === 'sieg') { const o = addFig(L.sc, sk, 0, .3, .1, 'sieg', bk); const T = trophyMesh(); T.scale.setScalar(1.15); T.rotation.x = 1.57 + 1.9; const h = new THREE.Group(); o.f.b[6].add(h); h.position.set(0, -.1, .05); h.add(T); UI.party.slice(0, MODES[SAVE.mode].team - 1).forEach((p, i) => addFig(L.sc, p[1], [-1.9, 1.9, -3][i], -.9, .1, 'jubel')); return; }
  auftritt();
}
// Bühne im Battle Pass: Podest, Lichtstrahlen, ausgewählte Belohnung in groß
function buildPass() { L.ps = studio(new THREE.Scene(), 0, '#ffd23a'); }
function belohnung(r) { // Münzstapel oder EP-Stern als 3D-Modell
  const k = new Kit(); if (r.coins) { const n = Math.min(9, 3 + Math.floor(r.coins / 60)); k.add(cyl(.46, .46, .1, 40), '#1f7ff0', {at: [0, .72, 0], rot: [1.57, 0, 0], metal: .4, glow: .25}).add(tor(.42, .045, TAU, 44), '#9fdcff', {at: [0, .72, .05], metal: .6}).add(tor(.42, .045, TAU, 44), '#9fdcff', {at: [0, .72, -.05], metal: .6}); for (const s of [-1, 1]) for (const q of [-1, 1]) k.add(box(.1, .46, .04), '#eaf8ff', {at: [q * .085, .72, s * .065], rot: [0, 0, -q * .36], glow: .5}); for (let i = 0; i < n; i++) { const a = i * 2.4; k.add(cyl(.2, .2, .055, 26), i % 2 ? '#1567d8' : '#3f9cff', {at: [Math.sin(a) * (.32 + i % 3 * .1), .035 + (i % 3) * .05, Math.cos(a) * (.32 + i % 3 * .1)], rot: [i % 3 * .12, 0, .1], metal: .7}); } }
  else { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + Math.PI / 2, q = i % 2 ? .27 : .6; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } const g = new THREE.ExtrudeGeometry(s, {depth: .12, bevelEnabled: true, bevelSize: .05, bevelThickness: .06, bevelSegments: 3}); k.add(g, '#5fd0ff', {at: [0, .72, -.06], metal: .3, glow: .35}).add(tor(.78, .02, TAU, 60), '#bff0ff', {at: [0, .72, 0], rot: [.3, .2, 0], glow: 3}); }
  return k.mesh();
}
function stagePass() {
  const n = UI.stufe, r = PASS[n - 1], i = r.item && ITEMS[r.item], S = L.ps.S, e = SAVE.eq; L.ps.farbe = i ? i.r === 'm' ? '#ff5ab4' : RAR[i.r].c : r.coins ? '#3f9cff' : '#b98aff'; studioFarbe(L.ps, L.ps.farbe);
  if (!i) { L.ex = belohnung(r); L.ex.y0 = .42; L.ex.scale.setScalar(1.15); L.ex.position.y = .42; S.add(L.ex); return; }
  if (i.typ === 'pick') { const g = new THREE.Group(), m = pickMesh(i.id); m.scale.setScalar(1.7); m.rotation.z = -.5; m.position.set(-.1, .1, 0); g.add(m); g.y0 = .75; L.ex = g; S.add(g); return; }
  if (i.typ === 'back' && i.id !== 'none') { const g = new THREE.Group(), m = meshOf(getBack(i.id)); m.scale.setScalar(1.75); m.position.set(0, -1.3 * 1.75, .2); m.rotation.y = Math.PI; g.add(m); g.y0 = 1.35; L.ex = g; S.add(g); return; }
  const o = addFig(S, i.typ === 'skin' ? i.id : e.skin.slice(5), 0, 0, .02, i.typ === 'emote' ? i.id : 'idle', 'none', -.35); if (i.typ === 'glide') { o.st = 'glide'; o.f.g.position.y = .4; o.f.g.scale.setScalar(.72); L.ex = gliderMesh(i.id); o.f.g.add(L.ex); L.ex.position.y = 1.75; }
}
function waffenBilder() { // kleine Bilder der echten Waffenmodelle für Anzeige und Meldungen
  const w = 192, h = 96, rt = new THREE.WebGLRenderTarget(w, h, {samples: 4}), S = TH.sc, C = new THREE.OrthographicCamera(-1, 1, .5, -.5, .1, 20), D = new Uint8Array(w * h * 4), cc = R.getClearColor(new THREE.Color()), ca = R.getClearAlpha(), bg = S.background; S.background = null; S.overrideMaterial = null; R.setClearColor(0, 0);
  for (const id of [...Object.keys(WEAPONS), 'pick']) { const o = id === 'pick' ? pickMesh(SAVE.eq.pick.slice(5)) : weaponMesh(id, 'g'), g = new THREE.Group(); g.add(o); if (id === 'pick') o.rotation.z = -.9; g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g), s = b.getSize(new V3()), m = b.getCenter(new V3()), seit = s.z > s.x; const L0 = Math.max(s.x, s.z), k = Math.max(L0 / 1.9, s.y / .92); S.add(g); C.position.copy(m).add(seit ? new V3(-8, 0, 0) : new V3(0, 0, 8)); C.zoom = 1 / k; C.updateProjectionMatrix(); C.lookAt(m); R.setRenderTarget(rt); R.clear(); R.render(S, C); R.readRenderTargetPixels(rt, 0, 0, w, h, D); S.remove(g); const c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d'), I = q.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = ((h - 1 - y) * w + x) * 4, z = (y * w + x) * 4; for (let j = 0; j < 3; j++) I.data[z + j] = Math.min(255, 255 * Math.pow(D[a + j] / 255, 1 / 2.2) * 1.2 + 26); I.data[z + 3] = D[a + 3]; } q.putImageData(I, 0, 0); let x0 = w, x1 = 0, y0 = h, y1 = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (I.data[(y * w + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const bw = x1 - x0 + 1, bh = y1 - y0 + 1, z = document.createElement('canvas'), f = Math.min(150 / bw, 150 / bh); z.width = z.height = 128; const e = z.getContext('2d'); e.translate(64, 64); if (id !== 'pick') e.rotate(-.5); e.imageSmoothingQuality = 'high'; e.shadowColor = '#fff'; e.shadowBlur = 3; const sk = id === 'pick' ? .75 : bw / bh > 4 ? .92 : .8; e.scale(sk, sk * (bw / bh > 3.4 ? 1.25 : 1)); e.drawImage(c, x0, y0, bw, bh, -bw * f / 2, -bh * f / 2, bw * f, bh * f); WIMG[id] = z.toDataURL(); }
  R.setRenderTarget(null); R.setClearColor(cc, ca); S.background = bg; rt.dispose();
}
function stageEmote() { const o = L.figs[0]; if (o) { o.em = 3.4; o.f.T = 0; o.emN = SAVE.eq.emote.slice(6); NET.emote(o.emN); L.figs.slice(1).forEach(q => { q.em = 3; q.emN = pick1(Object.keys(EMO)); }); } }
const funken2 = dt => { const r0 = ITEMS[UI.sel || SAVE.eq[UI.kind || 'skin']]?.r; if ((r0 === 'l' || r0 === 'm') && R1() < dt * (r0 === 'm' ? 60 : 30)) { const t = W.time.value * 1.9 + (R1() < .5 ? 0 : Math.PI), h = (W.time.value * .55 + R1() * .08) % 1; FX.p(1.5 + Math.cos(t) * .82, .05 + h * 2.3, Math.sin(t) * .82, 0, .12, 0, r0 === 'm' ? pick1(['#ffd23a', '#ff6ab8', '#a86cff', '#5fe0ff']) : pick1(['#ffb04a', '#fff0b0']), rnd(.03, .055), rnd(.7, 1.3), 0); } if (R1() < dt * 14) { const a = R1() * TAU, q = rnd(1, 2.2); FX.p(1.5 + Math.cos(a) * q, .04, Math.sin(a) * q, 0, rnd(.3, 1.1), 0, R1() < .3 ? '#fff' : '#' + L.ls.c.value.getHexString(), rnd(.015, .035), rnd(1.6, 3), 0); } };
function pins() { if (UI.tab !== 'lobby' || mode !== 'menu') return; for (const b of document.querySelectorAll('.pin')) { const n = +b.dataset.pin, q = n < 0 ? [0, 0] : LPOS[n], v = new V3(q[0], b.classList.contains('leer') ? 1.05 : n < 0 ? 2.3 : 2.12, q[1]).project(cam), s = $('#screen'); let X = (v.x + 1) / 2 * VW - s.offsetLeft; const l = $('#lq'), r = $('#lr'); if (n >= 0 && l && r && cam.aspect > 1.3) X = clamp(X, l.offsetLeft + l.offsetWidth + 34, r.offsetLeft - 34); b.style.transform = `translate(${X.toFixed(1)}px,${((1 - v.y) / 2 * VH - s.offsetTop).toFixed(1)}px) translate(-50%,-50%)`; } }
let fwT = 0;
function stepMenu(dt) {
  L.t += dt; W.time.value += dt; const lk = L.st === 'spind' || L.st === 'preview', ps = L.st === 'pass', ex = EXTRA[L.st], sg = L.st === 'sieg'; L.rot += L.vr * dt; L.vr *= Math.exp(-dt * 3);
  for (const o of L.figs) { if (L.st === 'lobby' && stepFigur(o, dt)) continue; if (o.em > 0) o.em -= dt; o.f.pose(o.em > 0 ? o.emN : o.st, dt, {v: 0, lobby: 1, fast: o.fast || 9, land: o.land || 0, aim: o.aim, swing: o.swing ?? 0, swN: o.swN, u: o.u, vorw: .5, turn: Math.sin(L.t * 1.1) * .9}); if (o.st === 'glide' && L.ex && L.ex.parent === o.f.g) schirmAnHand(o.f, L.ex, o.f.g); } if (L.figs[0]) L.figs[0].f.g.rotation.y = L.figs[0].a + L.rot + (L.dreh > 0 ? L.dreh ** 3 * TAU : 0); L.dreh = Math.max(0, (L.dreh || 0) - dt * 1.25); L.ps.keg.forEach((k, i) => k.rotation.z = (i ? 1 : -1) * (.1 + Math.sin(L.t * .7 + i) * .24)); if (lk) { L.ls.keg.forEach((k, i) => k.rotation.z = (i ? 1 : -1) * (.1 + Math.sin(L.t * .7 + i) * .24)); funken2(dt); } spiegelEx();
  const nar = clamp(1.7 / cam.aspect, 1, 1.6); let fov = 33;
  if (ex) { ex.step(dt); fov = ex.fov || 33; }
  else if (lk) { // Kamera fährt je nach Rubrik an die passende Stelle
    const y = ITEMS[L.lkS]?.typ || 'skin', Z = {skin: [5.5, 1.42, .98], pick: [5.0, 1.4, .98], back: [4.9, 1.6, 1.0], glide: [9.8, 1.7, 1.88], emote: [5.6, 1.3, .98]}[y], q = L.kam ||= [7.5, 1.8, 1.1], k = RUHIG.matches ? 1 : 1 - Math.exp(-dt * 4.5); for (let i = 0; i < 3; i++) q[i] = lerp(q[i], Z[i], k); const x = 1.5 - q[0] * (cam.aspect > 1.4 ? .165 : 0); cam.position.set(x + Math.sin(L.t * .3) * .05, q[1], q[0] * Math.sqrt(nar)); cam.lookAt(x, q[2], 0); }
  else if (ps) { const br = cam.aspect > 1.5 ? .95 : .55; cam.position.set(-br + Math.sin(L.t * .3) * .05, 1.5, (VH <= 560 ? 7.6 : 6.9) * Math.sqrt(nar)); cam.lookAt(-br, VH <= 560 ? .72 : .84, 0); if (L.ex && !L.figs.length) { L.ex.rotation.y += dt * .8 + L.vr * dt; L.ex.position.y = L.ex.y0 + Math.sin(L.t * 1.6) * .04; } if (R1() < dt * 14) { const a = R1() * TAU; FX.p(Math.cos(a) * 1.3, .1, Math.sin(a) * 1.3, 0, rnd(.4, 1.1), 0, L.ps.farbe, .03, 2.4, 0); } }
  else if (sg) { cam.position.set(Math.sin(L.t * .25) * .25, 1.0, 7.6); cam.lookAt(0, 1.95, 0); fwT -= dt; if (fwT < 0) { fwT = rnd(.35, .8); const p = new V3(rnd(-7, 7), rnd(4.4, 7), rnd(-9, -5)), c = pick1([['#ff9ae8', '#fff'], ['#ffe27a', '#fff'], ['#9ad0ff', '#fff'], ['#c89aff', '#ffd0f0']]); for (let i = 0; i < 75; i++) { const a = R1() * TAU, b = Math.acos(rnd(-1, 1)), s = rnd(2.4, 3); FX.p(p.x, p.y, p.z, Math.sin(b) * Math.cos(a) * s, Math.cos(b) * s, Math.sin(b) * Math.sin(a) * s, c[i % 2], .1, rnd(.9, 1.5), 1.3); } SND.play('firework'); } for (let i = 0; i < 2; i++) FX.p(rnd(-5, 5), 5.4, rnd(-2, 2.5), rnd(-.5, .5), -1, rnd(-.3, .3), pick1(['#ff4f7a', '#ffd23a', '#4fb8ff', '#6fe07a', '#c07aff']), .075, 3.6, .25); }
  else { lobbyKamera(dt, nar); }
  SHOW.menue(dt);
  if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); } cp.fov = 68; FX.step(dt); L.sky.position.copy(cam.position); if (!lk && !ps && !ex) stepLobby(dt); L.beams.forEach((b, i) => b.material.opacity = .2 + Math.sin(L.t * 2 + i) * .06);
  thumbs(); bild(ex ? ex.S() : lk ? L.lk : ps ? L.ps.S : L.sc, cam); if (L.st === 'lobby') pins();
}
// ---------- Vorschaubilder aus den echten 3D-Modellen ----------
const TH = {c: {}, q: [], sc: new THREE.Scene(), cam: new THREE.PerspectiveCamera(28, 1, .1, 50)}; { const a = new THREE.DirectionalLight('#fff', 3); a.position.set(-3, 5, 6); const b = new THREE.DirectionalLight('#cfe0ff', 2.4); b.position.set(4, 3, -5); TH.sc.add(a, b, new THREE.HemisphereLight('#fff', '#8890a8', 1.7)); }
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const thumb = k => { if (TH.c[k]) return TH.c[k]; if (!TH.q.includes(k)) TH.q.push(k); return BLANK; };
function thumbs() {
  if (!TH.q.length || (TH.w = (TH.w || 0) + 1) % 3) return; const k = TH.q.shift(); const i = ITEMS[k], S = TH.sc, C = TH.cam, N = 260; let o, f; S.background = null; S.overrideMaterial = null; C.position.set(0, 1.45, 3.6); C.lookAt(0, 1.38, 0);
  if (i.typ === 'skin') { f = new Figur(i.id); f.pose('idle', 1); f.pose('idle', 1); f.g.rotation.y = -.3; o = f.g; C.position.set(0, 1.5, 3); C.lookAt(0, 1.4, 0); } else if (i.typ === 'emote') { f = new Figur('rebel'); f.T = {salto: .62, winken: .2, dreh: .1, verbeugen: 1.4}[i.id] || .28; for (let q = 0; q < 6; q++) f.pose(i.id, .02, {fast: 99}); f.g.rotation.y = -.5; o = f.g; C.position.set(0, 1.1, 5.4); C.lookAt(0, 1.05, 0); S.overrideMaterial = new THREE.MeshBasicMaterial({color: '#fff'}); }
  else if (i.typ === 'pick') { o = pickMesh(i.id); o.rotation.set(0, 1.2, -.65); o.position.set(-.13, 1.12, 0); C.position.set(0, 1.35, 2.4); C.lookAt(0, 1.35, 0); } else if (i.typ === 'glide') { o = gliderMesh(i.id); o.rotation.set(-.35, 2.6, .12); C.position.set(0, .75, 7.6); C.lookAt(0, .65, 0); } else { if (i.id === 'none') { f = new Figur('rebel'); f.pose('idle', 1); o = f.g; } else o = meshOf(getBack(i.id)); o.rotation.y = 2.7; C.position.set(0, 1.35, 2.3); C.lookAt(0, 1.3, 0); }
  S.add(o); // eigenes Bild mit durchsichtigem Hintergrund, die Karte dahinter kommt aus dem CSS
  const rt = TH.rt ||= new THREE.WebGLRenderTarget(N, N, {samples: 4}), D = TH.D ||= new Uint8Array(N * N * 4), cc = R.getClearColor(new THREE.Color()), ca = R.getClearAlpha(), au = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = false; R.setClearColor(0, 0); R.setRenderTarget(rt); R.clear(); R.render(S, C); R.readRenderTargetPixels(rt, 0, 0, N, N, D); R.setRenderTarget(null); R.setClearColor(cc, ca); R.shadowMap.autoUpdate = au;
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), I = g.createImageData(N, N), Q = I.data; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = ((N - 1 - y) * N + x) * 4, z = (y * N + x) * 4, A = D[a + 3]; if (!A) continue; const m = 255 / A; Q[z] = TLUT[Math.min(255, D[a] * m | 0)]; Q[z + 1] = TLUT[Math.min(255, D[a + 1] * m | 0)]; Q[z + 2] = TLUT[Math.min(255, D[a + 2] * m | 0)]; Q[z + 3] = A; } g.putImageData(I, 0, 0); TH.c[k] = c.toDataURL('image/webp', .9); S.remove(o); f?.dispose(); document.querySelectorAll(`img[data-th="${k}"]`).forEach(m => m.src = TH.c[k]);
}
const TLUT = Uint8Array.from({length: 256}, (_, i) => { const x = i / 255 * .92, y = x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14); return clamp(Math.pow(y, 1 / 2.2)) * 255; });
// ---------- Match starten / verlassen ----------
function start(m, mit) { if (!mit) m = NET.plan(m); NET.melde(); SND.play('ready'); lockMouse(); ACT.close(); $('#menu').hidden = true; mode = 'wait'; $('#load').hidden = false; REGIE.laden(m); put('#lt', MODES[m].n + ' wird vorbereitet'); $('#load .pb i').style.width = '60%'; clearFigs();
  setTimeout(() => { endMatchClean(1); FX.init(W.scene); waffenBilder(); { const z = isT(m) ? 0 : NET.an ? NET.se % 4 : (SAVE.stats.matches || 0) % 4; tageszeit(z); WU.serie = 0; WU.slow = 0; WU.ge = 0; } startMatch(m); if (UI.mark && !isT(m)) G.mark = {...UI.mark}; const sk = [...new Set(G.ents.map(e => e.skin))]; sk.forEach(getSkin); IN.fire = IN.aim = false; IN.k = {}; IN.mx = IN.my = 0; $('#hud').hidden = false; REGIE.auf(m); $('#bigwin').hidden = true; mode = 'match'; hudInv(); if (isT(m)) banner('Trainingsinsel', 'Waffen liegen vor dir. ' + (IN.touch ? 'Bauen' : 'Q') + ' schaltet den Baumodus ein.'); }, 60); }
function leave() { $('#pause').hidden = true; if (G && !G.tr && !G.saved) { G.place ||= G.me.alive ? teamsAlive() : G.me.place; if (G.me.alive) G.place = teamsAlive(); G.win = false; finishMatch(); } else if (G) save(); toMenu('lobby'); }
function toMenu(t) { document.exitPointerLock?.(); endMatchClean(); $('#hud').hidden = true; $('#bigmap').hidden = true; $('#pause').hidden = true; $('#menu').hidden = false; mode = 'menu'; L.fahrt = 0; L.da = null; SND.music('lobby'); SND.wind(0, 400); go(t); }
function resume() { $('#pause').hidden = true; lockMouse(); mode = 'match'; last = performance.now(); }
function pause() { if (mode !== 'match' || !G || G.over) return; if (!NET.an) mode = 'pause'; IN.fire = IN.aim = false; IN.k = {}; $('#pause').hidden = false; document.exitPointerLock?.(); }
// ---------- Eingaben ----------
function lockMouse() { if (IN.touch) return; try { const p = $('#view').requestPointerLock?.(); p?.catch?.(() => { IN.noLock = true; }); } catch { IN.noLock = true; } }
document.addEventListener('pointerlockchange', () => { const l = document.pointerLockElement === $('#view'); if (IN.lock && !l && mode === 'match' && !UI.map && G && !G.over && G.me.alive) pause(); IN.lock = l; if (l) IN.noLock = false; });
document.addEventListener('pointerlockerror', () => IN.noLock = true);
const typing = e => /INPUT|SELECT|TEXTAREA/.test(e.target.tagName);
addEventListener('keydown', e => {
  if (typing(e)) return; const k = e.key.toLowerCase(); if (mode !== 'match') { if (k === 'escape') { if (!$('#modal').hidden) ACT.close(); else if (mode === 'pause') resume(); } if (mode === 'menu' && UI.tab === 'lobby' && $('#modal').hidden && k === 'e') stageEmote(); return; }
  if ([' ', 'tab', 'arrowup', 'arrowdown', '/', "'"].includes(k)) e.preventDefault(); if (e.repeat) return; const K = IN.k; K[k] = 1; const me = G.me;
  if (k === ' ') K.jumpP = 1; if (k === 'c' || k === 'control') K.crouchP = 1; if (k === 'escape') UI.map ? toggleMap() : pause(); if (k === 'm' || k === 'tab') toggleMap(); if (!me.alive || me.st !== 'ground') return;
  if (k === 'e') useKey(); if (k === 'r') reload(); if (k === 'f') selectSlot(-1); if (k === 'q') toggleBuild(); if (k === 't') { G.mat = {wood: 'stone', stone: 'metal', metal: 'wood'}[G.mat]; hudMats(); } if (k === 'x') dropSlot(); if (k === 'b') doEmote();
  const n = +k; if (n >= 1 && n <= 5) { if (G.build) { if (n < 5) G.build = n; } else selectSlot(n - 1); }
});
addEventListener('keyup', e => { const k = e.key.toLowerCase(); IN.k[k] = 0; if (k === 'shift') for (const q of 'wasd') 0; });
addEventListener('blur', () => { IN.k = {}; IN.fire = IN.aim = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
const doEmote = () => { G.emote = G.emote ? null : SAVE.eq.emote.slice(6); if (G.emote && G.me.fig) G.me.fig.T = 0; };
function toggleBuild() { G.build = G.build ? 0 : 1; G.heal = null; G.emote = null; SND.play('swap'); hudInv(); }
function toggleMap() { UI.map = !UI.map; $('#bigmap').hidden = !UI.map; if (UI.map) { document.exitPointerLock?.(); IN.fire = false; drawMap($('#bigmap canvas'), true); } else lockMouse(); }
$('#bigmap canvas').addEventListener('click', e => { G.mark = {x: (e.offsetX / e.target.clientWidth - .5) * 1280, z: (e.offsetY / e.target.clientHeight - .5) * 1280}; SND.play('ui'); drawMap(e.target, true); });
$('#bigmap').addEventListener('click', e => { if (e.target.id === 'bigmap' || e.target.tagName === 'P') toggleMap(); });
const lookBy = (dx, dy, s) => { const q = SAVE.set.sens * s * (cam.fov / 68); IN.yaw -= dx * q; IN.pitch = clamp(IN.pitch - dy * q, -1.35, 1.35); };
addEventListener('mousemove', e => { if (mode === 'match' && !UI.map && !IN.touch && (IN.lock || IN.noLock)) lookBy(e.movementX, e.movementY, .0023); });
$('#view').addEventListener('mousedown', e => { SND.init(); if (mode === 'match' && !IN.touch && !UI.map) { if (!IN.lock && !IN.noLock) { lockMouse(); return; } if (!IN.lock) lockMouse(); if (e.button === 0) IN.fire = true; if (e.button === 2) { if (G.build) G.build = G.build % 4 + 1; else IN.aim = true; } } });
addEventListener('mouseup', e => { if (IN.touch) return; if (e.button === 0) IN.fire = false; if (e.button === 2) IN.aim = false; }); addEventListener('contextmenu', e => e.preventDefault());
addEventListener('wheel', e => { if (mode !== 'match' || UI.map || !G.me.alive) return; const d = Math.sign(e.deltaY); if (G.build) { G.build = (G.build - 1 + d + 4) % 4 + 1; return; } let i = G.me.slot; for (let n = 0; n < 6; n++) { i = (i + 1 + d + 6) % 6 - 1; if (i < 0 || G.me.inv[i]) break; } selectSlot(i); }, {passive: true});
{ let dx = null, px, py; const v = $('#screen'); v.addEventListener('pointerdown', e => { if (e.target.closest('button,#lk,.pan,.wrap,#kart')) return; dx = e.pointerId; px = PX(e); }); addEventListener('pointermove', e => { if (e.pointerId === dx && mode === 'menu') { L.vr = (PX(e) - px) * .45; px = PX(e); } }); addEventListener('pointerup', () => dx = null); addEventListener('pointercancel', () => dx = null); }
// Touch
function touchOn() { if (IN.touch) return; IN.touch = true; document.body.classList.add('touch'); $('#touch').hidden = false; }
if (matchMedia('(pointer:coarse)').matches) touchOn(); addEventListener('touchstart', () => { touchOn(); SND.init(); }, {passive: true, once: true});
{ let st = null, lk = null, sx, sy, lx, ly; const E = $('#look'), nb = $('#stick i'), look = (id, x, y) => { lk = id; lx = x; ly = y; };
  E.addEventListener('pointerdown', e => { E.setPointerCapture(e.pointerId); if (PX(e) < VW * .4 && st === null) { st = e.pointerId; sx = PX(e); sy = PY(e); $('#stick').style.cssText = `left:${sx - 54}px;top:${sy - 54}px;bottom:auto`; } else look(e.pointerId, PX(e), PY(e)); });
  const mv = e => { if (e.pointerId === st) { let x = (PX(e) - sx) / 48, y = (PY(e) - sy) / 48; const l = Math.hypot(x, y); IN.sprint = l > 1.15 && y < -.6; if (l > 1) { x /= l; y /= l; } IN.mx = x; IN.my = -y; nb.style.transform = `translate(${x * 34}px,${y * 34}px)`; } else if (e.pointerId === lk) { lookBy(PX(e) - lx, PY(e) - ly, .0055); lx = PX(e); ly = PY(e); } }; E.addEventListener('pointermove', mv);
  const up = e => { if (e.pointerId === st) { st = null; IN.mx = IN.my = 0; IN.sprint = false; nb.style.transform = ''; $('#stick').style.cssText = ''; } if (e.pointerId === lk) lk = null; }; E.addEventListener('pointerup', up); E.addEventListener('pointercancel', up);
  for (const b of $('#touch').querySelectorAll('button')) { const t = b.dataset.t; b.addEventListener('pointerdown', e => { e.preventDefault(); SND.init(); if (mode !== 'match') return; const g = G.me.alive && G.me.st === 'ground'; if (t === 'fire') { IN.fire = true; b.setPointerCapture(e.pointerId); look(e.pointerId, PX(e), PY(e)); } if (t === 'aim') IN.aim = !IN.aim; if (t === 'jump') IN.k.jumpP = 1; if (t === 'crouch') IN.k.crouchP = 1; b.classList.add('ab'); if (t === 'emote' && g) doEmote(); if (t === 'pause') pause(); if (g) { if (t === 'build') toggleBuild(); if (t === 'reload') reload(); if (t === 'use') useKey(); } }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => b.classList.remove('ab')); if (t === 'fire') { b.addEventListener('pointermove', mv); const o = e => { IN.fire = false; up(e); }; b.addEventListener('pointerup', o); b.addEventListener('pointercancel', o); } } }
$('#use').addEventListener('click', () => { if (IN.touch && mode === 'match' && G.me.alive) useKey(); });
$('#mini').addEventListener('click', () => { if (mode === 'match') toggleMap(); });
$('#mats').addEventListener('click', e => { const m = e.target.closest('[data-m]')?.dataset.m; if (m && G) { G.mat = m; hudMats(); } });
const knopfStil = () => { const s = $('#touch').style; s.setProperty('--k', SAVE.set.kn ?? 1); s.setProperty('--o', SAVE.set.kd ?? .75); };
// ---------- Hauptschleife ----------
function frame(t) {
  requestAnimationFrame(frame); const raw = (t - last) / 1000; if (SAVE.set.ziel === '60' && TEMPO.hz > 85 && raw < .0148) { TEMPO.takt = t; return; } last = t; const dt = clamp(raw, 0, .05);
  if (mode === 'menu') stepMenu(dt); else if (mode === 'match') { if (!G) { stepMenu(dt); return; } stepMatch(dt); bild(G ? W.scene : L.sc, cam); }
  if ((mode === 'menu' || mode === 'match') && !document.hidden) TEMPO.bild(raw); { const n = SAVE.set.fps ? TEMPO.fps : -1; if (n !== TEMPO.zeigt) { TEMPO.zeigt = n; const e = $('#fps'); if (e) { e.hidden = n < 0; e.textContent = n + ' FPS'; } } }
  if (mode === 'match' && !G) mode = 'menu';
}
{ const D = ['S', '', 'W', '', 'N', '', 'O', '']; let h = ''; for (let i = 0; i <= 144; i++) { const d = i * 15, n = d % 360; h += `<span style="left:${d * 2}px">${n % 90 === 0 ? `<b>${{0: 'N', 90: 'O', 180: 'S', 270: 'W'}[n]}</b>` : n % 45 === 0 ? {45: 'NO', 135: 'SO', 225: 'SW', 315: 'NW'}[n] : n}</span>`; } $('#comp div').innerHTML = h; }
(async () => {
  try {
    const p = (v, t) => { $('#load .pb i').style.width = v * 100 + '%'; put('#lt', t); }; TEMPO.neu(); quality(); await buildWorld(p);
    { const s = new THREE.Scene(), k = skyMesh(); k.material.depthTest = true; s.add(k); const f = new THREE.Mesh(new THREE.CircleGeometry(30, 20), new THREE.MeshBasicMaterial({color: '#6b7a5a'})); f.rotation.x = -1.57; f.position.y = -2; s.add(f); const g = new THREE.PMREMGenerator(R); MAT.envMap = g.fromScene(s, .02, .1, 100).texture; MAT.envMapIntensity = .55; SMAT.envMap = MAT.envMap; SMAT.envMapIntensity = .5; g.dispose(); }
    FX.init(W.scene); buildLobby(); lobbyShow(); buildLocker(); buildPass(); lebenBau(); himmelsInseln(); SHOW.bauen(); buildHalle(); knopfStil(); p(1, 'Bereit'); quality(); try { await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]); } catch {} $('#load').hidden = true; toMenu('lobby');
    { let a = 0, n = 0; const M = [], miss = t => { if (a) M.push(t - a); a = t; if (++n < 26) requestAnimationFrame(miss); else { M.sort((x, y) => x - y); TEMPO.hz = clamp(1000 / M[12], 50, 144); last = t; frame(t); } }; requestAnimationFrame(miss); } // Display ausmessen: 60 oder 120 Bilder?
    cloudSave(() => { if (mode === 'menu') { draw(); stage(UI.tab); } });
    NET.los(); window.READY = 1;
  } catch (e) { console.error(e); $('#err').hidden = false; $('#err').textContent = 'ROYALE konnte nicht starten. Dein Browser braucht WebGL (3D-Grafik). Fehler: ' + e.message; }
})();
