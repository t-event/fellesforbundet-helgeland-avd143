// Samtykke til innebygd innhold, ett valg per tjeneste. Kartknappen gir bare
// samtykke til kart og Facebook-knappen bare til Facebook; «Godta alle» i
// banneret gir begge. Lagres med dato, så vi spør på nytt etter ett år.

export type Tjeneste = 'kart' | 'facebook';
type Valg = Record<Tjeneste, boolean>;

const NOKKEL = 'samtykke';
const HENDELSE = 'samtykke-endret';
const ETT_AAR = 365 * 24 * 60 * 60 * 1000;

function skriv(valg: Valg): void {
  try {
    localStorage.setItem(NOKKEL, JSON.stringify({ ...valg, dato: new Date().toISOString().slice(0, 10) }));
  } catch { /* privat vindu — valget gjelder da bare denne sidevisningen */ }
}

function les(): Valg | null {
  try {
    const raa = localStorage.getItem(NOKKEL);
    // Eldre format. «alle» telles ikke med: teksten nevnte bare Facebook, så
    // det var ikke et ja til Google Maps. Et nei er fortsatt et nei.
    // Det får dagens dato, så vi spør på nytt etter ett år også der.
    if (raa === 'nodvendig') {
      const nei: Valg = { kart: false, facebook: false };
      skriv(nei);
      return nei;
    }
    const lagret = JSON.parse(raa ?? 'null');
    if (!lagret?.dato || Date.now() - Date.parse(lagret.dato) > ETT_AAR) return null;
    return { kart: lagret.kart === true, facebook: lagret.facebook === true };
  } catch {
    return null; // ingenting lagret, gammelt format eller privat vindu
  }
}

export const harSvart = (): boolean => les() !== null;

export function lagreSamtykke(valg: Partial<Valg>): void {
  const nytt: Valg = { kart: false, facebook: false, ...les(), ...valg };
  skriv(nytt);
  document.dispatchEvent(new CustomEvent<Valg>(HENDELSE, { detail: nytt }));
}

/** Kjøres når noen svarer på eller endrer samtykket. */
export function paSamtykke(callback: (valg: Valg) => void): void {
  document.addEventListener(HENDELSE, e => callback((e as CustomEvent<Valg>).detail));
}

/** Viser innhold når tjenesten er godtatt, og skjuler det når samtykket trekkes. */
export function folgSamtykke(tjeneste: Tjeneste, vis: () => void, skjul: () => void): void {
  if (les()?.[tjeneste]) vis();
  paSamtykke(valg => (valg[tjeneste] ? vis() : skjul()));
}
