import { formatFiles, type Tree } from '@nx/devkit';
import { templateFilesOf, visitCodeOf1x } from '../healthcheck/utils/code-of-1x';
import { componentOf } from '../healthcheck/utils/rewrite-files';
import { HELM_COLLAPSIBLE_FILES } from './helm-collapsible-files';
import type { MigrateCollapsibleGeneratorSchema } from './schema';

/** The 1.x element, and not the css variable `--brn-collapsible-content-height`. */
export const BRN_COLLAPSIBLE = /(?<![\w-])brn-collapsible/;

/** Whether a component uses the root or the content as attributes, which the helm elements do not replace. */
export function usesBrainCollapsibleParts(tree: Tree, file: string): boolean {
	const component = componentOf(tree, file) ?? '';
	const templates = templateFilesOf(tree, file, component).map((path) => tree.read(path, 'utf-8') ?? '');
	return [tree.read(file, 'utf-8') ?? '', component, ...templates].some((text) =>
		/(?<![\w"'=-])brnCollapsible(?:Content)?(?![\w-])/.test(text),
	);
}

export async function migrateCollapsibleGenerator(tree: Tree, { skipFormat }: MigrateCollapsibleGeneratorSchema) {
	updateImports(tree);
	replaceSelector(tree);

	if (!skipFormat) {
		await formatFiles(tree);
	}
}

/**
 * Update imports remove BrnCollapsible import
 */
function updateImports(tree: Tree) {
	visitCodeOf1x(tree, null, (path) => {
		// skip the Helm Collapsible and Trace implementations
		if (HELM_COLLAPSIBLE_FILES.some((name) => path.endsWith(name)) || usesBrainCollapsibleParts(tree, path)) {
			return;
		}

		const content = tree.read(path, 'utf-8');

		if (!content) {
			return;
		}

		if (content.includes("'@spartan-ng/brain/collapsible';")) {
			const updatedContent = content
				// Handle `import { * } from '@spartan-ng/brain/collapsible';` including multi-line imports
				.replace(
					/import\s*\{[^}]*\}\s*from\s*['"]@spartan-ng\/brain\/collapsible['"];/g,
					"import { HlmCollapsibleImports } from '@spartan-ng/helm/collapsible';",
				)
				// Replace `BrnCollapsibleImports` with optional comma and whitespace
				.replace(/\bBrnCollapsibleImports\b/, 'HlmCollapsibleImports')
				// Replace `BrnCollapsible` with optional comma and whitespace
				.replace(/\bBrnCollapsible\b/, 'HlmCollapsibleImports')
				// Remove `BrnCollapsibleTrigger` with optional comma and whitespace
				.replace(/\bBrnCollapsibleTrigger\b,?\s?/, '')
				// Remove `BrnCollapsibleContent` with optional comma and whitespace
				.replace(/\bBrnCollapsibleContent\b,?\s?/, '')
				// Remove any trailing comma before a closing bracket
				.replace(/,\s*]/g, ']');

			tree.write(path, updatedContent);
		}
	});
}

function replaceSelector(tree: Tree) {
	// if the element is `<brn-collapsible` then we need to replace it with `<hlm-collapsible`
	visitCodeOf1x(tree, null, (path) => {
		if (!path.endsWith('.html') && !path.endsWith('.ts')) {
			return;
		}

		if (usesBrainCollapsibleParts(tree, path)) {
			return;
		}

		let content = tree.read(path, 'utf-8');

		if (!content) {
			return;
		}

		if (BRN_COLLAPSIBLE.test(content) || content.includes('brnCollapsibleTrigger')) {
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
