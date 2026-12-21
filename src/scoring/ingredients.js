// Glossaire des ingrédients et des substances ajoutées : ce que c'est, à quoi ça sert, avec la source.
//
// Règles d'écriture (docs/cadre-juridique.md, « Allégations ») :
// - on dit ce qu'est l'ingrédient et sa fonction technique, réglementaire ou nutritionnelle de base ;
// - jamais de bénéfice pour la santé, de prévention ni de traitement (règlement (CE) n° 767/2009, articles 11 et 13) ;
// - une note de recherche est toujours sourcée, mesurée, et dit aussi quand rien n'est établi ;
// - mêmes textes pour tous les produits, y compris ceux vendus sur GREENPATTES.
//
// `re` est appliquée au texte normalisé (minuscules, sans accents). Le premier motif reconnu gagne : du plus précis au plus général.
// `categorie: true` : catégorie d'étiquetage qui regroupe plusieurs matières sans les nommer.

export const groupes = {
  animal: { label: 'Origine animale', singulier: 'd\'origine animale', pluriel: 'd\'origine animale' },
  cereale: { singulier: 'céréale ou amidon', label: 'Céréale ou amidon', pluriel: 'céréales ou amidons' },
  legumineuse: { singulier: 'légumineuse', label: 'Légumineuse', pluriel: 'légumineuses' },
  protveg: { label: 'Protéine végétale', pluriel: 'protéines végétales' },
  vegetal: { singulier: 'légume, fruit ou plante', label: 'Légume, fruit ou plante', pluriel: 'légumes, fruits ou plantes' },
  fibre: { singulier: 'source de fibres', label: 'Fibres', pluriel: 'sources de fibres' },
  gras: { label: 'Matière grasse', pluriel: 'matières grasses' },
  sucre: { label: 'Sucre', pluriel: 'sucres' },
  mineral: { label: 'Minéral', pluriel: 'minéraux' },
  levure: { label: 'Levure', pluriel: 'levures' },
  autre: { singulier: 'ingrédient divers', label: 'Autre', pluriel: 'ingrédients divers' },
};

