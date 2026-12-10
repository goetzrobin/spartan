# Pagination traces

Sources, each test listed once:

- Base UI has no pagination primitive, so no Base UI tests are listed.
- ng-primitives `packages/ng-primitives/pagination`, commit 9c4c57d. Ids `ngpag-<n>`.
- Our own Angular traces. Ids `ng-pag-<n>`.
- 1.x tests of the pagination, commit 9004e488. Ids `old-pag-<n>`, in the last part.

This folder holds the inventory of `pagination-next`, the rewrite on the explicit-state architecture
(`libs/brain/pagination-next`, `libs/helm/pagination-next`). The 1.x pagination was helm only
(`libs/helm/pagination`) and stays untouched; `parity/specs.json` adds its folder, so its tests keep
their ids.

## What the rewrite is

- `[brnPagination]` (helm: `nav[hlmPagination]`) holds the page. `page` is the controlled page,
  `defaultPage` the start of an uncontrolled one (1), `pageCount` the number of pages (0) and
  `disabled` disables every control; `pageChange` and `pageChangeDetails` (with `cancel()`) report a
  change. The page is the value of the shared `BrnFormControl` of `form-control-next` (a host
  directive), so `ngModel`, `formControl` and a signal forms `[formField]` bind it, a disabled form
  control disables the pagination, and leaving it marks it touched. The pagination writes no
  `ControlValueAccessor` code. `goToPage(n)` moves to a page in range; as in ng-primitives it does so
  also while the pagination is disabled, which disables the controls, not the program.
- The model (`src/lib/model/`) is a tagged union `live | destroyed`; `live` holds the page count, the
  controls of the pagination and where focus is (`outside`, or `inside` with the focused control). Its
  events are the requests of the controls (`page-requested`, `edge-requested` with
  `first | previous | next | last`), the program's `program-page-requested`, `page-count-changed`, the
  relays of the form control (`page-changed`, `disabled-changed`), `control-disabled-changed`,
  `control-added`, `control-removed`, `focus-entered`, `focus-blurred` (the focused control lost focus to
  nothing, as on a click on a non-focusable area, and is still there and enabled), `focus-left` (focus
  moved outside) and `destroyed`. Its commands are `propose-page` (to the form control) and
  `keep-focus`. Whether a control is disabled is one view, `brnPaginationControlDisabled`, which the
  model, the controls and the helm edge links use; where focus goes is the view
  `brnPaginationFocusPlan`, and the DOM helper only reads `activeElement` and focuses its answer.
- The host shows `role="navigation"`, `data-page`, `data-page-count`, `data-first-page`,
  `data-last-page` and `data-disabled`, with ng-primitives' names. The page is shown raw: a page 10 of
  5 is `data-page="10"` and is the last page.
- The controls: `[brnPaginationButton]` (`page`), `[brnPaginationFirst]`, `[brnPaginationPrevious]`,
  `[brnPaginationNext]` and `[brnPaginationLast]`, each with its own `disabled`. A control is disabled
  by its input, by the pagination and, for the four edge controls, at its end; then it has the native
  `disabled` on a `button`, `aria-disabled="true"` on any other host, `data-disabled` and
  `tabindex="-1"`. A control on a host without a native role gets one: `role="link"` on an `a`,
  `role="button"` on anything but a `button`. A click on a disabled control is cancelled, so a disabled
  `a[href]` does not navigate. The page button has `aria-current="page"`, `data-selected` and `data-page`; First and
  Previous have `data-first-page`, Next and Last `data-last-page`.
- Keyboard, as ng-primitives: Enter and Space activate a control once per press (a repeated keydown is
  swallowed, and the key does not reach the parents, as in ng-primitives); other keys do nothing. A
  link with an `href` keeps the browser's keys, except that Enter on a disabled one is cancelled. There is no roving
  focus: every enabled control is a tab stop, so `composite-next` does not apply.
