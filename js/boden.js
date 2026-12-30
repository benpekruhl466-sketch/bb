// ===== Boden: Straßen, Bodenschichten, gezeichnete Karte =====
const B = {ts: 512, ms: 2048, roads: []}; // ts: Größe der Detailtextur, ms: Größe der Straßenmaske
// Wegfindung auf einem 10-m-Raster; Wasser ist gesperrt, Brücken sind feste Verbindungen
const BRUECKEN = [[642, 285, 0, 8], [418, 740, 0, 9], [527, 897, 0, 8], [452, 520, 0, 8], [575, 392, 0, 8]];
function strassen() {
  const N = 128, S = WS / N, id = (i, j) => j * N + i, cost = new Float32Array(N * N), wx = i => (i + .5) * S - HALF, used = new Uint8Array(N * N), link = new Map();
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const h = heightAt(wx(i), wx(j)), s = slopeAt(wx(i), wx(j)); cost[id(i, j)] = h < 1 ? 1e6 : 1 + s * s * 40 + (h < 2 ? 2 : 0); }
  const cell = (x, z) => id(clamp(Math.floor((x + HALF) / S), 0, N - 1), clamp(Math.floor((z + HALF) / S), 0, N - 1));
  for (const [px, py, , l] of BRUECKEN) { const x = (px - 512) * 1.25, z = (py - 512) * 1.25, a = cell(x - l * 2 - 10, z), b = cell(x + l * 2 + 10, z), L = [[x - l * 2 - 8, z], [x + l * 2 + 8, z]]; cost[a] = Math.min(cost[a], 3); cost[b] = Math.min(cost[b], 3); link.set(a, [b, L]); link.set(b, [a, [...L].reverse()]); }
  const find = (A, Z) => {
    const g = new Float32Array(N * N).fill(1e9), from = new Int32Array(N * N).fill(-1), H = [[0, A]], zi = Z % N, zj = (Z / N) | 0; g[A] = 0;
    const push = e => { let i = H.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (H[p][0] <= e[0]) break; H[i] = H[p]; i = p; } H[i] = e; }, pop = () => { const r = H[0], e = H.pop(); if (H.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= e[0]) break; H[i] = H[c]; i = c; } H[i] = e; } return r; };
    while (H.length) { const [, c] = pop(); if (c === Z) break; const ci = c % N, cj = (c / N) | 0, step = (n, w) => { const q = g[c] + w; if (q < g[n]) { g[n] = q; from[n] = c; push([q + Math.hypot(n % N - zi, ((n / N) | 0) - zj) * .5, n]); } };
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const i = ci + a, j = cj + b; if (i < 0 || j < 0 || i >= N || j >= N) continue; const n = id(i, j); if (cost[n] > 1e5) continue; step(n, Math.hypot(a, b) * cost[n] * (used[n] ? .5 : 1)); }
      const k = link.get(c); if (k) step(k[0], 5); }
    if (g[Z] > 1e8) return null; const P = []; for (let c = Z; c >= 0; c = from[c]) { used[c] = 1; P.push(c); } return P.reverse();
  };
  const O = POIS.filter(p => p.stil !== 'training'), E = [], D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), inn = [O[10]], out = O.filter(p => p !== O[10]);
  while (out.length) { let m = null; for (const a of inn) for (const b of out) if (!m || D(a, b) < m[2]) m = [a, b, D(a, b)]; E.push(m); inn.push(m[1]); out.splice(out.indexOf(m[1]), 1); }
  for (const a of O) { const n = O.filter(b => b !== a).sort((p, q) => D(a, p) - D(a, q)).slice(0, 3); for (const b of n) if (D(a, b) < 270 && !E.some(e => e.includes(a) && e.includes(b))) E.push([a, b, D(a, b)]); }
  const STADT = new Set(['stadt', 'hafen', 'dorf', 'farm', 'meteor', 'villa', 'depot']);
  for (const [a, b] of E) { const P = find(cell(a.x, a.z), cell(b.x, b.z)); if (!P) continue; let L = [[a.x, a.z]]; for (let i = 1; i < P.length - 1; i++) { const k = link.get(P[i]); if (k && k[0] === P[i + 1]) { L.push(...k[1]); i++; } else if (i % 2) L.push([wx(P[i] % N), wx((P[i] / N) | 0)]); } L.push([b.x, b.z]); for (let q = 0; q < 3; q++) { const M = [L[0]]; for (let i = 0; i < L.length - 1; i++) { const [x, z] = L[i], [u, v] = L[i + 1]; M.push([x * .75 + u * .25, z * .75 + v * .25], [x * .25 + u * .75, z * .25 + v * .75]); } M.push(L.at(-1)); L = M; } B.roads.push({L, t: STADT.has(a.stil) && STADT.has(b.stil) ? 1 : 0}); }
}
// Maske: R = Feldweg, G = Asphalt, B = Fahrbahnlinie. Mehrere Striche übereinander ergeben weiche Kanten, die der Shader scharf zieht.
function strassenMaske() {
  const M = B.ms, c = document.createElement('canvas'); c.width = c.height = M; const g = c.getContext('2d', {willReadFrequently: true}), k = M / WS; g.fillStyle = '#000'; g.fillRect(0, 0, M, M); g.globalCompositeOperation = 'lighter'; g.lineCap = g.lineJoin = 'round'; g.scale(k, k); g.translate(HALF, HALF);
  const path = t => { g.beginPath(); for (const r of B.roads) if (r.t === t) r.L.forEach(([x, z], i) => i ? g.lineTo(x, z) : g.moveTo(x, z)); };
  for (let i = 0; i < 5; i++) { const w = 2.8 - i * 1.4; path(0); g.strokeStyle = '#330000'; g.lineWidth = 4.2 + w; g.stroke(); path(1); g.strokeStyle = '#330000'; g.lineWidth = 9.4 + w; g.stroke(); g.strokeStyle = '#003300'; g.lineWidth = 6.4 + w * .8; g.stroke(); }
  path(1); g.setLineDash([3, 4]); g.lineCap = 'butt'; g.strokeStyle = '#0000ff'; g.lineWidth = .7; g.stroke(); g.setLineDash([]);
  B.maskImg = c; B.mask = g.getImageData(0, 0, M, M).data;
}
const maskIdx = (x, z) => (clamp(Math.floor((z + HALF) / WS * B.ms), 0, B.ms - 1) * B.ms + clamp(Math.floor((x + HALF) / WS * B.ms), 0, B.ms - 1)) * 4;
const roadAt = (x, z) => { const i = maskIdx(x, z); return Math.max(B.mask[i], B.mask[i + 1]) / 255; };
// Gelände unter den Straßen glätten
function planieren() { const f = []; for (let j = 1; j < GN - 1; j++) for (let i = 1; i < GN - 1; i++) { const k = j * GN + i; if (HM[k] > .8 && roadAt(i * CELL - HALF, j * CELL - HALF) > .15) f.push(k); } for (let q = 0; q < 7; q++) { const n = f.map(k => Math.max(.9, (HM[k] * 2 + HM[k - 1] + HM[k + 1] + HM[k - GN] + HM[k + GN]) / 6)); f.forEach((k, i) => HM[k] = n[i]); } }
// Kachelbare Detailtextur: R Gras, G Kies/Erde, B Fels, A weiches Rauschen
function detailTex() {
  const T = B.ts, D = new Uint8Array(T * T * 4), r = rngOf(77), noise = (n, s) => { const q = rngOf(s), L = Array.from({length: n * n}, q); return (x, y) => { x = x / T * n; y = y / T * n; const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = (p, q) => L[(q % n) * n + p % n]; return lerp(lerp(a(i, j), a(i + 1, j), u), lerp(a(i, j + 1), a(i + 1, j + 1), u), v); }; };
  const cv = f => { const c = document.createElement('canvas'); c.width = c.height = T; const g = c.getContext('2d', {willReadFrequently: true}); f((d, x, y, m) => { for (const a of [0, -T, T]) for (const b of [0, -T, T]) if (x + a > -m && x + a < T + m && y + b > -m && y + b < T + m) { g.save(); g.translate(x + a, y + b); d(g); g.restore(); } }, g); return g.getImageData(0, 0, T, T).data; };
  const gras = cv((w, g) => { g.fillStyle = '#6a6a6a'; g.fillRect(0, 0, T, T); for (let i = 0; i < 5200; i++) { const l = 60 + r() * 150 * (.4 + i / 5200 * .6), a = r() * TAU, n = 7 + r() * 13; g.strokeStyle = `rgb(${l},${l},${l})`; g.lineWidth = 1 + r() * 1.6; w(q => { q.beginPath(); q.moveTo(0, 0); q.quadraticCurveTo(Math.cos(a) * n * .5 + 2, Math.sin(a) * n * .5 - 2, Math.cos(a) * n, Math.sin(a) * n); q.stroke(); }, r() * T, r() * T, 24); } });
  const kies = cv((w, g) => { g.fillStyle = '#707070'; g.fillRect(0, 0, T, T); for (let i = 0; i < 1500; i++) { const l = 90 + r() * 110, s = 1.2 + r() ** 4 * 9, a = r() * 3; w(q => { q.rotate(a); q.fillStyle = 'rgba(20,20,20,.45)'; q.beginPath(); q.ellipse(1, 1.4, s * 1.15, s * .85, 0, 0, TAU); q.fill(); q.fillStyle = `rgb(${l},${l},${l})`; q.beginPath(); q.ellipse(0, 0, s, s * .7, 0, 0, TAU); q.fill(); }, r() * T, r() * T, 16); } });
  const a = [4, 8, 16, 32, 64].map((n, i) => noise(n, 5 + i)), c = [3, 6, 12, 24, 48].map((n, i) => noise(n, 25 + i)), fine = noise(128, 9);
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const i = (y * T + x) * 4; let s = 0, m = .5, t = 0, k = .5; for (let o = 0; o < 5; o++) { s += a[o](x, y) * m; const q = 1 - Math.abs(c[o](x, y) * 2 - 1); t += q * q * k; m *= .5; k *= .5; } D[i] = gras[i] * .85 + fine(x, y) * 38; D[i + 1] = kies[i] * .85 + fine(x, y) * 38; D[i + 2] = 255 * clamp(1.15 - t * 1.25 + (fine(x, y) - .5) * .16); D[i + 3] = 255 * clamp((s - .2) * 1.65); }
  B.det = D; const X = new THREE.DataTexture(D, T, T); X.wrapS = X.wrapT = THREE.RepeatWrapping; X.magFilter = THREE.LinearFilter; X.minFilter = THREE.LinearMipmapLinearFilter; X.generateMipmaps = true; X.anisotropy = 8; X.needsUpdate = true; return X;
}
const HOF = {farm: 1, dorf: 1, kies: 1, depot: 1, kupfer: 1, mine: 1, hafen: .9, wald: .5, meteor: .7, burg: .6, frost: .6, lehm: .8, pueblo: .6, asche: .8, villa: .45, see: .6};
// Biome weich gemischt: R Schnee, G Asche, B Wüste, A Hofplatz
function biomTex() {
  const n = GN * GN, W4 = new Float32Array(n * 4); for (let k = 0; k < n; k++) { const b = BM[k]; if (b >= 1 && b <= 3) W4[k * 4 + b - 1] = 1; }
  const t = new Float32Array(n * 4); for (let q = 0; q < 3; q++) for (const d of [1, GN]) { for (let k = 0; k < n; k++) for (let c = 0; c < 3; c++) { let s = 0; for (let o = -2; o <= 2; o++) s += W4[clamp(k + o * d, 0, n - 1) * 4 + c]; t[k * 4 + c] = s / 5; } W4.set(t); }
  for (const p of POIS) { const f = HOF[p.stil]; if (f) for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) { const x = i * CELL - HALF, z = j * CELL - HALF, d = Math.hypot(x - p.x, z - p.z); if (d < p.r * 1.2) { const k = (j * GN + i) * 4 + 3; W4[k] = Math.max(W4[k], f * smooth(p.r * 1.15, p.r * .55, d)); } } }
  const D = new Uint8Array(n * 4); for (let i = 0; i < D.length; i++) D[i] = W4[i] * 255; B.bio = D; const X = new THREE.DataTexture(D, GN, GN); X.magFilter = X.minFilter = THREE.LinearFilter; X.needsUpdate = true; return X;
}
const FARBE = {g0: [.09, .175, .045], g1: [.235, .345, .075], g2: [.37, .36, .13], erde: [.33, .21, .11], asph: [.085, .09, .1], fels: [[.13, .125, .12], [.4, .385, .35]], sn: [.74, .83, .93], as: [.055, .045, .045], du: [.72, .45, .19], sand: [.75, .62, .38]};
const v3 = a => `vec3(${a.map(x => x.toFixed(3)).join()})`;
// Wolkenschatten, die über Wiese und Gras ziehen
const WSCH = 'float wsch(vec2 p,float t){vec2 q=p+vec2(t*2.2,t*.9);float a=sin(q.x*.013+sin(q.y*.011)*2.)*sin(q.y*.015+sin(q.x*.009+1.)*2.)+.35*sin(q.x*.041+q.y*.03)*sin(q.y*.037-q.x*.02);return mix(1.,.6,smoothstep(.12,.55,a));}\n';
function bodenMat(det, bio) {
  const mt = new THREE.CanvasTexture(B.maskImg); mt.flipY = false; mt.anisotropy = 8; const F = FARBE;
  const M = new THREE.MeshStandardMaterial({color: '#fff', roughness: 1}); M.envMapIntensity = .4;
  M.onBeforeCompile = s => {
    Object.assign(s.uniforms, {uT: W.time, tD: {value: det}, tB: {value: bio}, tM: {value: mt}});
    s.vertexShader = 'varying vec3 vW,vN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW=position;vN=normal;');
    s.fragmentShader = WSCH + 'uniform float uT;varying vec3 vW,vN;uniform sampler2D tD,tB,tM;vec3 bN;float bR;\n' + s.fragmentShader.replace('#include <map_fragment>', `
      {vec2 p=vW.xz,uv=p/${WS}.+.5;vec3 gn=normalize(vN);float ds=length(cameraPosition-vW),nah=smoothstep(75.,12.,ds);
       vec2 q1=p*.21,q2=mat2(.8,.6,-.6,.8)*p*.067+.37;vec4 d1=texture2D(tD,q1),d2=texture2D(tD,q2);float ma=texture2D(tD,p*.0043).a,mb=texture2D(tD,p*.0171+.3).a;
       vec4 d=mix(d2,d1,.35+.3*nah);vec4 b=texture2D(tB,(p+${HALF}.)/${CELL.toFixed(1)}/${GN}.+.5/${GN}.);b=clamp(b+(d2.a-.5)*.5*step(.02,b)*step(b,vec4(.98)),0.,1.);b=smoothstep(.25,.75,b);
       vec3 m=texture2D(tM,uv).rgb;float e=(d1.g-.5)*.3+(d2.a-.5)*.45;
       vec3 gr=mix(${v3(F.g0)},${v3(F.g1)},smoothstep(.22,.78,ma*.55+mb*.45));gr=mix(gr,${v3(F.g2)},smoothstep(.62,.85,mb)*.5);vec3 c=gr*mix(.5,1.5,d.r);vec4 w=vec4(1.,0.,0.,0.);float ro=.95;
       vec3 er=${v3(F.erde)}*mix(.55,1.45,d.g);er=mix(er,vec3(.5,.42,.32)*mix(.6,1.3,d.g),b.b);er=mix(er,vec3(.42,.42,.44)*mix(.6,1.3,d.g),b.r);er=mix(er,vec3(.1,.08,.075)*mix(.5,1.5,d.g),b.g);
       float dt=smoothstep(.75,.9,mb*.6+d2.a*.4)*.45;gr*=mix(vec3(.86,.96,.8),vec3(1.12,1.07,.9),smoothstep(.3,.7,ma));c=mix(c,er,dt);w=mix(w,vec4(0,1,0,0),dt);
       vec3 du=${v3(F.du)}*mix(.78,1.2,d.a*.5+d.g*.25+.12+.18*sin(p.x*.9+p.y*.5+d2.a*9.));c=mix(c,du,b.b);vec3 as=mix(${v3(F.as)},vec3(.17,.12,.1),mb)*mix(.5,1.6,d.g);c=mix(c,as,b.g);w=mix(w,vec4(0,.6,0,.3),max(b.b,b.g));
       vec3 sn=${v3(F.sn)}*mix(.84,1.08,d.a*.7+.3*d2.a);{float sw=sin(p.x*.33+p.y*.17+ma*14.+mb*4.)*.5+.5;sn*=mix(vec3(.74,.86,1.04),vec3(1.06,1.04,1.),smoothstep(.1,.75,sw*.6+d2.a*.4));vec2 gz=floor(p*17.);float gl=fract(sin(dot(gz,vec2(12.9898,78.233)))*43758.5453);sn+=step(.988,gl)*nah*pow(.5+.5*sin(gl*4000.+dot(cameraPosition,vec3(2.1,1.7,2.6))),6.)*1.6;}c=mix(c,sn,b.r);w=mix(w,vec4(0,0,0,.8),b.r);
       float st=smoothstep(2.1,.9,vW.y+(d2.a-.5)*1.2)*(1.-b.r*.8);vec3 sa=${v3(F.sand)}*mix(.82,1.12,d.a*.5+d.g*.5);c=mix(c,sa,st);w=mix(w,vec4(0,.4,0,.4),st);
       float hf=smoothstep(.35,.62,b.a+e);c=mix(c,er,hf);w=mix(w,vec4(0,1,0,0),hf);
       float rd=smoothstep(.42,.56,m.r+e);c=mix(c,er*1.12,rd);w=mix(w,vec4(0,1,0,0),rd);float aa=smoothstep(.44,.52,m.g+e*.35);vec3 ap=${v3(F.asph)}*mix(.75,1.35,d1.g)*mix(.85,1.2,mb);ap=mix(ap,vec3(.75,.55,.12),smoothstep(.3,.55,m.b)*smoothstep(.2,.45,d1.g+.12));c=mix(c,ap,aa);w=mix(w,vec4(0,.35,0,0),aa);ro=mix(ro,.72,aa);
       vec2 ra=vec2(p.x+p.y*.15,vW.y*1.4)*.13,rb=vec2(p.y-p.x*.15,vW.y*1.4)*.13;float kx=abs(gn.x)/(abs(gn.x)+abs(gn.z)+1e-4);kx=smoothstep(.35,.65,kx);float rk=mix(texture2D(tD,ra).b,texture2D(tD,rb).b,kx),r2=mix(texture2D(tD,ra*3.3).b,texture2D(tD,rb*3.3).b,kx);float rv=rk*.5+r2*.5;
       float sch=.5+.5*sin(vW.y*1.7+d2.a*5.);vec3 fa=${v3(F.fels[0])},fb=${v3(F.fels[1])};fa=mix(fa,vec3(.26,.33,.42),b.r);fb=mix(fb,vec3(.62,.72,.82),b.r);fa=mix(fa,vec3(.24,.08,.035),b.b);fb=mix(fb,vec3(.68,.31,.13),b.b);fa=mix(fa,vec3(.02,.016,.016),b.g);fb=mix(fb,vec3(.13,.095,.085),b.g);
       vec3 fe=mix(fa,fb,clamp(rv*1.05+(sch-.5)*.3,0.,1.));float fk=smoothstep(.86,.72,gn.y+(d2.a-.5)*.16+(rk-.5)*.1)*(1.-aa);fe*=mix(.55,1.,smoothstep(.12,.4,rv));c=mix(c,fe,fk);w=mix(w,vec4(0.),fk);
       if(vW.y<0.)c*=mix(1.,.45,clamp(-vW.y/6.,0.,1.));
       c*=wsch(p,uT);
       diffuseColor.rgb=c;bR=ro;
       if(nah>.01){float t=1./${B.ts}.;vec4 dx=texture2D(tD,q1+vec2(t*1.5,0.))-d1,dz=texture2D(tD,q1+vec2(0.,t*1.5))-d1;vec2 g=vec2(dot(dx,w),dot(dz,w))*1.5*nah;bN=normalize(gn-vec3(g.x,0.,g.y));}else bN=gn;
       bN=normalize(bN+vec3(dFdx(rv),0.,dFdy(rv))*0.);}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=bR;').replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(bN,0.)).xyz);');
  };
  return M;
}
// Gleiche Farben noch einmal für Gras, Pflanzen und die Karte
function bodenFarben() {
  const F = FARBE, T = B.ts, n = 1024, D = new Uint8ClampedArray(n * n * 4), al = (x, y) => B.det[((((y * T) | 0) & (T - 1)) * T + (((x * T) | 0) & (T - 1))) * 4 + 3] / 255, mix3 = (a, b, k) => { a[0] += (b[0] - a[0]) * k; a[1] += (b[1] - a[1]) * k; a[2] += (b[2] - a[2]) * k; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = (i - 512) * 1.25, z = (j - 512) * 1.25, y = heightAt(x, z), o = (j * n + i) * 4; if (y < -1) { D[o + 3] = 255; continue; }
    const ma = al(x * .0043 + 9, z * .0043 + 9), mb = al(x * .0171 + 20.3, z * .0171 + 20.3), k = (clamp(Math.round((z + HALF) / CELL), 0, GN - 1) * GN + clamp(Math.round((x + HALF) / CELL), 0, GN - 1)) * 4, b = [0, 1, 2, 3].map(q => smooth(.25, .75, B.bio[k + q] / 255)), c = [...F.g0];
    mix3(c, F.g1, smooth(.22, .78, ma * .55 + mb * .45)); mix3(c, F.g2, smooth(.62, .85, mb) * .5); const er = [...F.erde]; mix3(er, [.5, .42, .32], b[2]); mix3(er, [.42, .42, .44], b[0]); mix3(er, [.1, .08, .075], b[1]);
    mix3(c, F.du, b[2]); mix3(c, F.as, b[1]); mix3(c, F.sn, b[0]); mix3(c, F.sand, smooth(2.1, .9, y) * (1 - b[0] * .8)); mix3(c, er, b[3]); const m = maskIdx(x, z); mix3(c, er, smooth(.42, .56, B.mask[m] / 255)); mix3(c, F.asph, smooth(.44, .52, B.mask[m + 1] / 255));
    const s = slopeAt(x, z), fk = smooth(.86, .72, 1 / Math.sqrt(1 + s * s)); if (fk) { const f = [.27, .26, .24]; mix3(f, [.44, .53, .62], b[0]); mix3(f, [.46, .2, .085], b[2]); mix3(f, [.07, .055, .05], b[1]); mix3(c, f, fk); }
    for (let q = 0; q < 3; q++) D[o + q] = 255 * Math.pow(c[q], 1 / 2.2); D[o + 3] = 255;
  }
  return D;
}
// Karte aus der fertigen Welt zeichnen: Relief, Wasser, Bäume, Häuser, Namen
function karteMalen() {
  const n = 1024, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), I = g.createImageData(n, n), D = I.data, h = (i, j) => heightAt((i - 512) * 1.25, (j - 512) * 1.25);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = (j * n + i) * 4, y = h(i, j); let r, v, b; if (y < .15) { const d = clamp(-y / 9), q = clamp(-y / 1.2); r = lerp(lerp(160, 60, q), 22, d); v = lerp(lerp(226, 176, q), 92, d); b = lerp(lerp(220, 206, q), 158, d); } else { const s = clamp(1 + (h(i - 1, j - 1) - h(i + 1, j + 1)) * -.16 + (y - 8) * .006, .5, 1.5); r = GROUND[o] * s * 1.05; v = GROUND[o + 1] * s * 1.05; b = GROUND[o + 2] * s * 1.05; } D[o] = r; D[o + 1] = v; D[o + 2] = b; D[o + 3] = 255; }
  g.putImageData(I, 0, 0); const P = (x, z) => [x / 1.25 + 512, z / 1.25 + 512];
  for (const t of W.trees) { const v = VEG[t.t]; if (v.rock || !v.r) continue; const [x, y] = P(t.x, t.z), s = 1.9 * t.s; g.fillStyle = 'rgba(10,25,20,.35)'; g.beginPath(); g.arc(x + 1, y + 1.2, s, 0, TAU); g.fill(); g.fillStyle = ['#2f6b38', '#4c8f2c', '#dcebf0', '#55a040', '#5f9a48', '#3a2c28', '#cdb436'][t.t] || '#4c8f2c'; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.arc(x - s * .3, y - s * .3, s * .5, 0, TAU); g.fill(); }
  const seen = new Set(); for (const a of W.cols.values()) for (const q of a) if (q.k !== 'cyl' && !seen.has(q)) seen.add(q); const L = [...seen].filter(q => (q.x1 - q.x0) * (q.z1 - q.z0) > 5 && q.y1 > heightAt((q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2) + .4).sort((a, b) => a.y1 - b.y1);
  for (const q of L) { const [x, y] = P(q.x0, q.z0), w = (q.x1 - q.x0) / 1.25, d = (q.z1 - q.z0) / 1.25; g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x + 1.2, y + 1.2, w, d); g.fillStyle = q.color || '#cfc8bb'; g.fillRect(x, y, w, d); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x, y, w, d * .5); }
  W.mapNackt = c; const k = 2048, m = document.createElement('canvas'); m.width = m.height = k; const e = m.getContext('2d'); e.imageSmoothingQuality = 'high'; e.drawImage(c, 0, 0, k, k);
  W.mapCanvas = m;
}

// Ortsnamen passend zur angezeigten Größe, damit man sie auch auf dem Handy lesen kann
function kartenNamen(c) {
  const g = c.getContext('2d'), S = c.width, px = S / Math.max(200, c.clientWidth || S), z = Math.max(S * .0152, 11 * px); g.save(); g.textAlign = 'center'; g.lineJoin = 'round'; g.font = `italic 800 ${z}px "Barlow Condensed",Arial`;
  for (const p of POIS) { const [x, y] = mapXY(p.x, p.z, S), t = p.n.toUpperCase(), l = t.includes(' ') ? t.split(' ') : [t]; l.forEach((s, i) => { const Y = y + z * .32 + (i - (l.length - 1) / 2) * z * .92, X = clamp(x, g.measureText(s).width / 2 + 4, S - g.measureText(s).width / 2 - 4); g.strokeStyle = 'rgba(8,16,34,.85)'; g.lineWidth = z * .24; g.strokeText(s, X, Y); g.fillStyle = '#fff'; g.fillText(s, X, Y); }); }
  g.restore();
}
