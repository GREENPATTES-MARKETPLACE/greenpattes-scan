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
  animal: { label: 'Viande, poisson, œuf ou lait', singulier: 'produit animal', pluriel: 'produits animaux' },
  cereale: { label: 'Céréale ou féculent', singulier: 'céréale ou féculent', pluriel: 'céréales et féculents' },
  legumineuse: { label: 'Pois, lentilles, haricots', singulier: 'pois ou lentille', pluriel: 'pois et lentilles' },
  protveg: { label: 'Protéines de plantes', singulier: 'protéine de plante', pluriel: 'protéines de plantes' },
  vegetal: { label: 'Légume, fruit ou plante', singulier: 'légume, fruit ou plante', pluriel: 'légumes, fruits et plantes' },
  fibre: { label: 'Fibres', singulier: 'source de fibres', pluriel: 'sources de fibres' },
  gras: { label: 'Graisse ou huile', singulier: 'graisse ou huile', pluriel: 'graisses et huiles' },
  sucre: { label: 'Sucre', singulier: 'sucre', pluriel: 'sucres' },
  mineral: { label: 'Minéraux', singulier: 'minéral', pluriel: 'minéraux' },
  levure: { label: 'Levure', singulier: 'levure', pluriel: 'levures' },
  autre: { label: 'Autre', singulier: 'autre', pluriel: 'autres' },
};

