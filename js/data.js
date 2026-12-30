// ===== Spieldaten: hier kannst du Preise, Waffen und Texte ändern =====
const RAR = {
  g: {n: 'Gewöhnlich', c: '#8d99a6', d: '#4a545f', m: 1},
  u: {n: 'Ungewöhnlich', c: '#5fb82f', d: '#1f5a17', m: 1.08},
  r: {n: 'Selten', c: '#3b9be8', d: '#134a85', m: 1.16},
  e: {n: 'Episch', c: '#b45cf0', d: '#55208a', m: 1.25},
  l: {n: 'Legendär', c: '#f0953a', d: '#8a430f', m: 1.35},
  m: {n: 'Mythisch', c: '#ffd23a', d: '#9a1f6e', m: 1.35} // nur für Outfits und Zubehör
};
const RKEYS = ['g', 'u', 'r', 'e', 'l', 'm'];
// Skins: [id, Name, Seltenheit, Preis, Quelle]
const ITEMS = {};
const reg = (typ, list) => list.forEach(([id, n, r, p, q]) => ITEMS[typ + ':' + id] = {key: typ + ':' + id, typ, id, n, r, p, q});
reg('skin', [
  ['rebel', 'Street Rebel', 'l', 0, 'start'], ['timgioh', 'Timgioh Boxer', 'l', 0, 'start'], ['cobalt', 'Cobalt Diver', 'r', 0, 'start'],
  ['redbull', 'Red Energy Athlete', 'e', 0, 'start'], ['blue', 'Blue Suit Boxer', 'l', 0, 'start'],
  ['shadow', 'Shadow Assassin', 'l', 1500, 'shop'], ['neon', 'Neon Ninja', 'l', 1500, 'shop'], ['candy', 'Candy Vanguard', 'e', 1200, 'shop'],
  ['storm', 'Storm Medic', 'e', 1200, 'shop'], ['viking', 'Viking Raider', 'l', 1500, 'shop'], ['astro', 'Retro Astronaut', 'e', 1200, 'shop'],
  ['bonsai', 'Bonsai Samurai', 'l', 1500, 'shop'], ['graffiti', 'Graffiti Bomber', 'e', 1200, 'shop'], ['valkyrie', 'Crystal Valkyrie', 'm', 2000, 'shop'],
  ['drifter', 'Wasteland Drifter', 'e', 1200, 'shop'],
  ['ranger', 'Forest Ranger', 'r', 0, 'pass'], ['frost', 'Frost Commander', 'r', 0, 'pass'], ['toxic', 'Toxic Diver', 'r', 0, 'pass'],
  ['magma', 'Magma Warden', 'e', 0, 'pass'], ['deep', 'Deep Space Pilot', 'e', 0, 'pass'], ['crimson', 'Crimson Ronin', 'e', 0, 'pass'],
  ['mint', 'Mint Vanguard', 'e', 0, 'pass'], ['amethyst', 'Amethyst Valkyrie', 'l', 0, 'pass'], ['ghost', 'Ghost Assassin', 'l', 0, 'pass'], ['king', 'Golden Champion', 'm', 0, 'pass']]);
reg('pick', [
  ['std', 'Standard-Hacke', 'g', 0, 'start'], ['spike', 'Spiked Axe', 'r', 800, 'shop'], ['nordaxt', 'Nordaxt', 'e', 1000, 'shop'], ['candycane', 'Zuckerstange', 'r', 800, 'shop'], ['laser', 'Neon-Klinge', 'e', 1200, 'shop'],
  ['eis', 'Eispickel', 'r', 0, 'pass'], ['lava', 'Magma-Hammer', 'e', 0, 'pass'], ['kupfer', 'Kupferhacke', 'u', 0, 'pass'], ['gold', 'Goldhacke', 'm', 0, 'pass']]);
reg('glide', [
  ['std', 'Teal-Schirm', 'g', 0, 'start'], ['cyber', 'Cyber Glider', 'e', 800, 'shop'], ['drache', 'Papierdrache', 'r', 500, 'shop'], ['solar', 'Solarsegel', 'e', 900, 'shop'], ['candy', 'Bonbonschirm', 'u', 400, 'shop'],
  ['frost', 'Frostschwinge', 'r', 0, 'pass'], ['magma', 'Magmajet', 'e', 0, 'pass'], ['wald', 'Blattschirm', 'u', 0, 'pass'], ['gold', 'Goldene Schwingen', 'm', 0, 'pass']]);
