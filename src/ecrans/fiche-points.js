// Qualités et points de vigilance d'une fiche (structure demandée par Chloé le 21/12/2026) : une ligne par point,
// courte et lisible d'un coup d'œil. Le détail et la source s'ouvrent au toucher.
import rules from '../scoring/rules.js';
import { esc, icones } from '../ui.js';
import { lienSource } from './fiche-blocs.js';

const trait = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const DESSINS = {
  proteines: trait('<path d="M13.5 13.5 8 19"/><circle cx="6.5" cy="19.5" r="1.8"/><path d="M10.5 12.5c-1.5-3 .5-8 5-8.5 3-.3 5 2 4.5 5-.6 4.5-5.5 6.5-8.5 5z"/>'),
  graisses: trait('<path d="M12 3.5c3.5 4.2 5.5 7.2 5.5 10a5.5 5.5 0 0 1-11 0c0-2.8 2-5.8 5.5-10z"/><path d="M9.5 14a2.5 2.5 0 0 0 2.5 2.5"/>'),
  fibres: trait('<path d="M12 21V8M12 12c-3 0-4.5-1.5-4.5-4.5C10.5 7.5 12 9 12 12zM12 16c3 0 4.5-1.5 4.5-4.5-3 0-4.5 1.5-4.5 4.5zM12 8c0-2 .8-3.5 2-5"/>'),
  sucre: trait('<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/>'),
  additif: trait('<path d="M10 3h4M10.5 3v6L5.5 18a2 2 0 0 0 1.8 3h9.4a2 2 0 0 0 1.8-3l-5-9V3"/><path d="M8 15h8"/>'),
  liste: trait('<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r=".8"/><circle cx="4.5" cy="12" r=".8"/><circle cx="4.5" cy="18" r=".8"/>'),
  quantite: trait('<path d="M12 3v18M5 7h14"/><path d="m5 7-2.5 6.5a2.7 2.7 0 0 0 5 0zM19 7l-2.5 6.5a2.7 2.7 0 0 0 5 0z"/>'),
  matiere: trait('<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 12.5 9 5 9-5"/>'),
  piece: trait('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/>'),
  lieu: trait('<path d="M12 21c4.5-4.8 7-8.3 7-11.5a7 7 0 0 0-14 0C5 12.7 7.5 16.2 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'),
  emballage: trait('<path d="M4 8.5 12 4l8 4.5v8L12 21l-8-4.5z"/><path d="M4 8.5 12 13l8-4.5M12 13v8M8 6.2l8 4.5"/>'),
  label: trait('<circle cx="12" cy="9" r="5.5"/><path d="m8.5 13.5-1.5 7 5-2.5 5 2.5-1.5-7"/><path d="m10 9 1.5 1.5L14.5 7.5"/>'),
  tri: trait('<path d="M5 7h14M9.5 7V4.5h5V7M7 7l1 13h8l1-13M10.5 11v5M13.5 11v5"/>'),
};
const dessin = (p) => {
  const t = p.titre;
  if (p.alerte) return icones.alerte;
  if (/protéines/i.test(t)) return DESSINS.proteines;
  if (/^Graisses/.test(t)) return DESSINS.graisses;
  if (/^Fibres|fibres longues/.test(t)) return DESSINS.fibres;
  if (/^parfum|huiles? essentielle/i.test(t)) return DESSINS.graisses;
  if (/muesli|graines|mélange/i.test(t)) return DESSINS.liste;
  if (/sucre/i.test(t)) return DESSINS.sucre;
  if (/animal|^pour (le|la|l')/i.test(t)) return icones.pattes;
  if (/quantité/i.test(t)) return DESSINS.quantite;
  if (/étiquette|liste|ingrédients/i.test(t)) return DESSINS.liste;
  if (/petites pièces|pile/i.test(t)) return DESSINS.piece;
  if (/matière|litière|bois|poussière|pvc|phtalates/i.test(t)) return DESSINS.matiere;
  return DESSINS.additif;
};

const majuscule = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
/** Titre et phrase courte tirés du texte complet quand la règle n'en donne pas. */
function couper(texte) {
  const m = texte.match(/^([^:.]{3,60}?) ?: ?(.+)$/);
  if (m) return { titre: majuscule(m[1].trim()), court: majuscule(m[2].split('. ')[0].replace(/\.$/, '')) };
  const [a, ...b] = texte.split('. ');
  return { titre: a.replace(/\.$/, ''), court: (b[0] || '').replace(/\.$/, '') };
}
/** Détail sans répéter le titre qu'on vient de toucher. */
const sansTitre = (texte, titre) => (texte.startsWith(`${titre} : `) ? majuscule(texte.slice(titre.length + 3)) : texte);
function point(n, plus = {}) {
  const t = n.titre ? { titre: n.titre, court: n.court } : couper(n.text);
  // Une qualité sans source n'a rien de plus à dire : pas de détail vide de sens à ouvrir
  return { ...t, valeur: n.valeur, curseur: n.curseur, leger: n.leger, texte: n.type === 'plus' && !n.source ? '' : sansTitre(n.text, t.titre), source: n.source, ...plus };
}
const feminin = (t) => /^(huile|perméthrine|noix)/i.test(t);

/** { qualites, vigilances, infos } : tout ce qui compte dans la note ou dans une alerte, sans rien cacher. */
export function pointsFiche(r) {
  const qualites = []; const vigilances = []; const infos = [];
  const P = r.plafond;
  const limite = (cause) => (P?.cause === cause ? ` ${rules.texts.limite.replace('{cap}', P.score).replace('{sum}', P.sans)}` : '');
  // Substances signalées, d'abord : ce sont les points les plus importants
  const signalees = (r.alerts || []).filter((a) => a.type === 'toxique');
  for (const a of signalees) {
    const brut = (a.nom || a.substance).replace(/^(de l'|de la |du |des |un |une )/, '').replace(/ ou (de l'|de la |du |des )/g, ' ou ');
    // Mot lu dans une autre langue (« løk ») : son nom français entre parenthèses
    const enFrancais = String(a.nom || '').split(', ').map((m) => rules.substancesFr?.[m.toLowerCase()]).filter(Boolean);
    const titre = majuscule(enFrancais.length ? `${brut} (${[...new Set(enFrancais)].join(', ')})` : brut);
    vigilances.push({ titre, court: `${a.parNom ? `Annoncé${feminin(titre) ? 'e' : ''} par le nom du produit. ` : ''}${a.court || `Signalé${feminin(titre) ? 'e' : ''} comme toxique pour ${(a.especes || []).map((e) => rules.species[e].article).join(' et ')}`}`, texte: `${a.text}${limite('substance')}`, source: a.source, alerte: true });
  }
  for (const a of r.alerts || []) if (a.type === 'info' && r.status !== 'medicine' && a.text !== rules.texts.insufficient) infos.push(point(a));
  const huilesSignalees = signalees.filter((a) => /huile essentielle/.test(`${a.nom} ${a.substance}`));
  const huileNommee = huilesSignalees.length > 0;
  // Nombre d'huiles déjà nommées (« huile essentielle d'eucalyptus, huile essentielle de citron » : 2)
  const nbNommees = huilesSignalees.reduce((n, a) => n + String(a.nom || '').split(', ').length, 0);
  const nbHuiles = (r.composition?.lignes || []).filter((l) => ['s-ess', 'huiles-ess'].includes(l.id)).length;
  const notes = [...(r.criteria || []).flatMap((c) => c.notes), ...(r.constats || [])];
  const fils = notes.some((n) => n.titre === 'Petites pièces ou fils');
  const pieces = notes.find((n) => n.cle === 'pieces');
  for (const n of notes) {
    if (n.cle === 'alerte') continue; // déjà dit au-dessus, avec le détail
    if (n.type === 'plus') { qualites.push(point(n)); continue; }
    if (n.type === 'info') { if (n.titre && !(n.cle === 'pieces' && fils)) infos.push(point(n)); continue; }
    if (n.titre === 'Petites pièces ou fils' && pieces) { vigilances.push(point(n, { court: pieces.court })); continue; }
    if (n.titre === 'Huile essentielle' && huileNommee) { if (nbHuiles > nbNommees) vigilances.push(point(n, { titre: 'Autres huiles essentielles' })); continue; }
    // Presque tous les ingrédients sont nommés : c'est une qualité, même si un ou deux restent flous
    if (n.cle === 'noms' && r.composition?.precisionReconnue >= rules.composition.lecture.precisionBonne) {
      qualites.push(point(n, { titre: 'Étiquette plutôt claire', valeur: n.clairs, court: 'Ingrédients appelés par leur nom', texte: `${n.text} Cela enlève peu de points.` })); continue;
    }
    if (n.cle === 'essence' && P?.cause === 'essence') { vigilances.push(point(n, { court: `${n.court}. La note est limitée à ${P.score}/100`, texte: `${sansTitre(n.text, n.titre)}${limite('essence')}` })); continue; }
    vigilances.push(point(n, { texte: `${sansTitre(n.text, n.titre)}${n.cle === 'noms' ? limite('noms') : ''}${n.cle === 'essence' ? limite('essence') : ''}${/refusé en Europe/i.test(n.court || '') ? limite('interdit') : ''}` }));
  }
  // Un seul ingrédient à 100 % : rien d'autre ne figure dans la recette (même lecture que l'analyse pour l'animal, séance du 24/12/2026)
  const unSeul100 = r.composition?.premier?.percent >= 100 && r.composition.lignes.length === 1;
  for (const c of r.criteria || []) if (!c.evalue && c.id === 'additifs' && unSeul100) infos.push({ titre: 'Un seul ingrédient, à 100 %', court: 'Rien d\'autre dans la recette', texte: `L'étiquette annonce ${r.composition.lignes[0].nom} à 100 % : rien d'autre ne figure dans la recette.` });
  else if (!c.evalue && c.id === 'additifs') (r.composition?.premier?.percent >= 100 ? infos : vigilances).push({ titre: c.notes[0]?.anonymes ? 'Substances ajoutées non nommées' : 'Substances ajoutées non indiquées', court: P?.cause === 'additifs' ? `La note est limitée à ${P.score}/100` : c.notes[0]?.anonymes ? 'Seule leur famille est indiquée' : 'La fiche n\'en parle pas', texte: `${c.notes[0]?.text || ''}${limite('additifs')}` });
  // Note limitée parce qu'un ingrédient n'est pas reconnu (méthode 2.16) : la raison est dite dans les points de vigilance
  if (P?.cause === 'inconnus') {
    const liste = [...(r.composition?.lignes || []).filter((l) => !l.reconnu).map((l) => `« ${l.nom} »`), ...(r.composition?.additifsCommerciaux || []).map((n) => `« ${n} »`), ...(r.composition?.additifsInconnus || []).map((c) => `« ${c.toUpperCase()} »`)];
    const seulementAdditifs = !(r.composition?.lignes || []).some((l) => !l.reconnu);
    vigilances.push({ titre: seulementAdditifs ? (liste.length > 1 ? 'Substances ajoutées que nous ne connaissons pas' : 'Une substance ajoutée que nous ne connaissons pas') : liste.length > 1 ? 'Ingrédients que nous ne connaissons pas' : 'Un ingrédient que nous ne connaissons pas', court: `La note est limitée à ${P.score}/100`, texte: `Nous ne savons pas évaluer : ${liste.join(', ')}. Nous ne pouvons donc pas dire que tout va bien.${limite('inconnus')}` });
  }
  // Relecture du 30/12 : ingrédients inconnus déjà dits dans les points de vigilance (note limitée), pas une deuxième fois dans « Bon à savoir »
  if (P?.cause === 'inconnus') return { qualites, vigilances, infos: infos.filter((i) => !/que nous ne connaissons pas/.test(i.titre || '')) };
  return { qualites, vigilances, infos };
}

const nb = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
/** Curseur « comme l'IMC » (demande de Chloé, 21/12/2026) : où se place l'aliment entre les repères publiés. */
export function curseurHtml(c, titre) {
  if (!c) return '';
  let de = 0;
  const pos = (n) => Math.min(100, (n / c.bout) * 100);
  const zones = c.zones.map((z, i) => { const l = pos(z.a) - pos(de); de = z.a; return { ...z, l, ici: i === c.zone }; });
  const x = Math.max(2, Math.min(98, pos(c.valeur)));
  const bornes = c.zones.slice(0, -1);
  // Deux bornes trop proches pour être écrites côte à côte : les étiquettes sont poussées vers l'extérieur
  const serre = bornes.length === 2 && pos(bornes[1].a) - pos(bornes[0].a) < 14;
  return `<div class="curseur" role="img" aria-label="${esc(`${titre} : ${nb(c.valeur)} % hors eau, zone « ${c.zones[c.zone].nom} ». Repères : ${bornes.map((z) => `${nb(z.a)} %`).join(' et ')}.`)}">
    <span class="curseur-barre">${zones.map((z) => `<i class="c-${z.ton}${z.ici ? ' ici' : ''}" style="width:${z.l}%"></i>`).join('')}<b style="left:${x}%"></b></span>
    <span class="curseur-bornes">${bornes.map((z, i) => `<span style="left:${pos(z.a)}%"${serre ? ` class="${i ? 'droite' : 'gauche'}"` : ''}>${nb(z.a)}&nbsp;%</span>`).join('')}</span>
    <span class="curseur-legende">${zones.map((z) => `<span${z.ici ? ' class="ici"' : ''}><i class="c-${z.ton}"></i>${esc(z.nom)}</span>`).join('')}</span>
    <span class="curseur-note">Calculé hors eau, pour comparer les produits.${Number.isFinite(c.etiquette) && Math.abs(c.etiquette - c.valeur) >= 0.1 ? ` Sur l'étiquette : ${nb(c.etiquette)} %.` : ''}</span>
  </div>`;
}

/** Une ligne : dessin, titre, phrase courte, valeur et point de couleur. S'ouvre s'il y a un détail à lire. */
export function lignePoint(p, ton) {
  const corps = `<span class="point-icone">${p.icone ? DESSINS[p.icone] : dessin(p)}</span>
    <span class="point-texte"><strong>${esc(p.titre)}</strong>${p.court ? `<small>${esc(majuscule(p.court))}</small>` : ''}</span>
    ${p.valeur ? `<span class="point-valeur">${esc(p.valeur)}</span>` : ''}${ton ? `<i class="point-rond${p.leger ? ' leger' : ''}" aria-hidden="true"></i>` : ''}`;
  const detail = p.html || (p.texte || p.source ? `<p>${esc(p.texte || '')}</p>${lienSource(p.source)}` : '');
  return `<li>${detail ? `<details class="point"><summary>${corps}<span class="chevron">${icones.chevron}</span></summary><div class="point-detail">${detail}</div></details>` : `<div class="point">${corps}</div>`}${curseurHtml(p.curseur, p.titre)}</li>`;
}

export function pointsHtml(r) {
  const { qualites, vigilances, infos } = pointsFiche(r);
  const bloc = (titre, ton, liste) => (liste.length ? `<section class="points points-${ton}" aria-label="${titre}"><h2>${titre}</h2><ul>${liste.map((p) => lignePoint(p, ton)).join('')}</ul></section>` : '');
  return `${bloc('Les qualités', 'vert', qualites)}${bloc('Les points de vigilance', 'rouge', vigilances)}${bloc('Bon à savoir', 'gris', infos)}`;
}
