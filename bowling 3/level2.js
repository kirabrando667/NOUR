(() => {
'use strict';
const $ = id => document.getElementById(id);
const g = $('c').getContext('2d');
const W = 480, H = 270, HOR = 118;
// canvas en 960x540 pour garder les détails de la voiture
g.canvas.width = W * 2; g.canvas.height = H * 2; g.scale(2, 2);
const CAR = {};
['straight','left','right','sharpright','brake','distant'].forEach(n => (CAR[n] = new Image()).src = `sprites/${n}.webp`);
let steerT = 0;
const SEG = 200, ROAD = 1100, CAMH = 1000, DEPTH = .84, PZ = CAMH * DEPTH;
const TOTAL = 3900, DRAW = 180, MAX = 12000;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = i => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); };

/* ---------- Parcours : [longueur, courbure] ---------- */
const curves = [];
[[350,0],[300,1],[300,0],[300,-1.2],[300,0],[250,1.5],[300,0],[300,-1.5],[350,0],
 [250,1.2],[300,0],[300,-1],[300,0]].forEach(([n, c]) => {
  for (let i = 0; i < n; i++) curves.push(c * Math.sin(Math.PI * i / n) ** .6);
});

// ligne droite avant chaque panneau, pour pouvoir le lire
[350, 1050, 1750, 2450, 3150, TOTAL].forEach(sign => {
  for (let i = 0; i < curves.length; i++)
    curves[i] *= clamp(Math.max(sign - 230 - i, i - sign - 20) / 80, 0, 1);
});

let keys = {}, state = 'intro', pos, speed, px, time, crashes, crashT, finishT, cars, rocks, sky = 0, clock = 0;

function reset() {
  pos = speed = time = crashes = crashT = finishT = sky = 0; px = .45; keys = {};
  cars = [];
  for (let s = 150; s < TOTAL - 250; s += 210 + rnd(s) * 90 | 0)
    cars.push({ z: s * SEG, x: rnd(s + 1) < .5 ? -.48 : .48, v: 3500 + rnd(s + 2) * 2000,
      col: ['#2e6bff','#ffd23f','#f4f4f4','#23a455','#9b4dca'][s % 5] });
  rocks = [];
  for (let s = 420; s < TOTAL - 300; s += 560)
    rocks.push({ z: s * SEG, x: rnd(s) < .5 ? -.7 : .7, cone: rnd(s + 5) < .5 });
}

/* ---------- Dessin de base ---------- */
const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h)); };
const poly = (c, ...p) => {
  g.fillStyle = c; g.beginPath(); g.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.fill();
};

function background() {
  ['#3b2a7a','#6a3d92','#a84a8f','#e0607a','#ff8a5c','#ffb65c','#ffdc80']
    .forEach((c, i) => box(0, i * HOR / 7, W, HOR / 7 + 1, c));
  const sun = ((170 - sky * .15) % W + W) % W;
  for (let y = -26; y < 26; y += 2) {
    if (y > 4 && y % 6 === 0) continue;
    const w = Math.sqrt(676 - y * y);
    box(sun - w, 86 + y, w * 2, 2, y < 0 ? '#fff1a8' : '#ffcf4a');
  }
  for (let i = 0; i < 6; i++) {
    const x = ((i * 113 - sky * .3 + clock * 3) % 560 + 560) % 560 - 60, y = 14 + rnd(i) * 45;
    box(x, y, 40, 5, '#ffd0c0'); box(x + 8, y - 4, 20, 4, '#ffe4d0'); box(x + 6, y + 5, 46, 3, '#d9789a');
  }
  // montagnes lointaines (droite) puis mer
  g.fillStyle = '#6b3b72'; g.beginPath(); g.moveTo(230 - sky * .1, HOR);
  for (let x = 250; x <= 640; x += 26) g.lineTo(x - sky * .1 % 26, HOR - clamp((x - 230) * .25, 0, 40) - rnd((x + Math.floor(sky * .1 / 26) * 26)) * 18);
  g.lineTo(W + 200, HOR); g.fill();
  box(0, HOR, W, H - HOR, '#14699c');
}

