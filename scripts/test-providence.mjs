import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { indexProvidence } from './lib/providence.mjs';
const read = async file => JSON.parse(await readFile(file,'utf8'));
const registry = await read('seed/bible/registry.json'), rows = await read('providence.json');
const make = indexProvidence(rows,registry);
// BSB chapter bounds from the public data release at preflight.
const bounds = {"PHP/2":30,"EPH/1":23,"ROM/8":39,"DEU/30":20,"MAT/10":42,"JHN/18":40,"GEN/22":24,"ISA/46":13,"JHN/13":38,"ISA/45":25,"JAS/1":27,"GEN/45":28,"LUK/22":71,"GEN/50":26,"GEN/37":36,"ACT/4":37,"EXO/32":35,"ACT/2":47,"MAT/26":75,"PSA/106":48,"JER/29":32,"1SA/23":29,"JAS/4":17,"LUK/7":50,"MAT/23":39,"JOB/42":17,"MAT/11":30,"DAN/2":49,"ROM/13":14,"JOB/1":22,"MAT/6":34,"EXO/9":35,"1TI/2":15,"JON/3":10,"ROM/9":33,"HEB/6":20,"PSA/139":24,"JER/18":23};
assert.equal(rows.length,38);
assert.equal(new Set(rows.map(r=>r.question)).size,22);
assert.equal(Object.entries(bounds).flatMap(([key,n])=>make(key,n)).filter(Boolean).length,38);
assert.equal(new Set(rows.map(r=>r.category)).size,4);
assert.equal(make('GEN/50',26)[0].question,'joseph-and-his-brothers');
assert.throws(()=>make('GEN/50',20));
assert.throws(()=>indexProvidence([rows[0],rows[0]],registry));
assert.throws(()=>indexProvidence([{...rows[0],category:'ranking'}],registry));
assert.equal(make('GEN/3',24),undefined);
console.log('Providence: 38 ranges, 22 questions, 4 categories.');
