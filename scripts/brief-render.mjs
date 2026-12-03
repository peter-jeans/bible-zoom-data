// Render a worked-example brief (seed/bible/briefs/examples/*.brief.json) with its evidence pack as a
// stand-alone HTML page for owner review. Colours come from the layer registry; every cited sentence links
// to its numbered evidence item, and the evidence list names each source and its status.
// Usage: node scripts/brief-render.mjs GEN.22.1-19 ../docs/SAMPLE-brief-template-GEN22.html
import fs from 'node:fs';
import { decodePng, encodePngRGBA } from './lib/png.mjs';

const [key = 'GEN.22.1-19', out = '../docs/SAMPLE-brief-template-GEN22.html'] = process.argv.slice(2);
const brief = JSON.parse(fs.readFileSync(`seed/bible/briefs/examples/${key}.brief.json`, 'utf8'));
const ev = JSON.parse(fs.readFileSync(`seed/bible/briefs/examples/${key}.evidence.json`, 'utf8'));
const template = JSON.parse(fs.readFileSync('seed/bible/briefs/template.json', 'utf8'));
const registry = JSON.parse(fs.readFileSync('dist/registry.json', 'utf8'));
const [book, chv] = brief.passage.split(' '), [ch, range] = chv.split(':'), [vs, ve] = range.split('-').map(Number);
const text = JSON.parse(fs.readFileSync(`dist/text/WEB/${book}/${ch}.json`, 'utf8'));
const byId = new Map(ev.items.map(e => [e.id, e]));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const colour = layer => registry.layers.find(l => l.id === layer)?.categories?.[0]?.color || '#5b6b7a';
const SECTION_LAYER = { moral: 'reception', extra_questions: 'typology', apply: 'themes', story: 'structure', places: 'places', world: 'customs', life: 'objects', built: 'structure', genre: 'genre', readings: 'intertext', cards: 'genre', questions: 'typology' };
const order = []; // evidence ids in order of first citation, numbered 1, 2 …
const num = id => { if (!order.includes(id)) order.push(id); return order.indexOf(id) + 1; };
let pending = []; // evidence cited since the last section was closed, for its "From:" line
const cite = ids => { pending.push(...(ids || [])); return (ids || []).length ? `<sup class="c">${ids.map(id => `<a href="#ev-${id}">${num(id)}</a>`).join(',')}</sup>` : ''; };
const SHORT_NAMES = { 'kjv-strongs': 'KJV with Strong’s numbers', 'openbible-xref': 'OpenBible.info cross-references', 'openbible-geo': 'OpenBible.info places',
  'uw-tn': 'unfoldingWord Translation Notes', 'bz-genre': 'Bible Zoom genre table', 'bz-forms': 'Bible Zoom form rules', 'ralph-2003': 'Ralph, And God Said What? (2003)',
  'kitchen-2003': 'Kitchen, On the Reliability of the Old Testament (2003)', 'henry-mhcc': 'Matthew Henry, Concise Commentary (1706–1721)',
  isbe: 'International Standard Bible Encyclopedia (1915)', 'easton-sword': 'Easton’s Bible Dictionary (1897)', smith: 'Smith’s Bible Dictionary (1863)',
  naves: 'Nave’s Topical Bible', theographic: 'Theographic Bible Metadata' };
