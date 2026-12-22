// Reglene for hva Outlook-kalenderen får lov til å gjøre med ledige datoer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { erKalender, opptatteDatoer, mistenkeligTom } from '../scripts/ics.mjs';

const kalender = (...hendelser) => ['BEGIN:VCALENDAR', 'VERSION:2.0',
  ...hendelser.flatMap(h => ['BEGIN:VEVENT', ...h, 'END:VEVENT']), 'END:VCALENDAR', ''].join('\r\n');
const hendelse = (tittel, start, slutt, ...mer) => [
  `SUMMARY:${tittel}`, `DTSTART;VALUE=DATE:${start}`, ...(slutt ? [`DTEND;VALUE=DATE:${slutt}`] : []), ...mer];

test('innloggingsside, tomt svar og avkuttet svar er ikke en kalender', () => {
  assert.equal(erKalender('<html>Sign in to Outlook</html>'), false);
  assert.equal(erKalender(''), false);
  assert.equal(erKalender('BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\n'), false);
  assert.equal(erKalender(kalender()), true);
  assert.equal(erKalender('\ufeff' + kalender()), true); // BOM først
});

test('flerdagers booking: sluttdagen er ikke med, og månedsskifte går bra', () => {
  const { datoer } = opptatteDatoer(kalender(hendelse('Opptatt', '20270227', '20270302')));
  assert.deepEqual(datoer, ['2027-02-27', '2027-02-28', '2027-03-01']);
});

test('booking uten sluttdato gjelder én dag', () => {
  assert.deepEqual(opptatteDatoer(kalender(hendelse('opptatt ', '20270110'))).datoer, ['2027-01-10']);
});

test('«Opptatt – navn» teller, andre titler gjør ikke', () => {
  const { datoer, hoppetOver } = opptatteDatoer(kalender(
    hendelse('Opptatt - Hansen', '20270110', '20270111'),
    hendelse('Vedlikehold', '20270201', '20270202'),
    hendelse('Ledig', '20270301', '20270302'),
  ));
  assert.deepEqual(datoer, ['2027-01-10']);
  assert.equal(hoppetOver, 2);
});

test('gjentakende booking gir første gang og telles, så jobben kan si fra', () => {
  const { datoer, gjentakende } = opptatteDatoer(kalender(
    hendelse('Opptatt', '20270110', '20270111', 'RRULE:FREQ=WEEKLY;COUNT=5')));
  assert.deepEqual(datoer, ['2027-01-10']);
  assert.equal(gjentakende, 1);
});

test('sperren slår inn når bookingene forsvinner, men ikke ved vanlig avbestilling', () => {
  const iDag = '2027-01-01';
  const mange = Array.from({ length: 12 }, (_, i) => `2027-02-${String(i + 1).padStart(2, '0')}`);
  assert.equal(mistenkeligTom(['2027-01-10'], [], iDag), true, 'kalenderen er helt tom');
  assert.equal(mistenkeligTom(mange, ['2026-06-01'], iDag), true, 'mange datoer borte på én gang');
  assert.equal(mistenkeligTom(['2027-01-10'], ['2026-06-01'], iDag), false, 'siste booking avbestilt');
  assert.equal(mistenkeligTom(mange, ['2027-02-01'], iDag), false, 'noen bookinger igjen');
  assert.equal(mistenkeligTom(['2026-12-20'], [], iDag), false, 'bare gamle datoer fra før');
});
