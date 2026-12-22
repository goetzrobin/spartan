import { formatFiles, type Tree } from '@nx/devkit';
import { brainPartsServed } from '../healthcheck/utils/brain-parts-served';
import { visitCodeOf1x } from '../healthcheck/utils/code-of-1x';
import { HELM_COLLAPSIBLE_FILES } from './helm-collapsible-files';
import type { MigrateCollapsibleGeneratorSchema } from './schema';

/** The 1.x element, and not the css variable `--brn-collapsible-content-height`. */
export const BRN_COLLAPSIBLE = /(?<![\w-])brn-collapsible/;

/** The import of the brain collapsible, in either quotes. */
export const BRAIN_COLLAPSIBLE_IMPORT = /['"]@spartan-ng\/brain\/collapsible['"]/;

/** Whether the fix leaves a file to a person. The helm elements do not replace the root and the content as attributes. */
export const usesBrainCollapsibleParts = (tree: Tree) =>
	brainPartsServed(tree, {
		kept: /(?<![\w"'=-])brnCollapsible(?:Content)?(?![\w-])/,
		changed: /<brn-collapsible|\sbrnCollapsibleTrigger\b/g,
		library: '@spartan-ng/brain/collapsible',
		classes: ['BrnCollapsibleImports', 'BrnCollapsible', 'BrnCollapsibleTrigger', 'BrnCollapsibleContent'],
		roots: ['BrnCollapsibleImports', 'BrnCollapsible'],
		helm: /\bHlmCollapsible(?:Imports)?\b/,
		isHelm: (file) => HELM_COLLAPSIBLE_FILES.some((name) => file.endsWith(name)),
	});

export async function migrateCollapsibleGenerator(tree: Tree, { skipFormat }: MigrateCollapsibleGeneratorSchema) {
	const keepsBrain = usesBrainCollapsibleParts(tree);
	updateImports(tree, keepsBrain);
	replaceSelector(tree, keepsBrain);

	if (!skipFormat) {
		await formatFiles(tree);
	}
}

/**
 * Update imports remove BrnCollapsible import
 */
function updateImports(tree: Tree, keepsBrain: (file: string) => boolean) {
	visitCodeOf1x(tree, null, (path) => {
		// skip the Helm Collapsible and Trace implementations
		if (HELM_COLLAPSIBLE_FILES.some((name) => path.endsWith(name))) {
			return;
		}

		const content = tree.read(path, 'utf-8');

		if (!content) {
			return;
		}

		if (BRAIN_COLLAPSIBLE_IMPORT.test(content) && !keepsBrain(path)) {
			const hasHelm = /import\s*\{[^}]*\bHlmCollapsibleImports\b/.test(content);
			const updatedContent = content
				// Handle `import { * } from '@spartan-ng/brain/collapsible';` including multi-line imports
				.replace(
					/import\s*\{[^}]*\}\s*from\s*['"]@spartan-ng\/brain\/collapsible['"];?/g,
					hasHelm ? '' : "import { HlmCollapsibleImports } from '@spartan-ng/helm/collapsible';",
				)
				// Replace `BrnCollapsibleImports` with optional comma and whitespace
				.replace(/\bBrnCollapsibleImports\b/g, 'HlmCollapsibleImports')
				// Replace `BrnCollapsible` with optional comma and whitespace
				.replace(/\bBrnCollapsible\b/g, 'HlmCollapsibleImports')
				// Remove `BrnCollapsibleTrigger` with optional comma and whitespace
				.replace(/\bBrnCollapsibleTrigger\b,?\s?/g, '')
				// Remove `BrnCollapsibleContent` with optional comma and whitespace
				.replace(/\bBrnCollapsibleContent\b,?\s?/g, '')
				// Remove any trailing comma before a closing bracket
				.replace(/,\s*]/g, ']');

			tree.write(path, updatedContent);
		}
	});
}

function replaceSelector(tree: Tree, keepsBrain: (file: string) => boolean) {
	// if the element is `<brn-collapsible` then we need to replace it with `<hlm-collapsible`
	visitCodeOf1x(tree, null, (path) => {
		if (!path.endsWith('.html') && !path.endsWith('.ts')) {
			return;
		}

		let content = tree.read(path, 'utf-8');

		if (!content) {
			return;
		}

		if ((BRN_COLLAPSIBLE.test(content) || content.includes('brnCollapsibleTrigger')) && !keepsBrain(path)) {
			content = replaceBrnCollapsible(content);

			tree.write(path, content);
		}
	});
}

function replaceBrnCollapsible(input) {
	// Split input to handle multiple tags separately
	return input
		.split(/(?=<)/)
		.map((tag) => {
			return (
				tag
					// replace brn-collapsible and brn-collapsible-content opening tags
					.replace(/<brn-collapsible/, '<hlm-collapsible')
					.replace(/(\s)brnCollapsibleTrigger\b/, '$1hlmCollapsibleTrigger')
					// replace brn-collapsible and brn-collapsible-content closing tags
					.replace(/<\/brn-collapsible/g, '</hlm-collapsible')
			);
		})
		.join('');
}

export default migrateCollapsibleGenerator;
