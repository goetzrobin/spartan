import { formatFiles, type Tree } from '@nx/devkit';
import { brainPartsServed } from '../healthcheck/utils/brain-parts-served';
import { templateFilesOf, visitCodeOf1x } from '../healthcheck/utils/code-of-1x';
import type { MigrateBrnSelectGeneratorSchema } from './schema';

/** What a template with the 1.x select had and 2.0 never had. */
const SELECT_ONLY_IN_1X = /<hlm-option(?![\w-])|<hlm-select-scroll-(?:up|down)(?![\w-])/;

/** The import of the brain select, in either quotes. */
export const BRAIN_SELECT_IMPORT = /['"]@spartan-ng\/brain\/select['"]/;
/** The files of the helm select, which is built on the brain select. */
const HELM_SELECT_FILE = /hlm-select(-.*)?\.ts$/;

/** What the fix changes in a template: the root of brain, and the parts only the select of 1.x had. */
const CHANGED = /<brn-select(?![\w-])|<hlm-option(?![\w-])|<hlm-select-scroll-(?:up|down)(?![\w-])/;

/** Whether the fix leaves a file to a person. The brain select as attributes has no helm select in its place. */
export const usesBrainSelectParts = (tree: Tree) =>
	brainPartsServed(tree, {
		// an element of brain below the root, or a root without content, has no conversion either
		kept: /(?<![\w"'=-])brnSelect(?:[A-Z]\w*)?(?![\w-])|<brn-select-|<brn-select(?![\w-])[^>]*\/>/,
		changed: new RegExp(CHANGED, 'g'),
		library: '@spartan-ng/brain/select',
		classes: ['BrnSelectImports'],
		roots: ['BrnSelectImports'],
		helm: /\bHlmSelect(?:Imports)?\b/,
		isHelm: (file) => HELM_SELECT_FILE.test(file),
	});

/** The files of the 1.x select. On 2.0 a file is one of them when a template that belongs to it is. */
export function selectFilesOf1x(tree: Tree): string[] {
	const files = new Set<string>();
	visitCodeOf1x(tree, SELECT_ONLY_IN_1X, (file) => {
		if ((!file.endsWith('.ts') && !file.endsWith('.html')) || HELM_SELECT_FILE.test(file)) return;
		files.add(file);
		for (const template of templateFilesOf(tree, file, tree.read(file, 'utf-8') ?? '')) files.add(template);
	});
	return [...files];
}

export async function migrateBrnSelectGenerator(tree: Tree, { skipFormat }: MigrateBrnSelectGeneratorSchema) {
	const keepsBrain = usesBrainSelectParts(tree);
	for (const file of selectFilesOf1x(tree).filter((path) => !keepsBrain(path))) {
		const content = tree.read(file, 'utf-8') ?? '';
		const converted = convertSelect(content);
		if (converted !== content) tree.write(file, converted);
	}

	if (!skipFormat) {
		await formatFiles(tree);
	}
}

/** The text of a file with the helm select in place of the brain one. */
export function convertSelect(content: string): string {
	const text = BRAIN_SELECT_IMPORT.test(content)
		? content
				.replace(/import\s*\{\s*BrnSelectImports,?\s*\}\s*from\s*['"]@spartan-ng\/brain\/select['"];?/g, '')
				.replace(/(?:\.\.\.)?BrnSelectImports,?\s?/g, '')
		: content;
	if (!CHANGED.test(text)) return text;

	return text
		.replace(
			/<(brn|hlm)-select(?![\w-])([^>]*)>(.*?)<\/\1-select>/gs,
			(_, __, attributes: string, innerContent: string) => {
				const placeholder = /placeholder="([^"]*)"/.exec(attributes)?.[1];
				const inner = placeholder
					? innerContent
							.replace(/<hlm-select-value\s*\/>/g, `<hlm-select-value placeholder="${placeholder}" />`)
							.replace(/<hlm-select-value\s*>/g, `<hlm-select-value placeholder="${placeholder}">`)
					: innerContent;
				return `<hlm-select${attributes.replace(/\s+placeholder="[^"]*"/, '')}>${inner}</hlm-select>`;
			},
		)
		.replace(
			/<hlm-select-content(?![\w-])([^>]*)>(.*?)<\/hlm-select-content>/gs,
			(content, attributes: string, inner: string) =>
				attributes.includes('*hlmSelectPortal')
					? content
					: `<hlm-select-content *hlmSelectPortal${attributes}>\n<hlm-select-group>${inner}</hlm-select-group>\n</hlm-select-content>`,
		)
		.replace(/<hlm-option(?![\w-])/g, `<hlm-select-item`)
		.replace(/<\/hlm-option>/g, `</hlm-select-item>`)
		.replace(/<hlm-select-scroll-up \/>/g, '')
		.replace(/<hlm-select-scroll-down \/>/g, '');
}

export default migrateBrnSelectGenerator;
