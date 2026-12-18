import { formatFiles, readJson, readProjectConfiguration, type Tree, writeJson } from '@nx/devkit';
import * as path from 'node:path';
import type { PackageJson } from 'nx/src/utils/package-json';
import { addPrimitiveToSupportedUILibraries } from './lib/add-primitive-to-supported-ui-libraries';
import { findEntrypoints } from './lib/entrypoints';
import {
	copyFilesFromHlmLibToGenerator,
	createSharedGeneratorFiles,
	recursivelyDelete,
	recursivelyFindFiles,
} from './lib/file-management';
import type { HlmToCliGeneratorGeneratorSchema } from './schema';

const outputDir = 'libs/cli/src/generators/ui';

async function createGeneratorFromHlmLibrary(
	tree: Tree,
	entrypoint: string,
	options: HlmToCliGeneratorGeneratorSchema,
) {
	const supportedUILibsJsonPath = path.join(outputDir, 'supported-ui-libraries.json');

	const generatorPath = path.join(outputDir, 'libs', entrypoint);

	if (tree.exists(generatorPath)) {
		recursivelyDelete(tree, generatorPath);
	}

	const peerDependencies = getPeerDependencies(tree, entrypoint);

	const srcPath = path.join('libs/helm', entrypoint, 'src');
	const projectRoot = path.join(outputDir, 'libs', entrypoint);
	const filesPath = path.join(projectRoot, 'files');

	addPrimitiveToSupportedUILibraries(tree, supportedUILibsJsonPath, entrypoint, entrypoint, peerDependencies);
	copyFilesFromHlmLibToGenerator(tree, srcPath, filesPath, options);
	createSharedGeneratorFiles(tree, projectRoot, options, entrypoint);
}

export async function hlmCliNxGeneratorGenerator(tree: Tree, options: HlmToCliGeneratorGeneratorSchema) {
	// empty the output json file - this ensures that we don't include any old entries
	writeJson(tree, path.join(outputDir, 'supported-ui-libraries.json'), {});

	const entrypoints = getEntrypoints(tree);

	for (const entrypoint of entrypoints) {
		createGeneratorFromHlmLibrary(tree, entrypoint, options);
	}

	await formatFiles(tree);
}

export default hlmCliNxGeneratorGenerator;

function getEntrypoints(tree: Tree) {
	return findEntrypoints(tree, readProjectConfiguration(tree, 'helm').root);
}

/**
 * Get the source files of the entrypoint.
 * @param tree The tree object
 * @param entrypoint The entrypoint to scan
 * @returns An array of file paths
 */
function getEntrypointSourceFiles(tree: Tree, entrypoint: string) {
	const project = readProjectConfiguration(tree, 'helm');
	const entrypointPath = path.join(project.root, entrypoint);

	if (!tree.exists(entrypointPath)) {
		throw new Error(`The entrypoint ${entrypoint} does not exist at ${entrypointPath}`);
	}

	return recursivelyFindFiles(tree, entrypointPath).filter((file) => file.endsWith('.ts'));
}

/**
 * Scan the files in the entrypoint and find all the peer dependencies that are used in the files.
 * @param tree The tree object
 * @param entrypoint The entrypoint to scan
 * @returns A map of peer dependencies and their versions
 */
function getPeerDependencies(tree: Tree, entrypoint: string) {
	const project = readProjectConfiguration(tree, 'helm');
	const entrypointPath = path.join(project.root, entrypoint);

	if (!tree.exists(entrypointPath)) {
		throw new Error(`The entrypoint ${entrypoint} does not exist at ${entrypointPath}`);
	}

	const packageJsonPath = path.join(project.root, 'package.json');

	if (!tree.exists(packageJsonPath)) {
		throw new Error(`The package.json file does not exist at ${packageJsonPath}`);
	}

	const allPeerDependencies = readJson<PackageJson>(tree, packageJsonPath).peerDependencies;

	const tsFiles = getEntrypointSourceFiles(tree, entrypoint);

	const peerDependencies: Record<string, string> = {};

	for (const file of tsFiles) {
		const fileContent = tree.read(file, 'utf-8') ?? '';

		for (const [dependency, version] of Object.entries(allPeerDependencies)) {
			// match the module specifier (e.g. 'cn' or 'cn/config'), not any occurrence of the name in the file
			const escapedDependency = dependency.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
			if (new RegExp(`['"]${escapedDependency}(/[^'"]*)?['"]`).test(fileContent)) {
				peerDependencies[dependency] = version;
			}
		}
	}
	return peerDependencies;
}
