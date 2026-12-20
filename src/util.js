/** Remplace {cle} par la valeur correspondante. */
export const fill = (tpl, vars) => String(tpl).replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));

// Date en toutes lettres (« 1er janvier 2027 »)
export const dateLongue = (iso) => (iso ? new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).replace(/^1 /, '1er ') : '');

// Typographie française : espace insécable dans les guillemets et avant « ? ! : ; »,
// et avant un « + » final (« 1 an et + »), pour qu'un guillemet ou un point d'interrogation ne se retrouve jamais seul en début ou fin de ligne.
export const insecables = (t) => String(t).replace(/« /g, '«\u00a0').replace(/ »/g, '\u00a0»').replace(/ ([?!:;])/g, '\u00a0$1').replace(/ \+(?=\s|$)/g, '\u00a0+');

// Apostrophe typographique (’) entre deux lettres : « l’appli », « jusqu’à », « Hill’s ».
// Affichage seulement (jamais dans les données, les textes partagés ni les champs de saisie).
export const apostrophes = (t) => String(t).replace(/(\p{L})'(?=\p{L})/gu, '$1\u2019');

const IGNORES = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'CODE', 'PRE']);
/** Applique `insecables` et `apostrophes` aux textes affichés sous `racine` (champs de saisie exclus). */
export function typographier(racine) {
  if (!racine || typeof document === 'undefined') return;
  const parcours = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (IGNORES.has(n.parentNode?.nodeName) || n.parentElement?.isContentEditable ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  for (let n = parcours.nextNode(); n; n = parcours.nextNode()) {
    const v = apostrophes(insecables(n.data));
    if (v !== n.data) n.data = v;
  }
}
