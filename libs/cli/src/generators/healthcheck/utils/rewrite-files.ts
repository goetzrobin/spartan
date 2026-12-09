import { readJson, type Tree, visitNotIgnoredFiles } from '@nx/devkit';
import * as semver from 'semver';

function majorOfBrain(tree: Tree): number | null {
	if (!tree.exists('package.json')) return null;
	const packageJson = readJson(tree, 'package.json');
	const range = { ...packageJson.dependencies, ...packageJson.devDependencies }['@spartan-ng/brain'];
	const version = typeof range === 'string' && semver.validRange(range) ? semver.minVersion(range) : null;
	return version?.major ?? null;
}

function componentOf(tree: Tree, file: string): string | null {
	if (file.endsWith('.ts')) return tree.read(file, 'utf-8');
	const component = file.replace(/\.html$/, '.ts');
	return tree.exists(component) ? tree.read(component, 'utf-8') : null;
}

/**
 * Visits the `.ts` and `.html` files whose primitive is the rewrite: every file that names the
 * primitive once `@spartan-ng/brain` is 2.0 or later, and before that only a file whose component
 * imports the `<primitive>-next` entry point. Returns whether the project uses the rewrite at all.
 */
export function visitRewriteFiles(
	tree: Tree,
	primitive: string,
	visit: (file: string, contents: string) => void,
): boolean {
	const nextImport = new RegExp(`from\\s+['"][^'"]*/${primitive}-next['"]`);
	const released = (majorOfBrain(tree) ?? 0) >= 2;
	let found = released;
	visitNotIgnoredFiles(tree, '/', (file) => {
		if (!file.endsWith('.ts') && !file.endsWith('.html')) return;
		const contents = tree.read(file, 'utf-8');
		if (!contents || !contents.toLowerCase().includes(primitive)) return;
		const next = nextImport.test(componentOf(tree, file) ?? '');
		found ||= next;
		if (released || next) visit(file, contents);
	});
	return found;
}
