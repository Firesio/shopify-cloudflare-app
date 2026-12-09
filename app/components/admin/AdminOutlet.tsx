import { Outlet, useLocation, useNavigation } from "react-router";
import { skeletonRouteOf } from "~/core/nav-skeleton";
import type { AdminSkeletonLabels } from "~/i18n/labels";
import { AdminPageSkeleton } from "~/components/admin/page-skeletons";

/**
 * The `/app` layout's `<Outlet />` with synchronous Frame 1 static-first skeletons when navigating between admin routes.
 *
 * - Clicking another admin page swaps immediately on Frame 1 to that destination's exact 1-to-1 static-first skeleton
 *   (zero stale-page freeze, zero 1-frame flash, zero double skeleton).
 * - Query-only updates on the same pathname (`?before=...`, `?cursor=...`) and form submissions (`formMethod !== undefined`)
 *   keep the current `<Outlet />` mounted while `<PageLoadingBar />` indicates progress.
 */
export function AdminOutlet({ labels }: { readonly labels: AdminSkeletonLabels }) {
  const navigation = useNavigation();
  const location = useLocation();
  const target = navigation.state === "loading" && navigation.formMethod === undefined ? navigation.location : undefined;
  if (target !== undefined && target.pathname !== location.pathname) {
    const route = skeletonRouteOf(target.pathname);
    if (route !== null) return <AdminPageSkeleton route={route} labels={labels} />;
  }
  return <Outlet />;
}
