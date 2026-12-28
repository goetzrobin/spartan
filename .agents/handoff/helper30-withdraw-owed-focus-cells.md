# Table cells changed by the command `withdraw-owed-focus`

Each cell gains this one command, directly before `enter-tree`. Nothing else in a cell changes.

## `table`, row `closed`

- `trigger-press`
  - before: `['open/pinned/trigger-press/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/moved']`
  - after: `['open/pinned/trigger-press/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/moved']`
- `trigger-press/held`
  - before: `['open/pinned/trigger-press/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/moved']`
  - after: `['open/pinned/trigger-press/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/moved']`
- `area-press`
  - before: `['open/pinned/trigger-press/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'enter-tree', 'start-timer', 'focus', 'owner-changed/unowned-open']`
  - after: `['open/pinned/trigger-press/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'start-timer', 'focus', 'owner-changed/unowned-open']`
- `swipe-open`
  - before: `['open/pinned/trigger-press/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/moved']`
  - after: `['open/pinned/trigger-press/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/moved']`
- `program-open/follow`
  - before: `['open/pinned/program/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'enter-tree', 'follow-origin', 'focus', 'owner-changed/moved']`
  - after: `['open/pinned/program/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'follow-origin', 'focus', 'owner-changed/moved']`
- `program-open`
  - before: `['open/pinned/program/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/moved']`
  - after: `['open/pinned/program/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/moved']`
- `owner-open`
  - before: `['open/pinned/program/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/unowned-open']`
  - after: `['open/pinned/program/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/unowned-open']`
- `owner-open/trigger`
  - before: `['open/pinned/program/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/moved']`
  - after: `['open/pinned/program/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/moved']`
- `open-input-initial`
  - before: `['open/pinned/program/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/unowned-open']`
  - after: `['open/pinned/program/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/unowned-open']`
- `open-input-initial/with-parent`
  - before: `['open/pinned/program/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/unowned-open']`
  - after: `['open/pinned/program/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/unowned-open']`

## `table`, row `closing/hover-ended`

- `trigger-press`
  - before: `['open/pinned/trigger-press/free/none/untracked', 'enter-tree', 'focus', 'owner-changed/moved']`
  - after: `['open/pinned/trigger-press/free/none/untracked', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/moved']`
- `trigger-press/held`
  - before: `['open/pinned/trigger-press/free/none/untracked', 'enter-tree', 'focus', 'owner-changed/moved']`
  - after: `['open/pinned/trigger-press/free/none/untracked', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/moved']`
- `area-press`
  - before: `['open/pinned/trigger-press/free/none/untracked', 'start-positioning', 'enter-tree', 'start-timer', 'focus', 'owner-changed/unowned-open']`
  - after: `['open/pinned/trigger-press/free/none/untracked', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'start-timer', 'focus', 'owner-changed/unowned-open']`
- `swipe-open`
  - before: `['open/pinned/trigger-press/free/none/untracked', 'enter-tree', 'focus', 'owner-changed/moved']`
  - after: `['open/pinned/trigger-press/free/none/untracked', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/moved']`
- `program-open/follow`
  - before: `['open/pinned/program/free/none/untracked', 'enter-tree', 'follow-origin', 'focus', 'owner-changed/moved']`
  - after: `['open/pinned/program/free/none/untracked', 'withdraw-owed-focus', 'enter-tree', 'follow-origin', 'focus', 'owner-changed/moved']`
- `program-open`
  - before: `['open/pinned/program/free/none/untracked', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/moved']`
  - after: `['open/pinned/program/free/none/untracked', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/moved']`
- `owner-open`
  - before: `['open/pinned/program/free/none/untracked', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/unowned-open']`
  - after: `['open/pinned/program/free/none/untracked', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/unowned-open']`
- `owner-open/trigger`
  - before: `['open/pinned/program/free/none/untracked', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/moved']`
  - after: `['open/pinned/program/free/none/untracked', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/moved']`
- `open-input-initial`
  - before: `['open/pinned/program/free/none/untracked', 'withdraw-report', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/unowned-open']`
  - after: `['open/pinned/program/free/none/untracked', 'withdraw-report', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/unowned-open']`
- `open-input-initial/with-parent`
  - before: `['open/pinned/program/free/none/untracked', 'withdraw-report', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/unowned-open']`
  - after: `['open/pinned/program/free/none/untracked', 'withdraw-report', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/unowned-open']`
