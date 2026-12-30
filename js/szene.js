// ===== Bühnen für Shop, Karte und Profil, Lichtshow, Tageszeiten, Wucht-Effekte =====
const HELL = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
// Lichtkegel wie bei einer Show, schwenken von selbst
function kegel(c, h = 9, r = 1.1) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, .06, h, 24, 1, true).translate(0, h / 2, 0), new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: {c: {value: col(c)}, a: {value: .5}},
    vertexShader: 'varying vec2 u;varying float k;void main(){u=uv;vec3 n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);k=pow(abs(dot(n,normalize(-p.xyz))),1.6);gl_Position=projectionMatrix*p;}',
    fragmentShader: 'varying vec2 u;varying float k;uniform vec3 c;uniform float a;void main(){gl_FragColor=vec4(c,k*a*pow(1.-u.y,1.7)*smoothstep(0.,.03,u.y));}'})); m.renderOrder = 3; return m;
}
const setzFarbe = (m, c) => m.material.uniforms.c.value.set(c);

// ---------- Lobby-Stimmungen: jedes Outfit bringt seine eigene Welt mit ----------
// oben, mitte, Horizont, Sonne, Wolkenschatten | Meer tief, hoch, Glanz, Ferne links, rechts | Licht, Himmelslicht, Gegenlicht | Teilchen
const STIM = {
  abend: ['#141a62', '#6a34a8', '#f07a5a', '#ff9c6a', '#4a3690', '#7c65b0', '#eebcc8', '#ffbc89', '#f7ae8f', '#cf90b4', '#ffe0bc', '#c8c4ff', '#ff8a4a', 'funke'],
  eis: ['#0a2a6e', '#3a8ad8', '#c8f0ff', '#eafaff', '#5a90c8', '#4a86c0', '#f2fbff', '#d8f4ff', '#c2ecff', '#8cc8f0', '#f2faff', '#cfe8ff', '#7fd8ff', 'schnee'],
  lava: ['#1a0610', '#6a1420', '#ff6a2a', '#ffb04a', '#3a0c14', '#3a1418', '#8a4038', '#ff9a4a', '#ff7a3a', '#a83a2a', '#ffd0a0', '#ffb0a0', '#ff5a1a', 'glut'],
  neon: ['#060620', '#2a0f6a', '#c03ad8', '#ff8af0', '#1c1258', '#1c1650', '#6a4ac8', '#ff6af0', '#a83ac0', '#3a3ac0', '#e8d8ff', '#a8a0ff', '#ff4fe0', 'neon'],
  wald: ['#0a3a5a', '#2f9a8a', '#ffe08a', '#fff0b0', '#2a7a70', '#3f8a80', '#e8f5c8', '#ffeaa0', '#ffdf9a', '#8fd0a8', '#fff0c8', '#d0f0d8', '#b8ff6a', 'blatt'],
  gold: ['#2a1650', '#a8508a', '#ffc04a', '#fff0a0', '#7a4a70', '#8a5a80', '#ffe4b0', '#ffd870', '#ffcf6a', '#f09a7a', '#fff0c0', '#ffe0d0', '#ffc83a', 'gold'],
  meer: ['#06305e', '#1a88b8', '#8af0e0', '#e0fff4', '#1f6a9a', '#1f6a98', '#c8fff2', '#a8ffe8', '#8aeee0', '#4ab0d8', '#eafff8', '#b8f0ff', '#4affd8', 'funke'],
  bonbon: ['#5a3ac0', '#f07ac8', '#ffd8e8', '#fff0f8', '#b070d0', '#c890e0', '#fff0fa', '#ffd8ee', '#ffc8e4', '#d8b0ff', '#fff0f4', '#ffd8f4', '#ff8ad0', 'bonbon']};
