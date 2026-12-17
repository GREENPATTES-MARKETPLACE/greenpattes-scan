// Edge Function Supabase « produit-publie » (voir _shared/validation.ts).
import { produitPublie } from '../_shared/validation.ts';
import { servir } from '../_shared/premium.ts';

// @ts-ignore Deno est fourni par l'environnement Supabase
Deno.serve(servir(produitPublie, (nom: string) => Deno.env.get(nom)));
