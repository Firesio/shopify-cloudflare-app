import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { Link, redirect, useLoaderData } from "react-router";
import { installTarget } from "@firesio/app/shell";
import { languageMetaOf } from "@firesio/app/platforms/shopify/ui/language";
import { identity } from "~/core/identity";
import { firesio } from "~/firesio.server";

export const loader = ({ request }: LoaderFunctionArgs) => {
  const url = new URL(request.url);
  // Shopify sends merchants here with ?shop=... when they open the app from the admin: straight to the embedded app.
  if (url.searchParams.get("shop")) throw redirect(`/app?${url.searchParams.toString()}`);
  return { install: installTarget(firesio.services().env.SHOPIFY_APP_HANDLE) };
};

export const meta: MetaFunction = ({ matches }) => [{ title: identity.name }, { name: "description", content: "TODO: one sentence about what the app does." }, ...languageMetaOf(matches)];

/**
 * One way in: a link, never a field for a shop domain (Shopify forbids asking for it, App Store requirement 2.3.1). Listed on the
 * App Store it goes out to the listing; with no listing configured (development) it goes to /auth/login. Placeholder copy: a derived
 * app writes its own.
 */
export default function Landing() {
  const { install } = useLoaderData<typeof loader>();
  return (
    <section className="section">
      <div className="container stack--lg center">
        <p className="eyebrow">TODO: category</p>
        <h1>TODO: what your app does, in one line</h1>
        <p className="lead">TODO: the follow-up sentence: who it is for and why it matters.</p>
        {install.kind === "appStore" ? (
          <a href={install.url} className="btn btn--primary" rel="noopener">Install from the Shopify App Store</a>
        ) : (
          <Link to="/auth/login" className="btn btn--primary">Install on Shopify</Link>
        )}
      </div>
    </section>
  );
}