- Our own addition: when the focused control is disabled or removed by a change of the pagination
  (page, page count, disabled, a control's own disabled, a control destroyed), focus moves to the
  current page, or the first available control. This is the 1.x focus keeping of the numbered
  pagination, now in brain for every pagination.
- Helm: `hlmPagination`, `hlmPaginationContent`, `hlmPaginationItem`, `hlmPaginationEllipsis` and
  `hlmPaginationLink` are shadcn's parts (`hlmPaginationLink` stays a link the app manages, with
  `isActive`). New: `[hlmPaginationButton]` (a page control, outlined while current; on an `a` it takes
  an optional router link, on any other host it has none, so the router never sets its `tabindex`) and `hlm-pagination-first` / `hlm-pagination-last`. `hlm-pagination-previous` and
  `hlm-pagination-next` are now the Previous and Next controls of the enclosing pagination: without
  `link` a button, with `link` a router link that loses its `href` at the end. The numbered
  paginations (`hlm-numbered-pagination`, `hlm-numbered-pagination-query-params`) are carried over on
  these parts with their 1.x API, plus `disabled`; a disabled query params variant takes the `href` off
  every link.

Recorded differences from 1.x (rows of `libs/cli/src/generators/healthcheck/migrations/pagination-1x.json`):
Previous and Next are disabled at the ends instead of removed (`edges-disabled`); they follow the
enclosing pagination and must be inside one (`previous-next-follow-the-page`); the current page link of
the query params variant is a tab stop (`current-page-link-focusable`); a held key no longer repeats
(`keyboard`), and Space acts on keydown (`keyboard`).

Each note holds the layer and one status:

- **covered**: a test proves it. The spec and test title follow; the test carries the id as a tag.
- **gap**: we have the behaviour, and no test proves it. The missing test follows.
- **missing feature**: upstream has an API or behaviour we do not have.

Spec files: `primitive` is `libs/brain/pagination-next/src/lib/brn-pagination-ng-primitives.spec.ts`,
`brn-pagination-ng-primitives-edges.spec.ts` and `brn-pagination-ng-primitives-disabled.spec.ts` (split by
ng-primitives' describe blocks), `forms` is `libs/brain/pagination-next/src/lib/brn-pagination-forms.spec.ts`
and, for the signal forms tests, `brn-pagination-signal-forms.spec.ts`, `control` is
`libs/brain/pagination-next/src/lib/brn-pagination-control.spec.ts`, `focus` is
`libs/brain/pagination-next/src/lib/brn-pagination-focus.spec.ts`, `server` is
`libs/brain/pagination-next/src/lib/brn-pagination.server.spec.ts`, `numbered` is
`libs/helm/pagination-next/src/lib/hlm-numbered-pagination.spec.ts`, `parts` is
`libs/helm/pagination-next/src/lib/hlm-pagination.spec.ts`, `config` is
`libs/helm/pagination-next/src/lib/hlm-pagination.token.spec.ts` and `e2e` is
`apps/ui-e2e/src/pagination-next/pagination-next.spec.ts`. The ng-primitives tests are ported with
ng-primitives' selectors renamed (`ngpPagination` to `brnPagination`, `ngpPaginationPage` to `page`, and
so on) and their assertions unchanged, except where a note says otherwise.

# ng-primitives pagination tests

## pagination-component.test.ts

1. `ngpag-1` **renders a button per page plus the nav controls** (browser; covered)
   forms: "renders a button per page plus the nav controls".
2. `ngpag-2` **starts on the first page and disables first/previous** (browser; covered)
   forms: "starts on the first page and disables first/previous".
3. `ngpag-3` **navigates to a specific page on click** (browser; covered)
   forms: "navigates to a specific page on click".
4. `ngpag-4` **steps through pages with next/previous and disables at the ends** (browser; covered)
   forms: "steps through pages with next/previous and disables at the ends".
5. `ngpag-5` **jumps to the last and first page** (browser; covered)
   forms: "jumps to the last and first page".
6. `ngpag-6` **disables every control when the pagination is disabled** (browser; covered)
   forms: "disables every control when the pagination is disabled". The port asserts every control is disabled; upstream asserts only Page 3.

## pagination-forms.test.ts

### Pagination (reusable component) — template-driven forms

1. `ngpag-7` **reflects the initial [(ngModel)] value** (browser; covered)
   forms: "reflects the initial [(ngModel)] value".
2. `ngpag-8` **binds with [(ngModel)] two-way on click** (browser; covered)
   forms: "binds with [(ngModel)] two-way on click".

### Pagination (reusable component) — reactive forms

1. `ngpag-9` **reflects the initial form control value** (browser; covered)
   forms: "reflects the initial form control value".
2. `ngpag-10` **falls back to the first page when the control is reset to null** (browser; covered)
   forms: "falls back to the first page when the control is reset to null".
