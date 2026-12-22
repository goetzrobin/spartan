import ts from 'typescript';

const HTML_COMMENT = /<!--[\s\S]*?(?:-->|$)/g;

const blank = (text: string) => text.replace(/[^\r\n]/g, ' ');

const withoutComments = (text: string) => text.replace(HTML_COMMENT, blank);

/** The text of a file with everything outside the literals blank, and the HTML comments in them too. */
function onlyLiterals(text: string, literals: ts.Expression[]): string {
	const parts: string[] = [];
	let end = 0;
	for (const literal of literals) {
		const start = literal.getStart() + 1;
		parts.push(blank(text.slice(end, start)), withoutComments(text.slice(start, literal.end - 1)));
		end = literal.end - 1;
	}
	return [...parts, blank(text.slice(end))].join('');
}

/**
 * The template text of a file, at the offsets it has in the file; everything else is blank. In a
 * `.html` file that is all of it, in a TypeScript file the literals of `template` in a `@Component`
 * decorator. HTML comments are blank too.
 */
export function templateTextOf(file: string, text: string): string {
	return file.endsWith('.ts') ? onlyLiterals(text, componentTemplates(file, text).flat()) : withoutComments(text);
}

/** As `templateTextOf`, with one text for each `@Component` of the file, so that no element reaches into another. */
export function templateTextsOf(file: string, text: string): string[] {
	if (!file.endsWith('.ts')) return [withoutComments(text)];
	return componentTemplates(file, text).map((literals) => onlyLiterals(text, literals));
}

/**
 * As `templateTextsOf`, and also one text for each other string of a TypeScript file that `mentions` matches: a
 * template can stand in a constant, a story or the `render` of a test. Comments are no strings.
 */
export function stringTextsOf(file: string, text: string, mentions: RegExp): string[] {
	if (!file.endsWith('.ts')) return templateTextsOf(file, text);
	const strings: ts.Expression[][] = [];
	const walk = (node: ts.Node) => {
		if (isComponentTemplate(node)) strings.push(literalsOf(node.initializer));
		else if (ts.isStringLiteralLike(node) || ts.isTemplateExpression(node)) strings.push([node]);
		else ts.forEachChild(node, walk);
	};
	walk(ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true));
	return strings
		.filter((literals) => literals.some((literal) => mentions.test(literal.getText())))
		.map((literals) => onlyLiterals(text, literals));
}

/** The literals of each component template in a TypeScript file. */
function componentTemplates(file: string, text: string): ts.Expression[][] {
	const templates: ts.Expression[][] = [];
	const walk = (node: ts.Node) => {
		if (isComponentTemplate(node)) templates.push(literalsOf(node.initializer));
		else ts.forEachChild(node, walk);
	};
	walk(ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true));
	return templates;
}

function literalsOf(node: ts.Node): ts.Expression[] {
	if (ts.isStringLiteralLike(node) || ts.isTemplateExpression(node)) return [node];
	const literals: ts.Expression[] = [];
	ts.forEachChild(node, (child) => {
		literals.push(...literalsOf(child));
	});
	return literals;
}

function isComponentTemplate(node: ts.Node): node is ts.PropertyAssignment {
	if (!ts.isPropertyAssignment(node)) return false;
	if (!(ts.isIdentifier(node.name) || ts.isStringLiteral(node.name)) || node.name.text !== 'template') return false;
	const call = node.parent.parent;
	return (
		ts.isCallExpression(call) &&
		ts.isDecorator(call.parent) &&
		ts.isIdentifier(call.expression) &&
		call.expression.text === 'Component'
	);
}