const shortSource = id => SHORT_NAMES[id] || (ev.sources[id] || id).split(' (')[0];
const fromLine = () => {
  const ids = [...new Set(pending)]; pending = [];
  const srcs = [...new Set(ids.map(id => byId.get(id)).flatMap(e => [e.source, ...(e.notes || []).map(n => n.src)]))]
    .filter(x => !['bz-world', 'web-text', 'ai-suggested'].includes(x)).map(shortSource);
  const ai = ids.some(id => byId.get(id).method === 'ai-suggested');
  return srcs.length || ai ? `<p class="from">From: ${esc(srcs.join('; '))}${ai ? `${srcs.length ? '; ' : ''}some readings AI-suggested and unreviewed` : ''}. Bible Zoom layers.</p>` : '';
};
const answer = (lines = 4) => `<textarea class="answer" rows="${lines}" style="--lines:${lines}" aria-label="Your answer" placeholder="Your answer"></textarea>`;
const INC = '<label class="inc" title="Include in my brief"><input type="checkbox" checked aria-label="Include this card"></label>';
const qlist = (list, cls = 'q') => `<ol class="${cls}">${list.map(q => `<li class="card">${INC}<p class="ed">${esc(q.text)}${cite(q.cites)}</p>${answer()}</li>`).join('')}</ol>`;
const sentence = s => `${esc(s.text)}${cite(s.cites)}`;
const STATUS = { SETTLED: 'settled', CONTESTED: 'contested', SINGLE_PROPOSAL: 'one source', rule: 'found by a rule', quote: 'quoted', 'ai-suggested': 'AI-suggested' };
const statusOf = e => (e.method === 'ai-suggested' ? 'AI-suggested, unreviewed' : STATUS[e.status] || e.status);

const SECTION_OPTION = { extra_questions: 'extra_questions', apply: 'apply', moral: 'moral', sources: 'sources_page' };
const sectionOn = id => { const k = SECTION_OPTION[id]; return !k || ((brief.options || {})[k] ?? template.options[k]?.default ?? true); };
const incSec = id => `<label class="inc" title="Include this section"><input type="checkbox" class="inc-sec" data-sec="${id}" ${sectionOn(id) ? 'checked' : ''} aria-label="Include ${esc(template.sections[id]?.title || id)}"></label>`;
const S = brief.sections, sec = (id, body, cls = '') => {
  const spec = template.sections[id];
  return `<section class="s ${cls} ${sectionOn(id) ? '' : 'off'}" data-sec="${id}" style="--c:${colour(SECTION_LAYER[id] || 'genre')}">${incSec(id)}<h2>${esc(spec.title)}</h2><p class="purpose">${esc(spec.purpose)}</p>${body}${fromLine()}</section>`;
};
const paras = p => (p || []).map(par => `<p class="ed">${par.map(sentence).join(' ')}</p>`).join('');
const items = (list, cls) => `<div class="${cls}">${list.map(i => `<div class="tile card">${INC}<h3>${esc(i.heading || '')}${i.verses ? ` <span class="v">${esc(i.verses)}</span>` : ''}</h3><p class="ed">${i.sentences.map(sentence).join(' ')}</p></div>`).join('')}</div>`;

const drawing = file => fs.readFileSync(`seed/bible/briefs/drawings/${file}`, 'utf8');
const pictureFor = ids => ev.items.find(e => e.section === 'images' && ids.includes(e.for));
const picture = img => !img ? '' : img.kind === 'drawing'
  ? `<figure class="pic">${drawing(img.file)}<figcaption>${esc(img.credit)}</figcaption></figure>`
  : `<figure class="pic"><img src="${esc(img.thumb)}" alt="${esc(img.text)}" loading="lazy"><figcaption>Photo: <a href="${esc(img.url)}">${esc(img.author)}</a>, ${esc(img.licence)}, Wikimedia Commons</figcaption></figure>`;
const tiles = list => `<div class="grid">${list.map(i => { const ids = i.sentences.flatMap(x => x.cites || []);
  return `<div class="tile card">${INC}${picture(pictureFor(ids))}<h3>${esc(i.heading || '')}${i.verses ? ` <span class="v">${esc(i.verses)}</span>` : ''}</h3><p class="ed">${i.sentences.map(sentence).join(' ')}</p></div>`; }).join('')}</div>`;

