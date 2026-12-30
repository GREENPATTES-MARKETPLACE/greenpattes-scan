// Texte « (photos de l'étiquette, …) » adapté à la famille : on ne demande que ce qui sert à la noter.
// Les libellés et les données minimales viennent de src/scoring/rules.js.
export function elementsACompleter(family, rules) {
  const min = rules.minimumData?.[family];
  const t = rules.texts.aCompleter;
  const elements = ['photos de l\'étiquette'];
  if (!min) return [...elements, t.ingredients];
  if (min.ingredients) elements.push(t.ingredients);
  if (min.analysis?.length) elements.push(t.analysis);
  if (min.material) elements.push(t.material);
  return elements;
}

// manque (r.missing, facultatif) : seulement ce qui manque vraiment à cette fiche (contre-relecture du 30/12)
export function texteACompleter(family, rules, manque = null) {
  const t = rules.texts.aCompleter;
  const voulus = manque ? new Set(manque.map((k) => t[k]).filter(Boolean)) : null;
  const e = elementsACompleter(family, rules).filter((x, i) => i === 0 || !voulus || voulus.has(x))
    .concat(voulus?.has(t.unreadable) ? [t.unreadable] : []);
  return e.length > 1 ? `${e.slice(0, -1).join(', ')} et ${e.at(-1)}` : e[0];
}
