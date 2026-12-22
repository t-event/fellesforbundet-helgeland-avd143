// Datoene i kurslista. Brukes både når sida bygges og ved språkbytte i nettleseren.
// Månedene kommer fra Intl, så de stemmer på alle språk.

/** «jan». Lang form som kortes ned, for den korte er et tall på litauisk («01»). */
export const manedKort = (dato: string, locale: string) =>
  new Date(dato).toLocaleDateString(locale, { month: 'long' }).slice(0, 3);

/** «25.–26. januar 2027», eller bare én dato når arrangementet varer én dag. */
export const periode = (fra: string, til: string, locale: string) =>
  new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' })
    .formatRange(new Date(fra), new Date(til));
