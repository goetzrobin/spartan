import type { Tree } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { HealthcheckStatus } from '../healthchecks';
import { runHealthcheck } from '../utils/runner';
import { hlmDialogRootRefsHealthcheck } from './hlm-dialog-root-refs';

const HELM = join(__dirname, '../../../../../helm');
const FILE = 'apps/app/src/app/app.html';

describe('hlm-dialog-root-refs healthcheck', () => {
	let tree: Tree;

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
		for (const name of ['dialog', 'sheet']) {
			tree.write(
				`libs/ui/${name}/src/lib/hlm-${name}.ts`,
				readFileSync(join(HELM, `${name}/src/lib/hlm-${name}.ts`), 'utf-8'),
			);
		}
	});

	it('names the export of bare refs and drops empty overlays, and moves nothing', async () => {
		tree.write(
			FILE,
			`<hlm-dialog #dialog class="block">\n\t<hlm-dialog-overlay />\n\t<button>x</button>\n</hlm-dialog>\n<hlm-sheet #sheet></hlm-sheet>\n`,
		);

		const report = await runHealthcheck(tree, hlmDialogRootRefsHealthcheck, '@spartan-ng/helm');
		expect(report.status).toBe(HealthcheckStatus.Failure);
		expect(report.fixable).toBe(true);

		if (!('fix' in hlmDialogRootRefsHealthcheck)) throw new Error('Expected the health check to be fixable.');
		await hlmDialogRootRefsHealthcheck.fix(tree, { importAlias: '@spartan-ng/helm' });

		expect(tree.read(FILE, 'utf-8')).toBe(
			`<hlm-dialog #dialog="hlmDialog" class="block">\n\t<button>x</button>\n</hlm-dialog>\n<hlm-sheet #sheet="hlmSheet"></hlm-sheet>\n`,
		);
		expect((await runHealthcheck(tree, hlmDialogRootRefsHealthcheck, '@spartan-ng/helm')).status).toBe(
			HealthcheckStatus.Success,
		);
	});

	it('passes when every ref names its export', async () => {
		tree.write(FILE, `<hlm-dialog #dialog="hlmDialog"><button>x</button></hlm-dialog>\n`);
		const report = await runHealthcheck(tree, hlmDialogRootRefsHealthcheck, '@spartan-ng/helm');
		expect(report.status).toBe(HealthcheckStatus.Success);
	});
});
