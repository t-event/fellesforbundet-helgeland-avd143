// ── Manuell overstyring ──────────────────────────────────────────────
// Sett til `true` for å TVINGE påske-/loddtrekningsseksjonen (med skjema)
// synlig for ALLE besøkende, uavhengig av dato. Nyttig for å la styret se
// hvordan seksjonen ser ut. La stå `false` for normal, fullautomatisk
// visning (synlig fra 1. okt. → etter 2. påskedag, skjema fram til fristen).
// Merk: `?paske=test` i URL-en gjør det samme, men kun for den med lenken.
export const PASKE_MANUELL_VISNING = false;

// Beregner påskedato for et gitt år.
// Algoritme: Meeus/Jones/Butcher — fungerer for alle år 1900–2099.
export function easterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 1-indexed
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

// Legger til dager til en dato
function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

// ISO-dato-streng (YYYY-MM-DD) uten tidssone-forskyving
export function isoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// Dagens dato i Norge (YYYY-MM-DD). Fristen er norsk tid, også for den som er i
// utlandet eller har feil tidssone på maskinen. Svensk format er ISO-format.
function norskDato(naa: Date): string {
  return naa.toLocaleDateString('sv-SE', { timeZone: 'Europe/Oslo' });
}

export interface EasterPeriods {
  year: number;
  easterSundayDate: Date;
  // P1: fredag i palmehelga → onsdag i stille uke (ekskl. onsdag, dvs. til 12:00)
  p1Start: Date; // Påskedag − 9 (fredag i palmehelga)
  p1End: Date;   // Påskedag − 4 (onsdag i stille uke, utsjekk 12:00)
  // P2: onsdag i stille uke (fra 16:00) → 2. påskedag
  p2Start: Date; // Påskedag − 4 (onsdag i stille uke, innsjekk 16:00)
  p2End: Date;   // Påskedag + 1 (2. påskedag)
  // Alle datoer som skal vises som «loddtrekning» i kalenderen (P1 + P2)
  allDates: string[];
  // Tre uker før påske = siste dag man kan melde seg på (til kl. 23:59:59 norsk tid)
  registrationDeadline: Date;
  // Påmeldingsstart = 1. oktober året før
  registrationStart: Date;
}

export function getEasterPeriods(year: number): EasterPeriods {
  const easter = easterSunday(year);
  const p1Start = addDays(easter, -9);
  const p1End   = addDays(easter, -4);
  const p2Start = addDays(easter, -4);
  const p2End   = addDays(easter, 1);

  // Alle dager fra P1-start t.o.m. P2-slutt
  const allDates: string[] = [];
  const current = new Date(p1Start);
  while (current <= p2End) {
    allDates.push(isoDate(current));
    current.setDate(current.getDate() + 1);
  }

  return {
    year,
    easterSundayDate: easter,
    p1Start,
    p1End,
    p2Start,
    p2End,
    allDates,
    registrationDeadline: addDays(easter, -21),
    registrationStart: new Date(year - 1, 9, 1), // 1. oktober året før
  };
}

// Alle påske-/loddtrekningsdatoer for et spenn av år → Map(dato → år).
// Brukes til å markere gule dager i kalenderen for ALLE år framover, og til å
// vite hvilket år en klikket dato hører til (for riktig åpnings-melding).
export function getEasterDatesRange(fromYear: number, toYear: number): Map<string, number> {
  const m = new Map<string, number>();
  for (let y = fromYear; y <= toYear; y++) {
    for (const iso of getEasterPeriods(y).allDates) m.set(iso, y);
  }
  return m;
}

// Returnerer påskeperiodene som er relevante å vise nå (inneværende eller neste år).
// Prioriterer neste år hvis vi er etter påske i inneværende år.
export function getRelevantEaster(now: Date = new Date()): EasterPeriods {
  const idag = norskDato(now);
  const year = Number(idag.slice(0, 4));
  const thisYear = getEasterPeriods(year);
  // Hvis vi er etter 2. påskedag, bruk neste år
  if (idag > isoDate(thisYear.p2End)) {
    return getEasterPeriods(year + 1);
  }
  return thisYear;
}

// Er vi i registreringsvinduet? (Fra 1. okt. til og med fristdagen.) Hele datoer
// sammenlignes, så skjemaet er åpent ut den datoen som vises på sida.
export function isEasterRegistrationOpen(now: Date = new Date()): boolean {
  const ep = getRelevantEaster(now);
  const idag = norskDato(now);
  return idag >= isoDate(ep.registrationStart) && idag <= isoDate(ep.registrationDeadline);
}

// Er loddtrekning-seksjonen synlig? (Mellom 1. okt. og etter 2. påskedag)
export function isEasterSectionVisible(now: Date = new Date()): boolean {
  const ep = getRelevantEaster(now);
  return norskDato(now) >= isoDate(ep.registrationStart);
}

// Formater dato til norsk kort format: «27. mars»
export function formatNorsk(d: Date): string {
  return d.toLocaleDateString('nb-NO', { day: 'numeric', month: 'long' });
}
