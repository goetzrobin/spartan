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
		const isOn2 = mayBeOn2(tree);
		const multiple = attributes.find((attribute) => attribute.name === 'multiple');
		const isFixed = multiple?.kind === 'plain' && [null, '', 'true', 'false'].includes(multiple.value);
		// the 1.x helm group has neither a bound multiple nor the output change
		if (!isOn2 && multiple !== undefined && !isFixed) return null;
		if (attributes.some((attribute) => attribute.name === 'change' && attribute.kind === 'output')) return null;
		const type = `type="${multiple?.value === 'false' ? 'single' : 'multiple'}"`;
		return [
			{ start: start + 1, end: start + 1 + name.length, text: 'hlm-toggle-group' },
			...(multiple === undefined || isOn2 ? [] : [{ start: multiple.start, end: multiple.end, text: type }]),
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
