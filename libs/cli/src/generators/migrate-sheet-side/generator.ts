import { formatFiles, logger, type Tree } from '@nx/devkit';
import { migrateSheetSide } from '../healthcheck/healthchecks/sheet-2';
import type { MigrateSheetSideGeneratorSchema } from './schema';

/**
 * Moves the side of every sheet (hlm-sheet, brn-sheet, brnSheet, hlmSheet) from its root to its
 * content, where the new sheet reads it, and writes side="top" on the content of a sheet that names
 * no side, so sheets written for 1.x keep opening where they did. A sheet whose content is in another
 * template, and a side on a trigger, are left for the health check to report. Called by hand it runs
 * whatever components.json records, and records the rewrite as applied; the health check runs it once,
 * for a workspace that comes from 1.x.
 */
export async function migrateSheetSideGenerator(
	tree: Tree,
	{ skipFormat }: MigrateSheetSideGeneratorSchema,
): Promise<void> {
	for (const file of migrateSheetSide(tree, true)) logger.info(`Wrote the side on the sheet content in ${file}`);

	if (!skipFormat) {
		await formatFiles(tree);
	}
}

export default migrateSheetSideGenerator;