// Relief shading (seed/bible/geo/relief.json): the finest region that covers the map, cropped and embedded.
// Vegetation (seed/bible/geo/vegetation.json) uses the same grids and is laid under the relief as a light tint.
function relief(x0, y0, x1, y1, W, H, layer = 'relief', opacity = 1) {
  const meta = JSON.parse(fs.readFileSync(`seed/bible/geo/${layer}.json`, 'utf8'));
  credits[layer] = meta; const seen = new Set();
  // Every region that overlaps the map, coarsest first, so the detailed layer sits on top and no edge is left bare.
  return meta.regions.filter(g => g.bounds[0] < x1 && g.bounds[2] > x0 && g.bounds[1] < y1 && g.bounds[3] > y0)
    .sort((a, b) => (b.bounds[2] - b.bounds[0]) / b.width - (a.bounds[2] - a.bounds[0]) / a.width).map(r => {
    const png = decodePng(fs.readFileSync(`seed/bible/${r.file}`)), [w, s, e, n] = r.bounds;
    const px = lon => Math.round(((lon - w) / (e - w)) * png.width), py = lat => Math.round(((n - lat) / (n - s)) * png.height);
    const cx0 = Math.max(0, px(x0)), cx1 = Math.min(png.width, px(x1)), cy0 = Math.max(0, py(y1)), cy1 = Math.min(png.height, py(y0));
    const cw = cx1 - cx0, ch = cy1 - cy0, out = Buffer.alloc(cw * ch * 4);
    for (let j = 0; j < ch; j++) png.data.copy(out, j * cw * 4, ((cy0 + j) * png.width + cx0) * 4, ((cy0 + j) * png.width + cx1) * 4);
    for (let k = 0; k < out.length; k += 4) if (out[k + 3]) seen.add(`#${[0, 1, 2].map(c => out[k + c].toString(16).padStart(2, '0')).join('')}`);
    credits[layer].seen = seen;
    const lon = i => w + (i / png.width) * (e - w), lat = j => n - (j / png.height) * (n - s);
    const X = v => ((v - x0) / (x1 - x0)) * W, Y = v => ((y1 - v) / (y1 - y0)) * H;
    return `<image href="data:image/png;base64,${encodePngRGBA(cw, ch, out).toString('base64')}" x="${X(lon(cx0)).toFixed(1)}" y="${Y(lat(cy0)).toFixed(1)}" width="${(X(lon(cx1)) - X(lon(cx0))).toFixed(1)}" height="${(Y(lat(cy1)) - Y(lat(cy0))).toFixed(1)}" preserveAspectRatio="none"${opacity < 1 ? ` opacity="${opacity}"` : ''}/>`;
  }).join('');
}
const credits = {};
const vegLegend = () => { const v = credits.vegetation; if (!v) return '';
  return `<div class="veglegend"><b>${esc(v.label)}:</b> ${v.biomes.filter(b => v.seen?.has(b.color)).map(b => `<span><i style="background:${b.color}"></i>${esc(b.plain)}</span>`).join('')}</div>`; };
