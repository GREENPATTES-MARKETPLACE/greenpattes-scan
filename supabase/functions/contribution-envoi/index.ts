// Edge Function Supabase « contribution-envoi » (voir _shared/contributions.ts).
import { envoiContribution } from '../_shared/contributions.ts';
import { servir } from '../_shared/premium.ts';

// @ts-ignore Deno est fourni par l'environnement Supabase
Deno.serve(servir(envoiContribution, (nom: string) => Deno.env.get(nom)));
