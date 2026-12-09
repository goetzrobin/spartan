# Pagination traces

Sources, each test listed once:

- Base UI has no pagination primitive, so no Base UI tests are listed.
- ng-primitives `packages/ng-primitives/pagination`, commit 9c4c57d. Ids `ngpag-<n>`.
- Our own Angular traces. Ids `ng-pag-<n>`.
- 1.x tests of the pagination, commit 9004e488. Ids `old-pag-<n>`, in the last part.

The pagination is helm only today (`libs/helm/pagination`); there is no brain pagination. This folder holds the inventory for the rewrite, `pagination-next`. `parity/specs.json` adds `libs/helm/pagination/src`, so the 1.x tests can carry ids. There is no e2e test.

The 1.x helm pagination has these parts:

- `HlmPagination` (`role="navigation"`, `aria-label="pagination"`), `HlmPaginationContent`, `HlmPaginationItem` and `HlmPaginationEllipsis`: markup and styles.
- `HlmPaginationLink`: a styled `RouterLink`. `isActive` sets `aria-current="page"` and `data-active`.
- `HlmPaginationPrevious` and `HlmPaginationNext`: a `button` without `link`, an `a` with it. Their text and `aria-label` come from inputs or from `provideHlmPaginationConfig`.
- `HlmNumberedPagination`: a complete pagination. `currentPage` and `itemsPerPage` are two-way `model` inputs; `totalItems`, `maxSize` and `showEdges` shape the pages. It renders a button per page in range, ellipses, Previous and Next, and a page size select. It removes Previous on the first page and Next on the last page, and corrects a current page that is out of range. When a focused control disappears, focus moves to the current page.
- `HlmNumberedPaginationQueryParams`: the same with links that set the `page` query parameter.

How it differs from ng-primitives:

- There is no headless pagination state: no `data-page`, `data-page-count`, `data-first-page`, `data-last-page`, `data-selected` or `data-disabled`, and no page button that can point at any page.
- There are no First and Last controls. Previous and Next are removed at the ends instead of disabled.
- There is no `disabled` input.
- There is no `ControlValueAccessor` and no signal forms support: `currentPage` binds with `[(currentPage)]` only. There is no uncontrolled mode with a default page.
- The controls are native `button` and `a` elements, so the browser handles Enter and Space.

Each note holds the layer and one status:

- **covered**: a test proves it. The spec and test title follow; the test carries the id as a tag.
- **gap**: we have the behaviour, and no test proves it. The missing test follows.
- **missing feature**: upstream has an API or behaviour we do not have.

Layers: every test here is a **browser** test.

Spec files: `numbered` is `libs/helm/pagination/src/lib/hlm-numbered-pagination.spec.ts`, `config` is `libs/helm/pagination/src/lib/hlm-pagination.token.spec.ts`.

# ng-primitives pagination tests

## pagination-component.test.ts

1. `ngpag-1` **renders a button per page plus the nav controls** (browser; missing feature)
   No First and Last controls. The page buttons are `ng-pag-1`.
2. `ngpag-2` **starts on the first page and disables first/previous** (browser; missing feature)
   No First control. Previous is removed on the first page, not disabled (`ng-pag-3`).
3. `ngpag-3` **navigates to a specific page on click** (browser; covered)
   numbered: "changes page with the keyboard". Enter on the native page button clicks it.
4. `ngpag-4` **steps through pages with next/previous and disables at the ends** (browser; missing feature)
   Previous and Next are removed at the ends, not disabled. The stepping is `ngpag-27`.
5. `ngpag-5` **jumps to the last and first page** (browser; missing feature)
   No First and Last controls.
6. `ngpag-6` **disables every control when the pagination is disabled** (browser; missing feature)
   No `disabled` input.

## pagination-forms.test.ts

### Pagination (reusable component) — template-driven forms

1. `ngpag-7` **reflects the initial [(ngModel)] value** (browser; missing feature)
   No `ControlValueAccessor`.
