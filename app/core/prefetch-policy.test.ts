import { describe, expect, it } from "vitest";
import { prefetchPolicyOf } from "./prefetch-policy";

describe("prefetchPolicyOf", () => {
  it("warms on idle and intent when the browser exposes no connection hint or reports 4g", () => {
    expect(prefetchPolicyOf(undefined)).toBe("idle-and-intent");
    expect(prefetchPolicyOf(null)).toBe("idle-and-intent");
    expect(prefetchPolicyOf({})).toBe("idle-and-intent");
    expect(prefetchPolicyOf({ effectiveType: "4g", saveData: false })).toBe("idle-and-intent");
  });

  it("limits warming to explicit intent on 3g", () => {
    expect(prefetchPolicyOf({ effectiveType: "3g" })).toBe("intent");
  });

  it("turns speculative warming off on Save-Data, 2g, or slow-2g", () => {
    expect(prefetchPolicyOf({ saveData: true, effectiveType: "4g" })).toBe("off");
    expect(prefetchPolicyOf({ effectiveType: "2g" })).toBe("off");
    expect(prefetchPolicyOf({ effectiveType: "slow-2g" })).toBe("off");
  });
});
