import type { RouteConfigEntry } from "@react-router/dev/routes";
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

describe("app/routes.ts", () => {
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
