---
name: overlay-component
description: >-
  Builds or changes an overlay component under libs/brain/*-next (popover, tooltip, hover card, dialog,
  alert dialog, menu, context menu, menubar, navigation menu, or a new one) with explicit state only:
  a pure model first, thin directives second. Use before writing or editing any file in a -next entry
  point, and when a ratchet count in the explicitState section went up.
---

# Overlay component: model first

Work in this order. Do not start a step before the one above it is done.

## 1. Write down the behaviour as states and events

- List every state the component can be in. Each is a `kind` of one union type named `...State`. No
  optional fields: a field that is "sometimes there" is a second state, so add a kind or use `null`.
- List every event: something that really happened (a press, a key, a timer that elapsed, an input
  that changed). One union type, discriminated by `type`.
- List the commands: what the outside world must do (`mount-view`, `focus`, `start-timer`, ...).
- If the engine in `libs/brain/popover-next/src/lib/model/` already has the state or event, use it.
  If it cannot express the behaviour, STOP and report the missing engine capability. Do not work
  around it in a wrapper.

## 2. Write the pure update in `src/lib/model/`

- `update(state, event, context) -> { state, commands }`. Plain data in, plain data out.
- No `@angular/*`, no DOM types, no `document` / `window`, no timers, no `Date.now()`.
- Import values only from files in the same `model/` directory; `import type` from other packages.
- Every `switch` over `.kind` or `.type` lists every case. No `default:`.

## 3. Write the transition table before any directive

- Model spec that lists every (state kind x event type) pair with the resulting state kind and
  command types. Copy the shape of
  `libs/brain/popover-next/src/lib/model/brn-popover-transition-table.spec.ts`.
- A new state kind or event type in an existing model means a new row or column there, with one
  deliberate outcome per pair. "Unchanged, no commands" is a decision; write it down.

## 4. Write the directives as thin adapters

- A directive listens to the DOM, sends an event, and renders signals computed from model state.
- Every class field is `readonly`. No flags, no remembered values, no `Map` / `Set` fields, no
  module-level containers, no `let` reassigned from a callback.
- No `setTimeout` / `setInterval` / `requestAnimationFrame`. Return `start-timer` from the model.
- Send only what happened, only to your own popover: `this._popover.send({ type: '...' })`. Never
  through another component (`entry.menu.popover.send(...)`), never an event the engine observes
  itself (`focus-out`, `escape-key`, `outside-press`, `timer-elapsed`, `unmount`, `open-input`).
- Never `.subscribe(` to a popover's `openChange` / `openChangeDetails` / `openChangeComplete`, and
  never call `.cancel()` on a change. Behaviour is model configuration or an event.
- No comments in `libs/brain`; put the meaning in names and test names.

## 5. Check

```sh
pnpm ratchet --only explicitState --report   # per rule, per component, per file:line
pnpm exec vitest run --config tools/eslint-rules/vitest.config.mts
node --test "tools/ratchet/__tests__/**/*.test.mjs"
pnpm nx test brain                            # includes the transition table
pnpm ratchet && pnpm parity --all --check
pnpm nx format:write && pnpm run lint
```

- A count above its baseline fails. Fix the code. Never raise a baseline, never edit
  `tools/ratchet/baseline.json` by hand, never add `eslint-disable` (this check ignores it).
- A count that went down: run `pnpm ratchet --update` and commit the lower baseline.
- A new `-next` component starts at 0 for every rule, and `componentsWithoutModel` must be 0 for it.

## 6. Review before the pull request

Every pull request that touches `libs/brain/*-next` gets the explicit-state review before it is
opened: start a fresh agent, give it only the diff (not your summary), and have it follow
`.agents/skills/explicit-state-review/SKILL.md`. Paste its verdict line and findings into the pull
request body, and tick the explicit-state line of the checklist.
