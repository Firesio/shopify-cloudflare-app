import type { Permission } from "~/core/members";

/** One entry in the embedded admin's sidebar (`AppNav`) and idle module warmer (`useRoutePrefetch`). */
export interface AdminNavItem {
  readonly href: string;
  readonly labelKey: "home" | "support" | "plan" | "team" | "settings";
  readonly permission?: Permission;
  readonly home?: true;
}

/**
 * Single source of truth for the embedded admin sidebar links: `AppNav` renders them and `useRoutePrefetch` warms them on idle
 * (because `<s-app-nav>` lives in the Shopify Admin parent window outside the iframe, where hover listeners never fire).
 */
export const ADMIN_NAV_ITEMS: readonly AdminNavItem[] = [
  { href: "/app", labelKey: "home", home: true },
  { href: "/app/support", labelKey: "support" },
  { href: "/app/plans", labelKey: "plan", permission: "billing:manage" },
  { href: "/app/members", labelKey: "team", permission: "members:manage" },
  { href: "/app/settings", labelKey: "settings", permission: "app:manage" },
];

/** Sidebar destinations the current member may open, in nav order. */
export function sidebarPathsOf(permissions: readonly Permission[]): readonly string[] {
  return ADMIN_NAV_ITEMS.filter((item) => item.permission === undefined || permissions.includes(item.permission)).map((item) => item.href);
}

/** Every admin route that renders a static-first 1-to-1 skeleton during client-side navigation. */
export type AdminSkeletonRoute =
  | "home"
  | "support-list"
  | "support-new"
  | "support-thread"
  | "plans"
  | "members-team"
  | "members-detail"
  | "settings"
  | "settings-history"
  | "phone";

const EXACT_ROUTES: Readonly<Record<string, AdminSkeletonRoute>> = {
  "/app": "home",
  "/app/support": "support-list",
  "/app/support/new": "support-new",
  "/app/plans": "plans",
  "/app/members": "members-team",
  "/app/settings": "settings",
  "/app/settings/history": "settings-history",
  "/app/phone": "phone",
};

const PREFIX_ROUTES: readonly (readonly [string, AdminSkeletonRoute])[] = [
  ["/app/support/", "support-thread"],
  ["/app/members/", "members-detail"],
];

/** Maps an `/app/...` pathname to its exact static-first skeleton route, or `null` for refusal/unknown paths. */
export function skeletonRouteOf(pathname: string): AdminSkeletonRoute | null {
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  const exact = EXACT_ROUTES[normalized];
  if (exact !== undefined) return exact;
  for (const [prefix, route] of PREFIX_ROUTES) {
    if (normalized.startsWith(prefix) && normalized.length > prefix.length && !normalized.slice(prefix.length).includes("/")) {
      return route;
    }
  }
  return null;
}
