import assert from "node:assert/strict";
import { lstatSync, readdirSync, readFileSync, readlinkSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const root = new URL("..", import.meta.url).pathname;
const ANTIGRAVITY_RULE_BYTE_CAP = 24_000;

function readFrontmatter(filePath) {
  const raw = readFileSync(filePath, "utf8");
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(raw);
  assert.ok(match, `${filePath} must begin with a YAML frontmatter block`);
  return { raw, frontmatter: match[1] };
}

test("AGENTS.md is the single root contract under Antigravity's 24 KB limit, and CLAUDE.md only includes it", () => {
  const agentsBytes = Buffer.byteLength(readFileSync(join(root, "AGENTS.md"), "utf8"), "utf8");
  assert.ok(
    agentsBytes <= ANTIGRAVITY_RULE_BYTE_CAP,
    `AGENTS.md is ${agentsBytes} bytes; keep it <= ${ANTIGRAVITY_RULE_BYTE_CAP} bytes so Antigravity never truncates it`,
  );
  assert.equal(readFileSync(join(root, "CLAUDE.md"), "utf8").trim(), "@AGENTS.md");
});

test("every .agents/rules/*.md file carries dual frontmatter (Antigravity + Claude Code) and is symlinked in .claude/rules/", () => {
  const agentsRulesDir = join(root, ".agents/rules");
  const claudeRulesDir = join(root, ".claude/rules");
  const canonical = readdirSync(agentsRulesDir).filter((name) => name.endsWith(".md")).sort();
  assert.ok(canonical.length > 0, "expected at least one rule in .agents/rules/");

  for (const name of canonical) {
    const filePath = join(agentsRulesDir, name);
    const { raw, frontmatter } = readFrontmatter(filePath);
    const bytes = Buffer.byteLength(raw, "utf8");
    assert.ok(bytes <= ANTIGRAVITY_RULE_BYTE_CAP, `${name} is ${bytes} bytes (> ${ANTIGRAVITY_RULE_BYTE_CAP})`);
    assert.match(frontmatter, /^trigger:\s*model_decision\s*$/m, `${name} must set trigger: model_decision for Antigravity`);
    assert.match(frontmatter, /^description:\s*\S+/m, `${name} must set a non-empty description for Antigravity`);
    assert.match(frontmatter, /^paths:\s*$/m, `${name} must set paths: for Claude Code`);

    const bridgePath = join(claudeRulesDir, name);
    assert.ok(lstatSync(bridgePath).isSymbolicLink(), `.claude/rules/${name} must be a symlink, never a duplicate copy`);
    assert.equal(readlinkSync(bridgePath), `../../.agents/rules/${name}`);
  }

  const claudeEntries = readdirSync(claudeRulesDir).filter((name) => name.endsWith(".md")).sort();
  assert.deepEqual(claudeEntries, canonical, ".claude/rules/ must mirror .agents/rules/ 1:1 with no extra files");
});

test("every .agents/skills/<name>/SKILL.md is valid and symlinked in .claude/skills/", () => {
  const agentsSkillsDir = join(root, ".agents/skills");
  const claudeSkillsDir = join(root, ".claude/skills");
  const canonical = readdirSync(agentsSkillsDir).sort();
  assert.ok(canonical.length > 0, "expected at least one skill in .agents/skills/");

  for (const name of canonical) {
    const skillFile = join(agentsSkillsDir, name, "SKILL.md");
    const { frontmatter } = readFrontmatter(skillFile);
    assert.match(frontmatter, new RegExp(`^name:\\s*${name}\\s*$`, "m"), `${skillFile} frontmatter name must match "${name}"`);
    assert.match(frontmatter, /^description:\s*\S+/m, `${skillFile} must set a non-empty description`);

    const bridgePath = join(claudeSkillsDir, name);
    assert.ok(lstatSync(bridgePath).isSymbolicLink(), `.claude/skills/${name} must be a symlink, never a duplicate copy`);
    assert.equal(readlinkSync(bridgePath), `../../.agents/skills/${name}`);
  }

  const claudeEntries = readdirSync(claudeSkillsDir).sort();
  assert.deepEqual(claudeEntries, canonical, ".claude/skills/ must mirror .agents/skills/ 1:1 with no extra entries");
});
