import { formatFiles, type Tree } from '@nx/devkit';
import { loadOrInitConfig } from '../../utils/config';
import { visitFiles } from '../../utils/visit-files';
import { codeOf2 } from '../healthcheck/utils/code-of-1x';
import { migrateHelmLibrariesGenerator } from '../migrate-helm-libraries/generator';
import type { MigrateDatePickerMinMaxGeneratorSchema } from './schema';

const datePickerSelectors = [
	'hlm-date-picker-multi',
	'hlm-date-range-picker',
	'hlm-month-year-picker',
	'hlm-date-picker',
];

const datePickerTagPattern = new RegExp(`<(?:${datePickerSelectors.join('|')})(?=[\\s/>])[^>]*>`, 'g');

export async function migrateDatePickerMinMaxGenerator(
	tree: Tree,
	{ skipFormat, angularCli }: MigrateDatePickerMinMaxGeneratorSchema,
) {
	// the new names need the helm library that has them; without a new name there is nothing to do
	if (!replaceLegacyMinMaxInputs(tree)) return;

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

/** 2.0 has `min` and `max` again. Returns whether it renamed one. */
function replaceLegacyMinMaxInputs(tree: Tree): boolean {
	const isCodeOf2 = codeOf2(tree);
	let isRenamed = false;
	visitFiles(tree, '.', (path) => {
		if ((!path.endsWith('.html') && !path.endsWith('.ts')) || isCodeOf2(path, 'date-picker')) {
			return;
		}

		const content = tree.read(path, 'utf-8');

		if (!content) {
			return;
		}

		datePickerTagPattern.lastIndex = 0;
		const renamed = content.replace(datePickerTagPattern, (tag) => renameLegacyMinMaxInputs(tag));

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
