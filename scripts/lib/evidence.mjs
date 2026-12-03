// Content engine E9 (docs/SCOPE-passage-briefs.md 4.7, owner 2026-12-03), no AI: an evidence score for
// every story unit, so a passage brief leaves out a thin section instead of letting the AI pad it.
// Story units are the unfoldingWord outline sections in the Structure layer. Each brief section counts the
// usable facts the layers hold for the unit's verses; a section is "ready" when it meets its minimum.
export const SECTION_MINIMUM = { story: 1, places: 1, people: 1, world: 2, life: 2, built: 2, readings: 3 };

export function storyUnits(book, ch, layers) {
  const sections = (layers.structure || []).filter(t => t.category === 'section' && t.status === 'SETTLED');
  return sections.map(t => ({ start: t.start, end: t.end, title: t.label }));
}

// pack: { layers }, enc: { verses } or null, dict: { words }.
export function scoreUnit(unit, pack, enc, dict, previousUnits) {
  const L = pack.layers, inUnit = t => t.start <= unit.end && (t.end || t.start) >= unit.start;
  const count = (id, f = () => true) => (L[id] || []).filter(t => inUnit(t) && f(t)).length;
  const things = new Set((['objects', 'nature', 'materials']).flatMap(id => (L[id] || []).filter(inUnit).flatMap(t => t.words || [])));
  const explained = [...things].filter(w => dict.words[w]).length;
  let encItems = 0; if (enc) for (const [v, list] of Object.entries(enc.verses)) if (+v >= unit.start && +v <= unit.end) encItems += list.length;
  const score = {
    story: previousUnits,
    places: count('places'),
    people: new Set((L.names || []).filter(inUnit).map(t => t.label.split(/[ —(]/)[0])).size,
    world: count('customs') + count('history') + Math.min(encItems, 20),
    life: explained,
    built: count('form') + count('structure') + count('voice') + count('poetry'),
    readings: count('intertext') + count('typology') + count('reception') + count('genre', t => t.source),
  };
  const ready = Object.fromEntries(Object.entries(SECTION_MINIMUM).map(([k, min]) => [k, score[k] >= min]));
  return { score, ready, readyCount: Object.values(ready).filter(Boolean).length };
}
