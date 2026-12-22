// Felles innsending for de fire skjemaene (booking, påske, kontakt, hjelp).
// Feltene og markupen står i hver komponent. Her ligger det som må virke likt
// overalt: feilvisning, fokus, captcha, låsing av knappen og kallet til Web3Forms.
//
//   import { kobleSkjema, gyldigEpost } from '../utils/skjema.ts';
//
//   const { feil } = kobleSkjema(form, {
//     feilboks:    'k-feil',         // id på .alert-error med ett <p>
//     kvittering:  'k-suksess',      // id på .alert-green (utelates med `ferdig`)
//     captchaFeil: 'hkerr-captcha',  // id på .field-error ved captchaen
//     valider(feil) {                // kalles ved innsending
//       if (!navn.value.trim()) feil(navn, 'hkerr-navn', oversett('Oppgi navn.', 'Enter your name.'));
//       if (!gyldigEpost(epost)) feil(epost, 'hkerr-epost', oversett('…', '…'));
//     },
//     innhold: () => ({ subject: '…', from_name: '…', email: '…', message: '…' }),
//   });
//
// • feil(felt, feilId, tekst) viser teksten i #feilId og knytter den til feltet.
//   `felt` kan være en liste (f.eks. to avkrysningsbokser) eller null. Tom tekst
//   fjerner feilen. Feilen fjernes også av seg selv når feltet endres.
// • innhold() skal IKKE ha med access_key, captcha-kode eller botcheck.
// • ferdig() kjøres ved suksess i stedet for å vise kvitteringa (booking går til /takk).
// • Markup som trengs: `novalidate` på skjemaet, én submit-knapp (en .spinner inni
//   vises under sending), .h-captcha, og feilboksen RETT OVER knappen. role,
//   tabindex og aria-* settes herfra.
// • Knappen bør være `disabled` i HTML-en. Den åpnes herfra. Kjører ikke skriptet,
//   ville nettleseren ellers lagt navn og melding i adressen uten å sende noe.

import { KONTAKT } from '../config.ts';
import { oversett, paSprakendring } from '../i18n/klient.ts';

type Felt = HTMLElement | null;
export type MeldFeil = (felt: Felt | Felt[], feilId: string, tekst: string) => void;

interface SkjemaValg {
  feilboks: string;
  kvittering?: string;
  captchaFeil: string;
  valider: (feil: MeldFeil) => void;
  innhold: () => Record<string, string>;
  ferdig?: () => void;
}

const SVARFRIST_MS = 20_000;
// Så lenge etter første berøring regner vi med at captchaen fortsatt lastes.
const CAPTCHA_FRIST_MS = 10_000;

// Skriptfeil bobler ikke, derfor `true` (capture). Fanger annonseblokkering med
// en gang, så folk slipper å vente på fristen over.
let captchaBlokkert = false;
window.addEventListener('error', e => {
  if (e.target instanceof HTMLScriptElement && /hcaptcha/.test(e.target.src)) captchaBlokkert = true;
}, true);

/** Nettleserens egen kontroll godtar «ola@epost», så vi krever også et punktum. */
export function gyldigEpost(felt: HTMLInputElement): boolean {
  return felt.checkValidity() && /@.+\.[^.\s]{2,}$/.test(felt.value.trim());
}

function gaTil(el: HTMLElement) {
  el.focus({ preventScroll: true });
  // Safari avbryter myk rulling (scroll-behavior i global.css) rett etter focus(),
  // og da ble feltet stående utenfor skjermen.
  el.scrollIntoView({ block: 'center', behavior: 'instant' });
}

function merk(felt: HTMLElement, feilId: string, harFeil: boolean) {
  felt.classList.toggle('error', harFeil);
  // Behold andre id-er, f.eks. en hjelpetekst.
  const ider = new Set((felt.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean));
  if (harFeil) {
    felt.setAttribute('aria-invalid', 'true');
    ider.add(feilId);
  } else {
    felt.removeAttribute('aria-invalid');
    ider.delete(feilId);
  }
  if (ider.size) felt.setAttribute('aria-describedby', [...ider].join(' '));
  else felt.removeAttribute('aria-describedby');
}

function lenke(href: string, tekst: string) {
  const a = document.createElement('a');
  a.href = href;
  a.textContent = tekst;
  // E-postadressen er bredere enn boksen på små telefoner og må kunne brytes.
  a.style.cssText = `text-decoration:underline; ${href.startsWith('tel:') ? 'white-space:nowrap' : 'overflow-wrap:anywhere'};`;
  return a;
}