- `hover-enter`
  - before: `['open/hovering/impatient', 'enter-tree', 'start-timer', 'owner-changed/moved']`
  - after: `['open/hovering/impatient', 'withdraw-owed-focus', 'enter-tree', 'start-timer', 'owner-changed/moved']`

## `table`, row `closing/dismissed`

- `trigger-press`
  - before: `['open/pinned/trigger-press/free/none/untracked', 'enter-tree', 'focus', 'owner-changed/moved']`
  - after: `['open/pinned/trigger-press/free/none/untracked', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/moved']`
- `trigger-press/held`
  - before: `['open/pinned/trigger-press/free/none/untracked', 'enter-tree', 'focus', 'owner-changed/moved']`
  - after: `['open/pinned/trigger-press/free/none/untracked', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/moved']`
- `area-press`
  - before: `['open/pinned/trigger-press/free/none/untracked', 'start-positioning', 'enter-tree', 'start-timer', 'focus', 'owner-changed/unowned-open']`
  - after: `['open/pinned/trigger-press/free/none/untracked', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'start-timer', 'focus', 'owner-changed/unowned-open']`
- `swipe-open`
  - before: `['open/pinned/trigger-press/free/none/untracked', 'enter-tree', 'focus', 'owner-changed/moved']`
  - after: `['open/pinned/trigger-press/free/none/untracked', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/moved']`
- `program-open/follow`
  - before: `['open/pinned/program/free/none/untracked', 'enter-tree', 'follow-origin', 'focus', 'owner-changed/moved']`
  - after: `['open/pinned/program/free/none/untracked', 'withdraw-owed-focus', 'enter-tree', 'follow-origin', 'focus', 'owner-changed/moved']`
- `program-open`
  - before: `['open/pinned/program/free/none/untracked', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/moved']`
  - after: `['open/pinned/program/free/none/untracked', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/moved']`
- `owner-open`
  - before: `['open/pinned/program/free/none/untracked', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/unowned-open']`
  - after: `['open/pinned/program/free/none/untracked', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/unowned-open']`
- `owner-open/trigger`
  - before: `['open/pinned/program/free/none/untracked', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/moved']`
  - after: `['open/pinned/program/free/none/untracked', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/moved']`
- `open-input-initial`
  - before: `['open/pinned/program/free/none/untracked', 'withdraw-report', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/unowned-open']`
  - after: `['open/pinned/program/free/none/untracked', 'withdraw-report', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/unowned-open']`
- `open-input-initial/with-parent`
  - before: `['open/pinned/program/free/none/untracked', 'withdraw-report', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/unowned-open']`
  - after: `['open/pinned/program/free/none/untracked', 'withdraw-report', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/unowned-open']`

## `table`, row `suspended`

- `suspended-input/off/open`
  - before: `['open/pinned/program/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/unowned-open']`
  - after: `['open/pinned/program/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/unowned-open']`

## `areaTable`, row `area/closing/dismissed`

- `trigger-press`
  - before: `['open/pinned/trigger-press/free/none/untracked', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/moved']`
  - after: `['open/pinned/trigger-press/free/none/untracked', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/moved']`
- `trigger-press/held`
  - before: `['open/pinned/trigger-press/free/none/untracked', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/moved']`
  - after: `['open/pinned/trigger-press/free/none/untracked', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/moved']`
- `area-press`
  - before: `['open/pinned/trigger-press/free/none/untracked/area:waiting', 'enter-tree', 'start-timer', 'focus', 'owner-changed/unowned-open']`
  - after: `['open/pinned/trigger-press/free/none/untracked/area:waiting', 'withdraw-owed-focus', 'enter-tree', 'start-timer', 'focus', 'owner-changed/unowned-open']`
- `swipe-open`
  - before: `['open/pinned/trigger-press/free/none/untracked', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/moved']`
  - after: `['open/pinned/trigger-press/free/none/untracked', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/moved']`
- `program-open/follow`
  - before: `['open/pinned/program/free/none/untracked', 'start-positioning', 'enter-tree', 'follow-origin', 'focus', 'owner-changed/moved']`
  - after: `['open/pinned/program/free/none/untracked', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'follow-origin', 'focus', 'owner-changed/moved']`
- `program-open`
  - before: `['open/pinned/program/free/none/untracked', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/moved']`
  - after: `['open/pinned/program/free/none/untracked', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/moved']`
- `owner-open`
  - before: `['open/pinned/program/free/none/untracked', 'enter-tree', 'focus', 'owner-changed/unowned-open']`
  - after: `['open/pinned/program/free/none/untracked', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/unowned-open']`
