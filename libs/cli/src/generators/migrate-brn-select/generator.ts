import { formatFiles, type Tree } from '@nx/devkit';
import { brainPartsServed } from '../healthcheck/utils/brain-parts-served';
import { visitCodeOf1x } from '../healthcheck/utils/code-of-1x';
import type { MigrateBrnSelectGeneratorSchema } from './schema';

/** What a template with the 1.x select had and 2.0 never had. */
export const SELECT_ONLY_IN_1X = /<hlm-option(?![\w-])|<hlm-select-scroll-(?:up|down)(?![\w-])/;

/** The import of the brain select, in either quotes. */
export const BRAIN_SELECT_IMPORT = /['"]@spartan-ng\/brain\/select['"]/;
/** The files of the helm select, which is built on the brain select. */
export const HELM_SELECT_FILE = /hlm-select(-.*)?\.ts$/;

/** Whether the fix leaves a file to a person. The brain select as attributes has no helm select in its place. */
export const usesBrainSelectParts = (tree: Tree) =>
	brainPartsServed(tree, {
		kept: /(?<![\w"'=-])brnSelect(?:[A-Z]\w*)?(?![\w-])/,
		changed: /<brn-select/g,
		library: '@spartan-ng/brain/select',
		classes: ['BrnSelectImports'],
		roots: ['BrnSelectImports'],
		helm: /\bHlmSelect(?:Imports)?\b/,
		isHelm: (file) => HELM_SELECT_FILE.test(file),
	});

export async function migrateBrnSelectGenerator(tree: Tree, { skipFormat }: MigrateBrnSelectGeneratorSchema) {
	const keepsBrain = usesBrainSelectParts(tree);
	updateImports(tree, keepsBrain);
	replaceSelector(tree, keepsBrain);

	if (!skipFormat) {
		await formatFiles(tree);
	}
}

/**
 * Update imports
 */
function updateImports(tree: Tree, keepsBrain: (file: string) => boolean) {
	visitCodeOf1x(tree, SELECT_ONLY_IN_1X, (path) => {
		if (!path.endsWith('.ts')) {
			return;
		}

		if (HELM_SELECT_FILE.test(path)) {
			return;
		}

		let content = tree.read(path, 'utf-8');

		if (!content) {
			return;
		}

		if (BRAIN_SELECT_IMPORT.test(content) && !keepsBrain(path)) {
			content = content
				.replace(/import\s*\{\s*BrnSelectImports,?\s*\}\s*from\s*['"]@spartan-ng\/brain\/select['"];?/g, '')
				.replace(/(?:\.\.\.)?BrnSelectImports,?\s?/g, '');
		}

		tree.write(path, content);
	});
}

function replaceSelector(tree: Tree, keepsBrain: (file: string) => boolean) {
	visitCodeOf1x(tree, SELECT_ONLY_IN_1X, (path) => {
		if (!path.endsWith('.html') && !path.endsWith('.ts')) {
			return;
		}

		if (HELM_SELECT_FILE.test(path)) {
			return;
		}

		let content = tree.read(path, 'utf-8');

		if (!content) {
			return;
		}

		if (content.includes('<brn-select') && !keepsBrain(path)) {
			content = content.replace(/<brn-select([^>]*)>(.*?)<\/brn-select>/gs, (match, attributes, innerContent) => {
				const placeholderMatch = attributes.match(/placeholder="([^"]*)"/);
				const placeholder = placeholderMatch?.[1];
				const newAttributes = attributes.replace(/\s+placeholder="[^"]*"/, '');

				let newInnerContent = innerContent;
				if (placeholder) {
					newInnerContent = newInnerContent
						.replace(/<hlm-select-value\s*\/>/g, `<hlm-select-value placeholder="${placeholder}" />`)
						.replace(/<hlm-select-value\s*>/g, `<hlm-select-value placeholder="${placeholder}">`);
				}
				return `<hlm-select${newAttributes}>${newInnerContent}</hlm-select>`;
			});

			content = content
				.replace(/<hlm-select-content/g, `<hlm-select-content *hlmSelectPortal`)
				.replace(/<hlm-select-content([^>]*)>/g, `<hlm-select-content$1>\n<hlm-select-group>`)
				.replace(/<\/hlm-select-content>/g, `</hlm-select-group>\n</hlm-select-content>`)
				.replace(/<hlm-option/g, `<hlm-select-item`)
				.replace(/<\/hlm-option>/g, `</hlm-select-item>`)
				.replace(/<hlm-select-scroll-up \/>/g, '')
				.replace(/<hlm-select-scroll-down \/>/g, '');
		}

		tree.write(path, content);
	});
}

export default migrateBrnSelectGenerator;
