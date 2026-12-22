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
		isKept: (_, text) => /(?<![\w"'=-])brnCollapsible(?:Content)?(?![\w-])/.test(text),
		changed: /<brn-collapsible|\sbrnCollapsibleTrigger\b/g,
		library: '@spartan-ng/brain/collapsible',
		classes: ['BrnCollapsibleImports', 'BrnCollapsible', 'BrnCollapsibleTrigger', 'BrnCollapsibleContent'],
		roots: ['BrnCollapsibleImports', 'BrnCollapsible'],
		helm: /\bHlmCollapsible(?:Imports)?\b/,
		isHelm: (file) => HELM_COLLAPSIBLE_FILES.some((name) => file.endsWith(name)),
	});

export async function migrateCollapsibleGenerator(tree: Tree, { skipFormat }: MigrateCollapsibleGeneratorSchema) {
	const keepsBrain = usesBrainCollapsibleParts(tree);
	visitCodeOf1x(tree, null, (file) => {
		if (keepsBrain(file)) return;
		const content = tree.read(file, 'utf-8') ?? '';
		const converted = convertCollapsible(content);
		if (converted !== content) tree.write(file, converted);
	});

	if (!skipFormat) {
		await formatFiles(tree);
	}
}

/** The text of a file with the helm collapsible in place of the brain one. */
export function convertCollapsible(content: string): string {
	return replaceBrnCollapsible(replaceImports(content));
}

function replaceImports(content: string): string {
	if (!BRAIN_COLLAPSIBLE_IMPORT.test(content)) return content;
	let hasHelm = /import\s*\{[^}]*\bHlmCollapsibleImports\b/.test(content);
	return (
		content
			// Handle `import { * } from '@spartan-ng/brain/collapsible';` including multi-line imports
			.replace(/import\s*\{[^}]*\}\s*from\s*['"]@spartan-ng\/brain\/collapsible['"];?/g, () => {
				if (hasHelm) return '';
				hasHelm = true;
				return "import { HlmCollapsibleImports } from '@spartan-ng/helm/collapsible';";
			})
			.replace(/\bBrnCollapsibleImports\b/g, 'HlmCollapsibleImports')
			.replace(/\bBrnCollapsible\b/g, 'HlmCollapsibleImports')
			// Remove the parts with optional comma and whitespace
			.replace(/\bBrnCollapsibleTrigger\b,?\s?/g, '')
			.replace(/\bBrnCollapsibleContent\b,?\s?/g, '')
			// Remove any trailing comma before a closing bracket
			.replace(/,\s*]/g, ']')
	);
}

function replaceBrnCollapsible(input: string): string {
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
