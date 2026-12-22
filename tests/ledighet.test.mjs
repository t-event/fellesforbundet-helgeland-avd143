// Datoreglene kalenderen og bookingskjemaet deler.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nesteDag, treffer, PASKEDAGER } from '../src/utils/ledighet.ts';

test('nesteDag går over månedsskifte, årsskifte og sommertid', () => {
  assert.equal(nesteDag('2028-02-28'), '2028-02-29');
  assert.equal(nesteDag('2026-12-31'), '2027-01-01');
  assert.equal(nesteDag('2027-03-28'), '2027-03-29');
  assert.equal(nesteDag('2027-10-31'), '2027-11-01');
});

test('en opptatt dag i perioden stopper valget, også på inn- og utsjekksdagen', () => {
  const opptatt = ['2027-01-10'];
  assert.equal(treffer('2027-01-08', '2027-01-12', opptatt), true, 'midt i');
  assert.equal(treffer('2027-01-10', '2027-01-12', opptatt), true, 'innsjekk');
  assert.equal(treffer('2027-01-08', '2027-01-10', opptatt), true, 'utsjekk');
  assert.equal(treffer('2027-01-11', '2027-01-12', opptatt), false, 'dagen etter');
});

test('en periode kan ikke spenne over påsken, heller ikke år fram i tid', () => {
  const år = new Date().getFullYear() + 2;
  assert.equal(treffer(`${år}-03-01`, `${år}-05-05`, PASKEDAGER.keys()), true);
  assert.equal(treffer(`${år}-07-01`, `${år}-07-31`, PASKEDAGER.keys()), false);
});
