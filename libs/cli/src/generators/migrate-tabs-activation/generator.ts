import { formatFiles, logger, type Tree } from '@nx/devkit';
import { migrateTabsActivation } from '../healthcheck/healthchecks/tabs-2';
import type { MigrateTabsActivationGeneratorSchema } from './schema';

/**
 * Writes activationMode="automatic" on every tabs (brnTabs, hlmTabs, hlm-tabs) that says nothing
 * about activation, so tabs written for 1.x keep selecting the tab that receives focus. Tabs that set
 * activationMode, or whose list sets activateOnFocus, are left alone. Called by hand it runs whatever
 * components.json records; the health check runs it once, for a workspace that comes from 1.x.
 */
export async function migrateTabsActivationGenerator(
	tree: Tree,
	{ skipFormat }: MigrateTabsActivationGeneratorSchema,
): Promise<void> {
	for (const file of migrateTabsActivation(tree, true)) logger.info(`Wrote activationMode="automatic" in ${file}`);

	if (!skipFormat) {
		await formatFiles(tree);
	}
}

export default migrateTabsActivationGenerator;
