import { formatFiles, type Tree } from '@nx/devkit';
import { usesOnlyBrain } from '../healthcheck/utils/rewrite-files';
import { visitUserFiles } from '../healthcheck/utils/user-files';
import type { MigrateBrnSelectGeneratorSchema } from './schema';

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
	visitUserFiles(tree, (path) => {
		if (!path.endsWith('.ts')) {
			return;
		}

		if (path.match(/hlm-select(-.*)?\.ts$/) || usesOnlyBrain(tree, path, 'select')) {
			return;
		}

		let content = tree.read(path, 'utf-8');

		if (!content) {
			return;
		}

		if (content.includes('@spartan-ng/brain/select')) {
			content = content
				.replace(`import { BrnSelectImports } from '@spartan-ng/brain/select';`, '')
				.replace(/BrnSelectImports,?\s?/g, '');
		}

		tree.write(path, content);
	});
}

function replaceSelector(tree: Tree) {
	visitUserFiles(tree, (path) => {
		if (!path.endsWith('.html') && !path.endsWith('.ts')) {
			return;
		}

		if (path.match(/hlm-select(-.*)?\.ts$/) || usesOnlyBrain(tree, path, 'select')) {
			return;
		}

		let content = tree.read(path, 'utf-8');

		if (!content) {
			return;
		}

		if (content.includes('<brn-select')) {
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
