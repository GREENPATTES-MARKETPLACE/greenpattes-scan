// Edge Function Supabase « rappels-envoi » (voir _shared/rappels.ts).
import { envoi } from '../_shared/rappels.ts';
import { servir } from '../_shared/premium.ts';

// @ts-ignore Deno est fourni par l'environnement Supabase
Deno.serve(servir(envoi, (nom: string) => Deno.env.get(nom)));
