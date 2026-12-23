import { type Tree, visitNotIgnoredFiles } from '@nx/devkit';

/** The names of the import map that 2.0 exports too, each with the entry point that has it. */
export const NAMES_IN_2: Readonly<Record<string, string>> = {
	BrnContextMenuImports: '@spartan-ng/brain/context-menu',
};

/** Where 1.x exported these names. */
const MENU_OF_1X = String.raw`['"]@spartan-ng/(?:brain/menu|ui-menu-brain)['"]`;

const takes = (keyword: 'import' | 'export', name: string, from: string) =>
	new RegExp(String.raw`\b${keyword}\s*\{[^}]*\b${name}\b[^}]*\}\s*from\s*${from}`);

/** What the workspace takes from the two menus. */
interface MenusInUse {
	/** Whether a file names the menu of 1.x, which 2.0 does not have. */
	isOf1x: boolean;
	/** Whether a file names the entry point of 2.0. */
	isOf2: boolean;
	/** Whether a file of the user passes the name on from the menu of 1.x, and none from the entry point of 2.0. */
	isPassedOn: boolean;
}

function menusInUse(tree: Tree, name: string, entry: string): MenusInUse {
	const of2 = `['"]${entry}(?:-next)?['"]`;
	const passesOn = new RegExp(String.raw`\bexport\s*\{[^}]*\b${name}\b`);
	let isOf1x = false;
	let isOf2 = false;
	let isPassedOn = false;
	let isPassedOnFrom2 = false;
	visitNotIgnoredFiles(tree, '/', (file) => {
		if (!file.endsWith('.ts')) return;
		const contents = tree.read(file, 'utf-8') ?? '';
		const names1x = new RegExp(MENU_OF_1X).test(contents);
		const names2 = new RegExp(of2).test(contents);
		isOf1x ||= names1x;
		isOf2 ||= names2;
		isPassedOnFrom2 ||= new RegExp(String.raw`\bexport\s*\*[^;\n]*from\s*${of2}`).test(contents);
		if (!passesOn.test(contents)) return;
		isPassedOn ||= names1x;
		isPassedOnFrom2 ||= names2;
	});
	return { isOf1x, isOf2, isPassedOn: isPassedOn && !isPassedOnFrom2 };
}

/**
 * Tells whether a file has a name of the import map with its meaning of 1.x. A name that 2.0 exports too is of 1.x in
 * every file when the workspace uses the menu of 1.x and not the entry point of 2.0. When it uses both, it is of 1.x in
 * a file that takes it from the menu of 1.x, or from a file of the user that passes it on from there.
 */
export function hasNameOf1x(tree: Tree): (file: string, contents: string, name: string) => boolean {
	// read before anything is changed: a fix renames the file that passes a name on, and then the files that import it
	const menus = new Map(
		Object.entries(NAMES_IN_2).map(([name, entry]) => [name, menusInUse(tree, name, entry)] as const),
	);
	return (file, contents, name) => {
		const menu = menus.get(name);
		if (menu === undefined) return true;
		if (!file.endsWith('.ts') || !menu.isOf1x) return false;
		if (!menu.isOf2 || takes('import', name, MENU_OF_1X).test(contents)) return true;
		if (takes('export', name, MENU_OF_1X).test(contents)) return true;
		return menu.isPassedOn && takes('import', name, String.raw`['"](?!@spartan-ng/)[^'"]*['"]`).test(contents);
	};
}