// The map, drawn from the evidence: every candidate site, sized by its confidence score, on the Natural Earth basemap.
function mapSvg(mapItem, journey) {
  const base = JSON.parse(fs.readFileSync('dist/geo/basemap.json', 'utf8'));
  const sites = mapItem.places.flatMap(p => p.sites.map(s => ({ ...s, place: p.name })));
  const xs = sites.map(s => s.x), ys = sites.map(s => s.y);
  let x0 = Math.min(...xs) - 0.45, x1 = Math.max(...xs) + 0.45, y0 = Math.min(...ys) - 0.3, y1 = Math.max(...ys) + 0.3;
  const W = 760, H = 470, k = Math.cos(((y0 + y1) / 2) * Math.PI / 180);
  const needW = ((y1 - y0) * W / H) / k; if (needW > x1 - x0) { const c = (x0 + x1) / 2; x0 = c - needW / 2; x1 = c + needW / 2; }
  else { const needH = (x1 - x0) * k * H / W, c = (y0 + y1) / 2; y0 = c - needH / 2; y1 = c + needH / 2; }
  const P = ([x, y]) => [((x - x0) / (x1 - x0)) * W, ((y1 - y) / (y1 - y0)) * H];
  const path = line => line.map((pt, i) => `${i ? 'L' : 'M'}${P(pt).map(n => n.toFixed(1)).join(' ')}`).join('');
  const clip = line => line.some(([x, y]) => x > x0 - 1 && x < x1 + 1 && y > y0 - 1 && y < y1 + 1);
  const km = (a, b) => { const R = 6371, r = Math.PI / 180, dLat = (b.y - a.y) * r, dLon = (b.x - a.x) * r; const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.y * r) * Math.cos(b.y * r) * Math.sin(dLon / 2) ** 2; return Math.round(2 * R * Math.asin(Math.sqrt(h))); };
  const home = mapItem.places.find(p => /beersheba/i.test(p.name))?.sites[0];
  const goals = mapItem.places.filter(p => /moriah/i.test(p.name)).flatMap(p => p.sites);
  const maxScore = Math.max(...sites.map(s => s.score));
  const routes = home ? goals.map(g => { const [ax, ay] = P([home.x, home.y]), [bx, by] = P([g.x, g.y]);
    return `<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="#a0522d" stroke-width="${g === goals[0] ? 3 : 1.5}" stroke-dasharray="8 6" opacity="${g === goals[0] ? .9 : .5}"/>`; }).join('') : '';
  const clean = n => n.replace(/^about 2 km around |^another name for /, '').replace(/ 1$/, '');
  const clusters = [];
  const order = mapItem.places.map(p => p.name);
  for (const st of [...sites].sort((p, q) => order.indexOf(p.place) - order.indexOf(q.place) || q.score - p.score)) {
    const c = clusters.find(c => Math.hypot(c.x - st.x, c.y - st.y) < 0.05);
    const label = clean(st.name) === st.place ? st.place : `${st.place}: ${clean(st.name)}`;
    if (c) { c.score = Math.max(c.score, st.score); if (!c.labels.includes(label) && !c.labels.some(l => l.endsWith(clean(st.name)))) c.labels.push(label); }
    else clusters.push({ x: st.x, y: st.y, score: st.score, home: /beersheba/i.test(st.place), labels: [label] });
  }
  const dots = clusters.map(c => {
    const [x, y] = P([c.x, c.y]), r = 4 + 9 * Math.sqrt(c.score / maxScore), right = x < W - 260;
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${c.home ? '#2f3e57' : '#a0522d'}" fill-opacity=".85" stroke="#fff" stroke-width="1.5"/>`
      + c.labels.map((l, i) => `<text x="${(x + (right ? r + 6 : -r - 6)).toFixed(1)}" y="${(y + 4 + i * 15).toFixed(1)}" text-anchor="${right ? 'start' : 'end'}" class="ml">${esc(l)}</text>`).join('');
  }).join('');
  // Sea: the coast inside the frame, closed along the left edge (the coast here runs north to south).
  const coastPts = base.coast.filter(clip).flat().map(P).filter(([x, y]) => x > -40 && x < W + 40 && y > -80 && y < H + 80).sort((p, q) => p[1] - q[1]);
  const sea = coastPts.length > 2 ? `<path d="M0 ${coastPts[0][1]} ${coastPts.map(([x, y]) => `L${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')} L0 ${coastPts.at(-1)[1]}Z" fill="#cfe1e8"/>` : '';
  const top = [...goals].sort((p, q) => q.score - p.score)[0], dist = home && top ? km(home, top) : null;
  return `<svg viewBox="0 0 ${W} ${H}" class="mapsvg" role="img" aria-label="Map of ${esc(mapItem.places.map(p => p.name).join(', '))}">
<rect width="${W}" height="${H}" fill="#e8f0f2"/>
<path d="M0 0H${W}V${H}H0Z" fill="#efe6cf"/>${relief(x0, y0, x1, y1, W, H, 'vegetation', 0.5)}${relief(x0, y0, x1, y1, W, H)}${sea}<text x="24" y="${H / 2}" class="ml sea">Mediterranean Sea</text>
${base.coast.filter(clip).map(l => `<path d="${path(l)}" fill="none" stroke="#7d9aa6" stroke-width="2"/>`).join('')}
${base.lakes.filter(clip).map(l => `<path d="${path(l)}Z" fill="#b9d3dc" stroke="#7d9aa6" stroke-width="1.5"/>`).join('')}
${base.rivers.filter(clip).map(l => `<path d="${path(l)}" fill="none" stroke="#7d9aa6" stroke-width="1.5"/>`).join('')}
${routes}${dots}
<text x="12" y="${H - 12}" class="ml small">Circle size = how strongly OpenBible.info supports each site.${dist ? ` Beersheba to Mount Moriah: about ${dist} km in a straight line.` : ''}</text>
</svg>`;
}
const cover = S.cover;
const chips = Object.entries(cover.chips).map(([k, c]) => `<span class="chip"><b>${k[0].toUpperCase() + k.slice(1)}</b>${esc(c.text)}${cite(c.cites)}</span>`).join('');
const timeline = cover.timeline.map(id => byId.get(id)).map(e => `<li><b>${esc(e.verses)}</b> ${esc(e.text)}${cite([e.id])}</li>`).join('');
const passage = text.verses.filter(v => v.number >= vs && v.number <= ve).map(v => {
  const m = (S.built.margin || []).find(x => x.verse === v.number);
  return `<p class="verse"><sup>${v.number}</sup> ${esc(v.words.map(w => w.text).join(' '))}${m ? `<span class="margin">${esc(m.note)}${cite(m.cites)}</span>` : ''}</p>`;
}).join('');
pending = [];
const opts = brief.options || {};
const OPTS = Object.entries(template.options).filter(([k]) => k !== 'about');
const controls = `<div class="controls"><span class="hint">Tick or untick the box beside any section or card to include it. Unticked parts are left out when you print or save.</span>
<label class="lines"><input type="checkbox" id="lines" ${opts.answer_space ?? template.options.answer_space.default ? 'checked' : ''}> Answer lines</label>
<button id="edit" type="button">Edit text</button><button id="save" type="button" disabled>Save</button><button type="button" onclick="print()">Print</button><button id="close" type="button">Close</button></div>`;
const bodyClass = [!sectionOn('sources') && 'no-sources_page', !(opts.answer_space ?? template.options.answer_space.default) && 'no-answer_space'].filter(Boolean).join(' ');
const applyHtml = () => ['personal', 'church', 'community'].map(part => `<div class="part"><h3>${esc(part[0].toUpperCase() + part.slice(1))}</h3><p class="purpose">${esc(template.sections.apply.parts[part])}</p>${qlist(brief.apply[part], 'q plain')}</div>`).join('');

