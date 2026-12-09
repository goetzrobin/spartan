import { readJson, type Tree, updateJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { HealthcheckStatus } from '../healthchecks';
import { runHealthcheck } from '../utils/runner';
import { tabs2Healthcheck, TABS_WRAPPER_ROW } from './tabs-2';

describe('tabs activation mode healthcheck', () => {
	let tree: Tree;

	const setBrainVersion = (version: string) =>
		updateJson(tree, 'package.json', (json) => ({ ...json, dependencies: { '@spartan-ng/brain': version } }));
	const run = () => runHealthcheck(tree, tabs2Healthcheck, '@spartan-ng/helm');
	const fix = async (file: string) => {
		if (!('fix' in tabs2Healthcheck)) throw new Error('Expected the tabs healthcheck to be fixable.');
		await tabs2Healthcheck.fix(tree, { importAlias: '@spartan-ng/helm' });
		return tree.read(file, 'utf-8') ?? '';
	};

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
		setBrainVersion('^2.0.0');
	});

	describe('a wrapper that applies the tabs through hostDirectives', () => {
		const WRAPPER = 'libs/my-lib/src/app-tabs.ts';
		const USAGE = 'libs/my-lib/src/page.component.html';
		const applied = () =>
			tree.exists('components.json') ? readJson(tree, 'components.json').appliedMigrations : undefined;
		const wrapper = (hostDirectives: string, selector = 'app-tabs', from = '@spartan-ng/brain/tabs-next') =>
			[
				`import { Directive } from '@angular/core';`,
				`import { BrnTabs } from '${from}';`,
				`@Directive({`,
				`	selector: '${selector}',`,
				`	hostDirectives: ${hostDirectives},`,
				`})`,
				`export class AppTabs {}`,
				``,
			].join('\n');
		const EXPOSED = `[{ directive: BrnTabs, inputs: ['brnTabs: value', 'activationMode'] }]`;

		it('rewrites the usages of a wrapper that exposes activationMode, in other files and in its own', async () => {
			tree.write(
				WRAPPER,
				`${wrapper(EXPOSED)}@Component({ template: '<app-tabs value="x"></app-tabs>' })\nexport class Demo {}\n`,
			);
			tree.write(USAGE, '<app-tabs value="a"></app-tabs>\n<app-tabs value="b" activationMode="manual"></app-tabs>');

			const report = await run();
			expect(report.status).toBe(HealthcheckStatus.Failure);
			expect(report.fixable).toBe(true);
			expect(report.issues).toHaveLength(2);

			expect(await fix(USAGE)).toBe(
				'<app-tabs activationMode="automatic" value="a"></app-tabs>\n<app-tabs value="b" activationMode="manual"></app-tabs>',
			);
			expect(tree.read(WRAPPER, 'utf-8')).toContain('<app-tabs activationMode="automatic" value="x"></app-tabs>');
			expect(applied()).toEqual(['tabs-activation']);
		});

		it('writes the alias the wrapper exposes the input under, and leaves a usage that binds it', async () => {
			tree.write(WRAPPER, wrapper(`[{ directive: BrnTabs, inputs: ['activationMode: mode'] }]`, '[appTabs]'));
			tree.write(
				USAGE,
				'<nav appTabs></nav>\n<nav appTabs [mode]="mode()"></nav>\n<nav appTabs activationMode="x"></nav>',
			);

			expect(await fix(USAGE)).toBe(
				'<nav appTabs mode="automatic"></nav>\n<nav appTabs [mode]="mode()"></nav>\n<nav appTabs mode="automatic" activationMode="x"></nav>',
			);
		});

		it('follows a wrapper of the helm tabs, and a wrapper of a wrapper with each alias on the way', async () => {
			tree.write(
				WRAPPER,
				[
					`import { HlmTabs } from '@spartan-ng/helm/tabs-next';`,
					`@Directive({ selector: 'mid-tabs', hostDirectives: [{ directive: HlmTabs, inputs: ['tab', 'activationMode: mode'] }] })`,
					`export class MidTabs {}`,
				].join('\n'),
			);
			tree.write(
				'libs/my-lib/src/outer-tabs.ts',
				[
					`import { MidTabs } from './app-tabs';`,
					`@Component({ selector: 'outer-tabs', template: '', hostDirectives: [{ directive: MidTabs, inputs: ['mode: activation'] }] })`,
					`export class OuterTabs {}`,
					`@Component({ selector: 'closed-tabs', template: '', hostDirectives: [MidTabs] })`,
					`export class ClosedTabs {}`,
				].join('\n'),
			);
			tree.write(USAGE, '<mid-tabs tab="a" />\n<outer-tabs />\n<closed-tabs />');

			const report = await run();
			expect(report.issues?.map((issue) => issue.details.split(': ')[0])).toEqual([
				`${USAGE}:1 <mid-tabs`,
				`${USAGE}:2 <outer-tabs`,
				'libs/my-lib/src/outer-tabs.ts:4 ClosedTabs hosts MidTabs',
			]);
			expect(await fix(USAGE)).toBe(
				'<mid-tabs mode="automatic" tab="a" />\n<outer-tabs activation="automatic" />\n<closed-tabs />',
			);
		});

		it.each([
			['as a bare class', '[BrnTabs]'],
			['without the input', `[{ directive: BrnTabs, inputs: ['brnTabs: value', 'orientation'] }]`],
			['without inputs', '[{ directive: BrnTabs }]'],
		])(
			'reports a wrapper that hosts the tabs %s, and holds the record back until it exposes the input',
			async (_, host) => {
				tree.write(WRAPPER, wrapper(host));
				tree.write(USAGE, '<app-tabs></app-tabs>\n<hlm-tabs tab="a"></hlm-tabs>');

				const report = await run();
				expect(report.status).toBe(HealthcheckStatus.Failure);
				expect(report.issues).toHaveLength(2);
				expect(report.issues?.[1].details).toContain(`${WRAPPER}:5 AppTabs hosts BrnTabs: `);
				expect(report.issues?.[1].details).toContain("Add 'activationMode' to the inputs");
				expect(report.issues?.[1].details).toContain(`[${TABS_WRAPPER_ROW}]`);

				expect(await fix(USAGE)).toBe(
					'<app-tabs></app-tabs>\n<hlm-tabs activationMode="automatic" tab="a"></hlm-tabs>',
				);
				expect(applied()).toBeUndefined();
				const again = await run();
				expect(again.status).toBe(HealthcheckStatus.Failure);
				expect(again.fixable).toBe(false);
				expect(again.issues).toHaveLength(1);

				tree.write(WRAPPER, wrapper(EXPOSED));
				expect(await fix(USAGE)).toContain('<app-tabs activationMode="automatic"></app-tabs>');
				expect(applied()).toEqual(['tabs-activation']);
				expect((await run()).status).toBe(HealthcheckStatus.Skipped);
			},
		);

		it('does not write on hlm-tabs when the helm tabs of the workspace hide the input', async () => {
			tree.write(
				'libs/ui/tabs/src/lib/hlm-tabs.ts',
				[
					`import { BrnTabs } from '@spartan-ng/brain/tabs';`,
					`@Directive({ selector: '[hlmTabs],hlm-tabs', hostDirectives: [{ directive: BrnTabs, inputs: ['brnTabs: tab'] }] })`,
					`export class HlmTabs {}`,
				].join('\n'),
			);
			tree.write(USAGE, '<hlm-tabs tab="a"></hlm-tabs>\n<div brnTabs="b"></div>');

			expect(await fix(USAGE)).toBe(
				'<hlm-tabs tab="a"></hlm-tabs>\n<div brnTabs="b" activationMode="automatic"></div>',
			);
			const report = await run();
			expect(report.issues).toHaveLength(1);
			expect(report.issues?.[0].details).toContain('libs/ui/tabs/src/lib/hlm-tabs.ts:2 HlmTabs hosts BrnTabs');
		});

		it('leaves alone a class that hosts something else, or a BrnTabs it does not import', async () => {
			tree.write(
				WRAPPER,
				[
					`import { BrnTabsList } from '@spartan-ng/brain/tabs';`,
					`@Directive({ selector: 'app-list', hostDirectives: [BrnTabsList, { directive: BrnTabs }] })`,
					`export class AppList {}`,
				].join('\n'),
			);
			tree.write(USAGE, '<app-list></app-list>');

			expect((await run()).status).toBe(HealthcheckStatus.Success);
			expect(await fix(USAGE)).toBe('<app-list></app-list>');
		});

		it('on 1.x, handles a wrapper of tabs-next wherever it is used, and ignores a wrapper of the 1.x tabs', async () => {
			setBrainVersion('^1.11.0');
			tree.write(WRAPPER, wrapper(EXPOSED));
			tree.write('libs/my-lib/src/old-tabs.ts', wrapper('[BrnTabs]', 'old-tabs', '@spartan-ng/brain/tabs'));
			tree.write(USAGE, '<app-tabs></app-tabs>\n<old-tabs></old-tabs>\n<hlm-tabs tab="a"></hlm-tabs>');

			const report = await run();
			expect(report.status).toBe(HealthcheckStatus.Failure);
			expect(report.issues).toHaveLength(1);
			expect(await fix(USAGE)).toBe(
				'<app-tabs activationMode="automatic"></app-tabs>\n<old-tabs></old-tabs>\n<hlm-tabs tab="a"></hlm-tabs>',
			);
			expect(applied()).toBeUndefined();
		});
	});
});
