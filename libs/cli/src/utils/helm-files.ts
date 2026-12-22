import { readJson, type Tree, updateJson, writeJson } from '@nx/devkit';
import { createHash } from 'node:crypto';
import * as ts from 'typescript';

const CONFIG_PATH = 'components.json';

/**
 * The key in components.json that maps each helm file the CLI generated (its path from the workspace
 * root) to the digest of what it generated, so a later CLI can tell a copy the user changed from one
 * it can replace. `custom` instead of a digest says the user owns the file: the CLI leaves it alone.
 */
export const HELM_FILES_KEY = 'helmFiles';
export const HELM_FILE_CUSTOM = 'custom';

/** The import alias digests are taken with, so the user's alias does not change a digest. */
const CANONICAL_ALIAS = '@spartan-ng/helm';

const CLOSERS = new Set([
	ts.SyntaxKind.CloseParenToken,
	ts.SyntaxKind.CloseBracketToken,
	ts.SyntaxKind.CloseBraceToken,
]);
const LITERALS = new Set([
	ts.SyntaxKind.StringLiteral,
	ts.SyntaxKind.NoSubstitutionTemplateLiteral,
	ts.SyntaxKind.TemplateHead,
	ts.SyntaxKind.TemplateMiddle,
	ts.SyntaxKind.TemplateTail,
]);
/** Tokens after which a `/` divides; anywhere else it starts a regular expression. */
const ENDS_EXPRESSION = new Set([
	ts.SyntaxKind.Identifier,
	ts.SyntaxKind.NumericLiteral,
	ts.SyntaxKind.StringLiteral,
	ts.SyntaxKind.NoSubstitutionTemplateLiteral,
	ts.SyntaxKind.TemplateTail,
	ts.SyntaxKind.CloseParenToken,
	ts.SyntaxKind.CloseBracketToken,
	ts.SyntaxKind.CloseBraceToken,
	ts.SyntaxKind.ThisKeyword,
]);

/** Whitespace in a comment: runs collapse to one space, none is kept next to `<` and `>`. */
const squash = (text: string) =>
	text
		.replace(/\s+/g, ' ')
		.replace(/\s*([<>])\s*/g, '$1')
		.trim();

/** Tokens that start an expression which a preceding line would take as a call, index or tag. */
const CONTINUES_LINE = new Set([
	ts.SyntaxKind.OpenParenToken,
	ts.SyntaxKind.OpenBracketToken,
	ts.SyntaxKind.NoSubstitutionTemplateLiteral,
	ts.SyntaxKind.TemplateHead,
	ts.SyntaxKind.PlusPlusToken,
	ts.SyntaxKind.MinusMinusToken,
]);
/** Keywords after which a line break ends the statement. */
const RESTRICTED = new Set([
	ts.SyntaxKind.ReturnKeyword,
	ts.SyntaxKind.BreakKeyword,
	ts.SyntaxKind.ContinueKeyword,
	ts.SyntaxKind.ThrowKeyword,
	ts.SyntaxKind.YieldKeyword,
]);
const LINE_BREAK = '\u23ce';
const isComment = (kind: ts.SyntaxKind) =>
	kind === ts.SyntaxKind.SingleLineCommentTrivia || kind === ts.SyntaxKind.MultiLineCommentTrivia;

function canonicalAlias(value: string, importAlias: string): string {
	if (importAlias === CANONICAL_ALIAS) return value;
	if (value === importAlias) return CANONICAL_ALIAS;
	return value.startsWith(`${importAlias}/`) ? CANONICAL_ALIAS + value.slice(importAlias.length) : value;
}

/** The version of `normalizeHelmSource`; a digest of another version is never compared with one of this. */
export const HELM_DIGEST_FORMAT = 3;
const DIGEST_PREFIX = `v${HELM_DIGEST_FORMAT}-`;

/** The keys of a component's inline template. */
const TEMPLATE_KEYS = new Set(['template', "'template'", '"template"']);

