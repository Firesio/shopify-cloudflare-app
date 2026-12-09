import { describe, expect, it } from "vitest";
import { modulesForPath, prefetchablePath, readManifest } from "./route-prefetch";

const SAMPLE_MANIFEST = {
  routes: {
    root: { id: "root", module: "/assets/root.js", imports: ["/assets/chunk-shared.js"] },
    "routes/app/layout": { id: "routes/app/layout", parentId: "root", path: "app", module: "/assets/layout.js", imports: ["/assets/chunk-shared.js"] },
    "routes/app/home": { id: "routes/app/home", parentId: "routes/app/layout", index: true, module: "/assets/home.js", imports: ["/assets/home-dep.js"] },
    "routes/app/plans": { id: "routes/app/plans", parentId: "routes/app/layout", path: "plans", module: "/assets/plans.js", imports: [] },
    "routes/app/support/thread": { id: "routes/app/support/thread", parentId: "routes/app/layout", path: "support/:ticketId", module: "/assets/thread.js", imports: ["/assets/support.js"] },
  },
};

describe("readManifest and modulesForPath", () => {
  it("returns null when the manifest is missing or malformed (e.g. Vite dev mode)", () => {
    expect(readManifest(undefined)).toBeNull();
    expect(readManifest(null)).toBeNull();
    expect(readManifest({ routes: {} })).toBeNull();
  });

  it("resolves deduplicated module and import URLs for index, static, and dynamic admin routes", () => {
    const manifest = readManifest(SAMPLE_MANIFEST);
    expect(manifest).not.toBeNull();
    if (manifest === null) return;
    expect(modulesForPath(manifest, "/app")).toEqual(["/assets/root.js", "/assets/chunk-shared.js", "/assets/layout.js", "/assets/home.js", "/assets/home-dep.js"]);
    expect(modulesForPath(manifest, "/app/plans")).toEqual(["/assets/root.js", "/assets/chunk-shared.js", "/assets/layout.js", "/assets/plans.js"]);
    expect(modulesForPath(manifest, "/app/support/tkt_1")).toEqual(["/assets/root.js", "/assets/chunk-shared.js", "/assets/layout.js", "/assets/thread.js", "/assets/support.js"]);
  });
});

describe("prefetchablePath", () => {
  it("accepts only same-origin /app paths and strips query strings", () => {
    expect(prefetchablePath("/app", "https://app.test")).toBe("/app");
    expect(prefetchablePath("/app/plans?shop=a.myshopify.com", "https://app.test")).toBe("/app/plans");
    expect(prefetchablePath("https://app.test/app/settings#general", "https://app.test")).toBe("/app/settings");
  });

  it("rejects external origins, hashes, and non-admin paths", () => {
    expect(prefetchablePath(null, "https://app.test")).toBeNull();
    expect(prefetchablePath("", "https://app.test")).toBeNull();
    expect(prefetchablePath("#section", "https://app.test")).toBeNull();
    expect(prefetchablePath("/", "https://app.test")).toBeNull();
    expect(prefetchablePath("/app-other", "https://app.test")).toBeNull();
    expect(prefetchablePath("https://evil.test/app/plans", "https://app.test")).toBeNull();
  });
});