/* ---------- Éléments du décor (s = pixels par unité monde) ---------- */
function palm(x, y, s) {
  const h = 1500 * s;
  poly('#6b3a22', x - 50 * s, y, x + 50 * s, y, x + 110 * s, y - h, x + 50 * s, y - h);
  for (const [dx, dy] of [[-600,150],[-420,-260],[0,-400],[480,-240],[640,180]])
    poly(dx < 0 ? '#1f7a4a' : '#2f9e55', x + 80 * s, y - h, x + (80 + dx * .6) * s, y - h + (dy - 150) * s, x + (80 + dx) * s, y - h + dy * s);
}
function bush(x, y, s) {
  box(x - 260 * s, y - 180 * s, 520 * s, 180 * s, '#2d5a34');
  box(x - 160 * s, y - 310 * s, 300 * s, 150 * s, '#4c8a3f');
  box(x - 60 * s, y - 360 * s, 100 * s, 70 * s, '#8fbf4a');
}
function boulder(x, y, s) {
  poly('#6e4638', x - 280 * s, y, x - 190 * s, y - 250 * s, x + 40 * s, y - 340 * s, x + 270 * s, y);
  poly('#b9805a', x - 190 * s, y - 250 * s, x + 40 * s, y - 340 * s, x - 20 * s, y - 140 * s);
}
function cone(x, y, s) {
  poly('#ff6a1a', x - 140 * s, y, x, y - 420 * s, x + 140 * s, y);
  box(x - 75 * s, y - 210 * s, 150 * s, 60 * s, '#fff');
  box(x - 180 * s, y - 40 * s, 360 * s, 40 * s, '#c4420c');
}

/* ---------- Panneaux des quartiers, dans l'ordre du trajet ---------- */
const PLACES = [
  [350, ['FRANGE', 'MARITIME']],
  [1050, ['CANASTEL']],
  [1750, ['BOULANGERIE', 'ARBAOUI BELGAID']],
  [2450, ['HOTEL EL MAGHREB', 'EL ARABI']],
  [3150, ['MARTO CHWA']],
  [TOTAL, ['AIN FRANIN']]
];
function gantry(mid, left, right, y, s, lines, last) {
  if (s < .008) return;
  const w = right - left, top = y - 1900 * s, ph = 700 * s;
  box(left, top, 90 * s, 1900 * s, '#d8d5e0'); box(right - 90 * s, top, 90 * s, 1900 * s, '#d8d5e0');
  box(left, top, w, ph, '#fff');
  box(left + 40 * s, top + 40 * s, w - 80 * s, ph - 80 * s, last ? '#d7263d' : '#1456a8');
  const size = Math.min(260, 2450 / Math.max(...lines.map(l => l.length))) * s;
  g.fillStyle = '#fff'; g.font = `${size}px "Press Start 2P",monospace`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((l, k) => g.fillText(l, mid, top + ph / 2 + (k - (lines.length - 1) / 2) * size * 1.5));
  g.textBaseline = 'alphabetic';
}

