'use strict';
const OPEN_AT = Date.UTC(2026, 11, 29, 3, 20, 0);
/* ===== Réglages de difficulté ===== */
const CFG = {
  tries: 5, goal: 3,
  aimPeriod: 2.6,      // secondes pour un aller-retour de la flèche
  powerPeriod: 2.6,    // secondes pour 0 -> 100 -> 0
  idealPower: 75,
  perfect: { a: 0.17, p: 7 },   // angle ET puissance obligatoires
  strike:  { a: 0.32, p: 15 }
};

const $ = id => document.getElementById(id);
const cv = $('game'), ctx = cv.getContext('2d');
const fx = $('fx'), fctx = fx.getContext('2d');
const bg = new Image(), pinImg = new Image();
bg.src = 'assets/stade.webp';
pinImg.src = 'assets/quille.webp';

/* ===== Machine à états : AIM -> POWER -> ROLL -> FALL -> RESULT -> (AIM | END) ===== */
const G = {};
let particles = [], flash = 0, view = { s: 1, x: 0, y: 0 };

/* Coordonnées dans l'image du stade (1344 x 756) */
const START = { x: 712, y: 690 };
const PINS = [ // du fond vers l'avant, pour l'ordre de dessin
  ...[-39,-13,13,39].map(dx => [dx, 432]), ...[-26,0,26].map(dx => [dx, 445]),
  ...[-13,13].map(dx => [dx, 458]), [0, 471]
].map(([dx, y]) => ({ x: 668 + dx, y }));

function newGame() {
  Object.assign(G, { tries: 0, perfect: 0, results: [] });
  $('end').hidden = true;
  particles = [];
  newThrow();
}
function newThrow() {
  Object.assign(G, { state: 'AIM', t: 0, angle: -1, power: 0, lock: 0.25, msg: '' });
  PINS.forEach(p => Object.assign(p, { fall: false, k: 0 }));
  $('launch').disabled = false;
  $('hint').textContent = 'Arrête la flèche au centre (Espace, clic ou toucher).';
  hud();
}
function hud() {
  $('tries').textContent = Math.min(G.tries + 1, CFG.tries) + '/' + CFG.tries;
  $('perfect').textContent = G.perfect + '/' + CFG.goal;
  $('progress').style.width = Math.min(100, G.perfect / CFG.goal * 100) + '%';
  $('dots').innerHTML = Array.from({ length: CFG.tries }, (_, i) => `<i class="${G.results[i] || ''}"></i>`).join('');
}

/* Validation d'une étape : ignorée pendant les animations et le délai anti double appui */
function press() {
  if (G.lock > 0) return;
  if (G.state === 'AIM') {
    Object.assign(G, { state: 'POWER', t: 0, lock: 0.25 });
    $('hint').textContent = 'Arrête la jauge dans la zone verte.';
  } else if (G.state === 'POWER') {
    evaluate();
    Object.assign(G, { state: 'ROLL', t: 0 });
    $('launch').disabled = true;
    $('hint').textContent = 'La boule est lancée !';
    sound('roll');
  }
}

/* ===== Score ===== */
function evaluate() {
  const a = Math.abs(G.angle), d = Math.abs(G.power - CFG.idealPower);
  let n, type = 'miss';
  if (a <= CFG.perfect.a && d <= CFG.perfect.p) { n = 10; type = 'perfect'; }
  else if (a <= CFG.strike.a && d <= CFG.strike.p) { n = 10; type = 'strike'; }
  else if (a > 0.8) n = 0; // gouttière
  else n = Math.max(1, Math.min(9, Math.round(11 - a * 9 - d / 9)));
  G.type = type; G.down = n;
  G.gutter = n === 0;
  G.endX = G.gutter ? 668 + Math.sign(G.angle) * 57 : 668 + G.angle * 50;
  G.endY = G.gutter ? 420 : 470;
  G.dur = 2 - G.power / 100; // plus fort = plus rapide
  [...PINS].sort((p, q) => Math.hypot(p.x - G.endX, p.y - G.endY) - Math.hypot(q.x - G.endX, q.y - G.endY))
    .forEach((p, i) => {
      p.fall = i < n;
      p.delay = i * 0.05;
      p.dir = Math.sign(p.x - G.endX) || (i % 2 ? 1 : -1);
      p.tilt = 1.25 + Math.random() * 0.5;
    });
}
function showResult() {
  G.tries++;
  G.results.push(G.type);
  if (G.type === 'perfect') {
    G.perfect++;
    G.msg = 'STRIKE PARFAIT !';
    flash = 1; burst(90); sound('strike');
  } else if (G.type === 'strike') G.msg = 'Strike ! Pas encore parfait';
  else if (G.down >= 5) G.msg = G.down + ' quilles, bien joué';
  else G.msg = G.gutter ? 'Gouttière !' : 'Raté, ' + G.down + ' quille(s)';
  $('hint').textContent = G.msg;
  Object.assign(G, { state: 'RESULT', t: 0 });
  hud();
  $('tries').textContent = G.tries + '/' + CFG.tries;
}

