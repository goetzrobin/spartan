# ui-stories

One story file per component in `stories/`. Each story becomes a test page in the docs app, and the
Playwright tests in `apps/ui-e2e` run against those pages. See `tools/verify/README.md` for the whole
loop.

Nothing runs these files. `tools/verify/story-to-test-pages.mjs` reads them and writes the pages into
`apps/app/src/test-pages/pages/test/`. So every file has the same rigid shape, and the lint rule
`@nx/workspace-story-format` (`tools/eslint-rules/rules/story-format.ts`) enforces it.

## The format

```ts
// stories/badge.stories.ts
import { HlmBadge } from '@spartan-ng/helm/badge';
import { argsToTemplate, defineStories, type Story } from '../src/story';

export default defineStories<HlmBadge>({
	title: 'Badge',
	component: HlmBadge,
	imports: [HlmBadge],
	render: (args) => ({
		props: args,
		template: `<span hlmBadge ${argsToTemplate(args)}>I am a badge</span>`,
	}),
});

export const Destructive: Story<HlmBadge> = {
	args: { variant: 'destructive' },
};
```

- **One default export**, `export default defineStories({ ... })` with an object literal. Its parts
  apply to every story in the file.
- **The title gives the id.** `'Code Block'` is `code-block`: the file is `code-block.stories.ts`,
  the pages live under `/test/code-block/`, and the tests under `apps/ui-e2e/src/code-block/`.
- **One named export per story**, `export const Name: Story<T> = { ... }`. The name is PascalCase
  and gives the story's id: `Destructive` is `/test/badge/destructive`. There is no `name` key.
- **Allowed keys.** In the default export: `title`, `component`, `args`, `imports`, `providers`,
  `routeProviders`, `render`. In a story: `args`, `imports`, `providers`, `routeProviders`, `render`.
- **`render`** is an inline function that returns `{ props?, template }`. The template is a string
  or a template literal. It can interpolate `argsToTemplate(args)` and constants the tool can work
  out (see `tools/verify/README.md`). A story without its own `render` uses the one in the default
  export.
- **`imports` and `providers`** go on the test page component, **`routeProviders`** on its route
  (for providers a component cannot take, such as environment providers).
- **`args`** become fields of the test page. A test can override them in the address bar with
  `?args=disabled:true;value:apple`.
- **Helpers** (components, constants, functions) stay in the file without `export`. The tool moves
  the ones the stories use into a shared `<id>.cases.ts` next to the pages.

`Story<T>` and `defineStories<T>` take the component, and type the args as its inputs (signal
inputs as plain values, outputs as handlers). A plain object type works too:
`Story<{ defaultValue: City }>`.

## Commands

```sh
nx g ./libs/tools:helm-story <entrypoint> --componentName=<HlmComponent>   # new story file
node tools/verify/story-to-test-pages.mjs <id>                            # write its test pages
pnpm nx lint ui-stories                                                   # type check and lint
```
