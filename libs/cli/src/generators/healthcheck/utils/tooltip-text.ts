import ts from 'typescript';
import type { TemplateAttribute } from './template-tags';

/** The text of a 1.x tooltip, written as content of a template. */
export interface TooltipText {
	content: string;
	/** The expression to check when the text can be empty, which showed no tooltip in 1.x. */
	maybeEmpty: string | null;
}

/** Characters that text content reads as syntax and an attribute does not. */
const SYNTAX = /[{}@<]/;
/** What an expression cannot hold to mean the same between `{{` and `}}`: syntax, an entity and a comment. */
const NOT_IN_CONTENT = /[{}@<]|&[#\w]+;|\/[/*]/;
/** Pipes whose result is a text or nothing, never a template. */
const TEXT_PIPE =
	/^(.*[^|])\|\s*(?:date|lowercase|uppercase|titlecase|number|percent|currency|translate|transloco)(?![\w$])[^|]*$/s;

/** The expression, or null when it is not a whole one. A pipe is not part of what is read here. */
function parse(expression: string): ts.Expression | null {
	const { diagnostics } = ts.transpileModule(`(${expression}\n)`, { reportDiagnostics: true });
	if (diagnostics === undefined || diagnostics.length > 0) return null;
	const [statement, ...rest] = ts.createSourceFile('text.ts', `(${expression}\n)`, ts.ScriptTarget.Latest).statements;
	if (statement === undefined || rest.length > 0 || !ts.isExpressionStatement(statement)) return null;
	return ts.isParenthesizedExpression(statement.expression) ? statement.expression.expression : null;
}

/** Whether the expression is a text that is never empty, whatever its variables hold. */
function isAlwaysText(node: ts.Expression): boolean {
	if (ts.isParenthesizedExpression(node)) return isAlwaysText(node.expression);
	if (ts.isStringLiteral(node)) return node.text.trim() !== '';
	if (ts.isConditionalExpression(node)) return isAlwaysText(node.whenTrue) && isAlwaysText(node.whenFalse);
	const isSum = ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken;
	return isSum && (isAlwaysText(node.left) || isAlwaysText(node.right));
}

function boundText(value: string): TooltipText | null {
	const expression = value.trim();
	if (NOT_IN_CONTENT.test(expression)) return null;
	const content = `{{ ${expression} }}`;
	const piped = TEXT_PIPE.exec(expression)?.[1];
	if (piped !== undefined) return parse(piped) === null ? null : { content, maybeEmpty: expression };
	const node = parse(expression);
	if (node === null || !isAlwaysText(node)) return null;
	const isPlain = ts.isStringLiteral(node) && !/[\\&]/.test(expression);
	return { content: isPlain ? node.text : content, maybeEmpty: null };
}

function plainText(value: string): TooltipText | null {
	// every second part is an expression
	const parts = value.split(/\{\{(.*?)\}\}/s);
	const fixed = parts.filter((_, index) => index % 2 === 0).join('');
	const expressions = parts.filter((_, index) => index % 2 === 1);
	if (SYNTAX.test(fixed) || expressions.some((part) => NOT_IN_CONTENT.test(part))) return null;
	// beside an expression only a letter or a digit shows that the text is never empty
	const isText = expressions.length === 0 ? fixed.trim() !== '' : /[\p{L}\p{N}]/u.test(fixed.replace(/&[#\w]+;/g, ''));
	return isText ? { content: value, maybeEmpty: null } : null;
}

/**
 * The text of a tooltip as content, or null when the template does not show that it is a text: a value or a call can
 * also give a template, and an empty text opened nothing.
 */
export const tooltipText = ({ kind, value }: TemplateAttribute): TooltipText | null => {
	if (kind === 'input') return boundText(value ?? '');
	return kind === 'plain' ? plainText(value ?? '') : null;
};
