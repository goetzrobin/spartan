# @spartan-ng/brain/resizable-next

Secondary entry point of `@spartan-ng/brain`. It can be used by importing from `@spartan-ng/brain/resizable-next`.

## Shared types

`BrnOrientation` and `BrnTextDirection` are shared by several primitives and come from `@spartan-ng/brain/core`:

```ts
import type { BrnOrientation, BrnTextDirection } from '@spartan-ng/brain/core';
```

Earlier previews of this entry point exported `BrnOrientation` and `BrnReadingDirection` from its model. Import `BrnOrientation` from `@spartan-ng/brain/core` instead, and use `BrnTextDirection` (the same `'ltr' | 'rtl'` union) where you used `BrnReadingDirection`.
