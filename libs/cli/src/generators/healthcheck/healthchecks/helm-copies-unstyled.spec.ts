import { type Tree, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { unstyledHelmLibrary } from '../../base/lib/render-helm';
import { runHealthcheck } from '../utils/runner';
import { fixable } from './fixable.test';
import { hasHelmOfEarlierRelease, helmCopiesHealthcheck } from './helm-copies';

/** `hlm-kbd.ts` as the template in @spartan-ng/cli 1.5.0 has it: the placeholder of the style is still there. */
const TEMPLATE_OF_1_5 = `import { Directive } from '@angular/core';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: 'kbd[hlmKbd]',
	host: {
		'data-slot': 'kbd',
	},
})
export class HlmKbd {
	constructor() {
		classes(() => 'spartan-kbd pointer-events-none inline-flex items-center justify-center select-none');
	}
}
`;
const COPY = 'libs/ui/kbd/src/lib/hlm-kbd.ts';
const ALIAS = '@spartan-ng/helm';

describe('Helm copies that a release wrote without a style', () => {
	let tree: Tree;

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
		writeJson(tree, 'package.json', { dependencies: { '@spartan-ng/brain': '^2.0.0' } });
		writeJson(tree, 'components.json', { componentsPath: 'libs/ui', importAlias: ALIAS, style: 'nova' });
		writeJson(tree, 'tsconfig.base.json', {
			compilerOptions: { paths: { [`${ALIAS}/kbd`]: ['./libs/ui/kbd/src/index.ts'] } },
		});
		tree.write('libs/ui/kbd/src/index.ts', "export * from './lib/hlm-kbd';\n");
	});

	const issues = async () =>
		((await runHealthcheck(tree, helmCopiesHealthcheck, ALIAS)).issues ?? []).filter(({ details }) =>
			details.includes('hlm-kbd.ts'),
		);

	it('are known, and replaced with the helm of this CLI', async () => {
		tree.write(COPY, TEMPLATE_OF_1_5);

		expect((await issues()).map(({ details }) => details).join()).toContain('[helm-unchanged]');
		await fixable(helmCopiesHealthcheck).fix(tree, { importAlias: ALIAS });

		expect(tree.read(COPY, 'utf-8')).not.toContain('spartan-kbd');
		expect(await issues()).toEqual([]);
	});

	it('are kept when the user changed them', async () => {
		const changed = TEMPLATE_OF_1_5.replace('inline-flex', 'flex');
		tree.write(COPY, changed);

		await fixable(helmCopiesHealthcheck).fix(tree, { importAlias: ALIAS });

		expect(tree.read(COPY, 'utf-8')).toBe(changed);
		expect((await issues()).map(({ details }) => details).join()).toContain('[helm-unknown-original]');
	});

	it('of this CLI do not say that the workspace came from an earlier release', async () => {
		const { 'lib/hlm-kbd.ts': current } = await unstyledHelmLibrary('kbd', ALIAS);
		tree.write('libs/ui/kbd/src/index.ts', "export * from './lib/mine';\n");
		tree.write(COPY, current);

		expect(await hasHelmOfEarlierRelease(tree, ALIAS)).toBe(false);
	});
});
