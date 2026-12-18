import { unmountedPackageRoutes } from "@firesio/app/preset/routes";
import type { RouteConfigEntry } from "@react-router/dev/routes";
import { matchRoutes, type RouteObject } from "react-router";
import { describe, expect, it } from "vitest";
import { SUPPORT_UPLOAD_PATH } from "@firesio/app/shell";
import { REFUSAL_PATHS } from "~/core/paths";
import routes from "~/routes";

interface Mounted {
  /** The address the route answers, from the root. */
  readonly path: string;
  /** The files of the routes around it, outermost first (their middleware runs before it). */
  readonly parents: readonly string[];
}

/** Every route file of the table with its full address and the layouts it sits under. */
function mounted(entries: readonly RouteConfigEntry[], base = "", parents: readonly string[] = []): Map<string, Mounted> {
  const found = new Map<string, Mounted>();
  for (const entry of entries) {
    const path = entry.path === undefined ? base : `${base}/${entry.path}`;
    found.set(entry.file, { path: path === "" ? "/" : path, parents });
    for (const [file, child] of mounted(entry.children ?? [], path, [...parents, entry.file])) found.set(file, child);
  }
  return found;
}

function toRouteObject(entry: RouteConfigEntry): RouteObject {
  const id = `${entry.file}:${entry.path ?? ""}:${entry.index === true ? "index" : ""}`;
  if (entry.index === true) return { id, index: true };
  return { id, path: entry.path, children: entry.children?.map(toRouteObject) };
}

/** Whether a page of the app, not the admin's catch-all splat, answers an address. */
function answeredByAPage(address: string): boolean {
  const matches = matchRoutes(routes.map(toRouteObject), address);
  return matches !== null && matches.at(-1)?.route.path !== "*";
}

describe("app/routes.ts", () => {
  // The package's pages build their links from the `paths` option (a team table links every name to `${members}/:memberId`, the support list to `${support}/new`),
  // and the app mounts the routes: nothing else joins the two. An app that mounted a person's page elsewhere got "page does not exist" on every click (a merchant, 2026-12-17).
  it("mounts every address the package's pages link to, at the paths firesio.server.ts gives it", () => {
    expect(unmountedPackageRoutes({ supportUpload: SUPPORT_UPLOAD_PATH, ...REFUSAL_PATHS }, answeredByAPage)).toEqual([]);
  });

  it("mounts the support file staging route at paths.supportUpload, under the /app layout (its middleware authenticates first)", () => {
    const upload = mounted(routes).get("routes/app/support/upload.ts");
    expect(upload?.path).toBe(SUPPORT_UPLOAD_PATH);
    expect(upload?.parents).toContain("routes/app/layout.tsx");
  });

  it("mounts no route for the legacy Web Vitals report: Insights' reporter sends vitals as $vital to the Worker's door", () => {
    const files = [...mounted(routes).keys()];
    expect(files).not.toContain("routes/app/vitals.ts");
    expect(files.filter((file) => /vitals/i.test(file))).toEqual([]);
    expect([...mounted(routes).values()].map((route) => route.path)).not.toContain("/app/vitals");
  });

  it("leaves the Insights door to the Worker: nothing in the table answers /_firesio, so `firesio.fetch` takes it before the router", () => {
    // The door is `POST /_firesio/insights` (`@firesio/app` 7.3), answered inside `firesio.fetch`; `workers/insights.e2e.test.ts` calls it through the real Worker.
    // The `/_firesio` prefix is the package's: a route of the app there would claim an address the package owns.
    const paths = [...mounted(routes).values()].map((route) => route.path);
    expect(paths.filter((path) => path.startsWith("/_firesio"))).toEqual([]);
  });

  it.each([
    ["routes/app/blocked.tsx", "blocked", "/app/blocked"],
    ["routes/app/request-access.ts", "requestAccess", "/app/request-access"],
  ] as const)("mounts %s under the /app layout at paths.%s, which firesio.server.ts sets to the same address", (file, option, address) => {
    const page = mounted(routes).get(file);
    expect(page?.path).toBe(address);
    expect(page?.parents).toContain("routes/app/layout.tsx");
    expect(REFUSAL_PATHS[option]).toBe(address);
  });
});
