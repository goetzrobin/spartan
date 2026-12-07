import { formatFiles, logger, type Tree } from '@nx/devkit';
import { visitFiles } from '../../utils/visit-files';
import { findRootDeclarations, ROOT_PARTS } from './declarations';
import type { MigrateRootNgContainerGeneratorSchema } from './schema';
import { type RootUsage, scanContext, scanFile } from './usages';

/**
 * Lists every root part element (`<hlm-popover>`, `<hlm-dialog>`, ...) in the workspace's templates and
 * whether it can move onto an `<ng-container>`. Changes nothing.
 */
export function findRootUsages(tree: Tree): RootUsage[] {
	const declarations = findRootDeclarations(tree);
	const context = scanContext(tree, declarations, ROOT_PARTS);
	const usages: RootUsage[] = [];
	visitFiles(tree, '.', (path) => {
		usages.push(...scanFile(tree, path, context, ROOT_PARTS));
	});
	return usages;
}

/** Applies the edits of the usages that can move, file by file, from the end so offsets stay valid. */
export function applyRootUsages(tree: Tree, usages: RootUsage[]): void {
	const byPath = new Map<string, RootUsage[]>();
	for (const usage of usages) {
		if (usage.reason !== null) continue;
		byPath.set(usage.path, [...(byPath.get(usage.path) ?? []), usage]);
	}
	for (const [path, moved] of byPath) {
		let text = tree.read(path, 'utf-8') ?? '';
		const edits = moved.flatMap((usage) => usage.edits).sort((a, b) => b.start - a.start);
		for (const edit of edits) text = text.slice(0, edit.start) + edit.text + text.slice(edit.end);
		tree.write(path, text);
	}
}

export async function migrateRootNgContainerGenerator(
	tree: Tree,
	{ skipFormat }: MigrateRootNgContainerGeneratorSchema,
): Promise<void> {
	const usages = findRootUsages(tree);
	applyRootUsages(tree, usages);

	const moved = usages.filter((usage) => usage.reason === null);
	const skipped = usages.filter((usage) => usage.reason !== null);
	logger.info(
		`Moved ${moved.length} root part(s) onto <ng-container> in ${new Set(moved.map((usage) => usage.path)).size} file(s).`,
	);
	if (moved.length > 0) {
		logger.info(
			'Check the layout where a moved root sat inside a flex or grid container: its trigger is now the item ' +
				'(w-full, flex-1, gap, :first-child and space-x-* now apply to the trigger).',
		);
	}
	if (skipped.length > 0) {
		logger.warn(`Left ${skipped.length} root part(s) as elements:`);
		for (const usage of skipped) logger.warn(`  ${usage.path}:${usage.line} <${usage.tag}>: ${usage.reason}`);
	}

	if (!skipFormat) {
		await formatFiles(tree);
	}
}

export default migrateRootNgContainerGenerator;
