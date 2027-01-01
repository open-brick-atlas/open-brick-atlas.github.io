// Run from the project root. With a directory argument, read local CSVs instead.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';

const file = existsSync('models.js') ? 'models.js' : 'dist/models.js';
const models = runInNewContext(readFileSync(file, 'utf8') + '\nmodels', {}, {timeout: 1000});
const local = process.argv[2];
const raw = 'https://raw.githubusercontent.com/';
const atlas = 'open-brick-atlas/';
const region = 'https://open-brick-atlas.github.io/vancouver-skyline/modell/1x/';
// Scale denominators are design references. Counts come from the upstream bills of materials.
// Vancouver generates the two CSV files at deployment time. An ID may occur in both.
const sources = {
  ibiza: [50000, raw + atlas + 'ibiza-skyline/main/insel/modell/pick-a-brick.csv'],
  cytron: [50, raw + atlas + 'neutra-houses/main/cytron.csv'],
  vancouver: [50000, region + 'pick-a-brick-001.csv', region + 'pick-a-brick-002.csv'],
  juist: [22500, raw + 'uwarring82/juist-skyline/main/docs/1x/pick-a-brick.csv']
};

async function readCSV(id, url) {
  if (local) return readFileSync(join(local, id === 'vancouver' ? url.split('/').pop() : id + '.csv'), 'utf8');
  const response = await fetch(url, {signal: AbortSignal.timeout(20000)});
  assert(response.ok, `${url} returned HTTP ${response.status}`);
  return response.text();
}

async function count(id, url) {
  const csv = await readCSV(id, url);
  const [header, ...rows] = csv.replace(/^\uFEFF/, '').trimEnd().split(/\r?\n/);
  const house = id === 'cytron';
  assert.equal(header, house ? 'id,color,count' : 'elementId,quantity', url);
  assert(rows.length, `Empty parts list at ${url}`);
  const pattern = house ? /^([a-z0-9]+,\d+),([1-9]\d*)$/i : /^(\d+),([1-9]\d*)$/;
  const seen = new Set();
  let total = 0;
  for (const [i, row] of rows.entries()) {
    const fields = pattern.exec(row);
    assert(fields, `Malformed row at ${url}:${i + 2}`);
    const [, key, quantity] = fields;
    assert(!seen.has(key), `Duplicate ${key} in ${url}`);
    seen.add(key);
    total += Number(quantity);
  }
  assert(Number.isSafeInteger(total), url);
  return total;
}

assert.deepEqual(Array.from(models, m => m.id).sort(), Object.keys(sources).sort());
for (const {id, scale, parts} of models) {
  const [reference, ...urls] = sources[id];
  assert.equal(scale, reference, `${id} scale denominator`);
  const counts = await Promise.all(urls.map(url => count(id, url)));
  const total = counts.reduce((a, b) => a + b, 0);
  assert.equal(parts, total, `${id} catalogue vs. CSV (${counts.join(' + ')})`);
  console.log(`${id}  1:${scale}  ${total} parts in ${urls.length} CSV file(s)`);
}
