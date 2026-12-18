import { type Tree, visitNotIgnoredFiles } from '@nx/devkit';
import {
	isRewriteSettled,
	majorOfBrain,
	recordAppliedMigration,
	REWRITE_MAJOR,
	type RewriteMigration,
} from '../../../utils/applied-migrations';
import { ownedHelmCopies } from '../../../utils/helm-files';

export interface Rewrite {
	/**
	 * The primitives whose `<primitive>-next` entry points are the rewrite, for example `['tabs']`. A file
	 * that names none of them is not visited.
	 */
	primitives: readonly string[];
	/** The name the rewrite is recorded under in components.json once it has run. */
	migration: RewriteMigration;
}

/**
 * - `visited`: the files that need a look were visited.
 * - `applied`: components.json says the workspace started on 2.0 (`startedOn`), or records the
 *   rewrite as applied because it was migrated before. Nothing was visited.
 * - `unused`: the workspace is on 1.x and no file imports the `-next` entry point.
 */
export type RewriteVisit = 'visited' | 'applied' | 'unused';

/** The TypeScript file of a `.ts` file or of a template beside its component. */
export function componentOf(tree: Tree, file: string): string | null {
	if (file.endsWith('.ts')) return tree.read(file, 'utf-8');
	const component = file.replace(/\.html$/, '.ts');
	return tree.exists(component) ? tree.read(component, 'utf-8') : null;
}

/** Whether the component a `.ts` or `.html` file belongs to imports the `<primitive>-next` entry point. */
export function importsRewrite(tree: Tree, file: string, primitive: string): boolean {
	return new RegExp(`from\\s+['"][^'"]*/${primitive}-next['"]`).test(componentOf(tree, file) ?? '');
}

/**
 * Whether the component a file belongs to uses the brain parts of a library without its helm parts, on 2.0.
 * The migrations from brain to helm leave such a file alone: they would write helm names it does not import.
 */
export function usesOnlyBrain(tree: Tree, file: string, library: string): boolean {
	if (!isRewriteReleased(tree)) return false;
	const component = componentOf(tree, file) ?? '';
	const importsBrain = new RegExp(`from\\s+['"]@spartan-ng/brain/${library}(-next)?['"]`).test(component);
	return importsBrain && !component.includes(`Hlm${pascalCase(library)}`);
}

const pascalCase = (name: string) => name.replace(/(^|-)(\w)/g, (_, __, letter: string) => letter.toUpperCase());

export function isRewriteReleased(tree: Tree): boolean {
	return (majorOfBrain(tree) ?? 0) >= REWRITE_MAJOR;
}

/**
 * Visits the `.ts` and `.html` files that still hold 1.x code of a rewritten primitive.
 *
 * Once `@spartan-ng/brain` is 2.0 or later that is every file naming one of the primitives, unless
 * components.json says the workspace started on 2.0 or records the rewrite as applied: then nothing
 * is visited, because what is in the files was written for 2.0. `always` visits them all the same, for a generator run by hand.
 *
 * Before 2.0 it is only a file whose component imports a `<primitive>-next` entry point, whatever
 * components.json says.
 *
 * A helm copy the `Helm copies` check owns is never visited: components.json records it and it is still
 * what the CLI generated, so it is brought up to date by replacing it with the helm of the CLI. A copy
 * the user changed, or marked `custom`, is visited like any other file.
 */
export function visitRewriteFiles(
	tree: Tree,
	{ primitives, migration }: Rewrite,
	visit: (file: string, contents: string) => void,
	always = false,
): RewriteVisit {
	const released = isRewriteReleased(tree);
	if (released && !always && isRewriteSettled(tree, migration)) return 'applied';
	let found = released;
	const owned = ownedHelmCopies(tree);
	visitNotIgnoredFiles(tree, '/', (file) => {
		if (!file.endsWith('.ts') && !file.endsWith('.html')) return;
		if (owned(file)) return;
		const contents = tree.read(file, 'utf-8');
		if (!contents) return;
		const lower = contents.toLowerCase();
		if (!primitives.some((primitive) => lower.includes(primitive))) return;
		const next = primitives.some((primitive) => importsRewrite(tree, file, primitive));
		found ||= next;
		if (released || next) visit(file, contents);
	});
	return found ? 'visited' : 'unused';
}

/**
 * Records the rewrite as applied once nothing is left to do in a workspace on 2.0 or later, so it
 * runs once: code written afterwards is written for 2.0 and is left alone. Never records on 1.x,
 * where only the files that import the `-next` entry point were looked at.
 */
export function settleRewrite(tree: Tree, { migration }: Rewrite, remaining: number): void {
	if (isRewriteReleased(tree) && remaining === 0) recordAppliedMigration(tree, migration);
}

export const REWRITE_APPLIED_REASON =
	'components.json says the workspace started on 2.0 (startedOn), or records this rewrite as applied ' +
	'because it was migrated before.';

/**
 * Visits every `.ts` and `.html` file that uses the rewritten primitive: all files on 2.0 or later, and
 * before that the files whose component imports the `<primitive>-next` entry point. For a 1.x name that
 * 2.0 does not have, so finding it is enough and the rewrite needs no record. Returns false when nothing
 * applies. Helm copies the `Helm copies` check owns are not visited.
 */
export function visitRewrittenFiles(
	tree: Tree,
	primitive: string,
	visit: (file: string, contents: string) => void,
): boolean {
	const released = isRewriteReleased(tree);
	const owned = ownedHelmCopies(tree);
	let visited = released;
	visitNotIgnoredFiles(tree, '/', (file) => {
		if ((!file.endsWith('.ts') && !file.endsWith('.html')) || owned(file)) return;
		if (!released && !importsRewrite(tree, file, primitive)) return;
		const contents = tree.read(file, 'utf-8');
		visited = true;
		if (contents) visit(file, contents);
	});
	return visited;
}
