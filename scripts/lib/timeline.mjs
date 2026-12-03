// Timeline for the Maps page (docs/SCOPE-interactive-maps.md, phase 1, approved by the owner 2026-12-03).
// One small file, geo/timeline.json, built by rule from data Bible Zoom already has:
//  - dated events from Theographic Bible Metadata (CC BY-SA 4.0), on its traditional (Ussher-style) chronology;
//  - for each event, the places its chapter names (OpenBible.info geocoding, CC BY 4.0), most-mentioned first;
//  - the journeys named in the text (seed/bible/geo/journeys.json), dated by their first leg's chapter;
//  - conventional periods of Levantine archaeology (seed/bible/geo/eras.json), approximate;
//  - a year for each chapter that has a dated event, and each book's span, so the page can open at the passage.
const MAX_PLACES = 4;
// Books that tell one continuous story in order. (The Gospels each tell the story again, so each is its own run;
// Chronicles retells Samuel and Kings; Esther is not in order with Ezra and Nehemiah.)
const RUNS = [['GEN', 'EXO', 'LEV', 'NUM', 'DEU'], ['JOS', 'JDG', 'RUT', '1SA', '2SA', '1KI', '2KI'], ['1CH', '2CH'], ['EZR', 'NEH']];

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

  const events = [], chapterYear = {}, chapterYears = {};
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
    // The latest such event: a chapter that mentions an earlier birth in passing ("Birth of Caleb") is set in its
    // own present, not at that birth.
    // Only an event contained in its own passage dates a chapter (same book, ending within two chapters): an event
    // that runs into other books, such as a promise and its fulfilment, would pull the chapter to the wrong time.
    // The event dates the passage where most of its verses are (its home book), when that passage is short (within
    // ten chapters): "Exodus from Egypt" (Exodus 6-13) or Jonah (cited again in Kings and the Gospels) still date
    // their own chapters, while verses quoted from other books do not.
    {
      const per = {}; for (const r of refs) (per[r.book] ||= []).push(r.ch);
      const home = Object.keys(per).sort((a, b) => per[b].length - per[a].length || books.indexOf(a) - books.indexOf(b))[0];
      const chsHome = per[home], lo = Math.min(...chsHome), hi = Math.max(...chsHome);
      if (hi - lo <= 10) (chapterYears[`${home}/${lo}`] ||= []).push(y);
    }
    events.push({
      id: e.id, title: f.title, year: y, ...(f.duration ? { duration: f.duration } : {}),
      book: first.book, ch: first.ch, v: first.v, ...(last.book !== first.book || last.ch !== first.ch || last.v !== first.v ? { to: { book: last.book, ch: last.ch, v: last.v } } : {}),
      places: places.slice(0, MAX_PLACES),
    });
  }
  events.sort((a, b) => a.year - b.year || books.indexOf(a.book) - books.indexOf(b.book) || a.ch - b.ch || a.v - b.v);

  // Chapter years along each story. Narrative books tell their story in order, so walking a run of books chapter by
  // chapter, the year only moves forward: a chapter whose events all lie earlier than the story has reached (a
  // flashback, such as "Birth of Caleb" in Numbers 13 or the sojourn in Exodus 12) keeps the story's year, and
  // undated chapters carry it on. Chapters before a run's first dated one take that first year. Every year that is
  // not the chapter's own is listed in `estimated`, so the page can say "about". A book outside RUNS is its own run.
  const estimated = [], direct = {};
  const runs = [...RUNS, ...bookList.filter(b => !RUNS.flat().includes(b.id)).map(b => [b.id])];
  for (const run of runs) {
    const seq = run.flatMap(id => { const b = bookList.find(x => x.id === id); return b ? Array.from({ length: b.chapters }, (_, i) => `${id}/${i + 1}`) : []; });
    // A chapter with several dated events (a genealogy runs on for centuries) takes the latest one that is not after
    // the next dated chapter's earliest event, so Genesis 11 ends where Genesis 12 begins (Abram's call), not at
    // Eber's death; with no such event, its latest.
    const dated = seq.filter(k => chapterYears[k]);
    dated.forEach((k, i) => {
      const ys = chapterYears[k], next = dated[i + 1], cap = next ? Math.min(...chapterYears[next]) : Infinity;
      const fit = ys.filter(y => y <= cap);
      direct[k] = fit.length ? Math.max(...fit) : Math.max(...ys);
    });
    let cur, lead = [];
    for (const k of seq) {
      const d = direct[k];
      if (Number.isFinite(d) && (cur === undefined || d >= cur)) {
        if (cur === undefined) { for (const l of lead) { chapterYear[l] = d; estimated.push(l); } lead = []; }
        cur = d; chapterYear[k] = d;
      } else if (cur === undefined) lead.push(k);
      else { chapterYear[k] = cur; estimated.push(k); }
    }
  }

  // Journeys: dated by the middle (median) year of their legs' chapters, so one chapter that opens with an earlier
  // genealogy or a long sojourn does not pull the whole journey back (else unplaced on the slider).
  const trips = [];
  for (const j of journeys) {
    const legs = j.legs.filter(l => [l.from, l.to].every(id => { const p = (geoBooks[j.book]?.places || []).find(x => x.id === id); return p && useplace(p); }))
      .map(({ from, to, ch, ref, kind }) => ({ from, to, ch, ref, kind, ...(Number.isFinite(chapterYear[`${j.book}/${ch}`]) ? { year: chapterYear[`${j.book}/${ch}`] } : {}) }));
    if (!legs.length) continue;
    const years = legs.map(l => l.year).filter(Number.isFinite);
    const mid = years.length ? [...years].sort((p, q) => p - q)[Math.floor((years.length - 1) / 2)] : null;
    // from/to: the span the map shows the journey for. Leg years come from their chapters (some borrowed), so a
    // span is trimmed to the middle half of the legs' years, which keeps one odd chapter from stretching it.
    const sorted = [...years].sort((p, q) => p - q), q1 = sorted[Math.floor((sorted.length - 1) / 4)], q3 = sorted[Math.ceil(((sorted.length - 1) * 3) / 4)];
    trips.push({ id: j.id, title: j.title, ...(j.who ? { who: j.who } : {}), book: j.book, ...(mid !== null ? { year: mid, from: q1, to: q3 } : {}), note: j.note, legs });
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
