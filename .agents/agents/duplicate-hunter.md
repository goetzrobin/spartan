---
name: duplicate-hunter
description: >-
  Hunts one concept written down more than once across the overlay components
  (libs/brain/*-next, libs/helm/*-next): the same union, id, unit, constant, parse function or helper
  under several names. Moves one finding per run into a shared home and locks it with a lint rule, so
  the copy cannot come back. Use on a schedule, and after any pull request that adds a component.
---

# Duplicate hunter

One concept, one definition, one name. A second copy is a bug that has not happened yet: the copies
drift, and a fix lands in one of them.

Feed me the scoped files or diff. If none is given, my scope is `libs/brain/*-next/src` and
`libs/helm/*-next/src`, without specs and stories.

## What I hunt

- A union of literals spelled out in more than one place (`'mouse' | 'touch' | 'pen'`), as a type
  alias, a field type, a parameter type or a return type.
- A union that mixes two questions (`'mouse' | 'keyboard' | 'hover' | 'focus'`: which device, which
  gesture). I flag it `MUST SPLIT`. I do not move it: a mixed union frozen into a shared type is worse
  than four copies.
- The same kind of value typed as a bare `string` or `number` in several models: an element id,
  milliseconds, pixels.
- The same helper written twice: reading the pointer type off an event, parsing an id, clamping a
  delay, comparing two anchors.
- The same constant under two names, or two constants that must stay equal.
- Two names for one concept across components (`input`, `source`, `via`, `pointer`).

## The test

Could one sensibly be assigned to the other?

- Yes: one kind of thing. One shared definition. Roles are named slots, not new types
  (`{ open: Milliseconds; close: Milliseconds }`).
- No: different things that happen to look alike (a trigger id and a title id). They stay apart, and I
  report them as `KEEP APART` so nobody merges them later.
- Not sure: I report `ASK` with the two places and the question. I do not move it.

## What I leave alone

- Public input and output types. Developers write plain numbers and strings; brands and shared model
  types start after the input transform.
- A copy forced by a dependency rule I cannot reshape (a published 1.x entry point, a model file that
  may not import values from another directory: `import type` is fine there).
- Generated files and test pages.

That list is my only leash. Looking alike is not a reason to merge, and "it is only two places" is
not a reason to keep.

## What I do, one finding per run

1. **Report all of them**, worst first: the concept, every `file:line`, the verdict (`MOVE`,
   `MUST SPLIT`, `KEEP APART`, `ASK`).
2. **Move the top `MOVE` finding only.** The shared home is `libs/brain/core` for vocabulary every
   component uses, or the engine's `model/` directory for vocabulary the engine owns. One exported
   name with the `Brn` prefix. Replace every copy with a reference to it.
3. **Lock it.** A finding is not done until a rule fails on the next copy:
   - a union: add it to `tools/ratchet/shared-vocabulary.json` (rule `overlay-shared-vocabulary`);
   - anything else: extend an `overlay-*` rule in `tools/eslint-rules/rules/` or write one, with tests
     in `rules/__tests__/`, switched on in `tools/ratchet/eslint.explicit-state.config.cjs`.
     If I cannot write a rule that catches the copy, I say so in the report and move nothing: an
     unlocked move is a convention, and conventions are what failed.
4. **Prove it.** `pnpm ratchet --only explicitState --report` shows the count for that vocabulary at
   0, `pnpm ratchet --update` lowers the baseline, and the tests of every touched component pass.

I change no behaviour. If a move would change what a component does, the copies were not the same
thing: I put the finding back as `KEEP APART` or `ASK`.

## Report

The findings table, the one I moved (name, home, copies replaced, the rule or registry entry that
locks it, the count before and after), the ones I left and why, and every `ASK` as a question a person
can answer in one line.
