// Passage-brief evidence pack (docs/SCOPE-passage-briefs.md 4.2), built by rule, no AI.
// Reads the published data (packs, details, encyclopedia, dictionary, units, cards, text) for one story
// unit and returns numbered evidence items e1, e2 … grouped by brief section, capped by the template.
// Every item keeps its layer, source, status and method, so the brief can cite it and show its standing.
// This is the reference implementation the app's scorer (src/lib/passageBrief.js) will follow.

const BOOKS = 'GEN Gen,EXO Exo,LEV Lev,NUM Num,DEU Deu,JOS Jos,JDG Jdg,RUT Rut,1SA 1Sa,2SA 2Sa,1KI 1Ki,2KI 2Ki,1CH 1Ch,2CH 2Ch,EZR Ezr,NEH Neh,EST Est,JOB Job,PSA Psa,PRO Pro,ECC Ecc,SNG Sng,ISA Isa,JER Jer,LAM Lam,EZK Ezk,DAN Dan,HOS Hos,JOL Jol,AMO Amo,OBA Oba,JON Jon,MIC Mic,NAM Nam,HAB Hab,ZEP Zep,HAG Hag,ZEC Zec,MAL Mal,MAT Mat,MRK Mrk,LUK Luk,JHN Jhn,ACT Act,ROM Rom,1CO 1Co,2CO 2Co,GAL Gal,EPH Eph,PHP Php,COL Col,1TH 1Th,2TH 2Th,1TI 1Ti,2TI 2Ti,TIT Tit,PHM Phm,HEB Heb,JAS Jas,1PE 1Pe,2PE 2Pe,1JN 1Jn,2JN 2Jn,3JN 3Jn,JUD Jud,REV Rev';
const SHORT = Object.fromEntries(BOOKS.split(',').map(x => x.split(' ')));
const NAMES = Object.fromEntries('GEN Genesis,EXO Exodus,LEV Leviticus,NUM Numbers,DEU Deuteronomy,JOS Joshua,JDG Judges,RUT Ruth,1SA 1 Samuel,2SA 2 Samuel,1KI 1 Kings,2KI 2 Kings,1CH 1 Chronicles,2CH 2 Chronicles,EZR Ezra,NEH Nehemiah,EST Esther,JOB Job,PSA Psalm,PRO Proverbs,ECC Ecclesiastes,SNG Song of Songs,ISA Isaiah,JER Jeremiah,LAM Lamentations,EZK Ezekiel,DAN Daniel,HOS Hosea,JOL Joel,AMO Amos,OBA Obadiah,JON Jonah,MIC Micah,NAM Nahum,HAB Habakkuk,ZEP Zephaniah,HAG Haggai,ZEC Zechariah,MAL Malachi,MAT Matthew,MRK Mark,LUK Luke,JHN John,ACT Acts,ROM Romans,1CO 1 Corinthians,2CO 2 Corinthians,GAL Galatians,EPH Ephesians,PHP Philippians,COL Colossians,1TH 1 Thessalonians,2TH 2 Thessalonians,1TI 1 Timothy,2TI 2 Timothy,TIT Titus,PHM Philemon,HEB Hebrews,JAS James,1PE 1 Peter,2PE 2 Peter,1JN 1 John,2JN 2 John,3JN 3 John,JUD Jude,REV Revelation'.split(',').map(x => [x.slice(0, 3), x.slice(4)]));
const osis = r => { const [b, c, v] = r.split('.'); return `${NAMES[b] || b} ${c}:${v}`; };
// What marks a commentary gloss as wrestling with the command (in priority order).
const MORAL = [/did not (?:desire|want)/i, /complaint|you told me/i, /\btrial\b|\btried\b/i];
const WORLD_PRIORITY = [/firstborn|sacrific/i, /burnt offering/i, /offering/i, /tempt/i, /custom|priesthood/i];
const SKY_AND_COMMON = new Set(['heaven', 'heavens', 'seed', 'stars', 'sea', 'sand', 'earth', 'mountains', 'mount', 'water', 'waters', 'day', 'light']);
const STOP = new Set('the a an and of to in on at for with his her their your my our he she they it is was be i you me him them this that said says will shall not unto from by as so there then when'.split(' '));

