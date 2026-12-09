import { useEffect } from "react";
import { prefetchPolicyOf } from "~/core/prefetch-policy";
import { modulesForPath, prefetchablePath, readManifest } from "~/components/admin/route-prefetch";

/** Hover dwell before warming an in-page link so sweeping a pointer across a table fetches nothing. */
const INTENT_MS = 80;
/** Max wait before `requestIdleCallback` warms sidebar routes after hydration/first paint. */
const IDLE_TIMEOUT_MS = 300;
const LINK_SELECTOR = "a[href], s-link[href], s-clickable[href], s-button[href]";

function makePreloader(): (files: readonly string[]) => void {
  const added = new Set<string>();
  return (files) => {
    for (const file of files) {
      if (added.has(file)) continue;
      added.add(file);
      const link = document.createElement("link");
      link.rel = "modulepreload";
      link.href = file;
      document.head.appendChild(link);
    }
  };
}

function linkOf(event: Event): Element | null {
  const target = event.target;
  return target instanceof Element ? target.closest(LINK_SELECTOR) : null;
}

function scheduleIdle(run: () => void): () => void {
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(run, { timeout: IDLE_TIMEOUT_MS });
    return () => {
      if (typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(id);
    };
  }
  const timer = setTimeout(run, 0);
  return () => clearTimeout(timer);
}

function attachIntentListeners(warm: (pathname: string) => void): () => void {
  let intent: ReturnType<typeof setTimeout> | undefined;
  const pathOf = (event: Event): string | null => prefetchablePath(linkOf(event)?.getAttribute("href") ?? null, window.location.origin);
  const onHover = (event: Event) => {
    const pathname = pathOf(event);
    clearTimeout(intent);
    if (pathname !== null) intent = setTimeout(() => warm(pathname), INTENT_MS);
  };
  const onPress = (event: Event) => {
    const pathname = pathOf(event);
    clearTimeout(intent);
    if (pathname !== null) warm(pathname);
  };
  const onLeave = () => clearTimeout(intent);
  document.addEventListener("pointerover", onHover);
  document.addEventListener("focusin", onHover);
  document.addEventListener("pointerdown", onPress);
  document.addEventListener("pointerout", onLeave);
  return () => {
    clearTimeout(intent);
    document.removeEventListener("pointerover", onHover);
    document.removeEventListener("focusin", onHover);
    document.removeEventListener("pointerdown", onPress);
    document.removeEventListener("pointerout", onLeave);
  };
}

export interface RoutePrefetchOptions {
  readonly enabled?: boolean;
  /** Optional hook invoked when a pathname is warmed (e.g. derived-app lazy skeleton chunks or i18n slices), even when `__reactRouterManifest` is absent in Vite dev mode. */
  readonly onWarm?: (pathname: string) => void;
}

/**
 * Warms sidebar destinations on idle via `requestIdleCallback` (strictly after hydration/first paint — `<s-app-nav>` lives
 * in the Shopify Admin parent window outside the iframe, so hover listeners never fire for sidebar links) AND warms in-page
 * links on hover/focus/press. Respects Save-Data / 2g / 3g (`prefetchPolicyOf`) and stays active without
 * `window.__reactRouterManifest` (Vite dev mode).
 */
export function useRoutePrefetch(sidebarPaths: readonly string[], options: RoutePrefetchOptions = {}): void {
  const { enabled = true, onWarm } = options;
  const pathsKey = sidebarPaths.join("\0");
  useEffect(() => {
    if (!enabled) return;
    const policy = prefetchPolicyOf(Reflect.get(navigator, "connection"));
    if (policy === "off") return;
    const manifest = readManifest(Reflect.get(window, "__reactRouterManifest"));
    const preload = makePreloader();
    const warm = (pathname: string) => {
      if (manifest !== null) preload(modulesForPath(manifest, pathname));
      onWarm?.(pathname);
    };
    const detach = attachIntentListeners(warm);
    const paths = pathsKey === "" ? [] : pathsKey.split("\0");
    const cancelIdle =
      policy === "idle-and-intent" && paths.length > 0
        ? scheduleIdle(() => {
            for (const pathname of paths) warm(pathname);
          })
        : undefined;
    return () => {
      cancelIdle?.();
      detach();
    };
  }, [enabled, onWarm, pathsKey]);
}