// Essences de fleurs dont l'étiquette garde le nom anglais. Lues seulement si l'étiquette ou le nom du produit annonce des fleurs
// (« noyer » ou « olive » seuls peuvent être autre chose). Noms français relevés sur deux listes publiques concordantes le 21/12/2026.
export const fleursAnglais = {
  annonce: /essences? florales?|fleurs? de bach|elixirs? floraux?|bach flower/,
  prefixe: /^(extraits? d')?essences? florales? ?:? ?/,
  noms: {
    agrimony: 'aigremoine', aspen: 'tremble', beech: 'hêtre', centaury: 'centaurée', cerato: 'plumbago', 'cherry plum': 'prunus', 'chestnut bud': 'bourgeon de marronnier',
    chicory: 'chicorée', clematis: 'clématite', 'crab apple': 'pommier sauvage', elm: 'orme', gentian: 'gentiane', gorse: 'ajonc', heather: 'bruyère', holly: 'houx',
    honeysuckle: 'chèvrefeuille', hornbeam: 'charme', impatiens: 'impatiente', larch: 'mélèze', mimulus: 'mimule', mustard: 'moutarde', oak: 'chêne', olive: 'olivier', pine: 'pin',
    'red chestnut': 'marronnier rouge', 'rock rose': 'hélianthème', 'rock water': 'eau de roche', scleranthus: 'scléranthe', 'star of bethlehem': 'dame-d\'onze-heures',
    'sweet chestnut': 'châtaignier', vervain: 'verveine', vine: 'vigne', walnut: 'noyer', 'water violet': 'hottonie des marais', 'white chestnut': 'marronnier blanc',
    'wild oat': 'folle-avoine', 'wild rose': 'églantier', willow: 'saule',
  },
};

export const glossaire = [
  // ----- Catégories d'étiquetage (règlement 767/2009, article 17) -----
  { id: 'cat-viandes', re: /(viandes? et |^|dont )sous-produits? (animaux|d'origine animale)|viandes? et sous-produits?|animal derivatives|animal by-products|sous-produits? animaux|meat (&|and) (meat )?by-products?|meat by-products? (&|and) meat/, nom: 'Viandes et sous-produits animaux', groupe: 'animal', categorie: true, source: 'reg767',
    quoi: 'C\'est une grande famille autorisée par la loi, pas un ingrédient précis : viande, abats ou autres morceaux d\'animaux. On ne sait pas lesquels.',
    role: 'Apporte des protéines et des graisses.',
    note: { texte: '« Sous-produit » ne veut pas dire « mauvais » : dans une étude, des chiens ont digéré environ 93 à 95 % des protéines de carcasses de volaille. Mais on ne sait pas ce qui est utilisé ici.', source: 'chuppava2023' } },
  { id: 'cat-poissons', re: /poissons? et sous-produits?|fish derivatives|sous-produits? de poissons?/, nom: 'Poissons et sous-produits de poissons', groupe: 'animal', categorie: true, source: 'reg767',
    quoi: 'C\'est une grande famille autorisée par la loi, pas un ingrédient précis : poissons ou morceaux de poissons. On ne sait pas lesquels.', role: 'Apporte des protéines et des graisses.' },
  { id: 'cat-sousveg', re: /sous ?[- ] ?produits? (d['’ ]? ?origine |d['’ ]? ?[a-z]{2,8} )?vegeta|^sous ?- ?vegeta|derives? d['’ ]?origine vegeta|derivatives of vegetable origin|derivates? of vegetable origin|vegetable by-products/, nom: 'Sous-produits d\'origine végétale', groupe: 'fibre', categorie: true, source: 'reg767',
    quoi: 'C\'est une grande famille autorisée par la loi, pas un ingrédient précis : ce qui reste quand on transforme des plantes (pulpe, son, coques…). On ne sait pas lesquelles.', role: 'Apporte surtout des fibres.' },
  { id: 'cat-protveg', re: /extraits? de proteines? vegetales?|vegetable protein extracts/, nom: 'Extraits de protéines végétales', groupe: 'protveg', categorie: true, source: 'reg767',
    quoi: 'C\'est une grande famille autorisée par la loi, pas un ingrédient précis : des protéines tirées de plantes. On ne sait pas lesquelles.', role: 'Apporte des protéines et donne de la tenue.' },
  { id: 'cat-protplantes', re: /^(vegetable|plant|cereal) proteins?\b|^((isolats?|concentres?|concentrats?|hydrolysats?) d[e']s? ?)?proteines? (vegetales?|de cereales?)( hydrolysees?| deshydratees?| texturees?)?[^a-z]*$|^(pflanzliche[sn]? ?protein(e|isolat|konzentrat)?|pflanzenprotein(e|isolat|konzentrat)?|proteine vegetali( idrolizzate)?|proteinas vegetales( hidrolizadas)?|plantaardige? eiwit(ten|isolaat)?)[^a-z]*$/, nom: 'Protéines de plantes', groupe: 'protveg', categorie: true, source: 'reg767',
    quoi: 'Des protéines tirées de plantes ou de céréales. L\'étiquette ne dit pas lesquelles.', role: 'Apporte des protéines et donne de la tenue.' },
  // Sans nom d'animal (méthode 2.37) : comme « protéines végétales » sans nom de plante. « Graisse de poulet » ou « farine de saumon » restent des noms précis.
  { id: 'cat-protanimales', re: /^((hydrolysats?|isolats?|concentres?|concentrats?) d[e']s? ?)?(proteines?|farines?) animales?( deshydratees?| hydrolysees?| sechees?| transformees?)?[^a-z]*$|^(hydroly[sz]ed )?animal proteins?( hydroly[sz]ate| meal)?[^a-z]*$|^animal meal[^a-z]*$|^(tierische[sn]? (protein|proteine|eiweiss|eiweiß)|tierproteine?n?|tiermehl)( hydrolysiert)?[^a-z]*$|^proteine animali( idrolizzate| disidratate)?[^a-z]*$|^(harina de )?proteinas? animal(es)?( hidrolizadas?| deshidratadas?)?[^a-z]*$|^(gehydrolyseerde )?dierlijke eiwitten?[^a-z]*$/, nom: 'Protéines animales', groupe: 'animal', categorie: true, source: 'reg68',
    quoi: 'Des protéines tirées d\'animaux. L\'étiquette ne dit pas de quel animal elles viennent.', role: 'Apporte des protéines.' },
  { id: 'cat-graisse-animale', re: /^(graisses?|matieres? grasses?) animales?( stabilisees?)?[^a-z]*$|^animal fats?[^a-z]*$|^(tierfett|tierfette|tierische[sn]? fett[e]?)[^a-z]*$|^grass[oi] animal[ei][^a-z]*$|^grasas? animal(es)?[^a-z]*$|^dierlijke? vet(ten)?[^a-z]*$/, nom: 'Graisse animale', groupe: 'gras', categorie: true, source: 'reg68',
    quoi: 'De la graisse d\'animaux d\'élevage. L\'étiquette ne dit pas de quel animal elle vient.', role: 'Apporte beaucoup d\'énergie et du goût.' },
  { id: 'cat-gras', re:/huiles? et graisses?|oils and fats|^(huiles?|graisses?)$/, nom: 'Huiles et graisses', groupe: 'gras', categorie: true, source: 'reg767',
    quoi: 'C\'est une grande famille autorisée par la loi, pas un ingrédient précis : des graisses d\'animaux ou de plantes. On ne sait pas lesquelles.', role: 'Apporte de l\'énergie et du goût.' },
  { id: 'cat-lait', re: /laits? et (produits|sous-produits)|milk and milk derivatives|milch und molkerei|produits? laitiers?/, nom: 'Lait et produits de laiterie', groupe: 'animal', categorie: true, source: 'reg767',
    quoi: 'C\'est une grande famille autorisée par la loi, pas un ingrédient précis : lait, petit-lait ou fromage. On ne sait pas lequel.', role: 'Apporte des protéines et du goût.' },
  { id: 'cat-oeufs', re: /oeufs? et produits? d'oeufs?|uova e prodotti a base di uova|huevos y productos derivados|eier und eiprodukte/, nom: 'Œufs et produits d\'œufs', groupe: 'animal', categorie: true, source: 'reg767', quoi: 'C\'est une grande famille autorisée par la loi, pas un ingrédient précis : œufs entiers ou morceaux d\'œufs.', role: 'Apporte des protéines et des graisses.' },
  { id: 'cat-mollusques', re: /mollusques? et crustaces?|^(crustaces?|mollusques?)$/, nom: 'Mollusques et crustacés', groupe: 'animal', categorie: true, source: 'reg767', quoi: 'C\'est une grande famille autorisée par la loi, pas un ingrédient précis : crevettes, moules ou autres. On ne sait pas lesquels.', role: 'Apporte des protéines et des minéraux.' },
  { id: 'cat-boulangerie', re: /produits? de (la )?boulangerie|bakery products|backereierzeugnisse|prodotti da forno|productos de panaderia/, nom: 'Produits de boulangerie', groupe: 'cereale', categorie: true, source: 'reg68',
    quoi: 'Pain, biscuits, pâtes, ou ce qui reste de leur fabrication.', role: 'Apporte de l\'énergie.' },
  { id: 'cat-mineraux', re: /^(substances? ?|sels? |matieres? |elements? )?minera(les?|ux)$|^minerals?$|substances? ?minerales?|sels? mineraux|matieres? minerales?|^mineraux/, nom: 'Substances minérales', groupe: 'mineral', categorie: true, source: 'reg767',
    quoi: 'C\'est une grande famille autorisée par la loi, pas un ingrédient précis : des minéraux comme le calcium ou le phosphore. On ne sait pas lesquels.', role: 'Complète la recette en minéraux.' },
  { id: 'cat-sucres', re: /^(differents? )?sucres$|^sugars$|^zucker$/, nom: 'Sucres', groupe: 'sucre', categorie: true, source: 'reg767',
    quoi: 'C\'est une grande famille autorisée par la loi, pas un ingrédient précis : du sucre, sans dire lequel.', role: 'Donne de la couleur, du goût ou de l\'énergie.' },
  { id: 'cat-cereales', re: /^(differentes? )?cereales?$|^cereals?$/, nom: 'Céréales', groupe: 'cereale', categorie: true, source: 'reg767',
    quoi: 'C\'est une grande famille autorisée par la loi, pas un ingrédient précis : blé, maïs, riz, orge… On ne sait pas lesquelles.', role: 'Apporte de l\'énergie.' },
  { id: 'cat-vitamines', re: /^vitamin(e|es|s)$/, nom: 'Vitamines', groupe: 'autre', categorie: true, source: 'fediaf', quoi: 'Des vitamines ajoutées. L\'étiquette ne dit pas lesquelles.', role: 'Ajoutées pour compléter la recette.' },
  { id: 'cat-legumes', re: /^legumes?$|^vegetables?$|^(ortaggi|verdure|gemuse|verduras|hortalizas|groenten?)$/, nom: 'Légumes', groupe: 'vegetal', categorie: true, source: 'reg767', quoi: 'C\'est une grande famille autorisée par la loi, pas un ingrédient précis : on ne sait pas quels légumes.', role: 'Apporte des fibres.' },
  { id: 'cat-fruits', re: /^fruits?$/, nom: 'Fruits', groupe: 'vegetal', categorie: true, source: 'reg767', quoi: 'C\'est une grande famille autorisée par la loi, pas un ingrédient précis : on ne sait pas quels fruits.', role: 'Apporte des fibres et du sucre naturel.' },
  { id: 'cat-graines', re: /^graines?$|^seeds?$/, nom: 'Graines', groupe: 'vegetal', categorie: true, source: 'reg767', quoi: 'C\'est une grande famille autorisée par la loi, pas un ingrédient précis : on ne sait pas quelles graines.', role: 'Apporte des graisses, des protéines et des fibres.' },
  { id: 'cat-herbes', re: /^(melange d')?(herbes?|plantes?)( sechees?| aromatiques?)?$|melange (d'herbes|de plantes)|^(krauter|erbe|hierbas)( getrocknet| essiccate| secas)?$/, nom: 'Herbes ou plantes', groupe: 'vegetal', categorie: true, source: 'reg767', quoi: 'Un mélange de plantes. On ne sait pas lesquelles.', role: 'Donne du goût ou de l\'odeur.' },

  { id: 'arome', re: /\baromes?\b|aromatisant|flavou?r|smaakstof|palatants?|facteurs? d['’ ]?appetence/, nom: 'Arôme', groupe: 'autre', source: 'reg1831', quoi: 'Une substance ajoutée pour l\'odeur ou le goût.', role: 'Donne de l\'odeur ou du goût.' },
  { id: 'sorbitol', re: /sorbitol|maltitol/, nom: 'Sorbitol', groupe: 'autre', source: 'reg1831', quoi: 'Un produit au goût sucré, tiré de sucres de plantes.', role: 'Garde l\'aliment moelleux et donne un goût sucré.' },
  { id: 'argile', re: /argiles?|bentonite|zeoli|clinoptilolite|kaolin|montmorillonite/, nom: 'Argile', groupe: 'mineral', source: 'reg1831', quoi: 'Une poudre de roche.', role: 'Fait tenir l\'aliment ou évite que les grains collent.' },
  { id: 'bicarbonate', re: /bicarbonate/, nom: 'Bicarbonate', groupe: 'mineral', source: 'reg68', quoi: 'Une poudre minérale, comme celle de la cuisine.', role: 'Règle l\'acidité.' },

  // ----- Matières grasses -----
  { id: 'huile-poisson', re: /huile de (poissons?|saumon|foie de morue|krill|hareng|sardine|goberge)|(fish|salmon|krill) oil|\blachsol|fischol|olio di (pesce|salmone)/, nom: 'Huile de poisson', groupe: 'gras', source: 'reg68', quoi: 'De l\'huile tirée de poissons ou de petites crevettes (krill).', role: 'Apporte de l\'énergie et des oméga-3.' },
  { id: 'graisse-animale', re: /(graisses?|gras|suif|saindoux) (animales?|de |d')|(poultry|chicken|animal|beef|pork|bacon) fat|^suif|saindoux|grasso animale|geflugelfett|entenfett|tierfett|tierisches fett|rinderfett|schweinefett|grassi animali|grass[oi] di (maiale|pollo|pollame|manzo|anatra)|grasas? animal(es)?/, nom: 'Graisse animale', groupe: 'gras', source: 'reg68', quoi: 'De la graisse d\'animaux d\'élevage.', role: 'Apporte beaucoup d\'énergie et du goût.' },
  { id: 'huile-vegetale', re: /flachsol|leinol|huiles? (vegetal(?:es?|s)?\b|d[e'] ?(tournesol|colza|lin|soja|olive|coco|palme|mais|bourrache|onagre|chanvre|carthame|noix|noisette|pepins?))|grasa vegetal|graisses? vegetales?|huiles? de canola|(sunflower|rapeseed|linseed|coconut|olive|soya?|soybean|canola|corn|palm|flaxseed|vegetable|safflower|hemp ?seed|hemp) oil|sonnenblumenol|rapsol|distelol|hanfol|(kokos(nuss)?|soja|mais|oliven|palm)ol\b|olio (vegetale|di (semi|girasole|soia|cocco|oliva|mais|colza|lino))|aceite (vegetal|de (girasol|soja|coco|oliva|maiz|colza|linaza))/, nom: 'Huile végétale', groupe: 'gras', source: 'reg68', quoi: 'De l\'huile tirée de graines ou de fruits.', role: 'Apporte de l\'énergie.' },
  { id: 'cretons', re: /cretons?\b|greaves/, nom: 'Cretons', groupe: 'animal', source: 'reg68', quoi: 'Les petits morceaux qui restent quand on fait fondre de la graisse d\'animaux.', role: 'Apporte des protéines, des graisses et du goût.' },

  // ----- Origine animale -----
  { id: 'hydrolysat-animal', re: /^(?!.*(vegetal|vegetable|plant|levure|yeast|levadur|lievit|hefe|\briz\b|\brice\b|\breis\b|\briso\b|\barroz\b|\bble\b|wheat|weizen|soja|\bsoia\b|\bsoy|\bpois\b|\bpeas?\b|\bmais\b|\bcorn\b|maize|lupin|gluten|erbsen|piselli|guisante|kartoffel|patat|pomme de terre|potato)).*(hydrolysa?a?t|hydrolys(ee?s?|ed)|idrolizzat|hydrolisiert|hidroliz|digest)/, nom: 'Protéines hydrolysées', groupe: 'animal', source: 'reg68',
    quoi: 'Des protéines d\'animaux déjà découpées en tout petits morceaux.', role: 'Apporte des protéines et donne du goût.' },
  { id: 'plumes', re: /plumes?|feather/, nom: 'Farine de plumes', groupe: 'animal', source: 'reg68', quoi: 'Des plumes séchées et broyées.', role: 'Apporte des protéines.' },
  { id: 'proteine-animale-seche', re: /proteines? (deshydratees?|sechees?) (de|d')|(proteines?|farines?) (animales?|de (volaille|poulet|dinde|canard|porc|boeuf|agneau|saumon|poissons?|viande|krill|hareng|insectes?|lapin|truite|thon))|proteines animales|proteine disidratate di (pollame|maiale)|(mouton|volaille|poulet|dinde|canard|porc|boeuf|agneau|saumon|poissons?|hareng|viande)[a-z ]* (deshydrate|seche|en poudre)|(chicken|poultry|fish|meat|salmon|lamb|turkey) meal|dehydrated (chicken|poultry|salmon|fish|meat)|tierisches protein|tierprotein|proteine animali|proteinas? animal(es)?|protein[ae] (disidratat[ae] )?di (pollame|pollo|pesce|maiale|manzo|tacchino|anatra|salmone|agnello)|(proteina|harina) (deshidratada )?de (pollo|aves?|pescado|cordero|salmon|carne)|geflugel(fleisch)?mehl|geflugelprotein|fleischmehl|fischmehl/, nom: 'Viande ou poisson déshydraté', groupe: 'animal', source: 'reg68',
    quoi: 'Des morceaux d\'animaux ou de poissons cuits, séchés, puis réduits en poudre.', role: 'Apporte beaucoup de protéines, car l\'eau a été retirée.' },
  { id: 'gelatine', re: /gelatine|gelatin\b/, nom: 'Gélatine', groupe: 'animal', source: 'reg68', quoi: 'Une protéine tirée des os et de la peau, comme dans les bonbons.', role: 'Fait la gelée.' },
  { id: 'collagene', re: /collagen/, nom: 'Collagène', groupe: 'animal', source: 'reg68', quoi: 'Une protéine tirée des os, de la peau et des tendons.', role: 'Apporte des protéines et donne de la tenue.' },
  { id: 'cartilage', re: /cartilage|c?h?ond?roi?ti?n/, nom: 'Cartilage, chondroïtine', groupe: 'animal', source: 'reg68', quoi: 'Une substance tirée du cartilage d\'animaux.', role: 'Ajoutée par certains fabricants. L\'appli n\'évalue pas l\'effet annoncé.',
    note: { texte: 'Une étude de 2022, qui réunit 72 essais, conclut à l\'absence d\'effet des mélanges chondroïtine et glucosamine sur la douleur de l\'arthrose.', source: 'barbeau2022' } },
  { id: 'glucosamine', re: /glucosamin[ea]?\b/, nom: 'Glucosamine', groupe: 'autre', source: 'reg68', quoi: 'Une substance tirée de carapaces de crustacés, ou fabriquée à partir de céréales.', role: 'Ajoutée par certains fabricants. L\'appli n\'évalue pas l\'effet annoncé.',
    note: { texte: 'Une étude de 2022, qui réunit 72 essais, conclut à l\'absence d\'effet des mélanges chondroïtine et glucosamine sur la douleur de l\'arthrose.', source: 'barbeau2022' } },
  { id: 'oeuf', re: /\b[oc]eufs?\b|\beggs?\b|volleipulver|eipulver|\bvollei\b|\beier\b|\buova\b|\buovo\b|\bhuevos?\b|eipoeder|\beieren\b/, nom: 'Œuf', groupe: 'animal', source: 'reg68', quoi: 'De l\'œuf, souvent séché en poudre.', role: 'Apporte des protéines et des graisses.' },
  { id: 'lait', re: /\blait\b|lactoserum|petit-lait|fromage|yaourt|yoghurt|yogurt|\bmilk|whey|cheese|casein/, nom: 'Lait ou dérivé du lait', groupe: 'animal', source: 'reg68', quoi: 'Du lait, du petit-lait, du fromage ou du yaourt.', role: 'Apporte des protéines et souvent du lactose, le sucre du lait.' },
  { id: 'peau-os', re: /peaux? (de|d')|cuir de|\bos\b|oreilles?|tendons?|\bnerfs?|trachee|museau|sabots?|rawhide|bois de (cerf|chevreuil)/, nom: 'Peau, os ou tendon', groupe: 'animal', source: 'reg68', quoi: 'Un morceau d\'animal à mâcher : peau, os, oreille, tendon…', role: 'Apporte des protéines et s\'use en mâchant.' },
  { id: 'viandes-abats', re: /viandes? et abats/, nom: 'Viandes et abats', groupe: 'animal', source: 'reg68', quoi: 'De la viande et des organes (foie, cœur…).', role: 'Apporte des protéines et des graisses.' },
  { id: 'abats', re: /foies?\b|coeurs?\b|abats|rognons?|poumons?|gesiers?|estomacs?|\breins?\b|\bpanses?\b|tripes?|liver|heart|\brate\b|fegato|leber\b|herz(en)?\b|pansen|higado|corazon|\bcuor[ei]\b/, nom: 'Abats', groupe: 'animal', source: 'reg68', quoi: 'Des organes d\'animaux : foie, cœur, poumon…', role: 'Apporte des protéines, des vitamines et du goût.' },
  { id: 'poisson', re: /saumon|thon\b|(?<!sels? de )poissons?\b|truite|hareng|sardines?|maquereau|anchois|cabillaud|colin\b|merlan|\blieu\b|sole\b|crevettes?|calamars?|krill|moules?\b|salmon|tuna|\bfish|herring|\bcod\b|trout|shrimp|\blotte\b|coregone|sebaste|merlus?\b|limande|\bsprats?\b|\bplies?\b|fletan|\bmorues?\b|eglefin|haddock|goberge|tilapia|\bpangas?\b|\bcarpes?\b|brochet|capelan|espadon|\bd[ao]u?rades?\b|mackerel|whitefish|\blachs|anchov|forelle|thunfisch|\bfisch|\bpesce|salmone|\btonno|pescado|atun\b|\bzalm|\bvis\b|\bcarp\b|tonnetto|merluzzo|\bsardin[ae]\b|aringa|\bhering|seelachs/, nom: 'Poisson ou fruit de mer', groupe: 'animal', source: 'reg68', quoi: 'Du poisson ou des fruits de mer. Frais, il contient beaucoup d\'eau.', role: 'Apporte des protéines et des graisses.' },
  { id: 'insectes', re: /insectes?|larves?|insect/, nom: 'Insectes', groupe: 'animal', source: 'reg68', quoi: 'Des insectes d\'élevage, souvent séchés et broyés.', role: 'Apporte des protéines et des graisses.' },
  { id: 'viande', re: /poulets?\b|volailles?|dindes?\b|canards?\b|boeufs?\b|agneaux?\b|\bporcs?\b|lapins?\b|viandes?|gibier|cerf|sanglier|moutons?\b|\bveau\b|\boie\b|caille|autruche|kangourou|\bcheval\b|\bchair\b|chicken|poultry|turkey|\bduck|\bbeef|\blamb|\bpork|venison|\bmeat|buffle|bison|faisan|chevre|\bhuhn|hahnchen|geflugel|\brind|\blamm|\bente\b|\bpute|fleisch|\bpollo|manzo|\bcarne|tacchino|\bkip(filet)?\b|\brund\b|kalkoen|\benten|\bputen|hirsch|gevogelte|\bbacon\b|kaninchen|coniglio|conejo|maiale|agnello|anatra|cordero|\bcerdo|\bpavo\b|ternera|\bvacuno|frischhuhn|huhn\b|\bhuhner|schwein|pollame|\baves\b|selvaggina|\bcervo\b|cinghiale|\beend\b|eendenvlees|kippenvlees|rundvlees|\bkonijn|varkensvlees/, nom: 'Viande', groupe: 'animal', source: 'reg68', quoi: 'La viande ou des morceaux de l\'animal nommé. Fraîche, elle contient beaucoup d\'eau.', role: 'Apporte des protéines et des graisses.' },

  // ----- Protéines végétales, légumineuses -----
  { id: 'gluten', re: /gluten|kleber|glutine/, nom: 'Gluten de céréale', groupe: 'protveg', source: 'reg68', quoi: 'La partie riche en protéines du blé ou du maïs.', role: 'Apporte des protéines et donne de la tenue.' },
  { id: 'proteine-vegetale', re: /(proteines?|isolat|concentrat?)[a-z ]* (vegetales?|(de )?(pois|soja|riz|pomme de terre|lupin|mais|ble)\b)|(pea|soya?|potato|rice|wheat|corn|maize) proteins?|proteina di patate|kartoffeleiwei(ss|ß)|kartoffelprotein|erbsenprotein|sojaprotein|protein[ae] di (piselli|soia|patate|riso)|concentrato proteico di (patate|piselli|soia|riso)|proteinas? de (guisante|soja|patata|arroz)/, nom: 'Protéine végétale', groupe: 'protveg', source: 'reg68', quoi: 'Des protéines tirées d\'une plante : pois, soja, pomme de terre…', role: 'Apporte des protéines.' },
  { id: 'fibre-pois', re: /(fibres?|coques?|enveloppes?|cosses?) de (petits )?(pois|lentilles?)|(pea|lentil) (fibre|fiber|hull)/, nom: 'Fibre de légumineuse', groupe: 'fibre', source: 'reg68', quoi: 'La peau ou les fibres de pois ou de lentilles.', role: 'Apporte des fibres.' },
  { id: 'maltodextrine', re: /maltodextrin/, nom: 'Maltodextrine', groupe: 'cereale', source: 'reg68', quoi: 'De l\'amidon coupé en petits morceaux, en poudre.', role: 'Apporte de l\'énergie et donne de la texture.' },
  { id: 'amidon', re: /amidons?|fecules?|starch|tapioca|manioc|starke\b|tapioka|almidon|\bamido\b|zetmeel/, nom: 'Amidon ou fécule', groupe: 'cereale', source: 'reg68', quoi: 'La partie farineuse de céréales, de pommes de terre ou de pois.', role: 'Apporte de l\'énergie et donne de la tenue.' },
  { id: 'haricot-vert', re: /haricots? verts?|green beans?/, nom: 'Haricot vert', groupe: 'vegetal', source: 'reg68', quoi: 'Un légume frais ou séché.', role: 'Apporte des fibres.' },
  { id: 'legumineuse', re: /\bpois\b|lentilles?|feveroles?|\bfeves?\b|haricots?|\bsoja\b|\bsoia\b|\blupin|\bpeas?\b|erbsen|piselli|guisantes|lentils?|\bbeans?\b|chickpea|\bsoya?\b|\berwt(en)?\b|soja(meel|mehl|schroot)|\blinzen\b/, nom: 'Légumineuse', groupe: 'legumineuse', source: 'reg68', quoi: 'Une graine de la famille des pois, lentilles, haricots ou soja.', role: 'Apporte de l\'énergie, des protéines et des fibres.',
    note: { especes: ['chien'], rangMax: 3, pctMin: 10, texte: 'Aux États-Unis, des maladies du cœur ont été signalées chez des chiens nourris avec des aliments riches en pois ou en lentilles. Les autorités disent ne pas savoir s\'il y a un lien, et que ces ingrédients ne sont pas en cause en eux-mêmes, d\'après ce que l\'on sait.', source: 'fdaDcm' } },

  // ----- Fibres -----
  { id: 'betterave', re: /pulpes? de betterave|beet pulp|polpa di barbabietola|ruben(trocken)?schnitzel|rubenfaser|rubenpulpe|pulpa de remolacha/, nom: 'Pulpe de betterave', groupe: 'fibre', source: 'degodoy2013', quoi: 'Ce qui reste de la betterave quand on a enlevé le sucre.', role: 'Apporte des fibres.' },
  { id: 'cellulose', re: /lignocellulose|cellulose|lignine|miscanthus|lignozellulose|lignocellulosa|zellulose|celulosa|cellulosa/, nom: 'Cellulose', groupe: 'fibre', source: 'reg68', quoi: 'Une fibre tirée du bois ou d\'autres plantes.', role: 'Apporte des fibres, presque sans calories.' },
  { id: 'fos', re: /oligo-? ?(saccharides?|fructose)|fructo-|manno-|mannan|\bfos\b|\bmos\b|inuline|inulin|prebiotique/, nom: 'Fibres spéciales (inuline, FOS, MOS)', groupe: 'fibre', source: 'reg68', quoi: 'Des fibres tirées de la chicorée, de la betterave ou de levures.', role: 'Apporte des fibres que les bactéries de l\'intestin utilisent.' },
  { id: 'chicoree', re: /chicoree|chicory/, nom: 'Chicorée', groupe: 'fibre', source: 'reg68', quoi: 'La racine de chicorée, riche en fibres.', role: 'Apporte des fibres que les bactéries de l\'intestin utilisent.' },
  { id: 'psyllium', re: /psyllium/, nom: 'Psyllium', groupe: 'fibre', quoi: 'L\'enveloppe de petites graines.', role: 'Apporte des fibres qui gonflent dans l\'eau.' },
  { id: 'son', re: /\bsons? (de|d')|remoulages?|\bbran\b|middlings/, nom: 'Son ou remoulage', groupe: 'fibre', source: 'reg68', quoi: 'L\'enveloppe du grain de céréale, qui reste quand on fait la farine.', role: 'Apporte des fibres.' },
  { id: 'fibre-vegetale', re: /fibres?\b|\bfibres?|\bpulpes?\b/, nom: 'Fibre végétale', groupe: 'fibre', source: 'reg68', quoi: 'La partie fibreuse d\'une plante.', role: 'Apporte des fibres.' },
  { id: 'foin', re: /\bfoin|fleole|luzerne|graminees|\bhay\b|timothy|alfalfa|\bherbes? (de |des )?pr/, nom: 'Foin ou herbe séchée', groupe: 'fibre', source: 'reg68', quoi: 'De l\'herbe ou de la luzerne séchée.', role: 'Apporte des fibres longues, à bien mâcher.' },

  // ----- Sucres -----
  { id: 'sucre', re: /\bsucres?\b|caramel|melasse|glucose|dextrose|fructose|saccharose|\bsirop|xylose|\bmiel\b|\bsugar|sucrose|molasses|honey|honing|syrup/, nom: 'Sucre', groupe: 'sucre', source: 'reg68', quoi: 'Du sucre ajouté : sucre, sirop, caramel, miel…', role: 'Donne de la couleur, du goût ou de l\'énergie.' },

  // ----- Céréales et amidons -----
  { id: 'pomme-terre', re: /pommes? de terre|patates? douces?|potato|kartoffel|\bpatat[ae]s?\b|\bbatatas?\b|aardappel/, nom: 'Pomme de terre ou patate douce', groupe: 'cereale', source: 'reg68', quoi: 'De la pomme de terre ou de la patate douce, cuite ou séchée.', role: 'Apporte de l\'énergie.' },
  { id: 'cereale', re: /\bmai['’]?s\b|\bbles?\b|\briz\b|\borge\b|avoine|seigle|epeautre|\bfroment|kamut|boulgour|sorgho|millet|\bmilet\b|\bhirse|\bgierst|\bmiglio\b|\bpanico\b|\bmilo\b|\bdari\b|sorghum|\bpaddy\b|buckwheat|quinoa|sarrasin|\brice\b|\bwheat|\bmaize|\bcorn\b|barley|\boats?\b|oatmeal|\brye\b|\bavena\b|granturco|\breis\b|\brijst|granen|getreide|\briso\b|arroz|weizen|\bgerste|hafer|\btrigo|frumento|\borzo|\bmaiz|maisfutter|maismehl|reismehl|\bdinkel|\btarwe|\bhaver\b|\bgerst\b|\brogge\b|maismeel|roggen|cebada|\bsorgo\b|\bmijo\b|farines? de cereales?|cereales?/, nom: 'Céréale', groupe: 'cereale', source: 'reg68', quoi: 'Une céréale, entière ou en farine.', role: 'Apporte de l\'énergie.' },
  { id: 'alpiste', re: /alpiste|canary (grass )?seeds?|kanariensaat|glanzgras/, nom: 'Graine d\'alpiste', groupe: 'cereale', source: 'reg68', quoi: 'La petite graine d\'une herbe, l\'alpiste. On la donne surtout aux oiseaux.', role: 'Apporte surtout de l\'amidon.' },

  // ----- Levures, algues -----
  { id: 'champignons', re: /mai?take|shii?take|\breishi\b|champignons?/, nom: 'Champignon', groupe: 'vegetal', quoi: 'Un champignon, le plus souvent séché et en poudre.', role: 'L\'appli n\'évalue pas l\'effet annoncé.' },
  { id: 'levure', re: /levures?|yeast|\bgist\b|levadura|lievit[oi]|hefe|biergist|bakkersgist|saccharomyces|beta-?glucanes?/, nom: 'Levure', groupe: 'levure', source: 'reg68', quoi: 'Un champignon minuscule, comme celui de la bière ou du pain. Il n\'est plus vivant.', role: 'Apporte des protéines, des vitamines B et du goût.' },
  { id: 'algues', re: /algues?|spirulin[ae]|varech|kelp|seaweed|ascophyllum|laminaire|algen\b|\balghe\b|\balgas?\b|seetang/, nom: 'Algue', groupe: 'vegetal', source: 'reg68', quoi: 'Une algue séchée et broyée.', role: 'Apporte des minéraux.' },

  // ----- Minéraux -----
  { id: 'phosphates-sodium', re: /^(?!.*ascorbyl).*((tri)?polyphosphates?|phosphate (mono|di|tri)?-?(sodique|potassique)|phosphates? de (sodium|potassium)|sodium phosphate)/, nom: 'Phosphate de sodium ou de potassium', groupe: 'mineral', source: 'reg68', quoi: 'Un sel qui contient du phosphore et fond bien dans l\'eau.', role: 'Apporte du phosphore, aide à la texture.',
    note: { especes: ['chat'], texte: 'Chez le chat, de fortes doses de ces sels ont modifié le fonctionnement des reins dans des essais. Aucune donnée ne montre cet effet avec les aliments du commerce, et aucune limite n\'est fixée. L\'étiquette ne donne pas la dose.', source: 'laflamme2020' } },
  { id: 'phosphate-calcium', re: /phosphates?|dicalcique|bicalcique/, nom: 'Phosphate de calcium', groupe: 'mineral', source: 'reg68', quoi: 'Un minéral tiré d\'os ou de roches.', role: 'Apporte du calcium et du phosphore.' },
  { id: 'calcium', re: /carbonates? de calcium|calcium carbonate|calcium ?carbonat|carbonato (di|de) calcio|carbonato calcico|coquilles?/, nom: 'Carbonate de calcium', groupe: 'mineral', source: 'reg68', quoi: 'Du calcaire broyé ou des coquilles.', role: 'Apporte du calcium.' },
  { id: 'chlorure-potassium', re: /chlorures? de potassium|potassium chloride|kaliumchlorid|cloruro di potassio|cloruro de potasio/, nom: 'Chlorure de potassium', groupe: 'mineral', source: 'reg68', quoi: 'Un sel de potassium.', role: 'Apporte du potassium.' },
  { id: 'sel', re: /\bsels?\b|chlorures? de sodium|\bsalt\b|sodium chloride|^sale$|kochsalz|natriumchlorid/, nom: 'Sel', groupe: 'mineral', source: 'reg68', quoi: 'Le même sel que dans la cuisine.', role: 'Apporte du sodium et du goût.' },
  { id: 'mineral', re: /mineraux|mineral|sulfate de (calcium|magnesium)|(calcium|magnesium) sulfate|oxyde de magnesium|citrates?/, nom: 'Minéral', groupe: 'mineral', source: 'reg68', quoi: 'Un sel minéral.', role: 'Complète la recette en minéraux.' },

  // ----- Plantes, légumes, fruits -----
  { id: 'yucca', re: /yucca/, nom: 'Yucca', groupe: 'vegetal', source: 'reg68', quoi: 'Une plante du désert, en poudre ou en jus.', role: 'Ajoutée en petite quantité. L\'appli n\'évalue pas l\'effet annoncé.' },
  { id: 'lin', re: /graines? de lin\b|\blin\b|linseed|flaxseed|leinsaat|leinsamen|chia|semi di lino|\blino\b|linaza|semillas? de lino/, nom: 'Graine de lin ou de chia', groupe: 'vegetal', source: 'reg68', quoi: 'De petites graines riches en huile.', role: 'Apporte des fibres et des graisses.' },
  { id: 'graines-ol', re: /tournesol|arachides?|cacahou?ett?es?|cacahuetes?|\bpinda|zonnebloem|girasole|colza|sesame|sunflower|peanut|\bchanvre|chenevis|hemp ?seeds?|hanfsaat|hanfsamen|carthame|safflower|distelsaat|(?<!aspergillus )\bniger\b|nigersaat|\bnavette|rapeseed|\brape seeds?|\braps(saat)?\b|rubsen|sonnenblumen|erdnuss|sesam\b/, nom: 'Graine riche en huile', groupe: 'vegetal', source: 'reg68', quoi: 'Une graine riche en huile : tournesol, arachide…', role: 'Apporte surtout des graisses.' },
  { id: 'saule', re: /ecorce de saule|saule blanc|salix alba|willow bark|weidenrinde/, nom: 'Écorce de saule', groupe: 'vegetal', source: 'vcaSaule', quoi: 'L\'écorce d\'un arbre, le saule. C\'est d\'elle qu\'on a tiré l\'aspirine.', role: 'L\'étiquette ne dit pas pourquoi elle est là. L\'appli n\'évalue pas l\'effet annoncé.' },
  { id: 'arome-plante', re: /romarin|echinacee|hibiscus|\bcresson\b|farine de tagete|herbes (botaniques|deshydratees)|quillaja|\bthym\b|origan|persil|basilic|\bmenthe|sauge|curcuma|camomille|calendula|ortie|aneth|fenouil|fenugrec|pissenlit|the vert|rose d'inde|aloe|chardon|melisse|griffonia|passiflore|valeriane|harpagophytum|boswellia|cassis|plantain|bardane|artichaut|boldo|luzerne|gingembre|rosemary|parsley|thyme|marigold|turmeric|reglisse|propolis|herbe a chat|cataire|achillee|aubepine|pensee sauvage|salsepareille|fumeterre|cumin|\bcarvi\b|lapacho|camellia|boutons? de rose|catnip|souci\b|marjolaine|eucalyptus|ginseng|feuilles? de |racines? de |lavande|guimauve|petersilie|thymian|rosmarin|lowenzahn|echinacea|camomile|anis\b|cannelle|cinnamon|gruntee|katzenminze|brennnessel|ortica|kamille|camomilla|manzanilla|pfefferminz|tagetes|erba gatta|ringelblume|rosmarino|romero|prezzemolo|perejil/, nom: 'Plante ou extrait de plante', groupe: 'vegetal', source: 'reg68', quoi: 'Une plante séchée ou son extrait.', role: 'Son rôle dépend de la plante et l\'étiquette ne le dit pas. L\'appli n\'évalue pas l\'effet annoncé.' },
  { id: 'fruit', re: /pommes?\b|canneberges?|cranberr|airelles?|myrtilles?|bleuets?|framboises?|poires?\b|bananes?|raisins?\b|grenade|pomegranates?|agrumes?|citrons?|oranges?|\bmures?\b|\bapples?\b|blueberr|fruits?|ananas|papaye|mangue|noix de coco|\bcoconut\b|cynorr?hodon|eglantiers?|eglantine|argousier|sureau|\bbaies?\b|cerises?|abricots?|apfel|heidelbeer|mele\b|holunder|preiselbeer|\bbeeren|mirtill|arandanos?|manzanas?|\bmela\b|\bbirnen?\b|\bpera\b|\bappels?\b|\bkiwis?\b|bosbes|veenbes/, nom: 'Fruit', groupe: 'vegetal', source: 'reg68', quoi: 'Un fruit frais ou séché.', role: 'Apporte des fibres et du sucre naturel, souvent en petite quantité.' },
  { id: 'legume', re: /carottes?|epinards?|tomates?|potirons?|citrouilles?|courges?|courgettes?|brocolis?|\bchoux?\b|betteraves?|\bnavets?\b|celeri|asperges?|legumes?|carrots?|spinach|pumpkin|tomato|vegetables?|endives?|panais|topinambour|salade|oseille|poivron|concombre|\bail\b|oignons?|ciboulette|echalotes?|\bchives?\b|shallots?|schnittlauch|schalotten?|erba cipollina|scalogno|cebollino|chalota|bieslook|sjalot(ten)?|karotten|spinat|gemuse|carot[ae]|caroube|zanahorias?|espinacas?|spinaci|barbabietol[ae]|remolacha|topinambur|zucchin[ie]|kurbis|\bzucca\b|calabaza|pastinake|brokkoli|broccoli|\bmohren?\b|\bwortel(en|s)?\b|tomaa?t(en)?\b|spinazie|pompoen/, nom: 'Légume', groupe: 'vegetal', source: 'reg68', quoi: 'Un légume frais ou séché.', role: 'Apporte des fibres, souvent en petite quantité.' },

  // ----- Humectants, divers -----
  { id: 'glycerine', re: /glycerin|glycerol|glicerin/, nom: 'Glycérine', groupe: 'autre', source: 'reg68', quoi: 'Un liquide épais au goût légèrement sucré, tiré de graisses.', role: 'Garde un aliment moelleux, ou sert de base à un produit liquide.' },
  { id: 'humectant', re: /\bhumectants?\b/, nom: 'Humectant', groupe: 'autre', quoi: 'Une substance que l\'étiquette ne nomme pas. Elle dit seulement à quoi elle sert.', role: 'Garde l\'aliment moelleux.' },
  { id: 'bouillon', re: /bouillon|broth|jus de cuisson|bruhe|\bbrodo\b|\bcaldo\b/, nom: 'Bouillon', groupe: 'autre', quoi: 'L\'eau de cuisson de la viande ou du poisson.', role: 'Apporte de l\'eau et du goût.' },
  { id: 'vinaigre', re: /vinaigre|vinegar/, nom: 'Vinaigre', groupe: 'autre', source: 'reg68', quoi: 'Du vinaigre, comme celui de la cuisine.', role: 'Règle l\'acidité et donne du goût.' },
  { id: 'eau', re: /^eau\b|^water\b|^(trink)?wasser\b|^acqua\b|^agua\b/, nom: 'Eau', groupe: 'autre', quoi: 'De l\'eau ajoutée à la recette.', role: 'Rend l\'aliment humide.' },
];

// Substances ajoutées (additifs) : fonction d'après les groupes fonctionnels de l'annexe I du règlement (CE) n° 1831/2003.
// `code` : numéro E (étiquette des bases ouvertes). Les évaluations qui comptent dans la note sont dans rules.additives.
const VIT = 'Vitamine ajoutée (additif nutritionnel) pour compléter ce qu\'apportent les ingrédients.';
const OLIGO = 'ajouté en très petite quantité (oligo-élément, additif nutritionnel). Sa teneur maximale est fixée par la réglementation européenne.';
// Affichage regroupé des substances de même fonction (une seule explication)
export const lotsAdditifs = {
  vitamines: { nom: 'Vitamines', role: 'Ajoutées pour compléter la recette. Trop de vitamine A ou D n\'est pas souhaitable : un maximum est conseillé.', roleSansAD: 'Ajoutées pour compléter la recette.', source: 'fediaf' },
  oligo: { nom: 'Minéraux', role: 'Ajoutés en toute petite quantité pour compléter la recette (on les appelle aussi oligo-éléments). La loi européenne fixe un maximum.', source: 'fediaf' },
};
export const familleAdditif = {
  nutritionnel: 'Pour compléter la recette',
  conservation: 'Pour conserver',
  texture: 'Pour la texture',
  sensoriel: 'Pour la couleur, le goût ou l\'odeur',
  autre: 'Autres',
};
export const additifs = [
  { id: 'vit-a', lot: 'vitamines', re: /\b(?:vitamin(?:es?|as?)?\s|vit[. ]+)a\b|retinol/, nom: 'Vitamine A', famille: 'nutritionnel', role: VIT, source: 'fediaf', precision: 'La FEDIAF fixe un maximum à ne pas dépasser.' },
  { id: 'vit-d', lot: 'vitamines', re: /\b(?:vitamin(?:es?|as?)?\s|vit[. ]+)d ?[23]?\b|cholecalciferol/, nom: 'Vitamine D', famille: 'nutritionnel', role: VIT, source: 'fediaf', precision: 'La FEDIAF fixe un maximum à ne pas dépasser.' },
  { id: 'vit-e', lot: 'vitamines', re: /\b(?:vitamin(?:es?|as?)?\s|vit[. ]+)e\b/, nom: 'Vitamine E', famille: 'nutritionnel', role: VIT, source: 'reg1831' },
  { id: 'vit-c', lot: 'vitamines', re: /\b(?:vitamin(?:es?|as?)?\s|vit[. ]+)c\b/, nom: 'Vitamine C', famille: 'nutritionnel', role: VIT, source: 'reg1831' },
  { id: 'vit-k', lot: 'vitamines', re: /vitamine k ?\d?\b|menadione/, nom: 'Vitamine K', famille: 'nutritionnel', role: VIT, source: 'reg1831' },
  { id: 'vit-b', lot: 'vitamines', re: /vitamines? b ?\d*\b|vitamins? b ?\d*\b|thiamine?|riboflavine?|\bniacin|acide (folique|pantothenique|nicotinique)|(folic|pantothenic|nicotinic) acid|pantothenate|biotine|biotin\b|cobalamine|pyridoxine|\be101i?\b|\be375\b/, nom: 'Vitamines B', famille: 'nutritionnel', role: VIT, source: 'reg1831' },
  { id: 'choline', re: /choline/, nom: 'Choline', famille: 'nutritionnel', role: 'Proche des vitamines. Ajoutée pour compléter la recette.', source: 'reg1831' },
  { id: 'taurine', re: /taurin[ea]?\b/, nom: 'Taurine', famille: 'nutritionnel', role: 'Le chat en a besoin dans son alimentation, car son corps n\'en fabrique pas assez.', source: 'macdonald1984' },
  { id: 'aa', re: /\bmethionine|\blysine|tryptophane|threonine|arginine|amino ?acids?|acides? amines?/, nom: 'Acides aminés', famille: 'nutritionnel', role: 'De petits morceaux de protéines, ajoutés pour compléter la recette.', source: 'reg1831' },
  { id: 'carnitine', re: /carnitine/, nom: 'L-carnitine', famille: 'nutritionnel', role: 'Une substance classée avec les vitamines. L\'appli n\'évalue pas l\'effet annoncé.', source: 'reg1831' },
  { id: 'zinc', lot: 'oligo', re: /\bzin(c|co|k)\b|3b60\d/, nom: 'Zinc', famille: 'nutritionnel', role: `Zinc ${OLIGO}`, source: 'fediaf' },
  { id: 'cuivre', lot: 'oligo', re: /cuivre|copper|solfato di rame|cuivrique|3b40\d/, nom: 'Cuivre', famille: 'nutritionnel', role: `Cuivre ${OLIGO}`, source: 'fediaf' },
  { id: 'fer', lot: 'oligo', re: /\bfer\b|solfato di ferro|ferreux|ferrous|ferric|\biron\b|3b10\d/, nom: 'Fer', famille: 'nutritionnel', role: `Fer ${OLIGO}`, source: 'fediaf', sauf: /oxydes? de fer/ },
  { id: 'manganese', lot: 'oligo', re: /mangan|3b50\d/, nom: 'Manganèse', famille: 'nutritionnel', role: `Manganèse ${OLIGO}`, source: 'fediaf' },
  { id: 'iode', lot: 'oligo', re: /\biode\b|ioduro|iodure|iodate|lodate|iodide|lodide|iodine|3b20\d|potassium-iodide|\be916\b/, nom: 'Iode', famille: 'nutritionnel', role: `Iode ${OLIGO}`, source: 'fediaf' },
  { id: 'selenium', lot: 'oligo', re: /selenium|selenite|3b8\d\d?/, nom: 'Sélénium', famille: 'nutritionnel', role: `Sélénium ${OLIGO}`, source: 'fediaf' },

  { id: 'ethoxyquine', code: ['e324'], re: /ethoxyquine?/, nom: 'Éthoxyquine (E324)', famille: 'conservation', role: 'Évite que les graisses rancissent. Refusée en Europe dans l\'alimentation des animaux.', source: 'ethoxyquine' },
  { id: 'bha', code: ['e320'], re: /\bbha\b|butylhydroxyanisol|hydroxyanisole/, nom: 'BHA (E320)', famille: 'conservation', role: 'Évite que les graisses rancissent. Fabriqué en laboratoire.', source: 'efsaBhaAnimaux' },
  { id: 'bht', code: ['e321'], re: /\bbht\b|butylhydroxytoluene|hydroxytoluene/, nom: 'BHT (E321)', famille: 'conservation', role: 'Évite que les graisses rancissent. Fabriqué en laboratoire.', source: 'efsaBhtAnimaux' },
  { id: 'gallate', code: ['e310'], re: /gallate de propyle|propyl gallate/, nom: 'Gallate de propyle (E310)', famille: 'conservation', role: 'Évite que les graisses rancissent. Fabriqué en laboratoire.', source: 'efsaGallate' },
  { id: 'tocopherols', code: ['e306', 'e307', 'e308', 'e309'], re: /tocopherol/, sauf: /vitamin[ea]? e[^,;.]{0,30}tocopherol\w*/g, nom: 'Tocophérols (E306 à E309)', famille: 'conservation', role: 'Évitent que les graisses rancissent. Ils sont proches de la vitamine E.', source: 'reg1831' },
  { id: 'romarin-add', code: ['e392'], re: /extraits? de romarin/, nom: 'Extrait de romarin (E392)', famille: 'conservation', role: 'Évite que les graisses rancissent. Tiré du romarin.', source: 'reg1831' },
  { id: 'ascorbique', code: ['e300', 'e301', 'e304'], re: /acide ascorbique|ascorbate|ascorbyl/, nom: 'Acide ascorbique (E300)', famille: 'conservation', role: 'C\'est de la vitamine C. Elle aide à conserver l\'aliment.', source: 'reg1831' },
  { id: 'propionate', code: ['e280', 'e281', 'e282', 'e283'], re: /propionate|acide propionique|propionic acid/, nom: 'Acide propionique ou propionates (E280 à E283)', famille: 'conservation', role: 'Évite les moisissures.', source: 'efsaPropionates' },
  { id: 'sorbate', code: ['e200', 'e202'], re: /sorbate|acide sorbique|sorbic acid/, nom: 'Sorbate de potassium ou acide sorbique (E200, E202)', famille: 'conservation', role: 'Évite les moisissures.', source: 'efsaSorbate' },
  { id: 'phosphorique', code: ['e338'], re: /acide phosphorique|phosphoric acid/, nom: 'Acide phosphorique (E338)', famille: 'conservation', role: 'Règle l\'acidité et aide à conserver l\'aliment.', source: 'reg1831' },
  { id: 'benzoate', code: ['e210', 'e211'], re: /benzoate|acide benzoique/, nom: 'Benzoate ou acide benzoïque (E210, E211)', famille: 'conservation', role: 'Évite les moisissures et les bactéries.', source: 'reg1831' },
  { id: 'nitrite', code: ['e250'], re: /nitrite/, nom: 'Nitrite de sodium (E250)', famille: 'conservation', role: 'Évite les bactéries dans les aliments humides.', source: 'reg1831' },
  { id: 'citrique', code: ['e330'], re: /acide citrique|citric acid/, nom: 'Acide citrique (E330)', famille: 'conservation', role: 'Règle l\'acidité et aide à conserver les graisses. C\'est l\'acide du citron.', source: 'reg1831' },
  { id: 'antioxydants', re: /antioxygenes?|antioxydants?|anti-oxydants?|antioxidants?|antioxidationsmittel|antiossidant[ie]/, nom: 'Antioxydants', famille: 'conservation', anonyme: true, role: 'Évitent que les graisses rancissent. L\'étiquette ne dit pas lesquels, et c\'est autorisé : vous pouvez le demander au fabricant.', source: 'reg767' },
  { id: 'conservateurs', re: /conservateurs?|preservatives?|konservierungsstoffe?|konservierungsmittel|conservant[ie]s?\b/, nom: 'Conservateurs', famille: 'conservation', anonyme: true, role: 'Évitent les moisissures et les bactéries. L\'étiquette ne dit pas lesquels, et c\'est autorisé : vous pouvez le demander au fabricant.', source: 'reg767' },

  { id: 'epaississants', re: /epaississants?|gelifiants?|thickeners?|thickening agents?|gelling agents?|\bbinders?\b|\bbindemittel|geliermittel|verdickungsmittel|addensanti|gelificanti|espesantes|gelificantes/, nom: 'Épaississants ou gélifiants', famille: 'texture', anonyme: true, role: 'Donnent sa tenue à la gelée ou à la sauce. L\'étiquette ne dit pas lesquels, et c\'est autorisé : vous pouvez le demander au fabricant.', source: 'reg767' },
  { id: 'carraghenane', code: ['e407', 'e407a'], re: /carraghenanes?|carrageenan/, nom: 'Carraghénanes (E407)', famille: 'texture', role: 'Donne sa tenue à la gelée ou à la sauce. Vient d\'algues rouges.', source: 'efsaCarraghenanesAnimaux' },
  { id: 'cassia', code: ['e427'], re: /gomme (de )?cassia/, nom: 'Gomme cassia (E427)', famille: 'texture', role: 'Donne sa tenue à la gelée ou à la sauce. Vient d\'une graine.', source: 'reg1831' },
  { id: 'gommes', code: ['e410', 'e412', 'e414', 'e415', 'e417', 'e440', 'e401', 'e406'], re: /gommes? (de )?(guar|xanthane|arabique|caroube|tara)|(guar|xanthan|locust bean|tara) gum|guargummi|pectines?|agar|alginate/, nom: 'Gommes, pectines, alginates', famille: 'texture', role: 'Épaississent la sauce ou font la gelée. Viennent de plantes ou d\'algues.', source: 'reg1831' },
  { id: 'cellulose-add', code: ['e466', 'e461'], re: /cellulose microcristalline|carboxymethylcellulose|\be460\b/, nom: 'Cellulose (E460)', famille: 'texture', role: 'Une fibre qui épaissit.', source: 'reg1831' },
  { id: 'polyphosphates', code: ['e450', 'e450iii', 'e451', 'e452', 'e452vi'], re: null, nom: 'Phosphates (E450 à E452)', famille: 'texture', role: 'Des sels qui gardent l\'eau dans l\'aliment et aident à la texture.', source: 'reg1831' },
  { id: 'lecithine', code: ['e322', 'e322i'], re: /lecithine|lecithin/, nom: 'Lécithine (E322)', famille: 'texture', role: 'Aide l\'eau et les graisses à se mélanger.', source: 'reg1831' },
  { id: 'glycerol-add', code: ['e422'], re: null, nom: 'Glycérol (E422)', famille: 'texture', role: 'Garde l\'aliment moelleux.', source: 'reg68' },
  { id: 'propylene', code: ['e1520'], re: /propylene glycol/, nom: 'Propylène glycol (E1520)', famille: 'texture', role: 'Garde l\'aliment moelleux.', source: 'reg68' },
  { id: 'argiles', code: ['e558', 'e559', 'e551'], re: /bentonite|clinoptilolite|kaolin|sepiolite|silice/, nom: 'Anti-collants (argiles, silice)', famille: 'texture', role: 'Évitent que les grains collent entre eux.', source: 'reg1831' },
  { id: 'gelatine-add', code: ['e428', 'e441'], re: null, nom: 'Gélatine', famille: 'texture', role: 'Fait la gelée.', source: 'reg68' },

  { id: 'dioxyde-titane', code: ['e171'], re: /dioxyde de titane|titanium dioxide/, nom: 'Dioxyde de titane (E171)', famille: 'sensoriel', role: 'Colorant blanc. Refusé en Europe dans l\'alimentation de tous les animaux.', source: 'tio2Animaux' },
  { id: 'tartrazine', code: ['e102'], re: /tartrazine/, nom: 'Tartrazine (E102)', famille: 'sensoriel', role: 'Colorant jaune. Il ne sert qu\'à la couleur.', source: 'efsaTartrazine' },
  { id: 'e110', code: ['e110'], re: /jaune orange s|sunset yellow/, nom: 'Jaune orangé S (E110)', famille: 'sensoriel', role: 'Colorant orange. Il ne sert qu\'à la couleur.', source: 'efsaE110' },
  { id: 'e124', code: ['e124'], re: /ponceau 4r/, nom: 'Ponceau 4R (E124)', famille: 'sensoriel', role: 'Colorant rouge. Il ne sert qu\'à la couleur.', source: 'efsaE124' },
  { id: 'e129', code: ['e129'], re: /rouge allura|allura red/, nom: 'Rouge allura AC (E129)', famille: 'sensoriel', role: 'Colorant rouge. Il ne sert qu\'à la couleur.', source: 'efsaE129' },
  { id: 'oxydes-fer', code: ['e172', 'e172ii'], re: /oxydes? de fer/, nom: 'Oxydes de fer (E172)', famille: 'sensoriel', role: 'Colorant minéral. Il ne sert qu\'à la couleur.', source: 'reg1831' },
  { id: 'colorants-nommes', code: ['e122', 'e131', 'e132', 'e133', 'e150a', 'e150c', 'e150d', 'e160a', 'e160b', 'e162', 'e141', 'e153'], re: /azorubine|bleu (brillant|patente)|bleu brillant fcf/, nom: 'Colorant', famille: 'sensoriel', role: 'Il ne sert qu\'à la couleur.', source: 'reg1831' },
  { id: 'glutamate', code: ['e621'], re: /glutamate/, nom: 'Glutamate (E621)', famille: 'sensoriel', role: 'Donne plus de goût.', source: 'reg1831' },
  { id: 'colorants', re: /colorants?|colou?rants?|farbstoffe?|\bcolou?rs?\b|\bcolou?ring\b/, nom: 'Colorants', famille: 'sensoriel', anonyme: true, role: 'Ils ne servent qu\'à la couleur. L\'étiquette ne dit pas lesquels, et c\'est autorisé : vous pouvez le demander au fabricant.', source: 'reg767' },
  { id: 'aromes', re: /aromes?\b|aromatisants?|flavou?rings?|flavou?rs?\b|aromastoffe?|palatants?|facteurs? d['’ ]?appetence/, nom: 'Arômes', famille: 'sensoriel', anonyme: true, role: 'Donnent plus d\'odeur ou de goût. L\'étiquette ne dit pas lesquels, et c\'est autorisé.', source: 'reg767' },
  { id: 'probiotiques', re: /enterococcus|lactobacillus|bacillus|probiotique|bifidobacterium/, nom: 'Micro-organismes', famille: 'autre', role: 'Des bactéries ajoutées par le fabricant. L\'appli n\'évalue pas l\'effet annoncé.', source: 'reg1831' },
  { id: 'edulcorant', code: ['e420', 'e967'], re: null, nom: 'Édulcorant (E420, E967)', famille: 'sensoriel', role: 'Donne un goût sucré ou garde l\'aliment moelleux.', source: 'reg1831' },
  { id: 'chlorures', code: ['e510'], re: /chlorure d'ammonium/, nom: 'Chlorure d\'ammonium', famille: 'autre', role: 'Un sel ajouté par le fabricant, pour un usage indiqué sur l\'étiquette.', source: 'reg1831' },
];

// Produits de soin : fonction usuelle de l'ingrédient dans un cosmétique (inventaire européen des ingrédients cosmétiques, décision 2006/257/CE).
export const glossaireSoins = [
  { id: 's-vague', re: /base (lavante|lactee|aqueuse)|^agents? |tensioactifs? doux|excipients?|^conservateurs?$|^emulsifiants?\b/, nom: 'Mélange non détaillé', categorie: true, source: 'codeConso', quoi: 'Un mélange dont l\'étiquette ne dit pas ce qu\'il contient.', role: 'On ne peut pas le savoir sans la liste complète.' },
  { id: 's-arome', re: /arome/, nom: 'Arôme', source: 'inci', quoi: 'Une substance ajoutée pour l\'odeur ou le goût.', role: 'Donne de l\'odeur ou du goût.' },
  { id: 's-fleurs', re: /essences? florales?|fleurs? de bach/, nom: 'Préparation de fleurs', quoi: 'De l\'eau dans laquelle des fleurs ont trempé, très diluée.', role: 'L\'appli n\'évalue pas l\'effet annoncé.' },
  { id: 's-goudron', re: /goudron|huile de cade|coal tar/, nom: 'Goudron de bois', source: 'carlotti2005', quoi: 'Un liquide sombre obtenu en chauffant du bois.', role: 'Donne une odeur forte. À ne pas utiliser chez le chat.' },
  { id: 's-ail', re: /^(ail|oignon)\b/, nom: 'Ail ou oignon', source: 'allium', quoi: 'Une plante au goût fort.', role: 'L\'appli n\'évalue pas l\'effet annoncé. Avalé, il est signalé comme toxique pour le chien et le chat.' },
  { id: 's-savon', re: /saponifi(?!cation)/, nom: 'Savon', source: 'inci', quoi: 'Une huile transformée en savon.', role: 'Lave et fait mousser.' },
  { id: 's-soude', re: /soude\b/, nom: 'Soude', source: 'inci', quoi: 'Une base utilisée pour fabriquer le savon.', role: 'Transforme les huiles en savon pendant la fabrication.' },
  { id: 's-amidon', re: /amidon|maltodextrine|starch/, nom: 'Amidon', source: 'inci', quoi: 'Une poudre tirée d\'une céréale ou d\'un tubercule.', role: 'Donne de la texture et absorbe.' },
  { id: 's-ess', re: /huiles? essentielles?|essential oil/, nom: 'Huile essentielle', source: 'pdsaHuiles', quoi: 'Un extrait de plante très concentré.', role: 'Parfume. Certaines sont toxiques pour les animaux, surtout le chat.' },
  { id: 's-parfum', re: /parfum|fragrance|linalo+l|limonene|geraniol|citronellol|\bcitral\b/, nom: 'Parfum ou composant parfumé', source: 'sccsParfums', quoi: 'Une substance qui sent bon.', role: 'Parfume. Peut provoquer des allergies de peau chez l\'humain. Peu étudié chez l\'animal.' },
  { id: 's-hydrolat', re: /eau florale|hydrolat|eau (aromatisee )?de (rose|bleuet|feuille|fruit|fleur)|(flower|stem|leaf)[a-z\/ ]* water|infusion/, nom: 'Eau florale', source: 'inci', quoi: 'De l\'eau parfumée par une plante.', role: 'Sert de base au produit.' },
  { id: 's-eau', re: /^eau\b|\baqua\b|^water/, nom: 'Base liquide', source: 'inci', quoi: 'Eau.', role: 'Dilue et dissout les autres ingrédients.' },
  { id: 's-sls', re: /lauryl ?sulfate|laurylsulfate|laureth sulfate/, nom: 'Produit lavant (sulfate)', source: 'inci', quoi: 'Un produit lavant.', role: 'Lave et fait mousser.' },
  { id: 's-tensio', re: /glucoside|betaine|coco-?sulfate|glutamate|isethionate|undeceth|glyceryl laurate|savon|sodium cocoate|potassium oleate|peg-\d+|polysorbate/, nom: 'Produit lavant', source: 'inci', quoi: 'Un produit lavant, ou qui aide l\'eau et l\'huile à se mélanger.', role: 'Lave, ou mélange l\'eau et l\'huile.' },
  { id: 's-demelant', re: /behentrimonium|cetrimonium|quaternium/, nom: 'Démêlant', source: 'inci', quoi: 'Un produit qui rend le poil plus lisse.', role: 'Aide à démêler.' },
  { id: 's-conserv', re: /benzoate|(?<!poly)sorbate|alcool benzylique|benzyl alcohol|dehydroaceti|phenoxyethanol|acide (benzoique|sorbique)|parabene?|isothiazolinone|formaldehyde/, nom: 'Conservateur', source: 'inci', quoi: 'Une substance qui conserve le produit après ouverture.', role: 'Évite les moisissures et les bactéries.' },
  { id: 's-ferment-radis', re: /ferment de radis|radish root ferment|leuconostoc/, nom: 'Ferment de radis', source: 'cosmileRadis', quoi: 'Le liquide obtenu en faisant fermenter de la racine de radis avec des bactéries, puis filtré.', role: 'Classé comme agent antimicrobien : limite le développement des microbes.' },
  { id: 's-ph', re: /acide citrique|citric acid|hydroxyde de sodium|sodium hydroxide|acide lactique|vinaigre|acetum/, nom: 'Règle l\'acidité', source: 'inci', quoi: 'Un acide, ou son contraire, en petite quantité.', role: 'Règle l\'acidité du produit.' },
  { id: 's-epaiss', re: /gomme|xanthan|carragh?enane|alkyl glucosides|cellulose|inuline/, nom: 'Épaississant', source: 'inci', quoi: 'Une gomme ou une fibre de plante.', role: 'Épaissit le produit.' },
  { id: 's-vite', re: /vitamine? e\b|tocopher/, nom: 'Vitamine E', source: 'inci', quoi: 'Une vitamine qui se mélange aux huiles.', role: 'Évite que les huiles rancissent.' },
  { id: 's-humect', re: /glycerin|glycerol|sorbitol|panthenol|allantoin|provitamine b5|propylene glycol/, nom: 'Retient l\'eau', source: 'inci', quoi: 'Une substance qui retient l\'eau.', role: 'Évite que le produit sèche.' },
  { id: 's-gras-vague', re: /^huiles? vegetal(?:es?|s)?( biologiques?| bio)?$/, nom: 'Huiles végétales', source: 'inci', quoi: 'Des huiles tirées de plantes. L\'étiquette ne dit pas lesquelles.', role: 'Texture grasse, mais l\'étiquette ne dit pas quelles huiles.' },
  { id: 's-gras', re: /huiles?|beurre|karite|triglyceride|\boil\b|butter|macerat|\bcires?\b|\bcera\b|lanoline/, nom: 'Huile, beurre ou cire', source: 'inci', quoi: 'Une huile, un beurre ou une cire.', role: 'Donne une texture grasse. Dans un savon, elle est transformée en savon.' },
  { id: 's-alcool', re: /alcool denat|alcohol denat|^alco(ol|hol)$/, nom: 'Alcool', source: 'inci', quoi: 'De l\'alcool rendu impropre à la boisson.', role: 'Mélange les ingrédients et sèche vite.' },
  { id: 's-zinc', re: /oxyde de zinc|zinc oxide/, nom: 'Oxyde de zinc', source: 'vcaSoins', quoi: 'Une poudre blanche à base de zinc.', role: 'Forme une couche blanche sur la peau. L\'animal ne doit pas l\'avaler.' },
  { id: 's-citrate-zinc', re: /citrate de zinc|zinc citrate/, nom: 'Sel de zinc', quoi: 'Un sel qui contient du zinc, utilisé dans des dentifrices.', role: 'L\'appli n\'évalue pas l\'effet annoncé.' },
  { id: 's-sel', re: /chlorures? de sodium|sodium chloride|\bsels?\b/, nom: 'Sel', source: 'inci', quoi: 'Le même sel que dans la cuisine.', role: 'Épaissit le produit.' },
  { id: 's-mineral', re: /ricinoleate|carbonate de calcium|argile|bicarbonate|diatom|kaolin|silice/, nom: 'Poudre ou sel minéral', source: 'inci', quoi: 'Une poudre minérale.', role: 'Nettoie en frottant, absorbe ou protège, selon la poudre.' },
  { id: 's-miel', re: /\bmiel\b|\bmel\b|propolis|gelee royale/, nom: 'Produit de la ruche', source: 'inci', quoi: 'Du miel, de la propolis ou de la gelée royale.', role: 'Donne de la texture et de l\'odeur.' },
  { id: 's-proteine', re: /proteines?|keratine/, nom: 'Protéine', source: 'inci', quoi: 'Une protéine de plante ou d\'animal.', role: 'Se dépose sur le poil.' },
  { id: 's-saule', re: /ecorce de saule|saule blanc|salix alba|willow bark|weidenrinde/, nom: 'Écorce de saule', source: 'vcaSaule', quoi: 'L\'écorce d\'un arbre, le saule. C\'est d\'elle qu\'on a tiré l\'aspirine.', role: 'L\'étiquette ne dit pas pourquoi elle est là. L\'appli n\'évalue pas l\'effet annoncé.' },
  { id: 's-plante', re: /extraits?|(leaf|flower|fruit|seed|root) extract|(poudre|jus) d|aloe|calendula|avoine|camomille|ortie|lavande|\bthym\b|\bmenthe\b|romarin|fenugrec|guimauve|neem|bleuet/, nom: 'Plante ou extrait de plante', source: 'inci', quoi: 'Une plante en poudre ou son extrait.', role: 'Son rôle dépend de la plante et l\'étiquette ne le dit pas. L\'appli n\'évalue pas l\'effet annoncé.' },
];

// Litières : ce que fait la matière. Poussière et parfum : voir les règles et leurs sources dans rules.litter.
export const glossaireLitieres = [
  { id: 'l-argile', re: /bentonite|argile|attapulgite|sepiolite|clay|hormite|palygorskite/, nom: 'Argile minérale', quoi: 'Une roche tendre broyée en grains.', role: 'Absorbe l\'urine. Certaines forment des blocs.' },
  { id: 'l-silice', re: /silice|silica/, nom: 'Silice', quoi: 'Un minéral en grains pleins de petits trous.', role: 'Absorbe l\'urine.' },
  { id: 'l-parfum', re: /parfum|lavande|fragrance|senteur/, nom: 'Parfum', source: 'merckBronches', quoi: 'Une substance qui sent bon.', role: 'Couvre les odeurs. L\'appli la signale, car certains chats y sont sensibles.' },
  { id: 'l-vegetal', re: /bois|chanvre|\blin\b|paille|mais\b|\bble\b|papier|cellulose|tofu|coco|wood|paper|corn|\bpin\b|resineux|vegetal|hetre|peuplier|tremble|bouleau|chene|epicea|meleze|douglas|sapin|cedre|feuillus|aspen|beech|poplar|birch|spruce|sciure|copeaux/, nom: 'Matière végétale', quoi: 'Des fibres ou des granulés de plantes ou de bois.', role: 'Absorbe l\'urine.' },
  { id: 'l-charbon', re: /charbon|carbon/, nom: 'Charbon', quoi: 'Une poudre pleine de petits trous.', role: 'Retient des odeurs.' },
];
