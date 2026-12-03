// Build the evidence pack for a worked example from the local dist, and check the example brief against it.
// Usage: node scripts/brief-example.mjs GEN 22 1 19
import fs from 'node:fs';
import { buildEvidence } from './lib/brief-evidence.mjs';
import { checkBrief } from './lib/brief-check.mjs';

const [book = 'GEN', ch = '22', s = '1', e = '19'] = process.argv.slice(2);
const read = p => { try { return JSON.parse(fs.readFileSync(`dist/${p}.json`, 'utf8')); } catch { return null; } };
const template = JSON.parse(fs.readFileSync('seed/bible/briefs/template.json', 'utf8'));
const drawings = JSON.parse(fs.readFileSync('seed/bible/briefs/drawings/drawings.json', 'utf8'));
const ev = buildEvidence({ read, book, ch: +ch, start: +s, end: +e, template, drawings });
const base = `seed/bible/briefs/examples/${book}.${ch}.${s}-${e}`;
fs.mkdirSync('seed/bible/briefs/examples', { recursive: true });
fs.writeFileSync(`${base}.evidence.json`, JSON.stringify(ev, null, 1) + '\n');
const bySection = {}; for (const i of ev.items) bySection[i.section] = (bySection[i.section] || 0) + 1;
console.log('evidence items', ev.items.length, bySection, 'ready', ev.ready);
if (fs.existsSync(`${base}.brief.json`)) {
  const brief = JSON.parse(fs.readFileSync(`${base}.brief.json`, 'utf8'));
  const text = read(`text/WEB/${book}/${ch}`);
  const passageText = text ? text.verses.filter(v => v.number >= +s && v.number <= +e).map(v => v.words.map(w => w.text).join(' ')).join(' ') : '';
  const r = checkBrief(brief, ev, template, passageText);
  console.log(r.ok ? 'brief passes the checker' : 'brief FAILS the checker', JSON.stringify(r.problems, null, 1), r.stats);
  process.exitCode = r.ok ? 0 : 1;
}
