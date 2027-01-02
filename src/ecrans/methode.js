// Page « Méthode de notation » et espace des vétérinaires (demande de Chloé du 21/12/2026).
// Toutes les valeurs et les règles affichées sont lues dans rules.js : la page ne peut pas dire autre chose que le moteur.
import rules, { sources } from '../scoring/rules.js';
import { esc, icones } from '../ui.js';
import { insecables } from '../util.js';
import { page, CONTACT } from './pages.js';

const lienSrc = (k) => (sources[k]?.url ? `<a href="${esc(sources[k].url)}" target="_blank" rel="noopener">${esc(sources[k].court)}</a>` : '');
const maj = (t) => t.replace(/^./, (c) => c.toUpperCase());
// Versions de la plus récente à la plus ancienne : par date, puis par numéro (2.47 avant 2.46 et 2.40), quel que soit l'ordre de rules.js
const numeroVersion = (v) => (String(v).match(/^(\d+)\.(\d+)/) || [0, 0, 0]).slice(1).map(Number);
export const versionsRecentes = (liste) => liste.map((c, i) => ({ c, i, n: numeroVersion(c.version) }))
  .sort((a, b) => b.c.date.localeCompare(a.c.date) || b.n[0] - a.n[0] || b.n[1] - a.n[1] || b.i - a.i).map((x) => x.c);
const especes = (l) => l.map((e) => rules.species[e].label.toLowerCase()).join(', ');

// Sur quoi repose la règle. Le nombre de points, lui, est toujours un choix de GREENPATTES.
const APPUI = { loi: 'Loi', repere: 'Repère publié', avis: 'Étude ou avis publié', choix: 'Notre choix', humain: 'Règle faite pour les humains' };
const SOURCES_HUMAINES = ['isothiazolinones', 'formaldehyde', 'parabenes', 'sls', 'sccsParfums'];

