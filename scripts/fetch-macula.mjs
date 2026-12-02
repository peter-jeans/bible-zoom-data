// World layers by meaning (owner 2026-12-03, step 1): every Hebrew and Greek noun is placed in a category by
// its semantic domain, not by an English word list. Source: MACULA Hebrew and Greek Linguistic Datasets
// (Biblica, CC BY 4.0), whose domains come from the Semantic Dictionary of Biblical Hebrew (SDBH) and Louw–Nida
// (United Bible Societies, used with permission in MACULA).
//
// Writes seed/bible/world/strong-domains.json: { "H738": "animal", "G5560": ... }. Each Strong's number gets the
// category that most of its noun uses fall in (at least half), so one odd sense does not move a word.
// Run: node scripts/fetch-macula.mjs   (downloads about 105 MB into .cache/macula, then derives the small table)
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const CACHE = '.cache/macula';
const FILES = {
  heb: 'https://media.githubusercontent.com/media/Clear-Bible/macula-hebrew/main/WLC/tsv/macula-hebrew.tsv',
  grk: 'https://raw.githubusercontent.com/Clear-Bible/macula-greek/main/SBLGNT/tsv/macula-greek-SBLGNT.tsv',
};

// SDBH lexical domains (Hebrew). The longest matching prefix wins.
const HEB = [
  ['001001002001', 'animal'], ['001003', 'plant'], ['001005002002', 'landform'], ['001005002001', 'sky'],
  ['001006001', 'weather'], ['001006004', 'weather'], ['001006011', 'weather'],
  ['001004003', 'food'], ['001004001002', 'clothing'], ['001004001005', 'clothing'], ['001004001011', 'clothing'],
  ['001005001', 'building'], ['001004001020', 'tool'], ['001004001019', 'tool'], ['001004001015', 'tool'], ['001004001017', 'tool'],
  ['001004001003', 'vessel'],
  ['001006008', 'metal'], ['001006015', 'stone'], ['001004001009', 'stone'], ['001006003', 'textile'], ['001006005', 'earth'],
  ['001004001004', 'cord'], ['001004001018', 'cord'], ['001006013', 'spice'], ['001004001007', 'workshop'],
  ['001004001014', 'writing'], ['001004001013', 'instrument'],
];
// Louw–Nida (Greek): [domain, from, to) on the entry number.
const GRK = [
  [1, 39, 80, 'landform'], [14, 1, 30, 'weather'], [3, 0, 1000, 'plant'], [4, 0, 1000, 'animal'], [5, 0, 1000, 'food'],
  [2, 49, 63, 'metal'], [2, 21, 49, 'stone'], [2, 10, 21, 'earth'],
  [6, 0, 10, 'tool'], [6, 10, 20, 'cord'], [6, 20, 53, 'tool'], [6, 55, 70, 'writing'], [6, 70, 83, 'money'], [6, 83, 90, 'instrument'],
  [6, 118, 150, 'vessel'], [6, 150, 160, 'textile'], [6, 160, 200, 'clothing'], [6, 200, 210, 'spice'], [6, 220, 230, 'glass'],
  [7, 0, 60, 'building'], [7, 60, 70, 'workshop'],
];
// Words placed by hand where the domains are too broad or mix people (craftsmen) with others.
const FIXED = {
  // Crafts and trades
  H2796: 'craft', H6884: 'craft', H707: 'craft', H3526: 'craft', H7543: 'craft', H2672: 'craft', H1443: 'craft', H6875: null,
  G5045: 'craft', G1038: 'craft', G2763: 'craft', G695: 'craft', G5471: 'craft', G4635: 'craft',
  // Glass, and Greek sky words
  H2137: 'glass', G2246: 'sky', G4582: 'sky', G792: 'sky', G798: 'sky', G3772: 'sky',
  // Textiles in Greek (purple, fine linen, silk) and incense
  G4209: 'textile', G1040: 'textile', G1039: 'textile', G4596: 'textile', G3030: 'spice', G3031: 'spice', G2575: 'workshop',
  H3335: 'craft',
  // Checked against the most frequent words in each category (2026-12-03): too general to band, or a
  // different sense from the domain's majority.
  H776: null, H127: null, G1093: null, H5159: null, H4467: null, H4054: null, H3424: null, H4083: null, H4150: null, H7161: null,
  H1793: null, H5526: null, H3344: null, G2807: null, G4657: null,
  H3754: 'plant', G3631: 'food', G5464: 'weather', G5510: 'weather', G2766: 'building', G3690: 'food', H7603: 'food', G1637: 'food',
  G285: 'earth', G2894: 'vessel', G3608: 'clothing', G968: 'building', G5038: 'building', G3320: 'building', G5536: 'money',
};

