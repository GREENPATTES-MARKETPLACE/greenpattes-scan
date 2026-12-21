// Méthode de notation GREENPATTES Scan — version 1.0-provisoire (16 décembre 2026)
//
// Ce fichier contient TOUTES les valeurs de la méthode : niveaux, plafonds, grilles,
// référentiels par espèce, additifs, substances toxiques, mots-clés et sources.
// Le moteur (engine.js) n'a aucune valeur en dur : il applique ce fichier.
//
// Principes (docs/cadre-juridique.md) :
// - chaque règle qui fait baisser une note cite sa source (champ `source`, clé de `sources`) ;
// - formulations factuelles et mesurées ; aucune notation environnementale ;
// - mêmes règles pour tous les produits, y compris ceux vendus sur GREENPATTES ;
// - méthode publique, versionnée, provisoire ; elle ne remplace pas l'avis d'un vétérinaire.
// Toute modification d'une valeur doit augmenter `version` et être notée dans `changelog`.

// Extraits de raisin (arôme, polyphénols), à distinguer du fruit
const EXTRAITS_RAISIN = ['extrait de raisin', 'extraits de raisin', 'extrait sec de raisin', 'extraits de thé vert et de raisin', 'extrait de thé vert et de raisin', 'extraits de raisin et de thé vert', 'grape extract', 'dry grape extract', 'green tea and grape extract'];

