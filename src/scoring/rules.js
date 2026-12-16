// BROUILLON du 16/12/2026 : à compléter par Fred (sources par règle, remplacer le bloc impact par des informations factuelles sans note).
// Méthode de notation GREENPATTES Scan — VERSION PROVISOIRE
// Ce fichier contient toutes les règles : grilles, seuils, référentiels par espèce,
// additifs et substances toxiques. Le moteur (engine.js) ne contient aucune valeur en dur.
// Toute modification doit être validée par le comité vétérinaire, puis la version augmentée.

export default {
  version: '0.1-provisoire',
  provisional: true,
  provisionalNotice: 'Méthode provisoire, en cours de validation par notre comité vétérinaire.',

  levels: [
    { min: 75, label: 'Excellent', color: '#00B894', tint: '#CDEFE0' },
    { min: 50, label: 'Bon', color: '#7CB342', tint: '#E6F2D6' },
    { min: 25, label: 'Médiocre', color: '#E67E22', tint: '#FBE3CC' },
    { min: 0, label: 'Mauvais', color: '#D63B3B', tint: '#F8D7D7' },
  ],

  caps: { toxic: 10, banned: 24 },

  species: {
    chien: { label: 'Chien', article: 'le chien', words: ['chien', 'chiens', 'chiot', 'dog', 'dogs', 'puppy', 'canin'], diet: 'carnivore-omnivore' },
    chat: { label: 'Chat', article: 'le chat', words: ['chat', 'chats', 'chaton', 'cat', 'cats', 'kitten', 'félin', 'felin'], diet: 'carnivore' },
    lapin: { label: 'Lapin', article: 'le lapin', words: ['lapin', 'lapins', 'rabbit', 'lapereau'], diet: 'herbivore' },
    cobaye: { label: 'Cobaye', article: 'le cobaye', words: ['cobaye', 'cochon d\'inde', 'cochons d\'inde', 'guinea pig'], diet: 'herbivore' },
    chinchilla: { label: 'Chinchilla', article: 'le chinchilla', words: ['chinchilla'], diet: 'herbivore' },
    rongeur: { label: 'Rongeur', article: 'le rongeur', words: ['rongeur', 'rongeurs', 'hamster', 'gerbille', 'rat', 'souris', 'octodon', 'rodent'], diet: 'omnivore' },
    furet: { label: 'Furet', article: 'le furet', words: ['furet', 'ferret'], diet: 'carnivore' },
    oiseau: { label: 'Oiseau', article: 'l\'oiseau', words: ['oiseau', 'oiseaux', 'perruche', 'perroquet', 'canari', 'poule', 'poules', 'bird', 'parrot', 'volière', 'voliere', 'basse-cour'], diet: 'granivore' },
    poisson: { label: 'Poisson', article: 'le poisson', words: ['poisson rouge', 'poissons', 'aquarium', 'bassin', 'koï', 'koi', 'fish', 'tropicaux'], diet: 'omnivore' },
    reptile: { label: 'Reptile', article: 'le reptile', words: ['reptile', 'reptiles', 'tortue', 'tortues', 'lézard', 'lezard', 'serpent', 'gecko', 'pogona', 'terrarium'], diet: 'variable' },
    cheval: { label: 'Cheval', article: 'le cheval', words: ['cheval', 'chevaux', 'poney', 'équin', 'equin', 'horse'], diet: 'herbivore' },
  },

  // Référentiels nutritionnels en % de matière sèche (MS) : [minimum, idéal bas, idéal haut, maximum]
  // Valeurs provisoires inspirées des recommandations FEDIAF (chien, chat) et de la littérature NAC.
  nutrition: {
    chien: { protein: [18, 24, 36, 50], fat: [5.5, 10, 20, 30], fiber: [0, 1.5, 5, 10], ash: [0, 4, 9, 12] },
    chat: { protein: [25, 32, 50, 65], fat: [9, 12, 25, 35], fiber: [0, 0.5, 4, 8], ash: [0, 4, 9, 12], carbsMax: 30 },
    lapin: { protein: [10, 12, 16, 20], fat: [1, 2, 5, 7], fiber: [14, 18, 25, 35] },
    cobaye: { protein: [12, 14, 20, 24], fat: [1, 2, 5, 7], fiber: [12, 16, 25, 35] },
    chinchilla: { protein: [12, 14, 18, 22], fat: [1, 2, 4, 6], fiber: [15, 18, 30, 35] },
    rongeur: { protein: [12, 14, 20, 26], fat: [2, 4, 8, 12], fiber: [5, 8, 15, 20] },
    furet: { protein: [30, 35, 45, 60], fat: [12, 15, 30, 40], fiber: [0, 0.5, 3, 5] },
    oiseau: { protein: [10, 12, 18, 24], fat: [2, 4, 10, 25] },
    poisson: { protein: [25, 30, 50, 60], fat: [3, 5, 12, 20] },
    reptile: { protein: [12, 15, 40, 55], fat: [2, 3, 12, 20] },
    cheval: { protein: [6, 8, 14, 18], fat: [1, 2, 6, 10], fiber: [10, 15, 30, 40] },
  },

  families: {
    alimentation: {
      label: 'Alimentation',
      criteria: [
        { id: 'nutrition', label: 'Qualité nutritionnelle', max: 50 },
        { id: 'composition', label: 'Composition', max: 30 },
        { id: 'additifs', label: 'Additifs', max: 20 },
      ],
    },
    friandises: {
      label: 'Friandises',
      criteria: [
        { id: 'composition', label: 'Composition', max: 45 },
        { id: 'sucresSel', label: 'Sucres, sel, graisses', max: 35 },
        { id: 'additifs', label: 'Additifs', max: 20 },
      ],
    },
    soins: {
      label: 'Soins et hygiène',
      criteria: [
        { id: 'risques', label: 'Ingrédients à risque', max: 60 },
        { id: 'adaptation', label: 'Adaptation à l\'espèce', max: 20 },
        { id: 'transparence', label: 'Transparence de l\'étiquette', max: 20 },
      ],
    },
    litieres: {
      label: 'Litières',
      criteria: [
        { id: 'respiratoire', label: 'Santé respiratoire', max: 40 },
        { id: 'adaptation', label: 'Adaptation à l\'espèce', max: 40 },
        { id: 'transparence', label: 'Transparence', max: 20 },
      ],
    },
    jouets: {
      label: 'Jouets et accessoires',
      criteria: [
        { id: 'materiaux', label: 'Matériaux', max: 50 },
        { id: 'physiques', label: 'Risques physiques', max: 30 },
        { id: 'transparence', label: 'Transparence', max: 20 },
      ],
    },
  },

  familyWords: {
    friandises: ['friandise', 'friandises', 'treat', 'treats', 'snack', 'snacks', 'bâtonnet', 'batonnet', 'biscuit', 'os à mâcher', 'à mâcher', 'récompense', 'stick'],
    soins: ['shampoing', 'shampooing', 'shampoo', 'lotion', 'spray', 'soin', 'soins', 'dentifrice', 'oreilles', 'yeux', 'pelage', 'répulsif', 'repulsif', 'anti-puces', 'antiparasitaire', 'collier', 'pipette', 'baume', 'nettoyant'],
    litieres: ['litière', 'litiere', 'litter', 'substrat', 'copeaux', 'paillage', 'granulés de bois', 'sable'],
    jouets: ['jouet', 'jouets', 'toy', 'toys', 'balle', 'peluche', 'griffoir', 'corde', 'arbre à chat', 'gamelle', 'laisse', 'harnais', 'panier', 'coussin', 'accessoire'],
  },

  medicineWords: ['médicament vétérinaire', 'medicament veterinaire', 'amm n°', 'amm no', 'autorisation de mise sur le marché', 'veterinary medicine', 'sur ordonnance', 'fr/v/'],

  // Ingrédients en tête adaptés selon le régime
  firstIngredientGood: {
    carnivore: ['viande', 'poulet', 'boeuf', 'bœuf', 'dinde', 'canard', 'agneau', 'porc', 'lapin', 'saumon', 'poisson', 'thon', 'truite', 'hareng', 'sardine', 'cerf', 'gibier', 'caille', 'oie', 'insecte', 'insectes', 'volaille', 'chair'],
    'carnivore-omnivore': ['viande', 'poulet', 'boeuf', 'bœuf', 'dinde', 'canard', 'agneau', 'porc', 'lapin', 'saumon', 'poisson', 'thon', 'truite', 'hareng', 'cerf', 'gibier', 'insecte', 'insectes', 'volaille', 'chair'],
    herbivore: ['foin', 'fléole', 'fleole', 'luzerne', 'herbe', 'herbes', 'graminées', 'graminees', 'fibres de fléole', 'prairie'],
    omnivore: [],
    granivore: [],
    variable: [],
  },

  vagueIngredients: ['viandes et sous-produits animaux', 'sous-produits animaux', 'sous-produits d\'origine animale', 'sous-produits d\'origine végétale', 'céréales', 'cereales', 'extraits de protéines végétales', 'substances minérales', 'légumes', 'poissons et sous-produits de poissons', 'huiles et graisses', 'produits de boulangerie', 'sucres'],

  addedSugars: ['sucre', 'sucres', 'glucose', 'sirop', 'caramel', 'mélasse', 'melasse', 'dextrose', 'fructose', 'saccharose', 'miel', 'sorbitol', 'pulpe de betterave sucrée'],
  saltWords: ['sel', 'chlorure de sodium', 'salt'],
  seedMixWords: ['mélange de graines', 'graines de tournesol', 'tournesol', 'arachide', 'cacahuète', 'maïs soufflé', 'flocons'],
  extrudedWords: ['extrudé', 'extrude', 'granulés complets', 'pellets', 'monocomposant'],
  hayWords: ['foin', 'fléole', 'fleole'],
  vitaminCWords: ['vitamine c', 'acide ascorbique', 'ascorbyl', 'e300', 'e301', 'e304'],
  taurineWords: ['taurine'],

  // Additifs : niveau de risque provisoire (code E en minuscules)
  additives: {
    high: { e320: 'BHA', e321: 'BHT', e324: 'Éthoxyquine', e102: 'Tartrazine', e110: 'Jaune orangé S', e122: 'Azorubine', e124: 'Ponceau 4R', e129: 'Rouge allura', e150d: 'Caramel au sulfite d\'ammonium', e171: 'Dioxyde de titane' },
    mid: { e200: 'Acide sorbique', e202: 'Sorbate de potassium', e210: 'Acide benzoïque', e211: 'Benzoate de sodium', e250: 'Nitrite de sodium', e310: 'Gallate de propyle', e407: 'Carraghénanes', e1520: 'Propylène glycol', e621: 'Glutamate monosodique', e150a: 'Caramel ordinaire', e133: 'Bleu brillant' },
    low: { e306: 'Tocophérols', e307: 'Alpha-tocophérol', e300: 'Acide ascorbique', e330: 'Acide citrique', e392: 'Extraits de romarin', e412: 'Gomme guar', e440: 'Pectines', e170: 'Carbonate de calcium' },
    bannedEU: { e171: 'Dioxyde de titane (retiré de la liste des additifs autorisés)' },
    textAliases: { 'bha': 'e320', 'bht': 'e321', 'éthoxyquine': 'e324', 'ethoxyquine': 'e324', 'ethoxyquin': 'e324', 'dioxyde de titane': 'e171', 'propylène glycol': 'e1520', 'sorbate de potassium': 'e202', 'carraghénane': 'e407', 'carraghénanes': 'e407', 'glutamate': 'e621' },
    penalty: { high: 8, mid: 4, low: 0 },
  },

  // Substances toxiques par espèce (liste provisoire, à valider et sourcer par le comité)
  toxics: {
    chat: [
      { words: ['perméthrine', 'permethrine', 'permethrin'], label: 'de la perméthrine' },
      { words: ['arbre à thé', 'arbre a the', 'tea tree', 'melaleuca'], label: 'de l\'huile essentielle d\'arbre à thé' },
      { words: ['paracétamol', 'paracetamol'], label: 'du paracétamol' },
      { words: ['eucalyptus', 'huile essentielle de menthe', 'huile essentielle de cannelle', 'huile essentielle d\'agrumes'], label: 'une huile essentielle toxique pour le chat' },
      { words: ['xylitol'], label: 'du xylitol' },
    ],
    chien: [
      { words: ['xylitol', 'e967'], label: 'du xylitol' },
      { words: ['chocolat', 'cacao', 'théobromine', 'theobromine'], label: 'du chocolat ou du cacao' },
      { words: ['raisin', 'raisins secs'], label: 'du raisin' },
      { words: ['oignon', 'oignons'], label: 'de l\'oignon' },
      { words: ['noix de macadamia', 'macadamia'], label: 'de la noix de macadamia' },
    ],
    lapin: [
      { words: ['chocolat', 'cacao'], label: 'du chocolat' },
      { words: ['avocat'], label: 'de l\'avocat' },
    ],
    cobaye: [{ words: ['chocolat', 'cacao'], label: 'du chocolat' }, { words: ['avocat'], label: 'de l\'avocat' }],
    chinchilla: [{ words: ['chocolat', 'cacao'], label: 'du chocolat' }],
    rongeur: [{ words: ['chocolat', 'cacao'], label: 'du chocolat' }, { words: ['avocat'], label: 'de l\'avocat' }],
    furet: [{ words: ['xylitol'], label: 'du xylitol' }, { words: ['chocolat', 'cacao'], label: 'du chocolat' }],
    oiseau: [{ words: ['avocat'], label: 'de l\'avocat' }, { words: ['chocolat', 'cacao'], label: 'du chocolat' }, { words: ['xylitol'], label: 'du xylitol' }],
    poisson: [{ words: ['sulfate de cuivre'], label: 'du sulfate de cuivre' }],
    reptile: [{ words: ['perméthrine', 'permethrine'], label: 'de la perméthrine' }],
    cheval: [{ words: ['monensin', 'monensine', 'lasalocide', 'salinomycine'], label: 'un anticoccidien ionophore' }],
  },

  // Soins et hygiène
  careRisks: [
    { words: ['méthylisothiazolinone', 'methylisothiazolinone', 'methylchloroisothiazolinone'], label: 'Isothiazolinones', penalty: 20, d: 'Conservateurs très allergisants.' },
    { words: ['formaldéhyde', 'formaldehyde', 'dmdm hydantoin', 'bronopol', 'quaternium-15'], label: 'Libérateurs de formaldéhyde', penalty: 20, d: 'Conservateurs irritants et controversés.' },
    { words: ['parfum', 'fragrance', 'parfumé', 'parfume'], label: 'Parfum ajouté', penalty: 10, d: 'Allergène possible, non indispensable.' },
    { words: ['sodium lauryl sulfate', 'laurylsulfate', 'sls'], label: 'Laurylsulfate de sodium', penalty: 8, d: 'Tensioactif agressif pour la peau.' },
    { words: ['paraben', 'parabène', 'parabene'], label: 'Parabènes', penalty: 6, d: 'Conservateurs controversés.' },
    { words: ['huile essentielle', 'huiles essentielles'], label: 'Huiles essentielles', penalty: 8, d: 'À manier avec prudence chez l\'animal.' },
    { words: ['alcohol denat', 'alcool dénaturé', 'alcool denature'], label: 'Alcool dénaturé', penalty: 5, d: 'Peut dessécher la peau.' },
    { words: ['colorant', 'ci 1', 'ci 4'], label: 'Colorants', penalty: 4, d: 'Sans intérêt pour l\'animal.' },
  ],
  biocideWords: ['biocide', 'insecticide', 'tp18', 'tp19', 'répulsif', 'repulsif'],

  // Litières
  litter: {
    perfume: ['parfum', 'parfumée', 'parfumee', 'lavande', 'senteur', 'odeur fraîche', 'fragrance'],
    dustFree: ['sans poussière', 'sans poussiere', 'dépoussiéré', 'depoussiere', '99 % sans poussière', 'dust free', 'faible teneur en poussière'],
    clumping: ['agglomérante', 'agglomerante', 'agglomérant', 'clumping', 'bentonite'],
    softwood: ['pin', 'cèdre', 'cedre', 'résineux', 'resineux', 'sapin'],
    materials: ['bentonite', 'silice', 'chanvre', 'lin', 'maïs', 'bois', 'papier', 'paille', 'tofu', 'blé', 'coco', 'argile', 'sépiolite'],
    smallAnimals: ['lapin', 'cobaye', 'chinchilla', 'rongeur', 'furet'],
  },

  // Jouets et accessoires
  toys: {
    badMaterials: [{ words: ['pvc', 'vinyle'], label: 'PVC', penalty: 15 }, { words: ['phtalate', 'phthalate'], label: 'Phtalates', penalty: 20 }, { words: ['bisphénol', 'bisphenol', 'bpa'], label: 'Bisphénol', penalty: 20 }],
    freeClaims: ['sans phtalate', 'sans bpa', 'sans bisphénol', 'bpa free', 'phthalate free', 'non toxique'],
    materials: ['caoutchouc naturel', 'coton', 'bois', 'chanvre', 'jute', 'sisal', 'laine', 'feutre', 'tpr', 'nylon', 'silicone', 'acier inoxydable', 'inox', 'bambou', 'polyester', 'caoutchouc'],
    physicalRisks: [{ words: ['ficelle', 'fil', 'plume', 'plumes', 'élastique', 'grelot', 'clochette'], label: 'Petites pièces ou fils', penalty: 10, d: 'Risque d\'ingestion, surveillez le jeu.' }],
  },

  // Badge Impact planète : points sur 10
  impact: {
    grades: [{ min: 8, g: 'A' }, { min: 6, g: 'B' }, { min: 4, g: 'C' }, { min: 2, g: 'D' }, { min: 0, g: 'E' }],
    packagingGood: ['recyclable', 'recyclé', 'recycle', 'recharge', 'vrac', 'carton', 'papier', 'compostable', 'kraft'],
    packagingBad: ['plastique non recyclable', 'multicouche', 'non recyclable'],
    labels: ['en:organic', 'en:eu-organic', 'fr:ab-agriculture-biologique', 'en:ecocert', 'en:fsc', 'en:pefc', 'en:nature-et-progres', 'en:demeter'],
    labelWords: ['bio', 'biologique', 'ecocert', 'fsc', 'agriculture biologique', 'demeter', 'nature et progrès'],
    renewable: ['chanvre', 'bois', 'bambou', 'coton', 'jute', 'lin', 'papier', 'maïs', 'caoutchouc naturel', 'paille'],
    lowImpactIngredients: ['insecte', 'insectes', 'coproduit', 'co-produit', 'pois', 'lentille', 'féverole', 'algue', 'algues'],
    euCountries: ['france', 'belgique', 'allemagne', 'espagne', 'italie', 'portugal', 'pays-bas', 'autriche', 'irlande', 'danemark', 'suède', 'finlande', 'pologne', 'république tchèque', 'luxembourg', 'grèce', 'hongrie', 'roumanie', 'bulgarie', 'croatie', 'slovénie', 'slovaquie', 'estonie', 'lettonie', 'lituanie', 'malte', 'chypre', 'european union', 'union européenne'],
  },
};
