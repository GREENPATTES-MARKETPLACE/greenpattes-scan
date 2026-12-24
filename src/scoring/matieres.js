// Accessoires et jouets : ce que l'on sait de chaque matière, avec la source. Des faits, jamais une note « planète »
// (directive (UE) 2024/825 : pas de label environnemental maison, pas d'allégation générique).
// `re` : texte normalisé (minuscules, sans accents). Une matière sans certitude n'est pas commentée.
import { norm } from './texte.js';
export const matieres = [
  { id: 'simili', re: /simili ?cuir|cuir (synthetique|vegan)|faux cuir|imitation cuir/, nom: 'Simili cuir', type: 'inconnue', texte: 'Ce n\'est pas du cuir. L\'étiquette ne dit pas en quoi il est fait : demandez au vendeur s\'il contient du PVC.' },
  { id: 'cuir-vegetal', re: /cuir[^,;]{0,40}tannage vegetal|tannage vegetal/, nom: 'Cuir à tannage végétal', type: 'animale', texte: 'Peau d\'animal, tannée avec des plantes selon le vendeur.', source: 'ademeBiosource' },
  { id: 'cuir', re: /\bcuirs?\b|leather/, nom: 'Cuir', type: 'animale', texte: 'Peau d\'animal tannée. On utilise souvent du chrome pour le tannage. L\'étiquette ne dit pas si c\'est le cas ici.', source: 'ademeLook' },
  { id: 'nylon', re: /nylon|polyamide/, nom: 'Nylon (polyamide)', type: 'petrole', texte: 'Matière fabriquée à partir de pétrole. Au lavage, elle perd de minuscules fibres de plastique.', source: 'ademeLook' },
  { id: 'polyester', re: /polyester/, nom: 'Polyester', type: 'petrole', texte: 'Matière fabriquée à partir de pétrole. Au lavage, elle perd de minuscules fibres de plastique.', source: 'ademeLook' },
  { id: 'acrylique', re: /acrylique|elasthanne|lycra/, nom: 'Acrylique ou élasthanne', type: 'petrole', texte: 'Matière fabriquée à partir de pétrole.', source: 'ademeLook' },
  { id: 'plastique', re: /plastique|\bpvc\b|vinyle|polypropylene|polyethylene|\btpr\b|\babs\b|plastic/, nom: 'Plastique', type: 'petrole-probable', texte: 'L\'étiquette ne donne pas toujours le type exact de plastique.' },
  { id: 'viscose', re: /viscose|bambou (cellulosique|viscose)|fibres? de bambou|cellulosique|lyocell|modal\b/, nom: 'Fibre fabriquée à partir de plantes', type: 'fabriquee', texte: 'La plante est transformée en usine pour en faire un fil. L\'étiquette ne détaille pas le procédé.' },
  { id: 'ricin', re: /[^,;]*huile de ricin/, nom: 'Fibres tirées de l\'huile de ricin', type: 'fabriquee', texte: 'La matière de départ est une plante, transformée en usine. L\'étiquette ne dit pas quelle matière on obtient.' },
  { id: 'coton', re: /coton|cotton/, nom: 'Coton', type: 'vegetale', texte: 'Matière naturelle, tirée d\'une plante.', source: 'ademeLook' },
  { id: 'lin-chanvre', re: /chanvre|\blin\b|\bjute\b|hemp/, nom: 'Lin, chanvre ou jute', type: 'vegetale', texte: 'Matière naturelle, tirée d\'une plante.', source: 'ademeBiosource' },
  { id: 'laine', re: /\blaine|wool/, nom: 'Laine', type: 'animale', texte: 'Matière naturelle, tirée du poil d\'un animal.', source: 'refashion' },
  { id: 'caoutchouc-nat', re: /caoutchouc naturel|latex d'hevea|hevea/, nom: 'Caoutchouc naturel', type: 'vegetale', texte: 'Matière naturelle, tirée de la sève d\'un arbre, l\'hévéa.', source: 'ademeLook' },
  { id: 'caoutchouc', re: /caoutchouc|rubber/, nom: 'Caoutchouc', type: 'inconnue', texte: 'L\'étiquette ne dit pas s\'il est naturel ou fabriqué.' },
  { id: 'bois', re: /\bbois\b|\bhetre\b|bambou|\bwood/, nom: 'Bois', type: 'vegetale', texte: 'Matière naturelle, tirée d\'un arbre ou d\'une plante.', source: 'ademeBiosource' },
  { id: 'carton', re: /carton|papier|kraft|paper/, nom: 'Carton ou papier', type: 'vegetale', texte: 'Matière tirée du bois.' },
  { id: 'fibres-veg', re: /fibres? vegetales?|herbe a chat|cataire|nepeta|sisal|fibres? de coco/, nom: 'Fibres de plantes', type: 'vegetale', texte: 'Matière naturelle, tirée de plantes.', source: 'ademeBiosource' },
  { id: 'feutrine', re: /feutrine|feutre/, nom: 'Feutrine', type: 'inconnue', texte: 'Un tissu de fibres pressées. L\'étiquette ne dit pas si c\'est de la laine ou une fibre fabriquée en usine.' },
  { id: 'tissu', re: /tissu|textile|toile|sangle/, nom: 'Tissu', type: 'inconnue', texte: 'L\'étiquette ne dit pas de quelle fibre il est fait.' },
  { id: 'ruban', re: /rubans?\b/, nom: 'Ruban', type: 'inconnue', texte: 'L\'étiquette ne dit pas de quelle fibre il est fait.' },
  { id: 'elastique', re: /elastiques?/, nom: 'Élastique', type: 'inconnue', texte: 'L\'étiquette ne dit pas en quoi il est fait.' },
  { id: 'electronique', re: /electroniques?|pile bouton|batterie|\bled\b/, nom: 'Électronique ou pile', type: 'autre', texte: 'À rapporter en magasin ou en déchetterie quand l\'objet ne sert plus.' },
  { id: 'graines', re: /graines?|terreau/, nom: 'Graines ou terreau', type: 'vegetale', texte: 'À faire pousser, selon le vendeur.' },
  { id: 'silicone', re: /silicone/, nom: 'Silicone', type: 'autre', texte: 'Matière souple fabriquée en usine.' },
  { id: 'metal', re: /\bacier|\binox|metal|metallique|aluminium|cuivre|laiton|bouclerie|visserie|steel/, nom: 'Métal', type: 'metal', texte: 'L\'étiquette indique des pièces en métal.', precisions: [[/nickel/, 'L\'étiquette cite du nickel : il peut y en avoir sur les pièces en métal. Chez l\'humain, le nickel peut donner des allergies de peau.', 'nickel'], [/\binox|inoxydable/, 'Acier inoxydable, selon l\'étiquette.']] },
  { id: 'ceramique', re: /ceramique|gres\b|porcelaine/, nom: 'Céramique', type: 'autre', texte: 'Terre cuite.' },
];
export const typesMatiere = {
  vegetale: { label: 'Origine végétale', renouvelable: true },
  animale: { label: 'Origine animale', renouvelable: true },
  fabriquee: { label: 'Transformée en usine' },
  petrole: { label: 'Tirée du pétrole' },
  'petrole-probable': { label: 'Plastique' },
  metal: { label: 'Métal' },
  autre: { label: 'Autre matière' },
  inconnue: { label: 'Matière non précisée' },
};

