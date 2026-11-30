// Local drafting with the owner's own model (Ollama on this Mac; nothing leaves the machine).
// Sends a drafting task with the actual verse text (KJV, public domain) and writes the draft to
// drafts/ with its provenance. Drafts are AI output: they are never data until a person has checked
// them against the text and the sources, and they are labelled as AI-drafted wherever they are used.
//
//   node scripts/local-draft.mjs --refs "JON 1:1-3; JON 3" --task "Summarise where Jonah goes." [--out drafts/jonah.md]
//   node scripts/local-draft.mjs --refs "ACT 27" --task-file prompts/legs.md --json
//
// Options: --model (default $BZ_LOCAL_MODEL or qwen2.5-coder:14b), --host (default $OLLAMA_HOST or
// http://127.0.0.1:11434), --translation KJV|WEB|BSB, --json (ask for JSON output), --out <file>.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname } from 'node:path';

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => (x.startsWith('--') ? [...a, [x.slice(2), all[i + 1]?.startsWith('--') || all[i + 1] === undefined ? true : all[i + 1]]] : a), []));
const MODEL = args.model || process.env.BZ_LOCAL_MODEL || 'qwen2.5-coder:14b';
const HOST = (args.host || process.env.OLLAMA_HOST || 'http://127.0.0.1:11434').replace(/\/$/, '');
const TR = args.translation || 'KJV';
const PAGES = 'https://peter-jeans.github.io/bible-zoom-data';
const die = m => { console.error(m); process.exit(1); };

const task = args['task-file'] ? await readFile(args['task-file'], 'utf8') : args.task;
if (!task || task === true) die('Give a task: --task "..." or --task-file <file>.');
if (!args.refs || args.refs === true) die('Give the verses to ground it in: --refs "JON 1:1-3; JON 3".');

// "JON 1:1-3; GEN 12; ACT 27:1-8" → [{ book, ch, from, to }]
const refs = String(args.refs).split(';').map(s => s.trim()).filter(Boolean).map(s => {
  const m = /^([1-3]?[A-Z]{2,3})\s+(\d+)(?::(\d+)(?:-(\d+))?)?$/i.exec(s);
  if (!m) die(`Cannot read the reference "${s}" (use e.g. JON 1:1-3 or GEN 12).`);
  return { book: m[1].toUpperCase(), ch: +m[2], from: m[3] ? +m[3] : 1, to: m[4] ? +m[4] : m[3] ? +m[3] : 999 };
});
async function chapter(book, ch) {
  const local = `dist/text/${TR}/${book}/${ch}.json`;
  if (existsSync(local)) return JSON.parse(await readFile(local, 'utf8'));
  const res = await fetch(`${PAGES}/text/${TR}/${book}/${ch}.json`);
  if (!res.ok) die(`No ${TR} text for ${book} ${ch}.`);
  return res.json();
}
const passages = [];
for (const r of refs) {
  const verses = (await chapter(r.book, r.ch)).verses.filter(v => v.number >= r.from && v.number <= r.to);
  if (!verses.length) die(`No verses found for ${r.book} ${r.ch}:${r.from}-${r.to}.`);
  passages.push(verses.map(v => `${r.book} ${r.ch}:${v.number} ${v.words.map(w => w.text).join(' ').replace(/\s+([,.;:?!’)])/g, '$1')}`).join('\n'));
}

const system = [
  'You draft material for Bible Zoom, a Bible reader that shows readings side by side and never ranks them.',
  'Rules: use only the passage text given below and well-known facts; cite every claim by book chapter:verse;',
  'if the text does not say something, say "not stated in the text" instead of guessing; never invent scholars,',
  'books, quotations, dates or places; where readers disagree, list the views without choosing one; plain English.',
].join(' ');
const prompt = `PASSAGE (${TR}):\n${passages.join('\n\n')}\n\nTASK:\n${task}\n${args.json ? '\nAnswer with JSON only.' : ''}`;

let reply;
try {
  const res = await fetch(`${HOST}/api/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
    model: MODEL, stream: false, ...(args.json ? { format: 'json' } : {}), options: { temperature: 0.2, num_ctx: 16384 },
    messages: [{ role: 'system', content: system }, { role: 'user', content: prompt }],
  }) });
  if (!res.ok) die(`Ollama answered ${res.status}: ${await res.text()}`);
  reply = (await res.json()).message?.content?.trim();
} catch (e) { die(`Cannot reach Ollama at ${HOST} (${e.message}). Start the Ollama app, or run: ollama serve`); }
if (!reply) die('The model returned nothing.');

const stamp = new Date().toISOString();
const header = `<!-- AI DRAFT, NOT CHECKED. Model: ${MODEL} (local, Ollama). Drafted: ${stamp}. Grounded in: ${args.refs} (${TR}).\n` +
  `     Check every claim against the text and sources before any of it is used; label it AI-drafted. -->\n`;
const out = args.out && args.out !== true ? args.out : `drafts/${stamp.slice(0, 19).replace(/[:T]/g, '-')}-${refs[0].book}${refs[0].ch}.${args.json ? 'json' : 'md'}`;
await mkdir(dirname(out), { recursive: true });
await writeFile(out, args.json ? JSON.stringify({ _provenance: { model: MODEL, runtime: 'ollama-local', drafted: stamp, refs: args.refs, translation: TR, checked: false }, draft: (() => { try { return JSON.parse(reply); } catch { return reply; } })() }, null, 2) + '\n' : header + '\n' + reply + '\n');
console.log(`${out}  (${MODEL}, ${reply.length} chars)\n\n${reply}`);
