// Validation des contributions par Chloé, publication, lecture de l'étiquette par IA, e-mail au contributeur (Brevo).
// Accès réservé : en-tête « x-cle-validation » égal au secret VALIDATION_CLE (posé par Chloé dans Supabase).
import type { Deps } from './premium.ts';
import { pourAppli } from './premium.ts';
import type { Env } from './compte.ts';
import type { Fetch } from './stripe.ts';

const FAMILLES = ['alimentation', 'friandises', 'soins', 'litieres', 'jouets'];
const ESPECES = ['chien', 'chat', 'lapin', 'cobaye', 'chinchilla', 'rongeur', 'furet', 'oiseau', 'poisson', 'reptile', 'cheval'];
const APP_URL = 'https://greenpattes-marketplace.github.io/greenpattes-scan/';

const h = (env: Env) => { const k = env('SUPABASE_SERVICE_ROLE_KEY') || ''; return { apikey: k, Authorization: `Bearer ${k}` }; };
const base = (env: Env) => env('SUPABASE_URL');

function egal(a: string, b: string) {
  if (!a || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i += 1) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/** Données d'une fiche validée, au format du moteur de notation (mêmes règles pour tous). */
export function ficheDepuis(code: string, d: Record<string, any>) {
  const n = (v: unknown) => { const x = typeof v === 'string' ? parseFloat(v.replace(',', '.')) : Number(v); return Number.isFinite(x) && x >= 0 && x <= 100 ? x : undefined; };
  const txt = (v: unknown, max = 3000) => String(v ?? '').replace(/[<>]/g, '').trim().slice(0, max);
  if (!FAMILLES.includes(d.family)) throw new Error('famille');
  if (!ESPECES.includes(d.species)) throw new Error('espece');
  if (!txt(d.name)) throw new Error('nom');
  return {
    code, source: 'greenpattes-contribution', name: txt(d.name, 160), brand: txt(d.brand, 80), quantity: txt(d.quantity, 40),
    family: d.family, species: d.species, categories: txt(d.categories, 200),
    ingredientsText: txt(d.ingredientsText), additivesTags: [],
    analysis: { protein: n(d.protein), fat: n(d.fat), fiber: n(d.fiber), ash: n(d.ash), moisture: n(d.moisture) },
    labels: txt(d.labels, 200), packaging: txt(d.packaging, 200), manufacturingPlaces: txt(d.manufacturingPlaces, 120),
    image: '', url: '', contribution: true,
  };
}

async function signer(env: Env, f: Fetch, chemin: string): Promise<string | null> {
  const r = await f(`${base(env)}/storage/v1/object/sign/contributions/${chemin}`, { method: 'POST', headers: { ...h(env), 'Content-Type': 'application/json' }, body: JSON.stringify({ expiresIn: 3600 }) });
  if (!r.ok) return null;
  const d = await r.json();
  return d.signedURL ? `${base(env)}/storage/v1${d.signedURL}` : null;
}
async function supprimerPhotos(env: Env, f: Fetch, chemins: string[]) {
  if (!chemins.length) return;
  await f(`${base(env)}/storage/v1/object/contributions`, { method: 'DELETE', headers: { ...h(env), 'Content-Type': 'application/json' }, body: JSON.stringify({ prefixes: chemins }) });
}
async function majContribution(env: Env, f: Fetch, id: string, champs: Record<string, unknown>) {
  const r = await f(`${base(env)}/rest/v1/contributions?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', headers: { ...h(env), 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify({ ...champs, maj: new Date().toISOString() }) });
  if (!r.ok) throw new Error(`base ${r.status}`);
}

// ---------- Lecture de l'étiquette par une IA de vision (facultative) ----------
export const CONSIGNE_IA = `Tu lis l'étiquette d'un produit pour animal sur 3 photos (face avant, composition, code-barres). Réponds uniquement par un objet JSON avec les clés : name, brand, quantity, species (chien, chat, lapin, cobaye, chinchilla, rongeur, furet, oiseau, poisson, reptile ou cheval), family (alimentation, friandises, soins, litieres ou jouets), ingredientsText (la composition recopiée telle quelle, en français si présente), protein, fat, fiber, ash, moisture (pourcentages des constituants analytiques, nombres ou null), labels, packaging, manufacturingPlaces. Mets null pour ce qui n'est pas lisible. N'invente rien.`;

export async function lireEtiquette(env: Env, f: Fetch, images: { type: string; base64: string }[]): Promise<Record<string, unknown> | null> {
  const cle = env('IA_CLE');
  if (!cle) return null;
  const r = await f('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': cle, 'anthropic-version': '2023-06-01', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: env('IA_MODELE') || 'claude-haiku-5-5', max_tokens: 1500,
      messages: [{ role: 'user', content: [...images.map((i) => ({ type: 'image', source: { type: 'base64', media_type: i.type, data: i.base64 } })), { type: 'text', text: CONSIGNE_IA }] }],
    }),
  });
  if (!r.ok) return null;
  const d = await r.json();
  const texte = (d.content || []).map((c: any) => c.text || '').join('');
  const m = texte.match(/\{[\s\S]*\}/);
  try { return m ? JSON.parse(m[0]) : null; } catch { return null; }
}

async function photoBase64(env: Env, f: Fetch, chemin: string) {
  const r = await f(`${base(env)}/storage/v1/object/contributions/${chemin}`, { headers: h(env) });
  if (!r.ok) return null;
  const octets = new Uint8Array(await r.arrayBuffer());
  let bin = '';
  for (let i = 0; i < octets.length; i += 1) bin += String.fromCharCode(octets[i]);
  return { type: r.headers.get('Content-Type') || 'image/jpeg', base64: btoa(bin) };
}

// ---------- E-mail au contributeur (Brevo) ----------
export async function prevenirContributeur(env: Env, f: Fetch, email: string, publie: boolean, nom: string, code: string, raison = '') {
  const cle = env('BREVO_CLE');
  if (!cle) return false;
  const lien = `${APP_URL}#/produit/${code}`;
  const corps = publie
    ? `<p>Bonjour,</p><p>Merci&nbsp;! Le produit que vous avez ajouté, <strong>${nom}</strong>, a été vérifié par l'équipe GREENPATTES et sa fiche est maintenant disponible pour tous dans GREENPATTES Scan.</p><p><a href="${lien}">Voir la fiche</a></p><p>L'équipe GREENPATTES</p>`
    : `<p>Bonjour,</p><p>Merci pour votre envoi. Nous n'avons pas pu publier la fiche du produit ${code}${raison ? `, pour la raison suivante : ${raison}` : ''}. Vos photos ont été supprimées.</p><p>Vous pouvez réessayer avec des photos plus nettes de l'étiquette.</p><p>L'équipe GREENPATTES</p>`;
  const r = await f('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': cle, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      sender: { name: 'GREENPATTES Scan', email: env('BREVO_EXPEDITEUR') || 'contact@greenpattes.com' },
      to: [{ email }],
      subject: publie ? 'Votre produit est publié dans GREENPATTES Scan' : 'Votre produit n\'a pas pu être publié',
      htmlContent: corps,
    }),
  });
  return r.ok;
}

