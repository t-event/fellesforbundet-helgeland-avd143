// Språkbytte i nettleseren: velgeren i toppen, språknotisen og selve teksten.
// Lastes av Layout.astro på alle sider. Se SPRÅK.md for hvordan det henger sammen.

import { translations } from './translations';
import { ordbok, hentOrdbok, AKTIVE_SPRAK, type Sprakkode } from './sprak';
import { aktivtSprak, oversett, locale } from './klient';
import { nokkel } from './nokkel.js';
import { maaLastePaaNytt } from '../utils/captcha';

// WeatherWidget bruker define:vars, blir et klassisk inline-skript og kan
// ikke importere noe. Det når hjelperne her i stedet. Dette skriptet er en
// modul og kjører etter det, så det må tåle at window.ffhI18n ennå ikke finnes — teksten er da norsk
// og tegnes på nytt av «sprakendret» rett etter.
(window as typeof window & { ffhI18n?: unknown }).ffhI18n = {
  oversett,
  locale,
};

// Norsk ligger i HTML-en. Engelsk ligger ved siden av, i data-en. Alle
// andre språk slås opp i en ordbok på den norske teksten — da trenger vi
// ikke ett attributt per språk på hvert eneste element (det ville blitt
// over to tusen). Mangler en tekst i ordboka, faller den tilbake til norsk.
const HTML_LANG: Record<string, string> = Object.fromEntries(
  AKTIVE_SPRAK.map(s => [s.kode, s.htmlLang]),
);
const NAVN: Record<string, string> = Object.fromEntries(
  AKTIVE_SPRAK.map(s => [s.kode, s.navn]),
);

// Original (norsk) innhold, slik at vi alltid kan slå opp og bytte tilbake.
const noHtml = new WeakMap<HTMLElement, string>();
const noPh   = new WeakMap<HTMLInputElement | HTMLTextAreaElement, string>();
const noAttr = new WeakMap<HTMLElement, Record<string, string>>();

function slaOpp(norsk: string, lang: Sprakkode): string {
  if (lang === 'nb') return norsk;
  const treff = ordbok(lang)[nokkel(norsk)];
  return treff && treff.trim() !== '' ? treff : norsk;
}

// Ordboka hentes med fetch, ikke fra JS-bunten. Teksten byttes først når fila
// er lastet, men velgeren viser det nye språket med en gang.
const BASE = document.documentElement.dataset.base ?? '';
let onsketSprak: Sprakkode = 'nb';
function byttSprak(lang: Sprakkode) {
  onsketSprak = lang;
  visValgtSprak(lang);
  // Har noen rukket å velge et annet språk imens, skal ikke en treg ordbok
  // hoppe tilbake til det forrige.
  hentOrdbok(lang, BASE).then(() => { if (onsketSprak === lang) applyLang(lang); });
}

/** Når den besøkende selv velger språk. Bare da lagres det. */
function velgSprak(lang: Sprakkode) {
  try { localStorage.setItem('lang', lang); } catch { /* privat vindu */ }
  // Knappen man trykket på, kan forsvinne. Flytt fokus før den gjør det.
  knapp?.focus({ preventScroll: true });
  document.getElementById('sprak-tilbud')?.remove();
  if (maaLastePaaNytt(lang)) { location.reload(); return; }
  byttSprak(lang);
}

function visValgtSprak(lang: Sprakkode) {
  // Begge varianter av språkvelgeren (flaggrad og nedtrekksmeny).
  document.querySelectorAll<HTMLElement>('.lang button').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.lang === lang);
  });
  document.querySelectorAll<HTMLElement>('.lang-liste button').forEach(btn => {
    if (btn.dataset.lang === lang) btn.setAttribute('aria-current', 'true');
    else btn.removeAttribute('aria-current');
  });
  const navn    = NAVN[lang] ?? 'Norsk';
  const navnEl  = document.getElementById('lang-knapp-navn');
  const flaggEl = document.getElementById('lang-knapp-flagg');
  const flagg   = document.querySelector(`.lang-liste button[data-lang="${lang}"] svg`);
  if (navnEl) navnEl.textContent = navn;
  if (flaggEl && flagg) flaggEl.innerHTML = flagg.outerHTML;
  // Navnet må ligge i aria-label: på mobil er teksten skjult.
  document.getElementById('lang-knapp')
    ?.setAttribute('aria-label', `${navn} – Velg språk / Choose language`);
}

