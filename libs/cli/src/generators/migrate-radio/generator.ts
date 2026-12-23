import { formatFiles, type Tree } from '@nx/devkit';
import { visitFiles } from '../../utils/visit-files';
import { toHelmElements } from '../healthcheck/utils/helm-attribute-elements';
import { type BrainDirective, removeUnusedBrainImport } from '../healthcheck/utils/unused-brain-import';
import type { MigrateRadioGeneratorSchema } from './schema';

export async function migrateRadioGenerator(tree: Tree, { skipFormat }: MigrateRadioGeneratorSchema) {
	replaceSelector(tree);
	removeUnusedBrainImport(tree, BRN_RADIO);
	renameHelmDirective(tree);

	if (!skipFormat) {
		await formatFiles(tree);
	}
}

/** `<brn-radio hlm>` is `<hlm-radio>`. A `<brn-radio>` without `hlm` is the brain radio, in 1.x and in 2.0. */
function replaceSelector(tree: Tree) {
	visitFiles(tree, '.', (path) => {
		if (!path.endsWith('.html') && !path.endsWith('.ts')) {
			return;
		}

		const content = tree.read(path, 'utf-8');

		if (!content) {
			return;
		}

		const migrated = toHelmElements(content, 'brn-radio', 'hlm');

		if (migrated !== content) tree.write(path, migrated);
	});
}

const BRN_RADIO: BrainDirective = {
	name: 'BrnRadioComponent',
	entry: /^@spartan-ng\/(?:brain\/radio-group|ui-radiogroup-brain)$/,
	usage: /<brn-radio(?![\w-])/,
};

function renameHelmDirective(tree: Tree) {
	visitFiles(tree, '/', (path) => {
		if (!path.endsWith('.ts')) return;
		const content = tree.read(path, 'utf-8') ?? '';

		if (content.includes('@spartan-ng/brain/radio-group') || content.includes('@spartan-ng/ui-radiogroup-helm')) {
			const updated = content.replaceAll('HlmRadioDirective', 'HlmRadioComponent');
			if (updated !== content) tree.write(path, updated);
		}
	});
}

export default migrateRadioGenerator;
