import { readJson, type Tree, visitNotIgnoredFiles } from '@nx/devkit';
import { basename, dirname, join } from 'node:path/posix';
import { intersects, major as majorOf, valid } from 'semver';
import ts from 'typescript';
import { brainMajorOfNewWorkspace, majorOfBrain, REWRITE_MAJOR } from '../../../utils/applied-migrations';
import { componentOf } from './rewrite-files';
import { visitUserFiles } from './user-files';

const BRAIN = '@spartan-ng/brain';

/**
 * Whether the code can be written for 2.0: brain is 2.0 or later, or is declared in a way that does not say its
 * version (`catalog:`, `workspace:*`, only in the package.json of an app, a range of 1.x and 2.0 as `*`) and is not
 * installed either.
 */
export function mayBeOn2(tree: Tree): boolean {
	const major = allowsBothMajors(tree) ? installedMajor(tree) : (majorOfBrain(tree) ?? brainMajorOfNewWorkspace(tree));
	return major === 'unknown' || (major !== null && major >= REWRITE_MAJOR);
}

/** Whether the range of brain in the package.json allows 1.x and 2.0, as `*` and `>=1.0.0` do. */
function allowsBothMajors(tree: Tree): boolean {
	if ((majorOfBrain(tree) ?? REWRITE_MAJOR) >= REWRITE_MAJOR) return false;
	const { dependencies, devDependencies } = readJson(tree, 'package.json');
	return intersects({ ...dependencies, ...devDependencies }[BRAIN], `>=${REWRITE_MAJOR}.0.0`);
}

function installedMajor(tree: Tree): number | 'unknown' {
	const installed = `node_modules/${BRAIN}/package.json`;
	const version = tree.exists(installed) ? valid(readJson(tree, installed).version) : null;
	return version === null ? 'unknown' : majorOf(version);
}

/** The files that say which code a file belongs to, read once for a check or a fix. */
interface Owners {
	/** The primitives a file imports from their `-next` entry points. */
	rewrites: ReadonlyMap<string, ReadonlySet<string>>;
	/** The components that name a template file. */
	components: ReadonlyMap<string, readonly string[]>;
	/** The modules that declare a class. */
	modules: ReadonlyMap<string, readonly string[]>;
}

function ownersIn(tree: Tree): Owners {
	const rewrites = new Map<string, Set<string>>();
	const components = new Map<string, string[]>();
	const modules = new Map<string, string[]>();
	visitNotIgnoredFiles(tree, '/', (file) => {
		if (!file.endsWith('.ts')) return;
		const contents = tree.read(file, 'utf-8') ?? '';
		if (contents.includes('-next')) {
			const primitives = ts
				.preProcessFile(contents)
				.importedFiles.flatMap(({ fileName }) => /\/([^/]+)-next$/.exec(fileName)?.[1] ?? []);
			if (primitives.length > 0) rewrites.set(file, new Set(primitives));
		}
		if (contents.includes('templateUrl')) {
			for (const template of templateFilesOf(tree, file, contents)) {
				components.set(template, [...(components.get(template) ?? []), file]);
			}
		}
		for (const [, declared] of contents.matchAll(/\bdeclarations\s*:\s*\[([^\]]*)\]/g)) {
			for (const [name] of declared.matchAll(/\w+/g)) modules.set(name, [...(modules.get(name) ?? []), file]);
		}
	});
	return { rewrites, components, modules };
}

/** The files that share most folders with a file: each app of a workspace can declare an `AppComponent`. */
function nearest(file: string, candidates: readonly string[]): string[] {
	const folders = dirname(file).split('/');
	const shared = candidates.map((candidate) => {
		const others = dirname(candidate).split('/');
		const end = folders.findIndex((folder, index) => folder !== others[index]);
		return end === -1 ? folders.length : end;
	});
	return candidates.filter((_, index) => shared[index] === Math.max(...shared));
}

/**
 * Tells whether the code of a primitive in a file is that of 2.0: the workspace can be on 2.0, or the component of the
 * file, or the module that declares it, imports the `<primitive>-next` entry point. A fix of an early 1.x release
 * leaves a name alone there that 2.0 has too.
 */
export function codeOf2(tree: Tree): (file: string, primitive: string) => boolean {
	if (mayBeOn2(tree)) return () => true;
	const { rewrites, components, modules } = ownersIn(tree);
	return (file, primitive) => {
		if (rewrites.size === 0) return false;
		const owners = file.endsWith('.ts') ? [file] : [file.replace(/\.html$/, '.ts'), ...(components.get(file) ?? [])];
		const declaring = owners
			.filter((owner) => tree.exists(owner))
			.flatMap((owner) =>
				[...(tree.read(owner, 'utf-8') ?? '').matchAll(/\bclass\s+(\w+)/g)].flatMap(([, name]) =>
					nearest(owner, modules.get(name) ?? []),
				),
			);
		return [...owners, ...declaring].some((owner) => rewrites.get(owner)?.has(primitive));
	};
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
