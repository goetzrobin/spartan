import { formatFiles, type Tree } from '@nx/devkit';
import { visitFiles } from '../../utils/visit-files';
import { legacyIdTags } from './legacy-ids';
import type { MigrateInputIdGeneratorSchema } from './schema';

export async function migrateInputIdGenerator(tree: Tree, { skipFormat }: MigrateInputIdGeneratorSchema) {
	replaceLegacyInputIds(tree);

	if (!skipFormat) {
		await formatFiles(tree);
	}
}

function replaceLegacyInputIds(tree: Tree) {
	const tagsIn = legacyIdTags(tree);
	visitFiles(tree, '.', (path) => {
		if (!path.endsWith('.html') && !path.endsWith('.ts')) {
			return;
		}

		let content = tree.read(path, 'utf-8');

		if (!content) {
			return;
		}

		content = content.replace(tagsIn(path), (tag) => renameLegacyIdInputs(tag));

		tree.write(path, content);
	});
}

function renameLegacyIdInputs(tag: string) {
	return tag
		.replace(/(\s)\[id\](\s*=)/g, '$1[inputId]$2')
		.replace(/(\s)bind-id(\s*=)/g, '$1bind-inputId$2')
		.replace(/(\s)id(\s*=)/g, '$1inputId$2');
}

export default migrateInputIdGenerator;
