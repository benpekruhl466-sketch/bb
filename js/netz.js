// ===== Mehrspieler: echte Freunde, die das Spiel gerade offen haben =====
// Alles läuft über den eigenen Zustand (presence): Lobby, Party, Matchstart, Position, Ereignisse.
// Alle bauen das Match aus demselben Startwert. Jeder steuert sich selbst, ein Gerät (host) steuert Bots, Sturm und Abwürfe.
// Fällt der Host aus, übernimmt der nächste. Was von anderen kommt, wird immer geprüft.
const ZEICHEN = (() => { let s = ''; for (let i = 35; i < 127; i++) if (i !== 92) s += String.fromCharCode(i); return s; })(), ZN = ZEICHEN.length;
const z1 = v => ZEICHEN[clamp(Math.round(v) || 0, 0, ZN - 1)], z2 = (v, a, b) => { const q = clamp(Math.round((v - a) / (b - a) * (ZN * ZN - 1)) || 0, 0, ZN * ZN - 1); return ZEICHEN[Math.floor(q / ZN)] + ZEICHEN[q % ZN]; };
const l1 = (s, i) => Math.max(0, ZEICHEN.indexOf(s[i])), l2 = (s, i, a, b) => a + (l1(s, i) * ZN + l1(s, i + 1)) / (ZN * ZN - 1) * (b - a);
const ZL = (v, a, b, d = 0) => typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : d, r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
const WL = Object.keys(WEAPONS), RL = 'gurel', ZST = ['bus', 'dive', 'glide', 'ground'], TYPS = {a: AMMO, h: HEALS, m: {wood: 1, stone: 1, metal: 1}};
const wCode = w => w && w.t === 'w' ? 1 + WL.indexOf(w.id) * 5 + RL.indexOf(w.r) : 0, wLies = c => { if (!(c > 0)) return null; const id = WL[Math.floor((c - 1) / 5)], r = RL[(c - 1) % 5]; return id && r ? {t: 'w', id, r, mag: 1} : null; };
const nameOk = n => String(n ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').trim().slice(0, 16) || 'Spieler', itemOk = (t, id, d) => ITEMS[t + ':' + id] ? id : d;

const NET = {
  room: null, da: false, stand: 'sucht', pa: null, ko: [], fertig: 0, emN: 0, zuletzt: '', neu: {}, leute: new Map(), inv: [], nein: null, rufe: [], erledigt: {}, gemeldet: '',
  an: false, host: false, fern: false, saat: false, id: '', ich: 0, rolle: [],
  // ---------- Verbindung ----------
  async los() {
    try { const r = window.claude?.use && await claude.use('room'); if (!r) { NET.stand = 'weg'; NET.zeig(); return; } NET.room = r; r.onPeers(c => { NET.lobby(); }, () => { NET.stand = 'weg'; NET.zeig(); }); NET.stand = 'da'; NET.melde(); setInterval(() => NET.lobby(), 1000); } catch { NET.stand = 'weg'; } NET.zeig();
  },
  andere() { const o = []; if (NET.room) for (const p of NET.room.peers()) if (p.kind === 'viewer' && !p.sameTab && p.presence?.n != null) o.push(p); return o; },
  selbst() { return NET.room?.peers().find(p => p.sameTab)?.peer || ''; },
  pr(p) { return NET.room?.peers().find(q => q.peer === p)?.presence; },
  leiter() { return NET.pa || NET.selbst(); },
  gruppe() { const l = NET.leiter(); return NET.andere().filter(p => p.peer === l || p.presence.pa === l).sort((a, b) => (b.peer === l) - (a.peer === l) || (a.peer < b.peer ? -1 : 1)).slice(0, 3); },
  sende(o) { NET.room?.presence(o).catch(() => {}); },
  melde() { const o = {n: nameOk(SAVE.name), s: SAVE.eq.skin.slice(5), b: SAVE.eq.back.slice(5), g: SAVE.eq.glide.slice(6), k: SAVE.eq.pick.slice(5), l: level(), pa: NET.pa, r: NET.fertig, ko: NET.ko.length ? NET.ko : null, inv: NET.inv.length ? NET.inv : null, ne: mode === 'menu' ? NET.nein : null, im: mode === 'menu' ? 0 : 1}, j = JSON.stringify(o); if (NET.room && j !== NET.zuletzt) { NET.zuletzt = j; NET.sende(o); } },
  // ---------- Lobby und Party ----------
  lobby() {
    if (!NET.room) return; const ich = NET.selbst(); if (!ich) return; const A = NET.andere(), jetzt = Date.now();
    for (const p of A) if (!NET.leute.has(p.peer)) { NET.leute.set(p.peer, 1); NET.ruf(p); } for (const k of [...NET.leute.keys()]) if (!A.some(p => p.peer === k)) NET.leute.delete(k);
    if (NET.pa) { const l = A.find(p => p.peer === NET.pa); if (!l) { NET.weg ||= jetzt; if (jetzt - NET.weg > 6000) { NET.pa = null; NET.fertig = 0; note('Party aufgelöst'); } } else { NET.weg = 0; const lp = l.presence.pa; if (Array.isArray(l.presence.ko) && l.presence.ko.includes(ich)) { NET.pa = null; NET.fertig = 0; note('Du bist nicht mehr in der Party'); } else if (lp === ich) { if (ich < l.peer) NET.pa = null; } else if (typeof lp === 'string' && lp) NET.pa = lp; } }
    NET.ko = NET.ko.filter(k => A.some(p => p.peer === k && p.presence.pa === ich));
    NET.pruefe(A, jetzt);
    const G0 = NET.gruppe(), menschen = G0.map(p => { const q = p.presence; return [nameOk(q.n), itemOk('skin', q.s, 'rebel'), p.peer, itemOk('back', q.b, 'none'), ZL(q.l, 1, 9999, 1) | 0, q.r ? 1 : 0, q.im ? 1 : 0]; }), ki = NET.pa ? [] : UI.party.filter(p => !p[2]);
    const neu = menschen.concat(ki).slice(0, 3), j = JSON.stringify([neu, NET.pa, NET.fertig]); if (j !== NET.bild) { const alt = UI.party.filter(p => p[2]).map(p => p[2]); for (const m of menschen) if (!alt.includes(m[2])) { note(m[0] + ' ist in deiner Party', 'gold'); SND.play('ready'); } NET.bild = j; UI.party = neu; NET.zeig(); }
    const wer = JSON.stringify([A.map(p => [p.peer, p.presence.n, p.presence.s, p.presence.im, p.presence.pa]), NET.inv]); if (wer !== NET.wer) { NET.wer = wer; if (mode === 'menu') { if ($('#nf')) MODAL.friends(); if (UI.tab === 'lobby') draw(); } }
    for (const p of A) { const c = p.presence.ch, n = NET.neu[p.peer] || 0; if (Array.isArray(c) && G0.includes(p)) { for (const m of c.slice(-4)) if (Array.isArray(m) && m[0] > n) { NET.neu[p.peer] = m[0]; UI.chat.push([nameOk(p.presence.n), String(m[1]).slice(0, 120)]); if ($('#cl')) chatDraw(); else (G ? toast : note)(nameOk(p.presence.n) + ': ' + String(m[1]).slice(0, 60)); SND.play('ui'); } }
      const e = p.presence.em; if (Array.isArray(e) && e[0] !== p_em.get(p.peer)) { const erst = !p_em.has(p.peer); p_em.set(p.peer, e[0]); const i = UI.party.findIndex(q => q[2] === p.peer), f = L.figs?.[i + 1]; if (!erst && i >= 0 && f && mode === 'menu' && UI.tab === 'lobby' && EMO[e[1]]) { f.em = 3.4; f.f.T = 0; f.emN = e[1]; } } }
    // Der Leiter startet, alle kommen mit
    const st = NET.pr(NET.leiter())?.st; if (NET.pa && st && typeof st.id === 'string' && st.id !== NET.id && st.id !== NET.verpasst) { const war = Array.isArray(st.ro) && st.ro.some(r => r?.p === ich); if (war && (!G || G.over) && (mode === 'menu' || !$('#result').hidden)) NET.mit(st); else if (war && G && !G.over && NET.id !== st.id) NET.verpasst = st.id; }
    NET.melde();
  },
  // Jemand hat das Spiel geöffnet: melden und Einladen anbieten
  ruf(p) { if (UI.party.some(q => q[2] === p.peer)) return; const t = nameOk(p.presence.n) + ' ist online'; SND.play('quest'); if (mode === 'menu') NET.rufe.push([p.peer, Date.now()]); else if (G) toast(t); },
  frei() { return NET.gruppe().length < 3; },
  offen(peer) { return NET.inv.some(v => v[0] === peer); },
  // Einladung: steht in der eigenen Anwesenheit, der andere nimmt an oder lehnt ab
  lade(peer) { const p = NET.pr(peer); NET.rufe = NET.rufe.filter(r => r[0] !== peer); if (!p) note('Der Spieler ist nicht mehr online'); else if (NET.offen(peer)) note('Einladung läuft schon'); else if (!NET.frei()) note('Deine Party ist voll'); else { NET.ko = NET.ko.filter(k => k !== peer); NET.inv = [...NET.inv, [peer, Date.now()]].slice(-6); note(nameOk(p.n) + ' wurde eingeladen'); SND.play('ready'); } NET.lobby(); },
  antwort(peer, ja) { const v = NET.anfrage(peer); if (v) { NET.erledigt[peer] = v[1]; if (!ja) NET.nein = [peer, v[1]]; } if (ja) NET.zuParty(peer); NET.lobby(); },
  anfrage(peer) { const l = NET.pr(peer)?.inv, ich = NET.selbst(); return Array.isArray(l) ? l.find(v => Array.isArray(v) && v[0] === ich && typeof v[1] === 'number' && v[1] !== NET.erledigt[peer]) : null; },
  pruefe(A, jetzt) {
    const l = NET.leiter(); if (mode !== 'menu') NET.inv = [];
    NET.inv = NET.inv.filter(([k, z]) => { const p = A.find(q => q.peer === k); if (!p || p.presence.pa === l || jetzt - z > 180000) return false; const n = p.presence.ne; if (Array.isArray(n) && n[0] === NET.selbst() && n[1] === z) { note(nameOk(p.presence.n) + ' kann gerade nicht'); return false; } return true; });
    NET.rufe = NET.rufe.filter(([k, z]) => jetzt - z < 25000 && !NET.offen(k) && k !== l && !NET.erledigt[k] && A.some(p => p.peer === k && p.presence.pa !== l));
    let h = '', key = ''; const K = (p, t, u, b) => `${th('skin:' + itemOk('skin', p.presence.s, 'rebel'))}<span><b>${esc(nameOk(p.presence.n))}</b><small>${t}</small></span><div>${b}</div>`;
    const v = A.find(p => p.presence.pa !== l && p.peer !== l && NET.anfrage(p.peer));
    if (v) { key = 'v' + v.peer + NET.anfrage(v.peer)[1]; if (key !== NET.gemeldet) { NET.gemeldet = key; SND.play('quest'); if (mode !== 'menu' && G) toast(nameOk(v.presence.n) + ' lädt dich in die Lobby ein'); } h = K(v, 'lädt dich in die Lobby ein', 0, `<button class="gold" data-ja="${esc(v.peer)}">Annehmen</button><button data-nein="${esc(v.peer)}">Ablehnen</button>`); }
    else if (NET.rufe.length && NET.frei()) { const p = A.find(q => q.peer === NET.rufe[0][0]); key = 'r' + p.peer + p.presence.n + p.presence.s; h = K(p, 'ist jetzt online', 0, `<button class="gold" data-ne="${esc(p.peer)}">Einladen</button><button data-spaeter="${esc(p.peer)}">Später</button>`); }
    if (mode !== 'menu') h = key = ''; let e = $('#ruf'); if (key === (e?.dataset.k || '')) return; e?.remove(); if (!h) return; e = document.createElement('div'); e.id = 'ruf'; e.dataset.k = key; e.setAttribute('role', 'status'); e.innerHTML = h; document.body.append(e);
  },
  zuParty(peer) { const p = NET.pr(peer); if (!p) return note('Der Spieler ist nicht mehr online'); const l = typeof p.pa === 'string' && p.pa && p.pa !== NET.selbst() ? p.pa : peer; if (p.pa === NET.selbst()) { ACT.close(); return note('Ihr seid schon zusammen'); } if (NET.andere().filter(q => q.peer === l || q.presence.pa === l).length >= 4) return note('Die Party ist voll'); NET.pa = l; NET.ko = []; NET.fertig = 0; NET.weg = 0; ACT.close(); NET.lobby(); },
  verlassen() { NET.pa = null; NET.fertig = 0; NET.lobby(); draw(); if (UI.tab === 'lobby' && mode === 'menu') stage('lobby'); },
  raus(peer) { if (NET.pa) return NET.verlassen(); if (!NET.ko.includes(peer)) NET.ko.push(peer); NET.sende({ko: NET.ko}); },
  zeig() { if (mode !== 'menu') return; if ($('#nf')) MODAL.friends(); if (UI.tab === 'lobby') { draw(); stage('lobby'); } else draw(); },
  schreib(t) { NET.ch = [...(NET.ch || []), [Date.now(), t]].slice(-4); NET.sende({ch: NET.ch}); },
  emote(id) { NET.emN++; NET.sende({em: [NET.emN, id]}); },
  // ---------- Start ----------
  echt() { return UI.party.some(p => p[2]); },
  bereit() { // Rückgabe wahr: hier nicht selbst starten
    if (!NET.pa || !NET.echt()) return false; NET.fertig = NET.fertig ? 0 : 1; note(NET.fertig ? 'Du bist bereit. Der Leader startet das Match.' : 'Nicht mehr bereit'); NET.lobby(); draw(); return true;
  },
  plan(m) { // Der Leiter legt das Match fest
    NET.schluss(); if (!NET.echt() || NET.pa || m === 'training') return m; const M = UI.party.filter(p => p[2] && !p[6]); if (!M.length) return m; const n = M.length + 1, md = MODES[m].team >= n && !MODES[m].rang ? m : n > 2 ? 'squad' : 'duo'; if (md !== m) note('Mit Freunden wird ' + (md === 'duo' ? 'Duo' : 'Squad') + ' gespielt');
    const e = SAVE.eq, ro = [{p: NET.selbst(), n: nameOk(SAVE.name), s: e.skin.slice(5), b: e.back.slice(5), g: e.glide.slice(6), k: e.pick.slice(5)}, ...M.map(p => { const q = NET.pr(p[2]) || {}; return {p: p[2], n: p[0], s: p[1], b: p[3], g: itemOk('glide', q.g, 'std'), k: itemOk('pick', q.k, 'std')}; }), ...UI.party.filter(p => !p[2]).map(p => ({n: p[0], s: p[1]}))].slice(0, MODES[md].team);
    const st = {id: Date.now().toString(36) + Math.floor(R1() * 1e6).toString(36), se: Math.floor(R1() * 2e9), m: md, ro}; NET.setze(st, 0); NET.sende({st, mp: null}); return md;
  },
  mit(st) { const md = MODES[st.m] && MODES[st.m].team > 1 && !MODES[st.m].rang ? st.m : 'duo', ro = st.ro.slice(0, 4).map(r => ({p: typeof r?.p === 'string' ? r.p : null, n: nameOk(r?.n), s: itemOk('skin', r?.s, 'rebel'), b: itemOk('back', r?.b, 'none'), g: itemOk('glide', r?.g, 'std'), k: itemOk('pick', r?.k, 'std')})), i = ro.findIndex(r => r.p === NET.selbst()); if (i < 0) return; ACT.close(); hideResult(); if (G) endMatchClean(); NET.schluss(); NET.setze({id: st.id, se: ZL(st.se, 0, 4e9, 1), m: md, ro}, i); NET.fertig = 0; SND.play('ready'); note('Es geht los!'); start(md, 1); },
  setze(st, i) { Object.assign(NET, {an: true, id: st.id, se: st.se, rolle: st.ro, ich: i, host: false, ep: 0, seit: performance.now(), tick: 0, sT: 0, ev: [], evN: 0, zz: [], zN: 0, ack: st.ro.map(() => 0), zN2: st.ro.map(() => -1), sch: new Map(), schT: 0, pn: 0, ab: 0, aktiv: st.ro.map(() => 0), gesehen: st.ro.map(() => null), snapT: 0}); },
  schluss() { if (!NET.an) return; NET.an = false; NET.host = false; NET.fern = NET.saat = false; NET.sende({mp: null}); },
  saatAn() { if (NET.an) { NET.saat = true; NET.wurf = rngOf(NET.se); zufall = NET.wurf; } },
  saatAus() { zufall = Math.random; if (!NET.an) return; NET.saat = false; W.chests.forEach((c, i) => c.nid = i); W.ammos.forEach((c, i) => c.nid = i); G.zone0 = {...G.bus.p}; for (const e of G.ents) if (e.netz) { e.ziel = null; } },
  // ---------- Wem gehört was ----------
  lebt(i) { return i === NET.ich || NET.aktiv[i] > 0 && performance.now() - NET.aktiv[i] < 8000 || !NET.aktiv[i] && performance.now() - NET.seit < 25000 && !!NET.rolle[i]?.p; },
  mein(e) { return e === G.me || NET.host && e.bot; },
  ruf2(...e) { if (NET.an && !NET.fern && !NET.saat) NET.ev.push([++NET.evN, e]); },
  // ---------- Ereignisse melden ----------
  treffer(e, d, by, how, head) { // Ziel gehört jemand anderem: Wirkung zeigen, Schaden dorthin melden
    if (!e.alive || by && by.team === e.team || NET.fern) return; const s = how === 'Sturm' || how === 'Sturz' ? 0 : Math.min(e.sh, d), real = Math.min(e.hp, d - s); if (by === G.me) { G.dealt += s + real; addStat('schaden', Math.round(s + real)); dmgNum(e, Math.round(d), head, s > 0); SND.play(head ? 'head' : 'hit'); hitMark(head); } e.sh -= s; e.hp = Math.max(1, e.hp - real); e.hurtT = 0; NET.ruf2('h', e.i, Math.round(d * 10) / 10, how || '', head ? 1 : 0, by ? by.i : -1);
  },
  schuss(e, w, p) { if (!NET.an || NET.fern) return; NET.zz.push([++NET.zN, e.i, WL.indexOf(w), r1(p.x), r1(p.y), r1(p.z), performance.now()]); if (NET.zz.length > 9) NET.zz.shift(); },
  bruch(c, d) { if (NET.an && !NET.fern && c.x0 != null) { const k = [r1(c.x0), r1(c.y0), r1(c.z0), r1(c.x1)].join(); NET.sch.set(k, (NET.sch.get(k) || 0) + d); } },
  stueck(d, id) { const i = d.item; NET.ruf2('d', id, i.t, i.id, i.r || '', i.n || 0, i.mag || 0, r1(d.x), r1(d.y), r1(d.z), r1(d.vx), r1(d.vy), r1(d.vz)); },
  // ---------- Ereignisse der anderen ----------
  tu(e, von) {
    if (!Array.isArray(e)) return; const [t, a, b, c, d, f] = e, E = i => G.ents[i], P = i => Number.isInteger(i) ? E(i) : null; NET.fern = true;
    try {
      if (t === 'h') { const z = P(a), by = P(f); if (z && z.alive && NET.mein(z)) { NET.fern = false; hurt(z, ZL(b, 0, 400), by || null, String(c).slice(0, 24), !!d); } }
      else if (t === 'x') { const z = P(a); if (z && z.alive && z !== P(b) || z?.alive) die(z, P(b) || null, String(c).slice(0, 24)); }
      else if (t === 'd') { const it = NET.item(b, c, d, f, e[6]); if (it) { const q = {item: it, x: ZL(e[7], -900, 900), y: ZL(e[8], -20, 400), z: ZL(e[9], -900, 900), vx: ZL(e[10], -9, 9), vy: ZL(e[11], -9, 9), vz: ZL(e[12], -9, 9), fl: true, s: 0, nid: String(a).slice(0, 16)}; if (G.picks.length < 3000) G.picks.push(q); } }
      else if (t === 'p') { const q = G.picks.find(q => q.nid === a); if (q) rmPick(q); }
      else if (t === 'k') { const q = W.chests.find(q => q.nid === a); if (q && !q.open) openChest(q, P(b) || G.ents[von]); }
      else if (t === 'a') { const q = W.ammos.find(q => q.nid === a); if (q && !q.open) { q.open = true; if (q.mesh) { W.scene.remove(q.mesh); q.mesh = null; } } }
      else if (t === 'b' && a && ['wand', 'boden', 'rampe', 'dach'].includes(a[0]) && MHP[b] && G.builds.length < 1500) { const q = {k: a[0], x: ZL(a[1], -900, 900), y: ZL(a[2], -20, 400), z: ZL(a[3], -900, 900), w: ZL(a[4], .1, 5, 4), d: ZL(a[5], .1, 5, 4), h: ZL(a[6], .1, 5, 3), dir: ZL(a[7], 0, 3) | 0}; if (!occupied(q)) placeBuild(q, b, G.ents[von]); }
      else if (t === 'c' && Array.isArray(a)) for (const [k, s] of a.slice(0, 60)) { const [x0, y0, z0, x1] = String(k).split(',').map(Number); if (!isFinite(x0 + y0 + z0 + x1)) continue; const c = near(x0 + .01, z0 + .01).concat(near((x0 + x1) / 2, z0 + .01)).find(c => c.x0 != null && Math.abs(c.x0 - x0) < .08 && Math.abs(c.y0 - y0) < .08 && Math.abs(c.z0 - z0) < .08 && Math.abs(c.x1 - x1) < .08); if (c?.alive) { c.hp -= ZL(s, 0, 2000); if (c.hp <= 0) { const m = new V3((c.x0 + c.x1) / 2, (c.y0 + Math.min(c.y1, c.y0 + 3)) / 2, (c.z0 + c.z1) / 2); breakCol(c); FX.burst(m, ['#b5b5b0', '#7a5a34'], 26, 4, .22, .8); SND.play('breaks', volAt(m)); } } }
      else if (t === 'v') { const o = abwurf(ZL(a, -700, 700), ZL(b, -700, 700)); o.nid = String(c).slice(0, 12); }
    } catch (x) { console.warn('Netz', t, x.message); } finally { NET.fern = false; }
  },
  item(t, id, r, n, mag) { if (t === 'w') return WEAPONS[id] && Object.hasOwn(WEAPONS, id) && RAR[r] ? {t, id, r, mag: ZL(mag, 0, WEAPONS[id].mag) | 0} : null; if (!TYPS[t] || !Object.hasOwn(TYPS[t], id)) return null; const o = {t, id, n: ZL(n, 1, 200, 1) | 0}; if (t === 'h') o.r = HEALS[id].r; return o; },
  // ---------- Je Bild ----------
  schritt(dt) {
    const jetzt = performance.now(), ro = NET.rolle; let best = -1, bh = 0;
    for (let i = 0; i < ro.length; i++) { if (i === NET.ich || !ro[i].p) continue; const p = NET.pr(ro[i].p)?.mp; if (!p || p.i !== NET.id) continue; if (p !== NET.gesehen[i]) { NET.gesehen[i] = p; NET.aktiv[i] = jetzt; try { NET.lies(i, p); } catch (x) { console.warn('Netz', x.message); } if (!G) return; } if (jetzt - NET.aktiv[i] < 5000 && ZL(p.h, 0, 1e6) > bh) { bh = p.h; best = i; } }
    // Wer steuert die Bots? Höchste Nummer gewinnt, sonst der erste Anwesende
    if (NET.host) { if (bh > NET.ep || bh === NET.ep && best >= 0 && best < NET.ich) NET.host = false; } else if (best < 0) { const erst = ro.findIndex((r, i) => r.p && (i === NET.ich || NET.aktiv[i] && jetzt - NET.aktiv[i] < 5000)); if (erst === NET.ich && (NET.ich === 0 || jetzt - NET.seit > 14000)) { NET.host = true; NET.ep = (NET.epG || 0) + 1; if (G.t > 3) for (const e of G.ents) if (e.bot) { e.goal = null; e.foe = null; e.ziel = null; e.think = R1() * .5; if (e.st === 'ground') { e.vx = e.vz = 0; } } } }
    NET.epG = Math.max(NET.epG0 === NET.id ? NET.epG || 0 : 0, bh, NET.host ? NET.ep : 0); NET.epG0 = NET.id;
    for (let i = 0; i < ro.length; i++) { const e = G.ents[i]; if (!e.netz) continue; const da = NET.lebt(i); if (da && e.bot) { e.bot = false; e.ziel = null; } else if (!da && !e.bot) { e.bot = true; e.ziel = null; e.wp = e.wp || null; e.think = 0; e.gunT = 4; e.react = 1; e.foe = e.goal = null; if (e.alive) toast(e.name + ' hat die Verbindung verloren. Die KI übernimmt'); } }
    NET.schT -= dt; if (NET.schT <= 0 && NET.sch.size) { NET.schT = .25; const l = [...NET.sch].map(([k, d]) => [k, Math.round(d)]); NET.sch.clear(); for (let i = 0; i < l.length; i += 12) NET.ruf2('c', l.slice(i, i + 12)); }
    NET.sT -= dt; if (NET.sT <= 0) { NET.sT = .075; NET.funk(jetzt); }
  },
  funk(jetzt) {
    const me = G.me, it = me.inv[me.slot], ro = NET.rolle; // Bestätigte Ereignisse vergessen
    let min = NET.evN; for (let i = 0; i < ro.length; i++) if (i !== NET.ich && ro[i].p && NET.lebt(i)) min = Math.min(min, NET.gesehen[i] ? ZL(NET.gesehen[i].a?.[NET.ich], 0, 1e9) : 0); while (NET.ev.length && (NET.ev[0][0] <= min || NET.ev.length > 900)) NET.ev.shift();
    const fl = (me.crouch ? 1 : 0) | (me.slide ? 2 : 0) | (me.air ? 4 : 0) | (me.swim ? 8 : 0) | (me.zip ? 16 : 0) | (IN.aim || IN.fire ? 32 : 0) | (me.alive ? 64 : 0) | (it ? 0 : 128) | (me.rel ? 256 : 0) | (me.klett ? 512 : 0) | (G.build ? 1024 : 0);
    const mp = {i: NET.id, k: ++NET.tick, t: r2(G.t), a: NET.ack, e: [r2(me.x), r2(me.y), r2(me.z), r2(me.yaw), r2(IN.pitch), ZST.indexOf(me.st), fl, Math.ceil(me.hp), Math.ceil(me.sh), wCode(it), me.kills, me.swN || 0, G.emote || 0]}; NET.zz = NET.zz.filter(z => jetzt - z[6] < 350); if (NET.zz.length) mp.z = NET.zz.map(z => z.slice(0, 6));
    if (NET.host) { mp.h = NET.ep; const z = G.zone; mp.q = [z.ph, z.mv ? 1 : 0, z.t > 1e6 ? 1e7 : r2(z.t), ...[z.x, z.z, z.r, z.x0, z.z0, z.r0, z.x1, z.z1, z.r1].map(r1)]; mp.b = r2(G.bus.t); let s = ''; for (const e of G.ents) if (e.bot && e.alive) s += z1(e.i) + z2(e.x, -905, 905) + z2(e.z, -905, 905) + z2(e.y, -20, 300) + z1(((e.yaw % TAU + TAU) % TAU) / TAU * (ZN - 1)) + z1(Math.min(90, Math.ceil(e.hp * .9))) + z1(Math.ceil(e.sh * .9)) + z1(wCode(e.wp)) + z1(ZST.indexOf(e.st) | (e.air ? 4 : 0) | (e.swim ? 8 : 0) | (e.aimT ? 16 : 0) | (e.krone ? 32 : 0)); mp.s = s; }
    const st = NET.pr(NET.selbst())?.st, platz = 3900 - JSON.stringify(mp).length - 560 - (st ? JSON.stringify(st).length : 0) - (NET.ch ? JSON.stringify(NET.ch).length * 1.5 : 0); if (NET.ev.length) { let l = 0; mp.v = []; for (const x of NET.ev) { l += JSON.stringify(x).length + 1; if (l > platz) break; mp.v.push(x); } }
    if (st && jetzt - NET.seit > 30000) NET.sende({st: null, mp}); else NET.sende({mp});
  },
  lies(i, p) {
    const e = G.ents[i], jetzt = performance.now(), v = p.e; if (p.v) for (const x of p.v) if (Array.isArray(x) && x[0] > NET.ack[i]) { NET.ack[i] = x[0]; NET.tu(x[1], i); if (!G) return; }
    if (Array.isArray(v) && e.alive) { const alt = e.fl || 0, fl = v[6] | 0, st = ZST[v[5]] || 'ground'; if (st !== e.st) { e.st = st; if (st === 'ground' && e.gl) { W.scene.remove(e.gl); e.gl = null; } } NET.zu(e, ZL(v[0], -905, 905), ZL(v[1], -20, 400), ZL(v[2], -905, 905), ZL(v[3], -1e4, 1e4), jetzt); e.pitch = ZL(v[4], -1.4, 1.4); e.fl = fl; e.crouch = !!(fl & 1); e.slide = fl & 2 ? 1 : 0; e.air = !!(fl & 4); e.swim = !!(fl & 8); e.zip = fl & 16 ? 1 : 0; e.aimT = !!(fl & 32); if (fl & 512) e.klett ||= {t: 0}; else e.klett = null; e.hp = ZL(v[7], 0, 100, 100); e.sh = ZL(v[8], 0, 100); e.kills = ZL(v[10], 0, 99) | 0; const w = v[9] | 0; if (w !== e.wC) { e.wC = w; e.wp = wLies(w); } if (v[11] !== e.swN) { if (e.swN != null) e.swing = 0; e.swN = v[11]; } const emo = EMO[v[12]] ? v[12] : 0; if (emo !== e.emo) { e.emo = emo; if (e.fig) e.fig.T = 0; }
      if (!(fl & 64)) { e.tot = (e.tot || 0) + 1; if (e.tot > 40) { NET.fern = true; try { die(e, null, 'Ausgeschieden'); } finally { NET.fern = false; } if (!G) return; } } }
    if (Array.isArray(p.z)) { const erst = NET.zN2[i] < 0; for (const z of p.z) if (Array.isArray(z) && z[0] > NET.zN2[i]) { NET.zN2[i] = z[0]; if (!erst) NET.knall(z); } } else if (NET.zN2[i] < 0) NET.zN2[i] = 0;
    if (typeof p.s === 'string' && ZL(p.h, 0, 1e6) >= Math.max(NET.epG || 0, 1) && !NET.host) NET.bild2(p, jetzt);
  },
  bild2(p, jetzt) { // Stand der Bots, des Busses und des Sturms vom Host
    if (p.h !== NET.sH) { NET.sH = p.h; for (const e of G.ents) e.sn = 0; } const s = p.s, da = new Set(); for (let j = 0; j + 12 < s.length + 1; j += 12) { const e = G.ents[l1(s, j)]; if (!e || e === G.me || !e.bot) continue; da.add(e.i); if (!e.alive) continue; const f = l1(s, j + 11), st = ZST[f & 3]; if (st !== e.st) { e.st = st; if (st === 'ground' && e.gl) { W.scene.remove(e.gl); e.gl = null; } } NET.zu(e, l2(s, j + 1, -905, 905), l2(s, j + 5, -20, 300), l2(s, j + 3, -905, 905), l1(s, j + 7) / (ZN - 1) * TAU, jetzt); e.hp = Math.max(1, l1(s, j + 8) / .9); e.sh = l1(s, j + 9) / .9; const w = l1(s, j + 10); if (w !== e.wC) { e.wC = w; e.wp = wLies(w); } e.air = !!(f & 4); e.swim = !!(f & 8); e.aimT = !!(f & 16); e.krone = f & 32 ? 1 : 0; }
    for (const e of G.ents) if (e.bot && e.alive && !da.has(e.i)) { e.fehlt = (e.fehlt || 0) + 1; if (e.fehlt > 45) { NET.fern = true; try { die(e, null, 'Ausgeschieden'); } finally { NET.fern = false; } if (!G) return; } } else e.fehlt = 0;
    const t = ZL(p.t, 0, 1e5, G.t); if (Math.abs(t - G.t) > .6) G.t = t; const b = ZL(p.b, 0, 1e5, G.bus.t); if (Math.abs(b - G.bus.t) > .35 && G.bus.t < 60) { G.bus.t = b; G.bus.p.set(G.zone0.x, G.zone0.y, G.zone0.z).addScaledVector(G.bus.d, G.bus.v * b); }
    const q = p.q, z = G.zone; if (Array.isArray(q) && z && q.every(x => typeof x === 'number' && isFinite(x))) { const ph = clamp(q[0] | 0, -1, PH.length - 1), mv = !!q[1], neu = ph !== z.ph, los = mv && !z.mv; [z.ph, z.mv, z.t, z.x, z.z, z.r, z.x0, z.z0, z.r0, z.x1, z.z1, z.r1] = [ph, mv, ...q.slice(2, 12)]; if (neu) { if (ph) SND.play('storm'); sturmMeldung('Sturmkreis steht fest', 'Er zieht sich in ' + Math.round(z.t) + ' s zusammen'); } else if (los) { SND.play('storm'); sturmMeldung('Der Sturm zieht sich zusammen', 'Lauf in den weißen Kreis'); } }
  },
  zu(e, x, y, z, yaw, jetzt) { const Z = e.ziel, weit = !Z || Math.hypot(x - e.x, z - e.z) > 25; if (weit) { e.x = x; e.y = y; e.z = z; e.yaw = yaw; } const d = Z ? clamp((jetzt - Z.t0) / 1000, .05, .3) : .1, dau = Z ? lerp(Z.d, d, .2) : .1; let dy = ((yaw - e.yaw + Math.PI) % TAU + TAU) % TAU - Math.PI; e.ziel = {t0: jetzt, u: 0, d: dau, a: [e.x, e.y, e.z, e.yaw], b: [x, y, z, e.yaw + dy]}; },
  lauf(e, dt) { // Figuren der anderen gleiten zum gemeldeten Ort
    e.hurtT += dt; e.kick = Math.max(0, e.kick - dt * 9); e.swing = Math.min(1, e.swing + dt * 2.4); if (e.klett) e.klett.t = Math.min(1, e.klett.t + dt / .44); if (!e.alive) return; const Z = e.ziel; if (!Z) { if (e.st === 'bus') return; e.sp = 0; return; } Z.u += dt; const k = Math.min(1.15, Z.u / (Z.d * 1.15)), [a, b] = [Z.a, Z.b], x = e.x, z = e.z; e.x = lerp(a[0], b[0], k); e.y = lerp(a[1], b[1], k); e.z = lerp(a[2], b[2], k); e.yaw = lerp(a[3], b[3], Math.min(1, k)); if (dt > 0) e.sp = lerp(e.sp || 0, Math.hypot(e.x - x, e.z - z) / dt, 1 - Math.exp(-dt * 9)); if (e.st !== 'ground' || e.air) e.vy = (b[1] - a[1]) / (Z.d || .1);
  },
  knall(z) { const e = G.ents[z[1]], id = WL[z[2]]; if (!e || !id || !e.alive || e === G.me) return; const m = muzzle(e), t = new V3(ZL(z[3], -999, 999), ZL(z[4], -50, 500), ZL(z[5], -999, 999)), d = t.clone().sub(m); if (d.lengthSq() < .01) return; d.normalize(); e.kick = 1; if (Math.hypot(m.x - cam.position.x, m.z - cam.position.z) > 260) return; SND.play(WEAPONS[id].proj ? 'plasma' : id, volAt(m) * .85); FX2.mund(m, d, id); if (WEAPONS[id].proj) { launch(e, m, d, {t: 'w', id, r: 'g'}); G.proj.at(-1).nur = 1; } else FX.trace(m, t, '#ffe0a0', id === 'sniper' ? 2.5 : 1); },
  schilder() { // Name und Entfernung über den Freunden, am Bildrand als Wegweiser
    let k = $('#nsch'); if (!k) { k = document.createElement('div'); k.id = 'nsch'; $('#hud').prepend(k); } if (!NET.an) { k.textContent = ''; NET.sch0 = 0; return; } NET.sch0 = 1; const F = G.ents.filter(e => e.netz); while (k.children.length < F.length) { const d = document.createElement('div'); d.append(document.createElement('b'), document.createElement('small')); k.append(d); }
    [...k.children].forEach((d, i) => { const e = F[i]; if (!e || !e.alive || e.st === 'bus' || G.view === e || G.scope) { d.hidden = true; return; } d.hidden = false; const q = new V3(e.x, e.y + 2.35, e.z), w = Math.hypot(e.x - G.view.x, e.z - G.view.z); q.project(cam); let x = (q.x + 1) / 2 * VW, y = (1 - q.y) / 2 * VH; if (q.z > 1) { x = q.x > 0 ? 0 : VW; y = VH * .45; } put(d.firstChild, e.name); put(d.lastChild, w > 12 ? Math.round(w) + ' m' : ''); d.style.transform = `translate(${clamp(x, 60, VW - 60).toFixed(1)}px,${clamp(y, 78, VH * .62).toFixed(1)}px) translate(-50%,-100%)`; });
  },
  // Bots sehen alle Menschen als „in der Nähe“, nicht nur den Host
  nah(e) { let d = 1e9; for (let i = 0; i < NET.rolle.length; i++) { const o = G.ents[i]; if (o === G.me || o.netz && !o.bot) d = Math.min(d, Math.hypot(e.x - o.x, e.z - o.z)); } return d; }
};
const p_em = new Map(), mensch = e => e === G.me || e.netz && !e.bot;
document.addEventListener('click', e => { const b = e.target.closest('[data-nj],[data-nr],[data-ne],[data-ja],[data-nein],[data-spaeter]'); if (!b) return; const d = b.dataset; if (d.nj) NET.zuParty(d.nj); else if (d.ne) NET.lade(d.ne); else if (d.ja) NET.antwort(d.ja, 1); else if (d.nein) NET.antwort(d.nein, 0); else if (d.spaeter) { NET.rufe = NET.rufe.filter(r => r[0] !== d.spaeter); NET.lobby(); } else { NET.raus(d.nr); if ($('#nf')) MODAL.friends(); } });
addEventListener('pagehide', () => NET.schluss());