const STIMSKIN = {frost: 'eis', storm: 'eis', valkyrie: 'eis', blue: 'eis', magma: 'lava', viking: 'lava', crimson: 'lava', shadow: 'neon', neon: 'neon', amethyst: 'neon', deep: 'neon', astro: 'neon', toxic: 'wald', bonsai: 'wald', ranger: 'wald', king: 'gold', timgioh: 'gold', drifter: 'gold', cobalt: 'meer', mint: 'meer', ghost: 'meer', candy: 'bonbon', graffiti: 'neon'};
const FALL = {funke: [['#ffd98a', '#fff'], .5, .03], schnee: [['#fff', '#dff4ff'], -.7, .05], glut: [['#ff7a2a', '#ffc04a', '#ff4a1a'], 1.3, .045], neon: [['#ff5ff0', '#5fe8ff', '#a06aff'], .7, .04], blatt: [['#a8e06a', '#e8f08a', '#ffe08a'], -.45, .055], gold: [['#ffe27a', '#fff6c0'], -.6, .045], bonbon: [['#ff9ad8', '#fff', '#9ae0ff'], -.5, .06]};
const PORTAL = {abend: '#a86aff', eis: '#5fc8ff', lava: '#ff6a26', neon: '#e04aff', wald: '#7fe05a', gold: '#ffb83a', meer: '#3fe8d0', bonbon: '#ff7ac8'};
let stimZ = null, stimT = 0; const stimN = () => { const u = L.sky.u, w = L.wu; return [u.top, u.mid, u.hor, u.sc, u.cs, w.w0, w.w1, w.wg, w.h0, w.h1].map(x => x.value).concat(L.sonne.color, L.hemi.color, L.r2.color); };
function stimmung(skin) { const n = STIMSKIN[skin] || 'abend'; if (stimZ === n) return; const erst = !stimZ; stimZ = n; const Z = STIM[n].slice(0, 13).map(col), A = stimN(); L.stim = {A, Z, lv: n === 'lava' ? 1 : 0}; stimT = 2.2; if (erst || RUHIG.matches) { A.forEach((a, i) => a.copy(Z[i])); L.wu.lv.value = L.stim.lv; stimT = 0; } }
function stimmungStep(dt) {
  if (stimT > 0) { stimT -= dt; const k = 1 - Math.exp(-dt * 2.8); L.stim.A.forEach((a, i) => a.lerp(L.stim.Z[i], k)); L.wu.lv.value = lerp(L.wu.lv.value, L.stim.lv, k); } L.sc.fog.color.copy(L.wu.h1.value);
  const F = FALL[STIM[stimZ || 'abend'][13]]; if (R1() < dt * 34) { const auf = F[1] > 0; FX.p(rnd(-6, 6), auf ? -.2 : rnd(3.4, 4.6), rnd(-5, 3), rnd(-.4, .4), F[1] * rnd(.7, 1.5), rnd(-.1, .1), pick1(F[0]), F[2] * rnd(.6, 1.4), auf ? rnd(2.5, 4) : rnd(4, 6), 0); }
}
// ---------- Studio: LED-Wand, Spiegelboden, Drehscheibe (Spind, Pass, Profil) ----------
const LEDS = 'varying vec2 u;uniform float t;uniform vec3 c;' + RAUSCH + 'vec4 hx(vec2 p){vec2 s=vec2(1.,1.7320508);vec4 k=floor(vec4(p,p-vec2(.5,1.))/s.xyxy)+.5;vec4 z=vec4(p-k.xy*s,p-(k.zw+.5)*s);return dot(z.xy,z.xy)<dot(z.zw,z.zw)?vec4(z.xy,k.xy):vec4(z.zw,k.zw+.5);}void main(){vec2 p=vec2((u.x*.5)*44.,(u.y*.5+.5)*10.);vec4 g=hx(p);vec2 a=abs(g.xy);float e=max(a.x*.5+a.y*.8660254,a.x);float rand=smoothstep(.43,.5,e);float id=h(g.zw*.37+3.);float pu=pow(.5+.5*sin(t*(.5+id*1.4)+id*40.),5.);float d=length((g.zw*vec2(1.,1.732)-vec2(0.,3.6))*vec2(1.,1.25));float we=smoothstep(1.1,0.,abs(d-mod(t*3.4,24.)))*.9;float sch=smoothstep(.1,0.,abs(fract((p.x*.7+p.y)*.055-t*.05)-.5)-.03);float hell=exp(-d*.2);vec3 q=c*(.05+.34*hell)+vec3(.012,.014,.04);q+=c*(pu*.42+we+sch*.32)*(1.-smoothstep(.36,.46,e))*(.35+.8*hell);q+=(c*.8+.2)*rand*(.09+hell*.5+we*.8);q*=smoothstep(1.02,.55,abs(u.x))*mix(1.,.3,smoothstep(.1,1.,u.y));gl_FragColor=vec4(q,1.);' + HELL + '}';
function studio(S, X, farbe = '#5fb8ff') {
  S.background = col('#04050d'); const c = {value: col(farbe)}, wm = new THREE.ShaderMaterial({side: THREE.DoubleSide, uniforms: {t: W.time, c}, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: LEDS}), wg = new THREE.CylinderGeometry(8.4, 8.4, 7.2, 64, 1, true, Math.PI * .42, Math.PI * 1.16).translate(0, 3.6, 0);
  const sp = new THREE.Group(); sp.scale.y = -1; S.add(sp); S.userData.sp = sp; for (const P of [S, sp]) { const m = new THREE.Mesh(wg, wm); m.position.set(X, 0, .6); P.add(m); }
  const bo = new THREE.Mesh(new THREE.CircleGeometry(9.5, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({transparent: true, uniforms: {t: W.time, c}, vertexShader: 'varying vec2 u;varying vec3 v;void main(){u=(uv*2.-1.)*9.5;vec4 w=modelMatrix*vec4(position,1.);v=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'varying vec2 u;varying vec3 v;uniform float t;uniform vec3 c;' + RAUSCH + 'void main(){float r=length(u),a=atan(u.y,u.x);float f=pow(1.-abs(normalize(v).y),2.);vec3 q=vec3(.008,.01,.026);float li=0.;for(int i=0;i<3;i++){float R=1.05+float(i)*.62,s=step(.3+.2*float(i),fract(a*(1.4324+float(i)*.4774)+t*(i==1?-.09:.07)));li+=smoothstep(.022+.01*float(i),.0,abs(r-R))*(i==0?1.:s)*(1.-float(i)*.25);}float st=smoothstep(.02,0.,abs(fract(a*3.8197)-.5)*r*.4)*smoothstep(2.6,3.2,r)*smoothstep(8.,3.,r)*.35;q+=c*(li*2.4+st)+c*exp(-abs(r-1.05)*5.)*.22;float al=mix(.88,.5,f);al=mix(1.,al,smoothstep(.1,.62,r)*.85+.15);al=max(al,min(li+st,1.));gl_FragColor=vec4(q,al*smoothstep(9.4,7.5,r)+(1.-smoothstep(9.4,7.5,r)));' + HELL + '}'})); bo.position.set(X, 0, 0); bo.renderOrder = 1; S.add(bo);
  const hemi = new THREE.HemisphereLight('#dfe6ff', '#4a4468', 1.75), a = new THREE.SpotLight('#fff4e6', 150, 22, .62, .6); a.position.set(X - 2.8, 5.8, 5.4); a.target.position.set(X, 1, 0); a.castShadow = true; a.shadow.mapSize.set(1024, 1024); a.shadow.normalBias = .02; const b = new THREE.PointLight(farbe, 60, 14), d = new THREE.PointLight('#8fc0ff', 46, 14); b.position.set(X + 2.5, 2.7, -2.3); d.position.set(X - 2.5, 1.9, -2.3); S.add(hemi, a, a.target, b, d);
  const keg = [-1, 1].map(s => { const m = kegel(farbe, 7.5, 1.05); m.position.set(X + s * 3.1, 0, -3.4); m.material.uniforms.a.value = .42; S.add(m); return m; }); return {S, X, c, licht: [b, d], keg, sp, farbe};
}
// Spiegelbild einer Figur: gleiche Knochen, an der Bodenebene gekippt
function spiegel(f, sp) { const l = []; for (const m of [f.body, f.back]) if (m) { const q = new THREE.SkinnedMesh(m.geometry, SMAT); q.bindMode = 'detached'; q.bind(f.skel, new THREE.Matrix4()); q.frustumCulled = false; sp.add(q); l.push(q); } return l; }
function spiegelEx() { // auch Belohnungen, Hacken und Rücken-Teile spiegeln sich
  const x = L.ex, S = x?.parent, sp = S?.userData?.sp; if (L.exS && L.exS.von !== x) { L.exS.parent?.remove(L.exS); L.exS = null; } if (!x || !sp) return; if (!L.exS) { L.exS = x.clone(); L.exS.von = x; sp.add(L.exS); } L.exS.position.copy(x.position); L.exS.rotation.copy(x.rotation); L.exS.scale.copy(x.scale);
}

// ---------- Lobby: Scheinwerfer, Kristalle, Energieflammen, Nordlicht, Feuerwerk ----------
function lobbyShow() {
  const S = L.sc; L.keg = [[-5.2, -3.6, '#5fb8ff'], [5.2, -3.6, '#ff6ad8'], [-3.4, -5.4, '#8a5cff'], [3.4, -5.4, '#ffb04a']].map(([x, z, c], i) => { const m = kegel(c, 13, 1.25); m.position.set(x, 0, z); m.material.uniforms.a.value = .34; S.add(m); L.lebt.push(t => m.rotation.set(-.22 + Math.sin(t * .5 + i * 1.7) * .16, 0, (x > 0 ? 1 : -1) * (.12 + Math.sin(t * .62 + i * 2.1) * .3))); return m; });
  const nl = new THREE.Mesh(new THREE.PlaneGeometry(420, 120), leucht('float x=u.x*3.;float w=fb(vec2(x*1.3+t*.05,t*.04))*1.6-.8;float d=u.y-w*.55+.25;float s=.45+.55*n(vec2(x*14.+w*5.,t*.35));float a=smoothstep(-.03,.04,d)*exp(-max(d,0.)*3.2)*s;vec3 q=mix(vec3(.15,1.,.75),vec3(.75,.3,1.),smoothstep(0.,.55,d));gl_FragColor=vec4(q,a*.6*smoothstep(1.,.6,abs(u.x)));')); nl.position.set(-20, 112, -330); S.add(nl);
  const K = new Kit(); for (const [x, y, z, s, c] of [[-4.9, 1.7, -1.4, .2, '#7fe8ff'], [4.9, 2.3, -1.8, .24, '#ff8ae8'], [-3.7, 3.4, -4.4, .22, '#b98aff'], [3.7, 3.8, -4.6, .2, '#ffd98a'], [5.9, .9, -3.6, .3, '#8fdcff'], [-6.1, .8, -3.8, .3, '#c07aff']]) K.add(cyl(0, s * .5, s * 1.3, 6), c, {at: [x, y + s * .65, z], glow: .9}).add(cyl(s * .5, 0, s * 1.9, 6), c, {at: [x, y - s * .95, z], glow: .9});
  const kr = K.mesh(); kr.castShadow = false; S.add(kr); L.lebt.push(t => { kr.position.y = Math.sin(t * .8) * .12; });
  L.flamme = new THREE.Mesh(new THREE.CylinderGeometry(1.14, 1.02, .62, 40, 1, true).translate(0, .31, 0), leucht('float a=atan(sin(u.x*3.1416),cos(u.x*3.1416));vec2 q=vec2(cos(a),sin(a));float k=u.y*.5+.5;float f=n(q*3.5+vec2(0.,-t*1.5+k*2.4))*.6+n(q*8.+vec2(3.,-t*2.8+k*4.))*.4;float g=smoothstep(k*.95+.12,1.,f+.3*(1.-k));gl_FragColor=vec4(c*1.5+vec3(.4)*g*(1.-k),g*(1.-k)*.42);')); L.flamme.position.set(0, .16, 0); S.add(L.flamme);
  let fw = 2; L.lebt.push((t, dt) => { fw -= dt; if (fw > 0 || RUHIG.matches) return; fw = rnd(1.4, 3.4); const x = rnd(-13, 13), y = rnd(7, 11), z = rnd(-24, -18), c = pick1(['#ff9ae8', '#ffe27a', '#9ad0ff', '#c89aff', '#8affc8']); for (let i = 0; i < 46; i++) { const a = R1() * TAU, b = Math.acos(rnd(-1, 1)), s = rnd(2.6, 3.2); FX.p(x, y, z, Math.sin(b) * Math.cos(a) * s, Math.cos(b) * s, Math.sin(b) * Math.sin(a) * s, i % 3 ? c : '#fff', .13, rnd(.8, 1.4), 1.2); } });
}
// ---------- Shop: bewegter Farbraum ----------
function buildShop() {
  const S = new THREE.Scene(), m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({depthTest: false, depthWrite: false, uniforms: {t: W.time, as: {value: 1.7}}, vertexShader: 'varying vec2 u;void main(){u=position.xy;gl_Position=vec4(position.xy,.999,1.);}',
    fragmentShader: 'varying vec2 u;uniform float t,as;' + RAUSCH + 'void main(){vec2 p=u*vec2(as,1.);vec3 c=mix(vec3(.02,.025,.16),vec3(.13,.03,.36),smoothstep(-1.,1.,u.y+u.x*.4));vec2 o=vec2(-.35*as,-.15);vec2 q=p-o;float r=length(q),a=atan(q.y,q.x);float s=smoothstep(.42,.58,.5+.5*sin(a*14.+t*.22));c+=vec3(.12,.2,.75)*s*.5*exp(-r*.75);c+=vec3(.55,.18,.9)*exp(-r*1.5)*.55;c+=vec3(.05,.35,.8)*exp(-length(p-vec2(as*.8,.7))*1.4)*.7;float n1=fb(p*1.3+vec2(t*.05,-t*.03));c*=.7+.65*n1;vec2 g=p*mat2(.866,.5,-.5,.866)*9.;vec2 f=fract(g)-.5;float d=clamp(.5+u.x*.35-u.y*.45,0.,1.)*.36;c+=vec3(.2,.28,.95)*smoothstep(d,d-.05,length(f))*.17;float b=fract((p.x*.6+p.y)*.42-t*.05);c+=vec3(.35,.25,1.)*smoothstep(.012,0.,abs(b-.5))*.35+vec3(.2,.2,.8)*smoothstep(.09,0.,abs(b-.62))*.08;gl_FragColor=vec4(c,1.);' + HELL + '}'}));
  m.frustumCulled = false; m.renderOrder = -10; S.add(m); L.sh = {S, m};
}
// ---------- 3D-Karte ----------
const KH = 1.7, K3 = {x: 0, z: 0, d: 1500, y: 0, tx: 0, tz: 0, td: 980, ty: 0, n: 0};
const kHoehe = (x, z) => { const h = Math.abs(x) < HALF && Math.abs(z) < HALF ? heightAt(x, z) : -14; return h > 0 ? h * KH : h; };
function buildKarte() {
  const S = new THREE.Scene(), n = 200, st = HALF * 2 / n; S.background = col('#0d3f78');
  const g = new THREE.PlaneGeometry(HALF * 2, HALF * 2, n, n).rotateX(-Math.PI / 2), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), [a, b] = mapXY(x, z, 1); p.setY(i, kHoehe(clamp(x, -HALF + 1, HALF - 1), clamp(z, -HALF + 1, HALF - 1))); u.setXY(i, a, 1 - b); } g.computeVertexNormals();
  const T = new THREE.CanvasTexture(W.mapNackt); T.colorSpace = THREE.SRGBColorSpace; T.anisotropy = 8; S.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({map: T})));
  const wa = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), waterMat(W.hmTex, {fd: .00016, fog: '#2f7fc0', deep: '#0a4a94', shal: '#2fd0d8'})); wa.rotation.x = -Math.PI / 2; wa.renderOrder = 1; S.add(wa); const bo = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), new THREE.MeshBasicMaterial({color: '#0b3f70'})); bo.rotation.x = -Math.PI / 2; bo.position.y = -16; S.add(bo);
  // Gebäude und Bäume als einfache, aber echte Körper
  const seen = new Set(); for (const a of W.cols.values()) for (const q of a) if (q.k !== 'cyl' && !q.pk && (q.x1 - q.x0) * (q.z1 - q.z0) > 5) seen.add(q); const O = new THREE.Object3D(), Bx = [...seen].filter(q => q.y1 > heightAt((q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2) + .4);
  const bm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), new THREE.MeshLambertMaterial(), Bx.length); Bx.forEach((q, i) => { const x = (q.x0 + q.x1) / 2, z = (q.z0 + q.z1) / 2, h = heightAt(x, z), b = Math.max(q.y0, h - 1); O.position.set(x, h * KH + (b - h) * 1.5 - 1, z); O.rotation.y = 0; O.scale.set(q.x1 - q.x0, (q.y1 - b) * 1.5 + 1, q.z1 - q.z0); O.updateMatrix(); bm.setMatrixAt(i, O.matrix); bm.setColorAt(i, col(q.color || '#cfc8bb')); }); bm.frustumCulled = false; S.add(bm);
  const Tr = W.trees.filter(t => { const v = VEG[t.t]; return v.r && !v.rock; }), nd = Tr.filter(t => t.t === 0 || t.t === 2), lb = Tr.filter(t => t.t !== 0 && t.t !== 2), F = ['#2f7a40', '#5aa836', '#e6f4f8', '#63b848', '#6fae56', '#4a3834', '#dcc23c'];
  for (const [A, G0] of [[nd, new THREE.ConeGeometry(3.6, 13, 5).translate(0, 6.5, 0)], [lb, new THREE.IcosahedronGeometry(4, 0).translate(0, 5, 0)]]) { if (!A.length) continue; const m = new THREE.InstancedMesh(G0, new THREE.MeshLambertMaterial({flatShading: true}), A.length); A.forEach((t, i) => { O.position.set(t.x, kHoehe(t.x, t.z) - .5, t.z); O.rotation.y = i; O.scale.setScalar(t.s); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.setColorAt(i, col(F[t.t] || F[1])); }); m.frustumCulled = false; S.add(m); }
  // Wolken, Bus, Markierung
  const wo = new THREE.Mesh(new THREE.PlaneGeometry(3400, 3400).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {t: W.time, a: {value: 1}}, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float t,a;' + RAUSCH.replace('i<5', 'i<4') + 'void main(){float q=fb(u*5.+vec2(t*.03,t*.012)),r=length(u);float k=smoothstep(.56,.84,q+smoothstep(.4,.75,r)*.4)*smoothstep(1.,.72,r);gl_FragColor=vec4(vec3(1.),k*a);' + HELL + '}'})); wo.position.y = 200; wo.renderOrder = 4; S.add(wo);
  const bus = busMesh(); bus.scale.setScalar(3.4); S.add(bus); const mk = new THREE.Group(), st1 = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 260, 14, 1, true).translate(0, 130, 0), leucht('gl_FragColor=vec4(1.,.8,.2,(1.-(u.y*.5+.5))*.85);')), ri = new THREE.Mesh(new THREE.PlaneGeometry(90, 90).rotateX(-Math.PI / 2), leucht('float r=length(u),p=fract(t*.7);gl_FragColor=vec4(1.,.82,.25,smoothstep(.09,.0,abs(r-p))*(1.-p)+smoothstep(.2,.1,r));', {}, {depthTest: false})); st1.renderOrder = ri.renderOrder = 5; mk.add(st1, ri); S.add(mk);
  const so = new THREE.DirectionalLight('#fff0d0', 2.6); so.position.set(500, 620, 420); S.add(so, new THREE.HemisphereLight('#dcecff', '#8a8a70', 1.7)); L.ks = {S, wo, bus, mk};
}
function karteFlug(x, z, d) { K3.tx = x; K3.tz = z; if (d) K3.td = d; }
function stepKarte(dt) {
  const K = K3, ruh = RUHIG.matches, k = ruh ? 1 : 1 - Math.exp(-dt * 4.2); if (K.vor) { K.vor = 0; K.d = ruh ? K.td : 2300; K.y = ruh ? 0 : -.9; } const lim = 620; K.tx = clamp(K.tx, -lim, lim); K.tz = clamp(K.tz, -lim, lim); K.td = clamp(K.td, 190, 1250);
  K.x = lerp(K.x, K.tx, k); K.z = lerp(K.z, K.tz, k); K.d = lerp(K.d, K.td, k * .7 + (ruh ? .3 : 0)); K.y = lerp(K.y, K.ty, k); const e = lerp(.5, .84, smooth(190, 1050, K.d)), bx = K.d * .16 * Math.min(1.2, cam.aspect / 1.9), S = Math.sin(K.y), C = Math.cos(K.y), x = K.x - C * bx, z = K.z + S * bx, h = Math.max(0, kHoehe(K.x, K.z)) * smooth(900, 250, K.d);
  cam.near = 5; cam.position.set(x + S * Math.cos(e) * K.d, h + Math.sin(e) * K.d, z + C * Math.cos(e) * K.d); { const g = kHoehe(cam.position.x, cam.position.z) + 25; if (cam.position.y < g) cam.position.y = g; } cam.lookAt(x, h, z);
  const q = L.ks, t = L.t; q.wo.material.uniforms.a.value = .8 * smooth(330, 900, K.d); const a = t * .09; q.bus.position.set(Math.sin(a) * 430, 165 + Math.sin(t) * 4, Math.cos(a) * 430); q.bus.rotation.y = a + Math.PI / 2; q.mk.visible = !!UI.mark; if (UI.mark) { q.mk.position.set(UI.mark.x, Math.max(0, kHoehe(UI.mark.x, UI.mark.z)) + 2, UI.mark.z); q.mk.scale.setScalar(clamp(K.d / 900, .35, 1.1)); }
  cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); schilder();
}
const kv = new V3();
function schilder() { // Ortsnamen folgen der Insel, überdecken sich nie
  const B = $('#kn'); if (!B) return; const s = $('#km'), X0 = s.offsetLeft + $('#screen').offsetLeft, Y0 = s.offsetTop + $('#screen').offsetTop, w = s.clientWidth, h = s.clientHeight, neu = (K3.n = (K3.n + 1) % 12) === 1, L0 = $('#kart .pan'), Z0 = $('.zo'), frei = [L0, Z0].map(q => [q.offsetLeft + q.offsetWidth / 2, q.offsetTop + q.offsetHeight / 2, q.offsetWidth / 2, q.offsetHeight / 2]);
  for (const e of B.children) { const p = POIS[+e.dataset.p]; kv.set(p.x, Math.max(0, kHoehe(p.x, p.z)) + 26, p.z).project(cam); const x = (kv.x + 1) / 2 * VW - X0, y = (1 - kv.y) / 2 * VH - Y0; if (neu) { e.b ||= [e.offsetWidth / 2 + 3, e.offsetHeight / 2 + 2]; const [a, b] = e.b, ok = kv.z < 1 && x > a && x < w - a && y > b && y < h - b && !frei.some(f => Math.abs(f[0] - x) < f[2] + a && Math.abs(f[1] - y) < f[3] + b); if (ok) frei.push([x, y, a, b]); e.classList.toggle('an', ok); } e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; }
}
function karteTreffer(px, py) { // Tippen: Strahl gegen das Gelände
  const o = cam.position, d = new V3(px / VW * 2 - 1, 1 - py / VH * 2, .5).unproject(cam).sub(o).normalize(); if (d.y > -.02) return null; for (let t = 20; t < 4000; t += 4) { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t; if (y <= Math.max(0, kHoehe(x, z))) return Math.abs(x) < HALF && Math.abs(z) < HALF ? {x, z} : null; } return null;
}
function karteBedienen() {
  const E = $('#km'), P = new Map(); let weg = 0, ab = 0, wi = 0;
  const zwei = () => { const [a, b] = [...P.values()]; return [Math.hypot(a[0] - b[0], a[1] - b[1]), Math.atan2(b[1] - a[1], b[0] - a[0])]; };
  E.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; E.setPointerCapture(e.pointerId); if (!P.size) weg = 0; P.set(e.pointerId, [PX(e), PY(e)]); if (P.size === 2) { [ab, wi] = zwei(); weg = 99; } });
  E.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!p) return; const x = PX(e), y = PY(e), dx = x - p[0], dy = y - p[1]; p[0] = x; p[1] = y; weg += Math.abs(dx) + Math.abs(dy); if (P.size === 1 && weg > 6) { const k = K3.d * .62 / VH, S = Math.sin(K3.y), C = Math.cos(K3.y); K3.tx -= (dx * C + dy * S * 1.2) * k; K3.tz -= (-dx * S + dy * C * 1.2) * k; } else if (P.size === 2) { const [a, w] = zwei(); let q = w - wi; if (q > 3) q -= TAU; if (q < -3) q += TAU; K3.td *= ab / Math.max(20, a); K3.ty += q; ab = a; wi = w; } });
  const up = e => { if (!P.delete(e.pointerId) || e.type !== 'pointerup' || weg > 8) return; const q = karteTreffer(PX(e), PY(e)); if (!q) return; UI.mark = UI.mark && Math.hypot(UI.mark.x - q.x, UI.mark.z - q.z) < 30 ? null : q; SND.play('ui'); if (UI.mark) L.markT = 1; note(UI.mark ? 'Markierung gesetzt: Sie gilt für dein nächstes Match' : 'Markierung entfernt'); };
  E.addEventListener('pointerup', up); E.addEventListener('pointercancel', up); E.addEventListener('wheel', e => { K3.td *= Math.exp(clamp(e.deltaY, -120, 120) * .0016); }, {passive: true});
}
// ---------- Auswahl der Bühne je Seite ----------
const EXTRA = {
  shop: {S: () => L.sh.S, step(dt) { L.sh.m.material.uniforms.as.value = cam.aspect; SHOW.shop(dt); }},
  karte: {S: () => L.ks.S, fov: 38, step: stepKarte},
  profil: {S: () => L.ps.S, step(dt) { const n = VH <= 560; cam.position.set(1.35 + Math.sin(L.t * .3) * .06, 1.42, n ? 5.7 : 6.2); cam.lookAt(1.35, n ? 1.02 : 1.1, 0); funken(dt, L.ps.farbe); }}
};
const studioFarbe = (P, f) => { P.c.value.set(f); P.licht[0].color.set(f); P.licht[1].color.set(f).lerp(col('#8fc0ff'), .6); P.keg.forEach(k => setzFarbe(k, f)); };
const funken = (dt, c) => { if (R1() < dt * 18) { const a = R1() * TAU, r = rnd(1, 1.9); FX.p(Math.cos(a) * r, .05, Math.sin(a) * r, 0, rnd(.4, 1.3), 0, R1() < .3 ? '#fff' : c, rnd(.02, .045), rnd(1.6, 2.8), 0); } };
function extraStage(t) { // gibt true zurück, wenn die Seite eine eigene Bühne hat
  const e = SAVE.eq; if (t === 'shop') { L.sh || buildShop(); SHOW.shopStart(); return true; }
  if (t === 'karte') { L.ks || buildKarte(); K3.vor = 1; return true; }
  if (t === 'profil') { const c = '#' + col(RANGF(SAVE.rang.p)).getHexString(); L.ps.farbe = c; studioFarbe(L.ps, c); const o = addFig(L.ps.S, e.skin.slice(5), 0, 0, .02, 'idle', e.back.slice(5), .12); if (SAVE.krone) o.f.krone(1); if (!RUHIG.matches) { o.em = 2; o.emN = 'jubel'; } return true; }
}
const RANGF = p => { try { return RAENGE[rangVon(p).i].c || '#5fb8ff'; } catch { return '#5fb8ff'; } };
// Belohnung abgeholt: Strahl, Ring und Konfetti
function feier(x = 0, y = .3, z = 0, n = 90) {
  if (RUHIG.matches) return; const c = L.ps?.farbe || '#ffd23a', p = new V3(x, y, z); FX2.strahl(p, c, 1.1, .9, 9); FX2.ring(p, c, 3.4, .8); FX2.ring(p, '#ffffff', 2.2, .5); for (let i = 0; i < n; i++) { const a = R1() * TAU, s = rnd(.6, 3); FX.p(x, y + .6, z, Math.sin(a) * s, rnd(2.4, 6), Math.cos(a) * s, pick1([c, '#fff', '#ffd23a', '#4fb8ff', '#ff6ad8']), rnd(.04, .09), rnd(1, 2.1), 5); }
}
// Kurzer Lichtstreifen beim Wechseln der Seite, Zahlen zählen hoch
function streif() { const b = $('#blitz'); b.classList.remove('an'); void b.offsetWidth; b.classList.add('an'); }
function zaehlen() { if (RUHIG.matches) return; document.querySelectorAll('#screen [data-n]').forEach((e, i) => { const n = +e.dataset.n, k = +e.dataset.k || 0, T = performance.now() + i * 50; const f = () => { if (!e.isConnected) return; const u = clamp((performance.now() - T) / 750), v = n * (1 - (1 - u) ** 3); e.textContent = v.toLocaleString('de-DE', {minimumFractionDigits: k, maximumFractionDigits: k}); if (u < 1) setTimeout(f, 32); }; f(); }); }

