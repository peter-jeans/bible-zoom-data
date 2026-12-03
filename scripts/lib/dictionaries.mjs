// Content engine E1 + E2 (docs/SCOPE-content-engines.md, owner 2026-12-03): public-domain Bible
// dictionaries joined to the layers by exact keys, with no AI.
//  - E1: a dictionary article for each world word (headword + aliases): the opening sentences.
//  - E2: a verse index: for each verse, the article paragraphs that cite it (the sources mark their own
//    Bible references), ranked by how specific the paragraph is (fewest references first), quoting only
//    the sentences around the citation.
// Every excerpt is a direct quotation and carries its source id, work, year and headword (owner rule,
// 2026-12-03: references always; anything summarised or reworked later is marked as adapted and lists
// every source it used).
import { dictionaryOf, plainText } from './sword.mjs';
import { OSIS } from './openbible.mjs';

export const DICTIONARIES = [
  { id: 'easton-sword', module: 'Easton', work: "Easton's Bible Dictionary", year: 1897 },
  { id: 'isbe', module: 'ISBE', work: 'International Standard Bible Encyclopedia', year: 1915 },
  { id: 'smith', module: 'Smith', work: "Smith's Bible Dictionary", year: 1863 },
];

// World word → headword, where the word itself is not the headword (or is another sense).
export const ALIAS = {
  mountain: 'mount', mountains: 'mount', hill: 'hill', clothes: 'dress', clothing: 'dress', raiment: 'dress', garment: 'dress', garments: 'dress', vesture: 'dress',
  threshingfloor: 'threshing-floor', threshingfloors: 'threshing-floor', palm: 'palm tree', palms: 'palm tree', calves: 'calf', potter: 'pottery', potters: 'pottery',
  timber: 'wood', treasure: 'treasure', treasures: 'treasure', colt: 'ass', kine: 'cow', oxen: 'ox', wolves: 'wolf', leaves: 'leaf', loaves: 'bread', loaf: 'bread',
  turtledove: 'turtle-dove', turtledoves: 'turtle-dove', honeycomb: 'honey', weaver: 'weaving', weavers: 'weaving', thread: 'thread', craftsmen: 'craftsman',
  buryingplace: 'burial', sepulchre: 'sepulchre', snuffers: 'snuffers', sack: 'sackcloth', sacks: 'sack', morter: 'mortar', fenced: 'fenced cities', fortress: 'fortification',
  storm: 'tempest', star: 'stars', bulls: 'bull', golden: 'gold', brasen: 'brass', spears: 'spear', swords: 'sword', ram: 'sheep', rams: 'sheep',
  flock: 'sheep', flocks: 'sheep', ewe: 'sheep', unleavened: 'leaven', spice: 'spices', vineyards: 'vineyard', grapes: 'vine', trumpets: 'trumpet', basons: 'basin', boards: 'board', pasture: 'pasture', pastures: 'pasture', sticks: 'wood', flower: 'flowers', cloth: 'cloth', store: 'store-cities',
};
// Headwords whose article is another sense than the world word (a person, a place, a figure of speech).
// "ark" (Noah's or the covenant's) and "shittim" (tree or place) are too ambiguous to join by word alone.
export const OTHER_SENSE = new Set(['shittim', 'ark', 'arks', 'pen', 'bee', 'hen', 'owl', 'hook', 'table', 'tables', 'way', 'lot', 'line', 'lines']);

const idOf = books => Object.fromEntries(OSIS.map((o, i) => [o, books[i].id]));
const MARK = /⟦([1-3A-Z]{3})\|(\d+)\|(\d+)⟧/g;
const shortOf = books => Object.fromEntries(books.map(b => [b.id, b.short || b.id]));