// ---------- Fonction « contribution-validation » ----------
export const validation = pourAppli(async (c, d: Deps) => {
  const secret = d.env('VALIDATION_CLE') || '';
  if (!secret || !egal(String(c.cle || ''), secret)) return [403, { erreur: 'cle' }];
  const f = d.fetch;
  if (c.action === 'liste') {
    const r = await f(`${base(d.env)}/rest/v1/contributions?statut=in.(recue,analysee)&order=cree.asc&limit=20&select=*`, { headers: h(d.env) });
    if (!r.ok) throw new Error(`base ${r.status}`);
    const lignes = await r.json();
    for (const l of lignes) {
      if (l.statut === 'recue' && !l.lecture_ia && d.env('IA_CLE')) {
        const imgs = (await Promise.all(Object.values(l.photos as Record<string, string>).map((p) => photoBase64(d.env, f, p)))).filter(Boolean) as { type: string; base64: string }[];
        const lu = await lireEtiquette(d.env, f, imgs);
        if (lu) { l.lecture_ia = lu; l.statut = 'analysee'; await majContribution(d.env, f, l.id, { lecture_ia: lu, statut: 'analysee' }); }
      }
      l.urls = {};
      for (const [nom, chemin] of Object.entries(l.photos as Record<string, string>)) l.urls[nom] = await signer(d.env, f, chemin);
    }
    return [200, { contributions: lignes, ia: !!d.env('IA_CLE'), brevo: !!d.env('BREVO_CLE') }];
  }
  const id = String(c.id || '');
  const r = await f(`${base(d.env)}/rest/v1/contributions?id=eq.${encodeURIComponent(id)}&select=*`, { headers: h(d.env) });
  const l = r.ok ? (await r.json())[0] : null;
  if (!l) return [404, { erreur: 'contribution' }];
  const photos = Object.values(l.photos as Record<string, string>);
  if (c.action === 'publier') {
    let fiche;
    try { fiche = ficheDepuis(l.code, c.donnees || {}); } catch (e) { return [400, { erreur: (e as Error).message }]; }
    const p = await f(`${base(d.env)}/rest/v1/produits_publies?on_conflict=code`, { method: 'POST', headers: { ...h(d.env), 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ code: l.code, donnees: fiche, contribution_id: l.id, publie: new Date().toISOString() }) });
    if (!p.ok) throw new Error(`base ${p.status}`);
    await majContribution(d.env, f, l.id, { statut: 'publiee', donnees: fiche });
    await supprimerPhotos(d.env, f, photos.filter((x) => !x.includes('/face.'))); // seule la face avant est gardée pour la fiche
    const email = await prevenirContributeur(d.env, f, l.email, true, fiche.name, l.code);
    return [200, { ok: true, email }];
  }
  if (c.action === 'refuser') {
    const raison = String(c.raison || '').slice(0, 300);
    await majContribution(d.env, f, l.id, { statut: 'refusee', raison_refus: raison, photos: {} });
    await supprimerPhotos(d.env, f, photos);
    const email = await prevenirContributeur(d.env, f, l.email, false, '', l.code, raison);
    return [200, { ok: true, email }];
  }
  return [400, { erreur: 'action' }];
});

// ---------- Fonction « produit-publie » : fiche publiée d'un code-barres (publique) ----------
export const produitPublie = pourAppli(async (c, d: Deps) => {
  if (!/^[0-9]{8,14}$/.test(String(c.code || ''))) return [400, { erreur: 'code' }];
  const r = await d.fetch(`${base(d.env)}/rest/v1/produits_publies?code=eq.${c.code}&select=donnees,publie`, { headers: h(d.env) });
  if (!r.ok) throw new Error(`base ${r.status}`);
  const l = (await r.json())[0];
  return l ? [200, { produit: l.donnees, publie: l.publie }] : [404, { erreur: 'inconnu' }];
});
