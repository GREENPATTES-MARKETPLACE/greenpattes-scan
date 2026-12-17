// Petit client Stripe sans dépendance (fetch + Web Crypto), utilisable dans Deno (Supabase) et dans Node (tests).
export type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

const API = 'https://api.stripe.com/v1';
export const VERSION_API = '2024-06-20';

/** { a: { b: 1 }, c: [x] } → a[b]=1&c[0]=x (format attendu par Stripe). */
export function encoder(obj: Record<string, unknown>, prefixe = ''): string {
  const parts: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const cle = prefixe ? `${prefixe}[${k}]` : k;
    if (Array.isArray(v)) v.forEach((x, i) => parts.push(typeof x === 'object' && x !== null ? encoder(x as Record<string, unknown>, `${cle}[${i}]`) : `${encodeURIComponent(`${cle}[${i}]`)}=${encodeURIComponent(String(x))}`));
    else if (typeof v === 'object') parts.push(encoder(v as Record<string, unknown>, cle));
    else parts.push(`${encodeURIComponent(cle)}=${encodeURIComponent(String(v))}`);
  }
  return parts.filter(Boolean).join('&');
}

export class ErreurStripe extends Error {
  statut: number;
  constructor(message: string, statut: number) { super(message); this.statut = statut; }
}

export async function stripe(cle: string, fetchFn: Fetch, methode: 'GET' | 'POST', chemin: string, params: Record<string, unknown> = {}) {
  const corps = encoder(params);
  const url = methode === 'GET' && corps ? `${API}${chemin}?${corps}` : `${API}${chemin}`;
  const r = await fetchFn(url, {
    method: methode,
    headers: { Authorization: `Bearer ${cle}`, 'Stripe-Version': VERSION_API, ...(methode === 'POST' ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}) },
    body: methode === 'POST' ? corps : undefined,
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new ErreurStripe(d?.error?.message || `Stripe ${r.status}`, r.status);
  return d;
}

const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

export async function hmacSha256(secret: string, message: string): Promise<string> {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(message)));
}

function egaliteConstante(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i += 1) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/**
 * Vérifie l'en-tête Stripe-Signature (t=…,v1=…) d'un webhook, comme la bibliothèque officielle :
 * HMAC-SHA256 de « t.corps » avec le secret du webhook, horodatage à moins de 5 minutes.
 */
export async function signatureValide(corps: string, entete: string | null, secret: string, maintenantS: number, toleranceS = 300): Promise<boolean> {
  if (!entete || !secret) return false;
  const morceaux = entete.split(',').map((x) => x.trim().split('='));
  const t = Number(morceaux.find(([k]) => k === 't')?.[1]);
  const v1 = morceaux.filter(([k]) => k === 'v1').map(([, v]) => v);
  if (!Number.isFinite(t) || !v1.length || Math.abs(maintenantS - t) > toleranceS) return false;
  const attendu = await hmacSha256(secret, `${t}.${corps}`);
  return v1.some((s) => egaliteConstante(s, attendu));
}
