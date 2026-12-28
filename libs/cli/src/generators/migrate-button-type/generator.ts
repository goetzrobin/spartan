import { formatFiles, logger, type Tree } from '@nx/devkit';
import { BUTTON_TYPE_LIMIT, migrateButtonType } from '../healthcheck/healthchecks/button-type-2';
import type { MigrateButtonTypeGeneratorSchema } from './schema';

/**
 * Writes `type="submit"` on each `hlmBtn` and `brnButton` button, and each button with a tooltip, in a form that has
 * no type, so buttons written for 1.x keep submitting. The parts that set the type button in 1.x are left alone. Called by hand it runs whatever
 * components.json records; the health check runs it once, for a workspace that comes from 1.x.
 */
export async function migrateButtonTypeGenerator(
	tree: Tree,
	{ skipFormat }: MigrateButtonTypeGeneratorSchema,
): Promise<void> {
	const { changed, left } = migrateButtonType(tree, true);
	for (const file of changed) logger.info(`Wrote type="submit" in ${file}`);
	for (const { file, line, column, button, reason } of left) {
		logger.warn(
			`${file}:${line}:${column}: <button ${button}> has no type in a form. It may have submitted the form in 1.x, and the generator cannot tell whether it should: ${reason}. Fix: add \`type="submit"\` or \`type="button"\` by hand.`,
		);
	}
	logger.info(BUTTON_TYPE_LIMIT);

	if (!skipFormat) {
		await formatFiles(tree);
	}
}

export default migrateButtonTypeGenerator;
