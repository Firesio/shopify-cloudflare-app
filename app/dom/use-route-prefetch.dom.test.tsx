import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useRoutePrefetch } from "~/components/admin/use-route-prefetch";

function Probe({ paths, onWarm }: { readonly paths: readonly string[]; readonly onWarm?: (pathname: string) => void }) {
  useRoutePrefetch(paths, onWarm === undefined ? {} : { onWarm });
  return <a href="/app/plans?shop=a.myshopify.com">Plans</a>;
}

const MANIFEST = {
  routes: {
    root: { id: "root", module: "/assets/root.js", imports: [] },
    "routes/app/layout": { id: "routes/app/layout", parentId: "root", path: "app", module: "/assets/layout.js", imports: [] },
    "routes/app/support/list": { id: "routes/app/support/list", parentId: "routes/app/layout", path: "support", module: "/assets/support.js", imports: [] },
    "routes/app/plans": { id: "routes/app/plans", parentId: "routes/app/layout", path: "plans", module: "/assets/plans.js", imports: ["/assets/plans-chunk.js"] },
  },
};

function preloadedHrefs(): string[] {
  return [...document.head.querySelectorAll('link[rel="modulepreload"]')].map((el) => el.getAttribute("href") ?? "");
}

function setConnection(value: unknown): void {
  Object.defineProperty(navigator, "connection", { value, configurable: true });
}

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.useFakeTimers();
  Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  document.head.innerHTML = "";
  Reflect.deleteProperty(window, "__reactRouterManifest");
  setConnection(undefined);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.useRealTimers();
  Reflect.deleteProperty(window, "__reactRouterManifest");
  setConnection(undefined);
});

describe("useRoutePrefetch (idle & dev-mode warming)", () => {
  it("warms all sidebar destinations at idle and deduplicates modulepreload links", async () => {
    Reflect.set(window, "__reactRouterManifest", MANIFEST);
    const warmed: string[] = [];
    await act(async () => root.render(<Probe paths={["/app/support", "/app/plans"]} onWarm={(path) => warmed.push(path)} />));
    await act(async () => void vi.advanceTimersByTime(50));
    expect(warmed).toEqual(["/app/support", "/app/plans"]);
    expect(preloadedHrefs()).toEqual(["/assets/root.js", "/assets/layout.js", "/assets/support.js", "/assets/plans.js", "/assets/plans-chunk.js"]);
  });

  it("still runs idle sidebar warming and intent warming when __reactRouterManifest is absent (Vite dev mode)", async () => {
    const warmed: string[] = [];
    await act(async () => root.render(<Probe paths={["/app/support"]} onWarm={(path) => warmed.push(path)} />));
    await act(async () => void vi.advanceTimersByTime(50));
    expect(warmed).toEqual(["/app/support"]);
    expect(preloadedHrefs()).toEqual([]);

    const anchor = host.querySelector("a");
    expect(anchor).not.toBeNull();
    await act(async () => void anchor?.dispatchEvent(new Event("pointerdown", { bubbles: true })));
    expect(warmed).toEqual(["/app/support", "/app/plans"]);
  });
});

describe("useRoutePrefetch (network policy)", () => {
  it("skips idle warming on 3g while keeping press intent, and disables everything on Save-Data", async () => {
    Reflect.set(window, "__reactRouterManifest", MANIFEST);
    setConnection({ effectiveType: "3g" });
    const warmed: string[] = [];
    await act(async () => root.render(<Probe paths={["/app/support"]} onWarm={(path) => warmed.push(path)} />));
    await act(async () => void vi.advanceTimersByTime(500));
    expect(warmed).toEqual([]);
    await act(async () => void host.querySelector("a")?.dispatchEvent(new Event("pointerdown", { bubbles: true })));
    expect(warmed).toEqual(["/app/plans"]);

    await act(async () => root.unmount());
    root = createRoot(host);
    setConnection({ saveData: true });
    warmed.length = 0;
    await act(async () => root.render(<Probe paths={["/app/support"]} onWarm={(path) => warmed.push(path)} />));
    await act(async () => void vi.advanceTimersByTime(500));
    await act(async () => void host.querySelector("a")?.dispatchEvent(new Event("pointerdown", { bubbles: true })));
    expect(warmed).toEqual([]);
  });
});
