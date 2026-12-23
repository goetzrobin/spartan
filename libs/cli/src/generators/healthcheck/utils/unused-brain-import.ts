import type { Tree } from '@nx/devkit';
import ts from 'typescript';
import { visitFiles } from '../../../utils/visit-files';
import { templateFilesOf } from './code-of-1x';

export interface BrainDirective {
	name: string;
	/** The entry point that exports it, in this release and in an earlier one. */
	entry: RegExp;
	/** What applies the directive in a template: the element, and the attribute if it has one. */
	usage: RegExp;
}

/**
 * Removes the import of a brain directive, and the directive from each `imports` array, where a migration to helm
 * left nothing that uses it. A module does not say which templates it serves, so it keeps the import as long as any
 * template of the workspace uses the directive.
 */
export function removeUnusedBrainImport(
	tree: Tree,
	{ name, entry, usage }: BrainDirective,
	mayRemove: (files: readonly string[]) => boolean = () => true,
): void {
	let isUsedAnywhere: boolean | null = null;
	const uses = (file: string) => usage.test(tree.read(file, 'utf-8') ?? '');
	const usedAnywhere = () => {
		if (isUsedAnywhere !== null) return isUsedAnywhere;
		let used = false;
		visitFiles(tree, '/', (file) => {
			used ||= /\.(?:ts|html)$/.test(file) && uses(file);
		});
		return (isUsedAnywhere = used);
	};

	visitFiles(tree, '/', (file) => {
		if (!file.endsWith('.ts')) return;
		const content = tree.read(file, 'utf-8') ?? '';
		if (!content.includes(name)) return;
		const files = [file, ...templateFilesOf(tree, file, content)];
		if (!mayRemove(files) || files.some(uses) || (content.includes('@NgModule') && usedAnywhere())) return;
		const updated = withoutImport(content, name, entry);
		if (updated !== content) tree.write(file, updated);
	});
}

/** The code without the import, or the same code when something else may use the name. */
function withoutImport(content: string, name: string, entry: RegExp): string {
	const source = ts.createSourceFile('file.ts', content, ts.ScriptTarget.Latest, true);
	if (hasTemplateFromElsewhere(source)) return content;
	for (const statement of source.statements) {
		if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue;
		const bindings = statement.importClause?.namedBindings;
		if (!entry.test(statement.moduleSpecifier.text) || !bindings || !ts.isNamedImports(bindings)) continue;
		const specifier = bindings.elements.find((element) => (element.propertyName ?? element.name).text === name);
		if (!specifier) continue;

		const listed = listedInImports(source, specifier.name);
		if (listed === null) return content;
		const isOnly = bindings.elements.length === 1 && !statement.importClause?.name;
		const cuts = [
			isOnly ? { start: statement.getStart(), end: statement.end } : cutOf(content, specifier, bindings.elements),
			...listed.map((element) => cutOf(content, element, element.parent.elements)),
		];
		let result = '';
		let offset = 0;
		for (const { start, end } of cuts.sort((a, b) => a.start - b.start)) {
			result += content.slice(offset, start);
			offset = end;
		}
		return result + content.slice(offset);
	}
	return content;
}

type Listed = ts.Identifier & { parent: ts.ArrayLiteralExpression };

const isListed = (node: ts.Identifier): node is Listed =>
	ts.isArrayLiteralExpression(node.parent) &&
	ts.isPropertyAssignment(node.parent.parent) &&
	node.parent.parent.name.getText() === 'imports';

/** Each place in an `imports` array that has the imported name, or null when the code uses it elsewhere too. */
function listedInImports(source: ts.SourceFile, imported: ts.Identifier): Listed[] | null {
	const listed: Listed[] = [];
	let isUsedElsewhere = false;
	const visit = (node: ts.Node): void => {
		if (ts.isIdentifier(node) && node.text === imported.text && node.parent !== imported.parent) {
			if (isListed(node)) listed.push(node);
			else isUsedElsewhere = true;
		}
		ts.forEachChild(node, visit);
	};
	visit(source);
	return isUsedElsewhere ? null : listed;
}

/** An element of a list with the comma that separates it from the next one, or from the one before. Comments stay. */
function cutOf(text: string, element: ts.Node, list: ts.NodeArray<ts.Node>): { start: number; end: number } {
	const start = element.getStart();
	const index = list.indexOf(element);
	const next = list[index + 1];
	if (next) return { start, end: next.pos + (/^\s*/.exec(text.slice(next.pos))?.[0].length ?? 0) };
	const isAfterComment = text.slice(element.pos, start).trim() !== '';
	// with no element before it, or one whose comma stays, a trailing comma goes too: it would leave a hole
	if (index === 0 || isAfterComment) return { start, end: list.end };
	return { start: list[index - 1].end, end: element.end };
}

/** Whether a component takes its template from code that is not in the file, so that nothing tells what it uses. */
function hasTemplateFromElsewhere(source: ts.SourceFile): boolean {
	const declared = new Set<string>();
	const used = new Set<string>();
	const visit = (node: ts.Node, isInTemplate: boolean): void => {
		if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name)) declared.add(node.name.text);
		if (ts.isShorthandPropertyAssignment(node) && node.name.text === 'template') used.add('template');
		if (isInTemplate && ts.isIdentifier(node)) used.add(node.text);
		const isTemplate = ts.isPropertyAssignment(node) && node.name.getText() === 'template';
		ts.forEachChild(node, (child) => visit(child, isInTemplate || (isTemplate && child === node.initializer)));
	};
	visit(source, false);
	return [...used].some((name) => !declared.has(name));
}
