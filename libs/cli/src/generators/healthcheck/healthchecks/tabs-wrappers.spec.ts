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

	const WRAPPER = 'libs/my-lib/src/wrappers.ts';
	const USAGE = 'libs/my-lib/src/page.component.html';
	const applied = () =>
		tree.exists('components.json') ? readJson(tree, 'components.json').appliedMigrations : undefined;
	const wrapper = (selector: string, hosts: string, host: string, name = 'AppPart', entry = 'tabs-next') =>
		[
			`import { ${hosts} } from '@spartan-ng/brain/${entry}';`,
			`@Directive({ selector: '${selector}', hostDirectives: [${host}] })`,
			`export class ${name} {}`,
			``,
		].join('\n');

	describe('a wrapper of the tabs', () => {
		it('counts as the tabs where it is used, and is reported while it exposes the mode', async () => {
			tree.write(WRAPPER, wrapper('app-tabs', 'BrnTabs', `{ directive: BrnTabs, inputs: ['activationMode: mode'] }`));
			tree.write(
				USAGE,
				'<app-tabs><div brnTabsList></div></app-tabs>\n<app-tabs mode="manual"><div brnTabsList></div></app-tabs>',
			);

			const report = await run();
			expect(report.issues).toHaveLength(3);
			expect(report.issues?.[2].details).toContain(`${WRAPPER}:2 AppPart hosts BrnTabs: `);
			expect(report.issues?.[2].details).toContain('remove `activationMode` from the inputs');
			expect(report.issues?.[2].details).toContain(`[${TABS_WRAPPER_ROW}]`);

			const fixed =
				'<app-tabs><div brnTabsList activateOnFocus></div></app-tabs>\n<app-tabs><div brnTabsList [activateOnFocus]="false"></div></app-tabs>';
			expect(await fix(USAGE)).toBe(fixed);
			expect(applied()).toBeUndefined();
			expect((await run()).fixable).toBe(false);

			tree.write(WRAPPER, wrapper('app-tabs', 'BrnTabs', 'BrnTabs'));
			expect(await fix(USAGE)).toBe(fixed);
			expect(applied()).toEqual(['tabs-activation']);
		});

		it('counts as the tabs and needs no change when it exposes no mode', async () => {
			tree.write(WRAPPER, wrapper('[appTabs]', 'BrnTabs', 'BrnTabs'));
			tree.write(USAGE, '<nav appTabs><div brnTabsList></div></nav>');
			expect((await run()).issues).toHaveLength(1);
			expect(await fix(USAGE)).toBe('<nav appTabs><div brnTabsList activateOnFocus></div></nav>');
			expect(applied()).toEqual(['tabs-activation']);
		});

		it('is followed through a wrapper of a wrapper, with each alias on the way', async () => {
			tree.write(
				WRAPPER,
				[
					`import { HlmTabs } from '@spartan-ng/helm/tabs-next';`,
					`@Directive({ selector: 'mid-tabs', hostDirectives: [{ directive: HlmTabs, inputs: ['activationMode: mode'] }] })`,
					`export class MidTabs {}`,
					`@Directive({ selector: 'outer-tabs', hostDirectives: [{ directive: MidTabs, inputs: ['mode: activation'] }] })`,
					`export class OuterTabs {}`,
				].join('\n'),
			);
			tree.write(USAGE, '<outer-tabs activation="manual"><hlm-tabs-list></hlm-tabs-list></outer-tabs>');
			expect(await fix(USAGE)).toBe(
				'<outer-tabs><hlm-tabs-list [activateOnFocus]="false"></hlm-tabs-list></outer-tabs>',
			);
			expect((await run()).issues?.map((issue) => issue.details.split(': ')[0])).toEqual([
				`${WRAPPER}:2 MidTabs hosts HlmTabs`,
				`${WRAPPER}:4 OuterTabs hosts MidTabs`,
			]);
		});
	});

	describe('a wrapper of the tabs list', () => {
		const PAGE = '<hlm-tabs tab="a"><app-list></app-list></hlm-tabs>';

		it('gets the input under the name it exposes', async () => {
			tree.write(
				WRAPPER,
				wrapper('app-list', 'BrnTabsList', `{ directive: BrnTabsList, inputs: ['activateOnFocus: follow'] }`),
			);
			tree.write(USAGE, PAGE);
			expect(await fix(USAGE)).toBe('<hlm-tabs tab="a"><app-list follow></app-list></hlm-tabs>');
			expect(applied()).toEqual(['tabs-activation']);
		});

		it.each([
			['as a bare class', 'BrnTabsList'],
			['without the input', `{ directive: BrnTabsList, inputs: ['loopFocus'] }`],
		])('is reported when it hosts the list %s, until it exposes the input', async (_, host) => {
			tree.write(WRAPPER, wrapper('app-list', 'BrnTabsList', host));
			tree.write(USAGE, PAGE);
			const report = await run();
			expect(report.issues).toHaveLength(1);
			expect(report.issues?.[0].details).toContain('add `activateOnFocus` to the inputs');
			expect(await fix(USAGE)).toBe(PAGE);
			expect(applied()).toBeUndefined();

			tree.write(
				WRAPPER,
				wrapper('app-list', 'BrnTabsList', `{ directive: BrnTabsList, inputs: ['activateOnFocus'] }`),
			);
			expect(await fix(USAGE)).toBe('<hlm-tabs tab="a"><app-list activateOnFocus></app-list></hlm-tabs>');
			expect(applied()).toEqual(['tabs-activation']);
		});

		it('is reported when it is the helm list of the workspace, and nothing is written on it', async () => {
			tree.write(
				'libs/ui/tabs/src/lib/hlm-tabs-list.ts',
				wrapper('[hlmTabsList],hlm-tabs-list', 'BrnTabsList', 'BrnTabsList', 'HlmTabsList'),
			);
			tree.write(USAGE, '<hlm-tabs tab="a"><hlm-tabs-list></hlm-tabs-list></hlm-tabs>');
			expect(await fix(USAGE)).toBe('<hlm-tabs tab="a"><hlm-tabs-list></hlm-tabs-list></hlm-tabs>');
			const report = await run();
			expect(report.issues).toHaveLength(1);
			expect(report.issues?.[0].details).toContain('hlm-tabs-list.ts:2 HlmTabsList hosts BrnTabsList');
		});
	});

	it('leaves alone a class that hosts something else, or a BrnTabs it does not import', async () => {
		tree.write(WRAPPER, wrapper('app-list', 'BrnTabsTrigger', 'BrnTabsTrigger, { directive: BrnTabs }'));
		tree.write(USAGE, '<app-list></app-list>');
		expect((await run()).status).toBe(HealthcheckStatus.Success);
		expect(await fix(USAGE)).toBe('<app-list></app-list>');
	});

	it('on 1.x, handles wrappers of tabs-next wherever they are used, and ignores wrappers of the 1.x tabs', async () => {
		setBrainVersion('^1.11.0');
		tree.write(
			WRAPPER,
			wrapper('app-tabs', 'BrnTabs', 'BrnTabs') +
				wrapper('app-list', 'BrnTabsList', `{ directive: BrnTabsList, inputs: ['activateOnFocus'] }`, 'AppList'),
		);
		tree.write('libs/my-lib/src/old.ts', wrapper('old-list', 'BrnTabsList', 'BrnTabsList', 'OldList', 'tabs'));
		const rest = '<hlm-tabs tab="a"><old-list></old-list><hlm-tabs-list></hlm-tabs-list></hlm-tabs>';
		tree.write(USAGE, `<app-tabs><app-list></app-list></app-tabs>\n${rest}`);
		expect((await run()).issues).toHaveLength(1);
		expect(await fix(USAGE)).toBe(`<app-tabs><app-list activateOnFocus></app-list></app-tabs>\n${rest}`);
		expect(applied()).toBeUndefined();
	});
});
