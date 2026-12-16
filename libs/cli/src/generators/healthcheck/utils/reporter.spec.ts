import { type Tree, logger } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import { printReport } from './reporter';
import { runHealthcheck } from './runner';

it('prints the detail lines of an issue below its text', async () => {
	const tree: Tree = createTreeWithEmptyWorkspace();
	const healthcheck: Healthcheck = {
		name: 'Example',
		detect: (_, failure) => failure('a.html:1 first\n  second\n  third', HealthcheckSeverity.Error, false),
	};
	const log = vi.spyOn(logger, 'log').mockImplementation(() => undefined);

	printReport(await runHealthcheck(tree, healthcheck, '@spartan-ng/helm'));

	expect(log.mock.calls[1][0]).toMatch(/^\t\t .* a\.html:1 first\n\t\t {3}second\n\t\t {3}third$/);
	log.mockRestore();
});