export const glossaire = [
  // ----- Catégories d'étiquetage (règlement 767/2009, article 17) -----
  { id: 'cat-viandes', re: /(viandes? et |^|dont )sous-produits? (animaux|d'origine animale)|viandes? et sous-produits?|animal derivatives|animal by-products|sous-produits? animaux/, nom: 'Viandes et sous-produits animaux', groupe: 'animal', categorie: true, source: 'reg767',
    quoi: 'Catégorie autorisée sur les étiquettes : elle regroupe viandes, abats et autres parties d\'animaux, sans dire lesquelles.',
    role: 'Apporte des protéines et des matières grasses.',
    note: { texte: 'Un sous-produit n\'est pas forcément moins digestible : chez le chien, une étude mesure environ 93 à 95 % de protéines digérées avec des carcasses de volaille. Mais la catégorie ne permet pas de savoir ce qui est utilisé.', source: 'chuppava2023' } },
  { id: 'cat-poissons', re: /poissons? et sous-produits?|fish derivatives|sous-produits? de poissons?/, nom: 'Poissons et sous-produits de poissons', groupe: 'animal', categorie: true, source: 'reg767',
    quoi: 'Catégorie autorisée sur les étiquettes : poissons ou parties de poissons, sans préciser l\'espèce ni les parties.', role: 'Apporte des protéines et des matières grasses.' },
  { id: 'cat-sousveg', re: /sous-produits? (d'origine )?vegeta|derivatives of vegetable origin|vegetable by-products/, nom: 'Sous-produits d\'origine végétale', groupe: 'fibre', categorie: true, source: 'reg767',
    quoi: 'Catégorie autorisée sur les étiquettes : ce qui reste de la transformation de végétaux (pulpes, sons, coques…), sans dire lesquels.', role: 'Apporte surtout des fibres et de l\'énergie, selon le végétal utilisé.' },
  { id: 'cat-protveg', re: /extraits? de proteines? vegetales?|vegetable protein extracts/, nom: 'Extraits de protéines végétales', groupe: 'protveg', categorie: true, source: 'reg767',
    quoi: 'Catégorie autorisée sur les étiquettes : protéines concentrées tirées de végétaux, sans dire lesquels.', role: 'Apporte des protéines et aide à donner sa texture à l\'aliment.' },
  { id: 'cat-gras', re: /huiles? et graisses?|oils and fats/, nom: 'Huiles et graisses', groupe: 'gras', categorie: true, source: 'reg767',
    quoi: 'Catégorie autorisée sur les étiquettes : l\'origine animale ou végétale n\'est pas précisée.', role: 'Apporte de l\'énergie et des acides gras, donne du goût.' },
  { id: 'cat-lait', re: /laits? et (produits|sous-produits)|milk and milk derivatives|produits? laitiers?/, nom: 'Lait et produits de laiterie', groupe: 'animal', categorie: true, source: 'reg767',
    quoi: 'Catégorie autorisée sur les étiquettes : lait, lactosérum ou fromage, sans précision.', role: 'Apporte des protéines et du lactose, donne du goût.' },
  { id: 'cat-oeufs', re: /oeufs? et produits? d'oeufs?/, nom: 'Œufs et produits d\'œufs', groupe: 'animal', categorie: true, source: 'reg767', quoi: 'Catégorie autorisée sur les étiquettes.', role: 'Apporte des protéines et des matières grasses.' },
  { id: 'cat-mollusques', re: /mollusques? et crustaces?/, nom: 'Mollusques et crustacés', groupe: 'animal', categorie: true, source: 'reg767', quoi: 'Catégorie autorisée sur les étiquettes, sans préciser les espèces.', role: 'Apporte des protéines et des minéraux.' },
  { id: 'cat-boulangerie', re: /produits? de (la )?boulangerie|bakery products/, nom: 'Produits de boulangerie', groupe: 'cereale', categorie: true, source: 'reg68',
    quoi: 'Pain, biscuits, pâtes ou restes de leur fabrication.', role: 'Apporte de l\'amidon, donc de l\'énergie.' },
  { id: 'cat-mineraux', re: /^(substances? ?|sels? |matieres? |elements? )?minera(les?|ux)$|^minerals?$|substances? ?minerales?|sels? mineraux|matieres? minerales?|^mineraux/, nom: 'Substances minérales', groupe: 'mineral', categorie: true, source: 'reg767',
    quoi: 'Catégorie autorisée sur les étiquettes : minéraux ajoutés (calcium, phosphore, sodium…), sans dire lesquels.', role: 'Complète l\'apport en minéraux de l\'aliment.' },
  { id: 'cat-sucres', re: /^(differents? )?sucres$|^sugars$|^zucker$/, nom: 'Sucres', groupe: 'sucre', categorie: true, source: 'reg767',
    quoi: 'Catégorie autorisée sur les étiquettes : tous les types de sucres, sans préciser lequel.', role: 'Donne de la couleur à la cuisson, du goût ou de l\'énergie.' },
  { id: 'cat-cereales', re: /^(differentes? )?cereales?$|^cereals?$/, nom: 'Céréales', groupe: 'cereale', categorie: true, source: 'reg767',
    quoi: 'Catégorie autorisée sur les étiquettes : blé, maïs, riz, orge… sans dire lesquelles.', role: 'Apporte de l\'amidon, donc de l\'énergie ; tient la forme des croquettes.' },
  { id: 'cat-legumes', re: /^legumes?$|^vegetables?$/, nom: 'Légumes', groupe: 'vegetal', categorie: true, source: 'reg767', quoi: 'Catégorie autorisée sur les étiquettes, sans dire lesquels.', role: 'Apporte des fibres et un peu de minéraux et de vitamines.' },
  { id: 'cat-fruits', re: /^fruits?$/, nom: 'Fruits', groupe: 'vegetal', categorie: true, source: 'reg767', quoi: 'Catégorie autorisée sur les étiquettes, sans dire lesquels.', role: 'Apporte des fibres et des sucres naturellement présents.' },
  { id: 'cat-graines', re: /^graines?$|^seeds?$/, nom: 'Graines', groupe: 'vegetal', categorie: true, source: 'reg767', quoi: 'Catégorie autorisée sur les étiquettes, sans dire lesquelles.', role: 'Apporte des matières grasses, des protéines et des fibres.' },
  { id: 'cat-herbes', re: /^(melange d')?(herbes?|plantes?)( sechees?| aromatiques?)?$|melange (d'herbes|de plantes)/, nom: 'Herbes ou plantes', groupe: 'vegetal', categorie: true, source: 'reg767', quoi: 'Plantes ajoutées en mélange, sans dire lesquelles.', role: 'Donne du goût ou de l\'odeur.' },

  { id: 'arome', re: /\baromes?\b|aromatisant|flavou?r/, nom: 'Arôme', groupe: 'autre', source: 'reg1831', quoi: 'Substance ajoutée pour l\'odeur ou le goût.', role: 'Donne de l\'odeur ou du goût.' },
  { id: 'sorbitol', re: /sorbitol|maltitol/, nom: 'Sorbitol', groupe: 'autre', source: 'reg1831', quoi: 'Édulcorant tiré de sucres végétaux.', role: 'Garde l\'aliment moelleux et donne un goût sucré.' },
  { id: 'argile', re: /argiles?|bentonite|zeoli|clinoptilolite|kaolin|montmorillonite/, nom: 'Argile', groupe: 'mineral', source: 'reg1831', quoi: 'Minéral en poudre.', role: 'Sert de liant ou évite que les grains collent.' },
  { id: 'bicarbonate', re: /bicarbonate/, nom: 'Bicarbonate', groupe: 'mineral', source: 'reg68', quoi: 'Sel minéral alcalin.', role: 'Apporte du sodium et règle l\'acidité.' },

  // ----- Matières grasses -----
  { id: 'huile-poisson', re: /huile de (poissons?|saumon|foie de morue|krill|hareng|sardine|goberge)|(fish|salmon|krill) oil|\blachsol|fischol|olio di (pesce|salmone)/, nom: 'Huile de poisson', groupe: 'gras', source: 'reg68', quoi: 'Huile tirée de poissons ou de krill.', role: 'Apporte de l\'énergie et des acides gras oméga‑3 (EPA et DHA).' },
  { id: 'graisse-animale', re: /(graisses?|gras|suif|saindoux) (animales?|de |d')|(poultry|chicken|animal|beef) fat|^suif|saindoux|grasso animale|geflugelfett|entenfett/, nom: 'Graisse animale', groupe: 'gras', source: 'reg68', quoi: 'Graisse tirée d\'animaux d\'élevage.', role: 'Apporte beaucoup d\'énergie, des acides gras et du goût.' },
  { id: 'huile-vegetale', re: /flachsol|leinol|huiles? (vegetales?|d[e'] ?(tournesol|colza|lin|soja|olive|coco|palme|mais|bourrache|onagre|chanvre|carthame|noix|noisette|pepins?))|(sunflower|rapeseed|linseed|coconut|olive|soya?|vegetable) oil/, nom: 'Huile végétale', groupe: 'gras', source: 'reg68', quoi: 'Huile tirée de graines ou de fruits.', role: 'Apporte de l\'énergie et des acides gras.' },
  { id: 'cretons', re: /cretons|greaves/, nom: 'Cretons', groupe: 'animal', source: 'reg68', quoi: 'Morceaux de tissus animaux qui restent après la fonte des graisses.', role: 'Apporte des protéines et des matières grasses, donne du goût.' },

  // ----- Origine animale -----
  { id: 'hydrolysat-animal', re: /^(?!.*(vegetal|levure|yeast|\briz\b|\bble\b|soja|\bpois\b|\bmais\b|gluten)).*(hydrolysa?t|hydrolys(ee?s?|ed)|idrolizzat|digest)/, nom: 'Protéines hydrolysées', groupe: 'animal', source: 'reg68',
    quoi: 'Protéines découpées en petits morceaux.', role: 'Apporte des protéines ; souvent utilisé pour donner du goût aux croquettes.' },
  { id: 'plumes', re: /plumes?|feather/, nom: 'Farine de plumes', groupe: 'animal', source: 'reg68', quoi: 'Plumes séchées et broyées, souvent hydrolysées.', role: 'Apporte des protéines.' },
  { id: 'proteine-animale-seche', re: /proteines? (deshydratees?|sechees?) (de|d')|(proteines?|farines?) (animales?|de (volaille|poulet|dinde|canard|porc|boeuf|agneau|saumon|poissons?|viande|krill|hareng|insectes?|lapin|truite|thon))|proteines animales|proteine disidratate di (pollame|maiale)|(mouton|volaille|poulet|dinde|canard|porc|boeuf|agneau|saumon|poissons?|hareng|viande)[a-z ]* (deshydrate|seche|en poudre)|(chicken|poultry|fish|meat|salmon|lamb|turkey) meal|dehydrated (chicken|poultry|salmon|fish|meat)/, nom: 'Viande ou poisson déshydraté', groupe: 'animal', source: 'reg68',
    quoi: 'Parties d\'animaux ou de poissons cuites, séchées et broyées.', role: 'Apporte des protéines concentrées : presque toute l\'eau a été retirée.' },
  { id: 'gelatine', re: /gelatine|gelatin\b/, nom: 'Gélatine', groupe: 'animal', source: 'reg68', quoi: 'Protéine tirée des os, peaux et tendons.', role: 'Gélifie, donne la texture.' },
  { id: 'collagene', re: /collagen/, nom: 'Collagène', groupe: 'animal', source: 'reg68', quoi: 'Protéine tirée des os, peaux et tendons.', role: 'Apporte des protéines, donne la texture.' },
  { id: 'cartilage', re: /cartilage|c?h?ond?roi?ti?n/, nom: 'Cartilage, chondroïtine', groupe: 'animal', source: 'reg68', quoi: 'Extrait de cartilages, d\'os et de tendons d\'animaux.', role: 'Ajouté par certains fabricants. L\'appli n\'évalue aucun effet annoncé.',
    note: { texte: 'Une méta-analyse de 2022 conclut à l\'absence d\'effet des mélanges chondroïtine et glucosamine sur la douleur de l\'arthrose.', source: 'barbeau2022' } },
  { id: 'glucosamine', re: /glucosamine/, nom: 'Glucosamine', groupe: 'autre', source: 'reg68', quoi: 'Substance tirée de carapaces de crustacés ou produite par fermentation.', role: 'Ajoutée par certains fabricants. L\'appli n\'évalue aucun effet annoncé.',
    note: { texte: 'Une méta-analyse de 2022 conclut à l\'absence d\'effet des mélanges chondroïtine et glucosamine sur la douleur de l\'arthrose.', source: 'barbeau2022' } },
  { id: 'oeuf', re: /\boeufs?\b|\beggs?\b/, nom: 'Œuf', groupe: 'animal', source: 'reg68', quoi: 'Œuf entier, blanc ou jaune, souvent séché.', role: 'Apporte des protéines et des matières grasses.' },
  { id: 'lait', re: /\blait\b|lactoserum|petit-lait|fromage|yaourt|yoghurt|yogurt|\bmilk|whey|cheese|caseine/, nom: 'Lait ou dérivé du lait', groupe: 'animal', source: 'reg68', quoi: 'Lait, lactosérum, fromage ou caséine.', role: 'Apporte des protéines et, souvent, du lactose.' },
  { id: 'peau-os', re: /peaux? (de|d')|cuir de|\bos\b|oreilles?|tendons?|\bnerfs?|trachee|museau|sabots?|rawhide|bois de (cerf|chevreuil)/, nom: 'Peau, os ou tendon', groupe: 'animal', source: 'reg68', quoi: 'Partie d\'animal riche en collagène, à mâcher.', role: 'Apporte des protéines ; sert surtout à la mastication.' },
  { id: 'viandes-abats', re: /viandes? et abats/, nom: 'Viandes et abats', groupe: 'animal', source: 'reg68', quoi: 'Muscles et organes d\'animaux d\'élevage.', role: 'Apporte des protéines, des matières grasses, des vitamines et des minéraux.' },
  { id: 'abats', re: /foies?\b|coeurs?\b|abats|rognons?|poumons?|gesiers?|estomacs?|\breins?\b|\bpanses?\b|tripes?|liver|heart|\brate\b/, nom: 'Abats', groupe: 'animal', source: 'reg68', quoi: 'Organes d\'animaux d\'élevage : foie, cœur, poumon…', role: 'Apporte des protéines, des vitamines et des minéraux, donne du goût.' },
  { id: 'poisson', re: /saumon|thon\b|poissons?\b|truite|hareng|sardines?|maquereau|anchois|cabillaud|colin\b|merlan|\blieu\b|sole\b|crevettes?|krill|moules?\b|salmon|tuna|\bfish|herring|\bcod\b|trout|shrimp|\blotte\b|coregone|sebaste|\blachs|forelle|thunfisch|\bfisch|\bpesce|salmone|\btonno|pescado|atun\b|\bzalm|\bvis\b/, nom: 'Poisson ou fruit de mer', groupe: 'animal', source: 'reg68', quoi: 'Chair ou parties de poissons ou de fruits de mer. Frais, il contient beaucoup d\'eau.', role: 'Apporte des protéines et des matières grasses.' },
  { id: 'insectes', re: /insectes?|larves?|insect/, nom: 'Insectes', groupe: 'animal', source: 'reg68', quoi: 'Insectes d\'élevage, souvent séchés et broyés.', role: 'Apporte des protéines et des matières grasses.' },
  { id: 'viande', re: /poulets?\b|volailles?|dindes?\b|canards?\b|boeufs?\b|agneaux?\b|\bporcs?\b|lapins?\b|viandes?|gibier|cerf|sanglier|moutons?\b|\bveau\b|\boie\b|caille|autruche|kangourou|\bcheval\b|\bchair\b|chicken|poultry|turkey|\bduck|\bbeef|\blamb|\bpork|venison|\bmeat|buffle|bison|faisan|chevre|\bhuhn|hahnchen|geflugel|\brind|\blamm|\bente\b|\bpute|fleisch|\bpollo|manzo|\bcarne|tacchino|\bkip\b|\brund\b|kalkoen/, nom: 'Viande', groupe: 'animal', source: 'reg68', quoi: 'Viande ou parties comestibles de l\'animal nommé. Fraîche, elle contient beaucoup d\'eau.', role: 'Apporte des protéines et des matières grasses.' },

  // ----- Protéines végétales, légumineuses -----
  { id: 'gluten', re: /gluten/, nom: 'Gluten de céréale', groupe: 'protveg', source: 'reg68', quoi: 'Partie protéique du blé ou du maïs, séparée de l\'amidon.', role: 'Apporte des protéines et tient la forme de l\'aliment.' },
  { id: 'proteine-vegetale', re: /(proteines?|isolat|concentrat?)[a-z ]* (vegetales?|de (pois|soja|riz|pomme de terre|lupin|mais|ble))|(pea|soya?|potato|rice) protein/, nom: 'Protéine végétale', groupe: 'protveg', source: 'reg68', quoi: 'Protéines séparées d\'un végétal (pois, soja, pomme de terre…).', role: 'Apporte des protéines.' },
  { id: 'fibre-pois', re: /(fibres?|coques?|enveloppes?|cosses?) de (petits )?(pois|lentilles?)|(pea|lentil) (fibre|fiber|hull)/, nom: 'Fibre de légumineuse', groupe: 'fibre', source: 'reg68', quoi: 'Enveloppe ou fibre de pois ou de lentille.', role: 'Apporte des fibres.' },
  { id: 'amidon', re: /amidons?|fecules?|starch|tapioca|manioc/, nom: 'Amidon ou fécule', groupe: 'cereale', source: 'reg68', quoi: 'Glucide tiré de céréales, de tubercules ou de pois.', role: 'Apporte de l\'énergie et tient la forme de l\'aliment.' },
  { id: 'haricot-vert', re: /haricots? verts?|green beans?/, nom: 'Haricot vert', groupe: 'vegetal', source: 'reg68', quoi: 'Légume frais ou séché.', role: 'Apporte des fibres et un peu de minéraux et de vitamines.' },
  { id: 'legumineuse', re: /\bpois\b|lentilles?|feveroles?|\bfeves?\b|haricots?|\bsoja\b|\blupin|\bpeas?\b|erbsen|piselli|guisantes|lentils?|\bbeans?\b|chickpea|\bsoya?\b/, nom: 'Légumineuse', groupe: 'legumineuse', source: 'reg68', quoi: 'Graine de la famille des pois, lentilles, haricots ou soja.', role: 'Apporte de l\'amidon, des protéines et des fibres.',
    note: { especes: ['chien'], rangMax: 3, pctMin: 10, texte: 'La FDA (États-Unis) a reçu des signalements de maladie du cœur chez des chiens nourris surtout avec des aliments riches en légumineuses. Elle précise ne pas connaître le lien et qu\'aucune donnée ne montre que ces ingrédients soient en eux-mêmes en cause.', source: 'fdaDcm' } },

  // ----- Fibres -----
  { id: 'betterave', re: /pulpes? de betterave|beet pulp/, nom: 'Pulpe de betterave', groupe: 'fibre', source: 'degodoy2013', quoi: 'Ce qui reste de la betterave une fois le sucre extrait.', role: 'Apporte des fibres, en partie fermentées dans l\'intestin.' },
  { id: 'cellulose', re: /lignocellulose|cellulose|lignine/, nom: 'Cellulose', groupe: 'fibre', source: 'reg68', quoi: 'Fibre tirée du bois ou d\'autres végétaux.', role: 'Apporte des fibres presque sans énergie.' },
  { id: 'fos', re: /oligo-? ?(saccharides?|fructose)|fructo-|manno-|mannan|\bfos\b|\bmos\b|inuline|inulin|prebiotique/, nom: 'Fibres fermentescibles', groupe: 'fibre', source: 'reg68', quoi: 'Sucres complexes non digérés, tirés de la chicorée, de la betterave ou des levures.', role: 'Apporte des fibres fermentées par les bactéries de l\'intestin.' },
  { id: 'chicoree', re: /chicoree|chicory/, nom: 'Chicorée', groupe: 'fibre', source: 'reg68', quoi: 'Racine ou pulpe de chicorée, riche en inuline.', role: 'Apporte des fibres fermentées par les bactéries de l\'intestin.' },
  { id: 'psyllium', re: /psyllium/, nom: 'Psyllium', groupe: 'fibre', quoi: 'Enveloppe de graines de plantain.', role: 'Apporte des fibres qui gonflent au contact de l\'eau.' },
  { id: 'son', re: /\bsons? (de|d')|remoulages?|\bbran\b|middlings/, nom: 'Son ou remoulage', groupe: 'fibre', source: 'reg68', quoi: 'Enveloppe du grain de céréale, issue de la fabrication de farine.', role: 'Apporte des fibres et un peu d\'amidon.' },
  { id: 'fibre-vegetale', re: /fibres?\b|\bfibres?|\bpulpes?\b/, nom: 'Fibre végétale', groupe: 'fibre', source: 'reg68', quoi: 'Fibre ou pulpe d\'un végétal.', role: 'Apporte des fibres.' },
  { id: 'foin', re: /\bfoin|fleole|luzerne|graminees|\bhay\b|timothy|alfalfa|\bherbes? (de |des )?pr/, nom: 'Foin ou herbe séchée', groupe: 'fibre', source: 'reg68', quoi: 'Herbe ou luzerne séchée.', role: 'Apporte des fibres longues.' },

  // ----- Sucres -----
  { id: 'sucre', re: /\bsucres?\b|caramel|melasse|glucose|dextrose|fructose|saccharose|\bsirop|xylose|\bmiel\b|\bsugar|molasses|honey|syrup/, nom: 'Sucre', groupe: 'sucre', source: 'reg68', quoi: 'Sucre ajouté : sucre, sirop, mélasse, caramel, miel, xylose…', role: 'Donne de la couleur à la cuisson, du goût ou de l\'énergie.' },

  // ----- Céréales et amidons -----
  { id: 'pomme-terre', re: /pommes? de terre|patates? douces?|potato/, nom: 'Pomme de terre ou patate douce', groupe: 'cereale', source: 'reg68', quoi: 'Tubercule cuit ou séché.', role: 'Apporte de l\'amidon, donc de l\'énergie.' },
  { id: 'cereale', re: /\bmais\b|\bbles?\b|\briz\b|\borge\b|avoine|seigle|epeautre|sorgho|millet|quinoa|sarrasin|\brice\b|\bwheat|\bmaize|\bcorn\b|barley|\boats?\b|\breis\b|\briso\b|arroz|\brijst|weizen|\bgerste|hafer|\btrigo|frumento|\borzo|\bmaiz|farines? de cereales?|cereales?/, nom: 'Céréale', groupe: 'cereale', source: 'reg68', quoi: 'Grain entier ou farine d\'une céréale.', role: 'Apporte de l\'amidon, donc de l\'énergie ; tient la forme des croquettes.' },

  // ----- Levures, algues -----
  { id: 'levure', re: /levures?|yeast|saccharomyces|beta-?glucanes?/, nom: 'Levure', groupe: 'levure', source: 'reg68', quoi: 'Micro-organisme inactivé, souvent issu de la brasserie.', role: 'Apporte des protéines et des vitamines B, donne du goût.' },
  { id: 'algues', re: /algues?|spiruline|varech|kelp|seaweed|ascophyllum|laminaire/, nom: 'Algue', groupe: 'vegetal', source: 'reg68', quoi: 'Algue séchée et broyée.', role: 'Apporte des minéraux, dont de l\'iode pour les algues marines.' },

  // ----- Minéraux -----
  { id: 'phosphates-sodium', re: /^(?!.*ascorbyl).*((tri)?polyphosphates?|phosphate (mono|di|tri)?-?(sodique|potassique)|phosphates? de (sodium|potassium)|sodium phosphate)/, nom: 'Phosphate de sodium ou de potassium', groupe: 'mineral', source: 'reg68', quoi: 'Sel minéral de phosphore, très soluble.', role: 'Apporte du phosphore ; sert aussi à la texture et au goût.',
    note: { especes: ['chat'], texte: 'Chez le chat, des essais avec de fortes doses de phosphates très solubles ont modifié des indicateurs du fonctionnement des reins. Les auteurs précisent qu\'aucune donnée ne montre cet effet avec les aliments du commerce, et qu\'aucune limite n\'est fixée. L\'étiquette n\'indique pas la dose.', source: 'laflamme2020' } },
  { id: 'phosphate-calcium', re: /phosphates?|dicalcique|bicalcique/, nom: 'Phosphate de calcium', groupe: 'mineral', source: 'reg68', quoi: 'Sel minéral tiré d\'os ou de roches.', role: 'Apporte du calcium et du phosphore.' },
  { id: 'calcium', re: /carbonates? de calcium|calcium carbonate|coquilles?/, nom: 'Carbonate de calcium', groupe: 'mineral', source: 'reg68', quoi: 'Calcaire broyé ou coquilles.', role: 'Apporte du calcium.' },
  { id: 'chlorure-potassium', re: /chlorures? de potassium|potassium chloride/, nom: 'Chlorure de potassium', groupe: 'mineral', source: 'reg68', quoi: 'Sel de potassium.', role: 'Apporte du potassium.' },
  { id: 'sel', re: /\bsels?\b|chlorures? de sodium|\bsalt\b|sodium chloride/, nom: 'Sel', groupe: 'mineral', source: 'reg68', quoi: 'Chlorure de sodium, le sel de cuisine.', role: 'Apporte du sodium et du chlore, donne du goût.' },
  { id: 'mineral', re: /mineraux|mineral|sulfate de (calcium|magnesium)|oxyde de magnesium|citrates?/, nom: 'Minéral', groupe: 'mineral', source: 'reg68', quoi: 'Sel minéral.', role: 'Complète l\'apport en minéraux de l\'aliment.' },

  // ----- Plantes, légumes, fruits -----
  { id: 'yucca', re: /yucca/, nom: 'Yucca', groupe: 'vegetal', source: 'reg68', quoi: 'Plante du désert, broyée ou en jus.', role: 'Plante ajoutée en petite quantité. L\'appli n\'évalue aucun effet annoncé.' },
  { id: 'lin', re: /graines? de lin\b|\blin\b|linseed|flaxseed|chia/, nom: 'Graine de lin ou de chia', groupe: 'vegetal', source: 'reg68', quoi: 'Petite graine oléagineuse.', role: 'Apporte des fibres et des matières grasses.' },
  { id: 'graines-ol', re: /tournesol|arachides?|cacahuetes?|colza|sesame|sunflower|peanut|\bchanvre/, nom: 'Graine oléagineuse', groupe: 'vegetal', source: 'reg68', quoi: 'Graine riche en huile.', role: 'Apporte surtout des matières grasses, et des protéines.' },
  { id: 'arome-plante', re: /romarin|\bthym\b|origan|persil|basilic|\bmenthe|sauge|curcuma|camomille|calendula|ortie|aneth|fenouil|fenugrec|pissenlit|the vert|rose d'inde|aloe|chardon|melisse|griffonia|passiflore|valeriane|harpagophytum|boswellia|cassis|plantain|bardane|artichaut|boldo|luzerne|gingembre|rosemary|parsley|thyme|marigold|turmeric|reglisse|propolis|herbe a chat|cataire|catnip|souci\b|marjolaine|eucalyptus|ginseng|feuilles? de |racines? de |lavande|guimauve|petersilie|thymian|rosmarin|lowenzahn|echinacea|camomile|anis\b|cannelle/, nom: 'Plante ou extrait de plante', groupe: 'vegetal', source: 'reg68', quoi: 'Plante séchée ou extrait.', role: 'Donne du goût, de l\'odeur ou de la couleur. L\'appli n\'évalue aucun effet annoncé.' },
  { id: 'fruit', re: /pommes?\b|canneberges?|cranberr|airelles?|myrtilles?|bleuets?|framboises?|poires?\b|bananes?|raisins?\b|grenade|agrumes?|citrons?|oranges?|\bmures?\b|\bapples?\b|blueberr|fruits?|ananas|papaye|mangue|noix de coco|cynorrhodon|eglantier|sureau|\bbaies?\b|cerises?|abricots?|apfel|heidelbeer|mele\b/, nom: 'Fruit', groupe: 'vegetal', source: 'reg68', quoi: 'Fruit frais, séché ou sa pulpe.', role: 'Apporte des fibres et des sucres naturellement présents, souvent en petite quantité.' },
  { id: 'legume', re: /carottes?|epinards?|tomates?|potirons?|citrouilles?|courges?|courgettes?|brocolis?|\bchoux?\b|betteraves?|navets?|celeri|asperges?|legumes?|carrots?|spinach|pumpkin|tomato|vegetables?|endives?|panais|topinambour|salade|oseille|poivron|concombre|\bail\b|oignons?|karotten|spinat|gemuse|carot[ae]|caroube/, nom: 'Légume', groupe: 'vegetal', source: 'reg68', quoi: 'Légume frais ou séché.', role: 'Apporte des fibres et un peu de minéraux et de vitamines, souvent en petite quantité.' },

  // ----- Humectants, divers -----
  { id: 'glycerine', re: /glycerin|glycerol/, nom: 'Glycérine', groupe: 'autre', source: 'reg68', quoi: 'Liquide sirupeux tiré de matières grasses.', role: 'Garde l\'aliment moelleux.' },
  { id: 'bouillon', re: /bouillon|broth|jus de cuisson/, nom: 'Bouillon', groupe: 'autre', quoi: 'Eau de cuisson de viande ou de poisson.', role: 'Apporte de l\'eau et du goût.' },
  { id: 'eau', re: /^eau\b|^water\b/, nom: 'Eau', groupe: 'autre', quoi: 'Eau ajoutée à la recette.', role: 'Donne sa texture humide à l\'aliment.' },
];

// Substances ajoutées (additifs) : fonction d'après les groupes fonctionnels de l'annexe I du règlement (CE) n° 1831/2003.
// `code` : numéro E (étiquette des bases ouvertes). Les évaluations qui comptent dans la note sont dans rules.additives.
const VIT = 'Vitamine ajoutée (additif nutritionnel) pour compléter ce qu\'apportent les ingrédients.';
const OLIGO = 'ajouté en très petite quantité (oligo-élément, additif nutritionnel). Sa teneur maximale est fixée par la réglementation européenne.';
// Affichage regroupé des substances de même fonction (une seule explication)
export const lotsAdditifs = {
  vitamines: { nom: 'Vitamines', role: 'Ajoutées pour compléter ce qu\'apportent les ingrédients. La FEDIAF fixe des minimums, et des maximums pour les vitamines A et D.', source: 'fediaf' },
  oligo: { nom: 'Oligo-éléments', role: 'Minéraux ajoutés en très petite quantité pour compléter ce qu\'apportent les ingrédients. Leur teneur maximale est fixée par la réglementation européenne.', source: 'fediaf' },
};
export const familleAdditif = {
  nutritionnel: 'Vitamines, minéraux et acides aminés',
  conservation: 'Conservation',
  texture: 'Texture',
  sensoriel: 'Couleur, goût et odeur',
  autre: 'Autres',
};
export const additifs = [
  { id: 'vit-a', lot: 'vitamines', re: /\b(?:vitamin(?:es?|as?)?\s|vit[. ]+)a\b|retinol/, nom: 'Vitamine A', famille: 'nutritionnel', role: VIT, source: 'fediaf', precision: 'La FEDIAF fixe un maximum à ne pas dépasser.' },
  { id: 'vit-d', lot: 'vitamines', re: /\b(?:vitamin(?:es?|as?)?\s|vit[. ]+)d ?[23]?\b|cholecalciferol/, nom: 'Vitamine D', famille: 'nutritionnel', role: VIT, source: 'fediaf', precision: 'La FEDIAF fixe un maximum à ne pas dépasser.' },
  { id: 'vit-e', lot: 'vitamines', re: /\b(?:vitamin(?:es?|as?)?\s|vit[. ]+)e\b/, nom: 'Vitamine E', famille: 'nutritionnel', role: VIT, source: 'reg1831' },
  { id: 'vit-c', lot: 'vitamines', re: /\b(?:vitamin(?:es?|as?)?\s|vit[. ]+)c\b/, nom: 'Vitamine C', famille: 'nutritionnel', role: VIT, source: 'reg1831' },
  { id: 'vit-k', lot: 'vitamines', re: /vitamine k ?\d?\b|menadione/, nom: 'Vitamine K', famille: 'nutritionnel', role: VIT, source: 'reg1831' },
  { id: 'vit-b', lot: 'vitamines', re: /vitamines? b ?\d*\b|vitamins? b ?\d*\b|thiamine|riboflavine|\bniacin|acide (folique|pantothenique|nicotinique)|pantothenate|biotine|biotin\b|cobalamine|pyridoxine|\be101i?\b|\be375\b/, nom: 'Vitamines B', famille: 'nutritionnel', role: VIT, source: 'reg1831' },
  { id: 'choline', re: /choline/, nom: 'Choline', famille: 'nutritionnel', role: 'Nutriment proche des vitamines, ajouté pour compléter les ingrédients.', source: 'reg1831' },
  { id: 'taurine', re: /taurin[ea]/, nom: 'Taurine', famille: 'nutritionnel', role: 'Acide aminé ajouté. Il est indispensable au chat : la FEDIAF fixe un minimum pour ses aliments.', source: 'fediaf' },
  { id: 'aa', re: /\bmethionine|\blysine|tryptophane|threonine|arginine/, nom: 'Acides aminés', famille: 'nutritionnel', role: 'Éléments de base des protéines, ajoutés pour compléter celles des ingrédients.', source: 'reg1831' },
  { id: 'carnitine', re: /carnitine/, nom: 'L-carnitine', famille: 'nutritionnel', role: 'Additif nutritionnel, classé avec les vitamines et substances voisines. L\'appli n\'évalue aucun effet annoncé.', source: 'reg1831' },
  { id: 'zinc', lot: 'oligo', re: /\bzin(c|co|k)\b|3b60\d/, nom: 'Zinc', famille: 'nutritionnel', role: `Zinc ${OLIGO}`, source: 'fediaf' },
  { id: 'cuivre', lot: 'oligo', re: /cuivre|copper|solfato di rame|cuivrique|3b40\d/, nom: 'Cuivre', famille: 'nutritionnel', role: `Cuivre ${OLIGO}`, source: 'fediaf' },
  { id: 'fer', lot: 'oligo', re: /\bfer\b|solfato di ferro|ferreux|\biron\b|3b10\d/, nom: 'Fer', famille: 'nutritionnel', role: `Fer ${OLIGO}`, source: 'fediaf', sauf: /oxydes? de fer/ },
  { id: 'manganese', lot: 'oligo', re: /mangan|3b50\d/, nom: 'Manganèse', famille: 'nutritionnel', role: `Manganèse ${OLIGO}`, source: 'fediaf' },
  { id: 'iode', lot: 'oligo', re: /\biode\b|ioduro|iodure|iodate|lodate|iodine|3b20\d|potassium-iodide|\be916\b/, nom: 'Iode', famille: 'nutritionnel', role: `Iode ${OLIGO}`, source: 'fediaf' },
  { id: 'selenium', lot: 'oligo', re: /selenium|selenite|3b8\d\d?/, nom: 'Sélénium', famille: 'nutritionnel', role: `Sélénium ${OLIGO}`, source: 'fediaf' },

  { id: 'ethoxyquine', code: ['e324'], re: /ethoxyquine?/, nom: 'Éthoxyquine (E324)', famille: 'conservation', role: 'Antioxydant : évite que les graisses rancissent. Son autorisation dans l\'alimentation animale a été refusée dans l\'UE.', source: 'ethoxyquine' },
  { id: 'bha', code: ['e320'], re: /\bbha\b|butylhydroxyanisol|hydroxyanisole/, nom: 'BHA (E320)', famille: 'conservation', role: 'Antioxydant de synthèse : évite que les graisses rancissent.', source: 'efsaBhaAnimaux' },
  { id: 'bht', code: ['e321'], re: /\bbht\b|butylhydroxytoluene|hydroxytoluene/, nom: 'BHT (E321)', famille: 'conservation', role: 'Antioxydant de synthèse : évite que les graisses rancissent.', source: 'efsaBhtAnimaux' },
  { id: 'gallate', code: ['e310'], re: /gallate de propyle|propyl gallate/, nom: 'Gallate de propyle (E310)', famille: 'conservation', role: 'Antioxydant de synthèse : évite que les graisses rancissent.', source: 'efsaGallate' },
  { id: 'tocopherols', code: ['e306', 'e307', 'e308', 'e309'], re: /tocopherol/, sauf: /vitamin[ea]? e[^,;.]{0,30}tocopherol\w*/g, nom: 'Tocophérols (E306 à E309)', famille: 'conservation', role: 'Antioxydants proches de la vitamine E : évitent que les graisses rancissent.', source: 'reg1831' },
  { id: 'romarin-add', code: ['e392'], re: /extraits? de romarin/, nom: 'Extrait de romarin (E392)', famille: 'conservation', role: 'Antioxydant tiré d\'une plante : évite que les graisses rancissent.', source: 'reg1831' },
  { id: 'ascorbique', code: ['e300', 'e301', 'e304'], re: /acide ascorbique|ascorbate|ascorbyl/, nom: 'Acide ascorbique (E300)', famille: 'conservation', role: 'Antioxydant (vitamine C).', source: 'reg1831' },
  { id: 'sorbate', code: ['e200', 'e202'], re: /sorbate|acide sorbique/, nom: 'Sorbate de potassium ou acide sorbique (E200, E202)', famille: 'conservation', role: 'Conservateur : freine les moisissures.', source: 'efsaSorbate' },
  { id: 'benzoate', code: ['e210', 'e211'], re: /benzoate|acide benzoique/, nom: 'Benzoate ou acide benzoïque (E210, E211)', famille: 'conservation', role: 'Conservateur : freine les moisissures et les bactéries.', source: 'reg1831' },
  { id: 'nitrite', code: ['e250'], re: /nitrite/, nom: 'Nitrite de sodium (E250)', famille: 'conservation', role: 'Conservateur : freine les bactéries dans les aliments humides.', source: 'reg1831' },
  { id: 'citrique', code: ['e330'], re: /acide citrique|citric acid/, nom: 'Acide citrique (E330)', famille: 'conservation', role: 'Règle l\'acidité et aide à protéger les graisses.', source: 'reg1831' },
  { id: 'antioxydants', re: /antioxygenes?|antioxydants?|anti-oxydants?|antioxidants?|antioxidationsmittel/, nom: 'Antioxydants', famille: 'conservation', anonyme: true, role: 'Évitent que les graisses rancissent. L\'étiquette ne dit pas lesquels : la réglementation l\'autorise, et le fabricant doit vous les indiquer si vous le demandez.', source: 'reg767' },
  { id: 'conservateurs', re: /conservateurs?|preservatives?|konservierungsstoffe?/, nom: 'Conservateurs', famille: 'conservation', anonyme: true, role: 'Freinent les moisissures et les bactéries. L\'étiquette ne dit pas lesquels : la réglementation l\'autorise, et le fabricant doit vous les indiquer si vous le demandez.', source: 'reg767' },

  { id: 'carraghenane', code: ['e407', 'e407a'], re: /carraghenanes?|carrageenan/, nom: 'Carraghénanes (E407)', famille: 'texture', role: 'Gélifiant tiré d\'algues rouges : donne sa tenue à la gelée ou à la sauce.', source: 'efsaCarraghenanesAnimaux' },
  { id: 'cassia', code: ['e427'], re: /gomme (de )?cassia/, nom: 'Gomme cassia (E427)', famille: 'texture', role: 'Gélifiant tiré d\'une graine : donne sa tenue à l\'aliment humide.', source: 'reg1831' },
  { id: 'gommes', code: ['e410', 'e412', 'e414', 'e415', 'e417', 'e440', 'e401', 'e406'], re: /gommes? (de )?(guar|xanthane|arabique|caroube|tara)|pectines?|agar|alginate/, nom: 'Gommes, pectines, alginates', famille: 'texture', role: 'Épaississants ou gélifiants tirés de plantes, d\'algues ou de fermentation : donnent la texture.', source: 'reg1831' },
  { id: 'cellulose-add', code: ['e466', 'e461'], re: /cellulose microcristalline|carboxymethylcellulose|\be460\b/, nom: 'Cellulose (E460)', famille: 'texture', role: 'Fibre qui épaissit ou donne la texture.', source: 'reg1831' },
  { id: 'polyphosphates', code: ['e450', 'e450iii', 'e451', 'e452', 'e452vi'], re: null, nom: 'Phosphates (E450 à E452)', famille: 'texture', role: 'Sels de phosphore : retiennent l\'eau et stabilisent la texture.', source: 'reg1831' },
  { id: 'lecithine', code: ['e322', 'e322i'], re: /lecithine|lecithin/, nom: 'Lécithine (E322)', famille: 'texture', role: 'Émulsifiant : mélange l\'eau et les graisses.', source: 'reg1831' },
  { id: 'glycerol-add', code: ['e422'], re: null, nom: 'Glycérol (E422)', famille: 'texture', role: 'Garde l\'aliment moelleux.', source: 'reg68' },
  { id: 'propylene', code: ['e1520'], re: /propylene glycol/, nom: 'Propylène glycol (E1520)', famille: 'texture', role: 'Garde l\'aliment moelleux.', source: 'reg68' },
  { id: 'argiles', code: ['e558', 'e559', 'e551'], re: /bentonite|clinoptilolite|kaolin|sepiolite|silice/, nom: 'Argiles ou anti-agglomérants', famille: 'texture', role: 'Évitent que les grains collent entre eux, ou servent de liant.', source: 'reg1831' },
  { id: 'gelatine-add', code: ['e428', 'e441'], re: null, nom: 'Gélatine', famille: 'texture', role: 'Gélifie, donne la texture.', source: 'reg68' },

  { id: 'dioxyde-titane', code: ['e171'], re: /dioxyde de titane|titanium dioxide/, nom: 'Dioxyde de titane (E171)', famille: 'sensoriel', role: 'Colorant blanc. Son autorisation dans l\'alimentation animale a été refusée dans l\'UE pour toutes les espèces.', source: 'tio2Animaux' },
  { id: 'tartrazine', code: ['e102'], re: /tartrazine/, nom: 'Tartrazine (E102)', famille: 'sensoriel', role: 'Colorant jaune de synthèse : ne sert qu\'à la couleur.', source: 'efsaTartrazine' },
  { id: 'e110', code: ['e110'], re: /jaune orange s|sunset yellow/, nom: 'Jaune orangé S (E110)', famille: 'sensoriel', role: 'Colorant orange de synthèse : ne sert qu\'à la couleur.', source: 'efsaE110' },
  { id: 'e124', code: ['e124'], re: /ponceau 4r/, nom: 'Ponceau 4R (E124)', famille: 'sensoriel', role: 'Colorant rouge de synthèse : ne sert qu\'à la couleur.', source: 'efsaE124' },
  { id: 'e129', code: ['e129'], re: /rouge allura|allura red/, nom: 'Rouge allura AC (E129)', famille: 'sensoriel', role: 'Colorant rouge de synthèse : ne sert qu\'à la couleur.', source: 'efsaE129' },
  { id: 'oxydes-fer', code: ['e172', 'e172ii'], re: /oxydes? de fer/, nom: 'Oxydes de fer (E172)', famille: 'sensoriel', role: 'Colorant minéral rouge, jaune ou noir : ne sert qu\'à la couleur.', source: 'reg1831' },
  { id: 'colorants-nommes', code: ['e122', 'e131', 'e132', 'e133', 'e150a', 'e150c', 'e150d', 'e160a', 'e160b', 'e162', 'e141', 'e153'], re: /azorubine|bleu (brillant|patente)|bleu brillant fcf/, nom: 'Colorant', famille: 'sensoriel', role: 'Ne sert qu\'à la couleur.', source: 'reg1831' },
  { id: 'glutamate', code: ['e621'], re: /glutamate/, nom: 'Glutamate (E621)', famille: 'sensoriel', role: 'Renforce le goût.', source: 'reg1831' },
  { id: 'colorants', re: /colorants?|colou?rants?|farbstoffe?/, nom: 'Colorants', famille: 'sensoriel', anonyme: true, role: 'Ne servent qu\'à la couleur. L\'étiquette ne dit pas lesquels : la réglementation l\'autorise, et le fabricant doit vous les indiquer si vous le demandez.', source: 'reg767' },
  { id: 'aromes', re: /aromes?\b|aromatisants?|flavou?rings?|flavou?rs?\b|aromastoffe?/, nom: 'Arômes', famille: 'sensoriel', anonyme: true, role: 'Renforcent l\'odeur ou le goût. L\'étiquette ne dit pas lesquels : la réglementation l\'autorise.', source: 'reg767' },
  { id: 'probiotiques', re: /enterococcus|lactobacillus|bacillus|probiotique|bifidobacterium/, nom: 'Micro-organismes', famille: 'autre', role: 'Bactéries ajoutées par le fabricant. Le règlement européen les classe parmi les additifs zootechniques. L\'appli n\'évalue aucun effet annoncé.', source: 'reg1831' },
  { id: 'edulcorant', code: ['e420', 'e967'], re: null, nom: 'Édulcorant (E420, E967)', famille: 'sensoriel', role: 'Donne un goût sucré ou garde l\'aliment moelleux.', source: 'reg1831' },
  { id: 'chlorures', code: ['e510'], re: /chlorure d'ammonium/, nom: 'Chlorure d\'ammonium', famille: 'autre', role: 'Sel ajouté par le fabricant. La catégorie citée sur l\'étiquette (souvent « zootechnique ») indique la fonction pour laquelle il est autorisé.', source: 'reg1831' },
];

// Produits de soin : fonction usuelle de l'ingrédient dans un cosmétique (inventaire européen des ingrédients cosmétiques, décision 2006/257/CE).
export const glossaireSoins = [
  { id: 's-vague', re: /base (lavante|lactee|aqueuse)|^agents? |tensioactifs? doux|excipients?/, nom: 'Mélange non détaillé', categorie: true, source: 'codeConso', quoi: 'Mélange de plusieurs ingrédients que l\'étiquette ne nomme pas.', role: 'Impossible à préciser sans la liste complète.' },
  { id: 's-arome', re: /arome/, nom: 'Arôme', source: 'inci', quoi: 'Substance aromatisante.', role: 'Donne du goût ou de l\'odeur.' },
  { id: 's-ess', re: /huiles? essentielles?|essential oil/, nom: 'Huile essentielle', source: 'arbreATthe', quoi: 'Extrait très concentré de plante.', role: 'Parfume. Certaines sont mal tolérées par les animaux, surtout le chat.' },
  { id: 's-parfum', re: /parfum|fragrance|linalo+l|limonene|geraniol|citronellol|\bcitral\b/, nom: 'Parfum ou composant parfumé', source: 'sccsParfums', quoi: 'Substance odorante.', role: 'Parfume. Fait partie des allergènes de contact connus chez l\'humain.' },
  { id: 's-hydrolat', re: /eau florale|hydrolat/, nom: 'Eau florale', source: 'inci', quoi: 'Eau obtenue en distillant une plante.', role: 'Base liquide, légèrement parfumée.' },
  { id: 's-eau', re: /^eau\b|\baqua\b|^water/, nom: 'Base liquide', source: 'inci', quoi: 'Eau.', role: 'Dilue et dissout les autres ingrédients.' },
  { id: 's-sls', re: /lauryl ?sulfate|laurylsulfate|laureth sulfate/, nom: 'Sulfate lavant', source: 'inci', quoi: 'Agent lavant de synthèse.', role: 'Lave et fait mousser.' },
  { id: 's-tensio', re: /glucoside|betaine|coco-?sulfate|glutamate|isethionate|undeceth|glyceryl laurate|savon|sodium cocoate|potassium oleate|peg-\d+/, nom: 'Agent lavant ou émulsifiant', source: 'inci', quoi: 'Tensioactif : une partie aime l\'eau, l\'autre les graisses.', role: 'Lave, ou mélange l\'eau et les huiles.' },
  { id: 's-demelant', re: /behentrimonium|cetrimonium|quaternium/, nom: 'Agent démêlant', source: 'inci', quoi: 'Agent conditionneur.', role: 'Facilite le démêlage du poil.' },
  { id: 's-conserv', re: /benzoate|sorbate|alcool benzylique|benzyl alcohol|dehydroaceti|phenoxyethanol|acide (benzoique|sorbique)|parabene?|isothiazolinone|formaldehyde/, nom: 'Conservateur', source: 'inci', quoi: 'Substance qui protège le produit une fois ouvert.', role: 'Freine les moisissures et les bactéries.' },
  { id: 's-ph', re: /acide citrique|citric acid|hydroxyde de sodium|sodium hydroxide|acide lactique|vinaigre|acetum/, nom: 'Correcteur d\'acidité', source: 'inci', quoi: 'Acide ou base en petite quantité.', role: 'Règle le pH du produit.' },
  { id: 's-epaiss', re: /gomme|xanthan|carragh?enane|alkyl glucosides|cellulose|inuline/, nom: 'Épaississant', source: 'inci', quoi: 'Gomme ou fibre végétale.', role: 'Donne la texture.' },
  { id: 's-humect', re: /glycerin|glycerol|sorbitol|panthenol|allantoin/, nom: 'Humectant', source: 'inci', quoi: 'Substance qui retient l\'eau.', role: 'Retient l\'eau dans la formule.' },
  { id: 's-gras', re: /huiles?|beurre|\boil\b|butter|macerat|\bcires?\b|\bcera\b|lanoline/, nom: 'Huile, beurre ou cire', source: 'inci', quoi: 'Corps gras végétal ou animal.', role: 'Forme un film gras, donne la texture.' },
  { id: 's-alcool', re: /alcool denat|alcohol/, nom: 'Alcool', source: 'inci', quoi: 'Alcool rendu impropre à la boisson.', role: 'Dissout les autres ingrédients et sèche vite.' },
  { id: 's-mineral', re: /oxyde de zinc|zinc oxide|ricinoleate|carbonate de calcium|argile|bicarbonate|diatom|kaolin|silice/, nom: 'Poudre ou sel minéral', source: 'inci', quoi: 'Minéral en poudre ou sel métallique.', role: 'Absorbe, nettoie par frottement ou forme un écran, selon le minéral.' },
  { id: 's-miel', re: /\bmiel\b|\bmel\b|propolis|gelee royale/, nom: 'Produit de la ruche', source: 'inci', quoi: 'Miel, propolis ou gelée royale.', role: 'Entre dans la texture et l\'odeur de la formule.' },
  { id: 's-proteine', re: /proteines?|keratine/, nom: 'Protéine', source: 'inci', quoi: 'Protéine végétale ou animale, souvent hydrolysée.', role: 'Gaine le poil.' },
  { id: 's-plante', re: /extraits?|poudre de|aloe|calendula|avoine|camomille|ortie|lavande|\bthym\b|\bmenthe\b|romarin|fenugrec|guimauve|neem|bleuet/, nom: 'Plante ou extrait de plante', source: 'inci', quoi: 'Plante en poudre ou en extrait.', role: 'Colore, parfume ou donne la texture. L\'appli n\'évalue aucun effet annoncé.' },
];

// Litières : ce que fait la matière. Poussière et parfum : voir les règles et leurs sources dans rules.litter.
export const glossaireLitieres = [
  { id: 'l-argile', re: /bentonite|argile|attapulgite|sepiolite|clay|hormite|palygorskite/, nom: 'Argile minérale', quoi: 'Roche tendre broyée en grains.', role: 'Absorbe les liquides ; la bentonite forme des blocs.' },
  { id: 'l-silice', re: /silice|silica/, nom: 'Silice', quoi: 'Minéral en grains très poreux.', role: 'Absorbe les liquides.' },
  { id: 'l-parfum', re: /parfum|lavande|fragrance|senteur/, nom: 'Parfum', source: 'sccsParfums', quoi: 'Substance odorante.', role: 'Masque les odeurs. Les parfums comptent des allergènes connus.' },
  { id: 'l-vegetal', re: /bois|chanvre|\blin\b|paille|mais\b|\bble\b|papier|cellulose|tofu|coco|wood|paper|corn|\bpin\b|resineux|vegetal/, nom: 'Matière végétale', quoi: 'Fibres ou granulés d\'origine végétale.', role: 'Absorbe les liquides.' },
  { id: 'l-charbon', re: /charbon|carbon/, nom: 'Charbon', quoi: 'Poudre très poreuse.', role: 'Retient des odeurs.' },
];
