import type { Tree } from '@nx/devkit';
import { basename, dirname, join } from 'node:path/posix';
import { brainMajorOfNewWorkspace, majorOfBrain, REWRITE_MAJOR } from '../../../utils/applied-migrations';
import { componentOf } from './rewrite-files';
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
 * Tells whether a template that a file serves uses one of the brain parts `part` finds. The text of a file counts as a
 * whole: a template can also be a constant, or an argument in a story or a test. A component with `imports` of its own
 * serves its own templates. Everything else can serve any template of the workspace: a module, an array that components
 * share, a story, and a component that a module declares, because the two have to change together.
 */
export function brainPartsServed(tree: Tree, part: RegExp): (file: string) => boolean {
	const read = (path: string) => tree.read(path, 'utf-8') ?? '';
	let inWorkspace: boolean | undefined;
	const isAnywhere = () => {
		if (inWorkspace !== undefined) return inWorkspace;
		let found = false;
		visitUserFiles(tree, (path) => {
			if (!found && /\.(?:ts|html)$/.test(path)) found = part.test(read(path));
		});
		inWorkspace = found;
		return found;
	};
	return (file) => {
		const component = componentOf(tree, file) ?? '';
		if (part.test(read(file))) return true;
		const templates = templateFilesOf(tree, file.replace(/\.html$/, '.ts'), component);
		if (part.test(component) || templates.some((path) => part.test(read(path)))) return true;
		const servesItself =
			component.includes('@Component') && !component.includes('@NgModule') && /\bimports\s*:/.test(component);
		return !servesItself && isAnywhere();
	};
}
