# Handoff: a 1.x brain combobox or autocomplete content on a popover template (helper38)

Branch `claude/helper38-popover-content-of-others`, from main at `75fbc4212`.

- In 1.x the brain content of a combobox and of an autocomplete stood on `*brnPopoverContent`. In 2.0 each has a portal and
  a popup of its own.
- `Popover 2.0` and `Brain part names 2.0` offered a fix that wrote the popup and the portal of the popover on it. Now
  neither changes it. `Brain part names 2.0` names the right parts, for the template and for the import, because no other
  check does. The maps of the two components did not change.
- `claude/helper38-select-2-check` does the same for `brnSelectContent`, with `isSelectContent` in the same places. Whichever
  goes in second takes the select into `ownPortalOf`; `Select 2.0` reports its template.

## Open

- `<ng-template brnPopoverContent>` around such a content still gets the step of a popover. Nothing is written there.
- A file with a popover and such a content gets the new popover import. The content then lacks its directive until a person
  changes it, and its finding stays until then.
