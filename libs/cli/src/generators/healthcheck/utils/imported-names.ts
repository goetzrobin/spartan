import ts from 'typescript';

export interface ImportedName {
	/** The name the package exports, not the one the file gives it. */
	name: string;
	start: number;
}

/** Finds the names a file imports from a package, or exports from it again. A namespace import names none. */
export function importedNames(text: string, from: string): ImportedName[] {
	if (!text.includes(from)) return [];
	const source = ts.createSourceFile('file.ts', text, ts.ScriptTarget.Latest, true);
	return source.statements.flatMap((statement) => {
		if (!ts.isImportDeclaration(statement) && !ts.isExportDeclaration(statement)) return [];
		const { moduleSpecifier } = statement;
		if (moduleSpecifier === undefined || !ts.isStringLiteral(moduleSpecifier) || moduleSpecifier.text !== from)
			return [];
		const names = ts.isImportDeclaration(statement) ? statement.importClause?.namedBindings : statement.exportClause;
		if (names === undefined || !(ts.isNamedImports(names) || ts.isNamedExports(names))) return [];
		return [...names.elements].map((element) => ({
			name: (element.propertyName ?? element.name).text,
			start: element.getStart(),
		}));
	});
}
