// ===== Querformat und Vollbild =====
// Hält man das Handy hochkant, wird die ganze Seite um 90° gedreht. VW/VH sind die Maße im gedrehten Bild.
const SW = () => document.documentElement.clientWidth, SH = () => document.documentElement.clientHeight;
let ROT = false, VW = SW(), VH = SH();
const TOUCH = matchMedia('(pointer:coarse)').matches;
function layout() {
  // Offene Tastatur ändert die Fenstergröße: dabei nicht umschalten
  if (!/INPUT|SELECT/.test(document.activeElement?.tagName || '')) ROT = TOUCH && SH() > SW();
  VW = ROT ? SH() : SW(); VH = ROT ? SW() : SH();
  const h = document.documentElement, b = document.body.style;
  h.style.setProperty('--vw', VW / 100 + 'px'); h.style.setProperty('--vh', VH / 100 + 'px');
  h.classList.toggle('rot', ROT); h.classList.toggle('mid', VW <= 1000); h.classList.toggle('narrow', VW <= 760); h.classList.toggle('mini', VW <= 640); h.classList.toggle('flach', VH <= 350); h.classList.toggle('short', VH <= 560);
  b.width = VW + 'px'; b.height = VH + 'px'; b.transform = ROT ? `translateX(${SW()}px) rotate(90deg)` : '';
}
// Bildschirmpunkt in das gedrehte Bild umrechnen
const PX = e => ROT ? e.clientY : e.clientX, PY = e => ROT ? SW() - e.clientX : e.clientY;
const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
const canFull = () => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
async function goFull() {
  try { const d = document.documentElement; if (!isFull()) await (d.requestFullscreen ? d.requestFullscreen({navigationUI: 'hide'}) : d.webkitRequestFullscreen?.()); } catch { return false; }
  try { if (TOUCH) await screen.orientation.lock('landscape'); } catch {} // geht nicht überall, dann bleibt die Drehung oben
  return isFull();
}
async function toggleFull() { if (isFull()) { try { await (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch {} } else if (!await goFull()) note('Vollbild wird hier nicht unterstützt. Das Spiel nutzt schon den ganzen Platz.'); }
if (TOUCH) document.addEventListener('click', () => { if (canFull()) goFull(); }, {once: true});
layout(); addEventListener('resize', layout); addEventListener('orientationchange', () => setTimeout(() => dispatchEvent(new Event('resize')), 250)); addEventListener('focusout', () => setTimeout(() => dispatchEvent(new Event('resize')), 300));
