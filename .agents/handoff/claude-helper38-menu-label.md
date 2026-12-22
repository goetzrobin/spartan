# Handoff: a menu label without a group (helper38)

Branch `claude/helper38-menu-label`, on top of `claude/helper38-menu-rewrite` (pull request 227).

In 2.0 a label is the name of a group. Without a group around it the menu does not open; the console has "BrnMenu:
brnMenuGroupLabel must be placed inside an element with brnMenuGroup or brnMenuRadioGroup". 1.x had no such rule. Of 43 labels in
1.x code of our own apps and stories, 17 are outside a group. In Lessify/localess at `3994da77` all 4 are inside one.

## The row and the check

- New row `label-group` in the three menus, from `tools/migration/menu-rows.json`. It is a row of its own and not a change of
  `part-label`: with that one changed, the check would report each label of a dropdown menu, also those that are right.
- `Menus 2.0` reports a label in a list of 1.x or a content of 2.0 with no group or radio group around it. It says nothing about
  a label whose list is in another file, and about one inside a component of the app, which can have the group.

## The rewrite

A label that stands directly in the list, with an item behind it, gets a group around it and what follows, up to the next
separator, group or label, or to the end. All others stay findings: before a separator or a group, with nothing behind it, in a
block, in an element, with a condition, and when that next part is in a block.

## The examples

The three `after` examples of the menus had a label without a group. They compiled and threw. They have the group now.
`apps/app/src/migration-examples-test/` opens each `after` example of the guide in Chromium and fails on an error: 23 tests,
about 10 seconds. `nx test app` runs it first. The unit tests of the app cannot do it: they have jsdom and no Angular compiler for
the libraries. The test presses buttons and context menu triggers. It does not hover, so the hover card is only rendered.
