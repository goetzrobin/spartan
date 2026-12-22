import { type Tree, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { helmDigest, recordHelmFiles } from '../../../utils/helm-files';
import { type Healthcheck, HealthcheckStatus, isHealthcheckFixable } from '../healthchecks';
import { runHealthcheck } from '../utils/runner';
import { brainCollapsibleHealthcheck } from './brn-collapsible';
import { brnInputOtpMaxLengthRename } from './brn-input-otp-max-length-rename';
import { brnSelectHealthcheck } from './brn-select';
import { brainToggleHealthcheck } from './brn-toggle';
import { helmMenuHealthcheck } from './hlm-menu';

const ALIAS = '@spartan-ng/helm';

const statusOf = async (tree: Tree, healthcheck: Healthcheck) =>
	(await runHealthcheck(tree, healthcheck, ALIAS)).status;

async function fix(tree: Tree, healthcheck: Healthcheck): Promise<void> {
	if (!isHealthcheckFixable(healthcheck)) throw new Error(`${healthcheck.name} has no fix`);
	await healthcheck.fix(tree, { importAlias: ALIAS });
}

const setBrain = (tree: Tree, version: string) =>
	writeJson(tree, 'package.json', { dependencies: { '@spartan-ng/brain': version } });

/** Each renamed 1.x library whose entry point has the same name in 2.0, with a 2.0 file that imports it. */
const LIBRARIES: [string, Healthcheck, string][] = [
	[
		'menu',
		helmMenuHealthcheck,
		`import { BrnMenuItem } from '@spartan-ng/brain/menu';\nexport const part = BrnMenuItem;\n`,
	],
	[
		'select',
		brnSelectHealthcheck,
		`import { BrnSelectImports } from '@spartan-ng/brain/select';\nexport const parts = [BrnSelectImports, 1];\n`,
	],
	[
		'toggle',
		brainToggleHealthcheck,
		`import { BrnToggle } from '@spartan-ng/brain/toggle';\nexport const part = BrnToggle;\n`,
	],
	[
		'collapsible',
		brainCollapsibleHealthcheck,
		`import { BrnCollapsiblePresence } from '@spartan-ng/brain/collapsible';\nexport const part = [BrnCollapsiblePresence, 'hlmCollapsible', 'HlmCollapsible'];\n`,
	],
];

describe('health checks of names that 1.x renamed', () => {
	let tree: Tree;

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
	});

	it.each(LIBRARIES)('should leave a recorded helm copy that imports brain/%s', async (name, healthcheck, copy) => {
		const path = `libs/ui/${name}/src/lib/hlm-new-part.ts`;
		setBrain(tree, '^2.0.0');
		tree.write(path, copy);
		recordHelmFiles(tree, { [path]: helmDigest(copy, ALIAS) });

		expect(await statusOf(tree, healthcheck)).toBe(HealthcheckStatus.Success);
		await fix(tree, healthcheck);
		expect(tree.read(path, 'utf-8')).toBe(copy);
	});

	it.each(LIBRARIES.filter(([name]) => name !== 'collapsible'))(
		'should leave a component on brain 2.0 that uses brain/%s without its helm parts',
		async (_, healthcheck, component) => {
			setBrain(tree, '^2.0.0');
			tree.write('app/src/app/part.ts', component);

			expect(await statusOf(tree, healthcheck)).toBe(HealthcheckStatus.Success);
			await fix(tree, healthcheck);
			expect(tree.read('app/src/app/part.ts', 'utf-8')).toBe(component);
		},
	);

	it.each(LIBRARIES.filter(([name]) => name !== 'collapsible'))(
		'should still flag brain/%s on brain 1.x',
		async (_, healthcheck, component) => {
			setBrain(tree, '^1.11.3');
			tree.write('app/src/app/part.ts', component);

			expect(await statusOf(tree, healthcheck)).toBe(HealthcheckStatus.Failure);
		},
	);

	it('should not take brnToggleGroup for brnToggle', async () => {
		tree.write('app/src/app/app.html', `<div #group="brnToggleGroup"></div>`);

		expect(await statusOf(tree, brainToggleHealthcheck)).toBe(HealthcheckStatus.Success);
	});

	it('should not flag an input otp whose length is bound to a maxLength property', async () => {
		tree.write('app/src/app/app.html', `<hlm-input-otp [length]="maxLength"></hlm-input-otp>`);

		expect(await statusOf(tree, brnInputOtpMaxLengthRename)).toBe(HealthcheckStatus.Success);
	});

	it.each(['[maxLength]="6"', 'maxLength="6"'])('should flag an input otp with %s', async (input) => {
		tree.write('app/src/app/app.html', `<hlm-input-otp\n\t${input}\n></hlm-input-otp>`);

		expect(await statusOf(tree, brnInputOtpMaxLengthRename)).toBe(HealthcheckStatus.Failure);
	});
});
