// Edge Function Supabase « contribution-validation » (voir _shared/validation.ts).
import { validation } from '../_shared/validation.ts';
import { servir } from '../_shared/premium.ts';

// @ts-ignore Deno est fourni par l'environnement Supabase
Deno.serve(servir(validation, (nom: string) => Deno.env.get(nom)));
