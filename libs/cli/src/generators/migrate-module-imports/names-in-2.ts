import { type Tree, visitNotIgnoredFiles } from '@nx/devkit';

/** The names of the import map that 2.0 exports too, each with the entry point that has it. */
export const NAMES_IN_2: Readonly<Record<string, string>> = {
	BrnContextMenuImports: '@spartan-ng/brain/context-menu',
};

/** Where 1.x exported these names. */
const MENU_OF_1X = String.raw`['"]@spartan-ng/(?:brain/menu|ui-menu-brain)['"]`;

const takes = (keyword: 'import' | 'export', name: string, from: string) =>
	new RegExp(String.raw`\b${keyword}\s*\{[^}]*\b${name}\b[^}]*\}\s*from\s*${from}`);

/**
 * Tells whether a file has a name of the import map with its meaning of 1.x. For a name that 2.0 exports too, that is
 * a file that takes it from the menu of 1.x, or from a file of the user that passes it on from there.
 */
export function hasNameOf1x(tree: Tree): (file: string, contents: string, name: string) => boolean {
	// read before anything is changed: a fix renames the file that passes a name on, and then the files that import it
	const passedOn = new Set<string>();
	const passedOnOf2 = new Set<string>();
	visitNotIgnoredFiles(tree, '/', (file) => {
		if (!file.endsWith('.ts')) return;
		const contents = tree.read(file, 'utf-8') ?? '';
		for (const [name, entry] of Object.entries(NAMES_IN_2)) {
			if (!contents.includes(name)) continue;
			if (takes('export', name, MENU_OF_1X).test(contents)) passedOn.add(name);
			if (takes('export', name, `['"]${entry}(?:-next)?['"]`).test(contents)) passedOnOf2.add(name);
		}
	});
	return (file, contents, name) => {
		if (!(name in NAMES_IN_2)) return true;
		if (!file.endsWith('.ts')) return false;
		if (takes('import', name, MENU_OF_1X).test(contents) || takes('export', name, MENU_OF_1X).test(contents))
			return true;
		return (
			takes('import', name, String.raw`['"](?!@spartan-ng/)[^'"]*['"]`).test(contents) &&
			passedOn.has(name) &&
			!passedOnOf2.has(name)
		);
	};
}
