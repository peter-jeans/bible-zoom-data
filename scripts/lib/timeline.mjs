// Timeline for the Maps page (docs/SCOPE-interactive-maps.md, phase 1, approved by the owner 2026-12-03).
// One small file, geo/timeline.json, built by rule from data Bible Zoom already has:
//  - dated events from Theographic Bible Metadata (CC BY-SA 4.0), on its traditional (Ussher-style) chronology;
//  - for each event, the places its chapter names (OpenBible.info geocoding, CC BY 4.0), most-mentioned first;
//  - the journeys named in the text (seed/bible/geo/journeys.json), dated by their first leg's chapter;
//  - conventional periods of Levantine archaeology (seed/bible/geo/eras.json), approximate;
//  - a year for each chapter that has a dated event, and each book's span, so the page can open at the passage.
const MAX_PLACES = 4;

export function buildTimeline({ theo, geoBooks, journeys, eras, books: bookList }) {
  const books = bookList.map(b => b.id);
  const placeTable = {}, useplace = p => {
    const s = p.sites?.[0]; if (!s) return null;
    placeTable[p.id] ||= { name: p.name, type: p.type, x: s.x, y: s.y, score: s.score };
    return p.id;
  };
  // Places by book and chapter, most-mentioned first; settlements before regions.
  const placesIn = (book, ch) => (geoBooks[book]?.places || [])
    .filter(p => p.status !== 'unknown' && p.ch?.[ch] && p.sites?.length)
    .sort((a, b) => (a.type === 'region') - (b.type === 'region') || b.ch[ch] - a.ch[ch]);

  const events = [], chapterYear = {};
  for (const e of theo.events) {
    const f = e.fields, y = Math.round(+f.startDate);
    if (!Number.isFinite(y) || !f.title || !f.verses?.length) continue;
    // "Lifetime of X" repeats "Birth of X" (same date); one step per person on the slider is enough.
    if (/^Lifetime of /.test(f.title)) continue;
    const refs = f.verses.map(id => theo.verseRef.get(id)).filter(Boolean)
      .sort((a, b) => books.indexOf(a.book) - books.indexOf(b.book) || a.ch - b.ch || a.v - b.v);
    if (!refs.length) continue;
    const first = refs[0], last = refs.at(-1);
    const chs = [...new Set(refs.map(r => `${r.book}/${r.ch}`))];
    const places = [];
    for (const k of chs) { const [b, c] = k.split('/'); for (const p of placesIn(b, c)) if (!places.includes(p.id) && useplace(p)) places.push(p.id); }
    // A chapter's year comes from the events that start in it (long events that run on, such as a sojourn, do not
    // set the year of every chapter they touch).
    { const k = `${first.book}/${first.ch}`; if (!(k in chapterYear) || y < chapterYear[k]) chapterYear[k] = y; }
    events.push({
      id: e.id, title: f.title, year: y, ...(f.duration ? { duration: f.duration } : {}),
      book: first.book, ch: first.ch, v: first.v, ...(last.book !== first.book || last.ch !== first.ch || last.v !== first.v ? { to: { book: last.book, ch: last.ch, v: last.v } } : {}),
      places: places.slice(0, MAX_PLACES),
    });
  }
  events.sort((a, b) => a.year - b.year || books.indexOf(a.book) - books.indexOf(b.book) || a.ch - b.ch || a.v - b.v);

  // Chapters with no event of their own borrow the nearest dated chapter before them in the same book (after it, at the
  // start of a book). They are listed in `estimated`, so the page can say "about".
  const estimated = [];
  for (const b of bookList) {
    const dated = Array.from({ length: b.chapters }, (_, i) => chapterYear[`${b.id}/${i + 1}`]);
    if (!dated.some(Number.isFinite)) continue;
    for (let c = 1; c <= b.chapters; c++) {
      const k = `${b.id}/${c}`; if (Number.isFinite(chapterYear[k])) continue;
      let y; for (let i = c - 2; i >= 0 && y === undefined; i--) if (Number.isFinite(dated[i])) y = dated[i];
      for (let i = c; i < b.chapters && y === undefined; i++) if (Number.isFinite(dated[i])) y = dated[i];
      chapterYear[k] = y; estimated.push(k);
    }
  }

  // Journeys: dated by the middle (median) year of their legs' chapters, so one chapter that opens with an earlier
  // genealogy or a long sojourn does not pull the whole journey back (else unplaced on the slider).
  const trips = [];
  for (const j of journeys) {
    const years = j.legs.map(l => chapterYear[`${j.book}/${l.ch}`]).filter(Number.isFinite);
    // (chapter years already include the borrowed ones, so every journey in a dated book gets a year)
    const legs = j.legs.filter(l => [l.from, l.to].every(id => { const p = (geoBooks[j.book]?.places || []).find(x => x.id === id); return p && useplace(p); }));
    if (!legs.length) continue;
    const mid = years.length ? [...years].sort((p, q) => p - q)[Math.floor((years.length - 1) / 2)] : null;
    trips.push({ id: j.id, title: j.title, book: j.book, ...(mid !== null ? { year: mid } : {}), note: j.note, legs: legs.map(({ from, to, ch, ref, kind }) => ({ from, to, ch, ref, kind })) });
  }

  // Each book's span from its dated chapters, so a passage with no dated event still opens near its time.
  const bookSpan = {};
  for (const e of events) { const s = bookSpan[e.book] ||= [e.year, e.year]; s[0] = Math.min(s[0], e.year); s[1] = Math.max(s[1], e.year); }

  return {
    about: 'Timeline for the Maps page: dated events with the places their chapters name, the journeys named in the text, and approximate archaeological periods. Years are numbers: negative is BC.',
    chronology: 'Event dates are from Theographic Bible Metadata and follow a traditional (Ussher-style) chronology. Many are disputed (the patriarchs, the Exodus, the judges); other chronologies differ, sometimes by centuries. They are shown as one reading, not as Bible Zoom’s position.',
    sources: ['theographic', 'openbible-geo', 'bible-zoom-journeys', 'bz-eras'],
    eras, events, places: placeTable, journeys: trips, chapters: chapterYear, estimated, books: bookSpan,
  };
}

// Checks used by validate: the file is internally consistent.
export function checkTimeline(t) {
  const problems = [];
  for (const e of t.events) for (const id of e.places) if (!t.places[id]) problems.push(`event ${e.id}: place ${id} missing`);
  for (const j of t.journeys) for (const l of j.legs) for (const id of [l.from, l.to]) if (!t.places[id]) problems.push(`journey ${j.id}: place ${id} missing`);
  for (let i = 1; i < t.events.length; i++) if (t.events[i].year < t.events[i - 1].year) { problems.push('events not in year order'); break; }
  for (const e of t.eras) if (!(e.from < e.to)) problems.push(`era ${e.id}: from must be before to`);
  return problems;
}
