import { formatFiles, logger, type Tree } from '@nx/devkit';
import { loadOrInitConfig } from '../../utils/config';
import { visitFiles } from '../../utils/visit-files';
import { migrateHelmLibrariesGenerator } from '../migrate-helm-libraries/generator';
import { legacyMinMaxTags } from './legacy-min-max';
import type { MigrateDatePickerMinMaxGeneratorSchema } from './schema';

export async function migrateDatePickerMinMaxGenerator(
	tree: Tree,
	{ skipFormat, angularCli }: MigrateDatePickerMinMaxGeneratorSchema,
) {
	// the new names need the helm library that has them; without a new name there is nothing to do
	if (!replaceLegacyMinMaxInputs(tree)) {
		logger.info('No date picker sets the renamed min/max inputs. Nothing was changed.');
		return;
	}

	const config = await loadOrInitConfig(tree, { angularCli: angularCli ?? false });

	await migrateHelmLibrariesGenerator(tree, {
		libraries: ['date-picker'],
		angularCli: angularCli ?? false,
		generateAs: config.generateAs ?? 'library',
		buildable: config.buildable ?? true,
		importAlias: config.importAlias,
		style: config.style,
	});

	if (!skipFormat) {
		await formatFiles(tree);
	}
}

/** Returns whether it renamed one. */
function replaceLegacyMinMaxInputs(tree: Tree): boolean {
	const tagsIn = legacyMinMaxTags(tree);
	let isRenamed = false;
	visitFiles(tree, '.', (path) => {
		if (!path.endsWith('.html') && !path.endsWith('.ts')) {
			return;
		}

		const content = tree.read(path, 'utf-8');

		if (!content) {
			return;
		}

		const renamed = content.replace(tagsIn(path), (tag) => renameLegacyMinMaxInputs(tag));

		if (renamed === content) return;
		tree.write(path, renamed);
		isRenamed = true;
	});
	return isRenamed;
}

function renameLegacyMinMaxInputs(tag: string) {
	return tag
		.replace(/(\s)\[min\](\s*=)/g, '$1[minDate]$2')
		.replace(/(\s)\[max\](\s*=)/g, '$1[maxDate]$2')
		.replace(/(\s)min(\s*=)/g, '$1minDate$2')
		.replace(/(\s)max(\s*=)/g, '$1maxDate$2');
}

export default migrateDatePickerMinMaxGenerator;
