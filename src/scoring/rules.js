// Méthode de notation GREENPATTES Scan (version et historique : `version`, `changelog`)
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

import { groupes, caramelColorant } from './ingredients.js';

// Huiles essentielles écrites avec leur nom latin, comme dans la liste INCI des produits de soin (« Eucalyptus Globulus Leaf Oil »,
// « Citrus Limon (Lemon) Peel Oil ») : 25/12/2026. Seulement le nom latin suivi de « oil », jamais l'extrait ni l'huile de graine
// (« Citrus Paradisi Seed Oil » est une huile grasse). `pdsa` : plante de la liste du PDSA déjà reprise en français plus bas.
const HE_PLANTES = [
  { fr: 'd\'eucalyptus', pdsa: true, latin: ['eucalyptus globulus', 'eucalyptus radiata'], commun: ['eucalyptus', 'blue gum'] },
  { fr: 'de menthe poivrée', pdsa: true, latin: ['mentha piperita'], commun: ['peppermint'] },
  { fr: 'de menthe', pdsa: true, latin: ['mentha arvensis', 'mentha spicata', 'mentha viridis'], commun: ['mint', 'spearmint', 'cornmint'] },
  { fr: 'de cannelle', pdsa: true, latin: ['cinnamomum zeylanicum', 'cinnamomum verum', 'cinnamomum cassia'], commun: ['cinnamon', 'cassia'] },
  { fr: 'de citron', pdsa: true, latin: ['citrus limon', 'citrus medica limonum'], commun: ['lemon'] },
  { fr: 'd\'orange', pdsa: true, latin: ['citrus aurantium dulcis', 'citrus sinensis', 'citrus aurantium', 'citrus aurantium amara'], commun: ['orange', 'sweet orange', 'bitter orange'] },
  { fr: 'de mandarine', pdsa: true, latin: ['citrus reticulata', 'citrus nobilis'], commun: ['mandarin', 'mandarin orange', 'tangerine'] },
  { fr: 'de pamplemousse', pdsa: true, latin: ['citrus paradisi', 'citrus grandis'], commun: ['grapefruit'] },
  { fr: 'de bergamote', pdsa: true, latin: ['citrus bergamia', 'citrus aurantium bergamia'], commun: ['bergamot', 'bergamot orange'] },
  { fr: 'de clou de girofle', pdsa: true, latin: ['eugenia caryophyllus', 'syzygium aromaticum'], commun: ['clove'] },
  { fr: 'de lavande', pdsa: true, latin: ['lavandula angustifolia', 'lavandula officinalis', 'lavandula vera'], commun: ['lavender'] },
  { fr: 'd\'ylang-ylang', pdsa: true, latin: ['cananga odorata'], commun: ['ylang ylang'] },
  { fr: 'de gaulthérie', pdsa: true, latin: ['gaultheria procumbens'], commun: ['wintergreen'] },
  { fr: 'de pin', pdsa: true, latin: ['pinus sylvestris', 'pinus pinaster'], commun: ['pine'] },
  { fr: 'de bouleau', pdsa: true, latin: ['betula alba', 'betula lenta'], commun: ['birch'] },
  // Huiles essentielles absentes de la liste du PDSA : reconnues comme huiles essentielles, sans alerte propre au chat
  { fr: 'de lavandin', latin: ['lavandula hybrida'], commun: ['lavandin'] },
  { fr: 'de citronnelle', latin: ['cymbopogon nardus', 'cymbopogon winterianus', 'cymbopogon citratus', 'cymbopogon flexuosus'], commun: ['citronella', 'lemongrass'] },
  { fr: 'de romarin', latin: ['rosmarinus officinalis'], commun: ['rosemary'] },
  { fr: 'de géranium', latin: ['pelargonium graveolens'], commun: ['geranium'] },
  { fr: 'de cèdre', latin: ['cedrus atlantica'], commun: ['cedarwood', 'cedar'] },
];
const HE_PARTIES = ['', 'leaf', 'bark', 'peel', 'flower', 'bud', 'twig', 'herb', 'wood', 'leaf/twig', 'flower/leaf/stem'];
/** Toutes les façons d'écrire l'huile essentielle d'une plante dans une liste INCI ou en anglais (« Lavender Oil »). */
const heInci = (pl) => [...new Set([...pl.latin.flatMap((l) => [l, ...pl.commun.map((c) => `${l} (${c})`)]), ...pl.commun].flatMap((n) => HE_PARTIES.map((p) => `${n} ${p ? `${p} ` : ''}oil`)))];
const HE_INCI_PDSA = HE_PLANTES.filter((pl) => pl.pdsa).flatMap(heInci);
const HE_INCI = HE_PLANTES.flatMap(heInci);
// Du plus long au plus court : « mandarin orange peel oil » est lu avant « orange peel oil »
const HE_INCI_FR = Object.fromEntries(HE_PLANTES.flatMap((pl) => heInci(pl).map((w) => [w, `huile essentielle ${pl.fr}`])).sort((a, b) => b[0].length - a[0].length));
// « Huile essentielle » dans d'autres langues (étiquettes allemandes, italiennes, espagnoles, néerlandaises, portugaises)
const HE_LANGUES = ['ätherisches öl', 'ätherische öle', 'ätherischen ölen', 'olio essenziale', 'oli essenziali', 'aceite esencial', 'aceites esenciales', 'etherische olie', 'etherische oliën', 'óleo essencial', 'óleos essenciais'];

// Ail, oignon et plantes proches (genre Allium). Salgado et al. (2011) nomment l'oignon, l'ail, le poireau et la ciboulette parmi les plus souvent en cause, et rangent l'échalote dans le même genre
const ALLIUM = ['oignon', 'oignons', 'ail', 'onion', 'garlic', 'poireau', 'poireaux', 'leek', 'knoblauch', 'zwiebel', 'zwiebeln', 'lauch', 'knoflook', 'aglio', 'cipolla', 'cebolla', 'løk', 'lök', 'løg', 'hvitløk', 'vitlök', 'hvidløg', 'ciboulette', 'échalote', 'échalotes', 'echalote', 'echalotes', 'chives', 'chive', 'shallot', 'shallots', 'scallion', 'scallions', 'schnittlauch', 'schalotte', 'schalotten', 'erba cipollina', 'scalogno', 'cebollino', 'chalota', 'bieslook', 'sjalot', 'sjalotten',
  // 27/12 : espagnol, portugais, italien, polonais, tchèque, croate et slovène (« ajo » et « alho » n'étaient pas reconnus)
  'ajo', 'puerro', 'alho', 'alho-porro', 'alho-poró', 'alho-francês', 'cebola', 'cebolinho', 'cebolinha', 'porro', 'czosnek', 'cebula', 'szczypiorek', 'szalotka', 'česnek', 'cibule', 'pažitka', 'pórek', 'češnjak', 'bijeli luk', 'crveni luk', 'poriluk', 'vlasac', 'česen', 'čebula'];

// Extraits de raisin (arôme, polyphénols), à distinguer du fruit
const EXTRAITS_RAISIN = ['extrait de raisin', 'extraits de raisin', 'extrait sec de raisin', 'extraits de thé vert et de raisin', 'extrait de thé vert et de raisin', 'extraits de raisin et de thé vert', 'grape extract', 'dry grape extract', 'green tea and grape extract'];
// Le fruit (frais ou sec), en six langues. Les pépins et l'extrait ne sont pas le fruit.
const RAISIN_FRUIT = ['raisin', 'raisins', 'raisins secs', 'grape', 'grapes', 'raisins sultanines', 'weintraube', 'weintrauben', 'rosine', 'rosinen', 'sultaninen', 'uvetta', 'pasas', 'rozijnen', 'druiven',
  // 27/12 : espagnol, portugais, italien, polonais, tchèque, croate
  'uva', 'passas', 'winogrona', 'winogron', 'rodzynki', 'hrozny', 'rozinky', 'grožđe', 'grozdje',
  // 27/12 soir : norvégien, danois, suédois
  'rosiner', 'russin', 'druer', 'vindruer', 'vindruvor'];
// Pépins, extraits et busserole (« uva ursi », une autre plante) : pas le fruit
const RAISIN_SAUF = ['pépins de raisin', 'grape seed', ...EXTRAITS_RAISIN, 'uva ursi', 'uva-ursi', 'semilla de uva', 'semillas de uva', 'pepita de uva', 'pepitas de uva', 'extracto de uva', 'extracto de semilla de uva', 'extracto de semillas de uva', 'semente de uva', 'sementes de uva', 'grainha de uva', 'extrato de uva', 'extrato de semente de uva', 'semi d\'uva', 'semi di uva', 'estratto di uva', 'estratto d\'uva', 'estratto di semi d\'uva', 'pestki winogron', 'ekstrakt z winogron', 'ekstrakt z pestek winogron', 'olej z pestek winogron'];
const CHOCOLAT = ['chocolat', 'cacao', 'théobromine', 'chocolate', 'cocoa', 'schokolade', 'kakao', 'cioccolato', 'chocolade', 'cacau', 'czekolada', 'čokoláda', 'čokolada', 'sjokolade', 'chokolade', 'choklad'];
// Le beurre de cacao ne contient presque pas de théobromine : écarté, dans les mêmes langues (27/12 : « burro di cacao » donnait une alerte)
const BEURRE_CACAO = ['beurre de cacao', 'cocoa butter', 'manteca de cacao', 'manteiga de cacau', 'burro di cacao', 'masło kakaowe', 'kakaové máslo', 'kakaovo maslo'];
// Arbre à thé (huile essentielle) dans d'autres langues (27/12)
const ARBRE_THE = ['arbre à thé', 'tea tree', 'melaleuca', 'teebaum', 'teebaumöl', 'árbol del té', 'árbol de té', 'albero del tè', 'theeboom', 'theeboomolie', 'árvore do chá', 'drzewa herbacianego', 'drzewo herbaciane'];
// Xylitol dans d'autres langues (27/12 : « xilitol », « ksylitol », « Xylit » n'étaient pas reconnus)
const XYLITOL = ['xylitol', 'e967', 'xylit', 'xilitol', 'xilitolo', 'ksylitol'];

// Premier ingrédient animal écrit en allemand, néerlandais ou anglais, en un seul mot (« Hühnerfleisch », « gevogelte-eiwit ») : lu sur de vraies étiquettes (22/12)
const premiersAnimauxEtrangers = ['hühnerfleisch', 'hühnerbrust', 'hähnchenfleisch', 'hähnchenbrust', 'hähnchenbrustfilet', 'entenbrust', 'entenbrustfilet', 'entenfleisch', 'putenfleisch', 'putenbrust', 'lammfleisch', 'rinderfleisch', 'hirsch', 'rothirsch', 'rothirschprotein', 'hirschfleisch', 'gevogelte', 'zalm', 'carp', 'carpe', 'rawhide',
  // Italien, espagnol, portugais, polonais, croate (23/12) : lus sur de vraies étiquettes vendues en Europe
  'carni', 'pesci', 'buey', 'vacuno', 'ternera', 'cordero', 'pavo', 'salmón', 'atún', 'pescado', 'frango', 'borrego', 'salmão', 'atum', 'peixe', 'mięso', 'wołowina', 'drób', 'kurczak', 'indyk', 'łosoś', 'jagnięcina', 'meso', 'govedina', 'piletina', 'puretina', 'janjetina'];