/** Toutes les règles qui baissent une note : { nom, effet, appui, source }. */
export function reglesPubliees() {
  const pts = (n) => `${n}\u00a0points en moins`;
  const max = (n) => `${n}\u00a0sur 100 au plus`;
  const { alimentation: A, friandises: F, source: S, plafondImprecis: P } = rules.composition;
  const plafond = (t) => { const a = rules.caps[t.cap || 'toxic']; const soin = t.capSoins && rules.caps[t.capSoins]; return `${max(a)}${soin && soin !== a ? ` (${soin} dans un soin, sauf huile pure)` : ''}`; };
  const sourcesNutrition = [...new Set(Object.values(rules.nutrition.bySpecies).map((e) => e.source))].filter((k) => sources[k]?.url);
  const N = rules.families.alimentation.criteria[0].max;
  const L = rules.litter;
  const C = rules.care;
  const toxiques = new Map();
  for (const [e, liste] of Object.entries(rules.toxics)) for (const t of liste) { const k = `${t.label}|${t.source}`; if (!toxiques.has(k)) toxiques.set(k, { t, e: [] }); toxiques.get(k).e.push(e); }
  return [
    { titre: 'Aliments et friandises', regles: [
      { nom: 'Protéines, graisses ou fibres sous le minimum conseillé pour l\'espèce. Pour le chien et le chat, le repère est plus élevé pour un adulte calme.', effet: `Jusqu'à ${N}\u00a0points en moins, et ${rules.caps.sousMinimum}\u00a0sur 100 au plus si le minimum n'est pas atteint`, appui: 'repere', source: sourcesNutrition },
      { nom: 'Ingrédients donnés sans dire lesquels (« céréales », « sous-produits animaux »). La loi le permet.', effet: `Jusqu'à ${A.named}\u00a0points en moins (${F.named} pour une friandise)`, appui: 'choix', source: S.named },
      { nom: 'Presque tous les noms sont flous', effet: max(P.max), appui: 'choix', source: S.named },
      { nom: 'Un ingrédient de la liste que l\'appli ne reconnaît pas', effet: max(rules.composition.plafondInconnus), appui: 'choix' },
      { nom: `${maj(especes(Object.keys(rules.species).filter((e) => rules.firstIngredientGood[rules.species[e].diet]?.length && rules.composition.firstIngredientPart[e] !== 1)))} : premier ingrédient peu adapté à leur alimentation naturelle. Pour le chien, cela ne compte pas.`, effet: `${A.firstIngredient}\u00a0points en moins (${F.firstIngredient} pour une friandise)`, appui: 'avis', source: [...new Set([S.firstIngredient, rules.firstIngredientSource.herbivore])] },
      { nom: 'Quantité du premier ingrédient non indiquée', effet: `Jusqu'à ${A.percentages}\u00a0points en moins (${F.percentages} pour une friandise)`, appui: 'choix', source: S.percentages },
      { nom: 'Sucre ajouté', effet: `${A.noSugar}\u00a0points en moins (${rules.treats.sugarPenalty} pour une friandise)`, appui: 'avis', source: S.noSugar },
      ...rules.speciesRules.filter((r) => r.penalty).map((r) => ({ nom: r.psittacides ? r.text : `${maj(especes(r.species || Object.keys(rules.species).filter((e) => r.diets?.includes(rules.species[e].diet))))} : ${r.text.replace(/^./, (c) => c.toLowerCase())}`, effet: `${pts(r.penalty)}${r.capNutrition ? `, et ${Math.round(rules.nutrition.belowMinCap * N)}\u00a0points sur ${N} au plus pour les protéines et les graisses` : ''}`, appui: 'avis', source: r.source })),
      ...Object.entries(rules.additives.list).filter(([, a]) => rules.additives.classes[a.classe].penalty).map(([code, a]) => ({ nom: `${a.name} (${code.toUpperCase()})${a.especes ? `, ${especes(a.especes)}` : ''} : ${rules.additives.classes[a.classe].label}`, effet: pts(rules.additives.classes[a.classe].penalty), appui: 'avis', source: a.source })),
      { nom: 'La fiche ne dit pas quelles substances ont été ajoutées', effet: max(rules.additives.plafondInconnu), appui: 'choix' },
    ] },
    { titre: 'Soins et hygiène', regles: [
      ...rules.careRisks.map((r) => ({ nom: r.label, effet: pts(r.penalty), appui: SOURCES_HUMAINES.includes(r.source) ? 'humain' : 'avis', source: r.source })),
      { nom: 'Animal non indiqué sur l\'étiquette', effet: pts(C.speciesDeclared - C.speciesMissing), appui: 'choix', source: C.source.adaptation },
      { nom: 'Liste des ingrédients courte ou floue', effet: pts(C.fullList - C.partialList), appui: 'choix', source: C.source.transparence },
      ...(rules.composition.plafondInconnusFamilles.includes('soins') ? [{ nom: 'Un ingrédient de la liste que l\'appli ne reconnaît pas', effet: max(rules.composition.plafondInconnus), appui: 'choix' }] : []),
    ] },
    { titre: 'Litières', regles: [
      { nom: 'Litière parfumée', effet: pts(L.perfumePenalty), appui: 'avis', source: L.perfumeSource },
      { nom: 'Matière minérale, sans la mention « sans poussière »', effet: pts(L.dustPenalty), appui: 'avis', source: L.dustSource },
      { nom: `Litière qui forme des blocs, pour un petit animal (${especes(L.smallAnimals)})`, effet: pts(L.clumpingSmallPenalty), appui: 'avis', source: L.clumpingSource },
      { nom: `Bois résineux non traité (${especes(L.rodents)})`, effet: pts(L.softwoodPenalty), appui: 'avis', source: L.softwoodSource },
      { nom: `Bois dont l'étiquette ne dit pas l'essence, ou résineux sur lequel nous n'avons pas de source (épicéa, mélèze) (${especes(L.rodents)})`, effet: max(L.plafondEssence), appui: 'choix', source: L.softwoodSource },
    ] },
    { titre: 'Règles de sécurité', regles: [
      ...Object.entries(rules.additives.bannedEU).map(([code, b]) => ({ nom: `${b.name} (${code.toUpperCase()}), refusé en Europe dans l'alimentation des animaux`, effet: max(rules.caps.banned), appui: 'loi', source: b.source })),
      ...[...toxiques.values()].map(({ t, e }) => ({ nom: `Contient ${t.label} (${especes(e)})${t.familles ? `, dans ${t.familles.map((f) => ({ alimentation: 'un aliment', friandises: 'une friandise', soins: 'un soin' }[f])).join(' ou ')}` : ''}${t.sauf ? `, sauf ${t.sauf}` : ''}`, effet: plafond(t), appui: 'avis', source: t.source })),
    ] },
  ];
}

