# AGENTS.md

Nettsida til Fellesforbundet Helgeland avd. 143 (ffh143.no): medlemsinfo og hytteutleie.
Statisk Astro 7, TypeScript og vanlig CSS. Ingen database eller server. Node-versjon
står i `.node-version`, pakker håndteres med npm. Skriv kommentarer, commits og svar på norsk.

**Push til `main` publiserer nettsida.** Jobb på en egen branch, og få ja fra eieren først.

## Kommandoer

| Kommando | Hva den gjør |
|---|---|
| `npm ci` | Installerer pakkene |
| `npm run build` | Validerer navnelista og bygger til `dist/` |
| `npm test` | Tester kalender, påskefrist, datoregler og ferdig side (krever `dist/`) |
| `npm run typesjekk` | `astro check`, også skriptene i .astro-filene |
| `npm run tekster` | Henter ut tekster og kopierer ordbøkene til `public/i18n/` (krever `dist/`) |
| `npm run tekster -- --sjekk` | Kontrollerer oversettelsene uten å endre noe |
| `npm run dev` | Lokal server på http://localhost:4321 |
| `npm run uu` | axe og booking i ekte nettleser. Eget oppsett øverst i `tests/nettleser/uu.mjs` |

Det finnes ingen linter. Ikke finn på en.

## Hvor ting ligger

- `src/pages/` – én fil per side. `src/layouts/Layout.astro` – felles ramme og CSP.
- `src/config.ts` – priser, kontonummer, kontaktinfo, lenker. Ikke skriv dem andre steder.
- `src/components/` – `BookingForm`, `Calendar`, `EasterSection`, `WeatherWidget` m.fl.
- `src/utils/skjema.ts` – innsending og feil for alle fire skjemaene.
- `src/utils/ledighet.ts` – hvilke datoer som kan bookes. `easter.ts` – påskefrist og perioder.
- `src/utils/samtykke.ts` og `captcha.ts` – samtykke til kart/Facebook, og hCaptcha.
- `src/i18n/` – språkbytte og ordbøker. `src/data/tillitsvalgte.json` – navnelista.
- `scripts/` – datahenting og verktøy. `.github/workflows/` – utrulling og faste jobber.

## Les før du endrer

- `VEDLIKEHOLD.md`, «Kjente fallgruver» – alltid før kodeendringer.
- `SPEC.md` – bevisste valg. Ikke «rett» noe som er begrunnet der.
- `SPRÅK.md` – før du rører synlig tekst. `ÅRSMØTE.md` – før du endrer navnelista.

## Arbeidsmåte

1. Les filene det gjelder. Er oppgaven mer enn triviell: skriv en plan på 3–5 linjer
   med filer og hvilke kontroller du skal kjøre.
2. Én oppgave per branch. Små endringer i samme stil som koden rundt. Ingen opprydding
   som ikke hører til oppgaven.
3. Endrer du norsk tekst: oppdater engelsk (`data-en` eller andre argument i `oversett()`),
   bygg, kjør `npm run tekster`, fyll inn alle språkene i `src/i18n/ordbok/`, kjør det igjen.
4. Interne lenker skal ha skråstrek til slutt: `/kontakt/`.
5. Se på resultatet i nettleseren, på mobil (390 px) og PC, når noe synlig er endret.

## Ferdig betyr

Alle disse avslutter med 0, i denne rekkefølgen:

```bash
npm run build
npm test
npm run typesjekk
npm run tekster -- --sjekk
```

Vis utskriften når du melder ferdig. Aldri hopp over, slå av eller omgå en test som feiler.
Si fra om det du ikke har testet, for eksempel ekte innsending av skjema.

## Aldri

- Publiser, push til `main` eller force-push uten et uttrykkelig ja.
- Legg dørkoden til hytta, passord, hemmelige lenker eller medlemsopplysninger i repoet. Det er offentlig.
- Les eller skriv ut `.env` og GitHub-secrets. Bruk `.env.example` som mal.
- Send ekte skjemaer i test. Fang opp `https://api.web3forms.com`, det går til kontoret.
- Rediger for hånd: `public/availability.json`, `src/data/arrangementer.json`, `public/i18n/`,
  `src/i18n/ordbok/_mal.json`, `package-lock.json`. De lages av skript.
- Endre `public/CNAME` eller slå på Cloudflare-proxy. Det tar ned sida.
- Kjør `npm audit fix --force`. Den nedgraderer Astro til versjon 5.
- Installer nye pakker uten å spørre.
- Endre priser, leievilkår, logo, bilder, navn eller `LICENSE` uten beskjed fra avdelingen.
- Skjul en feil med en stille reserveløsning. Vis den til brukeren eller la jobben feile.

## Står du fast

Feiler det samme to ganger: slutt å endre. Skriv ned kommandoen, hele feilmeldingen og to
mulige årsaker, og spør før tredje forsøk.
