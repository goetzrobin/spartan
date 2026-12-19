# @spartan-ng/brain/core/pure

Secondary entry point of `@spartan-ng/brain`. It can be used by importing from `@spartan-ng/brain/core/pure`.

It holds the code a model may import as a value: plain data and pure functions, with no `@angular/*`, no DOM
types or globals, no clocks and no module state. `@spartan-ng/brain/core` re-exports everything in it.
