import {
	addDependenciesToPackageJson,
	generateFiles,
	type GeneratorCallback,
	joinPathFragments,
	runTasksInSerial,
	type Tree,
	updateJson,
	visitNotIgnoredFiles,
} from '@nx/devkit';
import { addTsConfigPath, getRootTsConfigPathInTree } from '@nx/js';
import * as path from 'node:path';

import { readTsConfigPathsFromTree } from '../../utils/tsconfig';
import { getInstalledPackageVersion } from '../../utils/version-utils';
import { buildDependencyArray, buildDevDependencyArray } from './lib/build-dependency-array';
import { deleteFiles } from './lib/deleteFiles';
import { getTargetLibraryDirectory } from './lib/get-target-library-directory';
import { initializeAngularLibrary } from './lib/initialize-angular-library';
import { filterUnregisteredDependencies } from './lib/package-json-dependencies';

import { librarySecondaryEntryPointGenerator } from '@nx/angular/generators';

import { helmDigest, recordHelmFiles } from '../../utils/helm-files';
import { helmTemplatePaths, loadStyleMap } from './lib/render-helm';
import { singleLibName } from './lib/single-lib-name';
import { transformStyle } from './lib/styles/transform';
import type { HlmBaseGeneratorSchema } from './schema';
import { FALLBACK_ANGULAR_CDK_VERSION } from './versions';

function isAlreadyInstalled(tree: Tree, alias: string): boolean {
	const existingPaths = readTsConfigPathsFromTree(tree);
	return alias in existingPaths;
}

function setupAngularCliProject(tree: Tree, alias: string, targetLibDir: string) {
	addTsConfigPath(tree, alias, [`./${joinPathFragments(targetLibDir, 'src', 'index.ts').replace(/\\/g, '/')}`]);

	// The generated libraries live outside the app's `src`, so they aren't covered by tsconfig.app.json's
	// default `src/**/*.ts` include. The app still *builds* (the Angular builder follows the path-mapped
	// imports into the libs), but the TS language server treats the generated files as orphans compiled
	// without the root `paths`, so cross-lib imports (`@spartan-ng/helm/utils`, ...) show as "cannot find
	// module" in the editor. Add the generated component source dirs to the include so the files belong to
	// the app project and resolve in-editor, without pulling specs/stories/helpers under the components dir
	// into the app program.
	const componentsBaseDir = path.posix.dirname(targetLibDir.replace(/\\/g, '/'));
	ensureAppTsConfigIncludes(tree, `${componentsBaseDir}/**/src/**/*.ts`);
}

// Adds `glob` to the Angular CLI app's tsconfig.app.json `include` (idempotent). Targets tsconfig.app.json
// by convention - the default build/typecheck tsconfig for an `ng new` app; a non-standard app tsconfig is
// left untouched (the spartan angular-cli flow assumes the default layout).
function ensureAppTsConfigIncludes(tree: Tree, glob: string) {
	const tsConfigAppPath = 'tsconfig.app.json';
	if (!tree.exists(tsConfigAppPath)) {
		return;
	}
	updateJson(tree, tsConfigAppPath, (json) => {
		if (!Array.isArray(json.include)) {
			// With no `include`, TypeScript implicitly compiles every `.ts` under the config dir. Seeding the
			// array with just our glob would silently replace that with "only the generated libs", dropping the
			// app's own `src` from the editor program. Preserve the implicit `src` coverage before appending.
			json.include = ['src/**/*.ts'];
		}
		if (!json.include.includes(glob)) {
			json.include.push(glob);
		}
		return json;
	});
}

