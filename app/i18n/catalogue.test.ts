import { catalogueFromFiles } from "@firesio/app/i18n/core";
import { assertCatalogueComplete } from "@firesio/app/i18n/testing";
import { describe, expect, it } from "vitest";
import { FALLBACK_LANGUAGE, I18N, LAZY_CATALOGUE, translatorFor } from "./index";

const CATALOGUE = catalogueFromFiles(import.meta.glob("./locales/*/*.json", { eager: true }));

describe("the app's catalogue", () => {
  it("has every key of the source language in every language, with the same placeholders and plural forms", () => {
    expect(() => assertCatalogueComplete(CATALOGUE, { source: FALLBACK_LANGUAGE, languages: ["en", "es"], namespaces: ["app"] })).not.toThrow();
  });

  it("is two languages, the folders of app/i18n/locales", () => {
    expect([...I18N.languages].sort()).toEqual(["en", "es"]);
    expect([...LAZY_CATALOGUE.languages].sort()).toEqual(["en", "es"]);
  });

  it("never reads a Spanish request as English by accident, and a language it lacks as the fallback", () => {
    expect(I18N.negotiate("es-MX")).toBe("es");
    expect(I18N.negotiate("fr")).toBeNull();
    expect(I18N.choose(["fr", "es"])).toBe("es");
  });

  it("loads each language's translations lazily on demand", async () => {
    const en = await translatorFor(I18N, "en");
    const es = await translatorFor(I18N, "es");
    expect(en.t("home.contactSupport")).toBe("Contact support");
    expect(es.t("home.contactSupport")).toBe("Contactar con soporte");
  });
});
