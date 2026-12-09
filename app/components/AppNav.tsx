import { Fragment } from "react";
import type { Permission } from "~/core/members";
import { ADMIN_NAV_ITEMS } from "~/core/nav-skeleton";
import type { NavLabels } from "~/i18n/labels";

/**
 * The embedded app's navigation menu. Driven by `ADMIN_NAV_ITEMS` (`app/core/nav-skeleton.ts`) so the sidebar links and the
 * idle module warmer (`useRoutePrefetch`) share one list. A link the person cannot open is not offered; each page still checks
 * its own permission on the server.
 */
export function AppNav({ permissions, labels }: { readonly permissions: readonly Permission[]; readonly labels: NavLabels }) {
  const can = (permission: Permission | undefined) => permission === undefined || permissions.includes(permission);
  return (
    <s-app-nav>
      {ADMIN_NAV_ITEMS.filter((item) => can(item.permission)).map((item) => (
        <Fragment key={item.href}>
          <s-link href={item.href} {...(item.home ? { rel: "home" } : {})}>
            {labels[item.labelKey]}
          </s-link>
        </Fragment>
      ))}
    </s-app-nav>
  );
}
