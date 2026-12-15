import { formatFiles, logger, type Tree } from '@nx/devkit';
import { getImportAlias } from '../../utils/config';
import { migrateFieldForms } from '../healthcheck/healthchecks/field-2';
import type { MigrateFieldFormsGeneratorSchema } from './schema';

/**
 * Moves the imports of the 1.x field, forms, label, input and textarea to field-next,
 * form-control-next, input-next, label-next and textarea-next, rewrites
 * provideErrorStateMatcher(ShowOnDirtyErrorStateMatcher) as the onChange validation mode, removes BrnFieldControlDescribedBy, writes brnLabel as brnFieldLabel, and
 * adds the onBlur validation mode to the application config so the fields keep the 1.x error timing.
 * Reports what it cannot rewrite. Called by hand it runs whatever components.json records; the health
 * check runs it once, for a workspace that comes from 1.x.
 */
export async function migrateFieldFormsGenerator(
	tree: Tree,
	{ skipFormat, angularCli }: MigrateFieldFormsGeneratorSchema & { angularCli?: boolean },
): Promise<void> {
	const importAlias = await getImportAlias(tree, angularCli ?? false);
	const { changed, reports } = migrateFieldForms(tree, importAlias, true);
	for (const file of changed) logger.info(`Migrated the 1.x field, forms, label, input and textarea code in ${file}`);
	for (const report of reports) logger.warn(report);

	if (!skipFormat) {
		await formatFiles(tree);
	}
}

export default migrateFieldFormsGenerator;