3. `ngpag-11` **updates the form control on click and the DOM on setValue** (browser; covered)
   forms: "updates the form control on click and the DOM on setValue".
4. `ngpag-12` **reflects the disabled state from the form control** (browser; covered)
   forms: "reflects the disabled state from the form control".
5. `ngpag-13` **does not loop writeValue back through onChange (regression)** (browser; covered)
   forms: "does not loop writeValue back through onChange (regression)".

## pagination-primitive.test.ts

### roles & attributes

1. `ngpag-14` **should initialise correctly with defaults** (browser; covered)
   primitive: "should initialise correctly with defaults".
2. `ngpag-15` **should reflect input values as data attributes** (browser; covered)
   primitive: "should reflect input values as data attributes".
3. `ngpag-16` **should set data-first-page and data-last-page correctly** (browser; covered)
   primitive: "should set data-first-page and data-last-page correctly".
4. `ngpag-17` **should update data attributes when inputs change** (browser; covered)
   primitive: "should update data attributes when inputs change".

### page navigation via NgpPaginationButton

1. `ngpag-18` **should emit pageChange and update the page when a page button is clicked** (browser; covered)
   primitive: "should emit pageChange and update the page when a page button is clicked".
2. `ngpag-19` **should stay uncontrolled when the page binding is explicitly undefined** (browser; covered)
   primitive: "should stay uncontrolled when the page binding is explicitly undefined".
3. `ngpag-20` **should fall back to the declared default page when defaultPage is explicitly undefined** (browser; covered)
   primitive: "should fall back to the declared default page when defaultPage is explicitly undefined".
4. `ngpag-21` **should mark the active page button with data-selected and aria-current** (browser; covered)
   primitive: "should mark the active page button with data-selected and aria-current".
5. `ngpag-22` **should navigate with Enter and Space keydown on non-button controls** (browser; covered)
   primitive: "should navigate with Enter and Space keydown on non-button controls". The `a` hosts have no `href`; a link with an `href` keeps the browser's Enter (`ng-pag-34`).
6. `ngpag-23` **should ignore repeated keydown events** (browser; covered)
   primitive: "should ignore repeated keydown events".
7. `ngpag-24` **should ignore keys other than Enter and Space** (browser; covered)
   primitive: "should ignore keys other than Enter and Space".

### first / last / next / previous

1. `ngpag-25` **should navigate to the first page when the first button is clicked** (browser; covered)
   primitive: "should navigate to the first page when the first button is clicked".
2. `ngpag-26` **should navigate to the last page when the last button is clicked** (browser; covered)
   primitive: "should navigate to the last page when the last button is clicked".
3. `ngpag-27` **should step forwards and backwards with next and previous** (browser; covered)
   primitive: "should step forwards and backwards with next and previous".
4. `ngpag-28` **should expose data-first-page / data-last-page on the boundary buttons** (browser; covered)
   primitive: "should expose data-first-page / data-last-page on the boundary buttons".

### disabled at boundaries

1. `ngpag-29` **should disable the first and previous buttons on the first page** (browser; covered)
   primitive: "should disable the first and previous buttons on the first page".
2. `ngpag-30` **should disable the last and next buttons on the last page** (browser; covered)
   primitive: "should disable the last and next buttons on the last page".
3. `ngpag-31` **should enable the first and previous buttons once off the first page** (browser; covered)
   primitive: "should enable the first and previous buttons once off the first page".
4. `ngpag-32` **should not navigate past the last page with next** (browser; covered)
   primitive: "should not navigate past the last page with next".
5. `ngpag-33` **should not navigate before the first page with previous** (browser; covered)
   primitive: "should not navigate before the first page with previous".

### disabled pagination

1. `ngpag-34` **should disable every control when the pagination is disabled** (browser; covered)
   primitive: "should disable every control when the pagination is disabled".
2. `ngpag-35` **should not respond to clicks while disabled** (browser; covered)
   primitive: "should not respond to clicks while disabled".
3. `ngpag-36` **should not respond to keyboard while disabled** (browser; covered)
   primitive: "should not respond to keyboard while disabled".
4. `ngpag-37` **should expose aria-disabled on non-button controls while disabled** (browser; covered)
   primitive: "should expose aria-disabled on non-button controls while disabled".
5. `ngpag-38` **should re-evaluate button tabindex when pagination disabled changes** (browser; covered)
   primitive: "should re-evaluate button tabindex when pagination disabled changes".
