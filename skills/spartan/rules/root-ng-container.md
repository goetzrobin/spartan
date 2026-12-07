# Root parts on `<ng-container>`

Some roots only hold state for their parts: they render nothing and are not styled. Put them on an
`ng-container`, so the page gets no extra element:

```html
<!-- popover-next -->
<ng-container hlmPopover side="bottom" align="start">
	<button hlmPopoverTrigger hlmBtn>Open</button>
	<hlm-popover-content *hlmPopoverPortal="let ctx">...</hlm-popover-content>
</ng-container>
```

The element form (`<hlm-popover>`) still works and still renders `<hlm-popover data-slot="popover">`.

## Which roots

A root can sit on an `ng-container` when your project's helm declaration of it is a `@Directive`
whose selector includes the attribute (`[hlmPopover]`), with no host bindings other than static
attributes and no `classes()` call. In current helm that is:

- `popover-next`: `hlmPopover`; legacy `popover`: `hlmPopover` (needs brain 2, see below)
- `hover-card`, `hover-card-next`: `hlmHoverCard`
- `tooltip-next`: `hlmTooltip`
- `dialog-next`: `hlmDialog`; `alert-dialog-next`: `hlmAlertDialog`
- From spartan 2: `dialog`: `hlmDialog`; `alert-dialog`: `hlmAlertDialog`; `sheet`: `hlmSheet`;
  `drawer`: `hlmDrawer` (see below; needs brain 2 and the 2.0 helm roots)
- `dropdown-menu-next`: `hlmDropdownMenu`; `context-menu-next`: `hlmContextMenu`

Not these, their element matters:

- `dialog`, `alert-dialog`, `sheet`, `drawer` in spartan 1.x helm are `@Component`s; a component
  cannot sit on an `ng-container`. Regenerate them with the 2.0 `ui` generator first.
- Legacy `popover` with brain below 2.0: brain 1.x `BrnPopover` injects `ViewContainerRef` on the
  root. On an `ng-container` that breaks server-side rendering: hydration fails with `NG0500`
  ("expected a comment node but found <button>"). Brain 2 opens the popover in the view container
  of its content template, like the dialog. The generator reads `@spartan-ng/brain` from
  `package.json` and leaves legacy popover roots as elements below 2.0.
- Legacy `hlm-dropdown-menu` (from `dropdown-menu`) is the menu panel, not a root.
- `select`, `combobox`, `autocomplete` (block box), `collapsible` (`data-state` on the root),
  `menubar`, `navigation-menu`, `tabs`, `command`, `toggle-group`, `radio-group`: visual roots.

Angular rejects `[attr.*]` host bindings on an `ng-container` and throws, and `classes()` throws too;
`class`, `style`, `data-slot` and host listeners are dropped without a word.

## Spartan 2: dialog, alert-dialog, sheet and drawer roots became directives (breaking)

`HlmDialog`, `HlmAlertDialog`, `HlmSheet` and `HlmDrawer` are `@Directive`s with the selectors
`hlm-dialog,[hlmDialog]` and so on. Class names, inputs, outputs and `exportAs` did not change. The
root applies the overlay class itself (its `Hlm*Overlay` is a host directive), so no
`<hlm-*-overlay>` element is rendered inside it.

Fix these in every project, whether or not you move anything onto `ng-container`:

- A bare ref read the component; it now reads the element. Write `#d="hlmDialog"`
  (`hlmAlertDialog`, `hlmSheet`, `hlmDrawer`). The `Helm dialog roots 2.0` health check and
  `migrate-root-ng-container` both do this.
- An empty `<hlm-dialog-overlay />` written inside the root is redundant: both tools remove it.
- Changed precedence: an overlay with a `class` written inside the root now sets the backdrop class,
  over the root's own overlay. In 1.x the root's internal overlay won and such a class was ignored.
  Brain decides it by where the overlay sits (on the root or inside it), not by creation order. It
  still renders an empty element, so on an `ng-container` it counts as a child.
