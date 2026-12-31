/* ===== QUESTIONS DU NIVEAU 3 ===== */
const ETAPES = [
  {
    "message": "Opel chhal nba3et ? ( en sachant que marahich démarrer w fiha les fossettes)",
    "answers": [
      {
        "text": "150",
        "correct": false
      },
      {
        "text": "155",
        "correct": false
      },
      {
        "text": "160",
        "correct": false
      },
      {
        "text": "Matba3etch",
        "correct": true
      }
    ],
    "successMessage": "logique prsq ana nediha ndirha f musée",
    "failureMessage": "bezaaaf"
  },
  {
    "message": "Chhal telebsi f i9oujiren",
    "answers": [
      {
        "text": "40",
        "correct": false
      },
      {
        "text": "45",
        "correct": false
      },
      {
        "text": "36 (thamekhalefth)",
        "correct": true
      },
      {
        "text": "31 (wahren hh)",
        "correct": false
      }
    ],
    "successMessage": "Hmmmm, mlih mlih",
    "failureMessage": "chekla chwiya dommage"
  },
  {
    "message": "Haga Lmahr te3ek chhal",
    "answers": [
      {
        "text": "Habba tmer w kas hlib (w ramadan karim hh)",
        "correct": false
      },
      {
        "text": "1000DA",
        "correct": false
      },
      {
        "text": "manette en diamant (Vrai mechi khsara fik)",
        "correct": true
      },
      {
        "text": "9ar3a bouglez",
        "correct": false
      }
    ],
    "successMessage": "Heda maken raki sure ?",
    "failureMessage": "adi zidi tal3i matahachmich"
  },
  {
    "message": "Win chefti GTA 6",
    "answers": [
      {
        "text": "L3abteh",
        "correct": false
      },
      {
        "text": "Tfarejt lets play f YouTube",
        "correct": false
      },
      {
        "text": "Tferejt les streams f twitch",
        "correct": false
      },
      {
        "text": "Tfarejt les clips te3 les streams te3 twitch bsh f tiktok",
        "correct": true
      }
    ],
    "successMessage": "Bizarre mais ok",
    "failureMessage": "3leh raki techekli ?"
  },
  {
    "message": "Hedik « wah nour wah » te3i",
    "answers": [
      {
        "text": "Wah t3alemtha menek",
        "correct": false
      },
      {
        "text": "LA TE3I ROH CHOUF NTA CHKOUN 3ALMETHALEK",
        "correct": true
      },
      {
        "text": "La meme ana ngoulha men bekri",
        "correct": false
      },
      {
        "text": "Li ta3ek te3i",
        "correct": false
      }
    ],
    "successMessage": "Chkoun baghi y3alemhali hambouk",
    "failureMessage": "raki tmechili"
  },
  {
    "message": "Aya w mor ma 3refti beli meriem l’ex te3 youcef mazalki tgouli l’ex te3i",
    "answers": [
      {
        "text": "La say desole manzidch nchek fik",
        "correct": false
      },
      {
        "text": "Makanch 3labali",
        "correct": false
      },
      {
        "text": "Smahli ya general ya 9ahir al tananin ya mourawid al oussoud ya 9ahir al mamalik",
        "correct": true
      },
      {
        "text": "La hiya broha cha khasha deja matchoufch fik",
        "correct": false
      }
    ],
    "successMessage": "Aya say ghir min jiti nti raki msamha",
    "failureMessage": "aya dcr"
  },
  {
    "message": "Nour le rêve ta3ek chahouwa",
    "answers": [
      {
        "text": "Nhal association te3 ro9iya char3iya",
        "correct": false
      },
      {
        "text": "Nhal patisserie",
        "correct": false
      },
      {
        "text": "Anis yerseli video te3 « NYA ICHI NI SAN NYA ARIGATOOO »",
        "correct": true
      },
      {
        "text": "Netla9a b ilyes f trig w noun b partner",
        "correct": false
      }
    ],
    "successMessage": "matahsich yetha9e9 kach nhar",
    "failureMessage": "nchlh ya rebi"
  },
  {
    "message": "Za3ma koun anis ygoulek t’es une princesse (li hiya kayna menha za3ma ) cha trepondi",
    "answers": [
      {
        "text": "Merci mon coeur",
        "correct": false
      },
      {
        "text": "Merci nta teni un prince",
        "correct": false
      },
      {
        "text": "Merci mon coeur nta teni un roi",
        "correct": false
      },
      {
        "text": "Merci mon coeur merci ntaya TENI UNE PRINCESSE",
        "correct": true
      }
    ],
    "successMessage": "La zedti chefti compliment men 3andi (3jbtni ghir hedik mon coeur)",
    "failureMessage": "la nti mechi nour redouli nour te3 bsh"
  }
];

const TEXTES = {
  perdu:  { titre: "Conversation terminée", message: "Aouchiche Adaptateur s'est débranché de la discussion. 🔌💔" },
  gagne:  { titre: "Niveau 3 réussi 🎉", message: "La conversation est sauvée. Bonne année !" }
};