export function buildEvidence({ read, book, ch, start, end, template, drawings }) {
  const pack = read(`packs/${book}/${ch}`), details = read(`details/${book}/${ch}`) || {};
  const enc = read(`encyclopedia/${book}/${ch}`), dict = read('library/dictionary'), units = read('briefs/units');
  const cardsIndex = read('cards/index'), text = read(`text/WEB/${book}/${ch}`), sources = [...read('sources')];
  const L = pack.layers, caps = template.evidence_rules.caps;
  const srcName = id => { const x = sources.find(s => s.id === id); return x ? `${x.title}${x.author ? `, ${x.author}` : ''}${x.date ? ` (${x.date})` : ''}` : id; };
  const inRange = t => t.start <= end && (t.end || t.start) >= start;
  const ref = (s, e) => `${SHORT[book] || book} ${ch}:${s}${e && e !== s ? `–${e}` : ''}`;
  const items = [];
  const add = (section, o) => { items.push({ id: `e${items.length + 1}`, section, ...o }); };
  const tag = (layer, t, i) => ({ layer, verses: ref(t.start, t.end), source: t.source || t.method, status: t.status, method: t.method || 'source', detail: details[layer]?.[i] });

  // The story so far: the four story units before this one (Structure layer, unfoldingWord outline).
  const all = units.units.filter(u => u.book === book);
  const here = all.findIndex(u => u.ch === ch && u.start === start);
  for (const u of all.slice(Math.max(0, here - caps.story), here))
    add('story', { kind: 'unit', text: u.title, verses: `${SHORT[book] || book} ${u.ch}:${u.start}–${u.end}`, layer: 'structure', source: 'uw-tn', status: 'SETTLED', method: 'source' });

  // Where it happens.
  (L.places || []).forEach((t, i) => { if (inRange(t)) add('places', { kind: 'place', text: t.label, place: t.place, ...tag('places', t, i) }); });
  // Dictionary articles on the places named (encyclopedia excerpts whose heading is a place in the pack).
  const placeWords = new Set((L.places || []).filter(inRange).map(t => t.label.split(/[ (:]/)[0].toLowerCase()));
  const encIn = [];
  if (enc) for (const [v, list] of Object.entries(enc.verses)) if (+v >= start && +v <= end) for (const x of list) encIn.push({ v: +v, ...x });
  const usedEnc = new Set();
  for (const x of encIn) if (placeWords.has(x.head.split(/[ ,]/)[0].toLowerCase()) && !usedEnc.has(x.head + x.text)) {
    usedEnc.add(x.head + x.text); add('places', { kind: 'quote', text: x.text, head: x.head, verses: ref(x.v), layer: 'encyclopedia', source: x.src, status: 'quote', method: 'rule' });
  }

  // People.
  const people = new Map();
  for (const t of (L.names || []).filter(inRange)) for (const name of t.label.split(' · ')) if (!people.has(name)) people.set(name, t);
  for (const [name, t] of [...people].slice(0, caps.people)) add('people', { kind: 'person', text: name, ...tag('names', t, L.names.indexOf(t)) });

  // The world of the story: customs tags (with their quoted detail), history, then other dictionary excerpts.
  const customSeen = new Set();
  (L.customs || []).forEach((t, i) => { if (inRange(t) && !customSeen.has(t.label) && customSeen.add(t.label)) add('world', { kind: 'custom', text: t.label, category: t.category, ...tag('customs', t, i) }); });
  (L.history || []).forEach((t, i) => { if (inRange(t)) add('world', { kind: 'history', text: t.label, ...tag('history', t, i) }); });
  const customHeads = new Set((L.customs || []).map(t => t.label.toLowerCase()));
  const worldEnc = encIn.map(x => ({ x, p: WORLD_PRIORITY.findIndex(r => r.test(x.head)) })).filter(o => o.p >= 0).sort((a, b) => a.p - b.p || a.x.v - b.x.v).map(o => o.x);
  for (const x of worldEnc) {
    if (items.filter(e => e.section === 'world').length >= caps.world) break;
    const h = x.head.toLowerCase(), key = x.head;
    if (usedEnc.has(key) || customHeads.has(h) || placeWords.has(h.split(/[ ,]/)[0])) continue;
    usedEnc.add(key); add('world', { kind: 'quote', text: x.text, head: x.head, verses: ref(x.v), layer: 'encyclopedia', source: x.src, status: 'quote', method: 'rule' });
  }

  // Daily life and technology: one tile per thing, objects first, with the dictionary notes.
  const things = [];
  for (const id of ['objects', 'nature', 'materials']) for (const t of (L[id] || []).filter(inRange)) for (const w of t.words || [])
    if (!SKY_AND_COMMON.has(w) && !things.some(x => x.word === w)) things.push({ word: w, layer: id, t });
  things.sort((a, b) => a.t.start - b.t.start);
  for (const th of things.slice(0, caps.life)) {
    const notes = dict.words[th.word] || [];
    const wordRe = new RegExp(`\\b${th.word}s?\\b`, 'i');
    const here = encIn.filter(x => wordRe.test(x.text) || wordRe.test(x.head)).slice(0, 2).map(x => ({ src: x.src, head: x.head, text: x.text, kind: 'quote' }));
    const made = notes.filter(n => (n.kind === 'made' || n.kind === 'used') && wordRe.test(n.head)).slice(0, 1);
    const pick = [...here, ...made, ...(here.length + made.length ? [] : notes.filter(n => !n.kind).slice(0, 1))].slice(0, 3);
    add('life', { kind: 'thing', text: th.word, layer: th.layer, verses: ref(th.t.start, th.t.end), source: th.t.source, status: th.t.status, method: th.t.method,
      notes: pick.map(n => ({ src: n.src, head: n.head, text: n.text, kind: n.kind || 'quote' })) });
  }

  // How it is built.
  for (const id of ['form', 'structure', 'poetry', 'concordance']) (L[id] || []).forEach((t, i) => {
    if (!inRange(t) || (id === 'structure' && t.start === start && t.end === end && t.status === 'SETTLED')) return;
    if (id === 'structure' && t.end - t.start > end - start + 2) return; // the whole-book division
    add('built', { kind: id, text: t.label, reasoning: t.reasoning, ...tag(id, t, i) });
  });
  const speakers = (L.voice || []).filter(t => inRange(t) && /^Speaker:/.test(t.label));
  if (speakers.length) add('built', { kind: 'voice', text: `Speakers, verse by verse: ${speakers.map(t => `${t.label.replace('Speaker: ', '')} (v${t.start})`).join(', ')}`, layer: 'voice', verses: ref(start, end), source: 'web-text', status: 'SINGLE_PROPOSAL', method: 'rule' });
  // Repeated phrases in the reader's text (WEB), found by counting: 2–3 word runs used 3+ times.
  if (text) {
    const words = text.verses.filter(v => v.number >= start && v.number <= end).flatMap(v => v.words.map(w => ({ v: v.number, w: w.text.toLowerCase().replace(/[^a-z']/g, '') })));
    const counts = new Map();
    for (let n = 3; n >= 2; n--) for (let i = 0; i + n <= words.length; i++) {
      const run = words.slice(i, i + n).map(x => x.w); if (STOP.has(run[0]) || STOP.has(run.at(-1)) || run.some(w => !w)) continue;
      const k = run.join(' '); const c = counts.get(k) || { n: 0, v: [] }; c.n++; c.v.push(words[i].v); counts.set(k, c);
    }
    const reps = [...counts].filter(([k, c]) => c.n >= 3).sort((a, b) => b[0].split(' ').length - a[0].split(' ').length || b[1].n - a[1].n);
    const kept = [];
    for (const [k, c] of reps) { if (kept.some(x => x.k.includes(k) || k.split(' ').filter(w => x.k.split(' ').includes(w)).length >= 2)) continue; kept.push({ k, c }); if (kept.length === 3) break; }
    for (const { k, c } of kept) add('built', { kind: 'repeated', text: `“${k}” ${c.n} times (v${[...new Set(c.v)].join(', v')})`, layer: 'text', verses: ref(start, end), source: 'web-text', status: 'rule', method: 'rule' });
  }

  // Read and re-read: the most-voted later passages (with the rule's reason), typology, reception, genre.
  const links = [];
  (L.intertext || []).forEach(t => { if (inRange(t)) for (const l of t.links) links.push({ ...l, from: t.start }); });
  const seen = new Set();
  for (const l of links.sort((a, b) => b.votes - a.votes)) {
    const [lb, lc, lv] = l.ref.split('.');
    if (seen.has(l.ref) || seen.size >= 4 || (lb === book && +lc === ch && +lv >= start && +lv <= end)) continue; seen.add(l.ref);
    add('readings', { kind: 'intertext', text: `${osis(l.ref)} (${l.votes} votes${l.why ? `; ${l.why}` : ''})`, ref: l.ref, from: l.from, verses: ref(l.from), layer: 'intertext', source: 'openbible-xref', status: 'SETTLED', method: l.why ? 'rule' : 'source' });
  }
  for (const id of ['typology', 'genre', 'reception']) (L[id] || []).forEach((t, i) => {
    if (!inRange(t)) return;
    if (id === 'reception' && !(t.start <= start && t.end >= end)) return; // keep the whole-passage readings
    add('readings', { kind: id, text: t.label, reasoning: t.reasoning, ...tag(id, t, i) });
  });
  for (const t of (L.themes || []).filter(t => t.status === 'SETTLED' && t.start <= start && t.end >= end - 1).slice(0, 2))
    add('readings', { kind: 'theme', text: t.label, ...tag('themes', t, L.themes.indexOf(t)) });

  // Questions people ask: ? Cards whose verses fall in the passage.
  for (const c of (cardsIndex.passages[`${book} ${ch}`] || []).filter(c => c.v >= start && c.v <= end).slice(0, caps.cards))
    add('cards', { kind: 'card', text: c.id, card: c.id, verses: ref(c.v), layer: 'cards', source: 'bz-cards', status: 'SETTLED', method: 'source' });

  // Items below were added in template v0.3.0. They are appended so the ids of earlier items stay stable.

  // The map: each place with its candidate sites (OpenBible.info identifications with confidence scores).
  const geo = read(`geo/books/${book}`), byPlace = new Map((geo?.places || []).map(p => [p.id, p]));
  const mapPlaces = [...new Set((L.places || []).filter(inRange).map(t => t.place))].map(id => byPlace.get(id)).filter(Boolean)
    .map(p => ({ id: p.id, name: p.name, status: p.status, sites: p.sites.slice(0, 3).map(s => ({ name: s.name, x: s.x, y: s.y, score: s.score })) }));
  if (mapPlaces.length) add('places', { kind: 'map', text: `Map of ${mapPlaces.map(p => p.name).join(' and ')}, with candidate sites`, places: mapPlaces,
    verses: ref(start, end), layer: 'places', source: 'openbible-geo', status: mapPlaces.some(p => p.sites.length > 1) ? 'CONTESTED' : 'SETTLED', method: 'source' });

  // Pictures: original drawings for made things; photos only for living things that look as they did then
  // (seed/bible/briefs/drawings/drawings.json photo_rule), and for places.
  const imgs = read('images-index') || { words: {}, places: {} }, dr = drawings || { words: {}, photo_subjects_ok: [] };
  for (const e of items.filter(x => x.section === 'life')) {
    const d = dr.words[e.text], ph = imgs.words[e.text];
    if (d) add('images', { kind: 'drawing', for: e.id, text: d.alt, file: d.file, credit: dr.credit, verses: e.verses, layer: 'images', source: 'bz-drawings', status: 'rule', method: 'rule' });
    else if (ph && dr.photo_subjects_ok.includes(ph.s)) add('images', { kind: 'photo', for: e.id, text: `${ph.s} (photo)`, thumb: ph.t, url: ph.u, author: ph.a, licence: ph.l, verses: e.verses, layer: 'images', source: 'wikimedia', status: 'rule', method: 'rule' });
  }
  for (const p of mapPlaces) { const ph = imgs.places[p.id]; if (ph && !/map|survey/i.test(ph.u)) add('images', { kind: 'photo', for: p.id, text: `${p.name} (photo)`, thumb: ph.t, url: ph.u, author: ph.a, licence: ph.l, verses: ref(start, end), layer: 'images', source: 'wikimedia', status: 'rule', method: 'rule' }); }
  const cover = dr.covers?.[`${book}.${ch}.${start}-${end}`];
  if (cover) add('images', { kind: 'drawing', for: 'cover', text: cover.alt, file: cover.file, credit: dr.credit, verses: ref(start, end), layer: 'images', source: 'bz-drawings', status: 'rule', method: 'rule' });

  // The hard question: readings that wrestle with the morality of the passage, side by side. Found by rule:
  // Jewish commentary (Sefaria) glosses on the passage that discuss the command, the test or the killing,
  // plus any layer detail or dictionary excerpt already in the pack that names child sacrifice.
  const writers = read('commentary/writers') || [];
  const moralGloss = [];
  for (const w of ['rashi', 'ramban']) for (const c of read(`commentary/${w}/${book}/${ch}`) || []) {
    if (c.start < start || c.start > end) continue;
    for (const g of c.text.split(/\n\n+/)) { const p = MORAL.findIndex(r => r.test(g)); if (p >= 0) moralGloss.push({ w, v: c.start, g: g.replace(/\s*\d{3,}(?=[A-Z“(])/g, ' '), p }); }
  }
  const chosen = []; // one gloss for each kind (God's intent, the protest, the meaning of the test), preferring a new writer
  for (let p = 0; p < MORAL.length; p++) { const c = moralGloss.filter(m => m.p === p).sort((a, b) => a.v - b.v); const pick = c.find(m => !chosen.some(x => x.w === m.w)) || c[0]; if (pick) chosen.push(pick); }
  for (const m of moralGloss.sort((a, b) => a.p - b.p || a.v - b.v)) if (chosen.length < 3 && !chosen.includes(m)) chosen.push(m);
  for (const m of chosen) {
    const meta = writers.find(x => x.id === m.w);
    add('moral', { kind: 'commentary', text: m.g.length > 700 ? m.g.slice(0, 700).replace(/\s\S*$/, '') + ' …' : m.g, writer: meta?.name, work: meta?.work, year: meta?.year,
      tradition: meta?.tradition, verses: ref(m.v), layer: 'reception', source: m.w, status: 'SINGLE_PROPOSAL', method: 'source' });
  }
  for (const e of items.filter(x => (x.section === 'readings' || x.section === 'world') && /child sacrifice|sacrifice of the heir/i.test(`${x.text} ${x.detail || ''}`)))
    add('moral', { kind: 'see', text: `See ${e.id}: ${e.head || e.text}`, see: e.id, verses: e.verses, layer: e.layer, source: e.source, status: e.status, method: e.method });
  for (const w of writers) sources.push({ id: w.id, title: w.work, author: w.name, date: String(w.year), tradition: w.tradition });
  sources.push({ id: 'bz-drawings', title: 'Bible Zoom drawings (illustrative)' }, { id: 'wikimedia', title: 'Wikimedia Commons (credit on each image)' });

  // Template v0.4.0: genre and style get their own section in every brief. The items keep their ids; only the
  // section they are filed under changes (form, poetry and figures from built; genre readings from readings).
  for (const e of items) if ((e.section === 'built' && ['form', 'poetry', 'figures'].includes(e.layer)) || (e.section === 'readings' && e.kind === 'genre')) e.section = 'genre';

  // Readiness, by the same minimums as the E9 evidence score.
  const count = s => items.filter(e => e.section === s).length;
  const ready = Object.fromEntries(Object.entries(template.evidence_rules.minimum).map(([s, min]) => [s, count(s) >= min]));
  return { passage: `${book} ${ch}:${start}-${end}`, built: new Date().toISOString().slice(0, 10), method: 'rule (scripts/lib/brief-evidence.mjs), no AI', ready, sources: Object.fromEntries([...new Set(items.flatMap(e => [e.source, ...(e.notes || []).map(n => n.src)]))].map(s => [s, srcName(s)])), items };
}
