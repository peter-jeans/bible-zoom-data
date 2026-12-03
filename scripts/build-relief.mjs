// Relief shading for every Bible Zoom map (owner, 2026-12-03: "all maps need a bit of shading for topography",
// both the app's map pages and the Instant Bible Study pages).
// Fetches open Terrarium elevation tiles (Mapzen / AWS Open Data: SRTM, ETOPO1 and others) into .cache/terrain,
// resamples them onto a plain longitude/latitude grid (so a map drawn with linear lon/lat scaling can lay the
// image straight under its coastlines), computes a hillshade, and writes transparent shading PNGs:
// seed/bible/geo/relief/{wide,levant}.png and seed/bible/geo/relief.json (bounds, credit). The build copies them.
// Run once, or when the regions change: node scripts/build-relief.mjs
import fs from 'node:fs';
import { decodePng, encodePngRGBA } from './lib/png.mjs';

// World: the whole earth at a coarse grid (owner: "scrolls to the whole earth"), so a zoomed-out map has relief everywhere. It leaves the wide region's
// rectangle empty (hole), so the two never shade the same ground twice.
const REGIONS = [
  { id: 'world', about: 'The whole earth (coarse)', bounds: [-180, -60, 180, 80], zoom: 3, res: 0.4, zFactor: 16, strength: 1.6, hole: [-10, 12, 62, 48] },
  { id: 'wide', about: 'Bible world: Mediterranean to Persia', bounds: [-10, 12, 62, 48], zoom: 5, res: 0.08, zFactor: 6, strength: 1.6 },
  { id: 'levant', about: 'Israel, Jordan, Sinai and Lebanon in detail', bounds: [31.5, 28.5, 38.5, 35.0], zoom: 8, res: 0.006, zFactor: 2, strength: 1.5 },
];
const TILE = z => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}`;
const CACHE = '.cache/terrain', OUT = 'seed/bible/geo/relief';
fs.mkdirSync(CACHE, { recursive: true }); fs.mkdirSync(OUT, { recursive: true });

const tileX = (lon, z) => ((lon + 180) / 360) * 2 ** z;
const tileY = (lat, z) => { const r = (lat * Math.PI) / 180; return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z; };

async function tile(z, x, y) {
  const f = `${CACHE}/${z}-${x}-${y}.png`;
  if (!fs.existsSync(f)) {
    const r = await fetch(`${TILE(z)}/${x}/${y}.png`); if (!r.ok) throw new Error(`tile ${z}/${x}/${y}: ${r.status}`);
    fs.writeFileSync(f, Buffer.from(await r.arrayBuffer()));
  }
  const png = decodePng(fs.readFileSync(f)), e = new Float32Array(256 * 256);
  for (let i = 0; i < e.length; i++) { const o = i * png.channels; e[i] = png.data[o] * 256 + png.data[o + 1] + png.data[o + 2] / 256 - 32768; }
  return e;
}

const meta = { about: 'Hillshade (light from the north-west, 45°) for Bible Zoom maps, as transparent PNGs on a plain longitude/latitude grid. Lay each image over [west, south, east, north] under coastlines and labels.', credit: 'Relief: Bible Zoom hillshade from Mapzen Terrain Tiles (AWS Open Data; data from NASA SRTM, ETOPO1 and others)', credit_url: 'https://registry.opendata.aws/terrain-tiles/', regions: [] };
for (const R of REGIONS) {
  const [w, s, e, n] = R.bounds, W = Math.round((e - w) / R.res), H = Math.round((n - s) / R.res), z = R.zoom;
  const tiles = new Map(); const get = async (x, y) => { const k = `${x},${y}`; if (!tiles.has(k)) tiles.set(k, await tile(z, x, y)); return tiles.get(k); };
  for (let x = Math.floor(tileX(w, z)); x <= Math.min(2 ** z - 1, Math.floor(tileX(e, z))); x++) for (let y = Math.floor(tileY(n, z)); y <= Math.floor(tileY(s, z)); y++) await get(x, y);
  // Elevation on the lon/lat grid (bilinear within the Mercator tiles).
  const elev = new Float32Array(W * H);
  const at = (tx, ty) => { const X = Math.min(2 ** z - 1, Math.floor(tx)), Y = Math.floor(ty), t = tiles.get(`${X},${Y}`); if (!t) return 0; const px = Math.min(255, Math.floor((tx - X) * 256)), py = Math.min(255, Math.floor((ty - Y) * 256)); return t[py * 256 + px]; };
  for (let j = 0; j < H; j++) { const lat = n - (j + 0.5) * R.res, ty = tileY(lat, z); for (let i = 0; i < W; i++) elev[j * W + i] = at(tileX(w + (i + 0.5) * R.res, z), ty); }
  // Hillshade: azimuth 315°, altitude 45°. Flat ground is fully transparent; shadows darken, lit slopes lighten.
  const az = (315 * Math.PI) / 180, zen = (45 * Math.PI) / 180, flat = Math.cos(zen), rgba = Buffer.alloc(W * H * 4);
  for (let j = 0; j < H; j++) {
    const lat = n - (j + 0.5) * R.res, dx = R.res * 111320 * Math.cos((lat * Math.PI) / 180), dy = R.res * 110574;
    for (let i = 0; i < W; i++) {
      const E = (a, b) => elev[Math.min(H - 1, Math.max(0, b)) * W + Math.min(W - 1, Math.max(0, a))];
      const gx = ((E(i + 1, j - 1) + 2 * E(i + 1, j) + E(i + 1, j + 1)) - (E(i - 1, j - 1) + 2 * E(i - 1, j) + E(i - 1, j + 1))) / (8 * dx) * R.zFactor;
      const gy = ((E(i - 1, j + 1) + 2 * E(i, j + 1) + E(i + 1, j + 1)) - (E(i - 1, j - 1) + 2 * E(i, j - 1) + E(i + 1, j - 1))) / (8 * dy) * R.zFactor;
      const slope = Math.atan(Math.hypot(gx, gy)), aspect = Math.atan2(gy, -gx);
      const shade = Math.cos(zen) * Math.cos(slope) + Math.sin(zen) * Math.sin(slope) * Math.cos(az - aspect);
      const d = (shade - flat) * R.strength, o = (j * W + i) * 4;
      if (R.hole) { const lon = w + (i + 0.5) * R.res, [hw, hs, he, hn] = R.hole; if (lon > hw && lon < he && lat > hs && lat < hn) continue; }
      if (d < 0) { rgba[o] = 40; rgba[o + 1] = 30; rgba[o + 2] = 20; rgba[o + 3] = Math.min(150, Math.round(-d * 255)); }
      else { rgba[o] = rgba[o + 1] = 255; rgba[o + 2] = 245; rgba[o + 3] = Math.min(90, Math.round(d * 160)); }
    }
  }
  const png = encodePngRGBA(W, H, rgba);
  fs.writeFileSync(`${OUT}/${R.id}.png`, png);
  meta.regions.push({ id: R.id, about: R.about, file: `geo/relief/${R.id}.png`, bounds: R.bounds, ...(R.hole ? { hole: R.hole } : {}), width: W, height: H, source_zoom: z });
  console.log(R.id, `${W}x${H}`, `${Math.round(png.length / 1024)} KB`, `${tiles.size} tiles`);
}
fs.writeFileSync('seed/bible/geo/relief.json', JSON.stringify(meta, null, 2) + '\n');
