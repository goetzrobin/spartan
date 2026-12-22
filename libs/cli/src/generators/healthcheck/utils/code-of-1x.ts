import type { Tree } from '@nx/devkit';
import { basename, dirname, join } from 'node:path/posix';
import { brainMajorOfNewWorkspace, majorOfBrain, REWRITE_MAJOR } from '../../../utils/applied-migrations';
import { componentOf } from './rewrite-files';
import { templateTextsOf } from './template-text';
import { visitUserFiles } from './user-files';

/**
 * Whether the code can be written for 2.0: brain is 2.0 or later, or is declared in a way that does not say its
 * version (`catalog:`, `workspace:*`, only in the package.json of an app) and is not installed either.
 */
export function mayBeOn2(tree: Tree): boolean {
	const major = majorOfBrain(tree) ?? brainMajorOfNewWorkspace(tree);
	return major === 'unknown' || (major !== null && major >= REWRITE_MAJOR);
}

/** The template files of a TypeScript file: the ones it names, and the one beside it. */
export function templateFilesOf(tree: Tree, file: string, contents: string): string[] {
	if (!file.endsWith('.ts')) return [];
	const named = [...contents.matchAll(/templateUrl:\s*['"`]([^'"`]+)['"`]/g)].map(([, url]) =>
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

/**
 * Whether a template that a file serves uses one of the brain parts `part` finds. A component has its own templates. A
 * module, or an array that components share, can serve any template of the workspace.
 */
export function servesBrainParts(tree: Tree, file: string, part: RegExp): boolean {
	const contents = componentOf(tree, file) ?? tree.read(file, 'utf-8') ?? '';
	const hasPart = (path: string, text: string) => templateTextsOf(path, text).some((template) => part.test(template));
	if (contents.includes('@Component')) {
		const paths = [file, ...templateFilesOf(tree, file.replace(/\.html$/, '.ts'), contents)];
		return hasPart('component.ts', contents) || paths.some((path) => hasPart(path, tree.read(path, 'utf-8') ?? ''));
	}
	let found = false;
	visitUserFiles(tree, (path) => {
		if (found || (!path.endsWith('.ts') && !path.endsWith('.html'))) return;
		found = hasPart(path, tree.read(path, 'utf-8') ?? '');
	});
	return found;
}