// One article → paragraphs: { text with ⟦BOOK|c|v⟧ markers, refs: Set("BOOK|c|v") }.
function paragraphs(raw, ids, chapters) {
  const out = [];
  for (const part of raw.split(/<\/p>|<\/li>|<lb\s*\/?>\s*<lb\s*\/?>/i)) {
    const refs = new Set();
    // A short reference ("21:6", "13") belongs to the book of the reference before it. The modules sometimes
    // code it with another book (Easton's "Rev. 1:8; 21:6" as Gen.21.6), so the book is taken from there.
    let last = null;
    const marked = part.replace(/<ref\s+osisRef="Bible:([1-3]?[A-Za-z]+)\.(\d+)\.(\d+)[^"]*"[^>]*>(.*?)<\/ref>/g, (_, b, c, v, shown) => {
      let id = ids[b]; if (!id) return '';
      const label = plainText(shown), bare = !/[A-Za-z]/.test(label);
      if (bare && last && last.id !== id) id = last.id;
      if (bare && last && !label.includes(':')) c = last.c; // "13" after "6:9" is 6:13
      if (!(+c >= 1 && +c <= (chapters[id] || 0))) return '';
      last = { id, c }; refs.add(`${id}|${+c}|${+v}`); return `⟦${id}|${+c}|${+v}⟧`;
    });
    const text = plainText(marked).replace(/\s+/g, ' ').trim();
    if (text) out.push({ text, refs });
  }
  return out;
}