const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Passage brief template: worked example, ${esc(brief.passage)}</title>
<style>
:root{--ink:#1f2328;--muted:#5d6670;--paper:#fbf8f2;--line:#e4dccd}
*{box-sizing:border-box}body{margin:0;font:17px/1.6 Georgia,'Iowan Old Style',serif;color:var(--ink);background:#efe9dd}
.page{max-width:860px;margin:24px auto;background:var(--paper);box-shadow:0 2px 18px #0002;border-radius:6px;overflow:clip}
.banner{background:#7a2e1b;color:#fff;font:600 13px/1.4 system-ui,sans-serif;padding:8px 28px;letter-spacing:.02em}
.cover{padding:36px 28px 28px;background:linear-gradient(135deg,#2f3e57,#7a4b2a);color:#fff}
.cover h1{font-size:40px;line-height:1.1;margin:0}.cover .sub{font-size:20px;opacity:.85;margin:6px 0 18px}
.chips{display:flex;flex-wrap:wrap;gap:8px}.chip{background:#ffffff22;border:1px solid #ffffff44;border-radius:99px;padding:5px 12px;font:14px/1.3 system-ui,sans-serif}
.chip b{opacity:.75;font-weight:600;margin-right:4px}.chip sup a{color:#ffd9a8;font-size:11px}
.s{padding:22px 28px;border-top:1px solid var(--line);border-left:6px solid var(--c)}
.s h2{margin:0 0 2px;font:700 22px/1.2 system-ui,sans-serif;color:var(--c)}.purpose{margin:0 0 12px;color:var(--muted);font:italic 14px/1.4 system-ui,sans-serif}
.timeline{list-style:none;padding:0;margin:12px 0 0;display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;font:14px/1.35 system-ui,sans-serif}
.timeline li{background:#fff;border:1px solid var(--line);border-radius:6px;padding:8px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px}.notes{display:grid;gap:10px}
.tile{background:#fff;border:1px solid var(--line);border-radius:8px;padding:12px 14px}.tile h3{margin:0 0 4px;font:700 16px/1.3 system-ui,sans-serif}.tile p{margin:0;font-size:15.5px}
.v{font-weight:400;color:var(--muted);font-size:13px}
.map{margin-top:10px;padding:14px;border:2px dashed var(--line);border-radius:8px;color:var(--muted);font:14px/1.4 system-ui,sans-serif}
.passage .verse{margin:0 0 6px}.verse sup{color:var(--muted);font:11px system-ui}
.margin{display:block;margin:2px 0 4px 18px;padding-left:8px;border-left:3px solid #c9853a;color:#7a4b2a;font:13px/1.35 system-ui,sans-serif}
sup.c{font:600 10px system-ui,sans-serif;margin-left:1px}sup.c a{color:#7a4b2a;text-decoration:none}
ol.q li{margin-bottom:8px}.left{color:var(--muted);font:14px/1.4 system-ui,sans-serif}
.ev{font:13.5px/1.45 system-ui,sans-serif}.ev li{margin-bottom:6px}.ev .st{display:inline-block;padding:0 6px;border-radius:4px;background:#eee;margin-left:4px;font-size:12px}
.ev .st.contested{background:#fde7c8}.ev .st.ai{background:#e6e1f7}.ev .src{color:var(--muted)}
.mark{padding:16px 28px;background:#f3efe6;color:var(--muted);font:13px/1.45 system-ui,sans-serif}
.controls{position:sticky;top:0;z-index:5;display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;padding:10px 28px;background:#fff;border-bottom:1px solid var(--line);font:14px/1.3 system-ui,sans-serif}
.controls label{white-space:nowrap;cursor:pointer}.controls button{margin-left:auto;font:600 14px system-ui;padding:6px 14px;border-radius:6px;border:1px solid #7a4b2a;background:#7a4b2a;color:#fff;cursor:pointer}
.pic{margin:-12px -14px 10px;border-bottom:1px solid var(--line);background:#f6efe2}.pic svg,.pic img{display:block;width:100%;height:150px;object-fit:cover}
.pic figcaption{font:11px/1.3 system-ui,sans-serif;color:var(--muted);padding:3px 8px}.pic figcaption a{color:inherit}
.coverart{margin:-36px -28px 18px}.coverart svg{display:block;width:100%;height:auto}
.map{margin:14px 0 0;padding:0;border:0}.mapsvg{width:100%;height:auto;border:1px solid var(--line);border-radius:8px}.map figcaption{font:12.5px/1.4 system-ui,sans-serif;color:var(--muted);margin-top:4px}
.veglegend{margin-top:4px;display:flex;flex-wrap:wrap;gap:4px 12px}.veglegend span{display:inline-flex;align-items:center;gap:4px}.veglegend i{width:12px;height:12px;border-radius:2px;opacity:.6;border:1px solid rgba(0,0,0,.15);print-color-adjust:exact;-webkit-print-color-adjust:exact}
.ml{font:600 13px system-ui,sans-serif;fill:#2b2b2b;paint-order:stroke;stroke:#fff;stroke-width:3px}.ml.sea{fill:#5d8796;font-style:italic;font-weight:500}.ml.small{font-weight:400;font-size:11.5px}
.placepics{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin-top:10px}.placepics .pic{margin:0;border:1px solid var(--line);border-radius:8px;overflow:hidden}
.moral .tile:first-child{background:#fff7ec;border-color:#e6c9a0}.hardq{margin-top:12px;padding:12px 14px;background:#fff;border:2px solid var(--c);border-radius:8px}.hardq p{margin:0}

.from{margin:12px 0 0;color:var(--muted);font:12.5px/1.4 system-ui,sans-serif}
.answer{height:calc(var(--lines) * 30px);margin:6px 0 4px;border:1px solid var(--line);border-radius:6px;background:#fff repeating-linear-gradient(to bottom,transparent 0 29px,#e9e2d4 29px 30px)}
ol.q{padding-left:22px}ol.q li p{margin:0}ol.q.plain{list-style:none;padding-left:0}.part h3{margin:14px 0 0;font:700 17px system-ui,sans-serif}
.no-sources_page sup.c{display:none}body:not(.no-sources_page) .from{display:none}
.s{position:relative;padding-left:62px}.s>.inc{position:absolute;left:20px;top:22px}.card{position:relative}
.tile.card{padding-left:44px}.tile.card>.inc{position:absolute;left:12px;top:12px;z-index:2}.tile.card .pic{margin-left:-44px}
ol.q li.card{position:relative;padding-left:4px;margin-left:12px}ol.q li.card>.inc{position:absolute;left:-46px;top:0}ol.q.plain li.card{margin-left:34px}
.inc input{width:20px;height:20px;accent-color:#7a4b2a;cursor:pointer}
.off>*:not(.inc):not(h2){opacity:.35}.s.off>*:not(.inc):not(h2):not(.purpose){display:none}.s.off{padding-bottom:12px}.s.off h2{opacity:.55}
.editing .ed{outline:2px dashed #c9853a;outline-offset:3px;border-radius:3px;background:#fffdf7}
textarea.answer{display:block;width:100%;resize:vertical;font:16px/30px Georgia,serif;padding:0 10px;color:#1f3a5a;height:auto;min-height:calc(var(--lines) * 30px)}
.controls .hint{flex:1 1 280px;color:var(--muted)}.controls button{margin-left:0;background:#fff;color:#7a4b2a}.controls button#save:not(:disabled){background:#7a4b2a;color:#fff}.controls button:disabled{opacity:.5;cursor:default}
.no-sources_page .from{display:block}.no-answer_space .answer{display:none}
@media print{.off,.inc{display:none!important}textarea.answer{resize:none}body{background:#fff;font-size:12pt}.page{box-shadow:none;margin:0;max-width:none;border-radius:0}.banner,.controls{display:none}
.s{break-inside:auto;border-left-width:4px}.tile,.answer,ol.q li{break-inside:avoid}.qs{break-before:page}.opt-sources{break-before:page}}
</style></head><body class="${bodyClass}"><div class="page">${controls}
<div class="banner">DRAFT worked example for template v${esc(template.version)} (${esc(template.status)}). Written in the owner's session to show the template; it cites only the rule-built evidence pack and passes the checker. Not approved, not live.</div>
<header class="cover">${(c => c ? `<div class="coverart">${drawing(c.file)}</div>` : '')(pictureFor(['cover']))}<h1>${esc(cover.title)}</h1><div class="sub">${esc(cover.subtitle || '')} · Genesis ${esc(ch)}:${vs}–${ve}</div>
<div class="chips">${chips}</div></header>
${sec('story', paras(S.story.paragraphs) + `<ol class="timeline">${timeline}</ol>`)}
${sec('places', paras(S.places.paragraphs) + `<figure class="map">${mapSvg(byId.get(S.places.map.cites[0]), S.places.map.journey)}<figcaption>${esc(S.places.map.journey)}. Candidate sites from OpenBible.info${cite(S.places.map.cites)}; coastline, rivers and lakes from Natural Earth. ${esc(credits.relief?.credit || '')}. ${esc(credits.vegetation?.credit || '')}.${vegLegend()}</figcaption></figure>` + `<div class="placepics">${ev.items.filter(e => e.section === 'images' && e.kind === 'photo' && /^a[0-9a-f]{6}$/.test(e.for)).map(picture).join('')}</div>`)}
<section class="s passage" style="--c:#2f3e57"><h2>The passage</h2><p class="purpose">World English Bible (public domain). Margin notes come from the How it is built section.</p>${passage}</section>
${sec('world', items(S.world.items, 'notes'))}
${sec('life', tiles(S.life.items))}
${sec('built', paras(S.built.paragraphs))}
${S.genre ? sec('genre', items(S.genre.items, 'notes')) : ''}
${sec('readings', items(S.readings.items, 'notes'))}
${S.moral ? sec('moral', items(S.moral.items, 'notes moral') + `<div class="hardq"><p><b>For discussion:</b> ${esc(S.moral.question.text)}${cite(S.moral.question.cites)}</p>${answer(5)}</div>`, 'opt-moral') : ''}
${sec('questions', qlist(brief.questions), 'qs')}
${sec('extra_questions', qlist(brief.extra_questions), 'opt-extra')}
${sec('apply', applyHtml(), 'opt-apply')}
<section class="s" style="--c:#8a8f96"><h2>Left out</h2><p class="purpose">Sections are left out when the evidence is thin, never padded.</p>${brief.left_out.map(l => `<p class="left"><b>${esc(template.sections[l.section]?.title || l.section)}:</b> ${esc(l.reason)}</p>`).join('')}</section>
<section class="s opt-sources ${sectionOn('sources') ? '' : 'off'}" data-sec="sources" style="--c:#5b6b7a">${incSec('sources')}<h2>Sources and evidence</h2><p class="purpose">Every numbered note is an item in the rule-built evidence pack (${esc(ev.method)}, ${ev.items.length} items). Quotations are from dated public-domain works; their scholarship may be dated.</p>
<ol class="ev">${order.map(id => { const e = byId.get(id); const st = statusOf(e);
  const src = [e.source, ...(e.notes || []).map(n => n.src)].filter((x, i, a) => a.indexOf(x) === i).map(s => ev.sources[s] || s).join('; ');
  return `<li id="ev-${id}"><b>${esc(e.text.length > 140 ? e.text.slice(0, 140) + '…' : e.text)}</b> <span class="v">${esc(e.verses)}, ${esc(e.layer)} layer</span><span class="st ${st.startsWith('AI') ? 'ai' : st}">${esc(st)}</span><br><span class="src">${esc(src)}</span></li>`; }).join('')}</ol></section>
<div class="mark">${esc(template.labels.ai_mark)} (In the live feature this mark goes on AI-written briefs. This example was written by hand in review, to the same rules.)</div>
</div><script>
const saveBtn = document.getElementById('save'), KEY = 'bz-brief-${esc(brief.passage)}';
const changed = () => { saveBtn.disabled = false; saveBtn.textContent = 'Save'; };
document.querySelectorAll('.inc input').forEach(c => c.addEventListener('change', () => {
  const box = c.closest('.card, .s'); box.classList.toggle('off', !c.checked);
  if (c.dataset.sec === 'sources') document.body.classList.toggle('no-sources_page', !c.checked);
  changed();
}));
document.getElementById('lines').addEventListener('change', e => document.body.classList.toggle('no-answer_space', !e.target.checked));
document.getElementById('edit').addEventListener('click', e => {
  const on = !document.body.classList.contains('editing'); document.body.classList.toggle('editing', on);
  document.querySelectorAll('.ed').forEach(p => p.contentEditable = on); e.target.textContent = on ? 'Done editing' : 'Edit text';
});
document.addEventListener('input', changed);
saveBtn.addEventListener('click', () => {
  // In the app this saves the reader's own version (UserBrief, visible only to them). Here: this browser only.
  const state = { ticks: [...document.querySelectorAll('.inc input')].map(c => c.checked), text: [...document.querySelectorAll('.ed')].map(p => p.innerHTML), answers: [...document.querySelectorAll('textarea.answer')].map(t => t.value) };
  try { localStorage.setItem(KEY, JSON.stringify(state)); saveBtn.disabled = true; saveBtn.textContent = 'Saved'; }
  catch { saveBtn.textContent = 'Cannot save here'; }
});
document.getElementById('close').addEventListener('click', () => { if (!saveBtn.disabled && !confirm('Close without saving your changes?')) return; history.length > 1 ? history.back() : window.close(); });
try { const st = JSON.parse(localStorage.getItem(KEY) || 'null'); if (st) {
  document.querySelectorAll('.inc input').forEach((c, i) => { if (st.ticks[i] !== undefined && c.checked !== st.ticks[i]) { c.checked = st.ticks[i]; c.dispatchEvent(new Event('change')); } });
  document.querySelectorAll('.ed').forEach((p, i) => { if (st.text[i] !== undefined) p.innerHTML = st.text[i]; });
  document.querySelectorAll('textarea.answer').forEach((t, i) => { t.value = st.answers[i] || ''; });
  saveBtn.disabled = true; saveBtn.textContent = 'Saved';
} } catch {}
</script></body></html>
`;
fs.writeFileSync(out, html);
console.log('wrote', out, 'citations', order.length);