// ---------- Tageszeiten: jedes Match sieht anders aus ----------
const TAGE = [
  {n: 'Tag', s: [.45, .62, .5], top: '#1257c4', mid: '#5fb2f2', hor: '#d9eef8', sc: '#fff3d0', cs: '#8fb0cc', li: '#ffe6bc', lk: 3.9, he: '#d4e4ff', hb: '#98a274', hk: 2.35, fog: '#bfe0ee', fk: 0, deep: '#0b4f86', shal: '#27b6c4', sky: '#a9d8f2', env: .55, st: 0},
  {n: 'Abendrot', s: [.66, .3, .5], top: '#2a4a9c', mid: '#d67a66', hor: '#ffc47a', sc: '#ffb35c', cs: '#8a5f8f', li: '#ffb066', lk: 4.5, he: '#e2b6d0', hb: '#927a60', hk: 2.05, fog: '#f0b286', fk: .72, deep: '#23407a', shal: '#3a9aa6', sky: '#ffbf90', env: .42, st: .25},
  {n: 'Morgen', s: [-.5, .4, .55], top: '#3d74d8', mid: '#a9a6ee', hor: '#ffd9d2', sc: '#ffe0c4', cs: '#a29ad0', li: '#ffdcc0', lk: 3.7, he: '#dcd2ff', hb: '#9a9c80', hk: 2.2, fog: '#ecd0de', fk: .6, deep: '#2a5a9a', shal: '#58c0c8', sky: '#ecd0ee', env: .5, st: 0},
  {n: 'Mondnacht', s: [.4, .6, -.55], top: '#081238', mid: '#1b3c86', hor: '#4f79c4', sc: '#cfe0ff', cs: '#23386e', li: '#a9c6ff', lk: 2.7, he: '#7f9cec', hb: '#46587a', hk: 1.9, fog: '#4468ac', fk: .84, deep: '#0a2a5e', shal: '#1f7a9c', sky: '#5a86d0', env: .22, st: 1}];
