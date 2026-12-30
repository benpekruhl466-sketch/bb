// ===== Ton: alles wird live erzeugt (WebAudio), keine Dateien =====
const SND = (() => {
  let ac, master, mus, sfx, noiseBuf, timer, song = null, step = 0, next = 0, amb, ambG;
  const f = n => 440 * 2 ** ((n - 69) / 12);
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createDynamicsCompressor(); master.connect(ac.destination);
      sfx = ac.createGain(); mus = ac.createGain(); sfx.connect(master); mus.connect(master);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; amb = ac.createBiquadFilter(); amb.type = 'bandpass'; amb.frequency.value = 400; ambG = ac.createGain(); ambG.gain.value = 0; s.connect(amb); amb.connect(ambG); ambG.connect(sfx); s.start();
      vol(); timer = setInterval(sched, 60);
    } catch { ac = null; }
  }
  function vol() { if (ac) { sfx.gain.value = SAVE.set.vol; mus.gain.value = SAVE.set.mus * .5; } }
  function tone(fr, t, d, type = 'sine', g = .2, to, out = sfx) {
    const o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.setValueAtTime(fr, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .008); a.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(a); a.connect(out); o.start(t); o.stop(t + d + .02);
  }
  function noise(t, d, fr, g = .3, type = 'lowpass', to, out = sfx) {
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), a = ac.createGain(); s.buffer = noiseBuf; s.loop = true; b.type = type; b.frequency.setValueAtTime(fr, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d);
    a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b); b.connect(a); a.connect(out); s.start(t, Math.random()); s.stop(t + d + .02);
  }
  const SONGS = {
    lobby: {bpm: 96, ch: [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 60, 64], [55, 59, 62, 66]], mel: [76, 0, 74, 72, 0, 71, 72, 0, 69, 0, 72, 74, 0, 76, 79, 0], drum: 1},
    match: {bpm: 78, ch: [[45, 52, 57], [41, 48, 53], [43, 50, 55], [40, 47, 52]], mel: [0, 0, 0, 0, 69, 0, 0, 0, 0, 0, 67, 0, 0, 0, 0, 0], drum: 0},
    finale: {bpm: 124, ch: [[45, 52, 57], [45, 52, 58], [41, 48, 53], [43, 50, 56]], mel: [57, 0, 57, 60, 0, 57, 0, 63, 57, 0, 57, 60, 0, 64, 63, 60], drum: 1},
    sieg: {bpm: 116, ch: [[60, 64, 67, 72], [65, 69, 72, 77], [67, 71, 74, 79], [60, 64, 67, 72]], mel: [72, 0, 76, 79, 0, 84, 0, 83, 79, 0, 81, 79, 76, 0, 79, 0], drum: 1}
  };
  function sched() {
    if (!ac || !song || ac.state !== 'running') return; const s = SONGS[song], st = 60 / s.bpm / 4;
    if (next < ac.currentTime - .5) next = ac.currentTime + .05;
    while (next < ac.currentTime + .2) {
      const i = step % 16, bar = Math.floor(step / 16), c = s.ch[bar % 4], t = next;
      if (i === 0) c.forEach(n => tone(f(n), t, st * 15, 'triangle', .07, 0, mus));
      if (i % 4 === 0) tone(f(c[0] - 12), t, st * 3.4, 'sawtooth', s.drum ? .07 : .03, 0, mus);
      if (i % 2 === 0) tone(f(c[(i / 2) % c.length] + 12), t, st * 1.8, 'sine', .05, 0, mus);
      const m = s.mel[(i + bar * 4) % 16]; if (m && (s.drum ? bar % 8 > 1 : bar % 2)) tone(f(m), t, st * 3, song === 'sieg' ? 'sawtooth' : 'square', .035, 0, mus);
      if (s.drum) { if (i % 8 === 0) tone(120, t, .22, 'sine', .4, 42, mus); if (i % 8 === 4) noise(t, .14, 1800, .16, 'highpass', 0, mus); if (i % 2) noise(t, .04, 7000, .06, 'highpass', 0, mus); }
      next += st; step++;
    }
  }
  const FX = {
    ui: t => tone(720, t, .07, 'triangle', .16, 980), back: t => tone(620, t, .09, 'triangle', .14, 400),
    buy: t => [72, 76, 79, 84].forEach((n, i) => tone(f(n), t + i * .07, .3, 'triangle', .16)),
    ready: t => { tone(180, t, .5, 'sawtooth', .16, 720); noise(t, .5, 500, .15, 'bandpass', 4000); },
    step: (t, v) => noise(t, .07, 420 + Math.random() * 260, .16 * v), splash: (t, v) => noise(t, .16, 1200, .12 * v, 'bandpass', 500),
    jump: t => noise(t, .14, 700, .1, 'bandpass', 1500), land: t => { noise(t, .18, 320, .4); tone(90, t, .16, 'sine', .3, 45); },
    pistole: (t, v) => { noise(t, .12, 3200, .5 * v, 'lowpass', 500); tone(320, t, .09, 'square', .15 * v, 80); }, mp: (t, v) => { noise(t, .07, 4200, .35 * v, 'lowpass', 900); tone(420, t, .05, 'square', .1 * v, 120); },
    sturm: (t, v) => { noise(t, .15, 2800, .5 * v, 'lowpass', 350); tone(210, t, .11, 'sawtooth', .2 * v, 55); }, pump: (t, v) => { noise(t, .32, 1900, .85 * v, 'lowpass', 180); tone(120, t, .22, 'sine', .5 * v, 38); noise(t + .42, .07, 2400, .15 * v, 'bandpass'); },
    sniper: (t, v) => { noise(t, .6, 3600, .8 * v, 'lowpass', 150); tone(160, t, .3, 'sawtooth', .35 * v, 35); }, plasma: (t, v) => { tone(900, t, .3, 'sawtooth', .2 * v, 130); tone(450, t, .35, 'sine', .3 * v, 60); },
    boom: (t, v) => { noise(t, .8, 900, .9 * v, 'lowpass', 60); tone(90, t, .5, 'sine', .7 * v, 28); }, swing: t => noise(t, .16, 700, .2, 'bandpass', 2200), chop: (t, v) => { noise(t, .09, 1100, .4 * v); tone(170, t, .09, 'triangle', .3 * v, 90); },
    hit: t => tone(1150, t, .06, 'square', .09, 1500), head: t => { tone(1500, t, .16, 'square', .1, 2300); }, hurt: t => { tone(170, t, .16, 'sawtooth', .2, 80); noise(t, .1, 600, .25); }, crack: t => { noise(t, .3, 5200, .35, 'highpass'); tone(1900, t, .25, 'triangle', .15, 500); },
    elim: t => [67, 74, 79].forEach((n, i) => tone(f(n), t + i * .06, .35, 'triangle', .2)), chest: t => { noise(t, .2, 500, .3, 'bandpass'); [72, 76, 79, 83, 88].forEach((n, i) => tone(f(n), t + .1 + i * .07, .6, 'sine', .15)); },
    hum: (t, v) => [76, 83].forEach(n => tone(f(n), t, .9, 'sine', .05 * v)), pick: t => { tone(520, t, .07, 'triangle', .18, 900); }, swap: t => { noise(t, .05, 2600, .2, 'bandpass'); noise(t + .08, .05, 1700, .2, 'bandpass'); },
    reload: t => { noise(t, .05, 1900, .25, 'bandpass'); noise(t + .25, .06, 2700, .25, 'bandpass'); }, heal: t => [60, 64, 67].forEach((n, i) => tone(f(n + 12), t + i * .1, .5, 'sine', .14)),
    build: t => { noise(t, .1, 900, .4); tone(240, t, .1, 'square', .1, 160); }, breaks: (t, v) => { noise(t, .35, 1400, .5 * v, 'lowpass', 200); }, pad: t => { tone(180, t, .5, 'sine', .4, 900); }, glide: t => { noise(t, .5, 500, .4, 'bandpass', 1600); },
    storm: t => { tone(330, t, .6, 'sawtooth', .13, 220); tone(330, t + .7, .6, 'sawtooth', .13, 220); }, puste: (t, v) => { noise(t, .26, 700, .13 * v, 'bandpass', 1500); noise(t + .34, .34, 1300, .16 * v, 'bandpass', 480); }, zap: t => noise(t, .2, 2600, .16, 'bandpass', 600), quest: t => [67, 71, 74, 79].forEach((n, i) => tone(f(n), t + i * .09, .4, 'square', .06)),
    lose: t => [64, 60, 57, 52].forEach((n, i) => tone(f(n), t + i * .2, .6, 'triangle', .2)), firework: t => { tone(500, t, .4, 'sine', .05, 1600); noise(t + .4, .5, 2400, .22, 'lowpass', 300); }, horn: t => { tone(311, t, .7, 'sawtooth', .12); tone(392, t, .7, 'sawtooth', .12); }
  };
  return {init, vol,
    music(s) { if (song !== s) { song = s; step = 0; next = 0; } },
    wind(g, fr) { if (ac) { ambG.gain.setTargetAtTime(g, ac.currentTime, .3); amb.frequency.setTargetAtTime(fr, ac.currentTime, .3); } },
    play(n, v = 1) { if (ac && ac.state === 'running' && v > .02 && FX[n]) FX[n](ac.currentTime, v); }};
})();