/* ---------- Voiture vue de l'arrière ---------- */
function car(x, y, w, col, lean = 0, braking = false) {
  if (w < 3) return;
  const u = w / 40;
  const r = (a, b, c, d, f) => box(x + a * u, y + b * u, c * u, d * u, f);
  r(-21, -2, 42, 3, '#0005');
  r(-20, -9, 8, 9, '#15101c'); r(12, -9, 8, 9, '#15101c');
  r(-19, -16, 38, 11, col); r(-20, -13, 40, 5, col);
  r(-19, -16, 38, 2, '#fff7'); r(-19, -7, 38, 2, '#0006');
  r(-13 + lean, -25, 26, 3, col);
  r(-14 + lean, -22, 28, 6, '#1d2450'); r(-11 + lean, -21, 9, 2, '#8fd8ff');
  r(-7 + lean, -20, 5, 5, '#3b1d12'); r(3 + lean, -20, 5, 5, '#f0c27a');
  const lamp = braking ? '#ffef60' : '#ff2a2a';
  r(-17, -12, 9, 4, lamp); r(8, -12, 9, 4, lamp);
  r(-6, -11, 12, 4, '#fff'); r(-4, -10, 8, 2, '#333');
  r(-12, -5, 4, 2, '#ccc'); r(8, -5, 4, 2, '#ccc');
}

/* ---------- Route en pseudo-3D ---------- */
function road() {
  const base = Math.floor(pos / SEG), pct = pos / SEG - base;
  let x = 0, dx = -(curves[base] || 0) * pct * 14;
  const p = [], sprites = [];
  for (let n = 0; n <= DRAW; n++) {
    const i = base + n, cz = Math.max(60, i * SEG - pos), sc = DEPTH / cz;
    p.push({ i, sc, s: sc * W / 2, x: W / 2 + sc * (x - px * ROAD) * W / 2, y: HOR + sc * CAMH * H / 2 });
    x += dx; dx += (curves[i] || 0) * 14;
  }
  for (let n = DRAW - 1; n >= 0; n--) {
    const a = p[n], b = p[n + 1], i = a.i;
    const at = (q, k) => q.x + k * ROAD * q.s;
    const band = (k1, k2, c) => poly(c, at(a, k1), a.y, at(b, k1), b.y, at(b, k2), b.y, at(a, k2), a.y);
    const alt = (i / 4 | 0) % 2, beach = i > TOTAL - 350, h = a.y - b.y;
    // mer, écume, côte
    box(0, b.y, Math.max(at(a, -1.5), at(b, -1.5)), h + 1, ['#1578ad','#1a86b8'][(i / 6 | 0) % 2]);
    if (rnd(i * 3 + (clock * 3 | 0)) < .18) box(rnd(i) * Math.max(0, at(a, -2)), b.y, 3 + 900 * a.s * rnd(i + 2), 1, '#c9f6ff');
    band(-1.9, -1.72, alt ? '#e8fbff' : '#8fdcea');
    band(-1.72, -1.15, beach ? '#f2cf85' : alt ? '#a86b4c' : '#93593f');
    // accotement droit, chaussée, bordures, lignes
    poly(beach ? (alt ? '#f6d58c' : '#ecc87c') : (alt ? '#c98d55' : '#bb814d'), at(a, 1.15), a.y, at(b, 1.15), b.y, W, b.y, W, a.y);
    band(-1.15, 1.15, alt ? '#f4efe6' : '#d7263d');
    band(-1.02, 1.02, alt ? '#5a5464' : '#534d5d');
    band(-.95, -.91, '#fff'); band(.91, .95, '#fff');
    if (alt) band(-.02, .02, '#fff');
    if (i >= TOTAL && i < TOTAL + 3) for (let k = 0; k < 10; k++) band(-1 + k * .2, -.8 + k * .2, (k + i) % 2 ? '#111' : '#fff');
    // falaise : tranche de roche + paroi
    const wall = k => {
      const fade = clamp((TOTAL - 200 - k) / 300, 0, 1);
      return (1800 + 700 * Math.sin(k * .045) + 400 * Math.sin(k * .17) + 250 * rnd(k)) * fade;
    };
    const h1 = wall(i) * a.s, h2 = wall(i + 1) * b.s, x1 = at(a, 2), x2 = at(b, 2);
    if (wall(i) > 0) {
      box(x2, b.y - h2, W - x2, h2, ['#8a4a3c','#935041','#7e4238'][(i / 7 | 0) % 3]);
      poly(['#b86a45','#a65c40','#c67a4c','#95523d'][(i / 3 | 0) % 4], x1, a.y, x1, a.y - h1, x2, b.y - h2, x2, b.y);
      poly('#e0a066', x1, a.y - h1 * .62, x2, b.y - h2 * .62, x2, b.y - h2 * .55, x1, a.y - h1 * .55);
      poly('#4f7d3a', x1, a.y - h1, x2, b.y - h2, x2, b.y - h2 * .9, x1, a.y - h1 * .9);
    }
    // barrière côté mer
    if ((i % 600) < 380) {
      poly('#e9e4f0', at(a, -1.25), a.y - 200 * a.s, at(b, -1.25), b.y - 200 * b.s, at(b, -1.25), b.y - 130 * b.s, at(a, -1.25), a.y - 130 * a.s);
      if (i % 4 === 0) box(at(a, -1.25), a.y - 200 * a.s, 40 * a.s, 200 * a.s, '#77708a');
    }
    if (i % 9 === 0) bush(at(a, 1.38), a.y, a.s * (.7 + rnd(i) * .5));
    if (i % 23 === 5) boulder(at(a, -1.5), a.y, a.s * (.8 + rnd(i)));
    if (i % (beach ? 14 : 67) === 3) palm(at(a, beach ? 1.6 + rnd(i) : 1.4), a.y, a.s);
    if (i % 83 === 40 && n > 1) { // panneau de virage
      const sx = at(a, 1.3), s = a.s, c = curves[i + 40] || 0;
      if (Math.abs(c) > 1) {
        box(sx - 20 * s, a.y - 500 * s, 40 * s, 500 * s, '#444');
        box(sx - 220 * s, a.y - 800 * s, 440 * s, 320 * s, '#ffd23f');
        const d = Math.sign(c) * 130 * s;
        poly('#160b33', sx - d, a.y - 760 * s, sx + d, a.y - 640 * s, sx - d, a.y - 520 * s);
      }
    }
    const sign = PLACES.find(q => q[0] === i);
    if (sign && n > 1) {
      const l = at(a, -1.2), rr = at(a, 1.2), y = a.y, sc = a.s, mid = a.x;
      sprites.push(() => gantry(mid, l, rr, y, sc, sign[1], i === TOTAL));
    }
    // obstacles et trafic de ce segment
    const place = (o, draw) => {
      const t = o.z / SEG - i;
      if (t < 0 || t >= 1 || n < 2) return;
      const s = a.s + (b.s - a.s) * t;
      const cx = at(a, o.x) + (at(b, o.x) - at(a, o.x)) * t, cy = a.y - h * t;
      sprites.push(() => draw(cx, cy, s)); // dessinés après le décor : jamais cachés
    };
    rocks.forEach(o => place(o, o.cone ? cone : boulder));
    cars.forEach(o => place(o, (cx, cy, s) => car(cx, cy, 390 * s, o.col)));
  }
  sprites.forEach(f => f());
}

