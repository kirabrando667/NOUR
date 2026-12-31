// correctAnswer : position de la bonne réponse (0 = A, 1 = B, 2 = C, 3 = D)
// comments : réplique de l'animateur pour chaque réponse, dans le même ordre.
//            "" = réplique standard ci-dessous.
const REPLIQUE_BONNE = "Excellent Nour ! Bravo ! On continue !";
const REPLIQUE_MAUVAISE = "Ohhh Nour... Quelle déception !";

const questions = [
  { question: "Kissemouh le chat te3 Anis ?",
    answers: ["Poopy", "Koky", "Michou", "Ryuk"], correctAnswer: 3,
    comments: ["hmm, Koun njou nchoufou 9ader", "Ehhh koky yek", "haw Michou nour ? Michou ?",
      "biensur Ajmal gat f l’algerie (mor poopy bsh matgouloulehch beli goultha)"] },
  { question: "Meriem l’ex te3 Anis ?",
    answers: ["Oui", "Non", "Jamais de la vie", "La réponse D"], correctAnswer: 2,
    comments: ["tsema matene3lich chitan walou ?", "hmm un simple non ne suffit pas", "et même après la mort", "HAHA BLAGUE CHEBA YEK"] },
  { question: "Chkoun li ma selemch 3la Nour nhar le picnic ?",
    answers: ["Hanane l’ex te3 Adem", "Parano", "Anis", "Les batard li kanou f bhar"], correctAnswer: 0,
    comments: ["testahel (haw matselemch 3la amina blk, HAW NOUR ? (Amina rani nza3a9 3labalek chakayen))",
      "logique vu que MA3REDNAHACH HH", "Hmmm, 3leh kheyerti had la réponse Précisément ?", "yakhi zoophile yakhi (HAW HAW HAW)"] },
  { question: "Cha houwa le nom de famille te3 les personnages principaux te3 « Supernatural » ?",
    answers: ["Les Winchester", "Les Morgan", "Touati", "Les Messri te3 Misserghin"], correctAnswer: 0,
    comments: ["ta3arfihoum sema +1 (même si ta3arfihoum ghir m TikTok)", "la hedek dexter mech kifkif Rahoum mkhaltinlek lakhyout",
      "Wee Dean w Sam Touati hhh", "Ha 3tini numéro ta3eh nredleh ha9 Parking"] },
  { question: "أكمل الفراغ « الطحين في ......»",
    answers: ["السحين", "الكمين", "الرزين", "إلياس"], correctAnswer: 0,
    comments: ["wlh la 3ndek hadra bizarre (wela bizarrement chewa jsp)", "hhh", "kayna", "chwiya w nahsebha bonne reponse"] },
  { question: "Chkoun la plus belle de ces 4 femmes ?",
    answers: ["Lana Del Rey", "Nour El Houda Touati", "Binome te3 Nour El Houda Touati", "Gigi Hadid"], correctAnswer: 1,
    comments: ["Bravo, C’est une ancienne bonne réponse, mais qui reste donc une mauvaise réponse", "Say matehlalekch bzf",
      "HHHHHHHHHHHHHHHHHH", "nah kayen ma ahir juste en face de moi"] },
  { question: "La piece li 3tahalek anis mazalha 3andek ?",
    answers: ["Oui biensur", "Non twedretli", "Klitha (hsebtha chocolat)", "Ta3ech piece ?"], correctAnswer: 0,
    comments: ["Ha lhadra li ta3jebni", "ok…", "heuuu… ok w… cava mamoutich ?", "ta3ech piece yek ?"] }
];
