// E-mails de rappel officiel pour les abonnés Premium (demande de Chloé, 21/12/2026).
// - « rappels-suivi » : l'appli d'un abonné envoie la liste de ses produits (codes et noms), ou l'efface.
// - « rappels-envoi » : appelée chaque nuit après la mise à jour de la liste officielle. Compare, puis envoie un e-mail (Brevo).
// L'envoi est sans clé d'appel : il ne renvoie aucune donnée et n'écrit jamais deux fois pour le même rappel.
import type { Deps } from './premium.ts';
import { pourAppli } from './premium.ts';
import { identifierCompte, type Env } from './compte.ts';
import { APP_URL_PAR_DEFAUT, STATUTS_PREMIUM } from './offre.ts';
import type { Fetch } from './stripe.ts';

const MAX_PRODUITS = 1500;
type Produit = { code: string; nom: string };
type Rappel = { titre: string; marque?: string; motif?: string; risques?: string; date?: string; lien: string };

const h = (env: Env) => { const k = env('SUPABASE_SERVICE_ROLE_KEY') || ''; return { apikey: k, Authorization: `Bearer ${k}`, 'Content-Type': 'application/json' }; };
const rest = (env: Env, chemin: string) => `${env('SUPABASE_URL')}/rest/v1/${chemin}`;
const mode = (env: Env) => (String(env('STRIPE_SECRET_KEY') || '').startsWith('sk_live_') ? 'live' : 'test');
async function lignes(env: Env, f: Fetch, chemin: string) {
  const r = await f(rest(env, chemin), { headers: h(env) });
  if (!r.ok) throw new Error(`base ${r.status}`);
  return r.json();
}
async function effacer(env: Env, f: Fetch, ref: string) {
  const r = await f(rest(env, `rappels_suivi?compte_ref=eq.${encodeURIComponent(ref)}`), { method: 'DELETE', headers: { ...h(env), Prefer: 'return=minimal' } });
  if (!r.ok) throw new Error(`base ${r.status}`);
}
async function abonne(env: Env, f: Fetch, ref: string) {
  const a = (await lignes(env, f, `abonnements?compte_ref=eq.${encodeURIComponent(ref)}&select=*`))[0];
  return !!a && STATUTS_PREMIUM.includes(a.statut) && a.mode === mode(env);
}
const propre = (v: unknown, max: number) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, max);

export const suivi = pourAppli(async (c, d: Deps) => {
  const compte = await identifierCompte(c.compte, d.env, d.fetch);
  // « Ne plus recevoir d'e-mail » : la liste est effacée, même si l'abonnement est terminé
  if (c.actif === false) { await effacer(d.env, d.fetch, compte.ref); return [200, { actif: false }]; }
  if (!(await abonne(d.env, d.fetch, compte.ref))) return [403, { erreur: 'premium' }];
  const vus = new Set<string>();
  const produits: Produit[] = (Array.isArray(c.produits) ? c.produits : []).slice(0, MAX_PRODUITS)
    .map((p: any) => ({ code: String(p?.code ?? ''), nom: propre(p?.nom, 120) }))
    .filter((p: Produit) => /^[0-9]{8,14}$/.test(p.code) && !vus.has(p.code) && !!vus.add(p.code));
  const r = await d.fetch(rest(d.env, 'rappels_suivi?on_conflict=compte_ref'), {
    method: 'POST', headers: { ...h(d.env), Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ compte_ref: compte.ref, email: compte.email, produits, maj: new Date(d.maintenant()).toISOString() }),
  });
  if (!r.ok) throw new Error(`base ${r.status}`);
  return [200, { actif: true, produits: produits.length, email: !!d.env('BREVO_CLE') }];
});

const html = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[x] as string));
const dateFr = (s?: string) => { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}/${m[2]}/${m[1]}` : ''; };

/** Texte de l'e-mail : des faits de la fiche officielle, rien d'autre. */
export function courriel(liste: { produit: Produit; rappel: Rappel }[], appUrl: string) {
  const un = liste.length === 1;
  const blocs = liste.map(({ produit, rappel }) => `<div style="border:1px solid #F3B6B6;border-radius:12px;padding:14px 16px;margin:0 0 14px">
