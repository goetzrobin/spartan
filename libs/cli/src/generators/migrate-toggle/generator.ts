import { formatFiles, type Tree } from '@nx/devkit';
import { type BrainToHelm, migrateBrainToHelm } from '../healthcheck/utils/brain-to-helm';
import type { MigrateToggleGeneratorSchema } from './schema';

/** `<button brnToggle hlm>` becomes `<button hlmToggle>`. */
export const TOGGLE: BrainToHelm = {
	library: 'toggle',
	classes: ['BrnToggle', 'BrnToggleImports'],
	helm: ['HlmToggle', 'HlmToggleImports'],
	helmItems: [],
	uses: /(?<![\w"'=-])brnToggle(?![\w-])/,
	convert: ({ attributes }) => {
		const brain = attributes.find(({ raw }) => raw === 'brnToggle');
		const isRead = attributes.some(({ kind, value }) => kind === 'ref' && value === 'brnToggle');
		return brain === undefined || isRead ? null : [{ start: brain.start, end: brain.nameEnd, text: 'hlmToggle' }];
	},
	isHelm: (file) => file.endsWith('hlm-toggle.ts') || file.endsWith('hlm-toggle-item.ts'),
};

export async function migrateToggleGenerator(tree: Tree, { skipFormat }: MigrateToggleGeneratorSchema) {
	for (const [file, contents] of migrateBrainToHelm(tree, TOGGLE).changed) tree.write(file, contents);

	if (!skipFormat) {
		await formatFiles(tree);
	}
}

export default migrateToggleGenerator;
