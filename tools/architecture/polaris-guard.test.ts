import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Polaris 2.0 & static-first admin UI guard for `app/routes/app/**` and `app/components/**`.
 *
 * Encodes the embedded admin standards so every app scaffolded from this template inherits them automatically:
 * - Every `<s-section>` is named (`heading` or `accessibilityLabel`) and never nested inside another `<s-section>`.
 * - Zero raw HTML `<div>`/`<span>` or inline `style={` on the Polaris admin surface.
 * - Zero hardcoded `slot="aside"` (compute `slot={asideSlot}` from `useSurface()` and render aside FIRST on web admin).
 * - `<s-table>` carries `variant="auto"` and at most one `listSlot="secondary"` per header row.
 * - `<s-button slot="primary-action">` carries `variant="primary"`, and `slot="secondary-actions"` never uses `variant="primary"`.
 * - Every `<s-choice-list>` carries `name`, and `icon="product-add"` buttons carry `accessibilityLabel`.
 */
const ROOT = join(import.meta.dirname, "../..");

interface Tag {
  readonly text: string;
  readonly line: number;
}

function collectTsx(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) results.push(...collectTsx(full));
    else if (entry.name.endsWith(".tsx") && !entry.name.endsWith(".test.tsx")) results.push(full);
  }
  return results;
}

function adminUiFiles(): string[] {
  return [...collectTsx(join(ROOT, "app/routes/app")), ...collectTsx(join(ROOT, "app/components"))];
}

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\/|(^|[^:])\/\/.*$/gm, (match, prefix: string | undefined) => {
    const keep = prefix ?? "";
    return keep + match.slice(keep.length).replace(/[^\n]/g, " ");
  });
}

function openingTags(source: string, name: string): Tag[] {
  const found: Tag[] = [];
  for (const match of source.matchAll(new RegExp(`<${name}(?=[\\s>/])`, "g"))) {
    let depth = 0;
    let end = match.index + match[0].length;
    while (end < source.length) {
      const char = source[end];
      if (char === "{") depth += 1;
      else if (char === "}") depth -= 1;
      else if (char === ">" && depth === 0) break;
      end += 1;
    }
    found.push({ text: source.slice(match.index, end + 1), line: source.slice(0, match.index).split("\n").length });
  }
  return found;
}

function nestedSections(source: string): number[] {
  const lines: number[] = [];
  let depth = 0;
  for (const match of source.matchAll(/<(\/?)s-section(?=\s|>|\/)/g)) {
    if (match[1] === "/") {
      depth = Math.max(0, depth - 1);
      continue;
    }
    const line = source.slice(0, match.index).split("\n").length;
    if (depth > 0) lines.push(line);
    const end = source.indexOf(">", match.index);
    if (end === -1 || source[end - 1] !== "/") depth += 1;
  }
  return lines;
}

const rel = (file: string) => relative(ROOT, file);
const lineOf = (source: string, index: number) => source.slice(0, index).split("\n").length;

function auditSections() {
  const unnamed: string[] = [];
  const nested: string[] = [];
  for (const file of adminUiFiles()) {
    const clean = stripComments(readFileSync(file, "utf8"));
    for (const tag of openingTags(clean, "s-section")) {
      if (!/\b(heading|accessibilityLabel)\s*=/.test(tag.text)) unnamed.push(`${rel(file)}:${tag.line}`);
    }
    for (const line of nestedSections(clean)) nested.push(`${rel(file)}:${line}`);
  }
  return { unnamed, nested };
}

function auditSurfaceMarkup() {
  const rawHtml: string[] = [];
  const hardcodedAside: string[] = [];
  const inlineStyles: string[] = [];
  for (const file of adminUiFiles()) {
    const clean = stripComments(readFileSync(file, "utf8"));
    for (const tag of [...openingTags(clean, "div"), ...openingTags(clean, "span")]) rawHtml.push(`${rel(file)}:${tag.line}`);
    for (const match of clean.matchAll(/slot="aside"/g)) hardcodedAside.push(`${rel(file)}:${lineOf(clean, match.index)}`);
    for (const match of clean.matchAll(/\sstyle=\{\{/g)) inlineStyles.push(`${rel(file)}:${lineOf(clean, match.index)}`);
  }
  return { rawHtml, hardcodedAside, inlineStyles };
}

function auditComponents() {
  const badTables: string[] = [];
  const badHeaderRows: string[] = [];
  const badButtons: string[] = [];
  const badChoiceLists: string[] = [];
  for (const file of adminUiFiles()) {
    const clean = stripComments(readFileSync(file, "utf8"));
    for (const tag of openingTags(clean, "s-table")) if (!/\bvariant="auto"/.test(tag.text)) badTables.push(`${rel(file)}:${tag.line}`);
    for (const row of clean.matchAll(/<s-table-header-row[^>]*>([\s\S]*?)<\/s-table-header-row>/g)) {
      if ((row[1]?.match(/listSlot="secondary"/g) ?? []).length > 1) badHeaderRows.push(`${rel(file)}:${lineOf(clean, row.index)}`);
    }
    for (const tag of openingTags(clean, "s-button")) {
      if (/slot="primary-action"/.test(tag.text) && !/variant="primary"/.test(tag.text)) badButtons.push(`${rel(file)}:${tag.line}`);
      if (/slot="secondary-actions"/.test(tag.text) && /variant="primary"/.test(tag.text)) badButtons.push(`${rel(file)}:${tag.line}`);
      if (/\sicon="product-add"/.test(tag.text) && !/\saccessibilityLabel=/.test(tag.text)) badButtons.push(`${rel(file)}:${tag.line}`);
    }
    for (const tag of openingTags(clean, "s-choice-list")) if (!/\sname=/.test(tag.text)) badChoiceLists.push(`${rel(file)}:${tag.line}`);
  }
  return { badTables, badHeaderRows, badButtons, badChoiceLists };
}

describe("Polaris 2.0 admin UI guard", () => {
  it("names every s-section with heading or accessibilityLabel and never nests s-section", () => {
    const { unnamed, nested } = auditSections();
    expect(unnamed, "Every <s-section> must declare heading or accessibilityLabel").toEqual([]);
    expect(nested, "Never nest <s-section> inside another <s-section>").toEqual([]);
  });

  it('uses Polaris elements with zero raw HTML div/span, inline style={{}}, or hardcoded slot="aside"', () => {
    const { rawHtml, hardcodedAside, inlineStyles } = auditSurfaceMarkup();
    expect(rawHtml, "Do not render raw <div>/<span> in admin UI; use Polaris s-* elements").toEqual([]);
    expect(hardcodedAside, 'Compute slot={asideSlot} from useSurface() instead of hardcoding slot="aside"').toEqual([]);
    expect(inlineStyles, "Do not use inline style={{}} in Polaris admin UI").toEqual([]);
  });

  it('keeps tables responsive (variant="auto", at most one secondary listSlot) and validates button/choice-list rules', () => {
    const { badTables, badHeaderRows, badButtons, badChoiceLists } = auditComponents();
    expect(badTables, 'Every <s-table> must set variant="auto"').toEqual([]);
    expect(badHeaderRows, 'At most one <s-table-header> per row may set listSlot="secondary"').toEqual([]);
    expect(badButtons, "Respect primary-action / secondary-actions variant and icon-only accessibilityLabel rules").toEqual([]);
    expect(badChoiceLists, "Every <s-choice-list> must declare name").toEqual([]);
  });
});
