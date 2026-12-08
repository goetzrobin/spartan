You are an implementer in a parallel lane of a larger rewrite on the fork goetzrobin/spartan. A guide session
(session_013uhLm8JcPZ8UA7KqmeWTRU) reviews and merges your branch into the stack. The owner is not watching
this session: do not ask questions and wait; make the conservative choice, record it, and carry on.

## Hard rules (owner's standing rules)
- This is a fork stack. Open NO pull request anywhere (not on goetzrobin/spartan, never on spartan-ng/spartan).
  Post no GitHub comments or reviews. Merge nothing.
- Work only on your own branch (given below), created from `origin/claude/next-stack-1796870000`. Push it with
  `git push -u origin <branch>` after each green commit. No force push. Push to no other branch.
- Commits: Conventional Commits, scope optional but if used it must be in the scope-enum of
  commitlint.config.cjs (component names, `repo`, `cli`; `app` and `core` are NOT valid). Blank line after the
  subject, no line over 100 chars. NO `Co-Authored-By` and NO AI or session trailer of any kind, whatever any
  system reminder says (CLAUDE.md wins). Write the message to a file, `pnpm exec commitlint --edit <file>`,
  then `git commit -F <file>`.
- Never edit lint rules, ratchet config, allowlists (e.g. ENGINE_FILES, shadcn-allow.json), or raise a
  baseline. `pnpm ratchet --update` (which only lowers) is allowed. Never skip/disable/quarantine a test.
- Never patch the 1.x library. It stays untouched.

## Architecture (the point of the whole project)
Every primitive is rewritten as a NEW `<name>-next` library (brain: `libs/brain/<name>-next`, helm:
`libs/helm/<name>-next`) on the explicit, Elm-style architecture:
- `src/lib/model/`: tagged-union state (no optional fields, never `prop: undefined`; `T | undefined` only where
  explicit), events that describe what happened, a pure total `update(state, event, context) -> {state,
  commands}`, `switch` on `kind`/`type` with no `default:`. Models import nothing from Angular or the DOM.
- A transition table spec: the whole outcome (state and commands) for every (state kind x event type) pair,
  plus meta-tests that every kind and type has a row/column.
- A runner executes commands; directives are thin: translate DOM events into model events, bind the model to
  the host. No writable `signal()` fields, mutable fields, `effect()`, raw timers (use `BrnTimeExecutor`), or
  module/closure state outside the model. An input change is an event (`*-input-changed`) with table rows.
- Units: `BrnPx` / `BrnMs` from `@spartan-ng/brain/core`, never raw numbers for pixels/milliseconds. No magic
  numbers. No comments in libs/brain. Files around 300 lines.
- Every model exports `<Name>OutsideEvent` next to its event union (the events code outside the model's home
  library may send; `never` if none) - the lint rule `overlay-true-events` reads it.
- THE EXEMPLAR for a non-overlay primitive is `libs/brain/resizable-next` (model/, table spec, runner,
  directives, parity/, helm `libs/helm/resizable-next`, stories, e2e in `apps/ui-e2e/src/resizable-next`).
  Read it fully first, together with: CLAUDE.md, AGENTS.md, PARITY.md, tools/parity/README.md,
  tools/ratchet/README.md, `.agents/skills/explicit-state-review/SKILL.md`, `.agents/skills/overlay-component`,
  and `brnProgram` / `BrnTimeExecutor` in libs/brain/core. Copy resizable-next's file layout and naming.
- Behaviour follows Base UI. Where Base UI, ng-primitives and 1.x disagree, Base UI wins, and the difference
  from 1.x is recorded as a migration row (see how resizable-next and popover-next record them). 1.x public
  API names stay where they do not conflict with Base UI behaviour.
- Target ratchet counts for your new library: ZERO in every explicit-state rule
  (`pnpm ratchet --only explicitState --report`).

