import type { Tree } from '@nx/devkit';
import { basename, dirname, join } from 'node:path/posix';
import { brainMajorOfNewWorkspace, majorOfBrain, REWRITE_MAJOR } from '../../../utils/applied-migrations';
import { componentOf, importsRewrite } from './rewrite-files';
import { visitUserFiles } from './user-files';

/**
 * Whether the code can be written for 2.0: brain is 2.0 or later, or is declared in a way that does not say its
 * version (`catalog:`, `workspace:*`, only in the package.json of an app) and is not installed either.
 */
export function mayBeOn2(tree: Tree): boolean {
	const major = majorOfBrain(tree) ?? brainMajorOfNewWorkspace(tree);
	return major === 'unknown' || (major !== null && major >= REWRITE_MAJOR);
}

/**
 * Tells whether the code of a primitive in a file is that of 2.0: the workspace can be on 2.0, or the component of the
 * file imports the `<primitive>-next` entry point. A fix of an early 1.x release leaves a name alone there that 2.0
 * has too.
 */
export function codeOf2(tree: Tree): (file: string, primitive: string) => boolean {
	const released = mayBeOn2(tree);
	return (file, primitive) => released || importsRewrite(tree, file, primitive);
}

/** The template files of a TypeScript file: the ones it names, and the one beside it. */
export function templateFilesOf(tree: Tree, file: string, contents: string): string[] {
	if (!file.endsWith('.ts')) return [];
	const named = [...contents.matchAll(/templateUrl['"]?\s*:\s*['"`]([^'"`]+)['"`]/g)].map(([, url]) =>
		join(dirname(file), url),
	);
	const beside = join(dirname(file), basename(file).replace(/\.ts$/, '.html'));
	return [...new Set([beside, ...named])].filter((path) => tree.exists(path));
}

/**
 * Visits the user's files that a fix of an early 1.x release may change. On 1.x that is every file. 2.0 has
 * libraries, classes and elements with the names those fixes look for, so on 2.0, or when the version is not known, it is only a file whose
 * component or template has something 2.0 never had (`onlyIn1x`); null when nothing tells the two apart.
 */
export function visitCodeOf1x(tree: Tree, onlyIn1x: RegExp | null, visitor: (file: string) => void): void {
	const released = mayBeOn2(tree);
	if (released && onlyIn1x === null) return;
	visitUserFiles(tree, (file) => {
		if (!released) return visitor(file);
		if (!file.endsWith('.ts') && !file.endsWith('.html')) return;
		const contents = tree.read(file, 'utf-8') ?? '';
		const templates = templateFilesOf(tree, file, contents).map((path) => tree.read(path, 'utf-8') ?? '');
		const texts = [contents, componentOf(tree, file) ?? '', ...templates];
		if (texts.some((text) => onlyIn1x?.test(text))) visitor(file);
	});
}
