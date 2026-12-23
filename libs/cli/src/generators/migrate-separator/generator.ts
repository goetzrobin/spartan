import { formatFiles, type Tree } from '@nx/devkit';
import { visitFiles } from '../../utils/visit-files';
import { mayBeOn2, templateFilesOf } from '../healthcheck/utils/code-of-1x';
import { toHelmElements } from '../healthcheck/utils/helm-attribute-elements';
import type { MigrateSeparatorGeneratorSchema } from './schema';

export async function migrateSeparatorGenerator(tree: Tree, { skipFormat }: MigrateSeparatorGeneratorSchema) {
	updateImports(tree, replaceSelector(tree));

	if (!skipFormat) {
		await formatFiles(tree);
	}
}

/**
 * `<brn-separator hlmSeparator>` is `<hlm-separator>`. A `<brn-separator>` without `hlmSeparator` is the brain separator,
 * in 1.x and in 2.0. Returns the files it changed.
 */
function replaceSelector(tree: Tree): Set<string> {
	const changed = new Set<string>();
	visitFiles(tree, '.', (path) => {
		if (!path.endsWith('.html') && !path.endsWith('.ts')) {
			return;
		}

		const content = tree.read(path, 'utf-8');

		if (!content) {
			return;
		}

		const migrated = toHelmElements(content, 'brn-separator', 'hlmSeparator');

		if (migrated === content) return;
		tree.write(path, migrated);
		changed.add(path);
	});
	return changed;
}

const IMPORT = "import { BrnSeparator } from '@spartan-ng/brain/separator';";

/** Whether a component still needs the brain separator: in its template, or in code beside an import and `imports`. */
function usesBrainSeparator(content: string, templates: string[]): boolean {
	const code = content.replace(/import\s*\{[^}]*\}\s*from[^;\n]*;?/g, '').replace(/\bimports\s*:\s*\[[^\]]*\]/g, '');
	return (
		/\bBrnSeparator\b/.test(code) ||
		[content, ...templates].some((text) => /<brn-separator\b|\sbrnSeparator\b/.test(text))
	);
}

/**
 * Removes the BrnSeparator import, which only the replaced elements needed. On 2.0 a component without such an element
 * has the import for something else.
 */
function updateImports(tree: Tree, changed: ReadonlySet<string>) {
	const isOn2 = mayBeOn2(tree);
	visitFiles(tree, '/', (path) => {
		if (path.endsWith('hlm-separator.ts')) {
			return;
		}

		const content = tree.read(path).toString('utf-8');

		if (content.includes('@spartan-ng/brain/separator') || content.includes('@spartan-ng/ui-separator-helm')) {
			const templates = templateFilesOf(tree, path, content);
			if (isOn2 && ![path, ...templates].some((file) => changed.has(file))) return;
			if (
				usesBrainSeparator(
					content,
					templates.map((file) => tree.read(file, 'utf-8') ?? ''),
				)
			) {
				return;
			}

			const updatedContent = content
				// Handle `import { BrnSeparator } from '@spartan-ng/brain/separator';`
				.replace(IMPORT, '')
				// Remove `BrnSeparator` with optional comma and whitespace
				.replace(/BrnSeparator,?\s?/, '');

			tree.write(path, updatedContent);
		}
	});
}

export default migrateSeparatorGenerator;
