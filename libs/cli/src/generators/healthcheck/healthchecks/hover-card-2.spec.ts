import { type Tree, updateJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { HealthcheckStatus } from '../healthchecks';
import map from '../migrations/hover-card-1x.json';
import { runHealthcheck } from '../utils/runner';
import { findHoverCardMigrations, HOVER_CARD_ROWS_COVERED, hoverCard2Healthcheck } from './hover-card-2';

const FILE = 'libs/my-lib/src/example.component.html';
const BRAIN = '@spartan-ng/brain/hover-card';

describe('hover card 2.0 healthcheck', () => {
	let tree: Tree;

	const setBrainVersion = (version: string) =>
		updateJson(tree, 'package.json', (json) => ({ ...json, dependencies: { '@spartan-ng/brain': version } }));
	const run = () => runHealthcheck(tree, hoverCard2Healthcheck, '@spartan-ng/helm');
	const fix = async () => {
		if (!('fix' in hoverCard2Healthcheck)) throw new Error('Expected the hover card healthcheck to be fixable.');
		await hoverCard2Healthcheck.fix(tree, { importAlias: '@spartan-ng/helm' });
		return tree.read(FILE, 'utf-8') ?? '';
	};
	/** Runs the script two times: the second run must change nothing. */
	const fixTwice = async (text: string) => {
		tree.write(FILE, text);
		const once = await fix();
		expect(await fix()).toBe(once);
		return once;
	};
	const rowsFound = (text: string) => findHoverCardMigrations(text).map((finding) => finding.row);
	const rowsLeft = (text: string) =>
		findHoverCardMigrations(text)
			.filter((finding) => finding.edits === undefined)
			.map((finding) => finding.row);

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
		setBrainVersion('^2.0.0');
	});

	it('looks for every row of the map that is not "nothing", and for no row the map lacks', () => {
		const toMigrate = map.rows.filter((row) => row.by !== 'nothing' && row.by !== 'notice').map((row) => row.id);
		expect([...new Set(HOVER_CARD_ROWS_COVERED)].sort()).toEqual(toMigrate.sort());
	});

	it('is skipped before 2.0, where the new hover card does not exist', async () => {
		setBrainVersion('^1.4.0');
		const text = '<div hlmHoverCard><button hlmHoverCardTrigger showDelay="4"></button></div>';
		tree.write(FILE, text);
		expect((await run()).status).toBe(HealthcheckStatus.Skipped);
		expect(await fix()).toBe(text);
	});

	it.each([
		[
			'renames the delays and removes the animation delay',
			'<div hlmHoverCard><button hlmHoverCardTrigger showDelay="1" [hideDelay]="late()" [animationDelay]="2">A</button></div>',
			'<div hlmHoverCard><button hlmHoverCardTrigger delay="1" [closeDelay]="late()">A</button></div>',
		],
		[
			'moves align and sideOffset to the root, align as side',
			'<div brnHoverCard class="a"><p><button brnHoverCardTrigger align="left" [sideOffset]="gap" id="t">A</button></p></div>',
			'<div brnHoverCard side="left" [sideOffset]="gap" class="a"><p><button brnHoverCardTrigger id="t">A</button></p></div>',
		],
		[
			'moves the inputs of a nested hover card to its own root',
			'<div hlmHoverCard><a hlmHoverCardTrigger align="top">A</a><div hlmHoverCard><a hlmHoverCardTrigger align="left">B</a></div></div>',
			'<div hlmHoverCard side="top"><a hlmHoverCardTrigger>A</a><div hlmHoverCard side="left"><a hlmHoverCardTrigger>B</a></div></div>',
		],
		[
			'renames the state variants on the helm content',
			'<hlm-hover-card-content class="p-1 data-[state=open]:a data-[state=closed]:b" />',
			'<hlm-hover-card-content class="p-1 data-open:a data-closed:b" />',
		],
		[
			'renames the config when it holds only delays',
			`import { provideBrnHoverCardDefaultOptions } from '${BRAIN}';\nconst p = [provideBrnHoverCardDefaultOptions({ showDelay: 1, hideDelay: LATE, animationDelay: 3 })];`,
			`import { provideBrnHoverCardConfig } from '${BRAIN}';\nconst p = [provideBrnHoverCardConfig({ delay: 1, closeDelay: LATE })];`,
		],
		[
			'removes an animation delay that comes first',
			`import { provideBrnHoverCardDefaultOptions } from '${BRAIN}';\nprovideBrnHoverCardDefaultOptions({ animationDelay: 3, showDelay: 1 });`,
			`import { provideBrnHoverCardConfig } from '${BRAIN}';\nprovideBrnHoverCardConfig({ delay: 1 });`,
		],
	])('%s', async (_, before, after) => {
		expect(await fixTwice(before)).toBe(after);
		expect((await run()).status).toBe(HealthcheckStatus.Success);
	});

	it.each([
		[
			'two triggers in one root',
			'<div hlmHoverCard><a hlmHoverCardTrigger align="top"></a><a hlmHoverCardTrigger></a></div>',
		],
		['a trigger outside a root', '<a hlmHoverCardTrigger align="top"></a>'],
		['a root without its closing tag', '<div hlmHoverCard><a hlmHoverCardTrigger align="top"></a>'],
		['a root that has the input', '<div hlmHoverCard side="left"><a hlmHoverCardTrigger align="top"></a></div>'],
		[
			'a bound value below a block that can declare a variable',
			'<div hlmHoverCard>@for (s of sides; track s) {<a hlmHoverCardTrigger [align]="s"></a>}</div>',
		],
		[
			'a bound value on a trigger with a directive',
			'<div hlmHoverCard><a *let="s" hlmHoverCardTrigger [align]="s"></a></div>',
		],
	])('reports the side and leaves it for %s', async (_, text) => {
		expect(rowsLeft(text)).toEqual(['trigger-align']);
		expect(await fixTwice(text)).toBe(text);
	});

	it('leaves align on the 2.0 root and on other elements', () => {
		expect(
			findHoverCardMigrations('<div hlmHoverCard align="start" sideOffset="4"><td align="left"></td></div>'),
		).toEqual([]);
	});

	it.each([
		[
			'align',
			`import { provideBrnHoverCardDefaultOptions } from '${BRAIN}';\nprovideBrnHoverCardDefaultOptions({ align: 'top' });`,
		],
		[
			'a spread',
			`import { provideBrnHoverCardDefaultOptions } from '${BRAIN}';\nprovideBrnHoverCardDefaultOptions({ ...base });`,
		],
		[
			'a variable',
			`import { provideBrnHoverCardDefaultOptions } from '${BRAIN}';\nprovideBrnHoverCardDefaultOptions(base);`,
		],
		[
			'a use without a call',
			`import { provideBrnHoverCardDefaultOptions } from '${BRAIN}';\nexport const p = provideBrnHoverCardDefaultOptions;`,
		],
	])('reports a config with %s and leaves it', async (_, text) => {
		expect(new Set(rowsLeft(text))).toEqual(new Set(['sym-provide-default-options']));
		expect(await fixTwice(text)).toBe(text);
	});

	it.each([
		['trigger-for', '<a [hlmHoverCardTriggerFor]="card"></a>'],
		['trigger-for', '<a [brnHoverCardTriggerFor]="card"></a>'],
		['form-isolation', '<form><input *hlmHoverCardPortal /></form>'],
		['attr-data-slot', `const css = '[data-slot="hover-card"] { color: red }'; // hover card`],
		['sym-inject-default-options', `import { injectBrnHoverCardDefaultOptions } from '${BRAIN}';`],
		['sym-default-options-type', `import type { BrnHoverCardDefaultOptions } from '${BRAIN}';`],
		['sym-default-options', `import { defaultOptions as hoverCard } from '${BRAIN}';`],
		['sym-options-type', `import { type BrnHoverCardOptions } from '${BRAIN}';`],
		['sym-content-service', `import { BrnHoverCard, BrnHoverCardContentService } from '${BRAIN}';`],
		['members-trigger', 'const t = viewChild(BrnHoverCardTrigger); t()?.hovered$.subscribe();'],
		['members-content', '<hlm-hover-card-content #c="hlmHoverCardContent">{{ c.state() }}</hlm-hover-card-content>'],
	])('reports %s', (row, text) => {
		expect(rowsFound(text)).toEqual([row]);
		expect(rowsLeft(text)).toEqual([row]);
	});

	it('does not take defaultOptions of another library for the one of the hover card', () => {
		const text = `import { BrnHoverCard } from '${BRAIN}';\nimport { defaultOptions } from './options';`;
		expect(findHoverCardMigrations(text)).toEqual([]);
	});

	it('names the file, the line, the row and what to do', async () => {
		tree.write(FILE, '<div>\n<a [hlmHoverCardTriggerFor]="card"></a></div>');
		const report = await run();
		expect(report.fixable).toBe(false);
		expect(report.issues?.map((issue) => issue.details)).toEqual([
			expect.stringMatching(
				/example\.component\.html:2 \[hlmHoverCardTriggerFor\].*\[trigger-for\]\.\n(?:.*\n)*.*createBrnHoverCardHandle/,
			),
		]);
	});
});
