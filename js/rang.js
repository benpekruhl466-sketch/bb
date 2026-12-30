// ===== Ranked: von Bronze 1 bis Unreal Legend =====
// n Name, von = nötige Rangpunkte, st = Stufen, e = Einsatz je Match, a/b/c = Farben hell/mittel/dunkel, s = Können der Gegner
const RAENGE = [
  {n: 'Bronze', von: 0, st: 3, e: 0, a: '#ffd2a0', b: '#c97a3c', c: '#5a2c12', s: .08},
  {n: 'Silber', von: 300, st: 3, e: 3, a: '#ffffff', b: '#a9bccc', c: '#3f5060', s: .18},
  {n: 'Gold', von: 600, st: 3, e: 6, a: '#fff6b0', b: '#f5b524', c: '#7a4405', s: .28},
  {n: 'Platin', von: 900, st: 3, e: 9, a: '#d8fffa', b: '#3fd0c8', c: '#0d5560', s: .38},
  {n: 'Diamant', von: 1200, st: 3, e: 13, a: '#e2f1ff', b: '#4a9cff', c: '#16307e', s: .47},
  {n: 'Elite', von: 1500, st: 1, e: 17, a: '#ffffff', b: '#7c879c', c: '#15181f', s: .55},
  {n: 'Champion', von: 1650, st: 1, e: 21, a: '#ffe0b0', b: '#ff5a2c', c: '#6e0f18', s: .62},
  {n: 'Unreal', von: 1850, st: 1, e: 25, a: '#f6d0ff', b: '#a43cff', c: '#32087a', s: .7},
  {n: 'Unreal Legend', von: 2100, st: 1, e: 28, a: '#fffbe0', b: '#ff4fd0', c: '#3a0a8c', s: .78}
];
Object.assign(MODES, {
  ranked: {n: 'Ranked – Solo', s: 'Bronze 1 bis Unreal Legend', team: 1, players: 100, rang: 1},
  rankedduo: {n: 'Ranked – Duo', s: '40 Zweierteams kämpfen um Rangpunkte', team: 2, players: 80, rang: 1},
  rankedsquad: {n: 'Ranked – Squad', s: '20 Viererteams kämpfen um Rangpunkte', team: 4, players: 80, rang: 1}
});
// Aus Punkten den Rang bestimmen: i Rang, d Stufe (1–3), u Anteil bis zur nächsten Stufe
function rangVon(p) {
  let i = RAENGE.length - 1; while (i && p < RAENGE[i].von) i--; const r = RAENGE[i], nx = RAENGE[i + 1], w = nx ? (nx.von - r.von) / r.st : 0, d = nx ? Math.min(r.st - 1, Math.floor((p - r.von) / w)) : 0, a = r.von + d * w;
  return {i, d: d + 1, r, a, z: nx ? a + w : null, u: nx ? (p - a) / w : 1, n: r.n + (r.st > 1 ? ' ' + (d + 1) : ''), k: i * 10 + d};
}
const naechster = q => q.z == null ? null : rangVon(q.z);
let emNr = 0;
// Abzeichen als eigene Zeichnung: je höher der Rang, desto mehr Flügel, Kristalle und Strahlen
function emblem(i, d = 0, gr = 64) {
  const {a, b, c} = RAENGE[i], id = 'em' + ++emNr, G1 = `url(#${id}a)`, G2 = `url(#${id}b)`, p = (d, f, x = '') => `<path d="${d}" fill="${f}" ${x}/>`, rand = `stroke="${c}" stroke-width="2.4" stroke-linejoin="round"`; let s = '';
  const spiegel = t => t + `<g transform="matrix(-1 0 0 1 100 0)">${t}</g>`;
  if (i >= 7) { let q = ''; const n = i === 8 ? 16 : 10; for (let k = 0; k < n; k++) q += `<path d="M50 50L${46.5} 4L50 -3L53.500 4Z" transform="rotate(${k * 360 / n} 50 50) ${k % 2 ? 'translate(9 9) scale(.82)' : ''}"/>`; s += `<g fill="${i === 8 ? `url(#${id}c)` : b}" opacity=".85" class="strahl">${q}</g>`; }
  if (i >= 1) s += spiegel(p('M34 34L10 26L16 40L6 42L18 54L12 60L34 66Z', G2, rand));
  if (i >= 2) s += spiegel(p('M30 26L4 10L10 26L-2 24L10 40L30 46Z', G1, rand));
  if (i >= 3) s += spiegel(p('M28 62L8 66L18 72L14 80L34 78Z', G2, rand));
  if (i >= 4) s += spiegel(p('M22 20L14 2L30 12Z', a, rand));
  // Schild
  if (i < 4) s += p('M50 10L82 24V54C82 74 66 86 50 94C34 86 18 74 18 54V24Z', G2, rand) + p('M50 18L75 29V54C75 69 62 79 50 86C38 79 25 69 25 54V29Z', G1) + p('M50 18L75 29V54C75 69 62 79 50 86Z', c, 'opacity=".22"');
  else if (i === 4) s += p('M50 6L84 34L50 96L16 34Z', G2, rand) + p('M50 13L30 34L50 88Z', a, 'opacity=".75"') + p('M50 13L70 34L50 88Z', b) + p('M30 34H70L50 13Z', '#fff', 'opacity=".55"') + p('M70 34H79L50 88Z', c, 'opacity=".5"');
  else s += p('M50 4L86 26V66L50 98L14 66V26Z', G2, rand) + p('M50 13L78 30V62L50 87L22 62V30Z', i === 5 ? '#262b36' : G1) + p('M50 13L78 30V62L50 87Z', c, 'opacity=".3"');
  // Zeichen in der Mitte
  if (i < 4) { const w = d || 1; for (let k = 0; k < w; k++) { const y = 52 + (k - (w - 1) / 2) * 15; s += p(`M32 ${y + 6}L50 ${y - 7}L68 ${y + 6}V${y + 14}L50 ${y + 1}L32 ${y + 14}Z`, '#fff', `stroke="${c}" stroke-width="1.600"`); } }
  if (i === 4) for (let k = 0; k < (d || 1); k++) s += p(`M0 -6L5 0L0 6L-5 0Z`, '#fff', `stroke="${c}" stroke-width="1.200" transform="translate(${50 + (k - ((d || 1) - 1) / 2) * 13} 45)"`);
  if (i === 5) s += p('M50 26L57 44L75 46L61 57L66 76L50 65L34 76L39 57L25 46L43 44Z', '#ff3b4a', 'stroke="#fff" stroke-width="2.200" stroke-linejoin="round"');
  if (i === 6) s += p('M28 64L24 36L38 48L50 28L62 48L76 36L72 64Z', '#ffe27a', `stroke="${c}" stroke-width="2.200" stroke-linejoin="round"`) + p('M29 68H71V75H29Z', '#ffe27a', `stroke="${c}" stroke-width="2"`);
  if (i >= 7) s += p('M50 20C56 34 70 40 68 56C67 68 59 75 50 78C41 75 33 68 32 56C31 48 36 43 40 38C41 44 44 46 46 46C44 36 46 28 50 20Z', i === 8 ? '#fff3a8' : '#fff', `stroke="${c}" stroke-width="2.200" stroke-linejoin="round"`) + p('M50 46C54 53 59 56 57 64C56 69 53 71 50 72C47 71 44 69 43 64C42 58 48 54 50 46Z', i === 8 ? '#ff4fd0' : b);
  if (i === 8) s += p('M30 14L26 -8L39 2L50 -14L61 2L74 -8L70 14Z', '#ffd23a', 'stroke="#7a3a05" stroke-width="2.200" stroke-linejoin="round"');
  return `<svg class="emb e${i}" viewBox="-6 -16 112 118" width="${gr}" height="${gr}" role="img" aria-label="${RAENGE[i].n}"><defs><linearGradient id="${id}a" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient><linearGradient id="${id}b" x1=".6" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><linearGradient id="${id}c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd23a"/><stop offset=".5" stop-color="#ff4fd0"/><stop offset="1" stop-color="#3fd8ff"/></linearGradient></defs>${s}</svg>`;
}
const rangBalken = (q, x = '') => `<span class="rbar" style="--a:${q.r.a};--b:${q.r.b}"><i style="width:${q.u * 100}%"></i>${x}</span>`;
const rangText = p => { const q = rangVon(p); return q.z == null ? `${de(p)} RP` : `${de(p)} / ${de(q.z)} RP`; };
// Karte in der Lobby
function rangKarte() { const p = SAVE.rang.p, q = rangVon(p); return `<button id="rg" data-a="rang" style="--a:${q.r.a};--b:${q.r.b};--c:${q.r.c}" aria-label="Ranked, dein Rang: ${q.n}">${emblem(q.i, q.d, 58)}<span><small>RANKED</small><b>${q.n}</b>${rangBalken(q)}<em>${rangText(p)}</em></span></button>`; }
// Punkte: Einsatz des Rangs, dazu Platzierung und Eliminierungen
const PLATZ = [[1, 50], [2, 40], [3, 36], [5, 30], [10, 23], [20, 14], [35, 6]];
function rangPunkte(platz, elims, teams, p) {
  const f = teams > 60 ? 1 : teams > 30 ? .5 : .28, pl = PLATZ.find(([n]) => platz <= (n === 1 ? 1 : Math.max(2, Math.ceil(n * f)))), e = rangVon(p).r.e; return {pl: pl ? pl[1] : 0, el: Math.min(60, elims * 6), e, sum: (pl ? pl[1] : 0) + Math.min(60, elims * 6) - e};
}
function rangAbrechnung() {
  if (!G.M.rang) return null; const R = SAVE.rang, vor = R.p, q = rangVon(vor), w = rangPunkte(G.place, G.me.kills, G.M.players / G.M.team, vor); R.p = Math.max(q.r.von, vor + w.sum); R.n++; if (G.win) R.s++; let v = 0; const z = rangVon(R.p); R.best = Math.max(R.best, R.p);
  while (R.lohn < z.i) { R.lohn++; v += R.lohn * 100; } SAVE.coins += v; return {...w, vor, nach: R.p, v};
}
// Ergebnis: Balken läuft hoch, beim Aufstieg springt das neue Abzeichen herein
function rangErgebnis(x) {
  const el = document.createElement('div'); el.id = 'rgr'; $('#result').append(el); const a = rangVon(x.vor), b = rangVon(x.nach), auf = b.k > a.k, ab = b.k < a.k;
  const zeig = (p, neu) => { const q = rangVon(p); if (neu || !el.firstChild) { el.style.cssText = `--a:${q.r.a};--b:${q.r.b};--c:${q.r.c}`; el.innerHTML = `<div class="gem ${neu ? 'neu' : ''}">${emblem(q.i, q.d, 120)}</div><small>${neu ? auf ? 'RANG AUFGESTIEGEN' : 'RANG VERLOREN' : 'RANKED'}</small><b>${q.n}</b>${rangBalken(q)}<em></em><p><span>Platz ${x.pl ? '+' + x.pl : 0}</span><span>Elims ${x.el ? '+' + x.el : 0}</span>${x.e ? `<span class="m">Einsatz −${x.e}</span>` : ''}</p>${x.v ? `<p class="vb">+${coin(x.v)} V-Bucks für den neuen Rang</p>` : ''}`; } el.querySelector('.rbar i').style.width = q.u * 100 + '%'; el.querySelector('em').innerHTML = `${rangText(Math.round(p))} <u class="${x.nach < x.vor ? 'm' : ''}">${x.nach < x.vor ? '−' : '+'}${Math.abs(x.nach - x.vor)}</u>`; return q; };
  let k = zeig(x.vor).k, t0 = 0; const T = RUHIG.matches ? 1 : 1500, lauf = t => { if (!el.isConnected) return; t0 ||= t + 500; const u = clamp((t - t0) / T), p = lerp(x.vor, x.nach, 1 - (1 - u) ** 3), q = rangVon(u < 1 ? p : x.nach); if (q.k !== k) { k = q.k; zeig(u < 1 ? p : x.nach, 1); SND.play(auf ? 'chest' : 'ui'); } else zeig(u < 1 ? p : x.nach); if (u < 1) requestAnimationFrame(lauf); }; requestAnimationFrame(lauf);
}
// Kleine Anzeige im Match: Rang und Punkte, die es gerade geben würde
let rhT = 0; function rangHud() { const el = $('#rh'); el.hidden = !G.M.rang; if (!G.M.rang || rhT-- > 0) return; rhT = 25; const q = rangVon(SAVE.rang.p), w = rangPunkte(G.me.alive ? teamsAlive() : G.me.place, G.me.kills, G.M.players / G.M.team, SAVE.rang.p); if (el.dataset.k !== String(q.k)) { el.dataset.k = q.k; el.innerHTML = emblem(q.i, q.d, 26) + `<b>${q.n}</b><i></i>`; } put('#rh i', (w.sum < 0 ? '−' : '+') + Math.abs(w.sum)); el.classList.toggle('m', w.sum < 0); }
MODAL.rang = () => {
  const p = SAVE.rang.p, q = rangVon(p), n = naechster(q);
  modal(`<div class="rgk" style="--a:${q.r.a};--b:${q.r.b};--c:${q.r.c}">${emblem(q.i, q.d, 116)}<div><small>DEIN RANG</small><h2>${q.n}</h2>${rangBalken(q)}<p>${n ? `Noch <b>${de(q.z - p)} RP</b> bis ${n.n}` : 'Höchster Rang erreicht. Du bist eine Legende!'}</p><p>Bestwert: ${rangVon(SAVE.rang.best).n} · ${de(SAVE.rang.n)} Matches · ${de(SAVE.rang.s)} Siege</p></div></div>
  <div class="rlt">${RAENGE.map((r, i) => `<div class="${i === q.i ? 'da' : i < q.i ? 'ok' : ''}" style="--b:${r.b}">${emblem(i, i < 5 ? 3 : 0, 52)}<b>${r.n}</b><small>${i === q.i ? 'Hier bist du' : 'ab ' + de(r.von) + ' RP'}</small></div>`).join('')}</div>
  <div class="mods rm">${['ranked', 'rankedduo', 'rankedsquad'].map(k => `<button data-mode="${k}" class="${SAVE.mode === k ? 'on' : ''}"><b>${MODES[k].n}</b><small>${MODES[k].players} Spieler, davon ${MODES[k].players - 1} KI</small></button>`).join('')}</div>
  <p>Gute Platzierungen bringen bis zu 50 Punkte, jede Eliminierung 6. Ab Silber kostet jedes Match einen kleinen Einsatz, und die Gegner werden stärker. Unter Stufe 1 deines Rangs fällst du nie. Für jeden neuen Rang gibt es V-Bucks.</p>`);
};
