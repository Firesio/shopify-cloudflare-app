import { describe, expect, it } from "vitest";
import { sidebarPathsOf, skeletonRouteOf } from "./nav-skeleton";

describe("sidebarPathsOf", () => {
  it("always includes home and support and adds permission-gated destinations in nav order", () => {
    expect(sidebarPathsOf([])).toEqual(["/app", "/app/support"]);
    expect(sidebarPathsOf(["billing:manage", "app:manage"])).toEqual(["/app", "/app/support", "/app/plans", "/app/settings"]);
    expect(sidebarPathsOf(["billing:manage", "members:manage", "app:manage"])).toEqual([
      "/app",
      "/app/support",
      "/app/plans",
      "/app/members",
      "/app/settings",
    ]);
  });
});

describe("skeletonRouteOf", () => {
  it("maps every mounted admin route (with or without trailing slash) to its exact skeleton", () => {
    expect(skeletonRouteOf("/app")).toBe("home");
    expect(skeletonRouteOf("/app/")).toBe("home");
    expect(skeletonRouteOf("/app/support")).toBe("support-list");
    expect(skeletonRouteOf("/app/support/new")).toBe("support-new");
    expect(skeletonRouteOf("/app/support/tkt_123")).toBe("support-thread");
    expect(skeletonRouteOf("/app/plans")).toBe("plans");
    expect(skeletonRouteOf("/app/members")).toBe("members-team");
    expect(skeletonRouteOf("/app/members/mem_42")).toBe("members-detail");
    expect(skeletonRouteOf("/app/settings")).toBe("settings");
    expect(skeletonRouteOf("/app/settings/history")).toBe("settings-history");
    expect(skeletonRouteOf("/app/phone")).toBe("phone");
  });

  it("returns null for refusal pages, nested unknown segments, and non-admin paths", () => {
    expect(skeletonRouteOf("/app/blocked")).toBeNull();
    expect(skeletonRouteOf("/app/no-access")).toBeNull();
    expect(skeletonRouteOf("/app/unknown")).toBeNull();
    expect(skeletonRouteOf("/app/support/tkt_123/extra")).toBeNull();
    expect(skeletonRouteOf("/")).toBeNull();
  });
});