/* ---------- Logique ---------- */
function crash(side) {
  if (crashT > 0) return;
  crashes = 1; crashT = 1.3; speed = 0; keys = {}; state = 'crash'; // un seul accident : perdu
}

function update(dt) {
  clock += dt;
  if (state === 'crash') { // animation du choc, puis écran de défaite
    crashT -= dt;
    if (crashT <= 0) end();
    return;
  }
  if (state !== 'race' && state !== 'arrive') return;
  const sp = speed / MAX, c = curves[Math.floor((pos + PZ) / SEG)] || 0;
  const prev = pos;
  if (state === 'race') {
    time += dt;
    const target = keys.brake ? 0 : keys.down ? .45 : keys.up ? 1 : .75;
    const rate = keys.brake ? 9000 : target * MAX < speed ? 4000 : 3200;
    speed += clamp(target * MAX - speed, -rate * dt, rate * dt);
    const steer = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    px += dt * sp * (steer * 2.2 - c * sp * .28);
    if (Math.abs(px) > 1) speed -= Math.max(0, speed - 4000) * dt * 2;
    if (Math.abs(px) > 1.2) crash(Math.sign(px));
  } else {
    finishT += dt; speed = Math.max(0, speed - 5000 * dt); px += (0 - px) * dt * 2;
    if (finishT > 2.8) end();
  }
  steerT = keys.left && !keys.right ? steerT + dt : 0;
  pos += speed * dt; sky += c * sp * dt * 40; crashT -= dt;
  for (const o of [...cars, ...rocks]) {
    const before = o.z - prev - PZ;
    o.z += (o.v || 0) * dt;
    const after = o.z - pos - PZ;
    if (state === 'race' && before > -150 && after < 150 && Math.abs(o.x - px) < .26) crash(Math.sign(o.x - px) || 1);
  }
  if (state === 'race' && pos + PZ >= TOTAL * SEG) { state = 'arrive'; keys = {}; }
}

