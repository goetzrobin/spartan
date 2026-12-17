import { formatFiles, logger, type Tree } from '@nx/devkit';
import { migrateTabsActivation } from '../healthcheck/healthchecks/tabs-2';
import type { MigrateTabsActivationGeneratorSchema } from './schema';

/**
 * Moves the activation mode of every 1.x tabs (brnTabs, hlmTabs, hlm-tabs) to activateOnFocus on its list, so
 * tabs written for 1.x keep selecting the tab that receives focus. What it cannot decide from the template, and
 * a component whose hostDirectives have to change, is reported. Called by hand it runs whatever
 * components.json records; the health check runs it once, for a workspace that comes from 1.x.
 */
export async function migrateTabsActivationGenerator(
	tree: Tree,
	{ skipFormat }: MigrateTabsActivationGeneratorSchema,
): Promise<void> {
	const { changed, reports } = migrateTabsActivation(tree, true);
	for (const file of changed) logger.info(`Wrote activateOnFocus in ${file}`);
	for (const report of reports) logger.warn(report);

	if (!skipFormat) {
		await formatFiles(tree);
	}
}

export default migrateTabsActivationGenerator;
