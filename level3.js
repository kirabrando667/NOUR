/* Niveau 3 : Maison (conversation WhatsApp) */
(() => {
const hote = document.getElementById('level3');
const racine = hote.attachShadow({ mode: 'open' });
racine.append(document.getElementById('tpl3').content);
const $ = s => racine.querySelector(s);
const scene = $('#scene'), ecran = $('#ecran'), app = $('#app');
const chat = $('#chat'), zone = $('#reponses'), fin = $('#fin'), presence = $('#presence');
let partie = 0;          // change à chaque redémarrage : annule les anciennes actions
let verrou = true;       // empêche les doubles clics

/* ----- Cadrage responsive ----- */
let enIntro = false;       // pendant l'intro, on montre l'image entière comme la vidéo
function cadrer(){
  if (hote.hidden) return;
  const W = innerWidth, H = innerHeight;
  // Petit écran ou portrait : on zoome sur le téléphone. Sinon : illustration entière.
  const zoom = !enIntro && (W / H < 1.2 || H < 560);
  const s = zoom ? Math.min(W / 370, H / 590) : Math.min(W / 1344, H / 756);
  const cx = zoom ? 824 : 672, cy = zoom ? 376 : 378;
  scene.style.transform = `translate(${W/2 - cx*s}px,${H/2 - cy*s}px) scale(${s})`;
  const plat = W > H && H < 500;
  if (plat) {
    if (app.parentNode !== racine) racine.append(app);
    app.classList.add('plat');
    app.style.height = app.style.transform = '';
    return;
  }
  if (app.parentNode !== ecran) ecran.append(app);
  app.classList.remove('plat');
  const k = ecran.offsetWidth / 320;
  app.style.height = ecran.offsetHeight / k + 'px';
  app.style.transform = `scale(${k})`;
}
addEventListener('resize', cadrer);
$('#fond').addEventListener('load', cadrer);
$('link').addEventListener('load', cadrer);

/* ----- Moteur ----- */
const attendre = ms => new Promise(r => setTimeout(r, ms));
const defiler = () => chat.scrollTo({ top: chat.scrollHeight, behavior: 'smooth' });
const heure = () => new Date().toLocaleTimeString('fr-FR', { hour:'2-digit', minute:'2-digit' });

function bulle(texte, type){
  const b = document.createElement('div');
  b.className = 'bulle ' + type;
  const t = document.createElement('div'); t.textContent = texte;
  const h = document.createElement('span'); h.className = 'heure'; h.textContent = heure();
  b.append(t, h); chat.append(b); defiler();
  return h;
}

async function recevoir(texte, id){
  const points = document.createElement('div');
  points.className = 'bulle recu ecrit';
  points.innerHTML = '<span></span><span></span><span></span>';
  chat.append(points); presence.textContent = 'écrit…'; defiler();
  await attendre(1200);
  if (id !== partie) return false;
  points.remove(); presence.textContent = 'en ligne';
  bulle(texte, 'recu');
  return true;
}

// Mélange les réponses pour que la bonne change de place
const melanger = l => l.map(v => [Math.random(), v]).sort((a,b) => a[0]-b[0]).map(x => x[1]);

async function jouer(i, id){
  const etape = ETAPES[i];
  if (!await recevoir(etape.message, id)) return;
  zone.replaceChildren(...melanger(etape.answers).map(rep => {
    const btn = document.createElement('button');
    btn.type = 'button'; btn.textContent = rep.text;
    btn.onclick = () => choisir(rep, i, id);
    return btn;
  }));
  verrou = false;
  // Les boutons réduisent la zone de chat : on redescend
  requestAnimationFrame(defiler);
}

async function choisir(rep, i, id){
  if (verrou || id !== partie) return;
  verrou = true;
  zone.replaceChildren();
  const h = bulle(rep.text, 'envoye');
  const coches = document.createElement('span');
  coches.className = 'coches'; coches.textContent = '✓';
  h.append(coches);
  await attendre(400); coches.textContent = '✓✓';
  await attendre(500); coches.classList.add('lu');
  await attendre(500);
  if (id !== partie) return;

  if (rep.correct){
    if (!await recevoir(ETAPES[i].successMessage, id)) return;
    await attendre(1000);
    if (i + 1 < ETAPES.length) return jouer(i + 1, id);
    await attendre(1200);
    return terminer(TEXTES.gagne, id);
  }
  if (!await recevoir(ETAPES[i].failureMessage, id)) return;
  app.classList.add('secousse');
  navigator.vibrate?.(200);
  await attendre(2800);
  terminer(TEXTES.perdu, id);
}

function terminer(texte, id){
  if (id !== partie) return;
  fin.querySelector('h2').textContent = texte.titre;
  fin.querySelector('p').textContent = texte.message;
  const gagne = texte === TEXTES.gagne;
  const bouton = fin.querySelector('button');
  bouton.textContent = gagne ? 'Continuer' : 'Recommencer';
  bouton.onclick = gagne ? () => dispatchEvent(new CustomEvent('maison:stickers')) : demarrer;
  fin.hidden = false;
  if (gagne) dispatchEvent(new CustomEvent('maison:win')); // débloque le niveau 4
}

function demarrer(){
  partie++; verrou = true;
  chat.replaceChildren(); zone.replaceChildren();
  app.classList.remove('secousse');
  fin.hidden = true; presence.textContent = 'en ligne';
  jouer(0, partie);
}
$('#menu3').onclick = () => dispatchEvent(new CustomEvent('maison:menu'));
/* ----- Vidéo d'introduction : sa dernière image est recalée sur l'illustration ----- */
const video = $('#intro3'), passer = $('#passer3'), son = $('#son3');
function finIntro() {
  if (!enIntro) return;
  enIntro = false;
  video.pause();
  scene.classList.remove('intro');
  passer.hidden = son.hidden = true;
  scene.classList.add('glisse');    // zoom doux vers le cadrage du jeu
  video.classList.add('efface');    // fondu : le téléphone de la vidéo devient celui du jeu
  cadrer();
  demarrer();
}
function lancerIntro() {
  partie++; verrou = true; enIntro = true;
  chat.replaceChildren(); zone.replaceChildren();
  fin.hidden = true; app.classList.remove('secousse');
  scene.classList.remove('glisse');
  video.classList.remove('efface');
  video.classList.add('attente');
  scene.classList.add('intro');
  passer.hidden = false; son.hidden = true;
  if (!video.getAttribute('src') || video.error) video.src = 'assets/intro3.mp4'; // chargée à l'ouverture du niveau
  video.currentTime = 0;
  video.muted = false;
  const proposer = texte => { if (enIntro) { son.textContent = texte; son.hidden = false; } };
  video.play().catch(() => {
    // son automatique refusé par le navigateur : lecture muette et bouton pour l'activer
    video.muted = true;
    proposer('Activer le son');
    video.play().catch(() => proposer('Lancer l’intro'));
  });
  cadrer();                        // cadrage en place dès la première image affichée
}
video.ontimeupdate = () => {
  if (enIntro && video.currentTime > 0.04 && video.currentTime < 5) video.classList.remove('attente');
};
video.onended = video.onerror = passer.onclick = finIntro;
son.onclick = () => { video.muted = false; video.play().catch(() => {}); son.hidden = true; };
window.Maison = {
  open: lancerIntro,
  close() { partie++; verrou = true; enIntro = false; video.pause(); scene.classList.remove('intro'); } // annule les actions en attente
};
})();