2. `ngpag-8` **binds with [(ngModel)] two-way on click** (browser; missing feature)
   No `ControlValueAccessor`.

### Pagination (reusable component) — reactive forms

1. `ngpag-9` **reflects the initial form control value** (browser; missing feature)
   No `ControlValueAccessor`.
2. `ngpag-10` **falls back to the first page when the control is reset to null** (browser; missing feature)
   No `ControlValueAccessor`.
3. `ngpag-11` **updates the form control on click and the DOM on setValue** (browser; missing feature)
   No `ControlValueAccessor`.
4. `ngpag-12` **reflects the disabled state from the form control** (browser; missing feature)
   No `ControlValueAccessor` and no disabled state.
5. `ngpag-13` **does not loop writeValue back through onChange (regression)** (browser; missing feature)
   No `ControlValueAccessor`.

## pagination-primitive.test.ts

### roles & attributes

1. `ngpag-14` **should initialise correctly with defaults** (browser; missing feature)
   `HlmPagination` has `role="navigation"`, but there are no state attributes.
2. `ngpag-15` **should reflect input values as data attributes** (browser; missing feature)
   No state attributes.
3. `ngpag-16` **should set data-first-page and data-last-page correctly** (browser; missing feature)
   No state attributes.
4. `ngpag-17` **should update data attributes when inputs change** (browser; missing feature)
   No state attributes.

### page navigation via NgpPaginationButton

1. `ngpag-18` **should emit pageChange and update the page when a page button is clicked** (browser; covered)
   numbered: "changes page with the keyboard". The two-way `currentPage` binding gets the new page.
2. `ngpag-19` **should stay uncontrolled when the page binding is explicitly undefined** (browser; missing feature)
   No uncontrolled mode.
3. `ngpag-20` **should fall back to the declared default page when defaultPage is explicitly undefined** (browser; missing feature)
   No default page.
4. `ngpag-21` **should mark the active page button with data-selected and aria-current** (browser; covered)
   numbered: "renders page numbers as focusable buttons and marks the current page". It checks `aria-current`. We set `data-active`, not `data-selected`.
5. `ngpag-22` **should navigate with Enter and Space keydown on non-button controls** (browser; missing feature)
   The controls are native; an `a` does not react to Space, and there are no First and Last controls.
6. `ngpag-23` **should ignore repeated keydown events** (browser; gap)
   Not sure: a held Enter on a native button may click again. Missing test.
7. `ngpag-24` **should ignore keys other than Enter and Space** (browser; gap)
   Native buttons do this. Missing test.

### first / last / next / previous

1. `ngpag-25` **should navigate to the first page when the first button is clicked** (browser; missing feature)
   No First control.
2. `ngpag-26` **should navigate to the last page when the last button is clicked** (browser; missing feature)
   No Last control.
3. `ngpag-27` **should step forwards and backwards with next and previous** (browser; covered)
   numbered: "changes page with the keyboard".
4. `ngpag-28` **should expose data-first-page / data-last-page on the boundary buttons** (browser; missing feature)
   No state attributes.

### disabled at boundaries

1. `ngpag-29` **should disable the first and previous buttons on the first page** (browser; missing feature)
   No First control. Previous is removed on the first page, not disabled.
2. `ngpag-30` **should disable the last and next buttons on the last page** (browser; missing feature)
   No Last control. Next is removed on the last page, not disabled.
3. `ngpag-31` **should enable the first and previous buttons once off the first page** (browser; gap)
   Previous comes back once the page is past the first. Missing test.
4. `ngpag-32` **should not navigate past the last page with next** (browser; gap)
   Next is removed on the last page. Missing test that the page stays.
5. `ngpag-33` **should not navigate before the first page with previous** (browser; gap)
   Previous is removed on the first page (`ng-pag-3`). Missing test that the page stays.

### disabled pagination

