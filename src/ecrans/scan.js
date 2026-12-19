import { icones } from '../ui.js';
import { isValidBarcode } from '../data/normalize.js';

const FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e'];

export function scan(params) {
  const saisieSeule = params.get('saisie') === '1';
  let flux = null;
  let arret = false;
  let controlesZxing = null;
  let minuteur = null;

  const arreter = () => {
    arret = true;
    clearTimeout(minuteur);
    try { controlesZxing?.stop(); } catch { /* déjà arrêté */ }
    flux?.getTracks().forEach((t) => t.stop());
    flux = null;
  };

  return {
    titre: 'Scanner un produit',
    onglet: 'scan',
    html: `
    <div class="ecran-scan${saisieSeule ? ' saisie-seule' : ''}">
      <div class="barre-scan">
        <span class="bouton-rond-vide"></span>
        <h1>Scanner un produit</h1>
        <button class="bouton-rond" type="button" id="lampe" aria-label="Allumer la lampe" aria-pressed="false" hidden>${icones.lampe}</button>
      </div>
      <div class="viseur" id="viseur" ${saisieSeule ? 'hidden' : ''}>
        <video id="video" playsinline muted autoplay></video>
        <div class="cadre" aria-hidden="true"><span></span></div>
        <p class="consigne" id="consigne" aria-live="polite">Placez le code-barres dans le cadre</p>
      </div>
      <form class="saisie carte" id="saisie" novalidate>
        <label for="code">Saisir le code-barres</label>
        <p class="sous" id="aide-code">Les 8, 12 ou 13 chiffres sous les barres.</p>
        <div class="saisie-ligne">
          <input id="code" name="code" inputmode="numeric" autocomplete="off" pattern="[0-9]*" placeholder="Ex. 3596710185412" aria-describedby="aide-code erreur-code" ${saisieSeule ? 'autofocus' : ''}>
          <button type="submit" class="bouton-principal">Voir</button>
        </div>
        <p class="erreur" id="erreur-code" role="alert"></p>
        ${saisieSeule ? '<a class="lien-secondaire" href="#/scan">Utiliser la caméra</a>' : ''}
      </form>
 <a class="carte lien-recherche" href="#/recherche">${icones.loupe}<span><strong>Rechercher par nom</strong><small>Sans code-barres · offert pendant le lancement</small></span>${icones.chevron}</a>
      <a class="carte lien-recherche" href="#/photo">${icones.photo}<span><strong>Reconnaître par photo</strong><small>Photographiez le paquet, sans code-barres</small></span><em class="badge-bientot">Bientôt</em></a>
      <ul class="conseils" aria-label="Conseils de scan" ${saisieSeule ? 'hidden' : ''}>
        <li><span>1</span>Tenez le téléphone à 15 cm environ du paquet.</li>
        <li><span>2</span>Placez le code-barres à l'horizontale, dans le cadre.</li>
        <li id="conseil-lampe" hidden><span>3</span>Dans la pénombre, allumez la lampe en haut à droite.</li>
      </ul>
    </div>`,
    async monter(racine, aller) {
      const video = racine.querySelector('#video');
      const consigne = racine.querySelector('#consigne');
      const lampe = racine.querySelector('#lampe');
      const form = racine.querySelector('#saisie');
      const champ = racine.querySelector('#code');
      const erreur = racine.querySelector('#erreur-code');

      const trouve = (code) => {
        if (arret) return;
        arreter();
        navigator.vibrate?.(60);
        aller(`#/produit/${code}`);
      };

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const code = champ.value.replace(/\D/g, '');
        if (!isValidBarcode(code)) {
          erreur.textContent = /^\d{8}$|^\d{12,14}$/.test(code)
            ? 'Un chiffre semble erroné : vérifiez le code (le dernier chiffre sert de contrôle).'
            : 'Un code-barres compte 8, 12 ou 13 chiffres : vérifiez la saisie.';
          champ.setAttribute('aria-invalid', 'true');
          return;
        }
        trouve(code);
      });
      champ.addEventListener('input', () => { erreur.textContent = ''; champ.removeAttribute('aria-invalid'); });
      if (saisieSeule) { champ.focus(); return; }

      const sansCamera = (texte) => {
        racine.querySelector('#viseur').classList.add('sans-camera');
        consigne.textContent = texte;
        // Les conseils de visée ne servent à rien sans caméra
        const conseils = racine.querySelector('.conseils');
        if (conseils) conseils.hidden = true;
      };
      if (!navigator.mediaDevices?.getUserMedia) {
        sansCamera('La caméra n\'est pas disponible sur cet appareil : saisissez le code dans le champ en dessous.');
        return;
      }
      try {
        flux = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      } catch (e) {
        sansCamera(e && e.name === 'NotAllowedError'
          ? 'Accès à la caméra refusé. Autorisez-le dans les réglages du navigateur, ou saisissez le code dans le champ en dessous.'
          : 'Caméra introuvable : saisissez le code dans le champ en dessous.');
        return;
      }
      if (arret) { arreter(); return; }
      video.srcObject = flux;
      await video.play().catch(() => {});

      // Lampe torche si l'appareil le permet
      const piste = flux.getVideoTracks()[0];
      const caps = piste.getCapabilities?.() || {};
      if (caps.torch) {
        lampe.hidden = false;
        racine.querySelector('#conseil-lampe').hidden = false;
        lampe.addEventListener('click', async () => {
          const allume = lampe.getAttribute('aria-pressed') !== 'true';
          try {
            await piste.applyConstraints({ advanced: [{ torch: allume }] });
            lampe.setAttribute('aria-pressed', String(allume));
            lampe.setAttribute('aria-label', allume ? 'Éteindre la lampe' : 'Allumer la lampe');
          } catch { lampe.hidden = true; }
        });
      }

      // 1. Détecteur natif du navigateur
      let natif = null;
      if ('BarcodeDetector' in window) {
        try {
          const dispo = await window.BarcodeDetector.getSupportedFormats();
          const formats = FORMATS.filter((f) => dispo.includes(f));
          if (formats.length) natif = new window.BarcodeDetector({ formats });
        } catch { natif = null; }
      }
      if (natif) {
        const boucle = async () => {
          if (arret) return;
          try {
            const codes = await natif.detect(video);
            const bon = codes.map((c) => c.rawValue).find(isValidBarcode);
            if (bon) return trouve(bon);
          } catch { /* image pas encore prête */ }
          minuteur = setTimeout(boucle, 150);
        };
        boucle();
        return;
      }
      // 2. Bibliothèque ZXing (chargée seulement si nécessaire)
      try {
        const [{ BrowserMultiFormatReader }, { DecodeHintType, BarcodeFormat }] = await Promise.all([import('@zxing/browser'), import('@zxing/library')]);
        if (arret) return;
        const hints = new Map([[DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E]]]);
        const lecteur = new BrowserMultiFormatReader(hints, { delayBetweenScanAttempts: 150 });
        controlesZxing = await lecteur.decodeFromStream(flux, video, (resultat) => {
          const texte = resultat?.getText();
          if (texte && isValidBarcode(texte)) trouve(texte);
        });
      } catch {
        consigne.textContent = 'La lecture automatique n\'est pas disponible : saisissez le code dans le champ en dessous.';
      }
    },
    demonter: arreter,
  };
}