// nx's `librarySecondaryEntryPointGenerator` appends an entrypoint-prefixed copy of every existing
// include/exclude glob each time it runs (see `updateTsConfigIncludedFiles`). When many entrypoints
// are generated into the same library - e.g. `migrate-helm-libraries` (or `ui`) with "all" selected -
// these arrays double on every call until `JSON.stringify` throws `RangeError: Invalid string length`.
//
// The library already includes a recursive `**/*.ts` glob, which matches files in every entrypoint
// subdirectory, so the prefixed copies are redundant. This collapses them back to a bounded, equivalent
// set of recursive globs. It is idempotent, so it stays bounded no matter how many entrypoints are added.
// Collapses the entrypoint-prefixed globs nx accumulates back into their recursive equivalents, keeping
// `tsconfig.lib.json` bounded. For each glob in `recursiveGlobs` (e.g. `**/*.ts`), any "scoped variant"
// that it already covers - the recursive glob itself, or a sub-path form like `accordion/src/**/*.ts`
// that ends in the same `*.ext` suffix - is dropped, and the single recursive glob is restored *only if*
// such a variant was present. Patterns that aren't a scoped variant (literal files like `jest.config.ts`,
// a root-only `*.ts`, or a custom glob) are preserved untouched, and no recursive glob is injected unless
// it was already represented - so the function never widens or adds globs the tsconfig didn't already imply.
export function dedupeEntrypointGlobs(patterns: string[], recursiveGlobs: string[]): string[] {
	// The suffix each recursive glob covers in every subdirectory, e.g. '**/*.ts' -> '*.ts'.
	const suffixes = recursiveGlobs.map((glob) => glob.replace(/^\*\*\//, ''));
	const variantSeen = recursiveGlobs.map(() => false);
	// A pattern is a scoped variant of recursiveGlobs[i] only if it is that glob itself, or a recursive
	// sub-path glob (contains `/**/` and ends in `/<suffix>`) - exactly the shape nx prepends per entry
	// point, e.g. `accordion/src/**/*.ts`. A flat `*.ts` or a custom `tools/*.ts` is NOT a variant and is
	// left untouched, so user globs are never widened or dropped.
	const variantIndex = (pattern: string) =>
		recursiveGlobs.findIndex(
			(recursive, i) => pattern === recursive || (pattern.includes('/**/') && pattern.endsWith(`/${suffixes[i]}`)),
		);

	const result = patterns.filter((pattern) => {
		const index = variantIndex(pattern);
		if (index === -1) {
			return true; // unrelated glob - keep as-is
		}
		variantSeen[index] = true;
		return false; // redundant scoped variant - drop it
	});
	recursiveGlobs.forEach((glob, i) => {
		if (variantSeen[i]) {
			result.push(glob);
		}
	});
	return result;
}

// Targets `tsconfig.lib.json` by convention: that's the file `initializeAngularEntrypoint` seeds and the
// default build tsConfig for an @nx/angular library, which is also the file nx's secondary-entrypoint
// generator inflates. A library whose build target points its tsConfig elsewhere isn't normalized here,
// but the spartan generators never produce that shape.
function normalizeEntrypointTsConfig(tree: Tree, libraryDir: string): void {
	const tsConfigLibPath = joinPathFragments(libraryDir, 'tsconfig.lib.json');
	if (!tree.exists(tsConfigLibPath)) {
		return;
	}
	updateJson(tree, tsConfigLibPath, (json) => {
		if (Array.isArray(json.include)) {
			json.include = dedupeEntrypointGlobs(json.include, ['**/*.ts']);
		}
		if (Array.isArray(json.exclude)) {
			json.exclude = dedupeEntrypointGlobs(json.exclude, ['**/*.spec.ts', '**/*.test.ts']);
		}
		return json;
	});
}

async function generateEntrypointFiles(tree: Tree, alias: string, options: HlmBaseGeneratorSchema): Promise<string> {
	const targetLibDir = `${options.directory}/${options.name}/src`;

	if (options.buildable) {
		// Normalize before *and* after: if tsconfig.lib.json is already bloated from an earlier run, the
		// nx generator would re-double the existing arrays and could throw "Invalid string length" before
		// the post-call cleanup runs. Pre-normalizing makes a dirty workspace recover deterministically.
		normalizeEntrypointTsConfig(tree, options.directory);
		await librarySecondaryEntryPointGenerator(tree, {
			name: options.name,
			library: singleLibName,
			skipFormat: true,
			skipModule: true,
		});
		// Collapse the redundant entrypoint-prefixed globs nx just appended so the include/exclude
		// arrays stay bounded as more entrypoints are added. See `dedupeEntrypointGlobs`.
		normalizeEntrypointTsConfig(tree, options.directory);
	} else {
		// Resolve the workspace's root tsconfig rather than assuming tsconfig.base.json - a standalone nx
		// workspace registers paths in tsconfig.json (there is no base file).
		updateJson(tree, getRootTsConfigPathInTree(tree), (json) => {
			json.compilerOptions ||= {};
			json.compilerOptions.paths ||= {};
			json.compilerOptions.paths[alias] = [`./${joinPathFragments(targetLibDir, 'index.ts').replace(/\\/g, '/')}`];
			return json;
		});
	}
	generateFiles(tree, path.join(__dirname, '..', 'ui', 'libs', options.name, 'files'), targetLibDir, options);
	return targetLibDir;
}

function generateLibraryFiles(tree: Tree, targetLibDir: string, options: HlmBaseGeneratorSchema) {
	const deletePath = joinPathFragments(options.directory, options.name, 'src', 'lib', options.name);
	deleteFiles(tree, deletePath);

	generateFiles(
		tree,
		path.join(__dirname, '..', 'ui', 'libs', options.name, 'files'),
		joinPathFragments(targetLibDir, 'src'),
		options,
	);
}

function registerDependencies(tree: Tree, options: HlmBaseGeneratorSchema): GeneratorCallback | undefined {
	const cdkVersion = getInstalledPackageVersion(tree, '@angular/cdk', FALLBACK_ANGULAR_CDK_VERSION, true);
	const { dependencies, devDependencies } = filterUnregisteredDependencies(
		tree,
		buildDependencyArray(tree, options, cdkVersion),
		buildDevDependencyArray(),
	);
	if (Object.keys(dependencies).length === 0 && Object.keys(devDependencies).length === 0) {
		return undefined;
	}
	return addDependenciesToPackageJson(tree, dependencies, devDependencies);
}

export async function hlmBaseGenerator(tree: Tree, options: HlmBaseGeneratorSchema) {
	const tasks: GeneratorCallback[] = [];
	const targetLibDir = getTargetLibraryDirectory(options, tree);
	const tsConfigAlias = `${options.importAlias}/${options.name}`;

	if (isAlreadyInstalled(tree, tsConfigAlias)) {
		console.log(`Skipping ${tsConfigAlias}. It's already installed!`);
		return runTasksInSerial(...tasks);
	}

	if (options.angularCli) {
		setupAngularCliProject(tree, tsConfigAlias, targetLibDir);
	} else if (options.generateAs === 'library') {
		tasks.push(await initializeAngularLibrary(tree, options));
	}
	let filesPath = targetLibDir;

	if (options.generateAs === 'entrypoint') {
		filesPath = await generateEntrypointFiles(tree, tsConfigAlias, options);
	} else {
		generateLibraryFiles(tree, targetLibDir, options);
	}

	const styleMap = await loadStyleMap(options.style);
	const generatedFiles: string[] = [];

	visitNotIgnoredFiles(tree, filesPath, (filePath) => {
		generatedFiles.push(filePath);
	});

	for (const filePath of generatedFiles) {
		const content = tree.read(filePath, 'utf-8');
		if (!content) continue;
		const transformed = await transformStyle(content, { styleMap });
		tree.write(filePath, transformed);
	}

	await recordGeneratedHelmFiles(
		tree,
		options,
		options.generateAs === 'entrypoint' ? filesPath : joinPathFragments(targetLibDir, 'src'),
	);

	const dependencyTask = registerDependencies(tree, options);
	if (dependencyTask) {
		tasks.push(dependencyTask);
	}

	return runTasksInSerial(...tasks);
}

/**
 * Records in components.json the digest of every file the templates of the library put in `srcDir`, so
 * a later CLI knows what it generated and can tell an unchanged copy from one the user changed.
 */
async function recordGeneratedHelmFiles(tree: Tree, options: HlmBaseGeneratorSchema, srcDir: string) {
	const entries: Record<string, string> = {};
	for (const file of await helmTemplatePaths(options.name)) {
		const generated = joinPathFragments(srcDir, file);
		const content = tree.read(generated, 'utf-8');
		if (content !== null) entries[generated] = helmDigest(content, options.importAlias);
	}
	recordHelmFiles(tree, entries);
}

export default hlmBaseGenerator;