// Sentences, not split after an abbreviation ("comp. Ex.", "Heb. mizbe'ah", "i.e.").
const ABBR = /\b(?:comp|cf|Heb|Gr|Lat|Arab|Syr|lit|ver|vs|ch|chap|i\.e|e\.g|viz|etc|St|Dr|Mr|Mt|R\.V|A\.V|marg|LXX|Comp|See|see|No|ff|f|ibid|Ex|Gen|Lev|Num|Deut|Josh|Judg|Sam|Kings|Chr|Neh|Esth|Ps|Prov|Eccl|Isa|Jer|Lam|Ezek|Dan|Hos|Obad|Mic|Nah|Hab|Zeph|Hag|Zech|Mal|Matt|Rom|Cor|Gal|Eph|Phil|Col|Thess|Tim|Philem|Jas|Pet|Rev)\.$/;
function sentences(text) {
  const raw = text.split(/(?<=[.!?”"])\s+(?=[A-Z“"(⟦])/), out = [];
  for (const s of raw) { if (out.length && ABBR.test(out[out.length - 1])) out[out.length - 1] += ` ${s}`; else out.push(s); }
  return out;
}
// Markers back to readable references ("Gen 22:6"); runs in one chapter shorten ("Gen 22:6, 10").
function readable(text, short) {
  let last = '';
  return text.replace(MARK, (_, b, c, v) => { const head = `${b}|${c}`; const r = head === last ? v : `${short[b]} ${c}:${v}`; last = head; return r; })
    .replace(/\(\s*[,;]\s*/g, '(').replace(/\s*[,;]\s*\)/g, ')').replace(/\(\s*\)/g, '').replace(/\s+([,.;:])/g, '$1').replace(/\s{2,}/g, ' ').trim();
}
const clip = (s, max) => (s.length <= max ? s : `${s.slice(0, max).replace(/\s+\S*$/, '')}…`);
// A paragraph that is an outline, a pronunciation line or a heading, not prose.
const prose = t => !(t.length < 320 && /:\s*$/.test(t)) && t.length >= 60 && (t.match(/[a-z]/g) || []).length / t.length > 0.55 && !/^[IVX]+\.\s/.test(t);

export async function loadDictionaries(cache, books) {
  const ids = idOf(books), short = shortOf(books), chapters = Object.fromEntries(books.map(b => [b.id, b.chapters])), dicts = [];
  for (const d of DICTIONARIES) {
    let map; try { map = await dictionaryOf(cache, d.module); } catch { console.log(`Dictionary ${d.module}: not in the cache, skipped.`); continue; }
    const articles = new Map();
    for (const [key, raw] of map) articles.set(key, paragraphs(raw, ids, chapters));
    dicts.push({ ...d, articles });
  }
  const lib = { dicts, short, alias: w => ALIAS[String(w).toLowerCase()] };
  // All prose sentences of an article (after following a "See …" pointer), as readable text.
  lib.sentencesOf = (d, head) => { const [, ps] = follow(d, head); return (ps || []).flatMap(p => sentences(readable(p.text, short))).filter(x => /[a-z]{3}/.test(x)); };
  return lib;
}

// E1: the opening of the article for a word, from each dictionary that has one (Easton's first).
export function articleFor(lib, word, { max = 320 } = {}) {
  const w = String(word).toLowerCase(), heads = [ALIAS[w], w, w.replace(/s$/, ''), w.replace(/es$/, ''), w.replace(/ies$/, 'y')].filter(Boolean);
  if (OTHER_SENSE.has(w) && !ALIAS[w]) return [];
  const out = [];
  for (const d of lib.dicts) {
    for (const h0 of heads) {
      const [h, ps] = follow(d, h0); if (!ps) continue;
      const first = ps.map(p => p.text).find(t => prose(readable(t, lib.short).replace(/^\S+\s*/, '')));
      if (!first) break;
      let t = readable(first, lib.short).replace(new RegExp(`^${h.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&')}\\s+`, 'i'), '').replace(/^[a-z'’-]+:\s*/, '');
      const ss = sentences(t); let s = '';
      for (const x of ss) { if (s && (s + x).length > max) break; s += `${s ? ' ' : ''}${x}`; }
      if (s.length >= 40) out.push({ src: d.id, work: d.work, year: d.year, head: h, text: clip(s, max + 80), kind: 'quote' });
      break;
    }
  }
  return out;
}

// E2: verse → ranked excerpts. Returns Map("BOOK|c") → { [v]: [excerpt…] }.
export function verseIndex(lib, { perVerse = 6, max = 600 } = {}) {
  const byVerse = new Map();
  for (const d of lib.dicts) for (const [key, ps] of d.articles) ps.forEach((p, i) => {
    if (!p.refs.size) return;
    for (const r of p.refs) { if (!byVerse.has(r)) byVerse.set(r, []); byVerse.get(r).push({ d, key, i, p, n: p.refs.size }); }
  });
  const out = new Map();
  for (const [r, list] of byVerse) {
    const [b, c, v] = r.split('|');
    // One excerpt per article per verse; the most specific paragraphs first, then Easton's (shortest) first.
    const seen = new Set(), picked = [];
    for (const x of list.sort((a, b) => a.n - b.n || a.d.year - b.d.year)) {
      const art = `${x.d.id}|${x.key}`; if (seen.has(art)) continue;
      const marker = `⟦${b}|${c}|${v}⟧`, ss = sentences(x.p.text);
      const at = ss.findIndex(s => s.includes(marker)); if (at < 0) continue;
      let text = ss[at];
      if (readable(text, lib.short).length < 140 && at > 0) text = `${ss[at - 1]} ${text}`;
      if (readable(text, lib.short).length < 140 && ss[at + 1]) text = `${text} ${ss[at + 1]}`;
      const t = clip(readable(text, lib.short), max);
      if (t.length < 30 || !/[a-z]{3}/.test(t)) continue;
      seen.add(art);
      picked.push({ src: x.d.id, head: titleCase(x.key), text: t, refs: x.n, kind: 'quote' });
      if (picked.length >= perVerse) break;
    }
    if (!picked.length) continue;
    const k = `${b}|${c}`; if (!out.has(k)) out.set(k, {}); out.get(k)[v] = picked;
  }
  return out;
}
// "See VINE", "See ARMOR, III, 5", Smith's "[ARMS, ARMOR]": a short article that only points elsewhere is
// replaced by the article it points to (one step, first target).
function follow(d, head) {
  let ps = d.articles.get(head.toUpperCase()); if (!ps) return [head, null];
  const all = ps.map(p => p.text).join(' ').trim();
  if (all.length < 120) {
    const m = /^(?:[a-z'’ -]+[.:]\s*)?\[?See\s+([A-Z][A-Z' -]+?)(?=[,;.\]]|$)|^\[(?:See\s+)?([A-Z][A-Z' -]+?)[,\]]/.exec(all.replace(/^[a-z'’-]+\.\s*/, ''));
    const to = (m?.[1] || m?.[2] || '').trim();
    if (to && to !== head.toUpperCase() && d.articles.has(to)) return [to.toLowerCase(), d.articles.get(to)];
    return [head, null];
  }
  return [head, ps];
}
const titleCase = k => k.toLowerCase().replace(/(^|[\s,;(-])([a-z])/g, (_, a, b) => a + b.toUpperCase());
