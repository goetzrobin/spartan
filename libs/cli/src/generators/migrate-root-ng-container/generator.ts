import { formatFiles, logger, type Tree } from '@nx/devkit';
import { visitFiles } from '../../utils/visit-files';
import { findRootDeclarations, ROOT_PARTS } from './declarations';
import type { MigrateRootNgContainerGeneratorSchema } from './schema';
import { type RootEdit, type RootUsage, scanContext, scanFile } from './usages';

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

/**
 * Applies every usage's rewrites and the move edits of the usages that can move, file by file, from the end
 * so offsets stay valid.
 */
export function applyRootUsages(tree: Tree, usages: RootUsage[]): void {
	const byPath = new Map<string, RootEdit[]>();
	for (const usage of usages) {
		const edits = [...usage.rewrites, ...usage.edits];
		if (edits.length === 0) continue;
		byPath.set(usage.path, [...(byPath.get(usage.path) ?? []), ...edits]);
	}
	for (const [path, found] of byPath) {
		let text = tree.read(path, 'utf-8') ?? '';
		const edits = found.sort((a, b) => b.start - a.start);
		for (const edit of edits) text = text.slice(0, edit.start) + edit.text + text.slice(edit.end);
		tree.write(path, text);
	}
}

/** Applies only the rewrites every usage needs on spartan 2: export names on bare refs, empty overlays gone. */
export function applyRootRewrites(tree: Tree, usages: RootUsage[]): void {
	applyRootUsages(
		tree,
		usages.map((usage) => ({ ...usage, edits: [] })),
	);
}

export async function migrateRootNgContainerGenerator(
	tree: Tree,
	{ skipFormat }: MigrateRootNgContainerGeneratorSchema,
): Promise<void> {
	const usages = findRootUsages(tree);
	applyRootUsages(tree, usages);

	const rewritten = usages.filter((usage) => usage.rewrites.length > 0);
	if (rewritten.length > 0) {
		logger.info(
			`Named the export of bare template refs and dropped empty overlays on ${rewritten.length} dialog, ` +
				'alert-dialog, sheet or drawer root(s): these roots are directives now, so a bare ref reads the element.',
		);
	}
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
