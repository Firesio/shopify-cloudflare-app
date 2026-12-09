import { SurfaceProvider } from "@firesio/app/platforms/shopify/ui/surface";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AdminOutlet } from "~/components/admin/AdminOutlet";
import { AdminPageSkeleton } from "~/components/admin/page-skeletons";
import type { AdminSkeletonRoute } from "~/core/nav-skeleton";
import { I18N, translatorFor } from "~/i18n";
import { adminSkeletonLabelsOf, navLabelsOf } from "~/i18n/labels";

const ALL_ROUTES: readonly AdminSkeletonRoute[] = [
  "home",
  "support-list",
  "support-new",
  "support-thread",
  "plans",
  "members-team",
  "members-detail",
  "settings",
  "settings-history",
  "phone",
];

async function labelsIn(locale: "en" | "es") {
  const translator = await translatorFor(I18N, locale);
  return adminSkeletonLabelsOf(translator, navLabelsOf(translator));
}

function renderSkeleton(route: AdminSkeletonRoute, labels: Awaited<ReturnType<typeof labelsIn>>, surface: "admin" | "pos" | "pwa" = "admin") {
  return renderToStaticMarkup(
    <SurfaceProvider surface={surface}>
      <AdminPageSkeleton route={route} labels={labels} />
    </SurfaceProvider>,
  );
}

describe("AdminPageSkeleton (static-first 1-to-1 Polaris 2.0 skeletons)", () => {
  it.each(ALL_ROUTES)("renders %s with aria-busy, one status announcement, pulsing placeholders, and zero raw HTML divs/spans", async (route) => {
    const html = renderSkeleton(route, await labelsIn("en"));
    expect(html).toContain(`data-admin-skeleton="${route}"`);
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('accessibilityRole="status"');
    expect(html).toContain('data-skeleton=""');
    expect(html).not.toMatch(/<(?:div|span)\b/);
  });

  it("renders aside FIRST in DOM order on web admin and AFTER main content on POS (zero CLS)", async () => {
    const labels = await labelsIn("en");
    for (const route of ["support-thread", "members-detail", "settings"] as const) {
      const adminHtml = renderSkeleton(route, labels, "admin");
      const asideIndex = adminHtml.indexOf('slot="aside"');
      const mainIndex = adminHtml.lastIndexOf("<s-section");
      expect(asideIndex, `${route} admin has aside slot`).toBeGreaterThan(-1);
      expect(asideIndex, `${route} admin puts aside before trailing main section`).toBeLessThan(mainIndex);

      const posHtml = renderSkeleton(route, labels, "pos");
      expect(posHtml, `${route} POS never hardcodes slot="aside"`).not.toContain('slot="aside"');
    }
  });

  it("matches exact page widths, real static table headers, breadcrumbs, and localized labels", async () => {
    const es = await labelsIn("es");
    const plansHtml = renderSkeleton("plans", es);
    expect(plansHtml).toContain('inlineSize="large"');
    expect(plansHtml).toContain("Tu plan");
    expect(plansHtml).toContain("Comparar planes");

    const supportHtml = renderSkeleton("support-list", es);
    expect(supportHtml).toContain('variant="auto"');
    expect(supportHtml).toContain('listSlot="primary"');
    expect(supportHtml).toContain("Asunto");
    expect(supportHtml).toContain("Nuevo ticket de soporte");

    const historyHtml = renderSkeleton("settings-history", es);
    expect(historyHtml).toContain('slot="breadcrumb-actions"');
    expect(historyHtml).toContain('href="/app/settings"');
    expect(historyHtml).toContain("Historial de ajustes");
  });
});

function buildOutletRouter(labels: Awaited<ReturnType<typeof labelsIn>>) {
  let resolvePlans: (() => void) | undefined;
  let resolveQuery: (() => void) | undefined;
  const router = createMemoryRouter(
    [
      {
        path: "/app",
        element: (
          <SurfaceProvider surface="admin">
            <AdminOutlet labels={labels} />
          </SurfaceProvider>
        ),
        children: [
          { index: true, element: <s-page heading="Loaded Home" /> },
          { path: "plans", loader: () => new Promise<null>((resolve) => { resolvePlans = () => resolve(null); }), element: <s-page heading="Loaded Plans" /> },
          { path: "support", loader: ({ request }) => (request.url.includes("cursor=") ? new Promise<null>((resolve) => { resolveQuery = () => resolve(null); }) : null), element: <s-page heading="Loaded Support" /> },
        ],
      },
    ],
    { initialEntries: ["/app"] },
  );
  return { router, finishPlans: () => resolvePlans?.(), finishQuery: () => resolveQuery?.() };
}

describe("AdminOutlet (Frame 1 synchronous skeleton swap)", () => {
  let host: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(() => {
    act(() => root.unmount());
    host.remove();
  });

  it("swaps to the destination skeleton synchronously on Frame 1 and keeps Outlet on same-path query updates", async () => {
    const { router, finishPlans, finishQuery } = buildOutletRouter(await labelsIn("en"));
    await act(async () => root.render(<RouterProvider router={router} />));
    expect(host.innerHTML).toContain("Loaded Home");

    await act(async () => void router.navigate("/app/plans"));
    expect(host.innerHTML).toContain('data-admin-skeleton="plans"');
    expect(host.innerHTML).not.toContain("Loaded Home");

    await act(async () => finishPlans());
    expect(host.innerHTML).toContain("Loaded Plans");
    expect(host.innerHTML).not.toContain("data-admin-skeleton");

    await act(async () => void (await router.navigate("/app/support")));
    await act(async () => void router.navigate("/app/support?cursor=next"));
    expect(host.innerHTML).toContain("Loaded Support");
    expect(host.innerHTML).not.toContain("data-admin-skeleton");
    await act(async () => finishQuery());
  });
});