function end() {
  state = 'end';
  const win = crashes === 0;
  $('hud').hidden = true; $('panel').hidden = false;
  $('title').textContent = win ? 'VICTOIRE !' : 'ACCIDENT !';
  $('sub').textContent = 'TEMPS : ' + time.toFixed(1) + ' s';
  $('msg').textContent = win ? '« Bienvenue à Ain Franin ! »' : 'opel fiha les fossettes, Allah ghaleb moulatha mata3refch tsog';
  $('start').textContent = 'RECOMMENCER';
  $('next').hidden = !win;
  if (win) window.dispatchEvent(new CustomEvent('ainfranin:win', { detail: { time } }));
}

function start() {
  reset(); state = 'race';
  $('panel').hidden = true; $('hud').hidden = false; $('restart').hidden = false;
  document.activeElement.blur();
}

function render() {
  g.save();
  if (crashT > .7) g.translate((Math.random() - .5) * 8, (Math.random() - .5) * 6);
  background(); road();
  // panneaux d'alerte : côté de la voie occupée
  if (state === 'race') for (const o of [...rocks, ...cars]) {
    const d = (o.z - pos - PZ) / SEG;
    if (d < 8 || d > 90) continue;
    const ax = W / 2 + o.x * 170;
    if (d < 40 && (clock * 8 | 0) % 2) continue;
    poly('#ffd23f', ax - 11, 76, ax, 57, ax + 11, 76);
    box(ax - 1, 63, 3, 7, '#160b33'); box(ax - 1, 72, 3, 2, '#160b33');
  }
  const sp = speed / MAX, spin = Math.max(0, crashT - .5);
  const lean = ((keys.right ? 1 : 0) - (keys.left ? 1 : 0)) * 3;
  const cx = W / 2, cy = 258 + (speed > 0 ? Math.sin(clock * 40) * sp : 0);
  const img = state === 'arrive' ? CAR.brake
    : state === 'end' ? CAR.straight
    : keys.brake || keys.down ? CAR.brake
    : lean < 0 ? (steerT > .35 ? CAR.sharpright : CAR.right)
    : lean > 0 ? CAR.left
    : CAR.straight;
  g.save(); g.translate(cx, cy - 40); g.rotate(Math.sin(spin * 14) * spin * .5);
  if (img.naturalWidth) g.drawImage(img, -img.width * .19, 48 - img.height * .38, img.width * .38, img.height * .38);
  g.restore();
  if (Math.abs(px) > 1 || crashT > .5)
    for (let i = 0; i < 14; i++) box(cx + (Math.random() - .5) * 130, cy - Math.random() * 24, 4, 4, crashT > .5 && i % 2 ? '#ffd23f' : '#d9b08c');
  if (sp > .65) for (let i = 0; i < 12; i++) {
    const side = i % 2 ? 1 : -1, t = (clock * 2.5 + rnd(i)) % 1;
    box(cx + side * (90 + t * 160), 100 + rnd(i + 9) * 150 + t * 20, 4 + t * 30 * sp, 1, '#fff8');
  }
  g.restore();
  if (state === 'arrive' || (state === 'end' && !crashes))
    for (let i = 0; i < 70; i++) box(rnd(i) * W, (rnd(i + 3) * H + clock * (30 + rnd(i + 7) * 60)) % H, 3, 3, ['#ffd23f','#5ff2ff','#ff4f7b','#7dffb2'][i % 4]);
  $('spd').textContent = Math.round(sp * 220);
  $('time').textContent = time.toFixed(1);
  $('dist').textContent = Math.max(0, Math.round((1 - (pos + PZ) / (TOTAL * SEG)) * 4000));
  $('bar').value = pos / (TOTAL * SEG);
  $('state').textContent = crashes ? `ACCIDENTS : ${crashes}` : 'SANS ACCIDENT';
  $('state').style.color = crashes ? '#ff6b6b' : '';
}