// Er sida allerede norsk, og har vi ikke rørt noen tekst, står alt riktig
// i HTML-en fra før. Da hopper vi over hele tekstpasset — det er over
// hundre innerHTML-skrivinger som ellers ville skjedd på hver sidevisning
// for norske brukere, uten å endre noe.
let harEndretTekst = false;

function applyLang(lang: Sprakkode) {
  const trengerTekstpass = lang !== 'nb' || harEndretTekst;
  if (trengerTekstpass) harEndretTekst = lang !== 'nb';

  const t = translations[lang as 'nb' | 'en'] ?? translations.nb;
  const nb = translations.nb;

  if (trengerTekstpass) {
  // 1) Delte strenger med nøkkel (nav, overskrifter, skjemaetiketter).
  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n') as keyof typeof nb;
    if (!key || !(key in nb)) return;
    el.textContent = lang === 'nb' || lang === 'en' ? t[key] : slaOpp(nb[key], lang);
  });
  document.querySelectorAll<HTMLElement>('[data-i18n-placeholder]').forEach(el => {
    const key = el.getAttribute('data-i18n-placeholder') as keyof typeof nb;
    if (!key || !(key in nb)) return;
    if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
      el.placeholder = lang === 'nb' || lang === 'en' ? t[key] : slaOpp(nb[key], lang);
    }
  });

  // 2) Tekst som står inline i HTML-en. Norsk caches ved første kjøring.
  document.querySelectorAll<HTMLElement>('[data-en]').forEach(el => {
    if (!noHtml.has(el)) noHtml.set(el, el.innerHTML);
    const norsk = noHtml.get(el) ?? '';
    if (lang === 'nb') { el.innerHTML = norsk; return; }

    // Setninger deles opp rundt lenker: «Ring oss på » + <a>tlf</a> +
    // « eller send e-post til » + <a>e-post</a>. Mellomrommet i start og
    // slutt bærer avstanden, men ordboknøkkelen er trimmet — ellers ville
    // innrykk i HTML-en gjort oppslaget avhengig av formatering. Derfor
    // settes ytre mellomrom tilbake fra originalen. Da kan heller ikke en
    // oversetter miste dem ved et uhell.
    const foran = norsk.match(/^\s*/)?.[0] ?? '';
    const bak   = norsk.match(/\s*$/)?.[0] ?? '';
    const ny = lang === 'en' ? (el.getAttribute('data-en') ?? norsk) : slaOpp(norsk, lang);
    el.innerHTML = foran + ny.replace(/^\s+|\s+$/g, '') + bak;
  });
  document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-en-ph]').forEach(el => {
    if (!noPh.has(el)) noPh.set(el, el.placeholder);
    const norsk = noPh.get(el) ?? '';
    el.placeholder = lang === 'nb' ? norsk
      : lang === 'en' ? (el.getAttribute('data-en-ph') ?? norsk)
      : slaOpp(norsk, lang);
  });

  // Attributter som leses opp av skjermlesere eller vises som hjelpetekst.
  // De er ikke tekstnoder, så de fanges ikke av [data-en] over.
  for (const [attr, kilde] of [['aria-label', 'data-en-aria'], ['title', 'data-en-title'], ['alt', 'data-en-alt']] as const) {
    document.querySelectorAll<HTMLElement>(`[${kilde}]`).forEach(el => {
      if (!noAttr.has(el)) noAttr.set(el, {});
      const cache = noAttr.get(el)!;
      if (cache[attr] === undefined) cache[attr] = el.getAttribute(attr) ?? '';
      const norsk = cache[attr];
      el.setAttribute(attr, lang === 'nb' ? norsk
        : lang === 'en' ? (el.getAttribute(kilde) ?? norsk)
        : slaOpp(norsk, lang));
    });
  }

  }

  // Kom ikke ordboka fram, står teksten på norsk. Da må <html lang> også si
  // norsk, ellers leser skjermleseren den opp med feil uttale.
  const harTekst = lang === 'nb' || lang === 'en' || Object.keys(ordbok(lang)).length > 0;
  document.documentElement.lang = harTekst ? (HTML_LANG[lang] ?? 'no') : 'no';

  // Fanetittelen fulgte ikke språkvalget: <html lang="en"> med norsk
  // <title> er det bokmerker og fanen viser. Den norske står fortsatt i
  // HTML-en, så søkemotorer ser den.
  const tNo = document.body.dataset.tittelNo;
  const tEn = document.body.dataset.tittelEn;
  if (tNo) document.title = lang === 'nb' ? tNo : lang === 'en' ? (tEn ?? tNo) : slaOpp(tNo, lang);

  // Notis om at norsk er den offisielle teksten. Vises på alt annet enn
  // norsk, med mindre den besøkende har lukket den i denne fanen.
  const notis = document.getElementById('sprak-notis');
  if (notis) {
    let lukket = false;
    try { lukket = sessionStorage.getItem('sprak-notis-lukket') === '1'; } catch { /* privat vindu */ }
    notis.hidden = lang === 'nb' || lukket;
  }

  // Si fra til skript som tegner opp eget innhold (kalender, værwidget,
  // datoer). De skal IKKE lytte på klikk i språkvelgeren selv — markupen
  // der er ulik med to og med flere språk.
  document.dispatchEvent(new CustomEvent('sprakendret', { detail: lang }));
}