<p style="margin:0 0 6px"><strong>${html(produit.nom || rappel.titre)}</strong></p>
<p style="margin:0 0 6px">${html(rappel.titre)}${rappel.marque ? ` (${html(rappel.marque)})` : ''}${dateFr(rappel.date) ? `, rappel publié le ${dateFr(rappel.date)}` : ''}</p>
${rappel.motif ? `<p style="margin:0 0 6px">Motif : ${html(rappel.motif)}</p>` : ''}${rappel.risques ? `<p style="margin:0 0 6px">Risques indiqués : ${html(rappel.risques)}</p>` : ''}
<p style="margin:0"><a href="${html(rappel.lien)}">Voir la fiche officielle</a></p></div>`).join('');
  return {
    subject: un ? `Rappel officiel : ${propre(liste[0].produit.nom || liste[0].rappel.titre, 90)}` : `Rappel officiel : ${liste.length} de vos produits`,
    htmlContent: `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#1B3A39;max-width:560px">
<p>Bonjour,</p>
<p>${un ? 'Un produit que vous avez scanné ou mis en favori fait' : 'Des produits que vous avez scannés ou mis en favori font'} l'objet d'un rappel officiel, publié sur RappelConso, le site de l'État.</p>
${blocs}
<p>Le rappel concerne parfois certains lots seulement. Vérifiez le numéro de lot sur la fiche officielle avant de donner le produit à votre animal. S'il en a déjà mangé et que vous êtes inquiet, appelez votre vétérinaire.</p>
<p>L'équipe GREENPATTES</p>
<p style="font-size:13px;color:#5B7473">Vous recevez cet e-mail car il est inclus dans votre abonnement Premium. Vous pouvez l'arrêter dans l'appli, page <a href="${html(appUrl)}#/rappels">Alertes de rappel</a>. Source : RappelConso (DGCCRF), licence Ouverte.</p></div>`,
  };
}

export const envoi = pourAppli(async (_c, d: Deps) => {
  const cle = d.env('BREVO_CLE');
  if (!cle) return [200, { ok: false, raison: 'brevo' }];
  const appUrl = d.env('APP_URL') || APP_URL_PAR_DEFAUT;
  const liste = await d.fetch(`${appUrl}rappels.json`, { headers: { Accept: 'application/json' } });
  if (!liste.ok) throw new Error('rappels');
  const rappels: Record<string, Rappel> = (await liste.json()).rappels || {};
  for (let debut = 0; ; debut += 500) {
    const comptes = await lignes(d.env, d.fetch, `rappels_suivi?select=*&order=compte_ref.asc&limit=500&offset=${debut}`);
    for (const s of comptes) {
      // Compte de démonstration : adresse non vérifiée, aucun e-mail (sauf essai voulu par Chloé)
      if (String(s.compte_ref).startsWith('demo:') && d.env('RAPPELS_DEMO') !== s.email) continue;
      const concernes = (s.produits as Produit[]).filter((p) => Object.hasOwn(rappels, p.code) && /^https:\/\//.test(rappels[p.code].lien));
      if (!concernes.length || !(await abonne(d.env, d.fetch, s.compte_ref))) continue;
      const nouveaux: { produit: Produit; rappel: Rappel }[] = [];
      for (const produit of concernes) {
        const rappel = rappels[produit.code];
        // Noté avant l'envoi : deux appels en même temps ne peuvent pas écrire deux fois
        const r = await d.fetch(rest(d.env, 'rappels_envoyes'), { method: 'POST', headers: { ...h(d.env), Prefer: 'return=minimal' }, body: JSON.stringify({ compte_ref: s.compte_ref, code: produit.code, lien: rappel.lien }) });
        if (r.ok) nouveaux.push({ produit, rappel }); else if (r.status !== 409) throw new Error(`base ${r.status}`);
      }
      if (!nouveaux.length) continue;
      const envoye = await d.fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST', headers: { 'api-key': cle, 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ sender: { name: 'GREENPATTES Scan', email: d.env('BREVO_EXPEDITEUR') || 'contact@greenpattes.com' }, to: [{ email: s.email }], ...courriel(nouveaux, appUrl) }),
      }).then((r) => r.ok, () => false);
      // Échec : la note est retirée, l'envoi sera refait la nuit suivante
      if (!envoye) for (const { produit, rappel } of nouveaux) await d.fetch(rest(d.env, `rappels_envoyes?compte_ref=eq.${encodeURIComponent(s.compte_ref)}&code=eq.${produit.code}&lien=eq.${encodeURIComponent(rappel.lien)}`), { method: 'DELETE', headers: { ...h(d.env), Prefer: 'return=minimal' } });
    }
    if (comptes.length < 500) break;
  }
  return [200, { ok: true }];
});