/**
 * The tokens of a TypeScript source, one per line, without what a formatter changes between tokens:
 * whitespace and line breaks, semicolons, trailing commas, the parentheses around an arrow function's
 * body, and the quotes around a string. The content of strings and templates is kept exactly (an empty
 * string is not a blank one), but for a component's inline template (`template: \`...\``): Angular
 * collapses the whitespace in it and a formatter re-indents it, so its whitespace is squashed as in a
 * comment. Comments count, with their whitespace squashed: a comment the user added is a change. Where
 * a line break or a semicolon decides how the code parses (before `(`, `[`, a template, `++` or `--`,
 * or after `return`), it is kept. The import alias is replaced by `@spartan-ng/helm`.
 */
export function normalizeHelmSource(text: string, importAlias: string): string {
	const scanner = ts.createScanner(ts.ScriptTarget.Latest, false, ts.LanguageVariant.Standard, text);
	const tokens: { kind: ts.SyntaxKind; text: string; lineBefore: boolean }[] = [];
	const braces: ('template' | 'block')[] = [];
	let previous = ts.SyntaxKind.Unknown;
	let previousText = '';
	let key = '';
	let lineBefore = false;
	for (let kind = scanner.scan(); kind !== ts.SyntaxKind.EndOfFileToken; kind = scanner.scan()) {
		if (kind === ts.SyntaxKind.NewLineTrivia) lineBefore = true;
		if (kind === ts.SyntaxKind.WhitespaceTrivia || kind === ts.SyntaxKind.NewLineTrivia) continue;
		if (kind === ts.SyntaxKind.CloseBraceToken && braces.at(-1) === 'template') {
			kind = scanner.reScanTemplateToken(false);
			if (kind === ts.SyntaxKind.TemplateTail) braces.pop();
		} else if (kind === ts.SyntaxKind.CloseBraceToken) braces.pop();
		else if (kind === ts.SyntaxKind.OpenBraceToken) braces.push('block');
		else if (kind === ts.SyntaxKind.TemplateHead) braces.push('template');
		else if (
			(kind === ts.SyntaxKind.SlashToken || kind === ts.SyntaxKind.SlashEqualsToken) &&
			!ENDS_EXPRESSION.has(previous)
		)
			kind = scanner.reScanSlashToken();

		let value: string;
		if (
			kind === ts.SyntaxKind.NoSubstitutionTemplateLiteral &&
			previous === ts.SyntaxKind.ColonToken &&
			TEMPLATE_KEYS.has(key)
		)
			value = `${ts.SyntaxKind[kind]}:${JSON.stringify(squash(canonicalAlias(scanner.getTokenValue(), importAlias)))}`;
		else if (LITERALS.has(kind))
			value = `${ts.SyntaxKind[kind]}:${JSON.stringify(canonicalAlias(scanner.getTokenValue(), importAlias))}`;
		else if (isComment(kind))
			value = squash(
				scanner
					.getTokenText()
					.split('\n')
					.map((line) => line.replace(/^\s*\*(?!\/)/, ''))
					.join('\n'),
			);
		else value = scanner.getTokenText();
		if (isComment(kind)) {
			tokens.push({ kind, text: value, lineBefore: false });
			continue;
		}
		tokens.push({ kind, text: value, lineBefore });
		lineBefore = false;
		key = previousText;
		previous = kind;
		previousText = scanner.getTokenText();
	}
	const significant = tokens.filter((token) => !isComment(token.kind));
	const next = new Map(significant.map((token, index) => [token, significant[index + 1]]));
	const before = new Map(significant.map((token, index) => [token, significant[index - 1]]));
	const lines: string[] = [];
	/** Per open parenthesis, whether it wraps an arrow function's body (not an object literal), which a formatter adds or drops. */
	const parens: boolean[] = [];
	for (const token of tokens) {
		const following = next.get(token);
		const preceding = before.get(token);
		if (token.kind === ts.SyntaxKind.OpenParenToken) {
			parens.push(
				preceding?.kind === ts.SyntaxKind.EqualsGreaterThanToken && following?.kind !== ts.SyntaxKind.OpenBraceToken,
			);
			if (parens.at(-1)) continue;
		}
		if (token.kind === ts.SyntaxKind.CloseParenToken && parens.pop()) continue;
		if (token.kind === ts.SyntaxKind.SemicolonToken && !(following && CONTINUES_LINE.has(following.kind))) continue;
		if (token.kind === ts.SyntaxKind.CommaToken && following && CLOSERS.has(following.kind)) continue;
		if (
			token.lineBefore &&
			preceding &&
			((CONTINUES_LINE.has(token.kind) && ENDS_EXPRESSION.has(preceding.kind)) || RESTRICTED.has(preceding.kind))
		)
			lines.push(LINE_BREAK);
		lines.push(token.text);
	}
	return lines.join('\n');
}

