// Reads the fence messages out of TypeScript sources, so a test can check them against the grammar
// without running the code that builds them.
//
// A message is the first argument of `throw new Error(...)` (or `TypeError`, `RangeError`),
// `console.warn/error(...)`, `logger.warn/error(...)` and, in CLI health checks, `failure(...)`.
// String literals, template literals (each `${...}` becomes a sample value) and `+` of those are read
// directly; an identifier is followed to a `const` with such a value in the same file or in the file
// it is imported from, and a call to a function there whose body only returns such a value is followed
// to it. Anything else is returned as `dynamic`, with its place, for a test to list.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const ERRORS = new Set(['Error', 'TypeError', 'RangeError']);
const LOGGERS = new Set(['console', 'logger']);
const LEVELS = new Set(['warn', 'error']);
// Functions that pass a message through, changed only in names: their first argument is the text.
const PASS_THROUGH = new Set(['brnPopoverFamilyMessage']);
// Functions that print their first argument as a warning or an error.
const REPORTERS = new Set(['brnWarnAccordion', 'brnReportAccordion']);
export const SAMPLE = 'sample';

/** The `.ts` files under `dir`, without tests and test helpers. */
export function sourceFiles(dir) {
	if (!existsSync(dir)) return [];
	return readdirSync(dir, { recursive: true, withFileTypes: true })
		.filter((entry) => entry.isFile() && entry.name.endsWith('.ts'))
		.map((entry) => path.join(entry.parentPath, entry.name))
		.filter((file) => !/\.(spec|test)\.ts$|testing|test-helpers|fixture|\/files\//.test(file))
		.sort();
}

function parse(file) {
	return ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
}

function constantIn(source, name) {
	for (const statement of source.statements) {
		if (!ts.isVariableStatement(statement)) continue;
		if ((statement.declarationList.flags & ts.NodeFlags.Const) === 0) continue;
		for (const declaration of statement.declarationList.declarations) {
			if (ts.isIdentifier(declaration.name) && declaration.name.text === name && declaration.initializer) {
				return declaration.initializer;
			}
		}
	}
	return undefined;
}

/** The expression a function declared in `source` returns, when its body is a single `return`. */
function returnedBy(source, name) {
	for (const statement of source.statements) {
		if (!ts.isFunctionDeclaration(statement) || statement.name?.text !== name) continue;
		const body = statement.body?.statements ?? [];
		if (body.length === 1 && ts.isReturnStatement(body[0])) return body[0].expression;
	}
	return undefined;
}

function propertyIn(node, name) {
	let current = node.parent;
	while (current !== undefined && !ts.isClassLike(current)) current = current.parent;
	const member = current?.members.find(
		(candidate) => ts.isPropertyDeclaration(candidate) && candidate.name.getText() === name,
	);
	return member?.initializer;
}

function importedFrom(source, name) {
	for (const statement of source.statements) {
		if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue;
		const specifier = statement.moduleSpecifier.text;
		if (!specifier.startsWith('.')) continue;
		const bindings = statement.importClause?.namedBindings;
		if (!bindings || !ts.isNamedImports(bindings)) continue;
		const element = bindings.elements.find((candidate) => candidate.name.text === name);
		if (!element) continue;
		const file = path.resolve(path.dirname(source.fileName), `${specifier}.ts`);
		if (!existsSync(file)) return undefined;
		return { source: parse(file), name: (element.propertyName ?? element.name).text };
	}
	return undefined;
}

/** The text of an expression, or undefined when it is not built from literals and constants. */
export function textOf(node, source, depth = 0) {
	if (depth > 5) return undefined;
	if (ts.isParenthesizedExpression(node)) return textOf(node.expression, source, depth);
	if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
	if (ts.isTemplateExpression(node)) {
		return node.head.text + node.templateSpans.map((span) => SAMPLE + span.literal.text).join('');
	}
	if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) {
		const left = textOf(node.left, source, depth + 1) ?? SAMPLE;
		const right = textOf(node.right, source, depth + 1) ?? SAMPLE;
		return `${left}${right}`;
	}
	if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && PASS_THROUGH.has(node.expression.text)) {
		return node.arguments[0] === undefined ? undefined : textOf(node.arguments[0], source, depth + 1);
	}
	if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
		const local = returnedBy(source, node.expression.text);
		if (local) return textOf(local, source, depth + 1);
		const imported = importedFrom(source, node.expression.text);
		const value = imported && returnedBy(imported.source, imported.name);
		return value ? textOf(value, imported.source, depth + 1) : undefined;
	}
	if (
		ts.isPropertyAccessExpression(node) &&
		node.expression.kind === ts.SyntaxKind.ThisKeyword &&
		ts.isIdentifier(node.name)
	) {
		const initializer = propertyIn(node, node.name.text);
		return initializer ? textOf(initializer, source, depth + 1) : undefined;
	}
	if (ts.isIdentifier(node)) {
		const local = constantIn(source, node.text);
		if (local) return textOf(local, source, depth + 1);
		const imported = importedFrom(source, node.text);
		if (imported) {
			const value = constantIn(imported.source, imported.name);
			return value ? textOf(value, imported.source, depth + 1) : undefined;
		}
	}
	return undefined;
}

function messageArgument(node, { failures }) {
	if (ts.isNewExpression(node) && ts.isThrowStatement(node.parent) && ts.isIdentifier(node.expression)) {
		return ERRORS.has(node.expression.text) ? node.arguments?.[0] : undefined;
	}
	if (!ts.isCallExpression(node)) return undefined;
	const callee = node.expression;
	if (
		ts.isPropertyAccessExpression(callee) &&
		ts.isIdentifier(callee.expression) &&
		LOGGERS.has(callee.expression.text) &&
		LEVELS.has(callee.name.text)
	) {
		return node.arguments[0];
	}
	if (failures && ts.isIdentifier(callee) && callee.text === 'failure') return node.arguments[0];
	if (ts.isIdentifier(callee) && REPORTERS.has(callee.text)) return node.arguments[0];
	return undefined;
}

/**
 * The messages in `files`: `{ messages: [{ where, code, text }], dynamic: [{ where, code }] }`, where
 * `where` is `<file relative to root>:<line>` and `code` is the message argument as written.
 */
export function readMessages(files, root, options = { failures: false }) {
	const messages = [];
	const dynamic = [];
	for (const file of files) {
		const source = parse(file);
		const visit = (node) => {
			const argument = messageArgument(node, options);
			if (argument !== undefined) {
				const line = source.getLineAndCharacterOfPosition(argument.getStart(source)).line + 1;
				const where = `${path.relative(root, file)}:${line}`;
				const text = textOf(argument, source);
				const code = argument.getText(source);
				if (text === undefined) dynamic.push({ where, code });
				else messages.push({ where, code, text });
			}
			ts.forEachChild(node, visit);
		};
		visit(source);
	}
	return { messages, dynamic };
}