export function kobleSkjema(skjema: HTMLFormElement, valg: SkjemaValg): { feil: MeldFeil } {
  const feilboks   = document.getElementById(valg.feilboks)!;
  const kvittering = valg.kvittering ? document.getElementById(valg.kvittering) : null;
  const knapp      = skjema.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const spinner    = knapp.querySelector<HTMLElement>('.spinner');

  feilboks.setAttribute('role', 'alert');
  feilboks.tabIndex = -1;
  if (kvittering) {
    kvittering.setAttribute('role', 'status');
    kvittering.tabIndex = -1;
  }

  // ── Feil ved feltene ──────────────────────────────────────────────
  const aktive = new Map<string, HTMLElement[]>(); // feil-id → feltene den gjelder

  const feil: MeldFeil = (felt, feilId, tekst) => {
    const tekstEl = document.getElementById(feilId);
    if (!tekstEl) return;
    aktive.get(feilId)?.forEach(f => merk(f, feilId, false));
    aktive.delete(feilId);
    tekstEl.textContent = tekst;
    tekstEl.style.display = tekst ? '' : 'none';
    if (!tekst) return;
    const felter = [felt].flat().filter((f): f is HTMLElement => f !== null);
    felter.forEach(f => merk(f, feilId, true));
    aktive.set(feilId, felter);
  };

  function nullstill() {
    for (const id of [...aktive.keys()]) feil(null, id, '');
    feilboks.style.display = 'none';
  }

  function gaTilForsteFeil() {
    // Captchaen har ikke noe felt vi kan fokusere, så der brukes selve feilteksten.
    const mal = [...aktive].map(([id, felter]) => {
      if (felter[0]) return felter[0];
      const el = document.getElementById(id)!;
      el.tabIndex = -1;
      return el;
    });
    mal.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    gaTil(mal[0]);
  }

  // ── Feil for hele skjemaet ────────────────────────────────────────
  function visSkjemafeil(tekst: string) {
    feilboks.style.display = 'flex';
    feilboks.querySelector('p')!.replaceChildren(
      tekst, document.createElement('br'),
      lenke(`tel:+47${KONTAKT.telefon}`, KONTAKT.telefonFormatert), ' · ',
      lenke(`mailto:${KONTAKT.epost}`, KONTAKT.epost),
    );
    gaTil(feilboks);
  }

  function las(sender: boolean) {
    knapp.disabled = sender;
    if (spinner) spinner.style.display = sender ? '' : 'none';
  }

  // ── Captcha ───────────────────────────────────────────────────────
  // Widgeten lastes først når skjemaet tas i bruk, og kan derfor mangle en stund.
  let berort = 0;
  skjema.addEventListener('focusin', () => { berort ||= performance.now(); });

  const captchaSvar = () =>
    skjema.querySelector<HTMLTextAreaElement>('[name="h-captcha-response"]');

  // En kode kan bare brukes én gang. Uten id nullstilles bare den første widgeten
  // på sida, og /umbukta har to.
  function nullstillCaptcha() {
    const id = skjema.querySelector<HTMLElement>('[data-hcaptcha-widget-id]')?.dataset.hcaptchaWidgetId;
    const api = (window as typeof window & { hcaptcha?: { reset(id: string): void } }).hcaptcha;
    if (id) try { api?.reset(id); } catch { /* widgeten er borte */ }
  }

  // ── Innsending ────────────────────────────────────────────────────
  skjema.addEventListener('submit', async e => {
    e.preventDefault();
    if (knapp.disabled) return;
    berort ||= performance.now();
    nullstill();

    valg.valider(feil);
    const svar = captchaSvar();
    if (svar && !svar.value) feil(null, valg.captchaFeil, oversett('Fullfør captcha-en.', 'Please complete the captcha.'));
    if (aktive.size) { gaTilForsteFeil(); return; }

    if (!svar && skjema.querySelector('.h-captcha')) {
      const lasterEnna = !captchaBlokkert && performance.now() - berort < CAPTCHA_FRIST_MS;
      visSkjemafeil(lasterEnna
        ? oversett('Spamvernet er ikke ferdig lastet ennå. Vent litt og prøv igjen.',
                   'The spam protection has not finished loading. Wait a moment and try again.')
        : oversett('Spamvernet ble ikke lastet. Slå av annonseblokkering og last sida på nytt, eller kontakt oss.',
                   'The spam protection did not load. Turn off your ad blocker and reload the page, or contact us.'));
      return;
    }

    const data: Record<string, string> = {
      access_key: import.meta.env.PUBLIC_WEB3FORMS_KEY ?? '',
      ...valg.innhold(),
      'h-captcha-response': svar?.value ?? '',
    };
    // Skjult felt som bare roboter fyller ut. Web3Forms forkaster da innsendingen.
    const felle = skjema.querySelector<HTMLInputElement>('[name="botcheck"]')?.value;
    if (felle) data.botcheck = felle;

    las(true);
    // AbortSignal.timeout() finnes ikke i Safari før 16.
    const avbryt = new AbortController();
    const klokke = setTimeout(() => avbryt.abort(), SVARFRIST_MS);
    try {
      const resp = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(data),
        signal: avbryt.signal,
      });
      const resultat = await resp.json();
      if (!resultat.success) throw new Error(resultat.message);
    } catch {
      las(false);
      nullstillCaptcha();
      visSkjemafeil(avbryt.signal.aborted
        ? oversett('Vi fikk ikke svar i tide. Det du sendte kan ha kommet fram, så kontakt oss før du sender på nytt.',
                   'We did not get a reply in time. What you sent may have arrived, so contact us before sending again.')
        : oversett('Det oppstod en feil. Prøv igjen eller kontakt avdelingen direkte.',
                   'Something went wrong. Please try again or contact the office directly.'));
      return;
    } finally {
      clearTimeout(klokke);
    }

    if (valg.ferdig) { valg.ferdig(); return; }
    skjema.style.display = 'none';
    if (kvittering) {
      kvittering.style.display = 'flex';
      gaTil(kvittering);
    }
  });

  skjema.addEventListener('input', e => {
    for (const [id, felter] of [...aktive]) {
      if (felter.includes(e.target as HTMLElement)) feil(null, id, '');
    }
  });

  // Feiltekstene er skrevet på det gamle språket. De tømmes i stedet for å
  // valideres på nytt, ellers kunne felt som ikke er forsøkt sendt få feil.
  paSprakendring(nullstill);

  // «Tilbake» kan hente sida fra minnet slik den var da den ble forlatt, altså
  // med låst knapp og brukt captcha-kode.
  window.addEventListener('pageshow', e => {
    if (!e.persisted) return;
    las(false);
    nullstillCaptcha();
  });

  las(false);
  return { feil };
}
