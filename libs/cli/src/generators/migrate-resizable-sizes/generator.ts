import { formatFiles, logger, type Tree } from '@nx/devkit';
import { migrateResizableSizes } from '../healthcheck/healthchecks/resizable-2';
import type { MigrateResizableSizesGeneratorSchema } from './schema';

/**
 * Writes the numeric resizable panel sizes, which 1.x read as percentages, as percentages
 * ([defaultSize]="30" becomes defaultSize="30%"), and reports the bindings it cannot rewrite.
 * Called by hand it runs whatever components.json records; the health check runs it once, for a
 * workspace that comes from 1.x.
 */
export async function migrateResizableSizesGenerator(
	tree: Tree,
	{ skipFormat }: MigrateResizableSizesGeneratorSchema,
): Promise<void> {
	for (const report of migrateResizableSizes(tree, true)) logger.warn(report);

	if (!skipFormat) {
		await formatFiles(tree);
	}
}

export default migrateResizableSizesGenerator;