// Chocolat pour les autres espèces que le chien (31/12) : l'avis EFSA de 2008 n'a pas été relu pour elles.
// Même texte prudent que pour le chat (Merck : « touche surtout le chien, mais beaucoup d'espèces y sont sensibles »), plafond « dose inconnue ».
const ARTICLES_CHOCOLAT = { lapin: 'le lapin', cobaye: 'le cobaye', chinchilla: 'le chinchilla', rongeur: 'les rongeurs', furet: 'le furet', oiseau: 'les oiseaux', cheval: 'le cheval' };
const chocolatAutreEspece = (espece) => ({ words: CHOCOLAT, except: BEURRE_CACAO, sauf: 'le beurre de cacao', label: 'du chocolat ou du cacao (théobromine)', text: 'Contient du chocolat ou du cacao (lu sur l\'étiquette : {trouve}). Selon {source}, l\'intoxication touche surtout le chien, mais beaucoup d\'espèces y sont sensibles. La dose n\'est pas connue : demandez l\'avis de votre vétérinaire.', source: 'merckChocolat', cap: 'doseInconnue', court: `Beaucoup d'espèces y sont sensibles, dose inconnue pour ${ARTICLES_CHOCOLAT[espece]}` });
export const sources = {
  fediaf: { court: 'FEDIAF (2025)',
    titre: 'FEDIAF, Nutritional Guidelines for Complete and Complementary Pet Food for Cats and Dogs (septembre 2025)',
    url: 'https://europeanpetfood.org/self-regulation/nutritional-guidelines/',
  },
  nrc2006: { court: 'NRC (2006)', titre: 'National Research Council, Nutrient Requirements of Dogs and Cats (National Academies Press, 2006)', url: 'https://nap.nationalacademies.org/catalog/10668' },
  wsavaFaq: { court: 'WSAVA (2018)', titre: 'WSAVA (association mondiale des vétérinaires pour petits animaux), « Frequently Asked Questions and Myths » (2018)', url: 'https://wsava.org/wp-content/uploads/2020/01/Frequently-Asked-Questions-and-Myths.pdf' },
  wsavaOutils: { court: 'WSAVA (2021)', titre: 'WSAVA, « Global Nutrition Toolkit » (2021)', url: 'https://wsava.org/wp-content/uploads/2021/04/WSAVA-Global-Nutrition-Toolkit-English.pdf' },
  verbruggheObesite: { court: 'Verbrugghe, Epidemiology of small animal obesity', titre: 'Verbrugghe A., « Epidemiology of small animal obesity », chapitre 1 (Routledge)', url: 'https://www.routledge.com/rsc/downloads/Free_chapter.pdf' },
  tollObesite: { court: 'Toll et al., Small Animal Clinical Nutrition', titre: 'Toll P.W. et al., « Obesity », chapitre 27 de Small Animal Clinical Nutrition, tableaux 27-4 et 27-5 (auteurs liés au fabricant Hill\'s)', url: 'https://s3.amazonaws.com/mmi_sacn5/2019/SACN5_27.pdf' },
  saavedra2024: { court: 'Saavedra et al. (2024)', titre: 'Saavedra C. et al., « Overweight and obesity in domestic cats: epidemiological risk factors and associated pathologies », J. Feline Med. Surg. (2024)', url: 'https://journals.sagepub.com/doi/full/10.1177/1098612X241285519' },
  nrc1995: { court: 'NRC (1995)', titre: 'National Research Council, Nutrient Requirements of Laboratory Animals, 4e éd. (1995) — besoins nutritionnels des rongeurs et du cobaye', url: 'https://nap.nationalacademies.org/catalog/4758' },
  nrc2007: { court: 'NRC (2007)', titre: 'National Research Council, Nutrient Requirements of Horses, 6e éd. (2007)', url: 'https://nap.nationalacademies.org/catalog/11653' },
  lapinNutrition: { court: 'De Blas et Wiseman, Nutrition of the Rabbit (2010)', titre: 'De Blas C., Wiseman J. (dir.), Nutrition of the Rabbit, 2e éd. (CABI, 2010)', url: 'https://www.cabidigitallibrary.org/doi/book/10.1079/9781845936693.0000' },
  keeble2023: { court: 'Keeble (2023)', titre: 'Keeble E., « Clinical review – Guinea pig nutrition – what do we know? », In Practice 45 (2023) 200-210 (revue vétérinaire : le muesli est déconseillé, le tri est mesuré chez le lapin, à étudier chez le cobaye)', url: 'https://doi.org/10.1002/inpr.309' },
  prebble2014: { court: 'Prebble et Meredith (2014)', titre: 'Prebble J.L., Meredith A.L., « Food and water intake and selective feeding in rabbits on four feeding regimes », J. Anim. Physiol. Anim. Nutr. 98 (2014) 991-1000', url: 'https://doi.org/10.1111/jpn.12163' },
  furet: { court: 'Fox et Marini, Biology and Diseases of the Ferret (2014)', titre: 'Fox J.G., Marini R.P. (dir.), Biology and Diseases of the Ferret, 3e éd. (Wiley, 2014) — le furet est un carnivore strict', url: 'https://onlinelibrary.wiley.com/doi/book/10.1002/9781118782699' },
  reptiles: { court: 'Mader, Reptile Medicine and Surgery (2006)', titre: 'Mader D.R. (dir.), Reptile Medicine and Surgery, 2e éd. (Saunders Elsevier, 2006) — besoins alimentaires selon le régime de l\'espèce', url: 'https://www.sciencedirect.com/book/9780721693279/reptile-medicine-and-surgery' },
  koutsos2001: { court: 'Koutsos et al. (2001)', titre: 'Koutsos E.A., Matson K.D., Klasing K.C., « Nutrition of birds in the order Psittaciformes: a review », J. Avian Med. Surg. 15 (2001) 257-275', url: 'https://doi.org/10.1647/1082-6742(2001)015[0257:NOBITO]2.0.CO;2' },
  reg767: { court: 'Règlement (CE) n° 767/2009', titre: 'Règlement (CE) n° 767/2009 concernant la mise sur le marché et l\'utilisation des aliments pour animaux (étiquetage, désignation par catégories)', url: 'https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:32009R0767' },
  reg1831: { court: 'Règlement (CE) n° 1831/2003', titre: 'Règlement (CE) n° 1831/2003 relatif aux additifs destinés à l\'alimentation des animaux, et Registre de l\'Union des additifs autorisés', url: 'https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:32003R1831' },
  // 28/12 : titres et considérant (4) lus sur EUR-Lex (2022/415) et legislation.gov.uk (2015/1414). Autorisation du bisulfate renouvelée
  // par le règlement d'exécution (UE) 2024/2393 (régulateur d'acidité et arôme pour les animaux de compagnie, d'après la note du gouvernement norvégien).
  reg2022_415: { court: 'Règlement (UE) 2022/415', titre: 'Règlement d\'exécution (UE) 2022/415 autorisant notamment l\'acide lactique comme additif technologique (conservateur ou régulateur d\'acidité) pour toutes les espèces animales', url: 'https://eur-lex.europa.eu/eli/reg_impl/2022/415/oj' },
  // 28/12 (nuit) : avis lu sur PubMed Central (section 1.2 : déjà autorisé dans l'UE comme additif technologique, liants et anti-agglomérants, toutes espèces)
  efsaKieselguhr: { court: 'EFSA (2025)', titre: 'EFSA, groupe FEEDAP, « Safety and efficacy of a feed additive consisting of Kieselguhr (diatomaceous earth) for all animal species (Imerys France) », EFSA Journal 23 (2025) e9363', url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12000819/' },
  reg2015_1414: { court: 'Règlement (UE) 2015/1414', titre: 'Règlement d\'exécution (UE) 2015/1414 concernant l\'autorisation du bisulfate de sodium comme additif pour les animaux de compagnie et les animaux non producteurs de denrées alimentaires', url: 'https://www.legislation.gov.uk/eur/2015/1414/contents' },
  ethoxyquine: { court: 'Règlement (UE) 2022/1375', titre: 'Règlement d\'exécution (UE) 2022/1375 refusant l\'autorisation de l\'éthoxyquine comme additif pour l\'alimentation des animaux', url: 'https://eur-lex.europa.eu/eli/reg_impl/2022/1375/oj' },
  benzoateChat: { court: 'Bedford et Clarke (1972)', titre: 'Bedford P.G., Clarke E.G., « Experimental benzoic acid poisoning in the cat », Vet. Rec. 90 (1972) 53-58', url: 'https://doi.org/10.1136/vr.90.3.53' },
  propyleneGlycolChat: { court: '21 CFR 589.1001 (États-Unis)', titre: 'Code of Federal Regulations (États-Unis), 21 CFR 589.1001 — propylène glycol interdit dans les aliments pour chats', url: 'https://www.ecfr.gov/current/title-21/chapter-I/subchapter-E/part-589/subpart-B/section-589.1001' },
  xylitolChien: { court: 'Dunayer et Gwaltney-Brant (2006)', titre: 'Dunayer E.K., Gwaltney-Brant S.M., « Acute hepatic failure and coagulopathy associated with xylitol ingestion in eight dogs », J. Am. Vet. Med. Assoc. 229 (2006) 1113-1117', url: 'https://doi.org/10.2460/javma.229.7.1113' },
  efsaTheobromine: { court: 'EFSA (2008)', titre: 'EFSA, avis du groupe CONTAM sur la théobromine comme substance indésirable dans les aliments pour animaux, EFSA Journal 725 (2008). Directive 2002/32/CE', url: 'https://www.efsa.europa.eu/fr/efsajournal/pub/725' },
  merckChocolat: { court: 'Merck Veterinary Manual (2024)', titre: 'Hayes C., « Chocolate Toxicosis in Animals », Merck Veterinary Manual (relu en septembre 2024, mis à jour en février 2026)', url: 'https://www.merckvetmanual.com/toxicology/food-hazards/chocolate-toxicosis-in-animals' },
  merckRaisin: { court: 'Merck Veterinary Manual (2024)', titre: 'Hayes C., « Grape, Raisin, and Tamarind (Vitis spp, Tamarindus spp) Toxicosis in Dogs », Merck Veterinary Manual (septembre 2024)', url: 'https://www.merckvetmanual.com/toxicology/food-hazards/grape-raisin-and-tamarind-vitis-spp-tamarindus-spp-toxicosis-in-dogs' },
  raisinChien: { court: 'Eubig et al. (2005)', titre: 'Eubig P.A. et al., « Acute renal failure in dogs after the ingestion of grapes or raisins: a retrospective evaluation of 43 dogs (1992-2002) », J. Vet. Intern. Med. 19 (2005) 663-674', url: 'https://doi.org/10.1111/j.1939-1676.2005.tb02744.x' },
  extraitRaisin: { court: 'EFSA (2016)', titre: 'EFSA, groupe FEEDAP, « Safety and efficacy of dry grape extract when used as a feed flavouring for all animal species and categories », EFSA Journal 14(6) (2016). Règlement d\'exécution (UE) 2017/307 (extrait sec de raisin autorisé pour toutes les espèces sauf le chien)', url: 'https://doaj.org/article/eb83e7d4773a4794bcf2bbddbbbc268c' },
  allium: { court: 'Salgado et al. (2011)', titre: 'Salgado B.S. et al., « Allium species poisoning in dogs and cats », J. Venom. Anim. Toxins incl. Trop. Dis. 17 (2011) 4-11', url: 'https://doi.org/10.1590/S1678-91992011000100002' },
  macadamia: { court: 'Hansen et al. (2000)', titre: 'Hansen S.R. et al., « Weakness, tremors, and depression associated with macadamia nuts in dogs », Vet. Hum. Toxicol. 42 (2000) 18-21', url: 'https://pubmed.ncbi.nlm.nih.gov/10670081/' },
  arbreATthe: { court: 'Khan et al. (2014)', titre: 'Khan S.A., McLean M.K., Slater M.R., « Concentrated tea tree oil toxicosis in dogs and cats: 443 cases (2002-2012) », J. Am. Vet. Med. Assoc. 244 (2014) 95-99', url: 'https://doi.org/10.2460/javma.244.1.95' },
  permethrineChat: { court: 'Boland et Angles (2010)', titre: 'Boland L.A., Angles J.M., « Feline permethrin toxicity: retrospective study of 42 cases », J. Feline Med. Surg. 12 (2010) 61-71', url: 'https://doi.org/10.1016/j.jfms.2009.09.018' },
  ionophores: { court: 'Directive 2009/8/CE', titre: 'Directive 2009/8/CE (teneurs maximales en coccidiostatiques dans les aliments pour animaux non cibles). Sensibilité particulière du cheval aux ionophores (monensin, lasalocide, salinomycine)', url: 'https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:32009L0008' },
  sccsParfums: { court: 'SCCS (2012)', titre: 'SCCS, avis sur les allergènes de parfum dans les produits cosmétiques (SCCS/1459/11, 2012)', url: 'https://health.ec.europa.eu/scientific-committees/scientific-committee-consumer-safety-sccs_fr' },
  isothiazolinones: { court: 'Règlement (UE) 2016/1198', titre: 'Règlement (UE) 2016/1198 (interdiction de la méthylisothiazolinone dans les cosmétiques sans rinçage). Avis du SCCS sur la méthylisothiazolinone', url: 'https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:32016R1198' },
  formaldehyde: { court: 'Règlement (UE) n° 605/2014', titre: 'Règlement (UE) n° 605/2014 (classification harmonisée du formaldéhyde : Carc. 1B selon le règlement CLP). Règlement (UE) 2022/1181 (étiquetage des libérateurs de formaldéhyde)', url: 'https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:32022R1181' },
  sls: { court: 'ECHA', titre: 'ECHA, fiche substance du laurylsulfate de sodium (classification irritant cutané et oculaire)', url: 'https://echa.europa.eu/fr/substance-information/-/substanceinfo/100.005.263' },
  parabenes: { court: 'Règlement (UE) n° 358/2014', titre: 'Règlement (UE) n° 358/2014 (interdiction de cinq parabènes dans les cosmétiques). Avis du SCCS sur les parabènes (SCCS/1514/13)', url: 'https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:32014R0358' },
  biocides: { court: 'Règlement (UE) n° 528/2012', titre: 'Règlement (UE) n° 528/2012 concernant les produits biocides', url: 'https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:32012R0528' },
  // ----- Vérifiées le 21/12/2026 (glossaire des ingrédients, additifs évalués pour les animaux) -----
  reg68: { court: 'Règlement (UE) n° 68/2013', titre: 'Règlement (UE) n° 68/2013 : catalogue européen des matières premières pour aliments des animaux', url: 'https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:32013R0068' },
  chuppava2023: { court: 'Chuppava et al. (2023)', titre: 'Chuppava B. et al., « Impact of Animal By-Products on Diet Digestibility and Fecal Quality in Beagle Dogs », Life 13 (2023) 850', url: 'https://doi.org/10.3390/life13030850' },
  barbeau2022: { court: 'Barbeau-Grégoire et al. (2022)', titre: 'Barbeau-Grégoire M. et al., « A 2022 Systematic Review and Meta-Analysis of Enriched Therapeutic Diets and Nutraceuticals in Canine and Feline Osteoarthritis », Int. J. Mol. Sci. 23 (2022) 10384', url: 'https://doi.org/10.3390/ijms231810384' },
  degodoy2013: { court: 'de Godoy et al. (2013)', titre: 'de Godoy M.R.C., Kerr K.R., Fahey G.C., « Alternative Dietary Fiber Sources in Companion Animal Nutrition », Nutrients 5 (2013) 3099-3117', url: 'https://doi.org/10.3390/nu5083099' },
  verbrugghe2017: { court: 'Verbrugghe et Hesta (2017)', titre: 'Verbrugghe A., Hesta M., « Cats and Carbohydrates: The Carnivore Fantasy? », Vet. Sci. 4 (2017) 55', url: 'https://doi.org/10.3390/vetsci4040055' },
  reg2018_249: { court: 'Règlement d\'exécution (UE) 2018/249', titre: 'Règlement d\'exécution (UE) 2018/249 de la Commission du 15 février 2018 concernant l\'autorisation de la taurine, de la bêta-alanine, de la L-alanine, de la L-arginine (et d\'autres substances) en tant qu\'additifs pour l\'alimentation de toutes les espèces animales', url: 'https://eur-lex.europa.eu/eli/reg_impl/2018/249/oj' },
  macdonald1984: { court: 'MacDonald et al. (1984)', titre: 'MacDonald M.L., Rogers Q.R., Morris J.G., « Nutrition of the domestic cat, a mammalian carnivore », Annu. Rev. Nutr. 4 (1984) 521-562', url: 'https://pubmed.ncbi.nlm.nih.gov/6380542/' },
  laflamme2020: { court: 'Laflamme et al. (2020)', titre: 'Laflamme D. et al., « A review of phosphorus homeostasis and the impact of different types and amounts of dietary phosphate on metabolism and renal health in cats », J. Vet. Intern. Med. 34 (2020) 2187-2196', url: 'https://doi.org/10.1111/jvim.15961' },
  fdaDcm: { court: 'FDA (2024)', titre: 'FDA (États-Unis), « Questions & Answers: FDA\'s Work on Potential Causes of Non-Hereditary DCM in Dogs »', url: 'https://www.fda.gov/animal-veterinary/animal-health-literacy/questions-answers-fdas-work-potential-causes-non-hereditary-dcm-dogs' },
  efsaBhaAnimaux: { court: 'EFSA (2018)', titre: 'EFSA, groupe FEEDAP, « Safety and efficacy of butylated hydroxyanisole (BHA) as a feed additive for all animal species », EFSA Journal 16 (2018) 5215', url: 'https://doi.org/10.2903/j.efsa.2018.5215' },
  efsaBhaChat: { court: 'EFSA (2021)', titre: 'EFSA, groupe FEEDAP, « Safety and efficacy of a feed additive consisting of butylated hydroxyanisole (BHA) for use in cats », EFSA Journal (2021) 6714', url: 'https://doi.org/10.2903/j.efsa.2021.6714' },
  efsaCarraghenane2023: { court: 'EFSA (2023)', titre: 'EFSA, groupe FEEDAP, « Safety and efficacy of a feed additive consisting of semi-refined carrageenan for cats and dogs », EFSA Journal 21 (2023) 7860', url: 'https://doi.org/10.2903/j.efsa.2023.7860' },
  efsaBhtAnimaux: { court: 'EFSA (2022)', titre: 'EFSA, groupe FEEDAP, « Safety and efficacy of a feed additive consisting of butylated hydroxytoluene (BHT) for all animal species », EFSA Journal 20 (2022) 7286', url: 'https://doi.org/10.2903/j.efsa.2022.7286' },
  efsaGallate: { court: 'EFSA (2024)', titre: 'EFSA, groupe FEEDAP, « Safety of a feed additive consisting of propyl gallate for all animal species », EFSA Journal (2024) 8638', url: 'https://doi.org/10.2903/j.efsa.2024.8638' },
  efsaPropionates: { court: 'EFSA (propionates, animaux)', titre: 'EFSA, groupe FEEDAP, « Scientific Opinion on the safety and efficacy of propionic acid, sodium propionate, calcium propionate and ammonium propionate for all animal species »', url: 'https://www.efsa.europa.eu/en/efsajournal/pub/2446' },
  efsaSorbate: { court: 'EFSA (sorbates, animaux)', titre: 'EFSA, groupe FEEDAP, « Safety and efficacy of sorbic acid and potassium sorbate when used as technological additives for all animal species »', url: 'https://www.efsa.europa.eu/fr/efsajournal/pub/3792' },
  efsaCarraghenanesAnimaux: { court: 'EFSA (2022)', titre: 'EFSA, groupe FEEDAP, « Safety and efficacy of a feed additive consisting of carrageenan for pets and other non-food-producing animals », EFSA Journal 20 (2022) 7285', url: 'https://doi.org/10.2903/j.efsa.2022.7285' },
  efsaTartrazine: { court: 'EFSA (2016)', titre: 'EFSA, groupe FEEDAP, « Safety and efficacy of tartrazine (E 102) for cats and dogs, ornamental fish, grain-eating ornamental birds and small rodents », EFSA Journal 14 (2016) 4613', url: 'https://doi.org/10.2903/j.efsa.2016.4613' },
  efsaE110: { court: 'EFSA (2022)', titre: 'EFSA, groupe FEEDAP, « Safety and efficacy of a feed additive consisting of Sunset Yellow FCF for cats and dogs, ornamental fish, grain-eating ornamental birds and small rodents », EFSA Journal 20 (2022) 7266', url: 'https://doi.org/10.2903/j.efsa.2022.7266' },
  efsaE124: { court: 'EFSA (2018)', titre: 'EFSA, groupe FEEDAP, « Safety and efficacy of ponceau 4R for cats, dogs and ornamental fish », EFSA Journal 16 (2018) 5222', url: 'https://doi.org/10.2903/j.efsa.2018.5222' },
  efsaE129: { court: 'EFSA (2015)', titre: 'EFSA, groupe FEEDAP, « Safety of Allura Red AC in feed for cats and dogs », EFSA Journal 13 (2015) 4270', url: 'https://doi.org/10.2903/j.efsa.2015.4270' },
  tio2Animaux: { court: 'Règlement (UE) 2021/2090', titre: 'Règlement d\'exécution (UE) 2021/2090 refusant l\'autorisation du dioxyde de titane comme additif pour l\'alimentation de toutes les espèces animales', url: 'https://eur-lex.europa.eu/eli/reg_impl/2021/2090/oj' },
  cosmileRadis: { court: 'CosmileEurope', titre: 'CosmileEurope (Cosmetics Europe) : fiche de l\'ingrédient « Leuconostoc/Radish Root Ferment Filtrate », relue le 24/12/2026', url: 'https://cosmileeurope.eu/fr/inci/ingredient/8257/leuconostoc-radish-root-ferment-filtrate/' },
  inci: { court: 'Décision 2006/257/CE', titre: 'Décision 2006/257/CE de la Commission : inventaire européen des ingrédients cosmétiques et de leurs fonctions', url: 'https://eur-lex.europa.eu/eli/dec/2006/257/oj' },
  codeConso: { court: 'Code de la consommation, art. L111-1', titre: 'Code de la consommation, art. L111-1 (information sur les caractéristiques essentielles du produit)', url: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000044142847' },
  asthmeFelin: { court: 'Université Cornell', titre: 'Cornell Feline Health Center (école vétérinaire de l\'université Cornell), « Feline Asthma: A Risky Business for Many Cats »', url: 'https://www.vet.cornell.edu/departments-centers-and-institutes/cornell-feline-health-center/health-information/feline-health-topics/feline-asthma-risky-business-many-cats' },
  merckBronches: { court: 'Merck Veterinary Manual (2024)', titre: 'Merck Veterinary Manual, « Tracheobronchitis (Bronchitis, Bronchial Asthma) in Cats »', url: 'https://www.merckvetmanual.com/cat-owners/lung-and-airway-disorders-of-cats/tracheobronchitis-bronchitis-bronchial-asthma-in-cats' },
  merckPeau: { court: 'Merck Veterinary Manual (2025)', titre: 'Moriello K.A., « Principles of Topical Treatment in Animals », Merck Veterinary Manual (2025), dermatologie vétérinaire', url: 'https://www.merckvetmanual.com/integumentary-system/integumentary-system-introduction/principles-of-topical-treatment-in-animals' },
  carlotti2005: { court: 'Carlotti et Gatto (2005)', titre: 'Carlotti D.N., Gatto H., « The art of shampoos in canine and feline dermatology », J. Hell. Vet. Med. Soc. 56 (2005) 162-173', url: 'https://doi.org/10.12681/jhvms.15080' },
  dermatoUmn: { court: 'Université du Minnesota', titre: 'Université du Minnesota, Small and Large Animal Dermatology Handbook, « Contact Dermatitis »', url: 'https://open.lib.umn.edu/animaldermatology/chapter/contact-allergy-small-and-large-animals' },
  vcaSoins: { court: 'VCA (cliniques vétérinaires)', titre: 'VCA Animal Hospitals, « Personal Care Products and Your Pet »', url: 'https://vcahospitals.com/know-your-pet/personal-care-products-and-your-pet' },
  vcaSaule: { court: 'VCA (cliniques vétérinaires)', titre: 'VCA Animal Hospitals, « White Willow Bark » (2026) : l\'écorce de saule blanc (Salix alba) est la source dont l\'aspirine a été tirée', url: 'https://vcahospitals.com/know-your-pet/white-willow-bark' },
  vcaSalicylesChat: { court: 'VCA (cliniques vétérinaires)', titre: 'VCA Animal Hospitals, fiche « aspirine chez le chat » de R. Schmid, A. Brutlag et R. Gollakner, mise à jour le 26 juin 2026 : le chat est particulièrement sensible à l\'aspirine et aux salicylés', url: 'https://vcahospitals.com/know-your-pet/aspirin-poisoning-in-cats' },
  pdsaHuiles: { court: 'PDSA (vétérinaires)', titre: 'PDSA, association vétérinaire britannique, « Are essential oils toxic to cats? »', url: 'https://pdsa.org.uk/cats-and-essential-oils-advice' },
  aspcaAliments: { court: 'ASPCA (antipoison animal)', titre: 'ASPCA Poison Control, « People Foods to Avoid Feeding Your Pets »', url: 'https://www.aspca.org/pet-care/aspca-poison-control/people-foods-avoid-feeding-your-pets' },
  avma: { court: 'AVMA (vétérinaires américains)', titre: 'American Veterinary Medical Association, « Household hazards »', url: 'https://www.avma.org/resources-tools/pet-owners/petcare/household-hazards' },
  glucides2024: { court: 'Kayser et al. (2024)', titre: 'Kayser E., Finet S.E., de Godoy M.R.C., « The role of carbohydrates in canine and feline nutrition », Anim. Front. 14 (2024) 28-37', url: 'https://doi.org/10.1093/af/vfae017' },
  sodium2008: { court: 'Top. Companion Anim. Med. (2008)', titre: '« Pet food safety: sodium in pet foods », Top. Companion Anim. Med. 23 (2008) 148-153', url: 'https://pubmed.ncbi.nlm.nih.gov/18656843/' },
  merckPerroquets: { court: 'Merck Veterinary Manual (2025)', titre: 'Nijboer J., Fens A., « Nutrition in Psittacines », Merck Veterinary Manual (2025)', url: 'https://www.merckvetmanual.com/management-and-nutrition/nutrition-exotic-and-zoo-animals/nutrition-in-psittacines' },
  ademeLook: { court: 'ADEME', titre: 'ADEME, « Le revers de mon look »', url: 'https://librairie.ademe.fr/ged/1529/le-revers-de-mon-look.pdf' },
  ademeBiosource: { court: 'ADEME', titre: 'ADEME, « Les produits biosourcés en 10 questions »', url: 'https://librairie.ademe.fr/ged/7712/guide-produits-biosources-10-questions.pdf' },
  refashion: { court: 'ADEME et Refashion (2024)', titre: 'ADEME et Refashion, « Tout comprendre : les impacts de la mode et de la fast-fashion » (2024)', url: 'https://refashion.fr/eco-design/sites/default/files/fichiers/guide-tout-comprendre-mode-et-fast-fashion.pdf' },
  bacJaune: { court: 'Ville de Paris (2026)', titre: 'Ville de Paris, « Que devient le contenu de mon bac jaune ? » (consignes de tri des papiers et emballages)', url: 'https://www.paris.fr/pages/que-devient-le-contenu-de-mon-bac-jaune-36008' },
  directiveVerte: { court: 'Directive (UE) 2024/825', titre: 'Directive (UE) 2024/825 sur les allégations environnementales et les labels de durabilité', url: 'https://eur-lex.europa.eu/eli/dir/2024/825/oj' },
  chrome6: { court: 'Règlement (UE) n° 301/2014', titre: 'Règlement (UE) n° 301/2014 : limite de 3 mg/kg de chrome VI dans les articles en cuir au contact de la peau', url: 'https://eur-lex.europa.eu/eli/reg/2014/301/oj' },
  resineux: { court: 'O\'Connell et al. (2026)', titre: 'O\'Connell K.A., Celdran-Bonafonte D., « Beyond Comfort: A Review of the Critical Role of Bedding Selection in Rodent Welfare », J. Am. Assoc. Lab. Anim. Sci. 65 (2026) 146-158', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC13086205/' },
  litiereLapin: { court: 'RWAF (protection des lapins)', titre: 'Rabbit Welfare Association & Fund (Royaume-Uni), « Bedding and litter »', url: 'https://rabbitwelfare.co.uk/bedding-and-litter/' },
  phtalates: { court: 'REACH, annexe XVII', titre: 'Règlement (CE) n° 1907/2006 (REACH), annexe XVII, entrées 51 et 52 (restriction des phtalates dans les articles en plastique)', url: 'https://echa.europa.eu/fr/substances-restricted-under-reach' },
  bisphenol: { court: 'Règlement (UE) 2024/3190', titre: 'Règlement (UE) 2024/3190 (interdiction du bisphénol A dans les matériaux au contact des denrées alimentaires). ECHA, BPA substance extrêmement préoccupante', url: 'https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:32024R3190' },
  nickel: { court: 'Nickel Institute', titre: 'Nickel Institute, « Nickel and nickel allergic contact dermatitis »', url: 'https://nickelinstitute.org/en/policy/nickel-and-product-policy/nickel-and-nickel-allergic-contact-dermatitis' },
  corpsEtrangers: { court: 'Maggi et al. (2023)', titre: 'Maggi G. et al., « Endoscopic Retrieval of Esophageal and Gastric Foreign Bodies in Cats and Dogs: A Retrospective Study of 92 Cases », Vet. Sci. 10 (2023) 560', url: 'https://doi.org/10.3390/vetsci10090560' },
  reg2020_354: { court: 'Règlement (UE) 2020/354', titre: 'Règlement (UE) 2020/354 établissant la liste des destinations des aliments pour animaux visant des objectifs nutritionnels particuliers (aliments diététiques), avec la mention « Il est recommandé de demander l\'avis d\'un vétérinaire avant l\'utilisation »', url: 'https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:32020R0354' },
  anmv: { court: 'ANSES-ANMV', titre: 'ANSES-ANMV, Index des médicaments vétérinaires autorisés en France', url: 'https://www.ircp.anmv.anses.fr/' },
  methode: { court: 'Méthode GREENPATTES Scan', titre: 'Méthode GREENPATTES Scan (choix de pondération publié, sans pénalité propre)', url: '' },
};

// Indices d'un mélange de type muesli (graines, céréales floconnées, maïs soufflé). Les flocons de légumes
// (« flocons de pois ») ne comptent pas seuls : on les trouve aussi broyés dans des granulés.
const MOTS_MUESLI = ['mélange de graines', 'mélange de céréales', 'graines de tournesol', 'tournesol', 'arachide', 'cacahuète', 'cacahouète', 'maïs soufflé', 'muesli', 'flocons de céréales', 'céréales floconnées', 'flocons d\'avoine', 'flocons de maïs', 'flocons de blé', 'flocons d\'orge', 'flocons d\'épeautre'];
// Tournesol transformé (huile, tourteau, farine, lécithine) : ce n'est pas une graine entière à trier
const TOURNESOL_TRANSFORME = ['huile de tournesol', 'huiles de tournesol', 'tourteau d\'extraction de tournesol', 'aliment de tourteau d\'extraction de tournesol', 'tourteau de tournesol', 'farine de graines de tournesol', 'farine de tournesol', 'lécithine de tournesol', 'protéine de tournesol', 'protéines de tournesol'];

// Un ingrédient qui est lui-même des granulés ou des extrudés, à côté d'autres : le produit est un mélange
const COMPOSANTS_MELANGE = ['granulés', 'granulé', 'extrudés', 'extrudé'];

export default {
  version: '2.80-provisoire',
  date: '2026-12-30',
  provisional: true,
  provisionalNotice: 'Méthode provisoire, publique et sourcée : elle peut évoluer. Elle ne remplace pas l\'avis d\'un vétérinaire.',
  changelog: [
    { version: '1.0-provisoire', date: '2026-12-16', note: 'Première version publique : sources règle par règle, informations environnementales factuelles sans note.' },
    { version: '1.0-provisoire, 1re mise à jour', date: '2026-12-21', note: 'Extrait de raisin distingué du fruit (information sans effet sur le score). Premier ingrédient non reconnu ou humidité inconnue : pas de note. Mêmes catégories d\'ingrédients reconnues en six langues.' },
    { version: '1.0-provisoire, 2e mise à jour', date: '2026-12-21', note: 'Produit annoncé pour deux espèces (« chien et chat ») : les substances signalées pour l\'une ou l\'autre comptent. Soins : une « base lavante » ou des « agents » non détaillés ne sont plus une composition complète. Accessoires : une couture n\'est plus comptée comme un fil à avaler, le simili cuir n\'est plus lu comme du cuir. Lots de produits différents et insectifuges : pas de note.' },
    { version: '2.0-provisoire', date: '2026-12-21', note: 'Composition lue ingrédient par ingrédient et comptée pour 50 points sur 100. Précision des noms pondérée par la place dans la liste. Nutrition du chien et du chat : seuls les minimums publiés par la FEDIAF comptent, selon l\'âge. Fibres, cendres et glucides sont affichés sans effet sur la note, car aucune limite n\'est publiée. Additifs jugés sur les avis de l\'EFSA propres aux animaux. Additifs non renseignés : critère non compté. Étiquette presque sans nom d\'ingrédient : 74/100 au plus. Jouets, accessoires et soins sans ingrédient évaluable : pas de note.' },
    { version: '2.1-provisoire', date: '2026-12-21', note: 'Fiche muette sur les substances ajoutées : 74/100 au plus. Huile essentielle déconseillée au chat par le PDSA, à dose inconnue : 49/100 au plus au lieu de 10. Soin contenant un mélange non détaillé : pas de note. Sources revérifiées une par une. Friandises : recette 60, sucre 20, substances ajoutées 20. Le sel et les graisses n\'enlèvent plus de points. Huiles essentielles à éviter chez le chat : liste du PDSA. Goudron chez le chat et oxyde de zinc signalés. Moins de 60 % des ingrédients compris : pas de note. Accessoires : matières expliquées. Origine affichée. Analyse propre à l\'animal enregistré.' },
    { version: '2.2-provisoire', date: '2026-12-21', note: 'Aliments complémentaires donnés en petite quantité (huile de saumon, levure de bière, plantes…) : pas de note, car les repères de protéines et de graisses sont faits pour les repas.' },
    { version: '2.3-provisoire', date: '2026-12-21', note: 'Soins contenant de l\'huile essentielle d\'arbre à thé sans dose indiquée : 49/100 au plus au lieu de 10, comme les autres huiles essentielles, car les cas publiés concernent l\'huile concentrée. Dans un aliment, la limite reste 10. Propylène glycol : la règle ne vaut que pour les aliments du chat, comme sa source.' },
    { version: '2.4-provisoire', date: '2026-12-21', note: 'Un aliment sous un minimum conseillé ne dépasse plus 74/100. Produit pour deux espèces : la plus exigeante compte. Lapin, rongeurs, furet, perroquets et cheval : seul le minimum retire des points. Poissons, reptiles et autres oiseaux : protéines et graisses exclues du calcul, faute de repère assez sûr. Litière végétale agglomérante : plus signalée comme poussiéreuse. Huile essentielle d\'arbre à thé vendue pure : 10/100 au plus.' },
    { version: '2.5-provisoire', date: '2026-12-21', note: 'Parfums d\'ambiance : pas de note, car nous n\'avons pas de source pour juger un produit vaporisé dans la pièce. Consignes d\'emballage mal séparées de la recette : elles ne sont plus comptées comme des ingrédients. Un aliment rangé par erreur avec des accessoires est de nouveau lu comme un aliment.' },
    { version: '2.6-provisoire', date: '2026-12-21', note: 'Curseurs des protéines et des graisses pour le chien et le chat. Aucune note ne change.' },
    { version: '2.7-provisoire', date: '2026-12-21', note: 'Savon ou shampoing dont la liste ne cite rien qui lave : pas de note, car la liste est sans doute incomplète. Bâtonnets à mâcher et crèmes à lécher : jugés comme des friandises, et non comme des repas.' },
    { version: '2.8-provisoire', date: '2026-12-21', note: 'Écorce de saule reconnue : un point « à vérifier » pour le chat, car elle contient de quoi faire de l\'aspirine et le chat y est très sensible. Aucune note ne change.' },
    { version: '2.9-provisoire', date: '2026-12-22', note: 'Un nom comme « lapin » ou « souris » ne suffit plus à dire qu\'un produit de la base de tous les produits est pour un animal. Une saveur dans le nom (« Pedigree Lapin ») ne fait plus croire à un aliment pour lapin. L\'analyse pour l\'animal ne parle plus que des points de santé qui concernent la famille du produit. Aucune note ne change.' },
    { version: '2.10-provisoire', date: '2026-12-22', note: 'Un foin rangé à la fois pour lapin et pour rongeurs vaut pour les deux. Un produit pour « les rongeurs » en général est « à vérifier » pour un cobaye ou un chinchilla, au lieu d\'une alerte. Aucune note ne change.' },
    { version: '2.11-provisoire', date: '2026-12-22', note: 'Substance signalée vue seulement dans le nom du produit (« Chocolat pour petit chien ») : l\'alerte dit que le nom l\'annonce, sans affirmer que le produit en contient. Aucune note ne change.' },
    { version: '2.12-provisoire', date: '2026-12-22', note: 'Accessoires mieux reconnus (harnais et vêtements, chatières, tapis éducateurs, gamelles et mangeoires) : ils ne sont plus pris pour des aliments. « Spot on » sans trait d\'union reconnu comme antiparasitaire. « Chatière » rangée pour le chat. « Copeaux » seul ne suffit plus à faire d\'un produit sans catégorie un produit pour animal. Premier ingrédient animal écrit en allemand, néerlandais ou anglais en un seul mot (« Hühnerfleisch », « Entenbrustfilet », « carp ») reconnu, et lanières de viande séchée (« in Streifen », « strips ») rangées dans les friandises : quelques produits jusque-là « En cours d\'analyse » sont notés. Aucune note existante ne change.' },
    { version: '2.13-provisoire', date: '2026-12-22', note: 'Quantité du premier ingrédient mieux lue quand un mot l\'accompagne : « pommes de terre (séchées, 39 %) », « viandes (min 55 %) », « viandes (au total 95 %) », ou une parenthèse à part (« poulet (dont dos et coffre)(20 %) »). Une partie nommée (« dont poulet 4 % ») ne compte toujours pas comme la quantité de la catégorie. Quelques recettes gagnent les points de la quantité indiquée.' },
    { version: '2.14-provisoire', date: '2026-12-22', note: 'Espèce reconnue grâce à la race ou à la taille de race écrite dans le nom (« Pomeranian », « Chihuahua », « Maine Coon », « petites races ») et aux gammes Gourmet Perle et Gourmet Gold (pour chat), quand rien d\'autre ne dit l\'espèce. « Jerkies » et « lanières » rangées dans les friandises comme « jerky » et « strips » : une friandise n\'est plus jugée comme un repas complet. Une seule note change (Pedigree Ranchos jerkies, de 74 à 68, jugée comme une friandise).' },
    { version: '2.15-provisoire', date: '2026-12-23', note: 'Étiquettes en italien, espagnol, portugais et polonais : espèce reconnue (« per cani », « para cães », « dla kota »), titre de la liste retiré (« Composizione : »), premier ingrédient animal ou non reconnu (« carni e derivati », « buey », « wołowina », « zboża »). Les listes trop peu comprises restent sans note. Une seule note apparaît sur plus de 1 300 produits réels, aucune note existante ne change.' },
    { version: '2.16-provisoire', date: '2026-12-23', note: 'Aliments et friandises : si un ingrédient de la liste n\'est pas reconnu, la note ne dépasse pas 74/100 (jamais « Excellent »), car nous ne pouvons pas tout vérifier. Sur 800 produits parmi les plus scannés en France, aucune note ne change. Sur 900 d\'autres pays (Allemagne, Royaume-Uni, Espagne, Italie, Belgique), 4 notes passent à 74. « E306 » après « vitamines » est lu comme un additif (tocophérols). Grenade, noix de coco et glucosamine reconnues en anglais ou en italien. Liste des ingrédients illisible : la fiche invite à envoyer des photos de l\'étiquette.' },
    { version: '2.17-provisoire', date: '2026-12-23', note: 'Soins et hygiène : comme pour les aliments, si un ingrédient de la liste n\'est pas reconnu, la note ne dépasse pas 74/100 (jamais « Excellent »). Sur les soins notés du catalogue GREENPATTES, une seule note change (dentifrice Phyto\'Dent, de 100 à 74, à cause du « ferment de radis »). Soin à l\'étiquette en anglais qui ne détaille pas ses mélanges (« cleansing agents », « preservative », « emulsifiers ») : pas de note, comme en français.' },
    { version: '2.18-provisoire', date: '2026-12-23', note: 'Quand les chiffres saisis à part dans la base ne correspondent pas aux constituants analytiques recopiés de l\'étiquette, ce sont ceux de l\'étiquette qui comptent, s\'ils sont vraisemblables. La fiche le dit. Exemple : un aliment pour lapins dont toutes les cases valaient 10 % affichait trop de matières grasses (11 % au lieu de 4 %). Sur 1 800 produits réels, aucune note ne change.' },
    { version: '2.19-provisoire', date: '2026-12-24', note: 'Litière en bois pour un rongeur ou un lapin : quand l\'étiquette ne dit pas de quel bois il s\'agit (« copeaux de bois », « sciure »), ou qu\'il s\'agit d\'un bois résineux sur lequel nous n\'avons pas de source (épicéa, mélèze, douglas), la note ne dépasse pas 74/100 (jamais « Excellent ») et l\'analyse pour l\'animal invite à vérifier. Bois nommés (hêtre, peuplier, tremble, bouleau, chêne, épicéa…) reconnus comme matière : ces litières, jusque-là « En cours d\'analyse », sont notées. Les contre-indications d\'une litière (blocs pour le lapin, bois résineux) sont aussi dites dans l\'analyse pour l\'animal quand la litière est faite pour son espèce.' },
    { version: '2.20-provisoire', date: '2026-12-24', note: 'Graines des mélanges pour oiseaux reconnues, en français, en anglais et en allemand : alpiste, niger, navette, chènevis, carthame, milo et dari (noms du catalogue européen des matières premières). Une recette d\'oiseau qui n\'en contient pas d\'autres peut donc être notée au lieu de rester « En cours d\'analyse ». La « navette » n\'est plus prise pour un légume. Aucune règle de notation ne change.' },
    { version: '2.21-provisoire', date: '2026-12-24', note: 'Espèce reconnue dans les mots composés allemands et néerlandais qui commencent par elle (« Kattenhalsband », collier pour chat, « Hundeleine »). Aucune note ne change.' },
    { version: '2.22-provisoire', date: '2026-12-24', note: 'Soins : le « ferment de radis » (Leuconostoc/Radish Root Ferment Filtrate) est reconnu, avec sa fonction d\'agent antimicrobien selon la fiche CosmileEurope. Un soin dont c\'était le seul ingrédient inconnu n\'est plus limité à 74/100. Fleurs de Bach nommées en anglais : « aspen » (tremble) et « beech » (hêtre) de nouveau reconnues. Aucune autre règle ne change.' },
    { version: '2.23-provisoire', date: '2026-12-24', note: 'Mélanges pour oiseaux : « cacahouète » (autre orthographe de cacahuète), « huile végétal » (faute de frappe), graines et céréales écrites en néerlandais (pinda, zonnebloem, gierst) et en italien (girasole, miglio, panico) reconnues. Propionate de calcium et ses proches (E280 à E283) reconnus comme conservateurs, d\'après l\'avis de l\'EFSA. Une « cacahouète » compte comme une cacahuète dans la règle des mélanges de graines. Aucune autre règle ne change.' },
    { version: '2.24-provisoire', date: '2026-12-24', note: 'Noms d\'ingrédients mal écrits ou en néerlandais reconnus : « sous produits d origine végétale », « dérivés d\'origine végétale », « taurin », « Calciumcarbonat », « gist » (levure), « smaakstoffen » (arômes). Aucune règle de notation ne change.' },
    { version: '2.25-provisoire', date: '2026-12-24', note: 'Mélange de type muesli (lapin, cobaye) : « flocons de pois », « huile de tournesol » ou « tourteau de tournesol » ne suffisent plus à le reconnaître, car on les trouve aussi dans des granulés. « Mélange de céréales » et les céréales floconnées comptent. Cobaye : texte et source propres (revue vétérinaire Keeble, 2023), le tri n\'étant mesuré que chez le lapin. Chinchilla : règle retirée, faute de source.' },
    { version: '2.26-provisoire', date: '2026-12-24', note: 'Âge annoncé sur l\'étiquette (chien, chat, furet) : un produit « pour adultes et chiots » ou « Mother & Babycat » ne déclenche plus d\'alerte d\'âge. « Ageing » se lit comme « senior ». Mots des jeunes en allemand, italien, espagnol et portugais reconnus (« Welpe », « cucciolo », « cachorro », « filhote »). « Royal Canin » écrit dans le nom du produit ne fait plus croire que le produit est pour chien. Aucune règle de note ne change.' },
    { version: '2.33-provisoire', date: '2026-12-25', note: 'Ingrédients écrits en allemand, italien et espagnol reconnus (« Kartoffeln », « Bierhefe », « Rübenschnitzel », « Brühe », « Leber », « lieviti », « fegato », « semi di lino », « grasso di pollo », « pulpa de remolacha », « zanahoria »…), comme leurs noms français. « Olio di girasole » n\'est plus pris pour du poisson (« sole »). Les levures hydrolysées (« Hefehydrolysat », « idrolizzato di lievito ») ne sont plus comptées comme protéines animales. « Épaississants », « gélifiants », « thickeners » ou « Geliermittel » sans nom précis sont lus comme une famille de substances, comme les conservateurs (version 2.31). Mêmes règles et mêmes sources.' },
    { version: '2.34-provisoire', date: '2026-12-25', note: 'Étiquettes en néerlandais (Pays-Bas, Belgique) mieux lues. Ingrédients reconnus : « aardappel », « zetmeel », « tarwe », « erwten », « sojameel », « biergist », « eipoeder », « wortelen », « eend », « honing ». Familles légales lues comme des familles (« groenten », « producten van plantaardige oorsprong », « melk en melkbijproducten »). Consignes de l\'emballage (« koel en droog bewaren », « volledig diervoeder »…) et constituants analytiques (« ruw eiwit », « vocht ») ne sont plus pris pour des ingrédients. En français, « crustacés » seul est lu comme la famille « Mollusques et crustacés » et « beurre de cacahuètes » comme de l\'arachide. Sur 1 378 produits réels, une seule note change : un aliment pour poissons avec « crustacés » (64 → 60), parce qu\'une famille ne dit pas quel ingrédient précis est utilisé.' },
    { version: '2.37-provisoire', date: '2026-12-26', note: 'Protéines et graisses animales sans nom d\'animal (« protéines animales », « graisses animales », « animal fat », « Tierfett », « grassi animali », « proteine animali idrolizzate ») : comptées comme un nom vague, comme les protéines de plantes sans nom de plante (version 2.32). L\'étiquette ne dit pas de quel animal elles viennent. Un animal nommé (« graisse de poulet », « farine de saumon ») reste un nom précis. Un animal donné entre parenthèses compte en partie. Les protéines de plantes hydrolysées (« hydrolysed rice protein », « protéine de pomme de terre hydrolysée », « hydrolysat de protéines riz ») ne sont plus comptées comme protéines animales ni comme céréales.' },
    { version: '2.38-provisoire', date: '2026-12-26', note: 'Famille d\'ingrédients suivie d\'un simple mot sur la préparation entre parenthèses (« tierisches Protein (hydrolysiert) », « graisses animales (séchées) », « céréales (moulues) ») : ce mot ne dit pas de quel animal ou de quelle plante il s\'agit. Il ne compte plus comme une précision, le nom reste vague. Un nom donné entre parenthèses (« graisses animales (volaille) ») compte toujours en partie. Protéines de plantes sans nom de plante écrites en allemand, italien, espagnol ou néerlandais (« Pflanzenproteinisolat », « proteine vegetali », « proteínas vegetales », « plantaardige eiwitten ») : reconnues et comptées comme un nom vague, comme en français depuis la version 2.32.' },
    { version: '2.39-provisoire', date: '2026-12-26', note: 'Notes imprimées sous la liste plus prises pour des ingrédients : renvoi bio (« * Ingrédients issus de l\'agriculture biologique », en six langues), répartition du paquet (« Contenu total dans le produit : … », « Composition type : 80 % de croquettes… »). Les arguments de la marque recopiés dans la liste (« Action cliniquement prouvée », « recommandée par les vétérinaires ») ne sont plus repris. « Sous-produits d\'origine végétale » mal lu sur la photo (« sous-produits d\'ange végétale ») est lu comme cette famille, donc comme un nom vague. « Latte e derivati » et « leche y productos lácteos » sont lus comme la famille du lait. Sur 1 141 produits réels, deux notes baissent de 2 et 4 points (une famille légale ne dit pas quel ingrédient est utilisé), aucune alerte ne change.' },
    { version: '2.36-provisoire', date: '2026-12-26', note: 'Chat : le chocolat et le cacao sont signalés. Le Merck Veterinary Manual (2024) écrit que l\'intoxication touche surtout le chien, mais que beaucoup d\'espèces y sont sensibles. Il ne donne pas de dose pour le chat : la note est limitée à 49/100, comme pour les huiles essentielles. Le raisin devient un point de vigilance pour le chat, sans effet sur le score : la même source ne cite que des cas rapportés sans publication chez le chat.' },
    { version: '2.35-provisoire', date: '2026-12-26', note: 'Substances signalées pour le chien et le chat : la ciboulette et l\'échalote sont lues comme l\'ail et l\'oignon, en français, anglais, allemand, italien, espagnol et néerlandais (« chives », « Schnittlauch », « erba cipollina », « cebollino », « bieslook », « shallot », « Schalotte »). Salgado et al. (2011) rangent ces plantes dans le même genre (Allium) et nomment la ciboulette parmi les plus souvent en cause. Même source, même plafond. Sur 976 produits réels, aucune note ne change.' },
    { version: '2.32-provisoire', date: '2026-12-25', note: 'Protéines de plantes sans nom de plante (« protéines végétales », « isolat de protéines végétales », « protéines de céréales ») : comptées comme un nom vague, comme « vegetable protein » en anglais depuis la version 2.27. L\'étiquette ne dit pas de quelle plante elles viennent. Une plante nommée (« protéines de pois », « isolat de protéines de soja ») reste un nom précis.' },
    { version: '2.31-provisoire', date: '2026-12-25', note: 'Substances ajoutées citées seulement par leur famille (« Additifs : colorants, conservateurs ») : le critère « Les substances ajoutées » n\'est plus compté, comme pour une fiche qui n\'en parle pas, et la note est limitée à 74/100. On ne peut pas évaluer des substances dont on ne connaît pas le nom. Plus de « rien à signaler » dans ce cas.' },
    { version: '2.30-provisoire', date: '2026-12-25', note: 'Huiles essentielles écrites avec leur nom latin, comme sur les produits de soin (« Eucalyptus Globulus Leaf Oil », « Citrus Limon (Lemon) Peel Oil »), ou en anglais (« Lavender Oil ») : reconnues comme huiles essentielles, et non plus comme des huiles grasses. Pour les plantes de la liste du PDSA, mêmes alertes et même limite (49/100) pour le chat que le nom français. « Huile essentielle » lue aussi en allemand, italien, espagnol, néerlandais et portugais. L\'huile de graine et l\'extrait de ces plantes ne comptent pas.' },
    { version: '2.29-provisoire', date: '2026-12-25', note: 'Substances signalées : le raisin est lu en allemand, italien, espagnol et néerlandais (« Weintraube », « Rosinen », « uvetta », « pasas », « rozijnen »), l\'oignon et l\'ail en norvégien, suédois et danois (« løk », « hvitløk », « vitlök »). « Traubenzucker » (glucose) et les pépins de raisin ne comptent pas. Mêmes sources, mêmes plafonds.' },
    { version: '2.28-provisoire', date: '2026-12-25', note: 'Allergies : les mots composés allemands et néerlandais sont lus (« Rinderhaut » pour le bœuf, « Frischhuhn » pour le poulet, « Lachsöl » pour le poisson, « Sojaöl », « Volleipulver »), avec leurs faux amis (« Milchsäure » est l\'acide lactique, « Perlhuhn » la pintade, « Buchweizen » le sarrasin, « weizenfrei » veut dire sans blé). Noms des allergènes ajoutés en norvégien, suédois, danois, polonais, tchèque et croate (« kylling », « okse », « wołowina », « janjetina »…), et « granturco », « soybean ». « Geflügelprotein » ou « Fleischprotein » : origine non précisée, à vérifier. Aucune note ne change.' },
    { version: '2.27-provisoire', date: '2026-12-25', note: 'Étiquettes en anglais : « sucrose » compte comme sucre ajouté (saccharose), comme « sucre » ou « sugar ». « Meat & meat by-products », « vegetable protein », « plant protein » et « cereal protein » sont des noms vagues, comme leurs équivalents français. Additifs et ingrédients courants des étiquettes anglaises reconnus (vitamines, minéraux, gommes, acide phosphorique, couleurs, huile de canola…). Une substance ajoutée citée seulement par un nom commercial (« Aubygel TPF 43 ») est dite inconnue : jamais « Excellent » ni « Rien de gênant » dans ce cas.' },
    { version: '2.41-provisoire', date: '2026-12-26', note: 'Fruits à coque reconnus dans la liste des ingrédients (noix, noisettes, amandes, noix de cajou, pistaches, pignons…), en français, anglais, allemand, italien, espagnol et néerlandais. La noix de coco reste un fruit. Les laits tirés d\'une plante (lait de coco, de soja, d\'amande, d\'avoine, de riz) ne sont plus présentés comme du lait d\'animal. Propylène glycol reconnu aussi en espagnol, portugais, allemand, néerlandais, italien et polonais : l\'alerte pour le chat s\'affiche (elle manquait sur une friandise étiquetée en espagnol). Catégories « Fette und Öle », « Pflanzliche Eiweissextrakte », « derivados vegetales » et catégories tchèques reconnues comme noms vagues : une note baisse d\'un point (46 → 45).' },
    { version: '2.44-provisoire', date: '2026-12-27', note: 'Étiquettes d\'Amérique du Nord mieux lues. Les colorants écrits à l\'américaine sont reconnus comme les numéros E européens (« Red 40 » est le E129, « Yellow 5 » le E102, « Yellow 6 » le E110, ainsi que « Blue 1 », « Blue 2 » et « Red 3 »). La ciboule (« scallion », oignon vert) est signalée comme l\'ail et l\'oignon pour le chien et le chat. « Milk thistle » est le chardon-marie, une plante, et non du lait. Les mentions « Grain free », « Sugar free » ou « Soya free » ne sont plus lues comme des ingrédients (« Sugar free » comptait comme du sucre). Constituants analytiques à l\'américaine (« Crude Protein (min) ») et adresse du fabricant écartés de la liste. Ingrédients reconnus en anglais : « soybean meal », légumes, fruits, plantes, algues, minéraux et additifs. « Kit & Kaboodle » et « Kit Cat » sont des marques, plus des lots. Sur 1 048 produits d\'Amérique du Nord et d\'Europe du Nord et de l\'Est, trois notes montent parce que tous leurs ingrédients sont maintenant connus. Sur 1 726 produits parmi les plus scannés en France, en Allemagne et au Royaume-Uni, aucune note ne change.' },
    { version: '2.45-provisoire', date: '2026-12-27', note: 'Le titre « Nutritional additives (per kg) » (et son équivalent allemand) n\'est plus lu en partie comme un ingrédient. L\'huile d\'algue est présentée comme une huile, et non plus comme une algue séchée. Crevettes en anglais (« prawn »), cretons en allemand (« Grieben »), chicorée et menthe dans d\'autres langues, catégories italiennes « derivati vegetali » et « molluschi e crostacei » reconnues. Sur 1 900 produits réels, aucune note ni alerte ne change.' },
    { version: '2.46-provisoire', date: '2026-12-27', note: 'Premier ingrédient d\'origine animale reconnu dans une autre langue (« Geflügelfleisch », « Rinderherzen », « proteina di pollame ») : la fiche ne dit plus « nous ne savons pas évaluer le premier ingrédient ». Sur 1 400 produits réels, 3 fiches sans note changent de raison, aucune note ni alerte ne change.' },
    { version: '2.49-provisoire', date: '2026-12-27', note: 'Étiquettes en norvégien, suédois et danois mieux lues : viandes, poissons, abats, céréales, légumes, huiles et catégories (« kylling », « laks », « lever », « fiskemel », « oljor och fetter », « grönsaker ») reconnus. Le raisin et le chocolat sont aussi reconnus dans ces langues pour les alertes (« rosiner », « sjokolade »). « Varav 14 % lever » (« dont 14 % de foie ») n\'est plus compté comme un ingrédient de plus. « Herbe aux chats », « Ziege » (chèvre) et « Möhrchen » (carottes) sont reconnus. Sur 1 900 produits réels, aucune alerte ne change. Sept fiches qui n\'avaient pas de note en reçoivent une, toutes à 74/100 au plus : il manque la liste des substances ajoutées ou un ingrédient reste inconnu.' },
    { version: '2.51-provisoire', date: '2026-12-28', note: 'Les anciens numéros européens encore imprimés sur certaines étiquettes sont reconnus : E 672 (vitamine A), E 670 et E 671 (vitamine D), E 562 (sépiolite) et E 563 (argile sépiolitique), d\'après la directive 70/524/CEE. Un numéro E que nous ne connaissons pas, ou mal lu sur l\'étiquette, est maintenant affiché : la note ne dépasse pas 74/100, comme pour un ingrédient inconnu.' },
    { version: '2.56-provisoire', date: '2026-12-28', note: 'La vitamine E écrite sous son nom chimique (« acétate d\'alpha-tocophéryle ») est reconnue comme une vitamine, et non plus comme un conservateur ou un ingrédient inconnu. La terre de diatomées (kieselguhr, un additif qui fait tenir l\'aliment, EFSA 2025), les « protéines de légumineuses » et les « herbes et épices » sont reconnues. Aucune règle de notation ne change.' },
    { version: '2.55-provisoire', date: '2026-12-28', note: 'Quand l\'étiquette nomme les épaississants, les conservateurs ou les antioxydants après leur rôle (« gélifiant (gomme de guar) »), la fiche ne dit plus « l\'étiquette ne dit pas lesquels ». Un nom inconnu après un rôle (« épaississant (konjac) ») reste affiché comme un ingrédient inconnu, au lieu de disparaître. Carraghénanes, méthylcellulose et gomme de caroube sont aussi lus en norvégien, en anglais et en allemand, ainsi que les produits laitiers et les phosphates de sodium en norvégien. Aucune règle de notation ne change.' },
    { version: '2.69-provisoire', date: '2026-12-30', note: 'Mots espagnols et allemands reconnus dans des entrées existantes : « gelatina » (gélatine), « jarabe de glucosa » (sucre), « aromas » (arôme), « pectina » (pectine), « Citronensäure » (acide citrique). Avant, ils comptaient comme des ingrédients inconnus. Aucune note ne change sur les 669 fiches relues.' },
    { version: '2.80-provisoire', date: '2027-01-02', note: 'Désodorisants pour litière : mêmes règles que les litières, mais plus comparés à des litières ni classés avec elles. Aucune autre note ne change.' },
    { version: '2.79-provisoire', date: '2027-01-01', note: 'Constituants analytiques en espagnol et en croate mieux lus (« aceites y grasas brutos », « fibras brutas », « materia inorgánica », « Analitički sastav ») : ils ne sont plus pris pour des ingrédients. Ingrédients reconnus : nucléotides, DHA (un oméga 3), polydextrose (une fibre, pas un sucre), mono- et diglycérides d\'acides gras (E471, un additif de texture), baies de genièvre et racine de réglisse (des plantes). Sur les 505 produits des classements, aucune note ne change. Sur 588 autres fiches, trois aliments reçoivent une note grâce à leur analyse enfin lue.' },
    { version: '2.78-provisoire', date: '2027-01-01', note: 'Lecture de la composition corrigée. Un mot de préparation écrit seul après une virgule (« protéine de volaille, pauvre en cendres, séchée (15 %) », « pulpe de betterave séchée, dessucrée ») reste avec son ingrédient et son pourcentage, au lieu de devenir un faux ingrédient. Explications corrigées : les coquilles d\'œufs apportent du calcium (ce n\'était pas de l\'œuf « qui apporte des protéines »), les pépins de raisin ne sont pas le fruit, la caroube est la gousse d\'un arbre, pas un légume. La gomme de caroube (E410) est un additif de texture, pas un légume ni un insecte. Allergie à l\'œuf : les coquilles d\'œufs sont aussi lues en allemand et en anglais. Mots allemands, anglais, italiens et espagnols ajoutés à des entrées existantes (Bohnenmehl, Muskelmagen, Seealgenmehl, Insekten, Barsch, merlu, catfish, pflanzliche Fasern, Dicalciumphosphat, cloruro di sodio, farro, psillio…). Aucune note des classements ne baisse.' },
    { version: '2.77-provisoire', date: '2027-01-01', note: 'Nouveaux ingrédients reconnus : chitosane, malt et extrait de malt, baobab, grit pour oiseaux, proies entières pour reptiles (souris, rats, poussins), insectes nommés (grillons, criquets, vers de farine), « vit B1 », et les mots allemands « Saaten » (graines) et « Früchte » (fruits). Un poussin compte comme du poulet pour les allergies. Le malt pouvant venir du blé, un animal allergique au blé reçoit « à vérifier ». Pour une espèce sans repère publié, quand l\'eau n\'est pas indiquée, la fiche donne les protéines et les graisses de l\'étiquette, sans calcul sur une quantité d\'eau supposée. Sur les 505 produits des classements, 1 produit reçoit une note (il n\'en avait pas), aucune note ne change.' },
    { version: '2.76-provisoire', date: '2027-01-01', note: 'Des ingrédients bien réels n\'étaient pas reconnus, ce qui limitait la note à 74/100 : « substances minérales » écrit avec une césure invisible, le titre « oligo-éléments », « potassium » écrit seul, la glycine (un acide aminé) et le lard (une graisse de porc). « Oméga 3 » et « Oméga 6 » ne sont plus pris pour des noms commerciaux : ce sont des constituants analytiques. La glycine ou les acides aminés d\'un chélate (« chélate de zinc de glycine ») ne sont plus comptés comme des acides aminés ajoutés : c\'est un oligo-élément. Sur les 505 produits des classements, 7 notes remontent, aucune ne baisse.' },
    { version: '2.75-provisoire', date: '2026-12-31', note: 'Chocolat ou cacao pour le lapin, le cobaye, le chinchilla, les rongeurs, le furet, les oiseaux et le cheval : l\'avis de l\'EFSA (2008) cité jusqu\'ici n\'a pas été relu pour ces animaux. Nous citons maintenant le Merck Veterinary Manual, comme pour le chat : l\'intoxication touche surtout le chien, mais beaucoup d\'espèces y sont sensibles, et la dose n\'est pas connue. La note ne dépasse pas 49/100 (avant : 10/100). Sources de nutrition propres à l\'animal quand nous en avons une : NRC (2007) pour le cheval (sucre ajouté, fibres longues en premier), Keeble (2023) pour le cobaye et Fox et Marini (2014) pour le furet (premier ingrédient). Le sucre ajouté du lapin et des oiseaux cite de nouveau la source de leur espèce (une erreur citait celle du chien et du chat). Quand la seule source trouvée porte sur une autre espèce, la fiche le dit. Vitamines et minéraux ajoutés : pour les animaux autres que le chien et le chat, la source est le règlement européen des additifs, plus la FEDIAF (qui ne parle que du chien et du chat). Aucune autre note ne change.' },
    { version: '2.74-provisoire', date: '2026-12-30', note: 'Aucune note ne change. Dans « Ce qu\'il y a dedans », un ingrédient qui contient une substance signalée pour l\'animal (ail, oignon, raisin…) est écrit en rouge « Substance signalée » et renvoie à l\'alerte. Il n\'est plus présenté comme un ingrédient ordinaire (« Ail en poudre : apporte des fibres »).' },
    { version: '2.73-provisoire', date: '2026-12-30', note: 'Aucune note ne change. Listes en néerlandais : « zonnebloemolie » (huile de tournesol) n\'est plus lue comme une graine, « zalmolie » (huile de saumon) n\'est plus lue comme un poisson. « koolzaadolie », « olijfolie », « visolie », « kippenvet », « gevogeltevet » (graisse de volaille), « rundervet »… sont reconnus. « Polydextrose » n\'est plus lu comme du sucre : on dit qu\'on ne le connaît pas.' },
    { version: '2.72-provisoire', date: '2026-12-30', note: 'Aucune note ne change. Liste écrite dans une autre langue : « Salt » devient « Salt (sel) », « Potassium chloride » devient « Potassium chloride (chlorure de potassium) ». « Trichoderma longibrachiatum » (extrait de fermentation) n\'est plus lu comme du chia : on dit qu\'on ne le connaît pas. « L-ascorbyl-2-polyphosphate » n\'est plus lu comme un phosphate de calcium, c\'est de la vitamine C.' },
    { version: '2.71-provisoire', date: '2026-12-30', note: 'Aucune note ne change. Les listes (classements, recherche) montrent les mêmes badges « Attention » et « À vérifier » que la fiche, analyse pour l\'animal comprise. Les friandises mieux notées sont proposées, que l\'étiquette écrive « aliment complémentaire » ou non. Huiles essentielles : « signalées comme toxiques » (PDSA).' },
    { version: '2.70-provisoire', date: '2026-12-30', note: 'Tourteaux de soja, de colza et de tournesol reconnus (« tourteau de colza », « soybean meal », « canola meal », « Sojaextraktionsschrot »…). C\'est ce qui reste de la graine quand on en a retiré l\'huile : une source de protéines. Avant, « tourteau de colza » ou « sunflower meal » étaient présentés comme une graine riche en huile, et « canola meal » n\'était pas reconnu. Source relue : catalogue européen des matières premières, partie C, points 2.14, 2.18 et 2.19.' },
    { version: '2.68-provisoire', date: '2026-12-30', note: 'Vinaigre : « vinaigre de cidre de pomme », « apple cider vinegar » ou « rice vinegar » sont lus comme du vinaigre. Avant, ils étaient lus comme un fruit ou une céréale. La fiche ne cite plus le catalogue européen des matières premières pour le vinaigre : il n\'y figure pas. Aucune note ne change.' },
    { version: '2.67-provisoire', date: '2026-12-30', note: 'Allergies : « viande d\'agneau » ou « porc (viandes 20 %) » ne fait plus croire à une viande d\'origine inconnue. À l\'inverse, foie, abats, « huiles et graisses » et facteurs d\'appétence sans animal nommé sont « à vérifier », car ils peuvent venir de l\'animal auquel le vôtre est allergique. Buffle, bison et yak signalés à vérifier en cas d\'allergie au bœuf (ce sont aussi des bovins). Un produit dont les allergies ne peuvent pas être vérifiées n\'est plus proposé comme « sans alerte ». Liste d\'ingrédients avec au moins deux parenthèses jamais refermées : texte coupé ou mal recopié, pas de note. « Conservateurs et antioxygènes : extrait de tocophérol, extrait de romarin » : l\'étiquette dit lesquels, la mention « L\'étiquette ne dit pas lesquels » n\'est plus affichée.' },
    { version: '2.66-provisoire', date: '2026-12-29', note: 'Le manioc écrit en anglais (« cassava », « cassava root flour ») est reconnu comme amidon ou fécule, comme « manioc » et « tapioca ». Avant, il comptait comme un ingrédient inconnu.' },
    { version: '2.65-provisoire', date: '2026-12-29', note: 'Allergies : une grande famille d\'ingrédients écrite dans une autre langue (« meso i proizvodi životinjskog porijekla », « carne e subprodutos animais ») est vérifiée comme en français. Avant, l\'appli pouvait écrire « Pas trouvé : du poulet » alors que l\'étiquette ne dit pas de quelles viandes il s\'agit. Sucres : « glukozni sirup », « honing », « dekstrose » et les autres mots de l\'entrée « Sucre » comptent comme du sucre ajouté. Avant, la liste les nommait « Sucre » mais la fiche disait « Pas de sucre ajouté ». Mots croates, portugais et bulgares courants reconnus (viandes, abats, céréales, légumes, catégories d\'étiquetage), ainsi que « triticale ». Allergies : formes croates déclinées (« pileća mast », graisse de poulet, « govedine », « ribe »), mots portugais (« peixe », « bovino », « suíno ») et bulgares ajoutés aux allergènes.' },
    { version: '2.64-provisoire', date: '2026-12-29', note: 'Sous-produits écrits en anglais (« meat by-products », « chicken by-product meal », « poultry by-products », « Chicken and poultry co-products ») : avant, lus comme de la viande. On sait de quel animal ils viennent, mais pas quels morceaux : ils comptent maintenant comme un nom flou, comme la catégorie « viandes et sous-produits animaux ». Le mot de l\'étiquette reste affiché. « Poultry fat », « poultry oil », « poultry tallow », « duck fat » sont lus comme de la graisse animale, et non plus comme de la viande. « Colour (non-artificial) » est lu comme un colorant. « Lucerne » (luzerne) et « capsicum » (poivron) sont reconnus. Sur 1 074 fiches relues, aucune fiche européenne ne change. 5 fiches américaines perdent de 6 à 11 points.' },
    { version: '2.63-provisoire', date: '2026-12-29', note: 'Rein, rate et os écrits en anglais, en allemand ou en espagnol (« kidney », « spleen », « Nieren », « Milz », « bazo », « bone ») : lus comme des abats ou des os, comme en français. Avant, ils étaient comptés comme des ingrédients inconnus. « Bone broth » reste un bouillon. Un nom inconnu suivi d\'une parenthèse (« British & Irish Farmed (Beef 23 %, Kidney 5 %) ») est lu d\'après le premier élément de la parenthèse : avant, un abat cité en dernier passait avant la viande citée en premier.' },
    { version: '2.62-provisoire', date: '2026-12-29', note: '« Oils », « Öle » ou « aceites » écrits seuls dans la liste : lus comme la catégorie « huiles et graisses », comme « huiles » seul en français (on ne sait pas lesquelles). Avant, ils étaient comptés comme des ingrédients inconnus. Le renvoi « *Chunk typically 40% of product » et le titre « acids » suivi des noms des acides ne sont plus pris pour des ingrédients. « Various sugars » (anglais) et « verschiedene Zuckerarten » (allemand) sont lus comme la catégorie « sucres », comme « sucres » en français. Sur les 413 fiches relues, une seule note change : une friandise anglaise passe de 51 à 49/100, la note qu\'elle aurait avec la même étiquette en français.' },
    { version: '2.61-provisoire', date: '2026-12-29', note: 'Caramel cité comme colorant (« colorant : caramel », « Colour (Caramel) », « caramel color », « colorante caramelo », « caramel E150a ») : lu comme un additif colorant, autorisé en Europe, et non plus comme un sucre ajouté. Le caramel seul dans la liste reste compté comme un sucre ajouté : on ne devine pas. Aucune note ne change sur les 413 fiches relues.' },
    { version: '2.60-provisoire', date: '2026-12-29', note: 'Liste d\'ingrédients écrite dans une autre langue : le nom français de ce que l\'appli a reconnu est écrit à côté du mot lu (« Rapsolje (huile végétale) »). « Bouillon de poulet » et « chicken broth » sont lus comme du bouillon, et non plus comme de la viande. « Vegetable glycerin » est lu comme de la glycérine, et non plus comme un légume. « Fleisch und tierische Nebenprodukte » est lu comme la catégorie « viandes et sous-produits animaux ». Les phrases « may also contain » et « davon » ne sont plus prises pour des ingrédients. Aucune note ne change sur les 400 fiches relues.' },
    { version: '2.59-provisoire', date: '2026-12-29', note: 'Litière dont la fiche ne donne qu\'une partie de la composition (« 88 % bois résineux ») : la note est limitée à 74/100 et la fiche ne dit plus « Rien à signaler » pour le parfum, car on ne sait pas de quoi est fait le reste. « Huiles essentielles » sans nom dans un aliment : reconnues comme un nom vague (on ne sait pas lesquelles), au lieu d\'un ingrédient inconnu. L\'encadré du chat les signale toujours. Une allergie déclarée est dite aussi quand le produit est fait pour une autre espèce, ou quand on ne sait pas pour quelle espèce il est fait. Un produit d\'Open Pet Food Facts dont toutes les catégories sont celles d\'un produit pour humains (un fromage) et dont le nom n\'évoque aucun animal n\'est plus analysé comme un produit pour animal. Sur 1 782 fiches parmi les plus scannées, aucune autre note ne change.' },
    { version: '2.58-provisoire', date: '2026-12-29', note: 'La taurine est expliquée selon l\'espèce : sur une fiche pour chat, elle reste « indispensable au chat ». Pour les autres animaux, la fiche dit seulement que c\'est un acide aminé autorisé comme additif pour toutes les espèces. Aucune règle de notation ne change.' },
    { version: '2.57-provisoire', date: '2026-12-29', note: 'Le carbonate de potassium et le MSM (méthylsulfonylméthane) sont reconnus. Ils étaient comptés comme des ingrédients inconnus, ce qui limitait la note à 74/100. Les deux figurent au catalogue européen des matières premières. L\'appli n\'évalue pas l\'effet annoncé du MSM. Aucune règle de notation ne change.' },
    { version: '2.54-provisoire', date: '2026-12-28', note: 'Quand l\'étiquette écrit le rôle d\'un additif avant son nom (« conservateur (sorbate de potassium) », « acidity regulator (citric acid) », « Säuerungsmittel (Zitronensäure) »), le rôle n\'est plus compté comme un ingrédient : l\'additif est affiché seul, avec son explication et sa source. Si le nom entre parenthèses est inconnu, la ligne reste un ingrédient inconnu. Quelques additifs déjà connus sont aussi lus en anglais, en allemand, en espagnol et en norvégien. Aucune règle de notation ne change.' },
    { version: '2.53-provisoire', date: '2026-12-28', note: 'Deux additifs courants sur les étiquettes d\'Amérique et d\'Amérique latine sont reconnus : l\'acide lactique (E270, il règle l\'acidité et aide à conserver l\'aliment) et le bisulfate de sodium (un sel acide autorisé pour les animaux de compagnie). Ils étaient comptés comme des ingrédients inconnus. Aucune règle de notation ne change.' },
    { version: '2.52-provisoire', date: '2026-12-28', note: 'Des gammes de friandises connues sont rangées avec les friandises même quand la fiche ne le dit pas : Whiskas Temptations, Felix Party Mix, Pedigree Schmackos, Jumbone, Markies, Whiskas Dentabits, Fido Fun Tastix, Catisfactions, et les mots néerlandais « hondensnacks » et « kattensnacks ». Elles sont notées avec la grille des friandises et comparées à d\'autres friandises, plus à des repas complets. Aucune règle de notation ne change.' },
    { version: '2.50-provisoire', date: '2026-12-28', note: 'Le plasma et le sang (« plasma de porc », « farine de sang », « blood plasma », « plasma suíno ») sont reconnus comme des produits sanguins, et plus comme de la viande (règlement (UE) n° 68/2013). Quand l\'étiquette ne dit pas de quel animal vient le plasma ou le sang, une allergie au porc, au poulet ou au bœuf est signalée « à vérifier » au lieu de « aucune incompatibilité ».' },
    { version: '2.48-provisoire', date: '2026-12-27', note: 'Étiquettes en espagnol, portugais et italien mieux lues : vitamines, minéraux et acides aminés (« vitamina K3 », « biotina », « cloreto de colina », « sulfato ferroso ») rangés avec les substances ajoutées, ingrédients courants reconnus (« gordura de frango », « farinha de vísceras de aves », « grasa de ave », « sal »), catégories italiennes (« Pesci e sottoprodotti ») comptées comme des catégories, numéros E écrits avec un tiret (« E-200 ») lus. Sur plus de 1 000 fiches parmi les plus scannées en France et chez ses voisins, aucune note n\'a changé.' },
    { version: '2.47-provisoire', date: '2026-12-27', note: 'Alertes de sécurité dans d\'autres langues : l\'ail et l\'oignon (« ajo », « alho », « czosnek »…), le xylitol (« xilitol », « ksylitol », « Xylit »), le raisin, le chocolat et l\'arbre à thé écrits en espagnol, portugais, italien, polonais, tchèque ou croate sont reconnus. Le beurre de cacao, les pépins de raisin et la busserole (« uva ursi ») ne donnent pas d\'alerte, dans ces langues aussi. Un premier ingrédient reconnu dans une autre langue (« harina de trigo ») n\'est plus dit « non évalué ». Sur 2 959 produits réels, aucune note ni alerte ne change, une fiche sans note change de raison.' },
    { version: '2.43-provisoire', date: '2026-12-27', note: 'Petits animaux : un repas pour « lapin toy » (une taille de race) n\'est plus rangé parmi les jouets, et « Nourriture pour poisson » est reconnu comme fait pour les poissons. Seul, sans « pour », le mot « poisson » reste une saveur. Aucune note existante ne change.' },
    { version: '2.42-provisoire', date: '2026-12-27', note: 'Le refus européen du dioxyde de titane et de l\'éthoxyquine vise l\'alimentation des animaux : il ne s\'applique plus aux shampoings et autres soins (un shampoing pour chien était plafonné à 24/100 à tort). Dans les aliments, le dioxyde de titane est aussi repéré quand il est écrit en anglais, en allemand, en italien ou en espagnol. Couleurs des soins reconnues (mica, dioxyde de titane, numéros CI). « Hundeshampoo », « Katzenshampoo », « champú » rangés dans les soins.' },
    { version: '2.40-provisoire', date: '2026-12-26', note: 'Consignes de l\'emballage recopiées dans la liste plus prises pour des ingrédients, en allemand, anglais, italien et espagnol (« Trocken lagern », « feed up to 2 chews per week », « Servire a temperatura ambiente »), ni le type d\'aliment (« Alimento completo per gatti adulti »). Les effets annoncés par la marque (« réduisent la formation du tartre », « glossy coat ») ne sont jamais repris. Catégories d\'étiquetage lues en norvégien, danois, suédois, polonais, portugais et croate (« Kjøtt og animalske biprodukter », « mięso i produkty pochodzenia zwierzęcego », « Korn », « cereais »), comme noms vagues. Le sucre est reconnu dans ces langues (« cukry », « sukker », « açúcar », « šećer ») : jamais « Pas de sucre ajouté » quand il y en a. « Tasty Minis » (Pedigree) et « przysmaki » (polonais) : des friandises. Sur 2 400 produits réels, 7 produits jusque-là sans note en reçoivent une, aucune note ni alerte existante ne change.' },
  ],

  mentions: {
    // Demande de Chloé (21/12/2026) : la version est écrite sur la page « Méthode de notation », pas sur chaque fiche
    methode: 'Méthode publique et sourcée — Ne remplace pas l\'avis d\'un vétérinaire',
    odbl: 'Données : (c) contributeurs Open Pet Food Facts / Open Products Facts, licence ODbL',
    releve: 'Données : composition lue sur le site {site} le {date}. Elle a pu changer depuis : comparez avec l\'emballage.',
    greenpattes: 'Données : fiche du produit publiée sur greenpattes.com par le vendeur',
    contribution: 'Fiche ajoutée par un utilisateur de GREENPATTES Scan et vérifiée par l\'équipe GREENPATTES. Données : (c) contributeurs GREENPATTES Scan, licence ODbL',
    ia: 'Informations lues sur la photo par une IA : vérifiez-les',
    // Produit pour humains reconnu dans une autre base ouverte (23/12) : seul son nom est repris
    odblHumains: 'Données : (c) contributeurs {base}, licence ODbL',
  },

  // Lecture du score : la couleur est toujours doublée du mot.
  levels: [
    { min: 75, label: 'Excellent', color: '#00B894', tint: '#CDEFE0', ink: '#006B54' },
    { min: 50, label: 'Bon', color: '#7CB342', tint: '#E6F2D6', ink: '#43691C' },
    { min: 25, label: 'Médiocre', color: '#E67E22', tint: '#FBE3CC', ink: '#924506' },
    { min: 0, label: 'Mauvais', color: '#D63B3B', tint: '#F8D7D7', ink: '#B42323' },
  ],

  // Règles de sécurité appliquées avant la grille
  caps: { toxic: 10, banned: 24, doseInconnue: 49, sousMinimum: 74 }, // doseInconnue : huile essentielle déconseillée par le PDSA, qui juge le risque faible en très petite quantité
  // Outils (tire-tique) rangés avec les antiparasitaires ou les soins : ce sont des accessoires
  outils: ['tire-tique', 'tire-tiques', 'tire tique', 'tire tiques', 'tick twister', 'crochet à tiques'],
  // Alternatives proposées quand le produit scanné ne convient pas : note minimale
  // Recette sans ingrédient d'origine animale lu (tous les ingrédients reconnus) : les produits proposés à la place doivent l'être aussi,
  // sinon une pâtée végétale se voit proposer des pâtées à la viande. Ne sert qu'à choisir les produits comparables, jamais à noter.
  alternatives: { noteMin: 50, recetteVegetale: { especes: ['chien', 'chat'], familles: ['alimentation'], groupesAnimaux: ['animal'], idsAnimauxOuIncertains: ['cat-graisse-animale', 'graisse-animale', 'huile-poisson', 'cat-gras', 'glucosamine'], lignesMin: 2 } },
  // Croquettes ou pâtée, quand la fiche ne le dit pas : protéines telles quelles (chien et chat). Une pâtée, pleine d'eau, en a peu. Sert à
  // ranger et à proposer des produits comparables, jamais à noter.
  formatParProteines: { secMin: 20, humideMax: 13 },
  // Croquettes ou pâtée d'après le nom et les catégories (mêmes usages : ranger, proposer des produits comparables, jamais noter).
  // Mots sûrs seulement : « filets », « morceaux », « soupe », « lait » peuvent être une friandise ou un aliment complémentaire,
  // et « brokjes » (néerlandais) se dit des croquettes comme des morceaux en sauce.
  formatParMots: {
    sec: ['croquette', 'croquettes', 'kibble', 'kibbles', 'dry', 'sec', 'biscuits', 'granules', 'granulés', 'extrudes', 'extrudés', 'aliment sec', 'nourriture sèche',
      'trockenfutter', 'crocchette', 'crocchetta', 'pienso', 'droogvoer'],
    humide: ['patee', 'pâtée', 'pâtées', 'pate', 'pâté', 'pâtés', 'mousseline', 'mousselines', 'terrine', 'terrines', 'mousse', 'mousses', 'emince', 'émincé', 'émincés', 'effiles', 'effilés',
      'sachet', 'sachets', 'boite', 'boîte', 'boîtes', 'gelee', 'gelée', 'sauce', 'sauces', 'wet', 'pouch', 'humide', 'bouchee', 'bouchée', 'bouchees', 'bouchées', 'barquette', 'barquettes',
      'mijoté', 'mijotés', 'tin', 'conserve', 'canette', 'nassfutter', 'umido', 'natvoer', 'saus', 'blik'],
  },
  // Libellés des groupes d'ingrédients (glossaire : ingredients.js)
  groupesIngredients: Object.fromEntries(Object.entries(groupes).map(([k, g]) => [k, g.label])),
  pluriels: { chien: 'chiens', chat: 'chats', lapin: 'lapins', cobaye: 'cobayes', chinchilla: 'chinchillas', rongeur: 'rongeurs', furet: 'furets', oiseau: 'oiseaux', poisson: 'poissons', reptile: 'reptiles', cheval: 'chevaux' },
  // Qui sont les organismes cités (affiché sous les sources)
  // Ce que la note dit et ne dit pas, et les points ouverts aux vétérinaires (demande de Chloé du 21/12/2026)
  portee: {
    dit: [
      'L\'étiquette est-elle claire ?',
      'Y a-t-il assez de protéines et de graisses, d\'après les repères publiés ?',
      'Y a-t-il une substance à signaler, d\'après une source publique ?',
    ],
    neDitPas: [
      'La vraie qualité des ingrédients, ni s\'ils se digèrent bien. L\'étiquette ne permet pas de le savoir.',
      'Les contrôles faits par le fabricant, ni qui a créé la recette. Nous n\'avons pas cette information.',
      'La bonne quantité pour votre animal.',
      'Si le produit convient à un animal malade. C\'est à votre vétérinaire de le dire.',
    ],
    limites: [
      { titre: 'La liste des ingrédients ne dit pas tout', texte: 'L\'association mondiale des vétérinaires pour petits animaux (WSAVA) écrit que cette liste ne renseigne pas sur la qualité des ingrédients, et qu\'elle peut tromper. Nous le disons donc clairement : notre note regarde surtout si l\'étiquette est claire. Elle ne dit pas qu\'un aliment est meilleur pour la santé.', sources: ['wsavaOutils', 'wsavaFaq'] },
      { titre: 'Un sous-produit n\'est pas un mauvais ingrédient', texte: 'La WSAVA rappelle que les sous-produits peuvent être d\'excellents ingrédients. Nous retirons des points quand l\'étiquette ne dit pas de quel animal ou de quelle plante il s\'agit, pas parce que c\'est un sous-produit. Le règlement européen permet ces noms généraux.', sources: ['wsavaFaq', 'reg767'] },
      { titre: 'Un minimum n\'est pas un objectif', texte: 'Dépasser le minimum de graisses n\'est pas une qualité. Un aliment gras est riche en énergie et peut faire prendre du poids, surtout si l\'animal mange à volonté. Mais donner trop à manger compte encore plus. Pour le chien et le chat adultes en bonne santé, nous n\'avons trouvé aucun maximum officiel : nous ne retirons donc pas de points. Le curseur de la fiche utilise un repère prévu pour les adultes qui ont perdu du poids et ne doivent pas en reprendre : 14 % de graisses hors eau pour le chien, 18 % pour le chat. Ses auteurs sont liés à un fabricant, Hill\'s.', sources: ['verbruggheObesite', 'saavedra2024', 'fediaf', 'tollObesite'] },
      { titre: 'Les points sont notre choix', texte: 'Les sources disent s\'il y a une raison de signaler quelque chose. Elles ne disent pas combien de points enlever. Ce nombre, c\'est GREENPATTES qui le choisit, et c\'est le même pour tous les produits. La note est donc une opinion, fondée sur des faits.', sources: [] },
      { titre: 'Nos repères sont plus solides pour le chien et le chat', texte: 'Pour eux, la FEDIAF publie des minimums. C\'est la fédération des fabricants, ses chiffres s\'appuient sur des travaux scientifiques. Pour les autres animaux, nous avons retenu des minimums d\'après des manuels. Ils sont moins précis.', sources: ['fediaf', 'lapinNutrition', 'nrc1995'] },
      { titre: 'Nous dépendons de l\'étiquette', texte: 'Nous ne faisons pas d\'analyse en laboratoire. Une fiche peut être ancienne ou contenir une erreur. L\'emballage a toujours raison.', sources: [] },
    ],
    // Questions sur lesquelles l'avis d'un vétérinaire est demandé
    questions: [
      'Quelle place donner à la recette dans la note, alors que la liste des ingrédients dit peu de choses de leur qualité ?',
      'Le curseur des graisses change de couleur à 14 % hors eau pour le chien et 18 % pour le chat. Est-ce le bon repère ? Faut-il un jour retirer des points au-dessus ?',
      'Existe-t-il des repères publiés assez solides pour les poissons, les reptiles et les oiseaux autres que les perroquets et les perruches ?',
      'Quelle limite pour un soin qui contient une huile essentielle sans en donner la dose ?',
      'Quelles informations demander aux fabricants (créateur de la recette, contrôles, digestibilité) ?',
    ],
    // Remarques de vétérinaires publiées avec leur accord écrit : { date, nom, titre, liens, remarque, reponse }. Rien d'inventé ici.
    avis: [],
  },
  organismes: [
    ['FEDIAF', 'la fédération européenne des fabricants d\'aliments pour animaux. Elle publie des repères nutritionnels pour le chien et le chat.'],
    ['EFSA', 'l\'Agence européenne qui évalue la sécurité des aliments.'],
    ['WSAVA', 'l\'association mondiale des vétérinaires pour petits animaux. Elle publie des conseils sur l\'alimentation.'],
    ['PDSA', 'une association britannique qui soigne les animaux. Ses conseils sont écrits par des vétérinaires.'],
    ['ASPCA', 'le centre antipoison pour animaux, aux États-Unis.'],
    ['Merck Veterinary Manual', 'un manuel de référence écrit par des vétérinaires.'],
    ['ADEME', 'l\'agence publique française chargée de l\'environnement et de l\'énergie.'],
    ['FDA', 'l\'agence américaine des aliments et des médicaments.'],
    ['Règlement', 'une loi européenne, valable en France.'],
  ],
  texts: {
    composition: {
      ordre: 'Le numéro 1 est le plus présent. Touchez un ingrédient pour en savoir plus.',
      ordreSoin: 'Touchez un ingrédient pour en savoir plus.',
      additifsAbsents: 'La fiche n\'en parle pas. Regardez l\'emballage : il peut y en avoir.',
      additifsNonReconnus: 'La fiche en parle, mais l\'appli ne reconnaît aucune substance.',
      additifNomCommercial: 'L\'étiquette donne un nom commercial. Nous ne savons pas ce que c\'est, et nous préférons ne rien en dire plutôt que de nous tromper.',
      additifCodeInconnu: 'Ce numéro n\'est pas dans notre liste, ou il a été mal lu sur l\'étiquette. Nous ne savons pas ce que c\'est, et nous préférons ne rien en dire plutôt que de nous tromper.',
      avertissement: 'Nous expliquons à quoi sert chaque ingrédient. Ce n\'est ni une allégation de santé ni un conseil vétérinaire.',
      // Texte « ingrédients » qui ne contient que l'analyse et les additifs : pas de liste à montrer (séance du 24/12/2026)
      sansListeAjouts: 'La liste des ingrédients manque. La fiche indique seulement ce qui a été ajouté à la recette.',
    },
    curseur: { basProt: 'Trop peu', juste: 'Un peu juste', assez: 'Assez', bas: 'Trop peu', modere: 'Modéré', gras: 'Plus gras' },
    graissesModere: 'C\'est une quantité modérée : elle reste sous le repère de {repere} % d\'un manuel vétérinaire, prévu pour {article} adulte qui a perdu du poids et ne doit pas en reprendre.',
    graissesGras: 'C\'est plus que {repere} %, le repère d\'un manuel vétérinaire pour {article} adulte qui doit éviter de reprendre du poids. C\'est courant. Pour un animal mince et actif, ce n\'est pas gênant. S\'il grossit facilement, surveillez la quantité.',
    graisses: 'Graisses : {v} % hors eau. Le minimum conseillé ({min} %) est couvert. Les graisses apportent plus de deux fois plus d\'énergie que les protéines : si la ration est trop grande, l\'animal prend du poids. {zone} Nos sources ne donnent pas de maximum, la note ne change donc pas.',
    horsEau: '« Hors eau » : on retire l\'eau du calcul pour comparer équitablement croquettes et pâtées.',
    sel: 'Contient du sel ajouté. Un animal en bonne santé s\'adapte à des quantités variables : cela ne compte pas dans la note. S\'il est malade du cœur ou des reins, demandez à votre vétérinaire.',
    recyclagePlante: 'Pour les restes de plante et de terreau, renseignez-vous auprès de votre commune.',
    recyclagePile: 'Il contient une pile ou de l\'électronique : rapportez-le en magasin ou en déchetterie, jamais à la poubelle.',
    recyclageCarton: 'Le carton seul et propre va avec les papiers et les emballages. Retirez d\'abord les autres matières. En cas de doute, renseignez-vous auprès de votre commune.',
    recyclage: 'Le bac jaune est réservé aux papiers et aux emballages. Un accessoire usé n\'y va pas : renseignez-vous auprès de votre commune.',
    sansNotePlanete: 'Pourquoi pas de note « planète » ? En Europe, un label environnemental doit être certifié ou créé par une autorité publique. Nous donnons donc des faits, avec leurs sources.',
    chrome: 'En Europe, le chrome VI est limité à 3 mg par kilo dans les cuirs qui touchent la peau.',
    origineInconnue: 'L\'origine n\'est pas indiquée sur la fiche. Regardez l\'emballage.',
    animal: {
      // Additif refusé dans l'UE (éthoxyquine…) : vaut pour toutes les espèces, jamais « rien de gênant » (séance du 24/12/2026, 15 h 47)
      additifRefuse: 'Un additif refusé en Europe', additifRefuseTexte: 'Contient {label}. Son autorisation est refusée dans l\'Union européenne pour l\'alimentation des animaux.',
      espece: 'Son espèce', especeOk: 'Ce produit est fait pour les {pluriel}.', especeInconnue: 'L\'étiquette ne dit pas pour quel animal il est fait.',
      substances: 'Ce qu\'{il} doit éviter', substancesAVerifier: 'Une substance à vérifier', substancesOk: 'Rien de notre liste à éviter pour les {pluriel} n\'apparaît dans les ingrédients.',
      substancesFleurs: 'Rien de notre liste à éviter pour les {pluriel} n\'apparaît, mais nous ne savons pas évaluer les préparations de fleurs.',
      substancesSauf: 'Rien de notre liste à éviter pour les {pluriel} n\'apparaît, mais nous ne connaissons pas : {inconnus}.', allergieInconnue: 'Pas trouvé : {liste}. Mais nous n\'avons pas pu lire ou reconnaître : {inconnus}. Vérifiez sur l\'emballage.',
      substancesSansAdditifs: 'Rien de notre liste à éviter pour les {pluriel} n\'apparaît dans les ingrédients. Mais la fiche ne dit pas quelles substances ont été ajoutées. Certaines peuvent être sur notre liste, comme {additifs} : regardez l\'emballage.', substancesListeCourte: 'Notre liste pour les {pluriel} est encore courte. Nous avons cherché : {liste}. Rien de cela n\'apparaît dans les ingrédients.', substancesSansListe: 'Nous n\'avons pas encore de liste de substances à éviter pour les {pluriel}.',
      autreEspece: 'L\'alerte de cette fiche concerne {article}, pas {nom}. Elle limite la note, car le produit est aussi vendu pour cet animal.',
      complement: 'En plus de ses repas', complementAvis: 'L\'appli ne peut pas dire si cet aliment complémentaire est utile à {nom}, ni en quelle quantité. Demandez à votre vétérinaire avant de le donner.',
      risqueSoin: 'Contient {quoi}. {d}',
      substancesSoin: 'Rien de notre liste à éviter pour les {pluriel} n\'apparaît, mais nous n\'avons pas assez de sources pour évaluer ce produit.', substancesLavant: 'Rien de notre liste à éviter pour les {pluriel} n\'apparaît, mais la liste des ingrédients est sans doute incomplète.', litiereAVerifier: 'La matière, à vérifier', litiereMatiere: 'La fiche donne la matière, mais pas la liste complète des ingrédients. Regardez l\'emballage.', quiAdulteTous: { chien: 'un chien adulte', chat: 'un chat adulte' }, resteInconnu: 'La fiche ne dit pas de quoi est fait le reste du produit ({reste} %). Regardez l\'emballage.',
      substancesMelange: 'L\'étiquette ne détaille pas un mélange : nous ne pouvons pas vous rassurer sur ce point.',
      substancesPartiel: 'Une partie des ingrédients n\'a pas pu être lue : nous ne pouvons pas vous rassurer sur ce point.', substancesInconnues: '{listeEtat} : impossible à vérifier.', substancesMedicament: 'Pour un médicament ou un biocide, nous n\'analysons pas la composition. Suivez la notice et demandez conseil à votre vétérinaire ou à votre pharmacien.', listeManque: 'La liste des ingrédients manque', matiereManque: 'La matière de la litière n\'est pas indiquée', listeIllisible: 'La liste des ingrédients n\'a pas pu être lue',
      allergiesEtSubstances: 'Ses allergies, ce qu\'{il} doit éviter', sansListeUne: '{listeEtat} : impossible de savoir s\'il contient {liste} (allergie de {nom}) ou une substance à éviter pour les {pluriel}. Regardez l\'emballage.', sansListePlusieurs: '{listeEtat} : impossible de savoir s\'il contient {liste} (allergies de {nom}) ou une substance à éviter pour les {pluriel}. Regardez l\'emballage.',
      allergies: 'Ses allergies', allergieSansListe: '{listeEtat} : impossible de savoir s\'il contient {liste}. Regardez l\'emballage.', allergieAbsente: 'Pas trouvé dans la liste des ingrédients : {liste}.',
      age: 'Son âge', ageOk: 'Prévu pour {stade}. {nom} a {age}.', ageManquant: 'Ajoutez l\'âge de {nom} dans son profil pour vérifier.', ageInconnu: 'L\'étiquette ne précise pas pour quel âge. Vérifiez sur l\'emballage.',
      stades: { tous: 'tous les âges', jeune: 'les jeunes animaux', senior: 'les animaux âgés', adulte: 'les adultes', jeuneEtAdulte: 'les jeunes et les adultes' },
      nutrition: 'Ses besoins en protéines et en graisses',
      agePetit: '{nom} est en pleine croissance : l\'étiquette ne dit pas si ce produit est fait pour les jeunes. Vérifiez sur l\'emballage.',
      nutritionOk: 'Protéines : {p} hors eau (minimum conseillé pour {qui} : {pm}). Graisses : {g} (minimum : {gm}).',
      nutritionJuste: 'Assez de protéines pour un animal actif, mais un peu juste pour {qui}. Protéines : {p} hors eau (minimum conseillé : {pm}). Graisses : {g} (minimum : {gm}).',
      nutritionJusteInconnu: 'Assez de protéines pour un animal actif, mais un peu juste pour {qui}. Le profil de {nom} ne dit pas comment il vit : complétez-le pour une réponse précise. Protéines : {p} hors eau (minimum conseillé : {pm}). Graisses : {g} (minimum : {gm}).',
      nutritionBas: 'Pas assez de {bas} pour {qui}. Protéines : {p} hors eau (minimum conseillé : {pm}). Graisses : {g} (minimum : {gm}).',
      quiTresJeune: { chien: 'un chiot de moins de 14 semaines', chat: 'un chaton' }, quiJeune: { chien: 'un chiot de plus de 14 semaines', chat: 'un chaton' }, quiCalme: { chien: 'un chien calme', chat: 'un chat calme, stérilisé ou d\'intérieur' }, quiAdulte: { chien: 'un chien adulte actif', chat: 'un chat adulte actif' },
      besoins: 'Ses besoins', poidsGraisses: '{nom} a un peu de poids en trop, d\'après son profil. Cet aliment contient {g} de graisses hors eau, et les graisses apportent beaucoup d\'énergie.{repere} Demandez à votre vétérinaire la bonne quantité.', poidsSterilise: '{nom} est stérilisé{e}, d\'après son profil. Un animal stérilisé prend plus facilement du poids. Cet aliment contient {g} de graisses hors eau.{repere} Ce qui compte surtout, c\'est la bonne quantité.', poids: 'Son poids', sante: 'Sa santé et son mode de vie',
      santeInconnue: 'Dans son profil : {liste}. L\'étiquette ne suffit pas pour dire si ce produit lui convient : demandez à votre vétérinaire.',
      matieres: 'Les matières', matieresAbsentes: 'La fiche ne dit pas en quoi il est fait : nous ne pouvons rien vérifier.', matieresFloues: 'Une partie des matières n\'est pas précisée ou nous est inconnue. Demandez au vendeur.', matieresDuNom: 'Seul le nom du produit parle de sa matière. La fiche ne donne pas la liste complète : demandez au vendeur.',
      machonne: '{nom} mâchonne beaucoup ses jouets. Vérifiez qu\'il ne peut ni l\'avaler ni en arracher des morceaux.',
      taille: 'Sa taille', tailleInconnue: 'L\'appli ne peut pas savoir si la taille convient à {nom} : mesurez avant d\'acheter.',
      verdict: { lire: 'Pas d\'alerte pour {nom}, mais lisez les points de vigilance', partiel: 'Nous ne pouvons pas tout vérifier pour {nom}', ok: 'Rien de gênant trouvé pour {nom}', verif: 'À vérifier pour {nom}', attention: 'Attention pour {nom}' },
    },
    // Ce qu'il faut photographier pour compléter une fiche, selon les données minimales de la famille (affichage seulement). Une liste illisible se relit sur la photo.
    aCompleter: { ingredients: 'la liste des ingrédients', analysis: 'les constituants analytiques', material: 'la matière ou les matériaux', unreadable: 'une liste des ingrédients lisible' },
    toxic: 'Contient {substance} : substance signalée comme toxique pour {article} par {source}.',
    // Substance vue seulement dans le nom ou la description (ex. « Chocolat pour petit chien ») : ne pas affirmer qu'il y en a
    toxicNom: 'Le nom du produit annonce {substance}, une substance signalée comme toxique pour {article} par {source}. La liste des ingrédients manque : impossible de savoir ce qu\'il contient vraiment. Vérifiez sur l\'emballage.',
    toxicNomAbsent: 'Le nom du produit annonce {substance}, une substance signalée comme toxique pour {article} par {source}. La liste des ingrédients que nous avons n\'en parle pas. Vérifiez sur l\'emballage.',
    nac: 'L\'étiquette dit « NAC », sans préciser l\'espèce. Demandez au vendeur si ce produit convient à {name}.',
    rongeursEnGeneral: 'Ce produit est indiqué pour les rongeurs en général, sans préciser l\'espèce. Demandez au vendeur s\'il convient à {name}.',
    notForSpecies: 'Ce produit est destiné {target}, pas à {name}.',
    banned: '{label} : additif dont l\'autorisation est refusée dans l\'Union européenne pour l\'alimentation animale ({source}). Score plafonné à {cap}/100.',
    bannedSansNote: '{label} : additif dont l\'autorisation est refusée dans l\'Union européenne pour l\'alimentation animale ({source}).',
    insufficient: 'En cours d\'analyse : les informations disponibles ne suffisent pas pour calculer un score.',
    medicine: 'Médicament vétérinaire : il n\'est pas noté. Suivez la prescription et demandez conseil à votre vétérinaire ou pharmacien.',
    biocide: 'Produit contre les insectes ou les microbes : l\'appli ne vérifie pas s\'il est efficace.',
    antiparasite: 'Produit antiparasitaire (médicament vétérinaire ou biocide) : il n\'est pas noté. Respectez la notice et demandez conseil à votre vétérinaire ou pharmacien.',
    allergen: 'Contient {allergen}, signalé comme allergie dans le profil de {name}.',
    tooYoung: 'Indiqué à partir de {min}. {name} a {age}.',
    weightRange: 'Étiquette : pour un animal {plage}. {name} pèse {poids} kg.',
    lifeYoung: 'Formulé pour les jeunes animaux en croissance. {name} a {age}.',
    lifeSenior: 'Formulé pour les animaux âgés. {name} a {age}.',
    lifeAdult: 'Formulé pour les adultes. {name} a {age} et a encore des besoins de croissance.',
    capped: 'La note est limitée à {cap}/100 par sécurité (voir l\'alerte). Sans cela, elle serait de {sum}/100.',
    cappedMinimum: 'La note est limitée à {cap}/100, car il y a moins de protéines, de graisses ou de fibres que le minimum conseillé. Sans cela, elle serait de {sum}/100.',
    cappedAdditifs: 'La note est limitée à {cap}/100, car on ne sait pas quelles substances ont été ajoutées. Sans cela, elle serait de {sum}/100.',
    cappedDose: 'La note est limitée à {cap}/100 : une substance est signalée pour {article} et l\'étiquette n\'en donne pas toujours la dose (voir l\'alerte). Sans cela, elle serait de {sum}/100.',
    allergenRecette: 'Une des {n} recettes de ce produit contient {allergen}, signalé comme allergie dans le profil de {name}.',
    essenceInconnue: 'L\'étiquette ne dit pas de quel bois il s\'agit. Les bois résineux (pin, sapin, cèdre) sont déconseillés par précaution pour les {pluriel}. Regardez l\'emballage ou demandez au fabricant.',
    essenceNonEtudiee: 'Bois résineux ({essence}). Nous n\'avons pas trouvé de source sur ce bois pour les {pluriel}. Nous ne pouvons donc pas dire qu\'il leur convient.',
    cappedReste: 'La note est limitée à {cap}/100, car la fiche ne dit pas de quoi est fait le reste de la litière ({reste} %). Sans cela, elle serait de {sum}/100.',
    litiereReste: 'Pas de parfum indiqué, mais la fiche ne dit pas de quoi est fait le reste de la litière ({reste} %). Regardez l\'emballage.',
    cappedEssence: 'La note est limitée à {cap}/100, car nous ne savons pas de quel bois il s\'agit, ou si ce bois convient. Sans cela, elle serait de {sum}/100.',
    cappedInconnus: 'La note est limitée à {cap}/100, car nous ne reconnaissons pas tous les ingrédients de la liste. Sans cela, elle serait de {sum}/100.',
    cappedImprecis: 'La note est limitée à {cap}/100, car l\'étiquette ne dit presque pas ce qu\'il y a vraiment dedans. Sans cela, elle serait de {sum}/100.',
    toxicProfile: 'Pour {name} : contient {substance}, substance signalée comme toxique pour {article} par {source}.',
    toxicProfileNom: 'Pour {name} : le nom du produit annonce {substance}, une substance signalée comme toxique pour {article} par {source}. Sans liste des ingrédients, impossible de savoir ce qu\'il contient vraiment.',
    toxicProfileNomAbsent: 'Pour {name} : le nom du produit annonce {substance}, une substance signalée comme toxique pour {article} par {source}. La liste des ingrédients que nous avons n\'en parle pas : vérifiez sur l\'emballage.',
    allergenVague: 'L\'étiquette ne dit pas tout (« {words} ») : il peut y avoir {allergen}, signalé comme allergie dans le profil de {name}. Demandez au fabricant.',
    allergenUnknown: 'Composition non disponible : impossible de vérifier s\'il contient {allergen}, signalé comme allergie dans le profil de {name}.',
    missing: { lavant: 'la liste ne dit pas ce qui lave, elle est sans doute incomplète', ambiance: 'un parfum pour la pièce ne se compare pas à un soin', lecture: 'trop d\'ingrédients que l\'appli n\'arrive pas à lire ou à comprendre : une note ne serait pas fiable', soin: 'trop peu d\'ingrédients que nous savons évaluer', complement: 'un aliment complémentaire donné en petite quantité ne se compare pas à un repas', lot: 'plusieurs produits différents : chacun est à analyser à part', moisture: 'la quantité d\'eau n\'est pas indiquée : impossible de comparer les protéines', mainIngredient: 'nous ne savons pas évaluer le premier ingrédient pour cet animal', unreadable: 'la liste des ingrédients est illisible', ingredients: 'la liste des ingrédients manque', analysis: 'les taux de protéines et de graisses manquent', species: 'on ne sait pas pour quel animal il est fait', material: 'la matière n\'est pas indiquée, ou trop vague (« plastique » seul, par exemple)', implausible: 'les chiffres indiqués sont impossibles (sans doute une erreur de saisie)' },
    complement: 'Cet aliment complémentaire se donne en petite quantité, en plus des repas. Nos repères sont faits pour les repas : ils ne permettent pas de le noter. L\'appli ne vérifie pas les effets annoncés.',
    lot: 'Ce lot réunit des produits différents (aliment, soin, accessoire…) : aucune note unique n\'aurait de sens. Consultez la fiche de chaque produit.',
    sansNote: 'Nous n\'avons trouvé aucune étude vétérinaire pour noter un accessoire. Nous vous expliquons plutôt ses matières.',
    ambiance: 'Ce produit parfume la pièce, il ne s\'applique pas sur l\'animal. Nous n\'avons pas de source sérieuse pour le noter. L\'appli ne vérifie pas les effets annoncés.',
    pvcNonCite: 'La fiche ne cite ni PVC, ni phtalates, ni bisphénol parmi les matières. Ce n\'est pas une analyse en laboratoire : en cas de doute, demandez au vendeur.',
    soinMelange: 'L\'étiquette ne détaille pas ce qu\'il y a dans : {liste}. Nous ne pouvons donc pas donner de note fiable. L\'appli ne vérifie pas les effets annoncés.',
    soinLavant: 'La liste des ingrédients ne dit pas ce qui lave : elle est sans doute incomplète. Nous préférons ne pas donner de note.', ingredientInconnu: 'Nous ne connaissons pas encore : {liste}. La note ne dit donc rien sur ce point.', additifsCommerciaux: 'Nous ne savons pas ce qu\'est : {liste}. L\'étiquette donne un nom commercial. La note ne dit donc rien sur ce point.', additifsCodesInconnus: 'Nous ne savons pas ce qu\'est : {liste}. Ce numéro n\'est pas dans notre liste, ou il a été mal lu sur l\'étiquette. La note ne dit donc rien sur ce point.',
    soinSansNote: 'Trop peu d\'ingrédients de ce soin peuvent être évalués avec des sources sérieuses. Nous préférons ne pas donner de note. L\'appli ne vérifie pas les effets annoncés.',
    additifsInconnus: 'La fiche n\'en parle pas. Regardez l\'emballage.', additifsAnonymes: 'L\'étiquette cite seulement des familles ({liste}), sans dire lesquelles. C\'est permis, mais on ne peut pas les évaluer : la note ne dépasse donc pas {cap}/100. Vous pouvez le demander au fabricant.', limite: 'La note est donc limitée à {cap}/100. Sans cela, elle serait de {sum}/100.',
    additifEvalue: '{name} ({code}) : {avis}. L\'étiquette ne donne pas toujours la dose.',
    greenpattesMatiere: 'La page de ce produit sur greenpattes.com ne précise pas une matière que la méthode sait évaluer.',
    greenpattesAnalyse: 'La page de ce produit sur greenpattes.com ne publie pas toutes les informations nécessaires (composition complète et constituants analytiques).',
    greenpattesComposition: 'La page de ce produit sur greenpattes.com ne publie pas encore sa composition complète.',
    insufficientDetail: 'Pourquoi : {list}.',
    notPet: 'Ce produit ne semble pas destiné aux animaux : ni ses catégories ni son nom dans {base} n\'indiquent un produit pour animal.',
    toxicNote: 'Contient {substance} (voir l\'alerte)',
    toxicNoteNom: 'Le nom annonce {substance} (voir l\'alerte)',
    speciesConcern: 'Pour {name} : {text}.',
    complementary: 'Cet aliment complémentaire se donne en plus d\'un aliment complet, pas à la place.',
    energyIgnored: 'Énergie déclarée ({kcal} kcal pour 100 g) incohérente avec les protéines et matières grasses annoncées : erreur de saisie probable, valeur non utilisée (l\'énergie ne compte pas dans le score).',
    analyseLue: 'Chiffres lus sur l\'étiquette, produit tel quel : {list}.',
    analyseLueDesaccord: 'La base indiquait d\'autres chiffres à part. Nous gardons ceux de l\'étiquette.',
    additive: 'additif classé {classe} par la méthode GREENPATTES Scan, d\'après {source}.',
  },

  // Mentions négatives retirées avant de chercher un ingrédient pénalisant (« sans parfum », « grain free »…)
  negations: { before: ['sans', 'ni', 'non', 'aucun', 'aucune', 'pas de', 'zéro', '0 %', '0%', 'without', 'no'], after: ['free'] },

  // Lot de plusieurs produits de familles différentes (« Kit pelage : huile, aliment complémentaire et brosses ») : aucune grille ne s'applique
  lots: { words: ['kit', 'coffret'], sauf: ['kit & kaboodle', 'kit and kaboodle', 'kit cat', 'kit kat'], families: ['alimentation', 'friandises', 'soins'] },

  // Données minimales pour calculer un score, par famille
  // Lecture automatique ratée de l'étiquette : liste d'ingrédients jugée illisible → pas de score (données insuffisantes)
  // Texte saisi à la place de la composition (« Glucides 17,25 % - Sucres totaux… ») : premier élément lu comme une analyse
  analyseAuLieuIngredients: ['glucides', 'sucres totaux', 'proteines brutes', 'proteine brute', 'matieres grasses', 'matiere grasse', 'lipides', 'energie', 'valeur energetique', 'kcal', 'cendres brutes', 'humidite', 'constituants analytiques', 'composants analytiques', 'carbohydrates', 'crude protein', 'crude fat', 'quantités journalières', 'ration journalière', 'rations journalières'],
  // Lecture des constituants analytiques imprimés dans le texte de composition (src/scoring/lecture-analyse.js).
  // Motifs comparés au texte en minuscules sans accents. Ce n'est pas une règle de note : seulement la lecture de l'étiquette.
  lectureAnalyse: {
    intitules: 'constituants?(?: analytiques?)?|guaranteed analysis|composants? analytiques?|analytiques|analytical (?:constituents?|compounds?|components?)|analytische (?:bestanddelen|bestandteile)|componenti analitici|componentes analiticos|constituintes analiticos|analiticki sastav',
    libelles: {
      protein: 'proteines?|proteins?|proteinas?|eiwit|rohprotein|(?:sir\\. |sirove )?bjelancevine',
      fat: 'matieres? grasses?|graisses? brutes?|lipides|fat|rohfett|ruw vet|grassi|(?:aceites y )?grasas?(?: brut[ao]s)?|gordura|(?:sir\\. |sirove )?masti',
      fiber: 'cellulose|fibres?(?: alimentaires)?|fibers?|rohfaser|ruwe celstof|fibras?(?: brutas?)?|(?:sir\\. |sirova )?vlaknina',
      ash: 'cendres?|matieres? (?:minerales?|inorganiques?)|ash|inorganic matter|rohasche|ruwe as|ceneri|cenizas?|cinza|materia inorganica|(?:sir\\. |sirovi )?pepeo',
      moisture: 'humidite|moisture|feuchtigkeit|vocht|umidita|humedad|umidade|udio vode|vlaga',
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
    // Cases de la base différentes de l'étiquette recopiée (cases remplies au hasard, chiffres par portion) : l'étiquette fait foi,
    // si sa lecture est vraisemblable (règlement (CE) n° 767/2009, art. 17 et annexe VII : constituants analytiques obligatoires sur l'étiquette)
    etiquetteFaitFoi: true,
    // Humidité obligatoire sur l'étiquette au-dessus de 14 % (règlement 767/2009). Sous ce taux de protéines, un aliment pour
    // chien, chat ou furet sans humidité lue ni format connu est sans doute humide : analyse non retenue
    proteinesMinSansHumidite: 15,
    especesHumidite: ['chien', 'chat', 'furet'],
  },
  // Gammes, races et tailles de race propres à une seule espèce : utilisées seulement si ni les catégories, ni le nom, ni la dénomination ne disent l'espèce
  // Noms d'espèce qui sont aussi des mots courants (saveur, personnage, objet) : dans Open Products Facts, ils ne suffisent pas à dire qu'un produit est pour animal
  // Mots de litière qui, seuls, ne suffisent pas pour une fiche sans catégorie (« Copeaux de savon de Marseille »)
  motsLitiereFaibles: ['copeaux', 'substrat', 'paillage'],
  // Mots composés allemands et néerlandais qui commencent par l'espèce (« Katzenhalsband », « Kattenbak », « Hundeleine ») :
  // comptent comme le nom de l'espèce. Exceptions : « hundert » (cent), « Hunderasse » (race), « Katzenzungen » (chocolat), « Katzenauge » (catadioptre).
  prefixesEspece: { chat: ['katzen', 'katten'], chien: ['hunde', 'honden'] },
  // Marques écrites dans le nom du produit qui contiennent un mot d'espèce (« Royal Canin Mother & Babycat ») :
  // retirées avant de chercher l'espèce (24/12)
  marquesDansLeNom: ['royal canin'],
  prefixesEspeceSauf: ['hundert', 'hunderass', 'katzenzung', 'katzenaug', 'kattenoog', 'kattentong'],
  motsEspeceFaibles: ['lapin', 'lapins', 'rabbit', 'rabbits', 'cheval', 'chevaux', 'horse', 'horses', 'poule', 'poules', 'souris', 'rat', 'rats', 'cane', 'kot', 'psy'],
  gammesEspece: {
    chat: ['whiskas', 'sheba', 'felix', 'catisfactions', 'kitekat', 'dreamies', 'coshida', 'leonardo', 'gourmet perle', 'gourmet gold',
      // Races de chat (gammes « race » des fabricants : « Royal Canin Maine Coon »)
      'maine coon', 'persan', 'persian', 'british shorthair', 'sacré de birmanie', 'ragdoll', 'sphynx', 'siamois', 'norvégien'],
    chien: ['pedigree', 'frolic', 'cesar', 'rinti', 'belcando', 'dentastix',
      // Tailles de race : on ne parle de « petite race » que pour les chiens (22/12, « Senior petites races »)
      'petite race', 'petites races', 'moyenne race', 'moyennes races', 'grande race', 'grandes races', 'small breed', 'medium breed', 'large breed', 'giant breed',
      // Races de chien (gammes « race » des fabricants : « Royal Canin Pomeranian »)
      'pomeranian', 'poméranien', 'labrador', 'golden retriever', 'yorkshire', 'chihuahua', 'berger allemand', 'german shepherd', 'jack russell', 'bouledogue', 'bulldog',
      'teckel', 'dachshund', 'shih tzu', 'cavalier king charles', 'west highland', 'westie', 'carlin', 'beagle', 'rottweiler', 'caniche', 'poodle', 'bichon', 'cocker', 'épagneul'],
  },
  lisibilite: {
    partFragments: 0.35, // part maximale de fragments (mots de 1-2 lettres inconnus, mots sans voyelle)
    motsMin: 4,          // en dessous, pas de jugement
    parenthesesOuvertes: 2, // 30/12 : au moins 2 parenthèses jamais refermées = texte coupé ou mal recopié (« cranberry (0,344 %, … cranber Additifs: »)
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
    chien: { label: 'Chien', article: 'le chien', dative: 'au chien', words: ['chien', 'chiens', 'chiot', 'chiots', 'dog', 'dogs', 'puppy', 'canin', 'canine', 'hund', 'hunde', 'hundefutter', 'hundesnack', 'welpe', 'hond', 'honden', 'perro', 'perros', 'cão', 'cães', 'cachorro', 'cachorros', 'cane', 'cani', 'psa', 'psów', 'psy', 'psow', 'babydog', 'welpen', 'filhote', 'filhotes'], ambigus: ['cane', 'filhote', 'filhotes'] /* aussi « sucre de canne » en anglais : compte seulement après « per » (23/12) */, diet: 'carnivore-omnivore', tags: ['en:dog-food', 'en:dog-treats', 'en:dogs', 'en:dog-foods'] },
    chat: { label: 'Chat', article: 'le chat', dative: 'au chat', words: ['chat', 'chats', 'chaton', 'chatons', 'chatière', 'chatières', 'cat', 'cats', 'kitten', 'félin', 'felin', 'feline', 'katze', 'katzen', 'katzenfutter', 'kätzchen', 'kat', 'katten', 'gatto', 'gatti', 'gato', 'gatos', 'kot', 'kota', 'koty', 'kotów', 'kotow', 'kociąt', 'babycat', 'gattino', 'gattini'], ambigus: ['kot'] /* aussi un mot allemand sans rapport : compte seulement après « dla » (23/12) */, diet: 'carnivore', tags: ['en:cat-food', 'en:cat-treats', 'en:cats', 'en:cat-foods', 'en:cat-litter'] },
    lapin: { label: 'Lapin', article: 'le lapin', dative: 'au lapin', words: ['lapin', 'lapins', 'rabbit', 'rabbits', 'lapereau'], diet: 'herbivore', tags: ['en:rabbit-food', 'en:rabbit-foods'] },
    cobaye: { label: 'Cobaye', article: 'le cobaye', dative: 'au cobaye', words: ['cobaye', 'cobayes', 'cochon d\'inde', 'cochons d\'inde', 'guinea pig', 'guinea pigs'], diet: 'herbivore', tags: ['en:guinea-pig-food', 'en:guinea-pig-foods'] },
    chinchilla: { label: 'Chinchilla', article: 'le chinchilla', dative: 'au chinchilla', words: ['chinchilla', 'chinchillas'], diet: 'herbivore', tags: ['en:chinchilla-food'] },
    rongeur: { label: 'Rongeur', article: 'le rongeur', dative: 'aux rongeurs', words: ['rongeur', 'rongeurs', 'hamster', 'hamsters', 'gerbille', 'gerbilles', 'rat', 'rats', 'souris', 'octodon', 'dègue', 'rodent', 'rodents'], diet: 'omnivore', tags: ['en:rodent-food', 'en:hamster-food', 'en:rodent-foods'] },
    furet: { label: 'Furet', article: 'le furet', dative: 'au furet', words: ['furet', 'furets', 'ferret', 'ferrets'], diet: 'carnivore', tags: ['en:ferret-food'] },
    oiseau: { label: 'Oiseau', article: 'l\'oiseau', dative: 'aux oiseaux', words: ['oiseau', 'oiseaux', 'perruche', 'perruches', 'perroquet', 'perroquets', 'canari', 'canaris', 'poule', 'poules', 'bird', 'birds', 'parrot', 'volière', 'basse-cour', 'mésange', 'mésanges', 'tourterelle', 'tourterelles'], diet: 'granivore', tags: ['en:bird-food', 'en:bird-foods', 'en:poultry-feed'] },
    poisson: { label: 'Poisson', article: 'le poisson', dative: 'aux poissons', words: ['poisson rouge', 'poissons rouges', 'poissons', 'aquarium', 'bassin', 'koï', 'koi', 'fish', 'goldfish', 'tropicaux'], ambigus: ['fish', 'poissons'],
      // Compté seulement après « pour » (« Nourriture pour poisson », 27/12) : seul, c'est une saveur (« Croquettes au poisson »)
      pourSeulement: ['poisson'], diet: 'omnivore', tags: ['en:fish-food', 'en:fish-foods'], vague: 'poisson' },
    reptile: { label: 'Reptile', article: 'le reptile', dative: 'aux reptiles', words: ['reptile', 'reptiles', 'tortue', 'tortues', 'lézard', 'lézards', 'serpent', 'serpents', 'gecko', 'pogona', 'terrarium'], diet: 'variable', tags: ['en:reptile-food', 'en:turtle-food'] },
    cheval: { label: 'Cheval', article: 'le cheval', dative: 'au cheval', words: ['cheval', 'chevaux', 'poney', 'poneys', 'équin', 'équins', 'horse', 'horses', 'equine'], diet: 'herbivore', tags: ['en:horse-food', 'en:horse-feed'] },
  },

  // Produits annoncés pour deux espèces (« Aliment complet pour chien et chat ») : pas d'alerte « non adapté » pour la seconde.
  // Reconnus par le nom ou quand les étiquettes de catégorie des deux espèces sont présentes. La note suit la première espèce.
  // « NAC » (nouveaux animaux de compagnie) : l'étiquette vise ces espèces sans les nommer
  // Espèces dont les catégories des bases ouvertes se cumulent : un foin rangé dans « lapin » et « rongeurs » vaut pour les deux.
  especesTagsCommuns: ['lapin', 'cobaye', 'chinchilla', 'rongeur'],
  // Produit pour « les rongeurs » en général : pour un cobaye ou un chinchilla, « à vérifier » plutôt qu'une alerte
  rongeursEnGeneral: { mots: ['rongeur', 'rongeurs', 'rodent', 'rodents'], profils: ['cobaye', 'chinchilla'] },
  nac: { words: ['nac', 'nacs', 'nouveaux animaux de compagnie'], species: ['lapin', 'cobaye', 'chinchilla', 'rongeur', 'furet'] },
  multiSpecies: [
    { species: ['chien', 'chat', 'rongeur'], words: ['chien, chat et rongeur', 'chiens, chats et rongeurs', 'chien, chat, rongeur'] },
    { species: ['chien', 'chat'], words: ['chien et chat', 'chiens et chats', 'chat et chien', 'chats et chiens', 'chien & chat', 'chat & chien', 'dog & cat', 'dog and cat', 'cat & dog', 'cat and dog', 'dogs & cats', 'cats & dogs', 'dogs and cats', 'cats and dogs', 'chiot et chaton', 'chiots et chatons', 'chien, chat', 'chiens, chats'], tagsAll: ['en:dog-food', 'en:cat-food'] },
    { species: ['chien', 'chat', 'cheval'], words: ['chien, chat et cheval', 'chiens, chats et chevaux', 'chien, chat, cheval'] },
    // Antiparasitaires « Chat & Furet » (relecture du 31/12/2026)
    { species: ['chat', 'furet'], words: ['chat et furet', 'chats et furets', 'chat & furet', 'chats & furets', 'furet et chat', 'furets et chats', 'chat, furet', 'chats, furets', 'cat & ferret', 'cat and ferret', 'cats & ferrets', 'cats and ferrets'] },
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
    // Curseurs affichés sur la fiche (chien et chat), en % hors eau. Aucun effet sur la note.
    // `repere` : graisses au plus pour un animal adulte qui a perdu du poids et doit éviter d'en reprendre (tableaux 27-4 et 27-5). `bout` : fin du dessin.
    curseurs: { protein: { bout: 60 }, fat: { bout: 40, repere: { chien: 14, chat: 18 }, source: 'tollObesite' } },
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
    nutrientLabels: { protein: 'Protéines', fat: 'Graisses', fiber: 'Fibres', ash: 'Minéraux (cendres)', carbs: 'Glucides (estimation)' },
    bySpecies: {
      // FEDIAF 2025, tableaux III-3a (chien) et III-4a (chat), pour 100 g de matière sèche : [minimum, minimum d'un animal peu actif…].
      // Le premier nombre est le minimum d'un adulte actif, le second celui d'un adulte peu actif (il mange moins, l'aliment doit être plus concentré).
      // `jeune` : à partir de 14 semaines, puis avant 14 semaines (chien) ; croissance (chat : 28, la valeur 30 vaut pour la reproduction). Aucun maximum publié pour les protéines et les graisses.
      // Chat : lignes relues mot pour mot le 21/12/2026 dans l'édition de juillet 2024 (« Protein* g 33.30 25.00 28.00/30.00 », « Fat* g 9.00 9.00 9.00 »).
      // `infos` : affichés sans effet sur la note (aucune limite publiée par la FEDIAF).
      chien: { source: 'fediaf', protein: [18, 21, 100, 100], fat: [5.5, 5.5, 100, 100], jeune: { protein: [20, 25, 100, 100], fat: [8.5, 8.5, 100, 100] }, infos: ['fiber', 'ash', 'carbs'] },
      chat: { source: 'fediaf', protein: [25, 33.3, 100, 100], fat: [9, 9, 100, 100], jeune: { protein: [28, 28, 100, 100], fat: [9, 9, 100, 100] }, infos: ['fiber', 'ash', 'carbs'], noteGlucides: 'verbrugghe2017' },
      lapin: { source: 'lapinNutrition', protein: [10, 12, 16, 20], fat: [1, 2, 5, 7], fiber: [14, 18, 25, 35] },
      cobaye: { source: 'nrc1995', protein: [12, 14, 20, 24], fat: [1, 2, 5, 7], fiber: [12, 16, 25, 35] },
      chinchilla: { source: 'lapinNutrition', protein: [12, 14, 18, 22], fat: [1, 2, 4, 6], fiber: [15, 18, 30, 35] },
      rongeur: { source: 'nrc1995', protein: [12, 14, 20, 26], fat: [2, 4, 8, 12], fiber: [5, 8, 15, 20] },
      furet: { source: 'furet', protein: [30, 35, 100, 100], fat: [12, 15, 30, 40], fiber: [0, 0.5, 3, 5] },
      oiseau: { source: 'koutsos2001', psittacides: true, protein: [10, 12, 18, 24], fat: [2, 4, 10, 25] },
      poisson: { source: 'methode', protein: [25, 30, 50, 60], fat: [3, 5, 12, 20] },
      reptile: { source: 'methode', protein: [12, 15, 40, 55], fat: [2, 3, 12, 20] },
      cheval: { source: 'nrc2007', protein: [6, 8, 14, 18], fat: [1, 2, 6, 10], fiber: [10, 15, 30, 40] },
    },
  },

  families: {
    alimentation: {
      label: 'Alimentation',
      resume: 'Toute la recette est analysée : premier ingrédient, noms clairs ou flous, quantités, sucre, protéines, graisses et additifs. L\'origine est affichée quand elle est connue.',
      criteria: [
        { id: 'nutrition', label: 'Protéines et graisses', question: 'Y en a-t-il assez, d\'après les repères publiés ?', max: 30 },
        { id: 'composition', label: 'La recette', question: 'Que contient-elle, et est-ce clair ?', max: 50 },
        { id: 'additifs', label: 'Les substances ajoutées', question: 'Y a-t-il quelque chose à signaler ?', max: 20 },
      ],
    },
    friandises: {
      label: 'Friandises',
      resume: 'La recette, le sucre ajouté et les additifs. L\'origine est affichée quand elle est connue.',
      criteria: [
        { id: 'composition', label: 'La recette', question: 'Que contient-elle, et est-ce clair ?', max: 60 },
        { id: 'sucresSel', label: 'Le sucre', question: 'Y a-t-il du sucre ajouté ?', max: 20 },
        { id: 'additifs', label: 'Les substances ajoutées', question: 'Y a-t-il quelque chose à signaler ?', max: 20 },
      ],
    },
    soins: {
      label: 'Soins et hygiène',
      resume: 'Toute la composition est analysée avec des sources de dermatologie vétérinaire. L\'origine est affichée quand elle est connue. Médicaments et antiparasitaires : pas de note.',
      criteria: [
        { id: 'risques', label: 'Les ingrédients', question: 'Y en a-t-il à surveiller pour la peau ou s\'il se lèche ?', max: 60 },
        { id: 'adaptation', label: 'Pour quel animal', question: 'Est-ce écrit sur l\'étiquette ?', max: 20 },
        { id: 'transparence', label: 'L\'étiquette', question: 'La liste des ingrédients est-elle claire ?', max: 20 },
      ],
    },
    litieres: {
      label: 'Litières',
      resume: 'La poussière, le parfum, la matière, et ce qui est déconseillé pour votre animal.',
      criteria: [
        { id: 'respiratoire', label: 'Poussière et parfum', question: 'Peut-elle gêner la respiration ?', max: 40 },
        { id: 'adaptation', label: 'Pour cet animal', question: 'Est-elle déconseillée pour lui ?', max: 40 },
        { id: 'transparence', label: 'La matière', question: 'Est-elle indiquée ?', max: 20 },
      ],
    },
    // Aucune source vétérinaire ne permet de donner une note de santé à une laisse ou à un jouet : matériaux et points à vérifier seulement
    jouets: {
      label: 'Jouets et accessoires',
      sansNote: true,
      resume: 'Pas de note : l\'appli explique chaque matière (naturelle, tirée du pétrole, recyclée…), ce qu\'elle devient une fois usée, et les petites pièces à surveiller.',
      criteria: [],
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
    jouets: ['toy', 'collar', 'harness', 'leash', 'bowl', 'feeder', 'bed', 'carrier', 'scratch', 'cage', 'aquarium-equipment', 'accessor', 'apparel', 'clothing', 'pet-door', 'cat-door', 'dog-door', 'training-pad'],
    friandises: ['treat', 'snack', 'chew', 'biscuit'],
  },
  // Lanières de viande séchée (« Hühnerbrust in Streifen », « Chicken strips ») : des friandises, sauf si le nom parle de sauce ou de gelée (22/12)
  friandisesLanieres: { words: ['streifen', 'strips', 'jerky', 'jerkies', 'lanière', 'lanières'], sauf: ['sauce', 'soße', 'sosse', 'gelée', 'gelee', 'jelly', 'gravy', 'pâtée', 'nassfutter', 'wet', 'pouch'] },
  familyWords: {
    friandises: ['friandise', 'friandises', 'treat', 'treats', 'snack', 'snacks', 'bâtonnet', 'bâtonnets', 'biscuit', 'biscuits', 'os à mâcher', 'à mâcher', 'récompense', 'récompenses', 'stick', 'sticks', 'dental', 'dentastix', 'dentalife', 'catisfactions', 'catisfaction', 'dreamies', 'temptations', 'party mix', 'schmackos', 'jumbone', 'markies', 'dentabits', 'tastix', 'lick', 'crème à lécher', 'trachée', 'trachées', 'oreille de porc', 'oreilles de porc', 'oreilles de lapin', 'nerf de bœuf', 'nerfs de bœuf', 'nerf de boeuf', 'tendon', 'tendons', 'sabot', 'sabots', 'peau de buffle', 'museau de bœuf', 'chew', 'chews', 'kauknochen', 'kausnack', 'staafjes', 'runderstaafjes', 'hondensnack', 'hondensnacks', 'kattensnack', 'kattensnacks', 'baguette', 'baguettes', 'kräcker', 'kracker', 'cracker', 'crackers', 'knabberstange', 'knabberstangen', 'drops', 'tasty minis', 'przysmak', 'przysmaki', 'godbit', 'godbiter'], // baguettes, Kräcker, drops : bâtonnets et bonbons pour rongeurs, lapins et oiseaux (18/12). Gammes de friandises connues sans le mot « friandise » sur la fiche (Whiskas Temptations, Felix Party Mix, Pedigree Schmackos, Jumbone, Markies, Whiskas Dentabits, Fido Fun Tastix) : relevé du 28/12
    soins: ['shampoing', 'shampooing', 'shampoo', 'lotion', 'spray', 'dentifrice', 'nettoyant auriculaire', 'pelage', 'répulsif', 'anti-puces', 'antiparasitaire', 'pipette', 'pipettes', 'baume', 'nettoyant', 'lingettes', 'soin des coussinets',
      // Mots composés et autres langues (27/12) : « Hundeshampoo » était rangé dans les aliments
      'hundeshampoo', 'katzenshampoo', 'welpenshampoo', 'trockenshampoo', 'champú', 'champu', 'zahnpasta', 'tandpasta', 'dentifricio', 'ohrenreiniger', 'pfotenbalsam'],
    litieres: ['litière', 'litter', 'substrat', 'copeaux', 'paillage', 'granulés de bois', 'sable pour chinchilla'],
    jouets: ['jouet', 'jouets', 'toy', 'toys', 'balle', 'peluche', 'griffoir', 'corde à mâcher', 'canne à pêche', 'plumeau', 'canne à chat', 'tunnel', 'grattoir', 'arbre à chat', 'gamelle', 'laisse', 'harnais', 'panier', 'coussin', 'accessoire', 'accessoires'],
  },
  // « Toy » est aussi une taille de race (« Lapin Toy », « Toy Poodle ») : sur un repas annoncé ou un produit qui déclare
  // ses protéines et ses matières grasses, ce mot seul n'en fait pas un jouet (27/12 : « Repas complet lapin toy » rangé en jouets).
  jouetsTaille: { mots: ['toy', 'toys'], repas: ['repas', 'repas complet', 'aliment complet', 'aliment composé', 'complete food', 'menu', 'granulés', 'extrudés'] },
  // Aliment complémentaire en petite quantité (huile, levure, plantes) : annoncé par le nom ou la catégorie, et ni repas ni « aliment complet ».
  // Une pâtée ou une friandise complémentaire reste notée. Les mots ci-dessous sont ceux lus sur les fiches (« complément » est
  // employé par des vendeurs), jamais un texte de l'appli : le terme légal est « aliment complémentaire » (Chloé, 21/12/2026).
  complements: { words: ['complément', 'compléments', 'complément alimentaire', 'compléments alimentaires', 'food supplement', 'dietary supplement', 'dietary supplements', 'dietary-supplements', 'pet-food-supplements'], rayons: ['aliments complémentaires'], families: ['alimentation'] }, // lu-etiquette
  completeWords: ['aliment complet', 'complete food', 'complete feed', 'aliment complet pour'],
  complementaryNames: ['complément', 'complement', 'compléments'], // lu-etiquette : comparé seulement aux produits du même type
  complementaryWords: ['aliment complémentaire', 'complementary food', 'complementary feed'],

  medicineLabel: 'Médicament vétérinaire',
  medicineWords: ['médicament vétérinaire', 'amm n°', 'amm no', 'autorisation de mise sur le marché', 'veterinary medicine', 'sur ordonnance', 'fr/v/'],
  medicineTags: ['en:veterinary-drugs', 'en:veterinary-medicines'],
  // Fiche Open Products Facts dont aucune catégorie ne concerne les animaux (savon, livre…) : pas d'analyse
  notPetLabel: 'Produit non identifié',
  // Mots qui ne s'emploient que pour un produit pour animal (fiche d'Open Products Facts sans catégorie)
  motsAnimauxSurs: ['animal', 'animaux', 'pet', 'pets', 'griffoir', 'arbre à chat', 'gamelle', 'laisse', 'harnais', 'canne à chat', 'plumeau', 'corde à mâcher', 'à mâcher', 'os à mâcher', 'oreille de porc', 'oreilles de porc', 'nerf de bœuf', 'nerf de boeuf', 'peau de buffle', 'dentastix', 'anti-puces', 'antiparasitaire', 'soin des coussinets', 'sable pour chinchilla'],
  notPetTagHints: ['pet', 'animal', 'dog', 'cat-', 'cats', 'bird', 'fish', 'rodent', 'rabbit', 'horse', 'equine', 'litter', 'aquari', 'terrari', 'reptile', 'poultry', 'chien', 'chat', 'veterinar'],
  // Antiparasitaires (médicaments vétérinaires avec AMM ou biocides) : jamais notés, quelle que soit la famille reconnue
  antiparasiteLabel: 'Antiparasitaire',
  antiparasiteWords: ['antiparasitaire', 'antiparasitaires', 'anti-parasites', 'anti parasites', 'antiparasites', 'anti-puces', 'antipuces', 'anti puces', 'anti-tiques', 'antitiques', 'anti-poux', 'poux rouges', 'vermifuge', 'vermifuges', 'insecticide', 'insecticides', 'insectifuge', 'insectifuges', 'acaricide', 'spot-on', 'spot on', 'pipette antiparasitaire', 'collier antiparasitaire', 'flea', 'tick', 'dewormer', 'wormer'],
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
    young: {
      words: ['chaton', 'chatons', 'chiot', 'chiots', 'junior', 'kitten', 'puppy', 'puppies', 'croissance', 'growth',
        'welpe', 'welpen', 'katzchen', 'cucciolo', 'cuccioli', 'gattino', 'gattini', 'filhote', 'filhotes', 'babycat', 'babydog'], // allemand, italien, portugais (24/12)
      // « cachorro » : chiot en espagnol, mais simplement « chien » au Brésil (« ração para cachorro adulto ») :
      // compte comme « jeune » seulement si l'étiquette ne dit pas « adulte » ou « senior » (24/12)
      ambigus: ['cachorro', 'cachorros'],
      maxMonths: 12, tresJeuneMaxMois: 3, // FEDIAF : avant 14 semaines, besoins plus élevés
    },
    senior: { words: ['senior', 'seniors', 'mature', '7+', '8+', '11+', 'ageing', 'aging', 'vieillissant', 'vieillissants'], minMonths: 84 },
    adult: { words: ['adulte', 'adultes', 'adult', 'adulto', 'adultos', 'adulti'], minMonths: 12 },
    // Nom qui annonce à la fois les jeunes et les adultes (« Adult & Puppy », « Adult Cats & Kittens », « Adult/Junior ») :
    // stade « jeuneEtAdulte », aucune alerte d'âge (24/12). Lu sur le nom et la dénomination seulement : les catégories
    // de la base sont souvent mal remplies (« Mother & Babycat » rangé dans « Adult cat food »).
    jeuneEtAdulte: true,
    // Gamme pour la mère et ses petits (« Mother & Babycat ») : même stade, aucune alerte d'âge
    jeuneEtAdulteMots: ['mother & babycat', 'mother and babycat', 'mother et babycat', 'mother babycat', 'mother & babydog', 'mother and babydog', 'mother et babydog', 'mother babydog'],
    // Alternatives sans âge connu de l'animal : on compare avec des aliments qui conviennent à l'âge type du
    // produit scanné (sans stade annoncé = adulte). Sert seulement à choisir les produits comparés, jamais la note.
    ageTypique: { jeune: 6, adulte: 36, senior: 120, aucun: 36, jeuneEtAdulte: 36 },
    // Filtre par âge des classements : produits dont l'étiquette annonce ce stade (sans stade annoncé = adulte).
    // Ne change ni les notes ni l'ordre (toujours par score).
    filtres: {
      jeune: { libelle: { chien: 'Chiot', chat: 'Chaton', defaut: 'Jeune' }, stades: ['jeune', 'jeuneEtAdulte', 'tous'] },
      adulte: { libelle: { defaut: 'Adulte' }, stades: ['adulte', 'jeuneEtAdulte', 'aucun', 'tous'] },
      senior: { libelle: { defaut: 'Senior' }, stades: ['senior', 'tous'] },
    },
  },

  // « Selon ses besoins » (Mes animaux) : produits dont l'ÉTIQUETTE annonce un usage correspondant à un besoin
  // déclaré dans le profil. Ce n'est pas un conseil : aucune efficacité n'est évaluée, le tri se fait uniquement
  // par score, et les produits qui ne conviennent pas au profil sont écartés.
  // Chaque besoin : condition sur le profil (si), espèces concernées, familles de produits, mots de l'étiquette
  // (nom, catégories, labels — jamais les ingrédients), termes de recherche, et « veterinaire » quand la
  // réglementation des aliments diététiques recommande l'avis d'un vétérinaire (règlement (UE) 2020/354).
  besoins: {
    intro: 'Produits dont l\'étiquette annonce un usage correspondant aux besoins déclarés de {name}, triés uniquement par score.',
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
      sterilise: { label: 'Stérilisé', labelFemelle: 'Stérilisée', usage: 'animal stérilisé', si: { neutered: true }, especes: ['chien', 'chat', 'furet', 'lapin'], familles: ['alimentation', 'friandises'],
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
      poil: { label: 'Poil', options: { court: 'Court', long: 'Long', nu: 'Nu ou presque' }, sauf: { lapin: ['nu'] } },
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
    // Âge au-delà duquel la saisie est sans doute une erreur de frappe (large exprès, ce n'est pas une espérance de vie)
    ageMaxAns: { chien: 35, chat: 40, lapin: 25, cobaye: 20, chinchilla: 40, rongeur: 20, furet: 20, oiseau: 100, poisson: 100, reptile: 200, cheval: 70 },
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
    // Points de santé dont l'analyse parle selon la famille du produit (aliments : tous) : une litière ne concerne pas les articulations
    santeParFamille: { soins: ['peau', 'oreilles', 'plumage', 'mue', 'respiration'], litieres: ['respiration'], jouets: [] },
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
      { si: 'peau', familles: ['soins'], mots: ['parfum', 'fragrance', 'parfumé', 'linalool', 'limonene', 'sodium lauryl sulfate', 'laurylsulfate', 'huile essentielle', 'huiles essentielles', 'essential oil', ...HE_LANGUES, ...HE_INCI, 'alcohol denat', 'alcool dénaturé'], texte: 'À regarder : {trouve}. {name} a la peau sensible : demandez conseil à votre vétérinaire.', source: 'sccsParfums' },
      { si: 'parfums', familles: ['soins', 'litieres'], mots: ['parfum', 'fragrance', 'parfumé', 'parfumée', 'lavande', 'senteur', 'scented', 'linalool', 'limonene'], texte: 'Produit parfumé. Vous avez signalé que {name} tolère mal les parfums.', source: 'sccsParfums' },
      { si: 'huilesEssentielles', familles: ['soins', 'litieres', 'alimentation', 'friandises'], mots: ['huile essentielle', 'huiles essentielles', 'essential oil', ...HE_LANGUES, ...HE_INCI, 'arbre à thé', 'tea tree', 'eucalyptus'], texte: 'Contient {trouve}. Vous avez signalé que {name} tolère mal les huiles essentielles.', source: 'arbreATthe' },
      { si: 'aerosols', familles: ['soins', 'litieres'], mots: ['spray', 'aérosol', 'vaporisateur', 'parfum', 'parfumée', 'fragrance'], type: 'info', texte: 'Spray ou produit parfumé : les oiseaux sont très sensibles aux aérosols et aux parfums. Ne l\'utilisez pas près de {name}.' },
      { si: 'respiration', familles: ['litieres'], mots: ['parfum', 'parfumée', 'lavande', 'senteur', 'scented', 'bentonite', 'argile', 'silice', 'clay', 'copeaux', 'sciure'], sauf: ['sans poussière', 'dépoussiéré', 'dust free', 'low dust'], texte: 'Litière parfumée, minérale ou en copeaux. {name} a des problèmes respiratoires.', source: 'asthmeFelin' },
      { si: 'silhouette:surpoids', familles: ['friandises'], mots: ['sucre', 'sucres', 'sirop', 'mélasse', 'miel', 'sugar', 'sucrose', 'saccharose', 'glucose', 'graisse', 'graisses', 'huile', 'fat'], texte: 'Cette friandise contient : {trouve}. {name} est en surpoids : donnez-en peu.', source: 'glucides2024' },
      { si: 'diabete', familles: ['alimentation', 'friandises'], mots: ['sucre', 'sucres', 'sirop', 'mélasse', 'miel', 'sugar', 'sucrose', 'saccharose', 'glucose', 'dextrose', 'fructose', 'caramel'], texte: 'Contient des sucres ajoutés ({trouve}). {name} est diabétique : demandez l\'avis de votre vétérinaire.', source: 'glucides2024' },
      { si: 'metabolique', familles: ['alimentation', 'friandises'], mots: ['sucre', 'sucres', 'mélasse', 'sirop', 'céréales', 'avoine', 'orge', 'maïs', 'blé', 'amidon', 'floconné', 'floconnés'], texte: 'À regarder : {trouve}. {name} est sensible à l\'amidon et aux sucres : demandez l\'avis de votre vétérinaire.', source: 'nrc2007' },
      { si: 'machonneur:true', familles: ['jouets'], mots: ['ficelle', 'fil', 'plume', 'plumes', 'élastique', 'grelot', 'clochette', 'peluche', 'string', 'feather'], texte: 'Petites pièces ou fils ({trouve}). {name} mâchonne beaucoup : risque d\'ingestion.', source: 'corpsEtrangers' },
      { si: 'gestation:true', familles: ['soins'], type: 'info', texte: 'Pendant la gestation ou l\'allaitement, demandez l\'avis de votre vétérinaire avant d\'utiliser un soin ou un antiparasitaire.' },
      { si: 'taille:mini', familles: ['alimentation', 'friandises'], mots: ['grande race', 'grandes races', 'large breed', 'maxi', 'giant', 'géant'], texte: 'Formulé pour les grands chiens. {name} est de petit gabarit (taille des croquettes, ration).' },
      { si: 'taille:petit', familles: ['alimentation', 'friandises'], mots: ['grande race', 'grandes races', 'large breed', 'maxi', 'giant', 'géant'], texte: 'Formulé pour les grands chiens. {name} est de petit gabarit (taille des croquettes, ration).' },
      { si: 'taille:grand', familles: ['alimentation'], mots: ['mini', 'small breed', 'petite race', 'petites races', 'toy', 'x-small'], sauf: ['large', 'grande race', 'grandes races', 'toutes tailles', 'toutes races', 'all breeds'], texte: 'Formulé pour les petits chiens. {name} est de grand gabarit.' },
      { si: 'taille:geant', familles: ['alimentation'], mots: ['mini', 'small breed', 'petite race', 'petites races', 'toy', 'x-small'], sauf: ['large', 'grande race', 'grandes races', 'toutes tailles', 'toutes races', 'all breeds'], texte: 'Formulé pour les petits chiens. {name} est de très grand gabarit.' },
      { si: 'taille:grand', familles: ['alimentation'], ageMaxMois: 18, absents: ['grande race', 'grandes races', 'large breed', 'maxi', 'giant', 'géant'], type: 'info', texte: 'Chiot de grand gabarit : la FEDIAF recommande des apports en calcium adaptés à la croissance des grandes races. Vérifiez que l\'aliment est formulé pour elles.', source: 'fediaf' },
      { si: 'taille:geant', familles: ['alimentation'], ageMaxMois: 24, absents: ['grande race', 'grandes races', 'large breed', 'maxi', 'giant', 'géant'], type: 'info', texte: 'Chiot de très grand gabarit : la FEDIAF recommande des apports en calcium adaptés à la croissance des grandes races. Vérifiez que l\'aliment est formulé pour elles.', source: 'fediaf' },
      { si: 'foin:false', familles: ['alimentation', 'friandises'], type: 'info', texte: 'Le foin à volonté est la base de l\'alimentation de {name} : il use les dents et fait fonctionner la digestion.', source: 'lapinNutrition' },
      { si: 'regime:herbivore', familles: ['alimentation', 'friandises'], premier: ['viande', 'poisson', 'insecte', 'insectes', 'ver', 'vers', 'grillon', 'crevette', 'gammare', 'poulet', 'meat', 'fish', 'insect', 'shrimp'], texte: 'Premier ingrédient d\'origine animale ({trouve}). {name} a un régime herbivore.', source: 'reptiles' },
      { si: 'regime:carnivore', familles: ['alimentation'], premier: ['luzerne', 'foin', 'légumes', 'fruits', 'pissenlit', 'trèfle', 'alfalfa', 'vegetables'], texte: 'Premier ingrédient végétal ({trouve}). {name} a un régime carnivore.', source: 'reptiles' },
      { si: 'regime:insectivore', familles: ['alimentation'], premier: ['luzerne', 'foin', 'légumes', 'fruits', 'pissenlit', 'trèfle', 'alfalfa', 'vegetables'], texte: 'Premier ingrédient végétal ({trouve}). {name} est insectivore.', source: 'reptiles' },
      { si: 'eau:froide', familles: ['alimentation'], mots: ['tropical', 'tropicaux', 'discus', 'cichlidés', 'cichlid', 'marin', 'eau de mer', 'marine'], texte: 'Formulé pour un autre type d\'aquarium ({trouve}). {name} vit en eau douce froide.' },
      { si: 'eau:tropicale', familles: ['alimentation'], mots: ['poisson rouge', 'poissons rouges', 'goldfish', 'koï', 'koi', 'bassin', 'marin', 'eau de mer', 'marine'], texte: 'Formulé pour un autre type d\'aquarium ({trouve}). {name} vit en eau douce tropicale.' },
      { si: 'eau:mer', familles: ['alimentation'], mots: ['poisson rouge', 'poissons rouges', 'goldfish', 'koï', 'koi', 'bassin', 'eau douce', 'tropical', 'tropicaux'], texte: 'Formulé pour l\'eau douce ({trouve}). {name} vit en eau de mer.' },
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
    viande: ['facteurs d\'appétence', 'facteur d\'appétence', 'palatants', 'animal digest', 'digest', 'huiles et graisses', 'oils and fats', 'öle und fette', 'oli e grassi', 'aceites y grasas', 'oliën en vetten', 'foie', 'foies', 'abats', 'liver', 'offal', 'viandes et sous-produits animaux', 'viande et sous-produits animaux', 'sous-produits animaux', 'protéines animales', 'proteines animales', 'protéines animales déshydratées', 'viandes', 'viande', 'graisses animales', 'graisse animale', 'meat and animal derivatives', 'animal derivatives', 'animal protein', 'meat', 'animal fat', 'fleisch und tierische nebenerzeugnisse', 'tierische nebenerzeugnisse', 'fleisch und tierische nebenprodukte', 'tierische nebenprodukte', 'fleisch', 'carni e derivati', 'carne', 'vlees', 'plasma', 'plasma sanguin', 'plasma séché', 'sang', 'farine de sang', 'produits sanguins', 'hémoglobine', 'blood plasma', 'dried plasma', 'blood meal', 'blood products', 'dried blood', 'blutplasma', 'blut', 'plasma animal'],
    volaille: ['facteurs d\'appétence', 'facteur d\'appétence', 'palatants', 'animal digest', 'digest', 'huiles et graisses', 'oils and fats', 'öle und fette', 'oli e grassi', 'aceites y grasas', 'oliën en vetten', 'foie', 'foies', 'abats', 'liver', 'offal', 'volaille', 'volailles', 'poultry', 'geflügel', 'pollame', 'aves', 'gevogelte', 'fleisch und tierische nebenerzeugnisse', 'tierische nebenerzeugnisse', 'fleisch und tierische nebenprodukte', 'tierische nebenprodukte', 'fleisch', 'carni e derivati', 'carne', 'vlees', 'viandes et sous-produits animaux', 'viande et sous-produits animaux', 'sous-produits animaux', 'protéines animales', 'proteines animales', 'protéines animales déshydratées', 'viandes', 'viande', 'graisses animales', 'graisse animale', 'meat and animal derivatives', 'animal derivatives', 'animal protein', 'meat', 'animal fat', 'plasma', 'plasma sanguin', 'plasma séché', 'sang', 'farine de sang', 'produits sanguins', 'hémoglobine', 'blood plasma', 'dried plasma', 'blood meal', 'blood products', 'dried blood', 'blutplasma', 'blut', 'plasma animal'],
    animal: ['tierisches protein', 'tierische proteine', 'tierisches eiweiß', 'protéines animales', 'proteines animales', 'protéines animales déshydratées', 'protéines animales hydrolysées', 'huiles et graisses', 'oils and fats', 'animal protein'],
    laitier: ['protéines animales', 'proteines animales', 'animal protein', 'produits de boulangerie', 'bakery products'],
    oeufs: ['protéines animales', 'proteines animales', 'animal protein', 'produits de boulangerie', 'bakery products'],
    cereale: ['céréales', 'cereales', 'cereals', 'getreide', 'granen', 'cereali', 'gluten', 'amidon', 'malt', 'extrait de malt', 'extraits de protéines végétales', 'protéines végétales', 'protéines végétales hydrolysées', 'vegetable protein extracts', 'vegetable protein', 'sous-produits d\'origine végétale', 'sous-produits végétaux', 'derivatives of vegetable origin', 'vegetable derivatives', 'vegetable by-products', 'pflanzliche nebenerzeugnisse', 'pflanzliche nebenprodukte', 'plantaardige bijproducten', 'produits de boulangerie', 'bakery products'],
    vegetal: ['extraits de protéines végétales', 'protéines végétales', 'protéines végétales hydrolysées', 'vegetable protein extracts', 'vegetable protein', 'pflanzliche eiweißextrakte', 'plantaardige eiwitextracten', 'sous-produits d\'origine végétale', 'sous-produits végétaux', 'derivatives of vegetable origin', 'vegetable derivatives', 'vegetable by-products', 'pflanzliche nebenerzeugnisse', 'pflanzliche nebenprodukte', 'plantaardige bijproducten', 'huiles et graisses', 'oils and fats', 'huile végétale', 'huiles végétales', 'graisses végétales', 'vegetable oil', 'lécithine', 'produits de boulangerie', 'bakery products'],
  },
  // Mots composés d'origine non précisée (« Geflügelprotein », « Tierfett »)
  allergenVagueDebuts: {
    viande: ['fleisch', 'tierfett', 'tierisch', 'tiermehl', 'tierprotein'],
    volaille: ['geflügel', 'gevogelte', 'fleisch', 'tierfett', 'tierisch', 'tiermehl', 'tierprotein'],
    animal: ['tierprotein'],
    vegetal: ['pflanzenöl', 'pflanzenfett', 'pflanzeneiweiß', 'pflanzliche'],
  },
  // Animaux nommés (relecture du 30/12/2026) : « viande d'agneau », « porc 30 % (viandes 20 %…) ». Le mot « viande » y désigne
  // l'animal nommé, pas une viande d'origine inconnue. Les mots des allergènes (poulet, bœuf, porc, agneau, poisson) comptent aussi.
  allergenAnimauxNommes: ['volaille', 'volailles', 'poultry', 'geflügel', 'pollame', 'dinde', 'canard', 'lapin', 'cerf', 'chevreuil', 'gibier', 'sanglier', 'caille', 'oie', 'pintade', 'cheval', 'kangourou', 'autruche', 'buffle', 'bison', 'renne', 'élan', 'chèvre', 'chevreau', 'lièvre', 'faisan', 'perdrix', 'turkey', 'duck', 'rabbit', 'venison', 'deer', 'boar', 'goat', 'horse', 'buffalo', 'quail', 'goose', 'pute', 'truthahn', 'ente', 'kaninchen', 'hirsch', 'wild', 'ziege', 'pferd', 'tacchino', 'anatra', 'coniglio', 'cervo', 'pavo', 'pato', 'conejo', 'ciervo', 'kalkoen', 'eend', 'konijn', 'hert'],
  // Animal proche d'un allergène (relecture du 30/12/2026) : le buffle et le bison sont, comme le bœuf, des bovins.
  // On ne dit pas qu'il y a une allergie croisée (pas de source lue) : on demande de vérifier.
  allergenProches: {
    boeuf: { words: ['buffle', 'buffles', 'bison', 'buffalo', 'water buffalo', 'büffel', 'wasserbüffel', 'bufalo', 'búfalo', 'yak'], texte: 'Contient {words}. Comme le bœuf, c\'est un bovin. Le bœuf est signalé comme allergie dans le profil de {name} : demandez à votre vétérinaire.' },
  },
  allergenViandeMots: ['viande', 'viandes', 'chair', 'meat', 'carne', 'fleisch', 'vlees', 'foie', 'foies', 'abats', 'liver', 'offal', 'graisse', 'fat'],
  // Origine précisée : « gluten de maïs » n'est pas un « gluten » d'origine inconnue
  allergenVagueSauf: ['plasma de porc', 'plasma porcin', 'plasma de bœuf', 'plasma bovin', 'plasma de volaille', 'plasma de poulet', 'sang de porc', 'sang de bœuf', 'porcine plasma', 'pork plasma', 'bovine plasma', 'poultry plasma', 'chicken plasma', 'plasma suino', 'plasma porcino', 'plasma suíno', 'plasma bovino', 'huiles et graisses brutes', 'gluten de maïs', 'gluten de riz', 'corn gluten', 'maize gluten', 'amidon de maïs', 'amidon de pois', 'amidon de riz', 'amidon de pomme de terre', 'amidon de pommes de terre', 'amidon de tapioca', 'amidon de manioc', 'pea starch', 'potato starch'],
  // Expressions retirées avant de chercher un allergène : le mot y désigne autre chose (« jambon de poulet » n'est pas du porc, le blé noir est du sarrasin)
  allergensExcept: {
    porc: ['jambon de poulet', 'jambon de dinde', 'jambon de volaille', 'chicken ham', 'turkey ham', 'lard de dinde'],
    ble: ['blé noir'],
    lait: ['milk thistle', 'milkthistle', 'chardon-marie', 'chardon marie', 'mariendistel', 'cardo mariano', 'lait de coco', 'lait d\'amande', 'lait de soja', 'lait d\'avoine', 'lait de riz', 'lait végétal', 'coconut milk', 'beurre de karité', 'beurre de cacao', 'beurre de cacahuète', 'beurre de cacahuètes', 'beurre de coco', 'beurre de mangue', 'peanut butter', 'cocoa butter', 'shea butter', 'nut butter', 'coconut butter', 'mango butter'],
  },
  // Mots composés : « debuts » et « fins » repèrent l'allergène au début ou à la fin d'un mot (« Rinderhaut », « Frischhuhn », « Sojaöl »).
  // Lus seulement dans la liste des ingrédients. « composesSauf » : faux amis (« Milchsäure » est l'acide lactique, « Perlhuhn » la pintade).
  // Mot qui finit par « frei », « vrij » ou « fri » (« getreidefrei », sans céréales) : jamais compté comme un allergène
  allergenComposesSansFin: ['frei', 'vrij', 'fri'],
  allergens: {
    // « Volaille » peut désigner du poulet, de la dinde ou du canard : à vérifier (pas d'affirmation)
    // 29/12 soir : formes croates déclinées (« pileća mast », « piletine »), portugais et bulgare ajoutés
    poulet: { label: 'du poulet', words: ['poulet', 'poulets', 'poussin', 'poussins', 'chicken', 'huhn', 'hühner', 'hühnchen', 'hähnchen', 'hühnerfleisch', 'hühnerherzen', 'hühnerleber', 'hühnermagen', 'hühnerhälse', 'pollo', 'frango', 'kip', 'kippenvlees', 'poule', 'coq', 'poularde', 'chapon', 'piletina', 'kylling', 'kyckling', 'kuřecí', 'kuře', 'kurczak', 'kurczaka', 'kurczęcia', 'pileće', 'pileći', 'csirke', 'pileća', 'pilećeg', 'pilećih', 'pilećim', 'pileću', 'pilećom', 'piletine', 'piletinu', 'piletinom', 'kokošje', 'kokošji', 'galinha', 'frangos', 'пилешко', 'пилешки', 'пилешка'], vague: 'volaille', debuts: ['hühner', 'hühnchen', 'hähnchen', 'kippen'], fins: ['huhn', 'hühnchen', 'hähnchen'], composesSauf: ['hühnerei', 'kippenei', 'truthuhn', 'perlhuhn', 'rebhuhn', 'birkhuhn', 'moorhuhn', 'haselhuhn', 'auerhuhn', 'wasserhuhn'] },
    boeuf: { label: 'du bœuf', words: ['bœuf', 'boeuf', 'beef', 'rind', 'rindfleisch', 'rinderherz', 'rinderleber', 'manzo', 'vacuno', 'ternera', 'rund', 'rundvlees', 'bovin', 'bovine', 'veau', 'veal', 'kalb', 'génisse', 'okse', 'oksekød', 'nötkött', 'wołowina', 'wołowe', 'wołowy', 'wołowa', 'hovězí', 'govedina', 'goveđe', 'marha', 'goveđa', 'goveđi', 'goveđeg', 'govedine', 'govedinu', 'govedinom', 'bovino', 'bovina', 'bovinos', 'говеждо', 'говежди', 'телешко'], vague: 'viande', debuts: ['rinder', 'rinds', 'runder', 'kalbs'] },
    porc: { label: 'du porc', words: ['porc', 'pork', 'schwein', 'schweinefleisch', 'maiale', 'suino', 'cerdo', 'varken', 'varkensvlees', 'porcin', 'porcine', 'cochon', 'jambon', 'lard', 'saindoux', 'bacon', 'ham', 'wieprzowina', 'wieprzowe', 'wieprzowy', 'wieprzowa', 'vepřové', 'vepřový', 'svinjetina', 'svinekød', 'fläsk', 'svinjska', 'svinjski', 'svinjsko', 'svinjetine', 'svinjetinu', 'suíno', 'suínos', 'suína', 'porco', 'свинско', 'свински'], vague: 'viande', debuts: ['schweine', 'schweins', 'varkens'] },
    agneau: { label: 'de l\'agneau', words: ['agneau', 'lamb', 'mouton', 'lamm', 'lammfleisch', 'agnello', 'cordero', 'lamsvlees', 'ovin', 'ovine', 'brebis', 'mutton', 'schaf', 'janjetina', 'jagnięcina', 'jehněčí', 'lam', 'janjetine', 'janjetinu', 'janjeće', 'janjeći', 'janjećeg', 'cordeiro', 'borrego', 'агнешко'], vague: 'viande', debuts: ['lamm'], fins: ['lamm'] },
    poisson: { label: 'du poisson', words: ['poisson', 'poissons', 'saumon', 'thon', 'truite', 'hareng', 'sardine', 'cabillaud', 'fish', 'salmon', 'tuna', 'fisch', 'lachs', 'thunfisch', 'hering', 'forelle', 'pesce', 'salmone', 'tonno', 'pescado', 'salmón', 'atún', 'zalm', 'tonijn', 'vis',
      // Espèces citées par leur nom : l'étiquette n'écrit pas toujours « poisson » (relecture du 21/12/2026)
      'maquereau', 'maquereaux', 'lieu noir', 'lieu jaune', 'lieu d\'alaska', 'colin', 'merlu', 'merlan', 'lotte', 'baudroie', 'sprat', 'limande', 'sole', 'plie', 'carrelet', 'flétan', 'turbot', 'corégone', 'anchois', 'goberge', 'sébaste', 'morue', 'églefin', 'aiglefin', 'haddock', 'lingue', 'dorade', 'daurade', 'tilapia', 'panga', 'pangasius', 'carpe', 'brochet', 'silure', 'sandre', 'perche du nil', 'loup de mer', 'capelan', 'éperlan', 'espadon', 'anguille', 'chinchard', 'omble', 'hoki', 'rouget', 'raie', 'bonite', 'menhaden', 'surimi', 'pisson',
      'mackerel', 'herring', 'anchovy', 'anchovies', 'whitefish', 'white fish', 'trout', 'cod', 'pollock', 'pollack', 'halibut', 'flounder', 'plaice', 'hake', 'whiting', 'catfish', 'carp', 'monkfish', 'redfish', 'capelin', 'makrele', 'kabeljau', 'dorsch', 'seelachs', 'scholle', 'sprotte', 'sardelle', 'weißfisch', 'merluza', 'bacalao', 'merluzzo', 'sgombro', 'haring', 'makreel', 'kabeljauw', 'laks', 'tunfisk', 'fisk', 'ryby', 'ryba', 'rybí', 'riba', 'losos', 'łosoś', 'tuńczyk', 'visolie', 'vismeel', 'lososa', 'lososovo', 'ribe', 'riblje', 'riblji', 'ribljeg', 'peixe', 'peixes', 'salmão', 'atum', 'sardinha', 'sardinhas', 'bacalhau', 'риба', 'рибно', 'рибни', 'сьомга'], vague: 'animal', debuts: ['fisch', 'fisk', 'lachs', 'laks', 'thunfisch', 'hering', 'forellen', 'makrelen', 'sardellen', 'lososov'], fins: ['fisch', 'lachs'], composesSauf: ['tintenfisch', 'fischer'] },
    oeuf: { label: 'de l\'œuf', words: ['ceuf', 'ceufs', 'œuf', 'oeuf', 'œufs', 'oeufs', 'egg', 'eggs', 'eier', 'vollei', 'eipulver', 'uovo', 'uova', 'huevo', 'eieren', 'jajka', 'jajko', 'jajeczny', 'vejce', 'vaječný', 'æg', 'ägg', 'tojás', 'jaja', 'jaje', 'ovos', 'ovo inteiro', 'ovo desidratado', 'ovo em pó', 'яйца', 'eggshell', 'eggshells', 'eierschaal', 'eierschalen'], vague: 'oeufs', debuts: ['vollei', 'eigelb', 'eipulver', 'trockenei', 'eierschale', 'eierschalen'], fins: ['eipulver', 'vollei', 'eigelb'] },
    lait: { label: 'du lait', words: ['lait', 'lactosérum', 'fromage', 'milk', 'whey', 'cheese', 'produits laitiers', 'milch', 'käse', 'molke', 'latte', 'formaggio', 'leche', 'queso', 'melk', 'kaas', 'petit-lait', 'caséine', 'caséinate', 'casein', 'yaourt', 'yoghourt', 'yogurt', 'yoghurt', 'babeurre', 'beurre', 'lactose', 'crème fraîche', 'crème de lait', 'buttermilch', 'mléko', 'mleko', 'mlijeko', 'mjölk', 'mælk', 'mleczne', 'mliječni', 'mliječnih', 'mliječne', 'leite', 'queijo', 'мляко', 'млечни'], vague: 'laitier', debuts: ['milch', 'butter', 'molke', 'molken', 'käse', 'melk'], fins: ['milch', 'käse', 'molke'], composesSauf: ['butternut', 'milchsäure', 'milchsaur', 'milchdistel', 'melkdistel', 'melkzuur', 'kokosmilch', 'kokosnussmilch', 'mandelmilch', 'hafermilch', 'sojamilch', 'reismilch'] },
    ble: { label: 'du blé', words: ['blé', 'ble', 'wheat', 'gluten de blé', 'farine de blé', 'weizen', 'frumento', 'trigo', 'tarwe',
      // Le froment est le blé tendre. L'épeautre et le blé de Khorasan (kamut) sont des blés (règlement (UE) n° 1169/2011, annexe II)
      'froment', 'épeautre', 'petit épeautre', 'kamut', 'khorasan', 'boulgour', 'spelt', 'dinkel', 'farro', 'pšenice', 'pšenica', 'pšenični', 'pšenično', 'pszenica', 'pszenna', 'pszenny', 'pszenne', 'vete', 'hvede', 'búza', 'pšenična', 'pšeničnog', 'pšeničnih', 'пшеница', 'пшенично'], vague: 'cereale', debuts: ['weizen', 'tarwe', 'dinkel'], composesSauf: ['weizenfrei', 'tarwevrij'] },
    mais: { label: 'du maïs', words: ['maïs', 'mais', 'mai\'s', 'corn', 'maize', 'kukuruz', 'kukuruzni', 'kukuruzno', 'kukurydza', 'kukurydziany', 'kukurydziana', 'kukuřice', 'kukuřičný', 'majs', 'granturco', 'milho', 'kukuruza', 'kukuruzna', 'kukuruzne', 'царевица', 'царевично'], vague: 'cereale', debuts: ['mais'], composesSauf: ['maison'] },
    soja: { label: 'du soja', words: ['soja', 'soy', 'soya', 'soia', 'sója', 'szója', 'sojowy', 'sojowa', 'sojowe', 'soybean', 'soybeans', 'soyabean', 'soje', 'sojin', 'sojino', 'sojina', 'соя', 'соево'], vague: 'vegetal', debuts: ['soja', 'soy'], composesSauf: ['soyeu'] },
  },

  // Composition
  composition: {
    alimentation: { firstIngredient: 14, named: 22, percentages: 8, noSugar: 6 },
    friandises: { firstIngredient: 20, named: 30, percentages: 10 },
    // Premier ingrédient végétal : part des points gardée. Seul le caractère carnivore strict du chat et du furet est sourcé.
    firstIngredientPart: { chien: 1 },
    // Quantités : part des points quand l'ingrédient principal n'est pas chiffré mais qu'un autre l'est
    pourcentagePartiel: 0.5,
    // Étiquette presque sans nom d'ingrédient (précision sous `sous`) : le niveau ne peut pas dépasser « Bon »
    plafondImprecis: { sous: 0.3, max: 74 },
    // Un ingrédient de la recette que l'appli ne reconnaît pas : on ne sait pas tout, donc jamais « Excellent » (séance du 23/12/2026)
    plafondInconnus: 74,
    // Familles concernées : aliments et friandises (2.16), soins et hygiène depuis la 2.17 (même raison : on ne peut pas dire « Excellent » de ce qu'on n'a pas vérifié)
    plafondInconnusFamilles: ['alimentation', 'friandises', 'soins'],
    lecture: {
      intituleAdditifs: 'additifs?|additives?|zusatzstoffe|toevoegingsmiddelen|additivi|aditivos',
      // 27/12 : qualificatif placé avant l'intitulé (« NUTRITIONAL ADDITIVES (per kg) : ») : il fait partie du titre, ce n'est pas un ingrédient
      intituleAdditifsAvant: 'nutritional|technological|sensory|zootechnical|ernahrungsphysiologische|technologische|sensorische|zootechnische',
      finAdditifs: 'constituants?|composants? analytiques|composition|ingredients|mode d.emploi|conseils?|analytical|analytische',
      // 28/12 : rôle de l'additif écrit avant son nom (« acidity regulator (citric acid) », « konserveringsmiddel (kaliumsorbat) »,
      // « Aditivo Acidificante (Ácido Fosfórico) ») : ce n'est pas un ingrédient. La ligne est retirée de la liste seulement si
      // la parenthèse contient un additif que l'appli connaît : il est alors affiché avec sa propre explication et sa source.
      // Sans parenthèse, ou avec un nom inconnu, la ligne reste un ingrédient inconnu (on ne devine pas).
      titreFonctionAdditif: '^(?:(?:aditivos?|additifs?|additives?|additivi) )?(?:conservateurs?|preservatives?|konservierungs(?:stoffe?|mittel)|konserveringsmid(?:del|ler)|konserveringsmedel|conservant[ie]s?|antioxydants?|anti-oxydants?|antioxidants?|antioxidantes?|antioxidanzien|antioxidationsmittel|antioksidant(?:er)?|antiossidant[ie]|acidifiants?|acidifiers?|acidifying agents?|acidificantes?|acidulants?|acidulantes?|acidulanti|regulateurs? d.acidite|correcteurs? d.acidite|acidity regulators?|reguladore?s? de acidez|regolatori? di acidita|correttori? di acidita|sauerungsmittel|saureregulatoren?|emulsifiants?|emulsifiers?|emulgatoren?|emulsionantes?|emulsionanti|emulgator(?:er)?|stabilisants?|stabili[sz]ers?|stabilisatoren?|stabilizzanti|estabilizantes?|epaississants?|gelifiants?|thickeners?|gelling agents?|binders?|bindemittel|verdickungsmittel|geliermittel|addensanti|gelificantes?|espesantes?|colorants?|colou?rs?|colou?rings?|farbstoffe?|coloranti|corantes?|farge|farve|farg|agents? d.enrobage|uberzugsmittel|coating agents?|fortykningsmiddel|fortykkelsesmiddel|fortjockningsmedel|geleringsmiddel|surhetsregulerende middel|surhedsregulerende middel|surhetsreglerande medel|acids|acides|sauren)(?: (?:naturels?|natural|naturales?|naturali|naturlich[a-z]*))?$',
      motsMax: 11, longueurNom: 70, longueurDetail: 200,
      // Substance ajoutée citée par un nom commercial (« Aubygel TPF 43 ») : inconnue, comptée comme un ingrédient inconnu (méthode 2.27)
      nomCommercialAdditif: '^[a-z]{4,}( [a-z]{1,4})? \\d{1,4}$',
      nomCommercialSauf: ['umidita', 'humidite', 'moisture', 'feuchte', 'proteine', 'proteina', 'protein', 'ceneri', 'cendres', 'grassi', 'fibra', 'fibre', 'cellulose', 'vitamine', 'vitamin', 'calcium', 'phosphore', 'sodium', 'energie', 'omega'],
      categorieBienPrecisee: 0.75, // au moins `partBienPrecisee` % du produit nommé dans la catégorie (« dont dinde 55 % »)
      partBienPrecisee: 50,
      categoriePrecisee: 0.25, // « viandes et sous-produits animaux (dont poulet 4 %) » : une petite partie seulement est nommée
      precisionBonne: 0.8,     // au-dessus : point fort
      partFiable: 0.6,         // part d'ingrédients compris en dessous de laquelle aucune note n'est donnée
      // Mots sur la préparation d'un ingrédient, suivis de sa quantité : « pommes de terre (séchées, 39 %) »
      etatsIngredient: 's[ée]ch[ée]e?s?|d[ée]shydrat[ée]e?s?|fra[iî]s|fra[iî]che?s?|cuite?s?|crue?s?|en poudre|moulue?s?|broy[ée]e?s?|hydrolys[ée]e?s?|bio|dried|dehydrated|fresh|cooked|raw|ground|hydroly[sz]ed|getrocknet|frisch|gemahlen|gekocht|hydrolysiert|essiccat[oaie]|fresc[oaie]|idrolizzat[oaie]|secad[oa]s?|deshidratad[oa]s?|frescos?|frescas?|hidrolizad[oa]s?|gedroogd|vers|gehydrolyseerd',
    },
    source: { firstIngredient: 'macdonald1984', named: 'reg767', percentages: 'reg767', noSugar: 'glucides2024' },
    noSugarByDiet: { herbivore: 'lapinNutrition', granivore: 'koutsos2001' },
  },
  firstIngredientGood: {
    carnivore: ['lait', 'produits de laiterie', 'fromage', 'milk', 'oeuf', 'oeufs', 'collagène', 'viande', 'poulet', 'boeuf', 'bœuf', 'dinde', 'canard', 'agneau', 'porc', 'lapin', 'saumon', 'poisson', 'thon', 'truite', 'hareng', 'sardine', 'maquereau', 'anchois', 'cabillaud', 'colin', 'merlan', 'lieu', 'crevette', 'cerf', 'gibier', 'sanglier', 'caille', 'oie', 'veau', 'cheval', 'kangourou', 'autruche', 'foie', 'coeur', 'cœur', 'abats', 'insecte', 'volaille', 'chair', 'poulets', 'chicken', 'beef', 'turkey', 'duck', 'lamb', 'pork', 'salmon', 'fish', 'meat', 'tuna', 'sardine', 'mackerel', 'herring', 'venison', 'liver', 'rabbit', 'whitefish', 'trout', 'cod', 'rind', 'huhn', 'hühner', 'hähnchen', 'lamm', 'lachs', 'fleisch', 'geflügel', 'pute', 'ente', 'wildfleisch', 'pollo', 'manzo', 'agnello', 'tacchino', 'anatra', 'salmone', 'carne', 'kip', 'rund', 'eend', 'kalkoen', 'bovin', 'porcin', 'ovin', 'kipfilet', 'anchovy', 'anchovies', 'protéines animales', 'fisch', 'thunfisch', 'rindfleisch', 'pesce', 'tonno', ...premiersAnimauxEtrangers],
    'carnivore-omnivore': ['lait', 'produits de laiterie', 'fromage', 'milk', 'oeuf', 'oeufs', 'collagène', 'viande', 'poulet', 'boeuf', 'bœuf', 'dinde', 'canard', 'agneau', 'porc', 'lapin', 'saumon', 'poisson', 'thon', 'truite', 'hareng', 'sardine', 'maquereau', 'anchois', 'cabillaud', 'colin', 'merlan', 'lieu', 'crevette', 'cerf', 'gibier', 'sanglier', 'caille', 'oie', 'veau', 'cheval', 'kangourou', 'autruche', 'foie', 'coeur', 'cœur', 'abats', 'insecte', 'volaille', 'chair', 'poulets', 'chicken', 'beef', 'turkey', 'duck', 'lamb', 'pork', 'salmon', 'fish', 'meat', 'tuna', 'sardine', 'mackerel', 'herring', 'venison', 'liver', 'rabbit', 'whitefish', 'trout', 'cod', 'rind', 'huhn', 'hühner', 'hähnchen', 'lamm', 'lachs', 'fleisch', 'geflügel', 'pute', 'ente', 'wildfleisch', 'pollo', 'manzo', 'agnello', 'tacchino', 'anatra', 'salmone', 'carne', 'kip', 'rund', 'eend', 'kalkoen', 'bovin', 'porcin', 'ovin', 'kipfilet', 'anchovy', 'anchovies', 'protéines animales', 'fisch', 'thunfisch', 'rindfleisch', 'pesce', 'tonno', ...premiersAnimauxEtrangers],
    herbivore: ['foin', 'fléole', 'luzerne', 'herbe', 'herbes', 'graminées', 'fibres de fléole', 'prairie', 'hay', 'timothy', 'alfalfa'],
    omnivore: [],
    granivore: [],
    variable: [],
  },
  // Autres ingrédients principaux reconnus pour les carnivores : seuls ceux-là permettent d'écrire « peu adapté ».
  // Un premier élément absent des deux listes (étiquette mal lue, langue non couverte) → ingrédient principal inconnu, pas de note.
  firstIngredientAutres: ['peanut', 'peanuts', 'glukosesirup', 'glucose', 'céréales', 'céréale', 'cereal', 'cereals', 'grain', 'grains', 'getreide', 'cereali', 'cereales', 'cereais', 'zboża', 'žitarice', 'patate', 'patatas', 'batata', 'ziemniaki', 'krumpir', 'granen', 'korn', 'riz', 'rice', 'reis', 'riso', 'arroz', 'rijst', 'maïs', 'corn', 'maize', 'mais', 'blé', 'wheat', 'weizen', 'orge', 'barley', 'avoine', 'oats', 'oat', 'hafer', 'seigle', 'épeautre', 'sorgho', 'millet', 'quinoa', 'sarrasin', 'gluten', 'soja', 'soy', 'soya', 'pois', 'pea', 'peas', 'erbsen', 'lentilles', 'lentils', 'féverole', 'lupin', 'pomme de terre', 'pommes de terre', 'potato', 'potatoes', 'kartoffel', 'kartoffeln', 'patate douce', 'patates douces', 'sweet potato', 'manioc', 'tapioca', 'amidon', 'starch', 'stärke', 'fécule', 'farine', 'flour', 'légume', 'légumes', 'vegetables', 'gemüse', 'verdure', 'carotte', 'carottes', 'carrot', 'potiron', 'courge', 'betterave', 'fruit', 'fruits', 'pomme', 'pommes', 'apple', 'banane', 'arachide', 'cacahuète', 'cacahouète', 'noix de coco', 'sucre', 'sucres', 'sugar', 'zucker', 'mélasse', 'miel', 'glycérine', 'glycérol', 'glycerine', 'glycerin', 'huile', 'huiles', 'graisse', 'graisses', 'oil', 'oils', 'fat', 'fats', 'fette', 'lait', 'laits', 'laitiers', 'laiterie', 'milk', 'milch', 'dairy', 'yaourt', 'yogurt', 'fromage', 'cheese', 'käse', 'crème', 'oeuf', 'oeufs', 'egg', 'eggs', 'sous-produits', 'by-products', 'derivatives', 'nebenerzeugnisse', 'nebenprodukte', 'sottoprodotti', 'subproductos', 'bijproducten', 'levure', 'levures', 'yeast', 'eau', 'water', 'wasser', 'bouillon', 'broth', 'gélatine', 'collagène', 'cellulose', 'minéraux', 'substances minérales', 'minerals', 'sel', 'salt', 'protéines', 'protéine', 'protein', 'proteins', 'malt', 'herbe', 'herbes', 'herbe à chat', 'cataire', 'plantes', 'algues', 'son', 'pain', 'biscuit', 'fibres'],
  firstIngredientSource: {
    carnivore: 'macdonald1984', 'carnivore-omnivore': 'reg767', herbivore: 'lapinNutrition',
  },
  // 31/12 : source propre à l'espèce quand nous en avons une (avant : livre sur le lapin pour le cheval, article sur le chat pour le furet)
  firstIngredientSourceParEspece: { cheval: 'nrc2007', cobaye: 'keeble2023', furet: 'furet' },
  sucreSourceParEspece: { cheval: 'nrc2007' },
  // Espèces sur lesquelles porte chaque source de nutrition. Une source empruntée à une autre espèce est dite comme telle sur la fiche.
  especesDesReperes: { glucides2024: ['chien', 'chat'], sodium2008: ['chien', 'chat'], macdonald1984: ['chat'], lapinNutrition: ['lapin'], koutsos2001: ['oiseau'], nrc2007: ['cheval'], keeble2023: ['cobaye'], furet: ['furet'] },
  vagueIngredients: ['viandes et sous-produits animaux', 'sous-produits animaux', 'sous-produits d\'origine animale', 'sous-produits d\'origine végétale', 'céréales', 'extraits de protéines végétales', 'substances minérales', 'légumes', 'poissons et sous-produits de poissons', 'huiles et graisses', 'produits de boulangerie', 'sucres', 'meat and animal derivatives', 'animal derivatives', 'cereals', 'vegetable protein extracts', 'derivatives of vegetable origin',
    // Mêmes catégories d'étiquetage (règlement (CE) n° 767/2009) en anglais, allemand, néerlandais, italien et espagnol
    'meat and animal by-products', 'fleisch und tierische nebenerzeugnisse', 'fleisch und tierische nebenprodukte', 'vlees en dierlijke bijproducten', 'carni e derivati', 'carnes y subproductos animales',
    'vegetable by-products', 'pflanzliche nebenerzeugnisse', 'pflanzliche nebenprodukte', 'plantaardige bijproducten', 'bijproducten van plantaardige oorsprong', 'sottoprodotti di origine vegetale', 'subproductos de origen vegetal',
    'getreide', 'granen', 'cereali',
    'pflanzliche eiweißextrakte', 'plantaardige eiwitextracten', 'estratti di proteine vegetali', 'extractos de proteínas vegetales',
    'minerals', 'mineralstoffe', 'mineralen', 'sostanze minerali', 'sustancias minerales',
    'vegetables', 'gemüse', 'groenten', 'verduras',
    'fish and fish derivatives', 'fisch und fischnebenerzeugnisse', 'vis en visbijproducten', 'pesci e sottoprodotti dei pesci', 'pescados y subproductos de pescado',
    'carne y derivados cárnicos', 'pescado y derivados de pescado',
    'fette und öle', 'pflanzliche eiweissextrakte', 'derivados vegetales', 'derivati vegetali', 'subproductos vegetales', 'extractos de proteína vegetal', 'extractos de proteínas vegetales', 'maso a výrobky živočišného původu', 'vedlejší výrobky rostlinného původu', 'oleje a tuky', 'bílkovinné extrakty rostlinného původu', 'mléko a výrobky mléčného původu',
    'oils and fats', 'öle und fette', 'oliën en vetten', 'oli e grassi', 'aceites y grasas',
    'sugars', 'suikers', 'zuccheri', 'azúcares',
    // 27/12 soir : autres façons d'écrire ces catégories en norvégien, danois et suédois
    'kjøtt og animaliske biprodukter', 'fisk og fiskbiprodukter', 'fisk och fiskbiprodukter', 'fisk og fiskeprodukter', 'mjölk och mejeriprodukter', 'melk og melkebiprodukter', 'melk & melkebiprodukter', 'melk og meieriprodukter', 'melke- og meieriprodukter', 'melke - og meieriprodukter', 'mælk og mælkeprodukter', 'ägg och äggprodukter', 'egg og eggprodukter', 'æg og ægprodukter', 'oljor och fetter', 'oljer och fetter', 'oljer og fett', 'olier og fedtstoffer', 'olier og fettstoffer', 'vegetabilsk proteinekstrakter', 'vegetabilske proteinekstrakter', 'vegetabisk proteinekstrakt', 'vegetabiliskt proteinekstrakt', 'vegetabiliske biprodukter', 'mineraler',
    // 29/12 soir : croate (autres façons d'écrire), anglais d'Afrique du Sud, bulgare
    'meso i mesne prerađevine', 'meso i mesne preradevine', 'nusproizvodi biljnog podrijetla', 'nusproizvodi biljnog porijekla', 'proizvodi biljnog podrijetla', 'proizvodi biljnog porijekla', 'fats and oils', 'meso i proizvodi životinjskog porijekla', 'meso i proizvodi životinjskog podrijetla', 'derivati biljnog porijekla', 'derivati biljnog podrijetla', 'месо и животински продукти', 'зърнени култури', 'минерали', 'продукти с растителен произход', 'различни захари',
    // 26/12 : norvégien, danois, suédois, polonais, portugais, croate
    'cukry', 'ulja i masti', 'fisk og fiskprodukter', 'fisk og fiskebiprodukter', 'olje og fett', 'vegetabilske proteinekstrakt', 'vegetabiliskt proteinextrakt', 'kjøtt og animalske biprodukter', 'kød og animalske biprodukter', 'kött och animaliska biprodukter', 'mięso i produkty pochodzenia zwierzęcego', 'carne e subprodutos de origem animal', 'carne e subprodutos animais', 'meso i prerađevine životinjskog podrijetla', 'meso i preradevine zivotinjskog podrijetla', 'vegetabilske biprodukter', 'biprodukter av vegetabilsk opprinnelse', 'vegetabiliska biprodukter', 'produkty pochodzenia roślinnego', 'produkty uboczne pochodzenia roślinnego', 'subprodutos de origem vegetal', 'prerađevine biljnog podrijetla', 'preradevine biljnog podrijetla', 'vegetabilsk proteinekstrakt', 'vegetabilske proteinekstrakter', 'roślinne ekstrakty białkowe', 'ekstrakty białka roślinnego', 'extractos de proteinas vegetais', 'extratos de proteínas vegetais', 'fisk og fiskeprodukter', 'fisk og biprodukter av fisk', 'ryby i produkty rybne', 'peixe e subprodutos de peixe', 'oljer og fett', 'oljer & fett', 'oljer og fettstoffer', 'oleje i tłuszcze', 'óleos e gorduras', 'melk og melkeprodukter', 'mleko i produkty mleczne', 'leite e produtos lácteos', 'mineraler', 'minerały', 'substâncias minerais', 'substancias minerais', 'zboża', 'cereais', 'žitarice', 'grønnsaker', 'warzywa', 'povrće', 'legumes e hortaliças'],

  // Caramel cité comme colorant (« colorant : caramel », « Colour (Caramel) », « caramel E150a ») : retiré avant la recherche des sucres ajoutés.
  // C'est un additif colorant autorisé (règlement (CE) n° 1831/2003), pas du sucre ajouté à la recette (29/12/2026). Motif dans ingredients.js.
  caramelColorant: caramelColorant.source,
  addedSugars: ['sucre', 'sucres', 'socker', 'sukker', 'cukry', 'cukier', 'açúcar', 'açúcares', 'šećer', 'šećeri', 'zucker', 'azúcar', 'zucchero', 'glucose', 'sirop', 'caramel', 'mélasse', 'dextrose', 'fructose', 'saccharose', 'sucrose', 'miel', 'sugar', 'molasses', 'honey', 'syrup', 'suiker', 'suikers', 'zuccheri', 'azúcares',
    // 29/12 soir : mêmes mots que l'entrée « Sucre » du glossaire (avant, « glukozni sirup » était nommé « Sucre » dans la liste mais la fiche disait « Pas de sucre ajouté »)
    'sirup', 'glukosesirup', 'glucosesirup', 'honing', 'dekstrose', 'druesukker', 'xylose'],
  // Traduction à l'affichage des mots anglais reconnus
  // Huiles essentielles en latin ou en anglais, affichées en français (lues seulement quand le texte contient « oil »)
  huilesEssentiellesFr: HE_INCI_FR,
  // Catégorie écrite en un seul mot court, traduite seulement quand elle forme toute la ligne (« Korn » : céréales en norvégien, danois et allemand)
  // 29/12 : « Oils », « Öle », « aceites » seuls : comme « huiles » seul en français, la catégorie « huiles et graisses » (on ne sait pas lesquelles)
  displayFrMotSeul: { oils: 'huiles', oil: 'huile', ole: 'huiles', ol: 'huile', olien: 'huiles', aceites: 'huiles', oleos: 'huiles', zucker: 'sucres', korn: 'céréales', spannmal: 'céréales', gronsaker: 'légumes', 'grønnsaker': 'légumes', 'grøntsager': 'légumes', ortkryddor: 'herbes', urter: 'herbes', orter: 'herbes' },
  // Nom français ajouté au titre d'un point de vigilance quand l'étiquette est dans une autre langue (« Løk (oignon) »).
  // Le texte garde le mot lu sur l'étiquette. Relecture du 29/12/2026.
  substancesFr: {
    'løk': 'oignon', 'lök': 'oignon', 'løg': 'oignon', 'tørket løk': 'oignon séché', 'hvitløk': 'ail', 'vitlök': 'ail', 'hvidløg': 'ail',
    onion: 'oignon', garlic: 'ail', leek: 'poireau', chives: 'ciboulette', chive: 'ciboulette', shallot: 'échalote', shallots: 'échalotes', scallion: 'oignon vert', scallions: 'oignons verts',
    knoblauch: 'ail', zwiebel: 'oignon', zwiebeln: 'oignons', lauch: 'poireau', schnittlauch: 'ciboulette', schalotte: 'échalote', schalotten: 'échalotes',
    knoflook: 'ail', bieslook: 'ciboulette', sjalot: 'échalote', sjalotten: 'échalotes', aglio: 'ail', cipolla: 'oignon', 'erba cipollina': 'ciboulette', scalogno: 'échalote', porro: 'poireau',
    ajo: 'ail', cebolla: 'oignon', puerro: 'poireau', cebollino: 'ciboulette', chalota: 'échalote', alho: 'ail', cebola: 'oignon', czosnek: 'ail', cebula: 'oignon', 'česnek': 'ail', cibule: 'oignon',
    grape: 'raisin', grapes: 'raisin', weintraube: 'raisin', weintrauben: 'raisin', rosine: 'raisin sec', rosinen: 'raisins secs', uvetta: 'raisin sec', pasas: 'raisins secs', rozijnen: 'raisins secs', druiven: 'raisin',
    rosiner: 'raisins secs', russin: 'raisins secs', druer: 'raisin', vindruer: 'raisin', vindruvor: 'raisin',
  },
  // 31/12 : le chocolat écrit dans une autre langue est nommé en français (évite « Chocolat, chocolate » dans un titre). Réservé aux noms des alertes : la lecture de la composition garde le mot d'origine (« cocoa butter » reste écarté comme beurre de cacao)
  displayFrSubstances: { chocolate: 'chocolat', schokolade: 'chocolat', cioccolato: 'chocolat', chocolade: 'chocolat', czekolada: 'chocolat', 'čokoláda': 'chocolat', 'čokolada': 'chocolat', sjokolade: 'chocolat', chokolade: 'chocolat', choklad: 'chocolat', cocoa: 'cacao', kakao: 'cacao', cacau: 'cacao' },
  displayFr: {
    'poultry': 'volaille',
    // 29/12 soir : mots de sucre lus dans d'autres langues
    sirup: 'sirop', glukosesirup: 'sirop de glucose', glucosesirup: 'sirop de glucose', honing: 'miel', dekstrose: 'dextrose', druesukker: 'dextrose',
    // 27/12 soir : autres façons d'écrire ces catégories en norvégien, danois et suédois
    'kjøtt og animaliske biprodukter': 'viandes et sous-produits animaux', 'fisk og fiskbiprodukter': 'poissons et sous-produits de poissons', 'fisk och fiskbiprodukter': 'poissons et sous-produits de poissons', 'fisk og fiskeprodukter': 'poissons et sous-produits de poissons', 'mjölk och mejeriprodukter': 'lait et produits laitiers', 'melk og melkebiprodukter': 'lait et sous-produits du lait', 'melk & melkebiprodukter': 'lait et sous-produits du lait', 'melk og meieriprodukter': 'lait et produits laitiers', 'melke- og meieriprodukter': 'lait et produits laitiers', 'melke - og meieriprodukter': 'lait et produits laitiers', 'mælk og mælkeprodukter': 'lait et produits laitiers', 'ägg och äggprodukter': 'œufs et produits d\'œufs', 'egg og eggprodukter': 'œufs et produits d\'œufs', 'æg og ægprodukter': 'œufs et produits d\'œufs', 'oljor och fetter': 'huiles et graisses', 'oljer och fetter': 'huiles et graisses', 'oljer og fett': 'huiles et graisses', 'olier og fedtstoffer': 'huiles et graisses', 'olier og fettstoffer': 'huiles et graisses', 'vegetabilsk proteinekstrakter': 'extraits de protéines végétales', 'vegetabilske proteinekstrakter': 'extraits de protéines végétales', 'vegetabisk proteinekstrakt': 'extraits de protéines végétales', 'vegetabiliskt proteinekstrakt': 'extraits de protéines végétales', 'vegetabiliske biprodukter': 'sous-produits d\'origine végétale', 'mineraler': 'substances minérales',
    // 29/12 soir : croate (autres façons d'écrire), anglais d'Afrique du Sud, bulgare
    'meso i mesne prerađevine': 'viandes et sous-produits animaux', 'meso i mesne preradevine': 'viandes et sous-produits animaux', 'nusproizvodi biljnog podrijetla': 'sous-produits d\'origine végétale', 'nusproizvodi biljnog porijekla': 'sous-produits d\'origine végétale', 'proizvodi biljnog podrijetla': 'sous-produits d\'origine végétale', 'proizvodi biljnog porijekla': 'sous-produits d\'origine végétale', 'fats and oils': 'huiles et graisses', 'meso i proizvodi životinjskog porijekla': 'viandes et sous-produits animaux', 'meso i proizvodi životinjskog podrijetla': 'viandes et sous-produits animaux', 'derivati biljnog porijekla': 'sous-produits d\'origine végétale', 'derivati biljnog podrijetla': 'sous-produits d\'origine végétale', 'месо и животински продукти': 'viandes et sous-produits animaux', 'зърнени култури': 'céréales', 'минерали': 'substances minérales', 'продукти с растителен произход': 'sous-produits d\'origine végétale', 'различни захари': 'sucres',
    // 26/12 : mêmes catégories d'étiquetage en norvégien, danois, suédois, polonais, portugais et croate
    'cukry': 'sucres', 'ulja i masti': 'huiles et graisses', 'fisk og fiskprodukter': 'poissons et sous-produits de poissons', 'fisk og fiskebiprodukter': 'poissons et sous-produits de poissons', 'olje og fett': 'huiles et graisses', 'vegetabilske proteinekstrakt': 'extraits de protéines végétales', 'vegetabiliskt proteinextrakt': 'extraits de protéines végétales', 'kjøtt og animalske biprodukter': 'viandes et sous-produits animaux', 'kød og animalske biprodukter': 'viandes et sous-produits animaux', 'kött och animaliska biprodukter': 'viandes et sous-produits animaux', 'mięso i produkty pochodzenia zwierzęcego': 'viandes et sous-produits animaux', 'carne e subprodutos de origem animal': 'viandes et sous-produits animaux', 'carne e subprodutos animais': 'viandes et sous-produits animaux', 'meso i prerađevine životinjskog podrijetla': 'viandes et sous-produits animaux', 'meso i preradevine zivotinjskog podrijetla': 'viandes et sous-produits animaux', 'vegetabilske biprodukter': 'sous-produits d\'origine végétale', 'biprodukter av vegetabilsk opprinnelse': 'sous-produits d\'origine végétale', 'vegetabiliska biprodukter': 'sous-produits d\'origine végétale', 'produkty pochodzenia roślinnego': 'sous-produits d\'origine végétale', 'produkty uboczne pochodzenia roślinnego': 'sous-produits d\'origine végétale', 'subprodutos de origem vegetal': 'sous-produits d\'origine végétale', 'prerađevine biljnog podrijetla': 'sous-produits d\'origine végétale', 'preradevine biljnog podrijetla': 'sous-produits d\'origine végétale', 'vegetabilsk proteinekstrakt': 'extraits de protéines végétales', 'vegetabilske proteinekstrakter': 'extraits de protéines végétales', 'roślinne ekstrakty białkowe': 'extraits de protéines végétales', 'ekstrakty białka roślinnego': 'extraits de protéines végétales', 'extractos de proteinas vegetais': 'extraits de protéines végétales', 'extratos de proteínas vegetais': 'extraits de protéines végétales', 'fisk og fiskeprodukter': 'poissons et sous-produits de poissons', 'fisk og biprodukter av fisk': 'poissons et sous-produits de poissons', 'ryby i produkty rybne': 'poissons et sous-produits de poissons', 'peixe e subprodutos de peixe': 'poissons et sous-produits de poissons', 'oljer og fett': 'huiles et graisses', 'oljer & fett': 'huiles et graisses', 'oljer og fettstoffer': 'huiles et graisses', 'oleje i tłuszcze': 'huiles et graisses', 'óleos e gorduras': 'huiles et graisses', 'melk og melkeprodukter': 'lait et produits laitiers', 'mleko i produkty mleczne': 'lait et produits laitiers', 'leite e produtos lácteos': 'lait et produits laitiers', 'mineraler': 'substances minérales', 'minerały': 'substances minérales', 'substâncias minerais': 'substances minérales', 'substancias minerais': 'substances minérales', 'zboża': 'céréales', 'cereais': 'céréales', 'žitarice': 'céréales', 'grønnsaker': 'légumes', 'warzywa': 'légumes', 'povrće': 'légumes', 'legumes e hortaliças': 'légumes',
    'meat and animal by-products': 'viandes et sous-produits animaux', 'fleisch und tierische nebenerzeugnisse': 'viandes et sous-produits animaux', 'fleisch und tierische nebenprodukte': 'viandes et sous-produits animaux', 'vlees en dierlijke bijproducten': 'viandes et sous-produits animaux', 'carni e derivati': 'viandes et sous-produits animaux', 'carnes y subproductos animales': 'viandes et sous-produits animaux',
    'vegetable by-products': 'sous-produits d\'origine végétale', 'pflanzliche nebenerzeugnisse': 'sous-produits d\'origine végétale', 'pflanzliche nebenprodukte': 'sous-produits d\'origine végétale', 'plantaardige bijproducten': 'sous-produits d\'origine végétale', 'bijproducten van plantaardige oorsprong': 'sous-produits d\'origine végétale', 'producten van plantaardige oorsprong': 'sous-produits d\'origine végétale', 'sottoprodotti di origine vegetale': 'sous-produits d\'origine végétale', 'subproductos de origen vegetal': 'sous-produits d\'origine végétale',
    'getreide': 'céréales', 'granen': 'céréales', 'cereali': 'céréales',
    'pflanzliche eiweißextrakte': 'extraits de protéines végétales', 'plantaardige eiwitextracten': 'extraits de protéines végétales', 'estratti di proteine vegetali': 'extraits de protéines végétales', 'extractos de proteínas vegetales': 'extraits de protéines végétales',
    'minerals': 'substances minérales', 'mineralstoffe': 'substances minérales', 'mineralen': 'substances minérales', 'sostanze minerali': 'substances minérales', 'sustancias minerales': 'substances minérales',
    'vegetables': 'légumes', 'gemüse': 'légumes', 'groenten': 'légumes', 'verduras': 'légumes',
    'fish and fish derivatives': 'poissons et sous-produits de poissons', 'fisch und fischnebenerzeugnisse': 'poissons et sous-produits de poissons', 'vis en visbijproducten': 'poissons et sous-produits de poissons', 'pesci e sottoprodotti dei pesci': 'poissons et sous-produits de poissons', 'pescados y subproductos de pescado': 'poissons et sous-produits de poissons',
    goudron: 'du goudron', 'huile de cade': 'de l\'huile de cade (un goudron de bois)',
    // 26/12 : ordre inversé en allemand, « ss » pour « ß », espagnol et tchèque
    'carne y derivados cárnicos': 'viandes et sous-produits animaux', 'pescado y derivados de pescado': 'poissons et sous-produits de poissons',
    'fette und öle': 'huiles et graisses', 'pflanzliche eiweissextrakte': 'extraits de protéines végétales', 'derivados vegetales': 'sous-produits d\'origine végétale', 'derivati vegetali': 'sous-produits d\'origine végétale', 'subproductos vegetales': 'sous-produits d\'origine végétale', 'extractos de proteína vegetal': 'extraits de protéines végétales', 'maso a výrobky živočišného původu': 'viandes et sous-produits animaux', 'vedlejší výrobky rostlinného původu': 'sous-produits d\'origine végétale', 'oleje a tuky': 'huiles et graisses', 'bílkovinné extrakty rostlinného původu': 'extraits de protéines végétales', 'mléko a výrobky mléčného původu': 'lait et produits laitiers', 'mléko a výroby mléčného původu': 'lait et produits laitiers', zelenina: 'légumes',
    glukosesirup: 'sirop de glucose', blaubeeren: 'myrtilles', 'rote beete': 'betterave rouge', 'borretschöl': 'huile de bourrache', flohsamenschalen: 'téguments de psyllium', rosehip: 'cynorrhodon', 'sea buckthorn': 'argousier',
    'oils and fats': 'huiles et graisses', 'öle und fette': 'huiles et graisses', 'oliën en vetten': 'huiles et graisses', 'oli e grassi': 'huiles et graisses', 'aceites y grasas': 'huiles et graisses',
    'melk en melkbijproducten': 'lait et sous-produits du lait', 'latte e derivati': 'lait et produits laitiers', 'latte e prodotti derivati dal latte': 'lait et produits laitiers', 'latte e prodotti lattiero-caseari': 'lait et produits laitiers', 'leche y productos lácteos': 'lait et produits laitiers', 'leche y derivados lácteos': 'lait et produits laitiers', 'leche y derivados': 'lait et produits laitiers', 'melk en melkproducten': 'lait et produits laitiers', 'eieren en eiproducten': 'œufs et produits d\'œufs', 'extracten van plantaardige eiwitten': 'extraits de protéines végétales',
    'sugars': 'sucres', 'suikers': 'sucres', 'zuccheri': 'sucres', 'azúcares': 'sucres',
    natriumchlorid: 'chlorure de sodium', salz: 'sel', zout: 'sel', suiker: 'sucre', zucker: 'sucre', socker: 'sucre', zucchero: 'sucre', 'azúcar': 'sucre',
    sugar: 'sucre', sucrose: 'saccharose', molasses: 'mélasse', honey: 'miel', syrup: 'sirop', salt: 'sel', 'sodium chloride': 'chlorure de sodium', clay: 'argile', wood: 'bois', paper: 'papier', corn: 'maïs', silica: 'silice', hemp: 'chanvre', rubber: 'caoutchouc', cotton: 'coton', 'stainless steel': 'acier inoxydable', cereals: 'céréales', 'meat and animal derivatives': 'viandes et sous-produits animaux', 'animal derivatives': 'sous-produits animaux', 'vegetable protein extracts': 'extraits de protéines végétales', 'derivatives of vegetable origin': 'sous-produits d\'origine végétale', fragrance: 'parfum', scented: 'parfumée', pine: 'pin', cedar: 'cèdre', aspen: 'tremble', beech: 'hêtre', poplar: 'peuplier', birch: 'bouleau', spruce: 'épicéa', sawdust: 'sciure', shavings: 'copeaux' },
  saltWords: ['sel', 'chlorure de sodium', 'salt', 'sodium chloride', 'salz', 'zout', 'natriumchlorid', 'cloruro di sodio', 'clorure de sodium', 'cloruro de sodio'],

  // Friandises : sucres, sel, graisses (35 points)
  treats: {
    sugarPenalty: 10,
    // Sel : affiché sans effet sur la note (aucune source ne montre un problème chez l'animal en bonne santé)
    source: { sugar: 'glucides2024', salt: 'sodium2008' },
  },

  // Règles par régime / espèce (pénalités sur la composition, en points)
  // Les sources sur les oiseaux ne portent que sur les perroquets et les perruches
  psittacides: ['perroquet', 'perroquets', 'perruche', 'perruches', 'psittacidés', 'cacatoès', 'calopsitte', 'calopsittes', 'inséparable', 'inséparables', 'conure', 'conures', 'gris du gabon', 'parrot', 'parrots', 'parakeet', 'budgie', 'cockatiel'],
  speciesRules: [
    // Mélange de type muesli (24/12, méthode 2.25) : « flocons de pois » ou « huile de tournesol » ne suffisent plus,
    // ce sont aussi des ingrédients de granulés. Chinchilla retiré : aucune source trouvée pour lui.
    { id: 'seedMixHerbivore', species: ['lapin'], words: MOTS_MUESLI, ignorer: TOURNESOL_TRANSFORME, composants: COMPOSANTS_MELANGE, penalty: 12, capNutrition: true, source: 'prebble2014', text: 'Mélange de type muesli : le lapin trie et laisse une partie des ingrédients, son repas n\'est alors plus équilibré.' },
    { id: 'seedMixCobaye', species: ['cobaye'], words: MOTS_MUESLI, ignorer: TOURNESOL_TRANSFORME, composants: COMPOSANTS_MELANGE, penalty: 12, capNutrition: true, source: 'keeble2023', text: 'Mélange de type muesli : des vétérinaires le déconseillent pour le cobaye, qui peut trier et ne manger que ce qu\'il préfère. Ce tri a été mesuré chez le lapin, pas encore chez le cobaye.' },
    { id: 'seedMixBird', species: ['oiseau'], psittacides: true, words: ['mélange de graines', 'graines de tournesol', 'tournesol', 'arachide', 'cacahuète', 'cacahouète'], ignorer: TOURNESOL_TRANSFORME, unless: ['extrudé', 'extrude', 'granulés complets', 'pellets', 'monocomposant'], penalty: 15, capNutrition: true, source: 'merckPerroquets', text: 'Mélange de graines : donné seul, il ne couvre pas tous les besoins des perroquets et perruches (vitamine A, calcium, protéines).' },
    { id: 'vitaminC', species: ['cobaye'], requireAny: ['vitamine c', 'acide ascorbique', 'ascorbyl', 'e300', 'e301', 'e304', '3a300', '3a312'], penalty: 12, capNutrition: true, source: 'nrc1995', text: 'Vitamine C non déclarée : le cobaye ne la synthétise pas et doit la trouver dans sa ration' },
    { id: 'taurine', species: ['chat'], completeOnly: true, requireAny: ['taurine'], penalty: 0, source: 'fediaf', text: 'Taurine ajoutée non mentionnée. Elle est indispensable au chat. Elle peut aussi venir des viandes et poissons de la recette (sans effet sur la note).' },
    { id: 'ferretPlant', species: ['furet'], firstWords: ['maïs', 'blé', 'riz', 'céréales', 'pois', 'pomme de terre', 'corn', 'wheat', 'rice'], penalty: 12, source: 'furet', text: 'Premier ingrédient végétal pour un carnivore strict' },
  ],

  // Additifs : classes de prudence (jamais « toxique » pour un additif autorisé)
  additives: {
    // La fiche ne dit rien des substances ajoutées : on ne peut pas dire « Excellent » (sauf produit fait d'un seul ingrédient à 100 %)
    plafondInconnu: 74,
    // Évaluations de l'EFSA pour les animaux (groupe FEEDAP), pas pour l'alimentation humaine.
    classes: {
      nonetabli: { label: 'l\'agence européenne (EFSA) n\'a pas pu dire s\'il est sûr pour les animaux de compagnie, faute d\'études', penalty: 6 },
      espece: { label: 'à limiter pour cet animal', penalty: 6 },
      evalue: { label: 'jugé sûr par l\'EFSA pour le chien et le chat aux doses évaluées', penalty: 0 },
      neutre: { label: 'sans réserve connue', penalty: 0 },
    },
    // `especes` : l'évaluation ne vaut que pour ces espèces
    list: {
      e321: { name: 'BHT', classe: 'nonetabli', source: 'efsaBhtAnimaux' },
      // Deux avis : 2022 (E407, pas de conclusion faute de données), 2023 (semi-raffiné, doses sûres établies) → information, sans pénalité
      e407: { name: 'Carraghénanes', classe: 'evalue', especes: ['chien', 'chat'], source: 'efsaCarraghenanesAnimaux', texte: { chien: 'l\'EFSA n\'a pas pu conclure en 2022, faute de données, puis a établi en 2023 une dose sûre pour une forme voisine (6 000 mg/kg d\'aliment humide)', chat: 'l\'EFSA n\'a pas pu conclure en 2022, faute de données, puis a établi en 2023 une dose sûre pour une forme voisine (750 mg/kg d\'aliment humide)' }, sources: { chien: 'efsaCarraghenane2023', chat: 'efsaCarraghenane2023' } },
      e210: { name: 'Acide benzoïque', classe: 'espece', especes: ['chat'], source: 'benzoateChat' },
      e211: { name: 'Benzoate de sodium', classe: 'espece', especes: ['chat'], source: 'benzoateChat' },
      e320: { name: 'BHA', classe: 'evalue', especes: ['chien', 'chat'], source: 'efsaBhaAnimaux', texte: { chien: 'jugé sûr par l\'EFSA jusqu\'à 150 mg/kg d\'aliment', chat: 'jugé sûr par l\'EFSA jusqu\'à 150 mg/kg d\'aliment (avis de 2021)' }, sources: { chat: 'efsaBhaChat' } },
      e102: { name: 'Tartrazine', classe: 'evalue', especes: ['chien', 'chat'], source: 'efsaTartrazine' },
      e110: { name: 'Jaune orangé S', classe: 'evalue', especes: ['chien', 'chat'], source: 'efsaE110' },
      e124: { name: 'Ponceau 4R', classe: 'evalue', especes: ['chien', 'chat'], source: 'efsaE124' },
      e129: { name: 'Rouge allura AC', classe: 'evalue', especes: ['chien', 'chat'], source: 'efsaE129' },
      e200: { name: 'Acide sorbique', classe: 'evalue', especes: ['chien', 'chat'], source: 'efsaSorbate' },
      e202: { name: 'Sorbate de potassium', classe: 'evalue', especes: ['chien', 'chat'], source: 'efsaSorbate' },
    },
    // Additifs dont l'autorisation est refusée dans l'UE en alimentation animale → score plafonné (caps.banned)
    bannedEU: {
      e324: { name: 'Éthoxyquine', source: 'ethoxyquine' },
      e171: { name: 'Dioxyde de titane', source: 'tio2Animaux' },
    },
    // Ces refus visent l'alimentation des animaux : ils ne s'appliquent ni aux soins (le dioxyde de titane est permis dans un shampoing),
    // ni aux litières, ni aux accessoires (27/12)
    bannedEUFamilies: ['alimentation', 'friandises'],
    textAliases: {
      'bha': 'e320', 'bht': 'e321', 'éthoxyquine': 'e324', 'ethoxyquine': 'e324', 'ethoxyquin': 'e324',
      'dioxyde de titane': 'e171', 'titanium dioxide': 'e171', 'titandioxid': 'e171', 'biossido di titanio': 'e171', 'dióxido de titanio': 'e171', 'propylène glycol': 'e1520', 'propylene glycol': 'e1520', 'propilenglicol': 'e1520', 'propilenoglicol': 'e1520', 'propylenglykol': 'e1520', 'propyleenglycol': 'e1520', 'glicole propilenico': 'e1520', 'glicol propilenico': 'e1520', 'glikol propylenowy': 'e1520', 'sorbate de potassium': 'e202',
      'carraghénane': 'e407', 'carraghénanes': 'e407', 'carrageenan': 'e407', 'glutamate monosodique': 'e621', 'tartrazine': 'e102',
    },
  },

  // Substances toxiques par espèce : alerte factuelle + score plafonné (caps.toxic)
  toxics: {
    chat: [
      { words: ['perméthrine', 'permethrin'], label: 'de la perméthrine', source: 'permethrineChat' },
      { words: ARBRE_THE, label: 'de l\'huile essentielle d\'arbre à thé', text: 'Contient de l\'huile essentielle d\'arbre à thé, signalée comme toxique pour {article} par {source}. Les cas publiés concernent l\'huile concentrée. Si l\'étiquette ne donne pas la dose, demandez à votre vétérinaire.', source: 'arbreATthe', capSoins: 'doseInconnue' },
      { words: ['paracétamol', 'acetaminophen'], label: 'du paracétamol', text: 'Contient du paracétamol, un médicament à ne jamais donner sans l\'avis d\'un vétérinaire ({source}).', source: 'avma' },
      { familles: ['alimentation', 'friandises'], additif: true, words: ['propylène glycol', 'propylene glycol', 'e1520', 'propilenglicol', 'propilenoglicol', 'propylenglykol', 'propyleenglycol', 'glicole propilenico', 'glicol propilenico', 'glikol propylenowy'] /* 26/12 : aussi en espagnol, portugais, allemand, néerlandais, italien, polonais */, label: 'du propylène glycol', text: 'Contient du propylène glycol : son usage est interdit dans les aliments pour chats aux États-Unis ({source}), en raison de ses effets sur les globules rouges du chat.', source: 'propyleneGlycolChat' },
      // La source ne nomme pas le chat : elle dit que beaucoup d'espèces sont sensibles. Plafond « dose inconnue » (49), pas 10.
      { words: CHOCOLAT, except: BEURRE_CACAO, sauf: 'le beurre de cacao', label: 'du chocolat ou du cacao (théobromine)', text: 'Contient du chocolat ou du cacao (lu sur l\'étiquette : {trouve}). Selon {source}, l\'intoxication touche surtout le chien, mais beaucoup d\'espèces y sont sensibles. La dose n\'est pas connue : demandez l\'avis de votre vétérinaire.', source: 'merckChocolat', cap: 'doseInconnue', court: 'Beaucoup d\'espèces y sont sensibles, dose inconnue pour le chat' },
      { words: ALLIUM, label: 'de l\'ail, de l\'oignon ou une plante proche', text: 'Contient de l\'ail, de l\'oignon ou une plante proche (lu sur l\'étiquette : {trouve}). Avalées, ces plantes sont signalées comme toxiques pour {article} par {source}.', source: 'allium' },
      // Liste du PDSA (huiles à éviter « en particulier » chez le chat)
      { words: ['huile essentielle d\'eucalyptus', 'huile essentielle de menthe', 'huile essentielle de menthe poivrée', 'huile essentielle de cannelle', 'huile essentielle de citron', 'huile essentielle d\'orange', 'huile essentielle de mandarine', 'huile essentielle de pamplemousse', 'huile essentielle de bergamote', 'huile essentielle de clou de girofle', 'huile essentielle de girofle', 'huile essentielle de lavande', 'huile essentielle de lavande vraie', 'huile essentielle de ylang ylang', 'huile essentielle de ylang-ylang', 'huile essentielle de gaulthérie', 'huile essentielle de pin', 'huile essentielle de pin sylvestre', 'huile essentielle de bouleau', 'huile essentielle d\'écorce de citron', ...HE_INCI_PDSA], label: 'une huile essentielle signalée comme toxique pour le chat', prefixePlusieurs: 'huile essentielle ', textPlusieurs: 'Contient des huiles essentielles {trouve}, signalées comme toxiques pour le chat par {source}. Cette association précise que le risque est faible quand il y en a très peu. Si la dose n\'est pas indiquée, demandez au fabricant ou à votre vétérinaire.', text: 'Contient de l\'{trouve}, signalée comme toxique pour le chat par {source}. Cette association précise que le risque est faible quand il y en a très peu. Si la dose n\'est pas indiquée, demandez au fabricant ou à votre vétérinaire.', source: 'pdsaHuiles', cap: 'doseInconnue' },
      { words: ['goudron', 'huile de cade', 'coal tar', 'sulfure de sélénium', 'selenium sulfide'], label: 'du goudron ou du sulfure de sélénium', text: 'Contient {trouve}, à ne pas utiliser chez le chat selon {source}.', source: 'carlotti2005' },
    ],
    chien: [
      { words: XYLITOL, additif: true, label: 'du xylitol', source: 'xylitolChien' },
      { words: CHOCOLAT, except: BEURRE_CACAO, sauf: 'le beurre de cacao', label: 'du chocolat ou du cacao (théobromine)', source: 'efsaTheobromine' },
      { words: RAISIN_FRUIT, except: RAISIN_SAUF, sauf: 'l\'extrait et les pépins, qui ne sont pas le fruit', label: 'du raisin', source: 'raisinChien' },
      { words: ALLIUM, label: 'de l\'ail, de l\'oignon ou une plante proche', text: 'Contient de l\'ail, de l\'oignon ou une plante proche (lu sur l\'étiquette : {trouve}). Avalées, ces plantes sont signalées comme toxiques pour {article} par {source}.', source: 'allium' },
      { words: ['noix de macadamia', 'macadamia'], label: 'de la noix de macadamia', source: 'macadamia' },
      { words: ARBRE_THE, label: 'de l\'huile essentielle d\'arbre à thé', text: 'Contient de l\'huile essentielle d\'arbre à thé, signalée comme toxique pour {article} par {source}. Les cas publiés concernent l\'huile concentrée. Si l\'étiquette ne donne pas la dose, demandez à votre vétérinaire.', source: 'arbreATthe', capSoins: 'doseInconnue' },
    ],
    lapin: [
      chocolatAutreEspece('lapin'),
      { words: ['avocat', 'avocado'], label: 'de l\'avocat', source: 'aspcaAliments' },
    ],
    cobaye: [
      chocolatAutreEspece('cobaye'),
      { words: ['avocat', 'avocado'], label: 'de l\'avocat', text: 'Contient de l\'avocat, signalé comme toxique pour les lapins, les chevaux et les oiseaux par {source}. Par prudence, évitez-le aussi pour cet animal.', source: 'aspcaAliments' },
    ],
    chinchilla: [chocolatAutreEspece('chinchilla')],
    rongeur: [
      chocolatAutreEspece('rongeur'),
      { words: ['avocat', 'avocado'], label: 'de l\'avocat', text: 'Contient de l\'avocat, signalé comme toxique pour les lapins, les chevaux et les oiseaux par {source}. Par prudence, évitez-le aussi pour cet animal.', source: 'aspcaAliments' },
    ],
    furet: [chocolatAutreEspece('furet')],
    oiseau: [
      { words: ['avocat', 'avocado'], label: 'de l\'avocat', source: 'aspcaAliments' },
      chocolatAutreEspece('oiseau'),
    ],
    poisson: [],
    reptile: [],
    cheval: [
      { words: ['avocat', 'avocado'], label: 'de l\'avocat', source: 'aspcaAliments' },
      { words: ['monensin', 'monensine', 'lasalocide', 'salinomycine', 'narasin'], label: 'un anticoccidien ionophore', source: 'ionophores' },
      chocolatAutreEspece('cheval'),
    ],
  },

  // Points de vigilance : information sourcée affichée sur la fiche, sans aucun effet sur le score
  // Compatibilité « à vérifier » propre à l'espèce de l'animal, sans effet sur le score
  verifEspece: {
    chat: { words: ['huile essentielle', 'huiles essentielles', 'essential oil', 'essential oils', ...HE_LANGUES, ...HE_INCI], source: 'pdsaHuiles', text: 'Contient une huile essentielle. La plupart sont toxiques pour le chat, selon {source} : demandez l\'avis de votre vétérinaire avant de l\'utiliser sur {name}.', plusieurs: 'Contient des huiles essentielles. La plupart sont toxiques pour le chat, selon {source} : demandez l\'avis de votre vétérinaire avant de l\'utiliser sur {name}.', autres: 'Contient aussi une autre huile essentielle, ou plusieurs. La plupart sont toxiques pour le chat, selon {source} : demandez l\'avis de votre vétérinaire avant de l\'utiliser sur {name}.' },
  },
  vigilance: {
    chat: [
      // Pas de cas publié chez le chat (merckRaisin) : information, pas de pénalité
      { words: RAISIN_FRUIT, except: RAISIN_SAUF, text: 'Contient du raisin. Chez le chien, il peut abîmer les reins. Chez le chat, {source} cite seulement des cas rapportés sans publication. Par prudence, demandez l\'avis de votre vétérinaire. Information sans effet sur le score.', source: 'merckRaisin' },
      // Le saule contient de la salicine, d'où l'on a tiré l'aspirine (vcaSaule). Pas de dose connue dans les produits : information, pas de pénalité
      { words: ['écorce de saule', 'ecorce de saule', 'saule blanc', 'salix alba', 'willow bark', 'weidenrinde'], text: 'Contient de l\'écorce de saule. C\'est d\'elle qu\'on a tiré l\'aspirine. Le chat est très sensible à l\'aspirine et aux substances de sa famille, selon {source}. La dose n\'est pas connue : demandez l\'avis de votre vétérinaire. Information sans effet sur le score.', source: 'vcaSalicylesChat' },
    ],
    chien: [
      // L'extrait n'est pas le fruit : les intoxications publiées concernent des raisins mangés entiers (raisinChien)
      { words: EXTRAITS_RAISIN, text: 'Contient un extrait de raisin (et non le fruit). Pour cet extrait utilisé comme arôme, l\'{source} n\'a pas pu établir de teneur sans risque pour le chien. Il est autorisé pour les autres espèces. Information sans effet sur le score.', source: 'extraitRaisin' },
    ],
  },

  // Soins et hygiène : ingrédients à risque (60 points)
  careRisks: [
    { words: ['méthylisothiazolinone', 'methylisothiazolinone', 'methylchloroisothiazolinone'], label: 'Conservateurs de la famille des isothiazolinones', penalty: 20, d: 'Connus pour donner des allergies de peau chez l\'humain.', source: 'isothiazolinones' },
    { words: ['formaldéhyde', 'formaldehyde', 'dmdm hydantoin', 'bronopol', 'quaternium-15', 'imidazolidinyl urea', 'diazolidinyl urea'], label: 'Formaldéhyde, ou produit qui en libère', penalty: 20, d: 'Substance classée à risque pour la santé humaine en Europe.', source: 'formaldehyde' },
    { words: ['parfum', 'fragrance', 'parfumé', 'linalool', 'limonene', 'citronellol', 'geraniol'], label: 'Parfum', penalty: 10, d: 'Chez l\'humain, les parfums peuvent donner des allergies de peau. Chez l\'animal, c\'est encore peu étudié. Les shampoings font partie des causes possibles d\'allergie.', source: 'dermatoUmn' },
    { words: ['sodium lauryl sulfate', 'laurylsulfate de sodium', 'laurylsulfate'], label: 'Laurylsulfate de sodium (produit lavant)', penalty: 8, d: 'Classé irritant pour la peau et les yeux chez l\'humain. Avalé, il peut déranger le ventre de l\'animal.', source: 'vcaSoins' },
    { words: ['propylparaben', 'butylparaben', 'isopropylparaben', 'isobutylparaben', 'phenylparaben', 'benzylparaben', 'pentylparaben'], label: 'Certains parabènes', penalty: 6, d: 'Conservateurs limités ou interdits dans les produits de beauté pour humains en Europe.', source: 'parabenes' },
    { animal: 'une huile essentielle', animaux: 'des huiles essentielles', words: ['huile essentielle', 'huiles essentielles', 'essential oil', ...HE_LANGUES, ...HE_INCI], label: 'Huile essentielle', penalty: 8, court: 'Certaines sont signalées comme toxiques pour les animaux', d: 'C\'est un extrait de plante très concentré. Certaines huiles essentielles sont signalées comme toxiques pour les animaux, surtout pour le chat.', source: 'pdsaHuiles' },
    { animal: 'de l\'oxyde de zinc', words: ['oxyde de zinc', 'zinc oxide'], label: 'Oxyde de zinc', penalty: 8, d: 'Si l\'animal se lèche et en avale, il peut avoir des troubles digestifs ou une anémie.', source: 'vcaSoins' },
  ],
  care: {
    speciesDeclared: 20, speciesMissing: 10,
    fullList: 20, partialList: 10, noList: 0, fullListMinItems: 3,
    // Termes qui regroupent plusieurs ingrédients sans les nommer : la composition n'est pas complète
    // Mélange de goudrons : aucune source ne permet de le noter
    nonNotables: ['goudron', 'huile de cade', 'coal tar'],
    vagues: ['base lavante', 'base lavante douce', 'base lactée', 'base lactée nettoyante', 'base aqueuse', 'base aqueuse nettoyante', 'agents conditionneurs', 'agents nettoyants', 'agents nettoyants doux', 'agents lavants', 'tensioactifs doux', 'excipient', 'excipients', 'conservateurs', 'émulsifiant d\'origine végétale', 'émulsifiants', 'actifs végétaux',
      // Les mêmes, sur les étiquettes en anglais (ex. « Cleansing Agents, Preservative, Emulsifiers ») : séance du 23/12/2026
      'cleansing agents', 'cleaning agents', 'conditioning agents', 'surfactants', 'mild surfactants', 'emulsifiers', 'preservative', 'preservatives'],
    source: { adaptation: 'codeConso', transparence: 'codeConso' },
    // Part minimale d'ingrédients dont la fonction et les risques connus peuvent être évalués ; en dessous, pas de note
    partEvaluableMin: 0.3,
    // Savon ou shampoing : la liste doit citer ce qui lave (savon, soude, potasse, tensioactif), sinon il manque un ingrédient
    lavant: { noms: ['savon', 'shampoing', 'shampooing', 'shampoo'], ids: ['s-savon', 's-soude', 's-tensio', 's-sls', 's-vague'], mots: ['saponification', 'saponifié', 'saponifiée', 'potasse', 'potassium hydroxide', 'sodium hydroxide', 'hydroxyde de sodium', 'hydroxyde de potassium', 'olivate', 'cocoate', 'sulfate', 'sulfonate', 'sulfosuccinate', 'sarcosinate', 'taurate', 'shikakai', 'shikakaï', 'saponaire', 'rhassoul', 'ghassoul', 'noix de lavage', 'bicarbonate'], sauf: ['sec', 'poudre', 'dry', 'support', 'porte-savon', 'boîte'] },
    ambiance: ['parfum d\'ambiance', 'spray d\'ambiance', 'brume d\'ambiance', 'diffuseur', 'diffuseurs', 'désodorisant', 'home fragrance', 'room spray'],
    sansAvis: ['s-fleurs'], // jamais « rien de gênant » : l'appli n'a aucune source pour en juger
    nonEvaluables: ['s-fleurs', 's-ail', 's-vague', 's-plante', 's-eau', 's-hydrolat', 's-miel', 's-arome'],
  },
  biocideWords: ['biocide', 'insecticide', 'tp18', 'tp19', 'répulsif', 'anti-puces', 'antiparasitaire externe'],
  biocideSource: 'biocides',

  // Litières
  litter: {
    // Désodorisant à ajouter à la litière : mêmes règles, mais pas une litière (02/01/2027)
    additifWords: ['désodorisant pour litière', 'désodorisant litière', 'déodorant pour litière', 'poudre désodorisante', 'perles désodorisantes', 'litter deodorizer', 'litter deodoriser', 'litter freshener', 'streudeo'],
    perfume: ['parfum', 'parfumée', 'lavande', 'senteur', 'odeur fraîche', 'fragrance', 'scented'],
    perfumePenalty: 20, perfumeSource: 'merckBronches',
    dustFree: ['sans poussière', 'dépoussiéré', '99 % sans poussière', '99% sans poussière', 'dust free', 'faible teneur en poussière', 'low dust'],
    dusty: ['bentonite', 'argile', 'silice', 'sépiolite', 'attapulgite', 'palygorskite', 'hormite', 'clay'], // attapulgite (palygorskite, « hormite ») : argile minérale, comme la sépiolite
    dustPenalty: 15, dustSource: 'asthmeFelin',
    clumping: ['agglomérante', 'agglomérant', 'clumping', 'bentonite'],
    clumpingSmallPenalty: 30, clumpingSource: 'litiereLapin',
    softwood: ['pin', 'cèdre', 'résineux', 'sapin', 'pine', 'cedar'],
    softwoodStems: ['resineux', 'conifere'],
    softwoodTreated: ['traité thermiquement', 'dépoussiéré et traité', 'heat treated', 'kiln dried', 'étuvé'],
    softwoodPenalty: 20, softwoodSource: 'resineux',
    // Bois sans essence nommée, ou essence sur laquelle notre source ne dit rien : pour un rongeur ou un lapin, jamais « Excellent » (séance du 24/12/2026)
    boisGenerique: ['bois', 'wood', 'sciure', 'sawdust', 'shavings'],
    boisNommes: ['hêtre', 'peuplier', 'tremble', 'bouleau', 'chêne', 'feuillus', 'aspen', 'beech', 'poplar', 'birch', 'hardwood'],
    boisNonEtudies: ['épicéa', 'mélèze', 'douglas', 'spruce', 'larch'],
    plafondEssence: 74,
    // Part de la composition donnée en dessous de laquelle la litière n'est ni « Rien à signaler » ni « Excellent » (méthode 2.59)
    partConnueMin: 95,
    smallAnimals: ['lapin', 'cobaye', 'chinchilla', 'rongeur', 'furet'],
    rodents: ['lapin', 'cobaye', 'chinchilla', 'rongeur'],
    materials: ['bentonite', 'silice', 'chanvre', 'lin', 'maïs', 'bois', 'papier', 'paille', 'tofu', 'blé', 'coco', 'argile', 'sépiolite', 'attapulgite', 'palygorskite', 'hormite', 'cellulose', 'pin', 'hemp', 'wood', 'paper', 'corn', 'silica', 'clay', 'hêtre', 'peuplier', 'tremble', 'bouleau', 'chêne', 'épicéa', 'mélèze', 'douglas', 'sapin', 'cèdre', 'aspen', 'beech', 'poplar', 'birch', 'spruce'],
    transparence: { declared: 20, missing: 5 },
  },

  // Jouets et accessoires
  toys: {
    // Accessoires dont la taille dépend de l'animal
    tailles: ['collier', 'colliers', 'harnais', 'muselière', 'muselières', 'manteau', 'pull', 'gilet', 'imperméable', 'bottines', 'chaussons', 'vêtement', 'bandana', 'bandanas', 'panier', 'coussin', 'couchage', 'lit', 'niche', 'cage', 'caisse', 'sac de transport'],
    // Jouets faits pour être mordus ou lancés : à surveiller avec un animal qui mâchonne
    aMacher: ['jouet', 'jouets', 'balle', 'balles', 'peluche', 'peluches', 'corde', 'cordes', 'anneau', 'mastication', 'frisbee', 'os'],
    badMaterials: [
      { words: ['pvc', 'vinyle', 'vinyl'], label: 'PVC', d: 'Le PVC souple peut contenir des phtalates', source: 'phtalates' },
      { words: ['phtalate', 'phtalates', 'phthalate', 'phthalates'], label: 'Phtalates', d: 'Plastifiants restreints par REACH', source: 'phtalates' },
      { words: ['bisphénol', 'bisphenol', 'bpa'], label: 'Bisphénol A', d: 'Substance extrêmement préoccupante selon l\'ECHA', source: 'bisphenol' },
    ],
    // Couture d'un collier ou d'une laisse : ce n'est pas un fil libre qu'un animal peut avaler
    physicalExcept: ['fil de couture', 'fils de couture', 'sewing thread'],
    // Matières dont on ne sait pas de quoi elles sont faites : impossible d'écrire « pas de PVC »
    flou: ['simili cuir', 'similicuir', 'simili', 'cuir synthétique', 'cuir vegan', 'faux cuir', 'imitation cuir', 'plastique', 'plastic', 'enduit', 'enduite'],
    materialsExcept: ['simili cuir', 'similicuir', 'cuir synthétique', 'cuir vegan', 'faux cuir', 'imitation cuir'],
    freeClaims: ['sans phtalate', 'sans phtalates', 'sans bpa', 'sans bisphénol', 'bpa free', 'phthalate free'],
    materials: ['caoutchouc naturel', 'coton', 'bois', 'chanvre', 'jute', 'sisal', 'laine', 'feutre', 'tpr', 'nylon', 'polyamide', 'carton', 'papier kraft', 'silicone', 'acier inoxydable', 'inox', 'bambou', 'polyester', 'caoutchouc', 'cuir', 'pvc', 'vinyle', 'polypropylène', 'céramique', 'rubber', 'cotton', 'wood', 'stainless steel'],
    // Pièces citées dans la composition : information, sans jugement
    piecesCitees: ['rivet', 'rivets', 'visserie', 'vis', 'grelot', 'boucle', 'boucles', 'anneau', 'mousqueton', 'aimant', 'aimant de fermeture'],
    physicalRisks: [
      { words: ['pile bouton', 'piles bouton'], label: 'Pile bouton', d: 'Vérifiez que le boîtier ferme bien. Si votre animal l\'avale, appelez tout de suite un vétérinaire.', source: 'corpsEtrangers' },
      { words: ['ficelle', 'fil', 'fils', 'plume', 'plumes', 'élastique', 'grelot', 'clochette', 'string', 'feather', 'feathers'], label: 'Petites pièces ou fils', d: 'Un animal peut les avaler. Vérifiez souvent qu\'ils tiennent bien.', source: 'corpsEtrangers' },
    ],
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
      none: 'La fiche n\'en dit rien.',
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