1. `ngpag-34` **should disable every control when the pagination is disabled** (browser; missing feature)
   No `disabled` input.
2. `ngpag-35` **should not respond to clicks while disabled** (browser; missing feature)
   No `disabled` input.
3. `ngpag-36` **should not respond to keyboard while disabled** (browser; missing feature)
   No `disabled` input.
4. `ngpag-37` **should expose aria-disabled on non-button controls while disabled** (browser; missing feature)
   No `disabled` input.
5. `ngpag-38` **should re-evaluate button tabindex when pagination disabled changes** (browser; missing feature)
   No `disabled` input.
6. `ngpag-39` **should honour a per-button disabled input** (browser; missing feature)
   No `disabled` input on a control.

### boundaries & clamping

1. `ngpag-40` **should not navigate to an out-of-bounds page via a page button** (browser; missing feature)
   No page button that can point at any page; the numbered pagination renders only pages in range.
2. `ngpag-41` **should treat a controlled page above the page count as the last page** (browser; gap)
   We correct the page itself to the last page (`ng-pag-6`). Missing test.
3. `ngpag-42` **should treat a page below one as the first page** (browser; gap)
   We correct the page itself to 1 (`ng-pag-7`). Missing test.
4. `ngpag-43` **should treat every page as both first and last when there are no pages** (browser; gap)
   With no items there is one page and neither Previous nor Next (`ng-pag-8`). Missing test.

### uncontrolled mode

1. `ngpag-44` **should navigate seeded from defaultPage** (browser; missing feature)
   No default page.
2. `ngpag-45` **should not drift a controlled page on interaction** (browser; missing feature)
   `currentPage` is a `model`: a click sets it even when the parent binds it one way.

### directive API

1. `ngpag-46` **should navigate through the NgpPagination.goToPage() method** (browser; missing feature)
   No public `goToPage`.
2. `ngpag-47` **should ignore an out-of-bounds page through goToPage()** (browser; missing feature)
   No public `goToPage`.

## pagination-signal-forms.test.ts

1. `ngpag-48` **reflects the initial field value** (browser; missing feature)
   No signal forms support.
2. `ngpag-49` **updates the model on click and the DOM on a model change** (browser; missing feature)
   No signal forms support.
3. `ngpag-50` **reflects the disabled state from the field** (browser; missing feature)
   No signal forms support and no disabled state.
4. `ngpag-51` **marks the field as touched on focusout** (browser; missing feature)
   No signal forms support.
5. `ngpag-52` **reports validation errors from the field** (browser; missing feature)
   No signal forms support.

# Our own Angular traces

## Pages

1. `ng-pag-1` **renders each page in range as a button and marks the current page with aria-current** (browser; covered)
   numbered: "renders page numbers as focusable buttons and marks the current page".
2. `ng-pag-2` **shows an ellipsis when there are more pages than maxSize** (browser; gap)
   Missing test.
3. `ng-pag-3` **removes Previous on the first page** (browser; covered)
   numbered: "moves focus to the current page when Previous disappears on the first page".
4. `ng-pag-4` **removes Next on the last page** (browser; covered)
   numbered: "restores focus when the pagination is rendered inside a shadow root".
5. `ng-pag-5` **removes the edge controls when showEdges is false** (browser; covered)
   numbered: "moves focus to the current page when the edges are hidden".
6. `ng-pag-6` **corrects a current page above the last page to the last page** (browser; gap)
   Missing test.
7. `ng-pag-7` **corrects a current page below 1 to 1** (browser; gap)
   Missing test.
8. `ng-pag-8` **shows one page and no Previous or Next when there are no items** (browser; gap)
   Missing test.
9. `ng-pag-9` **names the navigation landmark pagination** (browser; gap)
   Missing test: `role="navigation"` and `aria-label="pagination"`, which the `aria-label` input changes.
10. `ng-pag-10` **renders Previous and Next as a button without link and as a link with it** (browser; gap)
    Missing test.

## Keyboard and focus

