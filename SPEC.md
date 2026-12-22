# SPEC.md — Bookingnettside for Fellesforbundet Helgeland

> Oppdatert som as-built-dokumentasjon — siden er bygget, live på **ffh143.no** og i drift.

---

## 1. Oversikt

Statisk nettside for Fellesforbundet Helgeland (avd. 143): **avdelingens hjemmeside** og **hyttebooking** for de to hyttene. Ingen database, ingen backend, ingen betalingsløsning på nettsiden. Alt hostes på GitHub Pages i **ett repo / ett Astro-prosjekt**.

**GitHub-repo:** `https://github.com/t-event/fellesforbundet-helgeland-avd143`  
**Domene:** `ffh143.no` — live og offentlig (registrert hos domene.no, navnetjenere hos Cloudflare, kun DNS — trafikk og HTTPS går rett til GitHub Pages). Passord-gaten (Cloudflare Access) ble fjernet 7. sep. 2026.  
**Gammel Pages-URL:** `t-event.github.io/fellesforbundet-helgeland-avd143` (videresender 301 til ffh143.no)  
**Status:** Avdelingens hovedside er **fronten** (rot `/`). Hytteutleia er en seksjon under «Hytteutleie ▾» i menyen (`/hytter`, `/umbukta`, `/turtips`, `/hjelp`). Én felles meny/footer for hele sida (ingen variant-splitt). MERK: gjenstående plassholder = portrettbilder av folk (valgfritt, se [PLACEHOLDERS.md](PLACEHOLDERS.md)). Sida er offentlig og indekseres av Google.

---

## 2. Teknologistack

| Lag | Teknologi | Begrunnelse |
|---|---|---|
| Framework | **Astro 7** (statisk eksport, Node 24 via `.node-version`) | Fleksibel SSG, glimrende for innholdsside med komponenter, støttes av GitHub Pages |
| Styling | **Egen CSS + CSS-variabler** fra designfilen (Tailwind fjernet — ingen utility-klasser i bruk, kun preflight) | Mobil-først, designsystemet følges nøyaktig |
| Skrift | **Inter** (brødtekst) + **Space Grotesk** (overskrifter) — begge **selv-hostet woff2** (`src/fonts/`) | Ingen ekstern Google Fonts (personvern). Space Grotesk = fri erstatning for merkevarefonten Monument Grotesk (som aldri lastet) |
| Ikoner | **Lucide** vendret inn som SVG (`src/icons/`), inlines via `Icon.astro` | Erstatter emoji (rendret ulikt per OS); `currentColor` gir merkefarge. Ingen CDN/dependency |
| Kart | **Google Maps keyless embed** (`?q=…&output=embed`) på Kontakt + Umbukta | Ingen API-nøkkel (ingenting å lekke), presis geokoding |
| Skjema → e-post | **Web3Forms** (gratis, ingen backend) | Stateless POST, autosvar-funksjon, trygg public key |
| Kalender-data | **GitHub Actions → `availability.json`** | CORS-fri henting av .ics, statisk JSON leses av klienten |
| Vær | **MET Norway Locationforecast API** | Gratis, CORS-tillatt, `User-Agent`-krav følges |
| Webkamera | **Statens vegvesen kamera-API** | Oppdateres hvert 5. min i nettleseren |
| Bilder | Lokale filer → **WebP-optimert via Astro** | Fast innlasting, god Lighthouse-score |

---

## 3. Sider og ruter

| Rute | Fil | Innhold |
|---|---|---|
| `/` | `index.astro` | **Avdelingens forside**: hero, medlemsfordeler, om, aktuelt-teaser, styre-teaser, hytte-teaser, kontakt |
| `/bli-medlem` | `bli-medlem.astro` | Medlemsfordeler, kontingent, innmelding |
| `/lonn-tariff` | `lonn-tariff.astro` | Avtaleområder + ressurser |
| `/tillitsvalgte` | `tillitsvalgte.astro` | Styret (Brreg) + ansatte (plassholder) + verktøy |
| `/aktuelt` | `aktuelt.astro` | Facebook-feed (samtykke) + følg-lenker |
| `/kontakt` | `kontakt.astro` | Kontaktinfo + Web3Forms-melding |
| `/hytter` | `hytter.astro` | Hytteoversikt (to hyttekort) — seksjonsforside for «Hytteutleie» |
| `/umbukta` | `umbukta.astro` | Full hytteside (se seksjon 5) |
| `/turtips` | `turtips.astro` | 6 turtips fra Umbukta-området |
| `/hjelp` | `hjelp.astro` | FAQ-accordion + kontaktskjema |
| `/takk` | `takk.astro` | Kvitteringsside etter bookingforespørsel |
| `/om-oss` | `om-oss.astro` | Om avdelingen (forløperen Mo Jern- og Metallarbeiderforening fra 1965; Fellesforbundet Helgeland stiftet 2005), kontakt, lenker |
| `/personvern` | `personvern.astro` | GDPR-personvernerklæring |
| `/cookies` | `cookies.astro` | Informasjonskapsler + samtykke |
| `/404` | `404.astro` | «Side ikke funnet» |

### Hovedside — go-live utført

Avdelingens hovedside er nå **den offentlige fronten** (rot `/`), bygget fra designet `Hovedside design/Fellesforbundet avd 143 - Hovedside.html` (Vue-mockup) i designsystemet (profilhåndbok-CSS + `data-en`-i18n + offisielle FF-illustrasjoner). Hytteutleia er en **seksjon** under «Hytteutleie ▾» i menyen.