function regleHtml(r) {
  return `<li><span class="regle-nom">${esc(insecables(r.nom))}</span><span class="regle-effet">${esc(r.effet)}</span><span class="regle-appui"><span class="etiq">${APPUI[r.appui]}</span>${r.source ? ` ${[].concat(r.source).map(lienSrc).join(', ')}` : ''}</span></li>`;
}

function niveauxHtml() {
  return `<ul class="niveaux">${rules.levels.map((l) => {
    const suivants = rules.levels.filter((x) => x.min > l.min).map((x) => x.min);
    const haut = suivants.length ? Math.min(...suivants) - 1 : 100;
    return `<li><span class="pastille" style="background:${l.tint};--point:${l.color}">${l.label}</span><span>de ${l.min} à ${haut} sur 100</span></li>`;
  }).join('')}</ul>`;
}

export function pageMethode(changelog = []) {
  const li = (t) => `<li>${esc(insecables(t))}</li>`;
  const liste = Object.values(sources).filter((s) => s.url).map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.titre)}</a></li>`).join('');
  const points = (k) => `<ul class="crit-liste">${rules.families[k].criteria.map((c) => `<li><span class="crit-nom">${esc(c.label)}</span><span class="crit-barre" aria-hidden="true"><i style="width:${c.max}%"></i></span><span class="crit-max">${c.max}&nbsp;pts</span></li>`).join('')}</ul>`;
  const qui = rules.organismes.map(([nom, t]) => `<li><strong>${esc(nom)}</strong> : ${esc(t)}</li>`).join('');
  return page('Méthode de notation', `
    <section class="carte">
      <h2>Une note sur 100, la même règle pour tous</h2>
      ${niveauxHtml()}
      <p>Nous lisons l'étiquette, puis nous la comparons à des sources sérieuses : lois européennes, agences officielles, manuels vétérinaires, études scientifiques. Chaque règle qui enlève des points cite sa source, ou dit que c'est notre choix. Les produits vendus sur GREENPATTES suivent exactement les mêmes règles.</p>
      <p>Quand nous ne sommes pas sûrs, nous le disons, ou nous ne donnons pas de note.</p>
      <p class="sous petit">Version ${esc(rules.version)} du ${new Date(changelog.find((c) => c.version === rules.version)?.date || rules.date).toLocaleDateString('fr-FR')}. Cette méthode peut encore évoluer. Elle ne remplace pas l'avis d'un vétérinaire.</p>
    </section>
    <section class="carte">
      <h2>Ce que la note regarde</h2>
      <ul class="portee oui">${rules.portee.dit.map(li).join('')}</ul>
      <h2>Ce qu'elle ne dit pas</h2>
      <ul class="portee non">${rules.portee.neDitPas.map(li).join('')}</ul>
    </section>
    <section class="carte">
      <h2>Les aliments</h2>
      <p>Nous analysons toute la recette.</p>
      ${points('alimentation')}
      <ul class="regles">
        <li><strong>La recette</strong> : quel est le premier ingrédient ? Les noms sont-ils clairs ? « Poulet » est clair. « Viandes et sous-produits animaux » est permis, mais flou. Les premiers ingrédients comptent plus, car ce sont les plus présents. Si presque tout est flou, la note ne dépasse pas ${rules.composition.plafondImprecis.max}. Si nous ne reconnaissons pas un ingrédient, elle ne dépasse pas ${rules.composition.plafondInconnus} non plus.</li>
        <li><strong>Les protéines et les graisses</strong> : nous les comparons aux repères publiés pour l'animal. Pour le chien et le chat, ce sont ceux de la FEDIAF, adaptés à l'âge annoncé sur l'étiquette. Pour un adulte, nous prenons le repère d'un animal calme, plus élevé car il mange moins. Sous le minimum, la note ne dépasse pas ${rules.caps.sousMinimum}. Pour les poissons, les reptiles et les oiseaux autres que les perroquets et les perruches, nous n'avons pas de repère assez sûr : cela ne compte pas.</li>
        <li><strong>Les chiffres de l'étiquette d'abord</strong> : si les chiffres saisis à part dans la base ne correspondent pas aux constituants analytiques recopiés de l'étiquette, nous gardons ceux de l'étiquette, quand ils sont possibles. La fiche le dit.</li>
        <li><strong>« Au-dessus du minimum » ne veut pas dire « mieux »</strong> : la note vérifie seulement qu'il y en a assez. Un aliment gras est riche en énergie et peut faire prendre du poids. Nous affichons donc le chiffre, sans dire que c'est une qualité.</li>
        <li><strong>Les substances ajoutées</strong> : nous suivons surtout les avis de l'agence européenne (EFSA) faits pour les animaux, pas pour les humains.</li>
        <li><strong>Si la fiche ne dit pas quelles substances ont été ajoutées</strong> (rien, ou seulement « colorant », « conservateur »), la note ne dépasse pas ${rules.additives.plafondInconnu}, sauf pour un produit fait d'un seul ingrédient.</li>
        <li><strong>Le sel, les fibres et les glucides</strong> sont affichés, mais n'enlèvent pas de points au chien et au chat : nos sources ne fixent pas de limite pour un animal en bonne santé. Pour le lapin, les rongeurs, le furet et le cheval, un manque de fibres compte.</li>
        <li><strong>Un aliment pour deux espèces</strong>, comme le chien et le chat : la plus exigeante des deux compte.</li>
        <li><strong>Quand une partie ne peut pas être jugée</strong>, elle est retirée du calcul et la note est ramenée sur 100.</li>
      </ul>
      <h3>Les friandises</h3>
      ${points('friandises')}
    </section>
    <section class="carte">
      <h2>Les soins et l'hygiène</h2>
      <p>Nous analysons toute la composition, avec des sources de dermatologie vétérinaire et des listes de produits toxiques pour les animaux.</p>
      ${points('soins')}
      <p>Certaines substances sont surtout étudiées chez l'humain : dans ce cas, nous l'écrivons. Si nous ne reconnaissons pas un ingrédient, la note ne dépasse pas ${rules.composition.plafondInconnus}. Si trop peu d'ingrédients peuvent être évalués, ou si l'étiquette ne détaille pas un mélange (« base lavante »…), il n'y a pas de note. C'est aussi le cas d'un savon ou d'un shampoing dont la liste ne cite rien qui lave. Exception : si une substance signalée comme toxique est présente, la note basse s'affiche quand même.</p>
    </section>
    <section class="carte">
      <h2>Les litières</h2>
      ${points('litieres')}
    </section>
    <section class="carte">
      <h2>Les accessoires et les jouets</h2>
      <p>Pas de note, mais une fiche qui explique chaque matière : naturelle, tirée du pétrole, recyclée… et ce qu'il faut en faire quand l'objet est usé. Nous signalons aussi les petites pièces.</p>
      <p>${esc(rules.texts.sansNotePlanete)}</p>
    </section>
    <section class="carte">
      <h2>L'origine et l'emballage</h2>
      <p>Nous affichons ce qui est déclaré : pays de fabrication, origine des ingrédients, emballage, labels officiels. Cela ne change pas la note, car cette information manque trop souvent pour comparer les produits équitablement.</p>
    </section>
    <section class="carte">
      <h2>L'analyse pour votre animal</h2>
      <p>Chaque fiche vérifie le produit pour l'animal que vous avez enregistré : son espèce, son âge, son poids, ses allergies, sa santé et ce qu'il doit éviter. Cette analyse ne change pas la note, qui reste la même pour tout le monde.</p>
      <p>Nous écrivons « rien à signaler » seulement quand nous avons pu tout vérifier. Si la liste des ingrédients manque ou n'a pas pu être lue, ou si la fiche ne dit pas quelles substances ont été ajoutées alors que notre liste pour cette espèce en contient une, nous vous le disons et vous invitons à regarder l'emballage.</p>
    </section>
    <section class="carte">
      <h2>Les règles de sécurité</h2>
      <ol class="regles">
        <li>Une substance signalée comme toxique pour l'animal visé : la note ne dépasse pas ${rules.caps.toxic}. Si le produit est fait pour le chien et le chat, nous vérifions pour les deux.</li>
        <li>Exception, une huile essentielle déconseillée au chat par le PDSA, de l'huile d'arbre à thé mélangée à un soin, ou du chocolat pour un autre animal que le chien : la note ne dépasse pas ${rules.caps.doseInconnue}. Ce n'est pas ${rules.caps.toxic}, car le PDSA juge le risque faible en très petite quantité, les cas publiés pour l'arbre à thé concernent l'huile concentrée, le Merck Veterinary Manual ne donne pas de dose pour ces animaux, et l'étiquette donne rarement la quantité.</li>
        <li>Une substance refusée en Europe dans l'alimentation des animaux, dans un aliment ou une friandise : la note ne dépasse pas ${rules.caps.banned}.</li>
        <li>Les médicaments et les antiparasitaires ne sont jamais notés.</li>
        <li>Il manque une information importante, un chiffre est impossible, ou l'étiquette est mal lue : pas de note.</li>
        <li>Un aliment complémentaire comme une huile, une levure ou des plantes : pas de note, car nos repères sont faits pour les repas.</li>
        <li>Un kit de plusieurs produits différents : pas de note.</li>
        <li>Un parfum pour la pièce, vaporisé près de l'animal : pas de note, faute de source.</li>
      </ol>
    </section>
    <section class="carte">
      <h2>Ce que nous ne disons jamais</h2>
      <p>Nous expliquons à quoi sert un ingrédient. Nous n'affirmons jamais qu'un produit soigne, prévient ou soulage quoi que ce soit, et nous ne vérifions pas les promesses des marques. Pour les aliments, c'est la loi (règlement européen n° 767/2009). Pour le reste, c'est plus honnête.</p>
    </section>
    <section class="carte">
      <h2>Les limites de notre méthode</h2>
      ${rules.portee.limites.map((l) => `<h3>${esc(insecables(l.titre))}</h3><p>${esc(insecables(l.texte))}</p>${l.sources.length ? `<p class="sous petit">Sources : ${l.sources.map(lienSrc).join(', ')}</p>` : ''}`).join('')}
    </section>
    <section class="carte">
      <h2>Notre intérêt dans l'affaire</h2>
      <p>GREENPATTES vend aussi des produits pour animaux sur greenpattes.com. Vous devez le savoir. Ces produits suivent les mêmes règles que les autres, et aucune marque ne peut payer pour changer une note.</p>
    </section>
    <section class="carte sources-regles">
      <h2>Toutes les règles, une par une</h2>
      <p>Voici tout ce qui peut baisser une note. L'étiquette grise dit sur quoi la règle s'appuie. Le nombre de points est toujours notre choix.</p>
      ${reglesPubliees().map((g) => `<details class="repli"><summary>${esc(g.titre)} (${g.regles.length})${icones.chevron}</summary><ul class="liste-regles">${g.regles.map(regleHtml).join('')}</ul></details>`).join('')}
    </section>
    <section class="carte">
      <h2>Vous n'êtes pas d'accord ?</h2>
      <p>${rules.portee.avis.length ? 'Des vétérinaires ont déjà commenté cette méthode.' : 'Cette méthode n\'a pas encore été relue par un vétérinaire.'} Vétérinaires et fabricants peuvent nous dire ce qui doit changer. Nous répondons sous 15 jours ouvrés.</p>
      <a class="lien-secondaire" href="#/veterinaires">Vous êtes vétérinaire ?</a><br>
      <a class="lien-secondaire" href="#/fabricants">Vous êtes fabricant ?</a>
    </section>
    <section class="carte"><h2>Qui sont nos sources ?</h2><ul class="qui">${qui}</ul></section>
    <details class="carte sources"><summary>Toutes les sources (${Object.values(sources).filter((s) => s.url).length})</summary><ol>${liste}</ol></details>
    <details class="carte sources"><summary>Les versions de la méthode</summary><ul class="regles">${versionsRecentes(changelog).map((c) => `<li><strong>${esc(c.version)}</strong>, ${new Date(c.date).toLocaleDateString('fr-FR')} : ${esc(insecables(c.note))}</li>`).join('')}</ul></details>`);
}

/** Espace des vétérinaires : la méthode soumise à leur critique. Ne jamais annoncer une validation ou une collaboration qui n'existe pas. */
export function pageVeterinaires() {
  const corps = `Bonjour,

