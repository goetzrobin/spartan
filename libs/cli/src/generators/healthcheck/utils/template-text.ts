import ts from 'typescript';

const HTML_COMMENT = /<!--[\s\S]*?(?:-->|$)/g;

const blank = (text: string) => text.replace(/[^\r\n]/g, ' ');

/**
 * The template text of a file, at the offsets it has in the file; everything else is blank. In a
 * `.html` file that is all of it, in a TypeScript file the literals of `template` in a `@Component`
 * decorator. HTML comments are blank too.
 */
export function templateTextOf(file: string, text: string): string {
	const withoutComments = (part: string) => part.replace(HTML_COMMENT, blank);
	if (!file.endsWith('.ts')) return withoutComments(text);
	const parts: string[] = [];
	let end = 0;
	for (const literal of templateLiterals(ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true))) {
		const start = literal.getStart() + 1;
		parts.push(blank(text.slice(end, start)), withoutComments(text.slice(start, literal.end - 1)));
		end = literal.end - 1;
	}
	return [...parts, blank(text.slice(end))].join('');
}

function templateLiterals(source: ts.SourceFile): ts.Expression[] {
	const literals: ts.Expression[] = [];
	const collect = (node: ts.Node) => {
		if (ts.isStringLiteralLike(node) || ts.isTemplateExpression(node)) literals.push(node);
		else ts.forEachChild(node, collect);
	};
	const walk = (node: ts.Node) => {
		if (isComponentTemplate(node)) collect(node.initializer);
		else ts.forEachChild(node, walk);
	};
	walk(source);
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
