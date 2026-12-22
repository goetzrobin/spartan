# Sequences of events for the form control model

Plays out what a listener, a touched handler, an asker and the outputs do during a change, on two versions of the
pure model, and compares the value of the control with the value the form holds. Written by the reviewer of
c0cb5350a (`../helper30-engine-reviews/joint-form-control-review-c0cb5350a.txt`), plain node, no Angular. The queue
rule of `brnProgram` is copied by hand in `sim.mjs`, so change it there if the rule changes.

1. Copy the files to an empty folder outside the repository and drop the `.txt` ending.
2. `node build.mjs <new checkout> <old checkout>`; both need `node_modules`.
3. One sequence: `node one.mjs '<plan>'`.
4. Sets, a few seconds each: `node enum.mjs single`, `node enum.mjs pairs`, `node small.mjs`.
5. Random ones: `node enum.mjs fuzz <count> <seed> inputs` (value inputs too) or `... governed`, `node strict.mjs`
   (two million, the new version only).

`enum.mjs` prints what main gets wrong, what the new version gets wrong (`NEW`), and what only the new version gets
wrong (`REG`), each with its shortest example. `small.mjs` prints only the new version's, as `both` or `REG`.

The two regressions of c0cb5350a against main 72256a342:

- `{"plan":{"listener":["blur"],"touched":["p:d"],"valueChange":["dis"]}}`: must refuse `d`.
- `{"owner":["input","form"],"plan":{"listener":["w:x","blur"],"touched":["in:b"]}}`: must end at `b`.

Actions: `w:` the form writes, `in:` the value input changes, `p:` a change is proposed, `dis`, `en`, `ro`, `rw`,
`blur`, `throw`, `destroy`.
