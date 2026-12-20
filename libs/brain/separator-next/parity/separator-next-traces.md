# Separator (next) traces

The inventory of `separator-next`, the rewrite of the separator (`libs/brain/separator-next`,
`libs/helm/separator-next`). It is scored against:

- Base UI `packages/react/src/separator`, commit 37df60d (v1.10.0). Ids `sep-<n>`.
- ng-primitives `packages/ng-primitives/separator`, commit 9c4c57d. Ids `ngsep-<n>`.
- Our own Angular traces. Ids `ng-sep-<n>`.
- 1.x tests of the separator, commit 1018df53. Ids `old-sep-<n>`, in the last part.

This file is named `separator-next-traces.md`, not `separator-traces.md`, because
`libs/brain/separator/parity/separator-traces.md` already holds the inventory of the 1.x separator and an
inventory is found by its file name.

## No model

The separator has no state. `BrnSeparator` has two inputs, `orientation` and `decorative`, and three host
attributes that are functions of those inputs: `role`, `aria-orientation` and `data-orientation`. Nothing
happens to a separator: it has no events, no transitions and no commands. So this library has no `model/`
directory, no transition table and no runner, and `componentsWithoutModel` counts it as 1. A model with one
state kind and no events would only be there to move that number.

## Behaviour

Base UI and ng-primitives agree, and the rewrite follows them:

- The role is `separator`.
- `aria-orientation` is always set, also when it is `horizontal`.
- `data-orientation` is always set.

The 1.x separator was decorative by default (role `none`, as in Radix) and left `aria-orientation` off for
a horizontal separator. Both are changed on purpose, with a row each in the 1.x migration
(`separator-1x:decorative-default`, `separator-1x:aria-orientation-horizontal`).

`decorative` stays as an input, because neither upstream library has a way to take a separator out of the
accessibility tree and 1.x users have it in their templates. With `decorative` the role is `none` and
`aria-orientation` is left off, as in 1.x. `provideBrnSeparatorConfig` sets the default of `orientation`, as
`provideSeparatorConfig` does in ng-primitives, and also the default of `decorative`, so an application can
keep the 1.x default in one place.

Each note holds the layers a trace needs. Layers: every test here is a **browser** test (the brain
directive has no model).

Spec files: `brain` is `libs/brain/separator-next/src/lib/brn-separator.spec.ts`, `helm` is
`libs/helm/separator-next/src/lib/hlm-separator.spec.ts`, `e2e` is
`apps/ui-e2e/src/separator-next/separator-next.spec.ts`.

# Base UI separator tests

## Separator.test.tsx

1. `sep-1` **renders a div with the `separator` role** (browser)
   brain: "renders a div with the `separator` role". e2e: "a separator that is not decorative has the separator role and its orientation".
2. `sep-2` **sets aria-orientation="$orientation"** (browser)
   A family of two. brain: "sets aria-orientation="%s"", once for each orientation.

# ng-primitives separator tests

## separator-component.test.ts

The helm separator is our reusable component; it applies `BrnSeparator` as a host directive.

1. `ngsep-1` **exposes role="separator"** (browser)
   helm: "exposes role="separator"".
2. `ngsep-2` **defaults to a horizontal orientation** (browser)
   helm: "defaults to a horizontal orientation".
3. `ngsep-3` **forwards a vertical orientation to the primitive** (browser)
   helm: "forwards a vertical orientation to the primitive".

## separator-primitive.test.ts

### roles & attributes

1. `ngsep-4` **should expose role="separator"** (browser)
   brain: "renders a div with the `separator` role".
2. `ngsep-5` **should default to horizontal orientation** (browser)
   brain: "should default to horizontal orientation".
3. `ngsep-6` **should reflect a vertical orientation** (browser)
   brain: "should reflect a vertical orientation".
4. `ngsep-7` **should reflect an explicit horizontal orientation** (browser)
   brain: "should reflect an explicit horizontal orientation".
5. `ngsep-8` **should support binding the orientation via property syntax** (browser)
   brain: "should support binding the orientation via property syntax".

### configuration

1. `ngsep-9` **should honour a globally provided orientation** (browser)
   brain: "should honour a globally provided orientation".
2. `ngsep-10` **should let an explicit orientation win over the global config** (browser)
   brain: "should let an explicit orientation win over the global config".

### reactive updates

1. `ngsep-11` **should update the orientation attributes when the input changes** (browser)
   brain: "should update the orientation attributes when the input changes".

# Angular traces

## Angular

1. `ng-sep-1` **a decorative separator has the role none and no aria-orientation** (browser)
   brain: "a decorative separator has the role none and no aria-orientation". Neither upstream library has a decorative separator. It is no longer the default (`separator-1x:decorative-default`).

## Not applicable

1. `sep-3` **describeConformance in Separator.test.tsx** (react-only: ref type and render prop)

## 1.x

Every 1.x test of the separator, once, under its spec file, with its title word for word.

### apps/ui-e2e/src/separator/separator.spec.ts

1. `old-sep-1` **should find one horizontal decorator and two vertical decorators, which are display only** (browser)
   e2e: the test of the same title, on the `separator-next--default` story. The story sets `decorative` on the two vertical separators and `decorative` false on the horizontal one, as the 1.x story does, so the counts are the same. The horizontal separator now also has `aria-orientation="horizontal"` (`separator-1x:aria-orientation-horizontal`).