1. `ng-pag-11` **activates pages, Previous and Next with Enter and Space** (browser; covered)
   numbered: "changes page with the keyboard".
2. `ng-pag-12` **reaches every control with Tab** (browser; covered)
   numbered: "reaches every control with Tab".
3. `ng-pag-13` **moves focus to the current page when the focused Previous disappears** (browser; covered)
   numbered: "moves focus to the current page when Previous disappears on the first page".
4. `ng-pag-14` **moves focus to the current page when the focused Next disappears** (browser; covered)
   numbered: "moves focus to the current page when Next disappears on the last page".
5. `ng-pag-15` **moves focus to the current page when the focused edge control is hidden** (browser; covered)
   numbered: "moves focus to the current page when the edges are hidden".
6. `ng-pag-16` **restores focus in the pagination that last had it when two share the page** (browser; covered)
   numbered: "restores focus in the pagination that last had it when both share the page".
7. `ng-pag-17` **keeps focus on the current page link in the query params variant** (browser; covered)
   numbered: "keeps focus on the only page when the other pages disappear (query params variant)".
8. `ng-pag-18` **restores focus inside a shadow root** (browser; covered)
   numbered: "restores focus when the pagination is rendered inside a shadow root".

## Page size

1. `ng-pag-19` **labels the page size select** (browser; covered)
   numbered: "labels the page size selector".
2. `ng-pag-20` **takes the page size label from provideHlmPaginationConfig** (browser; covered)
   numbered: "uses the configured page size label".
3. `ng-pag-21` **gives each page size select its own label** (browser; covered)
   numbered: "gives each page size selector its own label when both variants are on the page".
4. `ng-pag-22` **sets itemsPerPage when a page size is chosen** (browser; gap)
   Missing test.
5. `ng-pag-23` **adds the current page size to the options when pageSizes lacks it** (browser; gap)
   Missing test.

## Query params variant

1. `ng-pag-24` **links each page with the page query parameter and merges the others** (browser; gap)
   Missing test.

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

## 1.x

Every 1.x test of the pagination, once, under its spec file, with its title word for word. The pagination is still on its 1.x code and its rewrite has not started, so every trace here is open: it is done when a test of the rewrite carries its id, or when its note says `breaking <migration>:<row>` and that row is in the 1.x migration.

### libs/helm/pagination/src/lib/hlm-numbered-pagination.spec.ts

1. `old-pag-1` **renders page numbers as focusable buttons and marks the current page** (browser)
2. `old-pag-2` **changes page with the keyboard** (browser)
3. `old-pag-3` **reaches every control with Tab** (browser)
4. `old-pag-4` **labels the page size selector** (browser)
5. `old-pag-5` **uses the configured page size label** (browser)
6. `old-pag-6` **moves focus to the current page when Previous disappears on the first page** (browser)
7. `old-pag-7` **moves focus to the current page when Next disappears on the last page** (browser)
8. `old-pag-8` **gives each page size selector its own label when both variants are on the page** (browser)
9. `old-pag-9` **moves focus to the current page when the edges are hidden** (browser)
10. `old-pag-10` **restores focus in the pagination that last had it when both share the page** (browser)
11. `old-pag-11` **keeps focus on the only page when the other pages disappear (query params variant)** (browser)
12. `old-pag-12` **restores focus when the pagination is rendered inside a shadow root** (browser)

### libs/helm/pagination/src/lib/hlm-pagination.token.spec.ts

1. `old-pag-13` **should keep the existing default labels on previous and next** (browser)
2. `old-pag-14` **should keep the existing default labels on numbered pagination** (browser)
3. `old-pag-15` **should prefer input overrides over the defaults** (browser)
4. `old-pag-16` **should apply the config to previous and next, falling back to defaults for missing keys** (browser)
5. `old-pag-17` **should apply the config to numbered pagination** (browser)
6. `old-pag-18` **should apply the config to numbered pagination with query params** (browser)
