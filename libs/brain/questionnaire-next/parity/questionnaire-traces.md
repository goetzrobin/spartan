# Questionnaire traces

The inventory of `questionnaire-next`, the rewrite of the questionnaire (`libs/brain/questionnaire-next`,
`libs/helm/questionnaire-next`). The 1.x questionnaire (`libs/brain/questionnaire`, `libs/helm/questionnaire`) stays
unchanged. It is scored against:

- shadcn third-party lib @shadcn/react, ids `qst-<n>`: repository `shadcn-ui/ui`, path
  `packages/react/src/questionnaire`, commit b37b8de86abf8da35698ac8a0249118959330ed6 (b37b8de). Every port is
  taken from this commit.
- 1.x tests of the questionnaire, commit 02282a79. Ids `old-qst-<n>`, in the last part.
- Our own traces of the options that restore 1.x behaviour. Ids `ng-qst-<n>`, under Own.

Base UI (v1.10.0, commit 37df60d) and ng-primitives (commit 9c4c57d) have no questionnaire, so no Base UI or
ng-primitives tests are listed. The 1.x README says the questionnaire is ported from the shadcn Questionnaire, whose
registry item (`base-nova/questionnaire.json`) is built on `@shadcn/react/questionnaire`; that headless package is the
upstream here, so its tests score in the `shadcn third-party lib` column. The styled registry file has no tests.

Layers: a **browser** trace needs a test of the directives in Chromium; a **server** trace needs a `.server.spec.ts`;
a **model** trace needs a test under `src/lib/model/`. The `it.each` cases of upstream are one trace per case, with the
case value in the title. The hydration cases render on the server and hydrate in the browser, so they are browser
traces. React's Strict Mode, render callbacks and `act` have no Angular counterpart; the traces that use them keep the
behaviour they assert (registration, the data attributes, the rendered element) and port that. `old-qst-33` tests
a helper that reads a DOM element, so it is a browser trace. A `gap` note with a reason marks an upstream case where
1.x behaves differently; 1.x behaviour is kept until the owner decides.

## shadcn questionnaire tests

### questionnaire.test.tsx

1. `qst-1` **owns its ordered items, progress, and navigation** (browser)
   packages/react/src/questionnaire/questionnaire.test.tsx:34 (describe "Questionnaire").
2. `qst-2` **moves between items with horizontal arrows outside radios and text entry** (browser)
   packages/react/src/questionnaire/questionnaire.test.tsx:91 (describe "Questionnaire").
3. `qst-3` **moves vertical focus across fixed and freeform answers** (browser)
   packages/react/src/questionnaire/questionnaire.test.tsx:137 (describe "Questionnaire").
4. `qst-4` **moves vertical focus through multiple choices without toggling** (browser)
   packages/react/src/questionnaire/questionnaire.test.tsx:180 (describe "Questionnaire").
5. `qst-5` **moves vertically out of an empty email input** (browser)
   packages/react/src/questionnaire/questionnaire.test.tsx:220 (describe "Questionnaire").
6. `qst-6` **moves vertically out of an empty password input** (browser)
   packages/react/src/questionnaire/questionnaire.test.tsx:220 (describe "Questionnaire").
7. `qst-7` **moves vertically out of an empty search input** (browser)
   packages/react/src/questionnaire/questionnaire.test.tsx:220 (describe "Questionnaire").
8. `qst-8` **moves vertically out of an empty tel input** (browser)
   packages/react/src/questionnaire/questionnaire.test.tsx:220 (describe "Questionnaire").
9. `qst-9` **moves vertically out of an empty text input** (browser)
   packages/react/src/questionnaire/questionnaire.test.tsx:220 (describe "Questionnaire").
