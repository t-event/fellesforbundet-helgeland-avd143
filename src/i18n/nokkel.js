// Ordboknøkkelen er den norske teksten med normalisert mellomrom og avkodede
// entiteter. Nettleseren og scripts/hent-tekster.mjs MÅ lage nøyaktig samme
// nøkkel, ellers faller teksten stille tilbake til norsk. Derfor ligger regelen
// bare her — i vanlig JavaScript, så Node-skriptet kan importere den.
//
// - Astro setter data-astro-cid-… på elementer for å scope CSS. Hashen endres
//   hver gang stilene i komponenten endres, så den må ut av nøkkelen.
// - Myk bindestrek og hardt mellomrom står som entiteter i HTML-kilden, men
//   som tegn i innerHTML.
// - &amp; avkodes SIST. Gjøres det først, blir «&amp;shy;» til «&shy;» og
//   deretter strippet som myk bindestrek.

/**
 * @param {string} s
 * @returns {string}
 */
export const nokkel = s =>
  s.replace(/\s*data-astro-cid-[\w-]+(?:="[^"]*")?/g, '')
   .replace(/&shy;|\u00ad/g, '')
   .replace(/&nbsp;|\u00a0/g, ' ')
   .replace(/&amp;/g, '&')
   .replace(/\s+/g, ' ').trim();
