import { readJson, type Tree, updateJson, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { HealthcheckStatus } from '../healthchecks';
import map from '../migrations/sheet-1x.json';
import { runHealthcheck } from '../utils/runner';
import {
	findSheetSideMigrations,
	sheet2Healthcheck,
	SHEET_DEFAULT_SIDE_ROW,
	SHEET_SIDE_ROW,
	SHEET_TRIGGER_SIDE_ROW,
} from './sheet-2';

const TEMPLATE = 'libs/my-lib/src/example.component.html';
const COMPONENT = 'libs/my-lib/src/example.component.ts';
const NEXT = `import { HlmSheetImports } from '@spartan-ng/helm/sheet-next';\n`;
const ONE_X = `import { HlmSheetImports } from '@spartan-ng/helm/sheet';\n`;

describe('sheet side healthcheck', () => {
	let tree: Tree;

	const setBrainVersion = (version: string) =>
		updateJson(tree, 'package.json', (json) => ({ ...json, dependencies: { '@spartan-ng/brain': version } }));
	const run = () => runHealthcheck(tree, sheet2Healthcheck, '@spartan-ng/helm');
	const fix = async (file = TEMPLATE) => {
		if (!('fix' in sheet2Healthcheck)) throw new Error('Expected the sheet healthcheck to be fixable.');
		await sheet2Healthcheck.fix(tree, { importAlias: '@spartan-ng/helm' });
		return tree.read(file, 'utf-8') ?? '';
	};
	const rewrite = (text: string) => {
		tree.write(TEMPLATE, text);
		return fix();
	};

	const closing = (template: string) => `</${/^<([\w-]+)/.exec(template)?.[1]}>`;

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
		setBrainVersion('^2.0.0');
	});

	it('reads its rows from the migration map', () => {
		const by = (id: string) => map.rows.find((candidate) => candidate.id === id)?.by;
		expect(by(SHEET_SIDE_ROW)).toBe('script');
		expect(by(SHEET_DEFAULT_SIDE_ROW)).toBe('script');
		expect(by(SHEET_TRIGGER_SIDE_ROW)).toBe('agent');
		expect(map.rows.find((candidate) => candidate.id === SHEET_DEFAULT_SIDE_ROW)?.step).toContain('side="top"');
	});

	describe('moves the side from the root to the content', () => {
		it.each([
			[
				'<hlm-sheet side="left"><hlm-sheet-content *hlmSheetPortal="let ctx">',
				'<hlm-sheet><hlm-sheet-content side="left" *hlmSheetPortal="let ctx">',
			],
			[
				'<hlm-sheet [side]="side()" class="x"><hlm-sheet-content *hlmSheetPortal>',
				'<hlm-sheet class="x"><hlm-sheet-content [side]="side()" *hlmSheetPortal>',
			],
			['<div hlmSheet side="bottom"><hlm-sheet-content>', '<div hlmSheet><hlm-sheet-content side="bottom">'],
			[
				'<brn-sheet side="right"><div brnSheetPopup *brnSheetPortal class="p-4">',
				'<brn-sheet><div brnSheetPopup side="right" *brnSheetPortal class="p-4">',
			],
			[
				'<brn-sheet side="right"><div brnSheetContent *brnSheetPortal class="p-4">',
				'<brn-sheet><div brnSheetContent side="right" *brnSheetPortal class="p-4">',
			],
			[
				'<div brnSheet side="top"><section *brnSheetPortal brnSheetContent>',
				'<div brnSheet><section *brnSheetPortal brnSheetContent side="top">',
			],
		])('%s', async (before, after) => {
			expect(await rewrite(before + closing(before))).toBe(after + closing(before));
		});

		it('when the opening tag spans lines', async () => {
			expect(
				await rewrite(`<hlm-sheet\n\tside="left"\n>\n\t<hlm-sheet-content\n\t\t*hlmSheetPortal\n\t>\n</hlm-sheet>`),
			).toBe(`<hlm-sheet\n>\n\t<hlm-sheet-content side="left"\n\t\t*hlmSheetPortal\n\t>\n</hlm-sheet>`);
		});

		it('of each sheet to its own content, nested ones included', async () => {
			tree.write(
				COMPONENT,
				[
					NEXT,
					`@Component({`,
					`	template: \``,
					`		<hlm-sheet side="top">`,
					`			<button hlmSheetTrigger>Open</button>`,
					`			<hlm-sheet-content *hlmSheetPortal>`,
					`				<hlm-sheet side="right">`,
					`					<hlm-sheet-content *hlmSheetPortal></hlm-sheet-content>`,
					`				</hlm-sheet>`,
					`			</hlm-sheet-content>`,
					`		</hlm-sheet>`,
					`	\`,`,
					`})`,
					`export class Example {}`,
				].join('\n'),
			);
			const fixed = await fix(COMPONENT);
			expect(fixed).toContain(`<hlm-sheet>\n			<button hlmSheetTrigger>Open</button>`);
			expect(fixed).toContain(`			<hlm-sheet-content side="top" *hlmSheetPortal>\n				<hlm-sheet>`);
			expect(fixed).toContain(`					<hlm-sheet-content side="right" *hlmSheetPortal></hlm-sheet-content>`);
		});
	});

	describe('writes the 1.x side on a sheet that names none', () => {
		it.each([
			['<hlm-sheet><hlm-sheet-content *hlmSheetPortal>', '<hlm-sheet><hlm-sheet-content side="top" *hlmSheetPortal>'],
			[
				'<ng-container hlmSheet><hlm-sheet-content [showCloseButton]="false">',
				'<ng-container hlmSheet><hlm-sheet-content side="top" [showCloseButton]="false">',
			],
			[
				'<section brnSheet><div brnSheetContent *brnSheetPortal>',
				'<section brnSheet><div brnSheetContent side="top" *brnSheetPortal>',
			],
		])('%s', async (before, after) => {
			expect(await rewrite(before + closing(before))).toBe(after + closing(before));
		});

		it('and leaves a file with nothing more to report', async () => {
			tree.write(
				TEMPLATE,
				`<hlm-sheet side="left"><hlm-sheet-content /></hlm-sheet><hlm-sheet><hlm-sheet-content /></hlm-sheet>`,
			);
			const once = await fix();
			expect(once).toBe(
				`<hlm-sheet><hlm-sheet-content side="left" /></hlm-sheet><hlm-sheet><hlm-sheet-content side="top" /></hlm-sheet>`,
			);
			expect((await run()).status).toBe(HealthcheckStatus.Skipped);
			expect(await fix()).toBe(once);
		});
	});

	it('reports each finding with the file, the line and what changed', async () => {
		tree.write(
			TEMPLATE,
			[
				`<hlm-sheet side="left">`,
				`  <hlm-sheet-content *hlmSheetPortal></hlm-sheet-content>`,
				`</hlm-sheet>`,
				`<hlm-sheet>`,
				`  <button hlmSheetTrigger side="bottom">Open</button>`,
				`  <hlm-sheet-content *hlmSheetPortal></hlm-sheet-content>`,
				`</hlm-sheet>`,
			].join('\n'),
		);

		const report = await run();

		expect(report.status).toBe(HealthcheckStatus.Failure);
		expect(report.fixable).toBe(true);
		expect(report.issues).toHaveLength(3);
		expect(report.issues?.[0].details).toContain(`${TEMPLATE}:1 <hlm-sheet side="left": `);
		expect(report.issues?.[0].details).toContain(`[${SHEET_SIDE_ROW}]`);
		expect(report.issues?.[0].details).toContain('The health check can make this change.');
		expect(report.issues?.[1].details).toContain(`${TEMPLATE}:5 <button hlmSheetTrigger side="bottom": `);
		expect(report.issues?.[1].details).toContain('createBrnSheetHandle');
		expect(report.issues?.[1].details).toContain(`[${SHEET_TRIGGER_SIDE_ROW}]`);
		expect(report.issues?.[2].details).toContain(`${TEMPLATE}:6 <hlm-sheet-content: `);
		expect(report.issues?.[2].details).toContain('1.x opened at the top');
		expect(report.issues?.[2].details).toContain(`[${SHEET_DEFAULT_SIDE_ROW}]`);
	});

	describe('reports and leaves for a person', () => {
		it('a side on a trigger', async () => {
			const template = `<hlm-sheet><button brnSheetTrigger [side]="side()"></button><hlm-sheet-content side="right" /></hlm-sheet>`;
			expect(await rewrite(template)).toBe(template);
			const report = await run();
			expect(report.status).toBe(HealthcheckStatus.Failure);
			expect(report.fixable).toBe(false);
			expect(report.issues).toHaveLength(1);
		});

		it('a side on a root whose content is in another template', async () => {
			const template = `<hlm-sheet side="left"><ng-content /></hlm-sheet>`;
			expect(await rewrite(template)).toBe(template);
			const report = await run();
			expect(report.issues).toHaveLength(1);
			expect(report.issues?.[0].details).toContain('Move side, or [side], from the sheet root');
		});

		it('a side on a root whose content is the template of another component in the same file', async () => {
			const file = [
				`@Component({ template: '<hlm-sheet [side]="mine()"><app-body /></hlm-sheet>' })`,
				`export class A {}`,
				`@Component({ template: '<hlm-sheet-content *hlmSheetPortal>Body</hlm-sheet-content>' })`,
				`export class B {}`,
			].join('\n');
			tree.write(COMPONENT, file);
			expect(await fix(COMPONENT)).toBe(file);
			const report = await run();
			expect(report.fixable).toBe(false);
			expect(report.issues).toHaveLength(1);
			expect(report.issues?.[0].details).toContain(`[${SHEET_SIDE_ROW}]`);
		});

		it('a content after the closing tag of a root of the same element name', async () => {
			const template = `<div brnSheet side="left"><div><div></div></div></div><div brnSheetContent></div>`;
			expect(await rewrite(template)).toBe(template);
			expect((await run()).fixable).toBe(false);
		});

		it('the default of a sheet whose trigger names a side, where it opened in 1.x', async () => {
			const template = `<hlm-sheet><button hlmSheetTrigger side="right"></button><hlm-sheet-content /></hlm-sheet>`;
			expect(await rewrite(template)).toBe(template);
			const report = await run();
			expect(report.fixable).toBe(false);
			expect(report.issues?.map((issue) => /\[([a-z-]+)\]$/.exec(issue.details)?.[1])).toEqual([
				SHEET_TRIGGER_SIDE_ROW,
				SHEET_DEFAULT_SIDE_ROW,
			]);
		});

		it.each([
			['a sheet that names no side and has no content in the template', '<hlm-sheet><ng-content /></hlm-sheet>'],
			['a 1.x brain content template', '<brn-sheet><div *brnSheetContent="let ctx"></div></brn-sheet>'],
			[
				'a sheet with two contents and no side',
				'<hlm-sheet>@if (a) {<hlm-sheet-content />} @else {<hlm-sheet-content />}</hlm-sheet>',
			],
			[
				'a sheet with two contents and a side on the root',
				'<hlm-sheet side="left">@if (a) {<hlm-sheet-content />} @else {<hlm-sheet-content />}</hlm-sheet>',
			],
			[
				'the default of a sheet whose trigger, after the content, names a side',
				'<hlm-sheet><hlm-sheet-content /><button hlmSheetTrigger side="left"></button></hlm-sheet>',
			],
		])('%s', async (_, template) => {
			expect(await rewrite(template)).toBe(template);
			const report = await run();
			expect(report.status).toBe(HealthcheckStatus.Failure);
			expect(report.fixable).toBe(false);
		});

		it('a side on a root whose content names one too', async () => {
			const template = `<hlm-sheet side="left"><hlm-sheet-content side="right" /></hlm-sheet>`;
			expect(await rewrite(template)).toBe(template);
			expect((await run()).issues).toHaveLength(1);
		});
	});

	describe('leaves alone', () => {
		it.each([
			['a sheet whose content names its side', '<hlm-sheet><hlm-sheet-content side="right" /></hlm-sheet>'],
			[
				'a bound side on the content',
				'<div brnSheet><div brnSheetContent *brnSheetPortal [side]="side()"></div></div>',
			],
			[
				'the parts of a sheet',
				'<hlm-sheet-header></hlm-sheet-header><h3 hlmSheetTitle></h3><button hlmSheetClose></button>',
			],
			[
				'another element with a side',
				'<hlm-tooltip-content side="left"></hlm-tooltip-content><my-sheet side="left"></my-sheet>',
			],
			['a template reference named like the directive', '<button #brnSheet></button><hlm-sheet-content side="left" />'],
			['a side output on a root', '<hlm-sheet (side)="x()"><hlm-sheet-content side="left" /></hlm-sheet>'],
		])('%s', async (_, template) => {
			tree.write(TEMPLATE, template);
			expect((await run()).status).toBe(HealthcheckStatus.Success);
			expect(await fix()).toBe(template);
		});

		it('the content of the next sheet, for a root that has none of its own', () => {
			const found = findSheetSideMigrations(
				`<hlm-sheet side="left"></hlm-sheet>\n<hlm-sheet><hlm-sheet-content side="top" /></hlm-sheet>`,
			);
			expect(found.map((finding) => [finding.line, finding.row, finding.edits.length])).toEqual([
				[1, SHEET_SIDE_ROW, 0],
			]);
		});
	});

	describe('writes where the content is', () => {
		it('with single quotes in a template written in double quotes', async () => {
			tree.write(
				COMPONENT,
				`${NEXT}@Component({ template: "<hlm-sheet><hlm-sheet-content /></hlm-sheet>" })\nexport class A {}\n`,
			);
			expect(await fix(COMPONENT)).toContain(`template: "<hlm-sheet><hlm-sheet-content side='top' /></hlm-sheet>"`);
		});

		it('with single quotes in any double-quoted string, also after a backtick template in the same file', async () => {
			tree.write(
				COMPONENT,
				[
					NEXT,
					'@Component({ template: `<p class="x">It\'s fine</p>` })',
					`export class A {}`,
					`const view = await render("<hlm-sheet><hlm-sheet-content /></hlm-sheet>");`,
					`const other = '<hlm-sheet><hlm-sheet-content /></hlm-sheet>';`,
				].join('\n'),
			);
			const fixed = await fix(COMPONENT);
			expect(fixed).toContain(`render("<hlm-sheet><hlm-sheet-content side='top' /></hlm-sheet>")`);
			expect(fixed).toContain(`other = '<hlm-sheet><hlm-sheet-content side="top" /></hlm-sheet>'`);
		});

		it('on the content of the outer sheet when a nested sheet comes before it', async () => {
			expect(
				await rewrite(
					`<hlm-sheet side="left"><div><hlm-sheet><hlm-sheet-content side="top" /></hlm-sheet></div><hlm-sheet-content /></hlm-sheet>`,
				),
			).toBe(
				`<hlm-sheet><div><hlm-sheet><hlm-sheet-content side="top" /></hlm-sheet></div><hlm-sheet-content side="left" /></hlm-sheet>`,
			);
		});
	});

	describe('applies when the new sheet does', () => {
		it('is skipped on 1.x for a project that does not use sheet-next, and changes nothing', async () => {
			setBrainVersion('^1.11.0');
			tree.write(
				COMPONENT,
				`${ONE_X}@Component({ templateUrl: './example.component.html' })\nexport class Example {}\n`,
			);
			const template = '<hlm-sheet side="left"><hlm-sheet-content *hlmSheetPortal /></hlm-sheet>';
			tree.write(TEMPLATE, template);

			const report = await run();

			expect(report.status).toBe(HealthcheckStatus.Skipped);
			expect(report.reason).toContain('opens at the top by default');
			expect(await fix()).toBe(template);
		});

		it('on 1.x, rewrites the template of a component that imports sheet-next and no other', async () => {
			setBrainVersion('^1.11.0');
			const other = 'libs/my-lib/src/other.component.html';
			const template = '<hlm-sheet side="left"><hlm-sheet-content *hlmSheetPortal /></hlm-sheet>';
			tree.write(
				COMPONENT,
				`${NEXT}@Component({ templateUrl: './example.component.html' })\nexport class Example {}\n`,
			);
			tree.write(TEMPLATE, template);
			tree.write('libs/my-lib/src/other.component.ts', `${ONE_X}export class Other {}\n`);
			tree.write(other, template);

			expect((await run()).status).toBe(HealthcheckStatus.Failure);
			expect(await fix()).toBe('<hlm-sheet><hlm-sheet-content side="left" *hlmSheetPortal /></hlm-sheet>');
			expect(tree.read(other, 'utf-8')).toBe(template);
		});

		it('runs on a 2.0 prerelease', async () => {
			setBrainVersion('2.0.0-next.3');
			tree.write(TEMPLATE, '<hlm-sheet><hlm-sheet-content /></hlm-sheet>');

			expect((await run()).status).toBe(HealthcheckStatus.Failure);
		});
	});
	describe('runs once, for a workspace that comes from 1.x', () => {
		const BARE = '<hlm-sheet><hlm-sheet-content /></hlm-sheet>';
		const FIXED = '<hlm-sheet><hlm-sheet-content side="top" /></hlm-sheet>';
		const applied = () =>
			tree.exists('components.json') ? readJson(tree, 'components.json').appliedMigrations : undefined;

		it('flags and fixes an upgrading workspace, records it, and is clean on the second run', async () => {
			writeJson(tree, 'components.json', { componentsPath: 'libs/ui' });
			tree.write(TEMPLATE, BARE);

			const first = await run();
			expect(first.status).toBe(HealthcheckStatus.Failure);
			expect(first.fixable).toBe(true);
			expect(applied()).toBeUndefined();

			expect(await fix()).toBe(FIXED);
			expect(applied()).toEqual(['sheet-side']);
			expect(readJson(tree, 'components.json').componentsPath).toBe('libs/ui');

			const second = await run();
			expect(second.status).toBe(HealthcheckStatus.Skipped);
			expect(second.reason).toContain('records this rewrite as applied');
		});

		it('leaves sheets written after the migration alone: they are written for 2.0', async () => {
			tree.write(TEMPLATE, BARE);
			await fix();
			const later = 'libs/my-lib/src/later.component.html';
			tree.write(later, BARE);

			expect((await run()).status).toBe(HealthcheckStatus.Skipped);
			await fix();
			expect(tree.read(later, 'utf-8')).toBe(BARE);
		});

		it('records an upgraded workspace that has nothing to rewrite, so sheets added later are not flagged', async () => {
			expect((await run()).status).toBe(HealthcheckStatus.Success);
			expect(applied()).toEqual(['sheet-side']);

			tree.write(TEMPLATE, BARE);
			expect((await run()).status).toBe(HealthcheckStatus.Skipped);
			expect(await fix()).toBe(BARE);
		});

		it('runs in a workspace whose components.json holds the list an earlier CLI wrote without this rewrite', async () => {
			writeJson(tree, 'components.json', {
				componentsPath: 'libs/ui',
				appliedMigrations: ['accordion-arrow-keys', 'resizable-sizes', 'tabs-activation'],
			});
			tree.write(TEMPLATE, BARE);

			expect((await run()).status).toBe(HealthcheckStatus.Failure);
		});

		it('does not flag or rewrite a workspace that started on 2.0', async () => {
			writeJson(tree, 'components.json', {
				componentsPath: 'libs/ui',
				startedOn: '2',
			});
			tree.write(TEMPLATE, BARE);
			tree.write(
				COMPONENT,
				`${NEXT}@Component({ template: '<div brnSheet side="left"><div brnSheetContent></div></div>' })\nexport class Example {}\n`,
			);

			const report = await run();

			expect(report.status).toBe(HealthcheckStatus.Skipped);
			expect(report.issues).toBeUndefined();
			expect(await fix()).toBe(BARE);
			expect(tree.read(COMPONENT, 'utf-8')).toContain('<div brnSheet side="left"><div brnSheetContent></div></div>');
		});

		it('records nothing on 1.x, where only the files that import sheet-next are handled', async () => {
			setBrainVersion('^1.11.0');
			tree.write(
				COMPONENT,
				`${NEXT}@Component({ templateUrl: './example.component.html' })\nexport class Example {}\n`,
			);
			tree.write(TEMPLATE, BARE);

			expect((await run()).status).toBe(HealthcheckStatus.Failure);
			expect(await fix()).toBe(FIXED);
			expect(applied()).toBeUndefined();

			setBrainVersion('^2.0.0');
			const rest = 'libs/my-lib/src/rest.component.html';
			tree.write(rest, BARE);
			expect((await run()).status).toBe(HealthcheckStatus.Failure);
			await fix();
			expect(tree.read(rest, 'utf-8')).toBe(FIXED);
			expect(applied()).toEqual(['sheet-side']);
		});

		it('records nothing while something is left that it cannot write, and keeps reporting it', async () => {
			const template = `${BARE}<hlm-sheet><button hlmSheetTrigger side="left"></button><hlm-sheet-content side="right" /></hlm-sheet>`;
			tree.write(TEMPLATE, template);

			expect(await fix()).toBe(template.replace(BARE, FIXED));
			expect(applied()).toBeUndefined();
			const report = await run();
			expect(report.status).toBe(HealthcheckStatus.Failure);
			expect(report.fixable).toBe(false);
			expect(report.issues).toHaveLength(1);

			tree.write(TEMPLATE, FIXED);
			expect((await run()).status).toBe(HealthcheckStatus.Success);
			expect(applied()).toEqual(['sheet-side']);
		});
	});
});
