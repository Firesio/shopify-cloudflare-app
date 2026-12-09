/**
 * Decides whether to warm route JS modules ahead of navigation from the browser's Network Information API:
 *
 *   off              Save-Data is on, or the connection is slow-2g / 2g: fetch nothing speculatively.
 *   intent           3g: warm only on explicit link hover/focus/press, not all sidebar links at idle.
 *   idle-and-intent  4g or browsers that omit `navigator.connection`: warm sidebar destinations on idle plus link intent.
 */
export type PrefetchPolicy = "off" | "intent" | "idle-and-intent";

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

/** `connection` is `navigator.connection` as the browser gave it (anything else, or nothing, reads as the fast case). */
export function prefetchPolicyOf(connection: unknown): PrefetchPolicy {
  if (!isRecord(connection)) return "idle-and-intent";
  if (connection["saveData"] === true) return "off";
  const type = connection["effectiveType"];
  if (type === "slow-2g" || type === "2g") return "off";
  if (type === "3g") return "intent";
  return "idle-and-intent";
}
