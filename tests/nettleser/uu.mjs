// Åpner alle sidene i en ekte nettleser og kontrollerer universell utforming
// (axe), konsollfeil og bookingskjemaet. Kjøres for hånd før større endringer:
//
//   (cd tests/nettleser && npm install && npx playwright install chromium)   # første gang
//   npm run build && npm run uu
//
// Ingenting sendes: alle kall ut av sida blokkeres, også skjemaene.
//
// axe finner ikke alt. Tastaturgangen i kalenderen, fokus etter skjemafeil og
// opplesing i skjermleser må fortsatt prøves for hånd.

import { createServer } from 'node:http';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, extname } from 'node:path';

const require = createRequire(import.meta.url);
let chromium, axe;
try {
  ({ chromium } = require('playwright'));
  axe = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
} catch {
  console.error('\n✖ Playwright eller axe-core mangler. Kjør først:\n' +
    '  (cd tests/nettleser && npm install && npx playwright install chromium)\n');
  process.exit(1);
}

const DIST = process.env.DIST || join(import.meta.dirname, '..', '..', 'dist');
const TYPER = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2',
};
const server = createServer((req, res) => {
  const sti = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  try {
    const fil = join(DIST, sti.endsWith('/') ? `${sti}index.html` : sti);
    const innhold = readFileSync(fil);
    res.writeHead(200, { 'Content-Type': TYPER[extname(fil)] ?? 'application/octet-stream' }).end(innhold);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise(klar => server.listen(0, '127.0.0.1', klar));
const ROT = `http://127.0.0.1:${server.address().port}`;

const sider = readdirSync(DIST, { recursive: true, encoding: 'utf8' })
  .filter(f => f.endsWith('.html'))
  .map(f => '/' + f.replace(/index\.html$/, ''));
const BREDDER = [{ width: 375, height: 812 }, { width: 1440, height: 900 }];

// funn → hvor det ble sett. Toppen er lik på alle sider, så samme funn slås sammen.
const feil = new Map();
const meld = (hva, hvor) => feil.set(hva, (feil.get(hva) ?? new Set()).add(hvor));
const nettleser = await chromium.launch();

async function apne(side, viewport) {
  const kontekst = await nettleser.newContext({ viewport, bypassCSP: true, reducedMotion: 'reduce', locale: 'nb-NO' });
  kontekst.setDefaultTimeout(8000);
  const ark = await kontekst.newPage();
  await ark.route(url => url.origin !== ROT, rute => rute.abort());
  await ark.addInitScript(() => localStorage.setItem('samtykke', 'nodvendig'));
  ark.on('pageerror', e => meld(`skriptfeil: ${e.message}`, side));
  await ark.goto(ROT + side, { waitUntil: 'load' });
  return ark;
}

async function kjorAxe(ark, hvor) {
  await ark.addScriptTag({ content: axe });
  const brudd = await ark.evaluate(async () => {
    const { violations } = await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] });
    return violations.flatMap(v => v.nodes.map(n => `${v.id}: ${n.html.slice(0, 110)}`));
  });
  for (const b of brudd) meld(b, hvor);
}

// ── Alle sider, med trekkspill åpne og feilmeldingene i skjemaene synlige ──
for (const viewport of BREDDER) {
  await Promise.all(sider.map(async side => {
    const ark = await apne(side, viewport);
    const hvor = `${side} (${viewport.width} px)`;
    await kjorAxe(ark, hvor);
    await ark.evaluate(() => document.querySelectorAll('details').forEach(d => { d.open = true; }));
    for (const knapp of await ark.locator('form button[type="submit"]').all()) {
      if (await knapp.isVisible()) await knapp.click();
    }
    await kjorAxe(ark, `${hvor}, med skjemafeil`);
    await ark.context().close();
  }));
}

// ── Menyen på mobil ──
{
  const ark = await apne('/', BREDDER[0]);
  await ark.click('#nav-toggle');
  await kjorAxe(ark, 'menyen');
  await ark.context().close();
}

// ── Booking: ledig periode får riktig pris, opptatt dato og påske avvises ──
{
  const ark = await apne('/umbukta/', BREDDER[1]);
  const krev = (ok, tekst) => { if (!ok) meld(tekst, 'booking'); };
  const verdi = id => ark.inputValue(`#booking-${id}`);
  const velg = async (fra, til) => {
    await ark.fill('#booking-fra', fra);
    await ark.fill('#booking-til', til);
    await ark.locator('#booking-til').blur();
  };
  await ark.waitForSelector('#cal-grid .day.ledig, #cal-grid .day.fortid');

  await ark.check('input[name="prisgruppe"][value="FF"]');

  // Juli om to år: langt nok fram til at ingen booking ligger der, og aldri påske.
  const ar = new Date().getFullYear() + 2;
  await velg(`${ar}-07-10`, `${ar}-07-13`);
  const tall = tekst => (tekst.replace(/[\s\u00a0\u202f]/g, '').match(/\d+/g) ?? []).map(Number);
  const [dogn, sats] = tall(await ark.innerText('#pris-detalj'));
  const [sum] = tall(await ark.innerText('#pris-total'));
  krev(dogn === 3 && sum === dogn * sats, `3 døgn ga ${dogn} døgn × ${sats} = ${sum}`);

  // Bla framover til første gule dag. Den skal ikke kunne skrives inn i skjemaet.
  const paske = await ark.evaluate(async () => {
    for (let i = 0; i < 18; i++) {
      const dag = document.querySelector('#cal-grid .day.lodd');
      if (dag) return dag.dataset.date;
      document.getElementById('cal-next').click();
      await new Promise(requestAnimationFrame);
    }
    return null;
  });
  krev(paske, 'fant ingen gule påskedager i kalenderen');
  if (paske) {
    await velg(paske, paske);
    krev(await verdi('fra') === '', `påskedatoen ${paske} ble stående i skjemaet`);
  }

  const { bookedDates } = JSON.parse(readFileSync(join(DIST, 'availability.json'), 'utf8'));
  const idag = new Date().toISOString().slice(0, 10);
  const opptatt = bookedDates.find(d => d > idag);
  if (opptatt) {
    await velg(opptatt, opptatt);
    await ark.click('#booking-submit');
    krev(await verdi('fra') === '' || await ark.locator('#err-fra, #err-til').filter({ hasText: /\S/ }).count() > 0,
      `den opptatte datoen ${opptatt} ga ingen feilmelding`);
  }
  await ark.context().close();
}

await nettleser.close();
server.close();

if (feil.size) {
  console.error(`\n✖ ${feil.size} funn:`);
  for (const [hva, hvor] of feil) {
    const steder = [...hvor];
    console.error(`  • ${hva}\n      ${steder.slice(0, 3).join('; ')}${steder.length > 3 ? ` og ${steder.length - 3} til` : ''}`);
  }
  process.exit(1);
}
console.log(`\n✓ ${sider.length} sider i ${BREDDER.length} bredder uten funn.\n`);