let TZ = TAGE[0]; const TZF = col('#fff'), tzC = new THREE.Color();
TAGE.forEach((Z, i) => Object.assign(Z, {cw: [1, 1, 1, .36][i], cl: [.43, .4, .43, .3][i], ex: [1, 1, 1, 1.12][i]}));
// Die Zeit läuft im Match weiter: Tag wird Abend, Abend wird Nacht, Nacht wird Morgen
const TLAUF = {a: 0, z: 1, t: 0}, TNACH = [1, 3, 0, 2], tzA = new THREE.Color(), tzB = new THREE.Color();
function tagMisch(A, B, k) { const Z = {...A}; if (k > 0) for (const n in A) { const a = A[n], b = B[n]; if (typeof a === 'number') Z[n] = lerp(a, b, k); else if (n === 's') Z.s = a.map((v, i) => lerp(v, b[i], k)); else if (n !== 'n') Z[n] = '#' + tzA.set(a).lerp(tzB.set(b), k).getHexString(); } if (k > .5) Z.n = B.n; return Z; }
function tagSetzen(Z) {
  TZ = Z; SONNE.set(...Z.s).normalize(); const u = W.sky.u; u.sun.value.copy(SONNE); for (const k of ['top', 'mid', 'hor', 'sc', 'cs']) u[k].value.set(Z[k]); u.st.value = Z.st; u.cw.value = Z.cw; u.cl.value = Z.cl; W.sun.color.set(Z.li); W.sun.intensity = Z.lk; W.hemi.color.set(Z.he); W.hemi.groundColor.set(Z.hb); W.hemi.intensity = Z.hk; const w = W.water.material.uniforms; w.sun.value.copy(SONNE); w.deep.value.set(Z.deep); w.shal.value.set(Z.shal); w.sky.value.set(Z.sky); w.fogC.value.set(Z.fog); TZF.set(Z.fog); MAT.envMapIntensity = Z.env; SMAT.envMapIntensity = Z.env * .9; PP.ex = Z.ex;
}
function tageszeit(i) { TLAUF.a = i; TLAUF.z = TNACH[i]; TLAUF.t = 0; tagSetzen(TAGE[i]); W.scene.fog.color.set(TAGE[i].fog); W.scene.fog.density = .00036; }
function tagLauf(dt) { if (!G || G.tr || (TLAUF.t -= dt) > 0) return; TLAUF.t = 1; const k = smooth(120, 600, G.t); if (k > 0) tagSetzen(tagMisch(TAGE[TLAUF.a], TAGE[TLAUF.z], k)); }
const tzNebel = c => tzC.set(c).lerp(TZF, TZ.fk);
// Schwebende Inseln mit Wasserfällen am Himmel über der Karte
function himmelsInseln() {
  W.fern = [[-430, 185, -470, 58, 0], [500, 215, 330, 72, 1], [-520, 170, 420, 48, 2], [450, 180, -520, 52, 3]].map(([x, y, z, R0, nr]) => { const g = new THREE.Group(), m = schwebInsel(nr + 11, R0, (k, setz, r) => { for (let i = 0; i < 9; i++) { const a = r() * TAU, d = R0 * (.35 + r() * .45); setz(Math.sin(a) * d, Math.cos(a) * d, 1.3 + r() * .8, q => VEG[(i + nr) % 2].f(q, 1)); } const y0 = R0 * .06; if (nr % 2) { k.add(cyl(3, 3.8, 15, 14), '#e8dcc8', {at: [0, y0 + 7.5, 0]}).add(new THREE.ConeGeometry(4.8, 8, 14), '#3f7fd0', {at: [0, y0 + 19, 0]}); for (const h of [5, 10]) k.add(box(1.2, 1.8, .3), '#ffe2a0', {at: [0, y0 + h, 3.5], glow: 3}); } else for (let i = 0; i < 9; i++) { const a = i * 2.4, d = i ? 2.4 + i * .7 : 0; k.add(cyl(0, 1.3, i ? 7 : 15, 6), i % 2 ? '#7fe8ff' : '#c07aff', {at: [Math.sin(a) * d, y0 + (i ? 3 : 7), Math.cos(a) * d], rot: [Math.cos(a) * .35 * Math.min(1, i), 0, -Math.sin(a) * .35 * Math.min(1, i)], glow: 1.5}); } }); m.receiveShadow = false; g.add(m); const f = wasserfall(R0 * .22, R0 * 3); f.position.set(0, -R0 * 1.45, R0 * .82); g.add(f); g.position.set(x, y, z); g.rotation.y = Math.atan2(-x, -z); W.scene.add(g); return {g, y, nr}; });
}
// ---------- Wucht: Tempo-Streifen, Zeitlupe bei Treffern, Serien ----------
const WU = {ge: 0, slow: 0, serie: 0, zt: -99, puls: 0};
const zeit = dt0 => { if (NET.an) return 1; if (WU.slow > 0) { WU.slow -= dt0; return .3; } return 1; };
function stepWucht(dt) { tagLauf(dt);
  const v = G.view, me = v === G.me && v.alive, r = RUHIG.matches || SAVE.set.ruhig, z = !me || r ? 0 : v.st === 'dive' ? clamp(-v.vy / 40, .35, 1) : v.st === 'glide' ? .16 : v.zip ? .7 : v.slide ? .75 : v.sp > 7.4 && !v.air ? .3 : 0; WU.ge = lerp(WU.ge, z, 1 - Math.exp(-dt * 5)); PP.ge = WU.ge > .02 ? WU.ge : 0; PP.wu = r ? 0 : Math.min(1, FX2.shake * 1.3);
  if (me && !r && v.st === 'ground' && !G.over) { const s = clamp((IN.k.a ? 1 : 0) - (IN.k.d ? 1 : 0) - (IN.mx || 0), -1, 1) * clamp(v.sp / 8); WU.roll = lerp(WU.roll || 0, s * .014, 1 - Math.exp(-dt * 6)); cam.rotateZ(WU.roll); }
  if (v.st === 'dive' && !r && R1() < dt * 26) FX2.q(v.x + rnd(-7, 7), v.y - 14, v.z + rnd(-7, 7), 0, 4, 0, '#ffffff', 1.4, 3, .8, .16);
  if (!W.hieb) { W.hieb = new THREE.Mesh(new THREE.RingGeometry(.75, 1.75, 30, 1, -.2, 2.5), new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: {a: {value: 0}, c: {value: col('#bfe8ff')}}, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 p;uniform float a;uniform vec3 c;void main(){float r=(length(p)-.75),w=atan(p.y,p.x);float k=smoothstep(2.3,.2,w)*smoothstep(-.2,.05,w);gl_FragColor=vec4(c,a*k*pow(r,1.6)*(.6+.4*sin(r*40.)));}'})); W.scene.add(W.hieb); }
  { const s = me && v.st === 'ground' && v.slot < 0 ? v.swing : 1, h = W.hieb; h.visible = s < .75; if (h.visible) { h.material.uniforms.a.value = Math.sin(clamp(s / .75) * Math.PI) * 1.1; h.position.set(v.x + Math.sin(v.yaw) * .25, v.y + 1.25, v.z + Math.cos(v.yaw) * .25); h.rotation.set(0, v.yaw - Math.PI / 2, 0); h.rotateX(.35); h.rotateZ(1.5 - s * 3.1); } }
  if (W.fern) for (const f of W.fern) f.g.position.y = f.y + Math.sin(W.time.value * .22 + f.nr) * 5;
}
function elimWucht(e) { if (G.over) return; if (!RUHIG.matches) WU.slow = .13; const t = performance.now(); WU.serie = t - WU.zt < 12000 ? WU.serie + 1 : 1; WU.zt = t; const n = ['', '', 'DOPPEL', 'DREIFACH', 'VIERFACH'][WU.serie] || (WU.serie > 4 ? 'UNAUFHALTSAM' : ''); if (n) { const d = document.createElement('div'); d.className = 'serie'; d.textContent = n + (WU.serie > 4 ? '!' : '-ELIMINIERUNG'); $('#nums').append(d); setTimeout(() => d.remove(), 1700); SND.play('quest'); } const p = posOf(e); for (let i = 0; i < 26; i++) { const a = R1() * TAU, s = rnd(2, 7); FX2.q(p.x, p.y + 1, p.z, Math.sin(a) * s, rnd(1, 7), Math.cos(a) * s, i % 3 ? '#5fc8ff' : '#ffffff', .16, .02, rnd(.4, .9), 1, 1, 7, 1.4); } }
