// One-off: the whole earth at a coarse scale, for the Maps page when it is zoomed right out (owner, 2026-12-03:
// "scrolls to the whole earth"). Natural Earth (public domain, naturalearthdata.com) 50m coastlines and the
// largest rivers and lakes, rounded. Lines inside the basemap's own bounds (seed/bible/geo/basemap.json, finer)
// are left out, so the two never draw the same coast twice. Writes seed/bible/geo/world.json; run by hand, the
// result is checked in.
import { readFile, writeFile } from 'node:fs/promises';
const BOUNDS = [-180, -60, 180, 84];
const base = JSON.parse(await readFile('seed/bible/geo/basemap.json', 'utf8')).bounds;
const read = async n => JSON.parse(await readFile(`.cache/naturalearth/${n}.json`, 'utf8')).features;
const lines = g => (g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : g.type === 'Polygon' ? g.coordinates : g.type === 'MultiPolygon' ? g.coordinates.flat() : []);
const inBase = ([x, y]) => x > base[0] && x < base[2] && y > base[1] && y < base[3];
const inWorld = ([x, y]) => x >= BOUNDS[0] && x <= BOUNDS[2] && y >= BOUNDS[1] && y <= BOUNDS[3];
function clip(list, step) {
  const out = [];
  for (const l of list) {
    let run = [];
    for (const p of l) {
      if (inBase(p) || !inWorld(p)) { if (run.length > 1) out.push(run); run = []; continue; }
      const q = p.slice(0, 2).map(v => Math.round(v * 10) / 10), last = run.at(-1);
      if (!last || Math.hypot(q[0] - last[0], q[1] - last[1]) >= step) run.push(q);
    }
    if (run.length > 1) out.push(run);
  }
  return out;
}
const rivers = (await read('ne_10m_rivers_lake_centerlines')).filter(f => f.geometry && f.properties.scalerank <= 2);
const lakes = (await read('ne_10m_lakes')).filter(f => f.geometry && f.properties.scalerank <= 1);
const data = {
  source: 'natural-earth', about: 'The whole earth, coarse, for a zoomed-out map. Lines inside `hole` are in basemap.json at a finer scale.',
  bounds: BOUNDS, hole: base,
  coast: clip((await read('ne_50m_coastline')).flatMap(f => lines(f.geometry)), 0.35),
  rivers: clip(rivers.flatMap(f => lines(f.geometry)), 0.4),
  lakes: clip(lakes.flatMap(f => lines(f.geometry)), 0.3),
};
const json = JSON.stringify(data);
await writeFile('seed/bible/geo/world.json', json);
console.log(Object.fromEntries(['coast', 'rivers', 'lakes'].map(k => [k, data[k].length])), `${Math.round(json.length / 1024)} KB`);
