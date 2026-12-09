import { loadPackageWords } from "@firesio/app/i18n";
import { catalogueLoadersFromFiles, createLazyI18n, takeChoices, type I18n, type Translator, type TranslatorRequest } from "@firesio/app/i18n/core";
import { PACKAGE_WORDS_EN } from "@firesio/app/i18n/words/en";
import { PACKAGE_WORDS_ES } from "@firesio/app/i18n/words/es";

/**
 * The app's words (`@firesio/app/i18n`): ONE lazy catalogue for the pages and the mail, `locales/<language>/<namespace>.json`. The app's languages ARE
 * its folders (English and Spanish here); each language's JSON is loaded dynamically on demand instead of eagerly parsed at Worker cold start. A key without
 * `ns:` is read from `app.json`, and `firesio.json` of a language would swap a word of the package's own pages by key. `app/firesio.server.ts` hands `I18N`
 * itself to `createFiresio({ i18n: I18N })` (built ONCE: the preset uses the instance as it is); the root loader reads the request's language with the same
 * instance (`localeIn(I18N)`), so the document, the pages and the mail can never disagree.
 * What `createLazyI18n` takes is set HERE, never on `createFiresio`: `choose: takeChoices` (ICU plural/select, for the app's words and the package's; the
 * preset's options path always added it, so an instance must too), `words` for the app's shipped languages so startup editable-mail defaults resolve
 * synchronously without eagerly bundling unused package languages, `loadWords: loadPackageWords` for any additional language on demand, and `layers` when an
 * app adds merchants' edits. `words.ts` declares the namespaces (audience and places) and `words.test.ts` holds that declaration to the catalogue.
 *
 * A new language is a folder with the same keys (`assertCatalogueComplete` in `catalogue.test.ts` fails until every key, placeholder and plural
 * form is there). Placeholders are `{{x}}`; a count picks its plural form (`key_one`, `key_other`).
 */
export const LAZY_CATALOGUE = catalogueLoadersFromFiles(import.meta.glob("./locales/*/*.json"));

/** The language every text is complete in, and where a missing text is looked up next. */
export const FALLBACK_LANGUAGE = "en";

/** The catalogue as a lazy negotiator (`localeIn(I18N)` picks the request's language among the folders): immutable, safe at module scope. */
export const I18N = createLazyI18n({
  lazyCatalogue: LAZY_CATALOGUE,
  words: { ...PACKAGE_WORDS_EN, ...PACKAGE_WORDS_ES },
  loadWords: loadPackageWords,
  fallback: FALLBACK_LANGUAGE,
  choose: takeChoices,
});

/** Loads the negotiated language chain on demand when `i18n` is lazy, falling back to the sync `translator` otherwise. */
export function translatorFor(i18n: Pick<I18n, "translator" | "loadTranslator">, locale: string, request?: TranslatorRequest): Promise<Translator> {
  return i18n.loadTranslator === undefined ? Promise.resolve(i18n.translator(locale, request)) : i18n.loadTranslator(locale, request);
}