reg('back', [
  ['none', 'Vom Outfit', 'g', 0, 'start'], ['pack', 'Einsatzrucksack', 'u', 0, 'start'], ['jet', 'Jetpack', 'e', 900, 'shop'], ['schwert', 'Doppelklingen', 'r', 600, 'shop'], ['tank', 'Sauerstofftanks', 'r', 500, 'shop'],
  ['kristall', 'Kristallflügel', 'e', 0, 'pass'], ['funk', 'Funkgerät', 'u', 0, 'pass'], ['schild', 'Rundschild', 'r', 0, 'pass'], ['gurt', 'Champion-Gürtel', 'l', 0, 'pass']]);
reg('emote', [
  ['jubel', 'Jubel', 'g', 0, 'start'], ['govend', 'Govend', 'r', 0, 'start'], ['winken', 'Winken', 'g', 0, 'start'], ['breakdance', 'Breakdance', 'r', 500, 'shop'], ['robo', 'Roboter', 'r', 500, 'shop'], ['salto', 'Salto', 'e', 700, 'shop'], ['schatten', 'Schattenboxen', 'r', 500, 'shop'], ['shuffle', 'Turbo-Shuffle', 'e', 800, 'shop'], ['gitarre', 'Luftgitarre', 'r', 500, 'shop'], ['kasatschok', 'Kasatschok', 'e', 800, 'shop'], ['energie', 'Energieschub', 'l', 1200, 'shop'],
  ['hampel', 'Hampelmann', 'u', 0, 'pass'], ['welle', 'Armwelle', 'r', 0, 'pass'], ['verbeugen', 'Verbeugung', 'u', 0, 'pass'], ['dreh', 'Wirbelwind', 'e', 0, 'pass']]);
const byTyp = (t, q) => Object.values(ITEMS).filter(i => i.typ === t && (!q || i.q === q));
const TYPNAME = {skin: 'Outfit', pick: 'Spitzhacke', glide: 'Gleiter', back: 'Rücken-Accessoire', emote: 'Emote'};

// Battle Pass: 100 Stufen
const PASS = (() => {
  const p = [], sk = byTyp('skin', 'pass'), rest = ['pick', 'glide', 'back', 'emote'].flatMap(t => byTyp(t, 'pass'));
  const order = []; for (let i = 0; i < 4; i++) for (let t = 0; t < 4; t++) order.push(rest[t * 4 + i]);
  for (let l = 1; l <= 100; l++) {
    let r;
    if (l % 10 === 0) r = {item: sk[l / 10 - 1].key};
    else if (l % 6 === 3 && order.length) r = {item: order.shift().key};
    else if (l % 25 === 0) r = {xp: 8000};
    else r = {coins: l % 5 === 0 ? 200 : 100};
    p.push(r);
  }
  for (let l = 1; order.length; l++) if (p[l].coins && l % 5) p[l] = {item: order.shift().key};
  return p;
})();
const XP_LEVEL = 4000;

