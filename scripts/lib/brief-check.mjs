// Passage-brief checker (docs/SCOPE-passage-briefs.md 4.3), a rule, no AI. Rejects a section that:
//  - cites an evidence id that does not exist, or cites evidence from nowhere near it;
//  - names a capitalised name, a number or a Bible reference that is not in its cited evidence or the passage;
//  - drops one side of a CONTESTED reading it cites from the same group;
//  - breaks the template's word range.
const REF = /\b(?:[1-3]\s?)?[A-Z][a-z]{1,12}\.?\s\d{1,3}:\d{1,3}/g;
const NUM = /\b\d+\b/g;
const CAP = /(?<![.!?“"]\s|^)\b[A-Z][a-z]{2,}\b/g;
const FREE = new Set(['God', 'Bible', 'Bible Zoom', 'The', 'This', 'That', 'Hebrew', 'Greek', 'English', 'Christians', 'Jewish', 'Testament', 'New', 'Old', 'Easton', 'Smith', 'ISBE', 'Dictionary', 'Encyclopedia', 'Standard', 'International', 'Bible’s', 'Here', 'Some', 'One', 'Readers', 'Matthew', 'Henry', 'OpenBible', 'Verses', 'Two', 'Three', 'Others', 'Later', 'Both', 'After', 'Then', 'When', 'His', 'Her', 'Its', 'Their', 'Jewish', 'Christian', 'Side', 'How', 'Against', 'Zoom']);

export function checkBrief(brief, ev, template, passageText = '') {
  const byId = new Map(ev.items.map(e => [e.id, e])), problems = [], stats = {};
  const flat = e => [e.text, e.head, e.detail, e.reasoning, e.verses, e.ref, e.writer, e.work, e.year, e.tradition, ...(e.notes || []).flatMap(n => [n.text, n.head])].filter(Boolean).join(' ');
  function checkSentence(sid, s) {
    const cited = (s.cites || []).map(id => byId.get(id));
    if (cited.some(x => !x)) { problems.push({ section: sid, problem: 'unknown evidence id', sentence: s.text, cites: s.cites }); return; }
    const ground = `${cited.map(flat).join(' ')} ${cited.flatMap(x => [x.source, ...(x.notes || []).map(n => n.src)]).map(id => ev.sources[id] || '').join(' ')} ${passageText} ${brief.passage}`;
    for (const r of s.text.match(REF) || []) if (!sameRef(r, ground)) problems.push({ section: sid, problem: 'reference not in its evidence', ref: r, sentence: s.text });
    const [, vs, ve] = (brief.passage.match(/:(\d+)-(\d+)/) || []).map(Number);
    const verseNums = new Set([...s.text.replace(REF, '').matchAll(/\bverses? ([\d,– and]+)/g)].flatMap(m => m[1].match(/\d+/g) || []).filter(n => +n >= vs && +n <= ve));
    for (const n of s.text.replace(REF, '').match(NUM) || []) if (!verseNums.has(n) && !ground.includes(n)) problems.push({ section: sid, problem: 'number not in its evidence', number: n, sentence: s.text });
    for (const c of s.text.replace(REF, '').match(CAP) || []) if (!FREE.has(c) && !ground.includes(c)) problems.push({ section: sid, problem: 'name not in its evidence', name: c, sentence: s.text });
  }
  for (const [sid, sec] of Object.entries(brief.sections)) {
    const spec = template.sections[sid]; if (!spec) { problems.push({ section: sid, problem: 'not a template section' }); continue; }
    const sentences = [...(sec.paragraphs || []).flat(), ...(sec.items || []).flatMap(i => i.sentences || []), ...(sec.question ? [sec.question] : [])];
    for (const i of sec.items || []) if (i.heading) checkSentence(sid, { text: i.heading, cites: (i.sentences || []).flatMap(s => s.cites || []) });
    if (sec.question && !template.question_templates.some(t => t.id === sec.question.template)) problems.push({ section: sid, problem: 'unknown question template' });
    let words = 0;
    for (const s of sentences) {
      if (s !== sec.question) words += s.text.split(/\s+/).length;
      checkSentence(sid, s);
    }
    // Contested readings: if one side of a CONTESTED group is cited, every side must be.
    const citedIds = new Set(sentences.flatMap(s => s.cites || []));
    const contested = ev.items.filter(e => e.status === 'CONTESTED' && e.section === sid && e.layer !== 'places');
    const groups = new Map(); for (const e of contested) { const g = `${e.layer}|${e.verses}`; groups.set(g, [...(groups.get(g) || []), e.id]); }
    for (const [g, ids] of groups) if (ids.some(i => citedIds.has(i)) && !ids.every(i => citedIds.has(i))) problems.push({ section: sid, problem: 'contested reading shown one-sided', group: g, missing: ids.filter(i => !citedIds.has(i)) });
    const [min, max] = spec.words, per = spec.words_per ? (sec.items || []).length || 1 : 1;
    if (words > max * per * 1.1 || (words < min * per * 0.9 && sentences.length)) problems.push({ section: sid, problem: 'length', words, range: [min * per, max * per] });
    stats[sid] = { sentences: sentences.length, words, cited: citedIds.size };
  }
  // Questions, extra questions and application prompts: known templates, real evidence, grounded names and numbers, length.
  const lists = [['questions', brief.questions || []], ['extra_questions', brief.extra_questions || []],
    ...['personal', 'church', 'community'].map(part => [`apply.${part}`, brief.apply?.[part] || []])];
  for (const [sid, list] of lists) {
    const spec = template.sections[sid.split('.')[0]], [min, max] = spec.words;
    for (const q of list) {
      if (q.template && !template.question_templates.some(t => t.id === q.template)) problems.push({ section: sid, problem: 'unknown question template', q: q.template });
      const n = q.text.split(/\s+/).length; if (n < min * 0.9 || n > max * 1.1) problems.push({ section: sid, problem: 'length', words: n, range: [min, max], q: q.text });
      checkSentence(sid, q);
    }
  }
  if ((brief.questions || []).length > 5) problems.push({ section: 'questions', problem: 'more than five questions' });
  if (brief.extra_questions && brief.extra_questions.length !== 5) problems.push({ section: 'extra_questions', problem: 'extra questions must be exactly five' });
  const mainTemplates = new Set((brief.questions || []).map(q => q.template));
  for (const q of brief.extra_questions || []) if (mainTemplates.has(q.template)) problems.push({ section: 'extra_questions', problem: 'repeats a main question template', q: q.template });
  // Genre and style (template v0.4.0): every brief has the section and one genre question among the main five.
  if (template.sections.genre?.required && !brief.sections.genre) problems.push({ section: 'genre', problem: 'the genre and style section is required' });
  const genreQs = template.question_templates.filter(q => q.layer === 'genre').map(q => q.id);
  if (genreQs.length && !(brief.questions || []).some(q => genreQs.includes(q.template))) problems.push({ section: 'questions', problem: 'no genre and style question', allowed: genreQs });
  if (brief.apply) for (const part of ['personal', 'church', 'community']) if (!(brief.apply[part] || []).length) problems.push({ section: 'apply', problem: `no ${part} prompt` });
  return { ok: problems.length === 0, problems, stats };
}

function sameRef(r, ground) {
  const [, b, c, v] = r.match(/((?:[1-3]\s?)?[A-Z][a-z]{1,12})\.?\s(\d+):(\d+)/) || [];
  if (!b) return true;
  const B = b.replace(/\s/g, '').toUpperCase().slice(0, 3);
  return ground.includes(r) || new RegExp(`${B}[ .]${c}[.:]${v}\\b`, 'i').test(ground.replace(/\s/g, ' '));
}
