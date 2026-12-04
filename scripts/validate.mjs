// Offline validation for a proposed static Pages release. Run with Node before deployment.
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { argv } from 'node:process';
const root=argv[2]||'public/bible';
const file=async key=>JSON.parse(await readFile(join(root,`${key}.json`),'utf8'));
const assert=(ok,message)=>{if(!ok)throw Error(message);};
const [registry,sources,coverage,bible]=await Promise.all(['registry','sources','coverage','rollups/bible'].map(file));
const allowed=/^(Public domain \(US, AU\)|Public domain \(dedicated 2023\)|CC0(?: 1\.0)?|CC BY 4\.0|CC BY-SA 4\.0|Link only|Per image: CC0, public domain, CC BY or CC BY-SA \(credited\))$/;
assert(new Set(registry.layers.map(l=>l.id)).size===registry.layers.length,'Duplicate layer IDs');
// Spec v0.10 §5.12: every official layer and category explains itself.
for(const l of registry.layers){assert(l.about&&l.implications,`Layer ${l.id} lacks about/implications`);assert(l.side==='community'||(l.filled_by||[]).includes('not filled yet')||typeof l.source_note==='string'&&l.source_note.length>0&&l.source_note.length<=120,`Layer ${l.id} lacks a short source_note (spec v0.34)`);for(const c of l.categories)assert(c.about&&c.implications,`Category ${l.id}.${c.id} lacks about/implications`);}
// Image index (v0.21): every entry must carry a free licence, an author and https links.
{const img=await file('library/images').catch(()=>null);if(img)for(const v of [...Object.values(img.places||{}),...Object.values(img.words||{})]){assert(/^(cc0|public domain|pd|cc[ -]by|gfdl|attribution|no restrictions)/i.test(v.l)&&v.a&&v.t.startsWith('https://')&&v.u.startsWith('https://'),`Image without a free licence or credit: ${v.u}`);}}
for(const s of sources){assert(s.id&&s.title&&s.author&&s.date&&s.tradition&&allowed.test(s.license),`Uncleared or incomplete source: ${s.id}`);assert(new URL(s.url).protocol==='https:',`Non-HTTPS source: ${s.id}`);assert(s.license!=='Link only'||(!s.text&&!s.body&&!s.excerpt),`Link-out contains copied text: ${s.id}`);}
for(const l of registry.layers){assert(new Set(l.categories.map(c=>c.id)).size===l.categories.length,`Duplicate category in ${l.id}`);assert(l.categories.every(c=>c.label&&/^#[\da-f]{6}$/i.test(c.color)&&/^#[\da-f]{6}$/i.test(c.darkColor)),`Missing legend colour: ${l.id}`);}
for(const b of registry.books){const [{chapters}]=await file(`rollups/${b.id}`);assert(chapters.length===b.chapters&&JSON.stringify(chapters)===JSON.stringify(bible.find(s=>s.id===b.id)?.chapters),`Book and Bible rollups disagree: ${b.id}`);for(let ch=1;ch<=b.chapters;ch++)assert(JSON.stringify(chapters[ch-1])===JSON.stringify(coverage[`${b.id}/${ch}`]??null),`Coverage and rollup disagree: ${b.id}/${ch}`);}
for(const [key,layers] of Object.entries(coverage)){let lastVerse=0;for(const tr of ['KJV','WEB','BSB']){const chapter=await file(`text/${tr}/${key}`);if(tr==='KJV')lastVerse=chapter.verses.at(-1)?.number||0;assert(chapter.verses.every(v=>v.words.length||(tr==='BSB'&&v.omitted&&v.note)),`Empty verse without a note: ${tr}/${key}`);const ids=chapter.verses.flatMap(v=>v.words.map(w=>w.id));assert(ids.length&&new Set(ids).size===ids.length,`Missing or duplicate tokens: ${tr}/${key}`);}
 for(const [id,category] of Object.entries(layers)){const layer=registry.layers.find(l=>l.id===id);assert(layer&&(!category||layer.categories.some(c=>c.id===category)),`Unknown layer or category: ${id}/${key}`);if(!category)continue;const tags=await file(`layers/${id}/${key}`);assert(tags.length,`Non-empty coverage without tags: ${id}/${key}`);for(const t of tags){assert(id!=='history'||t.status!=='SETTLED'||t.statement==='text',`Authorship or date stated as settled (spec v0.32): ${key}`);assert(t.end<=lastVerse,`Tag past the chapter's last verse (spec v0.25): ${id}/${key}`);assert(layer.categories.some(c=>c.id===t.category)&&t.start>0&&t.start<=t.end&&['SETTLED','CONTESTED','SINGLE_PROPOSAL'].includes(t.status),`Malformed tag: ${id}/${key}`);assert(!t.table||(Array.isArray(t.table.cols)&&Array.isArray(t.table.rows)&&t.table.rows.every(r=>Array.isArray(r)&&r.length===t.table.cols.length)),`Malformed table: ${id}/${key}`);assert(t.status!=='CONTESTED'||t.group,`Missing contest group: ${id}/${key}`);assert(!t.source||sources.some(s=>s.id===t.source),`Unknown source: ${id}/${key}`);assert(t.method!=='ai-suggested'||(typeof t.reasoning==='string'&&t.reasoning.trim().length>=10&&t.status!=='SETTLED'),`AI-suggested tag without reasoning or marked settled: ${id}/${key}`);}}}
const progress=await file('progress');for(const l of registry.layers){const built=Object.values(coverage).filter(e=>e[l.id]).length;assert(progress.layers?.[l.id]?.built===built,`progress.json disagrees with coverage for layer ${l.id}`);}assert(progress.chapters?.built===Object.keys(coverage).length,'progress.json chapter count disagrees with coverage');
const library=await file('library/index');for(const [key,layers] of Object.entries(library)){assert(coverage[key],`Library entry for an unbuilt chapter: ${key}`);for(const layer of layers){assert(registry.layers.some(l=>l.id===layer),`Unknown library layer: ${layer}`);const entries=await file(`library/${layer}/${key}`);for(const e of entries){const source=sources.find(s=>s.id===e.source);assert(source&&e.title&&(!e.text||source.license!=='Link only'),`Library entry lacks redistribution permission: ${e.title}`);if(e.url)assert(new URL(e.url).protocol==='https:',`Non-HTTPS library link: ${e.title}`);}}}
// Spec v0.24: "At a glance" overviews. One per built chapter and per book; every item stays inside the
// chapter's verses; contested groups list at least two readings and point to a known layer.
for(const key of Object.keys(coverage)){if(!existsSync(join(root,`overview/${key}.json`)))continue;const o=await file(`overview/${key}`);const n=o.verses;assert(o.book===key.split('/')[0]&&o.ch===+key.split('/')[1]&&n>0,`Malformed overview: ${key}`);for(const list of [o.outline,o.setting,o.kinds?.form,o.kinds?.reading,o.people,o.places,o.themes])for(const it of list||[])assert(typeof it.label==='string'&&it.label&&(!it.start||(it.start>=1&&it.start<=n)),`Overview item outside the chapter: ${key}`);for(const g of o.contested||[])assert(g.count>=2&&g.labels.length>=2&&registry.layers.some(l=>l.id===g.layer),`Overview contested group malformed: ${key}`);}
for(const b of registry.books)if(Object.keys(coverage).some(k=>k.startsWith(`${b.id}/`)))assert(existsSync(join(root,`overview/${b.id}.json`)),`Missing book overview: ${b.id}`);
// Spec v0.33: every built book has a place map and background; every site has coordinates, no place with a
// rival site or a low score is marked supported, and each place lies in a real chapter.
for(const b of registry.books){if(!Object.keys(coverage).some(k=>k.startsWith(`${b.id}/`)))continue;const g=await file(`geo/books/${b.id}`),bg=await file(`background/${b.id}`);assert(sources.some(s=>s.id===g.source),`Unknown map source: ${b.id}`);for(const p of g.places){assert(p.id&&p.name&&['supported','uncertain','unknown'].includes(p.status)&&Object.keys(p.ch).every(c=>+c>=1&&+c<=b.chapters),`Malformed place: ${b.id}/${p.name}`);assert((p.status==='unknown')===!p.sites.length&&p.sites.every(s=>Math.abs(s.x)<=180&&Math.abs(s.y)<=90),`Bad site: ${b.id}/${p.name}`);assert(p.status!=='supported'||(p.sites[0].score>=500&&!(p.sites[1]?.score>=p.sites[0].score*.5)),`Uncertain site marked supported: ${b.id}/${p.name}`);}for(const j of g.journeys||[]){assert(sources.some(s=>s.id===g.journey_source),`Unknown journey source: ${b.id}`);assert(j.id&&j.title&&j.legs.length,`Malformed journey: ${b.id}/${j.id}`);for(const l of j.legs)assert(['travel','intended'].includes(l.kind)&&l.ref&&l.ch>=1&&l.ch<=b.chapters&&[l.from,l.to].every(id=>g.places.some(p=>p.id===id&&p.status!=='unknown')),`Bad journey leg: ${b.id}/${j.id} ${l.ref}`);}assert(bg.book===b.id&&Array.isArray(bg.routes)&&bg.life.every(l=>l.items.every(i=>i.word&&i.count>0)),`Malformed background: ${b.id}`);}
for(const id of ['natural-earth','easton','openbible-geo','theographic'])assert(sources.some(s=>s.id===id),`Background source missing: ${id}`);
// Spec v0.35: the Greek New Testament. Every NT chapter has Greek words and grammar; the best-known edition
// differences are marked, naming editions on both sides; the lexicon carries the Greek lemma.
{const nt=registry.books.slice(39);assert(nt.length===27&&nt[0].id==='MAT','New Testament books not where expected');for(const b of nt)for(let ch=1;ch<=b.chapters;ch++){if(!coverage[`${b.id}/${ch}`])continue;for(const l of ['original','grammar'])assert(coverage[`${b.id}/${ch}`][l],`No Greek ${l} for ${b.id} ${ch}`);}
const jn=await file('layers/original/JHN/3');assert(jn.some(t=>t.start===16&&t.language==='Greek'&&t.label.startsWith('οὕτως')&&t.source==='stepbible-tagnt'),'John 3:16 Greek missing');
for(const [b,c,v] of [['MRK',16,9],['JHN',8,1],['1JN',5,7],['ACT',8,37]]){const tags=await file(`layers/manuscripts/${b}/${c}`);const t=tags.find(x=>x.start===v&&x.category==='variant');assert(t&&/ is in .*; not in /.test(t.detail),`Edition difference missing at ${b} ${c}:${v}`);}
const agape=await file('library/lexicon/G26');assert(agape.greek?.lemma==='ἀγάπη'&&agape.greek.na28>100,'Greek lemma missing for G26');
assert(sources.some(s=>s.id==='stepbible-tagnt'&&s.license==='CC BY 4.0'),'TAGNT source entry missing');}
// Reception (2026-11-27): every chapter carries Matthew Henry's own text, linked to the Complete Commentary.
{let n=0;for(const key of Object.keys(coverage)){if(!coverage[key].reception){n++;continue;}const tags=await file(`layers/reception/${key}`);const d=await file(`details/${key}`).catch(()=>({}));assert(tags.length&&tags.filter(t=>t.kind!=='writers').every(t=>t.url&&(t.detail||d.reception)),`Reception without text or link: ${key}`);}assert(n===0,`${n} chapters without Reception`);
assert(sources.some(s=>s.id==='henry-mhcc'),'Matthew Henry Concise source missing');}
// Spec v0.37: every writer has a name, tradition, date, licence and source; every file entry has text and verses.
{const ws=await file('commentary/writers');assert(ws.length>=10,'Too few Reception writers');for(const w of ws)assert(w.id&&w.name&&w.tradition&&w.year&&w.license&&w.source,`Writer incomplete: ${w.id}`);const lo=await file('commentary/father-origen-of-alexandria/ROM/1').catch(()=>[]);assert(lo.every(x=>!x.linkOnly||(!x.text&&/^https:\/\//.test(x.url))),'Link-only entries must carry no text and an https link');
for(const [id,key] of [['calvin','JHN/3'],['wesley','JHN/3'],['father-origen-of-alexandria','JHN/1']]){const e=await file(`commentary/${id}/${key}`);assert(e.length&&e.every(x=>(x.text||(x.linkOnly&&x.url&&!x.text))&&x.start>=1&&x.end>=x.start),`Writer file broken: ${id} ${key}`);}}
// Spec v0.36: BSB is stored with word links; John 3:16 "loved" links to G25; left-out verses have a note.
{const j=await file('text/BSB/JHN/3');const w=j.verses.find(x=>x.number===16).words.find(x=>/^loved/.test(x.text));assert(w?.strong==='G25','BSB John 3:16 "loved" should link to G25');
const a=await file('text/BSB/ACT/8');assert(a.verses.find(x=>x.number===37)?.omitted,'BSB Acts 8:37 should be marked as left out');
assert(sources.some(s=>s.id==='bsb'),'BSB source entry missing');}
// Spec v0.38: the scholar list exists, holds people (not organisations) and the known authors.
{const sc=(await file('scholars')).scholars;assert(sc.length>30&&sc.every(x=>x.name&&x.surname),'Scholar list incomplete');for(const n of ['Wenham','Walton','Calvin','Origen'])assert(sc.some(x=>x.surname===n||x.name.includes(n)),`Scholar list lacks ${n}`);assert(!sc.some(x=>/committee|contributors|OpenBible/i.test(x.name)),'Scholar list contains an organisation');}
// Spec v0.41: the study-card index, and every card it lists, with no private fields.
{const ci=await file('cards/index');assert(ci.schema==='bible-zoom-cards-index/1'&&Array.isArray(ci.cards),'Card index missing');for(const c of ci.cards){const card=await file(`cards/${c.kind}/${c.id}`);assert(card.hash&&card.approved,`Card ${c.id} is not approved`);for(const k of ['verification','review_note','history','approved_content'])assert(!(k in card),`Card ${c.id} carries private field ${k}`);}}
// Spec v0.35: word stems must match the app's (src/lib/searchCore.js, tests/search.test.mjs).
{const {stem}=await import('./lib/search.mjs');for(const [w,x] of Object.entries({love:'lov',loved:'lov',loveth:'lov',loving:'lov',lovest:'lov',loves:'lov',cities:'city',goes:'goe',grass:'grass',God:'god',"Israel's":'israel'}))assert(stem(w)===x,`Search stem changed for ${w}: ${stem(w)} (the app expects ${x})`);}
// Spec v0.35: the search index exists for both translations, Strong's numbers, lemmas and names.
{const meta=await file('search/meta');assert(meta.verses>31000&&meta.books.length===66,'Search meta incomplete');
for(const tr of ['KJV','WEB','BSB']){const w=await file(`search/${tr}/w/lov`);assert(w.forms&&Object.keys(w.forms).length>=3&&w.v.length,`Search: love forms missing in ${tr}`);const t=await file(`search/${tr}/text/JHN/3`);assert(t[15]?.toLowerCase().includes('loved'),`Search text for John missing in ${tr}`);}
const g=await file('search/strong/G26'),h=await file('search/strong/H430');assert(g.KJV.length&&h.KJV.length&&h.WEB.length,"Search: Strong's verses missing");
const a=await file('search/lemma/a');assert(a.some(r=>r[0]==='G26'&&r[2]==='agape'),'Search: lemma agape missing');
const j=await file('search/names/j');assert(j.some(r=>r[0]==='Jesus'&&r[1]==='person')&&j.some(r=>r[0]==='Jerusalem'&&r[1]==='place'),'Search: names Jesus/Jerusalem missing');}
console.log(`${registry.books.length} books; ${Object.keys(coverage).length} built sample chapters; static release passed validation.`);// Content engines E1/E2 (2026-12-03): every dictionary excerpt names a known source and is a quotation.
{
  const ids = new Set(sources.map(s => s.id));
  const dict = await file('library/dictionary').catch(() => null);
  if (dict) for (const [w, list] of Object.entries(dict.words)) for (const x of list) assert(ids.has(x.src) && x.head && x.text, `Dictionary excerpt without a source: ${w}`);
  let checked = 0;
  for (const key of ['GEN/22', 'PSA/23', 'MRK/4', 'ROM/8']) {
    const enc = await file(`encyclopedia/${key}`).catch(() => null);
    if (!enc) continue;
    for (const list of Object.values(enc.verses)) for (const x of list) { assert(ids.has(x.src) && x.head && x.text && x.kind === 'quote', `Encyclopedia excerpt without a source: ${key}`); checked++; }
  }
  assert(checked > 0, 'Encyclopedia sample missing');
  console.log(`Dictionary excerpts checked: ${Object.keys(dict?.words || {}).length} words, ${checked} sample verse excerpts.`);
}
// Owner 2026-12-03: every Ways of reading / Form category says what kind of label it is (Genre, Mode,
// Form), and every contested or single-proposal reading in Ways of reading says what it means and why it
// applies here (a detail, body or reasoning), so no reading shows only a name.
{
  for (const id of ['genre', 'form']) for (const c of registry.layers.find(l => l.id === id).categories) assert(['Genre', 'Mode', 'Form'].includes(c.kind), `Category ${id}.${c.id} lacks kind`);
  let n = 0;
  for (const [key, layers] of Object.entries(coverage)) {
    if (!layers.genre) continue;
    const tags = await file(`layers/genre/${key}`);
    for (const t of tags) if (t.method !== 'ai-suggested' && ['CONTESTED', 'SINGLE_PROPOSAL'].includes(t.status)) { assert(t.detail || t.body || t.reasoning || t.d, `Reading without an explanation: genre/${key} "${t.label}"`); n++; }
  }
  console.log(`Ways of reading: ${n} contested or single-proposal readings explained.`);
}
// Maps page: civilisations and peoples elsewhere in the world (owner 2026-12-04).
{
  const w = await file('geo/peoples');
  assert(sources.some(s => s.id === w.source), 'Unknown peoples source');
  for (const p of w.peoples) assert(p.id && p.name && p.note && p.wiki && Math.abs(p.x) <= 180 && Math.abs(p.y) <= 90 && p.from < p.to, `Malformed people entry: ${p.id}`);
  console.log(`World peoples: ${w.peoples.length} (${w.peoples.filter(p => p.dates_unconfirmed).length} with conventional dates not confirmed in the article summary).`);
}
