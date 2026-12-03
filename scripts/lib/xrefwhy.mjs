// Content engine E5 (docs/SCOPE-content-engines.md, 2026-12-03), no AI: why two cross-referenced verses
// connect, found by rule from the KJV text and its Strong's numbers.
//  1. a run of four or more identical words (a quotation or close echo);
//  2. the same person or place named in both;
//  3. the same uncommon original word (Strong's number used at most 400 times);
//  else: readers link them (OpenBible.info votes), with no shared word found by rule.
const STOP_NAMES = new Set(['God', 'LORD', 'Lord', 'GOD', 'I', 'O', 'And', 'But', 'For', 'Then', 'Now', 'Thus', 'Behold', 'The', 'Ye', 'Thou', 'He', 'She', 'They', 'Who', 'What', 'When', 'Why', 'Let', 'Is', 'Are', 'Amen', 'Lo', 'Yea', 'Nay', 'In', 'If', 'So', 'As', 'Therefore', 'Wherefore', 'Verily', 'Blessed', 'Hear', 'Holy', 'Spirit', 'Ghost', 'Father', 'Son', 'Most', 'High', 'Almighty']);
const norm = w => w.toLowerCase().replace(/[^\p{L}'’]/gu, '');
const COMMON = new Set('the and of to that in he shall unto for i his a they be is him them not it with all thou thy was which my me said but ye their have will were from as are when this out up there upon by at so on be her hath came then you one into had an or what before no do am us our we him let shalt thee made also even let'.split(' '));

export function explainCrossReferences(xref, verseWords, strongCount, short) {
  let explained = 0, total = 0;
  const label = k => { const [b, c, v] = k.split('|'); return `${short[b] || b} ${c}:${v}`; };
  for (const [book, chs] of Object.entries(xref)) for (const [ch, tags] of Object.entries(chs)) for (const t of tags) {
    const a = verseWords.get(`${book}|${ch}|${t.start}`); if (!a) continue;
    const parts = [];
    for (const l of t.links) {
      total++;
      const [bb, bc, bv] = l.ref.split('.'), key = `${bb}|${bc}|${bv}`, b = verseWords.get(key);
      const why = b ? reason(a, b, strongCount) : null;
      if (why) { l.why = why; explained++; }
      parts.push(`${label(key)} (${l.votes} votes)${why ? `: ${why}` : ''}`);
    }
    t.detail = `Most-voted cross-references: ${parts.join('; ')}.`;
    t.method_note = 'Why each passage connects is found by a rule (no AI): a run of four or more shared words, the same person or place named in both, or the same uncommon original word (Strong’s number). Where none is found, readers link them by theme. Votes are from OpenBible.info.';
  }
  return { explained, total };
}

function reason(a, b, strongCount) {
  // 1. Shared run of 4+ words.
  const wa = a.map(w => norm(w.text)), wb = b.map(w => norm(w.text)), joined = ` ${wb.join(' ')} `;
  let best = '';
  for (let i = 0; i < wa.length; i++) for (let n = Math.min(12, wa.length - i); n >= 4; n--) {
    const run = wa.slice(i, i + n); if (run.every(x => COMMON.has(x))) continue;
    if (joined.includes(` ${run.join(' ')} `)) { if (n > best.split(' ').length) best = a.slice(i, i + n).map(w => w.text.replace(/[,.;:!?]+$/, '')).join(' '); break; }
  }
  if (best && best.split(' ').length >= 4) return `shares the words “${best}”`;
  // 2. Same names.
  const names = x => new Set(x.filter((w, i) => /^[A-Z][a-z]{2,}/.test(w.text) && !STOP_NAMES.has(w.text.replace(/[^A-Za-z]/g, '')) && (i > 0 || w.strong?.match(/^[HG]\d/))).map(w => w.text.replace(/[^A-Za-z]/g, '').replace(/s$/, '')));
  const na = names(a), nb = names(b), sharedNames = [...na].filter(x => nb.has(x));
  // 3. Same uncommon Strong's number.
  const sb = new Map(b.filter(w => w.strong).map(w => [w.strong, w.text]));
  const rare = [...new Map(a.filter(w => w.strong && sb.has(w.strong) && (strongCount.get(w.strong) || 0) <= 400 && !COMMON.has(norm(w.text))).map(w => [w.strong, w])).values()]
    .filter(w => !sharedNames.includes(w.text.replace(/[^A-Za-z]/g, '').replace(/s$/, '')))
    .sort((x, y) => (strongCount.get(x.strong) || 0) - (strongCount.get(y.strong) || 0)).slice(0, 2);
  const bits = [];
  if (sharedNames.length) bits.push(`both name ${list(sharedNames.slice(0, 3))}`);
  if (rare.length) bits.push(`the same original word${rare.length > 1 ? 's' : ''} ${list(rare.map(w => `“${norm(w.text)}” (${w.strong.replace(/^([HG])0*(\d+).*$/, '$1$2')})`))}`);
  return bits.length ? bits.join('; ') : null;
}
const list = xs => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
