import { matchRoutes, type RouteObject } from "react-router";

/**
 * Pure route-module manifest lookup for speculative JS module preloading (`<link rel="modulepreload">`).
 *
 * Only JS modules are ever prefetched — never `.data` loader fetches, which require the App Bridge session token that
 * browser `<link rel="prefetch">` requests cannot attach.
 */
interface ManifestRoute {
  readonly id: string;
  readonly parentId: string | undefined;
  readonly path: string | undefined;
  readonly index: boolean;
  readonly module: string;
  readonly imports: readonly string[];
}

export interface RouteManifest {
  readonly routes: ReadonlyMap<string, ManifestRoute>;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;
const stringOrUndefined = (value: unknown): string | undefined => (typeof value === "string" ? value : undefined);

function routeOf(value: unknown): ManifestRoute | null {
  if (!isRecord(value)) return null;
  const { id, module, imports } = value;
  if (typeof id !== "string" || typeof module !== "string") return null;
  return {
    id,
    parentId: stringOrUndefined(value["parentId"]),
    path: stringOrUndefined(value["path"]),
    index: value["index"] === true,
    module,
    imports: Array.isArray(imports) ? imports.filter((entry): entry is string => typeof entry === "string") : [],
  };
}

/** Parses `window.__reactRouterManifest` defensively; returns `null` in Vite dev mode or when absent. */
export function readManifest(value: unknown): RouteManifest | null {
  if (!isRecord(value) || !isRecord(value["routes"])) return null;
  const routes = new Map<string, ManifestRoute>();
  for (const entry of Object.values(value["routes"])) {
    const route = routeOf(entry);
    if (route !== null) routes.set(route.id, route);
  }
  return routes.size === 0 ? null : { routes };
}

function toObjects(manifest: RouteManifest, parentId: string | undefined): RouteObject[] {
  return [...manifest.routes.values()]
    .filter((route) => route.parentId === parentId)
    .map((route): RouteObject => {
      if (route.index) return { id: route.id, index: true };
      return { id: route.id, ...(route.path === undefined ? {} : { path: route.path }), children: toObjects(manifest, route.id) };
    });
}

/** Returns the deduplicated module + import URLs for every matched route of `pathname`, layout first. */
export function modulesForPath(manifest: RouteManifest, pathname: string): readonly string[] {
  const matches = matchRoutes(toObjects(manifest, undefined), pathname) ?? [];
  const files = new Set<string>();
  for (const match of matches) {
    const route = manifest.routes.get(match.route.id ?? "");
    if (route === undefined) continue;
    files.add(route.module);
    for (const file of route.imports) files.add(file);
  }
  return [...files];
}

/** Returns the normalized same-origin `/app` pathname for a link `href`, or `null` for external/hash/non-admin links. */
export function prefetchablePath(href: string | null, origin: string): string | null {
  if (href === null || href === "" || href.startsWith("#") || !URL.canParse(href, origin)) return null;
  const url = new URL(href, origin);
  if (url.origin !== origin) return null;
  if (url.pathname !== "/app" && !url.pathname.startsWith("/app/")) return null;
  return url.pathname;
}
