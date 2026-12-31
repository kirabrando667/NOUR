/* Niveau 1 : le quiz « من سيربح الشعر » */
(() => {
const hote = document.getElementById('level1');
const racine = hote.attachShadow({ mode: 'open' });
racine.append(document.getElementById('tpl1').content);
const $ = id => racine.getElementById(id);
const DOSSIER = "assets/level1/animateur/";
const POSES = { neutre: 3, heureux: 4, decu: 3 };

// Toutes les images sont chargées et décodées dès l'ouverture du site
const IMAGES = ["assets/level1/decor.webp", "assets/level1/animateur.webp"];
for (const [nom, n] of Object.entries(POSES))
  for (let i = 1; i <= n; i++) IMAGES.push(`${DOSSIER}${nom}-${i}.webp`);
const gardees = IMAGES.map(src => Object.assign(new Image(), { src })); // conservées en mémoire
const pretes = Promise.all(gardees.map(img => img.decode().catch(() => {})));

// Un seul son à la fois ; un fichier absent ne provoque aucune erreur
const sons = {};
["question", "reveal", "answer", "correct", "wrong", "transition", "victory", "defeat"]
  .forEach(n => sons[n] = new Audio(`assets/level1/sounds/${n}.mp3`));
let sonActif = true, sonEnCours = null;
function jouer(nom) {
  if (sonEnCours) sonEnCours.pause();
  if (!sonActif) return;
  sonEnCours = sons[nom];
  sonEnCours.currentTime = 0;
  sonEnCours.play()?.catch(() => {});
}
function basculerSon() {
  sonActif = !sonActif;
  if (!sonActif && sonEnCours) sonEnCours.pause();
  $("son").textContent = `Sons : ${sonActif ? "oui" : "non"}`;
  $("son").setAttribute("aria-pressed", sonActif);
}

let index = 0, verrou = true, minuteurs = [], animation;
const plusTard = (fn, ms) => minuteurs.push(setTimeout(fn, ms));
function arreterTout() {
  minuteurs.forEach(clearTimeout);
  minuteurs = [];
  clearInterval(animation);
}

// Fait défiler les poses d'une expression
function expression(nom, boucle = true) {
  clearInterval(animation);
  let i = 0;
  const image = () => $("host").src = `${DOSSIER}${nom}-${i % POSES[nom] + 1}.webp`;
  image();
  animation = setInterval(() => {
    i++;
    image();
    if (!boucle && i === POSES[nom] - 1) clearInterval(animation);
  }, nom === "neutre" ? 1400 : 450);
}
const dire = texte => $("message").textContent = texte;

function afficherCarte(ecran, titre, texte, bouton) {
  $("stage").dataset.screen = ecran;
  $("titre").textContent = titre;
  $("texte").textContent = texte;
  $("action").textContent = bouton;
  $("action").disabled = false;
}
function afficherAccueil() {
  afficherCarte("accueil", "من سيربح الشعر", "Aujourd’hui, notre candidate est Nour !", "COMMENCER");
}

function demarrerPartie() {
  arreterTout();
  index = 0;
  verrou = true;
  $("action").disabled = true;
  $("confettis").innerHTML = "";
  $("reponses").innerHTML = "";
  $("question").textContent = "";
  $("score").textContent = "";
  $("stage").dataset.screen = "intro";
  expression("neutre");
  dire("Bonsoir et bienvenue, Nour ! Une seule erreur et c’est fini. Prête ?");
  jouer("transition");
  plusTard(afficherQuestion, 4500);
}

function afficherQuestion() {
  verrou = true;
  $("stage").dataset.screen = "jeu";
  $("score").textContent = `Question ${index + 1} / ${questions.length}`;
  dire("");
  expression("neutre");
  $("reponses").innerHTML = "";
  const titre = $("question");
  titre.textContent = questions[index].question;
  titre.classList.remove("entre");
  void titre.offsetWidth; // relance l'animation
  titre.classList.add("entre");
  jouer("question");
  plusTard(afficherReponses, 700);
}

function afficherReponses() {
  questions[index].answers.forEach((texte, i) => plusTard(() => {
    const b = document.createElement("button");
    b.className = "reponse";
    b.disabled = true;
    const lettre = document.createElement("b");
    lettre.textContent = "ABCD"[i];
    const libelle = document.createElement("span");
    libelle.dir = "auto";
    libelle.textContent = texte;
    b.append(lettre, libelle);
    b.onclick = () => verifierReponse(i, b);
    $("reponses").append(b);
    jouer("reveal");
    if (i === 3) {
      verrou = false;
      [...$("reponses").children].forEach(x => x.disabled = false);
    }
  }, i * 350));
}

function verifierReponse(i, bouton) {
  if (verrou) return;
  verrou = true;
  [...$("reponses").children].forEach(x => x.disabled = true);
  bouton.classList.add("choisie");
  jouer("answer");
  plusTard(() => i === questions[index].correctAnswer ? bonneReponse(bouton, i) : mauvaiseReponse(bouton, i), 800);
}

// Laisse le temps de lire : plus la réplique est longue, plus elle reste
const dureeLecture = texte => Math.min(8000, Math.max(3000, 1500 + texte.length * 60));

function bonneReponse(bouton, i) {
  const replique = questions[index].comments?.[i] || REPLIQUE_BONNE;
  bouton.classList.add("juste");
  jouer("correct");
  expression("heureux");
  dire(replique);
  plusTard(questionSuivante, dureeLecture(replique));
}

function mauvaiseReponse(bouton, i) {
  const replique = questions[index].comments?.[i] || REPLIQUE_MAUVAISE;
  bouton.classList.add("faux");
  jouer("wrong");
  expression("decu", false);
  dire(replique);
  plusTard(afficherDefaite, dureeLecture(replique));
}

function questionSuivante() {
  index++;
  if (index >= questions.length) return afficherVictoire();
  dire("");
  expression("neutre");
  jouer("transition");
  plusTard(afficherQuestion, 500);
}

function afficherVictoire() {
  expression("heureux");
  dire("");
  jouer("victory");
  afficherCarte("victoire", "BRAVO NOUR ! TU AS REMPORTÉ LE JEU !", "Un sans-faute sur tout le plateau.", "CONTINUER");
  dispatchEvent(new CustomEvent("quiz:win")); // débloque le niveau 2
  for (let i = 0; i < 70; i++) {
    const c = document.createElement("i");
    c.style.cssText = `left:${Math.random() * 100}%;background:hsl(${Math.random() * 360} 90% 62%);animation-delay:${Math.random() * 2}s`;
    $("confettis").append(c);
  }
}

function afficherDefaite() {
  jouer("defeat");
  dire("");
  afficherCarte("defaite", "PARTIE TERMINÉE", "Ohhh Nour... il n’y a pas de deuxième chance !", "RECOMMENCER");
}

function recommencer() { demarrerPartie(); }

// iPhone / Android : autorise les sons dès le premier toucher
let sonsDebloques = false;
function debloquerSons() {
  if (sonsDebloques) return;
  sonsDebloques = true;
  Object.entries(sons).forEach(([nom, s]) => {
    if (nom === "transition") return; // joué directement par ce toucher
    s.muted = true;
    s.play()?.then(() => { s.pause(); s.currentTime = 0; s.muted = false; })
             .catch(() => { s.muted = false; });
  });
}

$("action").onclick = () => {
  const ecran = $("stage").dataset.screen;
  if (ecran === "victoire") return dispatchEvent(new CustomEvent("quiz:stickers"));
  debloquerSons();
  ecran === "accueil" ? demarrerPartie() : recommencer();
};
$("son").onclick = basculerSon;
$("menu1").onclick = () => dispatchEvent(new CustomEvent("quiz:menu"));

// remet le plateau à son état de départ
function fermer() {
  arreterTout();
  verrou = true;
  if (sonEnCours) sonEnCours.pause();
  $("confettis").innerHTML = $("reponses").innerHTML = "";
  $("question").textContent = $("score").textContent = $("message").textContent = "";
  $("host").src = "assets/level1/animateur.webp";
}
window.Quiz = {
  open() {
    fermer();
    afficherAccueil();
    // le plateau n'apparaît qu'une fois complet (au plus 8 s d'attente)
    const stage = $("stage");
    stage.classList.add("charge");
    Promise.race([pretes, new Promise(ok => setTimeout(ok, 8000))])
      .then(() => stage.classList.remove("charge"));
  },
  close: fermer
};
})();
