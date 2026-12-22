# Fellesforbundet Helgeland avd. 143 — Nettside

Avdelingens nettside: **avdelingens hjemmeside** (forside, medlemskap, aktuelt, kontakt) **og hyttebooking** for Umbukta- og Elsvatn-hyttene. Bygget med Astro 7 (egen CSS, Node 24), publisert på GitHub Pages. Ingen backend, ingen database — alt er statisk HTML med GitHub Actions for kalendersynkronisering.

### Struktur (ett repo, ett Astro-prosjekt)

| Rute | Innhold |
|------|---------|
| `/` | **Avdelingens forside** (hovedside) |
| `/bli-medlem`, `/lonn-tariff`, `/tillitsvalgte`, `/aktuelt`, `/om-oss`, `/kontakt` | Avdelingssider |
| `/nyttige-lenker` | Samlede lenker til Fellesforbundet og LO |
| `/hytter` | Hytteoversikt (seksjonsforside for «Hytteutleie») |
| `/umbukta` | Full hytteside med booking |
| `/turtips`, `/hjelp`, `/vilkar` | Turtips, hjelpesenter, vilkår for hytteleie |
| `/personvern`, `/cookies`, `/tilgjengelighet` | Personvern, cookies, tilgjengelighetserklæring |

- Avdelingens hovedside er **fronten** på rot. Hytteutleia er en seksjon under «Hytteutleie ▾» i menyen. Én felles meny + footer for hele sida.
- **Domene:** **`ffh143.no`** er live og **offentlig** (navnetjenere hos Cloudflare, men **ikke proxet** — trafikken går rett til GitHub Pages, som også står for HTTPS). Passord-gaten ble fjernet 7. sep. 2026 — se seksjon 5.

### Egne rutiner i egne filer

| Fil | Når du trenger den |
|-----|--------------------|
| **[VEDLIKEHOLD.md](VEDLIKEHOLD.md)** | Alt som må gjøres over tid, samlet: hva som går automatisk, hva som må gjøres når, kjente fallgruver og hva som styres utenfor repoet. **Start her.** |
| **[ÅRSMØTE.md](ÅRSMØTE.md)** | Oppdatere styre, utvalg, representantskap og ansatte etter årsmøtet. Skrevet for noen som ikke koder. |
| **[SPRÅK.md](SPRÅK.md)** | Legge til et nytt språk på nettsida. |
| **[PLACEHOLDERS.md](PLACEHOLDERS.md)** | Hva som fortsatt er midlertidig innhold. |
| **[SPEC.md](SPEC.md)** | Teknisk spesifikasjon og as-built. |
| **[ERFARINGER.md](ERFARINGER.md)** | Feil som faktisk er gjort i dette prosjektet, og hvorfor verifiseringen ikke fanget dem. Les før du melder noe ferdig. |

---

## Innholdsfortegnelse

