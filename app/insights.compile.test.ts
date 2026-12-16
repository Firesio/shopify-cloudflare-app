import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";

/**
 * "A name that is not in the tracking plan does not compile" needs a compiler to say no, and the repo bans `@ts-expect-error`: each snippet is compiled as a virtual file next to
 * this test (so `~/insights` is the app's real plan, registered as `InsightsRegister`) and the diagnostics are read. A snippet with an `error` must fail with a message that
 * matches it; one without must compile clean.
 */
const here = dirname(fileURLToPath(import.meta.url));
const tsconfig = join(here, "..", "tsconfig.json");

const PRELUDE = `
import type { InsightService } from "@firesio/app";
import { defineInsights } from "@firesio/app/insights";
import "~/insights";
declare const service: InsightService;
export const run = () => {
`;

interface Snippet {
  readonly source: string;
  readonly error?: RegExp;
}

const CASES: Readonly<Record<string, Snippet>> = {
  "the plan as the template ships it (no event of the app's own) compiles with the registration": { source: "};\nexport const noop = () => service.clientConfig();" },
  "an event nobody declared (the plan is empty until the app adds one: no name is accepted yet)": { source: `  service.track("quote.sent");\n};`, error: /Argument of type '"quote\.sent"' is not assignable to parameter of type 'never'/ },
  "a typo is never a name": { source: `  service.track("quote.sentt", { items: 3 });\n};`, error: /Argument of type '"quote\.sentt"' is not assignable to parameter of type 'never'/ },
  "an event without its `what`": { source: `};\nexport const plan = defineInsights({ events: { "a.b": {} } });`, error: /what/ },
  "a KPI without its `what`": { source: `};\nexport const plan = defineInsights({ kpis: { "a.b": { unit: "count", read: () => 1 } } });`, error: /what/ },
  "a funnel without its `what`": { source: `};\nexport const plan = defineInsights({ funnels: { f: { steps: ["a.b", "c.d"] } } });`, error: /what/ },
};

/** The messages the compiler gives each snippet, compiled together in one program. */
function diagnosticsOf(): ReadonlyMap<string, readonly string[]> {
  const config = ts.readConfigFile(tsconfig, ts.sys.readFile);
  const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, dirname(tsconfig));
  const virtual = new Map<string, string>();
  const names = new Map<string, string>();
  Object.entries(CASES).forEach(([name, snippet], index) => {
    const path = join(here, `snippet-${index}.virtual.ts`);
    virtual.set(path, PRELUDE + snippet.source);
    names.set(path, name);
  });
  const host = ts.createCompilerHost(parsed.options);
  const { fileExists, readFile, getSourceFile } = host;
  host.fileExists = (path) => virtual.has(path) || fileExists(path);
  host.readFile = (path) => virtual.get(path) ?? readFile(path);
  host.getSourceFile = (path, languageVersion, onError, shouldCreate) => {
    const text = virtual.get(path);
    return text === undefined ? getSourceFile(path, languageVersion, onError, shouldCreate) : ts.createSourceFile(path, text, languageVersion);
  };
  const program = ts.createProgram([...virtual.keys()], { ...parsed.options, noEmit: true }, host);
  const result = new Map<string, readonly string[]>();
  for (const [path, name] of names) {
    const file = program.getSourceFile(path);
    result.set(name, (file === undefined ? [] : program.getSemanticDiagnostics(file)).map((d) => ts.flattenDiagnosticMessageText(d.messageText, "\n")));
  }
  return result;
}

describe("what the compiler says about the app's tracking plan (`app/insights.ts`)", () => {
  const diagnostics = diagnosticsOf();
  for (const [name, snippet] of Object.entries(CASES)) {
    const messages = diagnostics.get(name) ?? ["snippet missing"];
    if (snippet.error === undefined) it(`accepts: ${name}`, () => expect(messages).toEqual([]));
    else {
      const expected = snippet.error;
      it(`refuses: ${name}`, () => {
        expect(messages.length).toBeGreaterThan(0);
        expect(messages.join("\n")).toMatch(expected);
      });
    }
  }
}, 120_000);