async function get(name) {
  const file = `${CACHE}/${name}.tsv`;
  if (!existsSync(file)) {
    await mkdir(CACHE, { recursive: true });
    const res = await fetch(FILES[name], { headers: { 'User-Agent': 'BibleZoomDataBuild/1.0 (open-data build)' } });
    if (!res.ok) throw new Error(`MACULA download failed: ${name} HTTP ${res.status}`);
    await writeFile(file, Buffer.from(await res.arrayBuffer()));
  }
  const [head, ...lines] = (await readFile(file, 'utf8')).split('\n');
  const cols = head.split('\t');
  return lines.filter(Boolean).map(l => Object.fromEntries(l.split('\t').map((v, i) => [cols[i], v])));
}

const votes = new Map();
const vote = (strong, cat) => { if (!strong) return; const m = votes.get(strong) || new Map(); m.set(cat || '-', (m.get(cat || '-') || 0) + 1); votes.set(strong, m); };

for (const r of await get('heb')) {
  if (r.pos !== 'noun') continue;
  const s = r.strongnumberx && `H${parseInt(r.strongnumberx, 10)}`;
  if (!s || s === 'HNaN') continue;
  let cat = null, best = 0;
  for (const d of (r.lexdomain || '').split(/\s+/)) for (const [p, c] of HEB) if (d.startsWith(p) && p.length > best) { best = p.length; cat = c; }
  vote(s, cat);
}
for (const r of await get('grk')) {
  if (r.class !== 'noun') continue;
  const s = r.strong && `G${parseInt(r.strong, 10)}`;
  if (!s || s === 'GNaN') continue;
  let cat = null;
  for (const ln of (r.ln || '').split(/\s+/)) {
    const [d, e] = ln.split('.').map(x => parseFloat(x));
    const hit = GRK.find(([dd, a, b]) => dd === d && e >= a && e < b);
    if (hit) { cat = hit[3]; break; }
  }
  vote(s, cat);
}

const out = {};
for (const [s, m] of votes) {
  if (s in FIXED) { if (FIXED[s]) out[s] = FIXED[s]; continue; }
  const total = [...m.values()].reduce((a, b) => a + b, 0);
  const [cat, n] = [...m.entries()].filter(([c]) => c !== '-').sort((a, b) => b[1] - a[1])[0] || [];
  if (cat && n / total >= 0.5) out[s] = cat;
}
for (const [s, c] of Object.entries(FIXED)) if (c && !(s in out)) out[s] = c;
const sorted = Object.fromEntries(Object.entries(out).sort(([a], [b]) => a[0].localeCompare(b[0]) || parseInt(a.slice(1)) - parseInt(b.slice(1))));
await mkdir('seed/bible/world', { recursive: true });
await writeFile('seed/bible/world/strong-domains.json', JSON.stringify({
  about: 'Strong\'s number → World category, from MACULA Hebrew and Greek semantic domains (SDBH, Louw–Nida). Generated by scripts/fetch-macula.mjs; do not edit by hand (hand placements are in FIXED there).',
  source: ['macula-hebrew', 'macula-greek'], generated: new Date().toISOString().slice(0, 10), domains: sorted,
}, null, 0) + '\n');
const counts = Object.values(sorted).reduce((m, c) => ((m[c] = (m[c] || 0) + 1), m), {});
console.log(`Strong's domains: ${Object.keys(sorted).length} words.`, counts);
