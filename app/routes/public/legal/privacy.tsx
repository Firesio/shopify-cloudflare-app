import { languageMetaOf } from "@firesio/app/platforms/shopify/ui/language";
import type { MetaFunction } from "react-router";
import { identity } from "~/core/identity";

export const meta: MetaFunction = ({ matches }) => [{ title: `Privacy policy - ${identity.name}` }, ...languageMetaOf(matches)];

/**
 * Placeholder text a derived app replaces with its own policy (`docs/LEGAL_TEMPLATE.md`). The "Product usage data" paragraph is REQUIRED (Insights measures the admin from the first deploy,
 * `docs/INSIGHTS.md`): keep it, in every language the app ships (this page is English only; the Spanish wording is in `LEGAL_TEMPLATE.md`).
 */
export default function Privacy() {
  return (
    <section className="section">
      <div className="prose stack">
        <h1>Privacy policy</h1>
        <p className="notice notice--warning">Placeholder. Replace with the policy your lawyer approved before submitting the app for review.</p>
        <p>TODO: who {identity.companyName} is, what data {identity.name} stores about a store and its team, why, for how long, who it is shared with, and how a merchant asks for its deletion.</p>
        <h2>Product usage data</h2>
        <p>
          To keep the app working and improve it, we record which features of the app are used and the technical errors that happen in it. This covers the pages opened, the buttons and links used (by their technical
          name, never by their text), how fast pages load, and error reports (the kind of error and where in the code, never the content of a message). The data is linked to your store and to a pseudonymous
          identifier of the person using the app, which we cannot turn back into a name or an email without a secret key we hold. We do not record what you type, the values of any field, the content of your store&apos;s
          products, orders or customers, or any data of your customers, and the app sets no tracking cookies. The data is stored with Cloudflare, our hosting provider, and is not shared with any other third party or
          used for advertising. Raw events are kept for about three months; daily totals per store are kept until your store&apos;s data is erased after you uninstall the app.
        </p>
        <p>Effective {identity.legal.effectiveDate}. {identity.legal.address}.</p>
      </div>
    </section>
  );
}
