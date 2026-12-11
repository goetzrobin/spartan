import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { fenceProblems } from '../../../fence/fence-message.mjs';
import { pageClassName, splitFullId, storyId, titleId } from '../../lib/story-ids.mjs';
import { buildTestPages, explorerManifest, skipWarnings, typeEscapes } from '../../story-to-test-pages.mjs';

const story = (body, extraMeta = '') => `
import { HlmButton } from '@spartan-ng/helm/button';
import { argsToTemplate, defineStories, type Story } from '../src/story';

export default defineStories<HlmButton>({
	title: 'Alert Dialog',
	component: HlmButton,
	imports: [HlmButton],
	${extraMeta}
});
${body}
`;

const tsDirective = (word) => ['@ts', word].join('-');
const eslintDisable = ['eslint', 'disable'].join('-');
const page = (built, name) => built.files.find((file) => file.file.endsWith(`/${name}.page.ts`))?.content;

/** Stands in for the TypeScript checker: the types of the args, by key. */
const argTypes = (types) => () => (_owner, key) => types[key];

describe('story ids', () => {
	it('come from the export name in kebab case', () => {
		assert.equal(storyId('Default'), 'default');
		assert.equal(storyId('NearViewportEdge'), 'near-viewport-edge');
		assert.equal(storyId('DynamicComponentWithDefaultOptions'), 'dynamic-component-with-default-options');
		assert.equal(storyId('WithRTLSupport'), 'with-rtl-support');
		assert.equal(storyId('Size2xl'), 'size-2-xl');
		assert.equal(titleId('Alert Dialog'), 'alert-dialog');
		assert.equal(titleId('Forms/Input OTP'), 'forms-input-otp');
		assert.deepEqual(splitFullId('date-picker--with-min-date'), { title: 'date-picker', story: 'with-min-date' });
		assert.equal(pageClassName('Alert Dialog', 'NearViewportEdge'), 'AlertDialogNearViewportEdgeTestPage');
	});
});

