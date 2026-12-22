import { formatFiles, type Tree } from '@nx/devkit';
import { type BrainToHelm, migrateBrainToHelm } from '../healthcheck/utils/brain-to-helm';
import { mayBeOn2 } from '../healthcheck/utils/code-of-1x';
import type { MigrateBrnToggleGroupGeneratorSchema } from './schema';

/** `<brn-toggle-group hlm>` becomes `<hlm-toggle-group>`. The 1.x group has `type`, where 2.0 kept `multiple`. */
export const toggleGroupOf = (tree: Tree): BrainToHelm => ({
	library: 'toggle-group',
	classes: ['BrnToggleGroup', 'BrnToggleGroupItem', 'BrnToggleGroupImports'],
	helm: ['HlmToggleGroup', 'HlmToggleGroupImports'],
	helmItems: ['HlmToggleGroupItem'],
	uses: /<brn-toggle-group\b|(?<![\w"'=-])brnToggleGroup(?:Item)?(?![\w-])/,
	convert: ({ name, start, attributes }) => {
		if (name !== 'brn-toggle-group') return null;
		const multiple = attributes.find(({ raw, value }) => raw === 'multiple' && (value === 'true' || value === 'false'));
		const type = `type="${multiple?.value === 'true' ? 'multiple' : 'single'}"`;
		return [
			{ start: start + 1, end: start + 1 + name.length, text: 'hlm-toggle-group' },
			...(multiple === undefined || mayBeOn2(tree) ? [] : [{ start: multiple.start, end: multiple.end, text: type }]),
		];
	},
	isHelm: (file) => file.endsWith('hlm-toggle-group.ts') || file.endsWith('hlm-toggle-group-item.ts'),
});

export async function migrateBrnToggleGroupGenerator(tree: Tree, { skipFormat }: MigrateBrnToggleGroupGeneratorSchema) {
	for (const [file, contents] of migrateBrainToHelm(tree, toggleGroupOf(tree)).changed) tree.write(file, contents);

	if (!skipFormat) {
		await formatFiles(tree);
	}
}

export default migrateBrnToggleGroupGenerator;
