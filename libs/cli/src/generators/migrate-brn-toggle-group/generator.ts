import { formatFiles, type Tree } from '@nx/devkit';
import { visitCodeOf1x } from '../healthcheck/utils/code-of-1x';
import type { MigrateBrnToggleGroupGeneratorSchema } from './schema';

/** 1.x styled the brain element with an `hlm` attribute, which 2.0 does not have. */
export const TOGGLE_GROUP_ONLY_IN_1X = /<brn-toggle-group\b[^>]*\shlm(?=[\s>])/;

export async function migrateBrnToggleGroupGenerator(tree: Tree, { skipFormat }: MigrateBrnToggleGroupGeneratorSchema) {
	updateImports(tree);
	replaceSelector(tree);

	if (!skipFormat) {
		await formatFiles(tree);
	}
}

/**
 * Update imports remove BrnToggleGroup import
 */
function updateImports(tree: Tree) {
	visitCodeOf1x(tree, TOGGLE_GROUP_ONLY_IN_1X, (path) => {
		// skip HlmToggleGroup itself
		if (path.endsWith('hlm-toggle-group.ts') || path.endsWith('hlm-toggle-group-item.ts')) {
			return;
		}

		const content = tree.read(path, 'utf-8');

		if (!content) {
			return;
		}

		if (content.includes("'@spartan-ng/brain/toggle-group';")) {
			const updatedContent = content
				// Handle `import { * } from '@spartan-ng/brain/toggle-group';` including multi-line imports
				.replace(/import\s*\{[^}]*\}\s*from\s*['"]@spartan-ng\/brain\/toggle-group['"];/g, '')
				// Remove `BrnToggleGroupItem` with optional comma and whitespace
				.replace(/BrnToggleGroupItem,?\s?/, '')
				// Remove `BrnToggleGroup` with optional comma and whitespace
				.replace(/BrnToggleGroup,?\s?/, '');

			tree.write(path, updatedContent);
		}
	});
}

function replaceSelector(tree: Tree) {
	// if the element is `<brn-toggle-group hlm` then we need to replace it with `<hlm-toggle-group`
	visitCodeOf1x(tree, TOGGLE_GROUP_ONLY_IN_1X, (path) => {
		if (!path.endsWith('.html') && !path.endsWith('.ts')) {
			return;
		}

		let content = tree.read(path, 'utf-8');

		if (!content) {
			return;
		}

		if (content.includes('brn-toggle-group')) {
			// <brn-toggle-group hlm but between
			content = replaceBrnToggleGroup(content);
			content = content.replace(/<\/brn-toggle-group>/g, '</hlm-toggle-group>');

			tree.write(path, content);
		}
	});
}

function replaceBrnToggleGroup(input) {
	// Split input to handle multiple tags separately
	return input
		.split(/(?=<)/)
		.map((tag) => {
			if (!tag.startsWith('<brn-toggle-group')) {
				return tag;
			}

			// Remove line breaks, tabs, and other whitespace within the tag
			// Replace with a single space
			tag = tag.replace(/\s+/g, ' ');

			// Check if standalone hlm attribute exists
			const hasHlm = / hlm(?=[\s>])/.test(tag);

			if (hasHlm) {
				// Remove the hlm attribute and convert to hlmToggle
				return tag
					.replace(/<brn-toggle-group/, '<hlm-toggle-group')
					.replace(/ hlm(?=[\s>])/, '')
					.replace(/ multiple="false"/, ' type="single"')
					.replace(/ multiple="true"/, ' type="multiple"')
					.replace(/\s+>/g, '>')
					.replace(/\s+/g, ' ');
			}

			return tag;
		})
		.join('');
}

export default migrateBrnToggleGroupGenerator;