export const sources = {
  fediaf: { court: 'FEDIAF (2021, 2024)',
    titre: 'FEDIAF, Nutritional Guidelines for Complete and Complementary Pet Food for Cats and Dogs (2021, mise à jour 2024)',
    url: 'https://europeanpetfood.org/self-regulation/nutritional-guidelines/',
  },
  nrc2006: { court: 'NRC (2006)', titre: 'National Research Council, Nutrient Requirements of Dogs and Cats (National Academies Press, 2006)', url: 'https://nap.nationalacademies.org/catalog/10668' },
  nrc1995: { court: 'NRC (1995)', titre: 'National Research Council, Nutrient Requirements of Laboratory Animals, 4e éd. (1995) — besoins nutritionnels des rongeurs et du cobaye', url: 'https://nap.nationalacademies.org/catalog/4758' },
  nrc2007: { court: 'NRC (2007)', titre: 'National Research Council, Nutrient Requirements of Horses, 6e éd. (2007)', url: 'https://nap.nationalacademies.org/catalog/11653' },
  lapinNutrition: { court: 'De Blas et Wiseman, Nutrition of the Rabbit (2010)', titre: 'De Blas C., Wiseman J. (dir.), Nutrition of the Rabbit, 2e éd. (CABI, 2010)', url: 'https://www.cabidigitallibrary.org/doi/book/10.1079/9781845936693.0000' },
  prebble2014: { court: 'Prebble et Meredith (2014)', titre: 'Prebble J.L., Meredith A.L., « Food and water intake and selective feeding in rabbits on four feeding regimes », J. Anim. Physiol. Anim. Nutr. 98 (2014) 991-1000', url: 'https://doi.org/10.1111/jpn.12163' },
  furet: { court: 'Fox et Marini, Biology and Diseases of the Ferret (2014)', titre: 'Fox J.G., Marini R.P. (dir.), Biology and Diseases of the Ferret, 3e éd. (Wiley, 2014) — le furet est un carnivore strict', url: 'https://onlinelibrary.wiley.com/doi/book/10.1002/9781118782699' },
  reptiles: { court: 'Mader, Reptile Medicine and Surgery (2006)', titre: 'Mader D.R. (dir.), Reptile Medicine and Surgery, 2e éd. (Saunders Elsevier, 2006) — besoins alimentaires selon le régime de l\'espèce', url: 'https://www.sciencedirect.com/book/9780721693279/reptile-medicine-and-surgery' },
  koutsos2001: { court: 'Koutsos et al. (2001)', titre: 'Koutsos E.A., Matson K.D., Klasing K.C., « Nutrition of birds in the order Psittaciformes: a review », J. Avian Med. Surg. 15 (2001) 257-275', url: 'https://doi.org/10.1647/1082-6742(2001)015[0257:NOBITO]2.0.CO;2' },
  reg767: { court: 'Règlement (CE) n° 767/2009', titre: 'Règlement (CE) n° 767/2009 concernant la mise sur le marché et l\'utilisation des aliments pour animaux (étiquetage, désignation par catégories)', url: 'https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:32009R0767' },
  reg1831: { court: 'Règlement (CE) n° 1831/2003', titre: 'Règlement (CE) n° 1831/2003 relatif aux additifs destinés à l\'alimentation des animaux, et Registre de l\'Union des additifs autorisés', url: 'https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:32003R1831' },
  ethoxyquine: { court: 'Règlement d\'exécution (UE) 2017/962', titre: 'Règlement d\'exécution (UE) 2017/962 suspendant l\'autorisation de l\'éthoxyquine comme additif pour l\'alimentation de toutes les espèces animales', url: 'https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:32017R0962' },
  efsaBha: { court: 'EFSA (2011)', titre: 'EFSA, avis scientifique sur la réévaluation de l\'hydroxyanisole butylé (BHA, E 320) comme additif alimentaire (2011)', url: 'https://www.efsa.europa.eu/fr/efsajournal/pub/2392' },
  efsaBht: { court: 'EFSA (2012)', titre: 'EFSA, avis scientifique sur la réévaluation de l\'hydroxytoluène butylé (BHT, E 321) comme additif alimentaire (2012)', url: 'https://www.efsa.europa.eu/fr/efsajournal/pub/2588' },
  efsaTio2: { court: 'EFSA (2021)', titre: 'EFSA, « Safety assessment of titanium dioxide (E171) as a food additive » (2021) ; Règlement (UE) 2022/63 retirant l\'E171 des additifs alimentaires autorisés', url: 'https://www.efsa.europa.eu/fr/efsajournal/pub/6585' },
  azoiques: { court: 'Règlement (CE) n° 1333/2008', titre: 'Règlement (CE) n° 1333/2008, annexe V (colorants E102, E110, E122, E124, E129 : mention « peut avoir des effets indésirables sur l\'activité et l\'attention chez les enfants »)', url: 'https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:32008R1333' },
  efsaCaramel: { court: 'EFSA (2011)', titre: 'EFSA, avis scientifique sur la réévaluation des caramels colorants (E 150 a, b, c, d) (2011)', url: 'https://www.efsa.europa.eu/fr/efsajournal/pub/2004' },
  efsaCarraghenanes: { court: 'EFSA (2018)', titre: 'EFSA, réévaluation des carraghénanes (E 407) et de l\'algue Eucheuma transformée (E 407a) comme additifs alimentaires (2018)', url: 'https://www.efsa.europa.eu/fr/efsajournal/pub/5238' },
  efsaAdditifs: { court: 'EFSA (réévaluation des additifs)', titre: 'EFSA, avis de réévaluation des additifs alimentaires (programme de réévaluation, règlement (UE) n° 257/2010)', url: 'https://www.efsa.europa.eu/fr/topics/topic/food-additive-re-evaluations' },
  benzoateChat: { court: 'Bedford et Clarke (1972)', titre: 'Bedford P.G., Clarke E.G., « Experimental benzoic acid poisoning in the cat », Vet. Rec. 90 (1972) 53-58', url: 'https://doi.org/10.1136/vr.90.3.53' },
  propyleneGlycolChat: { court: '21 CFR 589.1001 (États-Unis)', titre: 'Code of Federal Regulations (États-Unis), 21 CFR 589.1001 — propylène glycol interdit dans les aliments pour chats', url: 'https://www.ecfr.gov/current/title-21/chapter-I/subchapter-E/part-589/subpart-B/section-589.1001' },
  xylitolChien: { court: 'Dunayer et Gwaltney-Brant (2006)', titre: 'Dunayer E.K., Gwaltney-Brant S.M., « Acute hepatic failure and coagulopathy associated with xylitol ingestion in eight dogs », J. Am. Vet. Med. Assoc. 229 (2006) 1113-1117', url: 'https://doi.org/10.2460/javma.229.7.1113' },
  efsaTheobromine: { court: 'EFSA (2008)', titre: 'EFSA, avis du groupe CONTAM sur la théobromine comme substance indésirable dans les aliments pour animaux, EFSA Journal 725 (2008) ; Directive 2002/32/CE', url: 'https://www.efsa.europa.eu/fr/efsajournal/pub/725' },
  raisinChien: { court: 'Eubig et al. (2005)', titre: 'Eubig P.A. et al., « Acute renal failure in dogs after the ingestion of grapes or raisins: a retrospective evaluation of 43 dogs (1992-2002) », J. Vet. Intern. Med. 19 (2005) 663-674', url: 'https://doi.org/10.1111/j.1939-1676.2005.tb02744.x' },
  extraitRaisin: { court: 'EFSA (2016)', titre: 'EFSA, groupe FEEDAP, « Safety and efficacy of dry grape extract when used as a feed flavouring for all animal species and categories », EFSA Journal 14(6) (2016) ; Règlement d\'exécution (UE) 2017/307 (extrait sec de raisin autorisé pour toutes les espèces sauf le chien)', url: 'https://doaj.org/article/eb83e7d4773a4794bcf2bbddbbbc268c' },
  allium: { court: 'Salgado et al. (2011)', titre: 'Salgado B.S. et al., « Allium species poisoning in dogs and cats », J. Venom. Anim. Toxins incl. Trop. Dis. 17 (2011) 4-11', url: 'https://doi.org/10.1590/S1678-91992011000100002' },
  macadamia: { court: 'Hansen et al. (2000)', titre: 'Hansen S.R. et al., « Weakness, tremors, and depression associated with macadamia nuts in dogs », Vet. Hum. Toxicol. 42 (2000) 18-21', url: 'https://pubmed.ncbi.nlm.nih.gov/10670081/' },
  arbreATthe: { court: 'Khan et al. (2014)', titre: 'Khan S.A., McLean M.K., Slater M.R., « Concentrated tea tree oil toxicosis in dogs and cats: 443 cases (2002-2012) », J. Am. Vet. Med. Assoc. 244 (2014) 95-99', url: 'https://doi.org/10.2460/javma.244.1.95' },
  permethrineChat: { court: 'Boland et Angles (2010)', titre: 'Boland L.A., Angles J.M., « Feline permethrin toxicity: retrospective study of 42 cases », J. Feline Med. Surg. 12 (2010) 61-71', url: 'https://doi.org/10.1016/j.jfms.2009.09.018' },
  aspca: { court: 'le centre antipoison animal de l\'ASPCA', titre: 'ASPCA Animal Poison Control Center — aliments et produits à éviter pour les animaux de compagnie', url: 'https://www.aspca.org/pet-care/animal-poison-control' },
  ionophores: { court: 'Directive 2009/8/CE', titre: 'Directive 2009/8/CE (teneurs maximales en coccidiostatiques dans les aliments pour animaux non cibles) ; sensibilité particulière du cheval aux ionophores (monensin, lasalocide, salinomycine)', url: 'https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:32009L0008' },
  sccsParfums: { court: 'SCCS (2012)', titre: 'SCCS, avis sur les allergènes de parfum dans les produits cosmétiques (SCCS/1459/11, 2012)', url: 'https://health.ec.europa.eu/scientific-committees/scientific-committee-consumer-safety-sccs_fr' },
  isothiazolinones: { court: 'Règlement (UE) 2016/1198', titre: 'Règlement (UE) 2016/1198 (interdiction de la méthylisothiazolinone dans les cosmétiques sans rinçage) ; avis du SCCS sur la méthylisothiazolinone', url: 'https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:32016R1198' },
  formaldehyde: { court: 'Règlement (UE) n° 605/2014', titre: 'Règlement (UE) n° 605/2014 (classification harmonisée du formaldéhyde : Carc. 1B selon le règlement CLP) ; Règlement (UE) 2022/1181 (étiquetage des libérateurs de formaldéhyde)', url: 'https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:32022R1181' },
  sls: { court: 'ECHA', titre: 'ECHA, fiche substance du laurylsulfate de sodium (classification irritant cutané et oculaire)', url: 'https://echa.europa.eu/fr/substance-information/-/substanceinfo/100.005.263' },
  parabenes: { court: 'Règlement (UE) n° 358/2014', titre: 'Règlement (UE) n° 358/2014 (interdiction de cinq parabènes dans les cosmétiques) ; avis du SCCS sur les parabènes (SCCS/1514/13)', url: 'https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:32014R0358' },
  biocides: { court: 'Règlement (UE) n° 528/2012', titre: 'Règlement (UE) n° 528/2012 concernant les produits biocides', url: 'https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:32012R0528' },
  codeConso: { court: 'Code de la consommation, art. L111-1', titre: 'Code de la consommation, art. L111-1 (information sur les caractéristiques essentielles du produit)', url: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000044142847' },
  asthmeFelin: { court: 'Padrid (2000)', titre: 'Padrid P., « Feline asthma: diagnosis and treatment », Vet. Clin. North Am. Small Anim. Pract. 30 (2000) 1279-1293 (poussières de litière parmi les facteurs déclenchants)', url: 'https://doi.org/10.1016/S0195-5616(00)06007-X' },
  resineux: { court: 'Vesell (1967)', titre: 'Vesell E.S., « Induction of drug-metabolizing enzymes in liver microsomes of mice and rats by softwood bedding », Science 157 (1967) 1057-1058', url: 'https://doi.org/10.1126/science.157.3792.1057' },
  litiereLapin: { court: 'RWAF', titre: 'Rabbit Welfare Association & Fund (RWAF), conseils sur la litière du lapin : éviter les litières agglomérantes pour chat', url: 'https://rabbitwelfare.co.uk/' },
  phtalates: { court: 'REACH, annexe XVII', titre: 'Règlement (CE) n° 1907/2006 (REACH), annexe XVII, entrées 51 et 52 (restriction des phtalates dans les articles en plastique)', url: 'https://echa.europa.eu/fr/substances-restricted-under-reach' },
  bisphenol: { court: 'Règlement (UE) 2024/3190', titre: 'Règlement (UE) 2024/3190 (interdiction du bisphénol A dans les matériaux au contact des denrées alimentaires) ; ECHA, BPA substance extrêmement préoccupante', url: 'https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:32024R3190' },
  corpsEtrangers: { court: 'Hayes (2009)', titre: 'Hayes G., « Gastrointestinal foreign bodies in dogs and cats: a retrospective study of 208 cases », J. Small Anim. Pract. 50 (2009) 576-583', url: 'https://doi.org/10.1111/j.1748-5827.2009.00783.x' },
  reg2020_354: { court: 'Règlement (UE) 2020/354', titre: 'Règlement (UE) 2020/354 établissant la liste des destinations des aliments pour animaux visant des objectifs nutritionnels particuliers (aliments diététiques), avec la mention « Il est recommandé de demander l\'avis d\'un vétérinaire avant l\'utilisation »', url: 'https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:32020R0354' },
  anmv: { court: 'ANSES-ANMV', titre: 'ANSES-ANMV, Index des médicaments vétérinaires autorisés en France', url: 'https://www.ircp.anmv.anses.fr/' },
  methode: { court: 'Méthode GREENPATTES Scan', titre: 'Méthode GREENPATTES Scan (choix de pondération publié, sans pénalité propre)', url: '' },
};

export default {
  version: '1.0-provisoire',
  date: '2026-12-21',
  provisional: true,
  provisionalNotice: 'Méthode provisoire, publique et sourcée : elle peut évoluer. Elle ne remplace pas l\'avis d\'un vétérinaire.',
  changelog: [
    { version: '1.0-provisoire', date: '2026-12-16', note: 'Première version publique : sources règle par règle, informations environnementales factuelles sans note.' },
    { version: '1.0-provisoire', date: '2026-12-21', note: 'Extrait de raisin distingué du fruit (information sans effet sur le score) ; premier ingrédient non reconnu ou humidité inconnue : pas de note ; mêmes catégories d\'ingrédients reconnues en six langues.' },
    { version: '1.0-provisoire', date: '2026-12-21', note: 'Produit annoncé pour deux espèces (« chien et chat ») : les substances signalées pour l\'une ou l\'autre comptent. Soins : une « base lavante » ou des « agents » non détaillés ne sont plus une composition complète. Accessoires : une couture n\'est plus comptée comme un fil à avaler, le simili cuir n\'est plus lu comme du cuir. Lots de produits différents et insectifuges : pas de note.' },
  ],

  mentions: {
    methode: 'Méthode publique et sourcée, version {version} — Ne remplace pas l\'avis d\'un vétérinaire',
    odbl: 'Données : (c) contributeurs Open Pet Food Facts / Open Products Facts, licence ODbL',
    greenpattes: 'Données : fiche du produit publiée sur greenpattes.com par le vendeur',
    contribution: 'Fiche ajoutée par un utilisateur de GREENPATTES Scan et vérifiée par l\'équipe GREENPATTES. Données : (c) contributeurs GREENPATTES Scan, licence ODbL',
    scoreLine: 'Score Santé : {score}/100 selon la méthode GREENPATTES Scan, version {version}',
    ia: 'Informations lues sur la photo par une IA : vérifiez-les',
  },

  // Lecture du score : la couleur est toujours doublée du mot.
  levels: [
    { min: 75, label: 'Excellent', color: '#00B894', tint: '#CDEFE0', ink: '#00785F' },
    { min: 50, label: 'Bon', color: '#7CB342', tint: '#E6F2D6', ink: '#4E7A22' },
    { min: 25, label: 'Médiocre', color: '#E67E22', tint: '#FBE3CC', ink: '#A8530C' },
    { min: 0, label: 'Mauvais', color: '#D63B3B', tint: '#F8D7D7', ink: '#B42323' },
  ],

  // Règles de sécurité appliquées avant la grille
  caps: { toxic: 10, banned: 24 },
  texts: {
    // Ce qu'il faut photographier pour compléter une fiche, selon les données minimales de la famille (affichage seulement)
    aCompleter: { ingredients: 'la liste des ingrédients', analysis: 'les constituants analytiques', material: 'la matière ou les matériaux' },
    toxic: 'Contient {substance} : substance signalée comme toxique pour {article} par {source}.',
    notForSpecies: 'Non adapté à {name} : ce produit est destiné {target}.',
    banned: '{label} : additif dont l\'usage n\'est pas autorisé dans l\'Union européenne ({source}). Score plafonné à {cap}/100.',
    insufficient: 'En cours d\'analyse : les informations disponibles ne suffisent pas pour calculer un score.',
    medicine: 'Médicament vétérinaire : il n\'est pas noté. Suivez la prescription et demandez conseil à votre vétérinaire ou pharmacien.',
    biocide: 'Produit biocide : efficacité non évaluée par GREENPATTES Scan.',
    antiparasite: 'Produit antiparasitaire (médicament vétérinaire ou biocide) : il n\'est pas noté. Respectez la notice et demandez conseil à votre vétérinaire ou pharmacien.',
    allergen: 'Contient {allergen}, signalé comme allergie dans le profil de {name}.',
    tooYoung: 'Indiqué à partir de {min} ; {name} a {age}.',
    weightRange: 'Étiquette : pour un animal {plage} ; {name} pèse {poids} kg.',
    lifeYoung: 'Formulé pour les jeunes animaux en croissance ; {name} a {age}.',
    lifeSenior: 'Formulé pour les animaux âgés ; {name} a {age}.',
    lifeAdult: 'Formulé pour les adultes ; {name} a {age} et a encore des besoins de croissance.',
    capped: 'Score plafonné à {cap}/100 par une règle de sécurité (voir les alertes) ; la somme des critères serait de {sum}/100.',
    toxicProfile: 'Pour {name} : contient {substance}, substance signalée comme toxique pour {article} par {source}.',
    allergenVague: 'Origine non précisée (« {words} ») : impossible d\'exclure {allergen}, signalé comme allergie dans le profil de {name}. Vérifiez auprès du fabricant.',
    allergenUnknown: 'Composition non disponible : impossible de vérifier s\'il contient {allergen}, signalé comme allergie dans le profil de {name}.',
    missing: { lot: 'lot de plusieurs produits différents : chaque produit est à analyser séparément', moisture: 'humidité non déclarée (aliment sans doute humide : ses protéines ne peuvent pas être comparées au référentiel)', mainIngredient: 'premier ingrédient de la liste non reconnu (étiquette mal lue ou dans une langue non prise en charge)', unreadable: 'liste des ingrédients illisible (lecture automatique de l\'étiquette ratée)', ingredients: 'liste des ingrédients absente', analysis: 'analyse nutritionnelle (protéines, matières grasses) absente', species: 'espèce de destination non indiquée', material: 'matière ou matériaux non indiqués, ou trop généraux (« plastique » seul, par exemple)', implausible: 'analyse déclarée peu vraisemblable (erreur de saisie probable)' },
    lot: 'Ce lot réunit des produits différents (aliment, soin, accessoire…) : aucune note unique n\'aurait de sens. Consultez la fiche de chaque produit.',
    greenpattesMatiere: 'La page de ce produit sur greenpattes.com ne précise pas une matière que la méthode sait évaluer.',
    greenpattesAnalyse: 'La page de ce produit sur greenpattes.com ne publie pas toutes les informations nécessaires (composition complète et constituants analytiques).',
    greenpattesComposition: 'La page de ce produit sur greenpattes.com ne publie pas encore sa composition complète.',
    insufficientDetail: 'À compléter : {list}.',
    notPet: 'Ce produit ne semble pas destiné aux animaux : ni ses catégories ni son nom dans Open Products Facts n\'indiquent un produit pour animal.',
    toxicNote: 'Contient {substance} (voir l\'alerte)',
    speciesConcern: 'Pour {name} : {text}.',
    complementary: 'Aliment complémentaire : référentiel nutritionnel donné à titre indicatif.',
    energyIgnored: 'Énergie déclarée ({kcal} kcal pour 100 g) incohérente avec les protéines et matières grasses annoncées : erreur de saisie probable, valeur non utilisée (l\'énergie ne compte pas dans le score).',
    analyseLue: 'Constituants analytiques lus dans le texte de l\'étiquette : {list}.',
    additive: 'additif classé {classe} par la méthode GREENPATTES Scan, d\'après {source}.',
  },

  // Mentions négatives retirées avant de chercher un ingrédient pénalisant (« sans parfum », « grain free »…)
  negations: { before: ['sans', 'ni', 'non', 'aucun', 'aucune', 'pas de', 'zéro', '0 %', '0%', 'without', 'no'], after: ['free'] },

  // Lot de plusieurs produits de familles différentes (« Kit pelage : huile, complément et brosses ») : aucune grille ne s'applique
  lots: { words: ['kit', 'coffret'], families: ['alimentation', 'friandises', 'soins'] },

  // Données minimales pour calculer un score, par famille
  // Lecture automatique ratée de l'étiquette : liste d'ingrédients jugée illisible → pas de score (données insuffisantes)
  // Texte saisi à la place de la composition (« Glucides 17,25 % - Sucres totaux… ») : premier élément lu comme une analyse
  analyseAuLieuIngredients: ['glucides', 'sucres totaux', 'proteines brutes', 'proteine brute', 'matieres grasses', 'matiere grasse', 'lipides', 'energie', 'valeur energetique', 'kcal', 'cendres brutes', 'humidite', 'constituants analytiques', 'composants analytiques', 'carbohydrates', 'crude protein', 'crude fat', 'quantités journalières', 'ration journalière', 'rations journalières'],
  // Lecture des constituants analytiques imprimés dans le texte de composition (src/scoring/lecture-analyse.js).
  // Motifs comparés au texte en minuscules sans accents. Ce n'est pas une règle de note : seulement la lecture de l'étiquette.
  lectureAnalyse: {
    intitules: 'constituants?(?: analytiques?)?|composants? analytiques?|analytiques|analytical (?:constituents?|compounds?|components?)|analytische (?:bestanddelen|bestandteile)|componenti analitici|componentes analiticos|constituintes analiticos',
    libelles: {
      protein: 'proteines?|proteins?|proteina|eiwit|rohprotein',
      fat: 'matieres? grasses?|graisses? brutes?|lipides|fat|rohfett|ruw vet|grassi|grasa|gordura',
      fiber: 'cellulose|fibres?(?: alimentaires)?|fibers?|rohfaser|ruwe celstof|fibra',
      ash: 'cendres?|matieres? (?:minerales?|inorganiques?)|ash|inorganic matter|rohasche|ruwe as|ceneri|cenizas?|cinza',
      moisture: 'humidite|moisture|feuchtigkeit|vocht|umidita|humedad|umidade',
    },
    // Origine nommée entre le libellé et la valeur (« protéines végétales … 5 % ») : c'est un ingrédient, pas un constituant
    origines: 'vegetales?|animales?|lait|poissons?|volailles?|poulet|hydrolysees?|deshydratees?',
    fin: 'additifs?|additives?|zusatzstoffe|toevoegingsmiddelen|additivi|aditivos|mode d.emploi|instructions|conseils?|composition|ingredients?',
    // Bornes de lecture (% du produit tel quel) : une valeur en dehors est une erreur de lecture, elle est ignorée
    bornes: { protein: [2, 90], fat: [0.3, 70], fiber: [0, 45], ash: [0.3, 30], moisture: [3, 90] },
    sommeMax: 102,
    ecartMax: 24,            // caractères au plus entre un libellé et sa valeur
    longueurMax: 420,        // longueur du passage lu
    libellesSansIntitule: 4, // sans intitulé, nombre de constituants chiffrés à la suite
    // Analyse saisie et analyse lue identiques à cette tolérance près : la lecture complète fibres, cendres et humidité
    tolerance: 0.15,
    // Humidité obligatoire sur l'étiquette au-dessus de 14 % (règlement 767/2009). Sous ce taux de protéines, un aliment pour
    // chien, chat ou furet sans humidité lue ni format connu est sans doute humide : analyse non retenue
    proteinesMinSansHumidite: 15,
    especesHumidite: ['chien', 'chat', 'furet'],
  },
  // Gammes vendues pour une seule espèce : utilisées seulement si ni les catégories, ni le nom, ni la dénomination ne disent l'espèce
  gammesEspece: {
    chat: ['whiskas', 'sheba', 'felix', 'catisfactions', 'kitekat', 'dreamies', 'coshida', 'leonardo'],
    chien: ['pedigree', 'frolic', 'cesar', 'rinti', 'belcando', 'dentastix'],
  },
  lisibilite: {
    partFragments: 0.35, // part maximale de fragments (mots de 1-2 lettres inconnus, mots sans voyelle)
    motsMin: 4,          // en dessous, pas de jugement
    casseMelee: true,    // texte court avec un mot à casse mêlée (« éQuilibre BIO ainstinct ») : lecture ratée
    motsCourts: ['de', 'du', 'la', 'le', 'et', 'en', 'au', 'un', 'à', 'of', 'in', 'd', 'l', 'mg', 'kg', 'ui', 'g', 'e', 'a', 'b', 'c', 'k', 'iu', 'ou', 'or', 'by', 'al', 'aux', 'des', 'les', 'sa', 'se', 'n', 'ml', 'mcg', 'µg', 'dl', 'cfu', 'ufc', 'ch', 'st', 'ph'],
  },
  minimumData: {
    alimentation: { ingredients: true, analysis: ['protein', 'fat'] },
    friandises: { ingredients: true },
    soins: { ingredients: true },
    litieres: { material: true },
    jouets: { material: true },
  },

  species: {
    chien: { label: 'Chien', article: 'le chien', dative: 'au chien', words: ['chien', 'chiens', 'chiot', 'chiots', 'dog', 'dogs', 'puppy', 'canin', 'canine', 'hund', 'hunde', 'hundefutter', 'hundesnack', 'welpe', 'hond', 'honden', 'perro', 'perros'], diet: 'carnivore-omnivore', tags: ['en:dog-food', 'en:dog-treats', 'en:dogs', 'en:dog-foods'] },
    chat: { label: 'Chat', article: 'le chat', dative: 'au chat', words: ['chat', 'chats', 'chaton', 'chatons', 'cat', 'cats', 'kitten', 'félin', 'felin', 'feline', 'katze', 'katzen', 'katzenfutter', 'kätzchen', 'kat', 'katten', 'gatto', 'gatti', 'gato', 'gatos'], diet: 'carnivore', tags: ['en:cat-food', 'en:cat-treats', 'en:cats', 'en:cat-foods', 'en:cat-litter'] },
    lapin: { label: 'Lapin', article: 'le lapin', dative: 'au lapin', words: ['lapin', 'lapins', 'rabbit', 'rabbits', 'lapereau'], diet: 'herbivore', tags: ['en:rabbit-food', 'en:rabbit-foods'] },
    cobaye: { label: 'Cobaye', article: 'le cobaye', dative: 'au cobaye', words: ['cobaye', 'cobayes', 'cochon d\'inde', 'cochons d\'inde', 'guinea pig', 'guinea pigs'], diet: 'herbivore', tags: ['en:guinea-pig-food', 'en:guinea-pig-foods'] },
    chinchilla: { label: 'Chinchilla', article: 'le chinchilla', dative: 'au chinchilla', words: ['chinchilla', 'chinchillas'], diet: 'herbivore', tags: ['en:chinchilla-food'] },
    rongeur: { label: 'Rongeur', article: 'le rongeur', dative: 'aux rongeurs', words: ['rongeur', 'rongeurs', 'hamster', 'hamsters', 'gerbille', 'gerbilles', 'rat', 'rats', 'souris', 'octodon', 'dègue', 'rodent', 'rodents'], diet: 'omnivore', tags: ['en:rodent-food', 'en:hamster-food', 'en:rodent-foods'] },
    furet: { label: 'Furet', article: 'le furet', dative: 'au furet', words: ['furet', 'furets', 'ferret', 'ferrets'], diet: 'carnivore', tags: ['en:ferret-food'] },
    oiseau: { label: 'Oiseau', article: 'l\'oiseau', dative: 'aux oiseaux', words: ['oiseau', 'oiseaux', 'perruche', 'perruches', 'perroquet', 'perroquets', 'canari', 'canaris', 'poule', 'poules', 'bird', 'birds', 'parrot', 'volière', 'basse-cour', 'mésange', 'mésanges', 'tourterelle', 'tourterelles'], diet: 'granivore', tags: ['en:bird-food', 'en:bird-foods', 'en:poultry-feed'] },
    poisson: { label: 'Poisson', article: 'le poisson', dative: 'aux poissons', words: ['poisson rouge', 'poissons rouges', 'poissons', 'aquarium', 'bassin', 'koï', 'koi', 'fish', 'goldfish', 'tropicaux'], ambigus: ['fish', 'poissons'], diet: 'omnivore', tags: ['en:fish-food', 'en:fish-foods'], vague: 'poisson' },
    reptile: { label: 'Reptile', article: 'le reptile', dative: 'aux reptiles', words: ['reptile', 'reptiles', 'tortue', 'tortues', 'lézard', 'lézards', 'serpent', 'serpents', 'gecko', 'pogona', 'terrarium'], diet: 'variable', tags: ['en:reptile-food', 'en:turtle-food'] },
    cheval: { label: 'Cheval', article: 'le cheval', dative: 'au cheval', words: ['cheval', 'chevaux', 'poney', 'poneys', 'équin', 'équins', 'horse', 'horses', 'equine'], diet: 'herbivore', tags: ['en:horse-food', 'en:horse-feed'] },
  },

  // Produits annoncés pour deux espèces (« Aliment complet pour chien et chat ») : pas d'alerte « non adapté » pour la seconde.
  // Reconnus par le nom ou quand les étiquettes de catégorie des deux espèces sont présentes. La note suit la première espèce.
  multiSpecies: [
    { species: ['chien', 'chat'], words: ['chien et chat', 'chiens et chats', 'chat et chien', 'chats et chiens', 'chien & chat', 'chat & chien', 'dog & cat', 'dog and cat', 'cat & dog', 'cat and dog', 'dogs & cats', 'cats & dogs', 'dogs and cats', 'cats and dogs', 'chiot et chaton', 'chiots et chatons', 'chien, chat', 'chiens, chats'], tagsAll: ['en:dog-food', 'en:cat-food'] },
    { species: ['chien', 'chat', 'cheval'], words: ['chien, chat et cheval', 'chiens, chats et chevaux', 'chien, chat, cheval'] },
  ],

  // Référentiels nutritionnels en % de matière sèche (MS) : [minimum, idéal bas, idéal haut, maximum]
  // Les minimums chien et chat sont ceux de la FEDIAF (adulte, besoins énergétiques de référence) ;
  // les plages « idéales » et maximums sont des choix publiés de la méthode, fondés sur les ouvrages cités.
  nutrition: {
    defaultMoisture: { sec: 10, humide: 78 },
    wetWords: ['pâtée', 'patee', 'terrine', 'mousse', 'bouchées en sauce', 'émincés', 'en gelée', 'humide', 'wet', 'boîte', 'sachet fraîcheur', 'effilés', 'en sauce', 'tin', 'pouch', 'conserve', 'canette', 'nassfutter', 'umido'],
    curve: { belowMin: 0, atMin: 0.5, aboveMax: 0.25 },
    // Un nutriment sous le minimum de référence plafonne la qualité nutritionnelle à cette fraction du maximum
    belowMinCap: 0.4,
    // Protéines (matière sèche) sous cette fraction du minimum de l'espèce : analyse jugée peu vraisemblable, pas de note
    implausibleFactor: 0.4,
    // Analyse déclarée impossible (erreur d'unité ou de saisie) : pas de note
    // - une valeur au-dessus de 100 g pour 100 g, ou une somme protéines + graisses + fibres + cendres + humidité au-dessus de sumMax ;
    // - énergie déclarée trop faible pour les protéines et graisses annoncées (coefficients d'Atwater modifiés NRC 2006 : 3,5 et 8,5 kcal/g),
    //   au-delà de la tolérance energyTolerance.
    //   Exception : quand le format est connu (humidité déclarée, ou aliment sec annoncé par son nom : dryWords) et que
    //   protéines + graisses + fibres + cendres, ramenées à la matière sèche, restent sous sumMax, c'est l'énergie qui est
    //   fausse (ex. « 50 kcal » pour des croquettes à 37 % de protéines) : elle est ignorée (elle ne compte jamais dans le score).
    implausible: { sumMax: 102, atwater: { protein: 3.5, fat: 8.5 }, energyTolerance: 1.25 },
    // Mots souvent employés pour un aliment humide : retenus seulement si les protéines déclarées sont trop basses pour un aliment sec
    // (rules.lectureAnalyse.proteinesMinSansHumidite). Sans aucun indice, l'humidité est inconnue : pas de note.
    wetHints: ['bouchées', 'bouchée', 'pâté', 'morceaux', 'mijoté', 'ragoût', 'barquette', 'coffret', 'filets', 'chunks', 'stew'],
    // Mots qui annoncent un aliment sec (humidité de 6 à 12 % environ) : format connu même sans humidité déclarée
    dryWords: ['croquettes', 'croquette', 'aliment sec', 'nourriture sèche', 'nourriture seche', 'kibble', 'kibbles', 'dry food', 'trockenfutter', 'crocchette', 'pienso', 'brokjes'],
    nutrientLabels: { protein: 'Protéines', fat: 'Matières grasses', fiber: 'Fibres', ash: 'Cendres', carbs: 'Glucides estimés' },
    bySpecies: {
      chien: { source: 'fediaf', protein: [18, 24, 100, 100], fat: [5.5, 10, 20, 30], fiber: [0, 1.5, 5, 10], ash: [0, 4, 9, 12] },
      chat: { source: 'fediaf', protein: [25, 32, 100, 100], fat: [9, 12, 25, 35], fiber: [0, 0.5, 4, 8], ash: [0, 4, 9, 12], carbs: [0, 0, 25, 40] },
      lapin: { source: 'lapinNutrition', protein: [10, 12, 16, 20], fat: [1, 2, 5, 7], fiber: [14, 18, 25, 35] },
      cobaye: { source: 'nrc1995', protein: [12, 14, 20, 24], fat: [1, 2, 5, 7], fiber: [12, 16, 25, 35] },
      chinchilla: { source: 'lapinNutrition', protein: [12, 14, 18, 22], fat: [1, 2, 4, 6], fiber: [15, 18, 30, 35] },
      rongeur: { source: 'nrc1995', protein: [12, 14, 20, 26], fat: [2, 4, 8, 12], fiber: [5, 8, 15, 20] },
      furet: { source: 'furet', protein: [30, 35, 100, 100], fat: [12, 15, 30, 40], fiber: [0, 0.5, 3, 5] },
      oiseau: { source: 'koutsos2001', protein: [10, 12, 18, 24], fat: [2, 4, 10, 25] },
      poisson: { source: 'methode', protein: [25, 30, 50, 60], fat: [3, 5, 12, 20] },
      reptile: { source: 'methode', protein: [12, 15, 40, 55], fat: [2, 3, 12, 20] },
      cheval: { source: 'nrc2007', protein: [6, 8, 14, 18], fat: [1, 2, 6, 10], fiber: [10, 15, 30, 40] },
    },
  },

  families: {
    alimentation: {
      label: 'Alimentation',
      resume: 'Analyse déclarée ramenée à la matière sèche et comparée aux références de l\'espèce, ingrédients nommés, pourcentages déclarés, sucres ajoutés, additifs.', // résumé affiché sur l'accueil (aucun effet sur la note)
      criteria: [
        { id: 'nutrition', label: 'Qualité nutritionnelle', max: 50 },
        { id: 'composition', label: 'Composition', max: 30 },
        { id: 'additifs', label: 'Additifs', max: 20 },
      ],
    },
    friandises: {
      label: 'Friandises',
      resume: 'Composition, teneur en sucres, en sel et en graisses, additifs.', // résumé affiché sur l'accueil (aucun effet sur la note)
      criteria: [
        { id: 'composition', label: 'Composition', max: 45 },
        { id: 'sucresSel', label: 'Sucres, sel, graisses', max: 35 },
        { id: 'additifs', label: 'Additifs', max: 20 },
      ],
    },
    soins: {
      label: 'Soins et hygiène',
      resume: 'Parfums, laurylsulfate de sodium, parabènes à longue chaîne, huiles essentielles ; espèce indiquée ; composition complète. Médicaments et antiparasitaires : non notés.', // résumé affiché sur l'accueil (aucun effet sur la note)
      criteria: [
        { id: 'risques', label: 'Ingrédients à risque', max: 60 },
        { id: 'adaptation', label: 'Adaptation à l\'espèce', max: 20 },
        { id: 'transparence', label: 'Transparence de l\'étiquette', max: 20 },
      ],
    },
    litieres: {
      label: 'Litières',
      resume: 'Parfum et poussière minérale, contre-indications pour l\'espèce (litière agglomérante pour les lapins et les rongeurs, copeaux de résineux non traités), matière déclarée.', // résumé affiché sur l'accueil (aucun effet sur la note)
      criteria: [
        { id: 'respiratoire', label: 'Santé respiratoire', max: 40 },
        { id: 'adaptation', label: 'Adaptation à l\'espèce', max: 40 },
        { id: 'transparence', label: 'Transparence', max: 20 },
      ],
    },
    jouets: {
      label: 'Jouets et accessoires',
      resume: 'Matériaux de la liste de vigilance (PVC, phtalates, bisphénol A), petites pièces ou fils, matériaux déclarés.', // résumé affiché sur l'accueil (aucun effet sur la note)
      criteria: [
        { id: 'materiaux', label: 'Matériaux', max: 50 },
        { id: 'physiques', label: 'Risques physiques', max: 30 },
        { id: 'transparence', label: 'Transparence', max: 20 },
      ],
    },
  },

  // Reconnaissance de la famille : étiquettes Open Food Facts d'abord, puis mots du nom et des catégories
  familyTags: {
    friandises: ['en:dog-treats', 'en:cat-treats', 'en:pet-treats', 'en:treats-for-pets'],
    soins: ['en:pet-care', 'en:pet-hygiene', 'en:pet-shampoos'],
    litieres: ['en:cat-litter', 'en:pet-litter', 'en:litters'],
    jouets: ['en:pet-toys', 'en:pet-accessories', 'en:dog-toys', 'en:cat-toys'],
  },
  // Morceaux d'étiquettes de catégorie reconnus (ex. « en:pet-collars-harnesses »)
  familyTagParts: {
    litieres: ['litter', 'litiere'],
    soins: ['shampoo', 'grooming', 'hygiene', 'fragrance', 'deodoriz', 'spray', 'pet-care', 'flea', 'cleaning'],
    jouets: ['toy', 'collar', 'harness', 'leash', 'bowl', 'feeder', 'bed', 'carrier', 'scratch', 'cage', 'aquarium-equipment', 'accessor'],
    friandises: ['treat', 'snack', 'chew', 'biscuit'],
  },
  familyWords: {
    friandises: ['friandise', 'friandises', 'treat', 'treats', 'snack', 'snacks', 'bâtonnet', 'bâtonnets', 'biscuit', 'biscuits', 'os à mâcher', 'à mâcher', 'récompense', 'récompenses', 'stick', 'sticks', 'dental', 'dentastix', 'trachée', 'trachées', 'oreille de porc', 'oreilles de porc', 'oreilles de lapin', 'nerf de bœuf', 'nerfs de bœuf', 'nerf de boeuf', 'tendon', 'tendons', 'sabot', 'sabots', 'peau de buffle', 'museau de bœuf', 'chew', 'chews', 'kauknochen', 'kausnack', 'staafjes', 'runderstaafjes', 'baguette', 'baguettes', 'kräcker', 'kracker', 'cracker', 'crackers', 'knabberstange', 'knabberstangen', 'drops'], // baguettes, Kräcker, drops : bâtonnets et bonbons pour rongeurs, lapins et oiseaux (18/12)
    soins: ['shampoing', 'shampooing', 'shampoo', 'lotion', 'spray', 'dentifrice', 'nettoyant auriculaire', 'pelage', 'répulsif', 'anti-puces', 'antiparasitaire', 'pipette', 'pipettes', 'baume', 'nettoyant', 'lingettes', 'soin des coussinets'],
    litieres: ['litière', 'litter', 'substrat', 'copeaux', 'paillage', 'granulés de bois', 'sable pour chinchilla'],
    jouets: ['jouet', 'jouets', 'toy', 'toys', 'balle', 'peluche', 'griffoir', 'corde à mâcher', 'canne à pêche', 'plumeau', 'canne à chat', 'tunnel', 'grattoir', 'arbre à chat', 'gamelle', 'laisse', 'harnais', 'panier', 'coussin', 'accessoire', 'accessoires'],
  },
  completeWords: ['aliment complet', 'complete food', 'complete feed', 'aliment complet pour'],
  complementaryWords: ['aliment complémentaire', 'complementary food', 'complementary feed'],

  medicineLabel: 'Médicament vétérinaire',
  medicineWords: ['médicament vétérinaire', 'amm n°', 'amm no', 'autorisation de mise sur le marché', 'veterinary medicine', 'sur ordonnance', 'fr/v/'],
  medicineTags: ['en:veterinary-drugs', 'en:veterinary-medicines'],
  // Fiche Open Products Facts dont aucune catégorie ne concerne les animaux (savon, livre…) : pas d'analyse
  notPetLabel: 'Produit non identifié',
  notPetTagHints: ['pet', 'animal', 'dog', 'cat-', 'cats', 'bird', 'fish', 'rodent', 'rabbit', 'horse', 'equine', 'litter', 'aquari', 'terrari', 'reptile', 'poultry', 'chien', 'chat', 'veterinar'],
  // Antiparasitaires (médicaments vétérinaires avec AMM ou biocides) : jamais notés, quelle que soit la famille reconnue
  antiparasiteLabel: 'Antiparasitaire',
  antiparasiteWords: ['antiparasitaire', 'antiparasitaires', 'anti-parasites', 'anti parasites', 'antiparasites', 'anti-puces', 'antipuces', 'anti puces', 'anti-tiques', 'antitiques', 'anti-poux', 'poux rouges', 'vermifuge', 'vermifuges', 'insecticide', 'insecticides', 'insectifuge', 'insectifuges', 'acaricide', 'spot-on', 'pipette antiparasitaire', 'collier antiparasitaire', 'flea', 'tick', 'dewormer', 'wormer'],
  antiparasiteTags: ['en:disease-control', 'en:pest-control', 'en:insecticides', 'en:pet-flea-tick-control', 'en:flea-and-tick-control'],
  // Noms de médicaments vétérinaires antiparasitaires autorisés en France (Index ANSES-ANMV)
  medicineBrands: ['seresto', 'frontline', 'advantix', 'advantage', 'advocate', 'bravecto', 'nexgard', 'simparica', 'credelio', 'stronghold', 'scalibor', 'effipro', 'fiprokil', 'milbemax', 'milpro', 'drontal', 'dolpac', 'broadline', 'profender', 'vectra', 'certifect', 'fipromedic', 'tri-act'],

  // Âge minimum lu sur l'étiquette (en mois)
  ageRules: {
    patterns: ['dès {n} mois', 'des {n} mois', 'à partir de {n} mois', 'a partir de {n} mois', 'from {n} months', '+{n} mois', 'plus de {n} mois'],
    yearPatterns: ['à partir de {n} ans', 'dès {n} ans', 'from {n} years', '+{n} ans'],
  },
  // Poids de l'animal annoncé sur l'étiquette (« Medium 11-25 kg », « jusqu'à 10 kg ») comparé au poids déclaré
  // dans le profil : simple lecture de l'étiquette, sans effet sur le score. Un nombre seul (« sac de 12 kg »)
  // désigne la contenance et n'est jamais lu comme un poids d'animal.
  poidsEtiquette: {
    species: ['chien', 'chat'],
    families: ['alimentation', 'friandises'],
    marge: 0.1, // tolérance de 10 % autour de la plage annoncée
    maxKg: 100, // au-delà, ce n'est pas un poids d'animal
    textes: { plage: 'de {a} à {b} kg', max: 'de {b} kg au plus', min: 'de {a} kg ou plus' },
    plage: ['{a}-{b} kg', '{a} a {b} kg', '{a} to {b} kg', '{a} bis {b} kg'],
    jusqua: ['jusqu\'a {b} kg', 'jusqu a {b} kg', 'moins de {b} kg', '< {b} kg', 'up to {b} kg', 'max {b} kg', 'bis {b} kg', '-{b} kg'],
    plusDe: ['plus de {a} kg', '> {a} kg', 'over {a} kg', 'ab {a} kg', '{a} kg et plus', '{a} kg +', '+{a} kg', '{a}+ kg', '{a} kg+'],
  },
  // Stades de vie annoncés sur l'étiquette (chien, chat, furet) — repères FEDIAF : croissance jusqu'à 12 mois
  lifeStages: {
    species: ['chien', 'chat', 'furet'],
    families: ['alimentation', 'friandises'], // un collier « Junior » désigne une taille, pas un stade de vie
    // Produits annoncés pour tous les âges : aucune alerte de stade de vie
    allAges: ['cat & kitten', 'cat and kitten', 'kitten & cat', 'chat et chaton', 'chats et chatons', 'chat & chaton', 'dog & puppy', 'puppy & dog', 'dog and puppy', 'puppy & adult', 'chiot et adulte', 'chien et chiot', 'chiens et chiots', 'tous ages', 'tous les ages', 'all ages', 'all life stages', 'toutes les etapes de vie', 'tous stades de vie'],
    young: { words: ['chaton', 'chatons', 'chiot', 'chiots', 'junior', 'kitten', 'puppy', 'croissance', 'growth'], maxMonths: 12 },
    senior: { words: ['senior', 'seniors', 'mature', '7+', '8+', '11+'], minMonths: 84 },
    adult: { words: ['adulte', 'adultes', 'adult'], minMonths: 12 },
    // Alternatives sans âge connu de l'animal : on compare avec des aliments qui conviennent à l'âge type du
    // produit scanné (sans stade annoncé = adulte). Sert seulement à choisir les produits comparés, jamais la note.
    ageTypique: { jeune: 6, adulte: 36, senior: 120, aucun: 36 },
    // Filtre par âge des classements : produits dont l'étiquette annonce ce stade (sans stade annoncé = adulte).
    // Ne change ni les notes ni l'ordre (toujours par score Santé).
    filtres: {
      jeune: { libelle: { chien: 'Chiot', chat: 'Chaton', defaut: 'Jeune' }, stades: ['jeune', 'tous'] },
      adulte: { libelle: { defaut: 'Adulte' }, stades: ['adulte', 'aucun', 'tous'] },
      senior: { libelle: { defaut: 'Senior' }, stades: ['senior', 'tous'] },
    },
  },

  // « Selon ses besoins » (Mes animaux) : produits dont l'ÉTIQUETTE annonce un usage correspondant à un besoin
  // déclaré dans le profil. Ce n'est pas un conseil : aucune efficacité n'est évaluée, le tri se fait uniquement
  // par score Santé, et les produits qui ne conviennent pas au profil sont écartés.
  // Chaque besoin : condition sur le profil (si), espèces concernées, familles de produits, mots de l'étiquette
  // (nom, catégories, labels — jamais les ingrédients), termes de recherche, et « veterinaire » quand la
  // réglementation des aliments diététiques recommande l'avis d'un vétérinaire (règlement (UE) 2020/354).
  besoins: {
    intro: 'Produits dont l\'étiquette annonce un usage correspondant aux besoins déclarés de {name}, triés uniquement par score Santé.',
    avertissement: 'Ce n\'est pas un conseil médical : l\'appli ne vérifie pas l\'efficacité annoncée par le fabricant. Demandez l\'avis de votre vétérinaire.',
    veterinaire: 'Les aliments qui annoncent cet usage sont souvent des aliments diététiques : la réglementation demande d\'indiquer qu\'il est recommandé de demander l\'avis d\'un vétérinaire avant leur utilisation.',
    sourceVeterinaire: 'reg2020_354',
    ecartes: 'Les produits signalés comme ne convenant pas à {name} (espèce, âge, allergies, sensibilités) sont écartés.',
    // Réponses du profil encore vides qui permettraient de trouver un besoin (texte d'affichage seulement)
    champs: { age: 'son âge', taille: 'son gabarit adulte', sterilise: 'sa stérilisation', silhouette: 'sa silhouette', gestation: 'une gestation ou un allaitement', sante: 'ses points de santé' },
    aPreciser: 'Indiquez dans le profil de {name} {champs} : l\'appli cherchera les produits qui annoncent cet usage.',
    rienAPreciser: 'Les réponses du profil de {name} ne correspondent à aucun usage suivi par l\'appli. Chaque fiche signale toujours ce qui ne lui convient pas.',
    aucunSuivi: 'L\'appli ne suit pas encore d\'usage particulier pour {name}. Chaque fiche signale toujours ce qui ne lui convient pas.',
    // Mots ajoutés à la recherche pour viser l'espèce
    motsEspece: { chien: 'chien', chat: 'chat', lapin: 'lapin', cobaye: 'cobaye', chinchilla: 'chinchilla', rongeur: 'rongeur', furet: 'furet', oiseau: 'oiseau', poisson: 'poisson', reptile: 'reptile', cheval: 'cheval' },
    liste: {
      junior: { label: 'Jeune en croissance', usage: 'croissance (chiot, chaton, junior)', si: { ageMaxMois: 12 }, especes: ['chien', 'chat', 'furet'], familles: ['alimentation'],
        mots: ['chaton', 'chiot', 'junior', 'kitten', 'puppy', 'croissance', 'growth'], recherche: ['junior', 'chiot chaton'] },
      senior: { label: 'Senior', usage: 'animal âgé (senior)', si: { ageMinMois: 84 }, especes: ['chien', 'chat'], familles: ['alimentation'],
        mots: ['senior', 'mature', '7+', '8+', '11+'], recherche: ['senior'] },
      gestation: { label: 'Gestation ou allaitement', usage: 'gestation ou allaitement', si: { gestation: 'true' }, especes: ['chien', 'chat', 'lapin', 'cobaye', 'cheval'], familles: ['alimentation'],
        mots: ['gestation', 'gestante', 'gestantes', 'allaitante', 'allaitantes', 'allaitement', 'lactation', 'lactating', 'pregnant', 'mother', 'mere', 'poulinieres', 'pouliniere', 'reproduction'], recherche: ['gestation', 'allaitement'] },
      sterilise: { label: 'Stérilisé', usage: 'animal stérilisé', si: { neutered: true }, especes: ['chien', 'chat', 'furet', 'lapin'], familles: ['alimentation', 'friandises'],
        mots: ['sterilise', 'sterilisee', 'sterilises', 'sterilisees', 'sterilised', 'sterilized', 'sterilisation', 'neutered', 'castre', 'castres'], recherche: ['sterilise', 'sterilised'] },
      surpoids: { label: 'Surpoids', usage: 'contrôle du poids (light, allégé)', si: { silhouette: 'surpoids' }, especes: ['chien', 'chat', 'lapin', 'cobaye', 'chinchilla', 'rongeur', 'furet', 'oiseau', 'cheval'], familles: ['alimentation', 'friandises'],
        mots: ['light', 'allege', 'allegee', 'weight control', 'weight care', 'weight management', 'controle du poids', 'gestion du poids', 'poids ideal', 'poids sante', 'minceur', 'faible en calories', 'reduit en calories', 'low calorie', 'low fat', 'obesity', 'obesite'], recherche: ['light', 'weight'] },
      petitGabarit: { label: 'Petit gabarit', usage: 'petits chiens', si: { taille: ['mini', 'petit'] }, especes: ['chien'], familles: ['alimentation'],
        mots: ['mini', 'small', 'small breed', 'petite race', 'petites races', 'petit chien', 'petits chiens', 'toy', 'x-small'], recherche: ['mini', 'small'] },
      grandGabarit: { label: 'Grand gabarit', usage: 'grands chiens', si: { taille: ['grand', 'geant'] }, especes: ['chien'], familles: ['alimentation'],
        mots: ['maxi', 'large', 'large breed', 'giant', 'grande race', 'grandes races', 'grand chien', 'grands chiens', 'xl', 'xxl'], recherche: ['maxi', 'large breed'] },
      digestion: { label: 'Digestion sensible', usage: 'digestion sensible', si: { sante: 'digestion' }, especes: null, familles: ['alimentation', 'friandises'],
        mots: ['digestion', 'digestive', 'digestif', 'digest', 'digestion sensible', 'sensitive digestion', 'gastro intestinal', 'gastrointestinal', 'gastro-intestinal', 'intestinal'], recherche: ['digestion', 'digestive'] },
      peau: { label: 'Peau sensible', usage: 'peau et pelage', si: { sante: 'peau' }, especes: null, familles: ['alimentation', 'friandises', 'soins'],
        mots: ['peau sensible', 'peaux sensibles', 'sensitive skin', 'skin care', 'skin & coat', 'peau et pelage', 'derma', 'dermato', 'dermatologique', 'dermatosis', 'peau seche', 'soin de la peau'], recherche: ['peau', 'skin'] },
      bouleDePoils: { label: 'Boules de poils', usage: 'boules de poils', si: { sante: 'bouleDePoils' }, especes: ['chat'], familles: ['alimentation', 'friandises'],
        mots: ['hairball', 'boule de poils', 'boules de poils', 'anti boules de poils', 'anti-boules de poils', 'hair ball'], recherche: ['hairball', 'boules de poils'] },
      urinaire: { label: 'Voies urinaires', usage: 'voies urinaires', si: { sante: 'urinaire' }, especes: ['chien', 'chat', 'lapin', 'cobaye'], familles: ['alimentation'], veterinaire: true,
        mots: ['urinary', 'urinaire', 'urinaires', 'voies urinaires', 'urinary care', 'urinary tract', 'struvite', 'urinary health'], recherche: ['urinary', 'urinaire'] },
      reins: { label: 'Reins', usage: 'fonction rénale', si: { sante: 'reins' }, especes: ['chien', 'chat'], familles: ['alimentation'], veterinaire: true,
        mots: ['renal', 'renale', 'kidney', 'kidney care', 'fonction renale', 'insuffisance renale'], recherche: ['renal', 'kidney'] },
      dents: { label: 'Dents et gencives', usage: 'hygiène dentaire', si: { sante: 'dents' }, especes: ['chien', 'chat', 'furet', 'lapin', 'cobaye', 'chinchilla', 'rongeur'], familles: ['alimentation', 'friandises', 'soins', 'jouets'],
        mots: ['dental', 'dentaire', 'dentaires', 'dents', 'oral care', 'hygiene bucco-dentaire', 'bucco-dentaire', 'tartre', 'dental care', 'dental sticks', 'dentastix', 'denta'], recherche: ['dental', 'dentaire'] },
      articulations: { label: 'Articulations', usage: 'articulations et mobilité', si: { sante: 'articulations' }, especes: ['chien', 'chat', 'cheval'], familles: ['alimentation', 'friandises'], veterinaire: true,
        mots: ['articulation', 'articulations', 'articulaire', 'articulaires', 'joint', 'joints', 'joint care', 'mobility', 'mobilite', 'osteoarthritis'], recherche: ['articulations', 'mobility'] },
      diabete: { label: 'Diabète', usage: 'diabète', si: { sante: 'diabete' }, especes: ['chien', 'chat'], familles: ['alimentation'], veterinaire: true,
        mots: ['diabetic', 'diabete', 'diabetes', 'glycemie', 'glucose control'], recherche: ['diabetic', 'diabete'] },
      coeur: { label: 'Cœur', usage: 'fonction cardiaque', si: { sante: 'coeur' }, especes: ['chien'], familles: ['alimentation'], veterinaire: true,
        mots: ['cardiac', 'cardiaque', 'cardio', 'fonction cardiaque'], recherche: ['cardiac', 'cardiaque'] },
      oreilles: { label: 'Oreilles', usage: 'hygiène des oreilles', si: { sante: 'oreilles' }, especes: ['chien'], familles: ['soins'],
        mots: ['oreille', 'oreilles', 'auriculaire', 'auriculaires', 'ear', 'ears', 'ear cleaner', 'nettoyant auriculaire'], recherche: ['oreilles', 'auriculaire'] },
      metabolique: { label: 'Amidon et sucres', usage: 'faible teneur en amidon et en sucres', si: { sante: 'metabolique' }, especes: ['cheval'], familles: ['alimentation', 'friandises'],
        mots: ['low starch', 'faible en amidon', 'pauvre en amidon', 'faible teneur en amidon', 'low sugar', 'faible en sucres', 'pauvre en sucres', 'fourbure', 'laminitis', 'laminite'], recherche: ['amidon', 'fourbure'] },
      plumage: { label: 'Plumage et mue', usage: 'mue et plumage', si: { sante: 'plumage' }, especes: ['oiseau'], familles: ['alimentation'],
        mots: ['mue', 'moult', 'moulting', 'molting', 'plumage', 'plumes'], recherche: ['mue', 'plumage'] },
    },
  },

  // Allergènes proposés dans le profil, avec les mots qui les révèlent dans les ingrédients
  // Questionnaire « Mes animaux » : options proposées et alertes de compatibilité qu'elles déclenchent.
  // Les alertes ne changent jamais le score ; elles s'affichent dans « Ne convient pas à [nom] » / « À vérifier ».
  // Questionnaire « Mes animaux », adapté à chaque espèce.
  // Les réponses déclenchent des alertes de compatibilité ; elles ne changent jamais le score.
  profil: {
    questions: {
      sexe: { label: 'Sexe', facultatif: true, options: { male: 'Mâle', femelle: 'Femelle' } },
      taille: { label: 'Gabarit adulte', options: { mini: 'Mini (moins de 5 kg)', petit: 'Petit (5 à 10 kg)', moyen: 'Moyen (10 à 25 kg)', grand: 'Grand (25 à 45 kg)', geant: 'Géant (plus de 45 kg)' } },
      tailleLapin: { label: 'Gabarit', options: { nain: 'Nain', moyen: 'Moyen', geant: 'Géant' } },
      silhouette: { label: 'Silhouette', options: { mince: 'Mince', ideale: 'Idéale', surpoids: 'En surpoids' } },
      sterilise: { label: 'Stérilisé', labelFemelle: 'Stérilisée', options: { true: 'Oui', false: 'Non' } },
      poil: { label: 'Poil', options: { court: 'Court', long: 'Long', nu: 'Nu ou presque' } },
      museauCourt: { label: 'Museau court (race brachycéphale)', options: { true: 'Oui', false: 'Non' } },
      habitatChat: { label: 'Lieu de vie', options: { interieur: 'En intérieur', exterieur: 'Sort dehors', mixte: 'Les deux' } },
      habitatNac: { label: 'Lieu de vie', options: { cage: 'Cage', enclos: 'Enclos ou parc', liberte: 'En liberté dans la maison' } },
      habitatOiseau: { label: 'Lieu de vie', options: { cage: 'Cage', voliere: 'Volière', exterieur: 'Extérieur (basse-cour)' } },
      foin: { label: 'A du foin à volonté', options: { true: 'Oui', false: 'Non' } },
      activiteChien: { label: 'Activité', options: { calme: 'Calme', normale: 'Normale', sport: 'Sportif ou chien de travail' } },
      activiteCheval: { label: 'Activité', options: { retraite: 'Au repos', loisir: 'Loisir', sport: 'Sport ou travail' } },
      machonneur: { label: 'Mâchonne beaucoup ses jouets', options: { true: 'Oui', false: 'Non' } },
      gestation: { label: 'Gestante ou allaitante', options: { true: 'Oui', false: 'Non' }, femelleSeulement: true },
      eau: { label: 'Type d\'eau', options: { froide: 'Eau douce froide', tropicale: 'Eau douce tropicale', mer: 'Eau de mer' } },
      regime: { label: 'Régime alimentaire', options: { herbivore: 'Herbivore', insectivore: 'Insectivore', carnivore: 'Carnivore', omnivore: 'Omnivore' } },
    },
    // Poids maximal plausible par espèce (kg) : au-delà, saisie refusée (erreur de frappe probable) ; aucun effet sur les notes
    poidsMaxKg: { chien: 120, chat: 15, lapin: 12, cobaye: 2.5, chinchilla: 1.5, rongeur: 1.5, furet: 3, oiseau: 2, reptile: 150, cheval: 1300 },
    // Questions et listes proposées pour chaque espèce, étape par étape
    especes: {
      chien: { race: 'Race', identite: ['sexe'], gabarit: ['age', 'poids', 'taille', 'silhouette', 'sterilise', 'poil', 'museauCourt'], vie: ['activiteChien', 'machonneur', 'gestation'], sante: ['peau', 'oreilles', 'digestion', 'articulations', 'dents', 'urinaire', 'reins', 'coeur', 'diabete'], allergies: true, sensibilites: ['parfums', 'huilesEssentielles'] },
      chat: { race: 'Race', identite: ['sexe'], gabarit: ['age', 'poids', 'silhouette', 'sterilise', 'poil', 'museauCourt'], vie: ['habitatChat', 'gestation'], sante: ['urinaire', 'reins', 'bouleDePoils', 'digestion', 'peau', 'dents', 'respiration', 'diabete'], allergies: true, sensibilites: ['parfums', 'huilesEssentielles'] },
      lapin: { race: 'Race', identite: ['sexe'], gabarit: ['age', 'poids', 'tailleLapin', 'silhouette', 'sterilise', 'poil'], vie: ['habitatNac', 'foin', 'gestation'], sante: ['dents', 'digestion', 'respiration', 'urinaire', 'peau'], sensibilites: ['parfums', 'huilesEssentielles'] },
      cobaye: { race: 'Race', identite: ['sexe'], gabarit: ['age', 'poids', 'silhouette', 'poil'], vie: ['habitatNac', 'foin', 'gestation'], sante: ['dents', 'digestion', 'respiration', 'urinaire', 'peau'], sensibilites: ['parfums', 'huilesEssentielles'] },
      chinchilla: { race: null, identite: ['sexe'], gabarit: ['age', 'poids', 'silhouette'], vie: ['habitatNac', 'foin', 'gestation'], sante: ['dents', 'digestion', 'respiration', 'peau'], sensibilites: ['parfums', 'huilesEssentielles'] },
      rongeur: { race: 'Espèce', identite: ['sexe'], gabarit: ['age', 'poids', 'silhouette'], vie: ['habitatNac', 'gestation'], sante: ['dents', 'digestion', 'respiration', 'peau'], sensibilites: ['parfums'] },
      furet: { race: null, identite: ['sexe'], gabarit: ['age', 'poids', 'silhouette', 'sterilise'], vie: ['machonneur', 'gestation'], sante: ['digestion', 'peau', 'dents'], allergies: true, sensibilites: ['parfums', 'huilesEssentielles'] },
      oiseau: { race: 'Espèce', identite: [], gabarit: ['age', 'silhouette'], vie: ['habitatOiseau'], sante: ['plumage', 'respiration', 'digestion'], sensibilites: ['aerosols'] },
      poisson: { race: 'Espèce', identite: [], gabarit: [], vie: ['eau'], sante: [], sensibilites: [] },
      reptile: { race: 'Espèce', identite: [], gabarit: ['age', 'poids'], vie: ['regime'], sante: ['mue', 'digestion'], sensibilites: [] },
      cheval: { race: 'Race ou type', identite: ['sexe'], gabarit: ['age', 'poids', 'silhouette'], vie: ['activiteCheval', 'gestation'], sante: ['metabolique', 'respiration', 'articulations', 'digestion', 'peau'], sensibilites: ['parfums', 'huilesEssentielles'] },
    },
    sante: {
      peau: 'Peau sensible, démangeaisons', oreilles: 'Oreilles fragiles', digestion: 'Digestion sensible', articulations: 'Articulations',
      dents: 'Dents, gencives', urinaire: 'Troubles urinaires', reins: 'Reins', coeur: 'Cœur', diabete: 'Diabète', respiration: 'Respiration, asthme',
      bouleDePoils: 'Boules de poils', plumage: 'Plumage abîmé', mue: 'Mue difficile', metabolique: 'Sensible à l\'amidon et aux sucres (fourbure)',
    },
    sensibilites: { parfums: 'Parfums', huilesEssentielles: 'Huiles essentielles', aerosols: 'Aérosols et parfums' },
    // Races ou types : caractéristiques préremplies (modifiables)
    races: {
      chien: {
        'Croisé ou sans race': {}, 'Chihuahua': { taille: 'mini', poil: 'court' }, 'Yorkshire terrier': { taille: 'mini', poil: 'long' }, 'Bichon maltais': { taille: 'mini', poil: 'long' },
        'Spitz nain (Loulou de Poméranie)': { taille: 'mini', poil: 'long' }, 'Shih tzu': { taille: 'petit', poil: 'long', museauCourt: 'true' }, 'Carlin': { taille: 'petit', poil: 'court', museauCourt: 'true' },
        'Bouledogue français': { taille: 'petit', poil: 'court', museauCourt: 'true' }, 'Jack russell terrier': { taille: 'petit', poil: 'court' }, 'Teckel': { taille: 'petit', poil: 'court' },
        'Cavalier king charles': { taille: 'petit', poil: 'long' }, 'West highland white terrier': { taille: 'petit', poil: 'long' }, 'Caniche nain ou toy': { taille: 'petit', poil: 'long' },
        'Caniche moyen ou royal': { taille: 'moyen', poil: 'long' }, 'Beagle': { taille: 'moyen', poil: 'court' }, 'Cocker anglais': { taille: 'moyen', poil: 'long' }, 'Border collie': { taille: 'moyen', poil: 'long' },
        'Berger australien': { taille: 'moyen', poil: 'long' }, 'Bulldog anglais': { taille: 'moyen', poil: 'court', museauCourt: 'true' }, 'Staffordshire bull terrier': { taille: 'moyen', poil: 'court' },
        'American staffordshire terrier': { taille: 'grand', poil: 'court' }, 'Shiba inu': { taille: 'moyen', poil: 'court' }, 'Épagneul breton': { taille: 'moyen', poil: 'long' },
        'Labrador retriever': { taille: 'grand', poil: 'court' }, 'Golden retriever': { taille: 'grand', poil: 'long' }, 'Berger allemand': { taille: 'grand', poil: 'long' },
        'Berger belge malinois': { taille: 'grand', poil: 'court' }, 'Husky sibérien': { taille: 'grand', poil: 'long' }, 'Boxer': { taille: 'grand', poil: 'court', museauCourt: 'true' },
        'Dobermann': { taille: 'grand', poil: 'court' }, 'Rottweiler': { taille: 'grand', poil: 'court' }, 'Bouvier bernois': { taille: 'geant', poil: 'long' }, 'Cane corso': { taille: 'geant', poil: 'court' },
        'Dogue allemand': { taille: 'geant', poil: 'court' }, 'Dogue de Bordeaux': { taille: 'geant', poil: 'court', museauCourt: 'true' }, 'Saint-bernard': { taille: 'geant', poil: 'long' },
        'Montagne des Pyrénées': { taille: 'geant', poil: 'long' }, 'Terre-neuve': { taille: 'geant', poil: 'long' },
      },
      chat: {
        'Européen ou croisé': { poil: 'court' }, 'Maine coon': { poil: 'long' }, 'Persan': { poil: 'long', museauCourt: 'true' }, 'Exotic shorthair': { poil: 'court', museauCourt: 'true' },
        'Himalayen': { poil: 'long', museauCourt: 'true' }, 'British shorthair': { poil: 'court' }, 'Ragdoll': { poil: 'long' }, 'Sacré de Birmanie': { poil: 'long' }, 'Norvégien': { poil: 'long' },
        'Sibérien': { poil: 'long' }, 'Bengal': { poil: 'court' }, 'Siamois': { poil: 'court' }, 'Chartreux': { poil: 'court' }, 'Scottish fold': { poil: 'court' }, 'Sphynx': { poil: 'nu' },
      },
      lapin: { 'Croisé': {}, 'Nain': { tailleLapin: 'nain' }, 'Bélier nain': { tailleLapin: 'nain' }, 'Tête de lion': { tailleLapin: 'nain', poil: 'long' }, 'Angora': { tailleLapin: 'moyen', poil: 'long' }, 'Rex': { tailleLapin: 'moyen', poil: 'court' }, 'Bélier français': { tailleLapin: 'geant' }, 'Géant des Flandres': { tailleLapin: 'geant' } },
      cobaye: { 'Poil court': { poil: 'court' }, 'Abyssin': { poil: 'court' }, 'Péruvien': { poil: 'long' }, 'Shelty': { poil: 'long' }, 'Teddy': { poil: 'court' }, 'Skinny': { poil: 'nu' } },
      rongeur: { 'Hamster doré (syrien)': {}, 'Hamster russe ou nain': {}, 'Gerbille': {}, 'Rat': {}, 'Souris': {}, 'Octodon (dègue)': {} },
      oiseau: { 'Perruche ondulée': {}, 'Perruche calopsitte': {}, 'Inséparable': {}, 'Gris du Gabon': {}, 'Ara': {}, 'Canari': {}, 'Diamant mandarin': {}, 'Poule': { habitatOiseau: 'exterieur' }, 'Oiseaux du jardin': { habitatOiseau: 'exterieur' } },
      poisson: { 'Poisson rouge': { eau: 'froide' }, 'Carpe koï': { eau: 'froide' }, 'Guppy': { eau: 'tropicale' }, 'Combattant (Betta)': { eau: 'tropicale' }, 'Néon': { eau: 'tropicale' }, 'Scalaire': { eau: 'tropicale' }, 'Discus': { eau: 'tropicale' }, 'Cichlidés africains': { eau: 'tropicale' }, 'Poissons marins': { eau: 'mer' } },
      reptile: { 'Tortue terrestre': { regime: 'herbivore' }, 'Tortue aquatique': { regime: 'omnivore' }, 'Pogona': { regime: 'omnivore' }, 'Iguane vert': { regime: 'herbivore' }, 'Gecko léopard': { regime: 'insectivore' }, 'Caméléon': { regime: 'insectivore' }, 'Serpent des blés': { regime: 'carnivore' }, 'Python royal': { regime: 'carnivore' } },
      cheval: { 'Poney': {}, 'Cheval de selle': {}, 'Pur-sang ou trotteur': {}, 'Cheval de trait': {}, 'Âne': {} },
    },
    // Noms courants d'une race (sans accents ni majuscules) → nom de la liste ci-dessus :
    // « labrador » ou « golden » suffisent pour préremplir les caractéristiques.
    racesNomsCourants: {
      chien: {
        'croise': 'Croisé ou sans race', 'sans race': 'Croisé ou sans race', 'batard': 'Croisé ou sans race', 'corniaud': 'Croisé ou sans race',
        'chihuahua': 'Chihuahua', 'york': 'Yorkshire terrier', 'yorkshire': 'Yorkshire terrier', 'bichon': 'Bichon maltais', 'maltais': 'Bichon maltais',
        'spitz': 'Spitz nain (Loulou de Poméranie)', 'loulou': 'Spitz nain (Loulou de Poméranie)', 'loulou de pomeranie': 'Spitz nain (Loulou de Poméranie)', 'pomeranian': 'Spitz nain (Loulou de Poméranie)',
        'shihtzu': 'Shih tzu', 'pug': 'Carlin', 'bouledogue': 'Bouledogue français', 'frenchie': 'Bouledogue français', 'french bulldog': 'Bouledogue français',
        'jack russell': 'Jack russell terrier', 'jack russel': 'Jack russell terrier', 'jack': 'Jack russell terrier', 'teckel': 'Teckel', 'dachshund': 'Teckel',
        'cavalier': 'Cavalier king charles', 'king charles': 'Cavalier king charles', 'westie': 'West highland white terrier', 'west highland': 'West highland white terrier',
        'cocker': 'Cocker anglais', 'border': 'Border collie', 'aussie': 'Berger australien', 'bulldog': 'Bulldog anglais', 'english bulldog': 'Bulldog anglais',
        'staff': 'Staffordshire bull terrier', 'staffie': 'Staffordshire bull terrier', 'amstaff': 'American staffordshire terrier', 'shiba': 'Shiba inu',
        'epagneul breton': 'Épagneul breton', 'labrador': 'Labrador retriever', 'golden': 'Golden retriever', 'malinois': 'Berger belge malinois',
        'berger belge': 'Berger belge malinois', 'husky': 'Husky sibérien', 'doberman': 'Dobermann', 'rottweiller': 'Rottweiler', 'bouvier': 'Bouvier bernois',
        'bernois': 'Bouvier bernois', 'cane corso': 'Cane corso', 'dogue allemand': 'Dogue allemand', 'great dane': 'Dogue allemand',
        'st bernard': 'Saint-bernard', 'patou': 'Montagne des Pyrénées', 'terre neuve': 'Terre-neuve', 'terreneuve': 'Terre-neuve',
      },
      chat: {
        'europeen': 'Européen ou croisé', 'croise': 'Européen ou croisé', 'gouttiere': 'Européen ou croisé', 'chat de gouttiere': 'Européen ou croisé',
        'mainecoon': 'Maine coon', 'exotic': 'Exotic shorthair', 'british': 'British shorthair', 'birman': 'Sacré de Birmanie', 'sacre de birmanie': 'Sacré de Birmanie',
        'norvegien': 'Norvégien', 'chat des forets norvegiennes': 'Norvégien', 'siberien': 'Sibérien', 'bengale': 'Bengal', 'scottish': 'Scottish fold', 'sphinx': 'Sphynx',
      },
      lapin: { 'belier': 'Bélier nain', 'lapin nain': 'Nain', 'lapin belier': 'Bélier nain' },
      cobaye: { 'teddy': 'Teddy', 'peruvien': 'Péruvien' },
      rongeur: { 'syrien': 'Hamster doré (syrien)', 'hamster russe': 'Hamster russe ou nain', 'hamster nain': 'Hamster russe ou nain', 'degue': 'Octodon (dègue)', 'octodon': 'Octodon (dègue)' },
      oiseau: { 'calopsitte': 'Perruche calopsitte', 'cockatiel': 'Perruche calopsitte', 'gris du gabon': 'Gris du Gabon', 'perroquet gris': 'Gris du Gabon', 'mandarin': 'Diamant mandarin', 'poules': 'Poule' },
      poisson: { 'betta': 'Combattant (Betta)', 'combattant': 'Combattant (Betta)', 'koi': 'Carpe koï', 'cichlides': 'Cichlidés africains' },
      reptile: { 'iguane': 'Iguane vert', 'gecko': 'Gecko léopard' },
      cheval: { 'ane': 'Âne', 'trotteur': 'Pur-sang ou trotteur', 'pur sang': 'Pur-sang ou trotteur', 'trait': 'Cheval de trait', 'selle': 'Cheval de selle' },
    },
    // Alertes de compatibilité : « si » = point de santé, sensibilité ou réponse « question:valeur »
    regles: [
      { si: 'peau', familles: ['soins'], mots: ['parfum', 'fragrance', 'parfumé', 'linalool', 'limonene', 'sodium lauryl sulfate', 'laurylsulfate', 'huile essentielle', 'huiles essentielles', 'essential oil', 'alcohol denat', 'alcool dénaturé'], texte: 'Contient {trouve} ; {name} a la peau sensible : demandez conseil à votre vétérinaire.', source: 'sccsParfums' },
      { si: 'parfums', familles: ['soins', 'litieres'], mots: ['parfum', 'fragrance', 'parfumé', 'parfumée', 'lavande', 'senteur', 'scented', 'linalool', 'limonene'], texte: 'Produit parfumé ; vous avez signalé que {name} tolère mal les parfums.', source: 'sccsParfums' },
      { si: 'huilesEssentielles', familles: ['soins', 'litieres', 'alimentation', 'friandises'], mots: ['huile essentielle', 'huiles essentielles', 'essential oil', 'arbre à thé', 'tea tree', 'eucalyptus'], texte: 'Contient {trouve} ; vous avez signalé que {name} tolère mal les huiles essentielles.', source: 'arbreATthe' },
      { si: 'aerosols', familles: ['soins', 'litieres'], mots: ['spray', 'aérosol', 'vaporisateur', 'parfum', 'parfumée', 'fragrance'], type: 'info', texte: 'Spray ou produit parfumé : les oiseaux sont très sensibles aux aérosols et aux parfums. Ne l\'utilisez pas près de {name}.' },
      { si: 'respiration', familles: ['litieres'], mots: ['parfum', 'parfumée', 'lavande', 'senteur', 'scented', 'bentonite', 'argile', 'silice', 'clay', 'copeaux', 'sciure'], sauf: ['sans poussière', 'dépoussiéré', 'dust free', 'low dust'], texte: 'Litière parfumée, minérale ou en copeaux ; {name} a des problèmes respiratoires.', source: 'asthmeFelin' },
      { si: 'silhouette:surpoids', familles: ['friandises'], mots: ['sucre', 'sucres', 'sirop', 'mélasse', 'miel', 'sugar', 'glucose', 'graisse', 'graisses', 'huile', 'fat'], texte: 'Friandise contenant {trouve} ; {name} est en surpoids : à donner avec modération.', source: 'nrc2006' },
      { si: 'diabete', familles: ['alimentation', 'friandises'], mots: ['sucre', 'sucres', 'sirop', 'mélasse', 'miel', 'sugar', 'glucose', 'dextrose', 'fructose', 'caramel'], texte: 'Contient des sucres ajoutés ({trouve}) ; {name} est diabétique : demandez l\'avis de votre vétérinaire.', source: 'nrc2006' },
      { si: 'metabolique', familles: ['alimentation', 'friandises'], mots: ['sucre', 'sucres', 'mélasse', 'sirop', 'céréales', 'avoine', 'orge', 'maïs', 'blé', 'amidon', 'floconné', 'floconnés'], texte: 'Contient {trouve} ; {name} est sensible à l\'amidon et aux sucres : demandez l\'avis de votre vétérinaire.', source: 'nrc2007' },
      { si: 'machonneur:true', familles: ['jouets'], mots: ['ficelle', 'fil', 'plume', 'plumes', 'élastique', 'grelot', 'clochette', 'peluche', 'string', 'feather'], texte: 'Petites pièces ou fils ({trouve}) ; {name} mâchonne beaucoup : risque d\'ingestion.', source: 'corpsEtrangers' },
      { si: 'gestation:true', familles: ['soins'], type: 'info', texte: 'Pendant la gestation ou l\'allaitement, demandez l\'avis de votre vétérinaire avant d\'utiliser un soin ou un antiparasitaire.' },
      { si: 'taille:mini', familles: ['alimentation', 'friandises'], mots: ['grande race', 'grandes races', 'large breed', 'maxi', 'giant', 'géant'], texte: 'Formulé pour les grands chiens ; {name} est de petit gabarit (taille des croquettes, ration).' },
      { si: 'taille:petit', familles: ['alimentation', 'friandises'], mots: ['grande race', 'grandes races', 'large breed', 'maxi', 'giant', 'géant'], texte: 'Formulé pour les grands chiens ; {name} est de petit gabarit (taille des croquettes, ration).' },
      { si: 'taille:grand', familles: ['alimentation'], mots: ['mini', 'small breed', 'petite race', 'petites races', 'toy', 'x-small'], texte: 'Formulé pour les petits chiens ; {name} est de grand gabarit.' },
      { si: 'taille:geant', familles: ['alimentation'], mots: ['mini', 'small breed', 'petite race', 'petites races', 'toy', 'x-small'], texte: 'Formulé pour les petits chiens ; {name} est de très grand gabarit.' },
      { si: 'taille:grand', familles: ['alimentation'], ageMaxMois: 18, absents: ['grande race', 'grandes races', 'large breed', 'maxi', 'giant', 'géant'], type: 'info', texte: 'Chiot de grand gabarit : la FEDIAF recommande des apports en calcium adaptés à la croissance des grandes races. Vérifiez que l\'aliment est formulé pour elles.', source: 'fediaf' },
      { si: 'taille:geant', familles: ['alimentation'], ageMaxMois: 24, absents: ['grande race', 'grandes races', 'large breed', 'maxi', 'giant', 'géant'], type: 'info', texte: 'Chiot de très grand gabarit : la FEDIAF recommande des apports en calcium adaptés à la croissance des grandes races. Vérifiez que l\'aliment est formulé pour elles.', source: 'fediaf' },
      { si: 'foin:false', familles: ['alimentation', 'friandises'], type: 'info', texte: 'Le foin à volonté est la base de l\'alimentation de {name} : il use les dents et fait fonctionner la digestion.', source: 'lapinNutrition' },
      { si: 'regime:herbivore', familles: ['alimentation', 'friandises'], premier: ['viande', 'poisson', 'insecte', 'insectes', 'ver', 'vers', 'grillon', 'crevette', 'gammare', 'poulet', 'meat', 'fish', 'insect', 'shrimp'], texte: 'Premier ingrédient d\'origine animale ({trouve}) ; {name} a un régime herbivore.', source: 'reptiles' },
      { si: 'regime:carnivore', familles: ['alimentation'], premier: ['luzerne', 'foin', 'légumes', 'fruits', 'pissenlit', 'trèfle', 'alfalfa', 'vegetables'], texte: 'Premier ingrédient végétal ({trouve}) ; {name} a un régime carnivore.', source: 'reptiles' },
      { si: 'regime:insectivore', familles: ['alimentation'], premier: ['luzerne', 'foin', 'légumes', 'fruits', 'pissenlit', 'trèfle', 'alfalfa', 'vegetables'], texte: 'Premier ingrédient végétal ({trouve}) ; {name} est insectivore.', source: 'reptiles' },
      { si: 'eau:froide', familles: ['alimentation'], mots: ['tropical', 'tropicaux', 'discus', 'cichlidés', 'cichlid', 'marin', 'eau de mer', 'marine'], texte: 'Formulé pour un autre type d\'aquarium ({trouve}) ; {name} vit en eau douce froide.' },
      { si: 'eau:tropicale', familles: ['alimentation'], mots: ['poisson rouge', 'poissons rouges', 'goldfish', 'koï', 'koi', 'bassin', 'marin', 'eau de mer', 'marine'], texte: 'Formulé pour un autre type d\'aquarium ({trouve}) ; {name} vit en eau douce tropicale.' },
      { si: 'eau:mer', familles: ['alimentation'], mots: ['poisson rouge', 'poissons rouges', 'goldfish', 'koï', 'koi', 'bassin', 'eau douce', 'tropical', 'tropicaux'], texte: 'Formulé pour l\'eau douce ({trouve}) ; {name} vit en eau de mer.' },
    ],
    // Mots d'étiquette pour les futures recommandations (produits qui annoncent cet usage)
    usages: {
      sterilise: ['stérilisé', 'stérilisée', 'sterilised', 'sterilized', 'neutered', 'castré'],
      surpoids: ['light', 'allégé', 'weight', 'poids', 'surpoids', 'diet'],
      digestion: ['digestion', 'digestive', 'sensitive', 'intestinal', 'sensible'],
      urinaire: ['urinary', 'urinaire'], reins: ['renal', 'rénal', 'kidney'], articulations: ['mobility', 'mobilité', 'articulations', 'joint'],
      dents: ['dental', 'dentaire', 'oral'], peau: ['skin', 'peau', 'dermato', 'derma', 'pelage', 'coat'], bouleDePoils: ['hairball', 'boules de poils'],
      senior: ['senior', 'mature', '7+', '8+', '11+'], petitGabarit: ['mini', 'small', 'petite race', 'x-small'], grandGabarit: ['maxi', 'large', 'grande race', 'giant'],
      interieur: ['indoor', 'intérieur', 'appartement'], poilLong: ['long hair', 'poil long', 'longhair'],
    },
    rappelVeto: 'Ces suggestions reposent sur ce qu\'annonce l\'étiquette des produits. Elles ne remplacent pas l\'avis de votre vétérinaire, surtout en cas de maladie.',
  },

  // Mentions d'origine non précisée : elles ne permettent pas d'exclure un allergène (règl. 767/2009, catégories d'ingrédients)
  allergenVague: {
    viande: ['viandes et sous-produits animaux', 'viande et sous-produits animaux', 'sous-produits animaux', 'protéines animales', 'proteines animales', 'protéines animales déshydratées', 'viandes', 'viande', 'graisses animales', 'graisse animale', 'meat and animal derivatives', 'animal derivatives', 'animal protein', 'meat', 'animal fat', 'fleisch und tierische nebenerzeugnisse', 'tierische nebenerzeugnisse', 'fleisch', 'carni e derivati', 'carne', 'vlees'],
    volaille: ['volaille', 'volailles', 'poultry', 'geflügel', 'pollame', 'aves', 'gevogelte', 'fleisch und tierische nebenerzeugnisse', 'tierische nebenerzeugnisse', 'fleisch', 'carni e derivati', 'carne', 'vlees', 'viandes et sous-produits animaux', 'viande et sous-produits animaux', 'sous-produits animaux', 'protéines animales', 'proteines animales', 'protéines animales déshydratées', 'viandes', 'viande', 'graisses animales', 'graisse animale', 'meat and animal derivatives', 'animal derivatives', 'animal protein', 'meat', 'animal fat'],
    poisson: ['poissons et sous-produits de poissons', 'fish and fish derivatives'],
    lait: ['lait et sous-produits du lait', 'milk and milk derivatives'],
    oeuf: ['œufs et sous-produits d\'œufs', 'oeufs et sous-produits d\'oeufs', 'egg and egg derivatives'],
    cereale: ['céréales', 'cereales', 'cereals'],
  },
  allergens: {
    // « Volaille » peut désigner du poulet, de la dinde ou du canard : à vérifier (pas d'affirmation)
    poulet: { label: 'du poulet', words: ['poulet', 'poulets', 'chicken', 'huhn', 'hühner', 'hühnchen', 'hähnchen', 'hühnerfleisch', 'hühnerherzen', 'hühnerleber', 'hühnermagen', 'hühnerhälse', 'pollo', 'frango', 'kip', 'kippenvlees'], vague: 'volaille' },
    boeuf: { label: 'du bœuf', words: ['bœuf', 'boeuf', 'beef', 'rind', 'rindfleisch', 'rinderherz', 'rinderleber', 'manzo', 'vacuno', 'ternera', 'rund', 'rundvlees'], vague: 'viande' },
    porc: { label: 'du porc', words: ['porc', 'pork', 'schwein', 'schweinefleisch', 'maiale', 'suino', 'cerdo', 'varken', 'varkensvlees'], vague: 'viande' },
    agneau: { label: 'de l\'agneau', words: ['agneau', 'lamb', 'mouton', 'lamm', 'lammfleisch', 'agnello', 'cordero', 'lamsvlees'], vague: 'viande' },
    poisson: { label: 'du poisson', words: ['poisson', 'poissons', 'saumon', 'thon', 'truite', 'hareng', 'sardine', 'cabillaud', 'fish', 'salmon', 'tuna', 'fisch', 'lachs', 'thunfisch', 'hering', 'forelle', 'pesce', 'salmone', 'tonno', 'pescado', 'salmón', 'atún', 'zalm', 'tonijn'] },
    oeuf: { label: 'de l\'œuf', words: ['œuf', 'oeuf', 'œufs', 'oeufs', 'egg', 'eggs', 'eier', 'vollei', 'eipulver', 'uovo', 'uova', 'huevo', 'eieren'], vague: 'oeuf' },
    lait: { label: 'du lait', words: ['lait', 'lactosérum', 'fromage', 'milk', 'whey', 'cheese', 'produits laitiers', 'milch', 'käse', 'molke', 'latte', 'formaggio', 'leche', 'queso', 'melk', 'kaas'], vague: 'lait' },
    ble: { label: 'du blé', words: ['blé', 'ble', 'wheat', 'gluten de blé', 'farine de blé', 'weizen', 'frumento', 'trigo', 'tarwe'], vague: 'cereale' },
    mais: { label: 'du maïs', words: ['maïs', 'mais', 'corn', 'maize'], vague: 'cereale' },
    soja: { label: 'du soja', words: ['soja', 'soy', 'soya', 'soia'] },
  },

  // Composition
  composition: {
    alimentation: { firstIngredient: 12, named: 8, percentages: 5, noSugar: 5 },
    friandises: { firstIngredient: 20, named: 15, percentages: 10 },
    vagueThreshold: 1,            // nombre d'ingrédients vagues toléré avant la pénalité
    vaguePenaltyPer: 3,
    source: { firstIngredient: 'nrc2006', named: 'reg767', percentages: 'reg767', noSugar: 'nrc2006' },
    noSugarByDiet: { herbivore: 'lapinNutrition', granivore: 'koutsos2001' },
  },
  firstIngredientGood: {
    carnivore: ['viande', 'poulet', 'boeuf', 'bœuf', 'dinde', 'canard', 'agneau', 'porc', 'lapin', 'saumon', 'poisson', 'thon', 'truite', 'hareng', 'sardine', 'maquereau', 'anchois', 'cabillaud', 'colin', 'merlan', 'lieu', 'crevette', 'cerf', 'gibier', 'sanglier', 'caille', 'oie', 'veau', 'cheval', 'kangourou', 'autruche', 'foie', 'coeur', 'cœur', 'abats', 'insecte', 'volaille', 'chair', 'poulets', 'chicken', 'beef', 'turkey', 'duck', 'lamb', 'pork', 'salmon', 'fish', 'meat', 'tuna', 'sardine', 'mackerel', 'herring', 'venison', 'liver', 'rabbit', 'whitefish', 'trout', 'cod', 'rind', 'huhn', 'hühner', 'hähnchen', 'lamm', 'lachs', 'fleisch', 'geflügel', 'pute', 'ente', 'wildfleisch', 'pollo', 'manzo', 'agnello', 'tacchino', 'anatra', 'salmone', 'carne', 'kip', 'rund', 'eend', 'kalkoen', 'bovin', 'porcin', 'ovin', 'kipfilet', 'anchovy', 'anchovies', 'protéines animales', 'fisch', 'thunfisch', 'rindfleisch', 'pesce', 'tonno'],
    'carnivore-omnivore': ['viande', 'poulet', 'boeuf', 'bœuf', 'dinde', 'canard', 'agneau', 'porc', 'lapin', 'saumon', 'poisson', 'thon', 'truite', 'hareng', 'sardine', 'maquereau', 'anchois', 'cabillaud', 'colin', 'merlan', 'lieu', 'crevette', 'cerf', 'gibier', 'sanglier', 'caille', 'oie', 'veau', 'cheval', 'kangourou', 'autruche', 'foie', 'coeur', 'cœur', 'abats', 'insecte', 'volaille', 'chair', 'poulets', 'chicken', 'beef', 'turkey', 'duck', 'lamb', 'pork', 'salmon', 'fish', 'meat', 'tuna', 'sardine', 'mackerel', 'herring', 'venison', 'liver', 'rabbit', 'whitefish', 'trout', 'cod', 'rind', 'huhn', 'hühner', 'hähnchen', 'lamm', 'lachs', 'fleisch', 'geflügel', 'pute', 'ente', 'wildfleisch', 'pollo', 'manzo', 'agnello', 'tacchino', 'anatra', 'salmone', 'carne', 'kip', 'rund', 'eend', 'kalkoen', 'bovin', 'porcin', 'ovin', 'kipfilet', 'anchovy', 'anchovies', 'protéines animales', 'fisch', 'thunfisch', 'rindfleisch', 'pesce', 'tonno'],
    herbivore: ['foin', 'fléole', 'luzerne', 'herbe', 'herbes', 'graminées', 'fibres de fléole', 'prairie', 'hay', 'timothy', 'alfalfa'],
    omnivore: [],
    granivore: [],
    variable: [],
  },
  // Autres ingrédients principaux reconnus pour les carnivores : seuls ceux-là permettent d'écrire « peu adapté ».
  // Un premier élément absent des deux listes (étiquette mal lue, langue non couverte) → ingrédient principal inconnu, pas de note.
  firstIngredientAutres: ['céréales', 'céréale', 'cereal', 'cereals', 'grain', 'grains', 'getreide', 'cereali', 'cereales', 'granen', 'korn', 'riz', 'rice', 'reis', 'riso', 'arroz', 'rijst', 'maïs', 'corn', 'maize', 'mais', 'blé', 'wheat', 'weizen', 'orge', 'barley', 'avoine', 'oats', 'oat', 'hafer', 'seigle', 'épeautre', 'sorgho', 'millet', 'quinoa', 'sarrasin', 'gluten', 'soja', 'soy', 'soya', 'pois', 'pea', 'peas', 'erbsen', 'lentilles', 'lentils', 'féverole', 'lupin', 'pomme de terre', 'pommes de terre', 'potato', 'potatoes', 'kartoffel', 'kartoffeln', 'patate douce', 'patates douces', 'sweet potato', 'manioc', 'tapioca', 'amidon', 'starch', 'stärke', 'fécule', 'farine', 'flour', 'légume', 'légumes', 'vegetables', 'gemüse', 'verdure', 'carotte', 'carottes', 'carrot', 'potiron', 'courge', 'betterave', 'fruit', 'fruits', 'pomme', 'pommes', 'apple', 'banane', 'arachide', 'cacahuète', 'noix de coco', 'sucre', 'sucres', 'sugar', 'zucker', 'mélasse', 'miel', 'glycérine', 'glycérol', 'glycerine', 'glycerin', 'huile', 'huiles', 'graisse', 'graisses', 'oil', 'oils', 'fat', 'fats', 'fette', 'lait', 'laits', 'laitiers', 'laiterie', 'milk', 'milch', 'dairy', 'yaourt', 'yogurt', 'fromage', 'cheese', 'käse', 'crème', 'oeuf', 'oeufs', 'egg', 'eggs', 'sous-produits', 'by-products', 'derivatives', 'nebenerzeugnisse', 'sottoprodotti', 'subproductos', 'bijproducten', 'levure', 'levures', 'yeast', 'eau', 'water', 'wasser', 'bouillon', 'broth', 'gélatine', 'collagène', 'cellulose', 'minéraux', 'substances minérales', 'minerals', 'sel', 'salt', 'protéines', 'protéine', 'protein', 'proteins', 'malt', 'herbe', 'herbes', 'herbe à chat', 'cataire', 'plantes', 'algues', 'son', 'pain', 'biscuit', 'fibres'],
  firstIngredientSource: {
    carnivore: 'nrc2006', 'carnivore-omnivore': 'nrc2006', herbivore: 'lapinNutrition',
  },
  vagueIngredients: ['viandes et sous-produits animaux', 'sous-produits animaux', 'sous-produits d\'origine animale', 'sous-produits d\'origine végétale', 'céréales', 'extraits de protéines végétales', 'substances minérales', 'légumes', 'poissons et sous-produits de poissons', 'huiles et graisses', 'produits de boulangerie', 'sucres', 'meat and animal derivatives', 'animal derivatives', 'cereals', 'vegetable protein extracts', 'derivatives of vegetable origin',
    // Mêmes catégories d'étiquetage (règlement (CE) n° 767/2009) en anglais, allemand, néerlandais, italien et espagnol
    'meat and animal by-products', 'fleisch und tierische nebenerzeugnisse', 'vlees en dierlijke bijproducten', 'carni e derivati', 'carnes y subproductos animales',
    'vegetable by-products', 'pflanzliche nebenerzeugnisse', 'plantaardige bijproducten', 'bijproducten van plantaardige oorsprong', 'sottoprodotti di origine vegetale', 'subproductos de origen vegetal',
    'getreide', 'granen', 'cereali',
    'pflanzliche eiweißextrakte', 'plantaardige eiwitextracten', 'estratti di proteine vegetali', 'extractos de proteínas vegetales',
    'minerals', 'mineralstoffe', 'mineralen', 'sostanze minerali', 'sustancias minerales',
    'vegetables', 'gemüse', 'groenten', 'verduras',
    'fish and fish derivatives', 'fisch und fischnebenerzeugnisse', 'vis en visbijproducten', 'pesci e sottoprodotti dei pesci', 'pescados y subproductos de pescado',
    'oils and fats', 'öle und fette', 'oliën en vetten', 'oli e grassi', 'aceites y grasas',
    'sugars', 'suikers', 'zuccheri', 'azúcares'],

  addedSugars: ['sucre', 'sucres', 'socker', 'zucker', 'azúcar', 'zucchero', 'glucose', 'sirop', 'caramel', 'mélasse', 'dextrose', 'fructose', 'saccharose', 'miel', 'sugar', 'molasses', 'honey', 'syrup', 'suiker', 'suikers', 'zuccheri', 'azúcares'],
  // Traduction à l'affichage des mots anglais reconnus
  displayFr: {
    'meat and animal by-products': 'viandes et sous-produits animaux', 'fleisch und tierische nebenerzeugnisse': 'viandes et sous-produits animaux', 'vlees en dierlijke bijproducten': 'viandes et sous-produits animaux', 'carni e derivati': 'viandes et sous-produits animaux', 'carnes y subproductos animales': 'viandes et sous-produits animaux',
    'vegetable by-products': 'sous-produits d\'origine végétale', 'pflanzliche nebenerzeugnisse': 'sous-produits d\'origine végétale', 'plantaardige bijproducten': 'sous-produits d\'origine végétale', 'bijproducten van plantaardige oorsprong': 'sous-produits d\'origine végétale', 'sottoprodotti di origine vegetale': 'sous-produits d\'origine végétale', 'subproductos de origen vegetal': 'sous-produits d\'origine végétale',
    'getreide': 'céréales', 'granen': 'céréales', 'cereali': 'céréales',
    'pflanzliche eiweißextrakte': 'extraits de protéines végétales', 'plantaardige eiwitextracten': 'extraits de protéines végétales', 'estratti di proteine vegetali': 'extraits de protéines végétales', 'extractos de proteínas vegetales': 'extraits de protéines végétales',
    'minerals': 'substances minérales', 'mineralstoffe': 'substances minérales', 'mineralen': 'substances minérales', 'sostanze minerali': 'substances minérales', 'sustancias minerales': 'substances minérales',
    'vegetables': 'légumes', 'gemüse': 'légumes', 'groenten': 'légumes', 'verduras': 'légumes',
    'fish and fish derivatives': 'poissons et sous-produits de poissons', 'fisch und fischnebenerzeugnisse': 'poissons et sous-produits de poissons', 'vis en visbijproducten': 'poissons et sous-produits de poissons', 'pesci e sottoprodotti dei pesci': 'poissons et sous-produits de poissons', 'pescados y subproductos de pescado': 'poissons et sous-produits de poissons',
    'eucalyptus globulus oil': 'huile essentielle d\'eucalyptus', 'mentha piperita oil': 'huile essentielle de menthe',
    'oils and fats': 'huiles et graisses', 'öle und fette': 'huiles et graisses', 'oliën en vetten': 'huiles et graisses', 'oli e grassi': 'huiles et graisses', 'aceites y grasas': 'huiles et graisses',
    'sugars': 'sucres', 'suikers': 'sucres', 'zuccheri': 'sucres', 'azúcares': 'sucres',
    natriumchlorid: 'chlorure de sodium', salz: 'sel', zout: 'sel', suiker: 'sucre', zucker: 'sucre', socker: 'sucre', zucchero: 'sucre', 'azúcar': 'sucre',
    sugar: 'sucre', molasses: 'mélasse', honey: 'miel', syrup: 'sirop', salt: 'sel', 'sodium chloride': 'chlorure de sodium', clay: 'argile', wood: 'bois', paper: 'papier', corn: 'maïs', silica: 'silice', hemp: 'chanvre', rubber: 'caoutchouc', cotton: 'coton', 'stainless steel': 'acier inoxydable', cereals: 'céréales', 'meat and animal derivatives': 'viandes et sous-produits animaux', 'animal derivatives': 'sous-produits animaux', 'vegetable protein extracts': 'extraits de protéines végétales', 'derivatives of vegetable origin': 'sous-produits d\'origine végétale', fragrance: 'parfum', scented: 'parfumée', pine: 'pin', cedar: 'cèdre' },
  saltWords: ['sel', 'chlorure de sodium', 'salt', 'sodium chloride', 'salz', 'zout', 'natriumchlorid', 'cloruro di sodio', 'cloruro de sodio'],

  // Friandises : sucres, sel, graisses (35 points)
  treats: {
    sugarPenalty: 15, saltPenalty: 10, fatPenalty: 10, fatMaxDM: 25,
    source: { sugar: 'nrc2006', salt: 'nrc2006', fat: 'nrc2006' },
  },

  // Règles par régime / espèce (pénalités sur la composition, en points)
  speciesRules: [
    { id: 'seedMixHerbivore', diets: ['herbivore'], words: ['mélange de graines', 'graines de tournesol', 'tournesol', 'arachide', 'cacahuète', 'maïs soufflé', 'flocons', 'muesli'], penalty: 12, capNutrition: true, source: 'prebble2014', text: 'Mélange de type muesli ou graines : associé au tri sélectif et à une ration déséquilibrée chez le lapin' },
    { id: 'seedMixBird', species: ['oiseau'], words: ['mélange de graines', 'graines de tournesol', 'tournesol', 'arachide', 'cacahuète'], unless: ['extrudé', 'extrude', 'granulés complets', 'pellets', 'monocomposant'], penalty: 15, capNutrition: true, source: 'koutsos2001', text: 'Mélange de graines grasses : apport déséquilibré (graisses élevées, carences possibles) chez les psittacidés' },
    { id: 'vitaminC', species: ['cobaye'], requireAny: ['vitamine c', 'acide ascorbique', 'ascorbyl', 'e300', 'e301', 'e304', '3a300', '3a312'], penalty: 12, capNutrition: true, source: 'nrc1995', text: 'Vitamine C non déclarée : le cobaye ne la synthétise pas et doit la trouver dans sa ration' },
    { id: 'taurine', species: ['chat'], completeOnly: true, requireAny: ['taurine'], penalty: 6, source: 'fediaf', text: 'Taurine non déclarée : nutriment indispensable au chat' },
    { id: 'ferretPlant', species: ['furet'], firstWords: ['maïs', 'blé', 'riz', 'céréales', 'pois', 'pomme de terre', 'corn', 'wheat', 'rice'], penalty: 12, source: 'furet', text: 'Premier ingrédient végétal pour un carnivore strict' },
  ],

  // Additifs : classes de prudence (jamais « toxique » pour un additif autorisé)
  additives: {
    classes: {
      surveiller: { label: 'à surveiller (vigilance renforcée)', penalty: 8 },
      limiter: { label: 'à surveiller (vigilance modérée)', penalty: 4 },
      neutre: { label: 'sans réserve connue', penalty: 0 },
    },
    list: {
      e320: { name: 'BHA', classe: 'surveiller', source: 'efsaBha' },
      e321: { name: 'BHT', classe: 'surveiller', source: 'efsaBht' },
      e171: { name: 'Dioxyde de titane', classe: 'surveiller', source: 'efsaTio2' },
      e102: { name: 'Tartrazine', classe: 'surveiller', source: 'azoiques' },
      e110: { name: 'Jaune orangé S', classe: 'surveiller', source: 'azoiques' },
      e122: { name: 'Azorubine', classe: 'surveiller', source: 'azoiques' },
      e124: { name: 'Ponceau 4R', classe: 'surveiller', source: 'azoiques' },
      e129: { name: 'Rouge allura AC', classe: 'surveiller', source: 'azoiques' },
      e150d: { name: 'Caramel au sulfite d\'ammonium', classe: 'surveiller', source: 'efsaCaramel' },
      e200: { name: 'Acide sorbique', classe: 'limiter', source: 'efsaAdditifs' },
      e202: { name: 'Sorbate de potassium', classe: 'limiter', source: 'efsaAdditifs' },
      e210: { name: 'Acide benzoïque', classe: 'limiter', source: 'benzoateChat' },
      e211: { name: 'Benzoate de sodium', classe: 'limiter', source: 'benzoateChat' },
      e250: { name: 'Nitrite de sodium', classe: 'limiter', source: 'efsaAdditifs' },
      e310: { name: 'Gallate de propyle', classe: 'limiter', source: 'efsaAdditifs' },
      e407: { name: 'Carraghénanes', classe: 'limiter', source: 'efsaCarraghenanes' },
      e1520: { name: 'Propylène glycol', classe: 'limiter', source: 'efsaAdditifs' },
      e621: { name: 'Glutamate monosodique', classe: 'limiter', source: 'efsaAdditifs' },
      e150a: { name: 'Caramel ordinaire', classe: 'limiter', source: 'efsaCaramel' },
      e133: { name: 'Bleu brillant FCF', classe: 'limiter', source: 'efsaAdditifs' },
      e306: { name: 'Tocophérols', classe: 'neutre' },
      e307: { name: 'Alpha-tocophérol', classe: 'neutre' },
      e300: { name: 'Acide ascorbique', classe: 'neutre' },
      e330: { name: 'Acide citrique', classe: 'neutre' },
      e392: { name: 'Extraits de romarin', classe: 'neutre' },
      e412: { name: 'Gomme guar', classe: 'neutre' },
      e440: { name: 'Pectines', classe: 'neutre' },
      e170: { name: 'Carbonate de calcium', classe: 'neutre' },
    },
    // Additifs dont l'usage n'est pas autorisé dans l'UE en alimentation animale → score plafonné (caps.banned)
    bannedEU: {
      e324: { name: 'Éthoxyquine', source: 'ethoxyquine' },
    },
    textAliases: {
      'bha': 'e320', 'bht': 'e321', 'éthoxyquine': 'e324', 'ethoxyquine': 'e324', 'ethoxyquin': 'e324',
      'dioxyde de titane': 'e171', 'propylène glycol': 'e1520', 'propylene glycol': 'e1520', 'sorbate de potassium': 'e202',
      'carraghénane': 'e407', 'carraghénanes': 'e407', 'carrageenan': 'e407', 'glutamate monosodique': 'e621', 'tartrazine': 'e102',
    },
  },

  // Substances toxiques par espèce : alerte factuelle + score plafonné (caps.toxic)
  toxics: {
    chat: [
      { words: ['perméthrine', 'permethrin'], label: 'de la perméthrine', source: 'permethrineChat' },
      { words: ['arbre à thé', 'tea tree', 'melaleuca'], label: 'de l\'huile essentielle d\'arbre à thé', source: 'arbreATthe' },
      { words: ['paracétamol', 'acetaminophen'], label: 'du paracétamol', source: 'aspca' },
      { words: ['propylène glycol', 'propylene glycol', 'e1520'], label: 'du propylène glycol', text: 'Contient du propylène glycol : son usage est interdit dans les aliments pour chats aux États-Unis ({source}), en raison de ses effets sur les globules rouges du chat.', source: 'propyleneGlycolChat' },
      { words: ['oignon', 'oignons', 'ail', 'onion', 'garlic', 'poireau', 'leek', 'knoblauch', 'zwiebel', 'zwiebeln', 'lauch', 'knoflook', 'aglio', 'cipolla', 'cebolla'], label: 'de l\'oignon ou de l\'ail (genre Allium)', source: 'allium' },
      { words: ['huile essentielle d\'eucalyptus', 'huile essentielle de menthe', 'huile essentielle de cannelle', 'huile essentielle de citron', 'huile essentielle d\'orange', 'huile essentielle de clou de girofle', 'eucalyptus globulus oil', 'mentha piperita oil'], label: 'une huile essentielle signalée comme mal tolérée par le chat', text: 'Contient de l\'{trouve}, mal tolérée par le chat selon {source}.', source: 'aspca' },
    ],
    chien: [
      { words: ['xylitol', 'e967'], label: 'du xylitol', source: 'xylitolChien' },
      { words: ['chocolat', 'cacao', 'théobromine', 'chocolate', 'cocoa', 'schokolade', 'kakao', 'cioccolato'], except: ['beurre de cacao', 'cocoa butter'], label: 'du chocolat ou du cacao (théobromine)', source: 'efsaTheobromine' },
      { words: ['raisin', 'raisins', 'raisins secs', 'grape', 'grapes', 'raisins sultanines'], except: ['pépins de raisin', 'grape seed', ...EXTRAITS_RAISIN], label: 'du raisin', source: 'raisinChien' },
      { words: ['oignon', 'oignons', 'ail', 'onion', 'garlic', 'poireau', 'leek', 'knoblauch', 'zwiebel', 'zwiebeln', 'lauch', 'knoflook', 'aglio', 'cipolla', 'cebolla'], label: 'de l\'oignon ou de l\'ail (genre Allium)', source: 'allium' },
      { words: ['noix de macadamia', 'macadamia'], label: 'de la noix de macadamia', source: 'macadamia' },
      { words: ['arbre à thé', 'tea tree', 'melaleuca'], label: 'de l\'huile essentielle d\'arbre à thé', source: 'arbreATthe' },
    ],
    lapin: [
      { words: ['chocolat', 'cacao', 'chocolate', 'cocoa'], except: ['beurre de cacao', 'cocoa butter'], label: 'du chocolat ou du cacao (théobromine)', source: 'efsaTheobromine' },
      { words: ['avocat', 'avocado'], label: 'de l\'avocat', source: 'aspca' },
    ],
    cobaye: [
      { words: ['chocolat', 'cacao', 'chocolate', 'cocoa'], except: ['beurre de cacao', 'cocoa butter'], label: 'du chocolat ou du cacao (théobromine)', source: 'efsaTheobromine' },
      { words: ['avocat', 'avocado'], label: 'de l\'avocat', source: 'aspca' },
    ],
    chinchilla: [{ words: ['chocolat', 'cacao', 'chocolate', 'cocoa'], except: ['beurre de cacao', 'cocoa butter'], label: 'du chocolat ou du cacao (théobromine)', source: 'efsaTheobromine' }],
    rongeur: [
      { words: ['chocolat', 'cacao', 'chocolate', 'cocoa'], except: ['beurre de cacao', 'cocoa butter'], label: 'du chocolat ou du cacao (théobromine)', source: 'efsaTheobromine' },
      { words: ['avocat', 'avocado'], label: 'de l\'avocat', source: 'aspca' },
    ],
    furet: [{ words: ['chocolat', 'cacao', 'chocolate', 'cocoa'], except: ['beurre de cacao', 'cocoa butter'], label: 'du chocolat ou du cacao (théobromine)', source: 'efsaTheobromine' }],
    oiseau: [
      { words: ['avocat', 'avocado'], label: 'de l\'avocat', source: 'aspca' },
      { words: ['chocolat', 'cacao', 'chocolate', 'cocoa'], except: ['beurre de cacao', 'cocoa butter'], label: 'du chocolat ou du cacao (théobromine)', source: 'efsaTheobromine' },
    ],
    poisson: [],
    reptile: [],
    cheval: [
      { words: ['monensin', 'monensine', 'lasalocide', 'salinomycine', 'narasin'], label: 'un anticoccidien ionophore', source: 'ionophores' },
      { words: ['chocolat', 'cacao', 'théobromine'], except: ['beurre de cacao', 'cocoa butter'], label: 'du chocolat ou du cacao (théobromine)', source: 'efsaTheobromine' },
    ],
  },

  // Points de vigilance : information sourcée affichée sur la fiche, sans aucun effet sur le score
  vigilance: {
    chien: [
      // L'extrait n'est pas le fruit : les intoxications publiées concernent des raisins mangés entiers (raisinChien)
      { words: EXTRAITS_RAISIN, text: 'Contient un extrait de raisin (et non le fruit). Pour cet extrait utilisé comme arôme, l\'{source} n\'a pas pu établir de teneur sans risque pour le chien ; il est autorisé pour les autres espèces. Information sans effet sur le score.', source: 'extraitRaisin' },
    ],
  },

  // Soins et hygiène : ingrédients à risque (60 points)
  careRisks: [
    { words: ['méthylisothiazolinone', 'methylisothiazolinone', 'methylchloroisothiazolinone'], label: 'Isothiazolinones', penalty: 20, d: 'Conservateurs reconnus comme allergisants', source: 'isothiazolinones' },
    { words: ['formaldéhyde', 'formaldehyde', 'dmdm hydantoin', 'bronopol', 'quaternium-15', 'imidazolidinyl urea', 'diazolidinyl urea'], label: 'Formaldéhyde ou libérateur de formaldéhyde', penalty: 20, d: 'Le formaldéhyde a une classification harmonisée Carc. 1B dans l\'UE', source: 'formaldehyde' },
    { words: ['parfum', 'fragrance', 'parfumé', 'linalool', 'limonene', 'citronellol', 'geraniol'], label: 'Parfum ajouté', penalty: 10, d: 'Les parfums comptent des allergènes connus', source: 'sccsParfums' },
    { words: ['sodium lauryl sulfate', 'laurylsulfate de sodium', 'laurylsulfate'], label: 'Laurylsulfate de sodium', penalty: 8, d: 'Tensioactif classé irritant pour la peau et les yeux', source: 'sls' },
    { words: ['propylparaben', 'butylparaben', 'isopropylparaben', 'isobutylparaben', 'phenylparaben', 'benzylparaben', 'pentylparaben'], label: 'Parabènes à longue chaîne', penalty: 6, d: 'Conservateurs restreints ou interdits dans les cosmétiques de l\'UE', source: 'parabenes' },
    { words: ['huile essentielle', 'huiles essentielles', 'essential oil'], label: 'Huiles essentielles', penalty: 8, d: 'Certaines huiles essentielles sont mal tolérées par les animaux', source: 'arbreATthe' },
  ],
  care: {
    speciesDeclared: 20, speciesMissing: 10,
    fullList: 20, partialList: 10, noList: 0, fullListMinItems: 3,
    // Termes qui regroupent plusieurs ingrédients sans les nommer : la composition n'est pas complète
    vagues: ['base lavante', 'base lavante douce', 'base lactée', 'base lactée nettoyante', 'base aqueuse', 'base aqueuse nettoyante', 'agents conditionneurs', 'agents nettoyants', 'agents nettoyants doux', 'agents lavants', 'tensioactifs doux', 'excipient', 'excipients', 'conservateurs', 'émulsifiant d\'origine végétale', 'émulsifiants', 'actifs végétaux'],
    source: { adaptation: 'codeConso', transparence: 'codeConso' },
  },
  biocideWords: ['biocide', 'insecticide', 'tp18', 'tp19', 'répulsif', 'anti-puces', 'antiparasitaire externe'],
  biocideSource: 'biocides',

  // Litières
  litter: {
    perfume: ['parfum', 'parfumée', 'lavande', 'senteur', 'odeur fraîche', 'fragrance', 'scented'],
    perfumePenalty: 20, perfumeSource: 'sccsParfums',
    dustFree: ['sans poussière', 'dépoussiéré', '99 % sans poussière', '99% sans poussière', 'dust free', 'faible teneur en poussière', 'low dust'],
    dusty: ['bentonite', 'argile', 'silice', 'sépiolite', 'attapulgite', 'palygorskite', 'hormite', 'clay', 'agglomérante'], // attapulgite (palygorskite, « hormite ») : argile minérale, comme la sépiolite
    dustPenalty: 15, dustSource: 'asthmeFelin',
    clumping: ['agglomérante', 'agglomérant', 'clumping', 'bentonite'],
    clumpingSmallPenalty: 30, clumpingSource: 'litiereLapin',
    softwood: ['pin', 'cèdre', 'résineux', 'sapin', 'pine', 'cedar'],
    softwoodTreated: ['traité thermiquement', 'dépoussiéré et traité', 'heat treated', 'kiln dried', 'étuvé'],
    softwoodPenalty: 20, softwoodSource: 'resineux',
    smallAnimals: ['lapin', 'cobaye', 'chinchilla', 'rongeur', 'furet'],
    rodents: ['lapin', 'cobaye', 'chinchilla', 'rongeur'],
    materials: ['bentonite', 'silice', 'chanvre', 'lin', 'maïs', 'bois', 'papier', 'paille', 'tofu', 'blé', 'coco', 'argile', 'sépiolite', 'attapulgite', 'palygorskite', 'hormite', 'cellulose', 'pin', 'hemp', 'wood', 'paper', 'corn', 'silica', 'clay'],
    transparence: { declared: 20, missing: 5 },
  },

  // Jouets et accessoires
  toys: {
    badMaterials: [
      { words: ['pvc', 'vinyle', 'vinyl'], label: 'PVC', penalty: 20, d: 'Le PVC souple peut contenir des phtalates', source: 'phtalates' },
      { words: ['phtalate', 'phtalates', 'phthalate', 'phthalates'], label: 'Phtalates', penalty: 20, d: 'Plastifiants restreints par REACH', source: 'phtalates' },
      { words: ['bisphénol', 'bisphenol', 'bpa'], label: 'Bisphénol A', penalty: 20, d: 'Substance extrêmement préoccupante selon l\'ECHA', source: 'bisphenol' },
    ],
    // Couture d'un collier ou d'une laisse : ce n'est pas un fil libre qu'un animal peut avaler
    physicalExcept: ['fil de couture', 'fils de couture', 'sewing thread'],
    materialsExcept: ['simili cuir', 'similicuir', 'cuir synthétique', 'cuir vegan', 'faux cuir', 'imitation cuir'],
    freeClaims: ['sans phtalate', 'sans phtalates', 'sans bpa', 'sans bisphénol', 'bpa free', 'phthalate free'],
    materials: ['caoutchouc naturel', 'coton', 'bois', 'chanvre', 'jute', 'sisal', 'laine', 'feutre', 'tpr', 'nylon', 'polyamide', 'carton', 'papier kraft', 'silicone', 'acier inoxydable', 'inox', 'bambou', 'polyester', 'caoutchouc', 'cuir', 'pvc', 'vinyle', 'polypropylène', 'céramique', 'rubber', 'cotton', 'wood', 'stainless steel'],
    physicalRisks: [
      { words: ['ficelle', 'fil', 'fils', 'plume', 'plumes', 'élastique', 'grelot', 'clochette', 'string', 'feather', 'feathers'], label: 'Petites pièces ou fils', penalty: 15, d: 'Risque d\'ingestion de corps étrangers : jeu à surveiller', source: 'corpsEtrangers' },
    ],
    transparence: { declared: 20, missing: 5 },
  },

  // Informations environnementales : FAITS déclarés uniquement, aucune note ni allégation générique
  environment: {
    packaging: [
      { words: ['recyclable'], fact: 'Emballage déclaré recyclable' },
      { words: ['recyclé', 'recycled'], fact: 'Emballage déclaré en matière recyclée' },
      { words: ['recharge', 'refill', 'éco-recharge'], fact: 'Format recharge déclaré' },
      { words: ['vrac', 'bulk'], fact: 'Vendu en vrac' },
      { words: ['carton', 'cardboard'], fact: 'Emballage en carton' },
      { words: ['papier', 'kraft', 'paper'], fact: 'Emballage en papier' },
      { words: ['compostable'], fact: 'Emballage déclaré compostable' },
      // Abréviations des résines plastiques (codes d'identification, norme ISO 1043-1) : « sac triple PE », « barquette PP »
      { words: ['plastique', 'plastic', 'pe', 'pp', 'pet', 'pehd', 'pebd', 'hdpe', 'ldpe', 'pp/pe', 'polyéthylène', 'polypropylène', 'polyethylene', 'polypropylene', 'polystyrène'], fact: 'Emballage en plastique' },
      { words: ['métal', 'acier', 'aluminium', 'metal', 'steel', 'can'], fact: 'Emballage en métal' },
      { words: ['verre', 'glass'], fact: 'Emballage en verre' },
    ],
    labels: {
      'en:organic': 'Label bio (agriculture biologique)',
      'en:eu-organic': 'Logo bio de l\'Union européenne',
      'fr:ab-agriculture-biologique': 'Label AB',
      'en:ecocert': 'Certification Ecocert',
      'en:fsc': 'Label FSC',
      'en:fsc-mix': 'Label FSC Mixte',
      'en:pefc': 'Label PEFC',
      'en:nature-et-progres': 'Mention Nature & Progrès',
      'en:demeter': 'Label Demeter',
      'en:eu-ecolabel': 'Écolabel européen',
      'en:msc-certified': 'Label MSC (pêche)',
      'en:asc': 'Label ASC (aquaculture)',
    },
    labelWords: {
      'agriculture biologique': 'Label bio (agriculture biologique)',
      'label ab': 'Label AB',
      'ecocert': 'Certification Ecocert',
      'fsc': 'Label FSC',
      'pefc': 'Label PEFC',
      'demeter': 'Label Demeter',
      'écolabel européen': 'Écolabel européen',
      'msc': 'Label MSC (pêche)',
    },
    packagingDeclaredMax: 80,
    // Texte libre du vendeur non repris s'il contient une allégation environnementale générique
    // (directive UE 2024/825, applicable depuis le 27/09/2026) : racines cherchées dans le texte sans accents
    packagingClaimStems: ['ecolog', 'ecorespons', 'eco-respons', 'planete', 'environnement', 'durable', 'biodegrad', 'dechet', 'climat', 'carbone', 'green', 'nature'],
    packagingClaimWords: ['eco', 'vert', 'verte', 'responsable', 'propre', 'sain'],
    renewable: ['chanvre', 'bois', 'bambou', 'coton', 'jute', 'lin', 'papier', 'maïs', 'caoutchouc naturel', 'paille', 'sisal', 'laine', 'cellulose'],
    texts: {
      made: 'Fabriqué en {country}',
      madePlace: 'Lieu de fabrication déclaré : {place}',
      // Texte libre du vendeur quand aucun matériau connu n'y est reconnu (repris tel quel, raccourci)
      packagingDeclared: 'Emballage déclaré : {text}',
      renewable: 'Matières renouvelables déclarées : {list}',
      none: 'Aucune information environnementale déclarée pour ce produit.',
    },
    countries: {
      'en:france': 'France', 'en:belgium': 'Belgique', 'en:germany': 'Allemagne', 'en:spain': 'Espagne', 'en:italy': 'Italie',
      'en:portugal': 'Portugal', 'en:netherlands': 'Pays-Bas', 'en:austria': 'Autriche', 'en:ireland': 'Irlande',
      'en:denmark': 'Danemark', 'en:poland': 'Pologne', 'en:czech-republic': 'République tchèque', 'en:united-kingdom': 'Royaume-Uni',
      'en:switzerland': 'Suisse', 'en:united-states': 'États-Unis', 'en:china': 'Chine', 'en:thailand': 'Thaïlande', 'en:hungary': 'Hongrie',
      'en:canada': 'Canada', 'en:sweden': 'Suède', 'en:finland': 'Finlande', 'en:norway': 'Norvège', 'en:luxembourg': 'Luxembourg',
    },
  },
};
