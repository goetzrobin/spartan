import { formatFiles, type Tree, visitNotIgnoredFiles } from '@nx/devkit';
import { brainPartsServed } from '../healthcheck/utils/brain-parts-served';
import { mayBeOn2, templateFilesOf, visitCodeOf1x } from '../healthcheck/utils/code-of-1x';
import { changedSelect, convertSelectTemplates, type SelectTarget } from './convert-select';
import type { MigrateBrnSelectGeneratorSchema } from './schema';

/** What a template with the 1.x select had and 2.0 never had. */
const SELECT_ONLY_IN_1X = /<hlm-option(?![\w-])|<hlm-select-scroll-(?:up|down)(?![\w-])/;
const TRIGGER_OF_1X = /<hlm-select-trigger(?![\w-])/;

/** The import of the brain select, in either quotes. */
export const BRAIN_SELECT_IMPORT = /['"]@spartan-ng\/brain\/select['"]/;
/** The files of the helm select, which is built on the brain select. */
const HELM_SELECT_FILE = /hlm-select(-.*)?\.ts$/;

/** The selectors a file of the helm select has. */
export const selectSelectorsOf = (content: string): string[] =>
	[...content.matchAll(/selector:\s*['"`]([^'"`]*)['"`]/g)].flatMap(([, selector]) =>
		selector.split(',').map((part) => part.trim()),
	);

/**
 * The helm select a workspace has, read from its own copy. `<hlm-select-trigger>` works only with the one of 1.x, so a
 * workspace that still has that element counts as 1.x, also with a second copy.
 */
export function selectTargetOf(tree: Tree): SelectTarget {
	const selectors = new Set<string>();
	visitNotIgnoredFiles(tree, '/', (file) => {
		if (!HELM_SELECT_FILE.test(file)) return;
		for (const selector of selectSelectorsOf(tree.read(file, 'utf-8') ?? '')) selectors.add(selector);
	});
	return {
		isOn2: mayBeOn2(tree),
		hasHelmOf2: selectors.has('hlm-select-trigger-icon') && !selectors.has('hlm-select-trigger'),
	};
}

/** Whether a file has an element of the 1.x select that the fix cannot convert. */
export const needsPerson = (file: string, text: string, target: SelectTarget) =>
	convertSelectTemplates(file, text, target) === null;

/**
 * Whether the fix leaves a file to a person. The brain select as attributes has no helm select in its place. With the
 * helm select of 2.0 the fix changes no import, so no file depends on another one.
 */
export function usesBrainSelectParts(tree: Tree, target: SelectTarget): (file: string) => boolean {
	if (target.hasHelmOf2) return () => false;
	return brainPartsServed(tree, {
		kept: /(?<![\w"'=-])brnSelect(?:[A-Z]\w*)?(?![\w-])/,
		isUnreadable: (file, text) => needsPerson(file, text, target),
		changed: new RegExp(changedSelect(target), 'g'),
		library: '@spartan-ng/brain/select',
		classes: ['BrnSelectImports'],
		roots: ['BrnSelectImports'],
		helm: /\bHlmSelect(?:Imports)?\b/,
		isHelm: (file) => HELM_SELECT_FILE.test(file),
	});
}

/** The files of the 1.x select. On 2.0 a file is one of them when a template that belongs to it is. */
export function selectFilesOf1x(tree: Tree, { hasHelmOf2 }: SelectTarget): string[] {
	const files = new Set<string>();
	const onlyIn1x = hasHelmOf2 ? new RegExp(`${SELECT_ONLY_IN_1X.source}|${TRIGGER_OF_1X.source}`) : SELECT_ONLY_IN_1X;
	visitCodeOf1x(tree, onlyIn1x, (file) => {
		if ((!file.endsWith('.ts') && !file.endsWith('.html')) || HELM_SELECT_FILE.test(file)) return;
		files.add(file);
		for (const template of templateFilesOf(tree, file, tree.read(file, 'utf-8') ?? '')) files.add(template);
	});
	return [...files];
}

export async function migrateBrnSelectGenerator(tree: Tree, { skipFormat }: MigrateBrnSelectGeneratorSchema) {
	const target = selectTargetOf(tree);
	const keepsBrain = usesBrainSelectParts(tree, target);
	for (const file of selectFilesOf1x(tree, target).filter((path) => !keepsBrain(path))) {
		const content = tree.read(file, 'utf-8') ?? '';
		const converted = convertSelect(file, content, target);
		if (converted !== content) tree.write(file, converted);
	}

	if (!skipFormat) {
		await formatFiles(tree);
	}
}

/** The text of a file with the helm select in place of the brain one. It stays as it is when a part needs a person. */
export function convertSelect(file: string, content: string, target: SelectTarget): string {
	const converted = convertSelectTemplates(file, content, target);
	if (converted === null) return content;
	// 2.0 has the same import
	if (target.hasHelmOf2 || !BRAIN_SELECT_IMPORT.test(content)) return converted;
	return converted
		.replace(/import\s*\{\s*BrnSelectImports,?\s*\}\s*from\s*['"]@spartan-ng\/brain\/select['"];?/g, '')
		.replace(/(?:\.\.\.)?BrnSelectImports,?\s?/g, '');
}

export default migrateBrnSelectGenerator;