describe('buildTestPages', () => {
	it('turns a plain template story into a page under /test/<title>/<story>', () => {
		const built = buildTestPages(
			'stories/alert-dialog.stories.ts',
			story(`export const Default: Story = { render: () => ({ template: \`<button hlmBtn>Go</button>\` }) };`),
		);
		assert.deepEqual(built.skipped, []);
		assert.deepEqual(
			built.pages.map((p) => [p.id, p.route]),
			[['alert-dialog--default', '/test/alert-dialog/default']],
		);
		const content = page(built, 'default');
		assert.match(content, /selector: 'spartan-test-alert-dialog-default'/);
		assert.match(content, /imports: \[SpartanTestShell, HlmButton\]/);
		assert.match(content, /<spartan-test-shell><button hlmBtn>Go<\/button><\/spartan-test-shell>/);
		assert.match(content, /export default class AlertDialogDefaultTestPage/);
		assert.doesNotMatch(content, /src\/story/);
	});

	it('expands argsToTemplate into bindings and exposes the args as overridable fields', () => {
		const built = buildTestPages(
			'stories/alert-dialog.stories.ts',
			story(
				`export const Sized: Story = {
					args: { size: 'lg', clicked: (event) => console.log(event), hidden: undefined },
					render: ({ ...args }) => ({ props: { ...args, count: 0 }, template: \`<button hlmBtn \${argsToTemplate(args)}>{{ count }}</button>\` }),
				};`,
				`args: { variant: 'outline', size: 'sm' },`,
			),
		);
		const content = page(built, 'sized');
		assert.match(content, /<button hlmBtn \[variant\]="variant" \[size\]="size" \(clicked\)="clicked\(\$event\)">/);
		assert.match(content, /public variant: StoryArgs<HlmButton>\['variant'\] = 'outline';/);
		assert.match(
			content,
			/public size: StoryArgs<HlmButton>\['size'\] = 'lg';/,
			'the story overrides the meta default',
		);
		assert.match(content, /public hidden: StoryArgs<HlmButton>\['hidden'\] \| undefined = undefined;/);
		assert.match(content, /protected readonly count = 0;/);
		assert.match(content, /import type \{ StoryArgs \} from '[./]+\/app\/shared\/test\/story-args';/);
		assert.match(
			content,
			/applyTestArgs<AlertDialogSizedTestPage>\(this, \{\s+variant: textArg,\s+size: textArg,\s+\}\);/,
			'only args with a text form can be set from the URL: not the handler, nor the arg with no type',
		);
		assert.deepEqual(built.pages[0].args, ['variant', 'size']);
		assert.deepEqual(typeEscapes('sized.page.ts', content), []);
	});

	it('reads each arg from the URL with a parser for the type of its input', () => {
		const built = buildTestPages(
			'stories/alert-dialog.stories.ts',
			story(
				`export const Typed: Story<HlmButton> = {
					args: { variant: 'outline', size: 'sm', count: 2, label: null, icon: undefined, when: new Date(0) },
					render: (args) => ({ props: args, template: \`<button hlmBtn \${argsToTemplate(args)}></button>\` }),
				};`,
			),
			{},
			{
				argTypes: argTypes({
					variant: { kind: 'enum', values: ['default', 'outline'], optional: false, nullable: false },
					size: { kind: 'enum', values: ['sm', 'lg'], optional: true, nullable: false },
					count: { kind: 'number', optional: false, nullable: false },
					label: { kind: 'text', optional: false, nullable: true },
					icon: { kind: 'text', optional: false, nullable: false },
					when: null,
				}),
			},
		);
		const content = page(built, 'typed');
		assert.match(content, /public when: StoryArgs<HlmButton>\['when'\] = new Date\(0\);/);
		assert.match(
			content,
			/\{\s+variant: oneOf\('default', 'outline'\),\s+size: optional\(oneOf\('sm', 'lg'\)\),\s+count: numberArg,\s+label: nullable\(textArg\),\s+icon: optional\(textArg\),\s+\}/,
			'an arg whose default is undefined takes !undefined',
		);
		assert.match(
			content,
			/import \{ applyTestArgs, nullable, numberArg, oneOf, optional, textArg \} from '[./]+\/app\/shared\/test\/test-args';/,
		);
		assert.deepEqual(built.pages[0].args, ['variant', 'size', 'count', 'label', 'icon']);
	});

	it('types the args of an untyped story by their defaults, and keeps props readonly unless reassigned', () => {
		const built = buildTestPages(
			'stories/plain.stories.ts',
			`import { defineStories, type Story } from '../src/story';
			export default defineStories({ title: 'Plain', args: { open: false } });
			export const Default: Story = {
				render: (args) => ({
					props: { ...args, side: 'left', count: 0, value: '' },
					template: '<b (click)="count = count + 1" [(ngModel)]="value">{{ side }}</b>',
				}),
			};`,
		);
		const content = page(built, 'default');
		assert.match(content, /public open = false;/);
		assert.match(content, /protected readonly side = 'left';/);
		assert.match(content, /protected count = 0;/);
		assert.match(content, /protected value = '';/);
		assert.doesNotMatch(content, /StoryArgs/);
		assert.deepEqual(typeEscapes('default.page.ts', content), []);
	});

	it('finds the ways a page could skip type checking', () => {
		const escapes = typeEscapes(
			'x.page.ts',
			[
				'const a: any = 1;',
				'const b = c as unknown as string;',
				'const d = e as unknown;',
				`// ${tsDirective('ignore')}`,
				`// ${tsDirective('expect-error')}`,
				"const f = 'any word in a string is fine';",
				`// ${tsDirective('nocheck')}`,
				`// ${eslintDisable} @typescript-eslint/no-explicit-any`,
				`// ${eslintDisable} @typescript-eslint/no-unused-vars`,
			].join('\n'),
		);
		assert.deepEqual(escapes, [
			'x.page.ts:1: `any`',
			'x.page.ts:2: `as unknown as`',
			`x.page.ts:4: \`${tsDirective('ignore')}\``,
			`x.page.ts:5: \`${tsDirective('expect-error')}\``,
			`x.page.ts:7: \`${tsDirective('nocheck')}\``,
			`x.page.ts:8: \`${eslintDisable} @typescript-eslint/no-explicit-any\``,
		]);
	});

	it('honours include and exclude in argsToTemplate', () => {
		const built = buildTestPages(
			'stories/alert-dialog.stories.ts',
			story(
				`export const A: Story = { render: (args) => ({ props: args, template: \`<b \${argsToTemplate(args, { exclude: ['size'] })}></b>\` }) };
				 export const B: Story = { render: (args) => ({ props: args, template: \`<b \${argsToTemplate(args, { include: ['size'] })}></b>\` }) };`,
				`args: { variant: 'outline', size: 'sm' },`,
			),
		);
		assert.match(page(built, 'a'), /<b \[variant\]="variant"><\/b>/);
		assert.match(page(built, 'b'), /<b \[size\]="size"><\/b>/);
	});

	it('moves helper components into a shared cases file and imports them where used', () => {
		const built = buildTestPages(
			'stories/alert-dialog.stories.ts',
			story(
				`@Component({ selector: 'my-case', template: 'x' })
				class MyCase {}
				const LABEL = 'hello';
				export const WithHelper: Story = {
					imports: [MyCase],
					render: () => ({ props: { label: LABEL }, template: '<my-case />' }),
				};`,
			),
		);
		const cases = built.files.find((file) => file.file.endsWith('alert-dialog.cases.ts')).content;
		assert.match(cases, /@Component\(\{ selector: 'my-case', template: 'x' \}\)\s+export class MyCase \{\}/);
		assert.match(cases, /export const LABEL = 'hello';/);
		const content = page(built, 'with-helper');
		assert.match(content, /import \{ LABEL, MyCase \} from '.\/alert-dialog.cases';/);
		assert.match(content, /imports: \[SpartanTestShell, HlmButton, MyCase\]/);
	});

	it('adds the imports and providers of the story to those of the file', () => {
		const built = buildTestPages(
			'stories/alert-dialog.stories.ts',
			story(
				`@Component({ selector: 'my-case', template: 'x' })
				class MyCase {}
				export const Inline: Story = {
					imports: [MyCase],
					providers: [provideThing()],
					render: () => ({ template: '<my-case />' }),
				};`,
			),
		);
		assert.deepEqual(built.skipped, []);
		assert.match(page(built, 'inline'), /imports: \[SpartanTestShell, HlmButton, MyCase\]/);
		assert.match(page(built, 'inline'), /providers: \[provideThing\(\)\]/);
	});

	it('builds props in the constructor when the story computes them from local values or the args', () => {
		const built = buildTestPages(
			'stories/alert-dialog.stories.ts',
			story(
				`export const Local: Story = {
					render: () => {
						const form = new FormGroup({ email: new FormControl('') });
						return { props: { form }, template: '<b></b>' };
					},
				};
				export const FromArgs: Story = {
					args: { value: 'apple' },
					render: (args) => ({ props: { ...args, group: new FormGroup({ fruit: new FormControl(args.value) }) }, template: '<b></b>' }),
				};`,
			),
		);
		assert.deepEqual(built.skipped, []);
		const local = page(built, 'local');
		assert.match(local, /private readonly _props = this\._render\(\);\s+protected readonly form = this\._props\.form;/);
		assert.match(
			local,
			/private _render\(\) \{\s+const form = new FormGroup\(\{ email: new FormControl\(''\) \}\);\s+return \{ form \};\s+\}/,
		);
		const fromArgs = page(built, 'from-args');
		assert.match(
			fromArgs,
			/public value: StoryArgs<HlmButton>\['value'\] = 'apple';\s+private readonly _props = this\._render\(this\);/,
		);
		assert.match(
			fromArgs,
			/private _render\(args: AlertDialogFromArgsTestPage\) \{\s+applyTestArgs<AlertDialogFromArgsTestPage>\(args, \{\s+value: textArg,\s+\}\);\s+return \{ group: new FormGroup/,
			'the render function gets the page as its args, after the URL has set them',
		);
		for (const content of [local, fromArgs]) assert.deepEqual(typeEscapes('page.ts', content), []);
	});

	it('handles args taken by name in the render parameters', () => {
		const built = buildTestPages(
			'stories/alert-dialog.stories.ts',
			story(
				`export const Named: Story = {
					render: ({ disabled, ...args }) => ({
						props: { disabled, ...args, isDisabled: disabled },
						template: \`<button hlmBtn \${argsToTemplate(args)} [disabled]="isDisabled">x</button>\`,
					}),
				};`,
				`args: { variant: 'outline', disabled: true },`,
			),
		);
		assert.deepEqual(built.skipped, []);
		const content = page(built, 'named');
		assert.match(
			content,
			/<button hlmBtn \[variant\]="variant" \[disabled\]="isDisabled">/,
			'the named arg is left out of the spread',
		);
		assert.match(content, /public disabled: StoryArgs<HlmButton>\['disabled'\] = true;/);
		assert.match(
			content,
			/private _render\(page: AlertDialogNamedTestPage\) \{\s+applyTestArgs<AlertDialogNamedTestPage>\(page, \{\s+variant: textArg,\s+disabled: booleanArg,\s+\}\);\s+const \{ disabled \} = page;\s+return \{ isDisabled: disabled \};/,
		);
		assert.deepEqual(typeEscapes('named.page.ts', content), []);
	});

	it('declares an arg the story reads but never sets, so a test can still set it', () => {
		const built = buildTestPages(
			'stories/alert-dialog.stories.ts',
			story(
				`export const Reads: Story = {
					render: (args) => ({ props: { ...args, control: new FormControl(args.initialValue) }, template: '<b></b>' }),
				};`,
			),
			{},
			{ argTypes: argTypes({ initialValue: { kind: 'text', optional: false, nullable: false } }) },
		);
		assert.match(
			page(built, 'reads'),
			/public initialValue: StoryArgs<HlmButton>\['initialValue'\] \| undefined = undefined;/,
		);
		assert.match(
			page(built, 'reads'),
			/applyTestArgs<AlertDialogReadsTestPage>\(args, \{\s+initialValue: optional\(textArg\),/,
		);
	});

	it('uses the render on the meta for stories without their own', () => {
		const built = buildTestPages(
			'stories/alert-dialog.stories.ts',
			story(
				`export const Default: Story = { args: { size: 'lg' } };
				 export const Own: Story = { render: () => ({ template: '<i></i>' }) };`,
				`args: { size: 'sm' }, render: (args) => ({ props: args, template: \`<button hlmBtn \${argsToTemplate(args)}>x</button>\` }),`,
			),
		);
		assert.deepEqual(built.skipped, []);
		assert.match(page(built, 'default'), /<button hlmBtn \[size\]="size">x<\/button>/);
		assert.match(page(built, 'default'), /public size: StoryArgs<HlmButton>\['size'\] = 'lg';/);
		assert.match(page(built, 'own'), /<i><\/i>/);
	});

	it('writes out markup a template builds with code that gives the same text every time', () => {
		const built = buildTestPages(
			'stories/alert-dialog.stories.ts',
			story(
				"export const Repeated: Story = { render: () => ({ template: `<ul>${Array.from({ length: 3 }, (_, i) => `<li>${i + 1}</li>`).join('')}</ul>` }) };",
			),
		);
		assert.deepEqual(built.skipped, []);
		assert.match(page(built, 'repeated'), /<ul>\s*<li>1<\/li>\s*<li>2<\/li>\s*<li>3<\/li>\s*<\/ul>/);
	});

	it('works out markup built from constants and functions of the story file', () => {
		const built = buildTestPages(
			'stories/alert-dialog.stories.ts',
			story(
				"const open = `<ul class=\"x\">`; function item(text: string, last = false) { const mark = last ? ' data-last' : ''; return `<li${mark}>${text}</li>`; } export const S: Story = { render: () => ({ template: `${open}${item('a')}${item('b', true)}</ul>` }) };",
			),
		);
		assert.deepEqual(built.skipped, []);
		assert.match(page(built, 's'), /<ul class="x">\s*<li>a<\/li>\s*<li data-last>b<\/li>\s*<\/ul>/);
	});

	it('works out an imported string constant only when the caller can look it up', () => {
		const source = story(
			'export const S: Story = { render: () => ({ template: `<b class="${cls}">x</b>` }) };',
		).replace(/^/, "import { cls } from '@lib/styles';\n");
		assert.equal(buildTestPages('stories/alert-dialog.stories.ts', source).pages.length, 0);
		const calls = [];
		const built = buildTestPages(
			'stories/alert-dialog.stories.ts',
			source,
			{},
			{
				resolveConstant: (name, module) => (calls.push([name, module]), 'bold'),
			},
		);
		assert.deepEqual(calls, [['cls', '@lib/styles']]);
		assert.match(page(built, 's'), /<b class="bold">x<\/b>/);
	});

	it('does not work out markup that leans on anything that can change', () => {
		for (const prelude of [
			'let n = 1; const f = () => String(n);',
			'const f = () => String(Math.random());',
			'const f = () => String(Date.now());',
			'const f = () => g(); const g = () => f2();',
			'class C {} const f = () => String(new C());',
		]) {
			const built = buildTestPages(
				'stories/alert-dialog.stories.ts',
				story(prelude + ' export const S: Story = { render: () => ({ template: `<b>${f()}</b>` }) };'),
			);
			assert.equal(built.pages.length, 0, prelude);
		}
	});

	it('does not work out markup that depends on anything outside the expression', () => {
		for (const expression of ['Math.random()', 'items.map((i) => i).join("")', 'new Date().toString()']) {
			const built = buildTestPages(
				'stories/alert-dialog.stories.ts',
				story(
					'const items = ["a"]; export const S: Story = { render: () => ({ template: `<b>${' +
						expression +
						'}</b>` }) };',
				),
			);
			assert.equal(built.pages.length, 0, expression);
		}
	});

	it('leaves out stories named in the skip list and records the reason', () => {
		const built = buildTestPages(
			'stories/alert-dialog.stories.ts',
			story(`export const Stale: Story = { render: () => ({ template: '<b></b>' }) };`),
			{ Stale: 'binds to an input that no longer exists' },
		);
		assert.equal(built.pages.length, 0);
		assert.match(built.skipped[0].reasons.join(), /story-skip\.json: binds to an input/);
	});

	it('puts routeProviders on the route', () => {
		const built = buildTestPages(
			'stories/alert-dialog.stories.ts',
			story(
				`export const Configured: Story = {
					routeProviders: [provideThing()],
					render: () => ({ template: '<b></b>' }),
				};`,
			),
		);
		assert.match(page(built, 'configured'), /providers: \[provideThing\(\)\],\n\};/);
	});

	it('escapes backticks and interpolation markers that would break the generated template', () => {
		const built = buildTestPages(
			'stories/alert-dialog.stories.ts',
			story(`export const Tricky: Story = { render: () => ({ template: '<code>\`a\` \${b}</code>' }) };`),
		);
		assert.match(page(built, 'tricky'), /<code>\\`a\\` \\\$\{b\}<\/code>/);
	});

	for (const [name, source, reason] of [
		[
			'a template that interpolates anything else',
			`export const S: Story = { render: () => ({ template: \`<b>\${1 + 1}</b>\` }) };`,
			/only argsToTemplate/,
		],
		['a story without render', `export const S: Story = { args: { a: 1 } };`, /no render function/],
		[
			'a play function',
			`export const S: Story = { play: async () => {}, render: () => ({ template: '' }) };`,
			/story key `play` is not supported/,
		],
		[
			'Storybook decorators',
			`export const S: Story = { decorators: [moduleMetadata({ imports: [A] })], render: () => ({ template: '' }) };`,
			/story key `decorators` is not supported/,
		],
		[
			'moduleMetadata returned from render',
			`export const S: Story = { render: () => ({ moduleMetadata: { imports: [A] }, template: '' }) };`,
			/only props and template/,
		],
		[
			'imports that are not a plain array',
			`const list = []; export const S: Story = { imports: [...list], render: () => ({ template: '' }) };`,
			/imports is not a plain array/,
		],
		[
			'a render with logic',
			`export const S: Story = { render: () => { if (Math.random()) return { template: 'a' }; return { template: '' }; } };`,
			/does not end in a single return/,
		],
		[
			'renamed destructured render parameters',
			`export const S: Story = { render: ({ size: s }) => ({ template: '' }) };`,
			/renames or defaults/,
		],
		[
			'spread in args',
			`const base = {}; export const S: Story = { args: { ...base }, render: () => ({ template: '' }) };`,
			/not `key: value`/,
		],
	]) {
		it(`skips ${name} and says why, instead of guessing`, () => {
			const built = buildTestPages('stories/alert-dialog.stories.ts', story(source));
			assert.equal(built.pages.length, 0);
			assert.equal(built.skipped.length, 1);
			assert.match(built.skipped[0].reasons.join('; '), reason);
			const warnings = skipWarnings('stories/alert-dialog.stories.ts', built);
			assert.equal(warnings.length, 1);
			assert.deepEqual(fenceProblems(warnings[0]), [], warnings[0]);
		});
	}

	it('warns about a skipped story only when the skip list does not name it', () => {
		const source = story(`export const Stale: Story = { render: () => ({ template: '<b></b>' }) };`);
		const listed = { Stale: 'binds to an input that no longer exists' };
		assert.deepEqual(
			skipWarnings('stories/alert-dialog.stories.ts', buildTestPages('stories/a.stories.ts', source, listed), listed),
			[],
		);
		const file = buildTestPages('x.stories.ts', `export const A = { render: () => ({ template: '' }) };`);
		const [warning] = skipWarnings('x.stories.ts', file);
		assert.match(warning, /x\.stories\.ts: the whole file gets no test page/);
		assert.deepEqual(fenceProblems(warning), [], warning);
	});

	it('skips the whole file when it has no defineStories default export or uses relative imports', () => {
		assert.match(
			buildTestPages('x.stories.ts', `export const A = { render: () => ({ template: '' }) };`).fileReasons.join(),
			/defineStories/,
		);
		assert.match(
			buildTestPages(
				'x.stories.ts',
				`const meta = { title: 'X' }; export default meta; export const A = { render: () => ({ template: '' }) };`,
			).fileReasons.join(),
			/default export is not `defineStories/,
		);
		const relative = story(`export const A: Story = { render: () => ({ template: '' }) };`).replace(
			`import { HlmButton }`,
			`import { helper } from './helper';\nimport { HlmButton }`,
		);
		assert.match(buildTestPages('x.stories.ts', relative).fileReasons.join(), /relative import/);
	});

	it('gives the same output for the same input', () => {
		const source = story(`export const Default: Story = { render: () => ({ template: '<b></b>' }) };`);
		assert.deepEqual(buildTestPages('a.stories.ts', source), buildTestPages('a.stories.ts', source));
	});
});

describe('explorerManifest', () => {
	it('lists a -next primitive under its plain name, its 1.x library apart, and keeps the details apart', () => {
		const next = buildTestPages(
			'stories/popover-next.stories.ts',
			story(
				`/** Opens on press. */
				export const Default: Story = {
					notes: { try: 'Press Open.', expect: 'It opens.' },
					args: { side: 'top' },
					render: ({ ...args }) => ({ props: args, template: \`<button hlmBtn \${argsToTemplate(args)}>Go</button>\` }),
				};
				export const Another: Story = { render: () => ({ template: \`<button hlmBtn>Go</button>\` }) };`,
			).replace("title: 'Alert Dialog'", "title: 'Popover Next'"),
		);
		const other = buildTestPages(
			'stories/alert-dialog.stories.ts',
			story(`export const Default: Story = { render: () => ({ template: \`<button hlmBtn>Go</button>\` }) };`),
		);
		const legacy = buildTestPages(
			'stories/popover.stories.ts',
			story(`export const Default: Story = { render: () => ({ template: \`<button hlmBtn>Go</button>\` }) };`).replace(
				"title: 'Alert Dialog'",
				"title: 'Popover'",
			),
		);
		const { manifest, details } = explorerManifest([...legacy.pages, ...other.pages, ...next.pages], {
			inventories: { popover: { specs: ['apps/ui-e2e/src/popover-next'] } },
			docs: (name) => (name === 'popover' ? '/components/popover' : null),
		});

		assert.deepEqual(
			manifest.components.map((component) => [
				component.id,
				component.title,
				component.group,
				component.docs,
				component.parity,
			]),
			[
				['alert-dialog', 'Alert Dialog', 'other', null, null],
				['popover-next', 'Popover', 'next', '/components/popover', 'popover'],
				['popover', 'Popover 1.x', 'legacy', '/components/popover', null],
			],
			'the -next and the other components sort by name; the 1.x libraries with a -next come last',
		);
		const [first, second] = manifest.components[1].stories;
		assert.deepEqual([first.id, second.id], ['default', 'another'], 'stories keep the order of the file');
		assert.deepEqual(first, { id: 'default', name: 'Default', args: ['side'] });
		assert.deepEqual(second, { id: 'another', name: 'Another', args: [] });
		assert.deepEqual(details, {
			'popover-next/default': {
				description: 'Opens on press.',
				notes: { try: 'Press Open.', expect: 'It opens.' },
				args: [{ key: 'side', value: "'top'" }],
			},
		});
	});
});
