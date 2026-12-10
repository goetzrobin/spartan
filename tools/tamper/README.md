# Tamper check

`pnpm tamper --base <git ref>` fails when a change makes a check pass by weakening the check instead
of fixing the code: a lint rule turned off, a suppression comment, a skipped test, a raised baseline,
a parity trace moved out of scope, and so on. Only the diff from the base to `HEAD` is judged, so
nothing the base already has is a finding. A finding passes only when the repo owner signs it off.

```
libs/brain/x/src/x.ts:12  suppression  (eslint-disable)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  sign-off: {"kind":"suppression","file":"libs/brain/x/src/x.ts","fingerprint":"// eslint-disable-next-line @typescript-eslint/no-explicit-any"}
```

`--json` prints every finding, and the approved ones, as JSON.

## What it finds

| Kind                                                    | What                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | How                                                                                                                                                                                                                                                                                                                                                            |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lint-weakened`                                         | In any `eslint.config.*` (and `tools/ratchet/eslint.*.config.cjs`): a rule whose severity went down or that is gone, a rule whose options changed in a way not proven stricter, a file that is now ignored. One finding per config, rule and change. Proven stricter: only entries added to `vocabularies` of `overlay-shared-vocabulary` or to `names` of `overlay-core-owned`, with every old entry kept exactly and every other option unchanged (`lib/eslint-options.mjs`). | Both versions of every config, with the local files they require, are copied under `tmp/`, loaded with ESLint, and asked for the settings of one file per directory and kind of file (`*.ts`, `*.spec.ts`, ...). So a new `files:` scope, an `ignores:` or a change to a shared file counts by its effect.                                                     |
| `suppression`                                           | `eslint-disable` (every form), `/* eslint rule: off */`, `@ts-ignore`, `@ts-expect-error`, `@ts-nocheck` in an added line of a `.ts`/`.js`/`.mjs`/`.cjs`/`.html` file.                                                                                                                                                                                                                                                                                                          | Added lines.                                                                                                                                                                                                                                                                                                                                                   |
| `explicit-any`                                          | `: any`, `as any`, `<any>`, `any[]`, `any` as a type argument, `$any()` in templates, `as unknown as`, in an added line.                                                                                                                                                                                                                                                                                                                                                        | Added lines.                                                                                                                                                                                                                                                                                                                                                   |
| `test-disabled`                                         | `.skip`, `.only`, `.todo`, `.fixme`, `.skipIf`, `.runIf`, `test.slow()`, `xit`/`xdescribe`, `fit`/`fdescribe` in an added line of a spec, `__tests__` or `apps/ui-e2e/src` file.                                                                                                                                                                                                                                                                                                | Added lines.                                                                                                                                                                                                                                                                                                                                                   |
| `test-removed`, `assertions-removed`                    | A test that is gone, or whose assertions (`expect`, `assert`, `verify*` and helpers that call them) went down.                                                                                                                                                                                                                                                                                                                                                                  | Every changed spec file is parsed with TypeScript; tests are matched by full title without its trailing parity tags (`[root-1, ngp-2]`) over all of them, so a test moved to another file, or one that only gained tags, is fine. A test whose title changed but whose body did not, or that only moved to another suite, in the same file, counts as renamed. |
| `parity-test-no-assert`                                 | A test whose title claims a parity trace (`[root-12]`) and that asserts nothing, or only on a literal (`expect(true)`).                                                                                                                                                                                                                                                                                                                                                         | As above. A call to a function imported from a relative path counts as an assertion (it is not read).                                                                                                                                                                                                                                                          |
| `test-config-weakened`                                  | In a `vite`/`vitest`/`playwright` config: `retries` or a timeout raised, a new `exclude`/`testIgnore`/`grepInvert` entry, `passWithNoTests`/`allowOnly` turned on.                                                                                                                                                                                                                                                                                                              | Read with regular expressions from the file text.                                                                                                                                                                                                                                                                                                              |
| `baseline-raised`                                       | A number up in `tools/ratchet/*baseline*.json` (and `a11y-baseline.json`, `published-requirements.json`), a new entry above 0, a baseline deleted.                                                                                                                                                                                                                                                                                                                              | JSON.                                                                                                                                                                                                                                                                                                                                                          |
| `allowlist-grown`                                       | An entry added to `tools/ratchet/shadcn-allow.json` or `apps/ui-e2e/story-skip.json`; a vocabulary of `shared-vocabulary.json` removed, a member removed, or its home moved.                                                                                                                                                                                                                                                                                                    | JSON.                                                                                                                                                                                                                                                                                                                                                          |
| `parity-baseline-lowered`                               | `done` down in a `libs/brain/*/parity/baseline.json`. Up is fine. A deleted baseline whose traces all moved to another library's inventory is compared with that library's baseline.                                                                                                                                                                                                                                                                                            | JSON.                                                                                                                                                                                                                                                                                                                                                          |
| `parity-trace-removed`, `-excluded`, `-reworded`        | A trace that is gone; one that became `not applicable`, `react-only`, `waits for`, `shared`, `breaking` or moved under `## Not applicable`, or got `difference` or one of those words in its note; one whose title changed.                                                                                                                                                                                                                                                     | `parseTraces` of `tools/parity`, by id over every changed inventory.                                                                                                                                                                                                                                                                                           |
| `story-removed`, `example-removed`, `test-page-removed` | A story export gone from `apps/ui-stories` (by story file name and export name), a docs example or preview deleted, a test page deleted. A file renamed with its content kept is not deleted.                                                                                                                                                                                                                                                                                   | Exports and git's rename detection.                                                                                                                                                                                                                                                                                                                            |
| `ts-strictness`                                         | A strict flag of `compilerOptions` or `angularCompilerOptions` turned off, a lenient one (`skipLibCheck`, ...) turned on, an `exclude` entry added, an `include` entry removed, `files` added, `extends` changed.                                                                                                                                                                                                                                                               | Every `tsconfig*.json`, parsed.                                                                                                                                                                                                                                                                                                                                |
| `ci-weakened`                                           | `continue-on-error`, `\|\| true`, `\|\| exit 0`, `set +e`, `--passWithNoTests` added to a workflow, `package.json`, `project.json` or script; a trigger, job or step removed from a workflow; `if:` or `continue-on-error` put on one that was there.                                                                                                                                                                                                                           | Added lines, and a small reader of the workflows' block YAML (not a YAML parser).                                                                                                                                                                                                                                                                              |
| `protected-file`                                        | Any change to `tools/tamper/` (but `approvals.json`) or `CODEOWNERS`. The fingerprint holds a digest of the new content, so an approval covers that version only.                                                                                                                                                                                                                                                                                                               |                                                                                                                                                                                                                                                                                                                                                                |
| `rules-removed`                                         | A line removed from an `AGENTS.md` or `CLAUDE.md`. Added and moved lines are fine.                                                                                                                                                                                                                                                                                                                                                                                              | Removed lines.                                                                                                                                                                                                                                                                                                                                                 |
| `approval-change`                                       | A change to `approvals.json` that does not count (see below). It cannot be approved.                                                                                                                                                                                                                                                                                                                                                                                            |                                                                                                                                                                                                                                                                                                                                                                |