10. `qst-10` **moves vertically out of an empty url input** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:220 (describe "Questionnaire").
11. `qst-11` **keeps vertical arrows native for an empty date input** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:252 (describe "Questionnaire").
12. `qst-12` **keeps vertical arrows native for an empty datetime-local input** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:252 (describe "Questionnaire").
13. `qst-13` **keeps vertical arrows native for an empty month input** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:252 (describe "Questionnaire").
14. `qst-14` **keeps vertical arrows native for an empty number input** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:252 (describe "Questionnaire").
15. `qst-15` **keeps vertical arrows native for an empty time input** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:252 (describe "Questionnaire").
16. `qst-16` **keeps vertical arrows native for an empty week input** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:252 (describe "Questionnaire").
17. `qst-17` **omits disabled answers from shortcuts, navigation, and validation focus** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:296 (describe "Questionnaire").
18. `qst-18` **counts only enabled answers in item status and validation** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:346 (describe "Questionnaire").
19. `qst-19` **returns to and blocks an externally invalid item** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:416 (describe "Questionnaire").
20. `qst-20` **does not treat ArrowRight as an implicit skip** (browser; 1.x emits statusChange once on registration, upstream does not: shadcn's behaviour, owner decision 177, migration row `questionnaire-1x.json` `status-on-registration`)
    packages/react/src/questionnaire/questionnaire.test.tsx:510 (describe "Questionnaire").
21. `qst-21` **activates the first enabled item without reporting initialization as navigation** (browser; shadcn's behaviour by default, owner decision 176; 1.x reported itemChange and focused the first item, which `initialNavigation` restores, `ng-qst-1`)
    packages/react/src/questionnaire/questionnaire.test.tsx:543 (describe "Questionnaire").
22. `qst-22` **reports item names without navigation details** (browser; gap; upstream drops the fieldset name attribute, 1.x keeps it (old-qst-27 asserts it): 1.x wins)
    packages/react/src/questionnaire/questionnaire.test.tsx:565 (describe "Questionnaire").
23. `qst-23` **supports controlled active-item navigation** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:580 (describe "Questionnaire").
24. `qst-24` **treats Input as a freeform answer without selecting it on focus** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:599 (describe "Questionnaire").
25. `qst-25` **supports controlled fixed and freeform answers** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:632 (describe "Questionnaire").
26. `qst-26` **keeps a coordinated controlled Choice and Input mutually exclusive** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:654 (describe "Questionnaire").
27. `qst-27` **does not infer a controlled Input answer from a rejected edit** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:689 (describe "Questionnaire").
28. `qst-28` **clears controlled choices when an item is intentionally skipped** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:718 (describe "Questionnaire").
29. `qst-29` **does not require fixed radios when an Input can answer the item** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:766 (describe "Questionnaire").
30. `qst-30` **allows fixed and freeform answers in a multiple item** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:797 (describe "Questionnaire").
31. `qst-31` **preserves a compatible selection when multiple changes** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:859 (describe "Questionnaire").
32. `qst-32` **records an intentional skip separately from an unanswered item** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:918 (describe "Questionnaire").
33. `qst-33` **treats an intentional skip as valid for an optional external error** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:970 (describe "Questionnaire").
34. `qst-34` **submits after skipping the final optional item** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:1014 (describe "Questionnaire").
35. `qst-35` **validates unanswered items on native form submission** (browser; gap; an Angular (submit) listener on the form runs even when the questionnaire prevents the submit, so onSubmit-not-called has no direct port)
    packages/react/src/questionnaire/questionnaire.test.tsx:1048 (describe "Questionnaire").
36. `qst-36` **keeps validation active until an attempted item remains valid** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:1072 (describe "Questionnaire").
37. `qst-37` **keeps live answers when default props change and uses new defaults on reset** (browser; 1.x re-applied a changed default to the live answer: migration row `questionnaire-1x.json` `defaults-keep-live-selection`, owner decision 178)
    packages/react/src/questionnaire/questionnaire.test.tsx:1126 (describe "Questionnaire").
38. `qst-38` **keeps Enter metadata on only the selected freeform answer** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:1149 (describe "Questionnaire").
39. `qst-39` **registers every Description and Error while they remain mounted** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:1185 (describe "Questionnaire").
40. `qst-40` **resets answers, skips, validation, and the initial item** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:1211 (describe "Questionnaire").
41. `qst-41` **skips disabled items and registers in Strict Mode** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:1251 (describe "Questionnaire").
42. `qst-42` **reconciles inserted and removed items in DOM order** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:1276 (describe "Questionnaire").
43. `qst-43` **reconciles inserted and removed answers in DOM order** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:1317 (describe "Questionnaire").
44. `qst-44` **leaves answers beyond the letters shortcut range unassigned** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:1341 (describe "Questionnaire").
45. `qst-45` **leaves answers beyond the numbers shortcut range unassigned** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:1341 (describe "Questionnaire").
46. `qst-46` **assigns letter shortcuts to enabled answers in DOM order** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:1377 (describe "Questionnaire").
47. `qst-47` **supports number shortcuts and confirms only from a filled answer** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:1457 (describe "Questionnaire").
48. `qst-48` **validates, advances, and submits with Command or Control plus Enter** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:1506 (describe "Questionnaire").
49. `qst-49` **does not handle modified, repeated, prevented, or composing keys** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:1530 (describe "Questionnaire").
50. `qst-50` **composes fixed choice inputs, labels, and assigned shortcuts** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:1588 (describe "Questionnaire").
51. `qst-51` **registers a ChoiceInput whenever its composed input mounts** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:1630 (describe "Questionnaire").
52. `qst-52` **supports render callbacks and emits no primitive data slots** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:1704 (describe "Questionnaire").
53. `qst-53` **renders a custom title element** (browser)
    packages/react/src/questionnaire/questionnaire.test.tsx:1742 (describe "Questionnaire").

### questionnaire.browser.test.tsx

1. `qst-54` **selects a composed choice through its label row** (browser)
   packages/react/src/questionnaire/questionnaire.browser.test.tsx:24.
2. `qst-55` **registers a ChoiceInput whenever its composed input mounts** (browser)
   packages/react/src/questionnaire/questionnaire.browser.test.tsx:45.
3. `qst-56` **preserves a compatible selection when multiple changes** (browser)
   packages/react/src/questionnaire/questionnaire.browser.test.tsx:119.
4. `qst-57` **renders a custom title and labels its item** (browser)
   packages/react/src/questionnaire/questionnaire.browser.test.tsx:177.
5. `qst-58` **preserves native radio and checkbox keyboard behavior** (browser)
   packages/react/src/questionnaire/questionnaire.browser.test.tsx:201.
6. `qst-59` **moves between items with contextual horizontal arrows** (browser)
   packages/react/src/questionnaire/questionnaire.browser.test.tsx:301.
7. `qst-60` **keeps native arrow behavior for number inputs** (browser)
   packages/react/src/questionnaire/questionnaire.browser.test.tsx:364.
8. `qst-61` **does not count disabled controls as answers** (browser)
   packages/react/src/questionnaire/questionnaire.browser.test.tsx:393.
9. `qst-62` **selects answers with scoped shortcuts and confirms with Enter** (browser)
   packages/react/src/questionnaire/questionnaire.browser.test.tsx:465.
10. `qst-63` **uses definition order for shortcut activation** (browser)
    packages/react/src/questionnaire/questionnaire.browser.test.tsx:542.
11. `qst-64` **keeps vertical answer navigation in DOM order with definitions** (browser)
    packages/react/src/questionnaire/questionnaire.browser.test.tsx:585.
12. `qst-65` **validates, advances, and submits with Command or Control plus Enter** (browser)
    packages/react/src/questionnaire/questionnaire.browser.test.tsx:633.
13. `qst-66` **toggles multiple answers with scoped shortcuts** (browser)
    packages/react/src/questionnaire/questionnaire.browser.test.tsx:719.
14. `qst-67` **does not implicitly submit from an unselected answer** (browser)
    packages/react/src/questionnaire/questionnaire.browser.test.tsx:763.
15. `qst-68` **keeps controlled, skipped, and native form state aligned** (browser)
    packages/react/src/questionnaire/questionnaire.browser.test.tsx:815.
16. `qst-69` **returns to and blocks an externally invalid item** (browser)
    packages/react/src/questionnaire/questionnaire.browser.test.tsx:907.
17. `qst-70` **treats an intentional skip as valid for an optional external error** (browser)
    packages/react/src/questionnaire/questionnaire.browser.test.tsx:1010.
18. `qst-71` **allows a freeform answer with native validation enabled** (browser)
    packages/react/src/questionnaire/questionnaire.browser.test.tsx:1068.
19. `qst-72` **validates selected native controls without validating unselected drafts** (browser)
    packages/react/src/questionnaire/questionnaire.browser.test.tsx:1105.
20. `qst-73` **does not confirm a freeform answer while an IME composition is active** (browser)
    packages/react/src/questionnaire/questionnaire.browser.test.tsx:1180.
21. `qst-74` **moves focus on validation and navigation** (browser)
    packages/react/src/questionnaire/questionnaire.browser.test.tsx:1222.
22. `qst-75` **submits an intentional final skip through the native form** (browser)
    packages/react/src/questionnaire/questionnaire.browser.test.tsx:1266.
23. `qst-76` **preserves inactive answers and restores native defaults on reset** (browser)
    packages/react/src/questionnaire/questionnaire.browser.test.tsx:1303.

### questionnaire-ssr.test.tsx

1. `qst-77` **renders collection progress, active item, actions, and shortcuts** (server)
   packages/react/src/questionnaire/questionnaire-ssr.test.tsx:60 (describe "Questionnaire server rendering").
2. `qst-78` **renders a requested optional item and its applicable actions** (server)
   packages/react/src/questionnaire/questionnaire-ssr.test.tsx:87 (describe "Questionnaire server rendering").
3. `qst-79` **renders a controlled item from the collection** (server)
   packages/react/src/questionnaire/questionnaire-ssr.test.tsx:101 (describe "Questionnaire server rendering").
4. `qst-80` **falls back from an invalid default item missing during render** (server)
   packages/react/src/questionnaire/questionnaire-ssr.test.tsx:109 (describe "Questionnaire server rendering").
5. `qst-81` **falls back from an invalid default item disabled during render** (server)
   packages/react/src/questionnaire/questionnaire-ssr.test.tsx:109 (describe "Questionnaire server rendering").
6. `qst-82` **renders numeric shortcuts and leaves overflow choices unassigned** (server)
   packages/react/src/questionnaire/questionnaire-ssr.test.tsx:120 (describe "Questionnaire server rendering").
7. `qst-83` **renders an input-only item without fixed-choice definitions** (server)
   packages/react/src/questionnaire/questionnaire-ssr.test.tsx:142 (describe "Questionnaire server rendering").
8. `qst-84` **renders both navigation directions for a middle item** (server)
   packages/react/src/questionnaire/questionnaire-ssr.test.tsx:163 (describe "Questionnaire server rendering").
9. `qst-85` **pins the current defaultChecked server-rendering limitation** (server)
   packages/react/src/questionnaire/questionnaire-ssr.test.tsx:194 (describe "Questionnaire server rendering").
   Recorded difference, owner decision 180: upstream pins that a `defaultChecked` choice renders unchecked on the
   server (`questionnaire-ssr.test.tsx:205-206`, a limitation its own title names). Ours renders it checked, with
   `data-checked`, so the server markup shows the default answer before hydration; the server test asserts that.
10. `qst-86` **hydrates without changing collection-derived output** (browser)
    packages/react/src/questionnaire/questionnaire-ssr.test.tsx:211 (describe "Questionnaire hydration").
11. `qst-87` **warns after falling back from an invalid default item** (browser)
    packages/react/src/questionnaire/questionnaire-ssr.test.tsx:234 (describe "Questionnaire hydration").
12. `qst-88` **joins logical navigation to matching runtime items** (browser)
    packages/react/src/questionnaire/questionnaire-ssr.test.tsx:252 (describe "Questionnaire hydration").
13. `qst-89` **keeps definition shortcut order authoritative after hydration** (browser)
    packages/react/src/questionnaire/questionnaire-ssr.test.tsx:274 (describe "Questionnaire hydration").
14. `qst-90` **warns when rendered metadata differs from its definitions** (browser)
    packages/react/src/questionnaire/questionnaire-ssr.test.tsx:314 (describe "Questionnaire hydration").
15. `qst-91` **warns about duplicate item names and choice values** (browser)
    packages/react/src/questionnaire/questionnaire-ssr.test.tsx:351 (describe "Questionnaire hydration").
16. `qst-92` **does not assign post-hydration shortcuts to omitted definitions** (browser)
    packages/react/src/questionnaire/questionnaire-ssr.test.tsx:385 (describe "Questionnaire hydration").
17. `qst-93` **updates authoritative order and falls back when the active item is disabled** (browser)
    packages/react/src/questionnaire/questionnaire-ssr.test.tsx:414 (describe "Questionnaire hydration").
18. `qst-94` **keeps a controlled item aligned with collection updates** (browser)
    packages/react/src/questionnaire/questionnaire-ssr.test.tsx:510 (describe "Questionnaire hydration").
19. `qst-95` **reports a mismatch again after it resolves and recurs** (browser)
    packages/react/src/questionnaire/questionnaire-ssr.test.tsx:546 (describe "Questionnaire hydration").

## 1.x

### libs/brain/questionnaire/src/lib/brn-questionnaire.spec.ts

1. `old-qst-1` **shows the first item and navigates forward after answering** (browser)
   brn-questionnaire.spec.ts:111 (describe "BrnQuestionnaire").
2. `old-qst-2` **exposes filled segments for the current position** (browser)
   brn-questionnaire.spec.ts:126 (describe "BrnQuestionnaire").
3. `old-qst-3` **blocks next when a required item is unanswered** (browser)
   brn-questionnaire.spec.ts:144 (describe "BrnQuestionnaire").
4. `old-qst-4` **formats validation copy from requiredMessage and optionalMessage** (browser)
   brn-questionnaire.spec.ts:154 (describe "BrnQuestionnaire").
5. `old-qst-5` **allows skipping optional items** (browser)
   brn-questionnaire.spec.ts:184 (describe "BrnQuestionnaire").
6. `old-qst-6` **navigates back with previous** (browser)
   brn-questionnaire.spec.ts:197 (describe "BrnQuestionnaire").
7. `old-qst-7` **blocks submit and jumps to the first unanswered required item** (browser)
   brn-questionnaire.spec.ts:210 (describe "BrnQuestionnaire").
8. `old-qst-8` **supports multiple selection** (browser)
   brn-questionnaire.spec.ts:224 (describe "BrnQuestionnaire").
9. `old-qst-9` **selects a choice via letter shortcut** (browser)
   brn-questionnaire.spec.ts:263 (describe "BrnQuestionnaire").
10. `old-qst-10` **selects a choice via number shortcut** (browser)
    brn-questionnaire.spec.ts:274 (describe "BrnQuestionnaire").
11. `old-qst-11` **confirms the current answered item with Enter** (browser)
    brn-questionnaire.spec.ts:307 (describe "BrnQuestionnaire").
12. `old-qst-12` **advances after answering with a freeform input** (browser)
    brn-questionnaire.spec.ts:322 (describe "BrnQuestionnaire").
13. `old-qst-13` **honors external invalid state on an item** (browser)
    brn-questionnaire.spec.ts:366 (describe "BrnQuestionnaire").
14. `old-qst-14` **exposes progress state for the active question** (browser)
    brn-questionnaire.spec.ts:401 (describe "BrnQuestionnaire").
15. `old-qst-15` **formats progress copy from aria-label and valueText** (browser)
    brn-questionnaire.spec.ts:418 (describe "BrnQuestionnaire").
16. `old-qst-16` **does not warn when every defined item is rendered** (browser)
    brn-questionnaire.spec.ts:436 (describe "BrnQuestionnaire").
17. `old-qst-17` **recovers when the active definition has no rendered item** (browser)
    brn-questionnaire.spec.ts:449 (describe "BrnQuestionnaire").
18. `old-qst-18` **supports controlled item binding** (browser)
    brn-questionnaire.spec.ts:481 (describe "BrnQuestionnaire").
19. `old-qst-19` **excludes disabled items from navigation** (browser)
    brn-questionnaire.spec.ts:526 (describe "BrnQuestionnaire").
20. `old-qst-20` **resets answers and returns to the default item** (browser)
    brn-questionnaire.spec.ts:582 (describe "BrnQuestionnaire").
21. `old-qst-21` **assigns letter shortcuts from DOM order when items omit choices** (browser; the port sets `shortcutsWithoutChoices`, owner decision 181)
    brn-questionnaire.spec.ts:596 (describe "BrnQuestionnaire").
22. `old-qst-22` **writes a single-select value onto the matching choice** (browser)
    brn-questionnaire.spec.ts:681 (describe "BrnQuestionnaireItem ControlValueAccessor").
23. `old-qst-23` **emits the selected choice value on change** (browser)
    brn-questionnaire.spec.ts:691 (describe "BrnQuestionnaireItem ControlValueAccessor").
24. `old-qst-24` **writes and emits multiple-select values as arrays** (browser)
    brn-questionnaire.spec.ts:701 (describe "BrnQuestionnaireItem ControlValueAccessor").
25. `old-qst-25` **writes a freeform value when it does not match a choice** (browser)
    brn-questionnaire.spec.ts:716 (describe "BrnQuestionnaireItem ControlValueAccessor").
26. `old-qst-26` **emits typed freeform text** (browser)
    brn-questionnaire.spec.ts:727 (describe "BrnQuestionnaireItem ControlValueAccessor").
27. `old-qst-27` **keeps the active item visible when bound with [formField]** (browser)
    brn-questionnaire.spec.ts:798 (describe "BrnQuestionnaireItem Signal Forms").
28. `old-qst-28` **writes the selected choice into the signal model** (browser)
    brn-questionnaire.spec.ts:806 (describe "BrnQuestionnaireItem Signal Forms").
29. `old-qst-29` **does not hide the active item when the form control is disabled** (browser)
    brn-questionnaire.spec.ts:814 (describe "BrnQuestionnaireItem Signal Forms").
30. `old-qst-30` **maps shortcut modes to keys** (model)
    brn-questionnaire.spec.ts:825 (describe "brn-questionnaire.utils").
31. `old-qst-31` **normalizes shortcut key lookup** (model)
    brn-questionnaire.spec.ts:831 (describe "brn-questionnaire.utils").
32. `old-qst-32` **detects filled input values** (model)
    brn-questionnaire.spec.ts:837 (describe "brn-questionnaire.utils").
33. `old-qst-33` **treats text controls as text-entry targets** (browser)
    brn-questionnaire.spec.ts:844 (describe "brn-questionnaire.utils").

## Own

1. `ng-qst-1` **reports and focuses the initial item on the first render with `initialNavigation`** (browser, model)
   The 1.x behaviour (`libs/brain/questionnaire/src/lib/brn-questionnaire.ts`: `item` is a model, so setting the
   initial item emitted itemChange, and the settle effect focused it). Owner decision 176: shadcn's quiet first
   render is the default, this input restores 1.x.
2. `ng-qst-2` **takes `initialNavigation` from the input, then the helm config, then the brain config** (browser)
   `undefined` or `null` on the input falls back; `false` turns it off.
3. `ng-qst-3` **numbers the choices of an item whose definition lists none, with `shortcutsWithoutChoices`** (browser)
   The 1.x behaviour (`old-qst-21`; `libs/brain/questionnaire/src/lib/brn-questionnaire-item.ts`: an empty
   definition map fell through to DOM order). Owner decision 181: shadcn gives those choices no shortcut
   (`qst-92`); this input and `provideBrnQuestionnaireConfig` / `provideHlmQuestionnaireConfig` restore 1.x,
   keyed by the existing `shortcuts` mode (`letters` or `numbers`).
4. `ng-qst-4` **keeps only the newest of two rendered items with the same name** (browser)
   No difference (owner question 179): shadcn's `registerItem` drops an earlier registration with the same name
   (`packages/react/src/questionnaire/use-questionnaire-root.ts:245-253` at b37b8de), 1.x does the same
   (`libs/brain/questionnaire/src/lib/brn-questionnaire.ts:308-314`), and so does questionnaire-next
   (`model/brn-questionnaire-registration.ts`, `brnItemAdded`). No `duplicateNames` option. shadcn re-registers an
   item whenever its registration changes; questionnaire-next evicts only when an item registers, so two items whose
   bound `[name]` becomes the same later both stay.
5. `ng-qst-5` **points a selected freeform answer at the questionnaire form by id, so Firefox submits it** (browser)
   An unselected `input[brnQuestionnaireInput]` carries `form=""`, which keeps it out of the form and out of
   constraint validation. Removing that attribute does not reset the form owner in Firefox, so a selected freeform
   answer was not submitted there. The selected input now gets `form` set to the questionnaire form's id: the form's
   own `id`, or a generated `brn-questionnaire-*` id (`BrnIds`) that the root writes onto the form only when it has
   none. `hlmQuestionnaire` forwards `id`.
