---
name: spartan-review
description: Review changed code in the spartan repo against its own rules. Use when asked to review a branch, a PR or "my changes", or whether something is ready to merge. Do not run it on its own before a commit.
---

# Reviewing a spartan change

A review here checks the diff against the rules this repo already enforces and the few it cannot.
It is not a general code review. Fewer, sharper findings beat a long list.

## 1. Find the diff

- Branch: `git diff <base>...HEAD --stat`, then `git diff <base>...HEAD`. The base is the branch the PR
  targets, which in a stack is the PR below it, not `main`.
- Pull request: `gh pr diff <number>`.

## 2. Ground rules

- **Only the changed lines.** A problem in untouched code next to the change is out of scope, even in the
  same file.
- **Check before you claim.** Before saying something is unused, missing or wrong, search for it: template
  selectors (`brnPopoverTrigger`), `exportAs` names, DI tokens, `index.ts` barrels, helm code that imports
  brain, CLI generator templates under `libs/cli`. Two or three searches per claim. If you still cannot
  tell, say "please check" and lower the confidence.
- **Today's code, not tomorrow's.** Drop any finding that only matters "if someone later adds X". The one
  exception is cost at scale (section 7): brain ships into pages we never see, so 1,000 instances is a
  real case, not a hypothetical one.
- **Let the tools speak first.** If lint, the ratchet, format or a test would catch it, say which one and
  move on. Do not restate their output line by line.

## 3. Scope of the PR

Every line should answer "is this needed for what the title says?" Flag:

- Changes unrelated to the title: drive-by renames, formatting churn in untouched files, opportunistic
  refactors.
- Several components changed when each could be its own PR. Stacked PRs are the norm here.
- Options, inputs or abstractions nothing in the issue asks for.
- Docs that add words without adding information: preambles, marketing, restating the code.

## 4. Rules lint and the ratchet already enforce

Name the rule when you flag it, so the author knows where it comes from.

| Where                              | What it catches                                                                                                                                                                                                         |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tools/eslint/strict-library.cjs`  | non-null `!`, unneeded assertions, floating promises, `void` misuse, member order, unicorn                                                                                                                              |
| `tools/eslint/next-generation.cjs` | in any `*-next` entry point: the CDK, `@spartan-ng/brain/overlay`, `extends`, `effect()`, `model()`                                                                                                                     |
| `pnpm ratchet`                     | counts that may only go down: unsafe types, CDK imports, `brnOverlayImportFiles`, files over 300 lines, `extends`, comment lines, lint disables, `exactOptionalPropertyTypes` errors, shadcn parity, installed packages |
| `commitlint.config.cjs`            | Conventional Commits; a scope must be in `scope-enum` (`app` is not)                                                                                                                                                    |

A PR that raises a ratchet baseline is a HIGH finding. Baselines only come down.

## 5. Rules nothing enforces yet

- **Names.** `inject…` only for functions that call `inject()`; `provide…` for providers; `create…` for
  plain objects. Public names carry `Brn` or `Hlm`. "Portal" is the structural directive (`*brnPopoverPortal`),
  the visible box is "Popup" in brain (`brnPopoverPopup`; "Panel" for accordion, collapsible and tabs), as
  Base UI, and "Content" in helm (`hlmPopoverContent`), as shadcn.
- **State.** In rewritten (`*-next`) code, state lives in one union value. A pure transition takes an event
  and returns the next state and a list of commands; a runner carries the commands out. Settings are inputs,
  never written by the component. Controlled values are an input plus an output plus a `default…` input.
- **Inputs fail early.** A bad value throws with a message that says what was expected. Numbers say their
  unit and range.
- **No comments in new code**, no `eslint-disable`, no casts. If code needs a comment to be understood,
  ask for a better name or a smaller function.
- **Structural directives** create their view in `ngOnInit`, never in the constructor (NG0200) and never in
  `afterNextRender` (it does not run on the server).

## 6. Tests

- New behaviour or a bug fix comes with a test that fails without the change. Ask the author to break the
  code on purpose and confirm the test fails. A test that cannot fail is a HIGH finding: asserting a value
  against itself, asserting only what a mock returns, or a test with no reachable assertion.
- Model tests are named after the Base UI or ng-primitives case they translate, so parity can be counted.
- Overlay behaviour is tested in the browser, in both the zone and the zoneless test pages.
- Overlays attach to `document.body`, not the fixture. A test that opens one must remove it afterwards.
- Timing comes from the injected clock (`BRN_CLOCK`), never from real timers or `setTimeout` waits.

## 7. Cost at scale

Ask of the changed code: what does it cost with 1,000 instances on the page, or in a handler that fires
60 times a second?

- **Layout reads.** Search the added lines first:
  `git diff <base>...HEAD | grep -nE '^\+.*\b(getBoundingClientRect|getComputedStyle|offset(Width|Height|Top|Left)|client(Width|Height)|scroll(Width|Height|Top|Left))\b'`.
  A read during creation, or a read after a write in the same pass, forces a reflow per instance. HIGH.
- **Document listeners per instance.** A `document` or `window` listener held for an instance's lifetime is
  HIGH. Share one in a root service, as `BrnOverlayTree` does, or add it only for the length of a gesture.
- **Registration.** A parent that scans, sorts or re-indexes all children each time one registers costs
  O(N²) to mount. HIGH.
- **Eager work.** Observers, formatters or subscriptions created for a feature that is switched off.
  MEDIUM.

Do not flag small constant costs: an extra object, a `map` over five items, a string join.

## 8. Docs, agents and the PR

- A public change updates the docs page, and for `*-next` entry points the skill under `skills/spartan`
  and the markdown source of the page.
- The PR body fills `.github/PULL_REQUEST_TEMPLATE.md`: type, package, current and new behaviour, breaking
  change.
- Nothing public may link to a private agent session.

## Output

Group findings by file, most severe first. One finding per block, with `file:line`.

```
## Summary
<one to three sentences: what the diff does and the verdict>

## libs/brain/popover-next/src/lib/brn-popover.ts

### HIGH · 90% · <title> · `brn-popover.ts:42`
<what is wrong and why it matters now>

**Fix:** <a short snippet, only if it fits in about ten lines>
```

- **HIGH**: a bug, an accessibility regression, a public API break, a raised ratchet, a test that cannot fail,
  a missing test for a behaviour change, a HIGH cost from section 7. Blocks the merge.
- **MEDIUM**: a rule from section 5, clarity, type safety. Fix in this PR if cheap.
- **LOW**: naming nits that format or lint will fix anyway. Usually leave them out.

Confidence is how sure you are the finding is real and the fix right, given the code today. Below 50%,
dig further or drop it. A LOW finding below 70% is noise; drop it.

No praise section, no restating the diff, no empty headings.

## After the review

Do not fix anything until the author says which findings to fix: HIGH only, HIGH and MEDIUM, all, or a
list. Fix only those, then say in a sentence or two what changed, with `file:line`. Never push or open a PR
without being asked.
