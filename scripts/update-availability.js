// Kjøres av GitHub Actions for å hente Outlook-kalender (.ics)
// og skrive public/availability.json til repoet.
// Krever: CALENDAR_ICS_URL som GitHub Actions-secret.
//
// Avslutter med feil UTEN å skrive hvis svaret ikke er en kalender, eller hvis
// alle bookingene plutselig er borte (se scripts/ics.mjs). Da beholder sida
// forrige gode datoer, og workflowen åpner en varselsak. Stemmer det at kalenderen
// er tom, kjør jobben manuelt med valget «godta_tom» (GODTA_TOM_KALENDER=true).

import https from 'https';
import http from 'http';
import { writeFileSync, readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { erKalender, opptatteDatoer, mistenkeligTom } from './ics.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));

const ICS_URL = process.env.CALENDAR_ICS_URL;
if (!ICS_URL) {
  console.error('FEIL: CALENDAR_ICS_URL er ikke satt som environment-variabel.');
  process.exit(1);
}

const MAKS_REDIRECTS = 5;

const HENT_TIMEOUT_MS = 15000;

function fetch(url, redirectsIgjen = MAKS_REDIRECTS) {
  return new Promise((resolve, reject) => {
    const lib = url.startsWith('https') ? https : http;
    const req = lib.get(url, { headers: { 'User-Agent': 'FFH-Availability-Bot/1.0' } }, (res) => {
      // Følg redirect — men med et tak, så en redirect-loop ikke kjører i det uendelige.
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume(); // tøm responsen så socketen kan gjenbrukes
        if (redirectsIgjen <= 0) {
          return reject(new Error('For mange redirects (mulig loop)'));
        }
        // Location kan være relativ — løs den mot gjeldende URL.
        const neste = new URL(res.headers.location, url).toString();
        return fetch(neste, redirectsIgjen - 1).then(resolve).catch(reject);
      }
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error(`HTTP ${res.statusCode}`));
      }
      let data = '';
      res.setEncoding('utf8');
      res.on('data', chunk => (data += chunk));
      res.on('end', () => resolve(data));
      res.on('error', reject);
    });
    req.on('error', reject);
    // Timeout så en treg/hengende kilde ikke holder jobben til Actions' 6-timersgrense.
    // 'timeout'-eventet avbryter ikke forespørselen av seg selv — vi må destroye den.
    req.setTimeout(HENT_TIMEOUT_MS, () => {
      req.destroy(new Error(`Tidsavbrudd etter ${HENT_TIMEOUT_MS} ms`));
    });
  });
}

async function main() {
  console.log('Henter ICS-kalender…');
  let icsText;
  try {
    icsText = await fetch(ICS_URL);
  } catch (e) {
    console.error('Feil ved henting av kalender:', e.message);
    process.exit(1);
  }

  if (!erKalender(icsText)) {
    console.error('FEIL: Svaret er ikke en kalender (mangler BEGIN/END:VCALENDAR). Skriver IKKE — beholder forrige datoer.');
    process.exit(1);
  }

  const { datoer, antallHendelser, hoppetOver, gjentakende } = opptatteDatoer(icsText);
  // Bare antall, aldri titler — loggen er åpen for alle.
  console.log(`Fant ${antallHendelser} hendelse(r) i kalenderen, ${hoppetOver} uten tittelen «Opptatt».`);
  if (gjentakende) {
    console.log(`::warning::${gjentakende} «Opptatt»-hendelse(r) er satt til å gjenta seg. Bare første gang vises på sida — legg inn hver periode for seg.`);
  }

  const outputPath = join(__dirname, '..', 'public', 'availability.json');
  let forrige = null; // null = fila mangler eller er ugyldig
  try {
    const { bookedDates } = JSON.parse(readFileSync(outputPath, 'utf8'));
    if (Array.isArray(bookedDates)) forrige = bookedDates;
  } catch { /* skrives på nytt under */ }

  const iDag = new Date().toISOString().split('T')[0];
  if (mistenkeligTom(forrige ?? [], datoer, iDag) && process.env.GODTA_TOM_KALENDER !== 'true') {
    console.error('FEIL: Alle kommende bookinger er borte fra kalenderen. Skriver IKKE — beholder forrige datoer.');
    console.error('Stemmer det at hytta er helt ledig, kjør jobben manuelt med «godta_tom».');
    process.exit(1);
  }

  // Passerte måneder brukes ikke på sida, så de publiseres heller ikke. Grensen
  // går ved månedsskiftet, så det blir høyst én ekstra commit i måneden.
  const sortedDates = datoer.filter(d => d >= iDag.slice(0, 7));

  // Skriv kun på nytt når de opptatte datoene faktisk har endret seg — ikke bare
  // fordi tidsstempelet endrer seg. Da slipper vi en commit + Pages-deploy hver time.
  // Ved tvil (fil mangler/ugyldig, eller lesefeil) skriver vi alltid, slik at
  // synkingen aldri stopper.
  const uendret = forrige?.length === sortedDates.length
    && forrige.every((d, i) => d === sortedDates[i]);

  if (uendret) {
    console.log(`✓ Ingen endring i opptatte datoer (${sortedDates.length}) — hopper over skriving (ingen deploy).`);
    return;
  }

  const output = {
    lastUpdated: new Date().toISOString(),
    bookedDates: sortedDates,
  };
  writeFileSync(outputPath, JSON.stringify(output, null, 2) + '\n', 'utf8');
  console.log(`✓ Oppdatert ${sortedDates.length} opptatte dato(er) → ${outputPath}`);
}

main().catch(e => {
  console.error('Uventet feil:', e);
  process.exit(1);
});
