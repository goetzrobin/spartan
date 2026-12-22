import { readJson, type Tree, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BRAIN_WITH_FLOATING_UI, FLOATING_UI } from '../../base/lib/floating-ui';
import { FLOATING_UI_VERSION } from '../../base/versions';
import { HealthcheckStatus } from '../healthchecks';
import { runHealthcheck } from '../utils/runner';
import { fixable } from './fixable.test';
import { floatingUiHealthcheck } from './floating-ui';

const ALIAS = '@spartan-ng/helm';
const BRAIN = join(__dirname, '../../../../../brain');

/** The 2.x brain libraries whose code imports floating-ui, on their own or through another library. Types do not count. */
function librariesWithFloatingUi(): string[] {
	const names = readdirSync(BRAIN).filter((name) => existsSync(join(BRAIN, name, 'ng-package.json')));
	const sources = new Map(
		names.map((name) => [
			name,
			readdirSync(join(BRAIN, name, 'src'), { recursive: true, encoding: 'utf-8' })
				.filter((file) => file.endsWith('.ts') && !/\.(spec|test|stories)\.ts$/.test(file))
				.map((file) => readFileSync(join(BRAIN, name, 'src', file), 'utf-8'))
				.join('\n')
				.replace(/(?:import|export) type [^;]*;/g, ''),
		]),
	);
	const found = new Set(names.filter((name) => sources.get(name)?.includes(`from '${FLOATING_UI}'`)));
	for (let size = -1; size !== found.size;) {
		size = found.size;
		for (const [name, text] of sources) {
			if ([...found].some((other) => text.includes(`from '@spartan-ng/brain/${other}'`))) found.add(name);
		}
	}
	return [...found].filter((name) => name.endsWith('-next')).map((name) => name.replace(/-next$/, ''));
}

describe('Floating UI', () => {
	let tree: Tree;
	const status = async () => (await runHealthcheck(tree, floatingUiHealthcheck, ALIAS)).status;
	const setPackages = (brain: string, others: Record<string, string> = {}) =>
		writeJson(tree, 'package.json', { dependencies: { '@spartan-ng/brain': brain, ...others } });

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
		setPackages('^2.0.0');
	});

	it('names every 2.x brain library that needs it', () => {
		expect([...BRAIN_WITH_FLOATING_UI].sort()).toEqual(librariesWithFloatingUi().sort());
	});

	it.each(['@spartan-ng/brain/tooltip', '@spartan-ng/helm/dropdown-menu'])(
		'adds the package when a file imports %s',
		async (library) => {
			tree.write('app/page.ts', `import { X } from '${library}';`);
			expect(await status()).toBe(HealthcheckStatus.Failure);

			await fixable(floatingUiHealthcheck).fix(tree, { importAlias: ALIAS });

			expect(readJson(tree, 'package.json').dependencies[FLOATING_UI]).toBe(FLOATING_UI_VERSION);
			expect(await status()).toBe(HealthcheckStatus.Success);
		},
	);

	it('keeps the version a workspace has', async () => {
		setPackages('^2.0.0', { [FLOATING_UI]: '1.6.0' });
		tree.write('app/page.ts', `import { X } from '@spartan-ng/brain/popover';`);

		expect(await status()).toBe(HealthcheckStatus.Success);
	});

	it('has nothing to add for a library that opens no popup', async () => {
		tree.write('app/page.ts', `import { X } from '@spartan-ng/brain/tabs';`);

		expect(await status()).toBe(HealthcheckStatus.Success);
	});

	it('looks only at the 2.x entry points before brain 2.0', async () => {
		setPackages('^1.11.3');
		tree.write('app/page.ts', `import { X } from '@spartan-ng/brain/popover';`);
		expect(await status()).toBe(HealthcheckStatus.Success);

		tree.write('app/page.ts', `import { X } from '@spartan-ng/brain/popover-next';`);
		expect(await status()).toBe(HealthcheckStatus.Failure);
	});
});