/* ===== Fin de partie ===== */
function endGame(win) {
  G.level = 4;
  G.state = 'END'; G.lock = 1;
  $('endTitle').textContent = win ? 'BRAVO !' : 'Oups ! On retente ?';
  $('endText').textContent = `Strikes parfaits : ${G.perfect}/${CFG.goal}`;
  $('reveal').hidden = $('unlocked').hidden = !win;
  $('again').textContent = win ? 'CONTINUER' : 'RECOMMENCER';
  if (win) showSticker(0);
  $('end').hidden = false;
}
/* Stickers du niveau 4, dans l'ordre de déblocage */
const STICKERS = ['Tell me something I don’t know', 'Thé à la menthe', 'Nez de Anis', 'iPhone'];
// préchargement des images pour des animations sans à-coup
// stickers du niveau 2 (course) puis du niveau 4 (bowling), dans l'ordre de déblocage
const SETS = {
  1: { file: 'quiz', names: ['Adaptateur', 'Boîte à gâteau de soutenance', 'Diplôme', 'Pièce'] },
  2: { file: 'race', names: ['Bouglez', 'Friandise pour chat', 'Oursin'] },
  3: { file: 'home', names: ['Bijou kabyle', 'Doigts de Mandy the Butcher', 'Pieds', 'Ventoline'] },
  4: { file: 'sticker', names: STICKERS }
};
// préchargement des images pour des animations sans à-coup
const preloaded = Object.values(SETS).flatMap(set => set.names.map((_, i) =>
  Object.assign(new Image(), { src: `assets/${set.file}${i + 1}.webp` })));
const got = { 1: 0, 2: 0, 3: 0, 4: 0 }; // aucune sauvegarde : actualiser la page remet tout à zéro
let quizDone = false; // niveau 1 terminé : accès au niveau 2
let raceDone = false; // niveau 2 terminé : accès au niveau 3
let homeDone = false; // niveau 3 terminé : accès au niveau 4
const TOTAL_STICKERS = Object.values(SETS).reduce((n, set) => n + set.names.length, 0);
const collected = () => Object.values(got).reduce((a, b) => a + b, 0);
const videoUnlocked = () => collected() >= TOTAL_STICKERS;

function showSticker(i, level = 4) {
  const set = SETS[level];
  Object.assign(G, { step: i, level });
  got[level] = Math.max(got[level], i + 1);
  $('endTitle').textContent = 'BRAVO !';
  $('endText').textContent = `Sticker ${i + 1}/${set.names.length} débloqué`;
  $('unlocked').textContent = set.names[i];
  const img = $('sticker'), box = $('reveal');
  box.classList.remove('go'); // l'ancien sticker disparaît tout de suite
  img.src = `assets/${set.file}${i + 1}.webp`;
  img.alt = set.names[i];
  // l'animation ne démarre qu'une fois la nouvelle image prête
  img.decode().catch(() => {}).then(() => {
    if (G.state !== 'END' || G.step !== i || G.level !== level) return;
    void box.offsetWidth;
    box.classList.add('go');
    burst(50);
    sound('strike');
  });
  $('again').disabled = true; // évite de sauter un sticker avec un double appui
  setTimeout(() => { $('again').disabled = false; }, 900);
}

/* ===== Sons synthétisés (aucun fichier nécessaire) ===== */
let ac, muted = false;
function tone(freq, start, dur, type = 'sine', vol = 0.15, end = freq) {
  const t = ac.currentTime + start, o = ac.createOscillator(), g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(end, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ac.destination);
  o.start(t); o.stop(t + dur);
}
function sound(name) {
  if (muted) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    ac.resume();
    if (name === 'roll') tone(90, 0, G.dur, 'sawtooth', 0.08, 55);
    if (name === 'pins') for (let i = 0; i < G.down; i++) tone(300 + Math.random() * 700, i * 0.045, 0.13, 'square', 0.07, 120);
    if (name === 'strike') [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.2 + i * 0.12, 0.3, 'triangle'));
  } catch (e) {}
}