const digests = new Map<string, string>();

/**
 * A short digest of a helm source, the same for every formatting and import alias of it. It is taken once for a text:
 * each health check asks for the digest of every helm copy.
 */
export function helmDigest(text: string, importAlias: string): string {
	const key = `${importAlias}\n${text}`;
	const known = digests.get(key);
	if (known !== undefined) return known;
	const hash = createHash('sha256').update(normalizeHelmSource(text, importAlias)).digest('hex');
	const digest = DIGEST_PREFIX + hash.slice(0, 16);
	digests.set(key, digest);
	return digest;
}

/** Whether a digest was taken with this version of `normalizeHelmSource`. */
export function isCurrentDigest(digest: string): boolean {
	return digest.startsWith(DIGEST_PREFIX);
}

/** What components.json records for the helm files the CLI generated. */
export function recordedHelmFiles(tree: Tree): Record<string, string> {
	if (!tree.exists(CONFIG_PATH)) return {};
	const raw = readJson(tree, CONFIG_PATH)[HELM_FILES_KEY];
	if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return {};
	return Object.fromEntries(
		Object.entries(raw).filter((entry): entry is [string, string] => typeof entry[1] === 'string'),
	);
}

/**
 * Records the digests of generated helm files (path from the workspace root to digest); `null` removes
 * an entry. Creates components.json when missing; the entry is not a setting.
 */
export function recordHelmFiles(tree: Tree, entries: Record<string, string | null>): void {
	if (Object.keys(entries).length === 0) return;
	const files = { ...recordedHelmFiles(tree) };
	for (const [file, digest] of Object.entries(entries)) {
		if (digest === null) delete files[file];
		else files[file] = digest;
	}
	const sorted = Object.fromEntries(Object.entries(files).sort(([a], [b]) => a.localeCompare(b)));
	if (tree.exists(CONFIG_PATH)) updateJson(tree, CONFIG_PATH, (json) => ({ ...json, [HELM_FILES_KEY]: sorted }));
	else writeJson(tree, CONFIG_PATH, { [HELM_FILES_KEY]: sorted });
}

/**
 * Whether a file is a helm copy the `Helm copies` check owns: components.json records what the CLI
 * generated for it, with a digest of this format, and the file is still that. Such a copy is brought
 * up to date by replacing it with the helm of the CLI, so a codemod leaves it alone. A copy the user
 * changed, or marked `custom`, is theirs: a codemod migrates it like any other code.
 */
export function ownedHelmCopies(tree: Tree): (file: string) => boolean {
	const recorded = recordedHelmFiles(tree);
	if (Object.keys(recorded).length === 0) return () => false;
	const alias = readJson(tree, CONFIG_PATH).importAlias;
	const importAlias = typeof alias === 'string' && alias.length > 0 ? alias : CANONICAL_ALIAS;
	return (file) => {
		const path = file.replace(/\\/g, '/').replace(/^(\.?\/)+/, '');
		const record = recorded[path];
		if (record === undefined || record === HELM_FILE_CUSTOM || !isCurrentDigest(record)) return false;
		const content = tree.read(path, 'utf-8');
		return content !== null && helmDigest(content, importAlias) === record;
	};
}
