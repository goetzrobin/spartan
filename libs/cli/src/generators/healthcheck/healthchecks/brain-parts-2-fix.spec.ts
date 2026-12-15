import { type Tree, updateJson, workspaceRoot, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { healthcheckGenerator } from '../generator';
import { runHealthcheck } from '../utils/runner';
import { brainParts2Healthcheck } from './brain-parts-2';

const FILE = 'libs/my-lib/src/example.component.ts';
const HTML = 'libs/my-lib/src/example.component.html';
const CORE = `import { Component } from '@angular/core';`;
const lines = (...text: string[]) => `${text.join('\n')}\n`;
const component = (imports: string, template: string) =>
	lines(
		`@Component({`,
		`	selector: 'app-example',`,
		`	imports: [${imports}],`,
		`	template: \`${template}\`,`,
		`})`,
		`export class Example {}`,
	);

/** The 2.0 output of the cases below that must compile, against the entry points 2.0 has today. */
const compiled: Record<string, string> = {};

describe('brain part names healthcheck, what --fix writes', () => {
	let tree: Tree;

	const setBrainVersion = (version: string) =>
		updateJson(tree, 'package.json', (json) => ({ ...json, dependencies: { '@spartan-ng/brain': version } }));
	const fixed = async (contents: string, file = FILE) => {
		tree.write(file, contents);
		await healthcheckGenerator(tree, { autoFix: true, skipFormat: true });
		return tree.read(file, 'utf-8');
	};
	const reported = async () =>
		((await runHealthcheck(tree, brainParts2Healthcheck, '@spartan-ng/helm')).issues ?? []).map(
			({ details }) => details,
		);
	/** The code stays as it is, and the place is reported with its step. */
	const expectOnlyReported = async (contents: string, ...places: string[]) => {
		expect(await fixed(contents)).toBe(contents);
		const issues = await reported();
		expect(issues).toHaveLength(places.length);
		places.forEach((place, index) => {
			expect(issues[index]).toContain(place);
			expect(issues[index]).toContain('Fix: `');
		});
	};

	beforeEach(() => {
		vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ version: '2.0.0' }) }));
		tree = createTreeWithEmptyWorkspace();
		writeJson(tree, 'components.json', { componentsPath: 'libs/ui', importAlias: '@spartan-ng/helm' });
		setBrainVersion('^2.0.0');
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	describe('helm content on a brain template (B1)', () => {
		it.each([
			['combobox', 'HlmComboboxImports', 'hlmComboboxContent'],
			['autocomplete', 'HlmAutocompleteImports', 'hlmAutocompleteContent'],
		])('gives the %s the helm popover portal and its import', async (library, imports, content) => {
			const helm = `import { ${imports} } from '@spartan-ng/helm/${library}';`;
			const before = lines(
				CORE,
				`import { BrnPopoverContent } from '@spartan-ng/brain/popover';`,
				helm,
				component(
					`${imports}, BrnPopoverContent`,
					`<hlm-${library}><div *brnPopoverContent ${content}>x</div></hlm-${library}>`,
				),
			);
			const after = lines(
				CORE,
				`import { HlmPopoverImports } from '@spartan-ng/helm/popover';`,
				helm,
				component(
					`${imports}, HlmPopoverImports`,
					`<hlm-${library}><div *hlmPopoverPortal ${content}>x</div></hlm-${library}>`,
				),
			);
			expect(await fixed(before)).toBe(after);
			compiled[library] = after;
		});

		it('keeps the other names of the brain import and adds the helm one after it', async () => {
			const before = lines(
				CORE,
				`import { BrnPopover, BrnPopoverContent } from '@spartan-ng/brain/popover';`,
				`import { HlmPopoverContent } from '@spartan-ng/helm/popover';`,
				component(
					`BrnPopover, BrnPopoverContent, HlmPopoverContent`,
					`<div brnPopover><div hlmPopoverContent *brnPopoverContent="let ctx">x</div></div>`,
				),
			);
			const after = lines(
				CORE,
				`import { BrnPopover } from '@spartan-ng/brain/popover';`,
				`import { HlmPopoverImports } from '@spartan-ng/helm/popover';`,
				`import { HlmPopoverContent } from '@spartan-ng/helm/popover';`,
				component(
					`BrnPopover, HlmPopoverImports, HlmPopoverContent`,
					`<div brnPopover><div hlmPopoverContent *hlmPopoverPortal="let ctx">x</div></div>`,
				),
			);
			expect(await fixed(before)).toBe(after);
			compiled['popover-parts'] = after;
		});

		it('leaves no unused brain import beside a helm dialog', async () => {
			const before = lines(
				CORE,
				`import { BrnDialogContent, BrnDialogImports } from '@spartan-ng/brain/dialog';`,
				`import { HlmDialogImports } from '@spartan-ng/helm/dialog';`,
				component(
					`BrnDialogImports, HlmDialogImports, BrnDialogContent`,
					`<div hlmDialog><hlm-dialog-content *brnDialogContent="let ctx">x</hlm-dialog-content></div>`,
				),
			);
			const after = lines(
				CORE,
				`import { HlmDialogImports } from '@spartan-ng/helm/dialog';`,
				component(
					`HlmDialogImports`,
					`<div hlmDialog><hlm-dialog-content *hlmDialogPortal="let ctx">x</hlm-dialog-content></div>`,
				),
			);
			expect(await fixed(before)).toBe(after);
			compiled['helm-dialog'] = after;
		});

		it('gives a file with a brain and a helm content both portals', async () => {
			const template = (brain: string, helm: string) =>
				`<div brnPopover><p ${brain}>x</p></div><div brnPopover><p hlmPopoverContent ${helm}>x</p></div>`;
			const content = `import { HlmPopoverContent } from '@spartan-ng/helm/popover';`;
			const after = lines(
				CORE,
				`import { BrnPopover, BrnPopoverPopup, BrnPopoverPortal } from '@spartan-ng/brain/popover';`,
				`import { HlmPopoverImports } from '@spartan-ng/helm/popover';`,
				content,
				component(
					`BrnPopover, BrnPopoverPopup, BrnPopoverPortal, HlmPopoverImports, HlmPopoverContent`,
					template('brnPopoverPopup *brnPopoverPortal', '*hlmPopoverPortal'),
				),
			);
			expect(
				await fixed(
					lines(
						CORE,
						`import { BrnPopover, BrnPopoverContent } from '@spartan-ng/brain/popover';`,
						content,
						component(
							`BrnPopover, BrnPopoverContent, HlmPopoverContent`,
							template('*brnPopoverContent', '*brnPopoverContent'),
						),
					),
				),
			).toBe(after);
			compiled['both-popovers'] = after;
		});

		it('reports a helm content whose component gets its parts from another file', async () => {
			const html = `<div *brnPopoverContent hlmComboboxContent>x</div>\n`;
			expect(await fixed(html, HTML)).toBe(html);
			expect(await reported()).toEqual([
				expect.stringContaining(`${HTML}:1 *brnPopoverContent becomes *hlmPopoverPortal`),
			]);
		});

		it('reports a helm content whose brain names are used outside a list', async () => {
			await expectOnlyReported(
				lines(
					CORE,
					`import { BrnPopoverContent, BrnPopoverImports } from '@spartan-ng/brain/popover';`,
					component(`BrnPopoverContent, ...BrnPopoverImports`, `<p hlmPopoverContent *brnPopoverContent>x</p>`),
				),
				`${FILE}:2 BrnPopoverContent`,
				`${FILE}:6 *brnPopoverContent`,
			);
		});

		it('reads the template from the html file of the component', async () => {
			const at = `import { Component } from '@angular/core';`;
			const decorated = (imports: string) =>
				lines(
					`@Component({ selector: 'app-x', imports: [${imports}], templateUrl: './example.component.html' })`,
					`export class X {}`,
				);
			tree.write(HTML, `<hlm-combobox><div *brnPopoverContent hlmComboboxContent>x</div></hlm-combobox>\n`);
			const combobox = `import { HlmComboboxImports } from '@spartan-ng/helm/combobox';`;
			expect(
				await fixed(
					lines(
						at,
						`import { BrnPopoverContent } from '@spartan-ng/brain/popover';`,
						combobox,
						decorated('HlmComboboxImports, BrnPopoverContent'),
					),
				),
			).toBe(
				lines(
					at,
					`import { HlmPopoverImports } from '@spartan-ng/helm/popover';`,
					combobox,
					decorated('HlmComboboxImports, HlmPopoverImports'),
				),
			);
			expect(tree.read(HTML, 'utf-8')).toBe(
				`<hlm-combobox><div *hlmPopoverPortal hlmComboboxContent>x</div></hlm-combobox>\n`,
			);
		});
	});

	it('keeps a brain-only popover on brain (B2)', async () => {
		const file = (content: string) =>
			lines(
				CORE,
				`import { BrnPopoverImports } from '@spartan-ng/brain/popover';`,
				component(
					`BrnPopoverImports`,
					`<div brnPopover><button brnPopoverTrigger>o</button><div ${content}="let ctx">x</div></div>`,
				),
			);
		const after = file('brnPopoverPopup *brnPopoverPortal');
		expect(await fixed(file('*brnPopoverContent'))).toBe(after);
		expect(await reported()).toEqual([]);
		compiled['brain-popover'] = after;
	});

	it('takes another helm directive on the element for brain content (B3)', async () => {
		const file = (content: string) =>
			lines(
				CORE,
				`import { BrnDialogImports } from '@spartan-ng/brain/dialog';`,
				`import { HlmCard } from '@spartan-ng/helm/card';`,
				component(
					`BrnDialogImports, HlmCard`,
					`<div brnDialog><button brnDialogTrigger>o</button><div hlmCard ${content}="let ctx">x</div></div>`,
				),
			);
		const after = file('brnDialogPopup *brnDialogPortal');
		expect(await fixed(file('*brnDialogContent'))).toBe(after);
		compiled['card-dialog'] = after;
	});

	describe('host directives (B4)', () => {
		const directive = (hostDirective: string) =>
			lines(`@Directive({ selector: '[myPart]', hostDirectives: [${hostDirective}] })`, `export class MyPart {}`);
		const NG = `import { Directive } from '@angular/core';`;

		it.each([
			[`an object with inputs`, `{ directive: BrnDialogContent, inputs: ['context: myCtx', 'class: myClass'] }`],
			[`a name`, `BrnDialogContent`],
		])('reports an overlay content given as %s: the portal needs a popup inside it', async (_, hostDirective) => {
			await expectOnlyReported(
				lines(NG, `import { BrnDialogContent } from '@spartan-ng/brain/dialog';`, directive(hostDirective)),
				`${FILE}:3 BrnDialogContent in hostDirectives`,
			);
		});

		it('moves the aliased value input of a tabs content and trigger', async () => {
			const after = lines(
				NG,
				`import { BrnTabsPanel, BrnTabsTrigger } from '@spartan-ng/brain/tabs';`,
				directive(`{ directive: BrnTabsPanel, inputs: ['value: myT'] }`),
				directive(`{ directive: BrnTabsTrigger, inputs: ['value: brnTabsTrigger'] }`).replace(
					/myPart|MyPart/g,
					'$&Trigger',
				),
			);
			expect(
				await fixed(
					lines(
						NG,
						`import { BrnTabsContent, BrnTabsTrigger } from '@spartan-ng/brain/tabs';`,
						directive(`{ directive: BrnTabsContent, inputs: ['brnTabsContent: myT'] }`),
						directive(`{ directive: BrnTabsTrigger, inputs: ['brnTabsTrigger'] }`).replace(
							/myPart|MyPart/g,
							'$&Trigger',
						),
					),
				),
			).toBe(after);
			compiled['host-tabs'] = after;
		});
	});

	describe('names', () => {
		const TABS = `import { BrnTabsContent } from '@spartan-ng/brain/tabs';`;
		const PANEL = `import { BrnTabsPanel } from '@spartan-ng/brain/tabs';`;

		it('before 2.0 renames only the import of the -next entry point, and reports an unclear template (1)', async () => {
			setBrainVersion('^1.0.0');
			const file = (next: string) =>
				lines(
					CORE,
					TABS,
					`import { ${next} as Next } from '@spartan-ng/brain/tabs-next';`,
					component(`BrnTabsContent, Next`, `<div brnTabsContent="a">x</div>`),
				);
			tree.write(FILE, file('BrnTabsContent'));
			await healthcheckGenerator(tree, { autoFix: true, skipFormat: true });
			expect(tree.read(FILE, 'utf-8')).toBe(file('BrnTabsPanel'));
			expect(await reported()).toEqual([expect.stringContaining('brnTabsContent')]);
		});

		it('keeps property names of the user (2)', async () => {
			expect(
				await fixed(
					lines(
						TABS,
						`export const order = { BrnTabsContent: 1 };`,
						`export const parts = { BrnTabsContent };`,
						`order.BrnTabsContent;`,
					),
				),
			).toBe(
				lines(
					PANEL,
					`export const order = { BrnTabsContent: 1 };`,
					`export const parts = { BrnTabsContent: BrnTabsPanel };`,
					`order.BrnTabsContent;`,
				),
			);
		});

		it('reports a local export and leaves it (2)', async () => {
			await expectOnlyReported(lines(TABS, `export { BrnTabsContent };`), `${FILE}:2 BrnTabsContent in an export`);
		});

		it('leaves a file alone that declares the same name itself (2)', async () => {
			await expectOnlyReported(
				lines(
					TABS,
					`export function read(BrnTabsContent: string) { return BrnTabsContent; }`,
					`export const parts = [BrnTabsContent];`,
				),
				`${FILE}:1 BrnTabsContent`,
			);
		});

		it('keeps the old class for a type and a query of an overlay content, and renames the list (3)', async () => {
			const uses = [`const content = viewChild(BrnDialogContent);`, `let read: BrnDialogContent<{ id: string }>;`];
			expect(
				await fixed(
					lines(
						`import { BrnDialogContent } from '@spartan-ng/brain/dialog';`,
						`const parts = [BrnDialogContent];`,
						...uses,
					),
				),
			).toBe(
				lines(
					`import { BrnDialogContent, BrnDialogPopup, BrnDialogPortal } from '@spartan-ng/brain/dialog';`,
					`const parts = [BrnDialogPopup, BrnDialogPortal];`,
					...uses,
				),
			);
			expect(await reported()).toEqual([
				expect.stringContaining(`${FILE}:3 BrnDialogContent as a value`),
				expect.stringContaining(`${FILE}:4 BrnDialogContent as a type`),
			]);
		});

		it('renames a lazy content that is written with an asterisk', async () => {
			expect(await fixed(`<p *brnTabsContentLazy>x</p>\n`, HTML)).toBe(`<p *brnTabsPanelLazy>x</p>\n`);
		});

		it('keeps the type modifier of an import (3)', async () => {
			expect(
				await fixed(
					lines(`import { BrnTabs, type BrnTabsContent } from '@spartan-ng/brain/tabs';`, `let tab: BrnTabsContent;`),
				),
			).toBe(lines(`import { BrnTabs, type BrnTabsPanel } from '@spartan-ng/brain/tabs';`, `let tab: BrnTabsPanel;`));
		});
	});

	describe('reports without a rewrite (4)', () => {
		it.each([
			['a re-export', `export { BrnTabsContent } from '@spartan-ng/brain/tabs';`, 'BrnTabsContent in a re-export'],
			[
				'a namespace import',
				`import * as tabs from '@spartan-ng/brain/tabs';\nconst part = tabs.BrnTabsContent;`,
				'tabs.BrnTabsContent',
			],
			[
				'a dynamic import',
				`const load = () => import('@spartan-ng/brain/tabs').then((m) => m.BrnTabsContent);`,
				'm.BrnTabsContent',
			],
			[
				'a destructured dynamic import',
				`async function load() { const { BrnTabsContent } = await import('@spartan-ng/brain/tabs'); return BrnTabsContent; }`,
				'BrnTabsContent',
			],
			['querySelector', `document.querySelector('[brnTabsContent="a"]');`, '[brnTabsContent'],
			['By.css', `By.css('brn-accordion-content');`, 'brn-accordion-content'],
		])('%s', async (_, code, place) => {
			await expectOnlyReported(lines(code), place);
		});

		it('a style sheet', async () => {
			const css = `[brnCollapsibleContent] { color: red }\nbrn-accordion-content > p { height: var(--brn-accordion-content-height) }\n`;
			expect(await fixed(css, 'libs/my-lib/src/example.component.css')).toBe(css);
			expect(await reported()).toEqual([
				expect.stringContaining('example.component.css:1 [brnCollapsibleContent'),
				expect.stringContaining('example.component.css:2 brn-accordion-content'),
			]);
		});

		it('an ng-template with its reference', async () => {
			await expectOnlyReported(
				lines(`const template = '<ng-template #x="brnDialogContent" brnDialogContent></ng-template>';`),
				'brnDialogContent becomes *brnDialogPortal',
			);
		});

		it('an attribute without quotes', async () => {
			const html = `<div brnTabsContent=a></div>\n`;
			expect(await fixed(html, HTML)).toBe(html);
			expect(await reported()).toEqual([expect.stringContaining(`${HTML}:1 brnTabsContent=a`)]);
		});

		it('an overlay content in the arguments of a call', async () => {
			await expectOnlyReported(
				lines(`import { BrnDialogContent } from '@spartan-ng/brain/dialog';`, `find([BrnDialogContent]);`),
				`${FILE}:2 BrnDialogContent as a value`,
			);
		});

		it('not a generated id or a CSS variable', async () => {
			const code = lines(`const id = 'brn-accordion-content-3';`, `const size = '--brn-accordion-content-height';`);
			expect(await fixed(code)).toBe(code);
			expect(await reported()).toEqual([]);
		});
	});

	it('the outputs above compile with strict templates against the 2.0 entry points', async () => {
		expect(Object.keys(compiled).sort()).toEqual(
			[
				'autocomplete',
				'both-popovers',
				'brain-popover',
				'card-dialog',
				'combobox',
				'helm-dialog',
				'host-tabs',
				'popover-parts',
			].sort(),
		);
		const { performCompilation, readConfiguration } = await import('@angular/compiler-cli');
		const { options } = readConfiguration(join(workspaceRoot, 'apps/app/tsconfig.json'));
		mkdirSync(join(workspaceRoot, 'tmp'), { recursive: true });
		const directory = mkdtempSync(join(workspaceRoot, 'tmp/migration-output-'));
		try {
			const rootNames = Object.entries(compiled).map(([name, contents]) => {
				const file = join(directory, `${name}.ts`);
				const next = contents.replace(/\/(popover|dialog|tabs|card)';/g, (match, library: string) =>
					library === 'card' ? match : `/${library}-next';`,
				);
				writeFileSync(file, next);
				return file;
			});
			const { diagnostics } = performCompilation({
				rootNames,
				options: { ...options, noEmit: true, composite: false, strictTemplates: true },
			});
			expect(diagnostics.map(({ file, messageText }) => `${file?.fileName}: ${JSON.stringify(messageText)}`)).toEqual(
				[],
			);
		} finally {
			rmSync(directory, { recursive: true });
		}
	});
});
