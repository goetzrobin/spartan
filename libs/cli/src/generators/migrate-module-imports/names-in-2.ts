/** The names of the import map that 2.0 exports too, each with the entry point that has it. */
export const NAMES_IN_2: Readonly<Record<string, string>> = {
	BrnContextMenuImports: '@spartan-ng/brain/context-menu',
};

/** Whether a file takes a name of the map from the entry point that exports it in 2.0. */
export function isNameOf2(contents: string, name: string): boolean {
	const entry = NAMES_IN_2[name];
	if (entry === undefined) return false;
	return new RegExp(`\\{[^}]*\\b${name}\\b[^}]*\\}\\s*from\\s*['"]${entry}(?:-next)?['"]`).test(contents);
}
