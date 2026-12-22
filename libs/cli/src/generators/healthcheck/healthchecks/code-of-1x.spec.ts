import { logger, readJson, type Tree, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { HELM_FILES_KEY } from '../../../utils/helm-files';
import { healthcheckGenerator } from '../generator';
import type { Healthcheck } from '../healthchecks';
import { runHealthcheck } from '../utils/runner';
import { brainCollapsibleHealthcheck } from './brn-collapsible';
import { brnSelectHealthcheck } from './brn-select';
import { brainToggleHealthcheck } from './brn-toggle';
import { brainToggleGroup2Healthcheck } from './brn-toggle-group-2';
import { fixable } from './fixable.test';
import { helmMenuHealthcheck } from './hlm-menu';

const ALIAS = '@spartan-ng/helm';
const FILE = 'app/part.ts';

const component = (imports: string, used: string, template: string) =>
	`${imports}\n@Component({\n\timports: [${used}],\n\ttemplate: \`${template}\`,\n})\nexport class Part {}\n`;

describe('the fixes of names that 1.x renamed', () => {
	let tree: Tree;

	const setBrain = (version: string) =>
		writeJson(tree, 'package.json', {
			dependencies: { '@spartan-ng/brain': version },
			devDependencies: { '@spartan-ng/cli': '^2.0.0' },
		});
	const read = (file = FILE) => tree.read(file, 'utf-8');
	const run = async (healthcheck: Healthcheck) => {
		const report = await runHealthcheck(tree, healthcheck, ALIAS);
		await fixable(healthcheck).fix(tree, { importAlias: ALIAS });
		return report;
	};

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
		setBrain('^2.0.0');
	});

	const VALID: [string, Healthcheck, string][] = [
		[
			'a helm menubar copy the user owns',
			helmMenuHealthcheck,
			"import { BrnSubmenu } from '@spartan-ng/brain/menu';\nexport class HlmMenubar { parts = [BrnSubmenu]; }\n",
		],
		[
			'a helm collapsible copy the user owns',
			brainCollapsibleHealthcheck,
			"import { BrnCollapsiblePresence } from '@spartan-ng/brain/collapsible';\n@Directive({ hostDirectives: [BrnCollapsiblePresence] })\nexport class HlmCollapsiblePresence {}\n",
		],
		[
			'brain menu parts beside a helm menubar',
			helmMenuHealthcheck,
			component(
				"import { BrnMenuItem } from '@spartan-ng/brain/menu';\nimport { HlmMenubarImports } from '@spartan-ng/helm/menubar';",
				'BrnMenuItem, HlmMenubarImports',
				'<button brnMenuItem></button>',
			),
		],
		[
			'a brain collapsible panel beside the helm collapsible',
			brainCollapsibleHealthcheck,
			component(
				"import { BrnCollapsiblePanel } from '@spartan-ng/brain/collapsible';\nimport { HlmCollapsibleImports } from '@spartan-ng/helm/collapsible';",
				'BrnCollapsiblePanel, HlmCollapsibleImports',
				'<brn-collapsible></brn-collapsible>',
			),
		],
		[
			'brain select parts beside the helm select',
			brnSelectHealthcheck,
			component(
				"import { BrnSelectImports } from '@spartan-ng/brain/select';\nimport { HlmSelectImports } from '@spartan-ng/helm/select';",
				'BrnSelectImports, HlmSelectImports',
				'<brn-select></brn-select>',
			),
		],
		[
			'a brain toggle beside the helm toggle group',
			brainToggleHealthcheck,
			component(
				"import { BrnToggle } from '@spartan-ng/brain/toggle';\nimport { HlmToggleGroupImports } from '@spartan-ng/helm/toggle-group';",
				'BrnToggle, HlmToggleGroupImports',
				'<button brnToggle></button>',
			),
		],
		[
			'a brain toggle from a barrel',
			brainToggleHealthcheck,
			component("import { BrnToggle } from '@my/ui';", 'BrnToggle', '<button brnToggle></button>'),
		],
		[
			'a brain toggle group',
			brainToggleGroup2Healthcheck,
			component(
				"import { BrnToggleGroup } from '@spartan-ng/brain/toggle-group';",
				'BrnToggleGroup',
				'<div brnToggleGroup></div>',
			),
		],
	];

	it.each(VALID)('on brain 2.0 leave %s', async (_, healthcheck, code) => {
		tree.write(FILE, code);

		const report = await run(healthcheck);

		expect(report.issues).toBeUndefined();
		expect(read()).toBe(code);
	});

	it('leaves a copy marked as custom', async () => {
		const [, healthcheck, code] = VALID[0];
		tree.write(FILE, code);
		writeJson(tree, 'components.json', { importAlias: ALIAS, [HELM_FILES_KEY]: { [FILE]: 'custom' } });

		await run(healthcheck);

		expect(read()).toBe(code);
	});

	it.each<[string, Healthcheck, string, string]>([
		[
			'menu',
			helmMenuHealthcheck,
			"import { BrnMenuTrigger } from '@spartan-ng/brain/menu';",
			'<b [brnMenuTriggerFor]="m"></b>',
		],
		[
			'select',
			brnSelectHealthcheck,
			"import { BrnSelectImports } from '@spartan-ng/brain/select';",
			'<brn-select><hlm-option></hlm-option></brn-select>',
		],
		[
			'toggle',
			brainToggleHealthcheck,
			"import { BrnToggle } from '@spartan-ng/brain/toggle';\nimport { HlmToggle } from '@spartan-ng/helm/toggle';",
			'<button brnToggle hlm></button>',
		],
		[
			'toggle group',
			brainToggleGroup2Healthcheck,
			"import { BrnToggleGroup } from '@spartan-ng/brain/toggle-group';\nimport { HlmToggleGroup } from '@spartan-ng/helm/toggle-group';",
			'<brn-toggle-group hlm></brn-toggle-group>',
		],
	])('on brain 2.0 still migrate the %s code only 1.x had', async (_, healthcheck, imports, template) => {
		const names = [...imports.matchAll(/\{ (\w+) \}/g)].map(([, name]) => name).join(', ');
		tree.write(FILE, component(imports, names, template));

		const report = await run(healthcheck);

		expect(report.fixable).toBe(true);
		expect(read()).not.toContain(template);
	});

	describe('of the toggle', () => {
		const HELM = "import { HlmToggle } from '@spartan-ng/helm/toggle';";

		it.each(['"', "'"])('takes the import in %s quotes with the class', async (quote) => {
			setBrain('^1.11.3');
			const brain = `import { BrnToggle } from ${quote}@spartan-ng/brain/toggle${quote};`;
			tree.write(FILE, component(`${brain}\n${HELM}`, 'BrnToggle, HlmToggle', '<button brnToggle hlm></button>'));

			await run(brainToggleHealthcheck);

			expect(read()).toBe(component(HELM, 'HlmToggle', '<button hlmToggle></button>'));
		});

		it('keeps the class while the template has a brnToggle, and does not offer a fix', async () => {
			setBrain('^1.11.3');
			const code = component(
				"import { BrnToggle } from '@spartan-ng/brain/toggle';",
				'BrnToggle',
				'<button brnToggle></button>',
			);
			tree.write(FILE, code);

			const report = await run(brainToggleHealthcheck);

			expect(report.issues).toHaveLength(1);
			expect(report.fixable).toBe(false);
			expect(read()).toBe(code);
		});

		it('offers no fix for a host directive', async () => {
			setBrain('^1.11.3');
			tree.write(
				FILE,
				"import { BrnToggle } from '@spartan-ng/brain/toggle';\n@Directive({ hostDirectives: [BrnToggle] })\nexport class A {}\n",
			);

			expect((await run(brainToggleHealthcheck)).fixable).toBe(false);
		});

		it('reads the template file of the component', async () => {
			setBrain('^1.11.3');
			tree.write(
				FILE,
				`import { BrnToggle } from '@spartan-ng/brain/toggle';\n${HELM}\n@Component({ imports: [BrnToggle, HlmToggle], templateUrl: './view.html' })\nexport class A {}\n`,
			);
			tree.write('app/view.html', '<button brnToggle hlm></button><button brnToggle></button>');

			await run(brainToggleHealthcheck);

			expect(read('app/view.html')).toBe('<button hlmToggle></button><button brnToggle></button>');
			expect(read()).toContain('imports: [BrnToggle, HlmToggle]');
		});

		it('keeps the lines of the code after the template', async () => {
			setBrain('^1.11.3');
			const code = (tag: string) =>
				`${HELM}\n@Component({ imports: [HlmToggle], template: \`${tag}\` })\nexport class A {\n\t// the state\n\tpublic readonly on = signal(false);\n}\n`;
			tree.write(FILE, code('<input\n\tbrnToggle\n\thlm\n\t(x)="a > b" />'));

			await run(brainToggleHealthcheck);

			expect(read()).toBe(code('<input\n\thlmToggle\n\t(x)="a > b" />'));
		});
	});

	it('run before the version fix, so a run that raises brain migrates what it reports', async () => {
		setBrain('^1.11.3');
		tree.write(
			FILE,
			component(
				"import { BrnMenuTrigger, BrnMenuItem } from '@spartan-ng/brain/menu';",
				'BrnMenuTrigger',
				'<button [brnMenuTriggerFor]="menu"></button>',
			),
		);
		tree.write(
			'app/select.ts',
			component(
				"import { BrnSelectImports } from '@spartan-ng/brain/select';",
				'BrnSelectImports',
				'<brn-select></brn-select>',
			),
		);
		vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ version: '2.0.0' }) }));
		for (const level of ['info', 'log', 'warn'] as const) vi.spyOn(logger, level).mockImplementation(() => undefined);

		await healthcheckGenerator(tree, { skipFormat: true, autoFix: true });
		vi.unstubAllGlobals();
		vi.restoreAllMocks();

		expect(readJson(tree, 'package.json').dependencies['@spartan-ng/brain']).toBe('^2.0.0');
		expect(read()).toContain('[hlmDropdownMenuTrigger]');
		expect(read('app/select.ts')).toContain('<hlm-select>');
	});
});
