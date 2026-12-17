// Illustrations des espèces (têtes stylisées, couleurs de la charte GREENPATTES).
// Vert foncé #006D6D pour la silhouette, vert clair #A4E6C3 et blanc pour les détails.

const V = '#006D6D';
const A = '#A4E6C3';
const B = '#FFFFFF';
const F = '#12302F';

const yeux = (x1, x2, y, r = 2.2) => `<circle cx="${x1}" cy="${y}" r="${r}" fill="${F}"/><circle cx="${x2}" cy="${y}" r="${r}" fill="${F}"/><circle cx="${x1 + 0.7}" cy="${y - 0.8}" r="${r * 0.35}" fill="${B}"/><circle cx="${x2 + 0.7}" cy="${y - 0.8}" r="${r * 0.35}" fill="${B}"/>`;

export const especesIllus = {
  chien: `<path d="M13 15c-5 1-7.5 9-5.5 15 1.5 1.8 5 .5 6.5-3z" fill="${V}"/><path d="M35 15c5 1 7.5 9 5.5 15-1.5 1.8-5 .5-6.5-3z" fill="${V}"/>
    <ellipse cx="24" cy="25" rx="12" ry="12.5" fill="${A}"/><ellipse cx="24" cy="31.5" rx="7.5" ry="6" fill="${B}"/>
    ${yeux(19.5, 28.5, 23)}<ellipse cx="24" cy="29" rx="2.8" ry="2" fill="${F}"/><path d="M24 31v2.2M21.5 33.5c1.4 1.2 3.6 1.2 5 0" stroke="${F}" stroke-width="1.3" fill="none" stroke-linecap="round"/>`,
  chat: `<path d="M12.5 21L13 8.5l9 6.5z" fill="${V}"/><path d="M35.5 21L35 8.5l-9 6.5z" fill="${V}"/><path d="M15 17.5l.3-5.5 4 3z" fill="${A}"/><path d="M33 17.5l-.3-5.5-4 3z" fill="${A}"/>
    <ellipse cx="24" cy="26" rx="13" ry="12" fill="${V}"/><ellipse cx="24" cy="31" rx="7" ry="5" fill="${A}"/>
    <ellipse cx="18.8" cy="24" rx="2.6" ry="3" fill="${A}"/><ellipse cx="29.2" cy="24" rx="2.6" ry="3" fill="${A}"/><ellipse cx="18.8" cy="24.3" rx="1" ry="2.4" fill="${F}"/><ellipse cx="29.2" cy="24.3" rx="1" ry="2.4" fill="${F}"/>
    <path d="M22.6 29h2.8L24 30.6z" fill="${F}"/><path d="M11 29.5l5.5.8M11.5 33l5-1M37 29.5l-5.5.8M36.5 33l-5-1" stroke="${A}" stroke-width="1.1" stroke-linecap="round"/>`,
  lapin: `<ellipse cx="18.5" cy="11.5" rx="3.8" ry="10" fill="${V}" transform="rotate(-10 18.5 11.5)"/><ellipse cx="29.5" cy="11.5" rx="3.8" ry="10" fill="${V}" transform="rotate(10 29.5 11.5)"/>
    <ellipse cx="18.5" cy="12" rx="1.6" ry="7" fill="${A}" transform="rotate(-10 18.5 12)"/><ellipse cx="29.5" cy="12" rx="1.6" ry="7" fill="${A}" transform="rotate(10 29.5 12)"/>
    <ellipse cx="24" cy="30" rx="12" ry="11" fill="${A}"/><ellipse cx="24" cy="34" rx="6" ry="4.5" fill="${B}"/>
    ${yeux(19.5, 28.5, 28)}<path d="M22.8 32.2h2.4L24 33.6z" fill="${F}"/><path d="M24 33.6v1.6M22 35.8l2-.6 2 .6" stroke="${F}" stroke-width="1.1" fill="none" stroke-linecap="round"/>`,
  cobaye: `<ellipse cx="14" cy="18.5" rx="4.2" ry="3.2" fill="${V}"/><ellipse cx="34" cy="18.5" rx="4.2" ry="3.2" fill="${V}"/>
    <ellipse cx="24" cy="27.5" rx="15.5" ry="12" fill="${B}"/><path d="M8.6 27C9 20 14 16 21 15.6c1 5-1 11-6 14-2.5 1.5-5 .5-6.4-2.6z" fill="${V}"/><path d="M27 15.7c6 .5 11 4.5 12.3 10.5-4 .5-8-1-10-4.5-1-2-1.8-4-2.3-6z" fill="${A}"/>
    ${yeux(17.5, 30.5, 25)}<ellipse cx="24" cy="32" rx="4.8" ry="3.6" fill="#EAF6F0"/><ellipse cx="24" cy="30.6" rx="1.8" ry="1.2" fill="#E59A9A"/>`,
  chinchilla: `<ellipse cx="13" cy="13" rx="6.5" ry="8" fill="${V}" transform="rotate(-18 13 13)"/><ellipse cx="35" cy="13" rx="6.5" ry="8" fill="${V}" transform="rotate(18 35 13)"/><ellipse cx="13" cy="13.5" rx="3.6" ry="5" fill="#E59A9A" transform="rotate(-18 13 13.5)"/><ellipse cx="35" cy="13.5" rx="3.6" ry="5" fill="#E59A9A" transform="rotate(18 35 13.5)"/>
    <ellipse cx="24" cy="28" rx="12.5" ry="11.5" fill="#CFE3DD"/><ellipse cx="24" cy="32" rx="6.5" ry="5" fill="${B}"/>
    ${yeux(19, 29, 26, 2.6)}<ellipse cx="24" cy="30.6" rx="1.6" ry="1.1" fill="${F}"/><path d="M13.5 31l5.5.6M14 34.5l5-1.2M34.5 31l-5.5.6M34 34.5l-5-1.2" stroke="${V}" stroke-width="1" stroke-linecap="round"/>`,
  rongeur: `<circle cx="15.5" cy="16" r="4.2" fill="${V}"/><circle cx="32.5" cy="16" r="4.2" fill="${V}"/><circle cx="15.5" cy="16" r="2" fill="#E59A9A"/><circle cx="32.5" cy="16" r="2" fill="#E59A9A"/>
    <ellipse cx="24" cy="28" rx="14" ry="12" fill="${A}"/><ellipse cx="14.5" cy="31.5" rx="5.5" ry="4.5" fill="${B}"/><ellipse cx="33.5" cy="31.5" rx="5.5" ry="4.5" fill="${B}"/><ellipse cx="24" cy="33" rx="4.5" ry="3.5" fill="${B}"/>
    ${yeux(19, 29, 25.5)}<ellipse cx="24" cy="30" rx="1.6" ry="1.1" fill="#E59A9A"/><rect x="22.6" y="33.2" width="2.8" height="2.6" rx=".6" fill="${B}" stroke="${F}" stroke-width=".8"/>`,
  furet: `<circle cx="14" cy="17" r="4" fill="${V}"/><circle cx="34" cy="17" r="4" fill="${V}"/>
    <ellipse cx="24" cy="27" rx="12" ry="12.5" fill="${B}"/><path d="M12.5 24c3-3.5 7-3 11.5-1 4.5-2 8.5-2.5 11.5 1-1.5 4-5 5-8 3.5-1.4-.7-2.4-.7-3.5 0-1.1-.7-2.1-.7-3.5 0-3 1.5-6.5.5-8-3.5z" fill="${V}"/>
    <path d="M17 15c2-2 12-2 14 0-3 2.5-11 2.5-14 0z" fill="${V}"/>${yeux(19, 29, 25)}<ellipse cx="24" cy="31" rx="2.2" ry="1.6" fill="#E59A9A"/><path d="M24 32.6v1.6M22 35l2-.8 2 .8" stroke="${F}" stroke-width="1.1" fill="none" stroke-linecap="round"/>`,
  oiseau: `<path d="M24 9c2 0 3.5 1.5 3 4-1 .4-2 .3-3-.5-1 .8-2 .9-3 .5-.5-2.5 1-4 3-4z" fill="${V}"/>
    <circle cx="24" cy="26" r="13.5" fill="${A}"/><path d="M11.5 30c1-6 6-9.5 11.5-8.5-1 7.5-6.5 11.5-11.5 8.5z" fill="${V}"/><ellipse cx="26" cy="32" rx="7" ry="5.5" fill="${B}"/>
    ${yeux(20, 29, 22.5)}<path d="M22.5 26h5l-2.5 3.5z" fill="#E67E22"/>`,
  poisson: `<path d="M35.5 24L44 16v16z" fill="${V}"/><ellipse cx="22" cy="24" rx="15" ry="10.5" fill="${A}"/>
    <path d="M18 14.5c3-3 8-3.5 10-2-1.5 2-2.5 3.5-2.8 5.5z" fill="${V}"/><path d="M20 33.5c2 2.5 5 3 7 2l-1.5-3.5z" fill="${V}"/>
    <path d="M15 15.3c-2 5-2 12 0 17.4" stroke="${B}" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M26 18.5c1.6 3.4 1.6 7.6 0 11" stroke="${V}" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".5"/>
    <circle cx="11.5" cy="22" r="2.2" fill="${F}"/><circle cx="12.2" cy="21.2" r=".8" fill="${B}"/><path d="M7.5 27c1 .8 2.2.8 3 0" stroke="${F}" stroke-width="1.2" fill="none" stroke-linecap="round"/>`,
  reptile: `<path d="M31 29c3-2 7-3 9.5-1.5 2 1.4 1.4 4.5-1.5 5.3-2.2.6-5.4.2-8-1.3z" fill="${A}"/><circle cx="38.5" cy="29.8" r="1.4" fill="${F}"/>
    <path d="M7 32c0-9 7-16 16-16s16 7 16 16z" fill="${V}"/><path d="M15 31l3-7h10l3 7M18 24l5-4 5 4M23 20v-3" stroke="${A}" stroke-width="1.6" fill="none" stroke-linejoin="round"/>
    <rect x="6" y="31" width="34" height="3.5" rx="1.75" fill="#004F4F"/><ellipse cx="12" cy="36.5" rx="3" ry="2.2" fill="${A}"/><ellipse cx="33" cy="36.5" rx="3" ry="2.2" fill="${A}"/>`,
  cheval: `<path d="M15.6 16C13.8 11 14.3 6.8 16.6 4.4c2.6 2.6 3.8 6.4 3.3 10.6z" fill="${V}"/><path d="M32.4 16c1.8-5 1.3-9.2-1-11.6-2.6 2.6-3.8 6.4-3.3 10.6z" fill="${V}"/>
    <path d="M16.9 13.5c-.6-2.6-.3-4.8.6-6.2 1.2 1.6 1.7 3.6 1.5 5.6zM31.1 13.5c.6-2.6.3-4.8-.6-6.2-1.2 1.6-1.7 3.6-1.5 5.6z" fill="${A}"/>
    <path d="M24 9.5c7 0 9.6 5.6 9.1 11.6-.4 4.6-2 8.2-2 12.4 0 5.2-3 8.5-7.1 8.5s-7.1-3.3-7.1-8.5c0-4.2-1.6-7.8-2-12.4C14.4 15.1 17 9.5 24 9.5z" fill="${A}"/>
    <path d="M17.6 13.2c1.8-4.8 11-4.8 12.8 0-2.4-.6-4.1.6-4.8 3.6-.9-2.6-3-3.9-5.1-2.6-.6-.8-1.6-1.1-2.9-1z" fill="${V}"/>
    <path d="M24 16.5c1.2 2.6 1.3 7.5.8 11.5h-1.6c-.5-4-.4-8.9.8-11.5z" fill="${B}"/>
    <ellipse cx="24" cy="35.5" rx="6.6" ry="5.4" fill="${B}"/>${yeux(18.4, 29.6, 22.5)}
    <ellipse cx="21" cy="34.6" rx=".9" ry="1.7" fill="${F}" transform="rotate(25 21 34.6)"/><ellipse cx="27" cy="34.6" rx=".9" ry="1.7" fill="${F}" transform="rotate(-25 27 34.6)"/>`,
};

/** Illustration d'une espèce dans une pastille ronde. */
export function illusEspece(espece, taille = 44, fond = '#E1F5EC') {
  const corps = especesIllus[espece] || especesIllus.chien;
  return `<svg class="illus-espece" width="${taille}" height="${taille}" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="24" fill="${fond}"/>${corps}</svg>`;
}

/** Rangée d'animaux pour l'accueil : têtes dans des pastilles qui se chevauchent. */
export function illustrationAccueil(centre) {
  const autour = ['cheval', 'chat', 'chien', 'lapin', 'oiseau', 'rongeur'].filter((e) => e !== centre);
  const milieu = centre && especesIllus[centre] ? centre : 'chien';
  const reste = autour.filter((e) => e !== milieu).slice(0, 4);
  const rang = [[reste[0], 54], [reste[1], 66], [milieu, 84], [reste[2], 66], [reste[3], 54]];
  return `<div class="rang-animaux" aria-hidden="true">${rang.map(([e, t]) => `<span class="rang-${e}">${illusEspece(e, t)}</span>`).join('')}</div>`;
}
