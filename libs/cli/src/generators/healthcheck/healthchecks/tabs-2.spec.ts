import { readJson, type Tree, updateJson, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { HealthcheckStatus } from '../healthchecks';
import map from '../migrations/tabs-1x.json';
import { runHealthcheck } from '../utils/runner';
import { findTabsActivationMigrations, tabs2Healthcheck, TABS_ACTIVATION_ROW } from './tabs-2';

const TEMPLATE = 'libs/my-lib/src/example.component.html';
const COMPONENT = 'libs/my-lib/src/example.component.ts';
const NEXT = `import { HlmTabsImports } from '@spartan-ng/helm/tabs-next';\n`;
const ONE_X = `import { HlmTabsImports } from '@spartan-ng/helm/tabs';\n`;

const BARE = '<hlm-tabs tab="a"><hlm-tabs-list></hlm-tabs-list></hlm-tabs>';
const MIGRATED = '<hlm-tabs tab="a"><hlm-tabs-list activateOnFocus></hlm-tabs-list></hlm-tabs>';

describe('tabs activation mode healthcheck', () => {
	let tree: Tree;

	const setBrainVersion = (version: string) =>
		updateJson(tree, 'package.json', (json) => ({ ...json, dependencies: { '@spartan-ng/brain': version } }));
	const run = () => runHealthcheck(tree, tabs2Healthcheck, '@spartan-ng/helm');
	const fix = async (file = TEMPLATE) => {
		if (!('fix' in tabs2Healthcheck)) throw new Error('Expected the tabs healthcheck to be fixable.');
		await tabs2Healthcheck.fix(tree, { importAlias: '@spartan-ng/helm' });
		return tree.read(file, 'utf-8') ?? '';
	};
	const rewrite = (text: string) => {
		tree.write(TEMPLATE, text);
		return fix();
	};

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
		setBrainVersion('^2.0.0');
	});

	it('reads its row from the migration map', () => {
		const row = map.rows.find((candidate) => candidate.id === TABS_ACTIVATION_ROW);
		expect(row?.by).toBe('script');
		expect(row?.step).toContain('write activateOnFocus to keep the 1.x behaviour');
	});

	describe('moves the activation mode of the tabs to their list', () => {
		it.each([
			['says nothing', '<hlm-tabs tab="a">', '<hlm-tabs tab="a">', ' activateOnFocus'],
			['is automatic', '<hlm-tabs activationMode="automatic" tab="a">', '<hlm-tabs tab="a">', ' activateOnFocus'],
			['is manual', '<hlm-tabs tab="a" activationMode="manual">', '<hlm-tabs tab="a">', ' [activateOnFocus]="false"'],
			[
				'binds a literal',
				`<div brnTabs="a" [activationMode]="'manual'">`,
				'<div brnTabs="a">',
				' [activateOnFocus]="false"',
			],
			[
				'spans lines',
				'<div\n\thlmTabs\n\tactivationMode="automatic"\n\ttab="a"\n>',
				'<div\n\thlmTabs\n\ttab="a"\n>',
				' activateOnFocus',
			],
		])('when the root %s', async (_, root, after, says) => {
			expect(await rewrite(`${root}<div brnTabsList class="x"></div>`)).toBe(
				`${after}<div brnTabsList${says} class="x"></div>`,
			);
		});

		it.each([
			['<hlm-tabs-list class="x">', '<hlm-tabs-list activateOnFocus class="x">'],
			['<hlm-paginated-tabs-list>', '<hlm-paginated-tabs-list activateOnFocus>'],
			['<div hlmTabsList>', '<div hlmTabsList activateOnFocus>'],
			['<div class="x" brnTabsPaginatedList>', '<div class="x" brnTabsPaginatedList activateOnFocus>'],
		])('on %s', async (before, after) => {
			expect(await rewrite(`<hlm-tabs tab="a">${before}</hlm-tabs>`)).toBe(`<hlm-tabs tab="a">${after}</hlm-tabs>`);
		});

		it('on both lists of tabs that switch between two', async () => {
			expect(
				await rewrite(
					'<div brnTabs="a">@if (x()) {<div brnTabsList></div>} @else {<div brnTabsPaginatedList></div>}</div>',
				),
			).toBe(
				'<div brnTabs="a">@if (x()) {<div brnTabsList activateOnFocus></div>} @else {<div brnTabsPaginatedList activateOnFocus></div>}</div>',
			);
		});

		it('on each tabs of a file by its own mode, nested ones in an inline template included', async () => {
			tree.write(
				COMPONENT,
				[
					NEXT,
					`@Component({ template: \``,
					`	<hlm-tabs tab="a" activationMode="manual">`,
					`		<hlm-tabs-list></hlm-tabs-list>`,
					`		<div hlmTabsContent="a"><div brnTabs="x"><div brnTabsList></div></div></div>`,
					`	</hlm-tabs>`,
					`\` })`,
					`export class Example {}`,
				].join('\n'),
			);
			const fixed = await fix(COMPONENT);
			expect(fixed).toContain('<hlm-tabs tab="a">');
			expect(fixed).toContain('<hlm-tabs-list [activateOnFocus]="false">');
			expect(fixed).toContain('<div brnTabs="x"><div brnTabsList activateOnFocus></div></div>');
		});

		it.each([
			[
				'silent tabs around manual ones',
				'<hlm-tabs><p><hlm-tabs activationMode="manual"><hlm-tabs-list /></hlm-tabs></p><hlm-tabs-list></hlm-tabs-list></hlm-tabs>',
				'<hlm-tabs><p><hlm-tabs><hlm-tabs-list [activateOnFocus]="false" /></hlm-tabs></p><hlm-tabs-list activateOnFocus></hlm-tabs-list></hlm-tabs>',
			],
			[
				'manual tabs around silent ones',
				'<hlm-tabs activationMode="manual"><hlm-tabs><br /><hlm-tabs-list /></hlm-tabs><hlm-tabs-list /></hlm-tabs>',
				'<hlm-tabs><hlm-tabs><br /><hlm-tabs-list activateOnFocus /></hlm-tabs><hlm-tabs-list [activateOnFocus]="false" /></hlm-tabs>',
			],
			[
				'tabs after a commented opening',
				'<hlm-tabs><!-- <hlm-tabs activationMode="manual"> --><hlm-tabs-list /></hlm-tabs>',
				'<hlm-tabs><!-- <hlm-tabs activationMode="manual"> --><hlm-tabs-list activateOnFocus /></hlm-tabs>',
			],
			[
				'elements that have no closing tag',
				'<div brnTabs="a"><img src="a.png"><input [x]="1 > 0"><div brnTabsList></div></div>',
				'<div brnTabs="a"><img src="a.png"><input [x]="1 > 0"><div brnTabsList activateOnFocus></div></div>',
			],
			[
				'silent tabs with a list that has a value without quotes',
				'<hlm-tabs><hlm-tabs-list id=a></hlm-tabs-list></hlm-tabs>',
				'<hlm-tabs><hlm-tabs-list activateOnFocus id=a></hlm-tabs-list></hlm-tabs>',
			],
			[
				'manual tabs with a list that has a value without quotes',
				'<hlm-tabs activationMode="manual"><hlm-tabs-list id=a/><hlm-tabs-list /></hlm-tabs>',
				'<hlm-tabs><hlm-tabs-list [activateOnFocus]="false" id=a/><hlm-tabs-list [activateOnFocus]="false" /></hlm-tabs>',
			],
			[
				'tabs with a mode without quotes',
				'<hlm-tabs tab=one activationMode=manual><div brnTabsList></div></hlm-tabs>',
				'<hlm-tabs tab=one><div brnTabsList [activateOnFocus]="false"></div></hlm-tabs>',
			],
			[
				'inner tabs with a value without quotes',
				'<hlm-tabs><hlm-tabs tab=one activationMode="manual"><hlm-tabs-list /></hlm-tabs><hlm-tabs-list /></hlm-tabs>',
				'<hlm-tabs><hlm-tabs tab=one><hlm-tabs-list [activateOnFocus]="false" /></hlm-tabs><hlm-tabs-list activateOnFocus /></hlm-tabs>',
			],
		])('of %s by the nesting of the elements', async (_, before, after) => {
			expect(await rewrite(before)).toBe(after);
		});

		it.each(['<hlm-tabs tab="one"activationMode="manual">', '<hlm-tabs tab="one"id="a">', '<div brnTabs="one"id="a">'])(
			'and reports the list of inner tabs it cannot read: %s',
			async (inner) => {
				const template = (mode: string, says: string) =>
					`<hlm-tabs${mode}>\n<p class=a><hlm-tabs-list${says} /></p>\n${inner}\n<hlm-tabs-list /></hlm-tabs>`;
				tree.write(TEMPLATE, template(' activationMode="automatic"', ''));
				expect(await fix()).toBe(template('', ' activateOnFocus'));
				const report = await run();
				expect(report.issues).toHaveLength(1);
				expect(report.issues?.[0].details).toContain(`${TEMPLATE}:4 <hlm-tabs-list: `);
			},
		);

		it('of no other template in the same file', async () => {
			const file = (root: string, says: string) =>
				`@Component({ template: '<hlm-tabs${root}><hlm-tabs-list${says} />' })\nclass A {}\n@Component({ template: '<hlm-tabs-list />' })\nclass B {}\n`;
			tree.write(COMPONENT, file(' activationMode="manual"', ''));
			expect(await fix(COMPONENT)).toBe(file('', ' [activateOnFocus]="false"'));
			const report = await run();
			expect(report.status).toBe(HealthcheckStatus.Failure);
			expect(report.issues).toHaveLength(1);
			expect(report.issues?.[0].details).toContain(`${COMPONENT}:3 <hlm-tabs-list: `);
		});

		it.each(['automatic', 'manual'])('and keeps what a list says, when the root is %s', async (mode) => {
			expect(
				await rewrite(
					`<hlm-tabs activationMode="${mode}"><hlm-tabs-list [activateOnFocus]="x()"></hlm-tabs-list></hlm-tabs>`,
				),
			).toBe('<hlm-tabs><hlm-tabs-list [activateOnFocus]="x()"></hlm-tabs-list></hlm-tabs>');
		});

		it('and changes nothing in a second run', async () => {
			const once = await rewrite(`${BARE}<div brnTabs="b" activationMode="manual"><div brnTabsList></div></div>`);
			expect((await run()).status).toBe(HealthcheckStatus.Skipped);
			expect(findTabsActivationMigrations(TEMPLATE, once)).toEqual([]);
			expect(await fix()).toBe(once);
		});
	});

	it.each([
		['a bound mode', '<div brnTabs="a" [activationMode]="mode()"><div brnTabsList></div></div>'],
		['a mode without a list in the file', '<hlm-tabs tab="a" activationMode="manual"><app-list /></hlm-tabs>'],
		['a list without its tabs in the file', '<hlm-tabs-list></hlm-tabs-list>'],
		['a list after its tabs are closed', '<hlm-tabs><app-list /></hlm-tabs><hlm-tabs-list />'],
		[
			'a list in a template beside the tabs',
			'<ng-template #list><div brnTabsList></div></ng-template><div brnTabs="a"></div>',
		],
	])('reports %s and holds the record back until it is changed', async (_, template) => {
		tree.write(TEMPLATE, template);
		const report = await run();
		expect(report.status).toBe(HealthcheckStatus.Failure);
		expect(report.issues).toHaveLength(1);
		expect(report.issues?.[0].details).toContain('[activateOnFocus]="mode === \'automatic\'"');
		expect(await fix()).toBe(template);
		expect(tree.exists('components.json')).toBe(false);
		expect((await run()).status).toBe(HealthcheckStatus.Failure);
	});

	it('reports each unmigrated tabs with the file, the line and what changed', async () => {
		tree.write(TEMPLATE, `<section>\n  ${BARE}\n  <div [brnTabs]="tab()"><div brnTabsList></div></div>\n</section>`);

		const report = await run();

		expect(report.status).toBe(HealthcheckStatus.Failure);
		expect(report.fixable).toBe(true);
		expect(report.issues).toHaveLength(2);
		expect(report.issues?.[0].details).toContain(`${TEMPLATE}:2 <hlm-tabs: `);
		expect(report.issues?.[0].details).toContain('1.x selected on focus by default');
		expect(report.issues?.[0].details).toContain(`[${TABS_ACTIVATION_ROW}]`);
		expect(report.issues?.[1].details).toContain(`${TEMPLATE}:3 <div [brnTabs]="tab()": `);
	});

	describe('leaves alone', () => {
		it.each([
			['tabs whose list is automatic', '<hlm-tabs tab="a"><hlm-tabs-list activateOnFocus></hlm-tabs-list></hlm-tabs>'],
			['tabs whose list is manual', '<div brnTabs="a"><div brnTabsList [activateOnFocus]="false"></div></div>'],
			['tabs whose list is in another file', '<hlm-tabs tab="a"><app-list /></hlm-tabs>'],
			['the other parts of the tabs', '<button brnTabsTrigger="a"></button><div brnTabsContent="a"></div>'],
			['a commented list', '<!-- <hlm-tabs><hlm-tabs-list /></hlm-tabs> -->'],
			[
				'a template reference with the name of a part',
				'<div #hlmTabs activationMode="manual"><div #hlmTabsList></div></div>',
			],
			['another element with a tab input', '<my-panel tab="a" (brnTabsChange)="x()"></my-panel>'],
		])('%s', async (_, template) => {
			tree.write(TEMPLATE, template);
			expect((await run()).status).toBe(HealthcheckStatus.Success);
			expect(await fix()).toBe(template);
		});
	});

	describe('applies when the new tabs do', () => {
		it('is skipped on 1.x for a project that does not use tabs-next, and changes nothing', async () => {
			setBrainVersion('^1.11.0');
			tree.write(
				COMPONENT,
				`${ONE_X}@Component({ templateUrl: './example.component.html' })\nexport class Example {}\n`,
			);
			tree.write(TEMPLATE, BARE);

			const report = await run();

			expect(report.status).toBe(HealthcheckStatus.Skipped);
			expect(report.reason).toContain('select on focus by default');
			expect(await fix()).toBe(BARE);
		});

		it('on 1.x, rewrites the template of a component that imports tabs-next and no other', async () => {
			setBrainVersion('^1.11.0');
			const other = 'libs/my-lib/src/other.component.html';
			tree.write(
				COMPONENT,
				`${NEXT}@Component({ templateUrl: './example.component.html' })\nexport class Example {}\n`,
			);
			tree.write(TEMPLATE, BARE);
			tree.write('libs/my-lib/src/other.component.ts', `${ONE_X}export class Other {}\n`);
			tree.write(other, BARE);

			expect((await run()).status).toBe(HealthcheckStatus.Failure);
			expect(await fix()).toBe(MIGRATED);
			expect(tree.read(other, 'utf-8')).toBe(BARE);
		});

		it('runs on a 2.0 prerelease', async () => {
			setBrainVersion('2.0.0-next.3');
			tree.write(TEMPLATE, BARE);

			expect((await run()).status).toBe(HealthcheckStatus.Failure);
		});
	});
	describe('runs once, for a workspace that comes from 1.x', () => {
		const applied = () =>
			tree.exists('components.json') ? readJson(tree, 'components.json').appliedMigrations : undefined;

		it('flags and fixes an upgrading workspace, records it, and is clean on the second run', async () => {
			writeJson(tree, 'components.json', { componentsPath: 'libs/ui' });
			tree.write(TEMPLATE, BARE);

			const first = await run();
			expect(first.status).toBe(HealthcheckStatus.Failure);
			expect(first.fixable).toBe(true);
			expect(applied()).toBeUndefined();

			expect(await fix()).toBe(MIGRATED);
			expect(applied()).toEqual(['tabs-activation']);
			expect(readJson(tree, 'components.json').componentsPath).toBe('libs/ui');

			const second = await run();
			expect(second.status).toBe(HealthcheckStatus.Skipped);
			expect(second.reason).toContain('records this rewrite as applied');
		});

		it('leaves tabs written after the migration alone: they are written for 2.0', async () => {
			tree.write(TEMPLATE, BARE);
			await fix();
			const later = 'libs/my-lib/src/later.component.html';
			tree.write(later, BARE);

			expect((await run()).status).toBe(HealthcheckStatus.Skipped);
			await fix();
			expect(tree.read(later, 'utf-8')).toBe(BARE);
		});

		it('records an upgraded workspace that has nothing to rewrite, so tabs added later are not flagged', async () => {
			expect((await run()).status).toBe(HealthcheckStatus.Success);
			expect(applied()).toEqual(['tabs-activation']);

			tree.write(TEMPLATE, BARE);
			expect((await run()).status).toBe(HealthcheckStatus.Skipped);
			expect(await fix()).toBe(BARE);
		});

		it('does not flag or rewrite a workspace that started on 2.0', async () => {
			writeJson(tree, 'components.json', {
				componentsPath: 'libs/ui',
				startedOn: '2',
			});
			tree.write(TEMPLATE, BARE);
			tree.write(
				COMPONENT,
				`${NEXT}@Component({ template: '<div brnTabs="a"><div brnTabsList></div></div>' })\nexport class Example {}\n`,
			);

			const report = await run();

			expect(report.status).toBe(HealthcheckStatus.Skipped);
			expect(report.issues).toBeUndefined();
			expect(await fix()).toBe(BARE);
			expect(tree.read(COMPONENT, 'utf-8')).toContain('<div brnTabs="a"><div brnTabsList></div></div>');
		});

		it('records nothing on 1.x, where only the files that import tabs-next are handled', async () => {
			setBrainVersion('^1.11.0');
			tree.write(
				COMPONENT,
				`${NEXT}@Component({ templateUrl: './example.component.html' })\nexport class Example {}\n`,
			);
			tree.write(TEMPLATE, BARE);

			expect((await run()).status).toBe(HealthcheckStatus.Failure);
			expect(await fix()).toBe(MIGRATED);
			expect(applied()).toBeUndefined();

			setBrainVersion('^2.0.0');
			const rest = 'libs/my-lib/src/rest.component.html';
			tree.write(rest, BARE);
			expect((await run()).status).toBe(HealthcheckStatus.Failure);
			await fix();
			expect(tree.read(rest, 'utf-8')).toBe(MIGRATED);
			expect(applied()).toEqual(['tabs-activation']);
		});
	});
});
