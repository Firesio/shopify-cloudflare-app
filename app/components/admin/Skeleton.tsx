import type { ComponentProps } from "react";

/**
 * Static-first skeleton primitives for the embedded Shopify admin (Polaris 2.0).
 *
 * The rule that keeps skeletons exact 1-to-1 with loaded pages: render ALL static UI (headings, breadcrumbs, `PageActions`,
 * section headings, KPI labels/dividers, table column headers, form labels) FOR REAL immediately, and replace ONLY the
 * data-dependent values with these pulsing placeholders.
 *
 * Heights match real line heights without hardcoded pixels: `SkeletonText` and `SkeletonBadge` hold non-breaking figure-space
 * characters (`U+2007`, digit-width) inside real Polaris elements carrying `data-skeleton=""` (animated by
 * `app/styles/admin/skeleton.css`, disabled under `prefers-reduced-motion: reduce`). Every placeholder is hidden from
 * assistive technology; ONE `SkeletonStatus` per pending region announces loading.
 */
const FIGURE_SPACE = "\u2007";
const figures = (chars: number) => FIGURE_SPACE.repeat(Math.max(1, Math.round(chars)));

/** Marker spread onto pulsing placeholder elements, never onto real content. */
export const SKELETON_PULSE = { "data-skeleton": "" } as const;

type TextLook = Pick<ComponentProps<"s-text">, "fontSize" | "fontWeight" | "type">;
type Length = `${number}px` | `${number}%`;

/** A pending text or numeric value sized by character count so it keeps the exact line height of the loaded text. */
export function SkeletonText({ chars = 12, heading = false, ...look }: TextLook & { readonly chars?: number; readonly heading?: boolean }) {
  return (
    <s-stack direction="inline" accessibilityVisibility="hidden">
      <s-box {...SKELETON_PULSE} background="strong" borderRadius="small-100">
        {heading ? <s-heading>{figures(chars)}</s-heading> : <s-text {...look}>{figures(chars)}</s-text>}
      </s-box>
    </s-stack>
  );
}

/** A pending multi-line paragraph: full-width lines with a shorter final line. */
export function SkeletonLines({ lines = 3 }: { readonly lines?: number }) {
  const count = Math.max(1, Math.round(lines));
  return (
    <s-stack direction="block" gap="small-200" accessibilityVisibility="hidden">
      {Array.from({ length: count }, (_, index) => (
        <s-box key={index} {...SKELETON_PULSE} background="strong" borderRadius="small-100" inlineSize={index === count - 1 && count > 1 ? "60%" : "100%"}>
          <s-text>{figures(1)}</s-text>
        </s-box>
      ))}
    </s-stack>
  );
}

/** A pending status pill using a real neutral `s-badge` so height and padding match 1-to-1. */
export function SkeletonBadge({ chars = 6 }: { readonly chars?: number }) {
  return (
    <s-stack direction="inline" accessibilityVisibility="hidden">
      <s-badge {...SKELETON_PULSE} tone="neutral">
        {figures(chars)}
      </s-badge>
    </s-stack>
  );
}

/** A fixed-size pulsing placeholder for form inputs, progress bars, or thumbnails. */
export function SkeletonBlock({ width = "100%", height = "32px" }: { readonly width?: Length; readonly height?: `${number}px` }) {
  return <s-box {...SKELETON_PULSE} background="strong" borderRadius="base" inlineSize={width} blockSize={height} accessibilityVisibility="hidden" />;
}

/** The ONE visually-hidden `role="status"` announcement for a pending page or streamed region. */
export function SkeletonStatus({ label }: { readonly label: string }) {
  return (
    <s-box accessibilityRole="status">
      <s-text accessibilityVisibility="exclusive">{label}</s-text>
    </s-box>
  );
}
