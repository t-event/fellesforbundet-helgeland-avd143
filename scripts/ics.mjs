// Leser Outlook-kalenderen (.ics) og avgjør om svaret er til å stole på.
//
// Ligger for seg selv, uten nettverk og filskriving, slik at reglene kan testes
// (tests/kalender.test.mjs). Selve jobben er scripts/update-availability.js.

/** Antall framtidige opptatte datoer som ikke kan forsvinne på én gang ubemerket. */
export const MANGE_DATOER = 10;

/**
 * Er svaret en hel kalender? Outlook kan svare HTTP 200 med en innloggings- eller
 * feilside. Uten denne sjekken ville det blitt tolket som «ingen bookinger».
 */
export function erKalender(tekst) {
  const t = tekst.trim(); // trim() tar også en eventuell BOM
  return /^BEGIN:VCALENDAR/i.test(t) && /END:VCALENDAR/i.test(t);
}

// ICS-dato (YYYYMMDD…) til ISO (YYYY-MM-DD)
function tilIso(str) {
  const m = str.match(/(\d{4})(\d{2})(\d{2})/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

// Alle datoer fra og med start til (ikke med) slutt
function datoerMellom(startISO, sluttISO) {
  const datoer = [];
  const dag = new Date(startISO + 'T00:00:00Z');
  const slutt = new Date(sluttISO + 'T00:00:00Z');
  while (dag < slutt) {
    datoer.push(dag.toISOString().split('T')[0]);
    dag.setUTCDate(dag.getUTCDate() + 1);
  }
  return datoer;
}

/**
 * Opptatte datoer i kalenderen, sortert. Bare hendelser der tittelen starter
 * med «Opptatt» teller («Opptatt – Hansen» også). Andre titler («Påske»,
 * «Vedlikehold») hoppes over med vilje.
 *
 * Gjentakende hendelser (RRULE) støttes ikke: bare første forekomst blir med.
 * De telles, slik at jobben kan si fra.
 */
export function opptatteDatoer(icsTekst) {
  const datoer = new Set();
  const hendelser = icsTekst.split(/BEGIN:VEVENT/i).slice(1);
  let hoppetOver = 0;
  let gjentakende = 0;

  for (const blokk of hendelser) {
    const tittel = blokk.match(/SUMMARY[^:\r\n]*:([^\r\n]+)/i)?.[1]
      .replace(/\\n/g, '').replace(/\\,/g, ',').trim() ?? '';
    const start = tilIso(blokk.match(/DTSTART[^:\r\n]*:([^\r\n]+)/i)?.[1] ?? '');
    if (!/^opptatt\b/i.test(tittel) || !start) { hoppetOver++; continue; }
    if (/^RRULE/im.test(blokk)) gjentakende++;

    // DTEND er eksklusiv for heldagshendelser. Mangler den, gjelder startdagen.
    const slutt = tilIso(blokk.match(/DTEND[^:\r\n]*:([^\r\n]+)/i)?.[1] ?? '');
    if (slutt && slutt > start) datoerMellom(start, slutt).forEach(d => datoer.add(d));
    else datoer.add(start);
  }

  return { datoer: [...datoer].sort(), antallHendelser: hendelser.length, hoppetOver, gjentakende };
}

/**
 * Ser det ut som om bookingene er blitt borte ved en feil?
 *
 * En vanlig avbestilling skal slippe gjennom: gamle bookinger blir liggende i
 * Outlook, så kalenderen er normalt aldri helt tom for «Opptatt». Er den det,
 * eller forsvinner mange framtidige datoer på én gang, bør et menneske se på det.
 *
 * @param forrige  datoene i dagens availability.json
 * @param nye      alle opptatte datoer i kalenderen, også gamle
 * @param iDag     YYYY-MM-DD
 */
export function mistenkeligTom(forrige, nye, iDag) {
  const framtidige = liste => liste.filter(d => d >= iDag).length;
  const før = framtidige(forrige);
  if (før === 0 || framtidige(nye) > 0) return false;
  return nye.length === 0 || før >= MANGE_DATOER;
}
