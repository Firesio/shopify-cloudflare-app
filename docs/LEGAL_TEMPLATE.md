# Legal Content Template

This template is operational guidance, not legal advice. Replace every
`TODO:` value before production release. Have qualified counsel review final
privacy and terms content for jurisdictions where you operate or sell.

## Required Identity

Fill `app/core/identity.ts` and the public legal pages (`app/routes/public/legal/`) with:

| Field | Required value |
| --- | --- |
| App name | `TODO: <merchant-facing app name>` |
| Legal entity | `TODO: <registered company or individual>` |
| Privacy contact | `TODO: <monitored email>` |
| Physical address | `TODO: <address if required>` |
| Effective date | `TODO: YYYY-MM-DD` |

## Privacy Policy Inventory

For each data type, complete this row before launch. Do not state that data is
not collected if logs, support tickets, sessions, analytics, AI, or a vendor
receive it.

| Data category | Source | Purpose | Storage region | Retention | Recipient/subprocessor | Lawful basis / authority |
| --- | --- | --- | --- | --- | --- | --- |
| `TODO: merchant account data` | `TODO: Shopify` | `TODO: provide app` | `TODO:` | `TODO:` | `TODO:` | `TODO:` |
| `TODO: support data` | `TODO: merchant` | `TODO: answer support` | `TODO:` | `TODO:` | `TODO:` | `TODO:` |
| `TODO: customer data, if any` | `TODO:` | `TODO:` | `TODO:` | `TODO:` | `TODO:` | `TODO:` |
| Product usage data (REQUIRED, Insights: `docs/INSIGHTS.md`) | The embedded admin's browser collector and the Worker | Know which features are used and fix technical errors | Cloudflare (Analytics Engine) and the operator's internal portal | About three months for raw events; daily counts per shop until the shop is erased | Cloudflare as processor; no analytics vendor, no third party | `TODO: counsel decides (usually legitimate interest)` |

Document every processor separately: Shopify, Cloudflare, email provider,
analytics provider, support provider, and AI provider. Name service, role,
region, data categories, and current privacy/DPA URL.

## Product usage data (required paragraph, in every language the app ships)

The package measures how the embedded admin is used (`docs/INSIGHTS.md`), so the privacy page MUST carry a paragraph about it, translated into every language the app ships
(the template ships English and Spanish; add the same paragraph to each language you add). It is accurate for the template as it is: if the app turns Insights off, adds a processor
or keeps the data longer, change the paragraph with it. Have counsel approve the final wording.

English:

> **Product usage data.** To keep the app working and improve it, we record which features of the app are used and the technical errors that happen in it. This covers the pages
> opened, the buttons and links used (by their technical name, never by their text), how fast pages load, and error reports (the kind of error and where in the code, never the
> content of a message). The data is linked to your store and to a pseudonymous identifier of the person using the app, which we cannot turn back into a name or an email without
> a secret key we hold. We do not record what you type, the values of any field, the content of your store's products, orders or customers, or any data of your customers, and the app
> sets no tracking cookies. The data is stored with Cloudflare, our hosting provider, and is not shared with any other third party or used for advertising. Raw events are kept for
> about three months; daily totals per store are kept until your store's data is erased after you uninstall the app.

Spanish:

> **Datos de uso del producto.** Para que la aplicación funcione y para mejorarla, registramos qué funciones de la aplicación se usan y los errores técnicos que ocurren en ella. Esto incluye
> las páginas abiertas, los botones y enlaces utilizados (por su nombre técnico, nunca por su texto), la rapidez de carga de las páginas y los informes de errores (el tipo de error y
> en qué parte del código, nunca el contenido de un mensaje). Los datos se asocian a su tienda y a un identificador seudónimo de la persona que usa la aplicación, que no podemos convertir
> en un nombre ni en un correo electrónico sin una clave secreta que solo nosotros tenemos. No registramos lo que usted escribe, los valores de ningún campo, el contenido de los productos,
> pedidos o clientes de su tienda, ni datos de sus clientes, y la aplicación no utiliza cookies de seguimiento. Los datos se almacenan en Cloudflare, nuestro proveedor de alojamiento, y no se
> comparten con ningún otro tercero ni se usan con fines publicitarios. Los eventos sin procesar se conservan unos tres meses; los totales diarios por tienda se conservan hasta que se
> borran los datos de su tienda tras desinstalar la aplicación.

## Privacy Sections

- **Collection:** list exact fields, not labels such as "usage data".
- **Use:** map each category to a feature; state training/profiling/automated
  decision use explicitly.
- **Sharing:** list every vendor and why it receives data.
- **Retention:** give event and deletion rules. Include `shop/redact` workflow, and how long a support conversation no shop owns
  (a stranger's mail, the public form) is kept: `UNASSIGNED_CONVERSATION_DAYS` in `app/core/retention.ts` (365 days after its last
  message or close in the template), after which the daily cron erases it with its messages and files.
- **Security:** state only controls actually enabled: TLS, encryption at rest,
  least privilege, incident process, access review.
- **Rights:** give contact route, identity verification process, response target,
  and Shopify compliance webhook behavior.
- **Changes:** state notice channel and effective-date process.

## Terms Sections

- **Agreement:** name parties and acceptance mechanism.
- **Service:** describe real product, exclusions, and merchant responsibility.
- **Billing:** match Managed Pricing handles, currencies, trials, cancellation,
  refunds, and tax treatment.
- **Support/availability:** state only support hours and SLA actually offered.
- **Liability, warranties, law:** counsel-reviewed jurisdiction-specific text.
- **Termination:** state merchant/export/deletion behavior and retention limits.

## Release Checklist

- [ ] No `TODO:` remains in public legal, support, pricing, app name, or plans.
- [ ] Privacy inventory covers every D1/KV/R2 row and external processor.
- [ ] The privacy page has the "Product usage data" paragraph above, in EVERY language the app ships (Insights collects usage and error data from the admin).
- [ ] Managed Pricing plan handles match Partner Dashboard configuration.
- [ ] Contact inbox is monitored and physical address is correct where required.
- [ ] Counsel approved final privacy policy and terms.
- [ ] `npm run check:placeholders` passes only with completed production config.
