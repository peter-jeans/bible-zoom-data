// Vegetation colours for Bible Zoom maps (owner, 2026-12-03: "include vegetation colours on the map, using what we
// know at that time"; approved as scoped: natural vegetation zones, labelled approximate, a light tint under the relief).
// Source: RESOLVE Ecoregions 2017 (Dinerstein et al. 2017, BioScience 67:534-545), CC BY 4.0. Ecoregions map the
// natural communities a place supports, drawn to their extent before major modern land-use change, so they are the
// closest sourced answer to "what grew there then". They are not a reconstruction of ancient fields or forests.
// Needs the shapefile unzipped in .cache/ecoregions (https://storage.googleapis.com/teow2016/Ecoregions2017.zip, 149 MB).
// Writes seed/bible/geo/vegetation/{wide,levant}.png on the same lon/lat grids as the relief, and seed/bible/geo/vegetation.json.
// Run once, or when the regions change: node scripts/build-vegetation.mjs
import fs from 'node:fs';
import { encodePngRGBA } from './lib/png.mjs';

const SRC = '.cache/ecoregions/Ecoregions2017', OUT = 'seed/bible/geo/vegetation';
const relief = JSON.parse(fs.readFileSync('seed/bible/geo/relief.json', 'utf8'));
// Same regions and grids as the relief layer, so the two images stack exactly.
const REGIONS = relief.regions.map(r => ({ id: r.id, bounds: r.bounds, W: r.width, H: r.height }));

// Muted map colours by RESOLVE biome number, chosen to read as a light tint on a parchment map.
const BIOMES = {
  1: { name: 'Tropical moist forest', plain: 'Tropical forest', color: '#6f9a5a' },
  2: { name: 'Tropical dry forest', plain: 'Dry tropical forest', color: '#9aa85f' },
  4: { name: 'Temperate broadleaf and mixed forest', plain: 'Broadleaf forest (oak, beech)', color: '#6d9460' },
  5: { name: 'Temperate conifer forest', plain: 'Conifer forest (cedar, pine, fir)', color: '#4f7f5c' },
  6: { name: 'Boreal forest', plain: 'Northern conifer forest', color: '#5b7f6a' },
  7: { name: 'Tropical and subtropical grassland, savanna and shrubland', plain: 'Savanna', color: '#c6b56c' },
  8: { name: 'Temperate grassland, savanna and shrubland', plain: 'Steppe grassland', color: '#c9c27f' },
  9: { name: 'Flooded grassland and savanna', plain: 'Marsh and reed beds', color: '#7fae9c' },
  10: { name: 'Montane grassland and shrubland', plain: 'Mountain grassland', color: '#a9b48a' },
  11: { name: 'Tundra', plain: 'Tundra', color: '#b8c2b0' },
  12: { name: 'Mediterranean forest, woodland and scrub', plain: 'Mediterranean woodland and scrub (oak, terebinth, olive)', color: '#93a865' },
  13: { name: 'Desert and xeric shrubland', plain: 'Desert and dry shrubland', color: '#e3cf9b' },
  14: { name: 'Mangroves', plain: 'Mangroves', color: '#5f9a86' },
};

function readDbf(path) {
  const b = fs.readFileSync(path), n = b.readUInt32LE(4), hl = b.readUInt16LE(8), rl = b.readUInt16LE(10), fields = [];
  for (let p = 32; b[p] !== 13; p += 32) fields.push({ name: b.toString('latin1', p, p + 11).replace(/\0.*$/, ''), len: b[p + 16] });
  const rows = [];
  for (let i = 0; i < n; i++) {
    let p = hl + i * rl + 1; const row = {};
    for (const f of fields) { row[f.name] = b.toString('latin1', p, p + f.len).trim(); p += f.len; }
    rows.push(row);
  }
  return rows;
}

// Polygon records (type 5) with their rings, keeping only those that touch the widest region.
function readShp(path, keep) {
  const b = fs.readFileSync(path), out = [];
  let p = 100, i = 0;
  while (p < b.length) {
    const len = b.readInt32BE(p + 4) * 2, r = p + 8, type = b.readInt32LE(r);
    if (type === 5) {
      const box = [b.readDoubleLE(r + 4), b.readDoubleLE(r + 12), b.readDoubleLE(r + 20), b.readDoubleLE(r + 28)];
      if (keep(box)) {
        const np = b.readInt32LE(r + 36), nPts = b.readInt32LE(r + 40), parts = [], pts = new Float64Array(nPts * 2);
        for (let k = 0; k < np; k++) parts.push(b.readInt32LE(r + 44 + k * 4));
        const q = r + 44 + np * 4; for (let k = 0; k < nPts * 2; k++) pts[k] = b.readDoubleLE(q + k * 8);
        out.push({ index: i, box, rings: parts.map((s, k) => pts.subarray(s * 2, (parts[k + 1] ?? nPts) * 2)) });
      }
    }
    p += 8 + len; i++;
  }
  return out;
}

