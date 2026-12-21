// Illustrations dessinées pour GREENPATTES Scan (SVG, couleurs de la charte).

/** Sachet d'aliment avec code-barres lu par un faisceau, et pastille de score. */
export const illustrationScan = `<svg class="illu-scan" viewBox="0 0 240 150" aria-hidden="true">
  <ellipse cx="120" cy="140" rx="78" ry="7" fill="#004F4F" opacity=".35"/>
  <path d="M78 22h84l8 16v92a8 8 0 0 1-8 8H78a8 8 0 0 1-8-8V38z" fill="#F2FAF6"/>
  <path d="M78 22h84l8 16H70z" fill="#A4E6C3"/>
  <path d="M84 30h72" stroke="#006D6D" stroke-width="2" stroke-dasharray="4 4" opacity=".5"/>
  <g fill="#006D6D" transform="translate(120 66) scale(.9) translate(-120 -66)">
    <ellipse cx="108" cy="62" rx="4" ry="5.2"/><ellipse cx="132" cy="62" rx="4" ry="5.2"/>
    <ellipse cx="115" cy="53" rx="4" ry="5.2"/><ellipse cx="125" cy="53" rx="4" ry="5.2"/>
    <path d="M120 67c-6 0-12 7.5-12 12.5 0 4.5 4.3 5.4 6.7 4.5 3.4-1.2 7.2-1.2 10.6 0 2.4.9 6.7 0 6.7-4.5 0-5-6-12.5-12-12.5z"/>
  </g>
  <g fill="#12302F">
    <rect x="90" y="100" width="3" height="24"/><rect x="95" y="100" width="1.5" height="24"/><rect x="99" y="100" width="4" height="24"/>
    <rect x="105" y="100" width="1.5" height="24"/><rect x="109" y="100" width="3" height="24"/><rect x="114" y="100" width="1.5" height="24"/>
    <rect x="118" y="100" width="4" height="24"/><rect x="124" y="100" width="1.5" height="24"/><rect x="128" y="100" width="3" height="24"/>
    <rect x="133" y="100" width="1.5" height="24"/><rect x="137" y="100" width="4" height="24"/><rect x="143" y="100" width="1.5" height="24"/>
    <rect x="147" y="100" width="3" height="24"/>
  </g>
  <rect x="80" y="110" width="80" height="3" rx="1.5" fill="#00B894"/>
  <rect x="80" y="106" width="80" height="11" fill="#00B894" opacity=".18"/>
  <g transform="translate(184 46)">
    <circle r="27" fill="#fff"/>
    <circle r="20" fill="none" stroke="#CDEFE0" stroke-width="6"/>
    <circle r="20" fill="none" stroke="#00B894" stroke-width="6" stroke-linecap="round" stroke-dasharray="105 126" transform="rotate(-90)"/>
    <path d="M-7 0l5 5 9-10" fill="none" stroke="#006D6D" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  <g transform="translate(46 92)">
    <circle r="17" fill="#fff"/>
    <path d="M0-8l8 14H-8z" fill="none" stroke="#E67E22" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M0-2v4M0 4.5v.5" stroke="#E67E22" stroke-width="2.6" stroke-linecap="round"/>
  </g>
</svg>`;

/** Petites icônes de familles de produits. */
export const iconesFamilles = {
  // Rayons des classements : collier et sa médaille, valise, coussin
  promenade: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="12" cy="9" rx="7.5" ry="4.5"/><path d="M12 13.5v2"/><circle cx="12" cy="18" r="2.5"/></svg>',
  voyage: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="8" width="16" height="11" rx="2.5"/><path d="M9 8V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M8.5 12v3M12 12v3M15.5 12v3"/></svg>',
  couchage: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 13a3 3 0 0 1 6 0h6a3 3 0 0 1 6 0v3a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z"/><path d="M8.5 10.5c.6-2 2-3 3.5-3s2.900 1 3.500 3"/></svg>',
  alimentation: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11h16l-1.5 7.5A2 2 0 0 1 16.5 20h-9a2 2 0 0 1-2-1.5z"/><path d="M8 11c0-3 1.8-5 4-5s4 2 4 5"/><circle cx="10" cy="8.5" r=".6" fill="currentColor"/><circle cx="13.5" cy="8" r=".6" fill="currentColor"/></svg>',
  friandises: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g transform="rotate(-35 12 12)"><path d="M8.3 10.4h7.4M8.3 13.6h7.4"/><circle cx="6.3" cy="10" r="2.1"/><circle cx="6.3" cy="14" r="2.1"/><circle cx="17.7" cy="10" r="2.1"/><circle cx="17.7" cy="14" r="2.1"/></g></svg>',
  soins: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6M10 3v3h4V3"/><path d="M8 8.5A2 2 0 0 1 10 6.5h4a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2z"/><path d="M10.5 13.5h3M12 12v3"/></svg>',
  litieres: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10h18l-2 8a2 2 0 0 1-2 1.5H7A2 2 0 0 1 5 18z"/><circle cx="8.5" cy="13.5" r=".8" fill="currentColor"/><circle cx="12" cy="15" r=".8" fill="currentColor"/><circle cx="15.5" cy="13.5" r=".8" fill="currentColor"/></svg>',
  jouets: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M5 9.5c4 1.5 10 1.5 14 0M5 14.5c4-1.5 10-1.5 14 0"/></svg>',
};
