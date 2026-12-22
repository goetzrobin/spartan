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

/** What tells the brain parts of a library from everything else. */
export interface BrainParts {
	/** A brain part in a template that has no helm part in its place. */
	part: RegExp;
	/** The entry point of the brain library. */
	library: string;
	/** Files of the helm library itself, which is built on the brain parts. */
	isHelm(file: string): boolean;
}

/**
 * Tells whether a template that a file serves uses a brain part. The answers are about the workspace as it is now, also
 * after a fix has changed some of its files, because an import and the templates it serves have to change together.
 *
 * The text of a file counts as a whole: a template can also be a constant, or an argument in a story or a test. A
 * component that imports the brain library itself serves its own templates. Everything else can serve any template of
 * the workspace: a module, an array that components share, a story, and a component that gets the parts from one of them.
 */
export function brainPartsServed(tree: Tree, { part, library, isHelm }: BrainParts): (file: string) => boolean {
	const texts = new Map<string, string>();
	const owners = new Map<string, string[]>();
	visitUserFiles(tree, (file) => {
		if ((!file.endsWith('.ts') && !file.endsWith('.html')) || isHelm(file)) return;
		const text = tree.read(file, 'utf-8') ?? '';
		texts.set(file, text);
		for (const template of templateFilesOf(tree, file, text)) {
			owners.set(template, [...(owners.get(template) ?? []), file]);
		}
	});
	const uses = (file: string) => part.test(texts.get(file) ?? '');
	const isAnywhere = [...texts.keys()].some(uses);
	const imports = new RegExp(`['"]${library}['"]`);

	const componentKeeps = (file: string) => {
		const text = texts.get(file) ?? '';
		if (uses(file) || templateFilesOf(tree, file, text).some(uses)) return true;
		const servesItself = text.includes('@Component') && !text.includes('@NgModule') && imports.test(text);
		return !servesItself && isAnywhere;
	};
	const templateKeeps = (file: string) => {
		const components = owners.get(file) ?? [];
		return uses(file) || (components.length === 0 ? isAnywhere : components.some(componentKeeps));
	};
	return (file) =>
		file.endsWith('.html')
			? templateKeeps(file)
			: componentKeeps(file) || templateFilesOf(tree, file, texts.get(file) ?? '').some(templateKeeps);
}
