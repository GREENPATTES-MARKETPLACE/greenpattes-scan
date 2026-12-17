// Ajout d'un produit par un utilisateur : réception des 3 photos, contrôles, enregistrement (Storage + table).
import type { Deps } from './premium.ts';
import { pourAppli } from './premium.ts';
import { identifierCompte, type Env } from './compte.ts';
import type { Fetch } from './stripe.ts';

export const PHOTOS = ['face', 'composition', 'codebarre'] as const;
export const LIMITES = { parJour: 5, octetsMax: 1_500_000, demoParJour: 100 };

function entetes(env: Env) {
  const cle = env('SUPABASE_SERVICE_ROLE_KEY') || '';
  return { apikey: cle, Authorization: `Bearer ${cle}` };
}

/** data:image/jpeg;base64,… → octets, ou null si ce n'est pas une image acceptée. */
export function decoderImage(dataUrl: unknown): { octets: Uint8Array; type: string } | null {
  const m = typeof dataUrl === 'string' ? dataUrl.match(/^data:(image\/(?:jpeg|webp|png));base64,([A-Za-z0-9+/=]+)$/) : null;
  if (!m) return null;
  const bin = atob(m[2]);
  const octets = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) octets[i] = bin.charCodeAt(i);
  // Signature du fichier : JPEG FF D8, PNG 89 50, WEBP « RIFF »
  const sig = (octets[0] === 0xff && octets[1] === 0xd8) || (octets[0] === 0x89 && octets[1] === 0x50) || (octets[0] === 0x52 && octets[1] === 0x49);
  return sig ? { octets, type: m[1] } : null;
}

const codeValide = (c: unknown) => typeof c === 'string' && /^[0-9]{8,14}$/.test(c);

async function envoisDuJour(env: Env, f: Fetch, ref: string | null, depuis: string): Promise<number> {
  const filtre = ref ? `compte_ref=eq.${encodeURIComponent(ref)}` : 'compte_ref=like.demo:*';
  const r = await f(`${env('SUPABASE_URL')}/rest/v1/contributions?${filtre}&cree=gte.${encodeURIComponent(depuis)}&select=id`, { headers: entetes(env) });
  if (!r.ok) throw new Error(`base ${r.status}`);
  return (await r.json()).length;
}

export const envoiContribution = pourAppli(async (c, d: Deps) => {
  if (c.verifier === true) return [200, { ouvert: true, limites: LIMITES }];
  if (c.liste === true) {
    // « Mes contributions » : état des produits envoyés par ce compte
    const moi = await identifierCompte(c.compte, d.env, d.fetch, { demoSansStripe: true });
    const r = await d.fetch(`${d.env('SUPABASE_URL')}/rest/v1/contributions?compte_ref=eq.${encodeURIComponent(moi.ref)}&order=cree.desc&limit=50&select=id,code,statut,raison_refus,cree`, { headers: entetes(d.env) });
    if (!r.ok) throw new Error(`base ${r.status}`);
    return [200, { contributions: await r.json() }];
  }
  if (!codeValide(c.code)) return [400, { erreur: 'code' }];
  if (c.accord !== true) return [400, { erreur: 'accord' }];
  const images: Record<string, { octets: Uint8Array; type: string }> = {};
  for (const nom of PHOTOS) {
    const img = decoderImage(c.photos?.[nom]);
    if (!img) return [400, { erreur: 'photo', photo: nom }];
    if (img.octets.length > LIMITES.octetsMax) return [413, { erreur: 'photo-trop-lourde', photo: nom }];
    images[nom] = img;
  }
  // Démonstration (module pas encore installé) : comptes non vérifiables, donc plafond global en plus du plafond par compte
  const compte = await identifierCompte(c.compte, d.env, d.fetch, { demoSansStripe: true });
  const depuis = new Date(d.maintenant() - 24 * 3600 * 1000).toISOString();
  if ((await envoisDuJour(d.env, d.fetch, compte.ref, depuis)) >= LIMITES.parJour) return [429, { erreur: 'limite-jour' }];
  if (compte.demo && (await envoisDuJour(d.env, d.fetch, null, depuis)) >= LIMITES.demoParJour) return [429, { erreur: 'limite-jour' }];
  const id = crypto.randomUUID();
  const photos: Record<string, string> = {};
  for (const nom of PHOTOS) {
    const chemin = `${id}/${nom}.${images[nom].type.split('/')[1].replace('jpeg', 'jpg')}`;
    const r = await d.fetch(`${d.env('SUPABASE_URL')}/storage/v1/object/contributions/${chemin}`, {
      method: 'POST', headers: { ...entetes(d.env), 'Content-Type': images[nom].type, 'x-upsert': 'false' }, body: images[nom].octets,
    });
    if (!r.ok) throw new Error(`stockage ${r.status}`);
    photos[nom] = chemin;
  }
  const r = await d.fetch(`${d.env('SUPABASE_URL')}/rest/v1/contributions`, {
    method: 'POST',
    headers: { ...entetes(d.env), 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify({ id, code: c.code, compte_ref: compte.ref, email: compte.email, statut: 'recue', photos, accord_licences: new Date(d.maintenant()).toISOString() }),
  });
  if (!r.ok) throw new Error(`base ${r.status}`);
  return [201, { id, statut: 'recue' }];
});
