import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pvcFreightCny, freightUsd} from '../public/shop/pvc-freight.mjs';

const {countries} = JSON.parse(await readFile(new URL('../public/shop/settings.json', import.meta.url)));
const quote = (weight, country = 'US', volume = 0) => pvcFreightCny(weight, volume, country, countries);

test('PVC tariff rounds up by gram and uses the higher band at each boundary', () => {
  for (const [grams, weight, cny] of [
    [1, 50, 33.1], [99.01, 100, 41.1], [199, 199, 57.04], [200, 200, 59.6],
    [340, 340, 83.42], [450, 450, 111.8], [700, 700, 152.1],
    [1000, 1000, 201], [2000, 2000, 364], [3000, 3000, 527], [8000, 3000, 527],
  ]) assert.deepEqual(quote(grams), {weight, cny});
});

test('volume weight, non-US surcharge and exchange conversion use the same tariff', () => {
  assert.deepEqual(quote(100, 'CA', 450), {weight: 450, cny: 117.39});
  assert.equal(freightUsd(117.39, 7), 16.77);
});

test('unknown dimensions, country or exchange rate never yield a price', () => {
  assert.equal(quote(100, 'US', null), null);
  assert.equal(quote(100, 'OTHER'), null);
  assert.equal(quote(100, 'ZZ'), null);
  assert.equal(freightUsd(100, 0), null);
});
