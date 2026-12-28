import ts from 'typescript';

const parse = (text: string) => ts.createSourceFile('file.ts', text, ts.ScriptTarget.Latest, true);

const namesOf = (name: ts.BindingName): string[] =>
	ts.isIdentifier(name)
		? [name.text]
		: name.elements.flatMap((element) => (ts.isOmittedExpression(element) ? [] : namesOf(element.name)));

/** The names a module exports, or null when it exports all of another one, which this file alone does not say. */
export function exportedNames(text: string): ReadonlySet<string> | null {
	const names = new Set<string>();
	for (const statement of parse(text).statements) {
		if (ts.isExportDeclaration(statement)) {
			const { exportClause } = statement;
			if (exportClause === undefined) return null;
			if (ts.isNamespaceExport(exportClause)) names.add(exportClause.name.text);
			else for (const { name } of exportClause.elements) names.add(name.text);
			continue;
		}
		if (!ts.canHaveModifiers(statement)) continue;
		if (!ts.getModifiers(statement)?.some(({ kind }) => kind === ts.SyntaxKind.ExportKeyword)) continue;
		if (ts.getModifiers(statement)?.some(({ kind }) => kind === ts.SyntaxKind.DefaultKeyword)) {
			names.add('default');
		} else if (ts.isVariableStatement(statement)) {
			for (const { name } of statement.declarationList.declarations) namesOf(name).forEach((each) => names.add(each));
		} else if (
			(ts.isClassDeclaration(statement) ||
				ts.isFunctionDeclaration(statement) ||
				ts.isInterfaceDeclaration(statement) ||
				ts.isTypeAliasDeclaration(statement) ||
				ts.isEnumDeclaration(statement) ||
				ts.isModuleDeclaration(statement) ||
				ts.isImportEqualsDeclaration(statement)) &&
			statement.name !== undefined
		) {
			names.add(statement.name.text);
		}
	}
	return names;
}

/** What a module imports or exports again by name, with the specifier it takes it from. */
export function namesTakenFrom(text: string): { from: string; name: string; start: number }[] {
	return parse(text).statements.flatMap((statement) => {
		if (!ts.isImportDeclaration(statement) && !ts.isExportDeclaration(statement)) return [];
		const { moduleSpecifier } = statement;
		const named = ts.isImportDeclaration(statement) ? statement.importClause?.namedBindings : statement.exportClause;
		if (moduleSpecifier === undefined || !ts.isStringLiteral(moduleSpecifier) || named === undefined) return [];
		if (!ts.isNamedImports(named) && !ts.isNamedExports(named)) return [];
		return [...named.elements].map((element) => ({
			from: moduleSpecifier.text,
			name: (element.propertyName ?? element.name).text,
			start: element.getStart(),
		}));
	});
}