/** Matières citées par l'étiquette, dans l'ordre, avec la part recyclée ou le label déclarés. */
export function lireMatieres(texteNormalise, sources, etiquette = true) {
  const autres = [];
  const morceaux = String(texteNormalise).split(/[,;/|]+/).map((t) => t.trim()).filter(Boolean);
  const vues = new Map();
  for (const brut of morceaux) {
    const t = norm(brut);
    let reste = t; let connu = false;
    for (const m of matieres) {
      if (!m.re.test(reste)) continue;
      // « sangle nylon », « tissu en coton » : la fibre est connue, pas besoin de la ligne « tissu »
      if (m.id === 'tissu' && connu) continue;
      connu = true;
      if (!vues.has(m.id)) {
        const s = m.source && sources[m.source];
        vues.set(m.id, { id: m.id, nom: m.nom, type: m.type, typeLabel: typesMatiere[m.type].label, texte: m.texte, recycle: false, source: s ? { key: m.source, titre: s.titre, court: s.court, url: s.url } : null, plus: [] });
      }
      for (const [re, texte, cle] of m.precisions || []) {
        const v = vues.get(m.id); const k = cle && sources[cle];
        if (re.test(t) && !v.plus.some((x) => x.texte === texte)) v.plus.push({ texte, source: k ? { key: cle, titre: k.titre, court: k.court, url: k.url } : null });
      }
      if (/recycle(?!r)|upcycl/.test(t)) vues.get(m.id).recycle = true;
      if (/reexploit|reemploi|reutilis|chutes? de/.test(t)) vues.get(m.id).reutilise = true;
      reste = reste.replace(m.re, ' ');
    }
    // Citée par l'étiquette mais inconnue de l'appli : dite telle quelle, jamais passée sous silence
    if (!connu && etiquette && t.length > 2 && t.length < 60 && !/^(rivets?|fils? de couture|boucles?|mousqueton|anneau|grelot|visserie|couture)/.test(t)) autres.push(brut);
  }
  return { liste: [...vues.values()], autres };
}
