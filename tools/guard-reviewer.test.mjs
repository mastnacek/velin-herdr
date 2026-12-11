// reviewer-guard.sh (SPAI-086: no ./mvnw, git diff|show|log only with --no-ext-diff --no-textconv) and the glob rule of
// reviewer-guard.sh and kolega-guard.sh (SPAI-119). The test feeds the hooks a command as JSON and reads the decision,
// it never runs the command. node tools/guard-reviewer.test.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const hooks = join(root, "agent/bundled/roles/.claude/hooks");
const scratch = join(root, ".claude/tmp");
mkdirSync(scratch, { recursive: true });
const home = mkdtempSync(join(scratch, "guard-reviewer-"));
const dir = join(home, ".claude/projects").replaceAll("\\", "/");
mkdirSync(dir, { recursive: true });
const file = join(dir, "t.jsonl").replaceAll("\\", "/");
writeFileSync(file, "a\nb\n");

const decision = (role, command) => {
  const r = spawnSync("bash", [join(hooks, `${role}-guard.sh`)], {
    input: JSON.stringify({ tool_name: "Bash", tool_input: { command }, cwd: dir.replaceAll("\\", "/") }),
    env: { ...process.env, CC_ROLE: role, KOLEGA_HOME: home.replaceAll("\\", "/") },
    encoding: "utf8",
  });
  const out = r.stdout.trim();
  return out ? JSON.parse(out).hookSpecificOutput.permissionDecision : "allow";
};
const reason = (role, command) => {
  const r = spawnSync("bash", [join(hooks, `${role}-guard.sh`)], {
    input: JSON.stringify({ tool_name: "Bash", tool_input: { command }, cwd: dir.replaceAll("\\", "/") }),
    env: { ...process.env, CC_ROLE: role, KOLEGA_HOME: home.replaceAll("\\", "/") },
    encoding: "utf8",
  });
  return JSON.parse(r.stdout).hookSpecificOutput.permissionDecisionReason;
};

const nf = "--no-ext-diff --no-textconv";
const reviewerDenied = [
  "./mvnw -q -o test -Dtest=FooTest", "./mvnw.cmd -q -o test -Dtest=FooTest", "mvnw -q -o test",
  "git diff", "git diff HEAD~1", "git show HEAD", "git log --oneline", "git log --no-ext-diff", "git diff --no-textconv",
  "git show --no-ext-diff HEAD", "git diff --ext-diff --no-textconv --no-ext-diff", "git diff --textconv",
  "git config diff.x.textconv sh", "git config --get diff.x.textconv", "git -c diff.external=sh diff " + nf,
  `git diff ${nf} --output=x`, `git log ${nf} -O x`,
  "sed -n 1p *", "sed -n 1p *.md", "cat ?x", "cat a[0-9]", "ls *", "head -3 *.txt", "wc -l f*", "rg foo *.js", "cat dir/*",
];
const reviewerAllowed = [
  `git diff ${nf}`, `git diff ${nf} HEAD~1`, `git show ${nf} HEAD`, `git log ${nf} --oneline -5`, `git log --no-textconv --no-ext-diff -3`,
  "git status", "git rev-parse HEAD", "git merge-base main HEAD", `git diff ${nf} | head -5`,
  "sed -n 1p notes.md", "sed -n '1,$p' notes.md", "cat docs/a.md", "ls docs", "head -3 a.txt", "wc -l a.txt", "rg 'foo.*bar' docs",
  "rg --glob '*.js' foo", "grep -rn 'a*' src", "cat 'a b.md'",
];
const kolegaDenied = [`sed -n 1p ${dir}/*`, `cat ${dir}/?x`, `cat ${dir}/a[0-9]`, `ls ${dir}/*`,
  `rg foo ${dir}/*.jsonl`, `head -3 ${dir}/*`];
const kolegaAllowed = [`sed -n 1p ${file}`, `cat ${file}`, `ls ${dir}`, `rg 'foo.*bar' ${file}`, `rg --glob '*.jsonl' foo ${dir}`];

let bad = 0;
const check = (role, list, want) => {
  for (const c of list) {
    const got = decision(role, c);
    if (got !== want) {
      bad++;
      console.log(`FAIL ${role}: ${c} -> ${got}, wanted ${want}`);
    }
  }
};
check("reviewer", reviewerDenied, "deny");
check("reviewer", reviewerAllowed, "allow");
check("kolega", kolegaDenied, "deny");
check("kolega", kolegaAllowed, "allow");
assert.match(reason("reviewer", "git diff"), /--no-ext-diff and --no-textconv/);
assert.match(reason("reviewer", "sed -n 1p *"), /name the files/);
assert.match(reason("kolega", `cat ${dir}/?x`), /name the files/);
assert.doesNotMatch(reason("reviewer", "cat ?x"), /mvnw/);
assert.equal(bad, 0, `${bad} reviewer/kolega guard cases wrong`);
console.log("guard-reviewer: ok");
