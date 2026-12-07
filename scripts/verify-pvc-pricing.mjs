import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {defaults, options, quote, pvcShippingWeight} from '../public/shop/pricing.mjs';

const catalog = JSON.parse(await readFile(new URL('../public/shop/catalog.json', import.meta.url)));
const id = 'bc-pvc';
const base = defaults(catalog, id);
const one = (finish, selection = {}) => ({[finish]: {on: true, sides: 1, ...selection}});
const finishAmount = (variant, qty, finishes) => quote(catalog, id, {...base, variant, qty, finishes}).lines.slice(1).map(l => l.amount);

test('PVC numbering prices match every published quantity tier', () => {
  for (const [qty, amount] of [[50, 12], [100, 12], [200, 14], [500, 30], [1000, 50], [2000, 100], [5000, 200]]) {
    for (const variant of ['pvc038', 'pvc076']) {
      assert.deepEqual(finishAmount(variant, qty, one('laserNumber')), [amount]);
      assert.deepEqual(finishAmount(variant, qty, one('printNumber', {sides: 2})), [amount * 2]);
    }
  }
});

test('laser numbering is single-sided and thin PVC cannot take foil', () => {
  assert.equal(options(catalog, id, base).finishes.find(f => f.id === 'laserNumber').oneSide, true);
  assert.equal(quote(catalog, id, {...base, finishes: one('laserNumber', {sides: 2})}).ok, false);
  assert.equal(quote(catalog, id, {...base, finishes: one('hotFoil')}).ok, false);
});

test('PVC foil prices each selected colour and its sides', () => {
  const finishes = one('hotFoil', {pvcColours: [{name: 'Bright Gold', sides: 1}, {name: 'Bright Silver', sides: 2}]});
  for (const [qty, amount] of [[50, 20], [100, 20], [200, 20], [500, 45], [1000, 80], [2000, 160], [5000, 300]]) {
    assert.deepEqual(finishAmount('pvc076', qty, finishes), [amount, amount * 2]);
  }
  assert.equal(quote(catalog, id, {...base, variant: 'pvc076', finishes: one('hotFoil', {pvcColours: []})}).ok, false);
});

test('uncertain 33 mil and NFC prices remain quoted, not charged', () => {
  for (const finish of ['laserNumber', 'printNumber', 'nfc']) {
    const r = quote(catalog, id, {...base, variant: 'pvc084', qty: 50, finishes: one(finish)});
    assert.equal(r.lines[0].amount, null);
    assert.equal(r.lines[1].amount, null);
  }
  assert.deepEqual(finishAmount('pvc076', 200, one('nfc')), [null]);
  assert.deepEqual(finishAmount('pvc084', 50, one('hotFoil', {pvcColours: [{name: 'Bright Gold', sides: 1}]})), [null]);
});

test('shipping weight includes one package and the actual PVC dimensions', () => {
  for (const [variant, gsm] of [['pvc038', 450], ['pvc076', 1000], ['pvc084', 1260]]) {
    const sel = {...base, variant, qty: 200};
    assert.ok(Math.abs(pvcShippingWeight(sel) - (85.5 * 54 / 1e6 * gsm * 200 + 350)) < 1e-9);
    assert.equal(quote(catalog, id, sel).shippingWeightGrams, pvcShippingWeight(sel));
  }
  assert.equal(pvcShippingWeight({...base, size: 'custom'}), null);
});