// Waffen: dmg Schaden, rate Schüsse/s, mag Magazin, spread Streuung, range Reichweite
const WEAPONS = {
  pistole: {n: 'Pistole', dmg: 25, rate: 5, mag: 14, rel: 1.4, spread: .014, range: 130, ammo: 'leicht', zoom: 1.3, auto: 0, len: .3, kick: .02},
  mp: {n: 'Maschinenpistole', dmg: 17, rate: 11, mag: 30, rel: 1.8, spread: .03, range: 90, ammo: 'leicht', zoom: 1.25, auto: 1, len: .5, kick: .011},
  sturm: {n: 'Sturmgewehr', dmg: 31, rate: 5.6, mag: 30, rel: 2.2, spread: .013, range: 220, ammo: 'mittel', zoom: 1.6, auto: 1, len: .8, kick: .014},
  pump: {n: 'Pumpgun', dmg: 11, pellets: 9, rate: 1, mag: 6, rel: 3.4, spread: .055, range: 45, ammo: 'schrot', zoom: 1.15, auto: 0, len: .8, kick: .06},
  sniper: {n: 'Scharfschützengewehr', dmg: 105, rate: .55, mag: 3, rel: 2.8, spread: .001, range: 500, ammo: 'schwer', zoom: 4.5, auto: 0, len: 1.15, kick: .08},
  plasma: {n: 'Plasmawerfer', dmg: 82, rate: .8, mag: 4, rel: 3, spread: .004, range: 200, ammo: 'energie', zoom: 1.4, auto: 0, len: .9, kick: .06, proj: 55, splash: 5}
};
const AMMO = {leicht: ['Leichte Munition', 30, '#f2c14e'], mittel: ['Mittlere Munition', 20, '#6fc36a'], schrot: ['Schrot', 8, '#e0503c'], schwer: ['Schwere Munition', 6, '#7f8ce0'], energie: ['Energiezellen', 4, '#4fe0e8']};
const HEALS = {
  verband: {n: 'Verband', hp: 15, cap: 75, t: 2.6, stack: 15, give: 5, r: 'g', c: '#f4f4f4'},
  medkit: {n: 'Medikit', hp: 100, cap: 100, t: 6, stack: 3, give: 1, r: 'u', c: '#e23b3b'},
  mini: {n: 'Mini-Schild', sh: 25, cap: 50, t: 1.8, stack: 6, give: 3, r: 'u', c: '#39b6ff'},
  schild: {n: 'Schildtrank', sh: 50, cap: 100, t: 4, stack: 3, give: 1, r: 'r', c: '#2f6bff'}
};
const MODES = {
  solo: {n: 'Battle Royale – Solo', s: 'Jeder gegen jeden', team: 1, players: 100},
  duo: {n: 'Battle Royale – Duo', s: '40 Zweierteams', team: 2, players: 80},
  squad: {n: 'Battle Royale – Squad', s: '20 Viererteams', team: 4, players: 80},
  training: {n: 'Trainingsmodus', s: 'Üben ohne Sturm auf der Trainingsinsel', team: 1, players: 13},
  privat: {n: 'Private Lobby', s: 'Kommt in einer späteren Version', locked: 1}
};
// Orte: Name, Kartenposition (Pixel im Kartenbild), Radius, Stil
const POIS = [
  ['Frostbite Fortress', 203, 182, 34, 'burg'], ['Icicle Outpost', 160, 308, 22, 'iglu'], ['Glacier Gorge', 294, 335, 36, 'frost'], ['Greenfield Garrison', 552, 262, 34, 'farm'],
  ['Whispering Woods', 757, 250, 32, 'wald'], ['Magma Mines', 770, 372, 18, 'mine'], ['Mirror Mere', 392, 428, 18, 'see'], ['Meteor Meadow', 678, 360, 28, 'meteor'],
  ['Cinder Crater', 958, 550, 22, 'asche'], ['Horizon Haven', 92, 520, 28, 'villa'], ['Skyline Summit', 392, 540, 42, 'stadt'], ['Obsidian Overlook', 772, 582, 34, 'obsidian'],
  ['Dune Depot', 888, 632, 26, 'depot'], ['Wavefront Wharf', 240, 672, 36, 'hafen'], ['Gravel Gulch', 376, 668, 22, 'kies'], ['Bramble Borough', 590, 652, 28, 'dorf'],
  ['Scorched Settlement', 800, 722, 26, 'lehm'], ['Copper Caverns', 622, 812, 30, 'kupfer'], ['Mirage Mesa', 838, 762, 30, 'pueblo'], ['Oasis Outpost', 715, 880, 28, 'oase'],
  ['Barnacle Basin', 366, 888, 24, 'hafen'], ['Beacon Boardwalk', 585, 935, 22, 'strand'], ['Trainingsinsel', 120, 862, 40, 'training']
].map(([n, px, py, r, stil], i) => ({i, n, px, py, x: (px - 512) * 1.25, z: (py - 512) * 1.25, r: r * 1.25, stil}));

// Quests: stat = welcher Zähler, ziel, Belohnung
const QUESTS = {
  tag: [['Überlebe insgesamt 10 Minuten', 'zeit', 600], ['Finde 3 Kisten', 'kisten', 3], ['Eliminiere 3 Gegner', 'elims', 3], ['Verursache 500 Schaden', 'schaden', 500], ['Sammle 150 Material', 'material', 150], ['Baue 10 Bauteile', 'bau', 10], ['Benutze 4 Heilgegenstände', 'heil', 4], ['Lande 2-mal mit dem Gleiter', 'landung', 2]],
  woche: [['Öffne 25 Kisten', 'kisten', 25], ['Eliminiere 20 Gegner', 'elims', 20], ['Erreiche 5-mal die Top 10', 'top10', 5], ['Verursache 4.000 Schaden', 'schaden', 4000], ['Gewinne ein Match', 'siege', 1], ['Triff 15-mal den Kopf', 'kopf', 15]],
  saison: [['Spiele 25 Matches', 'matches', 25], ['Eliminiere 100 Gegner', 'elims', 100], ['Finde 10 goldene Geheimkisten', 'geheim', 10], ['Gewinne 5 Matches', 'siege', 5], ['Entdecke alle 22 Orte der Insel', 'orte', 22]]
};
const BOTNAMES = 'Nordlicht Pixelfuchs Kaktuskai Turbotina Wolkenjäger Zimtstern Funkelfred Blitzbiene Mondkeks Donnerdachs Kieselkim Flummifee Rostrakete Sturmsalat Eulenspiegel Grummelgurke Lakritzlara Mangomax Nebelnina Ottertom Pfefferpia Quarkqueen Rübenrudi Saftsack Tofutiger Uhuula Vulkanvera Waffelwilli Yetiyana Zaunkönig'.split(' ');
const FRIENDS = [['Nora', 'storm'], ['Tarek', 'viking'], ['Mila', 'candy'], ['Jonas', 'astro'], ['Aylin', 'drifter']];

