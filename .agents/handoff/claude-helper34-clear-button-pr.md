# Pull request text

Title: `fix(date-picker): mark the buttons of a locked date picker as disabled`. Everything below the line is the body.

---

## PR Checklist

Please check if your PR fulfills the following requirements:

- [x] The commit message follows our
      guidelines: https://github.com/spartan-ng/spartan/blob/main/CONTRIBUTING.md#-commit-message-guidelines
- [x] Tests for the changes have been added (for bug fixes / features)
- [x] Docs have been added / updated (for bug fixes / features)
- [x] Explicit-state review run for changes under `libs/brain/*-next` (verdict and findings below)

## PR Type

What kind of change does this PR introduce?

<!-- Please check the one that applies to this PR using "x". -->

- [x] Bugfix
- [ ] Feature
- [ ] Code style update (formatting, local variables)
- [ ] Refactoring (no functional changes, no api changes)
- [ ] Build related changes
- [ ] CI related changes
- [ ] Documentation content changes
- [ ] Other... Please describe:

## Which package are you modifying?

### Primitives

- [ ] accordion
- [ ] alert
- [ ] alert-dialog
- [ ] aspect-ratio
- [ ] attachment
- [ ] autocomplete
- [ ] avatar
- [ ] badge
- [ ] breadcrumb
- [ ] bubble
- [ ] button
- [ ] button-group
- [ ] calendar
- [ ] card
- [ ] carousel
- [ ] chart
- [ ] checkbox
- [ ] code-block
- [ ] collapsible
- [ ] combobox
- [ ] command
- [ ] context-menu
- [ ] data-table
- [x] date-picker
- [ ] dialog
- [ ] empty
- [ ] dropdown-menu
- [ ] field
- [ ] hover-card
- [ ] icon
- [ ] input
- [ ] input-group
- [ ] input-otp
- [ ] item
- [ ] kbd
- [ ] label
- [ ] marker
- [ ] menubar
- [ ] message
- [ ] message-scroller
- [ ] native-select
- [ ] navigation-menu
- [ ] pagination
- [ ] popover
- [ ] progress
- [ ] questionnaire
- [ ] radio-group
- [ ] resizable
- [ ] scroll-area
- [ ] select
- [ ] separator
- [ ] sheet
- [ ] sidebar
- [ ] skeleton
- [ ] slider
- [ ] sonner
- [ ] spinner
- [ ] switch
- [ ] table
- [ ] tabs
- [ ] textarea
- [ ] toggle
- [ ] toggle-group
- [ ] tooltip
- [ ] trace
- [ ] typography

### Others

- [ ] trpc
- [ ] nx
- [ ] repo
- [x] cli
- [ ] mcp

## What is the current behavior?

In a disabled picker the trigger, and in a disabled or read-only one the clear button, lose `disabled` and `data-disabled` at the
first render when they are an `hlmBtn` or `hlmInputGroupButton` too, as in every story. A press does nothing, but the button
looks enabled and is a tab stop.

## What is the new behavior?

- Both attributes stay, whatever other directive is on the button.
- The clear button of a field is no tab stop any more, as in Base UI. **The keyboard way to clear the date:** delete the text of the
  field and press Enter, or leave the field. A test proves it.
- **Different from Base UI:** the clear button stays a tab stop beside a trigger without a field, or with a disabled one, because
  there is no text to delete there. `tabindex` on the button always wins.
- `hlmDatePickerClear` has the look of a button of the input group itself. The three stories write it without `hlmInputGroupButton`.
- The clear button gets its `type` from `brnDefaultButtonType()`, so a type of the app wins.

## Does this PR introduce a breaking change?

- [ ] Yes
- [x] No

Not against a release. In 1.x the clear button was in the tab order: migration row `clear-tab-stop`.

## Other information

**Explicit-state reviews**, unedited in `.agents/handoff/helper34-reviews/`:

| review | commit      | verdict                                                                                                                         |
| ------ | ----------- | ------------------------------------------------------------------------------------------------------------------------------- |
| 40     | `442cc232f` | explicit-state: pass; one blocking finding: `data-disabled` was lost as well. Fixed, also findings 2, 3 and 5                   |
| 41     | `163fb00af` | explicit-state: pass, no blocker for this part. The tab stop beside a disabled field and a bound `tabindex` were fixed after it |

After review 41 came the two fixes it asked for, the call of `brnDefaultButtonType()`, a new order of the class strings without a
change of the classes, and merges. No review read those.

**Open:** in the lyra style a read-only field looks disabled, because its group dims for any disabled button (`style-lyra.css`).
`[attr.tabindex]` of an app is overwritten; `tabindex` and `[tabindex]` win.

The same fault may sit in other `-next` triggers that bind `[attr.disabled]` and stand on an `hlmBtn`. Read in the source, not
tested, not touched here.