Je souhaite faire une remarque sur la méthode de GREENPATTES Scan (version ${rules.version}).

Règle ou point concerné :

Ma remarque :

Source (étude, manuel, avis officiel) :

Nom, diplômes et numéro d'inscription à l'Ordre :

Liens avec une marque ou un fabricant (écrire « aucun » s'il n'y en a pas) :

Acceptez-vous que votre remarque soit publiée avec votre nom ? Oui / Non
`;
  const mail = `mailto:${CONTACT}?subject=${encodeURIComponent('GREENPATTES Scan : remarque d\'un vétérinaire')}&body=${encodeURIComponent(corps)}`;
  const avis = rules.portee.avis;
  return page('Espace vétérinaires', `
    <section class="carte">
      <h2>Aidez-nous à améliorer la méthode</h2>
      <p>GREENPATTES Scan aide les propriétaires à lire une étiquette. L'appli ne pose aucun diagnostic et ne remplace pas une consultation.</p>
      <p>La méthode est publique et chaque règle peut être discutée. ${avis.length ? '' : 'Elle n\'a pas encore été relue par un vétérinaire. '}Votre regard nous intéresse, surtout si vous travaillez en nutrition ou en dermatologie.</p>
      <a class="bouton-principal bloc" href="${esc(mail)}">Envoyer une remarque</a>
      <p class="sous petit centre">Un e-mail s'ouvre avec les questions déjà écrites. Il part à <a href="mailto:${CONTACT}">${CONTACT}</a>.</p>
    </section>
    <section class="carte">
      <h2>Les questions que nous nous posons</h2>
      <ol class="regles">${rules.portee.questions.map((q) => `<li>${esc(insecables(q))}</li>`).join('')}</ol>
      <a class="lien-secondaire" href="#/methode">Lire toute la méthode et ses limites</a>
    </section>
    <section class="carte">
      <h2>Nos engagements</h2>
      <ul class="regles">
        <li>Nous répondons sous 15 jours ouvrés, même si nous ne suivons pas la remarque. Dans ce cas, nous disons pourquoi.</li>
        <li>Une règle change si une source publique le justifie, ou si nous corrigeons une erreur ou un choix de points. Le changement est daté et expliqué dans la méthode.</li>
        <li>Rien n'est publié à votre nom sans votre accord écrit.</li>
        <li>Vos liens avec une marque ou un fabricant sont affichés à côté de votre remarque.</li>
        <li>Nous n'écrirons jamais que les vétérinaires approuvent l'appli ou un produit.</li>
      </ul>
    </section>
    <section class="carte">
      <h2>Les remarques publiées</h2>
      ${avis.length ? avis.map((a) => `<h3>${esc(a.nom)}, ${esc(a.titre)}</h3><p>${esc(a.remarque)}</p><p><strong>Notre réponse :</strong> ${esc(a.reponse)}</p><p class="sous petit">${new Date(a.date).toLocaleDateString('fr-FR')}. Liens déclarés : ${esc(a.liens)}.</p>`).join('') : '<p>Aucune pour le moment. Elles apparaîtront ici, avec notre réponse.</p>'}
    </section>
    <section class="carte">
      <h2>Vos données</h2>
      <p>Votre e-mail sert seulement à vous répondre et à vérifier que vous êtes vétérinaire. <a href="#/legal/confidentialite">Confidentialité</a></p>
    </section>
    <section class="carte">
      <h2>Vous cherchez un avis pour votre animal ?</h2>
      <p>Cet espace n'est pas un service de conseil. Contactez votre vétérinaire.</p>
    </section>`);
}
