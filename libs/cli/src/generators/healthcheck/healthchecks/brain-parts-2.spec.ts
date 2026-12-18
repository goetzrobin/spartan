import { type Tree, updateJson, workspaceRoot, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { healthcheckGenerator } from '../generator';
import { HealthcheckStatus } from '../healthchecks';
import popoverMap from '../migrations/popover-1x.json';
import { runHealthcheck } from '../utils/runner';
import { applyBrainParts, BRAIN_PART_ROWS, BRAIN_PARTS, brainParts2Healthcheck, findBrainParts } from './brain-parts-2';

const ALL = [...new Set(BRAIN_PARTS.map((part) => part.library))];
const FILE = 'libs/my-lib/src/example.component.ts';
const TEMPLATE = 'libs/my-lib/src/example.component.html';
const EXAMPLES = ['accordion', 'collapsible', 'dialog', 'hover-card', 'popover', 'sheet', 'tabs'];

const migrated = (text: string, typescript = false) => applyBrainParts(text, findBrainParts(text, ALL, typescript));
const examplePath = (component: string, which: 'before' | 'after') =>
	join(workspaceRoot, `apps/app/src/migration-examples/${component}/brain-parts.${which}.ts`);
const example = (component: string, which: 'before' | 'after') => readFileSync(examplePath(component, which), 'utf-8');
/** The health check leaves the order of the names and the entry points to the import checks and the linter. */
const comparable = (text: string) =>
	text
		.replace(/(@spartan-ng\/brain\/[\w-]+?)-next'/g, "$1'")
		.replace(/(import \{|imports: \[)([^}\]]*)([}\]])/g, (_, open: string, names: string, close: string) =>
			[
				open,
				names
					.split(',')
					.map((name) => name.trim())
					.filter(Boolean)
					.sort()
					.join(', '),
				close,
			].join(' '),
		);

