import { formatFiles, type Tree } from '@nx/devkit';
import { brainPartsServed } from '../healthcheck/utils/brain-parts-served';
import { mayBeOn2, templateFilesOf, visitCodeOf1x } from '../healthcheck/utils/code-of-1x';
import { CHANGED_SELECT, convertSelectTemplates } from './convert-select';
import type { MigrateBrnSelectGeneratorSchema } from './schema';

/** What a template with the 1.x select had and 2.0 never had. */
const SELECT_ONLY_IN_1X = /<hlm-option(?![\w-])|<hlm-select-scroll-(?:up|down)(?![\w-])/;

/** The import of the brain select, in either quotes. */
export const BRAIN_SELECT_IMPORT = /['"]@spartan-ng\/brain\/select['"]/;
/** The files of the helm select, which is built on the brain select. */
const HELM_SELECT_FILE = /hlm-select(-.*)?\.ts$/;

/** Whether a file has an element of the 1.x select that the fix cannot convert. */
export const needsPerson = (file: string, text: string, isOn2: boolean) =>
	/<brn-select-/.test(text) || convertSelectTemplates(file, text, isOn2) === null;

/** Whether the fix leaves a file to a person. The brain select as attributes has no helm select in its place. */
export function usesBrainSelectParts(tree: Tree): (file: string) => boolean {
	const isOn2 = mayBeOn2(tree);
	return brainPartsServed(tree, {
		kept: /(?<![\w"'=-])brnSelect(?:[A-Z]\w*)?(?![\w-])/,
		isUnreadable: (file, text) => needsPerson(file, text, isOn2),
		changed: new RegExp(CHANGED_SELECT, 'g'),
		library: '@spartan-ng/brain/select',
		classes: ['BrnSelectImports'],
		roots: ['BrnSelectImports'],
		helm: /\bHlmSelect(?:Imports)?\b/,
		isHelm: (file) => HELM_SELECT_FILE.test(file),
	});
}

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
	const isOn2 = mayBeOn2(tree);
	for (const file of selectFilesOf1x(tree).filter((path) => !keepsBrain(path))) {
		const content = tree.read(file, 'utf-8') ?? '';
		const converted = convertSelect(file, content, isOn2);
		if (converted !== content) tree.write(file, converted);
	}

	if (!skipFormat) {
		await formatFiles(tree);
	}
}

/** The text of a file with the helm select in place of the brain one. It stays as it is when a part needs a person. */
export function convertSelect(file: string, content: string, isOn2: boolean): string {
	const converted = convertSelectTemplates(file, content, isOn2);
	if (converted === null || !BRAIN_SELECT_IMPORT.test(content)) return converted ?? content;
	return converted
		.replace(/import\s*\{\s*BrnSelectImports,?\s*\}\s*from\s*['"]@spartan-ng\/brain\/select['"];?/g, '')
		.replace(/(?:\.\.\.)?BrnSelectImports,?\s?/g, '');
}

export default migrateBrnSelectGenerator;
