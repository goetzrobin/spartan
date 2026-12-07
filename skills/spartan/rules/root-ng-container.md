# Root parts on `<ng-container>`

The roots of the overlay components only hold state for their parts: they render nothing and are
not styled. Write them as an attribute on an `ng-container`, so the page gets no extra element:

```html
<ng-container hlmPopover side="bottom" align="start">
	<button hlmPopoverTrigger hlmBtn>Open</button>
	<hlm-popover-content *hlmPopoverPortal="let ctx">...</hlm-popover-content>
</ng-container>
```

These roots are attribute-only directives. There is no `<hlm-popover>` element: the build reports
it as an unknown element, and the parts inside have no root of their own.

| Component       | Root              |
| --------------- | ----------------- |
| `popover`       | `hlmPopover`      |
| `hover-card`    | `hlmHoverCard`    |
| `tooltip`       | `hlmTooltip`      |
| `dialog`        | `hlmDialog`       |
| `alert-dialog`  | `hlmAlertDialog`  |
| `dropdown-menu` | `hlmDropdownMenu` |
| `context-menu`  | `hlmContextMenu`  |

This is the `-next` API (`@spartan-ng/helm/popover-next` and so on), which replaces the current
components in spartan 2.

The brain roots (`brnPopover`, `brnDialog`, ...) still match their element too; this covers helm.

Visual roots stay elements: `select`, `combobox`, `autocomplete`, `collapsible`, `menubar`,
`navigation-menu`, `tabs`, `command`, `toggle-group`, `radio-group`.

## When the root needs a box

If the root needs a class, a style, an `id`, a DOM listener or a place in a flex or grid layout of
its own, put the attribute on an element you own instead:

```html
<span hlmPopover class="ms-auto">
	<button hlmPopoverTrigger hlmBtn>Open</button>
	<hlm-popover-content *hlmPopoverPortal="let ctx">...</hlm-popover-content>
</span>
```

A `<span>` lays out like the old custom element did (both are inline). Use a `div` for a block.

## What you lose on an `ng-container`

- Layout: the trigger is the flex or grid item now: `w-full`, `flex-1`, `gap`, `:first-child`,
  `space-x-*` and `divide-*` apply to it.
- `class`, `style`, `id`, `dir`, `aria-*` and `data-*` have no element to land on. Angular drops
  them without a word, and throws for `[attr.x]` bindings.
- DOM listeners (`(click)`, `(mouseleave)`) never fire.
- A bare `#ref` reads a comment node. Write `#ref="hlmPopover"`, or use `viewChild(HlmPopover)`.
  Inputs, outputs and `exportAs` all work.
- CSS, Tailwind variants (`[&>hlm-popover]`) and test queries (`querySelector('hlm-popover')`) find
  nothing. Select a part (`[data-slot=popover-trigger]`, `hlm-popover-content`) or your own wrapper.

The roots never inject `ViewContainerRef`: the portal part opens the overlay in its own view
container. That is what keeps server-side rendering and hydration working on an `ng-container`
(`NG0500` otherwise).

## Migrating from 1.x

The `Popover 2.0` health check (`npx nx g @spartan-ng/cli:healthcheck`) rewrites `<hlm-popover>`
to `<ng-container hlmPopover>`, and a bare `#ref` on it to `#ref="hlmPopover"`. A root that needs
a box (a class, a style, an attribute that is not an input, a DOM listener, or several children
laid out in place) becomes `<span hlmPopover>` instead, and the report says why. Check those: if
the box does nothing, write `<ng-container hlmPopover>`. CSS or tests that select `hlm-popover`
are not rewritten; point them at a part or at the span.
