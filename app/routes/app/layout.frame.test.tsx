import { createStaticHandler, createStaticRouter, RouterContextProvider, StaticRouterProvider, type RouteObject } from "react-router";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import type * as FrameModule from "@firesio/app/platforms/shopify/ui/frame";
import type { AdminFrameProps } from "@firesio/app/platforms/shopify/ui/frame";
import { firesio } from "~/firesio.server";
import { I18N } from "~/i18n";

/** The props every `AdminFrame` of a render received, recorded around the REAL frame (it still renders). */
const frames: AdminFrameProps[] = [];

vi.mock("@firesio/app/platforms/shopify/ui/frame", async (importOriginal) => {
  const original = await importOriginal<typeof FrameModule>();
  return {
    ...original,
    AdminFrame: (props: AdminFrameProps) => {
      frames.push(props);
      return original.AdminFrame(props);
    },
  };
});

const { default: AppLayout, loader } = await import("./layout");

afterEach(() => {
  frames.length = 0;
});

/** The layout rendered the way the router renders it, with its own loader; the admin middleware needs a Shopify session, so `maybeFrom` answers what the kept-out page gets (no member). */
async function renderLayout(): Promise<string> {
  const original = firesio.maybeFrom;
  const kept = { member: null, shop: "frame.myshopify.com", surface: "admin", services: { i18n: I18N, env: { SHOPIFY_API_KEY: "frame-key" } } };
  Object.defineProperty(firesio, "maybeFrom", { value: () => kept, configurable: true, writable: true });
  try {
    const routes: RouteObject[] = [{ id: "layout", path: "/app", loader, Component: AppLayout, children: [{ id: "page", index: true, Component: () => <p>the page</p> }] }];
    const handler = createStaticHandler(routes);
    const url = new URL("https://example.test/app");
    const context = await handler.query(new Request(url), { requestContext: new RouterContextProvider() });
    if (context instanceof Response) throw new Error("the handler answered with a response, not a rendered context");
    return renderToString(<StaticRouterProvider router={createStaticRouter(handler.dataRoutes, context)} context={context} />);
  } finally {
    Object.defineProperty(firesio, "maybeFrom", { value: original, configurable: true, writable: true });
  }
}

describe("the /app layout's frame (Insights is the one path for Web Vitals)", () => {
  it("renders the shell and the page, and hands the frame neither the legacy Web Vitals route nor an Insights switch", async () => {
    const html = await renderLayout();
    expect(html).toContain("the page");
    expect(html).toContain("<s-app-nav");
    expect(html).not.toContain("/app/vitals");
    expect(frames).toHaveLength(1);
    const props = frames[0];
    expect(props?.apiKey).toBe("frame-key");
    // Absent: `AdminFrame` mounts the Insights reporter by default and forwards App Bridge's Web Vitals as `$vital`; a `vitalsAction` would make it stand aside.
    expect(props?.vitalsAction).toBeUndefined();
    expect(props?.insights).toBeUndefined();
  });
});
