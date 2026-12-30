// ===== Online ohne Anmeldung (nur für die eigene Internetseite) =====
// Jedes Gerät hat einen festen Code. Der WhatsApp-Link enthält ihn: Wer den Link öffnet, verbindet sich direkt
// mit dem, der ihn geschickt hat (WebRTC über PeerJS). Beide merken sich gegenseitig und finden sich später von allein wieder.
// Nach außen sieht das aus wie der Raum von claude.use('room'), damit netz.js unverändert bleibt.
const ONLINE = (() => {
  const VOR = 'ubr1-', CODE = /^[a-z0-9]{12}$/, MARKE = /^[a-z0-9]{12}~[a-z0-9]{6}$/, MAX = 12;
  const zufallCode = n => { const a = crypto.getRandomValues(new Uint8Array(n)); return [...a].map(x => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 32]).join(''); };
  let D = {code: '', fr: []};
  try { const o = JSON.parse(localStorage.getItem('royale-online')); if (CODE.test(o?.code)) D = {code: o.code, fr: Array.isArray(o.fr) ? o.fr.filter(c => CODE.test(c)).slice(-30) : []}; } catch {}
  const sichern = () => { try { localStorage.setItem('royale-online', JSON.stringify(D)); } catch {} };
  if (!D.code) { D.code = zufallCode(12); sichern(); }
  const merke = c => { if (c !== D.code) { D.fr = [...D.fr.filter(x => x !== c), c].slice(-30); sichern(); } };
  const q = new URLSearchParams(location.search).get('f'), geladen = CODE.test(q || '') && q !== D.code ? q : '';
  if (geladen) merke(geladen);
  if (location.search) history.replaceState(null, '', location.pathname);
  const ich = D.code + '~' + zufallCode(6), P = new Map(), H = new Set(), wahl = new Map();
  let peer = null, eigen = {}, bild = [], stand = 'sucht', an = false, zweit = false, plan = 0, sendT = 0, versuch = 0;
  const bau = () => { bild = Object.freeze([{peer: ich, by: null, isMe: true, sameTab: true, kind: 'viewer', guest: false, presence: eigen, updatedAt: Date.now()}, ...[...P.values()].filter(p => p.da).map(p => p.da)]); if (!plan) plan = setTimeout(() => { plan = 0; for (const h of [...H]) h({peers: bild, joined: [], left: [], updated: []}); }, 0); };
  const setze = s => { if (s !== stand) { stand = s; if (typeof NET !== 'undefined' && window.READY) NET.zeig(); } };
  // ---------- Senden: immer der ganze Stand, höchstens 30-mal je Sekunde ----------
  const schick = (c, o) => { try { if (c.open) c.send(o); } catch {} };
  const verteile = () => { sendT = 0; let rest = false; for (const p of P.values()) { if (!p.alt) continue; if ((p.c.dataChannel?.bufferedAmount || 0) > 65536) { rest = true; continue; } p.alt = false; schick(p.c, {t: 'p', d: eigen}); } if (rest) sendT = setTimeout(verteile, 60); };
  const melde = () => { for (const p of P.values()) p.alt = true; if (!sendT) sendT = setTimeout(verteile, 33); };
  // ---------- Verbindungen ----------
  const weg = p => { if (P.get(p.m) === p) { P.delete(p.m); bau(); } try { p.c.close(); } catch {} };
  const code = m => m.slice(0, 12);
  const waehle = c => { if (!peer?.open || c === D.code || !CODE.test(c) || P.size >= MAX || [...P.keys()].some(m => code(m) === c) || wahl.get(c) > Date.now()) return; wahl.set(c, Date.now() + 12000); verbinde(peer.connect(VOR + c, {reliable: true, serialization: 'json'}), true, c); };
  function verbinde(c, selbst, ziel) {
    if (!c) return; let p = null; const zu = setTimeout(() => { if (!p) c.close(); }, 15000);
    const gruss = () => schick(c, {t: 'hallo', m: ich, d: eigen, k: [...P.keys()].map(code), f: selbst && D.fr.includes(ziel)});
    if (c.open) gruss(); else c.on('open', gruss);
    c.on('data', o => {
      try {
        if (!o || typeof o !== 'object') return;
        if (o.t === 'hallo' && !p) {
          if (!MARKE.test(o.m) || o.m === ich || P.size >= MAX) return c.close(); const von = selbst ? ich : o.m, alt = P.get(o.m);
          if (alt && alt.c.open) { if (alt.von <= von) return c.close(); P.delete(o.m); setTimeout(() => alt.c.close(), 500); } // beide haben gleichzeitig gewählt: eine Leitung genügt
          for (const x of [...P.values()]) if (code(x.m) === code(o.m) && x.m !== o.m) weg(x); // Seite neu geladen
          clearTimeout(zu); p = {m: o.m, c, von, z: Date.now(), alt: true, da: null}; P.set(o.m, p); wahl.delete(code(o.m)); merkeWenn(o, selbst); nimm(p, o.d); melde(); if (Array.isArray(o.k)) for (const k of o.k.slice(0, MAX)) if (typeof k === 'string') waehle(k); for (const x of P.values()) if (x !== p) schick(x.c, {t: 'k', k: [code(o.m)]});
        } else if (p) { p.z = Date.now(); if (o.t === 'p') nimm(p, o.d); else if (o.t === 'k' && Array.isArray(o.k)) for (const k of o.k.slice(0, MAX)) if (typeof k === 'string') waehle(k); }
      } catch (e) { console.warn('Online', e.message); }
    });
    c.on('close', () => { clearTimeout(zu); if (p) weg(p); }); c.on('error', () => { clearTimeout(zu); if (p) weg(p); });
  }
  const direkt = new Set(); // Wer mich über meinen Link wählt (f), wird gemerkt; Freunde von Freunden nur für jetzt
  const merkeWenn = (o, selbst) => { const c = code(o.m); if (!selbst && o.f === true && !direkt.has(c)) { direkt.add(c); merke(c); } };
  const nimm = (p, d) => { if (!d || typeof d !== 'object' || Array.isArray(d) || JSON.stringify(d).length > 8192) return; p.da = Object.freeze({peer: p.m, by: null, isMe: false, sameTab: false, kind: 'viewer', guest: true, presence: d, updatedAt: Date.now()}); bau(); };
  const alleAnrufen = () => { for (const c of D.fr.slice(-MAX)) waehle(c); };
  function verbindung() {
    if (typeof Peer === 'undefined') return setze('weg'); peer?.destroy(); const id = VOR + (zweit ? zufallCode(12) : D.code), x = peer = new Peer(id, {debug: 0, ...window.ONLINE_SERVER});
    x.on('open', () => { if (x !== peer) return; versuch = 0; setze('da'); alleAnrufen(); });
    x.on('connection', c => verbinde(c, false));
    x.on('disconnected', () => { if (x === peer && !x.destroyed) { setze('sucht'); nochmal(); } });
    x.on('error', e => { if (x !== peer) return; if (e.type === 'peer-unavailable') return; if (e.type === 'unavailable-id') { if (++versuch > 5) zweit = true; } else if (e.type === 'browser-incompatible') return setze('weg'); if (!x.open) { setze('sucht'); nochmal(); } });
  }
  let nT = 0; const nochmal = () => { clearTimeout(nT); nT = setTimeout(() => { if (peer && !peer.destroyed && peer.disconnected && peer.id) peer.reconnect(); else if (!peer?.open) verbindung(); }, 2000 + Math.min(versuch++, 6) * 1500); };
  const start = () => { if (an) return; an = true; verbindung(); let n = 0; setInterval(() => { const t = Date.now(); for (const p of [...P.values()]) { if (t - p.z > 15000) weg(p); else schick(p.c, {t: 'z'}); } if (++n % 8 === 0 && !document.hidden) alleAnrufen(); }, 2500); document.addEventListener('visibilitychange', () => { if (document.hidden) return; for (const p of P.values()) p.z = Date.now(); if (peer?.disconnected) nochmal(); else alleAnrufen(); }); addEventListener('pagehide', () => { for (const p of P.values()) p.c.close(); }); addEventListener('pageshow', e => { if (e.persisted) alleAnrufen(); }); };
  bau();
  const raum = {peers: () => bild, connected: () => stand === 'da', presence: async o => { const z = {...eigen, ...o}; for (const k in z) if (z[k] === null) delete z[k]; eigen = JSON.parse(JSON.stringify(z)); bau(); melde(); }, onPeers: h => { H.add(h); setTimeout(() => h({peers: bild, joined: bild, left: [], updated: []}), 0); return () => H.delete(h); }};
  window.claude = {use: async n => n === 'room' ? raum : null};
  return {start, get stand() { return stand; }, link: () => location.origin + location.pathname + '?f=' + D.code, geladen,
    // Neuer Link: alte Links und gemerkte Freunde gelten nicht mehr
    neu() { D = {code: zufallCode(12), fr: []}; sichern(); location.reload(); }};
})();
// Beim ersten Mal nach dem Namen fragen, damit Freunde sehen, wer online ist
addEventListener('load', () => { const w = setInterval(() => { if (!window.READY) return; clearInterval(w);
  if (SAVE.name !== 'Player_1') return ONLINE.start();
  modal(`<div id="erst"><h2>Wie heißt du?</h2><p>${ONLINE.geladen ? 'Du wurdest eingeladen! So sieht dein Freund, dass du online bist.' : 'Deine Freunde sehen diesen Namen, wenn du online bist.'}</p><input id="en" maxlength="16" placeholder="Dein Name im Spiel" aria-label="Dein Name im Spiel" autocomplete="off"><button class="gold" id="eok">Los geht’s</button></div>`);
  const fertig = () => { const n = $('#en')?.value.trim(); SAVE.name = n ? nameOk(n) : 'Gast' + Math.floor(100 + Math.random() * 900); save(); clearInterval(u); ACT.close(); NET.melde(); draw(); ONLINE.start(); };
  const u = setInterval(() => { if (!$('#en') || $('#modal').hidden) { if (SAVE.name === 'Player_1') fertig(); else { clearInterval(u); ONLINE.start(); } } }, 400);
  $('#eok').onclick = fertig; $('#en').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') fertig(); };
}, 200); });