// Even-odd scanline fill of every ring of a polygon onto a W x H lon/lat grid (pixel centres).
function fill(grid, value, rings, [w, s, e, n], W, H) {
  const rx = (e - w) / W, ry = (n - s) / H;
  for (let j = 0; j < H; j++) {
    const lat = n - (j + 0.5) * ry, xs = [];
    for (const ring of rings) for (let k = 0; k + 3 < ring.length; k += 2) {
      const x1 = ring[k], y1 = ring[k + 1], x2 = ring[k + 2], y2 = ring[k + 3];
      if ((y1 > lat) !== (y2 > lat)) xs.push(x1 + ((lat - y1) / (y2 - y1)) * (x2 - x1));
    }
    if (!xs.length) continue; xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const i0 = Math.max(0, Math.ceil((xs[k] - w) / rx - 0.5)), i1 = Math.min(W - 1, Math.floor((xs[k + 1] - w) / rx - 0.5));
      for (let i = i0; i <= i1; i++) grid[j * W + i] = value;
    }
  }
}

const rows = readDbf(`${SRC}.dbf`);
const wide = REGIONS.reduce((a, r) => [Math.min(a[0], r.bounds[0]), Math.min(a[1], r.bounds[1]), Math.max(a[2], r.bounds[2]), Math.max(a[3], r.bounds[3])], [180, 90, -180, -90]);
const polys = readShp(`${SRC}.shp`, box => box[0] < wide[2] && box[2] > wide[0] && box[1] < wide[3] && box[3] > wide[1]);
console.log(`${polys.length} ecoregions touch the map`);
fs.mkdirSync(OUT, { recursive: true });

const meta = {
  about: 'Natural vegetation zones (approximate) for Bible Zoom maps: what each place naturally supports, drawn to its extent before major modern land-use change. Not a map of ancient fields, forests or towns. Transparent PNGs on the relief grids; lay each image over [west, south, east, north] under the relief and coastlines.',
  label: 'Natural vegetation zones (approximate; before modern farming)',
  credit: 'Vegetation: RESOLVE Ecoregions 2017 (Dinerstein et al. 2017, BioScience), CC BY 4.0',
  credit_url: 'https://ecoregions.appspot.com/',
  license: 'CC BY 4.0',
  biomes: [], regions: [],
};
const used = new Set();
for (const R of REGIONS) {
  const { W, H, bounds } = R, grid = new Uint8Array(W * H), ecos = new Map();
  for (const p of polys) {
    if (!(p.box[0] < bounds[2] && p.box[2] > bounds[0] && p.box[1] < bounds[3] && p.box[3] > bounds[1])) continue;
    const row = rows[p.index], biome = +row.BIOME_NUM; if (!BIOMES[biome]) continue;
    fill(grid, biome, p.rings, bounds, W, H);
  }
  const rgba = Buffer.alloc(W * H * 4), counts = {}, hole = relief.regions.find(r => r.id === 'wide')?.bounds;
  for (let k = 0; k < grid.length; k++) {
    const b = grid[k]; if (!b) continue;
    // The world image leaves the wide region's rectangle to the finer wide image.
    if (R.id === 'world' && hole) { const lon = bounds[0] + ((k % W) + 0.5) * (bounds[2] - bounds[0]) / W, lat = bounds[3] - (Math.floor(k / W) + 0.5) * (bounds[3] - bounds[1]) / H; if (lon > hole[0] && lon < hole[2] && lat > hole[1] && lat < hole[3]) continue; } counts[b] = (counts[b] || 0) + 1; used.add(b);
    const c = BIOMES[b].color; rgba[k * 4] = parseInt(c.slice(1, 3), 16); rgba[k * 4 + 1] = parseInt(c.slice(3, 5), 16); rgba[k * 4 + 2] = parseInt(c.slice(5, 7), 16); rgba[k * 4 + 3] = 255;
  }
  const png = encodePngRGBA(W, H, rgba);
  fs.writeFileSync(`${OUT}/${R.id}.png`, png);
  meta.regions.push({ id: R.id, file: `geo/vegetation/${R.id}.png`, bounds, ...(R.id === 'world' && hole ? { hole } : {}), width: W, height: H, biomes: Object.keys(counts).map(Number).sort((a, b) => counts[b] - counts[a]) });
  console.log(R.id, `${W}x${H}`, `${Math.round(png.length / 1024)} KB`, counts);
}
meta.biomes = [...used].sort((a, b) => a - b).map(n => ({ id: n, ...BIOMES[n] }));
fs.writeFileSync('seed/bible/geo/vegetation.json', JSON.stringify(meta, null, 2) + '\n');