/* ---------- Contrôles ---------- */
const map = { ArrowLeft:'left', KeyA:'left', ArrowRight:'right', KeyD:'right', ArrowUp:'up', KeyW:'up', ArrowDown:'down', KeyS:'down', Space:'brake' };
// e.key couvre aussi les claviers AZERTY (Q/Z)
const azerty = { a:'left', q:'left', z:'up' };
const onKey = v => e => {
  const k = azerty[e.key.toLowerCase()] || map[e.code];
  if (k && state === 'race') { e.preventDefault(); keys[k] = v; }
};
addEventListener('keydown', onKey(true));
addEventListener('keyup', onKey(false));
addEventListener('blur', () => keys = {});
document.querySelectorAll('[data-k]').forEach(b => {
  const set = v => e => { e.preventDefault(); keys[b.dataset.k] = v; };
  b.addEventListener('pointerdown', set(true));
  ['pointerup','pointercancel','pointerleave'].forEach(t => b.addEventListener(t, set(false)));
  b.addEventListener('contextmenu', e => e.preventDefault());
});
// Mobile : afficher les boutons, et tourner en maintenant la moitié gauche/droite de l'écran
const touchMode = () => document.documentElement.classList.add('touch');
if (navigator.maxTouchPoints > 0) touchMode();
addEventListener('touchstart', touchMode, { once: true, passive: true });
const screenEl = $('screen'), fingers = new Map();
const steerFromScreen = () => {
  const sides = [...fingers.values()];
  keys.left = sides.includes('left'); keys.right = sides.includes('right');
};
screenEl.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' || state !== 'race' || e.target.closest('button')) return;
  const box = screenEl.getBoundingClientRect();
  fingers.set(e.pointerId, e.clientX < box.left + box.width / 2 ? 'left' : 'right');
  steerFromScreen();
});
['pointerup', 'pointercancel'].forEach(t => addEventListener(t, e => {
  if (fingers.delete(e.pointerId)) steerFromScreen();
}));
$('start').onclick = start;
$('restart').onclick = start;
// Point d'intégration : définir window.onAinFraninComplete dans ton site
$('next').onclick = () => window.onAinFraninComplete?.({ time });

reset();
let active = false;
window.AinFranin = {
  open() { reset(); state = 'intro'; active = true; $('panel').hidden = false; $('hud').hidden = $('restart').hidden = $('next').hidden = true;
    $('title').textContent = 'AIN FRANIN'; $('sub').textContent = 'RETRO COASTAL RACE';
    $('msg').textContent = '« Une petite balade jusqu\'à la mer ? »'; $('start').textContent = 'START ENGINE'; },
  close() { active = false; state = 'intro'; keys = {}; }
};
let last = performance.now();
(function loop(now) {
  const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now;
  if (active) { update(dt); render(); }
  requestAnimationFrame(loop);
})(last);
})();
