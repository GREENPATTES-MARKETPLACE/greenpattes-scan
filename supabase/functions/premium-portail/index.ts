// Edge Function Supabase « premium-portail » (voir _shared/premium.ts).
import { portail, servir } from '../_shared/premium.ts';

// @ts-ignore Deno est fourni par l'environnement Supabase
Deno.serve(servir(portail, (nom: string) => Deno.env.get(nom)));
