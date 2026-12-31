# Working in this repo (notes for AI agents)

Conventions for this nx workspace, written to avoid the common CI failures.

Agent files live in `.agents/`: skills in `.agents/skills/`, agent definitions in `.agents/agents/`.
`.claude/skills` and `.claude/agents` are symlinks to them, and `CLAUDE.md` only imports this file
(`@AGENTS.md`), so every tool reads the same text. Edit the files under `.agents/` and this file.

## Before pushing: run the CI checks locally

CI (`.github/workflows/ci.yml`) runs the steps below. Run them locally first so a push does not
bounce on something that was avoidable:

- `pnpm run lint`
- `pnpm nx format:write` then `pnpm nx format:check --base=origin/main` - the `format-and-lint`
  job fails on any unformatted file; `format:write` fixes them. Run this AFTER any code change,
  including ones a linter/formatter made, and re-check before committing.
- `pnpm typecheck` - vitest strips types without checking them, so this is the only check of the
  spec files' types (the pre-push hook and CI run it on the affected projects).
- `pnpm run test`
- `pnpm run build`

For work on one primitive, `pnpm check:primitive <folder>` (for example `pnpm check:primitive menu-next`)
runs the fast part of that list in one command: the type checks, the spec files of that folder in
`libs/brain` and `libs/helm`, the lint of `brain` and `helm`, parity, format and ratchet. It stops at the first failed check. Run it
with a pass before each push. It does not replace CI: the `unit` job runs every brain spec file,
split across 12 runners (`unit-brain`), and a change in shared code can break another primitive.

## Never weaken a check to make it pass

If a check is wrong, stop and ask the user. Do not turn a lint rule off or down, add an
`eslint-disable` / `@ts-ignore` / `@ts-expect-error` / `any` / `as unknown as`, skip or delete a test
or an assertion, raise a baseline or a timeout, grow an allowlist, move a parity trace out of scope or
reword it, delete a story or an example, loosen a tsconfig, or soften a CI step.

## Commit messages (Conventional Commits, enforced by commitlint with `failOnWarnings`)

The hooks in `.githooks` (commit message, format, pre-push type check) are switched on by
`pnpm install` (the `prepare` script sets `core.hooksPath`). In a clone where install has not run yet,
run `git config core.hooksPath .githooks` before the first commit. Before pushing a branch, run
`pnpm exec commitlint --from origin/main --to HEAD`: CI checks every commit of the pull request, merge
commits with a custom message included (only the default `Merge X into Y` wording is skipped).

See `commitlint.config.cjs` and `CONTRIBUTING.md`.