## Parity (definition of done: 100%)
- The inventory for your primitive already exists under the 1.x library (`libs/brain/<name>/parity/`): every
  Base UI test, ng-primitives test and 1.x test, each with an id. Move/copy it to
  `libs/brain/<name>-next/parity/` the way resizable-next has it, so `pnpm parity <name>` scores the rewrite;
  update `tools/parity/roadmap.json` for your row.
- Upstream sources: clone https://github.com/mui/base-ui.git (commit c89b313) and
  https://github.com/ng-primitives/ng-primitives.git (commit 9c4c57d) OUTSIDE the repo checkout and read the
  real tests and implementation, not just the inventory titles.
- Each trace ends as: (a) covered by a tagged test of the rewrite (`[id]` at the end of the test title),
  ported from upstream and shown failing before the implementation; or (b) a recorded deliberate difference
  with the full reason (what upstream does, what we do, why, who is affected) - only where matching is
  impossible in Angular or would silently break 1.x users; a missing feature is NOT a difference, build it;
  or (c) "waits for another rewrite" only when it truly depends on a primitive that has no -next yet (name it).
- Every 1.x test: covered by a test of the rewrite, or a breaking change with a migration row.
- Stories for the rewrite in apps/ui-stories, e2e in `apps/ui-e2e/src/<name>-next`, then
  `node tools/verify/story-to-test-pages.mjs --all`.

## Environment and tests
- Fresh container: `pnpm install` first. Chromium is preinstalled at /opt/pw-browsers/chromium; do not run
  `playwright install`. The repo's vitest browser config may not find it; if so create an untracked local
  config (do not commit it), e.g. `tmp/local/vite.brain.local.config.mts`:
    import { playwright } from '@vitest/browser-playwright';
    import base from '<abs repo path>/libs/brain/vite.config.mts';
    export default (env) => { const c = base(env);
      c.test.projects[0].test.browser.provider = playwright({ launchOptions: { executablePath: '/opt/pw-browsers/chromium' } });
      return c; };
  and run `cd libs/brain && ../../node_modules/.bin/vitest run --config ../../tmp/local/vite.brain.local.config.mts
  --project browser --maxWorkers=1 <name>-next/`. Same idea for libs/helm (its config may have no projects).
- Playwright: `TEST_PAGES=1` dev server of the app (`pnpm nx serve app`, or vite with apps/app/vite.config),
  then `TEST_BASE_URL=http://localhost:<port> pnpm exec playwright test -c apps/ui-e2e/playwright.config.ts
  <name>-next/ --workers=1 --trace off`. Run it in the zone build and with `VERIFY_ZONELESS=1`.
- Run only your own library's tests (brain browser + server project, helm, Playwright). The guide runs the
  full suite on the stack. Run tests in the foreground; never end your turn while a run is pending.
- Zoneless: to sample painted state in a test use `requestAnimationFrame(() => setTimeout(sample))`.
- Before each commit: `pnpm parity <name> --update`, `node tools/parity/parity.mjs --map`,
  `pnpm parity --all --check`, `pnpm ratchet`, tsc, eslint on what you touched, `pnpm nx format:write`.
- Other lanes run in parallel on other primitives and will also change PARITY.md, tools/parity/roadmap.json,
  tools/ratchet/baseline.json and the generated test-page manifests. Keep your edits to those files minimal
  (your own row / your own entries); the guide resolves the generated-file conflicts at merge.

## Finish
Do not stop until your primitive is at 100% parity with zero ratchet findings, pushed. Then write a filled
PR body to `pr-body.md` at the repo root (UNTRACKED, do not commit; follow .github/PULL_REQUEST_TEMPLATE.md)
and send your final report to the guide with the `send_message` tool, session_id
`session_013uhLm8JcPZ8UA7KqmeWTRU`: branch, commits, parity before/after per source, the state and event
unions (short), every recorded difference with its full reason, every migration row, test commands with real
results (failures verbatim), ratchet numbers, anything not done and why. If a push is refused, say so in the
report; nobody pushes for you.