describe('brain part names healthcheck', () => {
	let tree: Tree;

	const setBrainVersion = (version: string) =>
		updateJson(tree, 'package.json', (json) => ({ ...json, dependencies: { '@spartan-ng/brain': version } }));
	const run = () => runHealthcheck(tree, brainParts2Healthcheck, '@spartan-ng/helm');
	const fix = () => {
		if (!('fix' in brainParts2Healthcheck)) throw new Error('The health check has no fix.');
		return brainParts2Healthcheck.fix(tree, { angularCli: false, importAlias: '@spartan-ng/helm' });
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

	it.each(EXAMPLES)('--fix migrates the 1.x %s example to the 2.0 one, which compiles', async (component) => {
		tree.write(FILE, example(component, 'before'));
		expect((await run()).status).toBe(HealthcheckStatus.Failure);
		await healthcheckGenerator(tree, { autoFix: true, skipFormat: true });
		expect(comparable(tree.read(FILE, 'utf-8') ?? '')).toBe(comparable(example(component, 'after')));
		expect((await run()).status).toBe(HealthcheckStatus.Success);
	});

	it('the 2.0 examples compile with strict templates, and use every part they import', async () => {
		const { performCompilation, readConfiguration } = await import('@angular/compiler-cli');
		const { options } = readConfiguration(join(workspaceRoot, 'apps/app/tsconfig.json'));
		const { diagnostics } = performCompilation({
			rootNames: EXAMPLES.map((component) => examplePath(component, 'after')),
			options: {
				...options,
				noEmit: true,
				composite: false,
				strictTemplates: true,
			},
		});
		expect(diagnostics.map(({ messageText }) => messageText)).toEqual([]);
	});

	it('rewrites the class of the popover symbol row, which the popover check leaves to it', () => {
		const row = popoverMap.rows.find(({ id }) => id === 'sym-content');
		const code = (name?: string) => `import { ${name} } from '@spartan-ng/brain/popover';\n`;
		expect(migrated(code(row?.from), true)).toBe(code(`${row?.to}, BrnPopoverPortal`));
	});

	it.each(Object.entries(BRAIN_PART_ROWS))('has a script row in the map of %s', (_, { map, row }) => {
		expect(map.rows.find(({ id }) => id === row)?.by).toBe('script');
	});

	it.each([
		['Popover', 'Popover'],
		['Dialog', 'Dialog'],
		['AlertDialog', 'AlertDialog'],
		['Sheet', 'Sheet'],
		['HoverCard', 'HoverCard'],
	])('splits *brn%sContent into the portal and the popup', (name) => {
		expect(migrated(`<div *brn${name}Content="let ctx" class="p-4"></div>`)).toBe(
			`<div brn${name}Popup *brn${name}Portal="let ctx" class="p-4"></div>`,
		);
	});

	it.each([
		['<div brnDialogContent *brnDialogPortal></div>', '<div brnDialogPopup *brnDialogPortal></div>'],
		[
			'<div #c="brnTabsContent" brnTabsContent value="a"></div>',
			'<div #c="brnTabsPanel" brnTabsPanel value="a"></div>',
		],
		['<div [brnTabsContent]="tab"></div>', '<div brnTabsPanel [value]="tab"></div>'],
		['<button brnTabsTrigger="a"></button>', '<button brnTabsTrigger value="a"></button>'],
		['<button [hlmTabsTrigger]="tab"></button>', '<button hlmTabsTrigger [value]="tab"></button>'],
		['<div hlmTabsContent="a"></div>', '<div hlmTabsContent value="a"></div>'],
		['<brn-accordion-content>x</brn-accordion-content>', '<brn-accordion-panel>x</brn-accordion-panel>'],
		['<brn-collapsible-content />', '<brn-collapsible-panel />'],
	])('rewrites %s', (before, after) => {
		expect(migrated(before)).toBe(after);
	});

	it.each([
		['helm content on its helm portal', '<hlm-dialog-content *hlmDialogPortal="let ctx"></hlm-dialog-content>'],
		['the paginated tabs list', '<div brnTabsPaginatedContent></div>'],
		['the navigation menu content', '<div brnNavigationMenuContent></div>'],
		['a popover viewport content', '<div brnPopoverViewportContent></div>'],
		['2.0 parts', '<div brnDialogPopup *brnDialogPortal></div><button brnTabsTrigger value="a"></button>'],
	])('leaves %s alone', (_, template) => {
		expect(findBrainParts(template, ALL, false)).toEqual([]);
	});

	it.each([
		['an ng-template', '<ng-template brnDialogContent let-ctx><p>Hi</p></ng-template>'],
		['a class in the microsyntax', '<div *brnDialogContent="let ctx; class: \'p-4\'"></div>'],
	])('reports %s without a rewrite', async (_, template) => {
		tree.write(TEMPLATE, template);
		const report = await run();
		expect(report.status).toBe(HealthcheckStatus.Failure);
		expect(report.issues).toHaveLength(1);
		expect(report.fixable).toBe(false);
		await fix();
		expect(tree.read(TEMPLATE, 'utf-8')).toBe(template);
	});

	it('keeps a local alias and renames the other uses of a class', () => {
		expect(
			migrated(
				[
					`import { BrnDialogContent as Box } from '@spartan-ng/brain/dialog';`,
					`import { BrnTabsContent } from '@spartan-ng/brain/tabs';`,
					`const parts = [Box, BrnTabsContent];`,
					`const tab = viewChild(BrnTabsContent);`,
				].join('\n'),
				true,
			),
		).toBe(
			[
				`import { BrnDialogPopup as Box, BrnDialogPortal } from '@spartan-ng/brain/dialog';`,
				`import { BrnTabsPanel } from '@spartan-ng/brain/tabs';`,
				`const parts = [Box, BrnDialogPortal, BrnTabsPanel];`,
				`const tab = viewChild(BrnTabsPanel);`,
			].join('\n'),
		);
	});

	it('leaves a class of the same name from another package alone', () => {
		const text = `import { BrnTabsContent } from './tabs';\nconst parts = [BrnTabsContent];\n`;
		expect(migrated(text, true)).toBe(text);
	});

	it('before 2.0 rewrites only the libraries whose -next entry point the component imports', async () => {
		setBrainVersion('^1.0.0');
		const template = '<div brnAccordionContent></div><div brnCollapsibleContent></div>';
		tree.write(TEMPLATE, template);
		tree.write(FILE, `import { BrnAccordion } from '@spartan-ng/brain/accordion-next';\n`);
		tree.write('libs/my-lib/src/old.component.html', template);
		await fix();
		expect(tree.read(TEMPLATE, 'utf-8')).toBe('<div brnAccordionPanel></div><div brnCollapsibleContent></div>');
		expect(tree.read('libs/my-lib/src/old.component.html', 'utf-8')).toBe(template);
	});

	it('does not touch the helm files of the CLI', async () => {
		const helm = `import { BrnTabsContent } from '@spartan-ng/brain/tabs';\n`;
		tree.write('libs/ui/tabs/src/lib/hlm-tabs-content.ts', helm);
		await fix();
		expect(tree.read('libs/ui/tabs/src/lib/hlm-tabs-content.ts', 'utf-8')).toBe(helm);
	});

	it('a component with a helm import of the library still moves to helm with --fix on 2.0', async () => {
		const component = (imports: string, trigger: string) =>
			[
				`import { BrnDialogTrigger } from '@spartan-ng/brain/dialog';`,
				...(imports === '' ? [] : [imports]),
				`@Component({ template: '<button ${trigger}></button>' })`,
				`export class Example {}`,
				``,
			].join('\n');
		const helm = `import { HlmDialogImports } from '@spartan-ng/helm/dialog';`;
		tree.write(FILE, component(helm, 'brnDialogTrigger'));
		tree.write('libs/my-lib/src/brain.component.ts', component('', 'brnDialogTrigger'));
		await healthcheckGenerator(tree, { autoFix: true, skipFormat: true });
		expect(tree.read(FILE, 'utf-8')).toContain('<button hlmDialogTrigger>');
		expect(tree.read('libs/my-lib/src/brain.component.ts', 'utf-8')).toContain('<button brnDialogTrigger>');
	});
});