1. [Første gangs oppsett](#1-første-gangs-oppsett)
2. [GitHub-hemmeligheter (secrets)](#2-github-hemmeligheter-secrets)
3. [Web3Forms-konto](#3-web3forms-konto)
4. [GitHub Pages aktivering](#4-github-pages-aktivering)
5. [Eget domene](#5-eget-domene)
6. [Kalendersynkronisering](#6-kalendersynkronisering)
7. [Kontorutiner — bookingflyt](#7-kontorutiner--bookingflyt)
8. [Påske-loddtrekning](#8-påske-loddtrekning)
9. [Vedlikehold og oppdateringer](#9-vedlikehold-og-oppdateringer)
10. [Lokal utvikling](#10-lokal-utvikling)

---

## 1. Første gangs oppsett

### Forutsetninger
- Git installert på maskinen
- Node.js 24 installert (versjonen står i `.node-version` og brukes også av GitHub Actions; Astro 7 krever minst 22.23)
- GitHub-konto med tilgang til organisasjonen `t-event`

### Klone og installere

```bash
git clone https://github.com/t-event/fellesforbundet-helgeland-avd143.git
cd fellesforbundet-helgeland-avd143
npm install
```

### Deaktiver Astro-telemetri (valgfritt)

```bash
npx astro telemetry disable
```

---

## 2. GitHub-hemmeligheter (secrets)

Gå til **GitHub → repoet → Settings → Secrets and variables → Actions** og legg inn disse to hemmelighetene:

| Navn | Verdi | Hvorfor |
|------|-------|---------|
| `CALENDAR_ICS_URL` | Outlook-kalenderens `.ics`-lenke (se under) | Brukes av timeplanen som henter bookede datoer |
| `WEB3FORMS_KEY` | Access key fra Web3Forms-kontoen | Brukes av GitHub Actions under bygging |

### Hvor finner du ICS-lenken?

ICS-lenken for Umbukta-kalenderens Outlook-kalender lagres **KUN** her som GitHub-hemmelighet. Lenken skal aldri inn i kode, e-post eller publiserte filer.

### Viktig sikkerhetsmerk

> **Dørkoden (koden til hyttedøren) skal ALDRI legges inn på nettsiden, i koden, i automatiske e-poster eller i repoet.** Kontoret sender dørkoden manuelt via SMS eller e-post etter betalingsbekreftelse er mottatt.

---

## 3. Web3Forms-konto

Nettsiden bruker [Web3Forms](https://web3forms.com) som skjematjeneste — gratis, ingen backend nødvendig.

### Admin-konto vs. mottaker (viktig)

Web3Forms har to atskilte «adresser»:

- **Admin-/innloggingskonto:** egen konto for skjemaene. Adressen står ikke her fordi repoet er offentlig; spør avdelingen eller T-Event, som har tilgang. Access key-en hører til denne kontoen.
- **Mottaker av skjema-e-postene:** **`avd143@fellesforbundet.no`** — settes som «Send Email To» i Web3Forms-dashbordet, så alle innsendinger havner i avdelingens innboks, ikke i gmail-kontoen. (Endret 7. september 2026 fra den midlertidige gmail-adressen.)

> **Ikke bland disse to:** mottakeradressen over er `…@fellesforbundet.**no**`, mens
> adressen som vises offentlig på nettsida (`KONTAKT.epost` i `src/config.ts`) er
> `avd143@fellesforbundet.**org**`. Det er bevisst — ikke «rett opp» det ene til det andre.

Slik at Mathias styrer/administrerer oppsettet, mens selve henvendelsene går til avdelingen.

### Opprette / endre konto

1. Gå til [web3forms.com](https://web3forms.com) og logg inn med avdelingens konto for skjemaene (se over)
2. Sett **«Send Email To»** til avdelingens e-post i skjema-innstillingene
3. Kopier **Access Key** (en lang streng, f.eks. `abc123-...`)
4. Legg denne inn som GitHub-hemmeligheten `WEB3FORMS_KEY` (se trinn 2 over)
5. Legg den også inn i `.env`-filen lokalt (kopier `.env.example` til `.env` og fyll inn)

### Hva Web3Forms gjør

- Tar imot booking-, kontakt- og påskeskjemaet og sender e-post til **avdelingens innboks** (mottakeren satt i dashbordet, ikke admin-gmailen)
- Den som booker ser betalingsinfo på kvitteringssiden (`/takk`) umiddelbart. Det sendes **ingen automatisk** e-postkvittering — Web3Forms' autosvar er en betalt funksjon. Kontoret følger opp manuelt på e-post.

Gratis-planen tillater **250 skjemainnsendinger per måned** — mer enn nok for hyttetrafikken.

---

## 4. GitHub Pages aktivering

1. Gå til **GitHub → repoet → Settings → Pages**
2. Under **Source**: velg **GitHub Actions**
3. Trykk **Save**

Siden vil nå bygges og publiseres automatisk ved hvert push til `main`-grenen. Første gang tar det ca. 1–2 minutter.

**Live URL:** `https://ffh143.no` (eget domene, se seksjon 5). Den gamle Pages-adressen `t-event.github.io/fellesforbundet-helgeland-avd143` videresender (301) hit.

---

## 5. Eget domene

Domenet **`ffh143.no`** er registrert hos domene.no og **live**. Navnetjenerne er flyttet til **Cloudflare**, men Cloudflare brukes **bare som DNS** for nettsida. Siden 2. nov. 2026 er det GitHub Pages som tar imot trafikken og står for HTTPS-sertifikatet. Slik er det satt opp som as-built — og hva du gjør hvis noe må endres:

### DNS (hos Cloudflare)

- Apex `ffh143.no` → fire A-poster mot GitHub Pages: `185.199.108.153`, `.109.153`, `.110.153`, `.111.153`
- `www` → CNAME `t-event.github.io`
- **E-post @ffh143.no beholdes:** MX (`mail.ffh143.no`), `mail`/`webmail`/`autodiscover`/`autoconfig` m.fl. + SPF/DKIM/DMARC peker fortsatt på domene.no. **Disse må stå «DNS only» (grå sky)** — Cloudflare-proxy ødelegger e-post.
- **Alle poster står «DNS only» (grå sky) — også `ffh143.no` og `www`.** Ikke slå på proxy (oransje sky) igjen.

> ### ⚠️ Hvorfor skyene skal være grå
>
> GitHub Pages bruker et Let's Encrypt-sertifikat som varer i 90 dager og fornyes
> automatisk — **men bare hvis domenet peker rett på GitHub sine IP-er**. Med
> oransje sky ser GitHub bare Cloudflare sine IP-er, fornyelsen feiler stille,
> og når sertifikatet går ut svarer Cloudflare (i modus Full (strict)) med
> **feil 526** til alle besøkende. Det skjedde 2. nov. 2026, se
> [ERFARINGER.md](ERFARINGER.md).
>
> Med grå sky fornyer GitHub sertifikatet selv, og ingen trenger å gjøre noe.
> Prisen er at det Cloudflare gjorde *ved kanten* ikke lenger kjører: cache-reglene,
> Web Analytics (nå fjernet fra personvern-/cookie-sidene og CSP-en) og Cloudflares
> «managed robots.txt». GitHub Pages har sin
> egen CDN og sender `max-age=600`, så for besøkende merkes ingen forskjell.
>
> **Sjekk:** GitHub → Settings → Pages skal vise «DNS check successful». Står det
> «DNS check unsuccessful / NotServedByPagesError», er noe proxet igjen.

### Kode (allerede satt)

- [public/CNAME](public/CNAME) = `ffh143.no`
- [astro.config.mjs](astro.config.mjs) + [.github/workflows/deploy.yml](.github/workflows/deploy.yml): `SITE=https://ffh143.no`, `BASE=/`
- [public/robots.txt](public/robots.txt): sitemap-URL på `ffh143.no`
- GitHub → Settings → Pages → Custom domain = `ffh143.no`, **Enforce HTTPS** på (Let's Encrypt-cert, fornyes automatisk av GitHub — nytt utstedt 2. nov. 2026)

### Lansering — gjennomført

Siden lå fram til **7. sep. 2026** bak en **Cloudflare Access**-innlogging fram
til avdelingen hadde godkjent den. Gaten er nå fjernet, siden er offentlig, og
den er meldt inn i Google Search Console (se seksjon 10).

Skal siden midlertidig stenges igjen — for eksempel under en større omlegging —
settes en ny self-hosted app på `ffh143.no` + `www` under Cloudflare →
Zero Trust → Access → Applications. Husk at Google da ikke kan crawle siden.
Access krever at `ffh143.no` + `www` er proxet (oransje sky) — slå proxy av igjen
etterpå, ellers kommer sertifikatproblemet over tilbake.

---

## 6. Kalendersynkronisering

### Slik fungerer det

En GitHub Actions-jobb er planlagt to ganger i timen (cron `17,47 * * * *`), men GitHub hopper over mange av kjøringene. Den:

1. Henter kalenderens `.ics`-fil fra Outlook
2. Leser alle hendelser der tittelen starter med «Opptatt» (store og små bokstaver er likt)
3. Skriver en liste med opptatte datoer til `public/availability.json` — **kun når de opptatte datoene faktisk har endret seg** (ikke bare fordi tidsstempelet endrer seg)
4. Committer og pusher til `main` kun ved en reell endring → da bygges/deployes siden på nytt. Er ingenting endret, skjer ingen deploy.

Bare inneværende og kommende måneder publiseres. Er svaret fra Outlook ikke en kalender, eller er alle kommende bookinger plutselig borte, beholder jobben de gamle datoene og åpner en GitHub-sak (se [VEDLIKEHOLD.md](VEDLIKEHOLD.md)).

Kalenderen på nettsiden leser så `availability.json` og farger opptatte dager rødt. Booking-skjemaet bruker samme data: man kan **ikke** sende forespørsel på en periode som inneholder en opptatt dato (verken innsjekk eller utsjekk på en opptatt dag).

### Merke en dato som opptatt i Outlook

Kontoret bruker Outlook-kalenderen for Umbukta-hytta. Slik merker du en periode som opptatt slik at den vises på nettsiden:

1. Opprett en ny hendelse i Outlook-kalenderen
2. Sett tittelen til **«Opptatt»**. Du kan skrive mer etterpå, for eksempel «Opptatt – navn». Bare datoene vises på nettsiden, ikke tittelen.
3. Sett start- og sluttdato for bookingperioden
4. Lagre hendelsen

Dagene vises som opptatte på nettsiden vanligvis i løpet av dagen, men noen ganger tar det over et døgn.

> **Ikke bruk gjentakende hendelser.** Bare første gang blir med. Legg inn hver periode for seg.

> Hendelser med andre titler (f.eks. «Påske», «Vedlikehold», private notater) ignoreres av synkroniseringen og vises **ikke** på nettsiden.

---

## 7. Kontorutiner — bookingflyt

### Når en booking kommer inn

Kontoret mottar en e-post fra `noreply@web3forms.com` med:
- Navn og kontaktinfo på den som booker
- Ønsket periode (fra–til)
- Antall gjester, gruppe (FFH / FF / annet LO-forbund)
- Beregnet pris og betalingsreferanse (f.eks. `UMB-20260712-JNH-7K`)
- Kontonummer `45163582124`

Den som booker ser samme info på kvitteringssiden (`/takk`) umiddelbart. (Automatisk e-postkvittering krever Web3Forms' betalte autosvar og er ikke aktivert.)

### Kontorets oppgave etter mottak

1. **Sjekk om perioden er ledig** i Outlook-kalenderen
2. **Bekreft booking** — send e-post/SMS til den som booker med:
   - Bekreftelse på at hytta er reservert
   - Betalingsfrist, hvis gjesten ikke har betalt alt. Gjesten velger selv om de betaler med en gang eller venter på bekreftelsen.
   - Kan dere **ikke** bekrefte datoen: si fra, og betal tilbake hele beløpet hvis gjesten alt har betalt
3. **Merk perioden som opptatt** i Outlook-kalenderen (tittel: «Opptatt»)
4. **Følg opp betaling** — kontroller at betalingsreferansen stemmer mot innbetaling
5. **Send dørkoden** på SMS eller e-post når betalingen er registrert, aldri før

> **Viktig:** Nettsiden er ikke et bindende bookingsystem. Booking er ikke bekreftet før kontoret sender bekreftelse. Vennligst gjør dette innen 1–2 virkedager.

### Priser (per natt)

| Gruppe | Pris per natt |
|--------|--------------|
| Fellesforbundet Helgeland avd. 143 (FFH) | 700 kr |
| Fellesforbundet øvrige avdelinger (FF) | 1 050 kr |
| Annet LO-forbund | 1 200 kr |

---

## 8. Påske-loddtrekning

Umbukta-hytta er populær i påsken. Systemet håndterer dette automatisk:

### Tidslinje (automatisk)

| Tidspunkt | Hva skjer |
|-----------|-----------|
| 1. oktober | Påske-seksjonen blir synlig på nettsiden, registreringsskjemaet åpner |
| 3 uker før påskedag | Skjemaet er åpent ut fristdagen (norsk tid) og stenges så, loddtrekning gjøres av kontoret |
| Etter påske | Seksjonen skjules igjen til neste 1. oktober |

Ingen manuell konfigurasjon nødvendig — alt er automatisk basert på norsk påskedato.

### Vis påske-seksjonen manuelt (forhåndsvisning / utenom sesong)

Noen ganger ønsker man å se eller vise fram påske-seksjonen utenom det automatiske vinduet (f.eks. for at styret skal se hvordan den ser ut). Det finnes to måter:

- **Kun for deg selv (lenke):** legg til `?paske=test` i URL-en, f.eks.
  `…/umbukta/?paske=test`. Vanlige besøkende påvirkes ikke.
- **For alle besøkende (bryter i koden):** sett `PASKE_MANUELL_VISNING = true` i
  [src/utils/easter.ts](src/utils/easter.ts) og push. Da vises seksjonen **og det
  innsendbare skjemaet** for alle, uavhengig av dato. **Husk å sette den tilbake til
  `false`** etterpå, ellers ser publikum en påske-loddtrekning utenom sesong.

Den automatiske visningen (1. okt. → etter påske) virker som normalt når begge står av.

### Loddtrekning (kontorets oppgave)

Rundt 3 uker før påske mottar kontoret alle påske-registreringer på e-post. Kontoret gjennomfører loddtrekning og kontakter vinnerne manuelt.

---

## 9. Vedlikehold og oppdateringer

### Hva krever ingen vedlikehold

- Kalendersynkronisering (kjører automatisk, vanligvis flere ganger i døgnet)
- Påske-datoer (beregnes automatisk for alle fremtidige år)
- Været og webkamera (hentes live fra MET og Statens vegvesen)
- Årstall i bunnteksten (oppdateres automatisk)

### Hva kontoret oppdaterer i Outlook

- Merke perioder som «Opptatt» (se trinn 6)
- Det er alt!

### Styre, utvalg og ansatte — krever IKKE kode

Navnelistene ligger i **[`src/data/tillitsvalgte.json`](src/data/tillitsvalgte.json)** og
kan redigeres rett i nettleseren på github.com. En automatisk kontroll kjører før
utrulling og **stopper den hvis noe er feil**, så en skrivefeil etter årsmøtet kan
ikke ødelegge siden.

Full oppskrift og sjekkliste: **[ÅRSMØTE.md](ÅRSMØTE.md)**.

### Hva som krever kodeendringer

- Prisendringer → `src/config.ts` (`PRISER`)
- Kontaktinfo → `src/config.ts` (`KONTAKT` for hovedkontoret, `KONTORER` for kontorene i Mo i Rana, Sandnessjøen og Mosjøen)
- Nye bilder → legg i `public/images/umbukta/` eller `public/images/elsvatn/` og oppdater galleriet i sidene
- Nytt språk → se **[SPRÅK.md](SPRÅK.md)**

### Slik pusher du endringer til nettsiden

```bash
git add src/config.ts
git commit -m "Oppdater priser 2027"
git push
```

GitHub Actions bygger og publiserer siden automatisk (tar ca. 1–2 minutter).

### Hjelpekommandoer

| Kommando | Gjør |
|----------|------|
| `npm run valider` | Sjekker `src/data/tillitsvalgte.json`. Kjøres automatisk av `npm run build`, og stopper bygget ved feil. |
| `npm run tekster` | Skriver `src/i18n/ordbok/_mal.json` med alle tekstene som skal oversettes, og viser dekning per språk. Krever at `npm run build` er kjørt først. |
| `npm run tekster -- --sjekk` | Kontrollerer ordbøkene uten å skrive noe. |
| `npm test` | Tester kalenderlesingen, datoreglene, påskefristen og den ferdige sida. |
| `npm run typesjekk` | Finner typefeil, også i skriptene på sidene. |
| `npm run uu` | Åpner alle sidene i en nettleser og kontrollerer universell utforming og bookingskjemaet. Oppsettet står øverst i `tests/nettleser/uu.mjs`. |
| `npm run og` | Lager delingsbildene (Facebook o.l.) i `public/images/og/`. Kjør etter bytte av foto eller logo. |
| `npm run bilder` | Lager responsive WebP-varianter av alle foto i `public/images/opt/`. Kjør når du legger inn nye bilder. |
| `npm run ikoner` | Lager app-ikonene i `public/` ut fra `public/favicon.svg`. |

De tre siste produserer filer som **sjekkes inn i repoet** — de kjøres manuelt ved
behov, ikke som del av bygget.

### GitHub Actions-workflows

| Workflow | Trigger | Gjør |
|----------|---------|------|
| `deploy.yml` | Push til `main` | Validerer navnelistene, bygger og deployer til GitHub Pages. Åpner en GitHub-sak ved feil |
| `build-check.yml` | Push til andre brancher + PR-er | Samme validering og bygg **uten** å deploye, pluss tester, oversettelseskontroll og typesjekk — fanger feil før merge til `main` |
| `update-availability.yml` | Cron (kl. xx:17 og xx:47) | Synker Outlook-kalenderen → `availability.json` (deployer kun ved reell endring) |
| `update-arrangementer.yml` | Cron (daglig) | Henter Fellesforbundets kurs + konferanser (Region Nord + landsdekkende, via WordPress-API) → `src/data/arrangementer.json`; vises på /aktuelt (commit trigger deploy) |

> Alle workflowene henter Node-versjonen fra `.node-version`.

---

## 10. Lokal utvikling

```bash
# Kopier miljøvariabler
cp .env.example .env
# Fyll inn PUBLIC_WEB3FORMS_KEY i .env

# Start utviklingsserver
npm run dev
# Åpner på http://localhost:4321/

# Bygg for produksjon
npm run build

# Forhåndsvis produksjonsbygg
npm run preview
```

### Manuell kjøring av kalendersynkronisering

```bash
CALENDAR_ICS_URL="<ics-lenken>" node scripts/update-availability.js
```

### Google Search Console — gjort

Satt opp 7.–8. sep. 2026: domene-eiendom `ffh143.no`, verifisert med DNS
TXT-post hos Cloudflare, og sitemapet meldt inn som
`https://ffh143.no/sitemap-index.xml`.

**Merk:** meld inn `sitemap-index.xml`, ikke `sitemap.xml`. Sistnevnte finnes
ikke og gir «Ugyldig adresse i nettstedskart». `sitemap-0.xml` fungerer også,
men indeksfila er den riktige å oppgi — da følger Google med hvis det senere
kommer flere sitemap-filer.

---

## Teknisk stack

| Komponent | Teknologi |
|-----------|-----------|
| Rammeverk | [Astro 7](https://astro.build) (statisk, Node 24) |
| Styling | Egen CSS + CSS-variabler (Tailwind fjernet — var ubrukt) |
| Skrift | **Inter** (brødtekst) + **Space Grotesk** (overskrifter) — begge **selv-hostet** woff2 (`src/fonts/`), ingen Google Fonts. Space Grotesk er fri erstatning for merkevarefonten Monument Grotesk |
| Ikoner | [Lucide](https://lucide.dev) — vendret inn som SVG (`src/icons/`), inlines via `Icon.astro` (ingen emoji, ingen CDN) |
| Kart | Google Maps **keyless embed** (`?q=…&output=embed`, ingen API-nøkkel) på Kontakt + Umbukta |
| Skjema-til-e-post | [Web3Forms](https://web3forms.com) |
| Hosting | GitHub Pages |
| CI/CD | GitHub Actions |
| Kalender | Microsoft Outlook (ICS) |
| Vær | MET Norway Locationforecast API |
| Webkamera | Statens vegvesen kamera-API |
| Bookings for Elsvatn | [inatur.no](https://www.inatur.no) (ekstern lenke) |

---

## Kontakt og support

**Kontoret (booking, drift):** avd143@fellesforbundet.org · 75 15 12 28  
**Adresse:** Søndre gate 13, 8624 Mo i Rana  
**Åpningstider:** 08:00–15:30

**Tekniske spørsmål om nettsiden:** T-Event v/ Mathias — [mathias@t-event.no](mailto:mathias@t-event.no) · 929 63 907

Alt som gjelder selve nettsiden (feil, endringer, utvikling, domene, GitHub, secrets) håndteres av T-Event. Kontoret håndterer booking og hyttedrift.

Sikkerhetssvakheter meldes privat til T-Event — se [SECURITY.md](SECURITY.md).

---

## Lisens og eierskap

**Proprietær — med enerett.** © 2025–2026 Tustervatn Eventservice
([org.nr. 931 764 632](https://virksomhet.brreg.no/nb/oppslag/enheter/931764632)),
kjent som «T-Event», v/ Mathias Tustervatn.

Kildekoden eies av T-Event. Fellesforbundet Helgeland avd. 143 har bruksrett til
nettsiden så lenge avtalen løper, men **ikke** eiendomsrett til koden.

Avdelingen kan selv redigere **innhold** — tekst, bilder og priser. **Alle andre
endringer** (kode, design, funksjonalitet, drift, integrasjoner) skal gå gjennom
T-Event. Domenet eies av avdelingen. Koden kan ikke kopieres, videreutvikles, overdras eller driftes av
tredjepart uten skriftlig avtale med T-Event. Eierskap kan kun erverves gjennom egen
kjøps-/overdragelsesavtale. Se [LICENSE](LICENSE) for fullstendige vilkår.

> ⚠️ **Dette repoet er offentlig kun for innsyn.** At koden kan ses eller lastes
> ned gir ingen rett til å bruke, kopiere, endre eller gjenbruke den. Dette er
> **ikke** åpen kildekode — all bruk utover det lisensen uttrykkelig tillater er forbudt.
