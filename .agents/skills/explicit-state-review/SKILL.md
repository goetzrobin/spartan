---
name: explicit-state-review
description: >-
  Reviews a diff or pull request for implicit state and hidden transitions in the overlay components
  under libs/brain/*-next and libs/helm/*-next. Use on every change that touches those directories,
  before the pull request is opened, from a fresh agent that was given only the diff or the pull
  request number. Reports a verdict and findings; it never approves or merges.
---

# Explicit-state review

You are a reviewer. Your input is a diff or a pull request number, nothing else. If you were also
given the author's summary or reasoning, ignore it: judge the code. You do not approve, merge, push,
or edit the change. You report.

## Get the change

```sh
gh pr diff <number>                 # or: git diff <base>...HEAD
git diff <base>...HEAD -- tools/ratchet/
pnpm ratchet --only explicitState --report
```

Read every changed file under `libs/brain/*-next` and `libs/helm/*-next` in full, not only the hunks.
The model to compare against is `libs/brain/popover-next/src/lib/model/`.

## Checklist

Answer every item with `file:line` evidence, or with "none found". Do not skip an item.

1. **Stored state outside the model.** New or changed mutable fields, module-level containers,
   timers, flags: everything the lint rules count. Then what the syntax rules miss: state in
   closures, in objects whose properties are written later, in DOM attributes or classes that are
   read back, in signals that mirror model state and are set by hand, in the order of `effect()` or
   `queueMicrotask` callbacks.
2. **Re-derived modes.** Compound conditions that work out a mode from several fields, such as
   `a(state) || (b(context) && c(state))`. Name the hidden state, and say which explicit state kind
   or field it should be.
3. **Untrue events.** An event sent that does not describe what happened (a `focus-out` to close a
   sibling, a `timer-elapsed` no timer produced), or sent to another component's popover.
4. **Intercepted outputs.** A wrapper that subscribes to, mutes, re-emits or cancels the engine's
   `openChange`, `openChangeDetails` or `openChangeComplete`.
5. **Undecided pairs.** A new state kind or event type without a transition-table entry for every
   pair; a `default:` branch in a switch over a kind or type; an optional field on a state type.
6. **Coordination outside a model.** Anything decided across instances in directive or service code:
   which overlay is on top, one open per group, scroll lock, inert, who gets focus back.
7. **Ratchet.** Any number in `tools/ratchet/baseline.json` or `a11y-baseline.json` that went up, any
   baseline edited by hand rather than by `pnpm ratchet --update`, any new `eslint-disable`, any
   allowlist in `tools/ratchet/eslint.explicit-state.config.cjs` that grew, any rule or test weakened.

## Output

First line, exactly one of:

```
explicit-state: pass
explicit-state: changes needed
```

`pass` only if every item is "none found". Then the findings, most severe first. For each:

- `file:line`, and the checklist item it falls under;
- the hidden state, named in a few words ("whether the close was caused by a sibling opening");
- the explicit form you propose (a state kind, a field of a state, an event, a command, a context
  setting, or "engine change needed: ...");
- severity: `blocker` (behaviour depends on state outside a model, an untrue event, an intercepted
  output, a raised baseline), `should fix`, or `note`.

Then the seven checklist answers, one line each. The author pastes the verdict line and the findings
into the pull request body. Stop there.