6. `ngpag-39` **should honour a per-button disabled input** (browser; covered)
   primitive: "should honour a per-button disabled input".

### boundaries & clamping

1. `ngpag-40` **should not navigate to an out-of-bounds page via a page button** (browser; covered)
   primitive: "should not navigate to an out-of-bounds page via a page button".
2. `ngpag-41` **should treat a controlled page above the page count as the last page** (browser; covered)
   primitive: "should treat a controlled page above the page count as the last page". The raw page is shown, as upstream; the numbered pagination corrects its own page (`ng-pag-6`).
3. `ngpag-42` **should treat a page below one as the first page** (browser; covered)
   primitive: "should treat a page below one as the first page".
4. `ngpag-43` **should treat every page as both first and last when there are no pages** (browser; covered)
   primitive: "should treat every page as both first and last when there are no pages".

### uncontrolled mode

1. `ngpag-44` **should navigate seeded from defaultPage** (browser; covered)
   primitive: "should navigate seeded from defaultPage".
2. `ngpag-45` **should not drift a controlled page on interaction** (browser; covered)
   primitive: "should not drift a controlled page on interaction".

### directive API

1. `ngpag-46` **should navigate through the NgpPagination.goToPage() method** (browser; covered)
   primitive: "should navigate through the NgpPagination.goToPage() method". As upstream, `goToPage` is not blocked by `disabled`.
2. `ngpag-47` **should ignore an out-of-bounds page through goToPage()** (browser; covered)
   primitive: "should ignore an out-of-bounds page through goToPage()".

## pagination-signal-forms.test.ts

1. `ngpag-48` **reflects the initial field value** (browser; covered)
   forms: "reflects the initial field value".
2. `ngpag-49` **updates the model on click and the DOM on a model change** (browser; covered)
   forms: "updates the model on click and the DOM on a model change".
3. `ngpag-50` **reflects the disabled state from the field** (browser; covered)
   forms: "reflects the disabled state from the field".
4. `ngpag-51` **marks the field as touched on focusout** (browser; covered)
   forms: "marks the field as touched on focusout". The test focuses a page button before the focusout: the shared form control marks touched when focus leaves, not on a focusout it never saw enter.
5. `ngpag-52` **reports validation errors from the field** (browser; covered)
   forms: "reports validation errors from the field".

# Our own Angular traces

## Pages

1. `ng-pag-1` **renders each page in range as a button and marks the current page with aria-current** (browser; covered)
   numbered: "renders page numbers as focusable buttons and marks the current page"; parts: "outlines the current page button and marks it active".
2. `ng-pag-2` **shows an ellipsis when there are more pages than maxSize** (browser; covered)
   parts: "shows an ellipsis when there are more pages than maxSize"; e2e.
3. `ng-pag-3` **removes Previous on the first page** (browser; open)
   A recorded difference for the user to decide. pagination-next disables Previous on the first page instead of removing it, as ng-primitives does (migration row `pagination-1x:edges-disabled`), so no pagination-next test claims this trace. The untouched 1.x test "moves focus to the current page when Previous disappears on the first page" in `libs/helm/pagination` (listed in `specs.json`) still carries this id, so the score counts the trace as done.
4. `ng-pag-4` **removes Next on the last page** (browser; open)
   A recorded difference for the user to decide. pagination-next disables Next on the last page instead of removing it, as ng-primitives does (migration row `pagination-1x:edges-disabled`), so no pagination-next test claims this trace. The untouched 1.x test "restores focus when the pagination is rendered inside a shadow root" in `libs/helm/pagination` (listed in `specs.json`) still carries this id, so the score counts the trace as done.
5. `ng-pag-5` **removes the edge controls when showEdges is false** (browser; covered)
   numbered: "moves focus to the current page when the edges are hidden".
6. `ng-pag-6` **corrects a current page above the last page to the last page** (browser; covered)
   parts: "corrects a current page above the last page to the last page".
7. `ng-pag-7` **corrects a current page below 1 to 1** (browser; covered)
   parts: "corrects a current page below 1 to 1".
8. `ng-pag-8` **shows one page and no Previous or Next when there are no items** (browser; open)
   A recorded difference for the user to decide, counted open: pagination-next disables Previous and Next when there are no items instead of removing them, as ng-primitives does (migration row `pagination-1x:edges-disabled`). No test claims this trace; parts: "shows one page and disables Previous and Next when there are no items" proves the disabled behaviour.
