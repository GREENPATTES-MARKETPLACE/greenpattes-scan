// Offre Premium (prix TTC) et adresses autorisées à appeler les fonctions.
// Décision de Chloé du 16/12 : 1,99 € par mois ou 14,99 € par an, résiliable à tout moment.
export const OFFRE = {
  produit: 'GREENPATTES Scan Premium',
  devise: 'eur',
  formules: {
    mensuel: { montant: 199, intervalle: 'month', libelle: '1,99 € par mois' },
    annuel: { montant: 1499, intervalle: 'year', libelle: '14,99 € par an' },
  },
} as const;

export type Formule = keyof typeof OFFRE.formules;

/** Origines de l'appli (CORS) ; la liste peut être remplacée par le secret APP_ORIGINES (séparées par des virgules). */
export const ORIGINES_PAR_DEFAUT = ['https://greenpattes-marketplace.github.io', 'http://localhost:5173', 'http://localhost:4173'];

/** Adresse de l'appli où Stripe renvoie l'utilisateur après le paiement ou depuis le portail. */
export const APP_URL_PAR_DEFAUT = 'https://greenpattes-marketplace.github.io/greenpattes-scan/';

/** Statuts Stripe qui ouvrent l'accès Premium. */
export const STATUTS_PREMIUM = ['active', 'trialing'];