byttSprak(aktivtSprak());

document.querySelectorAll<HTMLElement>('.lang button, .lang-liste button').forEach(btn => {
  btn.addEventListener('click', () => {
    lukkMeny();
    velgSprak((btn.dataset.lang as Sprakkode) || 'nb');
  });
});

// ── Språknotisen ───────────────────────────────────────────────────
document.getElementById('sprak-notis-lukk')?.addEventListener('click', () => {
  const notis = document.getElementById('sprak-notis');
  knapp?.focus({ preventScroll: true });
  if (notis) notis.hidden = true;
  // Bare for denne fanen — notisen kommer igjen ved nytt besøk.
  try { sessionStorage.setItem('sprak-notis-lukket', '1'); } catch { /* privat vindu */ }
});

document.getElementById('sprak-notis-norsk')?.addEventListener('click', () => {
  velgSprak('nb');
});

// Tilbudet om et annet språk vises av et lite skript i Layout.astro.
document.querySelectorAll<HTMLElement>('#sprak-tilbud button').forEach(btn => {
  btn.addEventListener('click', () => velgSprak((btn.dataset.lang as Sprakkode) || 'nb'));
});

// ── Nedtrekksmenyen ────────────────────────────────────────────────
const knapp = document.getElementById('lang-knapp');
const liste = document.getElementById('lang-liste');

function lukkMeny() {
  if (!liste || !knapp) return;
  liste.hidden = true;
  knapp.setAttribute('aria-expanded', 'false');
}

knapp?.addEventListener('click', e => {
  e.stopPropagation();
  if (!liste) return;
  const apen = !liste.hidden;
  liste.hidden = apen;
  knapp.setAttribute('aria-expanded', String(!apen));
  if (!apen) liste.querySelector<HTMLElement>('button[aria-current="true"]')?.focus();
});

document.addEventListener('click', e => {
  if (liste && !liste.hidden && !liste.contains(e.target as Node) && e.target !== knapp) lukkMeny();
});
// Tabber man forbi siste språk, skal ikke lista bli stående åpen over sida.
liste?.addEventListener('focusout', e => {
  const til = e.relatedTarget as Node | null;
  if (til && til !== knapp && !liste.contains(til)) lukkMeny();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && liste && !liste.hidden) { lukkMeny(); knapp?.focus(); }
});
