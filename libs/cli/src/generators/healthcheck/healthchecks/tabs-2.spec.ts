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
		expect(row?.step).toContain('activationMode="automatic"');
	});

	describe('writes the 1.x activation mode on tabs that say nothing', () => {
		it.each([
			['<hlm-tabs tab="account">', '<hlm-tabs activationMode="automatic" tab="account">'],
			['<hlm-tabs>', '<hlm-tabs activationMode="automatic">'],
			['<div hlmTabs [(tab)]="tab">', '<div hlmTabs activationMode="automatic" [(tab)]="tab">'],
			['<div brnTabs="account" class="w-full">', '<div brnTabs="account" activationMode="automatic" class="w-full">'],
			['<div [brnTabs]="tab()">', '<div [brnTabs]="tab()" activationMode="automatic">'],
			['<section [(brnTabs)]="tab">', '<section [(brnTabs)]="tab" activationMode="automatic">'],
			['<div brnTabs>', '<div brnTabs activationMode="automatic">'],
		])('%s', async (before, after) => {
			expect(await rewrite(`${before}<div brnTabsList></div>`)).toBe(`${after}<div brnTabsList></div>`);
		});

		it('in an inline template, on every tabs of the file, nested ones included', async () => {
			tree.write(
				COMPONENT,
				[
					NEXT,
					`@Component({`,
					`	template: \``,
					`		<hlm-tabs tab="a" orientation="vertical">`,
					`			<hlm-tabs-list><button hlmTabsTrigger="a">A</button></hlm-tabs-list>`,
					`			<div hlmTabsContent="a">`,
					`				<div brnTabs="x"><div brnTabsList></div></div>`,
					`			</div>`,
					`		</hlm-tabs>`,
					`	\`,`,
					`})`,
					`export class Example {}`,
				].join('\n'),
			);
			const fixed = await fix(COMPONENT);
			expect(fixed).toContain('<hlm-tabs activationMode="automatic" tab="a" orientation="vertical">');
			expect(fixed).toContain('<div brnTabs="x" activationMode="automatic"><div brnTabsList></div></div>');
		});

		it('in an external template, when the opening tag spans lines', async () => {
			expect(await rewrite(`<hlm-tabs\n\ttab="account"\n\tclass="w-full"\n>\n</hlm-tabs>`)).toBe(
				`<hlm-tabs activationMode="automatic"\n\ttab="account"\n\tclass="w-full"\n>\n</hlm-tabs>`,
			);
		});

		it('and leaves a file with nothing more to report', async () => {
			tree.write(TEMPLATE, `<hlm-tabs tab="a"></hlm-tabs><div brnTabs="b"></div>`);
			await fix();
			expect((await run()).status).toBe(HealthcheckStatus.Skipped);
			expect(await fix()).toBe(
				`<hlm-tabs activationMode="automatic" tab="a"></hlm-tabs><div brnTabs="b" activationMode="automatic"></div>`,
			);
		});
	});

	it('reports each unmigrated tabs with the file, the line and what changed', async () => {
		tree.write(TEMPLATE, `<section>\n  <hlm-tabs tab="a"></hlm-tabs>\n  <div [brnTabs]="tab()"></div>\n</section>`);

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
			['tabs that are automatic already', '<hlm-tabs tab="a" activationMode="automatic"></hlm-tabs>'],
			['tabs that are manual', '<hlm-tabs tab="a" activationMode="manual"></hlm-tabs>'],
			['brain tabs that are manual', '<div brnTabs="a" activationMode="manual"></div>'],
			['a bound activation mode', '<div [brnTabs]="tab()" [activationMode]="mode()"></div>'],
			[
				'tabs whose list says activateOnFocus',
				'<hlm-tabs tab="a"><hlm-tabs-list [activateOnFocus]="false"></hlm-tabs-list></hlm-tabs>',
			],
			[
				'brain tabs whose paginated list says activateOnFocus',
				'<div brnTabs="a"><div brnTabsPaginatedList activateOnFocus></div></div>',
			],
			[
				'the parts of the tabs',
				'<div brnTabsList><button brnTabsTrigger="a"></button></div><div brnTabsContent="a"></div>',
			],
			['another element with a tab input', '<my-panel tab="a" (brnTabsChange)="x()"></my-panel>'],
		])('%s', async (_, template) => {
			tree.write(TEMPLATE, template);
			expect((await run()).status).toBe(HealthcheckStatus.Success);
			expect(await fix()).toBe(template);
		});

		it('only the tabs that say it, when a file has both', () => {
			const found = findTabsActivationMigrations(
				[
					`<hlm-tabs tab="a" activationMode="manual"><hlm-tabs-list></hlm-tabs-list></hlm-tabs>`,
					`<hlm-tabs tab="b"><hlm-tabs-list></hlm-tabs-list></hlm-tabs>`,
					`<hlm-tabs tab="c"><hlm-tabs-list activateOnFocus></hlm-tabs-list></hlm-tabs>`,
				].join('\n'),
			);
			expect(found.map((finding) => [finding.line, finding.found])).toEqual([[2, '<hlm-tabs']]);
		});

		it('tabs whose own list says nothing, though the list of the next tabs says activateOnFocus', () => {
			const found = findTabsActivationMigrations(
				`<div brnTabs="a"></div>\n<div brnTabs="b"><div brnTabsList [activateOnFocus]="true"></div></div>`,
			);
			expect(found.map((finding) => finding.line)).toEqual([1]);
		});
	});

	describe('applies when the new tabs do', () => {
		it('is skipped on 1.x for a project that does not use tabs-next, and changes nothing', async () => {
			setBrainVersion('^1.11.0');
			tree.write(
				COMPONENT,
				`${ONE_X}@Component({ templateUrl: './example.component.html' })\nexport class Example {}\n`,
			);
			tree.write(TEMPLATE, '<hlm-tabs tab="a"></hlm-tabs>');

			const report = await run();

			expect(report.status).toBe(HealthcheckStatus.Skipped);
			expect(report.reason).toContain('select on focus by default');
			expect(await fix()).toBe('<hlm-tabs tab="a"></hlm-tabs>');
		});

		it('on 1.x, rewrites the template of a component that imports tabs-next and no other', async () => {
			setBrainVersion('^1.11.0');
			const other = 'libs/my-lib/src/other.component.html';
			tree.write(
				COMPONENT,
				`${NEXT}@Component({ templateUrl: './example.component.html' })\nexport class Example {}\n`,
			);
			tree.write(TEMPLATE, '<hlm-tabs tab="a"></hlm-tabs>');
			tree.write('libs/my-lib/src/other.component.ts', `${ONE_X}export class Other {}\n`);
			tree.write(other, '<hlm-tabs tab="a"></hlm-tabs>');

			expect((await run()).status).toBe(HealthcheckStatus.Failure);
			expect(await fix()).toBe('<hlm-tabs activationMode="automatic" tab="a"></hlm-tabs>');
			expect(tree.read(other, 'utf-8')).toBe('<hlm-tabs tab="a"></hlm-tabs>');
		});

		it('runs on a 2.0 prerelease', async () => {
			setBrainVersion('2.0.0-next.3');
			tree.write(TEMPLATE, '<div brnTabs="a"></div>');

			expect((await run()).status).toBe(HealthcheckStatus.Failure);
		});
	});
	describe('runs once, for a workspace that comes from 1.x', () => {
		const BARE = '<hlm-tabs tab="a"></hlm-tabs>';
		const applied = () =>
			tree.exists('components.json') ? readJson(tree, 'components.json').appliedMigrations : undefined;

		it('flags and fixes an upgrading workspace, records it, and is clean on the second run', async () => {
			writeJson(tree, 'components.json', { componentsPath: 'libs/ui' });
			tree.write(TEMPLATE, BARE);

			const first = await run();
			expect(first.status).toBe(HealthcheckStatus.Failure);
			expect(first.fixable).toBe(true);
			expect(applied()).toBeUndefined();

			expect(await fix()).toBe('<hlm-tabs activationMode="automatic" tab="a"></hlm-tabs>');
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
				appliedMigrations: ['accordion-arrow-keys', 'resizable-sizes', 'tabs-activation'],
			});
			tree.write(TEMPLATE, BARE);
			tree.write(COMPONENT, `${NEXT}@Component({ template: '<div brnTabs="a"></div>' })\nexport class Example {}\n`);

			const report = await run();

			expect(report.status).toBe(HealthcheckStatus.Skipped);
			expect(report.issues).toBeUndefined();
			expect(await fix()).toBe(BARE);
			expect(tree.read(COMPONENT, 'utf-8')).toContain('<div brnTabs="a"></div>');
		});

		it('records nothing on 1.x, where only the files that import tabs-next are handled', async () => {
			setBrainVersion('^1.11.0');
			tree.write(
				COMPONENT,
				`${NEXT}@Component({ templateUrl: './example.component.html' })\nexport class Example {}\n`,
			);
			tree.write(TEMPLATE, BARE);

			expect((await run()).status).toBe(HealthcheckStatus.Failure);
			expect(await fix()).toBe('<hlm-tabs activationMode="automatic" tab="a"></hlm-tabs>');
			expect(applied()).toBeUndefined();

			setBrainVersion('^2.0.0');
			const rest = 'libs/my-lib/src/rest.component.html';
			tree.write(rest, BARE);
			expect((await run()).status).toBe(HealthcheckStatus.Failure);
			await fix();
			expect(tree.read(rest, 'utf-8')).toBe('<hlm-tabs activationMode="automatic" tab="a"></hlm-tabs>');
			expect(applied()).toEqual(['tabs-activation']);
		});
	});
});