- Format: `<type>(<scope>): <subject>` - the scope is OPTIONAL.
- Allowed types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`,
  `chore`, `revert`.
- If you include a scope it MUST be one of the `scope-enum` values (the component names plus
  `cli`, `core`, `nx`, `repo`, `trpc`, `typography`). NOTE: `app` is NOT a valid scope - omit the scope
  for docs-app changes rather than inventing one.
- A blank line is required between the subject and the body, and before the footer.
- No line in the message may exceed 100 characters.
- Do NOT add a `Co-Authored-By` (or any AI) trailer.

## Pull requests

- Always populate `.github/PULL_REQUEST_TEMPLATE.md`: tick the checklist, the PR type, the affected
  package(s), and fill "current behavior" / "new behavior" / breaking-change. Create with
  `gh pr create --body-file <filled-template-file>`.

## Reviewing a change

Use the `spartan-review` skill (`.agents/skills/spartan-review/SKILL.md`) when asked to review a branch
or pull request. It lists what lint and the ratchet already catch and the rules they cannot.

## A failing browser test is a bug until its frames say otherwise

Never call a Playwright failure flaky, or re-run it, before reading its recording. Download the run's
`results-*` artifact and run `node tools/verify/framesheet.mjs <video.webm or test name>`, then read the
sheets: what was on screen, where the pointer was, and in which frame it went wrong. Report that, even
when a re-run passes.

## Every primitive is rewritten on the explicit-state architecture

The goal of the 2.x work: every primitive we maintain, overlay or not, uses the explicit, Elm-style
architecture that `libs/brain/popover-next` established. A model of tagged-union states, events, a
pure `update` function, values derived from the model, and thin directives that only turn DOM events
into events for the model and bind the model to the host.

- A primitive that is not on this architecture yet gets a NEW `<name>-next` library beside its 1.x
  one, in brain and in helm, the way `popover-next` sits beside `popover`. This holds for every
  primitive: checkbox, tabs, slider, resizable, separator, all of them. None is too small.
- Never close a parity trace, add a feature or fix a behaviour by patching 1.x code in place. Do not
  ask whether a primitive should be rewritten or patched: it is rewritten. The 1.x library stays
  untouched until the owner removes it.
- Inventory before you write. The rewrite is scored by `pnpm parity` against the upstream tests (Base
  UI first, then ng-primitives, then the third-party library shadcn builds on, such as
  react-resizable-panels for resizable) and against every 1.x test of the primitive.
- A 1.x test is done only when a test of the rewrite covers it, or when it is an intentional breaking
  change with a row in the 1.x migration. Where the libraries disagree, Base UI wins and the
  difference is recorded.
- A trace closes only with a real test, or as a recorded, justified difference. Never reclassify a
  trace to move a number.

## Explicit state only

Applies to every `libs/brain/*-next` entry point, overlay or not. `pnpm ratchet --only explicitState
--report` checks it; `.agents/skills/overlay-component/SKILL.md` is the order of work.

- Model first. Each `-next` component owns `src/lib/model/` with its state type, its event type and a
  pure `update(state, event, context) -> { state, commands }` before any directive is written.
- All state that affects behaviour lives in that model, or in signals computed from it. Nowhere else.
- No mutable fields (every class field is `readonly`), no `let` that a nested function reassigns, no
  module-level `Map` / `Set` / `WeakMap` / `WeakSet` / `let`, no `setTimeout` / `setInterval` /
  `requestAnimationFrame`. Time is a `start-timer` command the runner executes.
- Model files are pure: no `@angular/*`, no DOM types or globals, no clocks, value imports only from
  the same `model/` directory and from `@spartan-ng/brain/core/pure`.
- `@spartan-ng/brain/core/pure` (`libs/brain/core/pure`) is the one entry point a model may import
  values from: `brnMs`, `brnPx`, typeahead matching, the next-index helpers and the shared unions.
  Every file in it is held to the same pure rule (bucket `core-pure` of the ratchet, which stays
  at 0), and `@spartan-ng/brain/core` re-exports it. Pure code two models need goes there, not into a
  copy per model.
- State types have no optional fields. A `switch` over `.kind` or `.type` lists every case and has no
  `default:`.
- Never wrap, mute or cancel the engine's outputs: no `.cancel()` on an open change, no `.subscribe(`
  on a popover's `openChange` / `openChangeDetails` / `openChangeComplete`. If the engine cannot
  express a behaviour, stop and report it as an engine change.
- Events must be true. Send an event only from the directive that observed it, only to its own
  popover (`this._popover.send(...)`), and never an event the engine observes itself (`focus-out`,
  `escape-key`, `outside-press`, `timer-elapsed`, `unmount`, `open-input`, ...).
- A command that runs app code can throw (an output, a callback, a form's `writeValue`). For such a
  command: nothing that must happen stands behind it in the same command list; the runner reports its
  outcome to the model as an event of the library's own model, also when it throws; several such
  commands each get a step of their own; what follows is the model's answer to that event, not the
  rest of the old list; and no state waits for a later command of the same list.
- Every model declares which of its events code outside its library may send: the file that
  declares `BrnXEvent` (the type its `send` takes) also exports
  `BrnXOutsideEvent = Extract<BrnXEvent, { type: ... }>`, or `never` when nothing outside may send.
  `overlay-true-events` reads it; a model without it is reported (`undeclaredContract`).
- No hidden state in signals or effects. `linkedSignal` (it recomputes only when read and keeps a
  stale value), writable `signal()` class fields outside `model/` (mutable state, the same as a
  mutable field) and `effect` / `afterRenderEffect` (a parent signal replayed as sends by child
  effects is a hidden command channel) are counted per component as `overlay-no-linked-signal`,
  `overlay-no-signal-fields` and `overlay-no-effect`.
- `effect()` is an error in every file of a `-next` library. The one exception is a spec that plays an app
  calling our API from its own effect: there it needs `// effect: <why this test needs one>` on the line
  above it (lint rule `@nx/workspace-next-effect-needs-reason`).
- Durations and pixel offsets are branded. `BrnMs` and `BrnPx` live in `@spartan-ng/brain/core/pure`;
  build them only with `brnMs(n)` (finite, `>= 0`) and `brnPx(n)` (finite), which throw a
  `RangeError` otherwise. `overlay-branded-units` counts model type properties named `*Delay`,
  `*Timeout`, `*Duration`, `*Offset`, `*Ms` or `*Px` (or `delay`, `ms`, ...) that are still a raw
  `number`; that count only goes down as models adopt the brands.
- One concept, one definition. Do not spell out a union that `tools/ratchet/shared-vocabulary.json`
  lists (`'mouse' | 'touch' | 'pen'` is `BrnPointerType` from `@spartan-ng/brain/core`); refer to the
  shared type. A concept two components need goes into `libs/brain/core` and into that file in the
  same change. `.agents/agents/duplicate-hunter.md` is the process.
- A new state kind or event type requires a row or column in
  `libs/brain/popover-next/src/lib/model/brn-popover-transition-table.spec.ts` (or the component's own
  table): one explicit outcome for every pair.
- Never add a component to `ENGINE_FILES` (or any allowlist) to get a rule to 0: fix the code, and
  leave a finding that remains visible for the repo owner to decide on.
- `brnProgram` (`libs/brain/core/src/helpers/brn-program.ts`) is the state cell for new -next
  libraries: a model's state lives in it and changes only through `send`. Its state signal and its
  re-entrancy queue, plus the `BrnIds` counter, are the only state allowed in `libs/brain/core`.
  A command that throws stops the commands behind it in the same list, so a list may say 'write,
  then submit'. It does not stop the events that wait: they are stepped, and `send` throws at the
  end, one error as it is, several as one `AggregateError`. An event whose `update` throws changes
  nothing. Only `dispose` drops events. So never let a state wait for something that a later command
  of the same list would cause: if an earlier one throws, it never comes. Let the runner report the
  result as an event, also for a failure.
- These counts are ratcheted per rule and per component in `tools/ratchet/baseline.json` and may only
  go down. A new component starts at 0. Never raise a number by hand, and never hide a finding
  (inline `eslint-disable` is ignored by this check).
- Every pull request that touches `libs/brain/*-next` gets the explicit-state review
  (`.agents/skills/explicit-state-review/SKILL.md`) from a fresh agent that sees only the diff, before
  the pull request is opened. Its verdict and findings go into the pull request body.
