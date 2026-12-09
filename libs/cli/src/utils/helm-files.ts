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

/** Whitespace in a string or comment: runs collapse to one space, none is kept next to `<` and `>`. */
const squash = (text: string) =>
	text
		.replace(/\s+/g, ' ')
		.replace(/\s*([<>])\s*/g, '$1')
		.trim();

function canonicalAlias(value: string, importAlias: string): string {
	if (importAlias === CANONICAL_ALIAS) return value;
	if (value === importAlias) return CANONICAL_ALIAS;
	return value.startsWith(`${importAlias}/`) ? CANONICAL_ALIAS + value.slice(importAlias.length) : value;
}

/**
 * The tokens of a TypeScript source, one per line, without what a formatter changes: whitespace and
 * line breaks between tokens, semicolons, trailing commas, the quotes around a string, and whitespace
 * inside strings, templates and comments (squashed, see above). Comments count: a comment the user
 * added is a change. The import alias is replaced by `@spartan-ng/helm`.
 */
export function normalizeHelmSource(text: string, importAlias: string): string {
	const scanner = ts.createScanner(ts.ScriptTarget.Latest, false, ts.LanguageVariant.Standard, text);
	const tokens: { kind: ts.SyntaxKind; text: string }[] = [];
	const braces: ('template' | 'block')[] = [];
	let previous = ts.SyntaxKind.Unknown;
	for (let kind = scanner.scan(); kind !== ts.SyntaxKind.EndOfFileToken; kind = scanner.scan()) {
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
		if (LITERALS.has(kind)) value = `"${squash(canonicalAlias(scanner.getTokenValue(), importAlias))}"`;
		else if (kind === ts.SyntaxKind.SingleLineCommentTrivia || kind === ts.SyntaxKind.MultiLineCommentTrivia)
			value = squash(
				scanner
					.getTokenText()
					.split('\n')
					.map((line) => line.replace(/^\s*\*(?!\/)/, ''))
					.join('\n'),
			);
		else value = scanner.getTokenText();
		tokens.push({ kind, text: value });
		if (kind !== ts.SyntaxKind.SingleLineCommentTrivia && kind !== ts.SyntaxKind.MultiLineCommentTrivia)
			previous = kind;
	}
	const significant = (index: number) =>
		tokens
			.slice(index + 1)
			.find(
				(token) =>
					token.kind !== ts.SyntaxKind.SingleLineCommentTrivia && token.kind !== ts.SyntaxKind.MultiLineCommentTrivia,
			);
	return tokens
		.filter((token, index) => {
			if (token.kind === ts.SyntaxKind.SemicolonToken) return false;
			if (token.kind !== ts.SyntaxKind.CommaToken) return true;
			const next = significant(index);
			return next === undefined || !CLOSERS.has(next.kind);
		})
		.map((token) => token.text)
		.join('\n');
}

/** A short digest of a helm source, the same for every formatting and import alias of it. */
export function helmDigest(text: string, importAlias: string): string {
	return createHash('sha256').update(normalizeHelmSource(text, importAlias)).digest('hex').slice(0, 16);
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