- **Én felles meny** (`Header.astro`): Hjem · Medlem ▾ (Bli medlem, Lønn & tariff, Tillitsvalgte, Nyttige lenker) · Aktuelt · Om oss · Kontakt · Hytteutleie ▾ (Begge hyttene, Hytte i Umbukta, Hytte i Øvre Elsvatn ↗, Turtips Umbukta, Hjelp – hytteutleie). Ingen variant-splitt lenger.
- **Én felles footer** (`Footer.astro`): Avdelingen, Hyttene, Kontakt + juridisk bunnlinje.
- Tidligere skjult `/forhandsvisning`-struktur er fjernet (sidene flyttet til rot, `noindex` + sitemap-filter borte).

**Gjenstår (plassholdere/ekstern):** portrettbilder av folk (valgfritt — initial-avatarer brukes ellers, se [PLACEHOLDERS.md](PLACEHOLDERS.md)), lokal kontingentsats — **avklart**: 1,5 % + 0,1 % lokalt = 1,6 %. Domenet `ffh143.no` er live og offentlig (Cloudflare DNS → GitHub Pages).

---

## 4. De tre integrasjonene

### Integrasjon 1 — Outlook-kalender → availability.json

**Fil:** `.github/workflows/update-availability.yml`

- **Trigger:** Cron `17,47 * * * *` (GitHub hopper over mange av kjøringene) + manuell dispatch
- **Secret:** `CALENDAR_ICS_URL` i GitHub repo-settings (ICS-lenken legges ALDRI i kildekode)
- **Henting:** `curl`/`fetch` i Node.js-script, parser rå ICS-tekst
- **Parse-regler:**
  - VEVENT med `SUMMARY` som matcher `/^opptatt\b/i` («Opptatt – navn» også) → blokkerte datoer
  - Andre titler eller ingen hendelse → tilgjengelig
  - Gjentakende hendelser (RRULE) støttes ikke: bare første gang blir med
  - Heldagshendelser: `DTSTART;VALUE=DATE` / `DTEND;VALUE=DATE` (DTEND er eksklusiv)
  - Matcher case-insensitivt, trimmer whitespace
- **Sperre:** svar som ikke er en kalender, og en kalender der alle kommende bookinger er borte, stopper jobben uten å skrive (`scripts/ics.mjs`). Overstyres med valget `godta_tom`
- **Datoer før inneværende måned** publiseres ikke
- **Output:** `public/availability.json`

```json
{
  "lastUpdated": "2026-06-20T14:00:00Z",
  "bookedDates": ["2026-07-11", "2026-07-12", "2026-07-13"]
}
```

- **GitHub-bot committer** filen tilbake til `main` **kun når de opptatte datoene faktisk endrer seg** (ikke ved tidsstempel-endring alene) → Pages deployer på nytt. Ingen endring = ingen deploy.
- **På nettsiden:** «Kalenderen oppdateres vanligvis flere ganger i døgnet.» Lov ikke mer enn det.

### Integrasjon 2 — Web3Forms (bookingforespørsel + kontaktskjema)

**Endepunkt:** `https://api.web3forms.com/submit`  
**Key:** `PUBLIC_WEB3FORMS_KEY` (Astro-env) — injiseres ved bygging fra GitHub-secret `WEB3FORMS_KEY`. Offentlig/trygg i frontend. Form-navn hos Web3Forms: «Hyttebooking Umbukta».

**Booking-skjema sender:**
- Datoer (fra/til), antall døgn
- Navn, e-post, telefon
- Prisgruppe (FFH / FF / Annet LO) + eventuelt valgt LO-forbund
- Beregnet totalpris
- `replyto` = bestillers e-post → avdelingen kan svare direkte

**Validering mot opptatte datoer:** Booking-skjemaet henter samme `availability.json` som kalenderen og blokkerer innsending hvis det valgte intervallet `[fra, til]` inneholder en opptatt dato (inklusiv begge endepunkter — verken innsjekk eller utsjekk på en opptatt dag). Kalenderen tillater heller ikke å markere et intervall som spenner over opptatte netter.

**Validering mot påskedatoer:** Påskeuka leies ikke ut — den fordeles ved loddtrekning (se § 8 i README). Datoene og reglene ligger i `src/utils/ledighet.ts`, som både kalenderen og skjemaet importerer. Skrives en påskedato i et datofelt, **tømmes feltet** når brukeren forlater det, og meldinga vises. Spenner perioden over påsken uten at endepunktene selv er påskedager, vises feilen, datoene blir stående, og innsendingen er sperret. Datofeltene er fasiten: kalenderen skriver til dem og leser dem tilbake.

