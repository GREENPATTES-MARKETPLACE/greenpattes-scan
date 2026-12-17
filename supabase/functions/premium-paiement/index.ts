// Edge Function Supabase « premium-paiement » (voir _shared/premium.ts).
import { paiement, servir } from '../_shared/premium.ts';

// @ts-ignore Deno est fourni par l'environnement Supabase
Deno.serve(servir(paiement, (nom: string) => Deno.env.get(nom)));
