# Separator traces

Sources, each test listed once:

- Base UI `packages/react/src/separator`, commit 37df60d (v1.10.0). Ids `sep-<n>`.
- ng-primitives `packages/ng-primitives/separator`, commit 9c4c57d. Ids `ngsep-<n>`.
- Our own Angular traces. Ids `ng-sep-<n>`.
- 1.x tests of the separator, commit 1018df53. Ids `old-sep-<n>`, in the last part.

The separator (`libs/brain/separator`) is one directive, `BrnSeparator`, with two inputs: `orientation` and `decorative`. It differs from both upstream libraries in two ways:

- It is decorative by default, as in Radix and shadcn: the role is `none`. With `decorative` false the role is `separator`.
- It sets `aria-orientation` only when it is vertical and not decorative. Horizontal is the ARIA default for a separator, so we leave the attribute off. `data-orientation` is always set.

A global default orientation comes from `provideBrnSeparatorConfig`, as `provideSeparatorConfig` does in ng-primitives.

Each note holds the layer and one status:

- **covered**: a test proves it. The spec and test title follow; the test carries the id as a tag.
- **gap**: we have the behaviour, and no test proves it. The missing test follows.
- **not applicable**: the test is about React. These are in the last section.

Layers: every test here is a **browser** test (the brain directive has no model).

Spec files: `e2e` is `apps/ui-e2e/src/separator/separator.spec.ts`. The brain and helm separators have no spec.

# Base UI separator tests

## Separator.test.tsx

1. `sep-1` **renders a div with the `separator` role** (browser; covered)
   e2e: "should find one horizontal decorator and two vertical decorators, which are display only". Our separator needs `decorative` false for this role; the story sets it.
2. `sep-2` **sets aria-orientation="$orientation"** (browser; gap)
   A family of two. Horizontal leaves `aria-orientation` off on purpose (see above). Missing test: a non-decorative vertical separator has `aria-orientation="vertical"`, and a horizontal one has none.

# ng-primitives separator tests

## separator-component.test.ts

1. `ngsep-1` **exposes role="separator"** (browser; covered)
   e2e: "should find one horizontal decorator and two vertical decorators, which are display only". The helm separator is our reusable component; it applies `BrnSeparator` as a host directive.
2. `ngsep-2` **defaults to a horizontal orientation** (browser; gap)
   The story passes `orientation` explicitly. Missing test: a separator without `orientation` has `data-orientation="horizontal"`.
3. `ngsep-3` **forwards a vertical orientation to the primitive** (browser; gap)
   The e2e test sees `data-orientation="vertical"` on the helm separator, but only on decorative ones, so `aria-orientation` is never checked. Missing test: a non-decorative vertical helm separator.

## separator-primitive.test.ts

### roles & attributes

1. `ngsep-4` **should expose role="separator"** (browser; covered)
   e2e: "should find one horizontal decorator and two vertical decorators, which are display only".
2. `ngsep-5` **should default to horizontal orientation** (browser; gap)
   As `ngsep-2`, on the brain directive.
3. `ngsep-6` **should reflect a vertical orientation** (browser; gap)
   Missing test: `aria-orientation` and `data-orientation` are `vertical` on a non-decorative vertical separator.
4. `ngsep-7` **should reflect an explicit horizontal orientation** (browser; covered)
   e2e: "should find one horizontal decorator and two vertical decorators, which are display only". The story sets `orientation="horizontal"`; the test checks `data-orientation`.
5. `ngsep-8` **should support binding the orientation via property syntax** (browser; gap)
   Missing test: `[orientation]="'vertical'"` gives the same attributes as the static attribute.

### configuration

1. `ngsep-9` **should honour a globally provided orientation** (browser; gap)
   Missing test: with `provideBrnSeparatorConfig({ orientation: 'vertical' })` a separator without `orientation` is vertical.
2. `ngsep-10` **should let an explicit orientation win over the global config** (browser; gap)
   Missing test: the input wins over `provideBrnSeparatorConfig`.

### reactive updates

1. `ngsep-11` **should update the orientation attributes when the input changes** (browser; gap)
   Missing test: changing `orientation` from horizontal to vertical updates both attributes.

# Angular traces

## Angular

1. `ng-sep-1` **a decorative separator has the role none and no aria-orientation** (browser; covered)
   e2e: "should find one horizontal decorator and two vertical decorators, which are display only". This is the default; neither upstream library has a decorative separator.

## Not applicable

1. `sep-3` **describeConformance in Separator.test.tsx** (react-only: ref type and render prop)

## 1.x

Every 1.x test of the separator, once, under its spec file, with its title word for word. The separator is still on its 1.x code and its rewrite has not started, so every trace here is open: it is done when a test of the rewrite carries its id, or when its note says `breaking <migration>:<row>` and that row is in the 1.x migration.

### apps/ui-e2e/src/separator/separator.spec.ts

1. `old-sep-1` **should find one horizontal decorator and two vertical decorators, which are display only** (browser)
