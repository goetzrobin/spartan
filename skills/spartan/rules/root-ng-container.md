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
attributes and no `classes()` call, and whose brain root does not inject `ViewContainerRef`. In
current helm that is:

- `popover-next`: `hlmPopover`
- `hover-card`, `hover-card-next`: `hlmHoverCard`
- `tooltip-next`: `hlmTooltip`
- `dialog-next`: `hlmDialog`; `alert-dialog-next`: `hlmAlertDialog`
- `dropdown-menu-next`: `hlmDropdownMenu`; `context-menu-next`: `hlmContextMenu`

Not these, their element matters:

- `dialog`, `alert-dialog`, `sheet`, `drawer` (the non-next ones) are `@Component`s; a component
  cannot sit on an `ng-container`.
- Legacy `popover` (from `@spartan-ng/helm/popover`): its brain root `BrnPopover` injects
  `ViewContainerRef`. On an `ng-container` that breaks server-side rendering: hydration fails with
  `NG0500` ("expected a comment node but found <button>") and the app does not hydrate. Keep
  `<hlm-popover>`, or move to `popover-next` first.
- Legacy `hlm-dropdown-menu` (from `dropdown-menu`) is the menu panel, not a root.
- `select`, `combobox`, `autocomplete` (block box), `collapsible` (`data-state` on the root),
  `menubar`, `navigation-menu`, `tabs`, `command`, `toggle-group`, `radio-group`: visual roots.

Angular rejects `[attr.*]` host bindings on an `ng-container` and throws, and `classes()` throws too;
`class`, `style`, `data-slot` and host listeners are dropped without a word.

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
| `id`, `data-testid`, `dir`, ... is not an input            | Move it to the trigger or a wrapper. Tests: query the trigger, or `By.directive(HlmPopover)`.                                                                                    |
| `(event)` listens on the root element                      | Listen on the trigger or a wrapper element.                                                                                                                                      |
| template ref `#x` reads the element                        | If the code calls methods on it, write `#x="hlmPopover"`. If it measures or focuses the element, keep the element form or use the trigger's element.                             |
| ref queried with `{ read }`                                | Read the trigger's `ElementRef` instead, or keep the element form.                                                                                                               |
| the project selects the tag or its `data-slot`             | Point the selector at a part (`[data-slot=popover-trigger]`, `hlm-popover-content`) or at your own wrapper, then run the generator again. Until then all roots of that tag stay. |
| renders N children in place                                | Decide by the parent layout: wrap the children in one element, or keep the element form.                                                                                         |
| injects ViewContainerRef (legacy popover)                  | Keep the element form, or move to `popover-next` and run the generator again.                                                                                                    |
| is a `@Component` / has no `[hlmX]` selector               | Not supported by that declaration. For a missing selector, regenerate the component with `ui`.                                                                                   |
| declared in several entry points                           | Import the root from its entry point (`.../dropdown-menu-next`) in the component that uses it.                                                                                   |

After migrating, build, look at every moved root that sits in a flex or grid container, and run the
tests.
