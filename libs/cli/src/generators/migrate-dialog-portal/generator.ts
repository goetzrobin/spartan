import { formatFiles, type Tree } from '@nx/devkit';
import { helmImport } from '../../utils/import-alias';
import { visitFiles } from '../../utils/visit-files';
import { isRewriteReleased, usesOnlyBrain } from '../healthcheck/utils/rewrite-files';
import type { MigrateDialogPortalGeneratorSchema } from './schema';

const TEMPLATES = {
	'alert-dialog': '*brnAlertDialogContent',
	dialog: '*brnDialogContent',
	popover: '*brnPopoverContent',
	sheet: '*brnSheetContent',
	'navigation-menu': '*brnNavigationMenuContent',
} as const;

/**
 * Whether this migration moves the brain template of a library in a file to helm. On 2.0 the health check for the
 * brain part names takes the overlays, because only their imports say whether a template is brain or helm.
 */
export function movesToHelm(tree: Tree, path: string, content: string, library: keyof typeof TEMPLATES): boolean {
	if (!content.includes(TEMPLATES[library])) return false;
	return library === 'navigation-menu' ? !usesOnlyBrain(tree, path, library) : !isRewriteReleased(tree);
}

/** Whether this migration has something to move in a file. */
export function hasBrainTemplate(tree: Tree, path: string, content: string): boolean {
	return (Object.keys(TEMPLATES) as (keyof typeof TEMPLATES)[]).some((library) =>
		movesToHelm(tree, path, content, library),
	);
}

export async function migrateDialogPortalGenerator(
	tree: Tree,
	{ skipFormat, importAlias }: MigrateDialogPortalGeneratorSchema,
) {
	updateImports(tree, importAlias);
	replaceSelector(tree);

	if (!skipFormat) {
		await formatFiles(tree);
	}
}

/**
 * Update imports
 */
function updateImports(tree: Tree, importAlias: string) {
	visitFiles(tree, '/', (path) => {
		// if this is not a typescript file then skip
		if (!path.endsWith('.ts')) {
			return;
		}

		let content = tree.read(path, 'utf-8');

		if (!content) {
			return;
		}

		if (movesToHelm(tree, path, content, 'dialog')) {
			content = content
				.replace("import { BrnDialogImports } from '@spartan-ng/brain/dialog';", '')
				.replace(/BrnDialogImports,?\s?/, '');
		}

		if (movesToHelm(tree, path, content, 'alert-dialog')) {
			content = content
				.replace("import { BrnAlertDialogImports } from '@spartan-ng/brain/alert-dialog';", '')
				.replace(/BrnAlertDialogImports,?\s?/, '');
		}

		if (movesToHelm(tree, path, content, 'popover')) {
			const popoverImport = helmImport(importAlias, 'popover');
			content = content
				.replace("import { BrnPopoverImports } from '@spartan-ng/brain/popover';", '')
				.replace(/BrnPopoverImports,?\s?/, '')
				// handle BrnPopoverContent import
				.replace(
					"import { BrnPopoverContent } from '@spartan-ng/brain/popover';",
					`import { HlmPopoverImports } from '${popoverImport}';`,
				)
				.replace(/BrnPopoverContent?\s?/, 'HlmPopoverImports');
		}

		if (movesToHelm(tree, path, content, 'sheet')) {
			content = content
				.replace("import { BrnSheetImports } from '@spartan-ng/brain/sheet';", '')
				.replace(/BrnSheetImports,?\s?/, '');
		}

		if (movesToHelm(tree, path, content, 'navigation-menu')) {
			content = content
				.replace("import { BrnNavigationMenuImports } from '@spartan-ng/brain/navigation-menu';", '')
				.replace(/BrnNavigationMenuImports,?\s?/, '');
		}

		tree.write(path, content);
	});
}

function replaceSelector(tree: Tree) {
	visitFiles(tree, '.', (path) => {
		// if this is not an html file or typescript file (inline templates) then skip
		if (!path.endsWith('.html') && !path.endsWith('.ts')) {
			return;
		}

		let content = tree.read(path, 'utf-8');

		if (!content) {
			return;
		}

		// dialog content
		if (movesToHelm(tree, path, content, 'dialog')) {
			content = content.replace(/\*brnDialogContent/g, '*hlmDialogPortal');
		}

		// alert dialog content
		if (movesToHelm(tree, path, content, 'alert-dialog')) {
			content = content.replace(/\*brnAlertDialogContent/g, '*hlmAlertDialogPortal');
		}

		// popover content
		if (movesToHelm(tree, path, content, 'popover')) {
			content = content.replace(/\*brnPopoverContent/g, '*hlmPopoverPortal');
		}

		// sheet content
		if (movesToHelm(tree, path, content, 'sheet')) {
			content = content.replace(/\*brnSheetContent/g, '*hlmSheetPortal');
		}

		// navigation-menu content
		if (movesToHelm(tree, path, content, 'navigation-menu')) {
			content = content.replace(/\*brnNavigationMenuContent/g, '*hlmNavigationMenuPortal');
		}

		tree.write(path, content);
	});
}

export default migrateDialogPortalGenerator;
