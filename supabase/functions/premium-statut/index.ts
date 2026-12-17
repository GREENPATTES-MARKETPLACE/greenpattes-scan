// Edge Function Supabase « premium-statut » (voir _shared/premium.ts).
import { statut, servir } from '../_shared/premium.ts';

// @ts-ignore Deno est fourni par l'environnement Supabase
Deno.serve(servir(statut, (nom: string) => Deno.env.get(nom)));
