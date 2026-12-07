# Ratchet

`pnpm ratchet` counts things we want to see less of in `libs/brain` and `libs/helm`, and compares each count
with `baseline.json`. It fails (exit 1) if any count is above its baseline. Counts may only go down. Run one section with
`--only <section>`, for example `pnpm ratchet --only structure`. The run prints how long each section took.

## Sections

All counts cover library source only. Specs, tests, stories, `test-setup.ts` and `src/testing/` are left out.

- `lint`: findings of the type-safety rules in `eslint.ratchet.config.cjs`.
- `explicitState`, the overlay components in `libs/brain/*-next` only: findings of the rules in
  `eslint.explicit-state.config.cjs`, counted per rule and per component (`popover-next`,
  `tooltip-next`, ...) and not per library. See [Explicit state](#explicit-state).
- `structure`, read with the TypeScript parser:
  - `commentLines`: lines inside comments. JSDoc on an exported declaration, a class member, or a member of an
    exported interface or type alias does not count, and neither do directives (`eslint-disable`,
    `prettier-ignore`, `@ts-...`).
  - `cdkImportFiles`: files that import from `@angular/cdk`.
  - `brnOverlayImportFiles`: files that import `@spartan-ng/brain/overlay`, the 1.x overlay base that 2.0 retires.
  - `filesOver300Lines`: files longer than 300 lines.
  - `classesThatExtend`: classes with an `extends` clause.
  - `lintDisables`: `eslint-disable`, `eslint-disable-next-line` and `eslint-disable-line` comments.
  - `privateGetters`: `get` accessors that are private.
- `types`, `exactOptionalPropertyTypes`: compiler errors when each library is built with that flag
  (`ngc --noEmit`). This is the slow section.
- `shadcnParity`, helm only: compares helm's classes for each `spartan-<part>` with shadcn's for `cn-<part>`,
  in the `vega` style (set once, as `STYLE` in `lib/parity.mjs`). Each side's classes are its CSS `@apply`
  rule for the part (`libs/registry/src/styles/style-vega.css` for helm) plus the string in the code that
  carries the marker and the plain strings next to it in the same call or array. It counts classes only in
  helm, classes only in shadcn, and shadcn parts with no helm marker.
  `pnpm ratchet --only shadcnParity --report` lists the differences part by part.

  Four differences are naming only and count as equal (`TRANSLATIONS` in `lib/parity.mjs`). The report
  prints the rules and still shows each class as its side wrote it.

  | Helm                                                 | shadcn                         | Why                                                     |
  | ---------------------------------------------------- | ------------------------------ | ------------------------------------------------------- |
  | `data-[matches-spartan-invalid=true]:`               | `aria-invalid:`                | brain sets its own marker for invalid controls          |
  | `ng-icon`, `text-[length:--spacing(4)]`              | `svg`, `size-4`                | helm icons are `ng-icon` elements sized by font size    |
  | `data-[state=open]:`, `data-[orientation=vertical]:` | `data-open:`, `data-vertical:` | brain writes state as a value, Base UI as a bare marker |
  | `ms-2`, `pe-8`, `text-start`                         | `ml-2`, `pr-8`, `text-left`    | helm supports right to left                             |

- `dependencies`, the published packages:
  - `installedPackages`: entries in `dependencies` of each package's `package.json`, which is what a user
    downloads on top of the package itself. A pull request that adds one fails until it removes another.
  - `requirementChanges`, for brain, helm and the CLI: requirements (`dependencies` and
    `peerDependencies`) that are new, or whose lowest allowed major version went up, compared with
    `published-requirements.json`. The baseline is 0, so such a change fails. A wider upper bound or a
    removed requirement does not count. To make one on purpose, in a release that may ask users to
    change something, edit `published-requirements.json` in the same pull request.

## Explicit state

The overlay components keep their state in a pure model (`src/lib/model/`: state, event,
`update(state, event, context) -> { state, commands }`), with thin directives around it. The rules live in
`tools/eslint-rules/rules/overlay-*.ts`, each with tests in `rules/__tests__/`
(`pnpm nx test eslint-rules`). They are not part of `nx lint`; this section is the only place they run.
`pnpm ratchet --only explicitState --report` lists every finding as `file:line`, worst file first.

Three things differ from the other sections:

- The key is the component. Moving a finding from one component to another fails.
- A component that is new to a rule starts at 0, and `--update` keeps it at 0. A new rule is recorded at
  its current count.
- Inline `eslint-disable` comments are ignored (`noInlineConfig`), so a finding cannot be hidden.

All rules skip specs, tests, stories and `src/testing/`. "Model files" are files under a `model/` directory.

| Metric                                           | Files      | Counts                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Does not see                                                                                                                                                                                                                    |
| ------------------------------------------------ | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `overlay-no-mutable-fields`                      | all        | A class field or constructor parameter property without `readonly`; an `accessor` field; a `readonly` field built with `new Map/Set/WeakMap/WeakSet/Array` unless typed `ReadonlyMap`/`ReadonlySet`/`readonly T[]`; a `readonly` array or object literal that the class changes through `this.<field>`.                                                                                                                                                                                                                                                                                                                          | A container that comes from a function call. Contents changed from another class or through an alias. A mutable property of an object the field holds (an interface with a non-readonly member). A writable signal.             |
| `overlay-no-closure-state`                       | all        | A `let`/`var` inside a function that a nested function reassigns.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | A `const` object or array in a closure whose contents change.                                                                                                                                                                   |
| `overlay-no-module-state`                        | all        | Top-level `let`/`var`; top-level `const` built with `new Map/Set/WeakMap/WeakSet/Array` unless typed `ReadonlyMap`/`ReadonlySet`/`readonly T[]`; top-level `signal()`, `linkedSignal()`, `new Subject()` and relatives; a top-level array or object literal that the same file changes.                                                                                                                                                                                                                                                                                                                                          | A container that comes from a function call. A literal changed only from another file. State on `globalThis`, on a DOM node, or in a root-provided service (the fields rule counts that service's fields).                      |
| `overlay-no-raw-timers`                          | all        | Any use of `setTimeout`, `clearTimeout`, `setInterval`, `clearInterval`, `requestAnimationFrame`, `cancelAnimationFrame` as a value: called bare, called on any object (`view.requestAnimationFrame`), or passed along. Allowed only in the `allow` files of the config (the runner that executes timer commands).                                                                                                                                                                                                                                                                                                               | `queueMicrotask`, promises, `afterNextRender`, animation and transition events, RxJS `timer`/`delay`, a computed name (`window['setTimeout']`).                                                                                 |
| `overlay-no-output-veto`                         | all        | A call `.cancel()` with no arguments on anything; `.subscribe(` on a member named `openChange`, `openChangeDetails` or `openChangeComplete`; `outputToObservable`/`toObservable` of such a member.                                                                                                                                                                                                                                                                                                                                                                                                                               | A template or `host` binding to those outputs. An output held in a variable first. `cancel` taken out by destructuring. A wrapper that mutes by not re-emitting.                                                                |
| `overlay-true-events`                            | all        | For a call `.send(...)`: (1) the receiver is not `this`, `this.x`, `this.x(...)` or a plain identifier, so the popover is reached through another object (`entry.menu.popover.send`, `this._menu.popover.send`). Outside the `engineFiles` of the config also: (2) the event type is not one of the wrapper events (`trigger-press`, `close-press`, `popup-press`, `focus-guard`, `hover-*`, `program-open`, `program-close`), including any type added later; (3) the argument is not an object literal with a literal `type`; (4) the file has no host listener, `@HostListener`, `addEventListener`, `listen` or `fromEvent`. | Whether an allowed event is true: a real directive can still send `hover-leave` when nothing left. A foreign popover held in a local variable or parameter (`popover.send`). A send method with another name.                   |
| `overlay-shared-vocabulary`                      | all        | A union type that contains every member of a vocabulary listed in `shared-vocabulary.json` as string literals, wherever it is written (alias, field, parameter, return type), outside that vocabulary's `home` file.                                                                                                                                                                                                                                                                                                                                                                                                             | A copy that leaves one member out. The same concept under other literals. Bare `string` or `number` for a shared kind of value. Duplicated helpers and constants (`.agents/agents/duplicate-hunter.md` hunts those by reading). |
| `overlay-no-effect`                              | all        | A call to `effect` or `afterRenderEffect` (also under an alias imported from `@angular/core`). `nx lint` already forbids `effect()`, but an inline `eslint-disable` hides it there; this count cannot be hidden.                                                                                                                                                                                                                                                                                                                                                                                                                 | Whether the effect sends anything: every effect counts, including one that only reads the DOM. Other render hooks (`afterNextRender`).                                                                                          |
| `overlay-no-linked-signal`                       | not models | A call to `linkedSignal` anywhere but a top-level `const` (which `overlay-no-module-state` counts). It is writable state that recomputes only when read, so it can keep a stale value.                                                                                                                                                                                                                                                                                                                                                                                                                                           | A writable value built another way (`signal` plus a manual reset).                                                                                                                                                              |
| `overlay-no-signal-fields`                       | not models | A class field initialised with `signal(...)`, or `this.<field> = signal(...)`: a writable signal is mutable state, the same as a mutable field.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | A signal created in a method and kept in a local, a container or another object. A writable signal handed in from outside.                                                                                                      |
| `overlay-pure-model`                             | models     | An import of `@angular/*`; a value import from anywhere but a file in the same directory (`import type` from a package is fine); `import()`; `document`, `window`, `globalThis`, `navigator`, `getComputedStyle`, `queueMicrotask`, the timer functions; `Date.now`, `performance.now`, `new Date()`, `Math.random`, `crypto.randomUUID`; a DOM type (`Node`, `Element`, `HTML...Element`, `Event`, `KeyboardEvent`, `DOMRect`, ...) in a type or after `instanceof`.                                                                                                                                                            | A DOM type reached through an imported type alias. Impurity behind a type-only import. A model kept outside a `model/` directory (`componentsWithoutModel` counts components with none).                                        |
| `overlay-branded-units`                          | models     | A property of a type alias or interface whose name is `delay`, `timeout`, `duration`, `offset`, `ms` or `px`, or ends in `Delay`, `Timeout`, `Duration`, `Offset`, `Ms` or `Px`, typed as a raw `number` (also in a union). Use `BrnMs` / `BrnPx` from `@spartan-ng/brain/core`.                                                                                                                                                                                                                                                                                                                                                 | Function parameters, class fields, other names for a duration or offset.                                                                                                                                                        |
| `overlay-no-default-case`                        | models     | A `default:` clause in a `switch` whose subject is named `kind` or `type` (`state.kind`, `event.type`, or a variable of that name).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Another discriminant name; `if` chains.                                                                                                                                                                                         |
| `@typescript-eslint/switch-exhaustiveness-check` | models     | Type-aware: a `switch` over a union that does not list every member, where a `default:` does not count as listing them.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | `if` chains.                                                                                                                                                                                                                    |
| `overlay-explicit-state-types`                   | models     | An optional property, an optional mapped type or `Partial<>` inside a type alias or interface whose name ends in `State`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | A state type with another name. `T \| undefined`, which is explicit and allowed. A type the state refers to by name.                                                                                                            |
| `componentsWithoutModel`                         | all        | 1 for a component with no file in a `model/` directory.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Whether the model is used.                                                                                                                                                                                                      |

The model's own table is `libs/brain/popover-next/src/lib/model/brn-popover-transition-table.spec.ts`: one
outcome for every (state kind, event type) pair. It reads the union members from the model source at run
time, so a new kind or type fails the spec until its pairs are listed.

## Lowering a baseline

When you fix something, the run says which baseline can come down. Run `pnpm ratchet --update` and commit the
new `baseline.json`. `--update` only lowers numbers (and adds new metrics). It never raises one.

## Accessibility baseline

`a11y-baseline.json` holds, for every test page, the number of axe violations (rules, not elements) the
page check in `apps/ui-e2e` records. `pnpm ratchet` does not read it. The `proof` job of the verify workflow
compares it with the pages that ran in that pull request and fails if a page has more violations or is not in
the baseline. Pages that did not run are not judged. After fixing violations, lower it from a results file
that covers the fixed pages (numbers only go down; new pages are added):

```sh
node tools/verify/decision.mjs --results <file> --a11y-baseline tools/ratchet/a11y-baseline.json --a11y-update tools/ratchet/a11y-baseline.json
```

## Refreshing the shadcn snapshot

The shadcn side is read from `shadcn-classes.json`, so CI does not need a shadcn checkout. To refresh it:

```sh
node tools/ratchet/shadcn-snapshot.mjs --from ../shadcn-ui/ui
```

This reads `style-vega.css` and the base `ui/*.tsx` files of that checkout and records its commit. Then run
`pnpm ratchet --only shadcnParity --report` to see what changed, and commit the snapshot with the baseline.

## Allowing an intended difference

Add the classes to `shadcn-allow.json` under the part, with a reason. Allowed classes are not counted; lower
the baseline afterwards with `pnpm ratchet --update`.

```json
{
	"tooltip-content": {
		"onlyInHelm": ["text-balance"],
		"onlyInShadcn": [],
		"reason": "Long tooltips wrap more evenly."
	}
}
```

A shadcn part that helm will not have is marked `outOfScope` with the reason, and is then left out of
`partsMissingInHelm`. The 32 `-aria` parts are marked this way: they belong to shadcn's React Aria
variant, and helm follows the Base UI variant.

```json
{
	"checkbox-aria": { "outOfScope": "React Aria variant of shadcn; helm follows the Base UI variant" }
}
```
