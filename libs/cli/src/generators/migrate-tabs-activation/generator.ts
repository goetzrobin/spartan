import { formatFiles, logger, type Tree } from '@nx/devkit';
import { migrateTabsActivation } from '../healthcheck/healthchecks/tabs-2';
import type { MigrateTabsActivationGeneratorSchema } from './schema';

/**
 * Writes activationMode="automatic" on every tabs (brnTabs, hlmTabs, hlm-tabs) that says nothing
 * about activation, so tabs written for 1.x keep selecting the tab that receives focus. Tabs that set
 * activationMode, or whose list sets activateOnFocus, are left alone. A component that applies the
 * tabs through hostDirectives is rewritten where it is used when it exposes the input, and reported
 * when it does not. Called by hand it runs whatever
 * components.json records; the health check runs it once, for a workspace that comes from 1.x.
 */
export async function migrateTabsActivationGenerator(
	tree: Tree,
	{ skipFormat }: MigrateTabsActivationGeneratorSchema,
): Promise<void> {
	const { changed, reports } = migrateTabsActivation(tree, true);
	for (const file of changed) logger.info(`Wrote the automatic activation mode in ${file}`);
	for (const report of reports) logger.warn(report);

	if (!skipFormat) {
		await formatFiles(tree);
	}
}

export default migrateTabsActivationGenerator;
