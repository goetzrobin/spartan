import { formatFiles, type Tree } from '@nx/devkit';
import { visitFiles } from '../../utils/visit-files';
import { mayBeOn2 } from '../healthcheck/utils/code-of-1x';
import { toHelmElements } from '../healthcheck/utils/helm-attribute-elements';
import { type BrainDirective, removeUnusedBrainImport } from '../healthcheck/utils/unused-brain-import';
import type { MigrateSeparatorGeneratorSchema } from './schema';

export async function migrateSeparatorGenerator(tree: Tree, { skipFormat }: MigrateSeparatorGeneratorSchema) {
	updateImports(tree, replaceSelector(tree));

	if (!skipFormat) {
		await formatFiles(tree);
	}
}

/**
 * `<brn-separator hlmSeparator>` is `<hlm-separator>`. A `<brn-separator>` without `hlmSeparator` is the brain separator,
 * in 1.x and in 2.0. Returns the files it changed.
 */
function replaceSelector(tree: Tree): Set<string> {
	const changed = new Set<string>();
	visitFiles(tree, '.', (path) => {
		if (!path.endsWith('.html') && !path.endsWith('.ts')) {
			return;
		}

		const content = tree.read(path, 'utf-8');

		if (!content) {
			return;
		}

		const migrated = toHelmElements(content, 'brn-separator', 'hlmSeparator');

		if (migrated === content) return;
		tree.write(path, migrated);
		changed.add(path);
	});
	return changed;
}

const BRN_SEPARATOR: BrainDirective = {
	name: 'BrnSeparator',
	entry: /^@spartan-ng\/(?:brain\/separator|ui-separator-brain)$/,
	usage: /<brn-separator(?![\w-])|\sbrnSeparator(?![\w-])/,
};

/**
 * Removes the BrnSeparator import, which only the replaced elements needed. On 2.0 a component without such an element
 * has the import for something else.
 */
function updateImports(tree: Tree, changed: ReadonlySet<string>) {
	const isOn2 = mayBeOn2(tree);
	removeUnusedBrainImport(
		tree,
		BRN_SEPARATOR,
		([file, ...templates]) =>
			!file.endsWith('hlm-separator.ts') && (!isOn2 || [file, ...templates].some((path) => changed.has(path))),
	);
}

export default migrateSeparatorGenerator;
