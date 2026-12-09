import { contactContext, contactLabelsOf } from "@firesio/app/platforms/shopify/ui/support";
import Contact from "@firesio/app/platforms/shopify/ui/support/contact";
import { languageMetaOf } from "@firesio/app/platforms/shopify/ui/language";
import type { MetaFunction, MiddlewareFunction } from "react-router";
import { identity } from "~/core/identity";
import { firesio } from "~/firesio.server";
import { translatorFor } from "~/i18n/request.server";

/**
 * The public contact form is the library's route module: its `loader` and `action` (the honeypot, the field checks, the rate limit,
 * Turnstile, the inbox; a body whose declared length is over 64 KB is refused with 413 before it is read) with this app's words and
 * Turnstile key, set per request. `service` is null while support is off (`support: false` in firesio.server.ts) and the page then
 * answers 503. Only the frame around the form is the app's: the placeholder below goes when the real help text is written.
 */
export { action, loader } from "@firesio/app/platforms/shopify/ui/support/contact";

export const middleware: MiddlewareFunction[] = [
  async ({ context, request }, next) => {
    const { contact, i18n, supportTurnstileSiteKey } = firesio.services();
    // The form's words are the catalogue's (`firesio:contact.*`, English, Spanish and German from the package; the app's `firesio.json` swaps any), in the language of the address.
    // The widget's site key is the preset's (`support.turnstile`, default the two vars).
    const translator = await translatorFor(i18n, firesio.addressLanguage(request));
    context.set(contactContext, { service: contact, labels: contactLabelsOf(translator), turnstileSiteKey: supportTurnstileSiteKey });
    return next();
  },
];

export const meta: MetaFunction = ({ matches }) => [{ title: `Support - ${identity.name}` }, ...languageMetaOf(matches)];

/** The public support page: the App Store checklist expects real support resources linked from the listing. */
export default function Support() {
  return (
    <section className="section">
      <div className="prose stack">
        <h1>Support</h1>
        <p className="muted">Help with {identity.name}</p>
        <p className="notice notice--warning">Placeholder. Replace with real, Shopify-specific help: setup steps, common problems and how to reach you.</p>
        <Contact />
      </div>
    </section>
  );
}
