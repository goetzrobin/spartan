import { formatFiles, type Tree } from '@nx/devkit';
import { usesOnlyBrain } from '../healthcheck/utils/rewrite-files';
import { visitUserFiles } from '../healthcheck/utils/user-files';
import type { MigrateToggleGeneratorSchema } from './schema';

export async function migrateToggleGenerator(tree: Tree, { skipFormat }: MigrateToggleGeneratorSchema) {
	updateImports(tree);
	replaceSelector(tree);

	if (!skipFormat) {
		await formatFiles(tree);
	}
}

function replaceSelector(tree: Tree) {
	// if the element is `<button brnToggle hlm` then we need to replace it with `<button hlmToggle`
	visitUserFiles(tree, (path) => {
		if (!path.endsWith('.html') && !path.endsWith('.ts')) {
			return;
		}

		let content = tree.read(path, 'utf-8');

		if (!content) {
			return;
		}

		if (/\bbrnToggle\b/.test(content) || content.includes('@spartan-ng/helm/toggle')) {
			// <button brnToggle hlm but between
			content = replaceBrnToggle(content);

			tree.write(path, content);
		}
	});
}

function replaceBrnToggle(input) {
	// Split input to handle multiple tags separately
	return input
		.split(/(?=<)/)
		.map((tag) => {
			if (!/\bbrnToggle\b/.test(tag)) {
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
					.replace(/brnToggle/, 'hlmToggle')
					.replace(/ hlm(?=[\s>])/, '')
					.replace(/\s+>/g, '>')
					.replace(/\s+/g, ' ');
			}

			return tag;
		})
		.join('');
}
/**
 * Update imports remove BrnToggle import
 */
function updateImports(tree: Tree) {
	visitUserFiles(tree, (path) => {
		if (path.endsWith('hlm-toggle.ts') || path.endsWith('hlm-toggle-item.ts') || usesOnlyBrain(tree, path, 'toggle')) {
			return;
		}

		const content = tree.read(path, 'utf-8');

		if (!content) {
			return;
		}

		if (!/\bBrnToggle\b/.test(content)) {
			return;
		}

		// only the imports of a component or module: a host directive stays, and so does its import
		const updatedContent = content.replace(
			/(\bimports\s*:\s*\[)([^\]]*)/g,
			(_, start: string, entries: string) => start + entries.replace(/\bBrnToggle\b,?\s?/g, ''),
		);
		const importStatement = "import { BrnToggle } from '@spartan-ng/brain/toggle';";
		const withoutImport = updatedContent.replace(importStatement, '');

		tree.write(path, /\bBrnToggle\b/.test(withoutImport) ? updatedContent : withoutImport);
	});
}

export default migrateToggleGenerator;