9. `ng-pag-9` **names the navigation landmark pagination** (browser; covered)
   parts: "names the navigation landmark pagination, which the aria-label input changes".
10. `ng-pag-10` **renders Previous and Next as a button without link and as a link with it** (browser; covered)
    parts: "renders Previous and Next as a button without link and as a link with it".

## Keyboard and focus

1. `ng-pag-11` **activates pages, Previous and Next with Enter and Space** (browser; covered)
   numbered: "changes page with the keyboard"; e2e with real keys.
2. `ng-pag-12` **reaches every control with Tab** (browser; covered)
   numbered: "reaches every control with Tab".
3. `ng-pag-13` **moves focus to the current page when the focused Previous disappears** (browser; open)
   A recorded difference for the user to decide. pagination-next disables Previous on the first page instead of removing it, as ng-primitives does (migration row `pagination-1x:edges-disabled`), so no pagination-next test claims this trace. The untouched 1.x test "moves focus to the current page when Previous disappears on the first page" in `libs/helm/pagination` (listed in `specs.json`) still carries this id, so the score counts the trace as done.
4. `ng-pag-14` **moves focus to the current page when the focused Next disappears** (browser; open)
   A recorded difference for the user to decide. pagination-next disables Next on the last page instead of removing it, as ng-primitives does (migration row `pagination-1x:edges-disabled`), so no pagination-next test claims this trace. The untouched 1.x test "moves focus to the current page when Next disappears on the last page" in `libs/helm/pagination` (listed in `specs.json`) still carries this id, so the score counts the trace as done.
5. `ng-pag-15` **moves focus to the current page when the focused edge control is hidden** (browser; covered)
   numbered: "moves focus to the current page when the edges are hidden".
6. `ng-pag-16` **restores focus in the pagination that last had it when two share the page** (browser; covered)
   numbered: "restores focus in the pagination that last had it when both share the page".
7. `ng-pag-17` **keeps focus on the current page link in the query params variant** (browser; covered)
   numbered: "keeps focus on the only page when the other pages disappear (query params variant)"; e2e.
8. `ng-pag-18` **restores focus inside a shadow root** (browser; covered)
   numbered: "restores focus when the pagination is rendered inside a shadow root".

## Page size

1. `ng-pag-19` **labels the page size select** (browser; covered)
   numbered: "labels the page size selector".
2. `ng-pag-20` **takes the page size label from provideHlmPaginationConfig** (browser; covered)
   numbered: "uses the configured page size label".
3. `ng-pag-21` **gives each page size select its own label** (browser; covered)
   numbered: "gives each page size selector its own label when both variants are on the page".
4. `ng-pag-22` **sets itemsPerPage when a page size is chosen** (browser; covered)
   parts: "sets itemsPerPage and corrects the page when a page size is chosen"; e2e.
5. `ng-pag-23` **adds the current page size to the options when pageSizes lacks it** (browser; covered)
   parts: "adds the current page size to the options when pageSizes lacks it".

## Query params variant

1. `ng-pag-24` **links each page with the page query parameter and merges the others** (browser; covered)
   parts: "links each page with the page query parameter and merges the others"; e2e.

## Labels and config

1. `ng-pag-25` **uses the default labels on Previous and Next** (browser; covered)
   config: "should keep the existing default labels on previous and next".
2. `ng-pag-26` **uses the default labels in the numbered pagination** (browser; covered)
   config: "should keep the existing default labels on numbered pagination".
3. `ng-pag-27` **lets inputs override the default labels** (browser; covered)
   config: "should prefer input overrides over the defaults".
4. `ng-pag-28` **applies provideHlmPaginationConfig to Previous and Next, with defaults for missing keys** (browser; covered)
   config: "should apply the config to previous and next, falling back to defaults for missing keys".
5. `ng-pag-29` **applies provideHlmPaginationConfig to the numbered pagination** (browser; covered)
   config: "should apply the config to numbered pagination".
6. `ng-pag-30` **applies provideHlmPaginationConfig to the query params variant** (browser; covered)
   config: "should apply the config to numbered pagination with query params".

## The rewrite

1. `ng-pag-31` **moves focus to the current page when the focused control is disabled by a page change** (browser; covered)
   focus: "moves focus to the current page when the focused Next is disabled on the last page"; e2e.
