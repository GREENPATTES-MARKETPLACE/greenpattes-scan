// Edge Function Supabase « rappels-suivi » (voir _shared/rappels.ts).
import { suivi } from '../_shared/rappels.ts';
import { servir } from '../_shared/premium.ts';

// @ts-ignore Deno est fourni par l'environnement Supabase
Deno.serve(servir(suivi, (nom: string) => Deno.env.get(nom)));