/* ===== Effets ===== */
function burst(n) {
  const colors = ['#ee5f9f', '#e8a64c', '#5fbf5a', '#4aa8ff', '#fff'];
  for (let i = 0; i < n; i++) particles.push({
    x: innerWidth / 2, y: innerHeight * 0.45,
    vx: (Math.random() - 0.5) * 700, vy: -Math.random() * 600,
    c: colors[i % 5], r: Math.random() * 6, life: 1.5 + Math.random()
  });
}

/* ===== Dessin ===== */
function circle(c, x, y, r, color) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = color; c.fill();
}
function drawBall(x, y, r, spin) {
  circle(ctx, x, y + r * 0.8, r * 0.7, '#0004');
  const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, '#ff9ac8'); g.addColorStop(1, '#7d1c4b');
  circle(ctx, x, y, r, g);
  for (const [dx, dy] of [[-0.2,-0.35],[0.2,-0.4],[0.05,-0.05]]) {
    const c = Math.cos(spin), s = Math.sin(spin);
    circle(ctx, x + (dx * c - dy * s) * r, y + (dx * s + dy * c) * r, r * 0.11, '#3a0a22');
  }
}
function draw() {
  const W = cv.width, H = cv.height;
  // l'image couvre la zone, centrée sur la piste
  const s = Math.max(W / 1344, H / 756);
  view = { s, x: Math.min(0, Math.max(W - 1344 * s, W / 2 - 690 * s)), y: (H - 756 * s) * 0.85 };
  const intro = G.state === 'INTRO', mix = intro ? 1 : G.fade || 0; // 1 = vidéo, 0 = jeu
  const s0 = Math.min(W / 1344, H / 756);
  view = { s: view.s + (s0 - view.s) * mix, x: view.x + ((W - 1344 * s0) / 2 - view.x) * mix,
           y: view.y + ((H - 756 * s0) / 2 - view.y) * mix };
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.setTransform(view.s, 0, 0, view.s, view.x, view.y);
  if (bg.complete && !intro) ctx.drawImage(bg, 0, 0, 1344, 756);
  // vidéo recalée sur la photo du stade : même position et même échelle que le canvas
  const v = $('introVideo'), k = view.s / (devicePixelRatio || 1);
  v.style.opacity = G.shown ? mix : 0; // jamais l'ancienne dernière image au démarrage
  if (mix > 0) {
    const r = devicePixelRatio || 1;
    v.style.transform = `translate(${view.x / r + 1.09 * k}px, ${view.y / r - 1.2 * k}px)`;
    v.style.width = 848 * 1.58257 * k + 'px';
    v.style.height = 480 * 1.58257 * k + 'px';
  }
  if (intro) return;

  // boule : position avec perspective
  let bx = START.x, by = START.y, br = 36, spin = 0, hidden = false;
  if (G.state === 'ROLL') {
    const k = Math.min(1, G.t / G.dur), e = 1 - (1 - k) ** 1.7;
    bx += (G.endX - START.x) * (G.gutter ? Math.min(1, e * 2) : e);
    by += (G.endY - START.y) * e; br = 36 - 22 * e; spin = e * 25;
  } else if (G.state !== 'AIM' && G.state !== 'POWER') hidden = true;

  const ballFront = by > 472;
  if (!hidden && !ballFront) drawBall(bx, by, br, spin);
  const h = 62, w = pinImg.width ? h * pinImg.width / pinImg.height : 18;
  for (const p of PINS) {
    ctx.save();
    ctx.translate(p.x + p.dir * p.k * 14 || p.x, p.y - Math.sin((p.k || 0) * Math.PI) * 14);
    ctx.rotate((p.dir || 1) * (p.tilt || 0) * p.k);
    ctx.globalAlpha = (1 - 0.3 * p.k) * (1 - mix);
    if (pinImg.complete) ctx.drawImage(pinImg, -w / 2, -h, w, h);
    ctx.restore();
  }
  if (!hidden && ballFront) drawBall(bx, by, br, spin);

  // flèche de visée
  if (G.state === 'AIM' || G.state === 'POWER') {
    ctx.save();
    ctx.translate(START.x, START.y - 20);
    const toCenter = Math.atan2(668 - START.x, 250);
    ctx.rotate(toCenter + G.angle * 0.55);
    ctx.beginPath();
    [[-7,-35],[-7,-125],[-20,-125],[0,-165],[20,-125],[7,-125],[7,-35]].forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.closePath();
    ctx.fillStyle = Math.abs(G.angle) <= CFG.perfect.a ? '#5fbf5a' : '#ee5f9f';
    ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke();
    ctx.restore();
  }

  // jauge et messages en pixels écran (toujours visibles)
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const d = devicePixelRatio || 1;
  if (G.state === 'POWER') {
    const gh = Math.min(H * 0.55, 260 * d), gw = 26 * d, x = W - gw - 16 * d, y = H - gh - 30 * d;
    const zone = (tol, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y + gh * (1 - (CFG.idealPower + tol) / 100), gw, gh * tol / 50);
    };
    ctx.fillStyle = '#21140fdd'; ctx.fillRect(x - 4 * d, y - 4 * d, gw + 8 * d, gh + 8 * d);
    zone(CFG.strike.p, '#e8a64c'); zone(CFG.perfect.p, '#5fbf5a');
    ctx.fillStyle = '#fff';
    ctx.fillRect(x - 8 * d, y + gh * (1 - G.power / 100) - 3 * d, gw + 16 * d, 6 * d);
    ctx.font = `bold ${16 * d}px sans-serif`; ctx.textAlign = 'center';
    ctx.fillText(Math.round(G.power) + '%', x + gw / 2, y + gh + 22 * d);
  }
  if (G.state === 'RESULT') {
    ctx.font = `900 ${Math.min(W / 14, 54 * d)}px "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    ctx.lineWidth = 8 * d; ctx.strokeStyle = '#21140f'; ctx.fillStyle = '#fff0d2';
    ctx.strokeText(G.msg, W / 2, H * 0.28); ctx.fillText(G.msg, W / 2, H * 0.28);
  }
}

/* ===== Boucle principale ===== */
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  G.t += dt; G.lock -= dt;
  if (G.state !== 'INTRO' && G.fade > 0) G.fade = Math.max(0, G.fade - dt / 1.2);
  if (G.state === 'AIM') G.angle = -Math.cos(G.t / CFG.aimPeriod * Math.PI * 2);
  if (G.state === 'POWER') G.power = 100 * (1 - Math.abs(1 - (G.t / CFG.powerPeriod * 2) % 2));
  if (G.state === 'ROLL' && G.t >= G.dur) { G.state = 'FALL'; G.t = 0; sound('pins'); }
  if (G.state === 'FALL') {
    PINS.forEach(p => { if (p.fall) p.k = Math.max(0, Math.min(1, (G.t - p.delay) / 0.45)); });
    if (G.t > 1.1) showResult();
  }
  if (G.state === 'RESULT' && G.t > 1.7) {
    if (G.perfect >= CFG.goal) endGame(true);
    else if (G.tries >= CFG.tries) endGame(false);
    else newThrow();
  }
  draw();

  fctx.clearRect(0, 0, fx.width, fx.height);
  if (flash > 0) { fctx.fillStyle = `rgba(255,245,210,${flash * 0.7})`; fctx.fillRect(0, 0, fx.width, fx.height); flash -= dt * 2.5; }
  particles = particles.filter(p => (p.life -= dt) > 0);
  for (const p of particles) {
    p.vy += 500 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    fctx.fillStyle = p.c; fctx.fillRect(p.x, p.y, 4 + p.r, 4 + p.r * 0.5);
  }
  requestAnimationFrame(loop);
}

/* ===== Commandes et redimensionnement ===== */
function resize() {
  const d = devicePixelRatio || 1;
  cv.width = cv.clientWidth * d; cv.height = cv.clientHeight * d;
  fx.width = innerWidth; fx.height = innerHeight;
}
addEventListener('resize', resize);
// l'en-tête et le pied changent de hauteur entre l'intro et le jeu
if (window.ResizeObserver) new ResizeObserver(resize).observe(cv);
addEventListener('keydown', e => {
  if ((e.code !== 'Space' && e.key !== ' ') || G.state === 'END' || G.state === 'MENU' || G.state === 'RACE' || G.state === 'HOME' || G.state === 'QUIZ') return;
  e.preventDefault();
  if (!e.repeat) press();
});
[cv, $('launch')].forEach(el => el.addEventListener('pointerdown', e => {
  if (e.button === 0) { e.preventDefault(); grabFocus(); press(); }
}));
$('again').onclick = () => {
  if (G.level === 4 && G.perfect < CFG.goal) newGame();
  else if (G.step < SETS[G.level].names.length - 1) showSticker(G.step + 1, G.level);
  else showMenu();
};
$('mute').onclick = e => {
  muted = !muted;
  e.target.textContent = muted ? 'Son coupé' : 'Son activé';
  e.target.blur();
};
newGame();
startCountdown();
resize();
requestAnimationFrame(loop);

/* Ouverture le 29/12/2026 à 04:20, heure d'Algérie (UTC+1) */
function startCountdown() {
  G.state = 'WAIT';
  $('launch').disabled = true;
  let base = Date.now(), mark = performance.now(); // changer l'horloge après ouverture de la page est sans effet
  const now = () => base + performance.now() - mark;
  // Heure du serveur, si disponible : protège contre une horloge avancée avant l'ouverture de la page
  const sync = fetch(location.href, { method: 'HEAD', cache: 'no-store' }).then(r => {
    const server = Date.parse(r.headers.get('date'));
    if (server) { base = server; mark = performance.now(); }
  }).catch(() => {});
  Promise.race([sync, new Promise(ok => setTimeout(ok, 3000))]).then(function tick() {
    const left = Math.max(0, Math.ceil((OPEN_AT - now()) / 1000));
    $('clock').textContent = [Math.floor(left / 3600), Math.floor(left / 60) % 60, left % 60]
      .map(n => String(n).padStart(2, '0')).join(':');
    if (left > 0) return setTimeout(tick, 200);
    $('countdown').hidden = true;
    showMenu();
  });
}

/* Animation d'introduction jouée sur la piste elle-même, puis fondu vers le jeu */
function playIntro() {
  const v = $('introVideo'), btn = $('introSound'), skip = $('skip');
  G.state = 'INTRO';
  G.shown = false;
  v.currentTime = 0;
  v.ontimeupdate = () => { if (v.currentTime > 0.04 && v.currentTime < 5) G.shown = true; };
  btn.hidden = true;
  skip.hidden = false;
  $('launch').hidden = true;
  $('hint').textContent = 'La piste se construit…';
  const offer = label => { btn.textContent = label; btn.hidden = false; };
  v.muted = muted;
  v.play().catch(() => {
    // le navigateur bloque le son automatique : lecture muette et bouton pour l'activer
    v.muted = true;
    offer('Activer le son');
    v.play().catch(() => offer('Lancer l’intro'));
  });
  // si rien n'avance au bout de 2,5 s, on propose de lancer à la main
  setTimeout(() => { if (G.state === 'INTRO' && v.currentTime === 0) offer('Lancer l’intro'); }, 2500);
  btn.onclick = () => { v.muted = false; v.play().catch(() => {}); btn.hidden = true; };
  const finish = () => {
    if (G.state !== 'INTRO') return;
    v.pause();
    btn.hidden = skip.hidden = true;
    $('launch').hidden = false;
    newThrow();
    grabFocus();
    G.fade = 1;
  };
  v.onended = v.onerror = skip.onclick = finish;
}

/* ===== Menu principal et collection ===== */
function showMenu() {
  $('introVideo').pause();
  $('video').pause();
  $('end').hidden = $('skip').hidden = $('introSound').hidden = true;
  $('launch').hidden = false;
  particles = [];
  Object.assign(G, { state: 'MENU', fade: 0 });
  $('album').hidden = true;
  $('openAlbum').textContent = `Collection ${collected()}/${TOTAL_STICKERS}`;
  window.AinFranin.close();
  $('level2').hidden = true;
  clearTimeout(quizTimer);
  window.Quiz.close();
  $('level1').hidden = true;
  $('playRace').disabled = !quizDone;
  $('name2').textContent = quizDone ? 'Ain Franin' : 'Verrouillé';
  clearTimeout(homeTimer);
  window.Maison.close();
  $('level3').hidden = true;
  $('playHome').disabled = !raceDone;
  $('name3').textContent = raceDone ? 'Maison' : 'Verrouillé';
  $('level4').disabled = !homeDone;
  $('name4').textContent = homeDone ? 'Bowling' : 'Verrouillé';
  $('menu').hidden = false;
}
$('toMenu').onclick = showMenu;
$('level4').onclick = () => {
  $('menu').hidden = true;
  newGame();
  grabFocus();
  playIntro();
};

$('openAlbum').onclick = () => {
  for (const [level, set] of Object.entries(SETS)) {
    $('slot' + level).innerHTML = set.names.map((name, i) => i < got[level]
      ? `<figure><img src="assets/${set.file}${i + 1}.webp" alt=""><figcaption>${name}</figcaption></figure>`
      : '<figure><span>?</span><figcaption>À débloquer</figcaption></figure>').join('');
  }
  $('count').textContent = `Collection ${collected()}/${TOTAL_STICKERS}`;
  $('watch').hidden = !videoUnlocked();
  $('locked').hidden = videoUnlocked();
  $('tv').hidden = true;
  $('menu').hidden = true;
  $('album').hidden = false;
};
$('back').onclick = showMenu;
$('watch').onclick = () => {
  if (!videoUnlocked()) return;
  const v = $('video');
  if (!v.getAttribute('src')) v.src = 'assets/video-finale.mp4'; // chargée seulement une fois débloquée
  $('tv').hidden = false;
  $('watch').hidden = true;
  v.currentTime = 0;
  v.play().catch(() => {}); // sinon les contrôles permettent de lancer la lecture
  $('tv').scrollIntoView({ behavior: 'smooth', block: 'center' });
};

function grabFocus() {
  window.focus();
  cv.focus({ preventScroll: true });
}

/* ===== Niveau 2 : la course vers Ain Franin ===== */
$('playRace').onclick = () => {
  $('menu').hidden = true;
  $('level2').hidden = false;
  G.state = 'RACE';
  window.focus();
  window.AinFranin.open();
};
$('raceMenu').onclick = showMenu;
// victoire : niveau 3 débloqué, puis les stickers s'affichent (tout de suite avec CONTINUER)
addEventListener('ainfranin:win', () => {
  raceDone = true;
  setTimeout(() => {
    // seulement si l'écran de victoire est encore affiché (pas de course relancée)
    if (G.state === 'RACE' && !$('next').hidden && !$('panel').hidden) window.onAinFraninComplete();
  }, 2000);
});
window.onAinFraninComplete = () => {
  window.AinFranin.close();
  G.state = 'END';
  particles = [];
  $('unlocked').hidden = $('reveal').hidden = false;
  $('again').textContent = 'CONTINUER';
  $('end').hidden = false;
  showSticker(0, 2);
};

/* ===== Niveau 3 : la maison ===== */
$('playHome').onclick = () => {
  $('menu').hidden = true;
  $('level3').hidden = false;
  G.state = 'HOME';
  window.Maison.open();
};
// victoire : niveau 4 débloqué, puis les stickers s'affichent (tout de suite avec CONTINUER)
let homeTimer;
addEventListener('maison:win', () => {
  homeDone = true;
  homeTimer = setTimeout(showHomeStickers, 2500);
});
addEventListener('maison:stickers', showHomeStickers);
function showHomeStickers() {
  clearTimeout(homeTimer);
  if (G.state !== 'HOME') return;
  window.Maison.close();
  G.state = 'END';
  particles = [];
  $('unlocked').hidden = $('reveal').hidden = false;
  $('again').textContent = 'CONTINUER';
  $('end').hidden = false;
  showSticker(0, 3);
}
addEventListener('maison:menu', showMenu);

/* ===== Niveau 1 : le quiz ===== */
$('playQuiz').onclick = () => {
  $('menu').hidden = true;
  $('level1').hidden = false;
  G.state = 'QUIZ';
  window.Quiz.open();
};
// victoire : niveau 2 débloqué, puis les stickers s'affichent (tout de suite avec CONTINUER)
let quizTimer;
addEventListener('quiz:win', () => {
  quizDone = true;
  quizTimer = setTimeout(showQuizStickers, 4000);
});
addEventListener('quiz:stickers', showQuizStickers);
function showQuizStickers() {
  clearTimeout(quizTimer);
  if (G.state !== 'QUIZ') return;
  window.Quiz.close();
  G.state = 'END';
  particles = [];
  $('unlocked').hidden = $('reveal').hidden = false;
  $('again').textContent = 'CONTINUER';
  $('end').hidden = false;
  showSticker(0, 1);
}
addEventListener('quiz:menu', showMenu);
