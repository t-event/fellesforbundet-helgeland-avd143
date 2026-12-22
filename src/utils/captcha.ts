// Laster hCaptcha først når noen begynner å bruke et skjema. Widgeten er på
// over 1 MB og setter en informasjonskapsel, så den som bare skal lese sida
// eller finne et telefonnummer, skal slippe den.
//
// Språk (data-hl) og størrelse (data-size) MÅ stå på elementet før skriptet
// hentes. hCaptcha tegner widgeten så snart det er lastet, og leser dem da.

import { AKTIVE_SPRAK } from '../i18n/sprak';
import { aktivtSprak } from '../i18n/klient';

// Web3Forms sin felles sitekey for gratiskontoer (docs.web3forms.com, hCaptcha).
// Den er offentlig. Bytter Web3Forms den ut, må den endres her.
const SITEKEY = '50b2fe65-b00b-4b9e-ad62-3ba471098be2';

const captchaer = document.querySelectorAll<HTMLElement>('.h-captcha');
let lastetSprak: string | null = null;
let skjemaRort = false;

// Nettleseren kan fylle ut feltene igjen ved «Tilbake» uten å melde fra om det.
function harInnhold(): boolean {
  return [...captchaer].some(el => [...(el.closest('form')?.elements ?? [])].some(f =>
    f instanceof HTMLTextAreaElement ? f.name !== 'h-captcha-response' && f.name !== 'g-recaptcha-response' && f.value !== f.defaultValue
    : f instanceof HTMLInputElement && f.type !== 'hidden'
      && (f.value !== f.defaultValue || f.checked !== f.defaultChecked)));
}

function settStorrelse() {
  captchaer.forEach(el => {
    // Vanlig hCaptcha er 302 px bred og stikker ut av smale skjemaer (f.eks.
    // påske-skjemaet på mobil). Da brukes den kompakte varianten.
    if (el.clientWidth && el.clientWidth < 302) el.dataset.size = 'compact';
    else delete el.dataset.size;
  });
}

function lastCaptcha() {
  if (lastetSprak) return;
  lastetSprak = aktivtSprak();
  const hl = AKTIVE_SPRAK.find(s => s.kode === lastetSprak)?.htmlLang ?? 'no';
  settStorrelse();
  captchaer.forEach(el => {
    el.dataset.sitekey = SITEKEY;
    el.dataset.hl = hl;
  });
  const skript = document.createElement('script');
  skript.src = 'https://js.hcaptcha.com/1/api.js?recaptchacompat=off';
  skript.async = true;
  // Feilet nettet, prøver vi igjen neste gang noen rører skjemaet.
  skript.onerror = () => { skript.remove(); lastetSprak = null; };
  document.body.appendChild(skript);
}

if (captchaer.length) {
  // Settes også nå, så det holdes av riktig høyde til widgeten (se Layout).
  settStorrelse();
  captchaer.forEach(el => {
    const skjema = el.closest('form');
    skjema?.addEventListener('focusin', lastCaptcha);
    skjema?.addEventListener('pointerdown', lastCaptcha); // Safari fokuserer ikke knapper ved klikk
    // Kalenderen melder change når den fyller datofeltene, så det valget teller også.
    skjema?.addEventListener('input', () => { skjemaRort = true; });
    skjema?.addEventListener('change', () => { skjemaRort = true; });
  });
}

/**
 * hCaptcha kan ikke bytte språk etter at den er tegnet, så da må sida lastes på
 * nytt. Har noen begynt å fylle ut, lar vi være: en captcha på forrige språk er
 * bedre enn å miste alt man har skrevet.
 */
export function maaLastePaaNytt(sprak: string): boolean {
  return lastetSprak !== null && lastetSprak !== sprak && !skjemaRort && !harInnhold();
}