- `owner-open/trigger`
  - before: `['open/pinned/program/free/none/untracked', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/moved']`
  - after: `['open/pinned/program/free/none/untracked', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/moved']`
- `open-input-initial`
  - before: `['open/pinned/program/free/none/untracked', 'withdraw-report', 'enter-tree', 'focus', 'owner-changed/unowned-open']`
  - after: `['open/pinned/program/free/none/untracked', 'withdraw-report', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/unowned-open']`
- `open-input-initial/with-parent`
  - before: `['open/pinned/program/free/none/untracked', 'withdraw-report', 'enter-tree', 'focus', 'owner-changed/unowned-open']`
  - after: `['open/pinned/program/free/none/untracked', 'withdraw-report', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/unowned-open']`

## `endTable`, row `closing/dismissed`

- `suspended-input/off/open`
  - before: `['open/pinned/program/free/none/untracked', 'withdraw-report', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/unowned-open']`
  - after: `['open/pinned/program/free/none/untracked', 'withdraw-report', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/unowned-open']`

## `endTable`, row `closing/hover-ended`

- `suspended-input/off/open`
  - before: `['open/pinned/program/free/none/untracked', 'withdraw-report', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/unowned-open']`
  - after: `['open/pinned/program/free/none/untracked', 'withdraw-report', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/unowned-open']`

## `requestTable`, row `requested/closed`

- `open-input-initial`
  - before: `['open/pinned/trigger-press/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/moved']`
  - after: `['open/pinned/trigger-press/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/moved']`
- `open-input-initial/with-parent`
  - before: `['open/pinned/trigger-press/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/moved']`
  - after: `['open/pinned/trigger-press/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/moved']`

## `requestTable`, row `requested/closing/dismissed`

- `open-input-initial`
  - before: `['open/pinned/trigger-press/free/none/untracked', 'withdraw-report', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/moved']`
  - after: `['open/pinned/trigger-press/free/none/untracked', 'withdraw-report', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/moved']`
- `open-input-initial/with-parent`
  - before: `['open/pinned/trigger-press/free/none/untracked', 'withdraw-report', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/moved']`
  - after: `['open/pinned/trigger-press/free/none/untracked', 'withdraw-report', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/moved']`

## `requestTable`, row `created-open/closed`

- `trigger-press`
  - before: `['open/pinned/trigger-press/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/moved']`
  - after: `['open/pinned/trigger-press/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/moved']`
- `trigger-press/held`
  - before: `['open/pinned/trigger-press/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/moved']`
  - after: `['open/pinned/trigger-press/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/moved']`
- `area-press`
  - before: `['open/pinned/trigger-press/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'enter-tree', 'start-timer', 'focus', 'owner-changed/unowned-open']`
  - after: `['open/pinned/trigger-press/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'start-timer', 'focus', 'owner-changed/unowned-open']`
- `swipe-open`
  - before: `['open/pinned/trigger-press/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/moved']`
  - after: `['open/pinned/trigger-press/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/moved']`
- `program-open/follow`
  - before: `['open/pinned/program/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'enter-tree', 'follow-origin', 'focus', 'owner-changed/moved']`
  - after: `['open/pinned/program/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'follow-origin', 'focus', 'owner-changed/moved']`
- `program-open`
  - before: `['open/pinned/program/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/moved']`
  - after: `['open/pinned/program/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/moved']`
- `owner-open`
  - before: `['open/pinned/program/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/unowned-open']`
  - after: `['open/pinned/program/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/unowned-open']`
- `owner-open/trigger`
  - before: `['open/pinned/program/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/moved']`
  - after: `['open/pinned/program/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/moved']`
- `open-input-initial`
  - before: `['open/pinned/program/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/unowned-open']`
  - after: `['open/pinned/program/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/unowned-open']`
- `open-input-initial/with-parent`
  - before: `['open/pinned/program/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/unowned-open']`
  - after: `['open/pinned/program/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/unowned-open']`
- `parts-settled`
  - before: `['open/pinned/program/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/moved']`
  - after: `['open/pinned/program/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/moved']`
- `parts-settled-entering`
  - before: `['open/pinned/program/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/moved']`
  - after: `['open/pinned/program/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/moved']`
- `parts-settled-entering/instant`
  - before: `['open/pinned/program/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'enter-tree', 'focus', 'owner-changed/moved']`
  - after: `['open/pinned/program/free/none/untracked', 'remember-focus', 'mount-view', 'start-positioning', 'withdraw-owed-focus', 'enter-tree', 'focus', 'owner-changed/moved']`
