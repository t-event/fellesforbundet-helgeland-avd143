// Datoregler for hyttebooking. Kalenderen og skjemaet er to veier inn til samme
// valg og MÅ bruke samme regler — se «Sperret i kalenderen, åpen i skjemaet» i
// ERFARINGER.md. Datoer er ISO-strenger (ÅÅÅÅ-MM-DD), som kan sammenlignes direkte.

import { getEasterDatesRange, isoDate as isoDato } from './easter.ts';

export { isoDato };

// new Date('2027-01-10') tolkes som UTC og kan bli dagen før. Denne er lokal tid.
export function lesDato(iso: string): Date {
  const [ar, maned, dag] = iso.split('-').map(Number);
  return new Date(ar, maned - 1, dag);
}

/** Dagens dato hos den besøkende. toISOString() ville gitt gårsdagen like etter midnatt. */
export const iDag = () => isoDato(new Date());

export function nesteDag(iso: string): string {
  const d = lesDato(iso);
  d.setDate(d.getDate() + 1);
  return isoDato(d);
}

/** Påskedager (dato → år). De fordeles ved loddtrekning og leies ikke ut. */
export const PASKEDAGER = getEasterDatesRange(new Date().getFullYear(), new Date().getFullYear() + 12);

/** Er en av datoene i [fra, til] med i lista? Begge endene teller med. */
export function treffer(fra: string, til: string, datoer: Iterable<string>): boolean {
  for (const d of datoer) if (d >= fra && d <= til) return true;
  return false;
}

export interface Ledighet {
  opptatt: Set<string>;
  /** false når lista ikke lot seg hente. Da vet vi ikke hva som er ledig. */
  kjent: boolean;
}

async function hent(): Promise<Ledighet> {
  try {
    const base = import.meta.env.BASE_URL.replace(/\/$/, '');
    const svar = await fetch(`${base}/availability.json`);
    const data = await svar.json();
    if (svar.ok && Array.isArray(data.bookedDates)) return { opptatt: new Set(data.bookedDates), kjent: true };
  } catch { /* faller gjennom til «ukjent» */ }
  return { opptatt: new Set(), kjent: false };
}

let henting: Promise<Ledighet> | undefined;
/** Hentes én gang per sidevisning og deles av kalenderen og skjemaet. */
export const hentLedighet = () => (henting ??= hent());
