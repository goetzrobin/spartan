import { formatFiles, type Tree } from '@nx/devkit';
import { brainPartsServed, visitCodeOf1x } from '../healthcheck/utils/code-of-1x';
import type { MigrateBrnSelectGeneratorSchema } from './schema';

/** What a template with the 1.x select had and 2.0 never had. */
export const SELECT_ONLY_IN_1X = /<hlm-option(?![\w-])|<hlm-select-scroll-(?:up|down)(?![\w-])/;

/** Whether a file serves the brain select as attributes, which has no helm select in its place. */
export const usesBrainSelectParts = (tree: Tree) =>
	brainPartsServed(tree, /(?<![\w"'=-])brnSelect(?:[A-Z]\w*)?(?![\w-])/);

export async function migrateBrnSelectGenerator(tree: Tree, { skipFormat }: MigrateBrnSelectGeneratorSchema) {
	updateImports(tree);
	replaceSelector(tree);

	if (!skipFormat) {
		await formatFiles(tree);
	}
}

/**
 * Update imports
 */
function updateImports(tree: Tree) {
	const keepsBrain = usesBrainSelectParts(tree);
	visitCodeOf1x(tree, SELECT_ONLY_IN_1X, (path) => {
		if (!path.endsWith('.ts')) {
			return;
		}

		if (path.match(/hlm-select(-.*)?\.ts$/)) {
			return;
		}

		let content = tree.read(path, 'utf-8');

		if (!content) {
			return;
		}

		if (content.includes('@spartan-ng/brain/select') && !keepsBrain(path)) {
			content = content
				.replace(`import { BrnSelectImports } from '@spartan-ng/brain/select';`, '')
				.replace(/BrnSelectImports,?\s?/g, '');
		}

		tree.write(path, content);
	});
}

function replaceSelector(tree: Tree) {
	const keepsBrain = usesBrainSelectParts(tree);
	visitCodeOf1x(tree, SELECT_ONLY_IN_1X, (path) => {
		if (!path.endsWith('.html') && !path.endsWith('.ts')) {
			return;
		}

		if (path.match(/hlm-select(-.*)?\.ts$/)) {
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
