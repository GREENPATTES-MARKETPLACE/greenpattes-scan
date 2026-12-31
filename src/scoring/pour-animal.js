// Analyse du produit pour l'animal enregistré : une ligne par question que se pose son humain.
// États : ok (vérifié), attention, verif (à vérifier), inconnu (l'étiquette ou le profil ne permettent pas de répondre).
// Règle : ne jamais écrire « ok » quand l'information manque.
import { elider } from './texte.js';
const fill = (tpl, v) => elider(String(tpl), v).replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
const ans = (m) => (m < 24 ? `${m} mois` : `${Math.floor(m / 12)} ans`);
const pct = (n) => `${String(Math.round(n * 10) / 10).replace('.', ',')} %`;

export function analyserPourAnimal(r, profil, rules, sources) {
  if (!profil?.species) return null;
  if (r.missing?.includes('notPet')) return null; // pas un produit pour animal : aucune analyse pour lui
  const T = rules.texts.animal;
  const nom = profil.name || 'votre animal';
  const E = rules.species[profil.species];
  const v = { nom, espece: E.label.toLowerCase(), pluriel: rules.pluriels[profil.species], e: profil.sexe === 'femelle' ? 'e' : '', il: profil.sexe === 'femelle' ? 'elle' : 'il' };
  // Liste présente mais illisible : ne pas écrire qu'elle manque
  v.listeEtat = r.missing?.includes('unreadable') ? T.listeIllisible : r.family === 'litieres' && T.matiereManque ? T.matiereManque : T.listeManque;
  const titreSubstances = fill(T.substances, v); // « Ce qu'elle doit éviter » pour une femelle
  const src = (k) => (sources[k] ? { key: k, titre: sources[k].titre, court: sources[k].court, url: sources[k].url } : undefined);
  const lignes = r.compatibility || [];
  const de = (sujet) => lignes.filter((l) => l.sujet === sujet);
  const etatDe = (l) => (l.type === 'alerte' ? 'attention' : l.type === 'verif' ? 'verif' : 'info');
  const out = [];
  const prefixe = `Pour ${nom} : `; // inutile dans la carte de cet animal
  const ajoute = (etat, titre, brut, source) => { const t = String(brut); const texte = t.startsWith(prefixe) ? t.slice(prefixe.length).replace(/^./, (c) => c.toUpperCase()) : t; out.push({ etat, titre, texte, source }); };
  const aliment = ['alimentation', 'friandises'].includes(r.family);

  // 1. Est-ce fait pour son espèce ?
  const convientEspece = r.species === profil.species || (r.alsoSpecies || []).includes(profil.species);
  if (de('espece').length) for (const l of de('espece')) ajoute(etatDe(l), T.espece, l.text, l.source);
  else if (convientEspece) ajoute('ok', T.espece, fill(T.especeOk, v));
  else ajoute('inconnu', T.espece, T.especeInconnue);

  // 2. Substances à éviter pour cette espèce
  const inconnus = [...(r.composition?.lignes || []).filter((l) => !l.reconnu).map((l) => `« ${l.nom} »`), ...(r.composition?.additifsCommerciaux || []).map((n) => `« ${n} »`), ...(r.composition?.additifsInconnus || []).map((c) => `« ${c.toUpperCase()} »`)];
  v.inconnus = inconnus.slice(0, 3).join(', ') + (inconnus.length > 3 ? `… (${inconnus.length} en tout)` : '');
  const autreEspece = de('espece').some((l) => l.type === 'alerte'); // pas fait pour lui : l'alerte suffit
  const listeEspece = rules.toxics[profil.species] || [];
  const cherche = [...new Set(listeEspece.map((t) => t.label))];
  // Sans note, pas de critère calculé : on regarde alors la composition, comme l'onglet Composition
  const critereAdd = (r.criteria || []).find((c) => c.id === 'additifs');
  // Recette à 100 % d'un seul ingrédient (« 100 % de blanc de poulet ») : rien d'autre n'a pu être ajouté (même règle que le verdict plus bas)
  const unSeul100 = r.composition?.premier?.percent >= 100 && r.composition.lignes.length === 1;
  const additifsNonDits = !unSeul100 && (critereAdd ? !critereAdd.evalue : Boolean(r.composition && !r.composition.additifs?.length && !r.composition.additifsConnus));
  // Substances de la liste qui sont des additifs : rien ne peut être affirmé si la fiche ne dit rien des substances ajoutées
  const additifsAVoir = [...new Set(listeEspece.filter((t) => t.additif && (!t.familles || t.familles.includes(r.family))).map((t) => t.label))];
  const fiable = r.composition && r.composition.partReconnue >= rules.composition.lecture.partFiable && !(r.family === 'soins' && (r.composition.categories.length || r.melanges?.length));
  // Une simple vérification n'est pas « ce qu'il doit éviter » : titre plus mesuré (ne pas affirmer plus que la source)
  if (de('substance').length) for (const l of de('substance')) ajoute(etatDe(l), etatDe(l) === 'attention' ? titreSubstances : r.family === 'litieres' && T.litiereAVerifier ? T.litiereAVerifier : T.substancesAVerifier, l.text, l.source);
  else if (autreEspece) { /* rien à rassurer */ }
  // Médicament ou biocide : la composition n'est pas analysée, le dire plutôt que « la liste manque » (relecture du 31/12/2026)
  else if (r.status === 'medicine') ajoute('inconnu', titreSubstances, T.substancesMedicament);
  // Texte qui ne contient que les constituants analytiques ou les additifs (« ingredients » manquants) : la liste manque,
  // comme le dit la ligne des allergies (sinon « une partie n'a pas pu être lue » la contredisait)
  else if (r.composition?.lignes.length && !r.missing?.some((m) => ['unreadable', 'ingredients'].includes(m)) && r.family !== 'jouets') {
    if (!listeEspece.length) ajoute('inconnu', titreSubstances, fill(T.substancesSansListe, v));
    else if (!fiable) ajoute('inconnu', titreSubstances, r.composition.partReconnue >= rules.composition.lecture.partFiable ? T.substancesMelange : T.substancesPartiel);
    else if (inconnus.length) ajoute('inconnu', titreSubstances, fill(T.substancesSauf, v));
    else if (r.family === 'soins' && r.missing?.some((m) => ['soin', 'lavant'].includes(m))) ajoute('inconnu', titreSubstances, fill(r.missing.includes('lavant') ? T.substancesLavant : T.substancesSoin, v));
    else if (r.family === 'litieres' && r.composition.pourcentages === r.composition.lignes.length && r.composition.partDeclaree < 95) ajoute('inconnu', titreSubstances, fill(T.resteInconnu, { reste: Math.round(100 - r.composition.partDeclaree) }));
    else if (r.composition.lignes.some((l) => rules.care.sansAvis.includes(l.id))) ajoute('inconnu', titreSubstances, fill(T.substancesFleurs, v));
    else if (aliment && additifsAVoir.length && additifsNonDits) ajoute('inconnu', titreSubstances, fill(T.substancesSansAdditifs, { ...v, additifs: additifsAVoir.join(', ') }));
    else if (!r.risquesSoin?.length) ajoute('ok', titreSubstances, fill(cherche.length <= 3 ? T.substancesListeCourte : T.substancesOk, { ...v, liste: cherche.join(', ') }));
  } else if (r.family !== 'jouets') ajoute('inconnu', titreSubstances, r.family === 'litieres' && r.status === 'scored' ? T.litiereMatiere : fill(T.substancesInconnues, v));

  // Soins : substances à connaître si l'animal se lèche, même quand elles ne sont pas sur sa liste
  if (!de('substance').length && !autreEspece) for (const x of r.risquesSoin || []) ajoute('verif', T.substancesAVerifier, fill(T.risqueSoin, x), x.source);
  if (r.alerteAutre && !de('substance').some((l) => l.type === 'alerte')) ajoute('info', titreSubstances, fill(T.autreEspece, { ...v, article: r.alerteAutre }));

  // 3. Allergies déclarées
  if (aliment && convientEspece && (profil.allergies || []).length) {
    for (const l of de('allergie')) ajoute(etatDe(l), T.allergies, l.text, l.source);
    const vues = de('allergie').map((l) => l.allergene);
    const absents = profil.allergies.filter((a) => rules.allergens[a] && !vues.includes(a)).map((a) => rules.allergens[a].label);
    const sansListe = !r.composition?.lignes?.length || r.missing?.some((m) => ['ingredients', 'unreadable'].includes(m));
    if (absents.length) ajoute(sansListe || inconnus.length ? 'inconnu' : 'ok', T.allergies, fill(sansListe ? T.allergieSansListe : inconnus.length ? T.allergieInconnue : T.allergieAbsente, { ...v, liste: absents.join(', ') }));
    // Liste des ingrédients absente : une seule ligne pour les allergies et les substances, au lieu de deux qui disent la même chose
    const ligneSub = out.find((o) => o.titre === titreSubstances && o.texte === fill(T.substancesInconnues, v));
    const lignesAll = out.filter((o) => o.titre === T.allergies);
    const sansListeAll = (o) => o.etat !== 'attention' && !o.source && (o.texte === fill(T.allergieSansListe, { ...v, liste: absents.join(', ') }) || de('allergie').some((l) => l.type === 'verif' && l.text === fill(rules.texts.allergenUnknown, { allergen: rules.allergens[l.allergene]?.label, name: nom }) && o.texte === l.text));
    if (ligneSub && lignesAll.length && lignesAll.every(sansListeAll)) {
      const labels = profil.allergies.filter((a) => rules.allergens[a]).map((a) => rules.allergens[a].label);
      const liste = labels.length > 1 ? `${labels.slice(0, -1).join(', ')} ou ${labels.at(-1)}` : labels[0];
      const etat = lignesAll.some((o) => o.etat === 'verif') ? 'verif' : 'inconnu';
      for (const o of lignesAll) out.splice(out.indexOf(o), 1);
      Object.assign(ligneSub, { etat, titre: fill(T.allergiesEtSubstances, v), texte: fill(labels.length > 1 ? T.sansListePlusieurs : T.sansListeUne, { ...v, liste }) });
    }
  } else if (aliment && (profil.allergies || []).length) {
    // Produit d'une autre espèce : l'allergène nommé est quand même dit, comme les substances (relecture du 29/12/2026).
    // Rien de rassurant (« absent ») sur un produit qui n'est pas fait pour lui.
    for (const l of de('allergie').filter((x) => x.type === 'alerte')) ajoute(etatDe(l), T.allergies, l.text, l.source);
  }

  // 4. Âge
  if (aliment && convientEspece && rules.lifeStages.species.includes(profil.species)) {
    if (de('age').length) for (const l of de('age')) ajoute(etatDe(l), T.age, l.text, l.source);
    else if (!Number.isFinite(profil.ageMonths)) ajoute('inconnu', T.age, fill(T.ageManquant, v));
    else if (r.stade) ajoute('ok', T.age, fill(T.ageOk, { ...v, stade: T.stades[r.stade], age: ans(profil.ageMonths) }));
    else if (profil.ageMonths <= rules.lifeStages.young.maxMonths) ajoute('inconnu', T.age, fill(T.agePetit, v));
    else ajoute('info', T.age, fill(T.ageInconnu, v));
  }

  // Graisses au-dessus du repère d'un adulte qui doit éviter de reprendre du poids : jamais « vérifié, rien à signaler » sur ce point
  const repereGras = rules.nutrition.curseurs.fat.repere[profil.species];
  const grasPourLui = repereGras && Number.isFinite(profil.ageMonths) && profil.ageMonths > rules.lifeStages.young.maxMonths && r.nutriments?.fat > repereGras;
  const surveilleGras = grasPourLui && (profil.silhouette === 'surpoids' || profil.neutered === true || String(profil.sterilise) === 'true');
  // 5. Protéines et graisses, comparées au minimum conseillé pour LUI (âge, activité)
  const ref = rules.nutrition.bySpecies[profil.species];
  if (r.family === 'alimentation' && convientEspece && ref?.jeune && r.nutriments && !r.complementaire && Number.isFinite(profil.ageMonths)) {
    const jeune = profil.ageMonths <= rules.lifeStages.young.maxMonths;
    const calme = profil.activiteChien === 'calme' || profil.habitatChat === 'interieur' || profil.neutered === true || String(profil.sterilise) === 'true' || profil.silhouette === 'surpoids';
    const tresJeune = profil.ageMonths <= rules.lifeStages.young.tresJeuneMaxMois;
    // Ni calme ni actif d'après le profil : repère le plus prudent, comme pour la note
    const actif = !calme && (['normale', 'sport'].includes(profil.activiteChien) || ['exterieur', 'mixte'].includes(profil.habitatChat));
    const pr = (jeune ? ref.jeune.protein : ref.protein)[(jeune ? tresJeune : !actif) ? 1 : 0];
    const gr = (jeune ? ref.jeune.fat : ref.fat)[0];
    const qui = tresJeune ? T.quiTresJeune[profil.species] : jeune ? T.quiJeune[profil.species] : calme ? T.quiCalme[profil.species] : !actif ? T.quiCalme[profil.species] : T.quiAdulte[profil.species];
    const quiBas = !jeune && r.nutriments.protein >= pr ? T.quiAdulteTous[profil.species] : qui; // graisses : même minimum pour tous les adultes
    const bas = [r.nutriments.protein < pr ? 'protéines' : '', r.nutriments.fat < gr ? 'graisses' : ''].filter(Boolean);
    // Entre le minimum d'un animal actif et celui d'un animal calme : « un peu juste », comme sur le curseur, pas une alerte
    const juste = !jeune && bas.length === 1 && bas[0] === 'protéines' && r.nutriments.protein >= ref.protein[0];
    ajoute(juste ? 'verif' : bas.length ? 'attention' : surveilleGras ? 'info' : 'ok', T.nutrition, fill(juste ? (calme ? T.nutritionJuste : T.nutritionJusteInconnu) : bas.length ? T.nutritionBas : T.nutritionOk, { ...v, qui: bas.length ? quiBas : qui, bas: bas.join(' et '), p: pct(r.nutriments.protein), pm: pct(pr), g: pct(r.nutriments.fat), gm: pct(gr) }), src('fediaf'));
  }

  if (r.supplement) ajoute('inconnu', T.complement, fill(T.complementAvis, v));

  // Autres espèces : écarts avec les repères et règles propres à l'espèce (mélange de type muesli pour un lapin…)
  if (r.species === profil.species && !ref?.jeune) {
    for (const n of (r.criteria || []).flatMap((c) => c.notes)) if (n.type === 'moins' && ['nutrition', 'espece'].includes(n.cle)) ajoute('verif', T.besoins, n.text, n.source);
  }

  // 6. Poids annoncé sur l'étiquette
  for (const l of de('poids')) ajoute(etatDe(l), T.poids, l.text, l.source);

  // Surpoids : les graisses et la quantité comptent, même quand le minimum est couvert
  const phraseRepere = grasPourLui ? ` C'est plus que le repère d'un manuel vétérinaire pour un adulte qui doit éviter de reprendre du poids (${repereGras} %).` : '';
  if (profil.silhouette === 'surpoids' && r.family === 'alimentation' && convientEspece && Number.isFinite(r.nutriments?.fat)) ajoute('verif', T.poids, fill(T.poidsGraisses, { ...v, g: pct(r.nutriments.fat), repere: phraseRepere }), src(grasPourLui ? 'tollObesite' : 'nrc2006'));
  else if ((profil.neutered === true || String(profil.sterilise) === 'true') && r.family === 'alimentation' && convientEspece && ['chien', 'chat'].includes(profil.species) && Number.isFinite(r.nutriments?.fat)) ajoute('info', T.poids, fill(T.poidsSterilise, { ...v, g: pct(r.nutriments.fat), repere: phraseRepere }), src(grasPourLui ? 'tollObesite' : 'verbruggheObesite'));

  // 7. Santé, sensibilités, mode de vie
  const autres = lignes.filter((l) => !['espece', 'substance', 'allergie', 'age', 'poids'].includes(l.sujet) && l.type !== 'ok');
  // Plusieurs remarques sur sa santé : une seule rubrique
  const vus = new Set();
  for (const l of autres) { if (vus.has(l.text)) continue; vus.add(l.text); ajoute(etatDe(l), T.sante, l.text, l.source); }
  const pourFamille = rules.profil.santeParFamille?.[r.family];
  const points = (profil.sante || []).filter((x) => !pourFamille || pourFamille.includes(x)).map((x) => rules.profil.sante[x]).filter(Boolean);
  if (points.length && r.family !== 'jouets' && !autreEspece) ajoute('inconnu', T.sante, fill(T.santeInconnue, { ...v, liste: points.join(', ').toLowerCase() }));

  // Additif refusé dans l'Union européenne : une alerte pour tous les animaux, même quand la fiche n'a pas de note
  for (const a of (r.alerts || []).filter((x) => x.type === 'interdit')) ajoute('attention', T.additifRefuse, fill(T.additifRefuseTexte, { ...v, label: a.label || '' }), a.source);

  // 8. Accessoires : ce que l'appli ne peut pas voir
  // Matière inconnue ou non indiquée : jamais « rien de gênant »
  if (r.family === 'jouets' && r.matieres) {
    if (!r.matieres.length && !r.autresMatieres?.length) ajoute('inconnu', T.matieres, T.matieresAbsentes);
    else if (r.autresMatieres?.length || r.matieres.some((m) => m.type === 'inconnue')) ajoute('inconnu', T.matieres, T.matieresFloues);
    // Matière devinée d'après le nom seulement (« Chatière avec puce électronique ») : la liste complète n'est pas connue
    else if (r.matieresDuNom) ajoute('inconnu', T.matieres, T.matieresDuNom);
    const mache = String(profil.machonneur) === 'true';
    if (mache && r.aMacher) ajoute('verif', T.sante, fill(T.machonne, v), src('corpsEtrangers'));
  }
  if (r.tailleUtile) ajoute('inconnu', T.taille, fill(T.tailleInconnue, v));

  const etats = new Set(out.map((x) => x.etat));
  // Une question restée sans réponse interdit le « rien de gênant » (sauf la taille d'un accessoire, jamais connue)
  const sansReponse = out.some((x) => x.etat === 'inconnu' && x.titre !== T.taille);
  // Une note basse ou un point de vigilance interdit aussi « rien de gênant » : l'encadré renvoie alors plus bas
  const aLire = Boolean(r.plafond) || (r.weaknesses || []).some((n) => !(n.cle === 'noms' && r.composition?.precisionReconnue >= rules.composition.lecture.precisionBonne)) || (r.constats || []).some((n) => n.type === 'moins') || (r.criteria || []).some((c) => c.id === 'additifs' && !c.evalue && !(r.composition?.premier?.percent >= 100));
  const verdict = etats.has('attention') ? 'attention' : etats.has('verif') ? 'verif' : sansReponse ? 'partiel' : aLire ? 'lire' : 'ok';
  return { nom, verdict, titre: fill(T.verdict[verdict], v), lignes: out };
}
