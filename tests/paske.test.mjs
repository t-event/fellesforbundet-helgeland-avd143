// Påskedatoene og påmeldingsfristen. Datoene regnes ut for alle år framover, så
// en feil her blir ikke sett før det gjelder.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { easterSunday, getEasterPeriods, isEasterRegistrationOpen } from '../src/utils/easter.ts';

test('1. påskedag stemmer med kalenderen', () => {
  const fasit = { 2024: [3, 31], 2025: [4, 20], 2026: [4, 5], 2027: [3, 28], 2028: [4, 16], 2038: [4, 25] };
  for (const [år, [måned, dag]] of Object.entries(fasit)) {
    const d = easterSunday(Number(år));
    assert.deepEqual([d.getMonth() + 1, d.getDate()], [måned, dag], år);
  }
});

test('loddtrekningen dekker fredag i palmehelga til 2. påskedag', () => {
  const { allDates } = getEasterPeriods(2027);
  assert.equal(allDates[0], '2027-03-19');
  assert.equal(allDates.at(-1), '2027-03-29');
  assert.equal(allDates.length, 11);
});

test('påmeldingen er åpen fra 1. oktober til og med fristdagen', () => {
  // Fristen er norsk tid, uansett hvor maskinen står (CI går i UTC).
  const åpen = iso => isEasterRegistrationOpen(new Date(iso));
  assert.equal(åpen('2026-09-30T23:59:00+02:00'), false, '30. september');
  assert.equal(åpen('2026-10-01T00:01:00+02:00'), true, '1. oktober');
  assert.equal(åpen('2027-03-07T23:59:59+01:00'), true, 'siste sekund av fristdagen 7. mars');
  assert.equal(åpen('2027-03-08T00:00:00+01:00'), false, 'dagen etter fristen');
});
