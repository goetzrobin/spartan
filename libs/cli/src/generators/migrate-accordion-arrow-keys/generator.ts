import { formatFiles, logger, type Tree } from '@nx/devkit';
import { migrateAccordionArrowKeys } from '../healthcheck/healthchecks/accordion-2';
import type { MigrateAccordionArrowKeysGeneratorSchema } from './schema';

/**
 * Writes arrowKeyNavigation on every accordion (brnAccordion, hlmAccordion, hlm-accordion,
 * brn-accordion) that says nothing about it, so accordions written for 1.x keep moving focus between
 * their triggers with the arrow keys, Home, End, PageUp and PageDown. Accordions that set or bind
 * arrowKeyNavigation are left alone. Called by hand it runs whatever components.json records; the
 * health check runs it once, for a workspace that comes from 1.x.
 */
export async function migrateAccordionArrowKeysGenerator(
	tree: Tree,
	{ skipFormat }: MigrateAccordionArrowKeysGeneratorSchema,
): Promise<void> {
	for (const file of migrateAccordionArrowKeys(tree, true)) logger.info(`Wrote arrowKeyNavigation in ${file}`);

	if (!skipFormat) {
		await formatFiles(tree);
	}
}

export default migrateAccordionArrowKeysGenerator;