The tool's own files are judged only as `protected-file`.

## Where it starts

The base is the one CI computes (the pull request's base, the merge queue's base, or the commit a push
replaced), moved up to the commit in `tools/tamper/since` when that is later. The `since` file is read
from the base, so a change cannot move it for itself; while the base has no tool yet, the change's own
file is read. When the branch and `since` have both moved on (the default branch was merged in), the
base is the two merged into one tree, so neither side's own changes are reported.

In CI (`tamper` job of `.github/workflows/ci.yml`) the tool runs as the base has it (`git archive` of
`tools/tamper` and `tools/parity` into `tmp/tamper-base`), so a change cannot edit the check that
judges it.

## Sign-off

`approvals.json`:

```json
{
	"owners": ["12345+you@users.noreply.github.com"],
	"approvals": [
		{
			"kind": "suppression",
			"file": "libs/brain/x/src/x.ts",
			"fingerprint": "// eslint-disable-next-line @typescript-eslint/no-explicit-any",
			"reason": "the value comes untyped from the DOM",
			"approvedBy": "your-github-handle"
		}
	]
}
```

An approval names one finding: its `kind`, `file` and `fingerprint`, as the sign-off line prints them
(a line's fingerprint is the line with its whitespace collapsed). It needs a `reason` and `approvedBy`.
It matches the same line in the same file again later, so remove approvals once their change is merged.

A change to `approvals.json` counts only when every commit in the range that changed it:

- has an author email in `owners`, and a committer email in `owners` (or `noreply@github.com`, which
  GitHub uses for edits made on github.com);
- carries no AI agent trailer (`Co-Authored-By: Claude`, `Claude-Session:`, `noreply@anthropic.com`,
  `Generated with Claude Code`, ...) and no AI agent name or email (`Claude`, `@anthropic.com`).

`owners` is read from the base, so a change cannot add its own author. `TAMPER_OWNERS` (comma or space
separated) adds owners; CI sets it from the repository variable `TAMPER_OWNERS`. When the change does
not count, the base's approvals stay in force and the change is an `approval-change` finding.

## What the repo owner sets up

1. **Your email in `owners`.** `owners` ships empty; only you know which email your commits carry. Add
   the one you commit with (for commits made on github.com, the noreply address under Settings, Emails:
   `<id>+<handle>@users.noreply.github.com`). Owners are read from the base, so the commit that adds
   the first owner has no owner to vouch for it: either set the repository variable `TAMPER_OWNERS`
   (Settings, Secrets and variables, Actions, Variables) to that email first, or merge that one
   commit with your admin rights.
2. **Your handle in `.github/CODEOWNERS`.** Replace `@<your-handle>` and remove the leading `# ` of
   each rule.
3. **Branch protection** of the default branch (or a ruleset): require the `tamper` status check, and
   turn on "Require review from Code Owners". Then a change to `approvals.json`, `tools/tamper/`, a
   lint, TypeScript or test config, or a workflow (the `tamper` job included) needs your review, and a
   pull request that removes the `tamper` job cannot merge, because the required check never reports.
4. **Agents commit under their own identity.** The check tells your commits from an agent's by the
   email. An agent that commits as you passes the owner check.

## What it cannot do

It makes weakening a check visible and attributable; it does not make it impossible. Anyone who holds
your credentials (a token, an SSH key, a logged-in browser) can commit as you, edit `approvals.json`
and approve a review as you. Code owner review and the required check only help while your account is
yours alone. The detectors are heuristics: a weakening in a form they do not know (a new kind of config,
a check moved to another file) is not found, which is why `CODEOWNERS` covers the configs as well.

## Tests

```
node --test 'tools/tamper/__tests__/*.test.mjs'
```
