// Edge Function Supabase « premium-webhook » (voir _shared/premium.ts).
import { webhook, servir } from '../_shared/premium.ts';

// @ts-ignore Deno est fourni par l'environnement Supabase
Deno.serve(servir(webhook, (nom: string) => Deno.env.get(nom)));
