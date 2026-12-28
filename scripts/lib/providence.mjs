// Reviewed structure only. The editorial index makes a question discoverable.
// It does not classify any tradition as correct or import its copyrighted text.
export function indexProvidence(rows, registry) {
  const axes = new Set(registry.layers.find(l => l.id === 'providence').categories.map(c => c.id));
  const index = new Map();
  for (const row of rows) {
    const { ref, category, question, label, detail, readings } = row;
    const m = /^([A-Z1-3]{3}) (\d+):(\d+)(?:-(\d+))?$/.exec(ref);
    const book = m && registry.books.find(b => b.id === m[1]);
    if (!book || +m[2] < 1 || +m[2] > book.chapters || !axes.has(category) ||
        !/^[a-z0-9-]{3,81}$/.test(question) || !label || !detail ||
        !Number.isInteger(readings) || readings < 2 || readings > 8) throw Error('Invalid Providence link ' + ref);
    const key = m[1] + '/' + m[2], start = +m[3], end = +(m[4] || m[3]);
    const tags = index.get(key) || [];
    if (start < 1 || end < start || tags.some(t => start <= t.end && end >= t.start))
      throw Error('Invalid or overlapping Providence band ' + ref);
    tags.push({ category, start, end, question, ref, label: label + ' · ' + readings + ' readings',
      detail, method: 'rule', rule: 'providence-passage-index', source: 'bz-providence',
      witnesses: 1, status: 'SINGLE_PROPOSAL' });
    index.set(key, tags);
  }
  return (key, last) => {
    const tags = index.get(key);
    if (tags?.some(t => t.end > last)) throw Error('Providence outside chapter ' + key);
    return tags;
  };
}