- `id`, `role` and `aria-*` written on the root are inputs of the dialog and still reach the dialog
  panel. As attributes they also appeared on the `<hlm-dialog>` element; on an `ng-container` they
  do not, so CSS or tests that read them from a wrapper element find nothing.
- `TestBed.createComponent(HlmDialog)` and other code that treats the root as a component must
  host it in a template.
- On an `ng-container` these roots need brain 2: older `BrnDialog` injects `ViewContainerRef` on
  the root and server-side hydration fails with `NG0500`. Brain 2 opens the dialog in the view
  container of its content template instead. `migrate-root-ng-container` reads `@spartan-ng/brain`
  from `package.json` and leaves these roots as elements below 2.0 (it still names their refs).
- `dir` on the root (`<hlm-dialog dir="rtl">`, `[dir]`) set the direction for the dialog. On an
  `ng-container` it has no element to sit on (CDK `Dir` would even throw); keep the element form or
  move `dir` to an element you own around the root.

## What the extra element did, and what changes without it

- Layout: the root was an inline element and, inside a flex or grid parent, the flex/grid item. Now
  the trigger is the item: `w-full`, `flex-1`, `grow`, `gap`, `:first-child`, `space-x-*`,
  `divide-*` apply to it. Several rendered children become several items.
- `class`, `style`, `id`, `dir`, `aria-*`, `data-*` on the root have no element to land on.
- DOM listeners on the root (`(click)`, `(mouseleave)`) never fire.
- `#ref` with no value read the element; on an `ng-container` it is a comment node.
  `#ref="hlmPopover"`, `viewChild(HlmPopover)` and every input and output keep working.
- CSS, Tailwind variants (`[&>hlm-popover]`, `data-[slot=popover]`) and tests
  (`querySelector('hlm-popover')`, `locator('[data-slot="popover"]')`) find nothing.

## Migrating

```bash
npx nx g @spartan-ng/cli:migrate-root-ng-container
ng g @spartan-ng/cli:migrate-root-ng-container
```

It rewrites `<hlm-x ...>...</hlm-x>` to `<ng-container hlmX ...>...</ng-container>` in html templates
and inline `template:` literals, only where that is safe, and prints every root it left with the
file, line and reason. Running it again changes nothing. It does not touch the helm library folder.
It is not part of `healthcheck`: the element form is not deprecated.

Then handle the skipped roots by hand, by reason:

| Reason                                                     | What to do                                                                                                                                                                       |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `class` / `style` / `[class.x]` / `[ngClass]` / `[attr.x]` | Move the styling to the trigger, or wrap the trigger in an element you own, or keep the element form.                                                                            |
| `id`, `data-testid`, ... is not an input                   | Move it to the trigger or a wrapper. Tests: query the trigger, or `By.directive(HlmPopover)`.                                                                                    |
| `dir` sets the direction of the root's children            | Keep the element form, or put `dir` on an element you own around the root.                                                                                                       |
| `(event)` listens on the root element                      | Listen on the trigger or a wrapper element.                                                                                                                                      |
| template ref `#x` reads the element                        | If the code calls methods on it, write `#x="hlmPopover"`. If it measures or focuses the element, keep the element form or use the trigger's element.                             |
| ref queried with `{ read }`                                | Read the trigger's `ElementRef` instead, or keep the element form.                                                                                                               |
| the project selects the tag or its `data-slot`             | Point the selector at a part (`[data-slot=popover-trigger]`, `hlm-popover-content`) or at your own wrapper, then run the generator again. Until then all roots of that tag stay. |
| renders N children in place                                | Decide by the parent layout: wrap the children in one element, or keep the element form.                                                                                         |
| needs @spartan-ng/brain 2.0 or later                       | Update brain (and helm) to 2.0 and run the generator again, or keep the element form.                                                                                            |
| is a `@Component` / has no `[hlmX]` selector               | Not supported by that declaration. For a missing selector, regenerate the component with `ui`.                                                                                   |
| declared in several entry points                           | Import the root from its entry point (`.../dropdown-menu-next`) in the component that uses it.                                                                                   |

After migrating, build, look at every moved root that sits in a flex or grid container, and run the
tests.
