import { formatFiles, type Tree } from '@nx/devkit';
import { visitFiles } from '../../utils/visit-files';
import { usesOnlyBrain } from '../healthcheck/utils/rewrite-files';
import type { MigrateDialogGeneratorSchema } from './schema';

export const ignoreFiles = ['hlm-alert-dialog-trigger.ts', 'hlm-dialog-trigger.ts', 'hlm-popover-trigger.ts'];

const BRAIN_PARTS = [
	{ library: 'alert-dialog', from: 'brnAlertDialogTrigger', to: 'hlmAlertDialogTrigger' },
	{ library: 'dialog', from: 'brnDialogTrigger', to: 'hlmDialogTrigger' },
	{ library: 'popover', from: 'brnPopoverTrigger', to: 'hlmPopoverTrigger' },
	{ library: 'popover', from: 'brn-popover', to: 'hlm-popover' },
	{ library: 'sheet', from: 'brnSheetTrigger', to: 'hlmSheetTrigger' },
];

/** The brain parts of a file that this migration moves to helm. */
export function brainPartsToMove(tree: Tree, path: string, content: string) {
	return BRAIN_PARTS.filter(({ library, from }) => content.includes(from) && !usesOnlyBrain(tree, path, library));
}

export async function migrateDialogGenerator(tree: Tree, { skipFormat }: MigrateDialogGeneratorSchema) {
	replaceSelector(tree);

	if (!skipFormat) {
		await formatFiles(tree);
	}
}

function replaceSelector(tree: Tree) {
	visitFiles(tree, '.', (path) => {
		// if this is not an html file or typescript file (inline templates) then skip
		if (!path.endsWith('.html') && !path.endsWith('.ts')) {
			return;
		}

		if (ignoreFiles.some((menuFile) => path.endsWith(menuFile))) {
			return;
		}

		const content = tree.read(path, 'utf-8');

		if (!content) {
			return;
		}

		const updated = brainPartsToMove(tree, path, content).reduce(
			(text, { from, to }) => text.replaceAll(from, to),
			content,
		);

		tree.write(path, updated);
	});
}

export default migrateDialogGenerator;