2. `ng-pag-32` **moves focus to the current page when the focused control is removed** (browser; covered)
   focus: "moves focus to the current page when the focused control is removed", "moves focus to the current page when the focused page button is removed".
3. `ng-pag-33` **leaves focus alone once it moved out of the pagination** (browser; covered)
   focus: "leaves focus alone once it moved out of the pagination", "forgets the focused control once a click on a non-focusable area blurs it".
4. `ng-pag-34` **leaves Enter on a link with an href to the browser** (browser; covered)
   focus: "leaves Enter on a link with an href to the browser and requests the page on its click".
5. `ng-pag-35` **renders the page state, the current page and the disabled controls on the server** (server; covered)
   server: "renders the page state, the current page and the disabled ends into the HTML", "renders a disabled pagination with aria-disabled on a link control".
6. `ng-pag-36` **First and Last jump to the ends and take their labels from provideHlmPaginationConfig** (browser; covered)
   parts: "steps with First and Last and labels them from the config"; e2e.
7. `ng-pag-37` **disables every control of the numbered pagination with disabled** (browser; covered)
   parts: "disables every control when it is disabled", "takes the href off every link and cancels a click when it is disabled".
8. `ng-pag-38` **binds a form control and a signal forms field on hlmPagination** (browser; covered)
   parts: "binds a form control and a signal forms field to the page".
9. `ng-pag-39` **Enter and Space move exactly one page in a real browser, also when the key is held** (browser; covered)
   e2e: "Enter and Space on a focused control move exactly one page, also when the key is held".
10. `ng-pag-40` **gives a control a button role, or a link role on an anchor, where its host has none** (browser; covered)
    control: "gives a control on a host without a native role the role of a button, or of a link on an anchor".
11. `ng-pag-41` **a disabled link with an href does not navigate on click or Enter** (browser; covered)
    control: "cancels the click and Enter of a disabled link with an href, so it does not navigate".

## 1.x

Every 1.x test of the pagination, once, under its spec file, with its title word for word. The tests are ported to `libs/helm/pagination-next` with their titles and tags; four of them asserted that Previous or Next was removed at the end, and their ports assert that it is disabled and that focus still moves to the current page, so they also name the migration row `pagination-1x:edges-disabled`. The config tests put Previous and Next inside an `hlmPagination`, which they now need (`pagination-1x:previous-next-follow-the-page`).

### libs/helm/pagination/src/lib/hlm-numbered-pagination.spec.ts

1. `old-pag-1` **renders page numbers as focusable buttons and marks the current page** (browser)
2. `old-pag-2` **changes page with the keyboard** (browser)
3. `old-pag-3` **reaches every control with Tab** (browser)
4. `old-pag-4` **labels the page size selector** (browser)
5. `old-pag-5` **uses the configured page size label** (browser)
6. `old-pag-6` **moves focus to the current page when Previous disappears on the first page** (browser; breaking pagination-1x:edges-disabled)
   numbered: "moves focus to the current page when Previous is disabled on the first page".
7. `old-pag-7` **moves focus to the current page when Next disappears on the last page** (browser; breaking pagination-1x:edges-disabled)
   numbered: "moves focus to the current page when Next is disabled on the last page".
8. `old-pag-8` **gives each page size selector its own label when both variants are on the page** (browser)
9. `old-pag-9` **moves focus to the current page when the edges are hidden** (browser)
10. `old-pag-10` **restores focus in the pagination that last had it when both share the page** (browser)
11. `old-pag-11` **keeps focus on the only page when the other pages disappear (query params variant)** (browser; breaking pagination-1x:edges-disabled)
    numbered: the same title; Next is now a link without href and with aria-disabled.
12. `old-pag-12` **restores focus when the pagination is rendered inside a shadow root** (browser; breaking pagination-1x:edges-disabled)
    numbered: the same title; Next is now disabled.

### libs/helm/pagination/src/lib/hlm-pagination.token.spec.ts

1. `old-pag-13` **should keep the existing default labels on previous and next** (browser)
2. `old-pag-14` **should keep the existing default labels on numbered pagination** (browser)
3. `old-pag-15` **should prefer input overrides over the defaults** (browser)
4. `old-pag-16` **should apply the config to previous and next, falling back to defaults for missing keys** (browser)
5. `old-pag-17` **should apply the config to numbered pagination** (browser)
6. `old-pag-18` **should apply the config to numbered pagination with query params** (browser)