**Kvittering til bestiller:** Vises umiddelbart på `/takk`-siden (ikke e-post — Web3Forms' autosvar er en betalt funksjon som ikke er aktivert):
- Valgte datoer, antall døgn, prisgruppe, totalpris
- Kontonummer `45163582124`
- Betalingsreferanse (`UMB-ÅÅÅÅMMDD-INITIALER-XX`, f.eks. `UMB-20260718-ON-7K`). De to siste tegnene er tilfeldige
- Dataene ligger i `sessionStorage` (`booking-kvittering`), ikke i adressen. Åpnes sida uten, vises «Ingen forespørsel å vise»
- «Datoen er ikke reservert før avdelingen bekrefter. Dørkoden sendes på SMS/e-post fra avdelingen når betalingen er registrert.»
- Web3Forms-skjemaene sender `email`-feltet (bestillerens adresse) slik at kontoret kan svare direkte (Reply-To).

**Kontaktskjema (Hjelpesenter):** Samme key, emne-tag skiller de to.

**Innsending:** Alle fire skjemaene bruker `src/utils/skjema.ts` (feilvisning, fokus, captcha, 20 s tidsgrense, kallet til Web3Forms). Send-knappen er låst i HTML-en og åpnes av skriptet. Ingen prisgruppe er valgt på forhånd.

**Spam-beskyttelse:** **hCaptcha** (Intuition Machines) på alle fire skjemaene, i tillegg til et skjult felt (`botcheck`) som bare sendes når det er fylt ut. `src/utils/captcha.ts` laster hCaptcha fra `js.hcaptcha.com` først når noen begynner å bruke et skjema, med Web3Forms sin felles sitekey og språket den besøkende har valgt. Uten captcha sendes ingenting; da vises en melding med telefon og e-post.

### Integrasjon 3 — Prisberegning (in-browser)

Kilde: `src/config.ts`

```ts
export const PRISER = { FFH: 700, FF: 1050, ANNET_LO: 1200 } as const;
```

- Beregnes live: `antall_dager × pris`
- Oppdateres når datoer eller prisgruppe endres
- Totalpris vises i `price-summary`-komponent før innsending
- Betalingsreferanse genereres i nettleseren, sendes med skjema og vises på kvitteringsside

---

## 5. Umbukta-siden — seksjonsoversikt

1. **Hero** — stort bilde med overlay-tittel og badge
2. **Nøkkelfakta og snarveier** — sengeplasser, fra-pris, hvem som kan leie, inn- og utsjekk, og lenker til seksjonene under
3. **Om hytta** — inntil 12 sengeplasser, 2 soverom + sovealkove + romslig hems, 3,5 mil fra Mo i Rana, 3 km fra Sverige
4. **Bildegalleri** — sommerbilder fra Rikke (`public/images/umbukta/umbukta-*.jpg`): eksteriør, stue, kjøkken, spisestue med utsikt, soverom, hems, bad, naust med båt. Lightbox med sveip
5. **Fasiliteter** — SVG-ikoner: innlagt vann + strøm, varmepumpe, vedovn, dusj, fullt kjøkken, mobildekning, WiFi, TV, parkering (4–5 biler), naust med aluminiumsbåt
6. **Priser** — tre prisskort (FFH 700 / FF 1050 / Annet LO 1200 kr/døgn)
7. **Ledighetskalender + bookingskjema** — side ved side (stakkede på mobil)
8. **Påske / loddtrekning** — vises automatisk basert på dato (se seksjon 6)
9. **Beliggenhet** — innebygd **Google Maps keyless embed** (`?q=lat,lon&output=embed`, ingen API-nøkkel) + «Åpne i Google Maps»-lenke, veibeskrivelse, parkering, vinteradkomst (vei brøytes — bilvei helt fram hele året). Koordinater fra `UMBUKTA.lat/lon` (hentet fra avdelingens Maps-pin), som også styrer værvarsel + GPS-visning.
10. **Vær & webkamera** — MET API + Vegvesen-kamera (side ved side). Varselet viser de fem neste dagene (ikke i dag), med nedbør summert per norsk døgn. Kreditering under
11. **Husregler** — innsjekk 16:00, utsjekk 12:00, ingen refusjon, hunder ok (ikke i seng/sofa), elbillader på Umbukta fjellstue ca. 300 m unna
12. **FAQ-accordion** — 6+ spørsmål

---

## 6. Påske — fullautomatisk logikk

Ingen manuell oppdatering nødvendig.

**Beregning:** Meeus/Jones/Butcher-algoritmen beregner påskedato for ethvert år.

**Perioder:**
- P1: Fredag i palmehelga (Påskedag − 9) → Onsdag i stille uke kl. 12 (Påskedag − 4)
- P2: Onsdag i stille uke kl. 16 (Påskedag − 4) → 2. påskedag (Påskedag + 1)
- Påmelding: man kan velge **begge** perioder, men kan vinne **maks én** (trekkes manuelt av kontoret).
- Test/forhåndsvisning: legg til `?paske=test` i URL-en for å tvinge seksjonen + skjemaet synlig uavhengig av dato (kun for den med lenken).
- Manuell bryter for ALLE besøkende: `PASKE_MANUELL_VISNING = true` i `src/utils/easter.ts` tvinger seksjonen + skjemaet synlig uavhengig av dato. Settes tilbake til `false` for normal automatikk.

**Eksempel 2026:** Påskedag 5. april  
- P1: 27. mars → 1. april (kl. 12)  
- P2: 1. april (kl. 16) → 6. april

**Visningslogikk (automatisk, basert på dagens dato):**

| Periode | Hva vises |
|---|---|
| 1. oktober → til og med dagen 3 uker før Påskedag | Loddtrekning-seksjon med skjema og påmeldingsfrist |
| Fra dagen etter fristen til og med 2. påskedag | Seksjon vises, men skjema skjules — melding: «Påmeldingsfristen er ute. Alle påmeldte får svar på e-post når trekningen er gjennomført.» |
| Etter Påskedag → 30. september | Loddtrekning-seksjonen skjules helt |

- **Kalender:** Viser alltid gule «Loddtrekning»-dager for begge perioder, uavhengig av registreringsvindu
- **Påmeldingsfrist:** 3 uker før Påskedag, til kl. 23:59:59 **norsk tid** uansett hvor den besøkende er. Telefon er valgfritt
- Neste år beregnes automatisk: fra 1. oktober i inneværende år → neste påske

---

## 7. Hyttene — innhold

### Umbukta (intern booking)
- **Sengeplasser:** inntil 12 (2 soverom + sovealkove + romslig hems)
- **Fasiliteter:** innlagt vann, strøm, varmepumpe, vedovn, dusj, fullt kjøkken, mobildekning, WiFi, TV, dyner/puter, parkering (4–5 biler)
- **Naust:** Aluminiumsbåt med liten motor — ta med eget drivstoff
- **Elbillader:** Ikke på hytta, men på Umbukta fjellstue ca. 300 m unna
- **Foreninger o.l.:** Kan leie hytta på hverdager uten overnatting (kontakt avdelingen)
- **Ta med selv:** Sengetøy/laken, håndklær, toalettpapir, kjøkkenhåndkle
- **Husdyr:** Tillatt — ikke i sofa/seng
- **Avbestilling:** Ingen refusjon
- **Kart:** GPS 66.1628, 14.5898
- **Kun for medlemmer** (FFH, FF, andre LO-forbund)

### Øvre Elsvatn (ekstern booking via inatur.no)
- **50 m², 6 sengeplasser, 2 soverom**
- Vedfyring, solcelle med batteri, utedo (ikke innlagt vann), gassbluss
- 13 fots motorbåt følger med
- Husdyr tillatt
- Ca. 30 min gange fra vei (3 km)
- Nøkkelhenting i Mosjøen eller Hattfjelldal etter avtale
- **Åpen for alle** — bookes via inatur.no

---

## 8. Turtips (6 stk.)

Sauvasshytta, Kvitstindalstunet, Virvasshytta, Kjenvasshytta, Oksskolten, **Årestue Umbukta** (erstattet Uman).  
Hvert kort lenker til turens side på **UT.no**.  
Turkortene er tekstbaserte (ingen bilder — avdelingen har ikke bilderettigheter til turene). Bilder finnes via UT.no-lenken.

---

## 9. Konfigurasjon (`src/config.ts` + `src/data/tillitsvalgte.json`)

> **Navnelistene ligger ikke i `config.ts`.** Styre, ansatte, utvalg og
> representantskap ble september 2026 flyttet til
> [`src/data/tillitsvalgte.json`](src/data/tillitsvalgte.json), slik at
> avdelingen kan oppdatere dem etter årsmøtet uten å redigere kode. `config.ts`
> re-eksporterer dem (`STYRE`, `ANSATTE`, `KONTROLLKOMITE`, `STUDIEUTVALG`,
> `REPRESENTANTSKAP`, `VALGKOMITE`, `UNGDOMSUTVALG`, `UNGDOMSSEKRETAR`,
> `ROSTER_SIST_BEKREFTET`), så sidene er uendret.
>
> [`scripts/valider-tillitsvalgte.mjs`](scripts/valider-tillitsvalgte.mjs)
> kjøres av `npm run build` og **stopper utrullingen ved feil**. Den håndhever
> blant annet at `styre[0]` er lederen — sida viser første oppføring i egen boks.
> Rutine: **[ÅRSMØTE.md](ÅRSMØTE.md)**.

```ts
export const PRISER = { FFH: 700, FF: 1050, ANNET_LO: 1200 } as const;
export const KONTONUMMER = "45163582124";
export const KONTAKT = {
  telefon: "75151228",
  epost: "avd143@fellesforbundet.org",
  adresse: "Søndre gate 13, 8624 Mo i Rana",
  apningstider: "08:00–15:30",
  orgnr: "943238049",
};
export const UMBUKTA = {
  kart: "https://maps.app.goo.gl/Q8f8DPbiG6TmMtpy6",
  lat: 66.162769,
  lon: 14.589775,
};
export const ELSVATN_INATUR_URL =
  "https://www.inatur.no/hytte/670e2bd422a51709667760cd/hytte-i-ovre-elsvatn-hattfjelldal";

export const MEDLEMSTALL = { nb: "175 000", en: "175,000" };  // «over …», brukes på fire sider
// FF_LENKER.innmelding går rett til skjemaet og brukes på «Bli medlem»-knappene

// Forbundene i LO etter lo.no/hvem-vi-er/forbundene/, pluss «Annet LO-forbund».
// Fasiten er lista i src/config.ts.
export const LO_FORBUND = [ /* … */ ] as const;
```

---

## 10. Språk (flerspråklig, JS-basert)

Bygget om september 2026 fra to språk til vilkårlig mange. Se **[SPRÅK.md](SPRÅK.md)**
for rutinen med å legge til et språk.

**Tre lag, i denne rekkefølgen:**

1. **Norsk** ligger i HTML-en. `lang="no"` på `<html>`.
2. **Engelsk** ligger ved siden av, i `data-en="..."` (og `data-en-ph` for
   placeholders). Korte, delte strenger har i tillegg nøkler i
   `src/i18n/translations.ts` med `{ nb, en }`, tagget `data-i18n="nøkkel"`.
3. **Alle andre språk** slås opp i `src/i18n/ordbok/<kode>.json`, der **den
   norske teksten er nøkkelen**:

   ```json
   { "Bli medlem": "Deveniți membru" }
   ```

   Grunnen er skala: siden har ~460 inline-tekster. Ett attributt per språk per
   element (`data-ro`, `data-pl`, …) ville gitt over 2 700 attributter i markupen.
   Ordbokoppslag krever null endringer i sidene.

**Regler:**

- Mangler et oppslag, vises norsk. Tom tekst kan ikke oppstå.
- Et språk vises i velgeren **først ved 85 % dekning** (`MIN_DEKNING` i
  `src/i18n/sprak.ts`). Halvoversatt er verre enn ingenting på en side som
  forklarer lønn og oppsigelsesvern.
- **Polsk er komplett og aktivt** (678/678). Oversatt av Claude, ikke
  morsmålskontrollert — se forbeholdet i [SPRÅK.md](SPRÅK.md).
- Klargjort, men ikke aktivert: rumensk, spansk, litauisk, latvisk
  (`ordbok/*.json` er tomme for disse).
- Språkvelgeren er en flaggrad ved to språk, og blir automatisk en
  nedtrekksmeny med språkenes egne navn ved flere.
- Valg lagres i `localStorage('lang')`; et språk som senere slås av, faller
  tilbake til norsk.
- `npm run tekster` skriver `src/i18n/ordbok/_mal.json` til oversetteren,
  oppdaterer `ANTALL_TEKSTER`, rapporterer dekning, og advarer om `data-en`
  inni `data-en` (ingen slike i dag).
- Ordboknøklene strippes for Astros `data-astro-cid-…`. Uten det ville en ren
  CSS-endring ugyldiggjort alle oversettelsene på den sida.
- Fanetitlene følger språket via `titleEn` på `<Layout>` og ordboka. Den norske
  tittelen står i HTML-en, så søkemotorer ser den uendret.
- E-post til avdelingen alltid på norsk.

---

## 11. SEO

- `<title>` og `<meta name="description">` unike per side
- Open Graph (`og:title`, `og:description`, `og:url`, `og:image` + `:type`,
  `:width`, `:height`, `:alt`) og Twitter Card (`summary_large_image`)
- **Delingsbilder** i `public/images/og/`, laget av `npm run og`
  ([scripts/gen-og-bilder.mjs](scripts/gen-og-bilder.mjs)): foto beskåret til
  1200×630, navy tone nedover, hvit FF-logo og rød stripe i bunn. Fire varianter
  — `og-default` (avdelingen), `og-medlem`, `og-tariff`, `og-hytter`. Sider
  sender inn sitt eget via `ogImage`-propen i `Layout.astro`.
  Tittel bakes **ikke** inn i bildet: Facebook, LinkedIn og Slack viser
  `og:title` som tekst ved siden av, og innbakt tekst ville blitt beskåret ulikt
  i hver tjeneste.
- `og:site_name` = «Fellesforbundet Helgeland avd. 143» (het tidligere
  «… — Hytteutleie», som var feil for avdelingssidene)
- `robots.txt` — tillater indeksering, peker til `sitemap-index.xml`.
  **Merk (gjaldt til 2. nov. 2026, mens proxy var på):** Cloudflare skjøt inn sin egen «managed robots.txt» øverst i fila,
  som stenger ute AI-crawlere (GPTBot, ClaudeBot, Google-Extended m.fl.).
  Googlebot for vanlig søk er ikke berørt, og vår egen `Sitemap:`-linje står
  under og når ut — verifisert 8. sep. 2026.
- `sitemap-index.xml` + `sitemap-0.xml` — genereres automatisk av
  `@astrojs/sitemap` (16 URL-er; `/takk`, `llms.txt` og `site.webmanifest` er
  ikke med). Meldt inn i Google Search Console som `sitemap-index.xml`.
- `llms.txt` og `site.webmanifest` genereres som endepunkter
  (`src/pages/llms.txt.ts`, `src/pages/site.webmanifest.ts`) slik at de arver
  `BASE` og henter priser/kontaktinfo fra `config.ts`
- Interne lenker, canonical og sitemap har skråstrek til slutt (`trailingSlash: 'always'`)
- `hreflang` — ikke aktuelt (JS-switching, én URL per side)
- Schema.org JSON-LD: `LodgingBusiness` for Umbukta, `Organization` for FFH, `WebSite` på forsiden og `BreadcrumbList` på undersidene
- Semantisk HTML: `<header>`, `<main>`, `<nav>`, `<footer>`, `<article>`, `<section>`
- Bilder: `alt`-tekst, WebP, `width`/`height`, `loading="lazy"`
- Canonical-tag per side

---

## 12. Avbestillingsregler (viktig)

Vises tydelig på Umbukta-siden og kvitteringssiden:

> **Avbestilt leie refunderes ikke.** Vi anbefaler at du har reise-/avbestillingsforsikring i orden.

---

## 13. Sikkerhets- og personvernpunkter

- ICS-URL kun i GitHub Actions-secret, aldri i kildekode
- Web3Forms access-key er public/trygg — OK i frontend
- Ingen server-hemmeligheter i drift
- GDPR: Nettsiden lagrer dette i nettleseren: `lang` (bare når noen velger språk), `samtykke` (JSON med `kart`, `facebook` og `dato`, spør på nytt etter ett år), og til fanen lukkes `sprak-notis-lukket` og `booking-kvittering`. Ellers finnes skjemadata bare hos avdelingen og Web3Forms. Ingen besøksstatistikk: Cloudflare Web Analytics ble fjernet 2. nov. 2026 (se § 21).
- **CSP** leveres via `<meta>` (GitHub Pages kan ikke sette headere). Eksterne kilder er begrenset til det siden faktisk bruker. `frame-ancestors` og `sandbox` virker ikke i meta-CSP og settes ikke. Legger du til en tjeneste, husk at én host kan trenge **flere** direktiver — beaconen krevde både `script-src` og `connect-src`.
- Alle fire skjemaene har en personvernlinje med lenke til /personvern
- Dørkode: håndteres utelukkende av avdelingen, ALDRI i kode, e-poster eller nettsted
- **Skrift selv-hostet** (Inter + Space Grotesk woff2 i `src/fonts/`) — ingen ekstern Google Fonts-forespørsel, så besøkendes IP deles ikke med Google
- **Google Maps API-nøkkel** (fra tidlig versjon) ble lekket i git-historikk → **revokert i Google Cloud Console og fjernet fra historikken** (filter-branch + force-push). Kartene bruker nå **keyless Google Maps embed** (`?q=…&output=embed`) — helt uten API-nøkkel, så det finnes ingenting å lekke. **Ikke gjeninnfør en NØKKEL-basert Google Maps-embed (Maps JS/Embed API); den keyless varianten er trygg.**
- **DOM-XSS** på takk-siden (navn i `innerHTML`) er lukket — navnet settes med `textContent`.
- Sårbarhetsrapportering: se [SECURITY.md](SECURITY.md) (privat melding til T-Event)

---

## 14. Footer-krav

- Auto-oppdaterende `© {new Date().getFullYear()} Fellesforbundet Helgeland`
- Org.nr. 943 238 049 med lenke til Brønnøysundregistrene
- Lenker: Personvern, Om FFH, Cookies
- Kontakt: tlf. 75151228, avd143@fellesforbundet.org

---

## 15. Avdelingens arbeidsflyt (dokumenteres i README)

Nettsiden har ingen admin-del. Etter mottatt e-postforespørsel:

1. Sjekk at datoen er ledig, og bekreft på e-post med betalingsfrist. Gjesten velger selv om de betaler med en gang eller venter på bekreftelsen. Kan datoen ikke bekreftes, betales hele beløpet tilbake.
2. Registrer bookingen i Outlook-kalenderen som «Opptatt» → forsvinner fra ledige datoer, vanligvis i løpet av dagen
3. Sjekk bankkonto for overføring (betalingsreferansen står i meldingsteksten)
4. Send dørkoden til leietaker på SMS eller e-post når betalingen er registrert

---

## 16. Bygge-faser

| Fase | Innhold |
|---|---|
| 1 | Prosjektoppsett (Astro, konfig, bilder), forside, layout, header/footer |
| 2 | Umbukta-side: galleri, fasiliteter, beliggenhet, priser, husregler, FAQ |
| 3 | GitHub Action → `availability.json`, kalendervisning (ledig/opptatt/loddtrekning) |
| 4 | Bookingskjema: datovelger, prisberegning, Web3Forms-integrasjon, kvitteringsside |
| 5 | Påskelogikk (automatisk), loddtrekning-skjema |
| 6 | Vær (MET API) + webkamera (Vegvesen), turtips, hjelpesenter/FAQ |
| 7 | SEO, schema.org, robots.txt, sitemap, OG-bilder, 404, om-oss, personvern, cookies |
| 8 | Engelsk oversettelse, README, .env.example, polish, tilgjengelighet |

---

## 17. Avvik: design vs. spec

| Design-HTML sier | Spec/faktisk verdi | Vinner |
|---|---|---|
| Avbestilling: gratis inntil 7 dager | Ingen refusjon ved avbestilling | **Spec** |
| 6 sengeplasser, 2 soverom | 12 sengeplasser, 2 soverom + sovealkove + romslig hems | **Spec** |
| 4 turtips (Umbukta-basert) | 6 turtips: Sauvasshytta, Kvitstindalstunet, Virvasshytta, Kjenvasshytta, Oksskolten, Uman | **Spec** |
| Plassholder-tlf. 75 00 00 00 | 75151228 | **Spec** |
| Plassholder-konto 1503.27.44871 | 45163582124 | **Spec** |

CSS-variabler, komponent-stilene og layout følger design-HTML nøyaktig.

## 18. As-built — tillegg etter go-live

Endringer og tillegg utover opprinnelig spec:

- **Tillitsvalgte-siden** viser nå avdelingens organer med reelle navn/verv (fra
  `src/config.ts`): `ANSATTE` (m/Tommy som leder–daglig drift), `STYRE` (leder,
  nestleder, sekretær, ungdomsledelse + styremedlemmer m/klubb), `UNGDOMSUTVALG`
  + `UNGDOMSSEKRETAR` (mørkt «region»-kort, ikke valgt/ansatt i avdelingen),
  `REPRESENTANTSKAP` (uten varamedlemmer), `KONTROLLKOMITE`, `VALGKOMITE`.
- **Header**: to-rads header m/topbar (Om avdelingen · Tillitsvalgte · Min Side ↗
  + språk), flerkolonne-megameny (Medlem · Avdelingen · Hytteutleie), ikke-sticky.
  Avdelingsnavn-lockup «Helgeland Avd. 143» under logoen (profilhåndbok 2.1).
- **Brødsmuler** «Forsiden / [side]» på undersider; navy på mørke hero-sider.
- **Ekstern-lenke-varsel**: en `<dialog>` ([EksternLenkeVarsel.astro](src/components/EksternLenkeVarsel.astro))
  bekrefter før man forlater avdelingens side. Ctrl-, Cmd- og Shift-klikk slipper gjennom.
- **Sirkelmotiv** («punktet»): ulik håndbok-godkjent primærfarge-dominans per side.
- **Profilhåndbok 2.2**: versal «parole» kun på forsidens hero (maks 3 linjer);
  undersidenes hero-overskrifter i vanlig setningsform.
- **Typografi**: hovedfont er Monument Grotesk (profilhåndbok). På web brukes
  **Space Grotesk** som fri erstatningsfont — visuelt nær Monument, siden Monument
  krever lisens/tilgang fra kommunikasjonsavdelingen (Franklin Gothic er håndbokas
  Office-erstatning, men passer dårligere på web).
- **Umbukta**: eget satellittkart for naustet med båt (i tillegg til hyttekartet).
  Båtdrivstoff: 98 oktan, helst alkylatbensin (4-takt).
- **Forsiden**: «Vi har ryggen din»-boksene er klikkbare; medlemssitat fra
  Mathias Tustervatn.
- **Merkevare-lockup**: logo + «Helgeland Avd. 143» som én inline-SVG
  ([BrandLockup.astro](src/components/BrandLockup.astro)) med fast geometri —
  identisk i header/footer på alle størrelser.
- **Integrasjon 4 — Arrangementer (auto-henting)**: planlagt GitHub-jobb
  ([.github/workflows/update-arrangementer.yml](.github/workflows/update-arrangementer.yml))
  kjører [scripts/update-arrangementer.mjs](scripts/update-arrangementer.mjs) daglig.
  Scriptet henter Fellesforbundets kurs + konferanser fra WordPress-API-ene på
  fellesforbundet.no (`tribe/events/v1` + fylkesmerkingen `ff_event_county`):
  alt merket Nordland eller Troms og Finnmark (Region Nord), pluss landsdekkende
  arrangementer (tittel uten «Region»). Byttet fra HTML-skraping i nov. 2026 da
  Fellesforbundet flyttet til WordPress og den gamle lista ga 404. Skriver
  `src/data/arrangementer.json`, og committer. Bygges statisk. På /aktuelt vises
  det **side ved side** med Facebook-feeden (Facebook til venstre, kurs/konferanser
  til høyre, kompakt liste). Forsiden viser de tre neste i samme utseende
  ([Arrangementer.astro](src/components/Arrangementer.astro)). Facebook-arrangementer kan IKKE hentes automatisk (innloggingsvegg /
  krever Graph API-token) — derfor kun Fellesforbundet-kilden.

---

## 19. As-built — innholdsgjennomgang med avdelingen (7. september 2026)

> Løpende vedlikehold, fallgruver og hva som styres utenfor repoet:
> **[VEDLIKEHOLD.md](VEDLIKEHOLD.md)**.

**Vedlikeholdssystem for tillitsvalgte.** Navnelistene ut av `config.ts` og inn i
`src/data/tillitsvalgte.json`, med validator i bygget og rutine i
[ÅRSMØTE.md](ÅRSMØTE.md). Feltet `sist_bekreftet` vises nederst på
/tillitsvalgte, slik at det er synlig utad hvor ferske opplysningene er. Se § 9.

**Flerspråklig i18n.** Lagt om fra to til mange språk, ordbokbasert. Se § 10 og
[SPRÅK.md](SPRÅK.md).

**Delingsbilder.** Egne Open Graph-bilder per sidetype. Se § 11.

**Innholdsrettelser fra avdelingen:**

| Hva | Endring |
|-----|---------|
| Styret | Erik Rauø → Benny Fjelldalselv (Grytåga Settefisk); Jim Ruben Toven → Markus Faksmo (Håland Mosjøen) |
| Representantskapet | Tobias Håkstad → Alf Ove Gulla; Simon Steensen → Leif Arne Adolfsen; Daniel Kaggerud → Zita Meskaite; Håvard Næss → Kim Måsøy |
| Ansatte | Frank Stuvland er **fagligpolitisk kontakt i 50 %**, ikke organisasjonsarbeider |
| Kontingent | **1,6 %** i avd. 143 = 1,5 % forbund + **0,1 % lokal sats**. Den gamle teksten sa feilaktig at 1,5 % var «inkludert» lokal sats. |
| Kontorer | Nytt `KONTORER` i `config.ts` + seksjon på /kontakt. Mo i Rana = hovedkontor med faste tider; **Sandnessjøen** (Tommy Vistnes) og **Mosjøen** (Trond Brattbakk) har fleksitid, ingen faste åpningstider |
| Avtaleområder | **Renholdsoverenskomsten fjernet** — finnes ikke i avdelingen. Lagt til byggeindustri, glass, havbruk, VTA, AIB, gartneri, avis og grafisk |
| Minstelønn | Ny boks på /lonn-tariff. **Minstesatser står ikke i arbeidsmiljøloven**, men i allmenngjøringsforskriftene — vi lenker til Arbeidstilsynet, AML og allmenngjøringsloven |
| Forsiden | «Kurs & skolering» peker nå til `/aktuelt` (arrangementskalenderen), ikke `/nyttige-lenker` |
| Om oss | Stiftelsen av Fellesforbundet Helgeland i **2005** tatt med. «Forhandler lønn og tariff» → «Bistår ved lokale forhandlinger» |
| Web3Forms | Mottaker byttet til `avd143@fellesforbundet.no`. Den offentlige mailto-en på sida er fortsatt `avd143@fellesforbundet.org` — **bevisst forskjell** |

---

## 20. As-built — ytelse, tilgjengelighet og språk (7. september 2026, kveld)

**Ytelse.** Fontene forhåndslastes (fjernet utseendeforskyvningen). Alle foto
leveres som responsiv WebP via `<Bilde>` og `npm run bilder` — 2042 KiB → 422 KiB
for bildene som faktisk lastes. LCP-bildene har `fetchpriority="high"`.
*(Breddelista og `sizes` ble rettet igjen 8. sep. — se § 21.)*

**Tilgjengelighet.** Fire kontrastfeil rettet (bl.a. rød tekst på lysgrønn flate,
3,6:1 → 8,1:1 med burgunder fra profilhåndboka). Overskriftsrekkefølge rettet i
footeren og på /turtips. Kontrollert på alle 18 sider: ingen brutte interne
lenker, ingen bilder uten alt-tekst, ingen konsollfeil.

**Indeksering.** `/takk` og 404-siden er `noindex` og ute av sitemapet.
Canonical utelates på noindex-sider.

**Språk.** All JS-generert tekst går nå gjennom `oversett()`; ukedager,
månedsnavn og datoformat kommer fra `Intl`. Polsk er komplett.
*(Alle fem tilleggsspråk ble fullført samme kveld — se § 21.)*

**Værvarselet.** Symbolkodene fra MET dekodes nå i stedet for å slås opp i en
tabell som manglet alle byge-variantene. Regn bruker alltid `cloud-rain` —
`cloud-drizzle` ble lest som snø i 26 px.

---

## 21. As-built — drift, ytelse og bookingregler (8. september 2026)

> **Endret 2. nov. 2026:** Cloudflare-proxy er slått av (alle DNS-poster grå sky),
> fordi den hindret GitHub Pages i å fornye HTTPS-sertifikatet og ga feil 526.
> Det som står under om Web Analytics, cache-regler, Scrape Shield og «managed
> robots.txt» gjelder derfor **ikke** lenger — ingenting injiseres ved kanten.
> Web Analytics er fjernet helt: omtalen er tatt bort fra /personvern og /cookies,
> og `cloudflareinsights.com` er ute av CSP-en.
> Se README § 5.

**Cloudflare Web Analytics er på.** Beaconen skytes inn ved kanten, ikke fra
repoet — den kan altså slås av og på uten at noe her endrer seg. CSP-en er åpen
for `static.cloudflareinsights.com` (script-src) og `cloudflareinsights.com`
(connect-src). Begge trengs: beaconen POSTer resultatene til `/cdn-cgi/rum`.
Verktøyet er cookiefritt og beskrevet på /personvern og /cookies på alle sju
språk. **Slås den av, skal de to sidene rettes tilbake.**

**Cache-regler i Cloudflare.** Global buffer-TTL er 4 t. To regler overstyrer:

| Sti | TTL | Hvorfor trygt |
|-----|-----|---------------|
| `/_astro/` | 1 år | Innholdshash i filnavnet — endres innholdet, endres navnet |
| `/images/` | 30 dager | Ingen hash. Bytter du foto uten å endre filnavn, må cachen tømmes |

**Alt annet skal bli stående på `max-age=600`.** `/availability.json` oppdateres
flere ganger i døgnet og har ikke hash i filnavnet — en bred cache-regel ville frosset
bookingkalenderen. Det samme gjelder `/i18n/*.json` og sitemapet.

**E-postobfuskering (Scrape Shield) er slått av.** Den skjøt inn
`email-decode.min.js`, som blokkerte opptegningen ~490 ms på mobil — den største
enkeltposten i målingene. Adressene står nå i klartekst i HTML-en; et bevisst
bytte, siden de allerede er offentlige hos Fellesforbundet.

**Bildevarianter: 400 / 640 / 768 / 900 / 1200 / 1400.** 768 og 1200 kom til
fordi spranget var for grovt for mobil. `sizes` regner nå med containerens
padding (`.container` har 16 px under 600 px), så et «fullbredde»-bilde er 380
CSS-px i et 412 px vindu — ikke `100vw`. Måling framfor øyemål:

| Enhet | Behov | Før | Nå |
|-------|-------|-----|-----|
| DPR 2 (iPhone SE/8, mange Android) | 760 px | 900 | **768** |
| DPR 3 (iPhone 13–16, Pixel Pro) | 1140 px | 1400 | **1200** |

Breddelista står to steder — `Bilde.astro` og `scripts/gen-bilder.mjs` — og
**må** være identisk, ellers peker `srcset` på varianter som ikke finnes.

**Lighthouse mobil: 99** etter dette (LCP 1,7 s, TBT 0 ms, CLS 0, ingen
opptegningsblokkering, ingen konsollfeil).

**Påskedatoer sperres nå to steder.** Se § 4, integrasjon 2. Kort: kalenderen
kan bare hindre klikk — datofeltene er vanlige `<input type="date">` og ble
validert kun mot `availability.json`. En påskedato skrevet rett inn gikk
gjennom. Regelen håndheves nå i begge komponentene.

**Alle sju språk er komplette** (807/807 strenger × 5 ordbøker). Kontrollert i
nettleser på 18 sider × 7 språk: ingen konsollfeil, riktig `<html lang>`.

---

*Godkjenn denne SPEC.md, så begynner vi å bygge fase for fase.*
