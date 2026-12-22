# Sequences of events for the form control model

Plays out what a listener, a touched handler, an asker and the outputs do during a change, on two versions of the
pure model, and compares the value of the control with the value the form holds. Written by the reviewer of
c0cb5350a (its report is on `claude/helper30-engine`), plain node, no Angular. The queue
rule of `brnProgram` is copied by hand in `sim.mjs`, so change it there if the rule changes.

1. Copy the files to an empty folder outside the repository and drop the `.txt` ending.
2. `node build.mjs <new checkout> <old checkout>`; both need `node_modules`.
3. One sequence: `node one.mjs '<plan>'`.
   Steps 3 to 5 need a new checkout whose model knows the event `change-reported`, as c0cb5350a does. With any other
   one use `RULE=1`, see below.
4. Sets, up to half a minute each: `node enum.mjs single`, `node enum.mjs pairs`, `node small.mjs`.
5. Random ones: `node enum.mjs fuzz <count> <seed> inputs` (value inputs too) or `... governed`, `node strict.mjs`
   (two million, the new version only).

`enum.mjs` prints what main gets wrong, what the new version gets wrong (`NEW`), and what only the new version gets
wrong (`REG`), each with its shortest example. `small.mjs` prints only the new version's, as `both` or `REG`.

The two regressions of c0cb5350a against main 72256a342:

- `{"plan":{"listener":["blur"],"touched":["p:d"],"valueChange":["dis"]}}`: must refuse `d`.
- `{"owner":["input","form"],"plan":{"listener":["w:x","blur"],"touched":["in:b"]}}`: must end at `b`.

Actions: `w:` the form writes, `in:` the value input changes, `p:` a change is proposed, `set:` the program sets it, `dis`,
`en`, `fdis` (the field disables), `ro`, `rw`, `cancel`, `blur`, `throw`, `destroy`.

## The queue rule alone

`RULE=1 node enum.mjs ...` plays main's model and runner on both sides and changes only the queue rule of
`brnProgram`: an error stops the rest of its own command list, and the events that wait are stepped. `DIFFERENT`
counts the sequences that end differently, `WHY` looks for each extra fault in the same sequence without a throw,
`UNEXPLAINED` counts the sequences where main does not have it there,
`GAINED` counts every sequence with a kind of fault that main does not have, whatever else it loses.

Run on 22 Dec 2026 against main e67a57d2d, 2,040,696 sequences (single, pairs, fuzz 400000 with the seeds 7
`inputs`, 11 `governed` and 23):

- No sequence without a throw ends differently.
- With a throw 170,058 have fewer kinds of fault than on main, 75,413 as many, 4,802 more.
- 33,874 have a kind of fault that main does not have there: the 4,802, and 29,072 that also lose another kind. In
  5,457 of the 29,072 main does not have it without the throw either. The shortest of them all:
  `{"eq":"announced","plan":{"details":["dis"],"gDisabled":["throw"]}}`. The form disables the control while a change
  is announced, and a relay throws. Main stays in `announcing` for good and never answers the asker. With the new rule
  the change is finished, so a disabled control writes `b` to the form. Main does that too when nothing throws.
- Of the 4,802, main has the extra faults in 2,725 also when the throw is left out.
- In 1,492 of the other 2,077 the throw had cut a command list short, on main too. There main then lost the next
  event, which can hide the cut list: `{"first":["p:b","p:a","en"],"plan":{"asker":["dis","throw"]}}` ends without
  a fault on main only because main loses the news that the form disabled the control and accepts the next change.
- In the last 585 main cut nothing. It only lost the events that waited; with the new rule they are stepped, and in
  the one that was traced a second throw then does the harm. Five were traced in all, the others only counted.

The cut lists themselves need an answer in the model (the outcome `failed`), which is a change of its own.