// ===== Spielstand =====
const NEU = {v: 1, name: 'Player_1', coins: 1250, xp: 0, own: Object.values(ITEMS).filter(i => i.q === 'start').map(i => i.key),
  eq: {skin: 'skin:rebel', pick: 'pick:std', glide: 'glide:std', back: 'back:none', emote: 'emote:jubel'}, claimed: [], stats: {}, hist: [], orte: [], q: {}, badges: [], streak: 0, gift: '', mode: 'solo', krone: 0, rang: {p: 0, best: 0, n: 0, s: 0, lohn: 0},
  set: {sens: 1, vol: .6, mus: .4, q: 2, fps: false, ziel: 'auto'}};
if (matchMedia('(pointer:coarse)').matches) NEU.set.q = 1; // Handys starten mit mittlerer Grafik
let SAVE = JSON.parse(JSON.stringify(NEU)), DB = null, dbPath = '', saveT = 0;
const mergeSave = o => { if (o && o.v) { SAVE = {...JSON.parse(JSON.stringify(NEU)), ...o}; SAVE.set = {...NEU.set, ...o.set}; SAVE.eq = {...NEU.eq, ...o.eq}; SAVE.rang = {...NEU.rang, ...o.rang}; NEU.own.forEach(k => SAVE.own.includes(k) || SAVE.own.push(k)); } };
try { mergeSave(JSON.parse(localStorage.getItem('royale-save'))); } catch {}
function save() {
  SAVE.t = Date.now();
  try { localStorage.setItem('royale-save', JSON.stringify(SAVE)); } catch {}
  if (DB) { clearTimeout(saveT); saveT = setTimeout(() => DB.doc(dbPath).set(JSON.parse(JSON.stringify(SAVE))).catch(() => {}), 1500); }
}
// Spielstand zusätzlich beim Artefakt speichern, damit er auf anderen Geräten ankommt
async function cloudSave(neu) {
  try {
    if (!window.claude?.use) return;
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    if (!db || !user) return;
    dbPath = 'data/users/' + await user.id() + '/save';
    const s = await db.doc(dbPath).get();
    if (!s.exists && s.metadata?.fromCache) return;
    if (s.exists && (s.data().xp || 0) >= SAVE.xp && (s.data().t || 0) > (SAVE.t || 0)) { mergeSave(JSON.parse(JSON.stringify(s.data()))); neu(); }
    DB = db; if (!s.exists && SAVE.t) save();
  } catch {}
}
const level = () => Math.floor(SAVE.xp / XP_LEVEL) + 1;
const has = k => SAVE.own.includes(k);
const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
const dayNo = () => { const d = new Date(); return Math.floor((d - d.getTimezoneOffset() * 6e4) / 864e5); };
const wochenende = () => [0, 6].includes(new Date().getDay());
function rngOf(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const mix = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function activeQuests() {
  const d = dayNo(), w = Math.floor((d + 3) / 7), out = [];
  mix(QUESTS.tag, rngOf(d)).slice(0, 3).forEach(q => out.push({typ: 'tag', id: 't' + d + q[1], n: q[0], stat: q[1], ziel: q[2], xp: 1500, coins: 50}));
  mix(QUESTS.woche, rngOf(w * 77)).slice(0, 4).forEach(q => out.push({typ: 'woche', id: 'w' + w + q[1], n: q[0], stat: q[1], ziel: q[2], xp: 5000, coins: 150}));
  QUESTS.saison.forEach(q => out.push({typ: 'saison', id: 's1' + q[1], n: q[0], stat: q[1], ziel: q[2], xp: 12000, coins: 400}));
  return out;
}
let onQuest = () => {};
function addStat(k, n = 1) {
  SAVE.stats[k] = (SAVE.stats[k] || 0) + n;
  for (const q of activeQuests()) if (q.stat === k) {
    const s = SAVE.q[q.id] ||= {n: 0};
    if (s.done) continue;
    s.n = Math.min(q.ziel, s.n + n);
    if (s.n >= q.ziel) { s.done = 1; SAVE.xp += q.xp; SAVE.coins += q.coins; onQuest(q); }
  }
}
function visitPoi(p) { if (SAVE.orte.includes(p.n) || p.stil === 'training') return false; SAVE.orte.push(p.n); SAVE.xp += 600; addStat('orte'); return true; }
