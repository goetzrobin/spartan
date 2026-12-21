# Handoff: the 1.x to 2.x migration on real apps (helper38, branch `claude/helper38-migration`)

## State

- Step 1 (read) done. Step 2 (pick the apps) done from GitHub code search only.
- Blocked: reading the two apps needs the owner's OK to attach them read-only to the session. No clone
  was tried and nothing was run in them.
- In progress: a rehearsal on a generated 1.11.3 app in a scratch directory. It does not replace the apps.

## Picks

| Repository                    | Brain   | Angular | Why                                                                            |
| ----------------------------- | ------- | ------- | ------------------------------------------------------------------------------ |
| Lessify/localess              | ^1.4.1  | 21.2    | dialog, select, combobox, popover, dropdown menu, field, accordion, tabs       |
| tierklinik-dobersberg/rosterd | ^1.11.3 | 22.3    | sheet, alert dialog, select-multiple, menubar, hover card, brain used directly |

Reserve: Verdin-CMS/verdin (^1.5.0, Angular 22.2).

## Method

- "Today": the health check of this branch on the app as it is. Read, not run: most 2.0 rewrites wait for
  a brain range of 2.0 or later (`isRewriteReleased`), so they should do nothing on a 1.x app.
- "Rehearsed switch": in scratch, brain is built, the plain entry points point at the `-next` builds and
  the helm `-next` sources stand in for the CLI templates. This approximates stage 5.

## Findings

None verified by a build yet.
