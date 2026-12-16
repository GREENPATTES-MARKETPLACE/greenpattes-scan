/** Remplace {cle} par la valeur correspondante. */
export const fill = (tpl, vars) => String(tpl).replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
