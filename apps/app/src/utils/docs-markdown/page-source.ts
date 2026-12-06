import { existsSync, readFileSync } from 'node:fs';
import * as path from 'node:path';
import ts from 'typescript';

export type CodeSource =
	{ readonly kind: 'snippet'; readonly key: string } | { readonly kind: 'text'; readonly text: string };

export interface PageSource {
	readonly template: string;
	readonly slug: string | null;
	readonly description: string | null;
	readonly code: ReadonlyMap<string, CodeSource>;
}

function parse(file: string): ts.SourceFile {
	return ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
}

function stringValue(node: ts.Expression): string | null {
	if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
	if (!ts.isTemplateExpression(node)) return null;
	return node.head.text + node.templateSpans.map((span) => span.literal.text).join('');
}

function exportedStrings(file: string): Map<string, string> {
	const strings = new Map<string, string>();
	if (!existsSync(file)) return strings;
	for (const statement of parse(file).statements) {
		if (!ts.isVariableStatement(statement)) continue;
		for (const declaration of statement.declarationList.declarations) {
			const value = declaration.initializer === undefined ? null : stringValue(declaration.initializer);
			if (ts.isIdentifier(declaration.name) && value !== null) strings.set(declaration.name.text, value);
		}
	}
	return strings;
}

function importedStrings(source: ts.SourceFile, file: string): Map<string, string> {
	const strings = new Map<string, string>();
	for (const statement of source.statements) {
		if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue;
		const specifier = statement.moduleSpecifier.text;
		if (!specifier.startsWith('.')) continue;
		const exported = exportedStrings(path.resolve(path.dirname(file), `${specifier}.ts`));
		const bindings = statement.importClause?.namedBindings;
		if (bindings === undefined || !ts.isNamedImports(bindings)) continue;
		for (const element of bindings.elements) {
			const value = exported.get((element.propertyName ?? element.name).text);
			if (value !== undefined) strings.set(element.name.text, value);
		}
	}
	return strings;
}

function snippetKey(node: ts.Expression): string | null {
	if (!ts.isCallExpression(node) || node.arguments.length !== 1) return null;
	const [arrow] = node.arguments;
	if (!ts.isArrowFunction(arrow) || !ts.isElementAccessExpression(arrow.body)) return null;
	const key = arrow.body.argumentExpression;
	return ts.isStringLiteral(key) ? key.text : null;
}

function componentTemplate(node: ts.ClassDeclaration): string | null {
	for (const decorator of ts.getDecorators(node) ?? []) {
		const call = decorator.expression;
		if (!ts.isCallExpression(call)) continue;
		const [options] = call.arguments;
		if (options === undefined || !ts.isObjectLiteralExpression(options)) continue;
		for (const property of options.properties) {
			if (ts.isPropertyAssignment(property) && property.name.getText() === 'template') {
				return stringValue(property.initializer);
			}
		}
	}
	return null;
}

function routeDescription(source: ts.SourceFile): string | null {
	const match = /metaWith\(\s*'[^']*',\s*'([^']*)'/.exec(source.text);
	return match?.[1] ?? null;
}

export function readPageSource(file: string): PageSource | null {
	const source = parse(file);
	const imported = importedStrings(source, file);
	const page = source.statements.find(
		(statement): statement is ts.ClassDeclaration =>
			ts.isClassDeclaration(statement) && componentTemplate(statement) !== null,
	);
	const template = page === undefined ? null : componentTemplate(page);
	if (page === undefined || template === null) return null;
	const code = new Map<string, CodeSource>();
	for (const member of page.members) {
		if (!ts.isPropertyDeclaration(member) || member.initializer === undefined) continue;
		const name = member.name.getText();
		const key = snippetKey(member.initializer);
		if (key !== null) code.set(name, { kind: 'snippet', key });
		const text = ts.isIdentifier(member.initializer) ? imported.get(member.initializer.text) : undefined;
		if (text !== undefined) code.set(name, { kind: 'text', text });
	}
	const slug = /getSnippets\('([^']+)'\)/.exec(source.text)?.[1] ?? null;
	return { template, slug, description: routeDescription(source), code };
}
